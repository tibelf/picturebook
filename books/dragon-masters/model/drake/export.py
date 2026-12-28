from pathlib import Path

import bpy
from mathutils import Vector

out = Path(__file__).resolve().parent
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(out / "Drake.glb"),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_cameras=False,
    export_lights=False,
    export_image_format="AUTO",
)
bpy.ops.object.select_all(action="DESELECT")
scene = bpy.context.scene
for name, where, power, radius in [
    ("Window", (-2, -3, 3), 130, 3),
    ("Fill", (2, -3, 2), 70, 4),
    ("Rim", (2, 1, 3), 220, 2),
]:
    bpy.ops.object.light_add(type="AREA", location=where)
    o = bpy.context.object
    o.name = name
    o.data.energy = power
    o.data.shape = "DISK"
    o.data.size = radius
    o.rotation_euler = (
        (Vector((0, 0, 0.5)) - o.location).to_track_quat("-Z", "Y").to_euler()
    )
for name, where in [
    ("Front", (0, -3, 0.5)),
    ("Profile", (3, 0, 0.5)),
    ("Back", (0, 3, 0.5)),
]:
    bpy.ops.object.camera_add(location=where)
    o = bpy.context.object
    o.name = name
    o.data.type = "ORTHO"
    o.data.ortho_scale = 1.14
    o.rotation_euler = (
        (Vector((0, 0, 0.5)) - o.location).to_track_quat("-Z", "Y").to_euler()
    )
scene.camera = bpy.data.objects["Front"]
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (0.68, 0.64, 0.56)
scene.render.resolution_x = 850
scene.render.resolution_y = 1200
scene.view_settings.view_transform = "Standard"
bpy.context.preferences.filepaths.save_version = 0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            v = area.spaces.active
            v.region_3d.view_perspective = "CAMERA"
            v.shading.color_type = "TEXTURE"
            v.overlay.show_overlays = False
bpy.ops.wm.save_as_mainfile(filepath=str(out / "Drake.blend"))
