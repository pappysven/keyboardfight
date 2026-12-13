"""Dessine au pixel les adversaires « combattants d'énergie » (personnages originaux).

Chaque adversaire est décrit par une palette et une silhouette, puis posé sur un squelette
commun : 12 cadres de 48 x 48 px en une ligne (576 x 48), même ordre que les autres planches
(idle x2, punch x2, kick x2, special x2, hit, win x2, ko). Les poses « special » montrent
une aura d'énergie (charge) puis une boule d'énergie (tir). Le personnage regarde à droite.

Usage : python3 scripts/draw-fighters.py   (écrit public/sprites/ennemi-<id>/sheet.png
         et manifest.json pour chaque adversaire de FIGHTERS)
Dépendance : Pillow. Voir docs/design.md.
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

FRAME = 48
OUTLINE = (20, 18, 43, 255)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites')


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)


def hexc(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


# ---------------------------------------------------------------- squelette des poses
# Points : tête (centre), cou, hanche, épaules avant/arrière, coudes, mains, genoux, pieds.
BASE = dict(head=(22, 13), neck=(22, 20), hip=(21, 31),
            shF=(25, 22), shB=(19, 22), elF=(28, 27), haF=(30, 23), elB=(17, 27), haB=(23, 25),
            knF=(25, 38), ftF=(28, 45), knB=(18, 38), ftB=(15, 45))


def pose(**over):
    p = dict(BASE)
    p.update(over)
    return p


def shift(p, keys, dx, dy):
    q = dict(p)
    for k in keys:
        q[k] = (q[k][0] + dx, q[k][1] + dy)
    return q


UPPER = ('head', 'neck', 'shF', 'shB', 'elF', 'haF', 'elB', 'haB')

POSES = [
    # idle (respiration)
    pose(),
    shift(pose(), UPPER, 0, 1),
    # punch : armé puis coup droit
    pose(head=(21, 14), elF=(24, 29), haF=(27, 26), haB=(24, 24)),
    pose(head=(25, 13), neck=(24, 20), shF=(27, 22), shB=(21, 22), elF=(33, 22), haF=(39, 21),
         elB=(19, 27), haB=(22, 26), knF=(27, 38), ftF=(31, 45)),
    # kick : genou levé puis coup de pied
    pose(head=(20, 13), neck=(20, 20), shF=(23, 22), shB=(17, 22), knF=(28, 32), ftF=(30, 39),
         knB=(19, 38), ftB=(18, 45)),
    pose(head=(17, 14), neck=(18, 21), hip=(20, 31), shF=(21, 23), shB=(15, 23), elF=(23, 28),
         haF=(26, 25), elB=(13, 28), haB=(18, 27), knF=(30, 29), ftF=(41, 27), knB=(18, 38), ftB=(17, 45)),
    # special : charge (bras le long du corps, poings serrés) puis tir à deux mains
    pose(elF=(27, 28), haF=(28, 33), elB=(16, 28), haB=(15, 33), knF=(26, 38), ftF=(29, 45),
         knB=(17, 38), ftB=(13, 45)),
    pose(head=(23, 13), shF=(26, 22), shB=(20, 22), elF=(31, 24), haF=(35, 24), elB=(26, 26),
         haB=(33, 26), knF=(27, 38), ftF=(31, 45)),
    # hit : recule, tête en arrière
    pose(head=(16, 15), neck=(18, 22), hip=(20, 32), shF=(21, 24), shB=(15, 24), elF=(25, 22),
         haF=(28, 18), elB=(12, 27), haB=(9, 24), knF=(24, 39), ftF=(28, 45), knB=(17, 39), ftB=(14, 45)),
    # win : poing levé puis bras levés
    pose(elF=(28, 16), haF=(29, 9), haB=(21, 28)),
    pose(elF=(28, 16), haF=(30, 9), elB=(15, 16), haB=(14, 9)),
    # ko : allongé
    dict(head=(8, 39), neck=(14, 41), hip=(27, 42), shF=(17, 40), shB=(16, 42), elF=(21, 37),
         haF=(25, 38), elB=(18, 45), haB=(23, 45), knF=(34, 40), ftF=(42, 43), knB=(35, 44), ftB=(43, 45)),
]
KO, HIT, CHARGE, BLAST = 11, 8, 6, 7


# ---------------------------------------------------------------- dessin
def limb(d, a, b, c, w, cap=True):
    d.line([a, b], fill=c, width=w)
    if cap:
        r = (w - 1) / 2
        for p in (a, b):
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=c)


def blob(d, p, r, c):
    d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=c)


def outline(img):
    """Contour sombre d'1 px autour de la silhouette (4 voisins), comme process-sheet.py."""
    px = img.load()
    w, h = img.size
    add = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] and px[nx, ny] != OUTLINE:
                    add.append((x, y))
                    break
    for p in add:
        px[p] = OUTLINE


