// Eski cihaz uyumu: oyunu oluştururken CSS ve JavaScript'i eski tarayıcıların anlayacağı biçime çevirir.
// Kaynak dosyalar (kaynak/sablon.html, kaynak/uc.js) güncel yazımla kalır; çeviri yalnızca çıktıda yapılır.
// Hedef: Chrome / Android WebView 49+, Firefox 52+, Safari / iOS 10.3+ (Windows 7, Android 5 ve üstü).
// npm install gerekmez: Babel ve core-js bu klasördeki uyumluluk/ içinde hazır durur (ikisi de MIT lisanslı).
const fs = require('fs');
const path = require('path');
const dosya = ad => path.join(__dirname, 'uyumluluk', ad);
const HEDEF = { chrome: '49', firefox: '52', safari: '10', ios: '10.3' };

/* ---------- JavaScript ---------- */
function jsCevir(kod) {
  const Babel = require(dosya('babel.min.js'));
  // Yazım hatasında yalnızca kısa açıklama görünsün (Babel tek satırlık dev dosya olduğu için Node bütün satırı basar)
  try { return Babel.transform(kod, {
    presets: [['env', { targets: HEDEF, modules: false }]],
    sourceType: 'script', compact: false, comments: false
  }).code.replace(/<\/script/gi, '<\\/script'); }
  catch (e) { console.error('JavaScript çevrilemedi:', e.message); process.exit(1); }
}

