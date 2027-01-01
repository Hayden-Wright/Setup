# OpenCode

## 1. Программа

[![OpenCode Desktop](https://img.shields.io/badge/OpenCode-Desktop-blue?style=for-the-badge)](https://opencode.ai/desktop#download)

Сам клиент. Установить, если ещё нет.

## 2. Конфиг

[![Скачать конфиг](https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C-%D0%BA%D0%BE%D0%BD%D1%84%D0%B8%D0%B3-2ea043?style=for-the-badge&logo=github)](https://github.com/Hayden-Wright/Setup/raw/main/Configs/OpenCode/opencode-share.zip)

Распаковать и положить содержимое `opencode-share\opencode\` в `%USERPROFILE%\.config\opencode\`.

Ключ TokenHarbor вписать в `tokenharbor-keys.txt` — по одному на строку, без `#`.

## Что внутри

<img src="deploy-tan.png" width="140" align="right" alt="деплой-тян — маскот deploychan">

| MCP | Что даёт |
|---|---|
| [deploychan](https://mcp.deploychan.webcam) | каталог знаний и готовых скиллов |
| [context7](https://context7.com) | документация библиотек и API |

Оба уже прописаны в `opencode.json`, без ключей и логина.

- `AGENTS.md` — правила работы агента: язык, честность, гейты от опроса до приёмки, git.
- `agents/` — 11 субагентов; по умолчанию `orchestrator`: разбирает задачу, задаёт вопросы, ведёт от плана до приёмки.
- `commands/` — 14 слэш-команд: `/interview`, `/plan`, `/spec`, `/build`, `/review`, `/verify`, `/handoff` и др.
- `plugins/tokenharbor-swap.ts` — сам подставляет ключ TokenHarbor в запрос и переключается на следующий при 401/402/403/429.

<br clear="right">
