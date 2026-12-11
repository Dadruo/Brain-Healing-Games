# Nasazení online žebříčku (Google Sheets + Apps Script)

> ⚠️ **Odloženo.** Hry se teď ukládají jen lokálně. Skript v `apps-script/` je první verze pro starou hru
> a před nasazením ho upravíme pro účty a nové hry. Tento návod pak aktualizujeme.

Web běží na GitHub Pages a **nemá žádné klíče**. Mezi webem a tabulkou stojí
Google Apps Script, který běží pod tvým účtem, každý výsledek kontroluje a teprve
pak ho zapíše. Tabulka zůstává soukromá. Celé to zabere asi 10 minut.

## 1. Tabulka a skript

1. Na <https://sheets.new> založ novou tabulku, pojmenuj ji např. `Brain Games – žebříček`.
   **Nesdílej ji s nikým.** (Listy `sprint_25`, `sprint_40`, `sprint_60` si skript vytvoří sám.)
2. V tabulce otevři **Rozšíření → Apps Script**.
3. Smaž obsah `Code.gs` a vlož tam celý soubor [`apps-script/Code.gs`](../apps-script/Code.gs).
4. (Volitelné) V **Nastavení projektu** (ozubené kolo) zapni „Zobrazovat soubor manifestu
   appsscript.json“ a vlož obsah [`apps-script/appsscript.json`](../apps-script/appsscript.json).
5. Ulož (Ctrl+S).

## 2. Nasazení jako webová aplikace

1. Vpravo nahoře **Nasadit → Nové nasazení**.
2. Typ: **Webová aplikace**.
3. **Spustit jako:** *Já* (tvůj účet). **Kdo má přístup:** *Kdokoli*.
   - „Kdokoli“ znamená, že kdokoli může *zavolat API* – ne že vidí tabulku.
     Tabulku čte a zapisuje jen skript, a ten pustí dovnitř jen zkontrolovaný výsledek.
4. Klikni **Nasadit**, povol oprávnění (Google ukáže varování „neověřená aplikace“ –
   je to tvůj vlastní skript: *Rozšířené → Přejít na…*).
5. Zkopíruj **URL webové aplikace** (končí na `/exec`).

Test: otevři tu URL v prohlížeči. Musí se ukázat `{"ok":true,"service":"brain-healing-games"}`.

## 3. Propojení s webem

1. Na GitHubu v repu: **Settings → Secrets and variables → Actions → záložka Variables → New repository variable**.
2. Název: `LEADERBOARD_URL`, hodnota: URL z kroku 2.5.
   (Je to proměnná, ne secret – URL je stejně veřejná, protože ji volá prohlížeč.)
3. **Settings → Pages → Source: GitHub Actions** (pokud ještě není).
4. Spusť nasazení: **Actions → Deploy to GitHub Pages → Run workflow** (nebo stačí merge do `main`).

Na hlavní stránce dole pak uvidíš „Online žebříček je zapnutý“.

Lokálně: zkopíruj `.env.example` na `.env.local`, vlož URL a spusť `npm run dev`.

## Úprava skriptu později

Po každé změně `Code.gs`: **Nasadit → Spravovat nasazení → (tužka) → Verze: Nová verze → Nasadit**.
URL zůstane stejná.

## Co je chráněno a co ne (upřímně)

| Hrozba | Ochrana |
|---|---|
| Únik dat z tabulky | Tabulka není sdílená, web nemá klíče. Ukládá se jen přezdívka, skóre, čas a počet chyb – žádné e-maily ani hesla, takže i v nejhorším případě není co ukrást. |
| Vložení vzorce / HTML do tabulky přes přezdívku | Přezdívka musí začínat písmenem/číslicí, povolené jsou jen písmena, číslice, mezera, `_ . -`. Sloupec je formátovaný jako text. Web vše vykresluje jako text (React escapuje). |
| Podvržený čas („dohrál jsem za 1 s“) | Jednorázový token od serveru; server ví, kdy hra začala, a odmítne čas kratší, než skutečně uběhl (tolerance 4 s). Každé klepnutí musí mít lidsky možný odstup (≥ 90 ms). Token nejde použít dvakrát. |
| Zahlcení API | Globální limit požadavků za minutu, omezená velikost požadavku, zámek při zápisu. |
| Cizí skript na webu (XSS) | Content-Security-Policy: smí běžet jen naše skripty a web smí mluvit jen s Google Apps Script. |

**Limit:** hra běží v prohlížeči hráče, takže 100% ochrana proti podvádění u žádné
webové hry neexistuje. Zkušený člověk může napsat bota, který klepá „lidsky“.
Ochrana výše odfiltruje všechny jednoduché podvody; podezřelé řádky můžeš
v tabulce kdykoli ručně smazat.
