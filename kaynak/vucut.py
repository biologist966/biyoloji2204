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

# Bölge alanları (vücut sınırıyla kesişir). 22 bölge; "sağ" vücudun sağıdır (resimde solda).
KOLSOL = "M0 90 L146 126 L124 190 L118 268 L0 268 Z"          # üst kol
ELSOL = "M0 268 L118 268 L116 300 L110 440 L0 440 Z"          # ön kol ve el
KALP = "M193 212 C186 202 172 206 174 222 C176 236 190 246 198 252 C206 244 218 232 216 220 C214 206 200 202 193 212 Z"
INCE = "M150 350 H210 Q216 350 216 356 V382 Q216 388 210 388 H150 Q144 388 144 382 V356 Q144 350 150 350 Z"
# Ayrıntılı (24 parçalı) alanlar: 12 bölgeli düzen bunlardan birleştirilerek kurulur (oyunda 24 bölge seçeneği kaldırıldı)
ALAN24 = {
 'beyin': "M120 0 H240 V64 H120 Z",
 'agiz':  "M120 64 H240 V132 L214 128 L146 128 L120 132 Z",
 'sagkol': KOLSOL, 'solkol': ayna_yol(KOLSOL),
 'sagel': ELSOL, 'solel': ayna_yol(ELSOL),
 'sagakciger': "M146 128 L171 128 L171 262 L116 262 L124 190 Z",
 'solakciger': "M171 128 L214 128 L236 190 L244 262 L171 262 Z " + KALP,
 'kalp': KALP,
 'karaciger': "M110 262 H184 V306 H110 Z",
 'mide': "M184 262 H216 V306 H184 Z",
 'dalak': "M216 262 H250 V312 H216 Z",
 'sagbobrek': "M110 306 H152 V350 H110 Z",
 'pankreas': "M152 306 H208 V336 H152 Z",
 'solbobrek': "M208 306 H216 V312 H250 V350 H208 Z",
 'incebagirsak': INCE,
 'kalinbagirsak': "M110 350 H152 V336 H208 V350 H250 V416 H204 V392 H156 V416 H110 Z " + INCE,
 'mesane': "M156 392 H204 V418 H156 Z",
 'saguyluk': "M100 416 H180 V512 H100 Z",
 'soluyluk': "M180 416 H260 V512 H180 Z",
 'sagbaldir': "M100 512 H180 V572 H100 Z",
 'solbaldir': "M180 512 H260 V572 H180 Z",
 'sagayak': "M90 572 H180 V640 H90 Z",
 'solayak': "M180 572 H270 V640 H180 Z",
}
MERKEZ24 = {'beyin':(180,44),'agiz':(180,116),'sagkol':(97,214),'solkol':(263,214),'sagel':(80,332),'solel':(280,332),
 'sagakciger':(147,198),'solakciger':(213,166),'kalp':(195,228),'karaciger':(150,284),'mide':(200,286),'dalak':(228,288),
 'sagbobrek':(138,328),'pankreas':(180,322),'solbobrek':(222,330),'incebagirsak':(180,368),'kalinbagirsak':(228,372),
 'mesane':(180,404),'saguyluk':(150,466),'soluyluk':(210,466),'sagbaldir':(148,548),'solbaldir':(212,548),'sagayak':(142,604),'solayak':(218,604)}
