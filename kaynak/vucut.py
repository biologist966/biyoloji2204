# Anatomik vücut illüstrasyonu: SVG parçalarını üretir (viewBox 0 0 360 640).
# Sol yarı kübik eğrilerle tanımlanır, sağ yarı ayna görüntüsüyle kapanır.
import json, os

def m(p): return (round(360 - p[0], 1), p[1])
def fmt(p): return f"{p[0]:g} {p[1]:g}"

# Sol yarı: boyun üstünden kasığa, (p0, c1, c2, p3) dizisi
SOL = [
 ((180,96),(172,96),(166,98),(165,104)),
 ((165,104),(165,116),(163,124),(156,130)),     # boyun
 ((156,130),(140,136),(114,136),(102,148)),     # trapez → omuz
 ((102,148),(90,160),(86,176),(85,194)),        # omuz yuvarlağı
 ((85,194),(82,232),(78,266),(74,300)),         # üst kol dış
 ((74,300),(71,322),(68,340),(67,354)),         # ön kol dış
 ((67,354),(60,366),(56,382),(61,396)),         # el dış
 ((61,396),(65,408),(79,408),(83,396)),         # el alt
 ((83,396),(86,384),(88,370),(90,356)),         # el iç
 ((90,356),(94,326),(99,290),(104,256)),        # ön kol iç
 ((104,256),(107,226),(112,204),(122,186)),     # koltuk altına
 ((122,186),(124,224),(128,262),(128,300)),     # gövde yanı → bel
 ((128,300),(127,330),(118,350),(118,374)),     # kalça
 ((118,374),(118,430),(126,490),(134,546)),     # bacak dış
 ((134,546),(136,560),(137,572),(135,584)),     # ayak bileği dış
 ((135,584),(124,592),(110,600),(112,610)),     # ayak dış
 ((112,610),(114,618),(130,619),(152,617)),     # taban
 ((152,617),(166,616),(169,610),(167,600)),     # parmak ucu → iç
 ((167,600),(165,590),(165,578),(166,562)),     # iç bilek
 ((166,562),(170,514),(174,460),(176,418)),     # bacak iç → kasık
 ((176,418),(177,412),(183,412),(184,418)),     # kasık (simetrik ortası)
]
def tam_yol():
    segs = SOL[:-1]
    d = f"M{fmt(segs[0][0])} " + " ".join(f"C{fmt(c1)} {fmt(c2)} {fmt(p3)}" for _,c1,c2,p3 in segs)
    d += f" C{fmt(SOL[-1][1])} {fmt(SOL[-1][2])} {fmt(SOL[-1][3])}"
    for p0,c1,c2,p3 in reversed(segs):
        d += f" C{fmt(m(c2))} {fmt(m(c1))} {fmt(m(p0))}"
    return d + " Z"

GOVDE = tam_yol()
BAS = "M180 18 C202 18 216 36 216 60 C216 84 202 104 180 104 C158 104 144 84 144 60 C144 36 158 18 180 18 Z"

def ayna_yol(d):
    # Mutlak (büyük harfli) yollarda x koordinatlarını aynalar; H değeri x, V değeri y'dir
    import re
    out, komut, sira = [], None, 0
    for tok in re.findall(r'[A-Za-z]|-?\d*\.?\d+', d):
        if tok.isalpha():
            komut, sira = tok, 0; out.append(tok); continue
        v = float(tok)
        if komut == 'H': x = True
        elif komut == 'V': x = False
        elif komut == 'A': x = (sira % 7) == 5
        else: x = (sira % 2) == 0
        if komut == 'A' and (sira % 7) == 4: v = 1 - v  # tarama yönü
        out.append(f"{(360 - v) if x else v:g}"); sira += 1
    return " ".join(out)

