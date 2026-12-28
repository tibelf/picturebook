# The Bell of Lantern Valley

Open `index.html` in a WebGL 2 browser. It includes the entire book and runs offline. Without WebGL the English reading edition remains available. Sound begins on the first gesture.

Drag the desk or empty paper to turn the book. Pinch or scroll to zoom. Double-tap the background to reset the camera. Touch the bell or pull ring to reveal the signs. Either sign can be inspected. The red bookmark restarts the scene.

Keyboard controls include arrow keys for the view, + and − for zoom, Home for camera reset, Enter for the bell, 1 and 2 for the signs, M to mute and R to reread.

## Build

Run `npm ci` and then `npm run build` in this directory. The build writes the standalone book to `index.html` and `dist/The-Bell-of-Lantern-Valley.html`. The Three.js license is included in each copy.

Editable geometry and rigs live in `src/`. The book, gate, island, valley, post office and actors each have their own modules. The reading text and fallback are in `page.html`. The runtime uses Web Audio to synthesize the environmental sounds and effects.

## Review

From a fresh open, wait for the lighthouse to go dark and the text to reach the bell. Rotate behind the book and check that neither sign is visible. Return to the front, try the mailbox and lanterns, then ring the bell. The two signs should unfold once, even on rapid taps. Inspect each sign and check that the gate stays closed. Pull the ribbon to restart. Repeat at a narrow viewport and check the text below the scene.
