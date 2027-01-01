import { appendFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Plugin } from "@opencode/plugin";

/**
 * tokenharbor.swap — local OpenCode V2 plugin.
 *
 * Keeps only the `tokenharbor` provider, injects the current tokenharbor API key
 * from `tokenharbor-keys.txt` into every outbound request and rotates to the next
 * key when the gateway rejects the current one (401/402/403/429).
 *
 * A rejected key is blocked until a deadline, not forever:
 * - 429 with a `next rolling 7-day period starts on ...` body: blocked until that UTC date;
 * - 429 without a recognisable date, 402, 403: short cooldown;
 * - 401 (invalid/revoked key): long block (one hour) so a replaced key is tried again.
 * Deadlines are checked on every request; no timers are used.
 *
 * Everything runs synchronously inside the hooks of the OpenCode process:
 * no timers, no background work, no external packages.
 */

export const PROVIDER_ID = "tokenharbor";
/** The only tokenharbor model exposed to the user; everything else is filtered out. */
export const KEPT_MODEL_ID = "deepseek-v4.1-flash:free";
export const ROTATE_STATUSES: readonly number[] = [401, 402, 403, 429];
/** Placeholder stored in `opencode.json`; only used when the keys file is empty or missing. */
export const PLACEHOLDER_KEY = "thk_live_placeholder";
/** Cooldown for a 429 without a reset date, and for 402/403. */
export const SHORT_COOLDOWN_MS = 30_000;
/** Long but finite block for an invalid/revoked key (401). */
export const AUTH_BLOCK_MS = 3_600_000;

/** Directory the plugin file lives in: `<config>/plugins`. */
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url));
/** `<config>` — the parent of the plugin directory. */
const DEFAULT_CONFIG_DIR = dirname(PLUGIN_DIR);

export interface SwapState {
  /** Key list snapshot the blocks belong to; a changed list resets every block. */
  readonly keys: readonly string[];
  /** Key -> epoch milliseconds until which the key is blocked. */
  readonly blocked: Readonly<Record<string, number>>;
  /** Key currently used for requests: first unblocked, or the nearest-to-unblock key when all are blocked. */
  readonly active: string | null;
}

export interface Paths {
  readonly keysFile: string;
  readonly logFile: string;
}

export type RetryDecision = { retry: false } | { retry: true; delay: number };

export interface RotationResult {
  readonly state: SwapState;
  readonly decision: RetryDecision;
  readonly rotated: boolean;
  readonly from: string | null;
  readonly to: string | null;
}

// ---------- pure key logic ----------

/** Keys from the file text: one per line, blanks and `#` comments skipped, duplicates dropped. */
export function parseKeys(text: string): string[] {
  const keys: string[] = [];
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    if (!keys.includes(line)) keys.push(line);
  }
  return keys;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const RESET_TEXT =
  /next rolling 7-day period starts on\s+(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})\s+at\s+(\d{1,2}):(\d{2})\s+UTC/i;

/** Parses `next rolling 7-day period starts on 2 Jan 2027 at 06:21 UTC` as a UTC timestamp. */
export function parseResetTime(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = RESET_TEXT.exec(String(text));
  if (!match) return null;
  const day = Number(match[1]);
  const month = MONTHS[match[2].slice(0, 3).toLowerCase()];
  const year = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month === undefined) return null;
  if (day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const timestamp = Date.UTC(year, month, day, hour, minute, 0, 0);
  const date = new Date(timestamp);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) {
    return null;
  }
  return timestamp;
}

/** Deadline (epoch ms) for a rotatable status, or null when the status is not rotatable. */
export function blockUntil(
  status: number | null | undefined,
  body: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (status === 429) {
    const reset = parseResetTime(body);
    if (reset !== null) return reset;
    return now + SHORT_COOLDOWN_MS;
  }
  if (status === 402 || status === 403) return now + SHORT_COOLDOWN_MS;
  if (status === 401) return now + AUTH_BLOCK_MS;
  return null;
}

/** First key (in file order) whose block has expired, or null when every key is still blocked. */
export function pickAvailable(
  keys: readonly string[],
  blocked: Readonly<Record<string, number>>,
  now: number = Date.now(),
): string | null {
  for (const key of keys) {
    const until = blocked[key];
    if (typeof until !== "number" || until <= now) return key;
  }
  return null;
}

/**
 * Key to use for a request: the first unblocked key, otherwise the blocked key whose `until`
 * is nearest so the request still goes out with a real key (never the placeholder while keys exist).
 */
export function pickActive(
  keys: readonly string[],
  blocked: Readonly<Record<string, number>>,
  now: number = Date.now(),
): string | null {
  const available = pickAvailable(keys, blocked, now);
  if (available) return available;
  let best: string | null = null;
  let bestUntil = Infinity;
  for (const key of keys) {
    const until = blocked[key] ?? 0;
    if (until < bestUntil) {
      bestUntil = until;
      best = key;
    }
  }
  return best;
}