# Bölge alanları (vücut sınırıyla kesişir)
KOLSOL = "M0 90 L146 126 L124 190 L116 300 L110 440 L0 440 Z"
ALAN = {
 'beyin': "M120 0 H240 V64 H120 Z",
 'agiz':  "M120 64 H240 V132 L214 128 L146 128 L120 132 Z",
 'sagkol': KOLSOL,
 'solkol': ayna_yol(KOLSOL),
 'akciger': "M146 128 L214 128 L236 190 L244 262 L116 262 L124 190 Z M193 212 C186 202 172 206 174 222 C176 236 190 246 198 252 C206 244 218 232 216 220 C214 206 200 202 193 212 Z",
 'kalp': "M193 212 C186 202 172 206 174 222 C176 236 190 246 198 252 C206 244 218 232 216 220 C214 206 200 202 193 212 Z",
 'karaciger': "M110 262 H182 V314 H110 Z",
 'mide': "M182 262 H250 V314 H182 Z",
 'pankreas': "M110 314 H250 V338 H110 Z",
 'incebagirsak': "M150 344 H210 Q216 344 216 350 V394 Q216 400 210 400 H150 Q144 400 144 394 V350 Q144 344 150 344 Z",
 'kalinbagirsak': "M110 338 H250 V416 H110 Z M150 344 H210 Q216 344 216 350 V394 Q216 400 210 400 H150 Q144 400 144 394 V350 Q144 344 150 344 Z",
 'sagbacak': "M100 416 H180 V566 H100 Z",
 'solbacak': "M180 416 H260 V566 H180 Z",
 'sagayak': "M90 566 H180 V640 H90 Z",
 'solayak': "M180 566 H270 V640 H180 Z",
}
MERKEZ = {'beyin':(180,44),'agiz':(180,118),'sagkol':(92,250),'solkol':(268,250),'akciger':(150,196),
 'kalp':(195,228),'karaciger':(146,288),'mide':(214,288),'pankreas':(180,326),'incebagirsak':(180,372),
 'kalinbagirsak':(230,364),'sagbacak':(152,476),'solbacak':(208,476),'sagayak':(142,600),'solayak':(218,600)}

