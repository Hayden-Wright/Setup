# Образы Windows

Только оригинальные файлы Microsoft: без сборок, репаков и торрентов.

| Источник | Что даёт |
|---|---|
| [Massgrave](https://massgrave.dev/genuine-installation-media) | Windows и Office с серверов Microsoft |
| [UUP dump](https://uupdump.net/) | Windows, ISO из файлов обновлений |

## <img src="https://www.google.com/s2/favicons?domain=massgrave.dev&sz=64" width="22"> Massgrave

<img src="massgrave-card.jpg" width="100%" alt="Massgrave">

[massgrave.dev](https://massgrave.dev/genuine-installation-media) — оригинальные образы Windows и Office с серверов Microsoft. Тот же Massgrave, что в разделе [Активация](../Windows-Setup/Activation).

## <img src="https://www.google.com/s2/favicons?domain=uupdump.net&sz=64" width="22"> UUP dump

<img src="uup-cover.jpg" width="100%" alt="UUP dump">

Собирает ISO из файлов обновлений Microsoft. Файлы оригинальные — в отличие от сборок с торрентов.

Зеркал у проекта нет — только `uupdump.net`.

### Как пользоваться

1. Выбрать сборку на [uupdump.net](https://uupdump.net/) → язык → редакцию → **Next**.
2. Метод — **Download and convert to ISO**.
3. Галочку **Include updates** не снимать: без неё соберётся базовая версия, а не выбранная.
4. **Create download package** → распаковать ZIP в пустую папку → запустить `uup_download_windows.cmd` от администратора.
5. Рядом появится `.ISO`.
