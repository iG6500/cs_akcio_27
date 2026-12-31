/**
 * Chemical-Seed havi akció: rendelések fogadása Google-táblázatba, e-mail a telephelynek.
 * Telepítés: a repó README „Google-rendelés” része szerint.
 */

// ---- Beállítások: ezeket nézd át ----

// Melyik telephely rendelése hova menjen. Több cím vesszővel: 'a@ceg.hu, b@ceg.hu'
const CIMZETTEK = {
  'Újhartyán': 'rendeles@chemicalseed.hu',
  'Békés': 'rendelesbekes@chemicalseed.hu',
  'Jászfényszaru': 'rendelesjasz@chemicalseed.hu',
  'Kaba': 'rendeleskaba@chemicalseed.hu',
  'Kaposvár': 'rendeleskaposvar@chemicalseed.hu',
  'Pápa': 'rendelespapa@chemicalseed.hu',
  'Debrecen': 'rendeles@chemicalseed.hu',
};
// Aki minden rendelésről másolatot kap. Üresen hagyható.
const MASOLAT = '';
// Eddig az időpontig a telephelyek nem kapnak levelet: az értesítés a szkript tulajdonosának megy. Magyar idő szerint.
const INDULAS = '2027-01-01T00:00:00+01:00';
// Kapjon-e a vevő automatikus visszaigazolást
const VISSZAIGAZOLAS = true;

const TELEFON = {
  'Újhartyán': '+36305723319',
  'Békés': '+36302377403',
  'Jászfényszaru': '+36303732826',
  'Kaba': '+36303732631',
  'Kaposvár': '+36303731482',
  'Pápa': '+36307108904',
  'Debrecen': '+36309232465',
};

// ---- Innen nem kell módosítani ----

const LAP = 'Rendelések', ZONA = 'Europe/Budapest', FELADO = 'Chemical-Seed';
const FEJLEC = ['Rendelésszám', 'Beérkezett', 'Állapot', 'Telephely', 'Vezetéknév', 'Keresztnév', 'Telefonszám', 'E-mail',
  'Termékek', 'Nettó összeg (Ft)', 'Vevő megjegyzése', 'Kolléga megjegyzése', 'Értesítés', 'Azonosító'];
const ALLAPOTOK = ['Új', 'Felhívva', 'Megrendelve', 'Kiszállítva', 'Lemondva'];
// Védelem: ennyi rendelés jöhet egy óra alatt egy címről, illetve összesen
const ORANKENT_CIMROL = 5, ORANKENT_OSSZESEN = 100;

/** Egyszer kell lefuttatni: elkészíti a táblázatot, és elkéri az engedélyeket. */
function beallitas() {
  const hibas = Object.entries(CIMZETTEK).filter(([, c]) => !cimlistaJo(c)).map(([n]) => n);
  if (MASOLAT && !cimlistaJo(MASOLAT)) hibas.push('MASOLAT');
  if (hibas.length) throw new Error('Hiányzó vagy hibás e-mail-cím: ' + hibas.join(', '));
  const t = SpreadsheetApp.getActiveSpreadsheet();
  t.setSpreadsheetTimeZone(ZONA);
  PropertiesService.getScriptProperties().setProperty('tabla', t.getId());
  const l = t.getSheetByName(LAP) || t.insertSheet(LAP);
  l.getRange(1, 1, 1, FEJLEC.length).setValues([FEJLEC]).setFontWeight('bold').setBackground('#f9b115');
  l.setFrozenRows(1);
  const n = l.getMaxRows() - 1;
  l.getRange(2, 3, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ALLAPOTOK, true).build());
  l.getRange(2, 2, n, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  l.getRange(2, 10, n, 1).setNumberFormat('#,##0');
  l.getRange(2, 9, n, 1).setWrap(true);
  l.setColumnWidth(9, 380);
  l.hideColumns(FEJLEC.length);
  console.log('Kész. Napi levélkeretből maradt: ' + MailApp.getRemainingDailyQuota());
}

/** Próbarendelés a saját címedre: a telephelyek nem kapnak róla levelet. */
function proba() {
  const en = Session.getEffectiveUser().getEmail();
  const v = rogzit(ellenoriz({ azonosito: 'proba-' + Date.now(), honap: '2027-01', vezeteknev: 'Próba', keresztnev: 'Rendelés', telefon: '+36301234567',
    email: en, telephely: Object.keys(CIMZETTEK)[0], megjegyzes: 'Ez csak próba, törölhető', gdpr: true, ossz: 25000,
    tetelek: [{ db: 2, nev: 'Próbatermék', sku: 'PROBA-1', ar: 12500 }] }), en);
  console.log(JSON.stringify(v));
}

/** Az oldal ide küldi a rendelést. */
function doPost(e) {
  try {
    const nyers = (e && e.postData && e.postData.contents) || '';
    if (!nyers || nyers.length > 20000) return valasz({ ok: false, hiba: 'keres' });
    const adat = JSON.parse(nyers);
    if (adat.csapda) return valasz({ ok: true, szam: '' }); // robot: úgy teszünk, mintha sikerült volna
    const r = ellenoriz(adat);
    if (!r) return valasz({ ok: false, hiba: 'adat' });
    return valasz(rogzit(r));
  } catch (h) {
    console.error(h && h.stack || h);
    return valasz({ ok: false, hiba: 'szerver' });
  }
}

