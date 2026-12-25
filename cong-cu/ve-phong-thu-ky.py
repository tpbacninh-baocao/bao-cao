# -*- coding: utf-8 -*-
"""Dựng ảnh mô hình phòng Thư ký bằng Blender (chỉ chạy khi muốn đổi hình; app dùng ảnh đã dựng sẵn).
  python3.13 -m venv v && v/bin/pip install bpy
  v/bin/python cong-cu/ve-phong-thu-ky.py rong 1880 40 <thư mục tạm>     bản máy tính (2 màn hình tường để trống)
  v/bin/python cong-cu/ve-phong-thu-ky.py hep 960 40 <thư mục tạm>       bản dọc cho điện thoại
  python3 cong-cu/ve-phong-thu-ky.py ghep <thư mục tạm>                  ra nguon/phong_thu_ky*.webp, .json (cần Pillow)"""
import sys
if sys.argv[1] == 'ghep':
    import json, pathlib
    from PIL import Image
    v = pathlib.Path(sys.argv[2]); N = pathlib.Path(__file__).resolve().parent.parent / 'nguon'
    r, h = (json.loads((v/f'{k}.json').read_text()) for k in ('rong', 'hep'))
    lay = lambda t: {k.replace('.dau', ''): x for k, x in t.items() if k.endswith('.dau') or k == 'nhan'}
    def man(k):
        t = r['td']; a, b, c = t[k+'.tl'], t[k+'.tr'], t[k+'.bl']; return [a[0], a[1], round(b[0]-a[0], 2), round(c[1]-a[1], 2)]
    o = {'cr': [r['w'], r['h']], 'ch': [h['w'], h['h']], 'man1': man('man1'), 'man2': man('man2'), 'rong': lay(r['td']), 'hep': lay(h['td'])}
    (N/'phong_thu_ky.json').write_text(json.dumps(o, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    for a, b in (('rong', 'rong'), ('hep', 'doc')):
        im = Image.open(v/f'{a}.png'); im = im if a == 'rong' else im.convert('RGB')
        im.save(N/f'phong_thu_ky_{b}.webp', quality=80, method=6, alpha_quality=90); print(b, im.size)
    sys.exit()
import bpy, bmesh, sys, math, json, random, pathlib
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

KIEU, RONG, MAU, RA = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), pathlib.Path(sys.argv[4])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
COL = sc.collection

# ---------- vật liệu ----------
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c) + (1,)
_m = {}
def vl(mau, nham=.55, phat=0, kl=0):
    k = (mau, nham, phat, kl)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(mau); b.inputs['Roughness'].default_value = nham; b.inputs['Metallic'].default_value = kl
    if phat: b.inputs['Emission Color'].default_value = hexc(mau); b.inputs['Emission Strength'].default_value = phat
    _m[k] = m; return m
def vl_go():
    m = bpy.data.materials.new('go'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(90)
    br = n.new('ShaderNodeTexBrick'); br.offset = .37; br.inputs['Color1'].default_value = hexc('#c08a5a'); br.inputs['Color2'].default_value = hexc('#a97046'); br.inputs['Mortar'].default_value = hexc('#6d4427')
    br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .006; br.inputs['Brick Width'].default_value = 2.1; br.inputs['Row Height'].default_value = .26
    ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3.2; ns.inputs['Detail'].default_value = 6; mp2 = n.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (9, .6, 1)
    mx = n.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .35
    l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], br.inputs['Vector']); l.new(tc.outputs['Object'], mp2.inputs[0]); l.new(mp2.outputs[0], ns.inputs['Vector'])
    l.new(br.outputs['Color'], mx.inputs[1]); l.new(ns.outputs['Color'], mx.inputs[2]); l.new(mx.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .42
    return m

# ---------- khối cơ bản ----------
def _obj(ten, me, m, M=None):
    o = bpy.data.objects.new(ten, me); COL.objects.link(o)
    if m: me.materials.append(m)
    if M is not None: o.matrix_world = M
    return o
def hop(c, s, m, bo=.02, M=Matrix(), xoay=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bo: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bo, min(s)*.49), segments=4, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = bo > .012
    T = M @ Matrix.Translation(c)
    if xoay is not None: T = T @ xoay
    return _obj('h', me, m, T)
def cau(c, s, m, M=Matrix(), cat=None, day=0, xoay=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=220 if cat else 40, v_segments=150 if cat else 24, radius=1)
    if cat: bmesh.ops.delete(bm, geom=[v for v in bm.verts if cat(v.co)], context='VERTS')
    bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    T = M @ Matrix.Translation(c)
    if xoay is not None: T = T @ xoay
    o = _obj('c', me, m, T)
    if day: md = o.modifiers.new('d', 'SOLIDIFY'); md.thickness = day; md.offset = 0
    return o
def tru(c, r1, r2, h, m, M=Matrix(), bo=0, xoay=None, n=40):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
    if bo: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and any(len(f.verts) > 4 for f in e.link_faces)], offset=bo, segments=4, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = len(p.vertices) <= 4
    T = M @ Matrix.Translation(c)
    if xoay is not None: T = T @ xoay
    return _obj('t', me, m, T)
