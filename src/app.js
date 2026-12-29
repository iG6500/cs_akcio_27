const A = JSON.parse(document.getElementById('adat').textContent);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const T = new Map(A.termekek.map(t => [t.id, t]));
const el = (tag, o = {}, ...gy) => { const n = Object.assign(document.createElement(tag), o); n.append(...gy.filter(Boolean)); return n; };

/* Mérés: minden esemény a hónappal kezdődik, így egy statisztikában hasonlíthatók a hónapok. */
function esemeny(nev) { if (!A.vazlat) window.goatcounter?.count?.({ path: `${A.honap}/${nev}`, title: nev, event: true }); }
if (A.goatcounter && !A.vazlat) { const s = el('script', { async: true, src: 'https://gc.zgo.at/count.js' }); s.dataset.goatcounter = A.goatcounter; document.head.append(s); }

/* Érvényesség, magyar idő szerint */
let lejart = false;
{
  const ma = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Budapest' }).format(new Date()), ho = ma.slice(0, 7), nap = +ma.slice(8);
  if (ho === A.honap) {
    const m = A.napok - nap;
    $('#hatravan').textContent = m ? `Még ${m} nap, a készlet erejéig` : 'Ma van az utolsó nap';
    $$('.naptar li').forEach((l, i) => l.classList.add(i + 1 < nap ? 'elmult' : i + 1 === nap ? 'ma' : 'jon'));
  } else if (ho > A.honap && !A.vazlat) { lejart = true; $('#lejart').hidden = false; $('#hatravan').textContent = 'Ez az akció lezárult'; $$('.listara,[data-ker]').forEach(b => b.hidden = true); }
}

