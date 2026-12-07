# Образы Windows

- **[Massgrave](https://massgrave.dev/genuine-installation-media)** — оригинальные образы Windows и Office с серверов Microsoft
- **[UUP dump](https://uupdump.net/)** — оригинальный образ Windows с серверов обновлений Microsoft

## Massgrave

[massgrave.dev](https://massgrave.dev/genuine-installation-media) — оригинальные образы Windows и Office с серверов Microsoft. Тот же Massgrave, что в разделе [Активация](../Windows-Setup/Activation).

## UUP dump

Собирает ISO из файлов обновлений Microsoft. Файлы оригинальные — в отличие от сборок с торрентов.

Зеркал у проекта нет — только `uupdump.net`.

### Как пользоваться

1. Выбрать сборку на [uupdump.net](https://uupdump.net/) → язык → редакцию → **Next**.
2. Метод — **Download and convert to ISO**.
3. Галочку **Include updates** не снимать: без неё соберётся базовая версия, а не выбранная.
4. **Create download package** → распаковать ZIP в пустую папку → запустить `uup_download_windows.cmd` от администратора.
5. Рядом появится `.ISO`.
