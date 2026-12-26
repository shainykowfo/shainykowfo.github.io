"""Quarter Turn: a bicycle wheel built, lit and shot in code.
blender -b -P scene.py -- --shot 4 [--still 0.5] [--samples 128] [--scale 100] [--frames a-b]
Units: 1 = 100 mm. The wheel axle runs along Y. Colours come from brand/quarter-turn.json."""
import bpy, json, math, os, sys, random, time
from mathutils import Vector, Matrix, Quaternion
A = sys.argv[sys.argv.index("--") + 1:]
opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d
HERE = os.path.dirname(os.path.abspath(__file__)); SHOT = int(opt("--shot", 5)); FPS = 24
brand = json.load(open(os.path.join(HERE, "brand/quarter-turn.json"), encoding="utf8"))
lin = lambda h, k=1.0: tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
COL = {k: lin(v) for k, v in brand["colors"].items()}
pi, rad = math.pi, math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
import ctypes; k32 = ctypes.windll.kernel32; k32.GetCurrentProcess.restype = ctypes.c_void_p; k32.SetPriorityClass(ctypes.c_void_p(k32.GetCurrentProcess()), 0x4000)   # below normal, keep the PC usable
sc = bpy.context.scene; bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
random.seed(4)

# ---------- materials ----------
def mat(name, color, metal=0, rough=.4, scratch=0, micro=0, aniso=0, coat=0, grime=0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED"); I = b.inputs
    I["Base Color"].default_value = color; I["Metallic"].default_value = metal; I["Roughness"].default_value = rough
    if coat: I["Coat Weight"].default_value = coat; I["Coat Roughness"].default_value = .06
    if aniso: I["Anisotropic"].default_value = aniso
    tc = N.new("ShaderNodeTexCoord"); obj = tc.outputs["Object"]
    def noise(scale, detail=6, stretch=None):
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail
        if stretch:
            mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; L.new(obj, mp.inputs["Vector"]); L.new(mp.outputs[0], n.inputs["Vector"])
        else: L.new(obj, n.inputs["Vector"])
        return n.outputs[0]
    def rng(src, a, b_, c, d):
        r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = a, b_, c, d; L.new(src, r.inputs[0]); return r.outputs[0]
    if grime: # uneven polish, so highlights break up like on a used part
        L.new(rng(noise(3.2), .35, .7, max(.03, rough - grime), rough + grime), I["Roughness"])
    last = None
    def bump(h, strength, dist):
        nonlocal last
        n = N.new("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist; L.new(h, n.inputs["Height"])
        if last: L.new(last, n.inputs["Normal"])
        last = n.outputs[0]
    if micro: bump(noise(140, 4), micro * .5, .0012)
    if scratch:
        for st in ((60, 2, 2), (2, 3, 70)): bump(rng(noise(5, 3, st), .62, .70, 0, 1), scratch * .5, .0006)
    if last: L.new(last, I["Normal"])
    if emit: I["Emission Color"].default_value = color; I["Emission Strength"].default_value = emit
    m["bsdf"] = b.name; return m
def uvwave(m, scale, strength, dist, axis=1, rings=False):
    """Fine machined lines or tread blocks along the lathe UV."""
    nt = m.node_tree; N, L = nt.nodes, nt.links; b = N[m["bsdf"]]; uv = N.new("ShaderNodeUVMap"); w = N.new("ShaderNodeTexWave"); mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale; w.inputs["Scale"].default_value = 1; w.wave_profile = "SIN"; w.bands_direction = "XYZ"[axis]
    L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], w.inputs[0]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = dist
    L.new(w.outputs["Fac"] if "Fac" in w.outputs else w.outputs[1], bp.inputs["Height"]); old = b.inputs["Normal"].links
    if old: L.new(old[0].from_socket, bp.inputs["Normal"])
    L.new(bp.outputs[0], b.inputs["Normal"])
M = dict(
    rim=mat("rim", (.10, .105, .115, 1), 1, .30, .25, .05, 0, 0, .08), track=mat("track", (.78, .79, .81, 1), 1, .24, .15, 0, .5, 0, .06),
    alu=mat("alu", (.80, .81, .83, 1), 1, .17, .30, .04, 0, 0, .07), steel=mat("steel", (.70, .71, .73, 1), 1, .16, .20, .03, 0, 0, .06),
    brass=mat("brass", (.80, .50, .17, 1), 1, .22, .45, .08, 0, 0, .08), dark=mat("dark", (.03, .032, .036, 1), 1, .35, .3, .06, 0, 0, .08),
    rubber=mat("rubber", (.012, .012, .013, 1), 0, .62, 0, 1.4, 0, 0, .12), tan=mat("tan", tuple(c * .62 for c in COL["tan"][:3]) + (1,), 0, .58, 0, 1.2, 0, 0, .10),
    key=mat("key", COL["yellow"], 0, .30, .10, .10, 0, .7, .05), red=mat("red", COL["red"], .55, .26, .1, .05, 0, .5, .04))
uvwave(M["track"], (0, 420, 1), .22, .0015); uvwave(M["tan"], (900, 0, 1), .25, .002, 0); uvwave(M["alu"], (0, 160, 1), .06, .001)

# ---------- geometry ----------
wheel = bpy.data.objects.new("wheel", None); sc.collection.objects.link(wheel)
def obj(name, verts, faces, m, parent=wheel, uvs=None, bevel=0, smooth=35):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if uvs:
        l = me.uv_layers.new(name="UVMap").data
        for p in me.polygons:
            for k, li in enumerate(p.loop_indices): l[li].uv = uvs[p.index][k]
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=rad(smooth)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); o.parent = parent
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = rad(30); b.harden_normals = False
    return o
