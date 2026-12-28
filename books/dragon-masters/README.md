# Eye of the Earthquake Dragon

An interactive English pop-up book in eight spreads, adapted from the supplied first two chapters. Open [index.html](index.html) in a modern browser, or run the following command from the repository root and visit [the reader](http://127.0.0.1:4173/books/dragon-masters/#1).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

## Reading

In the WebGL edition, drag horizontally, scrub the bottom rail, or use the arrow keys to turn a leaf. Select **Contents** to jump to any of the eight spreads. Drag the tabletop to orbit the book, use the scroll wheel to zoom or hold Shift while dragging to orbit from the page. **Reset view** returns to the reading angle. The arrows and contents work in either mode. **Field note** opens the clue for the spread. **Read this page** opens the longer adaptation. Inside that panel, **Read original manuscript** shows the corresponding passage, including incomplete lines in the supplied manuscript.

The WebGL reader combines an articulated SVG cast of children, wizards and dragons, a local GLB file for the stage, and additional scenery built in Three.js. The book also has a printed HTML edition for browsers without WebGL. Both editions work offline.

On the last spread, tap the map and find the eye. A first miss reveals a hint. **Let Jean show me** and the keyboard-accessible eye target both complete the scene.

## Opening spread

Select **Listen to the story**, Worm, or the engraved spell wheel to play the opening passage from the manuscript. The 44-second Sound recording uses separate voices for the narrator, Drake and Worm. The captions identify their turns. Worm replies through the Dragon Stone while his mouth stays still. Its playback clock drives the captions, the arrival of all eight travellers, each named pair’s gesture and Drake’s exchange with Worm. Pause or resume with the same control. At the end, the reader turns one leaf and stops at the next spread. The standalone file includes the narration.

Drag the green tabletop to orbit all the way around the book. Drag a door by its handle to swing it on its hinge. Drag paper to turn a leaf. The spell wheel, figures and gate follow their leaf during the turn.

## Standalone edition

Run `npm ci` and `npm run standalone` from `model/src`. The resulting `dist/Dragon-Masters.html` includes all reader scripts, the bound book, SVG puppets, opening audio and printed edition. Open it directly in a current browser. The file can be copied on its own. The regular `index.html` still uses its sibling folders.

## Editing the stage

The browser adds a second layer of editable scenery to the Blender base. [scenery.js](model/src/scenery.js) builds the training hall, lamp rings, cavern walls, crystal clusters and classroom wings as meshes mounted to the leaves. It also adjusts cast placement and prop orientation. These additions are visible in the reader and standalone edition. The Blender and GLB files include the training room conversation on spread three. Edit the browser additions in this module and rebuild the bundle. Keep the named mounts and puppet names intact when editing the Blender base.

Open [Dragon Masters.blend](model/Dragon%20Masters.blend) in Blender 4.5 or later. All illustration and material images are packed into the file. The reading camera and studio lights are included.

- **Book** contains the leather boards, curved paper gatherings, linen binding stitches and silk bookmark.
- **Spread01** through **Spread08** each contain two page mounts. Expand **RightMount_Spread04** to select the printed right leaf, doorway, chandelier, document coffer or magic circle. Rotate the mount about its local Blender Y axis to move the paper and its attached artwork together. Undo the rotation to return to the reading position.
- Each mount carries the geometry for that illustration. Within **MagicCircle**, the raised glyphs, seal rings, crystal shell and filaments are separately editable. Repeated architectural details share mesh data. Use Blender’s *Make Single User* action before changing a mesh for just one illustration.
- The file opens on the first spread. For the binding scene, disable the **Spread01** collection and enable **Spread04** using the viewport and render toggles. Keep the **Book** collection enabled. The paper rig uses the custom property **paper_role** on the two mounts, printed sheets, crystal and seal.

The arrival and binding compositions follow the supplied 魔法阵.png and 法师围困紫晶魔球.png references. The terrain and captions are printed on the curved leaves. The browser pairs the current right leaf with the next left leaf as the two faces of a turning sheet. As that sheet curls, the figure mounts follow the local tangent and the hinged scenery folds toward the paper. Reverse dragging retraces the same motion.

Save your edits, then regenerate both browser copies from this book’s directory using Blender's command-line executable.

```sh
blender -b "model/Dragon Masters.blend" -P model/export_book.py
```

[pop-up-book.glb](model/pop-up-book.glb) is the portable geometry and material export. It contains the bound book and eight complete spreads. A general-purpose GLB viewer will initially show all spreads together. The reader selects the appropriate groups for each spread. The offline script contains a compressed copy of exactly the same GLB for browsers opening a local HTML file.

[story.js](story.js) contains the English adaptation. [source.js](source.js) contains the supplied passages. The renderer is in [viewer.js](model/src/viewer.js). The two-sided page turn and hinged mounts are in [folios.js](model/src/folios.js). To rebuild the renderer after changing it, run `npm install` and `npm run build` in `model/src`. No build step is needed to read the book.

Interaction reference: [The Folded Atlas](https://rosy-wisdom-dw86.here.now/).

## First-spread visual goal

The first spread is the active visual acceptance target. Compare every iteration
against [The Folded Atlas](https://rosy-wisdom-dw86.here.now/) before moving on
to later spreads. Keep the comparison focused on the qualities that make the
reference read as a paper pop-up scene:

* characters and animals use separately visible cards with believable hinge
  points for heads, wings, tails, legs and other moving parts;
* buildings and scenery reveal front-to-back layers, card thickness and clear
  occlusion relationships;
* the silhouettes remain readable at the default reading angle and while the
  book is rotated;
* idle motion supports the paper construction, including bird-like wing beats,
  small head or prop movement and stable planted feet.

After each visual pass, review the live first spread at reading distance, check
the rotated view, run the acceptance tests and repeat the comparison until the
first spread is satisfactory. Do not treat passing tests as the end of this
visual loop.

## Cast scale and interaction

The nine human characters in the WebGL book use layered paper artwork. [cast-art.js](model/src/cast-art.js) contains the silhouettes, clothes, faces and colours. Each pattern is 200 units high from crown to sole. [paper-cast.js](model/src/paper-cast.js) packs the parts into a shared texture, mounts the head, eyes, sleeves and boots on separate pivots, and animates their gestures. The hooded wizards’ faces are inferred from rear references. [limbs.js](model/src/limbs.js) solves arm motion in the plane of each paper figure. [puppets.js](model/src/puppets.js) coordinates their gestures with the book, stone, globe and map.

To edit a person, change the pattern and rebuild the reader. The source illustrations and Blender are unnecessary for this step.

```sh
cd model/src
npm ci
npm run standalone
```

The four dragons have five editable [SVG sheets](assets/dragons), including stretched and coiled poses for Worm. Each top-level group is a separate piece. Keep its opening and closing tags on their own lines. The four values in `data-box` give the top left, width and height of the printed area. The first two values in `data-pin` locate the hinge in the drawing. The third is the depth of that layer. The head follows the neck and the eyes follow the head through `data-parent`. Update the bounds if a drawing grows, then rebuild with the commands above.

[paper-dragon-splits.js](model/src/paper-dragon-splits.js) places each pin, joins the paper pieces and animates the wings, eyes, head and tail. [opening-pose.js](model/src/opening-pose.js) keeps each pair's position, lighting and gesture in sync with the audio. The sculpted studies in [figures.glb](model/figures.glb) remain available separately and are excluded from the reader.

Tap a character, dragon, map or spell circle directly. Wings flex, heads nod and tails sweep independently of the leaf fold. Each spread also provides a keyboard-operable button for its main scene action. Drag the paper to turn a page or drag the background to orbit the book. Reduced-motion preferences suppress idle gestures and camera parallax.

Each spread’s action, active figures and verbatim English excerpt are defined together in story.js. On spread three Rori reports the theft and Jean responds. The keys remain with Maldred. The Naga is only mentioned in these chapters. Its scales and eye first appear in chapter nine. Maldred stays still during the binding spell. Griffith reads the rhyme in the classroom before Jean identifies the eye on the final map.

## Character acceptance

Run `node --test model/src/*.test.mjs` from this book’s directory. Paper tests check independent joints, texture coordinates, Drake’s reach, boot placement and a motionless Maldred. The GLB tests cover the archived studies and the offline model. Review the live book at reading distance after each visual change.

* Check hair, eyes, costume, stone and paper edges in the opening scene and on spread three. Look for overlap with flames, dragons and other characters.
* Watch Drake touch the stone, Rori report the theft, the wizards cast, Darma present the map, Griffith read and Jean point. The props should leave faces visible. Check the sleeves through the full bend.
* Turn forward and back, pause at the spine and check how each card folds. Orbit to both limits. Test the touch targets on a phone and the keyboard actions in reduced motion.