function sameKeys(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function createState(keys: readonly string[], now: number = Date.now()): SwapState {
  const copy = [...keys];
  return { keys: copy, blocked: {}, active: pickActive(copy, {}, now) };
}

/** Re-derives the active key after the keys file was read; a changed key list resets every block. */
export function syncKeys(
  state: SwapState,
  keys: readonly string[],
  now: number = Date.now(),
): SwapState {
  if (!sameKeys(state.keys, keys)) return createState(keys, now);
  const blocked: Record<string, number> = {};
  for (const [key, until] of Object.entries(state.blocked)) {
    if (typeof until === "number" && until > now) blocked[key] = until;
  }
  const copy = [...keys];
  return { keys: copy, blocked, active: pickActive(copy, blocked, now) };
}

/** Blocks `key` until `until` and re-derives the active key. */
export function blockKey(
  state: SwapState,
  keys: readonly string[],
  key: string | null,
  until: number,
  now: number = Date.now(),
): SwapState {
  if (!key) return state;
  const blocked = { ...state.blocked, [key]: until };
  const copy = [...keys];
  return { keys: copy, blocked, active: pickActive(copy, blocked, now) };
}

/** Clears the block of `key`: the request that succeeded proves the key works again. */
export function acceptKey(
  state: SwapState,
  keys: readonly string[],
  key: string | null,
  now: number = Date.now(),
): SwapState {
  if (!key || !(key in state.blocked)) return state;
  const blocked: Record<string, number> = {};
  for (const [item, until] of Object.entries(state.blocked)) {
    if (item !== key) blocked[item] = until;
  }
  const copy = [...keys];
  return { keys: copy, blocked, active: pickActive(copy, blocked, now) };
}

export function shouldRotate(status: number | null | undefined): boolean {
  return typeof status === "number" && ROTATE_STATUSES.includes(status);
}

/**
 * Rotation step for the retry hook: block the failed key until `until`, move to the next
 * available key that is strictly different from the failed one. An already-passed deadline
 * never makes the failed key a candidate for its own retry. When no other key is available,
 * do not retry (prevents cycles); the active key becomes the nearest-to-unblock key so the
 * next request still uses a real key.
 */
export function rotateOnFailure(
  state: SwapState,
  keys: readonly string[],
  from: string | null,
  until: number,
  now: number = Date.now(),
): RotationResult {
  if (!from) {
    return { state, decision: { retry: false }, rotated: false, from: null, to: state.active };
  }
  const blocked = { ...state.blocked, [from]: until };
  let candidate: string | null = null;
  for (const key of keys) {
    if (key === from) continue;
    const keyUntil = blocked[key];
    if (typeof keyUntil !== "number" || keyUntil <= now) {
      candidate = key;
      break;
    }
  }
  if (candidate) {
    const next: SwapState = { keys: [...keys], blocked, active: candidate };
    return {
      state: next,
      decision: { retry: true, delay: 0 },
      rotated: true,
      from,
      to: candidate,
    };
  }
  const active = pickActive(keys, blocked, now);
  const next: SwapState = { keys: [...keys], blocked, active };
  return { state: next, decision: { retry: false }, rotated: false, from, to: active };
}

/**
 * Deadline actually stored for a rotatable status: a reset date that has already passed would
 * make the key look free immediately, so it falls back to the short cooldown instead.
 */
function storedUntil(
  status: number | null | undefined,
  body: string | null | undefined,
  now: number,
): number | null {
  const until = blockUntil(status, body, now);
  if (until === null) return null;
  return until <= now ? now + SHORT_COOLDOWN_MS : until;
}

/** Bearer token out of an Authorization header value. */
export function keyFromAuthorization(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^\s*Bearer\s+(\S+)\s*$/i.exec(value);
  return match ? match[1] : null;
}

// ---------- files ----------

export function resolvePaths(
  options: Record<string, unknown> = {},
  env: Record<string, string | undefined> = {},
): Paths {
  const configDir =
    typeof options.configDir === "string" && options.configDir !== ""
      ? options.configDir
      : env.OPENCODE_CONFIG_DIR && env.OPENCODE_CONFIG_DIR !== ""
        ? env.OPENCODE_CONFIG_DIR
        : DEFAULT_CONFIG_DIR;
  const keysFile =
    typeof options.keysFile === "string" && options.keysFile !== ""
      ? options.keysFile
      : env.TOKENHARBOR_KEYS_FILE && env.TOKENHARBOR_KEYS_FILE !== ""
        ? env.TOKENHARBOR_KEYS_FILE
        : resolve(configDir, "tokenharbor-keys.txt");
  const logFile =
    typeof options.logFile === "string" && options.logFile !== ""
      ? options.logFile
      : env.TOKENHARBOR_SWAP_LOG && env.TOKENHARBOR_SWAP_LOG !== ""
        ? env.TOKENHARBOR_SWAP_LOG
        : resolve(tmpdir(), "tokenharbor-swap.log");
  return { keysFile, logFile };
}

export interface LoadedKeys {
  readonly keys: readonly string[];
  readonly source: "file" | "none";
}

/**
 * Keys come only from `tokenharbor-keys.txt`. The provider config holds a placeholder,
 * so there is no configured-key fallback: an empty or missing file means no keys at all.
 */
export function loadKeys(paths: Paths): LoadedKeys {
  let fromFile: string[] = [];
  try {
    fromFile = parseKeys(readFileSync(paths.keysFile, "utf8"));
  } catch {
    fromFile = [];
  }
  if (fromFile.length > 0) return { keys: fromFile, source: "file" };
  return { keys: [], source: "none" };
}

function mask(key: string): string {
  return key.length <= 8 ? "***" : `${key.slice(0, 6)}…${key.slice(-4)}`;
}

/** Rotation log: console (documented plugin channel) plus a plain file, since the host may drop plugin stdout. */
function log(paths: Paths, message: string): void {
  const line = `${new Date().toISOString()} [tokenharbor.swap] ${message}`;
  console.log(line);
  try {
    appendFileSync(paths.logFile, `${line}\n`, "utf8");
  } catch {
    // logging must never break the request flow
  }
}

// ---------- plugin ----------

export default Plugin.define({
  id: "tokenharbor.swap",
  async setup(ctx) {
    const paths = resolvePaths((ctx.options ?? {}) as Record<string, unknown>, process.env);
    let keys: readonly string[] = [];
    let state: SwapState = createState([]);
    /** Key last written into `providers.tokenharbor.settings.apiKey` by the transform. */
    let appliedKey: string | null = null;
    let reloading = false;
    /** A reload was requested while one was running: run exactly one more when it finishes. */
    let reloadQueued = false;
    /** Last key sent per session, fallback when the failing response did not identify a key. */
    const lastUsedBySession = new Map<string, string>();
    /** Last key that produced a rotatable response per session (the request header is authoritative). */
    const lastFailedBySession = new Map<string, string>();
    /** Dedupes the "all keys blocked" request notice. */
    let lastBlockedNotice: string | null = null;

    const refresh = (now: number = Date.now()): string | null => {
      const loaded = loadKeys(paths);
      keys = loaded.keys;
      state = syncKeys(state, keys, now);
      return state.active;
    };

    const keyLabel = (key: string): string => {
      const index = keys.indexOf(key);
      return index >= 0 ? `key #${index + 1} of ${keys.length} (${mask(key)})` : `key ${mask(key)}`;
    };

    const allKeysBlocked = (now: number): boolean =>
      keys.length > 0 && pickAvailable(keys, state.blocked, now) === null;

    /**
     * Asks the host to rebuild the provider registry so the transform runs again with the
     * current key and model discovery uses it. Guarded against re-entry: requests that arrive
     * while a reload is running coalesce into one follow-up reload after it finishes.
     */
    const scheduleReload = (): void => {
      if (reloading) {
        reloadQueued = true;
        return;
      }
      reloading = true;
      let pending: Promise<void>;
      try {
        pending = ctx.provider.reload();
      } catch {
        reloading = false;
        return;
      }
      Promise.resolve(pending)
        .catch(() => {})
        .finally(() => {
          reloading = false;
          if (reloadQueued) {
            reloadQueued = false;
            scheduleReload();
          }
        });
    };

    await ctx.provider.transform((editor) => {
      for (const record of editor.list()) {
        const id = record.provider.id;
        if (id !== PROVIDER_ID) editor.remove(id);
      }
      // The config carries only a placeholder key; the real one comes from tokenharbor-keys.txt.
      // Only an empty or missing keys file leaves the placeholder in place.
      const key = refresh();
      const record = editor.get(PROVIDER_ID);
      if (!record) {
        appliedKey = null;
        return;
      }
      const target = key ?? PLACEHOLDER_KEY;
      if (record.provider.settings?.apiKey !== target) {
        editor.update(PROVIDER_ID, (provider) => {
          provider.settings = { ...(provider.settings ?? {}), apiKey: target };
        });
        if (key && key !== appliedKey) {
          log(paths, `provider settings.apiKey set to active key ${mask(key)} of ${keys.length}`);
        } else if (!key && appliedKey !== PLACEHOLDER_KEY) {
          log(paths, `no keys in file; provider settings.apiKey reset to placeholder`);
        }
      }
      appliedKey = target;
    });

    await ctx.model.transform((editor) => {
      for (const model of editor.list(PROVIDER_ID)) {
        if (model.id !== KEPT_MODEL_ID) editor.remove(PROVIDER_ID, model.id);
      }
    });

    await ctx.session.hook(
      "http.request",
      (event) => {
        const now = Date.now();
        const key = refresh(now);
        if (!key) return;
        event.request.headers.set("authorization", `Bearer ${key}`);
        lastUsedBySession.set(event.sessionID, key);
        // A fresh request supersedes any older failure marker for this session.
        lastFailedBySession.delete(event.sessionID);
        if (allKeysBlocked(now)) {
          const until = state.blocked[key] ?? 0;
          const notice = `${key}:${until}`;
          if (notice !== lastBlockedNotice) {
            lastBlockedNotice = notice;
            log(
              paths,
              `all ${keys.length} keys blocked; using ${keyLabel(key)} until ${new Date(until).toISOString()}`,
            );
          }
        } else {
          lastBlockedNotice = null;
        }
        if (key !== appliedKey) scheduleReload();
      },
      { providerID: PROVIDER_ID },
    );

    await ctx.session.hook(
      "http.response",
      async (event) => {
        const status = event.response.status;
        const now = Date.now();
        const headerKey = keyFromAuthorization(event.request.headers.get("authorization"));

        if (status >= 200 && status < 300) {
          refresh(now);
          lastFailedBySession.delete(event.sessionID);
          const used = headerKey ?? state.active;
          if (!used) return;
          const wasBlocked = typeof state.blocked[used] === "number";
          state = acceptKey(state, keys, used, now);
          if (wasBlocked) {
            log(paths, `key ${mask(used)} accepted after ${status}; block cleared`);
            const active = state.active;
            if (active && active !== appliedKey) scheduleReload();
          }
          return;
        }

        if (!shouldRotate(status)) return;

        let body = "";
        if (status === 429) {
          try {
            body = await event.response.clone().text();
          } catch {
            body = "";
          }
        }

        refresh(now);
        const used = headerKey ?? lastUsedBySession.get(event.sessionID) ?? state.active;
        if (!used || keys.length === 0) return;
        lastFailedBySession.set(event.sessionID, used);
        const until = storedUntil(status, body, now);
        if (until === null) return;
        const existing = state.blocked[used];
        // Already blocked for this incident: keep the stored deadline and log only once.
        if (typeof existing === "number" && existing > now) return;
        state = blockKey(state, keys, used, until, now);
        log(
          paths,
          `status ${status} on ${keyLabel(used)}; blocked until ${new Date(until).toISOString()}`,
        );
        const active = state.active;
        if (active && active !== appliedKey) scheduleReload();
      },
      { providerID: PROVIDER_ID },
    );

    await ctx.session.hook(
      "retry",
      (event) => {
        const status = event.error?.status;
        if (typeof status !== "number" || !shouldRotate(status)) return;
        const now = Date.now();
        refresh(now);
        if (keys.length === 0) return;

        const body = event.error?.response?.body ?? "";
        const computed = storedUntil(status, body, now);
        if (computed === null) return;
        const failedKey =
          lastFailedBySession.get(event.sessionID) ??
          lastUsedBySession.get(event.sessionID) ??
          state.active;
        if (!failedKey) return;

        // Block the key that actually failed, regardless of whether some other key is already
        // blocked. Normally `http.response` already did it; when it has not, do it here.
        // A key already blocked for this incident keeps its deadline and is logged only once.
        const existing = state.blocked[failedKey];
        const alreadyBlocked = typeof existing === "number" && existing > now;
        const until = alreadyBlocked ? existing : computed;
        if (!alreadyBlocked) {
          state = blockKey(state, keys, failedKey, until, now);
          log(
            paths,
            `status ${status} on ${keyLabel(failedKey)}; blocked until ${new Date(until).toISOString()}`,
          );
        }

        // Single production rotation path: the failed key is never a candidate for its own retry.
        const rotation = rotateOnFailure(state, keys, failedKey, until, now);
        state = rotation.state;
        if (rotation.decision.retry && rotation.to) {
          event.decision = rotation.decision;
          log(
            paths,
            `status ${status} on ${keyLabel(failedKey)}; rotated to ${keyLabel(rotation.to)}, retry delay 0`,
          );
          if (rotation.to !== appliedKey) scheduleReload();
        } else {
          event.decision = rotation.decision;
          const activeKey = state.active;
          const activeUntil = activeKey ? state.blocked[activeKey] : undefined;
          log(
            paths,
            `status ${status} on ${keyLabel(failedKey)}; all ${keys.length} keys blocked, no retry; nearest ${activeKey ? keyLabel(activeKey) : "none"} until ${typeof activeUntil === "number" ? new Date(activeUntil).toISOString() : "unknown"}`,
          );
          lastBlockedNotice = `${activeKey}:${activeUntil ?? 0}`;
        }
      },
      { providerID: PROVIDER_ID },
    );
  },
});
