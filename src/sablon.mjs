import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { terkep, VETULET } from './terkep.mjs';

const HO = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
const nagy = s => s[0].toUpperCase() + s.slice(1);
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const szam = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const ft = n => szam(n) + '\u00a0Ft';
const tel = t => t.replace(/^\+36(\d\d)(\d{3})(\d{4})$/, '06\u00a0$1\u00a0$2\u00a0$3');
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const kepUt = k => `img/${k.replace(/\.\w+$/, '')}.webp`;
// A fájl tartalmából képzett változat a cím végén: módosítás után a böngésző nem a régi, elmentett fájlt használja
const valtozat = f => '?v=' + createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const kepCim = k => kepUt(k) + valtozat('kepek/' + k);
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

const IKON = {
  telefon: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  plusz: '<path d="M12 5v14M5 12h14"/>', minusz: '<path d="M5 12h14"/>', kereso: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  lista: '<path d="M3 4h2.5l2.2 11h10.6L20.5 8H6.3"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  le: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  ajandek: '<path d="M3 8h18v4H3zM5 12h14v9H5zM12 8v13M12 8C9.5 3.5 5.5 5 7.5 8M12 8c2.5-4.5 6.5-3 4.5 0"/>',
};
const ikon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IKON[n]}</svg>`;

// Saját rajz: teleszkópos rakodó oldalnézetben. A gém a fülke mögött fut, ezért előbb rajzoljuk.
const kerek = x => `<circle cx="${x}" cy="90" r="29" fill="#0c0c0c"/><g class="kerek"><circle cx="${x}" cy="91" r="22" fill="#343432" stroke="#6b6b67" stroke-width="4" stroke-dasharray="6 3.87"/><circle cx="${x}" cy="91" r="20" fill="#343432"/><circle cx="${x}" cy="91" r="12.5" fill="#f7b119"/><circle cx="${x}" cy="91" r="8" fill="#c98a08"/><path d="M${x} 81.500v19M${x - 9.5} 91h19" stroke="#f7b119" stroke-width="3"/><circle cx="${x}" cy="91" r="3.500" fill="#0c0c0c"/></g>`;
const RAKODO = `<svg viewBox="0 0 220 116" aria-hidden="true">
<path d="M170 52l18 4q8 2 9 10l3 28-9 2-5-23-17-5z" fill="#c98a08"/>
<path d="M12 33q1-6 8-5l152 23q5 1 4 6l-2 8q-1 4-6 3L16 45q-5-1-4-6z" fill="#f7b119"/><path d="M18 40l152 24" stroke="#c98a08" stroke-width="3"/><path d="M134 46l38 6-2 14-38-6z" fill="#ffc845"/>
<path d="M190 60h8l6 48h-9z" fill="#8c8c87"/><path d="M203 46h7q-8 34 9 69h-23q9-18 5-38z" fill="#d9d9d5"/><path d="M203 46h4q-8 34 6 69h-6q-10-34-4-69z" fill="#a3a39e"/>
<path d="M24 74h158v18H24z" fill="#3d3d3a"/>
<path d="M7 58q0-7 7-7h52v27h64l8-12q2-3 6-3h31q9 0 10 9l2 14H7z" fill="#f7b119"/><path d="M7 72h59v6h64l5-7h50l2 15H7z" fill="#c98a08" opacity=".55"/>
<path d="M15 58h22M15 63h22M15 68h22" stroke="#0c0c0c" stroke-width="2.500" stroke-linecap="round"/>
<path d="M176 68h8l1 8h-8z" fill="#fff"/>
<path d="M66 82V21Q66 8 79 8h25q9 0 12 8l18 46v20z" fill="#3d3d3a"/>
<path d="M72 48V22q0-8 8-8h5v34z" fill="#cfdde2"/><path d="M90 14h13q6 0 8 5l15 39q1 4-3 4H90z" fill="#e6eff2"/><path d="M90 40L103 14h7L90 54z" fill="#fff"/>
<path d="M72 53h13v24H72zM90 66h38v11H90z" fill="#f7b119"/><path d="M93 70h9" stroke="#0c0c0c" stroke-width="2.500" stroke-linecap="round"/>
<path d="M68 9q2-5 9-5h29q7 0 10 6z" fill="#f7b119"/><path d="M82 4V1q0-1 1-1h7q1 0 1 1v3z" fill="#ff7a1a"/>
${kerek(48)}${kerek(152)}</svg>`.replaceAll('.500', '.5');

// A kiemeltek szétszórva: minden harmadba jut egy, sorban véletlen helyre. Egy hónapon belül állandó a sorrend,
// hogy a visszatérő vevő ugyanott találja a termékeket. Négy oszloppal számol, egy kiemelt két helyet foglal.
function szetszor(lista, mag) {
  let x = [...mag].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const vel = n => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 3266489917) >>> 0; return (x >>> 8) % n; };
  const kiemelt = lista.filter(t => t.kiemelt), ki = lista.filter(t => !t.kiemelt), sorok = Math.max(1, Math.floor((ki.length + kiemelt.length * 2) / 4));
  let elozo = -1;
  kiemelt.forEach((t, i) => {
    const tol = Math.floor(i * sorok / kiemelt.length), ig = Math.floor((i + 1) * sorok / kiemelt.length), sor = tol + vel(Math.max(1, ig - tol));
    let hely = vel(3); if (hely === elozo) hely = (hely + 1 + vel(2)) % 3; elozo = hely;
    ki.splice(sor * 4 + hely - i, 0, t); // az előtte lévő kiemeltek egy-egy elemmel kevesebbet adnak
  });
  return ki;
}

export function szotar(h, cfg, { vazlat = false, meret = {} } = {}) {
  const [ev, ho] = h.id.split('-').map(Number), nev = HO[ho - 1], jelzo = nagy(nev) + 'i';
  const napok = new Date(ev, ho, 0).getDate();
  const termekek = h.termekek.map(t => ({ marka: '', ...t, id: slug(t.cikkszam), szazalek: t.regi ? Math.round((1 - t.ar / t.regi) * 100) : 0 }));
  const gepek = h.gepek.map(g => ({ ...g, id: 'gep-' + slug(g.nev) }));
  const max = Math.max(0, ...termekek.map(t => t.szazalek));
  const vege = `${nev} ${napok}-ig`;
  const tema = h.tema || 'alkatrészek és kiegészítők';
  const cim = `${jelzo} akció: ${tema} | Chemical-Seed`;
  const leiras = `${jelzo} akció a Chemical-Seednél: ${tema}, ${termekek.length} termék${max ? ` akár ${max}% kedvezménnyel` : ''}${gepek.length ? `, ${new Intl.ListFormat('hu').format([...new Set(gepek.map(g => g.marka))])} gépajánlat` : ''}. ${nagy(vege)} vagy a készlet erejéig.`;
  const llms = `# Chemical-Seed havi akció\n\n> ${leiras}\n\nEz az oldal minden hónapban megújul, a címe változatlan: ${cfg.cim}/\nAz árak nettó árak (+ ÁFA). Érvényesség: ${ev}. ${vege} vagy a készlet erejéig.\n\n## Termékek\n${termekek.map(t => `- ${`${t.marka} ${t.nev}`.trim()} (${t.cikkszam}): ${t.ar ? ft(t.ar) + ' + ÁFA' : 'ár kérésre'}`).join('\n')}${gepek.length ? `\n\n## Gépek\n${gepek.map(g => `- ${g.marka} ${g.nev}: ${szam(g.ar_eur)} ${eur(g)} + ÁFA`).join('\n')}` : ''}\n\n## Telephelyek\n${cfg.telephelyek.map(t => t.nev).join(', ')}\n`;
  return { h, cfg, vazlat, meret, ev, ho, nev, jelzo, napok, termekek, gepek, max, vege, tema, cim, leiras, llms, szin: h.szin || cfg.alapszin };
}

