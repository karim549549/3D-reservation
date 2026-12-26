"""Builds the rooftop in Blender and renders it.

blender -b --factory-startup -P build.py -- <job> [--mood dusk] [--out DIR] ...
Jobs: test (one camera), stills (front page photos), seats (view from every chair), backdrop, bake (overview model).
"""
import argparse
import math
import os
import sys
import time

import bpy
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import city  # noqa: E402
import materials as mt  # noqa: E402
import meshkit  # noqa: E402
import venue  # noqa: E402

# Sun angles are the real ones for Cairo (30.07 N) at the equinox. Azimuth is clockwise from north.
MOODS = {
    "morning": dict(sun=(125, 48), sky=1.0, exposure=-4.75, lit=0.0, lamp=0.0),
    "day": dict(sun=(243, 34), sky=1.0, exposure=-4.35, lit=0.0, lamp=0.0),
    "dusk": dict(sun=(272, -3.0), sky=1.0, exposure=0.55, lit=0.15, lamp=1.0),
    "night": dict(sun=None, sky=1.0, exposure=0.7, lit=0.2, lamp=1.0),
}


def make_materials(mood):
    s = MOODS[mood]
    glow = s["lamp"]
    M = {
        "red": mt.principled("red", (0.30, 0.018, 0.022), 0.38, Coat_Weight=0.3)[0],
        "white": mt.principled("white", (0.72, 0.68, 0.60), 0.45)[0],
        "teak": mt.wood("teak", (0.13, 0.055, 0.022), (0.40, 0.20, 0.09), 0.45, 0.15),
        "cedar": mt.wood("cedar", (0.22, 0.10, 0.04), (0.50, 0.27, 0.12), 0.55),
        "deck": mt.wood("deck", (0.085, 0.045, 0.028), (0.23, 0.13, 0.08), 0.6),
        "darkwood": mt.wood("darkwood", (0.035, 0.018, 0.010), (0.12, 0.06, 0.032), 0.45, 0.2),
        "weave": mt.weave("weave", (0.36, 0.27, 0.17), (0.20, 0.14, 0.085)),
        "sand": mt.fabric("sand", (0.55, 0.45, 0.32)),
        "green": mt.fabric("green", (0.20, 0.30, 0.05)),
        "linen": mt.fabric("linen", (0.75, 0.71, 0.63), 0.15),
        "canvas": mt.canvas("canvas"),
        "slate": mt.stone("slate", (0.030, 0.032, 0.036), 0.55),
        "granite": mt.stone("granite", (0.012, 0.012, 0.014), 0.16, variation=0.7),
        "tile": mt.stone("tile", (0.028, 0.029, 0.032), 0.22, (0.6, 0.6)),
        "darkwall": mt.stone("darkwall", (0.045, 0.040, 0.036), 0.8),
        "render": mt.stone("render", (0.52, 0.45, 0.35), 0.9),
        "roofing": mt.stone("roofing", (0.35, 0.32, 0.28), 0.95),
        "blind": mt.principled("blind", (0.05, 0.055, 0.06), 0.2)[0],
        "china": mt.principled("china", (0.80, 0.78, 0.73), 0.18, Coat_Weight=0.5)[0],
        "pot": mt.principled("pot", (0.34, 0.015, 0.022), 0.16, Coat_Weight=0.8)[0],
        "soil": mt.stone("soil", (0.03, 0.02, 0.013), 1.0),
        "steel": mt.principled("steel", (0.56, 0.57, 0.58), 0.28, 1.0)[0],
        "mirror": mt.principled("mirror", (0.88, 0.89, 0.88), 0.02, 1.0)[0],
        "glass": mt.glass("glass"),
        "blueglass": mt.glass("blueglass", (0.80, 0.93, 0.96)),
        "greenglass": mt.glass("greenglass", (0.10, 0.32, 0.12)),
        "amberglass": mt.glass("amberglass", (0.75, 0.32, 0.06)),
        "darkglass": mt.glass("darkglass", (0.10, 0.05, 0.03)),
        "pane": mt.pane("pane"),
        "label": mt.principled("label", (0.70, 0.62, 0.46), 0.7)[0],
        "wax": mt.principled("wax", (0.8, 0.74, 0.6), 0.5)[0],
        "shade": mt.shade_fabric("shade", 11 * glow),
        "bulb": mt.emitter("bulb", (1.0, 0.60, 0.28), 150 * glow),
        "flame": mt.emitter("flame", (1.0, 0.45, 0.12), 60 * glow),
        "leaf": mt.leaf("leaf", (0.018, 0.065, 0.010), (0.085, 0.19, 0.025)),
        "stem": mt.principled("stem", (0.12, 0.16, 0.03), 0.5)[0],
        "treeleaf": mt.leaf("treeleaf", (0.018, 0.045, 0.012), (0.07, 0.12, 0.03)),
        "bark": mt.stone("bark", (0.14, 0.10, 0.07), 0.95),
        "hull": mt.principled("hull", (0.62, 0.60, 0.54), 0.5)[0],
        "sail": mt.fabric("sail", (0.78, 0.74, 0.66), 0.0),
        "water": mt.water("water"),
        "ground": mt.stone("ground", (0.17, 0.15, 0.12), 0.95),
        "quay": mt.stone("quay", (0.30, 0.27, 0.22), 0.9, (1.2, 0.6)),
        "asphalt": mt.stone("asphalt", (0.05, 0.05, 0.052), 0.85),
        "paving": mt.stone("paving", (0.30, 0.27, 0.24), 0.85, (0.5, 0.5)),
        "streetlight": mt.emitter("streetlight", (1.0, 0.62, 0.30), 170 * glow),
        "facade": mt.facade("facade", s["lit"], 2.6),
    }
    return M


