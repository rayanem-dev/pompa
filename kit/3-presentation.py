# -*- coding: utf-8 -*-
"""Kit commercial, étape 3 : présentation PowerPoint de Pompa en français, anglais et arabe (de droite à gauche).
Les textes viennent de kit/textes.js (exportés en JSON) et les images de kit/captures/.   Usage : python3 kit/3-presentation.py [fr en ar]"""
import json, subprocess, sys, os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI)
data = json.loads(subprocess.check_output(['node', '-e', "const t=require('./textes');console.log(JSON.stringify({T:t.T,S:t.SIGNATURE,U:t.URL}))"], cwd=ICI))
T, SIG, URL = data['T'], data['S'], data['U']
version = json.load(open(os.path.join(RACINE, 'web', 'version.json')))['version']
BLEU = RGBColor(0x1E, 0x5A, 0xA8); ORANGE = RGBColor(0xF5, 0x82, 0x20); ENCRE = RGBColor(0x13, 0x23, 0x3A); GRIS = RGBColor(0x5F, 0x71, 0x89); FOND = RGBColor(0xF2, 0xF6, 0xFB); BLANC = RGBColor(255, 255, 255)
FONT = 'Arial'

def texte(slide, x, y, w, h, contenu, taille=20, couleur=ENCRE, gras=False, rtl=False, align=None, ancre=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)); tf = box.text_frame; tf.word_wrap = True; tf.vertical_anchor = ancre
    tf.margin_left = tf.margin_right = Inches(0.05)
    lignes = contenu if isinstance(contenu, list) else [contenu]
    for i, l in enumerate(lignes):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); r = p.add_run(); r.text = l; r.font.size = Pt(taille); r.font.bold = gras; r.font.color.rgb = couleur; r.font.name = FONT
        p.alignment = align or (PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT)
        if rtl: p._p.get_or_add_pPr().set('rtl', '1')
        p.space_after = Pt(taille * 0.5)
    return box

def rect(slide, x, y, w, h, couleur, rond=True, ligne=None):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rond else MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)); s.fill.solid(); s.fill.fore_color.rgb = couleur
    if ligne: s.line.color.rgb = ligne; s.line.width = Pt(1)
    else: s.line.fill.background()
    if rond: s.adjustments[0] = 0.08
    s.shadow.inherit = False
    return s

def fond(slide, couleur=FOND):
    f = slide.background.fill; f.solid(); f.fore_color.rgb = couleur

def entete(slide, titre, rtl):
    rect(slide, 0, 0, 13.333, 0.18, BLEU, rond=False)
    texte(slide, 0.6, 0.45, 12.1, 0.9, titre, 34, BLEU, True, rtl)
    rect(slide, 12.0 if rtl else 0.65, 1.3, 0.7, 0.07, ORANGE, rond=False)

def pied(slide, t, n, rtl):
    texte(slide, 0.6, 7.0, 9, 0.35, f"{t['nom']} · {t['version']} {version} · © 2026 JawlaDev", 11, GRIS, False, rtl)
    texte(slide, 11.9, 7.0, 0.9, 0.35, str(n), 11, GRIS, False, False, PP_ALIGN.RIGHT)

def image(slide, nom, lang, x, y, w=None, h=None):
    f = os.path.join(ICI, 'captures', lang, nom + '.png')
    kw = {}
    if w: kw['width'] = Inches(w)
    if h: kw['height'] = Inches(h)
    pic = slide.shapes.add_picture(f, Inches(x), Inches(y), **kw); pic.line.color.rgb = RGBColor(0xDC, 0xE5, 0xF1); pic.line.width = Pt(1); return pic

def ajuste(slide, nom, lang, x, y, maxw, maxh):
    from PIL import Image
    f = os.path.join(ICI, 'captures', lang, nom + '.png'); w, h = Image.open(f).size; e = min(maxw / w, maxh / h); lw, lh = w * e, h * e
    return image(slide, nom, lang, x + (maxw - lw) / 2, y + (maxh - lh) / 2, w=lw, h=lh)

