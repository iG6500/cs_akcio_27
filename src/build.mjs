// Havi akció: a honapok/ÉÉÉÉ-HH.json fájlból elkészíti a teljes oldalt a dist/ mappába.
//   npm run build                       a mai naphoz tartozó, "kesz" állapotú hónap
//   npm run elonezet -- --honap 2027-02 egy vázlat megnézése (nem indexelhető, nem küld űrlapot)
import fs from 'node:fs';
import path from 'node:path';
import { bongeszo, foto, kivag, szelesseg } from './kepek.mjs';
import { nincsOldal, oldal, megosztoOldal, megosztoKep, szotar } from './sablon.mjs';

const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1] || true; };
const hiba = s => { console.error('\nHIBA: ' + s + '\n'); process.exit(1); };
let vazlatMod = process.argv.includes('--vazlat');
const cfg = JSON.parse(fs.readFileSync('beallitasok.json', 'utf8'));
// Közzétételkor a GitHub Pages valódi címe számít: a saját domain bekapcsolása után magától átáll
if (process.env.OLDAL_CIM) cfg.cim = process.env.OLDAL_CIM.replace(/^http:/, 'https:').replace(/\/+$/, '');
cfg.keresheto = !new URL(cfg.cim).hostname.endsWith('github.io'); // a Google csak a saját domaint indexelje
const maiNap = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date()), maiHonap = maiNap.slice(0, 7);

const fajlok = fs.readdirSync('honapok').filter(f => /^\d{4}-\d{2}\.json$/.test(f)).sort();
const betolt = f => {
  let h; try { h = JSON.parse(fs.readFileSync('honapok/' + f, 'utf8')); } catch (e) { hiba(`honapok/${f} nem olvasható: ${e.message}`); }
  return { ...h, id: f.slice(0, 7) };
};
const honapok = fajlok.map(betolt);
const kert = arg('honap');
const kiadott = honapok.filter(h => h.allapot === 'kesz' && (h.megjelenik || h.id + '-01') <= maiNap);
// Az első kész hónapig a legutolsó hónap látszik, mindig vázlatként: nem indexelhető, és az űrlap nem küld.
const indulasElott = !kert && !vazlatMod && !kiadott.length;
if (indulasElott) { vazlatMod = true; console.warn('FIGYELEM: még nincs kiadott hónap, vázlatot teszek ki.'); }
const akt = kert ? honapok.find(h => h.id === kert) : vazlatMod ? honapok.at(-1) : kiadott.at(-1);
if (!akt) hiba(kert ? `nincs honapok/${kert}.json` : 'nincs egyetlen hónap sem a honapok mappában');
if (akt.allapot !== 'kesz' && !vazlatMod) hiba(`${akt.id} még vázlat. Élesítéshez: "allapot": "kesz".`);
if (akt.id < maiHonap) console.warn(`FIGYELEM: a ${maiHonap} hónap még nincs kész, a ${akt.id} marad kint lejárt jelzéssel.`);