def lighting(mood):
    s, scene = MOODS[mood], bpy.context.scene
    world = bpy.data.worlds.new("sky")
    scene.world = world
    world.use_nodes = True
    n = mt.Nodes(world.node_tree)
    back = world.node_tree.nodes["Background"]
    if mood in ("morning", "day"):
        sky = n.new("ShaderNodeTexSky")
        kinds = [i.identifier for i in sky.bl_rna.properties["sky_type"].enum_items]
        sky.sky_type = next(k for k in ("MULTIPLE_SCATTERING", "NISHITA", "SINGLE_SCATTERING") if k in kinds)
        sky.sun_elevation = math.radians(s["sun"][1])
        # Sky azimuth 0 is +y (north) and increases clockwise.
        sky.sun_rotation = math.radians(s["sun"][0])
        for key, value in (("aerosol_density", 2.2), ("dust_density", 2.2), ("altitude", 40)):
            if hasattr(sky, key):
                setattr(sky, key, value)
        n.put(back, "Color", sky.outputs[0])
    else:
        # After sunset the light left in the sky comes from below the western horizon.
        d = n.new("ShaderNodeSeparateXYZ", Vector=n.new("ShaderNodeTexCoord").outputs["Generated"])
        up = n.math("MAXIMUM", d.outputs[2], 0.0)
        if mood == "dusk":
            east = n.ramp(up, [(0.0, (0.30, 0.20, 0.23)), (0.10, (0.20, 0.17, 0.26)), (0.32, (0.075, 0.10, 0.22)), (1.0, (0.022, 0.042, 0.13))])
            west = n.ramp(up, [(0.0, (0.95, 0.36, 0.12)), (0.12, (0.55, 0.27, 0.20)), (0.38, (0.11, 0.13, 0.25)), (1.0, (0.022, 0.042, 0.13))])
            side = n.math("ADD", n.math("MULTIPLY", d.outputs[0], -0.5), 0.5, True)
            n.put(back, "Color", n.mix(n.math("POWER", side, 2.0), east, west))
        else:
            n.put(back, "Color", n.ramp(up, [(0.0, (0.050, 0.034, 0.026)), (0.12, (0.018, 0.017, 0.022)), (0.45, (0.0055, 0.0075, 0.016)), (1.0, (0.003, 0.0045, 0.011))]))
    n.put(back, "Strength", s["sky"])
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast" if s["lamp"] else "AgX - Base Contrast"
    scene.view_settings.exposure = s["exposure"]
    if s["lamp"]:
        # Warm downlights hidden in the pergola, as in the restaurant's own photos.
        for x, y in ((-4.9, 5.9), (-8.4, 5.9), (-5.0, -5.6), (-8.5, -5.6), (-6.9, -0.6), (-6.9, 1.8), (-4.4, 0.6)):
            light = bpy.data.lights.new("downlight", "SPOT")
            light.energy, light.color, light.spot_size, light.spot_blend, light.shadow_soft_size = 95, (1.0, 0.66, 0.36), 2.1, 0.9, 0.05
            ob = bpy.data.objects.new("downlight", light)
            ob.location = (x, y, 2.86)
            bpy.context.scene.collection.objects.link(ob)