def construire(lang):
    t = T[lang]; rtl = t['dir'] == 'rtl'; prs = Presentation(); prs.slide_width = Inches(13.333); prs.slide_height = Inches(7.5); vide = prs.slide_layouts[6]; n = [0]
    def nouvelle(titre=None, couleur=FOND):
        s = prs.slides.add_slide(vide); fond(s, couleur); n[0] += 1
        if titre: entete(s, titre, rtl); pied(s, t, n[0], rtl)
        return s
    # 1. Couverture
    s = nouvelle(None, BLANC); rect(s, 0, 0, 13.333, 7.5, FOND, rond=False); rect(s, 0, 0, 0.35, 7.5, BLEU, rond=False)
    s.shapes.add_picture(os.path.join(RACINE, 'web', 'icons', 'icon-512.png'), Inches(5.67 if True else 0), Inches(0.9), Inches(2.0), Inches(2.0))
    texte(s, 1.2, 3.1, 10.9, 1.2, t['nom'], 66, BLEU, True, False, PP_ALIGN.CENTER)
    texte(s, 1.2, 4.35, 10.9, 0.8, t['slogan'], 28, ORANGE, True, rtl, PP_ALIGN.CENTER)
    texte(s, 1.7, 5.25, 9.9, 0.9, t['sous'], 20, GRIS, False, rtl, PP_ALIGN.CENTER)
    texte(s, 1.2, 6.7, 10.9, 0.4, f"{t['version']} {version}", 12, GRIS, False, False, PP_ALIGN.CENTER)
    # 2. Problème
    s = nouvelle({'fr': 'Le quotidien d’une station', 'en': 'Daily life in a station', 'ar': 'يوميات المحطة'}[lang])
    for i, p in enumerate(t['problemes']):
        y = 1.8 + i * 0.98; rect(s, 0.8, y, 11.7, 0.8, BLANC, ligne=RGBColor(0xDC, 0xE5, 0xF1))
        texte(s, 1.0, y + 0.08, 11.3, 0.65, ('⚠  ' if not rtl else '') + p + ('  ⚠' if rtl else ''), 22, ENCRE, False, rtl, None, MSO_ANCHOR.MIDDLE)
    # 3. Solution : 6 cartes
    s = nouvelle({'fr': 'Pompa : tout sous contrôle', 'en': 'Pompa: everything under control', 'ar': 'بومبا : كل شيء تحت المراقبة'}[lang])
    for i, (ico, titre, txt) in enumerate(t['points']):
        col, lig = i % 3, i // 3; col = 2 - col if rtl else col; x = 0.7 + col * 4.1; y = 1.75 + lig * 2.55
        rect(s, x, y, 3.9, 2.35, BLANC, ligne=RGBColor(0xDC, 0xE5, 0xF1)); texte(s, x + 0.15, y + 0.1, 3.6, 0.6, ico + '  ' + titre, 20, BLEU, True, rtl); texte(s, x + 0.15, y + 0.8, 3.6, 1.5, txt, 14, ENCRE, False, rtl)
    # 4. Tableau de bord
    s = nouvelle({'fr': 'Le gérant voit tout, en un coup d’œil', 'en': 'The manager sees everything at a glance', 'ar': 'المسيّر يرى كل شيء بنظرة واحدة'}[lang])
    image(s, '02-tableau-de-bord', lang, 0.8 if not rtl else 5.1, 1.65, w=7.4)
    texte(s, 8.5 if not rtl else 0.7, 1.9, 4.2, 4.6, [t['points'][0][2], t['points'][1][2]], 17, ENCRE, False, rtl)
    # 5. Pompiste (téléphone)
    s = nouvelle({'fr': 'Le pompiste : 2 minutes, tout est guidé', 'en': 'The attendant: 2 minutes, everything guided', 'ar': 'عامل المضخة : دقيقتان وكل شيء موجَّه'}[lang])
    xs = [0.8, 3.85, 6.9] if not rtl else [6.0, 3.0, 0.0]
    if rtl: xs = [9.8 - 0.0, 6.75, 3.7]
    for x, nom in zip(xs, ['m2-ouvrir-poste', 'm4-vente-comptoir', 'm5-cloturer-poste']): ajuste(s, nom, lang, x if not rtl else x - 0.0, 1.65, 2.95, 5.2)
    texte(s, 9.95 if not rtl else 0.45, 2.2, 2.9, 4, t['roles'][0][1], 16, ENCRE, False, rtl)
    # 6. Cuves et livraisons
    s = nouvelle({'fr': 'Cuves et livraisons sous contrôle', 'en': 'Tanks and deliveries under control', 'ar': 'الخزانات والتوريدات تحت المراقبة'}[lang])
    a, b = (0.6, 6.85) if not rtl else (6.85, 0.6)
    image(s, '05-cuves', lang, a, 1.75, w=6.1); ajuste(s, '08-livraison-nouvelle', lang, b + 0.3, 1.65, 5.2, 5.0)
    texte(s, a, 5.75, 6.1, 1.2, t['points'][1][2], 15, ENCRE, False, rtl)
    # 7. Rapports
    s = nouvelle({'fr': 'Des chiffres clairs, par pompiste et par carburant', 'en': 'Clear figures, by attendant and by fuel', 'ar': 'أرقام واضحة، حسب عامل المضخة وحسب الوقود'}[lang])
    image(s, '10-rapports', lang, 0.8 if not rtl else 5.1, 1.65, w=7.4); texte(s, 8.5 if not rtl else 0.7, 1.9, 4.2, 4.6, [t['points'][4][2], t['points'][3][2]], 17, ENCRE, False, rtl)
    # 8. Rôles
    s = nouvelle({'fr': 'Chacun voit ce qui le concerne', 'en': 'Everyone sees what concerns them', 'ar': 'كل شخص يرى ما يخصّه'}[lang])
    for i, (nom, txt) in enumerate(t['roles']):
        col = 2 - i if rtl else i; x = 0.7 + col * 4.1; rect(s, x, 1.9, 3.9, 4.2, BLANC, ligne=RGBColor(0xDC, 0xE5, 0xF1)); rect(s, x, 1.9, 3.9, 0.12, ORANGE, rond=False)
        texte(s, x + 0.2, 2.3, 3.5, 0.7, nom, 24, BLEU, True, rtl); texte(s, x + 0.2, 3.2, 3.5, 2.8, txt, 18, ENCRE, False, rtl)
    # 9. Deux versions
    s = nouvelle({'fr': 'Rien à installer', 'en': 'Nothing to install', 'ar': 'لا شيء يُثبَّت'}[lang])
    for i, (nom, txt) in enumerate(t['versions']):
        col = 1 - i if rtl else i; x = 0.9 + col * 6.1; rect(s, x, 2.0, 5.6, 3.6, BLANC, ligne=RGBColor(0xDC, 0xE5, 0xF1)); rect(s, x, 2.0, 5.6, 0.12, BLEU, rond=False)
        texte(s, x + 0.25, 2.4, 5.1, 0.8, nom, 26, BLEU, True, rtl); texte(s, x + 0.25, 3.4, 5.1, 2.1, txt, 19, ENCRE, False, rtl)
    texte(s, 0.9, 5.9, 11.5, 0.6, t['pourquoi'][3] + ' · ' + t['pourquoi'][2], 16, GRIS, False, rtl)
    # 10. Pourquoi
    s = nouvelle({'fr': 'Pourquoi Pompa ?', 'en': 'Why Pompa?', 'ar': 'لماذا بومبا ؟'}[lang])
    for i, p in enumerate(t['pourquoi']):
        y = 1.85 + i * 1.15; rect(s, 0.9, y, 11.5, 0.95, BLANC, ligne=RGBColor(0xDC, 0xE5, 0xF1)); texte(s, 1.2, y + 0.1, 10.9, 0.75, ('✔  ' if not rtl else '') + p + ('  ✔' if rtl else ''), 24, ENCRE, True, rtl, None, MSO_ANCHOR.MIDDLE)
    # 11. Essai gratuit + contact
    s = nouvelle(None, BLEU); n[0] += 0
    texte(s, 0.9, 0.9, 11.5, 1.2, t['cta'], 38, BLANC, True, rtl, PP_ALIGN.CENTER)
    rect(s, 4.9, 2.4, 3.5, 3.5, BLANC); s.shapes.add_picture(os.path.join(ICI, 'qr', 'pompa.png'), Inches(5.05), Inches(2.55), Inches(3.2), Inches(3.2))
    texte(s, 0.9, 6.0, 11.5, 0.5, URL, 18, BLANC, False, False, PP_ALIGN.CENTER)
    texte(s, 0.9, 6.5, 11.5, 0.7, f"{SIG['nom']} · ✉ {SIG['email']} · {SIG['formulaire']}", 18, RGBColor(0xFF, 0xD9, 0xB0), True, False, PP_ALIGN.CENTER)
    os.makedirs(os.path.join(ICI, 'presentation'), exist_ok=True); f = os.path.join(ICI, 'presentation', f'Pompa-presentation-{lang}.pptx'); prs.core_properties.author = 'JawlaDev'; prs.core_properties.last_modified_by = 'JawlaDev'; prs.core_properties.title = 'Pompa'; prs.core_properties.comments = ''; prs.save(f); return f

for l in (sys.argv[1:] or ['fr', 'en', 'ar']):
    print('Présentation :', os.path.relpath(construire(l), RACINE))
