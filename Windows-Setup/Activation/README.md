# Активация

## Microsoft Activation Scripts (MAS)

[massgrave.dev](https://massgrave.dev/) — открытый активатор Windows и Office: HWID, Ohook, TSforge, Online KMS.

```
irm https://get.activated.win | iex
```

Команда выполняется в PowerShell. В открывшемся меню выбирается зелёный пункт. Исходники — [massgravel/Microsoft-Activation-Scripts](https://github.com/massgravel/Microsoft-Activation-Scripts).

Для Windows — HWID: навсегда и на любой редакции, включая Home. Для Office — Ohook. Ручной KMS не нужен.

## Проверить

```
slmgr /xpr
```

Показывает, активирована ли система и на сколько.