def lathe(name, prof, m, n=360, bevel=0, closed=False, **k):
    """Turn a profile [(radius, y)] around the axle."""
    P = len(prof); V = [(r * math.cos(2 * pi * i / n), y, r * math.sin(2 * pi * i / n)) for i in range(n) for r, y in prof]; F = []; U = []
    d = [0]
    for a, b in zip(prof, prof[1:] + prof[:1]): d.append(d[-1] + math.dist(a, b))
    for i in range(n):
        for j in range(P if closed else P - 1):
            q = (j + 1) % P; i2 = (i + 1) % n; F.append((i * P + j, i * P + q, i2 * P + q, i2 * P + j)); U.append(((i / n, d[j]), (i / n, d[j + 1]), ((i + 1) / n, d[j + 1]), ((i + 1) / n, d[j])))
    return obj(name, V, F, m, uvs=U, bevel=bevel, **k)
def rnd(prof, r=.006, s=4):
    """Round the corners of a closed or open profile."""
    out = []
    for i, p in enumerate(prof):
        if i in (0, len(prof) - 1): out.append(p); continue
        a, b, c = Vector(prof[i - 1]), Vector(p), Vector(prof[i + 1]); q = min(r, (a - b).length * .45, (c - b).length * .45); s0, s1 = b + (a - b).normalized() * q, b + (c - b).normalized() * q
        for t in range(s + 1): u = t / s; out.append(tuple(s0 * (1 - u) ** 2 + b * 2 * u * (1 - u) + s1 * u * u))
    return out
