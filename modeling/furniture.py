"""Furniture at real, ergonomic sizes. Every chair faces +x and stands on z = 0."""
import math

from mathutils import Euler, Matrix, Vector

from meshkit import Item, rng

SEAT_TOP = 0.44  # height of the compressed cushion


def armchair(M, frame="red", pillow="sand"):
    it, wood = Item(), M[frame]
    for y in (-0.30, 0.30):
        it.beam((0.33, y, 0.0), (0.25, y, 0.625), 0.028, 0.05, wood, up=(0, 1, 0))
        it.beam((-0.40, y, 0.0), (-0.20, y, 0.40), 0.028, 0.05, wood, up=(0, 1, 0))
        it.beam((0.30, y, 0.63), (-0.36, y, 0.585), 0.045, 0.028, wood)
        it.beam((0.29, y, 0.355), (-0.25, y, 0.30), 0.028, 0.055, wood)
        it.beam((-0.235, y, 0.30), (-0.43, y, 0.86), 0.028, 0.045, wood, up=(0, 1, 0))
    it.beam((0.285, -0.30, 0.345), (0.285, 0.30, 0.345), 0.05, 0.028, wood)
    it.beam((-0.25, -0.30, 0.295), (-0.25, 0.30, 0.295), 0.05, 0.028, wood)
    it.beam((-0.43, -0.30, 0.85), (-0.43, 0.30, 0.85), 0.045, 0.028, wood)
    it.sheet([(0.29, 0.368), (0.12, 0.352), (-0.06, 0.335), (-0.235, 0.325)], 0.56, M["weave"], dip=0.008)
    it.sheet([(-0.22, 0.32), (-0.285, 0.50), (-0.35, 0.68), (-0.415, 0.86)], 0.56, M["weave"], dip=0.018)
    it.cushion((0.035, 0, 0.402), (0.52, 0.53, 0.085), M["sand"], (0, -0.05, 0), 0.4)
    it.cushion((-0.215, 0.02, 0.545), (0.27, 0.42, 0.13), M[pillow], (0, -1.22 + math.pi, 0.05), 0.75)
    return it.mesh("armchair-" + frame + "-" + pillow)


def sofa(M):
    """Two-seat lounge sofa, 1.66 m wide."""
    it, w = Item(), 0.80
    for y in (-w, w):
        it.beam((0.35, y, 0.0), (0.31, y, 0.58), 0.045, 0.05, M["white"], up=(0, 1, 0))
        it.beam((-0.42, y, 0.0), (-0.36, y, 0.58), 0.045, 0.05, M["white"], up=(0, 1, 0))
        it.box((-0.03, y, 0.60), (0.80, 0.075, 0.03), M["teak"], (0, -0.04, 0), 0.006)
    for x, z in ((0.31, 0.27), (-0.34, 0.24)):
        it.beam((x, -w, z), (x, w, z), 0.045, 0.06, M["white"])
    for y in (-0.4, 0.0, 0.4):
        it.beam((0.31, y, 0.27), (-0.34, y, 0.24), 0.035, 0.04, M["white"])
    it.beam((-0.345, -w, 0.28), (-0.50, -w, 0.80), 0.045, 0.045, M["white"], up=(0, 1, 0))
    it.beam((-0.345, w, 0.28), (-0.50, w, 0.80), 0.045, 0.045, M["white"], up=(0, 1, 0))
    it.beam((-0.50, -w, 0.80), (-0.50, w, 0.80), 0.045, 0.045, M["white"])
    it.sheet([(-0.33, 0.30), (-0.40, 0.48), (-0.45, 0.64), (-0.495, 0.79)], 1.55, M["weave"], dip=0.01, across=9)
    for y in (-0.385, 0.385):
        it.cushion((0.0, y, 0.365), (0.70, 0.76, 0.15), M["sand"], (0, -0.04, 0), 0.32, 8)
        it.cushion((-0.31, y, 0.61), (0.42, 0.72, 0.15), M["sand"], (0, math.pi - 1.28, 0), 0.5, 8)
    for y, spin in ((-0.52, 0.12), (0.50, -0.16)):
        it.cushion((-0.185, y, 0.615), (0.40, 0.42, 0.14), M["green"], (0, math.pi - 1.2, spin), 0.8, 8)
    return it.mesh("sofa")


