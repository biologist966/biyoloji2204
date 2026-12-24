// core-js'in kapsamadığı tarayıcı işlevleri (yalnızca eski tarayıcılarda çalışır)
(function () {
  const dugum = l => { const f = document.createDocumentFragment(); for (const x of l) f.appendChild(x instanceof Node ? x : document.createTextNode(String(x))); return f; };
  const ekle = (P, ad, f) => { if (!P[ad]) Object.defineProperty(P, ad, { configurable: true, writable: true, value: f }); };
  for (const P of [Element.prototype, Document.prototype, DocumentFragment.prototype]) {
    ekle(P, 'append', function (...l) { this.appendChild(dugum(l)); });
    ekle(P, 'prepend', function (...l) { this.insertBefore(dugum(l), this.firstChild); });
  }
  ekle(Element.prototype, 'after', function (...l) { if (this.parentNode) this.parentNode.insertBefore(dugum(l), this.nextSibling); });
  ekle(Element.prototype, 'before', function (...l) { if (this.parentNode) this.parentNode.insertBefore(dugum(l), this); });
  // İstek iptali (süre sınırı için): Chrome 66, Safari 12.1 öncesinde yok
  if (!window.AbortController) {
    window.AbortController = function () {
      const dinleyen = []; this.signal = { aborted: false, dinleyen };
      this.abort = () => { if (this.signal.aborted) return; this.signal.aborted = true; dinleyen.splice(0).forEach(f => f()); };
    };
    const asil = window.fetch;
    window.fetch = (adres, ayar) => {
      const s = ayar && ayar.signal; if (!s || !s.dinleyen) return asil.call(window, adres, ayar);
      const { signal, ...kalan } = ayar;
      return new Promise((ok, hata) => {
        const iptal = () => { const e = new Error('İstek iptal edildi'); e.name = 'AbortError'; hata(e); };
        if (s.aborted) return iptal();
        s.dinleyen.push(iptal); asil.call(window, adres, kalan).then(ok, hata);
      });
    };
  }
  // play() eski tarayıcıda söz (promise) döndürmez
  const cal = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { return cal.call(this) || Promise.resolve(); };
})();
