const A = JSON.parse(document.getElementById('adat').textContent);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const T = new Map(A.termekek.map(t => [t.id, t]));
const el = (tag, o = {}, ...gy) => { const n = Object.assign(document.createElement(tag), o); n.append(...gy.filter(Boolean)); return n; };
const szam = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), ft = n => szam(n) + '\u00a0Ft';
const IK = [...$('#ikonok').content.children], ikon = i => IK[i].cloneNode(true); // 0 plusz, 1 mínusz, 2 x
const tel = t => t.replace(/^\+36(\d\d)(\d{3})(\d{4})$/, '06 $1 $2 $3');

/* Mérés: minden esemény a hónappal kezdődik, így egy statisztikában hasonlíthatók a hónapok. */
function esemeny(nev) { if (!A.vazlat) window.goatcounter?.count?.({ path: `${A.honap}/${nev}`, title: nev, event: true }); }
if (A.goatcounter && !A.vazlat) { const s = el('script', { async: true, src: 'https://gc.zgo.at/count.js' }); s.dataset.goatcounter = A.goatcounter; document.head.append(s); }

/* Érvényesség és idősáv, magyar idő szerint. Vázlatban a hónap 12. napját mutatja; más nap: ?nap=25 */
let lejart = false;
{
  const proba = A.vazlat && +new URLSearchParams(location.search).get('nap');
  const ma = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date()), ho = A.vazlat ? A.honap : ma.slice(0, 7), nap = A.vazlat ? proba || 12 : +ma.slice(8);
  const ido = $('#ido');
  if (ho <= A.honap) { // a hónap elseje előtt a rakodó a sáv elején áll, és az indulásig számol vissza
    const [e, h] = A.honap.split('-'), elott = ho < A.honap, m = elott ? Math.round((Date.UTC(e, h - 1, 1) - Date.parse(ma)) / 864e5) : A.napok - nap;
    $('#teher').replaceChildren(...(m ? [el('b', { textContent: m }), el('span', { textContent: elott ? 'nap múlva indul' : 'nap van hátra' })] : ['Utolsó nap']));
    ido.style.setProperty('--arany', elott ? 0 : (nap - 1) / (A.napok - 1));
    ido.querySelector('.rakodo').hidden = false; ido.classList.add('indul');
  } else {
    lejart = true; $('#lejart').hidden = false; ido.hidden = true;
    $$('.leptet,.kosar').forEach(b => b.hidden = true);
  }
}

/* Összeállítás: { azonosító: darab }, hónapon belül megmarad a böngészőben */
const kulcs = 'cs-osszeallitas-' + A.honap;
let kosar = {};
try { for (const [i, n] of Object.entries(JSON.parse(localStorage.getItem(kulcs)) || {})) if (T.has(i) && n > 0 && !lejart) kosar[i] = Math.min(99, n | 0); } catch {}
const egysegar = (t, n) => t.menny && n >= t.menny.db ? t.menny.ar : t.ar;
const darab = () => Object.values(kosar).reduce((a, b) => a + b, 0);