// Ellenőrzés: inkább ne épüljön meg az oldal, mint hogy hibás ár vagy kép kerüljön ki.
const skuk = new Set();
for (const t of akt.termekek) {
  const n = `${akt.id} / ${t.nev}`;
  if (!t.nev || !t.cikkszam) hiba(`${n}: hiányzik a név vagy a cikkszám`);
  if (skuk.has(t.cikkszam)) hiba(`${n}: kétszer szerepel a cikkszám (${t.cikkszam})`); skuk.add(t.cikkszam);
  if (!cfg.kategoriak[t.kategoria]) hiba(`${n}: ismeretlen kategória (${t.kategoria})`);
  for (const k of ['ar', 'regi']) if (t[k] !== undefined && !Number.isInteger(t[k])) hiba(`${n}: a(z) "${k}" egész szám legyen, pontok és Ft nélkül`);
  if (t.mennyisegi && !(t.mennyisegi.db > 1 && t.mennyisegi.ar < t.ar)) hiba(`${n}: a mennyiségi ár legyen kisebb az akciósnál, a db pedig legalább 2`);
  if (t.regi && !(t.ar < t.regi)) hiba(`${n}: a régi ár nem magasabb az akciósnál`);
}
for (const g of akt.gepek) if (!g.nev || !g.marka || !g.leiras || !g.kep || !Number.isInteger(g.ar_eur)) hiba(`${akt.id} / ${g.nev || 'gép'}: kell név, márka, leírás, kép és egész számos ar_eur`);
const kepek = [...new Set([...akt.termekek.flatMap(t => [t.kep, t.ajandek?.kep]), ...akt.gepek.map(g => g.kep), ...akt.hero].filter(Boolean))];
for (const k of kepek) if (!fs.existsSync('kepek/' + k)) hiba(`hiányzó kép: kepek/${k}`);

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('public', 'dist', { recursive: true });
fs.mkdirSync('dist/img'); fs.mkdirSync('dist/og');
const b = await bongeszo(), page = await b.newPage();
const meret = {};
for (const k of kepek) {
  const g = akt.gepek.find(g => g.kep === k), ki = `dist/img/${path.parse(k).name}.webp`;
  meret[k] = g?.foto ? await foto(page, 'kepek/' + k, ki) : await kivag(page, 'kepek/' + k, ki, g ? 1092 : 720, cfg.atlatszo_belso.includes(k));
}

const beagyaz = f => `data:${{ webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' }[f.split('.').pop()]};base64,${fs.readFileSync('dist/' + f, 'base64')}`;
const betuk = [['latin', 'U+0-FF'], ['latin-ext', 'U+100-2FF']].map(([n, r]) => [beagyaz(`betuk/sofia-sans-extra-condensed-${n}-wght-normal.woff2`), r]);
const cimMeret = async s => { const [sor, szo] = await szelesseg(page, betuk, [`${s.jelzo} akció`, s.jelzo]); return Object.assign(s, { sor, szo }); };

const sz = await cimMeret(szotar(akt, cfg, { vazlat: indulasElott || (vazlatMod && akt.allapot !== 'kesz'), meret }));
fs.writeFileSync('dist/index.html', oldal(sz)); fs.writeFileSync('dist/404.html', nincsOldal(sz));
fs.copyFileSync('src/stilus.css', 'dist/stilus.css'); fs.copyFileSync('src/app.js', 'dist/app.js');

// Megosztóképek (1200×630 linkelőnézet, 1080×1350 posztkép) és havi megosztólinkek.
// A korábbi hónapok linkje is él tovább: a látogató onnan mindig az aktuális akcióra jut.
for (const h of new Set([akt, ...kiadott])) {
  const hero = h.hero.filter(k => fs.existsSync('kepek/' + k));
  for (const k of hero) meret[k] ??= await kivag(page, 'kepek/' + k, `dist/img/${path.parse(k).name}.webp`, 720, cfg.atlatszo_belso.includes(k));
  const hsz = h === akt ? sz : await cimMeret(szotar({ ...h, hero }, cfg, { vazlat: sz.vazlat, meret }));
  for (const [nev, w, m] of h === akt ? [['', 1200, 630], ['-poszt', 1080, 1350]] : [['', 1200, 630]]) {
    await page.setViewportSize({ width: w, height: m });
    await page.setContent(megosztoKep(hsz, w, m, beagyaz)); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `dist/og/${h.id}${nev}.jpg`, type: 'jpeg', quality: 86 });
  }
  fs.mkdirSync('dist/' + h.id, { recursive: true });
  fs.writeFileSync(`dist/${h.id}/index.html`, megosztoOldal(hsz));
}
await b.close();
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${cfg.cim}/sitemap.xml\n`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${cfg.cim}/</loc><lastmod>${akt.id}-01</lastmod></url>\n</urlset>\n`);
fs.writeFileSync('dist/llms.txt', sz.llms);
console.log(`Kész: ${akt.id} (${akt.termekek.length} termék, ${akt.gepek.length} gép) → dist/`);