const fej = (s, ogUrl) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(s.cim)}</title>
<meta name="description" content="${e(s.leiras)}">
<link rel="canonical" href="${s.cfg.cim}/">
${s.vazlat || !s.cfg.keresheto ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="Chemical-Seed"><meta property="og:locale" content="hu_HU">
<meta property="og:title" content="${e(`${s.jelzo} akció${s.max ? `, akár −${s.max}%` : ''} | Chemical-Seed`)}">
<meta property="og:description" content="${e(s.leiras)}">
<meta property="og:url" content="${ogUrl}">
<meta property="og:image" content="${s.cfg.cim}/og/${s.h.id}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${e(`Chemical-Seed ${s.nev}i akció`)}">
<meta name="twitter:card" content="summary_large_image">`;

// Havi megosztólink: a Facebook az adott hónap képét és címét olvassa ki, az ember a fix oldalra jut.
export const megosztoOldal = s => `<!DOCTYPE html>
<html lang="hu"><head>
${fej(s, `${s.cfg.cim}/${s.h.id}/`)}
<script>location.replace('../' + location.search + location.hash)</script>
</head><body><p><a href="../">Tovább az aktuális akcióhoz</a></p></body></html>
`;

// Régi vagy elírt cím: a GitHub Pages bármilyen mélységben ezt adja, ezért teljes címekkel hivatkozik
export const nincsOldal = s => `<!DOCTYPE html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Ez az oldal nem található | Chemical-Seed</title><link rel="icon" href="${s.cfg.cim}/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${s.cfg.cim}/stilus.css${valtozat('src/stilus.css')}"></head>
<body class="nincs"><main><a class="logo" href="${s.cfg.cim}/"><img src="${s.cfg.cim}/logo.png" width="137" height="44" alt="Chemical-Seed"></a>
<h1>Ez az oldal már nincs itt</h1><p>Lehet, hogy egy korábbi akció linkje volt. Az aktuális ajánlatokat a főoldalon találod.</p>
<p><a class="gomb" href="${s.cfg.cim}/">Megnézem az akciókat</a></p><p>Vagy hívj minket: <a href="tel:${s.cfg.telefon.alkatresz}">${tel(s.cfg.telefon.alkatresz)}</a></p></main></body></html>
`;

function strukturalt(s) {
  const u = s.cfg.cim, vege = `${s.h.id}-${s.napok}`;
  return json({
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'Organization', '@id': u + '/#org', name: s.cfg.ceg, url: 'https://www.chemicalseed.hu/', logo: u + '/logo.png', telephone: s.cfg.telefon.alkatresz,
        location: s.cfg.telephelyek.map(t => ({ '@type': 'Place', name: 'Chemical-Seed ' + t.nev, ...(t.telefon && { telephone: t.telefon }), address: { '@type': 'PostalAddress', addressLocality: t.nev, addressCountry: 'HU' } })) },
      { '@type': 'WebSite', '@id': u + '/#site', url: u + '/', name: 'Chemical-Seed akció', inLanguage: 'hu', publisher: { '@id': u + '/#org' } },
      { '@type': 'CollectionPage', url: u + '/', name: s.cim, description: s.leiras, inLanguage: 'hu', isPartOf: { '@id': u + '/#site' },
        mainEntity: { '@type': 'ItemList', numberOfItems: s.termekek.length + s.gepek.length, itemListElement: [...s.termekek.map((t, i) => ({
          '@type': 'ListItem', position: i + 1, item: { '@type': 'Product', name: `${t.marka} ${t.nev}`.trim(), sku: t.cikkszam, image: `${u}/${kepUt(t.kep)}`, ...(t.marka && { brand: { '@type': 'Brand', name: t.marka } }),
            ...(t.ar && { offers: { '@type': 'Offer', url: `${u}/?t=${t.id}`, price: t.ar, priceCurrency: 'HUF', validFrom: s.h.id + '-01', priceValidUntil: vege, priceSpecification: { '@type': 'PriceSpecification', price: t.ar, priceCurrency: 'HUF', valueAddedTaxIncluded: false }, seller: { '@id': u + '/#org' } } }) } })),
        ...s.gepek.map((g, i) => ({ '@type': 'ListItem', position: s.termekek.length + i + 1, item: { '@type': 'Product', name: `${g.marka} ${g.nev}`, description: g.leiras, image: `${u}/${kepUt(g.kep)}`, brand: { '@type': 'Brand', name: g.marka },
          offers: { ...(g.ar_fix ? { '@type': 'Offer', price: g.ar_eur, validFrom: s.h.id + '-01', priceValidUntil: vege } : { '@type': 'AggregateOffer', lowPrice: g.ar_eur }), priceCurrency: 'EUR', url: u + '/#gepek', seller: { '@id': u + '/#org' } } } }))] } },
    ],
  });
}

const kep = (s, k, alt, extra = '') => { const m = s.meret[k] || {}; return `<img src="${kepCim(k)}" width="${m.w}" height="${m.h}" alt="${e(alt)}" ${extra}>`; };
const ar = t => t.ar
  ? `<span class="ar"><b>${ft(t.ar)}</b> <small>+ ÁFA</small></span>${t.regi ? `<span class="regi"><s>${ft(t.regi)}</s> listaár</span>` : ''}`
  : '<span class="ar"><b>Ár kérésre</b></span>';

const menny = t => t.mennyisegi && `${t.mennyisegi.db} db-tól ${ft(t.mennyisegi.ar)}/db`;
const hozzaad = (id, nev) => `<div class="leptet" data-leptet="${id}"><button type="button" class="gomb" data-be="${id}" aria-label="Hozzáadom: ${e(nev)}">Hozzáadom</button></div>`;

const termek = s => (t, i) => `<li class="termek${t.kiemelt ? ' kiemelt' : ''}" data-id="${t.id}">
  <button type="button" class="nyit" data-nyit="${t.id}" aria-haspopup="dialog">
    <span class="kep">${kep(s, t.kep, '', i > 3 ? 'loading="lazy"' : '')}${t.szazalek ? `<span class="szazalek">−${t.szazalek}%</span>` : ''}</span>
    <span class="nev">${t.marka ? `<span class="marka">${e(t.marka)}</span> ` : ''}${e(t.nev)}</span>
    <span class="cikk">${e(t.cikkszam)}</span>
    ${t.mennyisegi ? `<span class="plusz">${menny(t)}</span>` : ''}${t.feltetel ? `<span class="plusz">${e(t.feltetel)}</span>` : ''}${t.ajandek ? `<span class="plusz">${ikon('ajandek')} Ajándék: ${e(t.ajandek.nev)}</span>` : ''}
  </button>
  <div class="arak">${ar(t)}</div>
  ${hozzaad(t.id, t.nev)}
</li>`;

// Úgy osztja be a gépeket, hogy ne maradjon félig üres sor: előbb a nagyok kettesével, utána hármasával
const nagyok = n => n % 3 === 1 ? Math.min(4, n) : n % 3;
const eur = g => g.ar_fix ? 'EUR' : 'EUR-tól';
const gep = s => (g, i) => `<article class="gep${i < nagyok(s.gepek.length) ? ' nagy' : ''}${g.foto ? ' foto' : ''}" data-id="${g.id}">
  ${kep(s, g.kep, `${g.marka} ${g.nev}`, 'loading="lazy"')}
  <div>
    <h3>${e(g.marka)} ${e(g.nev)}</h3>
    <p>${e(g.leiras)}</p>
    <p class="ar"><b>${szam(g.ar_eur)}</b> <small>${eur(g)} + ÁFA</small></p>
    ${g.ajandek ? `<p class="plusz">${ikon('ajandek')} Ajándék: ${e(g.ajandek)}</p>` : ''}
    <div class="gombok">${hozzaad(g.id, g.nev)}${g.link ? `<a href="${e(g.link)}" target="_blank" rel="noopener">A gép részletei</a>` : ''}</div>
  </div>
</article>`;

export function oldal(s) {
  const { cfg } = s, kat = Object.entries(cfg.kategoriak).map(([k, v]) => [k, v.nev, s.termekek.filter(t => t.kategoria === k).length]).filter(x => x[2]);
  const kliens = {
    honap: s.h.id, napok: s.napok, nev: s.nev, vazlat: s.vazlat, goatcounter: cfg.goatcounter, mc: cfg.mailchimp, google: cfg.googleRendeles, tel: cfg.telefon.alkatresz, vetulet: VETULET, pontok: cfg.telephelyek.map(t => [t.nev, t.lat, t.lon]), helyek: Object.fromEntries(cfg.telephelyek.filter(t => t.telefon).map(t => [t.nev, t.telefon])),
    termekek: [...s.termekek.map(t => ({ id: t.id, nev: `${t.marka} ${t.nev}`.trim(), sku: t.cikkszam, kat: t.kategoria, kep: kepCim(t.kep), info: t.info, ar: t.ar, regi: t.regi, menny: t.mennyisegi, szazalek: t.szazalek, kiemelt: t.kiemelt, feltetel: t.feltetel, ajandek: t.ajandek && { nev: t.ajandek.nev, kep: t.ajandek.kep && kepCim(t.ajandek.kep) } })),
      ...s.gepek.map(g => ({ id: g.id, nev: `${g.marka} ${g.nev}`, sku: 'gép', kat: 'gep', kep: kepCim(g.kep), info: g.leiras, eur: g.ar_eur, fix: g.ar_fix, ajandek: g.ajandek && { nev: g.ajandek } }))],
  };
  return `<!DOCTYPE html>
<html lang="hu">
<head>
${fej(s, cfg.cim + '/')}
<meta name="theme-color" content="#0c0c0c">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="icon" href="favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preload" href="betuk/sofia-sans-extra-condensed-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="stilus.css${valtozat('src/stilus.css')}">
<style>:root{--ho:${s.szin};--sor:${s.sor.toFixed(3)};--szo:${s.szo.toFixed(3)}}</style>
<script type="application/ld+json">${strukturalt(s)}</script>
</head>
<body>
${s.vazlat ? '<p class="vazlat">Tervvázlat. Az árak és az érvényesség még nem élő ajánlat, az űrlap nem küld adatot.</p>' : ''}
<header class="fejlec"><div class="keret">
  <a class="logo" href="https://www.chemicalseed.hu/" aria-label="Chemical-Seed főoldal"><img src="logo.png" width="137" height="44" alt="Chemical-Seed"></a>
  <label class="kereso">${ikon('kereso')}<input type="search" id="kereso" placeholder="Név, márka vagy cikkszám" aria-label="Keresés a termékek között" autocomplete="off"></label>
  <a class="hivas" href="tel:${cfg.telefon.alkatresz}" data-hivas="fejlec" aria-label="Hívás: ${tel(cfg.telefon.alkatresz)}">${ikon('telefon')}<span>${tel(cfg.telefon.alkatresz)}</span></a>
  <button type="button" class="gomb kosar" data-kosar>${ikon('lista')}<span>Összeállításom</span><b id="db" hidden></b></button>
</div></header>
<p class="lejart" id="lejart" hidden>A ${s.nev}i akció lezárult, az új kínálat hamarosan itt lesz. Addig hívj minket: <a href="tel:${cfg.telefon.alkatresz}">${tel(cfg.telefon.alkatresz)}</a></p>
<main>
<section class="hero"><div class="keret">
  <div class="szoveg">
    <h1><span>${s.jelzo}</span> <span>akció</span></h1>
    <p>${e(s.h.bevezeto)}</p>
  </div>
  <div class="polc" aria-hidden="true">${s.h.hero.map(k => kep(s, k, '')).join('')}${s.max ? `<span class="matrica"><small>akár</small>−${s.max}%</span>` : ''}</div>
</div></section>
<section class="ido" id="ido" aria-label="Érvényesség"><div class="keret">
  <p class="tabla"><b>${nagy(s.vege)}</b> <span>vagy a készlet erejéig</span></p>
  <div class="palya"><span class="nyom"></span>
    <div class="rakodo" hidden>${RAKODO}<p class="teher" id="teher"></p></div>
  </div>
</div></section>

<section class="termekek keret" id="termekek">
  <div class="cimsor"><h2>${e(nagy(s.tema))}</h2><label class="rendez">Rendezés <select id="rendez"><option value="">Ajánlott sorrend</option><option value="szazalek">Legnagyobb kedvezmény</option><option value="olcso">Ár szerint növekvő</option><option value="draga">Ár szerint csökkenő</option></select></label></div>
  <div class="szurok" role="group" aria-label="Szűrés"><button type="button" data-szuro="" aria-pressed="true">Mind <span>${s.termekek.length}</span></button>${s.gepek.length ? `<a href="#gepek" id="gepekhez">Gépek <span>${s.gepek.length}</span> ${ikon('le')}</a>` : ''}${kat.map(([k, n, db]) => `<button type="button" data-szuro="${k}" aria-pressed="false">${n} <span>${db}</span></button>`).join('')}</div>
  <p id="talalat" role="status"></p>
  <ul class="racs">
${szetszor(s.termekek, s.h.id).map(termek(s)).join('\n')}
  </ul>
</section>
${s.gepek.length ? `
<section class="gepek" id="gepek" tabindex="-1" aria-label="A hónap gépajánlata"><div class="keret">
  <div class="cimsor"><h2>A hónap gépajánlata</h2><p>Gépértékesítés: <a href="tel:${cfg.telefon.gep}" data-hivas="gep">${tel(cfg.telefon.gep)}</a></p></div>
  ${s.gepek.map(gep(s)).join('\n')}
</div></section>` : ''}

<section class="menete"><div class="keret">
  <h2>Így megy</h2>
  <ol><li><h3>Összeállítod</h3><p>Hozzáadod, ami kell, és beállítod a darabszámot.${s.gepek.length ? ' Gép és termék mehet együtt.' : ''}</p></li><li><h3>Elküldöd</h3><p>Megadod az elérhetőséged és a hozzád közeli telephelyet. Most még nem fizetsz.</p></li><li><h3>Visszahívunk</h3><p>A telephely kollégája egyezteti veled a szállítást, a végleges árat és a fizetést.</p></li></ol>
</div></section>
<section class="telephelyek"><div class="keret">
  <div class="terkepes">
    <h2>Hol vagy? Bökj a térképre</h2>
    <p id="tavolsag" role="status">Megmutatjuk a hozzád legközelebbi telephelyet.</p>
    ${terkep(cfg.telephelyek)}
  </div>
  <ul>${cfg.telephelyek.map(t => `<li data-sor-hely="${t.nev}">
    <h3><button type="button" data-valaszt="${t.nev}" aria-pressed="false">${t.nev}</button></h3>
    ${t.telefon ? `<a class="szam" href="tel:${t.telefon}" data-hivas="${slug(t.nev)}">${tel(t.telefon)}</a>` : ''}
    <div class="tobb">${t.email ? `<a href="mailto:${t.email}">${t.email}</a>` : ''}${t.urlapon ? `<button type="button" class="gomb" data-hivjon="${t.nev}">Ez a telephely hívjon vissza</button>` : t.telefon ? '' : `<p>Alkatrész: <a href="tel:${cfg.telefon.alkatresz}" data-hivas="${slug(t.nev)}">${tel(cfg.telefon.alkatresz)}</a></p>`}</div>
  </li>`).join('')}</ul>
</div></section>

<section class="kerdesek"><div class="keret">
  <h2>Gyakori kérdések</h2>
  <div>
    <details><summary>Meddig érvényesek az árak?</summary><p>${s.ev}. ${s.vege}, vagy amíg a készlet tart. A következő hónapban új kínálat kerül ugyanerre a címre.</p></details>
    <details><summary>Megrendelésnek számít, ha elküldöm?</summary><p>Még nem. Kollégánk visszahív, és telefonon véglegesítitek a rendelést, a szállítást és a fizetés módját.</p></details>
    <details><summary>Bruttó vagy nettó árakat látok?</summary><p>Az árak nettó árak, az ÁFÁ-t nem tartalmazzák. A gépek ára euróban értendő.</p></details>
    <details><summary>Honnan tudom, hogy illik-e a gépemhez, amit választok?</summary><p>Kollégánk a visszahíváskor egyezteti veled a géptípust és a cikkszámot, mielőtt megrendeled.</p></details>
  </div>
</div></section>
</main>
<footer><div class="keret">
  <p>${e(cfg.ceg.replace(/\.$/, ''))}. A képek illusztrációk. Az ajánlat ${s.ev}. ${s.nev} 1. és ${s.napok}. között vagy a készlet erejéig érvényes.</p>
  <p><a href="${cfg.adatkezeles}" target="_blank" rel="noopener">Adatkezelési tájékoztató</a> <a href="${cfg.aszf}" target="_blank" rel="noopener">ÁSZF</a> <a href="https://www.chemicalseed.hu/">chemicalseed.hu</a></p>
</div></footer>

<button type="button" class="sav" id="sav" data-kosar hidden><span id="savDb"></span><b>Összeállításom</b></button>

<dialog id="reszlet" aria-labelledby="rNev"><button type="button" class="bezar" data-bezar aria-label="Bezárás">${ikon('x')}</button><div id="rTest"></div></dialog>

<dialog id="kosar" aria-labelledby="kCim"><button type="button" class="bezar" data-bezar aria-label="Bezárás">${ikon('x')}</button>
  <div class="lap" id="lap1">
    <h2 id="kCim">Összeállításom</h2>
    <ul id="kLista"></ul>
    <div class="ures" id="ures"><p>Még üres. Add hozzá, amire szükséged van, és egyben visszahívunk róla.</p><button type="button" class="gomb" data-bezar>Megnézem az akciókat</button></div>
    <div class="lablec" id="osszeg"><dl id="osszesen"></dl><button type="button" class="gomb" id="tovabb">Visszahívást kérek</button><p>Most még nem fizetsz. Visszahívunk, és egyeztetjük a szállítást és a fizetést.</p></div>
  </div>
  <form class="lap" id="urlap" novalidate hidden>
    <button type="button" class="szoveggomb" id="vissza">Vissza az összeállításhoz</button>
    <h2>Add meg az elérhetőséged</h2>
    <p id="rovid"></p>
    <div class="mezok">
      <label>Vezetéknév<input name="LNAME" autocomplete="family-name" required></label>
      <label>Keresztnév<input name="FNAME" autocomplete="given-name" required></label>
      <label class="szeles">Telefonszám<input name="PHONE" type="tel" autocomplete="tel" required></label>
      <label class="szeles">E-mail<input name="EMAIL" type="email" autocomplete="email" required></label>
      <label class="szeles">Melyik telephely hívjon?<select name="telephely" required><option value="">Válassz telephelyet</option>${cfg.telephelyek.filter(t => t.urlapon).map(t => `<option>${t.nev}</option>`).join('')}</select></label>
      <label class="szeles">Géptípus vagy megjegyzés, ha van<input name="megjegyzes" maxlength="80" placeholder="Például: JCB 541-70, 2018"></label>
      <label class="szeles pipas"><input type="checkbox" name="gdpr" required><span>Elolvastam és elfogadom az <a href="${cfg.adatkezeles}" target="_blank" rel="noopener">adatkezelési tájékoztatót</a>.</span></label>
    </div>
    <input name="weblap2" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>
    <p class="uzenet" id="uzenet" role="alert"></p>
    <button type="submit" class="gomb">Elküldöm az összeállítást</button>
  </form>
  <div class="lap" id="siker" hidden tabindex="-1"><h2>Megkaptuk, visszahívunk</h2><p id="sikerSzoveg"></p><button type="button" class="gomb" data-bezar>Vissza az akciókhoz</button></div>
</dialog>
<template id="ikonok">${ikon('plusz')}${ikon('minusz')}${ikon('x')}</template>
<script id="adat" type="application/json">${json(kliens)}</script>
<script src="app.js${valtozat('src/app.js')}" defer></script>
</body>
</html>
`;
}

export function megosztoKep(s, w, h, beagyaz) {
  const allo = h > w, f = (n, r) => `@font-face{font-family:C;font-weight:1 1000;src:url(${beagyaz(`betuk/sofia-sans-extra-condensed-${n}-wght-normal.woff2`)});unicode-range:${r}}`;
  const m = allo ? (w - 100) / Math.max(s.szo, 1.6) : (w - 84) / s.sor;
  return `<!DOCTYPE html><style>${f('latin', 'U+0-FF,U+2000-22FF')}${f('latin-ext', 'U+100-2FF')}
*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;background:${s.szin};color:#0c0c0c;font:800 40px/1 C;position:relative}
h1{font:900 ${Math.min(m, allo ? 440 : 330)}px/.8 C;letter-spacing:-.02em;padding:${allo ? '70px 50px 0' : '50px 40px 0'};${allo ? '' : 'white-space:nowrap'}}
.p{position:absolute;right:${allo ? 40 : 30}px;${allo ? 'left:40px;' : 'left:400px;'}bottom:${allo ? 160 : 30}px;height:${allo ? 520 : 330}px;display:flex;align-items:flex-end;justify-content:flex-end}
.p img{height:var(--m);width:auto;margin-left:-3%;min-width:0;object-fit:contain;filter:drop-shadow(0 14px 12px rgba(0,0,0,.28))}
.b{position:absolute;left:0;bottom:0;background:#0c0c0c;color:#fff;${allo ? 'width:100%;height:130px;padding:0 50px;display:flex;align-items:center;justify-content:space-between;font-size:54px' : 'width:370px;height:236px;padding:36px 40px;font-size:46px;border-top-right-radius:28px'}}
.b img{width:${allo ? 230 : 210}px;display:block;${allo ? '' : 'margin-bottom:34px'}}
.x{position:absolute;${allo ? 'right:60px;top:705px' : 'left:44px;top:300px'};background:#d6202b;color:#fff;font-size:${allo ? 150 : 72}px;font-weight:900;padding:.06em .18em .1em;border-radius:.12em;transform:rotate(-4deg)}.x small{font-size:.45em;font-weight:800}</style>
<h1>${s.jelzo}${allo ? '<br>' : ' '}akció</h1>
<div class="p">${s.h.hero.map((k, i) => `<img src="${beagyaz(kepUt(k))}" style="--m:${[100, 58, 50, 62, 52][i] || 50}%">`).join('')}</div>
${s.max ? `<div class="x"><small>akár</small> −${s.max}%</div>` : ''}
<div class="b"><img src="${beagyaz('logo.png')}">${nagy(s.vege)}</div>`;
}