function allit(id, n) {
  const uj = !kosar[id] && n > 0;
  if (n > 0) kosar[id] = Math.min(99, n); else delete kosar[id];
  if (uj) esemeny('hozzaad-' + id);
  frissit();
}
/* Hozzáadáskor a termék képe ívben a kosárba repül. A jelvény száma csak érkezéskor nő. */
let uton = 0;
function jelveny() { const n = darab() - uton; $('#db').hidden = n < 1; $('#db').textContent = n; }
function repul(d) {
  const kep = d?.closest('li,article,#reszlet')?.querySelector('img'), cel = [$('.kosar'), $('#sav')].find(x => x.offsetWidth);
  const bumm = () => { cel?.classList.remove('bumm'); void cel?.offsetWidth; cel?.classList.add('bumm'); };
  if (!kep || !cel || !CSS.supports('offset-path', 'path("M0 0")') || matchMedia('(prefers-reduced-motion:reduce)').matches) return bumm();
  const a = kep.getBoundingClientRect(), c = (cel.querySelector('svg') || cel).getBoundingClientRect(), m = Math.min(a.width, a.height, 260);
  const x = a.left + a.width / 2, y = a.top + a.height / 2, X = c.left + c.width / 2, Y = c.top + c.height / 2, dx = X - x, dy = Y - y, tav = Math.hypot(dx, dy);
  // Lefelé (telefon) feldobja, felfelé (fejléc) oldalra kihajló ívet ír le
  const [px, py] = dy > 0 ? [x + dx / 2, y - 170] : [x + dx / 2 + Math.sign(dx || 1) * dy * .4, Math.max(Y, y + dy / 2 - Math.abs(dx) * .4)]; // a kosárnál feljebb nem megy, így nem fut ki a képből
  const r = el('img', { className: 'repulo', src: kep.src, alt: '', popover: 'manual' });
  r.style.cssText = `width:${m}px;height:${m}px;offset-path:path("M${x} ${y}Q${px} ${py} ${X} ${Y}")`;
  document.body.append(r); r.showPopover?.(); // a felső rétegben a termékablak fölött is látszik
  uton++; jelveny();
  const kesz = () => { if (!r.isConnected) return; r.remove(); uton--; jelveny(); bumm(); };
  r.animate([{ offsetDistance: '0%', transform: 'scale(1)' }, { transform: 'scale(.8) rotate(-8deg)', offset: .35 }, { offsetDistance: '100%', transform: `scale(${30 / m}) rotate(12deg)` }],
    { duration: Math.min(950, 600 + tav * .3), easing: 'cubic-bezier(.45,.05,.6,.95)', fill: 'forwards' }).finished.then(kesz, kesz);
}
function szamlalo(id) {
  const n = kosar[id], nev = T.get(id).nev;
  const g = (i, d, cimke) => { const b = el('button', { type: 'button', onclick: ev => { const hol = ev.currentTarget.closest('[data-leptet],li')?.dataset, d2 = d > 0 ? '+' : '-'; const lep = ev.currentTarget.closest('[data-leptet]'), volt = kosar[id]; allit(id, volt + d); if (d > 0 && kosar[id] > volt) repul(lep); fokusz(hol, id, d2); } }, ikon(i)); b.setAttribute('aria-label', cimke + nev); b.dataset.d = d > 0 ? '+' : '-'; return b; };
  const s = el('b', { textContent: n + ' db' }); s.setAttribute('aria-live', 'polite');
  return el('div', { className: 'szamlalo' }, g(1, -1, 'Eggyel kevesebb: '), s, g(0, 1, 'Eggyel több: '));
}
// Az újrarajzolás után a billentyűzet-fókusz ugyanazon a gombon marad
function fokusz(hol, id, d) { const gyoker = hol?.sor ? $(`#kLista [data-sor="${id}"]`) : [...$$(`[data-leptet="${id}"]`)].at($('#reszlet').open ? -1 : 0); (gyoker?.querySelector(`[data-d="${d}"]`) || gyoker?.querySelector('button') || $('#kosar[open] .bezar'))?.focus(); }