def aura(body, colour, frame_index):
    """Aura d'énergie : silhouette élargie, pointes de flamme vers le haut, deux tons."""
    w, h = body.size
    mask = [[body.getpixel((x, y))[3] > 0 for x in range(w)] for y in range(h)]
    out = Image.new('RGBA', body.size, (0, 0, 0, 0))
    px = out.load()
    outer, inner = shade(colour, 1.0), shade(colour, 1.35)
    for y in range(h):
        for x in range(w):
            best = 99
            for dy in range(-4, 6):
                for dx in range(-4, 5):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and mask[yy][xx]:
                        # flammes : l'aura s'étire vers le haut
                        dist = abs(dx) + max(0, -dy) * 0.6 + max(0, dy) * 1.2
                        best = min(best, dist)
            if best <= 2.2:
                px[x, y] = inner[:3] + (200,)
            elif best <= 4.6:
                px[x, y] = outer[:3] + (170,)
    # pointes de flamme
    d = ImageDraw.Draw(out)
    top = min((y for y in range(h) for x in range(w) if mask[y][x]), default=10)
    for i, x in enumerate(range(10, 38, 5)):
        tip = top - 3 - ((i * 7 + frame_index * 3) % 5)
        d.polygon([(x - 2, top + 4), (x + 2, top + 4), (x + (i % 2) - 0, max(0, tip))], fill=outer[:3] + (170,))
    return out


def energy_ball(d, centre, colour, r=4):
    blob(d, centre, r + 1, shade(colour, 0.9)[:3] + (200,))
    blob(d, centre, r - 1, shade(colour, 1.4))
    blob(d, (centre[0] - 1, centre[1] - 1), max(1, r - 3), (255, 255, 240, 255))


def sparks(d, colour, seed):
    for i in range(6):
        a = seed * 1.7 + i * 1.05
        x = int(22 + math.cos(a) * (15 + i % 3))
        y = int(26 + math.sin(a) * (17 + i % 2))
        if 0 < x < 47 and 0 < y < 47:
            d.point((x, y), fill=shade(colour, 1.5))
            d.point((x + 1, y), fill=shade(colour, 1.2))


