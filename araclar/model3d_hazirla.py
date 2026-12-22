# 3D vücut modeli hazırlama: BodyParts3D verisinden (CC BY 4.0) oyun için küçük bir model üretir.
# Girdi: human-atlas (BodyParts3D 4.0, sadeleştirilmiş) + BodyParts3D 3.0 STL (akciğer ve karaciğer)
# Çıktı: kaynak/model3d.bin (derlemede oyunun içine gzip + base64 olarak gömülür)
# Kaynaklar (GitHub): ashemag/human-atlas (public/models) ve Kevin-Mattheus-Moerman/BodyParts3D (stl).
# Aşağıdaki HA ve STL yollarını bu depoların indirildiği yere göre değiştirin.
import json, gzip, struct, sys, re
import numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from model3d_stl import oku

HA = '/home/claude/model/human-atlas/public/models/'
STL = '/home/claude/model/bp3/assets/BodyParts3D_data/stl/'
atlas = json.load(open(HA + 'atlas.json'))
P = atlas['parts']
parcalar = {}
def chunk(i, _c={}):
    if i not in _c: _c[i] = gzip.open(HA + f'body-{i}.bin.gz').read()
    return _c[i]
def mesh(p):
    b = chunk(p['chunk'])
    v = np.frombuffer(b, np.float32, p['vertexCount'] * 3, p['positions']).reshape(-1, 3).astype(np.float64)
    f = np.frombuffer(b, np.uint32, p['indexCount'], p['indices']).reshape(-1, 3).astype(np.int64)
    return v, f
def stlMesh(ad):
    t = oku(STL + ad + '.stl').reshape(-1, 3) / 1000.0
    v = np.stack([t[:, 0] + .003, t[:, 2] + .050, -t[:, 1] - .093], 1)
    # aynı noktaları birleştir
    q = np.round(v / 1e-5).astype(np.int64)
    _, ix, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    return v[ix], inv.reshape(-1, 3)

merkez = lambda p: np.mean(np.array(p['bounds']), 0)
ad = lambda p: p['name'].lower()
has = lambda p, *k: any(x in ad(p) for x in k)

gruplar = {}  # ad -> list of (v,f)
def ekle(g, vf): gruplar.setdefault(g, []).append(vf)

KAFATASI_KAPAK = ('frontal bone', 'parietal bone', 'occipital bone')
for p in P:
    s, c = p['system'], merkez(p)
    if p['name'] == 'Skin': ekle('deri', mesh(p)); continue
    if s == 'integumentary': continue
    # Ağız ve boğaz
    if has(p, 'tongue', 'esophagus', 'trachea', 'epiglottis', 'pharyn', 'tooth', 'gingiva') and not has(p, 'artery', 'vein', 'nerve'):
        ekle('agiz', mesh(p)); continue
    if s == 'skeletal':
        if has(p, *KAFATASI_KAPAK): continue
        ekle('kemik', mesh(p)); continue
    if s == 'connective':
        if has(p, 'cartilage'): ekle('kemik', mesh(p))
        continue
    if s == 'nervous':
        if c[1] > 1.52 and not has(p, 'nerve', 'tentorium', 'falx', 'ventricle'): ekle('beyin', mesh(p))
        continue
    if s == 'cardiac':
        if has(p, 'wall of ventricle', 'wall of left atrium', 'wall of right atrium'): ekle('kalp', mesh(p))
        continue
    if s == 'respiratory':
        if has(p, 'bronch'): ekle('akciger', mesh(p))
        continue
    if s == 'digestive':
        if has(p, 'stomach') or (has(p, 'pancreas') and not has(p, 'duct')): ekle('mide', mesh(p))
        elif has(p, 'gallbladder', 'caudate lobe of liver'): ekle('karaciger', mesh(p))
        elif has(p, 'colon', 'rectum', 'appendix', 'cecum', 'caecum', 'duodenum', 'jejunum', 'ileum', 'sigmoid') and not has(p, 'meso', 'taenia'): ekle('bagirsak', mesh(p))
        continue
    if s == 'lymphatic':
        if has(p, 'spleen'): ekle('mide', mesh(p))
        continue
    if s == 'urinary': ekle('bosaltim', mesh(p)); continue
    if s == 'endocrine':
        if has(p, 'adrenal'): ekle('bosaltim', mesh(p))
        continue
    if s == 'muscular':
        lo, hi = np.array(p['bounds'])
        if c[1] < .86 and hi[1] < 1.0: ekle('solbacak' if c[0] > 0 else 'sagbacak', mesh(p))
        elif abs(c[0]) > .17 and lo[1] > .55 and hi[1] < 1.5: ekle('solkol' if c[0] > 0 else 'sagkol', mesh(p))
        continue
    if s in ('arterial', 'venous'):
        lo, hi = np.array(p['bounds'])
        if np.linalg.norm(hi - lo) > .09: ekle('atar' if s == 'arterial' else 'toplar', mesh(p))
        continue