def stool(M):
    """Bar stool: 0.75 m seat for a 1.10 m counter, which leaves 0.3 m for the knees."""
    it = Item()
    for x in (-1, 1):
        for y in (-1, 1):
            it.beam((x * 0.235, y * 0.225, 0), (x * 0.185, y * 0.19, 0.72), 0.036, 0.036, M["white"], 0.004)
    for x in (-1, 1):
        it.beam((x * 0.187, -0.19, 0.70), (x * 0.187, 0.19, 0.70), 0.03, 0.045, M["white"])
    for y in (-1, 1):
        it.beam((-0.187, y * 0.19, 0.70), (0.187, y * 0.19, 0.70), 0.03, 0.045, M["white"])
        it.beam((-0.222, y * 0.212, 0.22), (0.222, y * 0.212, 0.22), 0.022, 0.028, M["white"])
        it.beam((-0.19, y * 0.19, 0.70), (-0.25, y * 0.19, 1.00), 0.03, 0.036, M["white"], up=(0, 1, 0))
    it.beam((0.218, -0.21, 0.28), (0.218, 0.21, 0.28), 0.022, 0.028, M["white"])
    it.sheet([(0.215, 0.735), (0.07, 0.728), (-0.07, 0.728), (-0.20, 0.74)], 0.43, M["weave"], 0.02, 0.012)
    it.sheet([(-0.20, 0.80), (-0.225, 0.90), (-0.25, 1.01)], 0.42, M["weave"], 0.018, 0.025)
    return it.mesh("stool")


def dining_table(M):
    """0.80 x 1.40 m, top at 0.70 m. The long side runs towards the river."""
    it = Item()
    for i in range(5):
        it.box((0, -0.32 + i * 0.16, 0.682), (1.40, 0.157, 0.036), M["teak"], bevel=0.003, segments=2)
    for y in (-0.27, 0.27):
        it.beam((-0.55, y, 0.63), (0.55, y, 0.63), 0.03, 0.07, M["darkwood"])
    for x in (-0.52, 0.52):
        it.beam((x, -0.27, 0.63), (x, 0.27, 0.63), 0.04, 0.07, M["darkwood"])
        for y in (-1, 1):
            it.beam((x * 1.06, y * 0.33, 0.0), (x * 0.94, y * 0.25, 0.655), 0.055, 0.055, M["darkwood"], 0.005)
    return it.mesh("dining-table")


def lounge_table(M):
    it = Item()
    for i in range(9):
        it.box((0, -0.36 + i * 0.09, 0.525), (1.60, 0.083, 0.03), M["teak"], bevel=0.003, segments=2)
    for x in (-0.70, 0.70):
        it.beam((x, -0.38, 0.49), (x, 0.38, 0.49), 0.04, 0.045, M["white"])
        for y in (-0.33, 0.33):
            it.beam((x * 1.04, y * 1.08, 0), (x, y, 0.475), 0.04, 0.04, M["white"])
    return it.mesh("lounge-table")


PLATE = [(0, 0.004), (0.075, 0.004), (0.085, 0.006), (0.128, 0.018), (0.135, 0.022), (0.133, 0.025), (0.09, 0.012), (0.075, 0.010), (0, 0.010)]
TUMBLER = [(0, 0), (0.030, 0), (0.035, 0.006), (0.040, 0.085), (0.0385, 0.085), (0.0335, 0.012), (0, 0.012)]
WINE = [(0, 0), (0.036, 0), (0.034, 0.003), (0.006, 0.007), (0.004, 0.02), (0.004, 0.085), (0.012, 0.095), (0.036, 0.125),
        (0.042, 0.155), (0.036, 0.205), (0.0348, 0.205), (0.0405, 0.155), (0.0345, 0.127), (0.010, 0.098), (0, 0.097)]