def setup_cycles(samples, width, height):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    # GitHub's machines have no graphics card, so fall back to the processor: same image, much slower.
    try:
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
    except TypeError:
        pass
    gpu = [d for d in prefs.devices if d.type == "OPTIX"]
    for d in prefs.devices:
        d.use = d in gpu
    c = scene.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "GPU" if gpu else "CPU", samples, True, 0.03
    c.use_denoising, c.denoiser = True, "OPTIX" if gpu else "OPENIMAGEDENOISE"
    print("BUILT for", c.device, flush=True)
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 18, 4, 5, 18, 24
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 2.5
    scene.render.use_persistent_data = True
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88


def camera(location, yaw=0.0, pitch=0.0, fov=60):
    """yaw 0 looks east over the river, positive yaw turns north (left)."""
    data = bpy.data.cameras.new("cam")
    data.angle, data.clip_start, data.clip_end = math.radians(fov), 0.02, 6000
    ob = bpy.data.objects.new("cam", data)
    ob.location = location
    ob.rotation_euler = Euler((math.pi / 2 + math.radians(pitch), 0, -math.pi / 2 + math.radians(yaw)))
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def shoot(path):
    start = time.time()
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"SHOT {os.path.basename(path)} {time.time() - start:.1f}s", flush=True)


def panorama(cam, yaw_limit, down, up):
    cam.data.type = "PANO"
    holder = cam.data if hasattr(cam.data, "panorama_type") else cam.data.cycles
    holder.panorama_type = "EQUIRECTANGULAR"
    holder.longitude_min, holder.longitude_max = math.radians(-yaw_limit), math.radians(yaw_limit)
    holder.latitude_min, holder.latitude_max = math.radians(-down), math.radians(up)


PANO = dict(yaw=95, down=52, up=34)
OVERVIEW_EYE = (-24.0, -6.5, 10.5)
# The overview is seen from outside with the roof off, so lamp-lit moods need more exposure there.
BAKE_BOOST = {"morning": 0.0, "day": 0.0, "dusk": 1.3, "night": 1.5}


STILLS = {
    "hero": (-3.0, -7.4, 1.75, 58, -4, 72),
    "terrace": (-2.9, 7.0, 1.7, -50, -8, 70),
    "garden": (-9.6, 3.6, 1.6, 30, -6, 70),
    "bar": (-9.9, -0.4, 1.7, 8, -5, 66),
    "lounge": (-9.9, -3.2, 1.6, -28, -7, 72),
}


def seats():
    """Every chair as (file key, eye position). Seat numbers follow the layout file."""
    L = venue.LAYOUT
    for t in L["tables"]:
        for i, (dx, dy) in enumerate(L["seats"][t["zone"]]):
            yield f"{t['id']}-{i + 1}", (t["x"] + dx, t["y"] + dy, L["eye"][t["zone"]])


def render_seats(a, mood):
    for key, eye in seats():
        if a.only and key not in a.only.split(","):
            continue
        path = os.path.join(a.out, f"{key}-{mood}{'-360' if a.full_turn else ''}.webp")
        if os.path.exists(path) and not a.only:
            continue  # lets an interrupted run carry on; delete the image to render it again
        cam = camera(eye)
        # Eyes adapt: seats under the roof are exposed for the shade, not for the open sky.
        shaded = mood in ("morning", "day") and not key.startswith("T")
        bpy.context.scene.view_settings.exposure = MOODS[mood]["exposure"] + (0.55 if shaded else 0.0)
        panorama(cam, 180 if a.full_turn else PANO["yaw"], PANO["down"], PANO["up"])
        shoot(path)


