#!/usr/bin/env python3
"""
Cairo Metro Line 1 car -- original asset for the game «على الخط».
Run:  blender -b --factory-startup --python build_metro.py
Outputs (next to this script):
  metro-car.glb, preview-side.png, preview-front.png, preview-3q.png
  textures/*.png  (painted originals, embedded into the GLB)

Coordinate contract (glTF / game space, Y up):
  length along Z (~12 m), width along X (~3.2 m), ground at Y=0,
  cab front faces +Z.  Door leaves are separate nodes:
  DoorR_1a/1b .. DoorR_3a/3b on +X, DoorL_* on -X.
  Leaf "a" sits on the -Z side of its pair and slides toward -Z to open;
  leaf "b" sits on the +Z side and slides toward +Z.  Origin = leaf centre.
Blender space here: X width, Y length (cab at Y=-6 -> glTF +Z), Z up.
"""
import math
import os
import shutil
import subprocess
import sys
import tempfile

import bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(HERE, "textures")

# ---------------------------------------------------------------- textures
# Painted with PIL (system python3 has it + libraqm for Arabic shaping;
# Blender's bundled python does not, so we shell out when needed).
TEXGEN = r'''
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
KUFI = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
SANS = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
DEJA = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(path, size):
    return ImageFont.truetype(path, size)

def ar(d, xy, text, f, fill, anchor="mm"):
    d.text(xy, text, font=f, fill=fill, anchor=anchor,
           direction="rtl", language="ar")

def save(img, name):
    img.save(os.path.join(OUT, name))
    print("tex", name, img.size)

random.seed(116)

# --- side sign band -------------------------------------------------------
img = Image.new("RGB", (1536, 224), (10, 62, 128))
d = ImageDraw.Draw(img)
for y in range(224):  # brushed blue gradient
    t = y / 224
    d.line([(0, y), (1536, y)], fill=(int(14 + 26 * t), int(72 + 40 * t),
                                      int(140 + 44 * t)))
d.rectangle([0, 0, 1536, 10], fill=(245, 183, 49))
d.rectangle([0, 214, 1536, 224], fill=(245, 183, 49))
# roundel
d.ellipse([46, 32, 206, 192], fill=(245, 183, 49))
d.ellipse([62, 48, 190, 176], fill=(10, 62, 128))
d.text((126, 116), "M", font=font(DEJA, 92), fill=(255, 255, 255), anchor="mm")
ar(d, (760, 82), "مترو القاهرة", font(KUFI, 96), (255, 255, 255))
ar(d, (760, 172), "الخط الأول  •  حلوان – المرج الجديدة", font(SANS, 46),
   (255, 224, 150))
d.text((1408, 112), "M1-116", font=font(DEJA, 58), fill=(255, 255, 255),
       anchor="mm")
save(img, "sign_side.png")

# --- destination board (front) -------------------------------------------
img = Image.new("RGB", (1024, 192), (8, 8, 10))
d = ImageDraw.Draw(img)
d.rectangle([6, 6, 1018, 186], outline=(70, 70, 76), width=4)
ar(d, (512, 74), "المرج الجديدة", font(KUFI, 88), (255, 176, 32))
d.text((512, 156), "EL MARG  •  LINE 1", font=font(DEJA, 34),
       fill=(255, 140, 20), anchor="mm")
img = img.filter(ImageFilter.GaussianBlur(0.6))
save(img, "dest_front.png")

# --- car number plate -----------------------------------------------------
img = Image.new("RGB", (512, 128), (12, 66, 132))
d = ImageDraw.Draw(img)
d.rectangle([4, 4, 508, 124], outline=(255, 255, 255), width=4)
d.text((256, 66), "M1-116", font=font(DEJA, 72), fill=(255, 255, 255),
       anchor="mm")
save(img, "number_plate.png")

# --- passenger windows (3 variants) ---------------------------------------
def passenger_window(seed, name):
    rnd = random.Random(seed)
    W, H = 512, 384
    img = Image.new("RGB", (W, H), (38, 44, 54))
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(H):  # warm lit interior
        t = y / H
        d.line([(0, y), (W, y)],
               fill=(int(148 - 52 * t), int(134 - 46 * t), int(110 - 36 * t)))
    d.rectangle([0, 0, W, 46], fill=(210, 200, 170, 255))      # ceiling light
    d.rectangle([0, 40, W, 52], fill=(150, 140, 118, 255))
    d.line([(0, 96), (W, 96)], fill=(190, 190, 196, 255), width=7)  # handrail
    for x in range(60, W, 110):                                 # straps
        d.line([(x, 96), (x, 138)], fill=(60, 60, 66, 255), width=5)
        d.ellipse([x - 13, 136, x + 13, 168], outline=(60, 60, 66, 255), width=6)
    tones = [(24, 22, 26), (34, 28, 30), (20, 24, 34), (40, 30, 24),
             (28, 26, 40), (18, 18, 20)]
    skins = [(150, 104, 72), (176, 128, 92), (128, 88, 60), (196, 150, 110)]
    xs = sorted(rnd.sample(range(56, W - 56), 4))
    for i, cx in enumerate(xs):
        tone = tones[rnd.randrange(len(tones))]
        skin = skins[rnd.randrange(len(skins))]
        hy = rnd.randint(188, 222)
        r = rnd.randint(44, 56)
        # shoulders / torso
        d.ellipse([cx - r * 1.9, hy + r * 0.7, cx + r * 1.9, H + 90],
                  fill=tone + (255,))
        if i % 3 == 1:  # hijab silhouette
            d.ellipse([cx - r * 1.25, hy - r * 1.3, cx + r * 1.25, hy + r * 1.5],
                      fill=(tone[0] + 26, tone[1] + 20, tone[2] + 34, 255))
            d.ellipse([cx - r * 0.72, hy - r * 0.95, cx + r * 0.72, hy + r * 0.75],
                      fill=skin + (255,))
        else:
            d.ellipse([cx - r, hy - r, cx + r, hy + r], fill=skin + (255,))
            d.pieslice([cx - r, hy - r * 1.08, cx + r, hy + r * 0.55],
                       180, 360, fill=(16, 14, 14, 255))       # hair
        if i % 2 == 0:  # arm up to rail
            d.line([(cx + r * 1.2, hy + r * 1.6), (cx + r * 1.7, 104)],
                   fill=tone + (255,), width=17)
    # glass reflection + dark tint
    d.polygon([(40, H), (210, 0), (330, 0), (160, H)], fill=(255, 255, 255, 34))
    d.polygon([(330, H), (470, 0), (530, 0), (400, H)], fill=(255, 255, 255, 22))
    d.rectangle([0, 0, W, H], fill=(10, 18, 30, 30))
    save(img.convert("RGB"), name)

passenger_window(11, "window_a.png")
passenger_window(47, "window_b.png")
passenger_window(83, "window_c.png")

# --- doorway interior (revealed when leaves slide open) -------------------
W, H = 512, 704
img = Image.new("RGB", (W, H), (52, 48, 42))
d = ImageDraw.Draw(img, "RGBA")
for y in range(H):
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(120 - 46 * t), int(108 - 40 * t),
                                   int(88 - 30 * t)))
d.rectangle([0, 0, W, 60], fill=(225, 214, 182, 255))
d.rectangle([0, H - 70, W, H], fill=(66, 62, 58, 255))          # floor
for x in (128, 256, 384):                                       # poles
    d.rectangle([x - 7, 40, x + 7, H - 60], fill=(196, 198, 204, 255))
    d.rectangle([x - 7, 40, x - 2, H - 60], fill=(235, 236, 240, 255))
for cx, tone in ((86, (26, 24, 30)), (330, (36, 28, 26)), (452, (22, 28, 40))):
    d.ellipse([cx - 86, 330, cx + 86, H + 40], fill=tone + (255,))
    d.ellipse([cx - 42, 232, cx + 42, 330], fill=(168, 120, 84, 255))
    d.pieslice([cx - 42, 224, cx + 42, 300], 180, 360, fill=(16, 14, 14, 255))
d.rectangle([0, 0, W, H], fill=(0, 0, 0, 26))
save(img.convert("RGB"), "doorway.png")

# --- lower grime strip (alpha) --------------------------------------------
W, H = 1024, 160
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img, "RGBA")
rnd = random.Random(7)
for _ in range(260):
    x = rnd.uniform(0, W); y = rnd.uniform(H * 0.35, H)
    r = rnd.uniform(6, 42)
    a = int(90 * (y / H) * rnd.uniform(0.4, 1.0))
    d.ellipse([x - r, y - r * 0.4, x + r, y + r * 0.4], fill=(28, 24, 20, a))
for _ in range(90):  # streaks running down
    x = rnd.uniform(0, W); y0 = rnd.uniform(0, H * 0.5)
    d.line([(x, y0), (x + rnd.uniform(-4, 4), H)],
           fill=(30, 26, 22, rnd.randint(26, 70)), width=rnd.randint(2, 6))
save(img, "grime.png")

# --- roof AC grille --------------------------------------------------------
img = Image.new("RGB", (256, 256), (150, 154, 158))
d = ImageDraw.Draw(img)
for y in range(14, 256, 22):
    d.rectangle([12, y, 244, y + 10], fill=(52, 56, 60))
    d.rectangle([12, y + 10, 244, y + 13], fill=(196, 200, 204))
d.rectangle([0, 0, 255, 255], outline=(96, 100, 104), width=6)
save(img, "grille.png")

# --- warning sticker -------------------------------------------------------
img = Image.new("RGB", (128, 192), (245, 183, 49))
d = ImageDraw.Draw(img)
d.rectangle([5, 5, 123, 187], outline=(20, 20, 20), width=5)
d.polygon([(64, 26), (104, 96), (24, 96)], outline=(20, 20, 20), width=7)
d.text((64, 74), "!", font=font(DEJA, 52), fill=(20, 20, 20), anchor="mm")
ar(d, (64, 140), "احذر", font(SANS, 44), (20, 20, 20))
save(img, "sticker.png")

# --- cab windshield --------------------------------------------------------
img = Image.new("RGB", (384, 384), (26, 40, 52))
d = ImageDraw.Draw(img, "RGBA")
for y in range(384):
    t = y / 384
    d.line([(0, y), (384, y)], fill=(int(58 - 26 * t), int(84 - 34 * t),
                                     int(104 - 40 * t)))
d.ellipse([96, 300, 288, 470], fill=(18, 20, 26, 255))       # driver torso
d.ellipse([152, 196, 232, 292], fill=(150, 104, 72, 255))    # head
d.pieslice([150, 188, 234, 262], 180, 360, fill=(14, 12, 12, 255))
d.rectangle([120, 330, 264, 352], fill=(40, 44, 52, 255))     # console
d.polygon([(30, 384), (150, 0), (240, 0), (120, 384)], fill=(255, 255, 255, 40))
d.polygon([(260, 384), (350, 0), (384, 0), (310, 384)], fill=(255, 255, 255, 26))
save(img.convert("RGB"), "cab_glass.png")
img2 = Image.new("RGB", (384, 384), (26, 40, 52))
d = ImageDraw.Draw(img2, "RGBA")
for y in range(384):
    t = y / 384
    d.line([(0, y), (384, y)], fill=(int(58 - 26 * t), int(84 - 34 * t),
                                     int(104 - 40 * t)))
d.rectangle([30, 318, 354, 384], fill=(22, 26, 34, 255))
d.polygon([(30, 384), (150, 0), (240, 0), (120, 384)], fill=(255, 255, 255, 40))
d.polygon([(260, 384), (350, 0), (384, 0), (310, 384)], fill=(255, 255, 255, 26))
save(img2.convert("RGB"), "cab_glass_plain.png")
print("textures done")
'''