# rim: dark anodised box section with machined brake tracks
lathe("rim", rnd([(3.02, .118), (2.93, .104), (2.86, .055), (2.845, 0), (2.86, -.055), (2.93, -.104), (3.02, -.118)], .02, 6), M["rim"], 512)
for s in (1, -1): lathe("track", rnd([(3.015, .117 * s), (3.022, .121 * s), (3.125, .121 * s), (3.135, .112 * s), (3.135, .08 * s)], .004), M["track"], 512)
# tyre: black tread with cut blocks, tan sidewalls
TR, TW = 3.262, .150
ring = lambda a0, a1, k, w=1.0: [(TR + TW * w * math.cos(a0 + (a1 - a0) * i / k), TW * w * 1.03 * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]
for s in (1, -1): lathe("wall", ring(s * 1.02, s * 2.62, 26), M["tan"], 512)
n, P = 1440, 45; V, F = [], []
for i in range(n):
    a = 2 * pi * i / n
    for j in range(P):
        v = -1.12 + 2.24 * j / (P - 1); av = abs(v); u = (i / 6 + (3.2 * av)) % 1.0; cut = 0
        if .30 < av < 1.0: cut = max(0, 1 - abs(u - .5) / .16)          # chevrons
        if abs(av - .24) < .035: cut = 1                                # two long grooves
        edge = max(0, (av - 1.02) / .1); r = TW * (1.045 - .032 * min(1, cut * 1.6) - .04 * edge)
        rr = TR + r * math.cos(v); V.append((rr * math.cos(a), r * 1.03 * math.sin(v), rr * math.sin(a)))
for i in range(n):
    for j in range(P - 1): i2 = (i + 1) % n; F.append((i * P + j, i * P + j + 1, i2 * P + j + 1, i2 * P + j))
obj("tread", V, F, M["rubber"], smooth=50)
# hub
FR, FY, HR = .275, .285, .222
lathe("hub", rnd([(.05, -.42), (.13, -.42), (.13, -.345), (.165, -.335), (.165, -.31), (FR, -FY - .018), (FR, -FY + .018), (.17, -.235), (.105, -.17), (.088, 0), (.105, .17), (.17, .235), (FR, FY - .018), (FR, FY + .018), (.165, .31), (.165, .335), (.13, .345), (.13, .42), (.05, .42)], .009), M["alu"], 256)
lathe("axle", rnd([(0, -.62), (.046, -.62), (.05, -.61), (.05, .61), (.046, .62), (0, .62)], .004), M["steel"], 64)
for s in (1, -1):
    lathe("seal", rnd([(.055, .421 * s), (.118, .421 * s), (.118, .428 * s), (.055, .428 * s)], .003), M["rubber"], 96)
    lathe("nut", rnd([(.05, .44 * s), (.098, .44 * s), (.098, .505 * s), (.05, .505 * s)], .006), M["dark"], 6, smooth=20)
# spokes, three-cross lacing
def tube(name, pts, r, m, parent=wheel, res=8):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; s = cu.splines.new("POLY"); s.points.add(len(pts) - 1)
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    s.use_smooth = True; o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); cu.materials.append(m); o.parent = parent; return o
def at(r, a, y): return Vector((r * math.cos(a), y, r * math.sin(a)))
def axis_obj(name, prof, sides, m, parent, bevel=.0016, sq=None, smooth=35):
    """Solid along +Z from a radius profile; sq marks rings that are square."""
    V, F = [], []; n = sides
    for k, (r, z) in enumerate(prof):
        for i in range(n):
            a = 2 * pi * i / n + pi / 4; q = r / max(abs(math.cos(a - pi / 4 + pi / 4 - pi / 4)), abs(math.sin(a - pi / 4 + pi / 4 - pi / 4))) if sq and sq[k] else r; q = min(q, r * 1.30)
            V.append((q * math.cos(a - pi / 4), q * math.sin(a - pi / 4), z))
    for k in range(len(prof) - 1):
        for i in range(n): j = (i + 1) % n; F.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    F.append(tuple(reversed(range(n)))); F.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
    return obj(name, V, F, m, parent, bevel=0, smooth=smooth)