function frissit() {
  try { localStorage.setItem(kulcs, JSON.stringify(kosar)); } catch {}
  $$('[data-leptet]').forEach(d => {
    const id = d.dataset.leptet;
    if (kosar[id]) d.replaceChildren(szamlalo(id));
    else { const b = el('button', { type: 'button', className: 'gomb', textContent: 'Hozzáadom', onclick: () => { allit(id, 1); repul(d); d.querySelector('[data-d="+"]').focus({ preventScroll: true }); } }); b.setAttribute('aria-label', 'Hozzáadom: ' + T.get(id).nev); d.replaceChildren(b); }
  });
  let ossz = 0, sporol = 0, kerdeses = 0, eur = 0, tol = ' EUR';
  const sorok = Object.entries(kosar).map(([id, n]) => {
    const t = T.get(id), ar = egysegar(t, n);
    if (t.eur) { eur += t.eur * n; if (!t.fix) tol = ' EUR-tól'; } else if (ar) { ossz += ar * n; if (t.regi) sporol += (t.regi - ar) * n; } else kerdeses++;
    const le = el('button', { type: 'button', className: 'le', onclick: () => { allit(id, 0); $('#kosar .bezar').focus(); } }, ikon(2)); le.setAttribute('aria-label', 'Törlöm: ' + t.nev);
    const li = el('li', {}, el('img', { src: t.kep, alt: '' }),
      el('strong', { textContent: t.nev }, el('small', { textContent: t.eur ? szam(t.eur) + (t.fix ? ' EUR' : ' EUR-tól') : ar ? ft(ar) + '/db' + (ar !== t.ar ? ' mennyiségi áron' : '') : 'Az árat telefonon mondjuk' }), t.ajandek && el('small', { textContent: 'Ajándék: ' + t.ajandek.nev })),
      le, szamlalo(id), el('span', { className: 'reszossz', textContent: t.eur ? szam(t.eur * n) + (t.fix ? ' EUR' : ' EUR-tól') : ar ? ft(ar * n) : '' }));
    li.dataset.sor = id; return li;
  });
  $('#kLista').replaceChildren(...sorok);
  const sor = (a, b, fo = '') => [el('dt', { className: fo, textContent: a }), el('dd', { className: fo, textContent: b })];
  $('#osszesen').replaceChildren(...[sporol && sor('Megtakarítás a listaárhoz képest', ft(sporol)), kerdeses && sor('Árat kérsz rá', kerdeses + ' tétel'), eur && sor('Gépek, nettó', szam(eur) + tol, ossz ? '' : 'fo'), (ossz || !eur) && sor('Nettó összesen', ossz ? ft(ossz) : 'telefonon', 'fo')].filter(Boolean).flat());
  const db = darab();
  $('#ures').hidden = !!db; $('#osszeg').hidden = !db; $('#sav').hidden = !db; jelveny();
  $('#savDb').textContent = `${db} db${ossz ? ', ' + ft(ossz) : ''}`;
  $('#rovid').textContent = `${db} db termék${ossz ? `, nettó ${ft(ossz)}` : ''}${eur ? `, gép: ${szam(eur)}${tol}` : ''}`;
}

/* Keresés, szűrés, rendezés */
let kat = '';
const sima = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), racs = $('.racs'), alap = [...racs.children];
const kereso = $('#kereso'), gepSor = $$('.gep');
let gepDb = 0, termekDb = 0;
function lista() {
  const szavak = sima(kereso.value).split(/\s+/).filter(Boolean), r = $('#rendez').value;
  const ar = li => T.get(li.dataset.id).ar, rend = { szazalek: (a, b) => T.get(b.dataset.id).szazalek - T.get(a.dataset.id).szazalek, olcso: (a, b) => (ar(a) || 1e12) - (ar(b) || 1e12), draga: (a, b) => (ar(b) || 0) - (ar(a) || 0) }[r];
  const egyezik = t => { const sz = sima(`${t.nev} ${t.sku} ${t.sku.replace(/\W/g, '')} ${t.info || ''}`); return szavak.every(w => sz.includes(w)); };
  const talalt = alap.filter(li => { const t = T.get(li.dataset.id); return (!kat || t.kat === kat) && egyezik(t); });
  // A gépeket csak a keresés szűri, a kategóriagombok nem
  gepSor.forEach(g => g.hidden = !egyezik(T.get(g.dataset.id)));
  gepDb = gepSor.filter(g => !g.hidden).length; termekDb = talalt.length;
  if (gepSor.length) $('#gepek').hidden = $('#gepekhez').hidden = !gepDb;
  // Szűrve vagy rendezve minden csempe egyforma, hogy a sorok teljesek maradjanak
  const tiszta = !kat && !szavak.length && !r;
  const tesz = () => { racs.replaceChildren(...(rend ? talalt.sort(rend) : talalt)); alap.forEach(li => li.classList.toggle('kiemelt', tiszta && !!T.get(li.dataset.id).kiemelt)); };
  tesz();
  const db = [termekDb && `${termekDb} termék`, szavak.length && gepDb && `${gepDb} gép`].filter(Boolean).join(' és ');
  $('#talalat').textContent = tiszta ? '' : db ? db : 'Erre nincs találat a havi akcióban. Hívj minket, lehet, hogy raktáron van: ' + tel(A.tel);
}
$$('[data-szuro]').forEach(b => b.onclick = () => { kat = b.dataset.szuro; esemeny('szuro-' + (kat || 'mind')); $$('[data-szuro]').forEach(x => x.setAttribute('aria-pressed', x === b)); lista(); });
$('#rendez').onchange = lista;
// Ha csak gép felel meg a keresésnek, a gépekhez görget
const talalatHely = () => termekDb || !gepDb ? $('#termekek') : $('#gepek');
// A #gepek nem marad a címben, különben minden frissítés a gépekhez ugrana
if (gepSor.length) $('#gepekhez').onclick = ev => { ev.preventDefault(); esemeny('szuro-gep'); $('#gepek').scrollIntoView(); $('#gepek').focus({ preventScroll: true }); };
if (location.hash === '#gepek') addEventListener('load', () => setTimeout(() => history.replaceState(history.state, '', location.pathname + location.search)));
let keresIdo; kereso.oninput = () => { lista(); clearTimeout(keresIdo); keresIdo = setTimeout(() => { if (kereso.value) { esemeny('kereses'); const hely = talalatHely(), y = hely.getBoundingClientRect().top; if (y > 160 || y < -200) hely.scrollIntoView(); } }, 350); };
kereso.onkeydown = e => { if (e.key === 'Enter') { kereso.blur(); talalatHely().scrollIntoView(); } };