def make_textures():
    os.makedirs(TEX_DIR, exist_ok=True)
    try:
        import PIL  # noqa: F401
        code = compile(TEXGEN, "texgen", "exec")
        argv = sys.argv
        sys.argv = ["texgen", TEX_DIR]
        try:
            exec(code, {"__name__": "__main__"})
        finally:
            sys.argv = argv
    except ImportError:
        py = shutil.which("python3") or "/usr/bin/python3"
        with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as f:
            f.write(TEXGEN)
            path = f.name
        subprocess.run([py, path, TEX_DIR], check=True)
        os.unlink(path)


# ---------------------------------------------------------------- materials
def make_mat(name, color, metallic=0.0, rough=0.5, tex=None, alpha=False,
             emission=0.0, emission_color=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if tex:
        img = bpy.data.images.load(os.path.join(TEX_DIR, tex))
        node = m.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = img
        m.node_tree.links.new(node.outputs["Color"],
                              bsdf.inputs["Base Color"])
        if alpha:
            m.node_tree.links.new(node.outputs["Alpha"],
                                  bsdf.inputs["Alpha"])
            m.surface_render_method = "BLENDED"
        if emission:
            m.node_tree.links.new(node.outputs["Color"],
                                  bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        if emission:
            ec = emission_color or color
            bsdf.inputs["Emission Color"].default_value = (*ec, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission
    return m


# ---------------------------------------------------------------- mesh kit
class Builder:
    """Accumulates boxes / cylinders / quads with material indices."""

    def __init__(self, materials):
        self.mats = materials
        self.verts, self.faces, self.face_mat, self.uvs = [], [], [], []

    def _quad(self, pts, mat, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        base = len(self.verts)
        self.verts.extend(pts)
        self.faces.append(tuple(base + i for i in range(len(pts))))
        self.face_mat.append(self.mats.index(mat))
        self.uvs.append(list(uv))

    def box(self, center, size, mat, rot=(0, 0, 0)):
        m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4()
        hx, hy, hz = (s / 2 for s in size)
        c = [Vector((x, y, z)) for x in (-hx, hx) for y in (-hy, hy)
             for z in (-hz, hz)]
        c = [m @ v for v in c]
        # index: x*4 + y*2 + z
        quads = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1),
                 (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        for q in quads:
            self._quad([c[i] for i in q], mat)

    def cylinder(self, center, radius, depth, mat, rot=(0, 0, 0), seg=18):
        m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4()
        ring = []
        for zz in (-depth / 2, depth / 2):
            ring.append([m @ Vector((radius * math.cos(2 * math.pi * i / seg),
                                     radius * math.sin(2 * math.pi * i / seg),
                                     zz)) for i in range(seg)])
        for i in range(seg):
            j = (i + 1) % seg
            u0, u1 = i / seg, (i + 1) / seg
            self._quad([ring[0][i], ring[0][j], ring[1][j], ring[1][i]], mat,
                       uv=((u0, 0), (u1, 0), (u1, 1), (u0, 1)))
        self._quad(list(reversed(ring[0])), mat,
                   uv=[(0.5 + 0.5 * math.cos(2 * math.pi * i / seg),
                        0.5 + 0.5 * math.sin(2 * math.pi * i / seg))
                       for i in reversed(range(seg))])
        self._quad(ring[1], mat,
                   uv=[(0.5 + 0.5 * math.cos(2 * math.pi * i / seg),
                        0.5 + 0.5 * math.sin(2 * math.pi * i / seg))
                       for i in range(seg)])

    def quad(self, p0, p1, p2, p3, mat):
        """p0 bottom-left, p1 bottom-right, p2 top-right, p3 top-left
        as seen by the viewer the quad faces."""
        self._quad([Vector(p) for p in (p0, p1, p2, p3)], mat)

    def build(self, name, location=(0, 0, 0), collection=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        mesh.update()
        uv = mesh.uv_layers.new(name="UVMap")
        for poly, face_uv in zip(mesh.polygons, self.uvs):
            poly.material_index = self.face_mat[poly.index]
            for li, coord in zip(poly.loop_indices, face_uv):
                uv.data[li].uv = coord
        for mat in self.mats:
            mesh.materials.append(mat)
        obj = bpy.data.objects.new(name, mesh)
        obj.location = location
        (collection or bpy.context.scene.collection).objects.link(obj)
        return obj


def side_quad(b, side, y0, y1, z0, z1, x, mat, x_top=None):
    """Textured quad on a car side; text reads correctly from that side.
    side=+1 -> +X (viewer right = +Y), side=-1 -> -X (viewer right = -Y)."""
    xt = x if x_top is None else x_top
    if side > 0:
        b.quad((x, y0, z0), (x, y1, z0), (xt, y1, z1), (xt, y0, z1), mat)
    else:
        b.quad((-x, y1, z0), (-x, y0, z0), (-xt, y0, z1), (-xt, y1, z1), mat)


# ---------------------------------------------------------------- the car
def build_car(coll):
    M = {}
    M["silver"] = make_mat("SilverPaint", (0.60, 0.64, 0.68), 0.55, 0.34)
    M["silver2"] = make_mat("SilverRoof", (0.60, 0.63, 0.66), 0.45, 0.45)
    M["blue"] = make_mat("MetroBlue", (0.03, 0.20, 0.48), 0.35, 0.38)
    M["blue_dark"] = make_mat("SkirtBlue", (0.02, 0.13, 0.34), 0.30, 0.5)
    M["yellow"] = make_mat("DoorYellow", (0.96, 0.66, 0.05), 0.25, 0.42)
    M["yellow2"] = make_mat("DoorYellowLow", (0.85, 0.56, 0.04), 0.25, 0.5)
    M["dark"] = make_mat("DarkTrim", (0.05, 0.05, 0.06), 0.2, 0.6)
    M["rubber"] = make_mat("Rubber", (0.02, 0.02, 0.02), 0.0, 0.9)
    M["glass"] = make_mat("CabGlass", None, 0.45, 0.16, tex="cab_glass.png", emission=0.18)
    M["glass_plain"] = make_mat("CabGlassPlain", None, 0.45, 0.16,
                                tex="cab_glass_plain.png", emission=0.18)
    M["steel"] = make_mat("Steel", (0.42, 0.44, 0.46), 0.85, 0.35)
    M["bogie"] = make_mat("BogieBlack", (0.07, 0.07, 0.08), 0.4, 0.7)
    M["head"] = make_mat("Headlight", (1.0, 0.95, 0.82), 0.1, 0.25,
                         emission=2.2)
    M["tail"] = make_mat("TailLight", (0.55, 0.02, 0.02), 0.1, 0.3,
                         emission=1.6, emission_color=(1.0, 0.05, 0.05))
    M["sign"] = make_mat("SideSign", None, 0.2, 0.4, tex="sign_side.png")
    M["dest"] = make_mat("DestBoard", None, 0.0, 0.4, tex="dest_front.png",
                         emission=0.85)
    M["plate"] = make_mat("NumberPlate", None, 0.2, 0.4,
                          tex="number_plate.png")
    M["doorway"] = make_mat("Doorway", None, 0.0, 0.8, tex="doorway.png",
                            emission=0.22)
    M["grime"] = make_mat("Grime", None, 0.0, 0.9, tex="grime.png",
                          alpha=True)
    M["grille"] = make_mat("ACGrille", None, 0.4, 0.55, tex="grille.png")
    M["sticker"] = make_mat("Sticker", None, 0.0, 0.6, tex="sticker.png")
    win_mats = [make_mat("Window" + c, None, 0.35, 0.22,
                         tex=f"window_{c}.png", emission=0.45)
                for c in "abc"]
    all_mats = list(M.values()) + win_mats

    objs = []

    # ---- body shell: chamfered cross-section swept along Y, tapered ends
    profile = [  # (x, z), material of segment to next point
        (-1.42, 0.55, "blue_dark"), (-1.58, 0.78, "blue_dark"),
        (-1.60, 1.04, "silver"), (-1.60, 2.88, "silver"),
        (-1.54, 3.30, "silver"), (-1.28, 3.62, "silver2"),
        (-0.72, 3.80, "silver2"), (0.72, 3.80, "silver2"),
        (1.28, 3.62, "silver"), (1.54, 3.30, "silver"),
        (1.60, 2.88, "silver"), (1.60, 1.04, "blue_dark"),
        (1.58, 0.78, "blue_dark"), (1.42, 0.55, "dark"),
    ]
    rings = [(-6.00, 0.90, 0.94), (-5.72, 0.985, 0.995), (-5.35, 1.0, 1.0),
             (5.35, 1.0, 1.0), (5.72, 0.985, 0.995), (6.00, 0.92, 0.96)]
    b = Builder(all_mats)
    ring_pts = []
    for (y, sx, sz) in rings:
        ring_pts.append([Vector((x * sx, y, 0.55 + (z - 0.55) * sz))
                         for (x, z, _m) in profile])
    n = len(profile)
    for r in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            b._quad([ring_pts[r][i], ring_pts[r][j],
                     ring_pts[r + 1][j], ring_pts[r + 1][i]],
                    M[profile[i][2]])
    b._quad(list(reversed(ring_pts[0])), M["silver"])   # cab end cap
    b._quad(ring_pts[-1], M["silver"])                  # rear end cap
    objs.append(b.build("CarBody", collection=coll))

    # ---- fixed detail builder (everything that does not slide)
    d = Builder(all_mats)
    door_pair_y = [-3.4, 0.0, 3.4]          # Blender Y; pair 1 nearest cab

    for side in (1, -1):
        sx = side
        # blue waist stripe following the shoulder slope
        side_quad(d, side, -5.35, 5.35, 2.94, 3.10, 1.608, M["blue"],
                  x_top=1.585)
        # main side sign on the sloped shoulder
        side_quad(d, side, -2.25, 2.25, 3.13, 3.63, 1.625, M["sign"],
                  x_top=1.465)
        # grime along the skirt
        side_quad(d, side, -5.35, 5.35, 0.52, 1.06, 1.612, M["grime"])
        # number plates near both ends
        for cy in (-5.02, 5.02):
            side_quad(d, side, cy - 0.42, cy + 0.42, 1.28, 1.50, 1.608,
                      M["plate"])
        # windows: wide between doors, narrower toward the ends
        windows = [(-4.95, 1.05), (-1.70, 1.55), (1.70, 1.55), (4.95, 1.05)]
        for wi, (cy, w) in enumerate(windows):
            d.box((sx * 1.600, cy, 2.32), (0.05, w + 0.14, 1.02), M["dark"])
            side_quad(d, side, cy - w / 2, cy + w / 2, 1.90, 2.74, 1.630,
                      win_mats[(wi + (0 if side > 0 else 1)) % 3])
            d.box((sx * 1.615, cy, 2.32), (0.03, 0.055, 0.88), M["dark"])
        # doorways: dark frame + lit interior revealed when leaves open
        for cy in door_pair_y:
            d.box((sx * 1.598, cy, 1.94), (0.05, 1.60, 2.10), M["dark"])
            side_quad(d, side, cy - 0.72, cy + 0.72, 0.96, 2.90, 1.628,
                      M["doorway"])
            d.box((sx * 1.640, cy, 0.925), (0.16, 1.52, 0.07), M["steel"])
            # grab rails + warning sticker beside each doorway
            for gy in (cy - 0.92, cy + 0.92):
                d.cylinder((sx * 1.625, gy, 1.95), 0.022, 1.55, M["steel"],
                           seg=10)
            side_quad(d, side, cy + 0.84, cy + 1.06, 2.24, 2.57, 1.612,
                      M["sticker"])
        # lower vents + equipment boxes under the skirt line
        for cy in (-2.6, 2.6):
            d.box((sx * 1.585, cy, 0.80), (0.06, 1.15, 0.34), M["grille"])

    # ---- roof: AC pods, conduit, vents, antenna
    for cy in (-2.7, 2.7):
        d.box((0, cy, 3.86), (1.85, 2.9, 0.20), M["silver2"])
        d.box((0, cy, 3.99), (1.55, 2.45, 0.10), M["grille"])
        for fx in (-0.55, 0.55):
            d.cylinder((fx, cy, 4.045), 0.30, 0.03, M["dark"], seg=20)
    d.box((0, 0, 3.835), (0.34, 3.4, 0.07), M["silver2"])       # conduit
    for cy in (-5.0, 5.0):
        d.box((0, cy, 3.80), (1.15, 0.95, 0.16), M["grille"])   # end vents
    d.box((0.8, -5.15, 3.90), (0.16, 0.40, 0.10), M["dark"])  # antenna base
    d.box((0.8, -5.15, 4.02), (0.04, 0.26, 0.10), M["dark"])

    # ---- underframe + bogies + third-rail shoes
    d.box((0, 0, 0.50), (2.55, 10.6, 0.22), M["bogie"])
    for cy in (-4.15, 4.15):
        d.box((0, cy, 0.52), (2.15, 2.55, 0.30), M["bogie"])
        for ay in (cy - 0.85, cy + 0.85):
            d.cylinder((0, ay, 0.42), 0.085, 1.72, M["steel"],
                       rot=(0, math.pi / 2, 0), seg=12)          # axle
            for wx in (-0.72, 0.72):
                d.cylinder((wx, ay, 0.42), 0.42, 0.13, M["bogie"],
                           rot=(0, math.pi / 2, 0), seg=24)      # wheel
                d.cylinder((wx * 1.10, ay, 0.42), 0.16, 0.06, M["steel"],
                           rot=(0, math.pi / 2, 0), seg=16)      # hub
        for sx in (-1, 1):
            d.box((sx * 0.98, cy, 0.55), (0.24, 2.30, 0.42), M["bogie"])
            for sy in (cy - 0.85, cy + 0.85):                    # springs
                d.cylinder((sx * 0.98, sy, 0.78), 0.13, 0.22, M["steel"],
                           seg=12)
                d.cylinder((sx * 1.11, sy, 0.42), 0.145, 0.05, M["steel"],
                           rot=(0, math.pi / 2, 0), seg=16)      # axlebox
            # third-rail collector shoe on an outrigger beam
            d.box((sx * 1.28, cy, 0.30), (0.75, 0.16, 0.12), M["bogie"])
            d.box((sx * 1.58, cy, 0.20), (0.30, 0.55, 0.09), M["dark"])
        d.box((0, cy, 0.34), (1.15, 0.95, 0.42), M["dark"])      # motor box

    # ---- cab front (Blender Y=-6 end -> glTF +Z)
    fy = -6.0
    # sloped blue nose panel + black mask around the windshield
    d.quad((-1.30, fy - 0.02, 0.78), (1.30, fy - 0.02, 0.78),
           (1.34, fy - 0.10, 1.72), (-1.34, fy - 0.10, 1.72), M["blue"])
    d.quad((-1.36, fy - 0.10, 1.70), (1.36, fy - 0.10, 1.70),
           (1.22, fy + 0.05, 3.06), (-1.22, fy + 0.05, 3.06), M["dark"])
    for wx in (-0.64, 0.64):                                     # windshields
        d.quad((wx - 0.56, fy - 0.115, 1.84), (wx + 0.56, fy - 0.115, 1.84),
               (wx + 0.50, fy + 0.02, 2.94), (wx - 0.50, fy + 0.02, 2.94),
               M["glass"] if wx > 0 else M["glass_plain"])
        # wiper blade lying on the glass, parked diagonally
        bx, bz = wx + 0.30, 1.92
        tx, tz = wx - 0.34, 2.78
        def glass_y(z):
            return fy - 0.13 + (z - 1.84) * 0.123
        d.quad((bx - 0.022, glass_y(bz), bz), (bx + 0.022, glass_y(bz), bz),
               (tx + 0.022, glass_y(tz), tz), (tx - 0.022, glass_y(tz), tz),
               M["rubber"])
        d.cylinder((bx, glass_y(bz) - 0.01, bz), 0.035, 0.05, M["dark"],
                   rot=(math.pi / 2, 0, 0), seg=10)
    # destination board
    d.box((0, fy + 0.02, 3.30), (1.95, 0.16, 0.46), M["dark"])
    d.quad((-0.92, fy - 0.07, 3.10), (0.92, fy - 0.07, 3.10),
           (0.92, fy - 0.07, 3.50), (-0.92, fy - 0.07, 3.50), M["dest"])
    # number plate + headlights + markers
    d.quad((-0.44, fy - 0.085, 1.24), (0.44, fy - 0.085, 1.24),
           (0.44, fy - 0.105, 1.46), (-0.44, fy - 0.105, 1.46), M["plate"])
    for hx in (-1.02, 1.02):
        d.cylinder((hx, fy - 0.06, 1.42), 0.185, 0.10, M["dark"],
                   rot=(math.pi / 2, 0, 0), seg=20)
        d.cylinder((hx, fy - 0.115, 1.42), 0.150, 0.03, M["head"],
                   rot=(math.pi / 2, 0, 0), seg=20)
        d.cylinder((hx, fy - 0.10, 1.78), 0.075, 0.04, M["tail"],
                   rot=(math.pi / 2, 0, 0), seg=14)
    # coupler + hoses + skirt
    d.box((0, fy - 0.22, 0.72), (0.34, 0.55, 0.30), M["bogie"])
    d.box((0, fy - 0.52, 0.72), (0.52, 0.16, 0.42), M["dark"])
    for hx in (-0.55, 0.55):
        d.cylinder((hx, fy - 0.14, 0.78), 0.045, 0.55, M["rubber"],
                   rot=(math.radians(24), 0, 0), seg=8)
    # mirrors
    for sx in (-1, 1):
        d.box((sx * 1.56, fy + 0.28, 2.62), (0.32, 0.07, 0.07), M["dark"])
        d.box((sx * 1.70, fy + 0.28, 2.50), (0.07, 0.22, 0.42), M["dark"])

    # ---- rear gangway end (Blender Y=+6 -> glTF -Z)
    ry = 6.0
    d.box((0, ry + 0.015, 1.92), (1.06, 0.06, 2.05), M["dark"])
    d.box((0, ry + 0.05, 1.92), (0.88, 0.05, 1.90), M["silver2"])
    d.box((0, ry + 0.085, 2.42), (0.56, 0.03, 0.62), win_mats[0])
    d.quad((0.44, ry + 0.06, 3.16), (-0.44, ry + 0.06, 3.16),
           (-0.44, ry + 0.06, 3.38), (0.44, ry + 0.06, 3.38), M["plate"])
    for hx in (-1.02, 1.02):
        d.cylinder((hx, ry + 0.05, 1.42), 0.13, 0.06, M["tail"],
                   rot=(math.pi / 2, 0, 0), seg=16)
    d.box((0, ry + 0.20, 0.72), (0.34, 0.45, 0.30), M["bogie"])

    objs.append(d.build("CarDetails", collection=coll))

    # ---- sliding door leaves: independent nodes, origin at leaf centre
    # glTF pair centres Z = +3.4 / 0 / -3.4 (pair 1 nearest cab at +Z).
    # "a" = -Z leaf (slides -Z), "b" = +Z leaf (slides +Z).
    door_info = []
    for side, tag in ((1, "R"), (-1, "L")):
        for pi, pair_y in enumerate(door_pair_y, start=1):
            pair_z = -pair_y
            for leaf, dz in (("a", -0.365), ("b", +0.365)):
                leaf_z = pair_z + dz
                leaf_y = -leaf_z
                name = f"Door{tag}_{pi}{leaf}"
                lb = Builder(all_mats)
                # main yellow leaf (local coords, centre = origin)
                lb.box((0, 0, 0), (0.055, 0.70, 1.95), M["yellow"])
                lb.box((side * 0.012, 0, -0.72), (0.075, 0.62, 0.42),
                       M["yellow2"])                              # kick panel
                # window frame + passenger glass
                lb.box((side * 0.030, 0, 0.48), (0.035, 0.50, 0.72),
                       M["dark"])
                gx = side * 0.052
                if side > 0:
                    lb.quad((gx, -0.21, 0.18), (gx, 0.21, 0.18),
                            (gx, 0.21, 0.78), (gx, -0.21, 0.78),
                            win_mats[(pi + (0 if leaf == "a" else 1)) % 3])
                else:
                    lb.quad((gx, 0.21, 0.18), (gx, -0.21, 0.18),
                            (gx, -0.21, 0.78), (gx, 0.21, 0.78),
                            win_mats[(pi + (0 if leaf == "a" else 1)) % 3])
                # rubber seal on the meeting edge + handle groove
                meet = 0.345 if leaf == "a" else -0.345  # toward pair centre
                # in Blender Y the meeting edge faces the pair centre:
                meet_y = -meet if False else (0.345 if leaf_y < pair_y
                                              else -0.345)
                lb.box((0, meet_y, 0), (0.078, 0.035, 1.95), M["rubber"])
                lb.box((side * 0.040, meet_y * 0.82, -0.05),
                       (0.02, 0.045, 0.55), M["dark"])
                obj = lb.build(name, location=(side * 1.678, leaf_y, 1.925),
                               collection=coll)
                objs.append(obj)
                door_info.append((name, side * 1.678, 1.925, leaf_z))
    return objs, door_info


# ---------------------------------------------------------------- preview
def build_preview():
    coll = bpy.data.collections.new("Preview")
    bpy.context.scene.collection.children.link(coll)
    ground_m = make_mat("Ground", (0.32, 0.31, 0.30), 0.0, 0.95)
    ballast_m = make_mat("Ballast", (0.23, 0.22, 0.21), 0.0, 1.0)
    rail_m = make_mat("Rail", (0.55, 0.56, 0.58), 0.9, 0.25)
    tie_m = make_mat("Tie", (0.16, 0.12, 0.09), 0.0, 0.95)
    b = Builder([ground_m, ballast_m, rail_m, tie_m])
    b.box((0, 0, -0.37), (46, 46, 0.04), ground_m)
    b.box((0, 0, -0.22), (4.6, 30, 0.22), ballast_m)
    for i in range(-17, 18):
        b.box((0, i * 0.82, -0.135), (2.5, 0.30, 0.09), tie_m)
    for rx in (-0.72, 0.72):
        b.box((rx, 0, -0.045), (0.075, 30, 0.09), rail_m)
    b.box((1.58, 0, 0.12), (0.10, 30, 0.07), rail_m)   # third rail
    for i in range(-8, 9):
        b.box((1.58, i * 1.64, 0.0), (0.16, 0.16, 0.17), tie_m)
    b.build("Track", collection=coll)

    sun_data = bpy.data.lights.new("Sun", "SUN")
    sun_data.energy = 3.2
    sun_data.angle = 0.12
    sun = bpy.data.objects.new("Sun", sun_data)
    sun.rotation_euler = (math.radians(52), math.radians(18),
                          math.radians(-38))
    coll.objects.link(sun)
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.62, 0.72, 0.84, 1.0)
    bg.inputs[1].default_value = 0.85
    bpy.context.scene.world = world


def render(cam_loc, target, lens, path):
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = lens
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = cam_loc
    direction = Vector(target) - Vector(cam_loc)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main():
    make_textures()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    coll = bpy.data.collections.new("MetroCar")
    scene.collection.children.link(coll)
    objs, door_info = build_car(coll)
    build_preview()

    # export only the car
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    glb = os.path.join(HERE, "metro-car.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB",
                              use_selection=True, export_apply=True)

    # renders
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.device = "CPU"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 760
    scene.view_settings.view_transform = "Standard"
    render((17.5, -0.6, 2.4), (0, 0, 1.85), 30,
           os.path.join(HERE, "preview-side.png"))
    render((0.0, -13.5, 2.5), (0, -5.4, 1.95), 34,
           os.path.join(HERE, "preview-front.png"))
    render((11.5, -11.5, 6.8), (0, -0.4, 1.7), 32,
           os.path.join(HERE, "preview-3q.png"))

    tris = 0
    for o in objs:
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
    print("METRO_DONE glb_bytes=", os.path.getsize(glb), "tris=", tris)
    for name, x, y, z in door_info:
        print(f"DOOR {name} gltf_pos=({x:.3f}, {y:.3f}, {z:.3f})")


if __name__ == "__main__":
    main()