def draw_fighter(spec, i):
    p = POSES[i]
    body = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    pal = spec['pal']
    arm, leg = spec.get('arm', 3), spec.get('leg', 4)
    bulk = spec.get('bulk', 0)
    back = 0.72

    # queue (derrière tout)
    if spec.get('tail'):
        hx, hy = p['hip']
        if i == KO:
            pts = [(hx, hy), (hx + 6, hy - 2), (hx + 10, hy - 5)]
        else:
            pts = [(hx - 2, hy), (hx - 8, hy + 3), (hx - 12, hy + 1), (hx - 14, hy - 3)]
        for a, b in zip(pts, pts[1:]):
            limb(d, a, b, pal['skin'], 3)
    # jambe arrière, bras arrière
    limb(d, p['hip'], p['knB'], shade(pal['pants'], back), leg + bulk)
    limb(d, p['knB'], p['ftB'], shade(pal['pants'], back), leg + bulk - 1)
    boot(d, p['ftB'], pal, back, i == KO)
    limb(d, p['shB'], p['elB'], shade(pal['arm'], back), arm + bulk)
    limb(d, p['elB'], p['haB'], shade(pal['arm'], back), arm + bulk)
    blob(d, p['haB'], 2 + bulk / 2, shade(pal['glove'], back))
    # tronc
    torso(d, p, pal, bulk, spec)
    # jambe avant
    limb(d, p['hip'], p['knF'], pal['pants'], leg + bulk)
    limb(d, p['knF'], p['ftF'], pal['pants'], leg + bulk - 1)
    boot(d, p['ftF'], pal, 1.0, i == KO)
    # tête
    spec['head'](d, p, pal, i)
    # bras avant
    limb(d, p['shF'], p['elF'], pal['arm'], arm + bulk)
    limb(d, p['elF'], p['haF'], pal['arm'], arm + bulk)
    blob(d, p['haF'], 2 + bulk / 2, pal['glove'])

    outline(body)

    frame = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    if i == CHARGE:
        frame.alpha_composite(aura(body, pal['aura'], i))
    frame.alpha_composite(body)
    fd = ImageDraw.Draw(frame)
    if i == CHARGE:
        sparks(fd, pal['aura'], 1)
    if i == BLAST:
        energy_ball(fd, (42, 24), pal['aura'], 5)
    if i == 10:
        sparks(fd, pal['aura'], 3)
    return frame


def boot(d, ft, pal, f, lying):
    x, y = ft
    c = shade(pal['boot'], f)
    if lying:
        d.rectangle([x - 1, y - 3, x + 1, y], fill=c)
    else:
        d.rectangle([x - 2, y - 2, x + 3, y], fill=c)