SP = []; HERO = 24                                   # hero spoke stands at the bottom of the wheel
for i in range(32):
    ra = i * pi / 16; side = 1 if i % 2 == 0 else -1; lead = (i // 2) % 2 == 0; ha = ra - rad(67.5) * (1 if lead else -1); out = .022 if lead else -.022
    h = at(HR, ha, side * FY); base = at(HR, ha, side * (FY + out)); rimp = at(2.862, ra, side * .012); d = (rimp - base).normalized(); red = i == HERO
    bend = [h - Vector((0, side * out * 1.5, 0)), h, base * .55 + h * .45, base + d * .012, base + d * .05]
    e = bpy.data.objects.new(f"sp{i}", None); sc.collection.objects.link(e); e.parent = wheel; e.matrix_local = Matrix.Translation(rimp) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    L_ = (rimp - base).length; segs = 48 if red else 2
    tube(f"bend{i}", bend + [base + d * .3], .0102, M["steel"]); s = tube(f"spoke{i}", [(0, 0, -(L_ - .28) + (L_ - .32) * k / segs) for k in range(segs + 1)], .0102, M["steel"], e)
    hd = axis_obj(f"head{i}", [(.004, 0), (.016, .002), (.0205, .008), (.018, .015), (.010, .019)], 24, M["steel"], wheel); hd.matrix_local = Matrix.Translation(h - Vector((0, side * out * 1.2, 0))) @ Vector((0, -side * (1 if lead else -1), 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    # nipple: round collar, square flats for the key, flange that sits in the rim
    ni = axis_obj(f"nip{i}", [(.0115, -.128), (.0172, -.1275), (.0186, -.1255), (.0186, -.112), (.0165, -.110), (.0165, -.045), (.0198, -.040), (.0215, -.034), (.0215, 0), (.0215, .03)], 96, M["red"] if red else M["brass"], e, sq=[0, 0, 0, 0, 1, 1, 0, 0, 0, 0], smooth=28)
    if red: # rolled thread where the spoke enters the nipple
        tube("thread", [(.0092 * math.cos(t * .5), .0092 * math.sin(t * .5), -.215 + t * .00036) for t in range(260)], .0014, M["steel"], e, 3)
    ey = axis_obj(f"eye{i}", [(.024, -.013), (.031, -.0155), (.0385, -.012), (.041, -.004), (.041, .02)], 48, M["alu"], e)
    SP.append((e, s, ni, rimp.copy(), d.copy()))
tube("valve", [at(2.86, rad(5.6 + 84.4 - 11.25 * 4), 0), at(2.46, rad(5.6 + 84.4 - 11.25 * 4), 0)], .026, M["dark"])
# spoke key: a coated ring with a steel jaw, turns with the nipple
key = bpy.data.objects.new("key", None); sc.collection.objects.link(key); key.parent = SP[HERO][0]
def slab(name, pts, z0, z1, m, bevel, parent=key):
    k = len(pts); V = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]; F = [tuple(reversed(range(k))), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    return obj(name, V, F, m, parent, bevel=bevel)
g = .0178; w = .066
slab("jaw", [(-g, .075), (-w, .070), (-w, -.05), (-.045, -.095), (.045, -.095), (w, -.05), (w, .070), (g, .075), (g, -g), (-g, -g)], -.107, -.052, M["steel"], .007)
hand = []                                               # smooth ring outline (superellipse), 120 points
for i in range(120):
    a_ = 2 * pi * i / 120; cx, sy = math.cos(a_), math.sin(a_); hand.append((.172 * math.copysign(abs(cx) ** .85, cx), -.325 + .245 * math.copysign(abs(sy) ** .85, sy)))
o = slab("handle", hand, -.118, -.041, M["key"], .024); o.modifiers["b"].segments = 6
hole = [(.085 * math.cos(2 * pi * i / 64), -.37 + .085 * math.sin(2 * pi * i / 64)) for i in range(64)]; c = slab("cut", hole, -.3, .3, M["key"], 0); c.hide_render = True
bo = o.modifiers.new("hole", "BOOLEAN"); bo.operation = "DIFFERENCE"; bo.object = c; bo.solver = "EXACT"; o.modifiers.move(1, 0)
key.hide_render = False
def show_key(v):
    for o in key.children:
        if o.name != "cut": o.hide_render = not v

# ---------- light and camera ----------
def area(name, loc, look, sx, sy, power, color=(1, 1, 1), vis=False):
    l = bpy.data.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = sx, sy; l.energy = power; l.color = color; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y"); o.visible_camera = vis; return o
w_ = bpy.data.worlds.new("w"); sc.world = w_; w_.use_nodes = True; bg = next(n for n in w_.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.55, .62, .75, 1); bg.inputs[1].default_value = .012
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_mode = "QUATERNION"; cam.data.dof.use_dof = True; cam.data.sensor_width = 36; cam.data.clip_start = .005; cam.data.dof.aperture_blades = 9
def backdrop(color, y=5, strength=1.0):
    m = mat("wall", color, 0, .9); o = obj("backdrop", [(-40, y, -30), (40, y, -30), (40, y, 30), (-40, y, 30)], [(0, 1, 2, 3)], m, None); return o
ease = lambda t: (lambda x: x * x * x * (x * (x * 6 - 15) + 10))(min(1, max(0, t)))
mix = lambda a, b, t: Vector(a).lerp(Vector(b), t)
def shoot(pos, look, lens, fstop, focus=None, roll=0):
    cam.location = pos; q = (Vector(look) - Vector(pos)).to_track_quat("-Z", "Y"); cam.rotation_quaternion = q @ Quaternion((0, 0, 1), roll)
    cam.data.lens = lens; cam.data.dof.aperture_fstop = fstop; f = Vector(focus if focus is not None else look); cam.data.dof.focus_distance = max(.01, (f - Vector(pos)).dot((Vector(look) - Vector(pos)).normalized()))
nip, axis = SP[HERO][3], SP[HERO][4]   # axis points at the rim
def pluck(amp, t):
    """Standing wave on the hero spoke."""
    p = SP[HERO][1].data.splines[0].points; k = len(p) - 1; a = amp * math.sin(t * 2 * pi * 9.3)
    for i, q in enumerate(p): q.co.x = a * math.sin(pi * i / k)
sys.path.insert(0, HERE); from shots import SHOTS, EXPOSURE
DUR, FN = SHOTS[SHOT]; ctx = globals(); step = FN(ctx)
sc.render.fps = FPS; N_ = round(DUR * FPS); sc.frame_start, sc.frame_end = 1, N_
key.rotation_mode = "XYZ"; SP[HERO][2].rotation_mode = "XYZ"; still = opt("--still")
def pose(f): step((f - 1) / FPS, (f - 1) / max(1, N_ - 1))
def bake(o, f, *paths):
    for p in paths: o.keyframe_insert(p, frame=f)
rng_ = [1 + float(still) * (N_ - 1)] if still else range(0, N_ + 2)
for f in rng_:
    fs = [f - 1, f, f + 1] if still else [f]
    for q in fs:
        pose(q); g_ = round(q) if not still else round(f) + round(q - f)
        bake(cam, g_, "location", "rotation_quaternion"); bake(cam.data, g_, "lens"); bake(cam.data.dof, g_, "focus_distance", "aperture_fstop"); bake(wheel, g_, "rotation_euler"); bake(key, g_, "rotation_euler", "location"); bake(SP[HERO][2], g_, "rotation_euler")
        for o in sc.objects:
            if o.type == "LIGHT": bake(o, g_, "location", "rotation_quaternion"); bake(o.data, g_, "energy")
        if "PLUCK" in ctx:
            for pt in SP[HERO][1].data.splines[0].points: pt.keyframe_insert("co", frame=g_)

# ---------- render ----------
r = sc.render; r.engine = "CYCLES"; r.resolution_x, r.resolution_y = map(int, opt("--size", "1920x1080").split("x")); r.resolution_percentage = int(opt("--scale", 100)); cy = sc.cycles; cy.samples = int(opt("--samples", 128)); cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(opt("--noise", .02))
cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_use_gpu = True; cy.max_bounces = 8; cy.sample_clamp_indirect = 6; cy.blur_glossy = .3; r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = .25 if SHOT == 5 else .5
sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.exposure = EXPOSURE.get(SHOT, 0); r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
cp = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA"):
    try: cp.compute_device_type = kind; cp.get_devices(); break
    except Exception: pass
for d in cp.devices: d.use = d.type != "CPU"
cy.device = "GPU"; print("devices", [(d.name, d.type) for d in cp.devices if d.use])
if "--save" in A: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, f"out/shot{SHOT}.blend"))
if still:
    sc.frame_set(round(rng_[0])); r.filepath = os.path.join(HERE, f"out/look/{opt('--tag', '')}s{SHOT}.png"); t = time.time(); bpy.ops.render.render(write_still=True); print(f"STILL s{SHOT} {time.time() - t:.1f}s")
else:
    DIR = opt("--out", "f"); a, b = map(int, (opt("--frames") or f"1-{N_}").split("-")); os.makedirs(os.path.join(HERE, f"out/{DIR}/{SHOT}"), exist_ok=True)
    for f in range(a, b + 1):
        p = os.path.join(HERE, f"out/{DIR}/{SHOT}/{f:04}.png")
        if os.path.exists(p): continue
        t = time.time(); sc.frame_set(f); r.filepath = p; bpy.ops.render.render(write_still=True); print(f"FRAME s{SHOT} {f}/{N_} {time.time() - t:.1f}s", flush=True)
