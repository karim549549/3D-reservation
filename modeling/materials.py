"""Procedural PBR materials. Metals are fully metallic, everything else is not."""
import bpy


class Nodes:
    def __init__(self, tree):
        self.t = tree

    def new(self, kind, **inputs):
        n = self.t.nodes.new(kind)
        for key, value in inputs.items():
            self.put(n, key.replace("_", " "), value)
        return n

    def put(self, node, key, value):
        sock = next(s for s in node.inputs if s.name == key) if isinstance(key, str) else node.inputs[key]
        if isinstance(value, bpy.types.NodeSocket):
            self.t.links.new(value, sock)
        else:
            sock.default_value = value

    def math(self, op, a, b=0.0, clamp=False):
        n = self.t.nodes.new("ShaderNodeMath")
        n.operation, n.use_clamp = op, clamp
        self.put(n, 0, a)
        self.put(n, 1, b)
        return n.outputs[0]

    def ramp(self, fac, stops):
        n = self.t.nodes.new("ShaderNodeValToRGB")
        self.put(n, 0, fac)
        el = n.color_ramp.elements
        while len(el) < len(stops):
            el.new(0.5)
        for e, (pos, color) in zip(el, stops):
            e.position = pos
            e.color = (*color, 1)
        return n.outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        n = self.t.nodes.new("ShaderNodeMix")
        n.data_type, n.blend_type = "RGBA", blend
        self.put(n, 0, fac)
        colors = [s for s in n.inputs if s.type == "RGBA"]
        for sock, v in zip(colors, (a, b)):
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, sock)
            else:
                sock.default_value = (*v, 1)
        return next(s for s in n.outputs if s.type == "RGBA")

    def noise(self, vector, scale, detail=4.0, rough=0.55):
        n = self.new("ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=rough)
        self.put(n, "Vector", vector)
        return n.outputs[0]

    def mapped(self, vector, scale):
        n = self.new("ShaderNodeMapping", Scale=scale)
        self.put(n, "Vector", vector)
        return n.outputs[0]

    def bump(self, height, strength, distance):
        n = self.new("ShaderNodeBump", Strength=strength, Distance=distance)
        self.put(n, "Height", height)
        return n.outputs[0]


def principled(name, color=(0.8, 0.8, 0.8), roughness=0.5, metallic=0.0, **more):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = Nodes(m.node_tree)
    b = m.node_tree.nodes["Principled BSDF"]
    n.put(b, "Base Color", (*color, 1))
    n.put(b, "Roughness", roughness)
    n.put(b, "Metallic", metallic)
    for k, v in more.items():
        n.put(b, k.replace("_", " "), v)
    return m, n, b


def uv(n):
    return n.new("ShaderNodeTexCoord").outputs["UV"]


def wood(name, dark, light, roughness=0.5, coat=0.0):
    m, n, b = principled(name, roughness=roughness, Coat_Weight=coat, Coat_Roughness=0.2)
    v = uv(n)
    warp = n.noise(n.mapped(v, (1.2, 7, 1)), 1.0, 3)
    grain = n.noise(n.mapped(v, (2.2, 55, 1)), 1.0, 7, 0.65)
    pores = n.noise(n.mapped(v, (14, 420, 1)), 1.0, 2)
    tone = n.math("ADD", n.math("MULTIPLY", warp, 0.45), n.math("MULTIPLY", grain, 0.55))
    color = n.ramp(tone, [(0.32, dark), (0.68, light)])
    n.put(b, "Base Color", n.mix(0.35, color, n.ramp(pores, [(0.35, (0.35, 0.3, 0.27)), (0.6, (1, 1, 1))]), "MULTIPLY"))
    n.put(b, "Roughness", n.math("ADD", roughness - 0.12, n.math("MULTIPLY", grain, 0.24)))
    n.put(b, "Normal", n.bump(n.math("ADD", grain, n.math("MULTIPLY", pores, 0.5)), 0.25, 0.0012))
    return m


def weave(name, a, b_color, pitch=0.007):
    m, n, b = principled(name, roughness=0.62)
    v = n.mapped(uv(n), (1 / pitch, 1 / pitch, 1))
    c = n.new("ShaderNodeTexChecker", Scale=1.0)
    n.put(c, "Vector", v)
    s = n.new("ShaderNodeSeparateXYZ")
    n.put(s, 0, v)
    ridge = lambda o: n.math("ABSOLUTE", n.math("SINE", n.math("MULTIPLY", o, 3.14159)))
    height = n.mix(c.outputs[1], n.new("ShaderNodeCombineXYZ", X=ridge(s.outputs[0])).outputs[0], n.new("ShaderNodeCombineXYZ", X=ridge(s.outputs[1])).outputs[0])
    h = n.new("ShaderNodeSeparateXYZ")
    n.put(h, 0, height)
    n.put(b, "Base Color", n.mix(h.outputs[0], tuple(x * 0.25 for x in a), n.mix(c.outputs[1], a, b_color)))
    n.put(b, "Normal", n.bump(h.outputs[0], 0.6, 0.002))
    return m


def fabric(name, color, sheen=0.25):
    m, n, b = principled(name, color, 0.88, Sheen_Weight=sheen, Sheen_Roughness=0.5)
    v = uv(n)
    thread = n.noise(n.mapped(v, (900, 900, 1)), 1.0, 1)
    soft = n.noise(v, 5.0, 4)
    n.put(b, "Base Color", n.mix(0.35, color, n.ramp(n.math("ADD", n.math("MULTIPLY", thread, 0.5), n.math("MULTIPLY", soft, 0.5)), [(0.3, tuple(c * 0.55 for c in color)), (0.7, tuple(min(1, c * 1.25) for c in color))])))
    n.put(b, "Normal", n.bump(n.math("ADD", n.math("MULTIPLY", thread, 0.2), soft), 0.35, 0.006))
    return m


def stone(name, color, roughness, tile=None, variation=0.4):
    m, n, b = principled(name, color, roughness)
    pos = n.new("ShaderNodeNewGeometry").outputs["Position"]
    cloud = n.noise(pos, 2.4, 8, 0.65)
    col = n.mix(variation, color, n.ramp(cloud, [(0.35, tuple(c * 0.5 for c in color)), (0.7, tuple(min(1, c * 1.7) for c in color))]))
    if tile:
        brick = n.new("ShaderNodeTexBrick", Scale=1.0, Mortar_Size=0.0025, Brick_Width=tile[0], Row_Height=tile[1])
        brick.offset = 0
        n.put(brick, "Vector", pos)
        joint = brick.outputs["Factor"] if "Factor" in brick.outputs else brick.outputs[1]
        col = n.mix(joint, col, tuple(c * 0.3 for c in color))
        n.put(b, "Normal", n.bump(n.math("SUBTRACT", 1.0, joint), 0.5, 0.002))
    n.put(b, "Base Color", col)
    n.put(b, "Roughness", n.math("ADD", roughness * 0.8, n.math("MULTIPLY", cloud, roughness * 0.4)))
    return m


def leaf(name, dark, light):
    m, n, b = principled(name, roughness=0.42, Subsurface_Weight=0.0)
    tint = n.new("ShaderNodeNewGeometry").outputs["Random Per Island"]
    color = n.ramp(tint, [(0.0, dark), (1.0, light)])
    n.put(b, "Base Color", color)
    # Thin leaves pass some light through, which is why foliage glows when backlit.
    trans = n.new("ShaderNodeBsdfTranslucent")
    n.put(trans, "Color", n.mix(0.5, color, (0.35, 0.5, 0.08)))
    mix = n.new("ShaderNodeMixShader")
    n.put(mix, 0, 0.3)
    n.t.links.new(b.outputs[0], mix.inputs[1])
    n.t.links.new(trans.outputs[0], mix.inputs[2])
    n.t.links.new(mix.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
    return m


def glass(name, tint=(1, 1, 1), roughness=0.0):
    """Clear to shadow rays, so panes and tumblers do not cast black shadows."""
    m, n, b = principled(name, tint, roughness, Transmission_Weight=1.0, IOR=1.5)
    path = n.new("ShaderNodeLightPath")
    clear = n.new("ShaderNodeBsdfTransparent")
    n.put(clear, "Color", (*[0.92 * c for c in tint], 1))
    mix = n.new("ShaderNodeMixShader")
    n.put(mix, 0, n.math("MAXIMUM", path.outputs["Is Shadow Ray"], path.outputs["Is Diffuse Ray"]))
    n.t.links.new(b.outputs[0], mix.inputs[1])
    n.t.links.new(clear.outputs[0], mix.inputs[2])
    n.t.links.new(mix.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
    return m


def pane(name):
    """Flat glazing: transparent with a Fresnel reflection, no needless refraction."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = Nodes(m.node_tree)
    m.node_tree.nodes.remove(m.node_tree.nodes["Principled BSDF"])
    clear = n.new("ShaderNodeBsdfTransparent", Color=(0.95, 0.975, 0.965, 1))
    shine = n.new("ShaderNodeBsdfGlossy", Roughness=0.0)
    f = n.new("ShaderNodeFresnel", IOR=1.5)
    mix = n.new("ShaderNodeMixShader")
    # Reflect on entry only. Otherwise light looks trapped inside the thin box at steep angles.
    front = n.math("SUBTRACT", 1.0, n.new("ShaderNodeNewGeometry").outputs["Backfacing"])
    n.put(mix, 0, n.math("MULTIPLY", f.outputs[0], front))
    n.t.links.new(clear.outputs[0], mix.inputs[1])
    n.t.links.new(shine.outputs[0], mix.inputs[2])
    n.t.links.new(mix.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
    return m


def shade_fabric(name, glow):
    m, n, b = principled(name, (0.86, 0.78, 0.62), 0.9)
    stripe = n.math("ABSOLUTE", n.math("SINE", n.math("MULTIPLY", n.new("ShaderNodeSeparateXYZ", Vector=uv(n)).outputs[0], 3.14159 * 46)))
    n.put(b, "Emission Color", (1.0, 0.62, 0.3, 1))
    # The lamp lights the table at full power but is shown dimmer, as an exposed photo would hold it.
    seen = n.math("SUBTRACT", 1.0, n.math("MULTIPLY", n.new("ShaderNodeLightPath").outputs["Is Camera Ray"], 0.86))
    power = n.math("MULTIPLY", n.math("ADD", 0.7, n.math("MULTIPLY", stripe, 0.4)), seen)
    n.put(b, "Emission Strength", n.math("MULTIPLY", power, glow))
    return m


def canvas(name):
    """Stretched roof fabric: bounces about half the daylight and lets a third through, diffused."""
    m, n, b = principled(name, (0.82, 0.79, 0.72), 0.9)
    through = n.new("ShaderNodeBsdfTranslucent", Color=(0.95, 0.90, 0.80, 1))
    mix = n.new("ShaderNodeMixShader")
    n.put(mix, 0, 0.45)
    n.t.links.new(b.outputs[0], mix.inputs[1])
    n.t.links.new(through.outputs[0], mix.inputs[2])
    n.t.links.new(mix.outputs[0], m.node_tree.nodes["Material Output"].inputs[0])
    return m


def emitter(name, color, strength):
    m, n, b = principled(name, (0, 0, 0))
    n.put(b, "Emission Color", (*color, 1))
    n.put(b, "Emission Strength", strength)
    return m


def water(name):
    """River water: IOR 1.333 over a dark silty body, rippled by wind at three scales."""
    m, n, b = principled(name, (0.018, 0.034, 0.028), 0.04, IOR=1.333)
    pos = n.new("ShaderNodeNewGeometry").outputs["Position"]
    swell = n.noise(n.mapped(pos, (0.16, 0.07, 0.1)), 1.0, 3)
    chop = n.noise(n.mapped(pos, (0.9, 0.45, 0.5)), 1.0, 4)
    ripple = n.noise(n.mapped(pos, (3.4, 2.1, 1)), 1.0, 2)
    height = n.math("ADD", n.math("MULTIPLY", swell, 0.55), n.math("ADD", n.math("MULTIPLY", chop, 0.16), n.math("MULTIPLY", ripple, 0.035)))
    n.put(b, "Normal", n.bump(height, 1.0, 0.8))
    return m


def facade(name, lit, glow):
    """Buildings carry UVs in metres, so windows are 1.5 m wide on 3.3 m floors at any size."""
    m, n, b = principled(name, roughness=0.75)
    s = n.new("ShaderNodeSeparateXYZ", Vector=uv(n))
    tint = n.new("ShaderNodeVertexColor")
    tint.layer_name = "tint"
    u, v = n.math("DIVIDE", s.outputs[0], 3.1), n.math("DIVIDE", s.outputs[1], 3.3)
    fu, fv = n.math("FRACT", u), n.math("FRACT", v)
    inside = lambda x, lo, hi: n.math("MULTIPLY", n.math("GREATER_THAN", x, lo), n.math("LESS_THAN", x, hi))
    window = n.math("MULTIPLY", inside(fu, 0.17, 0.83), inside(fv, 0.24, 0.82))
    window = n.math("MULTIPLY", window, n.math("GREATER_THAN", s.outputs[1], 0.0))
    cell = n.new("ShaderNodeCombineXYZ", X=n.math("FLOOR", u), Y=n.math("FLOOR", v), Z=n.math("MULTIPLY", tint.outputs[1], 1.0))
    white = n.new("ShaderNodeTexWhiteNoise", Vector=cell.outputs[0])
    pos = n.new("ShaderNodeNewGeometry").outputs["Position"]
    grime = n.noise(n.mapped(pos, (0.08, 0.08, 0.03)), 1.0, 6)
    wall = n.mix(0.5, tint.outputs[0], n.ramp(grime, [(0.3, (0.45, 0.42, 0.38)), (0.7, (1, 1, 1))]), "MULTIPLY")
    n.put(b, "Base Color", n.mix(window, wall, (0.035, 0.045, 0.055)))
    n.put(b, "Roughness", n.math("SUBTRACT", 0.8, n.math("MULTIPLY", window, 0.68)))
    on = n.math("MULTIPLY", window, n.math("LESS_THAN", white.outputs[0], lit))
    n.put(b, "Emission Color", n.ramp(white.outputs[1], [(0.2, (1, 0.5, 0.2)), (0.6, (1, 0.72, 0.42)), (0.9, (0.8, 0.9, 1))]))
    n.put(b, "Emission Strength", n.math("MULTIPLY", on, n.math("MULTIPLY", glow, n.math("ADD", 0.15, n.math("POWER", n.new("ShaderNodeSeparateXYZ", Vector=white.outputs[1]).outputs[2], 2.0)))))
    return m
