# Chemical-Seed havi akció

Egy fix cím, havonta cserélt kínálat. Minden hónap egy adatfájl: `honapok/ÉÉÉÉ-HH.json`. Az oldal, a Google-adatok és a megosztóképek ebből épülnek.

## Havi teendő

1. Másold le az előző hónap fájlját, például `honapok/2027-02.json` néven.
2. Írd át a `termekek`, `gepek`, `hero`, `bevezeto` és `tema` részt. A `tema` a terméklista címe, és a Google-címben is ez áll. Az ár egész szám (`115000`), a százalékot az oldal számolja. Gépnél az `ar_eur` „-tól” árként jelenik meg, `"ar_fix": true` esetén pontos árként; a `"foto": true` terepi fotót jelent, ennél a kép kitölti a keretet.
3. Az új képeket tedd a `kepek/` mappába: JPG, fehér háttér. A hátteret a rendszer leveszi.
4. Ha minden végleges: `"allapot": "kesz"`. A következő hónapot előre is felteheted, csak a hónap elején jelenik meg. Ha már előbb látszódjon: `"megjelenik": "2027-01-28"`; az érvényesség ekkor is a hónap 1-jén kezdődik.
5. A Facebookra a havi linket tedd ki: `…/2027-02/`. Kiposztolás előtt nézd meg a [Facebook Sharing Debuggerben](https://developers.facebook.com/tools/debug/).

A posztkép (1080×1350) itt lesz: `…/og/2027-02-poszt.jpg`.

## Termék mezői

| Mező | Kötelező | Mire való |
|---|---|---|
| `nev`, `cikkszam`, `kategoria`, `kep` | igen | alapadatok; a kategóriák a `beallitasok.json`-ban vannak |
| `marka`, `info` | | márka, egysoros kiegészítés |
| `ar`, `regi` | | nettó ár és listaár; `ar` nélkül „Ár kérésre” |
| `mennyisegi` | | `{ "db": 2, "ar": 3995 }`: ennyi darabtól ez az egységár, az összeállítás magától számol vele |
| `feltetel` | | egyéb feltétel szövegesen |
| `ajandek` | | `{ "nev": "…", "kep": "….jpg" }` |
| `kiemelt` | | `true`: dupla széles, sárga csempe; hónaponként 3 javasolt, az oldal magától szétszórja őket |

A `hero` 3–4 képnevet vár, az első lesz a legnagyobb. A nyitókép alapból a cég sárgája; egy-egy hónapban a `"szin": "#…"` felülírja.
Ha egy kép belsejében fehér folt marad (például tömlőhurokban), vedd fel az `atlatszo_belso` listára.

## Telephelyek

A `beallitasok.json` `telephelyek` listájában vannak. A `lat` és `lon` a térképpont helye, a `felirat` a név iránya (`jobb`, `bal`, `fent`). Amelyiknél nincs `"urlapon": true`, azt az űrlap nem kínálja fel.

## Google-rendelés

A `google/rendeles.gs` a rendelést új sorként egy Google-táblázatba írja, és e-mailt küld a választott telephelynek. Amíg a `beallitasok.json` `googleRendeles` értéke üres, csak a Mailchimp kap adatot; ha ki van töltve, mindkettő.

1. Új Google-táblázat → Bővítmények → Apps Script, ide kerül a `rendeles.gs` teljes tartalma.
2. Az elején átnézendők a címzettek és az `INDULAS` időpontja. Addig a telephelyek helyett a szkript tulajdonosa kapja az értesítést.
3. Futtatás: `beallitas` (engedélykérés, táblázat elkészítése), majd `proba` (próbarendelés a saját címre).
4. Telepítés → Új telepítés → Webalkalmazás. Futtatás: saját nevemben; hozzáférés: bárki.
5. A kapott `https://script.google.com/macros/s/…/exec` cím a `googleRendeles` értéke.

A szkript későbbi módosításakor: Telepítés → Telepítések kezelése → szerkesztés → Új verzió. Így a cím nem változik.

## Linkek

| Cím | Mire |
|---|---|
| `/` | hirdetés, QR-kód, aláírás, Google: mindig az aktuális hónap |
| `/2027-01/` | Facebook-poszt: megőrzi a havi képet, a látogatót a `/` címre viszi |
| `/?t=729-10629` | egy termék ablakát nyitja meg |

## Helyi előnézet

```bash
npm install
npm run elonezet -- --honap 2027-01
npx serve dist
```

Az előnézet nem indexelhető, és az űrlapja nem küld adatot.

## Élesítés

A `.github/workflows/oldal.yml` a `main` ág minden módosításakor és naponta 9 óra után újraépíti az oldalt. Hibás ár vagy hiányzó kép esetén leáll, és a régi oldal marad kint. Az első kész hónapig a vázlat látszik „Tervvázlat” jelzéssel, a keresőktől elrejtve.

Egyszeri beállítás: Settings → Pages → Source: GitHub Actions, majd a saját domain átvétele a `cs_advent` repóból. A következő közzététel magától átveszi az új címet. A Google csak a saját domainen indexelheti az oldalt, a `github.io` címen nem.
