"""Renders the nail polish bottle for the home page.
blender -b -P bottle.py -- <mode> <out_dir> <frames, as 0-83 or 4,9,30> <samples> <width>
mode hero: frames 0-83 the bottle turns and opens, 84-159 it becomes a spool of thread.
modes nails, clothes, skin, hair: one object turning, 24 frames, for the cards.
mode track: renders nothing, writes where the cap and the spool stand in every hero frame, so the page
can set them as letters in its big words (story-track.json).
Every frame is a cut-out (transparent background, soft floor shadow)."""
import bpy, bmesh, json, math, sys
from mathutils import Vector
mode, out, frames, samples, width = sys.argv[sys.argv.index("--") + 1:]
samples, width = int(samples), int(width); track = {} if mode == "track" else None
if mode == "track": mode, frames = "hero", "0-159"
frames = [f for part in frames.split(",") for f in range(int(part.split("-")[0]), int(part.split("-")[-1]) + 1)]; last = max(frames); OPEN, MORPH, CARD = 84, 76, 24

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    for k, v in kw.items(): p.inputs[k.replace("_", " ")].default_value = v
    return m
RED = (0.46, 0.002, 0.010, 1)
glass = mat("glass", Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.5, Transmission_Weight=1.0)
# light passes straight through the glass on its way to the lacquer, instead of being blocked by it
nt = glass.node_tree; lp = nt.nodes.new("ShaderNodeLightPath"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader"); mxm = nt.nodes.new("ShaderNodeMath"); mxm.operation = "MAXIMUM"
nt.links.new(lp.outputs["Is Shadow Ray"], mxm.inputs[0]); nt.links.new(lp.outputs["Is Diffuse Ray"], mxm.inputs[1]); nt.links.new(mxm.outputs[0], mx.inputs[0])
nt.links.new(nt.nodes["Principled BSDF"].outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs[0])
lacquer = mat("lacquer", Base_Color=RED, Roughness=0.35, Specular_IOR_Level=0.12)
wet = mat("wet", Base_Color=RED, Roughness=0.08, Coat_Weight=1.0, Coat_Roughness=0.01)
black = mat("cap", Base_Color=(0.006, 0.006, 0.007, 1), Roughness=0.2, Coat_Weight=1.0, Coat_Roughness=0.04)
stemm = mat("stem", Base_Color=(0.012, 0.012, 0.013, 1), Roughness=0.35)
steel = mat("ring", Base_Color=(0.86, 0.86, 0.88, 1), Metallic=1.0, Roughness=0.16)
ink = mat("print", Base_Color=(0.95, 0.95, 0.95, 1), Roughness=0.4)
hair = mat("hair", Base_Color=(0.02, 0.012, 0.012, 1), Roughness=0.4)

def mesh(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); me.materials.append(m)
    if smooth:
        for f in me.polygons: f.use_smooth = True
    return o

def loft(name, rings, m, seg=160):
    """rings: (z, half width, squareness). Squareness 2 is a circle, higher is a rounded square."""
    bm = bmesh.new(); prev = None; firstring = None
    for z, r, n in rings:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; c, s = math.cos(a), math.sin(a)
            k = (abs(c) ** n + abs(s) ** n) ** (-1 / n)
            ring.append(bm.verts.new((r * k * c, r * k * s, z)))
        if prev:
            for i in range(seg): bm.faces.new((prev[i], prev[(i + 1) % seg], ring[(i + 1) % seg], ring[i]))
        else: firstring = ring
        prev = ring
    ends = {len(bm.faces), len(bm.faces) + 1}
    bm.faces.new(list(reversed(firstring))); bm.faces.new(prev)
    o = mesh(name, bm, m)
    for i in ends: o.data.polygons[i].use_smooth = False
    return o

def fillet(z0, r0, z1, r1, bulge, n0, n1, steps=14):
    """Quarter-round between two rings. bulge 1 turns out first, 0 turns up first."""
    res = []
    for i in range(steps + 1):
        a = math.pi / 2 * i / steps
        u, v = (math.sin(a), 1 - math.cos(a)) if bulge else (1 - math.cos(a), math.sin(a))
        res.append((z0 + (z1 - z0) * v, r0 + (r1 - r0) * u, n0 + (n1 - n0) * i / steps))
    return res

SQ = 7.0
body = loft("body", [(0.0, 1.27, SQ)] + fillet(0.0, 1.28, 0.16, 1.46, 1, SQ, SQ)
    + [(0.8, 1.47, SQ), (1.8, 1.47, SQ), (2.75, 1.46, SQ)] + fillet(2.75, 1.46, 3.16, 1.02, 0, SQ, 4.0)
    + fillet(3.16, 1.02, 3.34, 0.70, 1, 4.0, 2.0) + [(3.7, 0.66, 2), (4.04, 0.66, 2)] + fillet(4.04, 0.66, 4.10, 0.60, 0, 2, 2), glass)
paint = loft("paint", [(0.34, 0.97, 5)] + fillet(0.34, 0.98, 0.54, 1.18, 1, 5, 5)
    + [(1.4, 1.19, 5), (2.55, 1.18, 5)] + fillet(2.55, 1.18, 2.90, 0.82, 0, 5, 3) + fillet(2.90, 0.82, 3.05, 0.50, 1, 3, 2) + [(3.98, 0.48, 2)], lacquer)
collar = loft("collar", [(3.99, 0.52, 2), (4.13, 0.52, 2), (4.13, 0.36, 2), (4.05, 0.34, 2)], stemm)
# screw thread on the neck
bm = bmesh.new(); prev = None; N = 260
for i in range(N + 1):
    a = i / N * 2.3 * 2 * math.pi; z = 3.52 + 0.40 * i / N; fade = min(1, i / 20, (N - i) / 20)
    ring = [bm.verts.new(((0.65 + 0.055 * fade * math.cos(b)) * math.cos(a), (0.65 + 0.055 * fade * math.cos(b)) * math.sin(a), z + 0.035 * math.sin(b))) for b in [2 * math.pi * j / 10 for j in range(10)]]
    if prev:
        for j in range(10): bm.faces.new((prev[j], ring[j], ring[(j + 1) % 10], prev[(j + 1) % 10]))
    prev = ring
thread = mesh("thread", bm, glass)

def words(text, size, font, m, space=1.0):
    cu = bpy.data.curves.new("words", "FONT"); cu.body = text; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.004; cu.space_character = space
    cu.font = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/" + font); o = bpy.data.objects.new("words", cu); S.collection.objects.link(o); cu.materials.append(m)
    o.rotation_euler = (math.pi / 2, 0, 0); return o
# the name on the front face
label = bpy.data.objects.new("label", None); S.collection.objects.link(label); label.location = (0, -1.476, 1.55)
name = words("SILKE", 0.62, "Bodoni 72.ttc", ink, 1.12); PRINT = (name,); name.parent = label

bottle = bpy.data.objects.new("bottle", None); S.collection.objects.link(bottle)
for o in (body, paint, collar, thread, label): o.parent = bottle

# cap, stem and brush share an origin at the foot of the cap
cap = bpy.data.objects.new("capo", None); S.collection.objects.link(cap)
# The cap stands in for the letter l in the big words on the page.
CAPH = 4.22
shell = loft("shell", [(0.02, 0.70, 2), (0.0, 0.74, 2)] + fillet(0.0, 0.90, 0.05, 0.945, 1, 2, 2) + [(1.5, 0.925, 2), (4.1, 0.875, 2)] + fillet(4.1, 0.875, 4.22, 0.77, 0, 2, 2) + [(4.225, 0.5, 2), (4.225, 0.02, 2)], black)
ring = loft("ringm", [(0.10, 0.93, 2), (0.10, 0.955, 2), (0.24, 0.953, 2), (0.24, 0.93, 2)], steel)
stem = loft("stemo", [(-0.02, 0.34, 2), (-0.30, 0.33, 2), (-0.36, 0.17, 2), (-1.95, 0.13, 2), (-2.0, 0.12, 2)][::-1], stemm)
bm = bmesh.new()
import random; random.seed(4)
def strand(bm, p, q, r):
    prev = None
    for t in [i / 6 for i in range(7)]:
        c = p.lerp(q, t); s = r * (1 - 0.6 * t ** 3); v = [bm.verts.new((c.x + s * math.cos(b), c.y + s * math.sin(b), c.z)) for b in (0, 2.09, 4.19)]
        if prev:
            for j in range(3): bm.faces.new((prev[j], prev[(j + 1) % 3], v[(j + 1) % 3], v[j]))
        prev = v
for i in range(420):
    a = random.random() * 6.283; k = math.sqrt(random.random())
    strand(bm, Vector((0.105 * k * math.cos(a), 0.105 * k * math.sin(a), -1.97)), Vector((0.165 * k * math.cos(a), 0.12 * k * math.sin(a), -3.02 - 0.05 * (1 - k * k))), 0.0065)
brush = mesh("brush", bm, hair)
# lacquer clinging to the brush, gathered into a bead at the tip
coat = loft("coat", [(-3.30, 0.012, 2), (-3.285, 0.06, 2), (-3.24, 0.115, 2), (-3.17, 0.155, 2), (-3.08, 0.178, 2), (-2.95, 0.182, 2), (-2.75, 0.168, 2), (-2.5, 0.146, 2), (-2.3, 0.128, 2), (-2.16, 0.114, 2), (-2.1, 0.104, 2)], wet, 64)
sm = coat.modifiers.new("s", "SUBSURF"); sm.levels = sm.render_levels = 2
LONG = 0.86
for o in (stem, brush, coat): o.scale.z = LONG   # clears the bottom of the bottle when closed
CAP = (shell, ring, stem, brush, coat)
for o in CAP: o.parent = cap

# floor that only shows shadow
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.012)); floor = bpy.context.object; floor.is_shadow_catcher = True

