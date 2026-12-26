"""River, banks and buildings from OpenStreetMap (data (c) OpenStreetMap contributors, ODbL)."""
import json
import math
import os
import random
import re

import bpy
from mathutils import Vector

import furniture as F
from meshkit import Item, collection, place

HERE = os.path.dirname(os.path.abspath(__file__))
LAT, LON = 30.070725, 31.22242
# The railing sits on the building's east wall in the map, 1 m from the reference point.
SHIFT_X, SHIFT_Y = -1.0, 3.0
STREET = -14.5
WATER = -18.0
OWN_BUILDING = (-12.0, 0.0)
# Heights that the map lacks for landmarks visible from the terrace, in metres.
LANDMARKS = {(552, 71): 142, (567, 172): 142, (506, 139): 96, (548, -587): 98, (494, -855): 140}


def local(p):
    return ((p["lon"] - LON) * 111320 * math.cos(math.radians(LAT)) + SHIFT_X, (p["lat"] - LAT) * 110850 + SHIFT_Y)


def number(text):
    m = re.search(r"[\d.]+", text or "")
    return float(m.group()) if m else 0.0


def banks():
    """West and east bank positions every 10 m, followed outwards from the terrace."""
    data = json.load(open(os.path.join(HERE, "data", "osm-river.json"), encoding="utf8"))["elements"]
    lines = [[local(p) for p in e["geometry"]] for e in data if len(e["geometry"]) > 100]

    def crossings(y):
        xs = []
        for line in lines:
            for (x0, y0), (x1, y1) in zip(line, line[1:]):
                if (y0 - y) * (y1 - y) < 0:
                    xs.append(x0 + (x1 - x0) * (y - y0) / (y1 - y0))
        return sorted(xs)

    rows = {}
    for direction in (1, -1):
        middle, width = 215.0, 330.0
        for k in range(0, 190):
            y = direction * k * 10 + 0.137
            xs = crossings(y)
            west = [x for x in xs if x < middle]
            east = [x for x in xs if x > middle]
            if west and east and abs((east[0] - west[-1]) - width) < 90:
                rows[y] = (west[-1], east[0])
                middle, width = (west[-1] + east[0]) / 2, east[0] - west[-1]
            elif rows:
                near = min(rows, key=lambda r: abs(r - y))
                rows[y] = rows[near]
    return [(y, *rows[y]) for y in sorted(rows)]


def terrain(M, c, rows):
    it = Item()
    for (y0, w0, e0), (y1, w1, e1) in zip(rows, rows[1:]):
        it.add([(w0, y0, WATER), (e0, y0, WATER), (e1, y1, WATER), (w1, y1, WATER)], [[0, 1, 2, 3]], [[(0, 0)] * 4], M["water"])
        for edge0, edge1, far, flip in ((w0, w1, -900, 1), (e0, e1, 2600, 0)):
            ground = [(far, y0, STREET), (edge0, y0, STREET), (edge1, y1, STREET), (far, y1, STREET)]
            it.add(ground, [[0, 1, 2, 3] if flip else [3, 2, 1, 0]], [[(0, 0)] * 4], M["ground"])
            quay = [(edge0, y0, WATER - 1), (edge1, y1, WATER - 1), (edge1, y1, STREET + 0.9), (edge0, y0, STREET + 0.9)]
            it.add(quay, [[0, 1, 2, 3] if flip else [3, 2, 1, 0]], [[(y0, 0), (y1, 0), (y1, 4.4), (y0, 4.4)]], M["quay"])
    place(it.mesh("terrain"), c)
    # Street and riverside promenade in front of the building.
    road = Item()
    road.box((9.0, 0, STREET + 0.02), (7.5, 700, 0.04), M["asphalt"], bevel=0)
    road.box((26.5, 0, STREET + 0.05), (5.0, 700, 0.10), M["paving"], bevel=0)
    for x in (4.4, 13.6):
        road.box((x, 0, STREET + 0.08), (1.6, 700, 0.16), M["paving"], bevel=0)
    place(road.mesh("road"), c)


