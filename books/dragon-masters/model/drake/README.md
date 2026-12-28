# Drake turnaround

Open `dist/drake.html` in a WebGL browser to compare the original sheet with the exported mesh. Drag across the model to rotate. The front, side and rear buttons reset the rotation. The close-up and clay controls are independent. The study is static and separate from the animated cast in `model/figures.glb`.

The Blender 4.5 file packs the reference texture and groups the editable pieces under the figure. The model is one unit tall, facing negative Y in Blender and positive Z after glTF export. Facial color, pupils and fine textile patterns depend on the original artwork. The facial planes, eyelids, hair, hands, clothing and shoes are geometry.

To regenerate from the construction scripts use Blender 4.5 or a Python environment with bpy 4.5 and NumPy. Run both scripts in the same process from the project root. This writes a new copy of both model files, replacing manual edits. The input is the original 1672 × 941 Drake.png in the character directory. Set `DRAGON_CAST_DIR` to override the default path.

```sh
blender --background --factory-startup --python model/drake/sculpt.py --python model/drake/export.py
npm ci --prefix model/src
node model/drake/build.mjs
```

To keep manual edits, export the selected model hierarchy to Drake.glb from Blender, then run just the Node build with the dependencies already installed.