def ong(ds, r, m, M=Matrix(), rs=None):
    cu = bpy.data.curves.new('o', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True; cu.resolution_u = 10
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(ds)-1)
    for i, p in enumerate(ds):
        b = s.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = (rs or [1]*len(ds))[i]
    o = bpy.data.objects.new('o', cu); COL.objects.link(o); cu.materials.append(m); o.matrix_world = M; return o
Rz = lambda d: Matrix.Rotation(math.radians(d), 4, 'Z')
Rx = lambda d: Matrix.Rotation(math.radians(d), 4, 'X')
Ry = lambda d: Matrix.Rotation(math.radians(d), 4, 'Y')

# ---------- đồ đạc ----------
TRANG, XAM, DEN = vl('#eef0f3', .38), vl('#c9ced6', .5), vl('#15181d', .42)
LA, LA2, LA3 = vl('#2f8f4e', .42), vl('#1f6e3c', .42), vl('#57a85c', .42)
def chau_cay(x, y, z, k=1, kieu=0, M=Matrix()):
    P = M @ Matrix.Translation((x, y, z)) @ Matrix.Scale(k, 4)
    tru((0, 0, .11), .085, .12, .22, vl('#3b4048', .6) if kieu != 2 else TRANG, P, .015)
    n = 9 if kieu != 1 else 12
    for i in range(n):
        g = i*360/n*1.618 + 12; nghieng = 22 + (i % 4)*15; dai = .34 + (i % 3)*.07
        L = P @ Matrix.Translation((0, 0, .2)) @ Rz(g) @ Ry(nghieng)
        ong([(0, 0, 0), (0, 0, dai*.6)], .008, LA2, L)
        cau((0, 0, dai), ((.035 if kieu == 1 else .085), .012, .19), [LA, LA2, LA3][i % 3], L, xoay=Rx(12))
def cay_to(x, y, k=1):
    P = Matrix.Translation((x, y, 0)) @ Matrix.Scale(k, 4)
    tru((0, 0, .26), .2, .27, .52, TRANG, P, .03); tru((0, 0, .5), .24, .24, .03, vl('#4a3325', .9), P)
    for i in range(15):
        g = i*137.5; ng = 12 + (i % 5)*13; dai = .75 + (i % 4)*.16; L = P @ Matrix.Translation((0, 0, .5)) @ Rz(g) @ Ry(ng)
        ong([(0, 0, 0), (0, 0, dai*.5), (.05, 0, dai*.8)], .014, LA2, L); cau((.07, 0, dai+.1), (.17, .016, .3), [LA, LA2, LA3][i % 3], L, xoay=Ry(18))