# studio: big soft boxes, plus black cards so the glass gets dark edges on a pale page
def card(name, loc, size, strength, target=(0, 0, 2.6), color=(1, 1, 1)):
    if strength:   # real lamps, because glowing planes leave no shadow on the shadow-only floor
        L = bpy.data.lights.new(name, "AREA"); L.shape = "RECTANGLE"; L.size, L.size_y = size; L.energy = strength * math.pi * size[0] * size[1]
        o = bpy.data.objects.new(name, L); S.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat("Z", "Y").to_euler(); o.visible_camera = False
        return o
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.scale = (size[0], size[1], 1)
    o.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    mo = nt.nodes.new("ShaderNodeOutputMaterial")
    if strength:
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = strength
    else:
        e = nt.nodes.new("ShaderNodeBsdfDiffuse"); e.inputs[0].default_value = (0.004, 0.004, 0.004, 1)
    nt.links.new(e.outputs[0], mo.inputs[0]); o.data.materials.append(m); o.visible_camera = False
    if not strength: o.visible_shadow = False; o.visible_diffuse = False
    return o
card("key", (-8, -5, 7), (5, 9), 9)
card("rim", (8.5, 1.5, 5), (2.2, 11), 11)
card("top", (0, 5, 14), (9, 5), 5)
card("front", (-3, -14, 9), (7, 5), 1.3)
card("back", (0, 11, 5), (16, 9), 1.2)
card("edgeL", (-4.6, 2.4, 6.3), (1.6, 12), 0)
card("edgeR", (4.8, -2.6, 6.3), (1.1, 12), 0)
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.93, 0.95, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.30

