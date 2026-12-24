/* ---------- 3D vücut: sürükleyerek çevrilir, organa dokunarak seçilir ----------
   Kendi küçük WebGL çizicisi (dış kütüphane yok, internetsiz çalışır). Bölgeler 2D 12 bölgeli düzenle aynıdır;
   oyun kuralları değişmez. Görünüm: koyu arka plan, yarı saydam deri, iskelet, damarlar ve içte organlar.
   Kollar ve bacaklar (kas) yarı saydamdır, içlerindeki kemikler görünür. Sağdaki düğmelerle kemikler ve damarlar
   gizlenebilir. Organ merkezleri her karede ekrana izdüşürülür ve M[] güncellenir; böylece işaretler, oklar ve
   efektler (üstteki #ust katmanı) 3D görünümle birlikte hareket eder. */
const UC = (() => {
  // Koordinatlar: y yukarı, kişi kameraya (+z) bakar, kişinin sağı -x tarafıdır.
  const e = (c, r) => ({t:'e', c, r}), k = (a, b, ra, rb = ra) => ({t:'k', a, b, ra, rb});
  const halkaP = (c, rx, rz, tup, bas, son, egik = 0) => ({t:'h', c, rx, rz, tup, bas, son, egik});
  const ayna = (p, s) => p.map(o => o.t === 'e' ? e([o.c[0]*s, o.c[1], o.c[2]], o.r) : k([o.a[0]*s, o.a[1], o.a[2]], [o.b[0]*s, o.b[1], o.b[2]], o.ra, o.rb));
  // Eklem noktaları (kişinin solu, +x); sağ taraf aynalanır
  const OMUZ = [.56, 1.93, -.02], DIRSEK = [.74, 1.22, -.02], BILEK = [.84, .58, .04], KALCA = [.22, .12, 0], DIZ = [.25, -1.38, .03], AYAK = [.25, -2.78, -.02];
  const elParmak = [0, 1, 2, 3, 4].map(i => { const x = BILEK[0] - .03 + i * .022, b = [x, BILEK[1] - .14, BILEK[2] + .01 + (i - 2) * .012]; return k(b, [x + (i - 2) * .012, b[1] - .13 + Math.abs(i - 2) * .02, b[2] + .01], .011, .008); });
  const ayakParmak = [0, 1, 2, 3, 4].map(i => { const x = AYAK[0] - .05 + i * .025; return k([x, -2.93, .13], [x, -2.95, .25 - Math.abs(i - 1) * .02], .013); });
  // Kas (oyunda bölge olan kollar ve bacaklar)
  const kolKas = [e(OMUZ, [.14, .14, .14]), k(OMUZ, DIRSEK, .125, .095), k(DIRSEK, BILEK, .095, .062), e([BILEK[0] + .01, BILEK[1] - .1, BILEK[2] + .01], [.06, .1, .03])];
  const bacakKas = [k(KALCA, DIZ, .2, .125), k(DIZ, AYAK, .125, .07), e([AYAK[0], -2.9, AYAK[2] + .1], [.08, .05, .17])];
  const PARCA = {
    beyin:[e([0, 2.71, -.04], [.27, .2, .3]), e([0, 2.57, -.27], [.13, .08, .09])],
    agiz:[e([0, 2.36, .19], [.1, .045, .09]), k([0, 2.33, .06], [0, 1.92, .07], .045), k([0, 2.3, -.04], [0, 1.92, -.02], .035)],
    solkol:kolKas, sagkol:ayna(kolKas, -1),
    akciger:[e([-.22, 1.57, -.02], [.17, .31, .19]), e([.23, 1.57, -.02], [.16, .29, .19]), k([0, 1.92, .05], [0, 1.73, .03], .03)],
    kalp:[e([.06, 1.45, .12], [.13, .15, .11]), k([.02, 1.55, .08], [.02, 1.72, .02], .04), k([.02, 1.72, .02], [-.08, 1.72, -.06], .035)],
    karaciger:[e([-.15, 1.1, .05], [.28, .13, .18]), e([-.1, 1.02, .16], [.04, .04, .04])],
    mide:[e([.18, 1.03, .1], [.16, .12, .11]), e([.04, .91, -.03], [.2, .045, .055]), e([.36, 1.1, -.08], [.055, .1, .06])],
    bosaltim:[e([-.18, .87, -.19], [.07, .12, .055]), e([.18, .89, -.19], [.07, .12, .055]), k([-.17, .76, -.17], [-.06, .22, .03], .012), k([.17, .78, -.17], [.06, .22, .03], .012), e([0, .17, .08], [.11, .09, .09])],
    bagirsak:[e([0, .52, .1], [.21, .17, .12]), e([-.1, .58, .16], [.08, .06, .05]), e([.1, .46, .16], [.08, .06, .05]),
      k([-.29, .32, .07], [-.29, .8, .07], .06), k([-.29, .8, .07], [.29, .8, .07], .06), k([.29, .8, .07], [.29, .34, .07], .06), k([.29, .34, .07], [.05, .2, .08], .055)],
    solbacak:bacakKas, sagbacak:ayna(bacakKas, -1)
  };
  const SAYDAM = {sagkol:1, solkol:1, sagbacak:1, solbacak:1}; // kemikler görünsün diye yarı saydam
  const DOGAL = {beyin:'#eaa9b5', agiz:'#e88f86', sagkol:'#b9524a', solkol:'#b9524a', akciger:'#e7a0a8', kalp:'#c3283a', karaciger:'#8f3a2c',
    mide:'#e5967f', bosaltim:'#9c3d45', bagirsak:'#e9a291', sagbacak:'#b9524a', solbacak:'#b9524a'};
  const MERKEZ3 = {beyin:[0, 2.72, .1], agiz:[0, 2.2, .14], sagkol:[-.72, 1.25, .05], solkol:[.72, 1.25, .05], akciger:[.22, 1.62, .15], kalp:[.06, 1.45, .2],
    karaciger:[-.18, 1.1, .2], mide:[.2, 1.03, .2], bosaltim:[0, .78, .05], bagirsak:[0, .5, .2], sagbacak:[-.25, -1.2, .12], solbacak:[.25, -1.2, .12]};

  // İskelet (kişinin solu tanımlanır, sağa aynalanır)
  const kemikSol = [
    k([.05, 1.98, .14], [.5, 2.0, -.03], .022),                              // köprücük kemiği
    e([.4, 1.82, -.16], [.11, .14, .03]),                                       // kürek kemiği
    k(OMUZ, DIRSEK, .034, .028),                                               // üst kol kemiği
    k(DIRSEK, BILEK, .022, .02), k([DIRSEK[0] - .03, DIRSEK[1], DIRSEK[2] + .02], [BILEK[0] - .03, BILEK[1], BILEK[2] + .03], .02, .018), // ön kol kemikleri
    e([BILEK[0] + .01, BILEK[1] - .06, BILEK[2] + .01], [.045, .035, .022]), ...elParmak,
    e([.17, .42, -.05], [.16, .17, .05]),                                       // leğen kemiği kanadı
    e(KALCA, [.05, .05, .05]), k(KALCA, DIZ, .042, .034), e([DIZ[0], DIZ[1], DIZ[2] + .07], [.04, .045, .02]), // uyluk kemiği ve diz kapağı
    k(DIZ, AYAK, .034, .026), k([DIZ[0] + .05, DIZ[1] - .05, DIZ[2] - .02], [AYAK[0] + .05, AYAK[1], AYAK[2] - .02], .016), // kaval ve baldır kemikleri
    e([AYAK[0], -2.88, AYAK[2] + .04], [.05, .035, .1]), ...ayakParmak
  ];
  const KEMIK = [
    e([0, 2.47, .05], [.25, .24, .25]), e([0, 2.3, .14], [.13, .07, .11]),    // kafatası (yüz) ve alt çene
    e([-.1, 2.5, .27], [.05, .045, .02]), e([.1, 2.5, .27], [.05, .045, .02]), // göz çukurları
    ...Array.from({length:22}, (_, i) => e([0, .3 + i * .09, -.2 - Math.sin(i / 21 * Math.PI) * .03], [.04, .035, .04])), // omurga
    k([0, 1.92, .21], [0, 1.28, .23], .03),                                    // göğüs kemiği
    ...Array.from({length:9}, (_, i) => halkaP([0, 1.86 - i * .075, -.02], .26 + Math.sin(Math.min(1, (i + 1) / 5) * Math.PI / 2) * .14 - i * .006, .23, .016, .35, 2 * Math.PI - .35, .25)), // kaburgalar
    halkaP([0, .3, 0], .2, .17, .03, 0, 2 * Math.PI), e([0, .22, .15], [.05, .04, .03]),   // leğen halkası ve kasık
    ...kemikSol, ...ayna(kemikSol, -1)
  ];
  // Ana damarlar: atardamar (kırmızı) ve toplardamar (mavi)
  const atarSol = [k([.05, 1.72, 0], [.12, 1.92, .05], .02), k([.12, 1.92, .05], OMUZ, .018), k(OMUZ, [DIRSEK[0] - .04, DIRSEK[1], DIRSEK[2] + .06], .014), k([DIRSEK[0] - .04, DIRSEK[1], DIRSEK[2] + .06], [BILEK[0] - .02, BILEK[1], BILEK[2] + .05], .011),
    k([.04, .45, -.05], [KALCA[0] - .02, KALCA[1] - .05, .1], .02), k([KALCA[0] - .02, KALCA[1] - .05, .1], [DIZ[0] - .04, DIZ[1], DIZ[2] - .06], .017), k([DIZ[0] - .04, DIZ[1], DIZ[2] - .06], [AYAK[0], AYAK[1] + .1, .06], .012),
    k([.04, 1.9, .04], [.06, 2.3, .02], .016)];
  const ATAR = [k([0, 1.72, -.04], [0, .45, -.1], .03), ...atarSol, ...ayna(atarSol, -1)];
  const toplarSol = atarSol.map(o => k([o.a[0] + .035, o.a[1], o.a[2] - .02], [o.b[0] + .035, o.b[1], o.b[2] - .02], o.ra * .95, o.rb * .95));
  const TOPLAR = [k([-.06, 1.7, -.07], [-.06, .45, -.12], .03), ...toplarSol, ...ayna(toplarSol, -1)];
  // Deri: baş, boyun, kollar ve bacaklar (gövde ayrıca üretilir)
  const deriSol = [k(OMUZ, DIRSEK, .15, .115), k(DIRSEK, BILEK, .115, .075), e([BILEK[0] + .01, BILEK[1] - .12, BILEK[2] + .01], [.075, .15, .04]), k(KALCA, DIZ, .235, .15), k(DIZ, AYAK, .15, .085), e([AYAK[0], -2.9, AYAK[2] + .1], [.1, .07, .2])];
  const DERI = [e([0, 2.56, .02], [.33, .42, .37]), k([0, 1.98, -.01], [0, 2.3, .01], .15), ...deriSol, ...ayna(deriSol, -1)];

  // --- Ağ (mesh) üretimi: [x,y,z,nx,ny,nz] üçgen listesi ---
  // Ayrıntı boyuta göre: küçük parçalar daha az üçgenle çizilir (zayıf telefonlar için)
  function elipsoid(out, [cx, cy, cz], [rx, ry, rz], dilim, halka){
    const m = Math.max(rx, ry, rz);
    dilim = dilim || (ZAYIF ? (m < .05 ? 6 : m < .1 ? 9 : 14) : m < .05 ? 9 : m < .1 ? 13 : 20); halka = halka || (ZAYIF ? (m < .05 ? 4 : m < .1 ? 6 : 8) : m < .05 ? 5 : m < .1 ? 8 : 12);
    // Noktalar bir kez hesaplanır, üçgenler bu tablodan yazılır
    const nok = [], sira = dilim + 1;
    for (let i = 0; i <= halka; i++) for (let j = 0; j <= dilim; j++){ const t = i / halka * Math.PI, f = j / dilim * Math.PI * 2; nok.push([Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]); }
    const yaz = p => { out.push(cx + p[0]*rx, cy + p[1]*ry, cz + p[2]*rz, p[0]/rx, p[1]/ry, p[2]/rz); };
    for (let i = 0; i < halka; i++) for (let j = 0; j < dilim; j++){
      const a = nok[i*sira + j], b = nok[(i + 1)*sira + j], c = nok[(i + 1)*sira + j + 1], d = nok[i*sira + j + 1];
      yaz(a); yaz(b); yaz(c); yaz(a); yaz(c); yaz(d);
    }
  }
  function koni(out, a, b, ra, rb, dilim = ZAYIF ? (ra < .03 ? 5 : ra < .08 ? 8 : 12) : ra < .03 ? 7 : ra < .08 ? 11 : 16){
    const d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], L = Math.hypot(...d) || 1e-6, u = d.map(v => v / L);
    const yan = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (p, q) => [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]];
    let v1 = cr(u, yan); const l1 = Math.hypot(...v1); v1 = v1.map(x => x / l1); const v2 = cr(u, v1);
    const egim = (ra - rb) / L;
    for (let j = 0; j < dilim; j++){
      const nok = (s, f) => { const c = Math.cos(f), sn = Math.sin(f), r = s ? rb : ra, m = s ? b : a;
        const yon = [v1[0]*c + v2[0]*sn, v1[1]*c + v2[1]*sn, v1[2]*c + v2[2]*sn];
        return [m[0] + yon[0]*r, m[1] + yon[1]*r, m[2] + yon[2]*r, yon[0] + u[0]*egim, yon[1] + u[1]*egim, yon[2] + u[2]*egim]; };
      const f0 = j / dilim * Math.PI * 2, f1 = (j + 1) / dilim * Math.PI * 2;
      const q = [nok(0, f0), nok(1, f0), nok(1, f1), nok(0, f1)];
      for (const ix of [0, 1, 2, 0, 2, 3]) out.push(...q[ix]);
    }
    elipsoid(out, a, [ra, ra, ra]); elipsoid(out, b, [rb, rb, rb]);
  }
  // Eliptik halka (kaburga, leğen): bas..son açı aralığında; egik: önde aşağı eğim
  function halkaAg(out, {c, rx, rz, tup, bas, son, egik}){
    const n1 = 26, n2 = 5;
    const nok = (a, b) => { const f = bas + (son - bas) * a / n1, g = b / n2 * Math.PI * 2;
      const cx = Math.sin(f) * rx, cz = -Math.cos(f) * rz, cy = -egik * (1 + Math.cos(f)) / 2 * .5;
      const ox = Math.sin(f) * Math.cos(g), oz = -Math.cos(f) * Math.cos(g), oy = Math.sin(g);
      return [c[0] + cx + ox*tup, c[1] + cy + oy*tup, c[2] + cz + oz*tup, ox, oy, oz]; };
    for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++){
      const q = [nok(i, j), nok(i + 1, j), nok(i + 1, j + 1), nok(i, j + 1)];
      for (const ix of [0, 1, 2, 0, 2, 3]) out.push(...q[ix]);
    }
  }
  function govdeDeri(out){
    const P = [[-.08, .22], [.05, .38], [.25, .45], [.6, .44], [.95, .4], [1.25, .44], [1.6, .5], [1.85, .55], [1.99, .5], [2.07, .3], [2.11, .14]];
    const dilim = 30, D = .6;
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < dilim; j++){
      const nok = (ii, jj) => { const [y, r] = P[ii], f = jj / dilim * Math.PI * 2; return [Math.cos(f) * r, y, Math.sin(f) * r * D - .01, Math.cos(f) / r, .1, Math.sin(f) / (r * D)]; };
      const q = [nok(i, j), nok(i + 1, j), nok(i + 1, j + 1), nok(i, j + 1)];
      for (const ix of [0, 1, 2, 0, 2, 3]) out.push(...q[ix]);
    }
  }
  const agaCevir = (liste, out = []) => { for (const p of liste) p.t === 'e' ? elipsoid(out, p.c, p.r) : p.t === 'k' ? koni(out, p.a, p.b, p.ra, p.rb) : halkaAg(out, p); return out; };

  // --- Küçük matris yardımcıları (sütun öncelikli 4x4) ---
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ let s = 0; for (let x = 0; x < 4; x++) s += a[x*4 + j] * b[i*4 + x]; o[i*4 + j] = s; } return o; };
  const perspektif = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); };
  const donY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); };
  const donX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); };
  const tasi = (x, y, z) => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  const uygula = (m, [x, y, z]) => [m[0]*x + m[4]*y + m[8]*z + m[12], m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14], m[3]*x + m[7]*y + m[11]*z + m[15]];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const karis = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 mvp;uniform mat4 mv;uniform vec3 kay;varying vec3 vn;varying vec3 vp;
    void main(){vec3 w=p+kay;vec4 q=mv*vec4(w,1.);vp=q.xyz;vn=normalize((mv*vec4(n,0.)).xyz);gl_Position=mvp*vec4(w,1.);}`;
  const FS = `precision mediump float;varying vec3 vn;varying vec3 vp;uniform vec3 renk;uniform float saydam;uniform float parla;uniform float kenar;
    void main(){vec3 N=normalize(vn);vec3 V=normalize(-vp);if(dot(N,V)<0.)N=-N;vec3 L=normalize(vec3(-.45,.6,.75));
    float d=max(dot(N,L),0.);float rim=pow(1.-max(dot(N,V),0.),2.);vec3 h=normalize(L+V);float sp=pow(max(dot(N,h),0.),30.)*.3;
    vec3 c=renk*(.5+.6*d)+sp+rim*vec3(.05,.07,.1);c=mix(c,vec3(1.),parla);
    float a=saydam<1.?min(1.,saydam+rim*kenar):1.;gl_FragColor=vec4(c,a);}`;

  let gl, prog, tuval, loc = {}, ag = {}, katman = {}, acik = false, rafNo = 0, aci = .45, egim = .06, kutu = {s:1, ox:0, oy:0, W:0, H:0}, ciz = true;
  let sec = [], flas = {}, gecis = {}, surukle = null, sonM = '', sonCizim = 0, sonOlcu = 0;
  // Görüntü kalitesi: cihaz yavaş kalırsa çözünürlük basamak basamak düşer, yetmezse basit şekillere geçilir
  let enDpr = ZAYIF ? 1 : 2, sade = ZAYIF, yavas = 0, sonKare = 0;
  function hizOlc(t){
    const dt = t - sonKare; sonKare = t;
    if (dt <= 0 || dt > 1000) return; // sekme arka plandaydı ya da arada çizim yoktu
    yavas = dt > 60 ? yavas + 1 : Math.max(0, yavas - 1);
    if (yavas < 10) return;
    yavas = 0;
    if (enDpr > 1) enDpr = 1; else if (!sade) sade = true; else if (enDpr > .75) enDpr = .75;
    ciz = true; sonOlcu = 0; if (sade && $('uc-kaynak')) $('uc-kaynak').textContent = '';
  }
  const gorunum = (() => { try { return {kemik:true, damar:true, ...JSON.parse(localStorage.getItem('vs-3d') || '{}')}; } catch { return {kemik:true, damar:true}; } })();
  const FOV = 30 * Math.PI / 180, KAMERA = 12;
  // Bölge seçilirken vücut parçalarına ayrılır (patlatılmış görünüm), seçim bitince yeniden birleşir.
  // Her bölgenin kayma yönü elle ayarlandı: önden bakınca parçalar birbirinin üstüne binmesin.
  // Kalp listede yok: dağılırken yerinde durur
  const DAGIL = {beyin:[0, .88, 0], agiz:[0, .58, .55], akciger:[0, .74, -.35], /* akciğer yukarı ve arkaya: içindeki kalp açıkta kalır */ karaciger:[-.82, .08, .45], mide:[.86, -.06, .45],
    bosaltim:[0, 0, 1], bagirsak:[0, 0, -.7], /* böbrek ve idrar kesesi yerinde öne gelir, bağırsak arkaya gider */ sagkol:[-.85, .14, 0], solkol:[.85, .14, 0], sagbacak:[-.42, -1, 0], solbacak:[.42, -1, 0]};
  let dag = {bas:0, son:0, t0:0}, dagE = 0;
  const kam = () => KAMERA * (1 + .32 * Math.max(0, Math.min(1, dagE))); // dağılınca kamera geri çekilir, parçalar ekrana sığar
  function dagilYap(hedef){ if (dag.son === hedef) return; dag = {bas:dagE, son:hedef, t0:performance.now()}; ciz = true; }
  function dagilAdim(t){
    const k = Math.min(1, (t - dag.t0) / (dag.son ? 750 : 600));
    // açılırken hafif taşıp geri gelir (saçılma hissi), kapanırken yumuşakça toplanır
    const e = dag.son ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
    dagE = dag.bas + (dag.son - dag.bas) * e;
    return k < 1;
  }
  // Parça kayması: dağılmışken her parça hafifçe süzülür
  const kayma = (id, t) => { const v = DAGIL[id]; if (!v || dagE <= 0) return [0, 0, 0]; const i = IDS.indexOf(id), b = Math.sin(t / 700 + i * 1.7) * .035 * Math.min(1, dagE);
    return [v[0] * dagE, v[1] * dagE + b, v[2] * dagE]; };
  let kaySon = {};

  // --- Gerçek anatomi modeli (BodyParts3D, CC BY 4.0): oyuna gzip + base64 olarak gömülüdür ---
  // Yüklenemezse (eski tarayıcı) yukarıdaki basit şekillerle çizilir.
  let model = null, modelDurum = 'yok';
  async function modelYukle(){
    const el = document.getElementById('model3d'), b64 = el && el.textContent.trim();
    if (b64 && b64.startsWith('__')) throw new Error('model yok');
    let buf;
    if (b64 === 'ayri'){ // internetteki oyun: model ayrı dosyadır, yalnızca 3D seçilince iner (sunucu/sunucu.js)
      const y = await fetch('model3d.bin'); if (!y.ok) throw new Error('model yok'); buf = await y.arrayBuffer();
    } else {
      if (!b64 || !window.DecompressionStream) throw new Error('model yok');
      const yazi = atob(b64), ham = new Uint8Array(yazi.length); for (let i = 0; i < ham.length; i++) ham[i] = yazi.charCodeAt(i);
      buf = await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    const bl = new DataView(buf).getUint32(0, true), bas = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, bl))), ofs = 4 + bl;
    const m = {gruplar:{}, merkez:{}};
    let ara = performance.now();
    for (const g of bas.gruplar){
      // Uzun iş bölünür: her ~12 ms'de bir tarayıcıya sıra verilir, ekran ve dokunma donmaz
      if (performance.now() - ara > 12){ await new Promise(r => setTimeout(r, 0)); ara = performance.now(); }
      const q = new Int16Array(buf, ofs + g.pv, g.n * 3), ix = new Uint16Array(buf, ofs + g.pi, g.i);
      const p = new Float32Array(g.n * 3), nr = new Float32Array(g.n * 3), v = new Float32Array(g.n * 6);
      for (let i = 0; i < g.n * 3; i++) p[i] = g.lo[i % 3] + (q[i] + 32768) / 65535 * g.ol[i % 3];
      for (let t = 0; t < g.i; t += 3){
        const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
        const ux = p[b] - p[a], uy = p[b+1] - p[a+1], uz = p[b+2] - p[a+2], wx = p[c] - p[a], wy = p[c+1] - p[a+1], wz = p[c+2] - p[a+2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        nr[a] += nx; nr[a+1] += ny; nr[a+2] += nz; nr[b] += nx; nr[b+1] += ny; nr[b+2] += nz; nr[c] += nx; nr[c+1] += ny; nr[c+2] += nz;
      }
      for (let i = 0; i < g.n; i++){
        const L = Math.hypot(nr[i*3], nr[i*3+1], nr[i*3+2]) || 1;
        const o = i * 6; v[o] = p[i*3]; v[o+1] = p[i*3+1]; v[o+2] = p[i*3+2]; v[o+3] = nr[i*3] / L; v[o+4] = nr[i*3+1] / L; v[o+5] = nr[i*3+2] / L;
      }
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      (m.gruplar[g.g] = m.gruplar[g.g] || []).push({vb, ib, n:g.i, p, ix, lo:g.lo, hi:g.lo.map((x, j) => x + g.ol[j])});
    }
    // Bölge merkezleri: işaretler organın ortasında, önden görünecek yerde durur
    for (const id of Object.keys(PARCA)){
      const pp = m.gruplar[id]; if (!pp) continue;
      let sx = 0, sy = 0, n = 0, zmax = -9;
      for (const c of pp){ for (let i = 0; i < c.p.length; i += 3){ sx += c.p[i]; sy += c.p[i+1]; n++; } zmax = Math.max(zmax, c.hi[2]); }
      m.merkez[id] = [sx / n, sy / n, zmax * .6];
    }
    model = m;
  }
  function tampon(veri){ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(veri), gl.STATIC_DRAW); return {b, n:veri.length / 6}; }
  // Basit şekiller: yalnızca ayrıntılı model kullanılmayacaksa üretilir (hafif görünüm, eski tarayıcı)
  function basitKur(){
    if (katman.deri) return;
    for (const id of Object.keys(PARCA)) ag[id] = tampon(agaCevir(PARCA[id]));
    katman.kemik = tampon(agaCevir(KEMIK)); katman.atar = tampon(agaCevir(ATAR)); katman.toplar = tampon(agaCevir(TOPLAR));
    const d = agaCevir(DERI); govdeDeri(d); katman.deri = tampon(d);
  }
  function dugmeCiz(){
    $('uc-dug').innerHTML = `<button type="button" data-g="kemik" aria-pressed="${gorunum.kemik}" title="Kemikleri ${gorunum.kemik ? 'gizle' : 'göster'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4.5a2.2 2.2 0 0 0-3 3 2.2 2.2 0 0 0 2 3.2l6.8 6.8a2.2 2.2 0 0 0 3.2 2 2.2 2.2 0 0 0 3-3 2.2 2.2 0 0 0-2-3.2l-6.8-6.8a2.2 2.2 0 0 0-3.2-2z" fill="#f3ead6" stroke="#4a2c1f" stroke-width="1.4"/></svg><span>Kemik</span></button>
      <button type="button" data-g="damar" aria-pressed="${gorunum.damar}" title="Damarları ${gorunum.damar ? 'gizle' : 'göster'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3c0 6-3 8-3 13M12 3v18M16 3c0 6 3 8 3 13" fill="none" stroke="#d33" stroke-width="2.2" stroke-linecap="round"/></svg><span>Damar</span></button>
      <span class="ara"></span>
      <button type="button" data-d="-1" aria-label="Sola çevir">⟲</button><button type="button" data-d="1" aria-label="Sağa çevir">⟳</button>`;
  }
  function kur(){
    if (!tuval){
      tuval = document.createElement('canvas'); tuval.id = 'uc'; tuval.setAttribute('aria-label', '3D insan vücudu: çevirmek için sürükle, seçmek için organa dokun');
      gl = tuval.getContext('webgl', {antialias:!ZAYIF, alpha:true, premultipliedAlpha:false}) || tuval.getContext('experimental-webgl', {alpha:true, premultipliedAlpha:false});
      if (!gl){ tuval = null; return false; }
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      for (const a of ['p', 'n']) loc[a] = gl.getAttribLocation(prog, a);
      for (const u of ['mvp', 'mv', 'renk', 'saydam', 'parla', 'kenar', 'kay']) loc[u] = gl.getUniformLocation(prog, u);
      if (window.PointerEvent){ tuval.addEventListener('pointerdown', basla); tuval.addEventListener('pointermove', hareket); tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', () => surukle = null); }
      else { // Safari 13 ve Chrome 55 öncesi: dokunma ve fare olayları
        const dok = f => ev => { ev.preventDefault(); f(ev.changedTouches[0]); };
        tuval.addEventListener('touchstart', dok(basla), {passive:false}); tuval.addEventListener('touchmove', dok(hareket), {passive:false}); tuval.addEventListener('touchend', dok(birak), {passive:false}); tuval.addEventListener('touchcancel', () => surukle = null);
        tuval.addEventListener('mousedown', basla); addEventListener('mousemove', hareket); addEventListener('mouseup', birak);
      }
      tuval.addEventListener('wheel', ev => { ev.preventDefault(); aci += ev.deltaY * .004; ciz = true; }, {passive:false});
      tuval.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft'){ aci -= .3; ciz = true; } if (ev.key === 'ArrowRight'){ aci += .3; ciz = true; } });
      tuval.tabIndex = 0;
    }
    $('map').after(tuval);
    if (!$('uc-ipucu')) tuval.insertAdjacentHTML('afterend', '<div id="uc-ipucu">Çevirmek için sürükle</div><div id="uc-dug"></div>');
    dugmeCiz();
    $('uc-dug').onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.d) donustur(aci + (+b.dataset.d) * Math.PI / 2);
      if (b.dataset.g){ gorunum[b.dataset.g] = !gorunum[b.dataset.g]; try { localStorage.setItem('vs-3d', JSON.stringify(gorunum)); } catch {} dugmeCiz(); ciz = true; }
    };
    if (!$('uc-kaynak')) $('uc-dug').insertAdjacentHTML('afterend', '<div id="uc-kaynak"></div>');
    if (modelDurum === 'yok' && !sade){ // hafif görünümde ayrıntılı model hiç açılmaz
      modelDurum = 'yukleniyor';
      modelYukle().then(() => { modelDurum = 'hazir'; !sade && $('uc-kaynak') && ($('uc-kaynak').textContent = '3D model: BodyParts3D, © DBCLS, CC BY 4.0'); })
        .catch(() => { modelDurum = 'hata'; }).finally(() => { ciz = true; sonM = ''; });
    } else if (model && !sade) $('uc-kaynak').textContent = '3D model: BodyParts3D, © DBCLS, CC BY 4.0';
    if (!gozcu && window.ResizeObserver) gozcu = new ResizeObserver(() => { sonOlcu = 0; ciz = true; });
    if (gozcu){ gozcu.disconnect(); gozcu.observe(tuval); }
    sonOlcu = 0; acik = true; ciz = true; sonM = ''; cancelAnimationFrame(rafNo); rafNo = requestAnimationFrame(kare);
    return true;
  }
  function kapat(){ dag = {bas:0, son:0, t0:0}; dagE = 0; acik = false; cancelAnimationFrame(rafNo); tuval?.remove(); $('uc-ipucu')?.remove(); $('uc-dug')?.remove(); $('uc-kaynak')?.remove(); }
  function donustur(hedef){ const bas = aci, t0 = performance.now(); const adim = () => { const p = Math.min(1, (performance.now() - t0) / 450); aci = bas + (hedef - bas) * (1 - (1 - p) ** 3); ciz = true; if (p < 1) requestAnimationFrame(adim); }; adim(); }

  function matrisler(){
    const mv = carp(tasi(0, -.02, -kam()), carp(donX(egim), donY(aci)));
    return {mv, mvp:carp(perspektif(FOV, 360 / 640, 1, 40), mv)};
  }
  let gozcu = null;
  function boyutla(){
    const r = tuval.getBoundingClientRect(), dpr = Math.min(enDpr, window.devicePixelRatio || 1);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (tuval.width !== W || tuval.height !== H){ tuval.width = W; tuval.height = H; ciz = true; }
    const s = Math.min(r.width / 360, r.height / 640);
    kutu = {s, ox:(r.width - 360 * s) / 2, oy:(r.height - 640 * s) / 2, W:r.width, H:r.height, dpr, left:r.left, top:r.top};
  }
  function renkOf(id, t){
    let c = hex(DOGAL[id]); const o = S?.sahip?.[id];
    if (o) c = karis(c, hex(R[o].hex), .9);
    const g = gecis[id]; if (g){ const p = Math.min(1, (t - g.t0) / 900); c = karis(c, karis(hex(DOGAL[id]), hex(R[g.rol].hex), .9), p); }
    // seçilemeyen bölgeler yalnızca biraz kararır; grup rengi seçerken de tanınır
    if (sec.length && !sec.includes(id)) c = c.map(v => v * .72 + .06);
    return c;
  }
  function kare(t){
    if (!acik) return;
    rafNo = requestAnimationFrame(kare);
    if ($('s-map').classList.contains('hide') || document.hidden) return;
    const acilis = dagilAdim(t); if (acilis) ciz = true;
    if (!sonOlcu || (!gozcu && t - sonOlcu > 300)){ sonOlcu = t; boyutla(); } // alan değişince gozcu sonOlcu'yu sıfırlar
    const hareketli = sec.length || Object.keys(flas).length || Object.keys(gecis).length || dagE > 0;
    if (!ciz && !hareketli) return;
    if (!ciz && t - sonCizim < (ZAYIF ? 120 : 45)) return; // yalnızca parıltı varken saniyede ~20 kare (hafif görünümde ~8): telefonun pilini korur
    if (ciz && (acilis || surukle)) hizOlc(t); else { sonKare = 0; yavas = 0; }
    ciz = false; sonCizim = t;
    const {mv, mvp} = matrisler(), d = kutu.dpr;
    gl.viewport(Math.round(kutu.ox * d), Math.round((kutu.H - kutu.oy - 640 * kutu.s) * d), Math.round(360 * kutu.s * d), Math.round(640 * kutu.s * d));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(loc.mvp, false, mvp); gl.uniformMatrix4fv(loc.mv, false, mv);
    const bagla = a => { gl.bindBuffer(gl.ARRAY_BUFFER, a.b); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, a.n); };
    kaySon = {}; for (const id of IDS) kaySon[id] = kayma(id, t);
    const kaydir = id => gl.uniform3fv(loc.kay, id ? kaySon[id] : [0, 0, 0]);
    kaydir(null);
    const boya = (renk, saydam, parla = 0, kenar = .5) => { gl.uniform3fv(loc.renk, renk); gl.uniform1f(loc.saydam, saydam); gl.uniform1f(loc.parla, parla); gl.uniform1f(loc.kenar, kenar); };
    const parlaklik = id => {
      let p = sec.includes(id) ? .18 + .18 * Math.sin(t / 160) : 0;
      const f = flas[id]; if (f){ const q = (t - f) / 500; if (q >= 1) delete flas[id]; else p = Math.max(p, .55 * Math.sin(q * Math.PI)); }
      if (gecis[id] && t - gecis[id].t0 > 1200) delete gecis[id];
      return p;
    };
    if (modelDurum === 'yukleniyor' && !sade) return;
    if (model && !sade){ modelCiz(t, bagla, boya, parlaklik, kaydir); izdus(mvp); return; }
    basitKur();
    // 1) Opak: organlar, kemikler, damarlar
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    for (const id of IDS){ if (!ag[id] || SAYDAM[id]) continue; kaydir(id); boya(renkOf(id, t), 1, parlaklik(id)); bagla(ag[id]); }
    kaydir(null);
    const sol = Math.max(0, 1 - Math.min(1, dagE) * 1.6); // kemik, damar ve deri dağılırken solar
    // 2) Yarı saydam: kemikler (organlar arkadan görünsün), damarlar, kaslar (kollar, bacaklar), en son deri
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // saydamlık tuvalin kendi alfa kanalında doğru birikir
    gl.depthMask(false);
    if (sol > 0 && gorunum.damar){ boya(hex('#c9283a'), .95 * sol, 0, 0); bagla(katman.atar); boya(hex('#2f5fb8'), .95 * sol, 0, 0); bagla(katman.toplar); }
    if (sol > 0 && gorunum.kemik){ boya(hex('#e9dfc6'), .55 * sol, 0, .3); bagla(katman.kemik); }
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    for (const id of IDS){ if (!ag[id] || !SAYDAM[id]) continue; const o = S?.sahip?.[id]; kaydir(id); boya(renkOf(id, t), gorunum.kemik && sol > 0 ? (o ? .78 : .4) : (o ? .93 : .8), parlaklik(id), .3); bagla(ag[id]); }
    kaydir(null);
    if (sol > 0){ boya(hex('#9fd3f2'), .08 * sol, 0, .5 * sol); bagla(katman.deri); }
    gl.disable(gl.CULL_FACE); gl.depthMask(true);
    izdus(mvp);
  }
  // Organ merkezlerini 360x640 haritasına izdüşür: işaretler ve efektler 3D ile birlikte hareket eder
  function izdus(mvp){
    let iz = '';
    for (const id of IDS){
      const m0 = (model && !sade && model.merkez[id]) || MERKEZ3[id] || [0, 0, 0], k = kaySon[id] || [0, 0, 0], c = uygula(mvp, [m0[0] + k[0], m0[1] + k[1], m0[2] + k[2]]);
      M[id] = [Math.round((c[0] / c[3] + 1) * 1800) / 10, Math.round((1 - c[1] / c[3]) * 3200) / 10]; iz += M[id];
    }
    if (iz !== sonM){ sonM = iz; if (S) isaretYerleri(); }
  }
  function modelCiz(t, bagla, boya, parlaklik, kaydir){
    const ciz_ = parcalar => { for (const c of parcalar || []){
      gl.bindBuffer(gl.ARRAY_BUFFER, c.vb); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.ib); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0); } };
    const G = model.gruplar;
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    for (const id of IDS){ if (SAYDAM[id]) continue; kaydir(id); boya(renkOf(id, t), 1, parlaklik(id)); ciz_(G[id]); }
    kaydir(null);
    const sol = Math.max(0, 1 - Math.min(1, dagE) * 1.6); // kemik, damar ve deri dağılırken solar
    // Damarlar opak; kemikler yarı saydam: kaburgaların arkasındaki organların rengi görünsün
    if (sol >= 1 && gorunum.damar){ boya(hex('#c9283a'), 1); ciz_(G.atar); boya(hex('#2f5fb8'), 1); ciz_(G.toplar); }
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (sol > 0 && sol < 1 && gorunum.damar){ boya(hex('#c9283a'), sol, 0, 0); ciz_(G.atar); boya(hex('#2f5fb8'), sol, 0, 0); ciz_(G.toplar); }
    if (sol > 0 && gorunum.kemik){ boya(hex('#ebe1c8'), .5 * sol, 0, .35); ciz_(G.kemik); }
    for (const id of IDS){ if (!SAYDAM[id]) continue; const o = S?.sahip?.[id]; kaydir(id); boya(renkOf(id, t), gorunum.kemik && sol > 0 ? (o ? .8 : .4) : (o ? .94 : .82), parlaklik(id), .3); ciz_(G[id]); }
    kaydir(null);
    if (sol > 0){ gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); boya(hex('#9fd3f2'), .07 * sol, 0, .45 * sol); ciz_(G.deri); }
    gl.disable(gl.CULL_FACE); gl.depthMask(true);
  }

  // --- Dokunma: sürükle = çevir, kısa dokunuş = seç ---
  function basla(ev){ boyutla(); surukle = {x:ev.clientX, y:ev.clientY, a:aci, e:egim, oynadi:false}; if (ev.pointerId !== undefined) tuval.setPointerCapture?.(ev.pointerId); }
  function hareket(ev){
    if (!surukle) return;
    const dx = ev.clientX - surukle.x, dy = ev.clientY - surukle.y;
    if (!surukle.oynadi && Math.hypot(dx, dy) < 7) return;
    surukle.oynadi = true; $('uc-ipucu')?.classList.add('git');
    aci = surukle.a + dx * .011; egim = Math.max(-.45, Math.min(.45, surukle.e + dy * .006)); ciz = true;
  }
  function birak(ev){
    const s = surukle; surukle = null; if (!s || s.oynadi) return;
    boyutla(); const id = isinla(ev.clientX, ev.clientY); if (!id) return;
    if (secimCoz && sec.includes(id)){ const r = secimCoz; secimCoz = null; siraSende(false); guncelle(); r(id); }
    else balon(id);
  }
  // Işın: kameradan dokunulan noktaya; model uzayına çevrilip organlarla kesiştirilir (kemik, damar ve deri seçilmez)
  function isinla(cx, cy){
    const x = (cx - kutu.left - kutu.ox) / kutu.s, y = (cy - kutu.top - kutu.oy) / kutu.s;
    if (x < 0 || x > 360 || y < 0 || y > 640) return null;
    const t = Math.tan(FOV / 2);
    const ters = v => { const c1 = Math.cos(-egim), s1 = Math.sin(-egim), a1 = [v[0], v[1]*c1 - v[2]*s1, v[1]*s1 + v[2]*c1];
      const c2 = Math.cos(-aci), s2 = Math.sin(-aci); return [a1[0]*c2 + a1[2]*s2, a1[1], -a1[0]*s2 + a1[2]*c2]; };
    const o0 = ters([0, .02, kam()]); let d = ters([(x / 180 - 1) * t * 360 / 640, (1 - y / 320) * t, -1]); const L = Math.hypot(...d); d = d.map(v => v / L);
    let en = Infinity, bul = null;
    if (model && !sade){
      for (const id of IDS) for (const c of model.gruplar[id] || []){
        const k = kaySon[id] || [0, 0, 0], o = [o0[0] - k[0], o0[1] - k[1], o0[2] - k[2]]; // parça dağılmışsa ışın da o kadar kaydırılır
        // önce kutu testi
        let t0 = -Infinity, t1 = Infinity;
        for (let a = 0; a < 3; a++){ const lo = (c.lo[a] - .03 - o[a]) / d[a], hi = (c.hi[a] + .03 - o[a]) / d[a]; t0 = Math.max(t0, Math.min(lo, hi)); t1 = Math.min(t1, Math.max(lo, hi)); }
        if (t0 > t1 || t1 < 0 || t0 > en) continue;
        const p = c.p, ix = c.ix;
        for (let i = 0; i < ix.length; i += 3){
          const A = ix[i] * 3, B = ix[i+1] * 3, C = ix[i+2] * 3;
          const e1x = p[B] - p[A], e1y = p[B+1] - p[A+1], e1z = p[B+2] - p[A+2], e2x = p[C] - p[A], e2y = p[C+1] - p[A+1], e2z = p[C+2] - p[A+2];
          const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz;
          if (Math.abs(det) < 1e-9) continue;
          const f = 1 / det, sx = o[0] - p[A], sy = o[1] - p[A+1], sz = o[2] - p[A+2], u = f * (sx * hx + sy * hy + sz * hz);
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = f * (d[0] * qx + d[1] * qy + d[2] * qz);
          if (w < 0 || u + w > 1) continue;
          const tt = f * (e2x * qx + e2y * qy + e2z * qz);
          if (tt > 0 && tt < en){ en = tt; bul = id; }
        }
      }
      return bul;
    }
    let o = o0;
    const kure = (c, r) => { const q = [(o[0]-c[0])/r[0], (o[1]-c[1])/r[1], (o[2]-c[2])/r[2]], w = [d[0]/r[0], d[1]/r[1], d[2]/r[2]];
      const A_ = w[0]*w[0] + w[1]*w[1] + w[2]*w[2], B = 2*(q[0]*w[0] + q[1]*w[1] + q[2]*w[2]), C = q[0]*q[0] + q[1]*q[1] + q[2]*q[2] - 1, D = B*B - 4*A_*C;
      return D < 0 ? Infinity : (-B - Math.sqrt(D)) / (2*A_); };
    for (const id of IDS) for (const p of PARCA[id] || []){
      const k = kaySon[id] || [0, 0, 0]; o = [o0[0] - k[0], o0[1] - k[1], o0[2] - k[2]];
      let tt = Infinity;
      // ince parçalar (soluk borusu, üreter) parmakla seçilebilsin diye biraz büyütülür
      if (p.t === 'e') tt = kure(p.c, p.r.map(v => Math.max(v, .06)));
      else for (let i = 0; i <= 8; i++){ const f = i / 8, c = p.a.map((v, j) => v + (p.b[j] - v) * f), r = Math.max(.06, p.ra + (p.rb - p.ra) * f); tt = Math.min(tt, kure(c, [r, r, r])); }
      if (tt > 0 && tt < en){ en = tt; bul = id; }
    }
    return bul;
  }

  return {
    get acik(){ return acik; }, kur, kapat,
    // "Hafif görünüm" düğmesi değişince: ayrıntılı ve basit çizim arasında geçer
    kalite(){ katman = {}; ag = {}; enDpr = ZAYIF ? 1 : 2; sade = ZAYIF; yavas = 0; sonOlcu = 0; if (acik){ kapat(); kur(); } },
    guncelle(s){ sec = s || []; dagilYap(sec.length ? 1 : 0); ciz = true; },
    parla(id){ flas[id] = performance.now(); ciz = true; return new Promise(r => setTimeout(r, 500)); },
    dalga(id, rol){ gecis[id] = {rol, t0:performance.now()}; ciz = true; return new Promise(r => setTimeout(r, 950)); }
  };
})();