def ghe(M, mau='#1b1e24'):
    m = vl(mau, .45); kim = vl('#aab0ba', .3, 0, .8)
    hop((0, 0, .47), (.5, .5, .1), m, .045, M); hop((-.25, 0, .82), (.09, .48, .6), m, .043, M, Ry(-8)); tru((0, 0, .25), .03, .03, .38, kim, M)
    for s in (-1, 1): ong([(-.2, s*.27, .55), (-.08, s*.29, .68), (.14, s*.29, .68)], .022, m, M)
    for i in range(5):
        a = i*72; T = M @ Rz(a); ong([(0, 0, .09), (.27, 0, .06)], .02, kim, T); cau((.28, 0, .04), (.04, .04, .04), DEN, T)
def nguoi(M, ao, toc='#20242c', da='#f0c39c', nu=False, kinh=False, cavat=None, tay=((.52, .77), (.52, .77)), vest=False):
    """Ngồi, mặt hướng +X. tay: (tầm với x, cao z) của tay trái, phải."""
    A = vl(ao, .62); D = vl(da, .5); T = vl(toc, .5); Q = vl('#262d3a', .7)
    tru((0, 0, .77), .205, .15, .5, A, M, .07); cau((0, 0, .98), (.17, .215, .13), A, M); cau((0, 0, .57), (.21, .23, .12), Q, M)
    for s, t in zip((1, -1), tay):
        ong([(0, s*.19, 1.0), (.07, s*.27, .84), (t[0]-.18, s*.24, t[1]+.03), (t[0], s*.13, t[1]+.03)], .062, A, M, [1.05, 1, .92, .8]); cau((t[0]+.04, s*.12, t[1]+.03), (.06, .05, .045), D, M)
        ong([(.02, s*.1, .56), (.34, s*.11, .58), (.42, s*.11, .4), (.42, s*.11, .1)], .078, Q, M, [1.1, 1, .85, .75]); cau((.47, s*.11, .05), (.12, .06, .05), DEN, M)
    tru((0, 0, 1.08), .06, .055, .12, D, M)
    H = M @ Matrix.Translation((.02, 0, 1.33)); cau((0, 0, 0), (.225, .215, .24), D, H)
    for s in (1, -1): cau((-.01, s*.212, -.02), (.035, .025, .05), D, H); cau((.206, s*.078, .0), (.017, .02, .028), vl('#17191e', .2), H); ong([(.205, s*.045, .062), (.212, s*.08, .072), (.19, s*.115, .062)], .007, T, H)
    cau((.226, 0, -.045), (.022, .02, .022), D, H); ong([(.2, .045, -.105), (.212, 0, -.12), (.2, -.045, -.105)], .008, vl('#b4584c', .5), H)
    cau((-.012, 0, .02), (.243, .234, .254), T, H, cat=lambda v: v.z < .28 + (v.x*.62 if v.x > -.1 else v.x*1.1 - .0) - (.0 if v.x > 0 else .25), day=.012)
    if nu: cau((-.07, 0, -.06), (.2, .235, .27), T, H, cat=lambda v: v.x > .18)
    else: cau((.1, .05, .2), (.13, .16, .075), T, H)
    if nu == 2: cau((-.2, 0, .2), (.1, .1, .1), T, H)
    if kinh:
        g = vl('#22252b', .3)
        for s in (1, -1): ong([(.225+.0, s*.078+.05*math.cos(a), .05*math.sin(a)) for a in [i*math.pi/4 for i in range(9)]], .007, g, H)
        ong([(.232, .03, .005), (.236, 0, .012), (.232, -.03, .005)], .006, g, H)
    if vest: hop((.155, 0, .93), (.05, .13, .22), TRANG, .02, M, Ry(14))
    if cavat: hop((.187, 0, .89), (.02, .045, .24), vl(cavat, .5), .01, M, Ry(12))