def opaque_glass(M):
    """Refraction and metal reflections cannot be baked, so the overview model uses plain tinted stand-ins."""
    for name, color in (("glass", (0.55, 0.6, 0.6)), ("blueglass", (0.22, 0.38, 0.42)), ("greenglass", (0.03, 0.12, 0.05)),
                        ("amberglass", (0.35, 0.13, 0.02)), ("darkglass", (0.03, 0.02, 0.015)), ("mirror", (0.12, 0.13, 0.14)), ("steel", (0.36, 0.37, 0.38))):
        M[name] = mt.principled(name + "-bake", color, 0.35)[0]


def denoised(image, size):
    """Runs a baked texture through the compositor's denoiser."""
    scene = bpy.context.scene
    tree = bpy.data.node_groups.new("denoise", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    source, clean, out = (tree.nodes.new(k) for k in ("CompositorNodeImage", "CompositorNodeDenoise", "NodeGroupOutput"))
    source.image = image
    tree.links.new(source.outputs["Image"], clean.inputs["Image"])
    tree.links.new(clean.outputs["Image"], out.inputs[0])
    scene.compositing_node_group = tree
    scene.render.use_compositing = True
    scene.render.resolution_x = scene.render.resolution_y = size


def bake_overview(a, collections, moods):
    """Joins the venue, bakes its real lighting to textures and exports one GLB."""
    scene = bpy.context.scene
    view = bpy.context.view_layer
    groups = {"solid": [], "foliage": [], "panes": []}
    for ob in [o for c in collections for o in c.objects]:
        kind = "panes" if ob.name.startswith("panes") else "foliage" if ob.name.startswith(("ivy", "palm")) else "solid"
        groups[kind].append(ob)
    made = {}
    for kind, obs in groups.items():
        for o in bpy.data.objects:
            o.select_set(False)
        for o in obs:
            o.data = o.data.copy()
            o.select_set(True)
        view.objects.active = obs[0]
        bpy.ops.object.join()
        made[kind] = view.objects.active
        made[kind].name = kind
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    solid, foliage = made["solid"], made["foliage"]
    for o in bpy.data.objects:
        o.select_set(o is solid)
    view.objects.active = solid
    solid.data.uv_layers.active = solid.data.uv_layers.new(name="bake")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0004, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("BAKE unwrapped", len(solid.data.polygons), "faces", flush=True)

    size = a.atlas
    image = bpy.data.images.new("atlas", size, size, float_buffer=True)
    for m in solid.data.materials:
        node = m.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        m.node_tree.nodes.active = node
    colors = foliage.data.color_attributes.new("light", "FLOAT_COLOR", "POINT")
    foliage.data.color_attributes.active_color = colors
    bake = scene.render.bake
    bake.use_pass_glossy = bake.use_pass_transmission = False
    bake.margin = 4
    scene.cycles.use_denoising = False

    for mood in moods:
        for light in [o for o in bpy.data.objects if o.type == "LIGHT"]:
            bpy.data.objects.remove(light)
        lighting(mood)
        # Same geometry and UVs for every mood; only the emitting materials change.
        relight(mood)
        start = time.time()
        for o in bpy.data.objects:
            o.select_set(o is solid)
        view.objects.active = solid
        bake.target = "IMAGE_TEXTURES"
        bpy.ops.object.bake(type="COMBINED")
        scene.render.image_settings.file_format = "WEBP"
        scene.render.image_settings.quality = 86
        scene.view_settings.exposure = MOODS[mood]["exposure"] + BAKE_BOOST[mood]
        denoised(image, size)
        shoot(os.path.join(a.out, f"atlas-{mood}.webp"))
        scene.compositing_node_group = None
        for o in bpy.data.objects:
            o.select_set(o is foliage)
        view.objects.active = foliage
        bake.target = "VERTEX_COLORS"
        bpy.ops.object.bake(type="COMBINED")
        values = [0.0] * (len(foliage.data.vertices) * 4)
        colors.data.foreach_get("color", values)
        exposure = 2 ** (MOODS[mood]["exposure"] + BAKE_BOOST[mood])
        store = foliage.data.color_attributes.new(f"_{mood}", "FLOAT_COLOR", "POINT")
        store.data.foreach_set("color", [min(1.0, v * exposure) if i % 4 < 3 else 1.0 for i, v in enumerate(values)])
        colors = foliage.data.color_attributes["light"]
        foliage.data.color_attributes.active_color = colors
        print(f"BAKE {mood} {time.time() - start:.0f}s", flush=True)

    foliage.data.color_attributes.remove(foliage.data.color_attributes["light"])
    solid.data.uv_layers.remove(solid.data.uv_layers["metres"])
    for ob in made.values():
        if ob is not solid:
            while ob.data.uv_layers:
                ob.data.uv_layers.remove(ob.data.uv_layers[0])
        ob.data.materials.clear()
        ob.data.materials.append(bpy.data.materials.new(ob.name))
        ob.data.polygons.foreach_set("material_index", [0] * len(ob.data.polygons))
    for o in bpy.data.objects:
        o.select_set(o in made.values())
    bpy.ops.export_scene.gltf(filepath=os.path.join(a.out, "rooftop.glb"), export_format="GLB", use_selection=True, export_yup=True,
                              export_attributes=True, export_animations=False, export_materials="EXPORT")
    print("BAKE exported", flush=True)


def relight(mood):
    glow = MOODS[mood]["lamp"]
    base = {"bulb": 150, "flame": 60, "streetlight": 170}
    for name, strength in base.items():
        bpy.data.materials[name].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = strength * glow
    shade = bpy.data.materials["shade"].node_tree
    socket = shade.nodes["Principled BSDF"].inputs["Emission Strength"]
    socket.links[0].from_node.inputs[1].default_value = 11 * glow


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("job")
    ap.add_argument("--mood", default="dusk")
    ap.add_argument("--out", default=os.path.join(HERE, "out"))
    ap.add_argument("--cam", default="-9.5,-6.9,1.6,38,-6,75", help="x,y,z,yaw,pitch,fov; several separated by /")
    ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--size", default="1280x720")
    ap.add_argument("--no-roof", action="store_true")
    ap.add_argument("--only", default="", help="comma separated seat keys, e.g. T1-1,L2-3")
    ap.add_argument("--mood-list", default="morning,day,dusk,night")
    ap.add_argument("--atlas", type=int, default=4096)
    ap.add_argument("--full-turn", action="store_true", help="seats: render the whole 360 degrees around (use --size 7680x1738)")
    a = ap.parse_args(argv)

    problems = venue.check_layout()
    if problems:
        sys.exit("LAYOUT " + "; ".join(problems))
    start = time.time()
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    M = make_materials(a.mood)
    if a.job == "bake":
        meshkit.LITE = True
        opaque_glass(M)
        M["roofing"] = mt.stone("roofing-bake", (0.10, 0.09, 0.08), 0.95)
    venue_c, roof_c = venue.build(M)
    city.build(M, a.mood in ("dusk", "night"))
    lighting(a.mood)
    roof_c.hide_render = a.no_roof
    print(f"BUILT {time.time() - start:.1f}s", flush=True)
    os.makedirs(a.out, exist_ok=True)
    w, h = map(int, a.size.split("x"))
    setup_cycles(a.samples, w, h)

    if a.job == "test":
        bpy.context.scene.render.image_settings.file_format = "JPEG"
        for i, spec in enumerate(a.cam.split("/")):
            x, y, z, yaw, pitch, fov = map(float, spec.split(","))
            camera((x, y, z), yaw, pitch, fov)
            shoot(os.path.join(a.out, f"test-{a.mood}-{i}.jpg"))
    elif a.job == "stills":
        # Photos for the front page; the hero is taken at every time of day.
        scene = bpy.context.scene
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 90
        for name, (x, y, z, yaw, pitch, fov) in STILLS.items():
            if name != "hero" and a.mood != "dusk":
                continue
            camera((x, y, z), yaw, pitch, fov)
            shoot(os.path.join(a.out, f"{name}-{a.mood}.jpg" if name == "hero" else f"{name}.jpg"))
    elif a.job == "seats":
        render_seats(a, a.mood)
    elif a.job == "backdrop":
        venue_c.hide_render = roof_c.hide_render = True
        panorama(camera(OVERVIEW_EYE), 115, 75, 40)
        shoot(os.path.join(a.out, f"backdrop-{a.mood}.webp"))
    elif a.job == "bake":
        roof_c.hide_render = True
        bake_overview(a, [venue_c], a.mood_list.split(","))


main()