/* A böngésző vissza gombja (telefonon a visszahúzás) először a nyitott ablakot zárja be, nem az oldalról visz el */
if (history.state?.ablak) history.replaceState(null, '');
function ablak(d) { $(d).showModal(); history.pushState({ ablak: 1 }, ''); }
$$('dialog').forEach(d => d.addEventListener('close', () => { if (history.state?.ablak) history.back(); }));
addEventListener('popstate', () => $$('dialog[open]').forEach(d => d.close()));

/* Termékrészletek */
function nyit(id) {
  const t = T.get(id); if (!t || t.eur) return;
  esemeny('termek-' + id);
  const lep = el('div', { className: 'leptet', hidden: lejart }); lep.dataset.leptet = id;
  $('#rTest').replaceChildren(
    el('div', { className: 'kep' }, el('img', { src: t.kep, alt: t.nev })),
    el('div', { className: 'rSzoveg' },
      el('h2', { id: 'rNev', textContent: t.nev }),
      el('p', { className: 'cikk', textContent: 'Cikkszám: ' + t.sku }),
      t.info && el('p', { textContent: t.info }),
      el('p', { className: 'ar' }, el('b', { textContent: t.ar ? ft(t.ar) : 'Ár kérésre' }), t.ar && el('small', { textContent: ' + ÁFA' })),
      t.regi && el('p', { className: 'cikk' }, el('s', { textContent: ft(t.regi) }), ` listaár, −${t.szazalek}%`),
      t.menny && el('p', { className: 'plusz', textContent: `${t.menny.db} db-tól ${ft(t.menny.ar)}/db` }),
      t.feltetel && el('p', { className: 'plusz', textContent: t.feltetel }),
      t.ajandek && el('div', { className: 'aj' }, t.ajandek.kep && el('img', { src: t.ajandek.kep, alt: '' }), el('span', { textContent: 'Ajándék: ' + t.ajandek.nev })),
      lep));
  frissit(); ablak('#reszlet');
}
$$('[data-nyit]').forEach(b => b.onclick = () => nyit(b.dataset.nyit));
$('#reszlet').onclose = () => $('#rTest').replaceChildren();