def man_hinh(M, bieu=0):
    hop((0, 0, .3), (.03, .62, .38), DEN, .012, M); hop((.017, 0, .3), (.004, .58, .34), vl('#0e7f8d', .4, .9), .001, M); tru((-.02, 0, .08), .02, .02, .16, DEN, M); hop((-.02, 0, .008), (.18, .24, .016), DEN, .007, M)
    s = vl('#d9fbff', .4, 1.6); v = vl('#ffd166', .4, 1.5)
    if bieu: [hop((.021, -.22+i*.075, .19+h/2), (.003, .045, h), v if i == 4 else s, 0, M) for i, h in enumerate((.06, .1, .08, .14, .2))]; hop((.021, .0, .43), (.003, .4, .014), s, 0, M); hop((.021, .2, .27), (.003, .1, .1), s, 0, M)
    else: [hop((.021, .02-(.09 if i % 2 else 0), .43-i*.045), (.003, .42-(.18 if i % 2 else 0), .014), s if i != 3 else v, 0, M) for i in range(6)]
def giay(x, y, z, M, n=5, mau='#ffffff', g=0): [hop((x, y, z+.006+i*.008), (.21, .29, .007), vl(mau if i % 2 else '#f3f5f8', .7), .002, M, Rz(g+random.uniform(-4, 4))) for i in range(n)]
def ban(M, dai=2.35, sau=1.15):
    """Bàn: dài theo Y, người ngồi ở hai phía X."""
    hop((0, 0, .72), (sau, dai, .055), TRANG, .02, M)
    for s in (1, -1):
        hop((0, s*(dai/2-.27), .35), (sau-.1, .46, .68), vl('#e3e6eb', .42), .02, M)
        for i in range(3): hop(((sau-.1)/2+.006, s*(dai/2-.27), .58-i*.2), (.012, .4, .17), TRANG, .006, M); hop(((sau-.1)/2+.017, s*(dai/2-.27), .62-i*.2), (.012, .13, .014), XAM, .004, M)
        if s > 0: [hop((-.26+j*.52, dai/2-.035, .35), (.46, .012, .6), TRANG, .005, M) for j in (0, 1)]

NHAN = {}
def ghi(ten, x, y, z): NHAN[ten] = Vector((x, y, z))
def dat(M, ma, x, y, huong):
    """Vị trí + hướng một người so với cụm bàn; ghi điểm mốc để gắn nhãn."""
    T = M @ Matrix.Translation((x, y, 0)) @ Rz(huong)
    p = T.translation; NHAN[ma+'.dau'] = Vector((p.x, p.y, 1.66)); NHAN[ma+'.chan'] = Vector((p.x, p.y, 0)); NHAN[ma+'.than'] = Vector((p.x, p.y, .95)); return T
NG = {'rieng': dict(ao='#a21caf', cavat='#3b0764', vest=True, kinh=True, toc='#2a1a14'),
      'vb': dict(ao='#64748b', nu=1), 'hop': dict(ao='#0284c7'), 'cdao': dict(ao='#7c3aed', kinh=True), 'tt': dict(ao='#0e7490', nu=1, toc='#5a3420'),
      'ns': dict(ao='#16a34a', cavat='#0f3d24', vest=True), 'xa': dict(ao='#0d9488', nu=2), 'cd': dict(ao='#8b5cf6', nu=1, toc='#2a1a14'), 'hl': dict(ao='#2563eb', toc='#4b2e1e'),
      'ktn': dict(ao='#0891b2', kinh=True), 'ktc': dict(ao='#d97706', nu=1), 'no': dict(ao='#e11d48', cavat='#3b0a16', vest=True), 'dv': dict(ao='#4f46e5', nu=2, toc='#3a2318'), 'pb': dict(ao='#b45309', kinh=True, toc='#6b7280')}
