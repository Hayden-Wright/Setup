# OpenCode

Конфиг OpenCode целиком: правила агента, MCP-серверы, субагенты, команды и плагин
ротации ключей. Всё лежит в одном архиве — [`opencode-share.zip`](opencode-share.zip).

[![Скачать](https://img.shields.io/badge/Скачать-opencode-share.zip-blue?style=for-the-badge&logo=github)](https://github.com/Hayden-Wright/Setup/raw/main/Configs/OpenCode/opencode-share.zip)

## Что внутри

| Файл | Что это |
|---|---|
| `opencode.json` | провайдер TokenHarbor, модель, MCP-серверы, права на команды |
| `AGENTS.md` | правила работы агента |
| `agents/` | 11 субагентов |
| `commands/` | 14 слэш-команд |
| `plugins/tokenharbor-swap.ts` | подстановка и ротация ключей TokenHarbor |
| `tokenharbor-keys.txt` | ключи TokenHarbor; в архиве пример-заглушка |

## Установка

Нужны установленный OpenCode и свой ключ TokenHarbor. Права администратора не
нужны: всё кладётся в профиль пользователя.

### 1. Скачать архив

Кнопка **Скачать** вверху — или одной командой в PowerShell:

```powershell
irm https://github.com/Hayden-Wright/Setup/raw/main/Configs/OpenCode/opencode-share.zip -OutFile "$env:USERPROFILE\Downloads\opencode-share.zip"
```

Файл ляжет в «Загрузки».

### 2. Распаковать

Правой кнопкой по архиву → **Извлечь всё…** → **Извлечь**. Внутри — папка
`opencode-share`, в ней `opencode`. В `opencode` и лежит весь конфиг:
`opencode.json`, `AGENTS.md`, папки `agents`, `commands`, `plugins` и
`tokenharbor-keys.txt`.

### 3. Положить конфиг на место

OpenCode читает настройки из `%USERPROFILE%\.config\opencode\` — это то же, что
`C:\Users\<имя>\.config\opencode\`.

1. `Win+R` → вставить `%USERPROFILE%\.config` → `Enter`. Откроется папка в
   Проводнике.
2. Если папки `opencode` там нет — создать её.
3. Если папка `opencode` уже есть — переименовать старую в `opencode_backup`,
   чтобы было куда вернуться. Не копировать поверх: в старой могут быть свои
   настройки.
4. Скопировать в `opencode` всё содержимое `opencode-share\opencode\` — файлы
   `opencode.json`, `AGENTS.md`, `tokenharbor-keys.txt` и три папки `agents`,
   `commands`, `plugins`.

Должно получиться так:

```
%USERPROFILE%\.config\opencode\
├── AGENTS.md
├── opencode.json
├── tokenharbor-keys.txt
├── agents\
├── commands\
└── plugins\
```

Частая ошибка — положить папку `opencode` внутрь уже существующей `opencode`:
выходит `...\.config\opencode\opencode\opencode.json`, и OpenCode настройки не
видит.

### 4. Вписать свои ключи

Открой `tokenharbor-keys.txt` любым редактором (Блокнот, VS Code, Sublime Text).
В архиве там одна закомментированная строка-пример:

```
# thk_live_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

Свои ключи вписывай без `#` и без кавычек, по одному на строку:

```
thk_live_твой_ключ_1
thk_live_твой_ключ_2
```

- Порядок строк — приоритет: первым берётся верхний ключ.
- Когда шлюз отвечает 401, 402, 403 или 429, плагин сам переключается на
  следующий ключ.
- Строки с `#` и пустые строки игнорируются.
- Заглушку `thk_live_placeholder` в `opencode.json` трогать не нужно: настоящий
  ключ в каждый запрос подставляет плагин.

### 5. Запустить

Открой OpenCode в папке проекта — агент по умолчанию уже `orchestrator`.

## Как проверить, что всё встало

- **Модель.** В списке моделей — `DeepSeek V4.1 Flash (free)` от TokenHarbor.
- **Команды.** Набери `/` в чате — должны быть `/build`, `/review`, `/verify`,
  `/commit` и остальные из таблицы ниже.
- **Правила.** Агент отвечает по-русски и не начинает работу без критериев —
  значит `AGENTS.md` подхватился.
- **Ключ.** Задай любой вопрос: ответ пришёл — ключ рабочий; ошибка 401 — ключ
  не вписан или неверный.

## Как пользоваться

Агент по умолчанию — `orchestrator`: выбирает режим работы, задаёт вопросы,
делегирует субагентам и держит гейты от опроса до приёмки.

### Команды

Набираются в сессии через `/`:

| Команда | Что делает | Агент |
|---|---|---|
| `/init` | развернуть структуру доков в новом проекте: STATE, DECISIONS, specs, .gitignore | orchestrator |
| `/interview` | опрос до кода: 2–6 вопросов пачкой, у каждого ответ по умолчанию | interviewer |
| `/plan` | план и заготовка SPEC.md из ответов опроса: шаги, файлы, проверка, риски | architect |
| `/spec` | записать SPEC.md: ровно четыре раздела, проверяемые критерии | orchestrator |
| `/tests` | тесты по каждому критерию SPEC.md до кода, красный прогон с выводом | developer |
| `/build` | код до зелёного: цикл правка → прогон, полный набор тестов, дифф и вывод | developer |
| `/review` | ревью диффа против критериев: severity, файл и строка | code-reviewer |
| `/verify` | независимая проверка критериев: свои команды, свой вывод, вердикт по каждому пункту | qa-engineer |
| `/commit` | один коммит на задачу: показать status и diff --stat до коммита, push не делать | developer |
| `/handoff` | обновить docs/STATE.md по фактам: работает, в работе, сломано, дальше, вопросы | documentation-writer |
| `/worktree` | изолированная копия под задачу: `.worktrees/<slug>` и ветка `task/<slug>` | orchestrator |
| `/factory` | полный конвейер одной задачи: критерии → worktree → код → проверка → ревью → приёмка | orchestrator |
| `/fusion` | две модели на одну задачу: два независимых разбора, синтез, расхождения явно | orchestrator |
| `/swarm` | рой по протоколу трёх фаз: общая цель, общая ветка, позывные, решения | orchestrator |

### Субагенты

`orchestrator`, `interviewer`, `analyst`, `architect`, `developer`, `debugger`,
`code-reviewer`, `qa-engineer`, `integrator`, `documentation-writer`, `researcher`.
Каждый — отдельный файл в `agents/` с описанием роли и границ.

### MCP-серверы

Оба уже прописаны в `opencode.json` → `mcp`. Remote, streamable HTTP, без
авторизации — инструменты агент вызывает сам, когда они понадобились.

| Сервер | Что даёт |
|---|---|
| [deploychan](https://mcp.deploychan.webcam) | каталог знаний, готовых скиллов и маршрутов прокачки |
| [context7](https://context7.com) | актуальная документация библиотек и API |

#### deploychan

<img src="deploy-tan.png" width="160" align="right" alt="Деплой-тян — маскот deploychan">

Публичный каталог опыта в вайбкодинге от KISA: курированные знания, готовые
скиллы, маршруты прокачки. Бесплатно, без логина, без ключей.

Установщик не нужен: установка — одна ссылка, которую агент читает сам. Открой
[mcp.deploychan.webcam](https://mcp.deploychan.webcam) в агентной сессии и скажи
«подключи». В этом конфиге сервер уже подключён.

Голая строка, одна на всех клиентов:

```
https://mcp.deploychan.webcam/mcp
```

<details>
<summary>Вручную, по клиентам</summary>

```bash
# Claude Code
claude mcp add --transport http deploychan https://mcp.deploychan.webcam/mcp -s user
```

```toml
# Codex, ~/.codex/config.toml
[mcp_servers.deploychan]
url = "https://mcp.deploychan.webcam/mcp"
```

```jsonc
// OpenCode, opencode.json
{
  "mcp": {
    "deploychan": { "type": "remote", "url": "https://mcp.deploychan.webcam/mcp" }
  }
}
```

</details>

<br clear="right">

##### Инструменты

| Инструмент | Зачем |
|---|---|
| `list_recommended` | с чего начать, если непонятно чего хочется |
| `onboard` | маршрут под конкретную цель: шаги по порядку |
| `next_step` | материалы и действие одного шага маршрута |
| `search_knowledge` | поиск по заметкам, гайдам и скиллам |
| `get_item` | полный текст любой записи каталога |
| `list_skills` | список готовых скиллов |
| `get_skill` | устройство скилла и порядок установки |

##### Что стоит знать

- **Каталог только на чтение.** Сервер отдаёт текст, установку выполняет агент —
  по вашим правилам и с вашими правами.
- **Рекомендация ≠ разрешение.** Установка скиллов, хуков и настроек — отдельный
  шаг, а не побочный эффект чтения.
- **Это не плагин.** Ничего не грузится в контекст постоянно — висят только
  описания семи инструментов.

##### Проверить

```bash
curl -sS -X POST https://mcp.deploychan.webcam/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

В ответе должны быть те же семь инструментов из таблицы выше.

#### context7

Документация библиотек и фреймворков по запросу: агент спрашивает про
конкретную библиотеку, а не пересказывает память модели.

```
https://mcp.context7.com/mcp
```

| Инструмент | Зачем |
|---|---|
| `resolve-library-id` | найти библиотеку и получить её id |
| `query-docs` | задать вопрос по докам этой библиотеки |

`libraryId` — вида `/mongodb/docs`, с версией — `/vercel/next.js/v16.2.9`.

### Плагин и ключи

`plugins/tokenharbor-swap.ts` оставляет только провайдер `tokenharbor`, подставляет
в каждый запрос текущий ключ из `tokenharbor-keys.txt` и переключается на
следующий, когда шлюз отвечает 401, 402, 403 или 429. Отклонённый ключ
блокируется на время: 402, 403 и 429 без даты сброса — на 30 секунд, 401 — на час.
Журнал плагина — `%TEMP%\tokenharbor-swap.log`.

### Права

`opencode.json` → `permission`: `git push`, `git merge`, `gh pr create`/`merge`
разрешены; `git reset --hard`, `git clean`, `git rebase`, `reg`, `curl` —
спрашивают; `rm -rf /`, `shutdown`, `Restart-Computer`, `iex` — запрещены.

## Если что-то пошло не так

**Ошибка 401 или агент не отвечает.**
Ключ не вписан или неверный. Открой `tokenharbor-keys.txt` и проверь: строка
начинается с `thk_live_`, без `#` и кавычек, файл лежит рядом с `opencode.json`.

**Команд нет, правила старые.**
Конфиг лежит не туда. Проверь, что `opencode.json` находится именно в
`%USERPROFILE%\.config\opencode\`, а не в `...\opencode\opencode\`.

**MCP-сервер не подключается.**
Оба сервера remote и без авторизации — обычно это прокси, VPN или блокировка DNS.
Проверь в браузере, что открывается `https://mcp.deploychan.webcam` и
`https://mcp.context7.com/mcp`.

**Ключи не переключаются.**
Посмотри журнал: `%TEMP%\tokenharbor-swap.log` — там видно, какой ключ активен и
на какой ответ шлюза он заблокирован.

**Хочу вернуть как было.**
Удали `%USERPROFILE%\.config\opencode\` и переименуй `opencode_backup` обратно в
`opencode`.