/* Telephelyek: bökésre a legközelebbit választja. A hely csak a böngészőben marad, sehová nem küldjük. */
let hivo = '';
const V = A.vetulet, xy = (lat, lon) => [(lon - V.x0) * V.kx, (V.y0 - lat) * V.ky];
function km(la1, lo1, la2, lo2) { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); }
function telephely(nev, honnan) {
  $$('.hely').forEach(g => g.classList.toggle('aktiv', g.dataset.hely === nev));
  $$('[data-sor-hely]').forEach(l => { const be = l.dataset.sorHely === nev; l.classList.toggle('aktiv', be); l.classList.toggle('elore', be && !!honnan); l.querySelector('[data-valaszt]').setAttribute('aria-pressed', be); });
  $('#itt').toggleAttribute('hidden', !honnan); $('#ut').setAttribute('d', '');
  if (honnan) {
    const [x, y] = xy(...honnan), p = A.pontok.find(p => p[0] === nev), [a, b] = xy(p[1], p[2]), t = Math.round(km(...honnan, p[1], p[2]));
    $('#itt').setAttribute('transform', `translate(${x} ${y})`);
    $('#ut').setAttribute('d', `M${x} ${y}Q${(x + a) / 2} ${(y + b) / 2 - Math.hypot(x - a, y - b) * .22} ${a} ${b}`);
    $('#tavolsag').textContent = t < 5 ? `${nev} itt van a közeledben.` : `${nev} van hozzád a legközelebb, légvonalban kb. ${t} km.`;
  } else $('#tavolsag').textContent = 'Megmutatjuk a hozzád legközelebbi telephelyet.';
  esemeny('telephely-' + sima(nev));
}
$('#terkep').onclick = ev => {
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform($('#terkep').getScreenCTM().inverse()), itt = [V.y0 - p.y / V.ky, V.x0 + p.x / V.kx];
  telephely([...A.pontok].sort((a, b) => km(...itt, a[1], a[2]) - km(...itt, b[1], b[2]))[0][0], itt);
};
$$('[data-valaszt]').forEach(b => b.onclick = () => telephely(b.dataset.valaszt));
$$('[data-hivjon]').forEach(b => b.onclick = () => {
  hivo = b.dataset.hivjon; $('#urlap').elements.telephely.value = hivo;
  $$('[data-hivjon]').forEach(x => x.textContent = x === b ? 'Beállítva, innen hívunk vissza' : 'Ez a telephely hívjon vissza');
});

/* Összeállítás panel: tételek, adatok, visszaigazolás */
const urlap = $('#urlap'), uzenet = $('#uzenet'), lapok = ['#lap1', '#urlap', '#siker'];
const lap = n => { lapok.forEach((l, i) => $(l).hidden = i !== n); $('#kosar').scrollTop = 0; };
$$('[data-kosar]').forEach(b => b.onclick = () => { lap(0); ablak('#kosar'); esemeny('osszeallitas-nyitas'); });
$('#tovabb').onclick = () => { uzenet.textContent = ''; lap(1); urlap.elements.LNAME.focus(); esemeny('urlap-nyitas'); };
$('#vissza').onclick = () => lap(0);
$$('[data-bezar]').forEach(b => b.onclick = () => b.closest('dialog').close());
$$('dialog').forEach(d => d.onmousedown = e => { if (e.target === d) d.close(); });
$$('[data-hivas]').forEach(a => a.addEventListener('click', () => esemeny('hivas-' + a.dataset.hivas)));

