"""Small mesh toolkit: every part is built at real size, with UVs in metres."""
import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

rng = random.Random(4)
LITE = False  # fewer polygons, for the model that ships to the browser


class Item:
    """Collects parts into one mesh. UVs run along the longest side, so grain does too."""

    def __init__(self):
        self.verts, self.faces, self.uvs, self.mats, self.smooth = [], [], [], [], []
        self.slots = []

    def _slot(self, material):
        if material not in self.slots:
            self.slots.append(material)
        return self.slots.index(material)

    def add(self, verts, faces, uvs, material, smooth=False):
        base = len(self.verts)
        self.verts += [tuple(v) for v in verts]
        self.faces += [[base + i for i in f] for f in faces]
        self.uvs += uvs
        self.mats += [self._slot(material)] * len(faces)
        self.smooth += [smooth] * len(faces)

    def box(self, center, size, material, rotation=(0, 0, 0), bevel=0.003, segments=1, matrix=None):
        m = matrix or Matrix.Translation(center) @ Euler(rotation).to_matrix().to_4x4()
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.4), segments=segments, affect="EDGES")
        long_axis = max(range(3), key=lambda i: size[i])
        jitter = (rng.random() * 40, rng.random() * 40)
        bm.verts.index_update()
        faces, uvs = [], []
        for f in bm.faces:
            normal_axis = max(range(3), key=lambda i: abs(f.normal[i]))
            axes = [i for i in range(3) if i != normal_axis]
            if long_axis in axes and axes[0] != long_axis:
                axes.reverse()
            faces.append([v.index for v in f.verts])
            uvs.append([(v.co[axes[0]] + jitter[0], v.co[axes[1]] + jitter[1]) for v in f.verts])
        self.add([m @ v.co for v in bm.verts], faces, uvs, material)
        bm.free()

    def beam(self, start, end, width, height, material, bevel=0.003, up=(0, 0, 1)):
        """A straight member between two points. Ends overlap the joint slightly."""
        a, b = Vector(start), Vector(end)
        axis = (b - a).normalized()
        side = Vector(up).cross(axis)
        if side.length < 1e-4:
            side = Vector((0, 1, 0)).cross(axis)
        side.normalize()
        top = axis.cross(side)
        m = Matrix((axis, side, top)).transposed().to_4x4()
        m.translation = (a + b) / 2
        self.box(None, ((b - a).length + min(width, height) * 0.4, width, height), material, bevel=bevel, matrix=m)

    def lathe(self, profile, material, location=(0, 0, 0), segments=24, smooth=True):
        """Turned part. Splits at sharp corners so shading does not bleed around rims."""
        run = [profile[0]]
        for a, b, c in zip(profile, profile[1:], profile[2:]):
            run.append(b)
            bend = math.atan2(b[1] - a[1], b[0] - a[0]) - math.atan2(c[1] - b[1], c[0] - b[0])
            if abs((bend + math.pi) % (2 * math.pi) - math.pi) > 0.65:
                self._turn(run, material, location, segments, smooth)
                run = [b]
        self._turn(run + [profile[-1]], material, location, segments, smooth)

    def _turn(self, profile, material, location=(0, 0, 0), segments=24, smooth=True):
        if LITE:
            segments = max(8, segments // 2)
        verts, faces, uvs = [], [], []
        n = len(profile)
        for i in range(segments):
            a = 2 * math.pi * i / segments
            for r, z in profile:
                verts.append((location[0] + r * math.cos(a), location[1] + r * math.sin(a), location[2] + z))
        for i in range(segments):
            j = (i + 1) % segments
            for k in range(n - 1):
                faces.append([i * n + k, j * n + k, j * n + k + 1, i * n + k + 1])
                u0, u1 = i / segments, (i + 1) / segments
                uvs.append([(u0, profile[k][1]), (u1, profile[k][1]), (u1, profile[k + 1][1]), (u0, profile[k + 1][1])])
        self.add(verts, faces, uvs, material, smooth)

    def tube(self, start, end, radius, material, segments=14):
        a, b = Vector(start), Vector(end)
        q = (b - a).to_track_quat("Z", "Y")
        length = (b - a).length
        verts, faces, uvs = [], [], []
        for i in range(segments):
            t = 2 * math.pi * i / segments
            for z in (0, length):
                verts.append(a + q @ Vector((radius * math.cos(t), radius * math.sin(t), z)))
        for i in range(segments):
            j = (i + 1) % segments
            faces.append([2 * i, 2 * j, 2 * j + 1, 2 * i + 1])
            uvs.append([(i / segments, 0), (i / segments, 0), (i / segments, length), (i / segments, length)])
        faces += [[2 * i for i in reversed(range(segments))], [2 * i + 1 for i in range(segments)]]
        uvs += [[(0, 0)] * segments, [(0, 0)] * segments]
        self.add(verts, faces, uvs, material, True)

    def cushion(self, center, size, material, rotation=(0, 0, 0), plump=0.55, cuts=7):
        """Upholstery: full in the middle, thin at the seams, with soft corners."""
        m = Matrix.Translation(center) @ Euler(rotation).to_matrix().to_4x4()
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=2)
        cuts = 4 if LITE else cuts
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        for v in bm.verts:
            x, y, z = v.co
            corner = (abs(x) ** 6 + abs(y) ** 6) ** (1 / 6)
            if corner > 1:
                x, y = x / corner, y / corner
            edge = max(abs(x), abs(y))
            thickness = (1 - plump) + plump * math.sqrt(max(0.0, 1 - edge ** 4))
            v.co = (x * size[0] / 2, y * size[1] / 2, z * size[2] / 2 * thickness)
        bm.verts.index_update()
        shift = rng.random() * 9
        self.add([m @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces],
                 [[(v.co.x + shift, v.co.y + v.co.z) for v in f.verts] for f in bm.faces], material, True)
        bm.free()

    def sheet(self, path, width, material, thickness=0.012, dip=0.0, across=5):
        """A stretched surface following (x, z) points, e.g. a woven chair seat and back."""
        rows = []
        for x, z in path:
            rows.append([(x, -width / 2 + width * j / across, z, 1 - (2 * j / across - 1) ** 2) for j in range(across + 1)])
        verts, faces, uvs, n = [], [], [], across + 1
        distance = [0.0]
        for p, q in zip(path, path[1:]):
            distance.append(distance[-1] + math.dist(p, q))
        for side in (0, 1):
            for i, row in enumerate(rows):
                p, q = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
                t = Vector((q[0] - p[0], q[1] - p[1])).normalized()
                nx, nz = t.y, -t.x
                for x, y, z, bow in row:
                    k = dip * bow + side * thickness
                    verts.append((x + nx * k, y, z + nz * k))
        off = len(rows) * n
        for i in range(len(rows) - 1):
            for j in range(across):
                quad = [i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1]
                st = [(distance[i], j * width / across), (distance[i + 1], j * width / across),
                      (distance[i + 1], (j + 1) * width / across), (distance[i], (j + 1) * width / across)]
                faces += [quad, [off + v for v in reversed(quad)]]
                uvs += [st, list(reversed(st))]
        self.add(verts, faces, uvs, material, True)

    def leaf(self, matrix, length, width, material, fold=0.25):
        pts = [(0, 0, 0), (length * 0.45, width / 2, width * fold), (length, 0, -length * 0.12),
               (length * 0.45, -width / 2, width * fold), (length * 0.5, 0, 0)]
        self.add([matrix @ Vector(p) for p in pts], [[0, 4, 1], [1, 4, 2], [0, 3, 4], [3, 2, 4]],
                 [[(0, 0), (0.5, 0), (0.5, 1)], [(0.5, 1), (0.5, 0), (1, 0)], [(0, 0), (0.5, 1), (0.5, 0)], [(0.5, 1), (1, 0), (0.5, 0)]],
                 material, True)

    def mesh(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.verts, [], self.faces)
        layer = me.uv_layers.new(name="metres")
        flat = [c for face in self.uvs for uv in face for c in uv]
        layer.data.foreach_set("uv", flat)
        me.polygons.foreach_set("material_index", self.mats)
        me.polygons.foreach_set("use_smooth", self.smooth)
        for s in self.slots:
            me.materials.append(s)
        me.update()
        return me


def place(mesh, collection, location=(0, 0, 0), yaw=0.0, name=None, scale=1.0):
    ob = bpy.data.objects.new(name or mesh.name, mesh)
    ob.location = location
    ob.rotation_euler = (0, 0, yaw)
    ob.scale = (scale,) * 3
    collection.objects.link(ob)
    return ob


def collection(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c