camd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", camd); S.collection.objects.link(cam); S.camera = cam; camd.lens = 85
S.render.engine = "CYCLES"; C = S.cycles
pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
for d in pr.devices: d.use = d.type == "METAL"
C.device = "GPU"; C.samples = samples; C.use_denoising = True; C.denoiser = "OPENIMAGEDENOISE"; C.max_bounces = 16; C.transmission_bounces = 14; C.glossy_bounces = 8; C.transparent_max_bounces = 16; C.caustics_refractive = False; C.caustics_reflective = False; C.sample_clamp_indirect = 6
C.film_transparent_glass = True; S.render.film_transparent = True
S.render.resolution_x = width; S.render.resolution_y = int(width * 1.25); S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"
S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.exposure = -0.1
S.render.use_persistent_data = True

def ease(a, b, t):
    x = max(0.0, min(1.0, (t - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10)
def pose(t):
    """t 0-0.42 the bottle turns once; 0.36-0.56 the cap unscrews; 0.52-0.86 it lifts out,
    upright all the way, because it stands in for a letter on the page."""
    turn = math.radians(-24 + 384 * ease(-0.10, 0.52, t)) if t > 0 else math.radians(-24 + 384 * ease(-0.10, 0.52, 0))
    bottle.rotation_euler = (0, 0, turn)
    un, up = ease(0.38, 0.60, t), ease(0.54, 0.86, t)
    cap.rotation_euler = (0, 0, turn - math.radians(620) * un); cap.location = (0, 0, 3.36 + 0.55 * un + 3.45 * up)
    dist = 24.0 + 11.0 * ease(0.42, 0.86, t); look = 3.7 + 1.95 * ease(0.42, 0.86, t); high = 5.6 - 0.9 * ease(0, 0.4, t) + 2.6 * ease(0.5, 1, t)
    cam.location = (0, -dist, high); cam.rotation_euler = (Vector((0, 0, look)) - cam.location).to_track_quat("-Z", "Y").to_euler()
def show(objs, on):
    for o in objs: o.hide_render = not on
BOTTLE = (body, paint, collar, thread, *PRINT)
cotton = mat("cotton", Base_Color=(0.47, 0.006, 0.016, 1), Roughness=0.62, Sheen_Weight=0.35, Sheen_Roughness=0.4, Specular_IOR_Level=0.35)

def flange(): return loft("fl", [(0, 1.36, 2)] + fillet(0, 1.42, 0.09, 1.52, 1, 2, 2) + [(0.2, 1.52, 2)] + fillet(0.2, 1.52, 0.29, 1.42, 0, 2, 2) + [(0.29, 0.42, 2), (0.2, 0.36, 2), (0.1, 0.36, 2)], black)
def tube(name, pts, rad, m, radii=None):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = rad; c.bevel_resolution = 1 if len(pts) > 2000 else 3; c.use_fill_caps = True
    sp = c.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for k, (q, v) in enumerate(zip(sp.points, pts)): q.co = (*v, 1); q.radius = radii[k] if radii else 1
    o = bpy.data.objects.new(name, c); S.collection.objects.link(o); c.materials.append(m); return o
def windings(layers, turns=84, rad=0.0215, per=40):
    P = []
    for layer in range(layers):
        for i in range(turns * per):
            a = i / per * 2 * math.pi; u = i / (turns * per); z = 0.34 + 3.52 * (u if layer % 2 == 0 else 1 - u)
            wob = 0.006 * math.sin(a * 7.13 + layer) + 0.010 * math.sin(a * 0.37 + layer * 2); R = 1.165 + layer * 0.034
            P.append(((R + wob) * math.cos(a), (R + wob) * math.sin(a), z + 0.010 * math.sin(a * 0.71 + layer)))
    return tube("wound", P, rad, cotton)
def make_needle():
    n = loft("needle", [(-0.32, 0.02, 2), (-0.30, 0.045, 2), (-0.2, 0.062, 2), (0.3, 0.060, 2), (1.0, 0.054, 2), (2.4, 0.042, 2), (3.0, 0.022, 2), (3.3, 0.003, 2)], steel, 32)
    bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=1); cut = bpy.context.object; cut.scale = (0.024, 0.13, 0.5); cut.rotation_euler = (math.pi / 2, 0, 0); cut.hide_render = True
    bo = n.modifiers.new("eye", "BOOLEAN"); bo.object = cut; bo.operation = "DIFFERENCE"; cut.parent = n; return n
def smoothline(ctrl, k=24):
    ctrl = [Vector(v) for v in ctrl]; res = []
    for i in range(1, len(ctrl) - 2):
        p0, p1, p2, p3 = ctrl[i - 1:i + 3]
        for j in range(k):
            t = j / k; res.append(tuple(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    return res
def aim(loc, look): cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def lerp(a, b, t): return a + (b - a) * t
SLIM = 0.74   # the spool is slim, because it stands in for the letter i
def button():
    """A red sewing button facing the page: the dot on the i."""
    o = loft("button", [(-0.09, 0.02, 2), (-0.09, 0.40, 2)] + fillet(-0.09, 0.46, 0.0, 0.58, 1, 2, 2) + fillet(0.0, 0.58, 0.09, 0.50, 0, 2, 2) + [(0.09, 0.46, 2), (0.045, 0.40, 2), (0.03, 0.30, 2), (0.03, 0.02, 2)], wet, 96)
    for x, y in ((0.12, 0.12), (-0.12, 0.12), (0.12, -0.12), (-0.12, -0.12)):
        h = loft("hole", [(0.0, 0.058, 2), (0.034, 0.058, 2)], stemm, 24); h.location = (x, y, 0); h.parent = o
    return o

if mode == "hero" and last >= OPEN:
    # Every ring of the bottle has a matching ring on the spool, so one solid flows into the other.
    def rings_of(o, seg=160):
        co = [v.co.copy() for v in o.data.vertices]; return co, len(co) // seg
    def morph(o, z0, z1, rad, seg=160):
        co, n = rings_of(o); target = []
        for k in range(n):
            z = lerp(z0, z1, k / (n - 1))
            for i in range(seg): a = 2 * math.pi * i / seg; target.append(Vector((rad * math.cos(a), rad * math.sin(a), z)))
        def go(t):
            o.data.vertices.foreach_set("co", [c for a, b in zip(co, target) for c in a.lerp(b, t)]); o.data.update()
        return go
    paint_to, glass_to = morph(paint, 0.27, 3.93, 1.135 * SLIM), morph(body, 0.22, 3.95, 1.150 * SLIM)
    low, high_ = flange(), flange(); wound = windings(2); wound.data.bevel_factor_mapping_end = "RESOLUTION"
    for o in (low, high_, wound): o.parent = bottle
    wound.scale = (SLIM, SLIM, 1); dot = button(); DOT = (dot, *dot.children)
    needle = make_needle(); needle.rotation_euler = Vector((0.05, 0.10, 1)).to_track_quat("Z", "Y").to_euler()
    strand = None; TH = math.radians(-33)
    def becoming(u):
        global strand
        pose(1.0)
        bottle.rotation_euler = (0, 0, math.radians(1440) * ease(0.04, 0.80, u))
        m = ease(0.14, 0.40, u); paint_to(m); glass_to(m); show((body, thread), m < 0.999); show(PRINT, u < 0.24)
        label.location.y = lerp(-1.476, -1.06, ease(0.12, 0.27, u)); thread.scale = (lerp(1, 0.55, m),) * 2 + (1,); collar.scale = (lerp(1, 0.6, m),) * 2 + (1,); collar.location.z = -0.35 * m
        f = ease(0.18, 0.42, u); show((low, high_), f > 0.01)
        low.scale = (lerp(0.2, SLIM, f),) * 2 + (1,); high_.scale = (lerp(0.3, SLIM, f),) * 2 + (1,); high_.location.z = lerp(3.45, 3.91, ease(0.18, 0.32, u))
        w = max(0.0, min(1.0, (u - 0.34) / 0.38)); w = w * w * (3 - 2 * w); show((wound,), w > 0); wound.data.bevel_factor_end = max(w, 0.0005)
        front = 0.34 + 3.52 * (1 - abs(1 - 2 * w))
        # the cap drifts to the right, then leaves upwards with the strand still on the brush
        c, up = ease(0.10, 0.34, u), ease(0.56, 0.76, u)
        cap.rotation_euler.y = math.radians(24) * ease(0.06, 0.32, u)
        cap.location = (lerp(lerp(0, 3.3, c), 1.6, ease(0.44, 0.62, u)), lerp(0, -1.8, c), 7.36 + 0.6 * c + 11 * up)
        near = ease(0.38, 0.80, u); aim((0, lerp(-35.0, -40.0, near), lerp(7.3, 6.0, near)), (0, 0, lerp(5.65, 1.1, near)))
        bpy.context.view_layer.update()
        # the button drops in last and settles with one small bounce
        d = max(0.0, min(1.0, (u - 0.78) / 0.16)); fall_ = (d / 0.7) ** 2 if d < 0.7 else 1 - 0.05 * math.sin((d - 0.7) / 0.3 * math.pi)
        show(DOT, u > 0.78); dot.location = (0, 0, lerp(16, 5.15, fall_)); dot.rotation_euler = (math.pi / 2 - 0.08, math.radians(200) * (1 - d) ** 2, 0)
        led = u > 0.74; show((needle,), led); show(CAP, not led)
        needle.location = (1.72, -1.2, lerp(20, 1.3, 1 - (1 - max(0, min(1, (u - 0.70) / 0.26))) ** 3))
        B = needle.location.copy() if led else cap.matrix_world @ Vector((0, 0, -3.27 * LONG))
        out_ = ease(0.16, 0.34, u); rr = lerp(0.0, 1.21 * SLIM, out_) + 0.9 * math.sin(math.pi * out_)
        A = Vector((rr * math.cos(TH), rr * math.sin(TH), lerp(3.7, front, out_)))
        fall = ease(0.0, 0.10, u); A = B.lerp(A, fall)
        slack = ease(0.86, 1.0, u); L = (B - A).length
        c1 = A.lerp(B, 0.33) + Vector((0.55, -0.5, 0)) * slack; c2 = A.lerp(B, 0.66) + Vector((0.5, -0.2, 0)) * slack
        c1.z = lerp(c1.z, 0.12, slack); c2.z = lerp(c2.z, 0.10, slack)
        pts = [A * (1 - t) ** 3 + c1 * 3 * t * (1 - t) ** 2 + c2 * 3 * t * t * (1 - t) + B * t ** 3 for t in [k / 60 for k in range(61)]]
        if strand: bpy.data.objects.remove(strand)
        wetness = 1 - ease(0.10, 0.36, u)   # a string of lacquer first, thin even thread after
        strand = tube("strand", [tuple(q) for q in pts], 0.0235, wet if u < 0.24 else cotton, [1 + wetness * 1.6 * (k / 60) ** 5 for k in range(61)])
        strand.hide_render = u <= 0
elif mode != "hero":
    S.render.resolution_y = width; group = bpy.data.objects.new("group", None); S.collection.objects.link(group); camd.lens = 85
    swing = 70
    if mode == "nails":
        pose(0); bottle.rotation_euler = cap.rotation_euler = (0, 0, 0); bottle.parent = cap.parent = group; view = ((0, -24, 6.2), (0, 0, 3.55))
    else: show(BOTTLE + CAP, False)
    if mode == "clothes":
        a, b = flange(), flange(); b.location.z = 3.91
        tail = tube("tail", smoothline([(0.45, 0.45, 0.66), (0.83, -0.46, 0.62), (0.83, -0.46, 0.62), (1.55, -0.95, 0.50), (1.95, -1.35, 0.16), (2.35, -1.75, 0.03), (2.75, -1.55, 0.03), (2.9, -1.0, 0.03), (2.5, -0.75, 0.03), (2.2, -1.2, 0.03), (2.45, -1.9, 0.03), (3.0, -2.2, 0.05), (3.42, -2.08, 0.085), (3.62, -2.0, 0.03)]), 0.0215, cotton)
        n = make_needle(); n.location = (3.42, -2.08, 0.06); n.rotation_euler = Vector((-0.93, -0.37, 0)).to_track_quat("Z", "Y").to_euler()
        core = loft("core", [(0.2, 1.14, 2), (4.0, 1.14, 2)], cotton)
        reel = windings(3)
        for o in (a, b, core, reel): o.scale = (SLIM, SLIM, 1)
        for o in (a, b, core, reel, tail, n): o.parent = group
        view = ((0, -21, 7.4), (0.3, 0, 1.75)); swing = 34
    if mode == "needle":   # lying flat and pointing right, with no floor: the page moves and turns it
        for o in S.objects:
            if o.is_shadow_catcher: o.hide_render = True
        S.render.resolution_x, S.render.resolution_y = width, width // 8
        n = make_needle(); n.location = (-1.49, 0, 3); n.rotation_euler = (0, math.pi / 2, 0); n.scale = (1.35, 1.35, 1)
        camd.type = "ORTHO"; camd.ortho_scale = 3.75; view = ((0, -20, 5), (0, 0, 3)); swing = 0
    if mode == "skin":
        cream = mat("cream", Base_Color=(0.80, 0.70, 0.62, 1), Roughness=0.32, Subsurface_Weight=0.5, Subsurface_Scale=0.25, Coat_Weight=0.25, Coat_Roughness=0.2)
        jar = loft("jar", [(0, 1.75, 2)] + fillet(0, 1.80, 0.2, 2.0, 1, 2, 2) + [(1.2, 2.0, 2)] + fillet(1.5, 2.0, 1.72, 1.78, 0, 2, 2) + [(2.02, 1.74, 2)] + fillet(2.02, 1.74, 2.08, 1.66, 0, 2, 2), glass)
        fill = loft("fill", [(0.42, 1.2, 2)] + fillet(0.42, 1.25, 0.72, 1.55, 1, 2, 2) + [(1.4, 1.56, 2), (2.05, 1.56, 2)], cream)
        # a swirl of cream, the way a spatula leaves it
        bm = bmesh.new(); prev = None; NR, NA = 90, 240
        for i in range(NR + 1):
            q = i / NR; row = []
            for j in range(NA):
                a = 2 * math.pi * j / NA; ph = a - 9.5 * q ** 0.8
                h = 0.95 * (1 - q) ** 2.1 + 0.34 * (0.5 + 0.5 * math.cos(ph)) ** 1.6 * (1 - q ** 5) * min(1, q * 5)
                row.append(bm.verts.new((1.57 * q * math.cos(a) + 0.25 * (1 - q) ** 4, 1.57 * q * math.sin(a), 2.04 + h)) if i or not row else row[0])
            if prev:
                for j in range(NA):
                    vs = [prev[j], row[j], row[(j + 1) % NA], prev[(j + 1) % NA]]; vs = [v for k, v in enumerate(vs) if v not in vs[:k]]
                    bm.faces.new(vs)
            prev = row
        swirl = mesh("swirl", bm, cream)
        lid = loft("lid", [(0, 1.6, 2), (0, 1.80, 2)] + fillet(0, 1.86, 0.06, 1.92, 1, 2, 2) + [(0.72, 1.92, 2)] + fillet(0.72, 1.92, 0.84, 1.80, 0, 2, 2), black)
        lid.rotation_euler = (math.radians(-68), 0, math.radians(24)); lid.location = (1.75, 2.05, 1.80)
        for o in (jar, fill, swirl, lid): o.parent = group
        view = ((0, -22, 9.4), (0.35, 0, 1.5)); swing = 40
    if mode == "hair":
        def slab(cx, cz, w, h, d, bev):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, 0, cz)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, scale=True)
            b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 5; o.data.materials.append(black)
            for f in o.data.polygons: f.use_smooth = True
            return o
        comb = bpy.data.objects.new("comb", None); S.collection.objects.link(comb); parts = [slab(0, 0.55, 6.6, 0.85, 0.30, 0.14), slab(-3.18, -0.42, 0.24, 1.5, 0.26, 0.09), slab(3.18, -0.42, 0.24, 1.5, 0.26, 0.09)]
        x = -2.98
        while x < 2.98:
            wide = x < 0; w = 0.092 if wide else 0.052; t = loft("tooth", [(-1.13, 0.012, 2), (-1.08, w * 0.42, 2), (-0.6, w * 0.8, 2), (0.3, w, 2)], black, 16); t.location.x = x + w; t.scale.y = 1.35; parts.append(t); x += w * 2 + (0.105 if wide else 0.062)
        tx = words("SILKE", 0.42, "Bodoni 72.ttc", ink, 1.12); tx.location = (0, -0.153, 0.56); parts.append(tx)
        for o in parts: o.parent = comb
        comb.parent = group; comb.rotation_euler = (math.radians(-14), math.radians(-24), 0); comb.location = (0, 0, 2.75)
        view = ((0, -24, 5.0), (0, 0, 2.2)); swing = 60
    aim(*view)
for f in frames:
    if mode == "hero" and f < OPEN:
        pose(f / (OPEN - 1))
        if last >= OPEN: show((low, high_, wound, needle, *DOT), False)
    elif mode == "hero": becoming((f - OPEN + 1) / MORPH)
    else: group.rotation_euler = (0, 0, math.radians(swing) * (f / (CARD - 1) - 0.5))
    if track is not None:   # foot (x, y) and height, as shares of the picture
        from bpy_extras.object_utils import world_to_camera_view as seen
        bpy.context.view_layer.update()
        def stand(o, top): a, b = (seen(S, cam, o.matrix_world @ Vector((0, 0, z))) for z in (0, top)); return [round(v, 4) for v in (a.x, 1 - a.y, b.y - a.y)]
        track[f] = {"cap": stand(cap, CAPH), "spool": stand(bottle, 4.2)}; continue
    S.render.filepath = f"{out}/{f:03d}.png"; bpy.ops.render.render(write_still=True)
if track is not None:
    # the cap is a letter until it swings away; the spool takes over from there
    with open(f"{out}/story-track.json", "w") as fh: json.dump({k: [track[f][k] for f in frames] for k in ("cap", "spool")}, fh)