def place_setting(M):
    """Laid for a guest facing +x. The origin is the table top at the plate centre."""
    it = Item()
    it.box((0, 0, 0.003), (0.30, 0.36, 0.006), M["slate"], bevel=0.001)
    it.lathe([(r, z + 0.006) for r, z in PLATE], M["china"], segments=36)
    it.box((0, 0, 0.027), (0.21, 0.085, 0.014), M["linen"], (0, 0, 0.12), 0.006, 2)
    it.box((0.0, 0, 0.037), (0.05, 0.095, 0.006), M["slate"], (0, 0, 0.12), 0.002)
    for y, w in ((-0.160, 0.018), (0.160, 0.015)):
        it.box((-0.04, y, 0.0085), (0.20, 0.007, 0.003), M["steel"], bevel=0.001)
        it.box((0.05, y, 0.0085), (0.06, w, 0.003), M["steel"], bevel=0.001)
    it.lathe(TUMBLER, M["blueglass"], (0.10, -0.215, 0.0005), 28)
    it.lathe(WINE, M["glass"], (0.19, -0.13, 0.0005), 28)
    return it.mesh("place-setting")


def candle(M):
    it = Item()
    it.lathe([(0, 0), (0.036, 0), (0.042, 0.012), (0.040, 0.07), (0.037, 0.07), (0.038, 0.014), (0, 0.010)], M["amberglass"], segments=24)
    it.lathe([(0, 0.011), (0.019, 0.011), (0.019, 0.028), (0, 0.028)], M["wax"], segments=16)
    it.lathe([(0, 0.030), (0.004, 0.036), (0.003, 0.046), (0, 0.056)], M["flame"], segments=8)
    return it.mesh("candle")


def lamp(M):
    """Tripod floor lamp, 1.42 m tall, drum shade 0.50 m across."""
    it = Item()
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.4
        foot = (0.27 * math.cos(a), 0.27 * math.sin(a), 0)
        head = (-0.10 * math.cos(a), -0.10 * math.sin(a), 1.12)
        it.beam(foot, head, 0.03, 0.045, M["teak"], 0.004)
    it.tube((0, 0, 0.78), (0, 0, 1.24), 0.012, M["steel"])
    it.lathe([(0.250, 1.12), (0.250, 1.42), (0.247, 1.42), (0.247, 1.12), (0.250, 1.12)], M["shade"], segments=48)
    it.lathe([(0, 1.22), (0.022, 1.23), (0.032, 1.27), (0.022, 1.30), (0, 1.305)], M["bulb"], segments=12)
    return it.mesh("lamp")


def bottle(M, kind):
    it = Item()
    r = {"greenglass": 0.037, "amberglass": 0.040, "glass": 0.043, "darkglass": 0.038}[kind]
    it.lathe([(0, 0), (r, 0), (r, 0.18), (r * 0.8, 0.212), (0.014, 0.235), (0.014, 0.295), (0, 0.295)], M[kind], segments=20)
    it.lathe([(r + 0.0006, 0.055), (r + 0.0006, 0.135)], M["label"], segments=20)
    it.lathe([(0, 0.312), (0.0155, 0.312), (0.0155, 0.275)], M["slate"], segments=14)
    return it.mesh("bottle-" + kind)


def palm(M, seed):
    """Areca palm about 1.7 m tall in a glazed pot. Fronds arch under their own weight."""
    rng.seed(seed)
    it = Item()
    it.lathe([(0, 0.0), (0.16, 0.0), (0.205, 0.06), (0.225, 0.20), (0.215, 0.36), (0.225, 0.38), (0.205, 0.38), (0.195, 0.34), (0, 0.34)], M["pot"], segments=36)
    it.lathe([(0, 0.345), (0.196, 0.341)], M["soil"], segments=24)
    for k in range(15):
        yaw = k * 2.39996 + rng.uniform(-0.2, 0.2)
        length, rise = rng.uniform(0.9, 1.35), rng.uniform(1.05, 1.4)
        p, prev = Vector((0.05 * math.cos(yaw), 0.05 * math.sin(yaw), 0.33)), None
        steps, angle = 16, rise
        for i in range(steps):
            angle -= (0.02 + 0.010 * i) * (1.6 - rise * 0.6)
            q = p + Vector((math.cos(yaw) * math.cos(angle), math.sin(yaw) * math.cos(angle), math.sin(angle))) * (length / steps)
            it.tube(p, q, 0.006 * (1.1 - i / steps), M["stem"], 5)
            if i > 4:
                t = (i - 4) / (steps - 4)
                size = 0.30 * math.sin(math.pi * min(0.95, 0.18 + 0.8 * t))
                for side in (-1, 1):
                    r = Matrix.Translation(q) @ Euler((side * 0.5, -angle + 0.25, yaw + side * 0.75)).to_matrix().to_4x4()
                    it.leaf(r, size, 0.030, M["leaf"])
            p = q
    return it.mesh(f"palm-{seed}")


