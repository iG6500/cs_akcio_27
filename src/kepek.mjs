// Képfeldolgozás böngészőben: fehér háttér levétele, körbevágás, WebP; valamint a megosztóképek.
import fs from 'node:fs';
import { chromium } from 'playwright-core';

export async function bongeszo() {
  const helyi = process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') && '/opt/pw-browsers/chromium');
  return chromium.launch(helyi ? { executablePath: helyi } : { channel: 'chrome' });
}

// A kép széléről indulva csak az összefüggő fehér hátteret veszi le, a termék fehér részei maradnak.
export async function kivag(page, be, ki, max = 720, belso = false) {
  const { url, w, h } = await page.evaluate(async ([src, max, belso]) => {
    const img = new Image(); img.src = src; await img.decode();
    const k = Math.min(1, 1500 / img.width), W = Math.round(img.width * k), H = Math.round(img.height * k);
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data, hatter = new Uint8Array(W * H), sor = [];
    const vilagos = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) >= 244;
    const tesz = i => { if (!hatter[i] && vilagos(i)) { hatter[i] = 1; sor.push(i); } };
    const terjed = () => { while (sor.length) { const i = sor.pop(), a = i % W; foltok.push(i); if (a) tesz(i - 1); if (a < W - 1) tesz(i + 1); if (i >= W) tesz(i - W); if (i < W * (H - 1)) tesz(i + W); } };
    let foltok = [];
    for (let a = 0; a < W; a++) { tesz(a); tesz((H - 1) * W + a); }
    for (let b = 0; b < H; b++) { tesz(b * W); tesz(b * W + W - 1); }
    terjed();
    // körbezárt fehér foltok (fül, tömlőhurok), csak a beállításokban felsorolt képeknél
    if (belso) for (let i = 0; i < W * H; i++) if (!hatter[i] && vilagos(i)) { foltok = []; tesz(i); terjed(); if (foltok.length < W * H * .0008) for (const f of foltok) hatter[f] = 2; }
    for (let i = 0; i < W * H; i++) if (hatter[i] === 2) hatter[i] = 0;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let i = 0; i < W * H; i++) {
      const a = i % W, b = (i / W) | 0;
      if (hatter[i]) { p[i * 4 + 3] = 0; continue; }
      // a háttérrel érintkező 2 képpontnyi perem: a fehér keveredést átlátszósággá alakítjuk
      let perem = false;
      for (let dy = -2; dy <= 2 && !perem; dy++) for (let dx = -2; dx <= 2; dx++) {
        const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && hatter[Y * W + X]) { perem = true; break; }
      }
      if (perem) {
        const al = Math.min(1, (255 - Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2])) / 90);
        for (let n = 0; n < 3; n++) p[i * 4 + n] = Math.max(0, (p[i * 4 + n] - 255 * (1 - al)) / (al || 1));
        p[i * 4 + 3] = al * 255;
      }
      if (p[i * 4 + 3] > 40) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    }
    x.putImageData(d, 0, 0);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, s = Math.min(1, max / Math.max(w, h));
    const o = Object.assign(document.createElement('canvas'), { width: Math.round(w * s), height: Math.round(h * s) });
    const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
    return { url: o.toDataURL('image/webp', .86), w: o.width, h: o.height };
  }, ['data:image/jpeg;base64,' + fs.readFileSync(be, 'base64'), max, belso]);
  fs.writeFileSync(ki, Buffer.from(url.split(',')[1], 'base64'));
  return { w, h };
}

// Terepi fotó: nincs mit kivágni, csak 16:10-re vágja és WebP-be menti.
export async function foto(page, be, ki, w = 960, h = 600) {
  const url = await page.evaluate(async ([src, w, h]) => {
    const img = new Image(); img.src = src; await img.decode();
    const k = Math.max(w / img.width, h / img.height), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
    return c.toDataURL('image/webp', .8);
  }, ['data:image/jpeg;base64,' + fs.readFileSync(be, 'base64'), w, h]);
  fs.writeFileSync(ki, Buffer.from(url.split(',')[1], 'base64'));
  return { w, h };
}

// Megméri a szövegek szélességét 1 képpontos betűméretre vetítve, hogy a cím minden hónapban kitöltse a helyét.
export async function szelesseg(page, betu, szovegek) {
  return page.evaluate(async ([src, sz]) => {
    for (const [s, r] of src) document.fonts.add(await new FontFace('C', `url(${s})`, { weight: '1 1000', unicodeRange: r }).load());
    const x = document.createElement('canvas').getContext('2d'); x.font = '900 200px C'; x.letterSpacing = '-4px';
    return sz.map(t => x.measureText(t).width / 200);
  }, [betu, szovegek]);
}
