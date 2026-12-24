# Eye of the Earthquake Dragon

An interactive English pop-up book in eight spreads, adapted from the supplied first two chapters. Open [index.html](index.html) in a modern browser, or run the following command from the project directory and visit [the reader](http://127.0.0.1:4173/#1).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

## Reading

Drag horizontally or use the arrow keys to turn a leaf. **Explore in 3D** switches dragging to camera rotation and enables scroll or pinch zoom. **Reset view** returns to the reading angle. **Finish exploring** restores page dragging. The arrows and contents work in either mode. **Field note** opens the clue for the spread. **Read original** shows the corresponding passage, including incomplete lines in the supplied manuscript.

The WebGL edition renders the book, masonry, floor, spell circle, globe, library, caves, and die-cut standees from the local model. The book also has a printed HTML edition for browsers without WebGL. Both editions work offline.

## Editing the stage

Open [Dragon Masters.blend](model/Dragon%20Masters.blend) in Blender 4.5 or later. All illustration and material images are packed into the file. The reading camera and studio lights are included.

- **Book** contains the leather boards, curved paper gatherings, linen binding stitches and silk bookmark.
- **Spread01** through **Spread08** each contain two page mounts. Expand **RightMount_Spread04** to select the printed right leaf, doorway, chandelier, document coffer or magic circle. Rotate the mount about its local Blender Y axis to move the paper and its attached artwork together. Undo the rotation to return to the reading position.
- Each mount carries the geometry for that illustration. Within **MagicCircle**, the raised glyphs, seal rings, crystal shell and filaments are separately editable. Repeated architectural details share mesh data. Use Blender’s *Make Single User* action before changing a mesh for just one illustration.
- The file opens on the first spread. For the binding scene, disable the **Spread01** collection and enable **Spread04** using the viewport and render toggles. Keep the **Book** collection enabled. The paper rig uses the custom property **paper_role** on the two mounts, printed sheets, crystal and seal.

The arrival and binding compositions follow the supplied 魔法阵.png and 法师围困紫晶魔球.png references. The terrain and captions are printed on the curved leaves. The browser pairs the current right leaf with the next left leaf as the two faces of a turning sheet. As that sheet curls, the card feet follow the local tangent and the hinged scenery folds toward the paper. Reverse dragging retraces the same motion.

Save your edits, then regenerate both browser copies from the project directory using Blender's command-line executable.

```sh
blender -b "model/Dragon Masters.blend" -P model/export_book.py
```

[pop-up-book.glb](model/pop-up-book.glb) is the portable geometry and material export. It contains the bound book and eight complete spreads. A general-purpose GLB viewer will initially show all spreads together. The reader selects the appropriate groups for each spread. The offline script contains a compressed copy of exactly the same GLB for browsers opening a local HTML file.

[story.js](story.js) contains the English adaptation. [source.js](source.js) contains the supplied passages. The renderer is in [viewer.js](model/src/viewer.js). The two-sided page turn and hinged mounts are in [folios.js](model/src/folios.js). To rebuild the renderer after changing it, run `npm install` and `npm run build` in `model/src`. No build step is needed to read the book.

Interaction reference: [The Folded Atlas](https://rosy-wisdom-dw86.here.now/).

## Cast scale and interaction

The four children measure 1.10 units from foot to crown on every appearance. Hulda measures 2.16 and the adult male figures 2.24. Dragons retain their different silhouettes. Vulcan is 3.20 units tall including his wings. The long-bodied Worm and Naga are staged primarily by length. The cast has textured front and rear relief surfaces with physical depth.

The illustrated arm and leg segments pivot on nested shoulder, elbow, hip and knee pins. In Blender, rotate an upper pin to move the whole limb, or its lower pin to bend just the forearm or shin. The browser poses these pins in [limbs.js](model/src/limbs.js).

Tap a character, dragon, map or spell circle directly. Wings flex, heads nod and tails sweep independently of the leaf fold. Each spread also provides a keyboard-operable button for its main scene action. A drag turns the page or orbits the book in exploration mode. Reduced-motion preferences suppress idle gestures and camera parallax.

Each spread’s action, active figures and verbatim English excerpt are defined together in story.js. The Naga earthquake illustrates the historical account on spread three. Maldred stays still during the binding spell. Griffith reads the rhyme in the classroom before Jean identifies the eye on the final map.
