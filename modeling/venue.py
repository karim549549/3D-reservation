"""The rooftop: structure, bar and laid-out furniture. x = 0 is the railing, +x is the river."""
import json
import math
import os

import furniture as F
from meshkit import Item, collection, place, rng

HERE = os.path.dirname(os.path.abspath(__file__))
LAYOUT = json.load(open(os.path.join(HERE, "..", "src", "lib", "rooftop-layout.json")))
V, BAR = LAYOUT["venue"], LAYOUT["bar"]
S, N, GLASS, BACK, CEIL = V["south"], V["north"], V["glass"], V["back"], V["ceiling"]
MID = (S + N) / 2
POSTS = [S + 0.12, S / 2, 0.0, N / 2, N - 0.12]
LAMPS = [(-0.42, 3.8), (-0.42, 0.0), (-0.42, -3.8), (-0.42, 7.55), (-0.42, -7.55), (-6.75, -7.6), (-10.1, -2.9), (-6.6, 7.35)]
PALMS = [(-3.75, 7.45), (-3.8, 3.1), (-3.8, -3.1), (-10.05, 3.6), (-3.75, -7.5)]


def seat_yaw(zone, dy):
    return 0.0 if zone == "bar" else (-math.pi / 2 if dy > 0 else math.pi / 2)


def structure(M, c):
    floor = Item()
    # Hardwood decking on the terrace: 90 mm boards, 5 mm gaps, laid on a dark base.
    floor.box(((GLASS) / 2, MID, -0.06), (-GLASS, N - S, 0.06), M["slate"], bevel=0)
    y = S + 0.05
    while y < N:
        floor.box((GLASS / 2, y, -0.0125), (-GLASS, 0.09, 0.025), M["deck"], bevel=0.002)
        y += 0.095
    floor.box(((GLASS + BACK) / 2, MID, -0.05), (GLASS - BACK, N - S, 0.10), M["tile"], bevel=0)
    for lo, hi in ((S + 0.02, -4.1), (4.3, N - 0.02)):
        y = lo + 0.045
        while y < hi:
            floor.box(((GLASS + BACK) / 2 - 0.1, y, 0.0065), (GLASS - BACK - 0.45, 0.09, 0.013), M["deck"], bevel=0.002)
            y += 0.095
    place(floor.mesh("floor"), c)

    walls = Item()
    walls.box(((GLASS + BACK) / 2, S - 0.1, CEIL / 2), (GLASS - BACK, 0.2, CEIL), M["darkwall"], bevel=0)
    walls.box(((GLASS + BACK) / 2, N + 0.1, CEIL / 2), (GLASS - BACK, 0.2, CEIL), M["darkwall"], bevel=0)
    # Framed mirrors in the lounge, hung at seated eye level.
    for x in (-5.0, -8.5):
        for dz in (-0.56, 0.56):
            walls.box((x, S + 0.035, 1.62 + dz), (2.1, 0.07, 0.16), M["teak"], bevel=0.006)
        for dx in (-0.97, 0.97):
            walls.box((x + dx, S + 0.035, 1.62), (0.16, 0.07, 0.96), M["teak"], bevel=0.006)
        walls.box((x, S + 0.014, 1.62), (1.8, 0.008, 0.98), M["mirror"], bevel=0)
    place(walls.mesh("walls"), c)

    rail, panes = Item(), Item()
    rail.tube((-0.05, S, 1.00), (-0.05, N, 1.00), 0.025, M["steel"], 20)
    rail.box((-0.05, MID, 0.03), (0.09, N - S, 0.10), M["steel"], bevel=0.004)
    count = 11
    step = (N - S) / count
    for i in range(count):
        panes.box((-0.05, S + step * (i + 0.5), 0.52), (0.012, step - 0.02, 0.90), M["pane"], bevel=0)
    for i in range(count + 1):
        rail.box((-0.05, S + step * i, 0.50), (0.045, 0.012, 0.98), M["steel"], bevel=0.002)
    for y in (S, N):
        rail.tube((-0.05, y, 1.00), (GLASS, y, 1.00), 0.025, M["steel"], 16)
        panes.box((GLASS / 2, y, 0.52), (-GLASS - 0.1, 0.012, 0.90), M["pane"], bevel=0)
    # Folding glass wall: each bay is open, with its four leaves stacked against a post.
    for bay, y in enumerate((S + 0.32, -3.72, 3.72, N - 0.32)):
        way = 1 if y < 0 else -1
        for k in range(4):
            tilt = 0.10 * (1 if k % 2 else -1)
            at = (GLASS + 0.05, y + way * k * 0.075, 1.37)
            panes.box(at, (0.92, 0.010, 2.56), M["pane"], (0, 0, tilt), 0)
            for z in (0.075, 2.665):
                rail.box((at[0], at[1], z), (0.92, 0.026, 0.05), M["steel"], (0, 0, tilt), 0.002)
    place(rail.mesh("railing"), c)
    place(panes.mesh("panes"), c)

    posts = Item()
    for y in POSTS:
        posts.box((GLASS, y, 1.33), (0.22, 0.22, 2.66), M["cedar"], bevel=0.008)
        for k, reach in enumerate((0.46, 0.70)):
            posts.box((GLASS, y, 2.70 + k * 0.08), (reach, 0.24 + 0.04 * k, 0.08), M["cedar"], bevel=0.006)
    posts.box((GLASS, MID, 2.93), (0.18, N - S, 0.22), M["cedar"], bevel=0.008)
    place(posts.mesh("posts"), c)

    body = Item()
    body.box((-11.6, -1.0 + 1.0, -7.4), (22.9, 20.2, 14.3), M["render"], bevel=0)
    for z in (-0.35, -3.75, -7.15, -10.55):
        body.box((0.12, 0, z), (0.5, 20.4, 0.22), M["render"], bevel=0.01)
    for level in range(3):
        for k in range(5):
            body.box((-0.12, -8 + 4 * k, -2.1 - 3.4 * level), (0.1, 2.2, 1.9), M["blind"], bevel=0)
    body.box((-16.9, 0, -0.10), (12.4, 20.2, 0.12), M["roofing"], bevel=0)
    for y in (-10, 10):
        body.box((-16.9, y, 0.45), (12.4, 0.2, 1.0), M["render"], bevel=0.01)
    body.box((-23.0, 0, 0.45), (0.2, 20.2, 1.0), M["render"], bevel=0.01)
    for x, y in ((-14.5, -6), (-14.5, -3.4), (-14.5, 5.5)):
        body.box((x, y, 0.55), (0.9, 1.7, 1.15), M["steel"], bevel=0.02)
        body.lathe([(0.32, 1.13), (0.34, 1.17), (0.05, 1.17), (0, 1.16)], M["slate"], (x, y, 0), 20)
    body.lathe([(0, 0), (0.9, 0), (0.9, 1.7), (0.4, 2.0), (0, 2.02)], M["render"], (-19.5, 6.5, 0), 24)
    place(body.mesh("building"), c)