def torso(d, p, pal, bulk, spec):
    sf, sb, hip, neck = p['shF'], p['shB'], p['hip'], p['neck']
    hw = 3 + bulk
    poly = [(sb[0] - bulk, sb[1] - 1), (sf[0] + bulk, sf[1] - 1),
            (hip[0] + hw, hip[1]), (hip[0] - hw, hip[1])]
    d.polygon(poly, fill=pal['top'])
    # col (encolure) et ceinture
    d.line([neck, ((sf[0] + sb[0]) // 2, sf[1] + 2)], fill=pal['skin'] if spec.get('neckline', True) else pal['top'], width=2)
    d.line([(hip[0] - hw, hip[1] - 1), (hip[0] + hw, hip[1] - 1)], fill=pal['belt'], width=2)
    if 'emblem' in pal:
        cx = (sf[0] + sb[0] + hip[0] * 2) // 4 + 1
        cy = (sf[1] + hip[1]) // 2
        d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=pal['emblem'])


def eye(d, x, y, pal, i, h=2):
    if i in (HIT, KO):
        d.point((x, y), fill=OUTLINE)
        d.point((x + 1, y + 1), fill=OUTLINE)
        d.point((x + 1, y - 1), fill=OUTLINE)
        return
    d.rectangle([x, y, x + 1, y + h - 1], fill=pal.get('eye', OUTLINE))
    if 'pupil' in pal:
        d.point((x + 1, y), fill=pal['pupil'])


# ---------------------------------------------------------------- têtes
def head_storm(d, p, pal, i):
    """Guerrier de l'orage : longue queue de cheval balayée vers l'arrière, bandeau."""
    x, y = p['head']
    blob(d, (x, y), 6, pal['skin'])
    hair = pal['hair']
    # masse de cheveux sur le haut et l'arrière du crâne
    d.pieslice([x - 7, y - 8, x + 6, y + 5], 160, 360, fill=hair)
    d.polygon([(x - 6, y - 3), (x - 8, y + 5), (x - 2, y + 2)], fill=hair)
    # queue de cheval
    sway = 1 if i in (1, 3, 5) else 0
    tail = [(x - 5, y - 4), (x - 11, y - 2 + sway), (x - 15, y + 3 + sway)] if i != KO else \
           [(x - 3, y - 4), (x - 6, y - 9), (x - 6, y - 13)]
    for a, b in zip(tail, tail[1:]):
        limb(d, a, b, hair, 3)
    # mèche avant
    d.polygon([(x + 2, y - 7), (x + 7, y - 3), (x + 3, y - 3)], fill=hair)
    # bandeau
    d.line([(x - 6, y - 3), (x + 6, y - 3)], fill=pal['band'], width=2)
    d.line([(x - 6, y - 3), (x - 10, y + 1)], fill=pal['band'], width=1)
    eye(d, x + 3, y - 1, pal, i)
    d.point((x + 6, y + 2), fill=shade(pal['skin'], 0.7))


def head_robot(d, p, pal, i):
    """Automate cuivré : tête carrée, visière lumineuse, antenne."""
    x, y = p['head']
    d.rectangle([x - 5, y - 5, x + 5, y + 5], fill=pal['skin'])
    d.rectangle([x - 5, y + 3, x + 5, y + 5], fill=shade(pal['skin'], 0.75))
    d.rectangle([x - 1, y - 2, x + 6, y + 1], fill=OUTLINE)
    if i not in (HIT, KO):
        d.rectangle([x, y - 1, x + 5, y], fill=pal['eye'])
        d.point((x + 4, y - 1), fill=(255, 255, 240, 255))
    else:
        d.point((x + 2, y - 1), fill=pal['eye'])
    ax, ay = (x - 2, y - 6) if i != KO else (x - 6, y)
    end = (ax - 1, ay - 4) if i != KO else (ax - 4, ay - 1)
    d.line([(ax, ay), end], fill=shade(pal['skin'], 0.7), width=1)
    blob(d, end, 1, pal['aura'])
    # boulons
    d.point((x - 4, y - 4), fill=shade(pal['skin'], 1.3))
    d.point((x - 4, y + 2), fill=shade(pal['skin'], 1.3))


def head_lizard(d, p, pal, i):
    """Lézard des sables : museau allongé, crête dorsale."""
    x, y = p['head']
    blob(d, (x - 1, y), 5, pal['skin'])
    d.rounded_rectangle([x, y - 2, x + 9, y + 4], radius=2, fill=pal['skin'])
    d.line([(x + 2, y + 3), (x + 8, y + 3)], fill=shade(pal['skin'], 0.65), width=1)
    d.point((x + 8, y), fill=shade(pal['skin'], 0.55))
    # crête
    for k, (cx, cy) in enumerate([(x - 2, y - 6), (x - 5, y - 4), (x - 7, y - 1)]):
        d.polygon([(cx - 1, cy + 2), (cx + 2, cy + 2), (cx, cy - 2)], fill=pal['hair'])
    eye(d, x + 2, y - 2, pal, i)


def head_lava(d, p, pal, i):
    """Colosse de lave : crâne massif, crête de flamme, fissures."""
    x, y = p['head']
    blob(d, (x, y + 1), 6, pal['skin'])
    d.rectangle([x - 2, y + 3, x + 6, y + 6], fill=pal['skin'])  # mâchoire
    d.line([(x - 3, y + 7), (x + 6, y + 7)], fill=OUTLINE, width=1)  # menton détaché du corps
    flame = pal['hair']
    if i == KO:
        d.polygon([(x - 6, y - 2), (x - 11, y - 1), (x - 6, y + 3)], fill=flame)
    else:
        tall = 3 if i in (CHARGE, BLAST, 9, 10) else 0  # la crête grandit en se transformant
        d.polygon([(x - 4, y - 3), (x - 3, y - 10 - tall), (x - 1, y - 6), (x + 1, y - 11 - tall),
                   (x + 2, y - 6), (x + 4, y - 9 - tall), (x + 4, y - 3)], fill=flame)
        d.polygon([(x - 2, y - 4), (x + 1, y - 8 - tall), (x + 3, y - 4)], fill=shade(flame, 1.3))
    d.line([(x - 4, y + 1), (x - 2, y + 4)], fill=pal['crack'], width=1)
    d.line([(x + 1, y + 4), (x + 3, y + 6)], fill=pal['crack'], width=1)
    d.line([(x + 1, y - 3), (x + 6, y - 2)], fill=OUTLINE, width=1)  # sourcil froncé
    eye(d, x + 3, y - 1, pal, i)
    if i not in (HIT, KO):
        d.rectangle([x + 3, y - 1, x + 5, y], fill=pal['eye'])
    if i not in (HIT, KO):
        d.line([(x + 3, y + 4), (x + 6, y + 4)], fill=shade(pal['skin'], 0.5), width=1)  # bouche


FIGHTERS = [
    dict(id='ennemi-orage', name='Guerrier de l’orage', head=head_storm,
         pal=dict(skin=hexc('#e9b48a'), hair=hexc('#2b2f55'), band=hexc('#e84a5f'),
                  top=hexc('#2fa39a'), arm=hexc('#e9b48a'), glove=hexc('#f4f1de'),
                  pants=hexc('#24305e'), belt=hexc('#ffd166'), boot=hexc('#4a3b2a'),
                  aura=hexc('#8fd8ff'), eye=OUTLINE)),
    dict(id='ennemi-automate', name='Automate cuivré', head=head_robot, neckline=False,
         pal=dict(skin=hexc('#c9814b'), hair=hexc('#c9814b'), top=hexc('#8a8fa3'),
                  arm=hexc('#b07040'), glove=hexc('#5c6075'), pants=hexc('#6e7388'),
                  belt=hexc('#3b3f52'), boot=hexc('#3b3f52'), emblem=hexc('#7dff9a'),
                  aura=hexc('#5be38a'), eye=hexc('#7dff9a'))),
    dict(id='ennemi-lezard', name='Lézard des sables', head=head_lizard, tail=True,
         pal=dict(skin=hexc('#c8a24a'), hair=hexc('#8c5a2b'), top=hexc('#7a4b2a'),
                  arm=hexc('#c8a24a'), glove=hexc('#a8843a'), pants=hexc('#5a3a22'),
                  belt=hexc('#d9d0b0'), boot=hexc('#a8843a'), aura=hexc('#ff9f43'),
                  eye=hexc('#ffef8a'), pupil=OUTLINE)),
    dict(id='ennemi-lave', name='Colosse de lave', head=head_lava, bulk=1, arm=4,
         pal=dict(skin=hexc('#a8979f'), hair=hexc('#ff6a3d'), crack=hexc('#ffb347'),
                  top=hexc('#3a2f45'), arm=hexc('#6b5470'), glove=hexc('#8e7f8c'),
                  pants=hexc('#2c2438'), belt=hexc('#ff6a3d'), boot=hexc('#1f1a2a'),
                  emblem=hexc('#ffb347'), aura=hexc('#ff5a4a'), eye=hexc('#ffd166'))),
]

DURATIONS = dict(idle=400, punch=120, kick=120, special=450, hit=200, win=250, ko=300)
LAYOUT = dict(idle=[0, 1], punch=[2, 3], kick=[4, 5], special=[6, 7], hit=[8], win=[9, 10], ko=[11])


def manifest(spec):
    poses = {}
    for name, idx in LAYOUT.items():
        poses[name] = dict(sheet='sheet.png', frameCount=len(idx), frameDuration=DURATIONS[name],
                           frames=[dict(x=k * FRAME, y=0, w=FRAME, h=FRAME) for k in idx])
    return dict(schemaVersion=1, id=spec['id'], name=spec['name'], poses=poses)


def main():
    for spec in FIGHTERS:
        sheet = Image.new('RGBA', (FRAME * 12, FRAME), (0, 0, 0, 0))
        for i in range(12):
            sheet.alpha_composite(draw_fighter(spec, i), (i * FRAME, 0))
        folder = os.path.join(ROOT, spec['id'])
        os.makedirs(folder, exist_ok=True)
        sheet.save(os.path.join(folder, 'sheet.png'))
        with open(os.path.join(folder, 'manifest.json'), 'w', encoding='utf-8') as f:
            json.dump(manifest(spec), f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(spec['id'], file=sys.stderr)


if __name__ == '__main__':
    main()
