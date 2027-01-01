# OpenCode

Конфиг OpenCode целиком: правила агента, MCP-серверы, субагенты, команды и плагин.
Всё лежит в [`opencode-share.zip`](opencode-share.zip).

## Установка

1. Распаковать `opencode-share.zip`.
2. Внутри — `opencode-share\opencode\`: это и есть содержимое конфига. Скопировать
   его в `%USERPROFILE%\.config\opencode\` (папку создать, если её нет; если уже
   есть — заменить содержимое).
3. В `tokenharbor-keys.txt` вписать свои ключи TokenHarbor вместо строки-примера:
   по ключу на строку, строки с `#` игнорируются. Порядок строк — приоритет.
4. Запустить `opencode` в папке проекта.

## Что внутри

| Файл | Что это |
|---|---|
| `opencode.json` | провайдер TokenHarbor, модель, MCP-серверы, права на команды |
| `AGENTS.md` | правила работы агента |
| `agents/` | 11 субагентов |
| `commands/` | 14 слэш-команд |
| `plugins/tokenharbor-swap.ts` | подстановка и ротация ключей TokenHarbor |
| `tokenharbor-keys.txt` | ключи TokenHarbor; в архиве пример-заглушка |

## Как пользоваться

Агент по умолчанию — `orchestrator`: выбирает режим работы, задаёт вопросы,
делегирует субагентам и держит гейты от опроса до приёмки.

Команды набираются в сессии через `/`:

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

Субагенты: `orchestrator`, `interviewer`, `analyst`, `architect`, `developer`,
`debugger`, `code-reviewer`, `qa-engineer`, `integrator`, `documentation-writer`,
`researcher`.

MCP-серверы в `opencode.json`: [deploychan](https://mcp.deploychan.webcam) —
каталог знаний и готовых скиллов, [context7](https://mcp.context7.com/mcp) —
актуальная документация библиотек. Оба remote, без авторизации, инструменты агент
вызывает сам.

Плагин `tokenharbor-swap.ts` оставляет только провайдер `tokenharbor`, подставляет
в каждый запрос текущий ключ из `tokenharbor-keys.txt` и переключается на
следующий, когда шлюз отвечает 401, 402, 403 или 429.

Права в `opencode.json`: `git push`, `git merge`, `gh pr create`/`merge` разрешены;
`git reset --hard`, `git clean`, `git rebase`, `reg`, `curl` — спрашивают;
`rm -rf /`, `shutdown`, `Restart-Computer`, `iex` — запрещены.

Правила агента — в `AGENTS.md`: язык, честность, пайплайн, git, формат отчёта.
Файл правится под себя.
