# OpenCode

## 1. Программа

[![OpenCode Desktop](https://img.shields.io/badge/OpenCode-Desktop-blue?style=for-the-badge)](https://opencode.ai/desktop#download)

Сам клиент. Установить, если ещё нет.

## 2. Конфиг

[![Скачать конфиг](https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C-%D0%BA%D0%BE%D0%BD%D1%84%D0%B8%D0%B3-2ea043?style=for-the-badge&logo=github)](https://github.com/Hayden-Wright/Setup/raw/main/Configs/OpenCode/opencode-share.zip)

Распаковать и положить содержимое `opencode-share\opencode\` в `%USERPROFILE%\.config\opencode\`.

Ключ TokenHarbor вписать в `tokenharbor-keys.txt` — по одному на строку, без `#`.

## Что внутри

<img src="deploy-tan.jpg" width="140" align="right" alt="деплой-тян — маскот deploychan">

| MCP | Что даёт |
|---|---|
| [deploychan](https://mcp.deploychan.webcam) | каталог знаний и готовых скиллов |
| [context7](https://context7.com) | документация библиотек и API |

Оба уже прописаны в `opencode.json`, без ключей и логина.

- `AGENTS.md` — правила работы агента.
- `agents/` — 11 субагентов, по умолчанию `orchestrator`: разбирает задачу, задаёт вопросы, ведёт от плана до приёмки.
- `plugins/tokenharbor-swap.ts` — сам подставляет ключ TokenHarbor в запрос и переключается на следующий при 401/402/403/429.
- `commands/` — 14 слэш-команд, ниже в таблице.

### Команды

| Команда | Что делает |
|---|---|
| `/interview` | опрос до кода: 2–6 вопросов пачкой, у каждого ответ по умолчанию |
| `/plan` | план и заготовка SPEC.md из ответов опроса: шаги, файлы, проверка, риски |
| `/spec` | записать SPEC.md: ровно четыре раздела, проверяемые критерии |
| `/tests` | тесты по каждому критерию SPEC.md до кода, красный прогон с выводом |
| `/build` | код до зелёного: цикл правка → прогон, полный набор тестов, дифф и вывод |
| `/review` | ревью диффа против критериев: severity, файл и строка |
| `/verify` | независимая проверка критериев: свои команды, свой вывод, вердикт по каждому пункту |
| `/commit` | один коммит на задачу: показать status и diff --stat до коммита, push не делать |
| `/handoff` | обновить docs/STATE.md по фактам: работает, в работе, сломано, дальше, вопросы |
| `/worktree` | изолированная копия под задачу: `.worktrees/<slug>` и ветка `task/<slug>` |
| `/factory` | полный конвейер одной задачи: критерии → worktree → код → проверка → ревью → приёмка |
| `/fusion` | две модели на одну задачу: два независимых разбора, синтез, расхождения явно |
| `/swarm` | рой по протоколу трёх фаз: общая цель, общая ветка, позывные, решения |
| `/init` | развернуть структуру доков в новом проекте: STATE, DECISIONS, specs, .gitignore |

<br clear="right">