# 12 bölgeli düzen (varsayılan): büyük, telefonda kolay dokunulan bölgeler
KOL12 = "M0 90 L146 126 L124 190 L116 300 L110 440 L0 440 Z"
BACAK12 = "M100 416 H180 V640 H90 V572 H100 Z"
ALAN12 = {
 'beyin': ALAN24['beyin'], 'agiz': ALAN24['agiz'],
 'sagkol': KOL12, 'solkol': ayna_yol(KOL12),
 'akciger': "M146 128 L214 128 L236 190 L244 262 L116 262 L124 190 Z " + KALP,
 'kalp': KALP,
 'karaciger': ALAN24['karaciger'],
 'mide': "M184 262 H250 V312 H208 V336 H152 V306 H184 Z",
 'bosaltim': "M110 306 H152 V350 H110 Z M208 312 H250 V350 H208 Z M156 392 H204 V418 H156 Z",
 'bagirsak': "M110 350 H152 V336 H208 V350 H250 V416 H204 V392 H156 V416 H110 Z",
 'sagbacak': BACAK12, 'solbacak': ayna_yol(BACAK12),
}
MERKEZ12 = {'beyin':(180,44),'agiz':(180,116),'sagkol':(92,250),'solkol':(268,250),'akciger':(146,196),'kalp':(195,228),
 'karaciger':(150,284),'mide':(206,288),'bosaltim':(138,328),'bagirsak':(180,370),'sagbacak':(148,490),'solbacak':(212,490)}