def roof(M, c):
    """Pergola and back wall. Left out of the overview so guests can look in."""
    it = Item()
    it.box((BACK - 0.1, MID, CEIL / 2), (0.2, N - S + 0.4, CEIL), M["darkwall"], bevel=0)
    it.box((BACK + 0.015, 0.6, 1.06), (0.05, 1.0, 2.12), M["darkwood"], bevel=0.005)
    it.box((BACK + 0.05, 0.22, 1.02), (0.03, 0.03, 0.30), M["steel"], bevel=0.004)
    for y in POSTS[1:-1] + [S + 0.12, N - 0.12]:
        it.box(((GLASS + BACK) / 2, y, 3.13), (GLASS - BACK, 0.14, 0.20), M["cedar"], bevel=0.006)
    for x in (-5.1, -6.9, -8.7):
        it.box((x, MID, 3.10), (0.12, N - S, 0.16), M["cedar"], bevel=0.006)
    # Slatted rafts hang at two heights; canvas above softens the sky.
    for k in range(4):
        cy, z = S + 2 + 4 * k, 2.90 if k % 2 else 2.98
        for x in (GLASS - 0.5, BACK + 0.9):
            it.box((x, cy, z), (0.07, 3.5, 0.11), M["cedar"], bevel=0.004)
        y = cy - 1.65
        while y < cy + 1.7:
            it.box(((GLASS + BACK) / 2 + 0.2, y, z + 0.075), (5.9, 0.045, 0.04), M["cedar"], bevel=0.003)
            y += 0.15
    it.box(((GLASS + BACK) / 2, MID, 3.27), (GLASS - BACK + 0.5, N - S + 0.2, 0.012), M["canvas"], bevel=0)
    place(it.mesh("pergola"), c)


