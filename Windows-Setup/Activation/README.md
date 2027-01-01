## Microsoft Activation Scripts (MAS)

[massgrave.dev](https://massgrave.dev/) — открытый активатор Windows и Office: HWID, Ohook, TSforge, Online KMS.

```
irm https://get.activated.win | iex
```

Команда выполняется в PowerShell. В открывшемся меню выбирается зелёный пункт. Исходники — [massgravel/Microsoft-Activation-Scripts](https://github.com/massgravel/Microsoft-Activation-Scripts).

## KMS вручную

Команды выполняются в PowerShell **от администратора**, по одной строке.

`/ipk` — поставить ключ, `/skms` — указать KMS-сервер, `/ato` — активировать.

### Pro

```
slmgr /ipk W269N-WFGWX-YVC9B-4J6C9-T83GX
slmgr /skms kms.digiboy.ir
slmgr /ato
```

Официальный GVLK для Windows 10/11 Pro. Держится 180 дней, продлевается само, пока сервер отвечает.

### Home

```
slmgr /ipk TX9XD-98N7V-6WMQ6-BX7FG-H8Q99
slmgr /skms kms.digiboy.ir
slmgr /ato
```

GVLK для Home Microsoft не публикует, ключ из списка KMS_VL_ALL. Живёт максимум 45 дней — для Home надёжнее MAS (HWID).

## Проверить

```
slmgr /xpr
```

Показывает, активирована ли система и на сколько.