function kuld(adat) {
  return new Promise((ok, nem) => {
    const cb = 'mc' + Date.now(), s = el('script', { src: `${A.mc.action}&${adat}&c=${cb}` });
    const vege = f => v => { clearTimeout(ido); delete window[cb]; s.remove(); f(v); };
    const ido = setTimeout(() => vege(nem)(), 12000);
    window[cb] = vege(ok); s.onerror = vege(nem); document.head.append(s);
  });
}
// A Mailchimp szöveges mezője 255 karakteres: ha a nevek nem férnek bele, darabszám és cikkszám megy.
const hossz = s => new TextEncoder().encode(s).length;
const vag = s => { while (hossz(s) > 255) s = s.slice(0, -1); return s; };
function rendeles() {
  const t = Object.entries(kosar).map(([i, n]) => [n, T.get(i)]);
  const rovid = x => x.eur ? x.nev : x.sku;
  return [t.map(([n, x]) => `${n}x ${x.nev}${x.eur ? '' : ` (${x.sku})`}`), t.map(([n, x]) => `${n}x ${rovid(x)}`)].map(l => `${A.honap}: ${l.join('; ')}`).find(s => hossz(s) <= 255);
}
// Az előző rendelés csak ebben a böngészőben ismert. Ugyanahhoz az e-mail-címhez küldjük el, a címből csak ellenőrző számot tárolunk.
const elozoKulcs = 'cs-elozo-rendeles', jegy = s => [...s.trim().toLowerCase()].reduce((a, c) => Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
function elozo(email) { try { const e = JSON.parse(localStorage.getItem(elozoKulcs)); return e?.jegy === jegy(email) ? e.szoveg : ''; } catch { return ''; } }
function osszeg() {
  let huf = 0, eur = 0, kerdes = 0, tol = ' EUR';
  for (const [i, n] of Object.entries(kosar)) { const t = T.get(i), ar = egysegar(t, n); if (t.eur) { eur += t.eur * n; if (!t.fix) tol = ' EUR-tól'; } else if (ar) huf += ar * n; else kerdes++; }
  return [huf && `nettó ${ft(huf)}`, eur && `gép ${szam(eur)}${tol}`, kerdes && `${kerdes} tétel ára kérdéses`].filter(Boolean).join(' + ').replace(/\s/g, ' ');
}
// Google-táblázat (google/rendeles.gs). Ugyanaz a tartalom ugyanazzal az azonosítóval megy, így az ismételt küldés nem lesz két rendelés.
let kuldes = {};
async function kuldGoogle(r) {
  const tart = JSON.stringify(r);
  if (kuldes.tart !== tart) kuldes = { tart, id: Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('') };
  const v = await fetch(A.google, { method: 'POST', body: JSON.stringify({ ...r, azonosito: kuldes.id }), signal: AbortSignal.timeout(20000) });
  const o = await v.json(); if (!o.ok) throw new Error(o.hiba); return o;
}
// Bármilyen tagolású számot elfogad, csak a nyilvánvalóan hibásat jelzi. Az e-mail szabálya egyezik a google/rendeles.gs szabályával.
const telJo = s => /^[\d\s+()/.-]+$/.test(s) && /^\d{8,15}$/.test(s.replace(/\D/g, ''));
const emailJo = s => /^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[a-z]{2,}$/i.test(s) && s.length <= 120;
function mezoHiba(m) {
  const v = m.value.trim();
  if (m.type === 'checkbox') return m.checked ? '' : 'Az elküldéshez ezt el kell fogadnod.';
  if (!v) return { LNAME: 'Írd be a vezetékneved.', FNAME: 'Írd be a keresztneved.', PHONE: 'Írd be a telefonszámod, ezen hívunk vissza.', EMAIL: 'Írd be az e-mail-címed.', telephely: 'Válassz telephelyet.' }[m.name] || 'Ezt töltsd ki.';
  if (m.name === 'PHONE' && !telJo(v)) return 'Ez nem tűnik teljes telefonszámnak. Például: 06 30 123 4567';
  if (m.name === 'EMAIL' && !emailJo(v)) return 'Ez nem tűnik teljes e-mail-címnek. Például: nev@pelda.hu';
  return '';
}
function jelol(m, hiba) {
  const id = 'hiba-' + m.name, volt = document.getElementById(id);
  m.classList.toggle('hibas', !!hiba); m.setAttribute('aria-invalid', !!hiba);
  if (!hiba) { volt?.remove(); m.removeAttribute('aria-describedby'); return; }
  const p = volt || el('small', { id, className: 'mezohiba' }); p.textContent = hiba;
  if (!volt) (m.type === 'checkbox' ? m.nextElementSibling : m.closest('label')).append(p);
  m.setAttribute('aria-describedby', id);
}
// Javítás közben a jelzés eltűnik, amint az adat jó
urlap.addEventListener('input', ev => { const m = ev.target; if (m.classList.contains('hibas')) { jelol(m, mezoHiba(m)); if (!urlap.querySelector('.hibas')) uzenet.textContent = ''; } });
urlap.onsubmit = async ev => {
  ev.preventDefault();
  if (urlap.querySelector('[type=submit]').disabled) return; // már megy a küldés
  const mezok = [...urlap.querySelectorAll('[required]')], rossz = mezok.filter(m => mezoHiba(m));
  mezok.forEach(m => jelol(m, mezoHiba(m)));
  if (rossz.length) { uzenet.textContent = rossz[0].type === 'checkbox' ? 'Az elküldéshez fogadd el az adatkezelési tájékoztatót.' : 'Javítsd a pirossal jelölt mezőket.'; rossz[0].focus(); return; }
  const f = urlap.elements, teljes = rendeles(), hely = f.telephely.value;
  // Ami a Mailchimpbe nem fér be, az csak a Google-táblázatba megy tételesen, ezért ott kell megérkeznie
  const szoveg = teljes || `${A.honap}: ${Object.keys(kosar).length} tétel, a teljes lista a rendelési táblázatban`;
  if (!teljes && !A.google) { uzenet.textContent = 'Ennyi tétel egyszerre nem fér bele. Küldd el két részletben, vagy hívj minket: ' + tel(A.tel); return; }
  const kesz = rszam => {
    const szam = A.helyek[hely] || A.tel, a = el('a', { href: 'tel:' + szam, textContent: tel(szam) });
    $('#sikerSzoveg').replaceChildren(`Kollégánk hív${A.helyek[hely] ? ` (${hely})` : ''}, és egyezteti veled, mit és mikorra tudunk szállítani. Ha sürgős: `, a, rszam ? `. Rendelésszámod: ${rszam}` : '');
    kosar = {}; frissit(); urlap.reset(); f.telephely.value = hivo; lap(2); $('#siker').focus();
  };
  if (A.vazlat) { kesz(); $('#sikerSzoveg').append(' (Tervvázlat: valójában nem küldtünk adatot.)'); return; }
  const mikor = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest', dateStyle: 'short', timeStyle: 'short' }).format(new Date()), ossz = osszeg(), email = f.EMAIL.value;
  // Üres mező helyett „–” megy, hogy egy korábbi rendelés adata ne maradjon ott
  const adat = new URLSearchParams({ LNAME: f.LNAME.value, FNAME: f.FNAME.value, EMAIL: f.EMAIL.value, PHONE: f.PHONE.value,
    [A.mc.telephelyMezo]: hely,
    [A.mc.termekMezo]: szoveg, [A.mc.gdprMezo]: 'Igen',
    [A.mc.idoMezo]: mikor, [A.mc.osszegMezo]: ossz, [A.mc.megjegyzesMezo]: f.megjegyzes.value.trim() || '–', [A.mc.elozoMezo]: elozo(email) || '–', tags: A.mc.tag, [A.mc.csapda]: '' });
  const gomb = urlap.querySelector('[type=submit]'), felirat = gomb.textContent; gomb.disabled = true; gomb.textContent = 'Küldés…'; uzenet.textContent = '';
  const google = A.google ? kuldGoogle({ honap: A.honap, vezeteknev: f.LNAME.value, keresztnev: f.FNAME.value, telefon: f.PHONE.value, email, telephely: hely, megjegyzes: f.megjegyzes.value, gdpr: true, csapda: f.weblap2.value,
    ossz: Object.entries(kosar).reduce((a, [i, n]) => a + (T.get(i).eur ? 0 : (egysegar(T.get(i), n) || 0) * n), 0),
    tetelek: Object.entries(kosar).map(([i, n]) => { const t = T.get(i); return { db: n, nev: t.nev + (t.ajandek ? ` + ajándék: ${t.ajandek.nev}` : ''), sku: t.sku, ar: t.eur ? 0 : egysegar(t, n) || 0, eur: t.eur || 0, fix: !!t.fix }; }) }) : null;
  // Két helyre megy; ha az egyik megkapta, a rendelés nem veszett el
  const [v, g] = await Promise.all([kuld(adat).catch(() => null), google?.catch(() => null)]);
  gomb.disabled = false; gomb.textContent = felirat;
  if (A.google && !g) esemeny('google-hiba');
  if (g || (teljes && v?.result === 'success')) {
    try { localStorage.setItem(elozoKulcs, JSON.stringify({ jegy: jegy(email), szoveg: vag(`${mikor}, ${ossz}: ${szoveg}`) })); } catch {}
    esemeny('ajanlatkeres'); kuldes = {}; kesz(g?.szam); return;
  }
  esemeny('urlap-hiba');
  // Egyik helyre sem ment át: nem állítjuk, hogy megkaptuk, és a lista megmarad.
  uzenet.textContent = 'Az összeállítás nem ment át. Próbáld újra, vagy hívj minket: ' + tel(A.tel);
};

frissit();
/* Közvetlen terméklink: /?t=cikkszam (ha már nincs a kínálatban, az oldal simán megnyílik) */
nyit(new URLSearchParams(location.search).get('t'));