/** Böngészőben megnyitva ennyit mutat: így látszik, hogy él. */
function doGet() { return valasz({ ok: true, szolgaltatas: 'rendeles', telephelyek: Object.keys(CIMZETTEK) }); }

function valasz(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function emailJo(s) { return /^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[a-z]{2,}$/i.test(s) && s.length <= 120; }
function cimlistaJo(s) { return !!s && s.split(',').every(c => emailJo(c.trim())); }

/** Csak a várt mezőket engedi át, hosszkorláttal. Hibás adatnál null. */
function ellenoriz(a) {
  if (!a || typeof a !== 'object') return null;
  const sz = (x, max) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
  const penz = x => Number.isFinite(x) && x >= 0 && x < 1e9 ? Math.round(x) : 0;
  const r = { azonosito: sz(a.azonosito, 60), honap: sz(a.honap, 7), vezeteknev: sz(a.vezeteknev, 60), keresztnev: sz(a.keresztnev, 60), telefon: sz(a.telefon, 40),
    email: sz(a.email, 121), telephely: sz(a.telephely, 40), megjegyzes: sz(a.megjegyzes, 200), ossz: penz(a.ossz) };
  const t = Array.isArray(a.tetelek) ? a.tetelek : [];
  r.tetelek = t.slice(0, 100).map(x => ({ db: Math.floor(Number(x && x.db)), nev: sz(x && x.nev, 140), sku: sz(x && x.sku, 40), ar: penz(x && x.ar), eur: penz(x && x.eur), fix: !!(x && x.fix) }));
  const jo = a.gdpr === true && r.azonosito.length >= 8 && /^20\d\d-(0[1-9]|1[0-2])$/.test(r.honap) && r.vezeteknev && r.keresztnev && /\d.*\d.*\d.*\d/.test(r.telefon) && emailJo(r.email)
    && Object.prototype.hasOwnProperty.call(CIMZETTEK, r.telephely) && t.length >= 1 && t.length <= 100 && r.tetelek.every(x => x.db >= 1 && x.db <= 99 && x.nev);
  return jo ? r : null;
}

function rogzit(r, probaCim) {
  const zar = LockService.getScriptLock();
  zar.waitLock(10000);
  const proba_ = probaido();
  let lap, sor, szam;
  const tar = PropertiesService.getScriptProperties();
  try {
    lap = SpreadsheetApp.openById(tar.getProperty('tabla')).getSheetByName(LAP);
    // Ha a vevő megismétli a küldést, ugyanazt a rendelést nem vesszük fel kétszer
    const utolso = lap.getLastRow();
    if (utolso > 1) {
      const van = lap.getRange(2, FEJLEC.length, utolso - 1, 1).getValues().findIndex(x => String(x[0]) === r.azonosito);
      if (van >= 0) return { ok: true, szam: String(lap.getRange(van + 2, 1).getValue()), ismetelt: true };
    }
    if (!probaCim && !belefer(r.email)) return { ok: false, hiba: 'tulsok' };
    const kulcs = 'sorszam-' + r.honap, n = Number(tar.getProperty(kulcs) || 0) + 1;
    tar.setProperty(kulcs, String(n));
    szam = r.honap + '/' + String(n).padStart(3, '0');
    // Az aposztróf miatt a táblázat szövegnek veszi: képlet nem futhat le, a telefonszám eleji nulla megmarad
    const s = x => x ? "'" + x : '';
    sor = utolso + 1;
    if (sor > lap.getMaxRows()) lap.insertRowsAfter(lap.getMaxRows(), 100);
    lap.getRange(sor, 1, 1, FEJLEC.length).setValues([[s(szam), new Date(), ALLAPOTOK[0], s(r.telephely), s(r.vezeteknev), s(r.keresztnev), s(r.telefon), s(r.email),
      s(r.tetelek.map(tetelSzoveg).join('\n')), r.ossz || '', s(r.megjegyzes), '', '', s(r.azonosito)]]);
    SpreadsheetApp.flush();
  } finally { zar.releaseLock(); }
  // A rendelés innentől megvan: ha a levél nem megy el, a táblázatban látszik, és a vevő nem kap hibát
  let allapot;
  try { ertesit(r, szam, probaCim || (proba_ ? tulajdonos() : '')); allapot = !probaCim && proba_ ? 'Csak a tulajdonosnak (indulás előtt)' : 'Elküldve'; } catch (h) { allapot = 'NEM MENT EL: ' + (h && h.message || h); console.error(allapot); }
  if (VISSZAIGAZOLAS) {
    // Az utolsó 20 levelet a telephelyeknek tartjuk fenn
    try { if (MailApp.getRemainingDailyQuota() > 20) visszaigazol(r, szam, proba_); else allapot += ', vevőnek nem (napi keret)'; } catch (h) { allapot += ', vevőnek nem'; console.error(h); }
  }
  try { lap.getRange(sor, 13).setValue(allapot); } catch (h) { console.error(h); }
  return { ok: true, szam };
}

function probaido() { return Date.now() < Date.parse(INDULAS); }
function tulajdonos() { return Session.getEffectiveUser().getEmail(); }

function belefer(email) {
  const t = CacheService.getScriptCache(), a = 'c:' + email.toLowerCase(), b = 'mind', x = Number(t.get(a) || 0), y = Number(t.get(b) || 0);
  if (x >= ORANKENT_CIMROL || y >= ORANKENT_OSSZESEN) return false;
  t.put(a, String(x + 1), 3600); t.put(b, String(y + 1), 3600);
  return true;
}

function telSzep(t) { return t.replace(/^\+36(\d\d)(\d{3})(\d{4})$/, '06 $1 $2 $3'); }
/** Forint és euró együtt, például: 17 000 Ft + gép 48 990 EUR-tól */
function osszegSzoveg(r) {
  const g = r.tetelek.filter(x => x.eur), eur = g.reduce((a, x) => a + x.eur * x.db, 0);
  return [r.ossz && ezres(r.ossz) + ' Ft', eur && `gép ${ezres(eur)} EUR${g.every(x => x.fix) ? '' : '-tól'}`].filter(Boolean).join(' + ');
}
function ezres(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ' '); }
function tetelSzoveg(x) { return `${x.db} db ${x.nev}${x.sku ? ` (${x.sku})` : ''}${x.eur ? `, ${ezres(x.eur)} EUR${x.fix ? '' : '-tól'}/db` : x.ar ? `, ${ezres(x.ar)} Ft/db` : ', ára kérdéses'}`; }
function html(s) { return String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); }