def bar(M, c):
    it = Item()
    bx, by, w, d, h = BAR["x"], BAR["y"], BAR["sizeX"], BAR["sizeY"], BAR["height"]
    t, over = 0.34, 0.16
    for sx in (-1, 1):
        it.box((bx + sx * (w - t) / 2, by, h / 2 - 0.02), (t, d, h - 0.04), M["slate"], bevel=0.004)
        it.box((bx + sx * ((w - t) / 2 + over / 2), by, h - 0.02), (t + over, d + 2 * over, 0.04), M["granite"], bevel=0.005, segments=2)
    for sy in (-1, 1):
        it.box((bx, by + sy * (d - t) / 2, h / 2 - 0.02), (w - 2 * t, t, h - 0.04), M["slate"], bevel=0.004)
        it.box((bx, by + sy * ((d - t) / 2 + over / 2), h - 0.02), (w - 2 * t, t + over, 0.04), M["granite"], bevel=0.005, segments=2)
    y = by - d / 2 + 0.28
    while y < by + d / 2 - 0.1:
        for sx in (-1, 1):
            it.box((bx + sx * (w / 2 + 0.008), y, 0.55), (0.03, 0.13, 0.92), M["teak"], bevel=0.004)
        y += 0.505
    for x in (-0.75, -0.25, 0.25, 0.75):
        for sy in (-1, 1):
            it.box((bx + x, by + sy * (d / 2 + 0.008), 0.55), (0.13, 0.03, 0.92), M["teak"], bevel=0.004)
    it.tube((bx - w / 2 - 0.14, by - d / 2, 0.19), (bx - w / 2 - 0.14, by + d / 2, 0.19), 0.02, M["steel"])
    for k in range(5):
        yy = by - d / 2 + 0.2 + k * (d - 0.4) / 4
        it.tube((bx - w / 2 - 0.14, yy, 0.19), (bx - w / 2 + 0.02, yy, 0.19), 0.012, M["steel"])
    # Low central island. Bottles stay under eye level so the river is visible from the stools.
    it.box((bx, by, 0.44), (0.46, d - 1.7, 0.88), M["darkwood"], bevel=0.005)
    it.box((bx, by, 0.895), (0.52, d - 1.6, 0.03), M["granite"], bevel=0.004)
    place(it.mesh("bar"), c)

    rng.seed(12)
    kinds = [F.bottle(M, k) for k in ("greenglass", "amberglass", "glass", "darkglass")]
    y = by - 1.35
    while y < by + 1.36:
        for x in (-0.13, 0.0, 0.13):
            if rng.random() < 0.86:
                place(rng.choice(kinds), c, (bx + x + rng.uniform(-0.01, 0.01), y, 0.9105), rng.uniform(0, 6))
        y += 0.108
    rack = Item()
    for k in range(9):
        for j in range(2):
            rack.lathe(F.TUMBLER, M["glass"], (bx + 0.93 + 0.09 * j, by - 1.9 + 0.092 * k, h + 0.0005), 20)
    for k in range(6):
        rack.lathe(F.WINE, M["glass"], (bx + 0.97, by + 1.2 + 0.1 * k, h + 0.0005), 24)
    place(rack.mesh("glassware"), c)