def ivy_patch(M, seed):
    """One square metre of green wall, growing towards +x."""
    rng.seed(seed)
    it = Item()
    for _ in range(420):
        y, z = rng.uniform(-0.54, 0.54), rng.uniform(-0.54, 0.54)
        depth = rng.uniform(0.02, 0.13)
        r = Matrix.Translation((depth, y, z)) @ Euler((rng.uniform(-0.8, 0.8), rng.uniform(0.2, 1.3), rng.uniform(-0.9, 0.9))).to_matrix().to_4x4()
        s = rng.uniform(0.07, 0.15)
        it.leaf(r, s, s * 0.72, M["leaf"])
    return it.mesh(f"ivy-{seed}")


def tree(M, seed):
    """Street tree, 7 to 9 m tall."""
    rng.seed(seed)
    it = Item()
    top = Vector((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), 3.2))
    it.beam((0, 0, -0.1), top, 0.30, 0.30, M["bark"], 0.08)
    for k in range(9):
        a = k * 2.4
        tip = top + Vector((math.cos(a) * rng.uniform(1.2, 2.4), math.sin(a) * rng.uniform(1.2, 2.4), rng.uniform(1.2, 3.6)))
        it.beam(top - Vector((0, 0, 0.3)), tip, 0.09, 0.09, M["bark"], 0.02)
        for _ in range(230):
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 0.75)))
            d = d.normalized() * rng.uniform(0.5, 1.0) ** 0.5 * 1.35
            r = Matrix.Translation(tip + d) @ Euler((rng.uniform(-3, 3), rng.uniform(-1, 1), rng.uniform(-3, 3))).to_matrix().to_4x4()
            it.leaf(r, 0.42, 0.26, M["treeleaf"])
    return it.mesh(f"tree-{seed}")


def felucca(M):
    """Nile sailing boat: 9 m hull with a lateen sail."""
    it = Item()
    rows, n = [], 14
    for i in range(n + 1):
        t = i / n
        x = -4.5 + 9 * t
        beam_w = 1.35 * math.sin(math.pi * (0.10 + 0.85 * t)) ** 0.6
        sheer = 0.75 + 0.55 * (2 * t - 1) ** 2
        rows.append([(x, s * beam_w * f, z * sheer) for s, f, z in ((-1, 1, 1), (-1, 0.85, 0.35), (0, 0, -0.25), (1, 0.85, 0.35), (1, 1, 1))])
    verts = [p for r in rows for p in r]
    faces = [[i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1] for i in range(n) for j in range(4)]
    it.add(verts, faces, [[(0, 0), (0.6, 0), (0.6, 0.4), (0, 0.4)]] * len(faces), M["hull"], True)
    it.box((0, 0, 0.45), (7.2, 1.9, 0.05), M["teak"])
    it.tube((1.1, 0, 0.2), (1.1, 0, 6.2), 0.07, M["teak"])
    tack, peak, clew = Vector((3.6, 0.1, 1.6)), Vector((-1.6, 0.1, 11.2)), Vector((-3.4, 0.9, 1.9))
    it.tube(tack, peak, 0.05, M["teak"])
    k, verts, faces = 10, [], []
    index = {}
    for i in range(k + 1):
        for j in range(k + 1 - i):
            a, b = i / k, j / k
            c = 1 - a - b
            p = tack * a + peak * b + clew * c + Vector((0, 1, 0)) * (4.2 * a * b + 4.2 * b * c + 4.2 * a * c) * 0.55
            index[i, j] = len(verts)
            verts.append(p)
    for i in range(k):
        for j in range(k - i):
            faces.append([index[i, j], index[i + 1, j], index[i, j + 1]])
            if j < k - i - 1:
                faces.append([index[i + 1, j], index[i + 1, j + 1], index[i, j + 1]])
    it.add(verts, faces, [[(0, 0), (1, 0), (0, 1)]] * len(faces), M["sail"], True)
    return it.mesh("felucca")