def buildings(M, c, rows):
    data = json.load(open(os.path.join(HERE, "data", "osm-buildings.json"), encoding="utf8"))["elements"]
    tones = [(0.60, 0.51, 0.40), (0.52, 0.45, 0.36), (0.66, 0.58, 0.47), (0.45, 0.40, 0.34), (0.56, 0.53, 0.48), (0.50, 0.38, 0.29)]
    verts, faces, uvs, tints = [], [], [], []

    def extrude(ring, z0, z1, tint):
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
        if area < 0:
            ring = ring[::-1]
        base, n, run = len(verts), len(ring), 0.0
        verts.extend([(x, y, z0) for x, y in ring] + [(x, y, z1) for x, y in ring])
        for i in range(n):
            j = (i + 1) % n
            length = math.dist(ring[i], ring[j])
            faces.append([base + i, base + j, base + n + j, base + n + i])
            uvs.append([(run, z0 - STREET), (run + length, z0 - STREET), (run + length, z1 - STREET), (run, z1 - STREET)])
            run += length
            tints.append(tint)
        faces.append([base + n + i for i in range(n)])
        uvs.append([(0, -5)] * n)  # negative height means "roof": no windows
        tints.append(tint)

    count = 0
    for e in data:
        if "building" not in e.get("tags", {}):
            continue
        geometry = e.get("geometry") or next((m["geometry"] for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")), None)
        if not geometry or len(geometry) < 4:
            continue
        ring = [local(p) for p in geometry[:-1]]
        cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
        if math.dist((cx, cy), OWN_BUILDING) < 8 or cx < -260:
            continue
        r = random.Random(e["id"])
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2
        height = max(number(e["tags"].get("height")), 3.3 * number(e["tags"].get("building:levels")))
        for (lx, ly), known in LANDMARKS.items():
            if math.dist((cx, cy), (lx + SHIFT_X, ly + SHIFT_Y)) < 12:
                height = known
        if not height:
            # Unrecorded heights: walk-ups on small plots, mid-rise blocks on larger ones.
            floors = r.choice([3, 4, 4, 5, 6]) if area < 220 else r.choice([4, 5, 6, 7, 8, 9, 11])
            if cx < 60:
                floors = r.choice([3, 4, 4, 5]) if cx > -60 else r.choice([5, 6, 7, 8, 10])
            height = floors * 3.3
        tint = (*r.choice(tones), r.random())
        if height > 60:
            tint = (0.62, 0.47, 0.35, r.random()) if height > 90 and cy > -400 else (0.46, 0.46, 0.48, r.random())
            inset = lambda k: [(cx + (x - cx) * k, cy + (y - cy) * k) for x, y in ring]
            extrude(ring, STREET, STREET + height * 0.80, tint)
            extrude(inset(0.80), STREET + height * 0.80, STREET + height * 0.93, tint)
            extrude(inset(0.50), STREET + height * 0.93, STREET + height, tint)
        else:
            extrude(ring, STREET, STREET + height, tint)
            if r.random() < 0.7:
                w = r.uniform(2, 4)
                box = [(cx - w, cy - w * 0.7), (cx + w, cy - w * 0.7), (cx + w, cy + w * 0.7), (cx - w, cy + w * 0.7)]
                extrude(box, STREET + height, STREET + height + r.uniform(1.5, 3), tint)
        count += 1

    # The map extract stops about 1.3 km out. Plain mid-rise blocks carry the city to the horizon.
    r = random.Random(77)
    edge = lambda y: min(rows, key=lambda q: abs(q[0] - y))
    for _ in range(1500):
        x, y = r.uniform(-900, 3200), r.uniform(-3000, 3000)
        w, e = edge(y)[1:]
        if (abs(y) < 1230 and x < 1880) or w - 25 < x < e + 25:
            continue
        a, b, h = r.uniform(9, 24), r.uniform(9, 24), 3.3 * r.choice([4, 5, 6, 7, 8, 10, 12, 16])
        extrude([(x - a, y - b), (x + a, y - b), (x + a, y + b), (x - a, y + b)], STREET, STREET + h, (*r.choice(tones), r.random()))

    me = bpy.data.meshes.new("city")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="metres").data.foreach_set("uv", [v for f in uvs for p in f for v in p])
    colors = me.color_attributes.new("tint", "FLOAT_COLOR", "CORNER")
    colors.data.foreach_set("color", [v for f, t in zip(faces, tints) for _ in f for v in t])
    me.materials.append(M["facade"])
    me.update()
    place(me, c)
    return count


def life(M, c, rows, night):
    r = random.Random(8)
    bank = lambda y: min(rows, key=lambda q: abs(q[0] - y))
    trees = [F.tree(M, s) for s in (51, 52, 53)]
    for y in range(-330, 331, 9):
        for x in (15.6, 22.6, bank(y)[1] - 2.2):
            if r.random() < 0.6:
                place(r.choice(trees), c, (x + r.uniform(-0.6, 0.6), y + r.uniform(-3, 3), STREET), r.uniform(0, 6), scale=r.uniform(0.62, 0.92))
    for y in range(-1100, 900, 13):
        if r.random() < 0.75:
            place(r.choice(trees), c, (bank(y)[2] + r.uniform(6, 14), y, STREET), r.uniform(0, 6), scale=r.uniform(0.7, 1.15))
    post = Item()
    post.tube((0, 0, 0), (0, 0, 7.2), 0.07, M["steel"], 8)
    post.lathe([(0, 7.15), (0.17, 7.2), (0.22, 7.4), (0, 7.62)], M["streetlight"], segments=10)
    mesh = post.mesh("street-light")
    for y in range(-1500, 1300, 28):
        w, e = bank(y)[1:]
        place(mesh, c, (e + 4, y, STREET))
        if abs(y) < 500:
            place(mesh, c, (min(w - 1.2, 46), y, STREET))
    boat = F.felucca(M)
    for x, y, yaw in ((150, 75, 2.0), (235, -115, 1.2), (120, -210, 1.75)):
        place(boat, c, (x, y, WATER + 0.02), yaw)


def build(M, night):
    c = collection("city")
    rows = banks()
    terrain(M, c, rows)
    count = buildings(M, c, rows)
    life(M, c, rows, night)
    here = min(rows, key=lambda q: abs(q[0]))
    print(f"CITY buildings={count} river from x={here[1]:.0f} to x={here[2]:.0f} m")
    return c