MAU_TK = {k: v['ao'] for k, v in NG.items()}
def ban_don(x, y, ma, kieu=0, xoay=0):
    """Bàn một người, ngồi sau bàn, quay mặt ra phía người xem. +X cục bộ = ra ngoài, +Y = sang phải."""
    M = Matrix.Translation((x, y, 0)) @ Rz(-90+xoay); mau = vl(MAU_TK[ma], .5)
    hop((.66, 0, .72), (.80, 1.58, .055), TRANG, .02, M); hop((.99, 0, .37), (.05, 1.5, .66), vl('#e9ecf1', .42), .012, M); hop((1.018, 0, .45), (.012, 1.5, .1), mau, .004, M)
    for s_ in (1, -1): hop((.62, s_*.755, .36), (.72, .045, .68), TRANG, .01, M)
    d = 1 if kieu % 2 else -1
    if kieu % 3 == 1:                                            # màn hình rời đặt lệch một bên, quay lưng ra ngoài
        N = M @ Matrix.Translation((.72, d*.5, .745)) @ Rz(180-d*32); man_hinh(N, kieu % 2); cau((-.022, 0, .32), (.004, .035, .035), mau, N)
        hop((.5, -d*.03, .757), (.15, .42, .018), vl('#2b2f37', .5), .006, M)
        hop((.74, -d*.52, .80), (.3, .26, .1), mau, .012, M); giay(.74, -d*.52, .85, M, 4, g=4)
    else:                                                        # máy tính xách tay nắp cùng màu áo
        hop((.56, 0, .757), (.24, .38, .016), XAM, .005, M); hop((.70, 0, .86), (.014, .38, .24), mau, .006, M, Ry(14)); cau((.713, 0, .865), (.004, .03, .03), vl('#ffffff', .4), M, xoay=Ry(14))
        giay(.72, d*.5, .745, M, 7, g=6*d); (chau_cay(.78, -d*.6, .745, .62, kieu % 3, M) if kieu % 3 == 0 else tru((.68, -d*.45, .79), .038, .034, .09, mau, M, .006))
        if kieu % 3 == 2: hop((.78, -d*.62, .82), (.2, .06, .14), mau, .008, M); hop((.78, -d*.69, .815), (.2, .05, .13), XAM, .008, M)
    T = M @ Rz((kieu*37 % 17)-8); p = M.translation; NHAN[ma+'.dau'] = Vector((p.x, p.y, 1.66)); NHAN[ma+'.than'] = Vector((p.x, p.y, .95)); NHAN[ma+'.chan'] = Vector((p.x, p.y, 0))
    ghe(T @ Matrix.Translation((-.08, 0, 0)), '#aeb8c6'); nguoi(T, tay=((.46, .78), (.46, .78)), **NG[ma])
def ban_chinh(cx, cy):
    M = Matrix.Translation((cx, cy, 0)) @ Rz(-90); g = vl('#5b3a26', .35)
    hop((.72, 0, .76), (1.0, 2.5, .07), g, .025, M); hop((1.1, 0, .38), (.06, 2.34, .72), vl('#6d472f', .4), .015, M); hop((1.136, 0, .42), (.012, 1.5, .36), vl('#d9b36c', .3, 0, .5), .005, M)
    [hop((.68, s_*1.12, .37), (.8, .1, .72), g, .015, M) for s_ in (1, -1)]
    hop((.72, .62, .805), (.24, .36, .016), XAM, .005, M); hop((.86, .62, .91), (.014, .36, .23), XAM, .005, M, Ry(12)); giay(.8, -.5, .795, M, 9, g=10); giay(.8, -.86, .795, M, 5, '#dbeafe', g=-6)
    chau_cay(.8, 1.02, .795, .7, 0, M); hop((1.0, 0, .83), (.03, .56, .075), vl('#d9b36c', .3, 0, .6), .008, M)
    p = M.translation; NHAN['chinh.dau'] = Vector((p.x, p.y, 1.66)); NHAN['chinh.than'] = Vector((p.x, p.y, .95)); NHAN['chinh.chan'] = Vector((p.x, p.y, 0))
    ghe(M @ Matrix.Translation((-.08, 0, 0)), '#4a2c1c'); nguoi(M, ao='#1e3a8a', cavat='#dc2626', vest=True, tay=((.5, .8), (.5, .8)))