# --- Organ çizimleri ---
akc_sol = "M168 140 C160 138 146 146 138 162 C128 184 124 220 126 246 C127 256 136 260 146 256 C158 250 168 246 172 238 C174 214 174 176 172 150 C171 144 170 140 168 140 Z"
akc_sag = ayna_yol(akc_sol.replace("172 238", "172 238"))
ORGAN = f'''
<g id="organlar">
 <!-- beyin -->
 <path d="M180 26 C196 24 210 36 210 52 C211 62 204 66 196 64 C190 66 184 64 180 62 C176 64 170 66 164 64 C156 66 149 62 150 52 C150 36 164 24 180 26 Z" fill="url(#gBeyin)" stroke="#c76b84" stroke-width="1.2"/>
 <path d="M180 27 V62 M160 36 q6 4 4 10 q-4 6 2 10 M168 30 q-2 6 4 8 M200 36 q-6 4 -4 10 q4 6 -2 10 M192 30 q2 6 -4 8 M156 50 q6 -2 8 4 M204 50 q-6 -2 -8 4 M170 44 q4 4 0 8 M190 44 q-4 4 0 8" fill="none" stroke="#c76b84" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
 <!-- yüz -->
 <g fill="#5a3527"><ellipse cx="166" cy="74" rx="3.6" ry="2.8"/><ellipse cx="194" cy="74" rx="3.6" ry="2.8"/></g>
 <path d="M160 68 q6 -3 12 0 M188 68 q6 -3 12 0" stroke="#a46a52" stroke-width="1.4" fill="none" stroke-linecap="round"/>
 <path d="M180 76 q-3 8 -1 10 q2 1 4 0" stroke="#c48868" stroke-width="1.3" fill="none" stroke-linecap="round"/>
 <path d="M170 92 Q180 99 190 92 Q180 96 170 92 Z" fill="#d36a6a" stroke="#b5545a" stroke-width="1"/>
 <!-- soluk borusu ve yemek borusu -->
 <path d="M175 100 V140" stroke="#e8a4a0" stroke-width="7" stroke-linecap="round"/>
 <path d="M175 104 V138" stroke="#f6c6c0" stroke-width="3" stroke-dasharray="1.6 2.4"/>
 <path d="M186 100 C187 140 190 200 196 268" fill="none" stroke="#e7a07f" stroke-width="5" stroke-linecap="round" opacity=".8"/>
 <!-- akciğerler -->
 <path d="{akc_sol}" fill="url(#gAkc)" stroke="#b8505c" stroke-width="1.3"/>
 <path d="{akc_sag}" fill="url(#gAkc)" stroke="#b8505c" stroke-width="1.3"/>
 <path d="M175 140 L166 156 L156 172 M166 156 L162 196 M156 172 L144 196 M162 196 L152 226 M162 196 L166 230 M185 140 L194 156 L204 172 M194 156 L198 196 M204 172 L216 196 M198 196 L208 226 M198 196 L194 230" fill="none" stroke="#f9d2d2" stroke-width="2" stroke-linecap="round" opacity=".85"/>
 <!-- kalp -->
 <path d="M196 212 C190 196 168 200 172 220 C175 236 192 246 199 254 C206 244 220 234 220 220 C220 204 202 200 196 212 Z" fill="url(#gKalp)" stroke="#8e1f2b" stroke-width="1.3"/>
 <path d="M188 206 C186 194 192 186 202 186 C210 186 212 194 210 200" fill="none" stroke="#c43a48" stroke-width="5" stroke-linecap="round"/>
 <path d="M186 222 C192 226 198 232 200 242" fill="none" stroke="#7a1824" stroke-width="1.2" opacity=".6"/>
 <!-- karaciğer -->
 <path d="M124 270 C140 262 172 262 196 266 C206 268 208 276 200 282 C188 294 164 304 140 306 C128 307 120 300 120 288 C120 280 120 274 124 270 Z" fill="url(#gKaraciger)" stroke="#7d3326" stroke-width="1.3"/>
 <path d="M168 266 C164 280 160 292 150 304" fill="none" stroke="#7d3326" stroke-width="1" opacity=".5"/>
 <!-- mide -->
 <path d="M198 268 C208 262 230 262 238 272 C246 284 240 300 226 306 C212 312 196 308 192 300 C190 294 196 290 204 292 C216 294 222 286 218 278 C214 272 204 274 198 268 Z" fill="url(#gMide)" stroke="#b5674f" stroke-width="1.3"/>
 <path d="M208 272 q10 6 18 4 M204 298 q12 4 22 -2" fill="none" stroke="#c9775d" stroke-width="1" opacity=".7"/>
 <!-- pankreas -->
 <path d="M140 326 C150 318 172 318 196 320 C214 321 232 316 238 322 C242 328 232 334 218 333 C196 332 168 336 150 336 C140 336 134 332 140 326 Z" fill="url(#gPankreas)" stroke="#b48a3a" stroke-width="1.2"/>
 <path d="M150 327 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0" fill="none" stroke="#c49a4a" stroke-width="1" opacity=".7"/>
 <!-- kalın bağırsak -->
 <path d="M132 404 V352 Q132 342 142 342 H218 Q228 342 228 352 V404 Q228 410 222 410 H190" fill="none" stroke="#b9775a" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M132 404 V352 Q132 342 142 342 H218 Q228 342 228 352 V404 Q228 410 222 410 H190" fill="none" stroke="#d8977a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 3"/>
 <!-- ince bağırsak -->
 <path d="M152 354 C160 348 170 358 178 352 C186 346 196 356 206 350 C214 348 214 360 206 362 C196 366 186 358 178 364 C170 370 160 360 152 366 C144 370 146 380 154 378 C162 376 170 386 180 380 C190 374 198 386 208 380 C214 378 214 390 206 392 C196 394 188 388 178 394 C168 398 158 392 152 394" fill="none" stroke="#e48f8a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M152 354 C160 348 170 358 178 352 C186 346 196 356 206 350 C214 348 214 360 206 362 C196 366 186 358 178 364 C170 370 160 360 152 366 C144 370 146 380 154 378 C162 376 170 386 180 380 C190 374 198 386 208 380 C214 378 214 390 206 392 C196 394 188 388 178 394 C168 398 158 392 152 394" fill="none" stroke="#f7c0b8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
 <!-- kol kasları -->
 <g id="kas-sol"><path d="M96 168 C86 196 84 230 92 252 C100 242 106 212 108 186 C106 176 102 170 96 168 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".9"/>
 <path d="M84 272 C78 300 74 324 74 342 C80 336 88 312 94 282 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".85"/>
 <path d="M94 178 C90 200 90 226 94 246 M100 178 C98 200 98 224 100 238 M82 290 C80 308 78 324 78 336" fill="none" stroke="#f2b2a8" stroke-width="1" opacity=".8"/></g>
 <!-- bacak kasları -->
 <g id="kas-bacak-sol"><path d="M128 424 C122 452 124 492 134 516 C144 522 158 520 164 512 C170 486 172 450 170 424 C158 418 140 418 128 424 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".88"/>
 <path d="M136 430 C134 460 136 492 142 512 M148 426 C148 458 150 490 152 516 M160 428 C162 458 162 490 158 512" fill="none" stroke="#f2b2a8" stroke-width="1" opacity=".8"/>
 <ellipse cx="149" cy="532" rx="9" ry="6" fill="#f3d6c5" stroke="#d1a58f" stroke-width="1"/></g>
 <!-- ayak parmak çizgileri -->
 <path d="M126 612 v-5 M134 614 v-6 M142 615 v-6 M150 615 v-6 M158 614 v-5" stroke="#c48868" stroke-width="1.1" stroke-linecap="round"/>
</g>'''
# sağ uzuv kasları ve parmaklar: ayna
def ayna_grup(svg):
    import re
    def rep(mt):
        return f'd="{ayna_yol(mt.group(1))}"'
    s = re.sub(r'd="([^"]+)"', rep, svg)
    s = re.sub(r'cx="([\d.]+)"', lambda mt: f'cx="{360-float(mt.group(1)):g}"', s)
    return s
