# Nasazení online databáze (Google Sheets + Apps Script)

Web běží na GitHub Pages a **nemá žádné klíče**. Mezi webem a tabulkou stojí
Google Apps Script, který běží pod tvým účtem, každý požadavek kontroluje a teprve
pak zapisuje. Tabulka zůstává soukromá. Celé to zabere asi 10 minut.

Skript (verze 2) obsluhuje **účty** (registrace, přihlášení) a **skóre všech 7 her**,
takže se dá hrát pod stejným účtem na telefonu i na počítači.

## 1. Tabulka a skript

1. Na <https://sheets.new> založ novou tabulku, např. `Brain Healing Games – DB`.
   **Nesdílej ji s nikým.** Listy `users` a `scores` si skript vytvoří sám.
2. V tabulce otevři **Extensions → Apps Script** (česky *Rozšíření → Apps Script*).
3. Smaž obsah `Code.gs` a vlož tam celý soubor [`apps-script/Code.gs`](../apps-script/Code.gs).
4. Ulož (Ctrl+S).

## 2. Nasazení jako webová aplikace

1. Vpravo nahoře **Deploy → New deployment**, ozubené kolo → **Web app**.
2. **Execute as:** *Me*. **Who has access:** *Anyone*.
   - „Anyone“ znamená, že kdokoli může *zavolat API*, ne že vidí tabulku.
     Tabulku čte a zapisuje jen skript.
3. **Deploy** → **Authorize access** → vyber účet → *Advanced → Go to … (unsafe)* → **Allow**.
   (Varování „neověřená aplikace“ je normální, je to tvůj vlastní skript.)
4. Zkopíruj **Web app URL** (končí na `/exec`).

Test: otevři URL v prohlížeči. Musí se ukázat
`{"ok":true,"service":"brain-healing-games","version":2}`.

## 3. Propojení s webem

1. Na GitHubu: **Settings → Secrets and variables → Actions → Variables → New repository variable**
   ([přímý odkaz](https://github.com/Dadruo/Brain-Healing-Games/settings/variables/actions)).
2. Název `LEADERBOARD_URL`, hodnota URL z kroku 2.4.
   (Proměnná, ne secret: URL je veřejná, volá ji každý prohlížeč.)
3. **Settings → Pages → Source: GitHub Actions** (pokud ještě není).
4. Spusť nasazení: merge do `main`, nebo **Actions → Deploy to GitHub Pages → Run workflow**.

Na hlavní stránce pak u žebříčku uvidíš „· online“.

Lokálně: zkopíruj `.env.example` na `.env.local`, vlož URL a spusť `npm run dev`.

## Úprava skriptu později

Po každé změně `Code.gs`: **Deploy → Manage deployments → (tužka) → Version: New version → Deploy**.
URL zůstane stejná.

## Co je chráněno

| Hrozba | Ochrana |
|---|---|
| Únik dat z tabulky | Tabulka není sdílená a web nemá klíče. Ukládá se jen přezdívka, solený hash a skóre. |
| Únik hesel | Heslo neopustí prohlížeč: ten z něj udělá PBKDF2 (150 000 kol). Server to ještě osolí náhodnou solí a zahashuje HMAC-SHA256 s tajným „pepřem“, který je jen ve skriptu. V tabulce tedy není nic, z čeho by šlo heslo zjistit. |
| Hádání hesla | Po 5 špatných pokusech se účet na 15 minut zamkne. Porovnání v konstantním čase. |
| Podvržení cizího účtu | Po přihlášení dostane prohlížeč token podepsaný HMAC (platí 30 dní). Bez něj nejde nic zapsat. |
| Vymyšlené skóre | Server si pamatuje, kdy hra začala, a odmítne skóre, které by nešlo stihnout (minimální čas na level) nebo je nereálně vysoké. Každá hra se počítá jen jednou (nejlepší výsledek běhu). |
| Vzorce / HTML v přezdívce | Přezdívka smí obsahovat jen písmena, číslice a `_ . -` a musí začínat písmenem nebo číslicí. Web vše vykresluje jako text. |
| Zahlcení API | Limity požadavků za minutu, omezená velikost požadavku, zámek při zápisu. |
| Cizí skript na webu (XSS) | Content-Security-Policy: smí běžet jen naše skripty a web smí mluvit jen s Google Apps Script. |

**Upřímně:** hra běží v prohlížeči hráče, takže 100% ochrana proti podvádění u žádné
webové hry neexistuje. Kontroly výše odfiltrují jednoduché podvody. Podezřelé řádky
můžeš v listu `scores` kdykoli smazat.