for f in ['FMA7333', 'FMA7337', 'FMA7383', 'FMA7370', 'FMA7371']: ekle('akciger', stlMesh(f))
ekle('karaciger', stlMesh('FMA7197'))

# --- Sadeleştirme: ızgara kümeleme (vertex clustering) ---
HUCRE = {'deri': .013, 'kemik': .0075, 'atar': .008, 'toplar': .009, 'beyin': .0085, 'akciger': .008, 'karaciger': .007, 'kalp': .005,
         'mide': .005, 'bosaltim': .004, 'bagirsak': .0065, 'agiz': .004, 'sagkol': .008, 'solkol': .008, 'sagbacak': .01, 'solbacak': .01}
def sadelestir(v, f, h):
    q = np.floor(v / h).astype(np.int64)
    _, inv = np.unique(q, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    n = inv.max() + 1
    yeni = np.zeros((n, 3)); say = np.zeros(n)
    np.add.at(yeni, inv, v); np.add.at(say, inv, 1); yeni /= say[:, None]
    F = inv[f]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    if len(F): _, ix = np.unique(np.sort(F, 1), axis=0, return_index=True); F = F[np.sort(ix)]
    kul = np.unique(F); harita = -np.ones(n, np.int64); harita[kul] = np.arange(len(kul))
    return yeni[kul], harita[F]
def normaller(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    fn = np.cross(b - a, c - a)
    n = np.zeros_like(v)
    for i in range(3): np.add.at(n, f[:, i], fn)
    L = np.linalg.norm(n, axis=1, keepdims=True); L[L == 0] = 1
    return n / L

# Oyun dünyası: ayak y=-2.97, baş üstü y=+2.97 (yükseklik 5.94); x,z ortalanır
sk = np.array([p for p in P if p['name'] == 'Skin'][0]['bounds'])
olcek = 5.94 / (sk[1][1] - sk[0][1]); ox = (sk[0][0] + sk[1][0]) / 2; oz = (sk[0][2] + sk[1][2]) / 2
dunya = lambda v: np.stack([(v[:, 0] - ox) * olcek, (v[:, 1] - sk[0][1]) * olcek - 2.97, (v[:, 2] - oz) * olcek], 1)

cikti = []
toplam = 0
for g, liste in gruplar.items():
    V, F, ofs = [], [], 0
    for v, f in liste:
        v2, f2 = sadelestir(v, f, HUCRE[g])
        if len(f2) == 0: continue
        V.append(v2); F.append(f2 + ofs); ofs += len(v2)
    V = dunya(np.concatenate(V)); F = np.concatenate(F)
    # 65535 noktayı aşan grubu parçalara böl (WebGL1 16 bit indeks)
    parca_no = 0
    bas = 0
    while bas < len(F):
        son = bas; kul = {}
        while son < len(F) and len(kul) < 65000:
            for x in F[son]:
                if x not in kul: kul[x] = len(kul)
            son += 1
        idx = np.array(list(kul.keys())); f_ = np.vectorize(kul.get)(F[bas:son])
        v_ = V[idx]; n_ = normaller(v_, f_)
        cikti.append((g, v_, n_, f_)); toplam += len(f_)
        bas = son; parca_no += 1
    print(f'{g:10s} parça {len(liste):4d}  üçgen {len(F):7d}  nokta {len(V):7d}')
print('toplam üçgen', toplam)

# --- Paketleme: başlık JSON + konumlar int16 (grup sınırlarına göre) + normaller int8 + indeksler uint16 ---
basliklar, govde = [], bytearray()
for g, v, n, f in cikti:
    lo, hi = v.min(0), v.max(0); ol = np.maximum(hi - lo, 1e-6)
    qv = np.round((v - lo) / ol * 65535 - 32768).astype(np.int16)
    qn = np.round(n * 127).astype(np.int8)
    def hizala():
        while len(govde) % 4: govde.append(0)
    hizala(); pv = len(govde); govde += qv.tobytes()
    pn = -1  # normaller oyunda yüklenirken hesaplanır
    hizala(); pi = len(govde); govde += f.astype(np.uint16).tobytes()
    basliklar.append({'g': g, 'n': int(len(v)), 'i': int(f.size), 'pv': pv, 'pn': pn, 'pi': pi, 'lo': [round(float(x), 5) for x in lo], 'ol': [round(float(x), 5) for x in ol]})
bj = json.dumps({'gruplar': basliklar, 'kaynak': 'BodyParts3D, © The Database Center for Life Science, CC BY 4.0'}).encode()
while len(bj) % 4: bj += b' '
veri = struct.pack('<I', len(bj)) + bj + bytes(govde)
open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'kaynak', 'model3d.bin'), 'wb').write(veri)
print('dosya', len(veri) // 1024, 'KB', 'gzip', len(gzip.compress(veri)) // 1024, 'KB')