import re
kas_kol = re.search(r'<g id="kas-sol">.*?</g>', ORGAN, re.S).group(0)
kas_bacak = re.search(r'<g id="kas-bacak-sol">.*?</g>', ORGAN, re.S).group(0)
parmak = re.search(r'<path d="M126 612[^>]*/>', ORGAN).group(0)
ORGAN = ORGAN.replace('</g>\n</g>', '</g>\n' + ayna_grup(kas_kol).replace('kas-sol','kas-sag') + ayna_grup(kas_bacak).replace('kas-bacak-sol','kas-bacak-sag') + ayna_grup(parmak) + '\n</g>', 1) if False else ORGAN
ORGAN = ORGAN.rstrip()
assert ORGAN.endswith('</g>')
ORGAN = ORGAN[:-4] + ayna_grup(kas_kol).replace('kas-sol','kas-sag') + ayna_grup(kas_bacak).replace('kas-bacak-sol','kas-bacak-sag') + ayna_grup(parmak) + '\n</g>'

DEFS = '''
<linearGradient id="gTen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9ad8f"/><stop offset=".22" stop-color="#f7cfb6"/><stop offset=".5" stop-color="#fbdcc7"/><stop offset=".78" stop-color="#f7cfb6"/><stop offset="1" stop-color="#e9ad8f"/></linearGradient>
<radialGradient id="gBas" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fde3d1"/><stop offset=".7" stop-color="#f5c8ad"/><stop offset="1" stop-color="#e4a587"/></radialGradient>
<radialGradient id="gBeyin" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffd3df"/><stop offset="1" stop-color="#f19bb3"/></radialGradient>
<linearGradient id="gAkc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8b4b4"/><stop offset="1" stop-color="#e07a84"/></linearGradient>
<radialGradient id="gKalp" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ef6b73"/><stop offset="1" stop-color="#b3283a"/></radialGradient>
<linearGradient id="gKaraciger" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c25b46"/><stop offset="1" stop-color="#8f3a2c"/></linearGradient>
<radialGradient id="gMide" cx=".4" cy=".4" r=".8"><stop offset="0" stop-color="#ffc6a8"/><stop offset="1" stop-color="#ea9474"/></radialGradient>
<linearGradient id="gPankreas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8dd94"/><stop offset="1" stop-color="#e2b75c"/></linearGradient>
<linearGradient id="gKas" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d66a6a"/><stop offset=".5" stop-color="#ec8f86"/><stop offset="1" stop-color="#cc5d60"/></linearGradient>
<filter id="fGolge" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#8a5a44" flood-opacity=".25"/></filter>
'''
def govde_svg():
    return f'''<g filter="url(#fGolge)">
 <path d="{GOVDE}" fill="#d99c80"/><path d="{BAS}" fill="#d99c80"/>
</g>
<path d="{GOVDE}" fill="none" stroke="#c98a6e" stroke-width="2.4"/><path d="{BAS}" fill="none" stroke="#c98a6e" stroke-width="2.4"/>
<path d="{GOVDE}" fill="url(#gTen)"/><path d="{BAS}" fill="url(#gBas)"/>
<ellipse cx="143" cy="64" rx="4" ry="9" fill="#f0bba0" stroke="#c98a6e" stroke-width="1.2"/><ellipse cx="217" cy="64" rx="4" ry="9" fill="#f0bba0" stroke="#c98a6e" stroke-width="1.2"/>
<path d="M150 50 C148 30 166 18 180 18 C196 18 212 28 211 50 C206 36 196 28 180 28 C166 28 154 36 150 50 Z" fill="#6b4231" opacity=".0"/>'''

if __name__ == '__main__':
    veri = dict(govde=GOVDE, bas=BAS, alan=ALAN, merkez=MERKEZ)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="720" height="1280">
<defs>{DEFS}<clipPath id="cBody"><path d="{GOVDE}"/><path d="{BAS}"/></clipPath></defs>
<rect width="360" height="640" fill="#fff4e6"/>
{govde_svg()}
<g clip-path="url(#cBody)">{ORGAN}</g>
</svg>'''
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vucut_onizleme.svg'),'w',encoding='utf-8').write(svg)
    json.dump(dict(DEFS=DEFS, GOVDE_SVG=govde_svg(), ORGAN=ORGAN, GOVDE=GOVDE, BAS=BAS, ALAN=ALAN, MERKEZ=MERKEZ), open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vucut.json'),'w',encoding='utf-8'), ensure_ascii=False)
    print('ok')