# --- Organ çizimleri ---
akc_sol = "M168 140 C160 138 146 146 138 162 C128 184 124 220 126 246 C127 256 136 260 146 256 C158 250 168 246 172 238 C174 214 174 176 172 150 C171 144 170 140 168 140 Z"
akc_sag = ayna_yol(akc_sol)
bobrek_sol = "M140 308 C150 308 152 318 150 326 C149 330 146 330 146 334 C148 340 148 346 140 346 C131 346 128 336 128 326 C128 316 131 308 140 308 Z"
INCE_CIZIM = "M152 356 C160 350 170 360 178 354 C186 348 196 358 206 352 C214 350 214 362 206 364 C196 368 186 360 178 366 C170 372 160 362 152 368 C144 372 146 382 154 380 C162 378 170 386 180 382 C190 378 198 386 208 382"
KALIN_CIZIM = "M132 392 V356 Q132 346 142 346 H218 Q228 346 228 356 V390 Q228 396 222 396 H208"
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
 <!-- köprücük kemikleri ve boyun kasları -->
 <path d="M130 140 C146 134 162 138 176 142 M230 140 C214 134 198 138 184 142" fill="none" stroke="#e8c3ad" stroke-width="4" stroke-linecap="round"/>
 <path d="M130 140 C146 134 162 138 176 142 M230 140 C214 134 198 138 184 142" fill="none" stroke="#c99a80" stroke-width="1" stroke-linecap="round"/>
 <path d="M166 104 C168 116 172 128 176 138 M194 104 C192 116 188 128 184 138" fill="none" stroke="#d9a088" stroke-width="1.4" opacity=".7"/>
 <!-- ana atardamar ve toplardamar (organların arkasında) -->
 <path d="M190 200 C186 236 185 300 185 384 M185 384 L168 420 M185 384 L198 420" fill="none" stroke="#c43a48" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>
 <path d="M176 196 C176 240 176 300 177 384 M177 384 L160 420 M177 384 L192 420" fill="none" stroke="#4a6fb5" stroke-width="4.5" stroke-linecap="round" opacity=".65"/>
 <!-- soluk borusu ve yemek borusu -->
 <path d="M175 100 V140" stroke="#e8a4a0" stroke-width="7" stroke-linecap="round"/>
 <path d="M175 104 V138" stroke="#f6c6c0" stroke-width="3" stroke-dasharray="1.6 2.4"/>
 <path d="M186 100 C187 140 190 200 196 268" fill="none" stroke="#e7a07f" stroke-width="5" stroke-linecap="round" opacity=".8"/>
 <!-- akciğerler (sağda 3, solda 2 lob) -->
 <path d="{akc_sol}" fill="url(#gAkc)" stroke="#b8505c" stroke-width="1.3"/>
 <path d="{akc_sag}" fill="url(#gAkc)" stroke="#b8505c" stroke-width="1.3"/>
 <path d="M130 200 C146 196 160 186 170 176 M128 226 C146 222 160 214 172 206 M230 210 C214 204 200 194 190 184" fill="none" stroke="#b8505c" stroke-width="1" opacity=".55"/>
 <path d="M175 140 L166 156 L156 172 M166 156 L162 196 M156 172 L144 196 M162 196 L152 226 M162 196 L166 230 M185 140 L194 156 L204 172 M194 156 L198 196 M204 172 L216 196 M198 196 L208 226 M198 196 L194 230" fill="none" stroke="#f9d2d2" stroke-width="2" stroke-linecap="round" opacity=".85"/>
 <!-- kaburgalar (hafif) -->
 <path d="M178 156 C160 150 140 154 128 166 M182 156 C200 150 220 154 232 166 M178 176 C158 170 138 176 126 190 M182 176 C202 170 222 176 234 190 M178 198 C158 192 138 200 125 214 M182 198 C202 192 222 200 235 214 M178 220 C160 216 140 224 126 238 M182 220 C200 216 220 224 234 238" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".28"/>
 <path d="M180 144 V236" stroke="#f3dccd" stroke-width="5" stroke-linecap="round" opacity=".5"/>
 <!-- kalp ve büyük damarlar -->
 <path d="M196 212 C190 196 168 200 172 220 C175 236 192 246 199 254 C206 244 220 234 220 220 C220 204 202 200 196 212 Z" fill="url(#gKalp)" stroke="#8e1f2b" stroke-width="1.3"/>
 <path d="M188 206 C186 194 192 186 202 186 C210 186 212 194 210 200" fill="none" stroke="#c43a48" stroke-width="5" stroke-linecap="round"/>
 <path d="M180 206 C178 196 180 188 186 184" fill="none" stroke="#4a6fb5" stroke-width="4" stroke-linecap="round"/>
 <path d="M186 222 C192 226 198 232 200 242" fill="none" stroke="#7a1824" stroke-width="1.2" opacity=".6"/>
 <!-- diyafram -->
 <path d="M124 258 C146 246 168 252 180 256 C192 252 214 246 236 258" fill="none" stroke="#c98a6e" stroke-width="1.6" opacity=".45"/>
 <!-- karaciğer ve safra kesesi -->
 <path d="M124 270 C140 262 166 262 186 266 C194 268 194 276 188 282 C178 294 160 304 140 306 C128 307 120 300 120 288 C120 280 120 274 124 270 Z" fill="url(#gKaraciger)" stroke="#7d3326" stroke-width="1.3"/>
 <path d="M164 266 C160 280 156 292 148 304" fill="none" stroke="#7d3326" stroke-width="1" opacity=".5"/>
 <ellipse cx="163" cy="302" rx="5" ry="7" fill="#7fb04f" stroke="#4d7a2c" stroke-width="1"/>
 <!-- mide -->
 <path d="M196 266 C204 260 218 262 222 272 C226 284 222 298 212 304 C202 310 188 308 184 300 C182 294 188 290 194 292 C204 294 210 288 208 280 C206 274 198 274 196 266 Z" fill="url(#gMide)" stroke="#b5674f" stroke-width="1.3"/>
 <path d="M204 270 q8 6 14 6 M196 300 q10 4 18 -2" fill="none" stroke="#c9775d" stroke-width="1" opacity=".7"/>
 <!-- dalak -->
 <path d="M228 264 C236 266 238 278 236 290 C234 302 228 310 222 308 C218 302 220 292 220 282 C220 272 222 264 228 264 Z" fill="url(#gDalak)" stroke="#6e2a4a" stroke-width="1.2"/>
 <!-- böbrekler ve idrar yolları -->
 <path d="{bobrek_sol}" fill="url(#gBobrek)" stroke="#6b2222" stroke-width="1.2"/>
 <path d="{ayna_yol(bobrek_sol)}" fill="url(#gBobrek)" stroke="#6b2222" stroke-width="1.2"/>
 <path d="M146 336 C150 356 160 380 170 398 M214 336 C210 356 200 380 190 398" fill="none" stroke="#e3c46a" stroke-width="2.2" stroke-linecap="round"/>
 <path d="M150 324 H176 M210 324 H186" stroke="#c43a48" stroke-width="2" opacity=".7"/>
 <!-- pankreas -->
 <path d="M156 326 C164 318 180 318 196 320 C206 321 212 318 214 324 C216 330 208 334 198 333 C184 332 170 336 160 336 C154 336 150 332 156 326 Z" fill="url(#gPankreas)" stroke="#b48a3a" stroke-width="1.2"/>
 <path d="M160 327 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" fill="none" stroke="#c49a4a" stroke-width="1" opacity=".7"/>
 <!-- kalın bağırsak -->
 <path d="{KALIN_CIZIM}" fill="none" stroke="#b9775a" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="{KALIN_CIZIM}" fill="none" stroke="#d8977a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 3"/>
 <!-- ince bağırsak -->
 <path d="{INCE_CIZIM}" fill="none" stroke="#e48f8a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="{INCE_CIZIM}" fill="none" stroke="#f7c0b8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
 <!-- idrar kesesi -->
 <path d="M180 394 C191 394 198 399 198 405 C198 412 190 416 180 416 C170 416 162 412 162 405 C162 399 169 394 180 394 Z" fill="url(#gMesane)" stroke="#b8893a" stroke-width="1.2"/>
 <!-- kol kasları -->
 <g id="kas-sol"><path d="M96 168 C86 196 84 230 92 252 C100 242 106 212 108 186 C106 176 102 170 96 168 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".9"/>
 <path d="M84 272 C78 300 74 324 74 342 C80 336 88 312 94 282 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".85"/>
 <path d="M94 178 C90 200 90 226 94 246 M100 178 C98 200 98 224 100 238 M82 290 C80 308 78 324 78 336" fill="none" stroke="#f2b2a8" stroke-width="1" opacity=".8"/>
 <path d="M64 392 v10 M70 396 v10 M76 396 v9 M82 392 v8 M88 372 l-4 8" stroke="#c48868" stroke-width="1.2" stroke-linecap="round"/></g>
 <!-- bacak kasları -->
 <g id="kas-bacak-sol"><path d="M128 424 C122 452 124 492 134 516 C144 522 158 520 164 512 C170 486 172 450 170 424 C158 418 140 418 128 424 Z" fill="url(#gKas)" stroke="#a8434a" stroke-width="1" opacity=".88"/>
 <path d="M136 430 C134 460 136 492 142 512 M148 426 C148 458 150 490 152 516 M160 428 C162 458 162 490 158 512" fill="none" stroke="#f2b2a8" stroke-width="1" opacity=".8"/>
 <ellipse cx="149" cy="532" rx="9" ry="6" fill="#f3d6c5" stroke="#d1a58f" stroke-width="1"/>
 <path d="M140 546 C138 560 140 572 144 580" fill="none" stroke="#d9a088" stroke-width="1.2" opacity=".7"/></g>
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
<radialGradient id="gDalak" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#c4628a"/><stop offset="1" stop-color="#7d2f55"/></radialGradient>
<radialGradient id="gBobrek" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#c45a4f"/><stop offset="1" stop-color="#86302b"/></radialGradient>
<radialGradient id="gMesane" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#fbe7a6"/><stop offset="1" stop-color="#e5b456"/></radialGradient>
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
    veri = dict(govde=GOVDE, bas=BAS, alan=ALAN24, merkez=MERKEZ24)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="720" height="1280">
<defs>{DEFS}<clipPath id="cBody"><path d="{GOVDE}"/><path d="{BAS}"/></clipPath></defs>
<rect width="360" height="640" fill="#fff4e6"/>
{govde_svg()}
<g clip-path="url(#cBody)">{ORGAN}</g>
</svg>'''
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vucut_onizleme.svg'),'w',encoding='utf-8').write(svg)
    json.dump(dict(DEFS=DEFS, GOVDE_SVG=govde_svg(), ORGAN=ORGAN, GOVDE=GOVDE, BAS=BAS, D12=dict(ALAN=ALAN12, MERKEZ=MERKEZ12)), open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vucut.json'),'w',encoding='utf-8'), ensure_ascii=False)
    print('ok')
