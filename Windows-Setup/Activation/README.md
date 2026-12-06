Команды выполняются в PowerShell **от администратора**, по одной строке.

`/ipk` — поставить ключ, `/skms` — указать KMS-сервер, `/ato` — активировать.

## Pro

```
slmgr /ipk W269N-WFGWX-YVC9B-4J6C9-T83GX
slmgr /skms kms.digiboy.ir
slmgr /ato
```

## Pro (если первый не сработал)

```
slmgr /ipk 8N67H-M3CY9-QT7C4-2TR7M-TXYCV
slmgr /skms kms.digiboy.ir
slmgr /ato
```

## Home

```
slmgr /ipk TX9XD-98N7V-6WMQ6-BX7FG-H8Q99
slmgr /skms kms.digiboy.ir
slmgr /ato
```

## Проверить

```
slmgr /xpr
```

Показывает, активирована ли система и на сколько.

## Microsoft Activation Scripts (MAS)

[massgrave.dev](https://massgrave.dev/) — открытый активатор Windows и Office: HWID, Ohook, TSforge, Online KMS.

```
irm https://get.activated.win | iex
```

Команда выполняется в PowerShell. В открывшемся меню выбирается зелёный пункт. Исходники — [massgravel/Microsoft-Activation-Scripts](https://github.com/massgravel/Microsoft-Activation-Scripts).