/* Szűrő */
$$('[data-szuro]').forEach(b => b.onclick = () => {
  const k = b.dataset.szuro; esemeny('szuro-' + (k || 'mind'));
  $$('[data-szuro]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('.termek').forEach(t => t.hidden = !!k && t.dataset.kat !== k);
});

/* Lista: hónapon belül megmarad a böngészőben */
const kulcs = 'cs-lista-' + A.honap;
let lista = [];
try { lista = JSON.parse(localStorage.getItem(kulcs) || '[]').filter(i => T.has(i)); } catch {}
if (lejart) lista = [];
function frissit() {
  try { localStorage.setItem(kulcs, JSON.stringify(lista)); } catch {}
  $$('[data-lista]').forEach(b => b.setAttribute('aria-pressed', lista.includes(b.dataset.lista)));
  $('#sav').hidden = !lista.length; $('#savDb').textContent = `${lista.length} tétel`;
}
function valt(id, be = !lista.includes(id)) {
  lista = lista.filter(x => x !== id); if (be) { lista.push(id); esemeny('listara-' + id); }
  frissit();
}
$$('[data-lista]').forEach(b => b.onclick = () => valt(b.dataset.lista));
$('#savTorol').onclick = () => { lista = []; frissit(); };

/* Termékrészletek */
function nyit(id) {
  const t = T.get(id), rajta = lista.includes(id); if (!t) return;
  esemeny('termek-' + id);
  const ker = el('button', { type: 'button', className: 'gomb', textContent: 'Ajánlatot kérek', onclick: () => { $('#reszlet').close(); valt(id, true); keres(); } });
  const tesz = el('button', { type: 'button', className: 'szoveggomb', textContent: rajta ? 'Leveszem a listáról' : 'Listára teszem', onclick: () => { valt(id); $('#reszlet').close(); } });
  $('#rTest').replaceChildren(
    el('div', { className: 'kep' }, el('img', { src: t.kep, alt: t.nev })),
    el('div', { className: 'rSzoveg' },
      el('h2', { id: 'rNev', textContent: t.nev }),
      el('p', { className: 'cikk', textContent: 'Cikkszám: ' + t.sku }),
      t.info && el('p', { textContent: t.info }),
      el('p', { className: 'ar' }, el('b', { textContent: t.ar.replace(' + ÁFA', '') }), t.ar.includes('ÁFA') && el('small', { textContent: ' + ÁFA' })),
      t.regi && el('p', { className: 'cikk' }, el('s', { textContent: t.regi }), ` listaár, −${t.szazalek}%`),
      t.feltetel && el('p', { className: 'plusz', textContent: t.feltetel }),
      t.ajandek && el('div', { className: 'aj' }, el('img', { src: t.ajandek.kep, alt: '' }), el('span', { textContent: 'Ajándék: ' + t.ajandek.nev })),
      !lejart && el('p', { className: 'gombok' }, ker, tesz)));
  $('#reszlet').showModal();
}
$$('[data-nyit]').forEach(b => b.onclick = () => nyit(b.dataset.nyit));

/* Ajánlatkérés */
const urlap = $('#urlap'), uzenet = $('#uzenet');
function keres() { rajzol(); urlap.hidden = false; $('#siker').hidden = true; uzenet.textContent = ''; $('#keres').showModal(); esemeny('urlap-nyitas'); }
function rajzol() {
  $('#kLista').replaceChildren(...lista.map(id => { const t = T.get(id);
    const le = el('button', { type: 'button', onclick: () => { valt(id, false); lista.length ? rajzol() : $('#keres').close(); } }); le.setAttribute('aria-label', 'Leveszem: ' + t.nev); le.innerHTML = $('.bezar').innerHTML;
    return el('li', {}, el('img', { src: t.kep, alt: '' }), el('span', { textContent: t.nev }, el('small', { textContent: t.ar })), le); }));
}
$('#savKer').onclick = keres;
$$('[data-ker]').forEach(b => b.onclick = () => { valt(b.dataset.ker, true); keres(); });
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
urlap.onsubmit = async ev => {
  ev.preventDefault();
  const mezok = [...urlap.querySelectorAll('[required]')], rossz = mezok.filter(m => !m.checkValidity());
  mezok.forEach(m => { m.classList.toggle('hibas', rossz.includes(m)); m.setAttribute('aria-invalid', rossz.includes(m)); });
  if (rossz.length) { uzenet.textContent = rossz[0].type === 'checkbox' ? 'Az elküldéshez fogadd el az adatkezelési tájékoztatót.' : 'Töltsd ki a pirossal jelölt mezőket.'; rossz[0].focus(); return; }
  if (A.vazlat) { uzenet.textContent = 'Ez tervvázlat: az űrlap jó, de innen nem küldünk adatot.'; return; }
  const f = urlap.elements, tetelek = lista.map(i => T.get(i)), kat = [...new Set(tetelek.map(t => A.kat[t.kat]))];
  const adat = new URLSearchParams({ LNAME: f.LNAME.value, FNAME: f.FNAME.value, EMAIL: f.EMAIL.value, PHONE: f.PHONE.value,
    [A.mc.telephelyMezo]: f.telephely.value, [A.mc.erdeklodesMezo]: kat.length === 1 ? kat[0] : 'Az egész akció érdekel',
    [A.mc.termekMezo]: `${A.honap}: ` + tetelek.map(t => `${t.nev} (${t.sku})`).join('; '), [A.mc.gdprMezo]: 'Igen', tags: A.mc.tag, [A.mc.csapda]: '' });
  const gomb = urlap.querySelector('[type=submit]'); gomb.disabled = true; gomb.textContent = 'Küldés…'; uzenet.textContent = '';
  const v = await kuld(adat).catch(() => null);
  gomb.disabled = false; gomb.textContent = 'Elküldöm';
  if (v?.result === 'success') { esemeny('ajanlatkeres'); lista = []; frissit(); urlap.reset(); urlap.hidden = true; $('#siker').hidden = false; $('#siker').focus(); return; }
  esemeny('urlap-hiba');
  // A Mailchimp a már listán lévő címet elutasíthatja: ilyenkor nem állítjuk, hogy megkaptuk.
  uzenet.textContent = 'Az ajánlatkérés nem ment át. Próbáld újra, vagy hívj minket: ' + A.tel.replace(/^\+36(\d\d)(\d{3})(\d{4})$/, '06 $1 $2 $3');
};

frissit();
/* Közvetlen terméklink: /?t=cikkszam (ha már nincs a kínálatban, az oldal simán megnyílik) */
nyit(new URLSearchParams(location.search).get('t'));