function ertesit(r, szam, sajatCim) {
  // Ha van sajatCim, a levél csak oda megy, a telephelynek és a másolatnak nem
  const cimzett = sajatCim || CIMZETTEK[r.telephely], nev = `${r.vezeteknev} ${r.keresztnev}`, link = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('tabla')).getUrl();
  const adatok = [['Név', nev], ['Telefon', r.telefon], ['E-mail', r.email], ['Telephely', r.telephely], ['Megjegyzés', r.megjegyzes || '–'], ['Nettó összesen', osszegSzoveg(r) || 'telefonon']];
  const level = { to: cimzett, replyTo: r.email, name: FELADO + ' akció', subject: `${sajatCim ? 'CSAK NEKED, a telephely nem kapta meg: ' : ''}Új rendelés ${szam}: ${nev}, ${r.telephely}`,
    body: `Hívd vissza: ${r.telefon}\n\n${adatok.map(x => x.join(': ')).join('\n')}\n\nTermékek:\n${r.tetelek.map(tetelSzoveg).join('\n')}\n\nTáblázat: ${link}`,
    htmlBody: `<div style="font:16px/1.5 Arial,sans-serif;color:#111;max-width:600px"><p style="background:#f9b115;padding:14px 18px;margin:0;font-size:20px"><b>Új rendelés: ${html(szam)}</b></p>
<p>Hívd vissza: <a href="tel:${html(r.telefon.replace(/[^\d+]/g, ''))}"><b>${html(r.telefon)}</b></a></p>
<table cellpadding="4">${adatok.map(([a, b]) => `<tr><td style="color:#555">${a}</td><td><b>${html(b)}</b></td></tr>`).join('')}</table>
<p><b>Termékek</b></p><ul>${r.tetelek.map(x => `<li>${html(tetelSzoveg(x))}</li>`).join('')}</ul>
<p><a href="${html(link)}">Megnyitom a táblázatot</a>, és ott átállítom az állapotát.</p></div>` };
  if (MASOLAT && !sajatCim) level.cc = MASOLAT;
  MailApp.sendEmail(level);
}

/** Szándékosan nincs benne a vevő által beírt szöveg, hogy a címet ne lehessen kéretlen üzenetek küldésére használni. */
function visszaigazol(r, szam, proba_) {
  const db = r.tetelek.reduce((a, x) => a + x.db, 0), tel = telSzep(TELEFON[r.telephely]), ossz = osszegSzoveg(r);
  const sorok = [`Megkaptuk az összeállításodat (${db} db termék${ossz ? `, nettó ${ossz}` : ''}).`,
    `Rendelésszám: ${szam}`, 'Kollégánk hamarosan hív, és egyezteti veled, mit és mikorra tudunk szállítani. Most még nem kell fizetned.', `Ha sürgős, hívj minket: ${tel}`,
    'Ha nem te küldted, hagyd figyelmen kívül ezt a levelet.'];
  MailApp.sendEmail({ to: r.email, replyTo: proba_ ? tulajdonos() : CIMZETTEK[r.telephely], name: FELADO, subject: `Megkaptuk a rendelésed (${szam})`,
    body: `Szia!\n\n${sorok.join('\n\n')}\n\nChemical-Seed Kft.`,
    htmlBody: `<div style="font:16px/1.5 Arial,sans-serif;color:#111;max-width:600px"><p>Szia!</p>${sorok.map(x => `<p>${html(x)}</p>`).join('')}<p>Chemical-Seed Kft.</p></div>` });
}