/* ---------- CSS ---------- */
// CSS'i kurallara ayırır: {sec, govde} ya da {at, ic:[...]} (@media, @supports)
function ayristir(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const liste = []; let i = 0;
  while (i < css.length) {
    const ac = css.indexOf('{', i); if (ac < 0) break;
    let d = 1, j = ac + 1; while (j < css.length && d) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; }
    const sec = css.slice(i, ac).trim(), govde = css.slice(ac + 1, j - 1);
    if (/^@(media|supports)/.test(sec)) liste.push({ at: sec, ic: ayristir(govde) });
    else liste.push({ sec, govde });
    i = j;
  }
  return liste;
}
// Bildirimleri ayırır; tırnak ve parantez içindeki noktalı virgül sayılmaz (data: adresleri)
function bildirimler(govde) {
  const l = []; let p = 0, t = '', b = '';
  for (const c of govde) {
    if (t) { if (c === t) t = ''; } else if (c === '"' || c === "'") t = c; else if (c === '(') p++; else if (c === ')') p--;
    if (c === ';' && !p && !t) { l.push(b); b = ''; } else b += c;
  }
  l.push(b);
  return l.map(x => x.trim()).filter(Boolean).map(x => { const k = x.indexOf(':'); return [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
}
// #rgba ve #rrggbbaa renkleri rgba() olur (Chrome 62 öncesi tanımaz)
const renkCevir = v => v.replace(/#([0-9a-f]{8}|[0-9a-f]{4})\b/gi, (_, h) => {
  if (h.length === 4) h = h.replace(/./g, '$&$&');
  const n = [0, 2, 4, 6].map(i => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${n[0]},${n[1]},${n[2]},${+(n[3] / 255).toFixed(3)})`;
});
const MAX = /max\((\d+)px,\s*calc\(50% - (\d+)px\)\)/, MIN = /min\((\d+)px,\s*calc\(100% - (\d+)px\)\)/;
const cocuk = (sec, ek) => sec.split(',').map(s => s.trim() + ek).join(',');

function kuralCevir({ sec, govde }, medyada) {
  if (sec[0] === '@') return `${sec}{${renkCevir(govde)}}`; // @font-face, @keyframes
  const b = bildirimler(renkCevir(govde)), cikti = [], ekKural = [];
  for (const [k, v] of b) {
    const yaz = d => cikti.push(`${k}:${d}`);
    if (k === 'gap') cikti.push(`grid-gap:${v}`);
    if (k === 'inset') { const p = v.split(/\s+/); [['top', 0], ['right', 1], ['bottom', 2], ['left', 3]].forEach(([y, i]) => cikti.push(`${y}:${p[i] || p[i - 2] || p[0]}`)); continue; }
    if (k === 'place-items') cikti.push(`align-items:${v.split(/\s+/)[0]}`, `justify-items:${v.split(/\s+/)[1] || v}`);
    if (k === 'overflow-x' && v === 'clip') yaz('hidden');
    let y = v.replace(/env\([^)]*\)/g, '0px'), m;
    if ((m = y.match(MAX))) { // dar ekranda ilk değer, geniş ekranda ikincisi
      ekKural.push(`@media(min-width:${2 * (+m[1] + +m[2])}px){${sec}{${k}:${y.replace(MAX, `(50% - ${m[2]}px)`).replace(/^\((.*)\)$/, 'calc($1)')}}}`);
      yaz(y.replace(MAX, `${m[1]}px`));
    } else if ((m = y.match(MIN))) {
      ekKural.push(`@media(min-width:${+m[1] + +m[2]}px){${sec}{${k}:${y.replace(MIN, `${m[1]}px`)}}}`);
      yaz(y.replace(MIN, `calc(100% - ${m[2]}px)`));
    } else if (y !== v) yaz(y);
    else if (/(^|[^n])(max|min|clamp)\(/.test(v.replace(/minmax\(/g, ''))) console.warn(`Uyarı: eski tarayıcı karşılığı yok: ${sec} { ${k}: ${v} }`);
    yaz(v);
  }
  let s = `${sec}{${cikti.join(';')}}` + ekKural.join('');
  // Esnek kutularda "gap" (Chrome 84, Safari 14.1 öncesi yok): aynı boşluk kenar boşluğuyla verilir.
  const al = ad => (b.filter(x => x[0] === ad).pop() || [])[1];
  const ekran = al('display'), bosluk = al('gap');
  const ESKI = '.bosluksuz ';
  if (bosluk) {
    const [satir, sutun = satir] = bosluk.split(/\s+/), yari = x => `calc(${x} / 2)`;
    if (/flex/.test(ekran || '')) {
      if (/column/.test(al('flex-direction') || '')) s += `${cocuk(ESKI + sec.split(',').join(',' + ESKI), '>*+*')}{margin-top:${satir}}`;
      else if (/wrap/.test(al('flex-wrap') || '')) s += `${cocuk(ESKI + sec.split(',').join(',' + ESKI), '>*')}{margin:${yari(satir)} ${yari(sutun)}}`;
      else s += `${cocuk(ESKI + sec.split(',').join(',' + ESKI), '>*+*')}{margin-left:${sutun}}`;
    } else if (/grid/.test(ekran || '')) {
      if (medyada) s += `${cocuk(ESKI + sec.split(',').join(',' + ESKI), '>*+*')}{margin:0}`;
      // Izgara hiç yoksa (Chrome 57, Safari 10.1 öncesi): tek sütun alt alta, çok sütun yan yana
      const kol = al('grid-template-columns');
      s += `@supports not (display:grid){${!kol || kol === '1fr' ? `${sec}{display:block}${cocuk(sec, '>*+*')}{margin-top:${satir}}`
        : `${sec}{display:flex;${/repeat|1fr 1fr/.test(kol) ? 'flex-wrap:wrap' : 'align-items:center'}}${cocuk(sec, '>*')}{margin:${yari(satir)} ${yari(sutun)};${/repeat|1fr 1fr/.test(kol) ? `flex:1 1 ${(kol.match(/minmax\((\d{2,}px)/) || [, '40%'])[1]}` : ''}}`}}`;
    }
  }
  // Yalnızca yönü değiştiren kural (ör. .kip.dik): yan boşluk üst boşluğa döner
  if (!bosluk && !ekran && al('flex-direction') === 'column') s += `${cocuk(ESKI + sec.split(',').join(',' + ESKI), '>*+*')}{margin-left:0;margin-top:10px}`;
  if (al('place-items') === 'center' && ekran === 'grid') s += `${ESKI + sec.split(',').join(',' + ESKI)}{display:flex;align-items:center;justify-content:center}`; // düğmeler Chrome 83 öncesinde ızgara olamaz
  return s;
}
const cssYaz = (liste, medyada) => liste.map(k => k.at ? `${k.at}{${cssYaz(k.ic, true)}}` : kuralCevir(k, medyada)).join('\n');
const cssCevir = css => cssYaz(ayristir(css), false);

/* ---------- Sayfanın tamamı ---------- */
// Çok eski tarayıcı (ör. Internet Explorer): oyun açılamaz, ne yapılacağını söyleyen bir yazı gösterilir.
const ILK_BETIK = `<script>
(function(){var w=window,d=document,e=d.documentElement;
if(!(w.CSS&&CSS.supports&&CSS.supports('--a','0')&&w.Promise&&w.fetch&&w.Map)){
d.write('<style>.app,.snd{display:none!important}</style><div style="font:20px/1.5 Arial,sans-serif;max-width:560px;margin:60px auto;padding:24px;background:#fff;color:#4a2c1f;border:3px solid #ff7a45"><b>Bu taray\\u0131c\\u0131 oyunu a\\u00e7mak i\\u00e7in \\u00e7ok eski.</b><br>Bilgisayarda Firefox ya da Chrome ile a\\u00e7\\u0131n. Telefonda Play Store\\'dan Chrome\\'u ve Android System WebView\\'\\u0131 g\\u00fcncelleyin.</div>');
w.VY_COKESKI=1;return}
w.VY_ESKI=!String.prototype.replaceAll;
var k=d.createElement('div');k.style.cssText='display:flex;flex-direction:column;gap:1px;position:absolute;visibility:hidden';
k.appendChild(d.createElement('i'));k.appendChild(d.createElement('i'));d.body.appendChild(k);
if(k.scrollHeight!==1)e.className+=' bosluksuz';d.body.removeChild(k)})();
</script>`;
function uyumluYap(html) {
  // Büyük gömülü veriler (sorular, model, yazı tipi) çevrilmesin diye bu işlev yer tutucular doldurulmadan önce çağrılır
  html = html.replace(/<style>([\s\S]*?)<\/style>/g, (t, css) => css.includes('__YAZITIPI__') ? t : `<style>\n${cssCevir(css)}\n</style>`);
  // Satır içi stillerdeki boşluklar
  const esnek = new Set(); html.replace(/style="[^"]*display:flex[^"]*?gap:(\d+px)/g, (_, g) => esnek.add(g));
  html = html.replace(/display:grid;gap:([^;"]+)/g, 'display:grid;grid-gap:$1;gap:$1');
  const ek = [...esnek].map(g => `.bosluksuz [style*="display:flex"][style*="gap:${g}"]>*+*{margin-left:${g}}`).join('');
  html = html.replace('</head>', () => `<style>${ek}</style>\n</head>`);
  html = html.replace(/<body[^>]*>/, t => t + '\n' + ILK_BETIK);
  // Eksik işlevler: yalnızca eski tarayıcıda çalıştırılır, yenilerde düz yazı olarak durur
  const doldur = (fs.readFileSync(dosya('core-js.min.js'), 'utf8') + '\n' + jsCevir(fs.readFileSync(dosya('ek-islevler.js'), 'utf8'))).replace(/<\/script/gi, '<\\/script');
  return html.replace(/<script>\n(\{\nconst \$ [\s\S]*?)<\/script>/, (_, js) => `<script type="text/plain" id="doldurma">${doldur}</script>
<script>if(window.VY_ESKI){var b=document.createElement('script');b.text=document.getElementById('doldurma').textContent;document.head.appendChild(b)}</script>
<script>if(!window.VY_COKESKI){\n${jsCevir(js)}\n}</script>`);
}
module.exports = { uyumluYap, cssCevir, jsCevir };