def tam(ds, z0, z1, m):
    """Khối đứng từ một đa giác mặt bằng."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((a, b, z0)) for a, b in ds]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z1-z0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); return _obj('p', me, m)

# ---------- bố cục: tường và hai màn hình ở chính diện, các hàng bàn quay ra phía người xem ----------
SIN = .42; E = math.asin(SIN); COS = math.cos(E)
if KIEU == 'rong':
    W, SAU, LOE, CAO = 14.4, 7.0, .5, 6.2                        # rộng, sâu, độ xòe tường bên, cao
    tam([(-W/2, 0), (W/2, 0), (W/2+LOE, -SAU), (-W/2-LOE, -SAU)], -.2, 0, vl_go()); hop((0, 0, -.4), (80, 80, .2), vl('#20242e', .75), 0)
    LO = bpy.data.materials.new('lo'); LO.use_nodes = True; _n = LO.node_tree; _h = _n.nodes.new('ShaderNodeHoldout'); _n.links.new(_h.outputs[0], _n.nodes['Material Output'].inputs[0])     # chỗ màn hình để trống (trong suốt) cho nội dung thật
    tg = vl('#b9c0cc', .8); dm = vl('#12151c', .6); op = vl('#8a5f3f', .5)
    hop((0, .12, CAO/2-.1), (W+.5, .24, CAO+.2), tg, .01); hop((0, .1, CAO+.05), (W+.56, .34, .12), dm, .02)
    for s_ in (1, -1):
        tam([(s_*W/2, .1), (s_*(W/2+.22), .1), (s_*(W/2+LOE+.22), -SAU), (s_*(W/2+LOE), -SAU)], -.2, CAO, tg); tam([(s_*(W/2-.01), .1), (s_*(W/2+.24), .1), (s_*(W/2+LOE+.24), -SAU-.02), (s_*(W/2+LOE-.01), -SAU-.02)], CAO, CAO+.1, dm)
    hop((0, -.02, .7), (W, .05, 1.36), op, .004); [hop((-W/2+.3+i*.3, -.05, .7), (.012, .012, 1.36), vl('#6b452c', .6), 0) for i in range(47)]; hop((0, -.04, 1.4), (W, .09, .05), vl('#6b452c', .5), .01)
    MZ0, MZ1, GIUA, NGOAI = 1.66, CAO-.26, .13, W/2-.22
    for k, x0, x1 in (('man1.', -NGOAI, -GIUA), ('man2.', GIUA, NGOAI)):
        c, d = (x0+x1)/2, x1-x0; hop((c, -.05, (MZ0+MZ1)/2), (d+.16, .1, MZ1-MZ0+.16), vl('#0b0d12', .3), .045); hop((c, -.105, (MZ0+MZ1)/2), (d, .01, MZ1-MZ0), LO, 0)
        for t, a, z in (('tl', x0, MZ1), ('tr', x1, MZ1), ('bl', x0, MZ0), ('br', x1, MZ0)): NHAN[k+t] = Vector((a, -.112, z))
    for a in (-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4):
        T = Matrix.Translation((a, -.55, 0)); tru((0, 0, CAO+.33), .11, .06, .2, DEN, T, .01); tru((0, 0, CAO+.23), .09, .09, .012, vl('#fff6dd', .4, 9), T)
        if abs(a) in (5.4, 1.8): L = bpy.data.lights.new('s', 'SPOT'); L.energy = 110; L.spot_size = math.radians(86); L.spot_blend = .8; L.shadow_soft_size = .15; L.color = (1, .93, .82); q = bpy.data.objects.new('s', L); COL.objects.link(q); q.location = (a, -1.0, CAO+.1)
    B, Y1, Y2 = 1.8, -1.35, -5.05
    ban_chinh(0, Y1); thu = 0
    for i, ma in enumerate(('vb', 'hop', 'cdao')): ban_don(-(1.55+B*(2.5-i)), Y1, ma, i, 4)
    for i, ma in enumerate(('rieng', 'tt', 'pb')): ban_don(1.55+B*(i+.5), Y1, ma, i+4, -4)
    for i, ma in enumerate(('ns', 'xa', 'cd', 'ktn', 'hl', 'ktc', 'no', 'dv')): ban_don((i-3.5)*1.74, Y2, ma, i+3)
    # thảm giữa hai hàng, cây ở hai bên
    hop((0, (Y1+Y2)/2-.35, .008), (9.6, 1.5, .016), vl('#24406e', .9), .006); hop((0, (Y1+Y2)/2-.35, .014), (9.3, 1.25, .016), vl('#33579a', .9), .006)
    for s_ in (1, -1): cay_to(s_*(W/2+.02), -3.5, .58); cay_to(s_*(W/2-.02), -6.3, .72)
    canh = W+2*LOE+.75; tren = (CAO+.46)*COS; duoi = -SAU*SIN-.42
else:
    B, H, CX = 1.95, 3.95, 0
    hop((0, 0, -.09), (60, 60, .18), vl_go(), 0); ban_chinh(0, 0)
    for r_, hang in enumerate((('vb', None, 'hop'), ('cdao', 'rieng', 'tt'), ('ns', 'xa', 'cd'), ('ktn', 'hl', 'ktc'), ('no', 'dv', 'pb'))):
        for c_, ma in enumerate(hang):
            if ma: ban_don((c_-1)*(B+(.28 if r_ == 0 else 0)), -r_*H, ma, r_*3+c_, (1-c_)*4)
    hop((0, -4*H-.3, .01), (1.5, 1.5, .02), vl('#33579a', .9), .006)
    canh = 3*B+.45; tren = 2.32*COS; duoi = -(4*H+1.0)*SIN-.35
TAM = Vector((0, -3.2, 0))

# ---------- máy quay: chiếu song song, nhìn thẳng từ phía trước, chếch xuống ----------
huong = Vector((0, -COS, SIN)); up = Vector((0, SIN, COS)); cao = tren-duoi
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); COL.objects.link(co); sc.camera = co
co.location = up*((tren+duoi)/2) + huong*40; co.rotation_euler = huong.to_track_quat('Z', 'Y').to_euler(); cam.clip_end = 200
sc.render.resolution_x = RONG; sc.render.resolution_y = round(RONG*cao/canh); cam.ortho_scale = max(canh, cao); sc.render.resolution_percentage = 100

# ---------- ánh sáng ----------
def den(vt, dich, co_, sang, mau=(1, 1, 1)):
    L = bpy.data.lights.new('a', 'AREA'); L.energy = sang; L.size = co_; L.color = mau; o = bpy.data.objects.new('a', L); COL.objects.link(o); o.location = vt; o.rotation_euler = (Vector(vt)-Vector(dich)).to_track_quat('Z', 'Y').to_euler()
if KIEU == 'rong':
    den((-6, -12, 11), (-1, -3.5, 0), 6, 1300, (1, .95, .88)); den((8, -11, 9), (1, -3, 0), 8, 650, (.82, .9, 1))
    for s_ in (1, -1): den((s_*3.5, -.5, 3.6), (s_*3.5, -4.5, 0), 4.5, 110, (.86, .93, 1))
else:
    for k in range(3): den((-5, -5-k*6.5, 9), (0, -1.5-k*6.5, 0), 6, 620, (1, .95, .88)); den((6, -3-k*6.5, 8), (0, -1.5-k*6.5, 0), 7, 330, (.82, .9, 1))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = hexc('#5b6b8c'); w.node_tree.nodes['Background'].inputs[1].default_value = .55

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = MAU; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception as e: print('khử nhiễu:', e)
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e: print(e)
sc.view_settings.exposure = .8 if KIEU == 'rong' else .5; sc.render.film_transparent = True
bpy.context.view_layer.update()
td = {k: [round(q.x*100, 2), round((1-q.y)*100, 2)] for k, v in NHAN.items() for q in [world_to_camera_view(sc, co, v)]}
RA.mkdir(exist_ok=True); (RA/f'{KIEU}.json').write_text(json.dumps({'w': RONG, 'h': sc.render.resolution_y, 'td': td}, ensure_ascii=False))
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = str(RA/f'{KIEU}.png'); bpy.ops.render.render(write_still=True)