def seating(M, c):
    chair = {"terrace": F.armchair(M), "garden": F.armchair(M)}
    stool, sofa = F.stool(M), F.sofa(M)
    dining, lounge = F.dining_table(M), F.lounge_table(M)
    setting, candle = F.place_setting(M), F.candle(M)
    rng.seed(3)
    for t in LAYOUT["tables"]:
        zone, x, y = t["zone"], t["x"], t["y"]
        base = 0.013 if zone in ("garden", "lounge") else 0.0
        spots = LAYOUT["seats"][zone]
        if zone == "bar":
            for dx, dy in spots:
                place(stool, c, (x + dx, y + dy, 0), rng.uniform(-0.08, 0.08))
                place(setting, c, (BAR["x"] - BAR["sizeX"] / 2 + 0.07, y + dy, BAR["height"] + 0.0005))
            continue
        top = 0.70 if zone != "lounge" else 0.54
        place(lounge if zone == "lounge" else dining, c, (x, y, base))
        place(candle, c, (x, y, base + top + 0.0005))
        if zone == "lounge":
            for s in (-1, 1):
                place(sofa, c, (x, y + s * 1.0, base), -s * math.pi / 2)
        for dx, dy in spots:
            yaw = seat_yaw(zone, dy)
            if zone != "lounge":
                place(chair[zone], c, (x + dx, y + dy, base), yaw + rng.uniform(-0.035, 0.035))
            place(setting, c, (x + dx, y + math.copysign(0.215, dy), base + top + 0.0005), yaw)


def greenery(M, c):
    patches = [F.ivy_patch(M, s) for s in (31, 32, 33)]
    for i in range(7):
        for k in range(3):
            place(patches[(i * 2 + k) % 3], c, (GLASS - 0.55 - i * 1.02, N - 0.01, 0.5 + k), -math.pi / 2)
    palms = [F.palm(M, s) for s in (41, 42, 43)]
    for i, (x, y) in enumerate(PALMS):
        place(palms[i % 3], c, (x, y, 0.013 if abs(y) > 4.2 else 0.0), i * 1.7, scale=0.95 + 0.05 * (i % 3))


def lamps(M, c):
    mesh = F.lamp(M)
    for i, (x, y) in enumerate(LAMPS):
        inside = x < GLASS and (y < -4.1 or y > 4.3)
        place(mesh, c, (x, y, 0.013 if inside else 0), i)


def footprints():
    """Plan rectangles (x0, y0, x1, y1) used to prove that nothing overlaps."""
    out = []
    add = lambda name, x, y, w, d: out.append((name, x - w / 2, y - d / 2, x + w / 2, y + d / 2))
    for t in LAYOUT["tables"]:
        z, x, y = t["zone"], t["x"], t["y"]
        if z == "bar":
            for dx, dy in LAYOUT["seats"]["bar"]:
                add(t["id"] + " stool", x + dx, y + dy, 0.51, 0.49)
        elif z == "lounge":
            add(t["id"] + " table", x, y, 1.6, 0.82)
            for s in (-1, 1):
                add(t["id"] + " sofa", x, y + s * (1.0 + 0.08), 1.68, 0.90)
        else:
            add(t["id"] + " table", x, y, 1.4, 0.80)
            for dx, dy in LAYOUT["seats"][z]:
                add(t["id"] + " chair", x + dx, y + dy + math.copysign(0.055, dy), 0.66, 0.78)
    add("bar", BAR["x"], BAR["y"], BAR["sizeX"] + 0.32, BAR["sizeY"] + 0.32)
    for i, (x, y) in enumerate(LAMPS):
        add(f"lamp {i}", x, y, 0.5, 0.5)
    for i, (x, y) in enumerate(PALMS):
        add(f"palm {i}", x, y, 0.45, 0.45)
    return out


def check_layout():
    boxes, problems = footprints(), []
    for i, a in enumerate(boxes):
        if a[1] < BACK or a[3] > 0 or a[2] < S or a[4] > N:
            problems.append(f"{a[0]} leaves the floor")
        for b in boxes[i + 1:]:
            ox, oy = min(a[3], b[3]) - max(a[1], b[1]), min(a[4], b[4]) - max(a[2], b[2])
            same_table = a[0].split()[0] == b[0].split()[0] and "lamp" not in a[0] and "palm" not in a[0]
            tucked = same_table and ("table" in a[0] or "table" in b[0])
            if ox > 0.002 and oy > 0.002 and not tucked and not ("bar" == b[0] and "stool" in a[0]):
                problems.append(f"{a[0]} hits {b[0]} ({ox:.2f} x {oy:.2f} m)")
    return problems


def build(M):
    c = collection("venue")
    structure(M, c)
    bar(M, c)
    seating(M, c)
    greenery(M, c)
    lamps(M, c)
    r = collection("roof")
    roof(M, r)
    return c, r
