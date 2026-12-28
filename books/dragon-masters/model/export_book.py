"""Run with Blender: blender -b 'model/Dragon Masters.blend' -P model/export_book.py."""
import base64
import gzip
from pathlib import Path

import bpy

directory = Path(bpy.data.filepath).resolve().parent
collections = [bpy.data.collections[name] for name in (
    'Book',
    *(f'Spread{i:02}' for i in range(1, 9)),
)]
previous = [(c.hide_viewport, c.hide_render) for c in collections]
try:
    for collection in collections:
        collection.hide_viewport = False
        collection.hide_render = False
    target = directory / 'pop-up-book.glb'
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB',
                              export_apply=True, export_extras=True, export_cameras=False,
                              export_lights=False, export_yup=True)
    encoded = base64.b64encode(gzip.compress(target.read_bytes(), mtime=0)).decode('ascii')
    (directory / 'offline-model.js').write_text(f'window.packedBook="{encoded}";\n')
finally:
    for collection, (viewport, render) in zip(collections, previous):
        collection.hide_viewport, collection.hide_render = viewport, render
