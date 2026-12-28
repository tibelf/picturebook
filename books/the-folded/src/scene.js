import * as THREE from 'three';
import reminderIconSvg from '../assets/art/reminder-icon.svg';
import notesIconSvg from '../assets/art/notes-icon.svg';
import {
  createMaterialLibrary,
  createCoverTexture,
  createLeftPageTexture,
  createRightPageTexture,
  createSignFaceTexture,
} from './paper-materials.js';
import { createPipPuppet, createWrenPuppet } from './puppets.js';
import { computePopUpFold, getSignCavityVisibility, STAGES } from './state.js';

export const PAGE_W = 4.6;
export const PAGE_H = 6.2;

function addBackStrut(parent, x, y, z, w, h, mat) {
  const strut = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), mat);
  strut.position.set(x, y, z);
  strut.rotation.x = 0.36;
  strut.castShadow = true;
  strut.receiveShadow = true;
  parent.add(strut);
  return strut;
}

export function createBookScene(scene) {
  const mats = createMaterialLibrary();
  const pickables = [];

  function registerPickable(mesh, target, meta = {}) {
    mesh.userData.pickTarget = target;
    Object.assign(mesh.userData, meta);
    pickables.push(mesh);
    return mesh;
  }

  // --- Studio Lights ---
  const hemiLight = new THREE.HemisphereLight(0xfde4c8, 0x3b3556, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffb878, 1.95);
  sunLight.position.set(-5.5, 7.2, 4.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 6.5;
  sunLight.shadow.camera.bottom = -6.5;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x8b94d9, 0.55);
  rimLight.position.set(5.5, 4.5, -5.0);
  scene.add(rimLight);

  // --- Tabletop ---
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x221f2d,
    roughness: 0.94,
    metalness: 0.04,
  });
  const table = new THREE.Mesh(new THREE.PlaneGeometry(42, 32), tableMat);
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.14;
  table.receiveShadow = true;
  scene.add(table);

  // --- Book Chassis ---
  const bookRoot = new THREE.Group();
  scene.add(bookRoot);

  const coverBoardMat = new THREE.MeshStandardMaterial({
    color: 0x272b44,
    roughness: 0.85,
    metalness: 0.08,
  });

  // Back cover + right page stack
  const backCover = new THREE.Mesh(
    new THREE.BoxGeometry(PAGE_W + 0.24, 0.08, PAGE_H + 0.28),
    coverBoardMat
  );
  backCover.position.set(PAGE_W * 0.5 + 0.08, -0.09, 0);
  backCover.receiveShadow = true;
  backCover.castShadow = true;
  bookRoot.add(backCover);

  const rightStack = new THREE.Mesh(
    new THREE.BoxGeometry(PAGE_W, 0.06, PAGE_H),
    mats.creamPaper
  );
  rightStack.position.set(PAGE_W * 0.5, -0.02, 0);
  rightStack.receiveShadow = true;
  bookRoot.add(rightStack);

  const rightPageTex = createRightPageTexture();
  const rightPageMat = new THREE.MeshStandardMaterial({
    map: rightPageTex,
    roughness: 0.9,
    metalness: 0.01,
  });
  const rightPageSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(PAGE_W, PAGE_H),
    rightPageMat
  );
  rightPageSurface.rotation.x = -Math.PI / 2;
  rightPageSurface.position.set(PAGE_W * 0.5, 0.012, 0);
  rightPageSurface.receiveShadow = true;
  bookRoot.add(rightPageSurface);

  // Cloth spine
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, PAGE_H + 0.28, 16),
    coverBoardMat
  );
  spine.rotation.x = Math.PI / 2;
  spine.position.set(0, -0.03, 0);
  spine.castShadow = true;
  bookRoot.add(spine);

  // --- Front Cover + Left Page (Hinged at spine x=0) ---
  const coverPivot = new THREE.Group();
  coverPivot.position.set(0, 0.02, 0);
  bookRoot.add(coverPivot);

  const coverOuterTex = createCoverTexture();
  const coverOuterMat = new THREE.MeshStandardMaterial({
    map: coverOuterTex,
    roughness: 0.78,
    metalness: 0.1,
  });
  const frontCoverMaterials = [
    coverBoardMat,
    coverBoardMat,
    coverOuterMat, // +y top face when closed
    coverBoardMat,
    coverBoardMat,
    coverBoardMat,
  ];
  const frontCover = new THREE.Mesh(
    new THREE.BoxGeometry(PAGE_W + 0.24, 0.075, PAGE_H + 0.28),
    frontCoverMaterials
  );
  frontCover.position.set(PAGE_W * 0.5 + 0.08, 0.055, 0);
  frontCover.castShadow = true;
  frontCover.receiveShadow = true;
  registerPickable(frontCover, 'cover');
  coverPivot.add(frontCover);

  // Inner left page stack + printed surface (facing -y locally, becomes +y when opened by PI)
  const leftStack = new THREE.Mesh(
    new THREE.BoxGeometry(PAGE_W, 0.045, PAGE_H),
    mats.creamPaper
  );
  leftStack.position.set(PAGE_W * 0.5, -0.005, 0);
  leftStack.receiveShadow = true;
  coverPivot.add(leftStack);

  const leftPageTex = createLeftPageTexture();
  const leftPageMat = new THREE.MeshStandardMaterial({
    map: leftPageTex,
    roughness: 0.9,
    metalness: 0.01,
  });
  const leftPageSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(PAGE_W, PAGE_H),
    leftPageMat
  );
  leftPageSurface.rotation.x = Math.PI / 2;
  leftPageSurface.rotation.z = Math.PI;
  leftPageSurface.position.set(PAGE_W * 0.5, -0.03, 0);
  leftPageSurface.receiveShadow = true;
  coverPivot.add(leftPageSurface);

  // Left pop-up mount (local -y is UP when coverPivot.rotation.z === Math.PI)
  const leftPopRoot = new THREE.Group();
  leftPopRoot.position.set(0, -0.03, 0);
  leftPopRoot.scale.set(1, -1, 1); // local +y inside leftPopRoot points UP when book is open!
  // Wait: if coverPivot rotates by PI around Z, local (x, y, z) -> (-x, -y, z).
  // With leftPopRoot.scale.y = -1, local +y inside leftPopRoot becomes (-1)*(-1) = +y world!
  // Wait: negative scale flips winding order unless we rotate instead!
  // Better: rotate leftPopRoot by PI around Z? No, if we rotate around Z by PI, then local +x -> -x (back toward spine), local +y -> -y (up!).
  // Let's check: Rz(PI) on coverPivot + Rz(PI) on leftPopRoot = Rz(2*PI) = identity!
  // If we want leftPopRoot to stand UP when open AND have +x go right (toward spine) without negative scale:
  // Let's use rotation.z = Math.PI on leftPopRoot, and position it at x = PAGE_W (Wait: if x=0 is spine, Rz(PI) maps local x to -x in coverPivot).
  // Simpler: don't use negative scale! Just place leftPopRoot with rotation.x = Math.PI (flips Y and Z, preserves right-handedness!).
  // Check: coverPivot Rz(PI) maps (x, y, z) -> (-x, -y, z).
  // leftPopRoot Rx(PI) maps (lx, ly, lz) -> (lx, -ly, -lz).
  // Combined: (lx, ly, lz) -> (-lx, +ly, -lz)!
  // So lx in [0..4.6] maps to world x in [0..-4.6] (left page!), ly > 0 maps to world y > 0 (UP!), and lz maps to -z!
  leftPopRoot.scale.set(1, 1, 1);
  leftPopRoot.rotation.x = Math.PI;
  coverPivot.add(leftPopRoot);

  // Right pop-up mount (sits directly on rightPageSurface at y = 0.012)
  const rightPopRoot = new THREE.Group();
  rightPopRoot.position.set(0, 0.012, 0);
  bookRoot.add(rightPopRoot);

  // =========================================================================
  // LEFT PAGE POP-UPS: Dusk Sky, Sea Waves, Island Cliff & Extinguished Lighthouse
  // =========================================================================
  const leftDuskGroup = new THREE.Group();
  leftPopRoot.add(leftDuskGroup);

  const leftSky = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 2.3, 0.045),
    mats.duskArchBack
  );
  leftSky.position.set(2.3, 1.15, 2.15); // Note: lz = +2.15 -> world z = -2.15 (rear!)
  leftSky.castShadow = true;
  leftSky.receiveShadow = true;
  leftDuskGroup.add(leftSky);
  addBackStrut(leftDuskGroup, 2.3, 0.65, 2.45, 0.28, 1.2, mats.creamPaper);

  const leftRidge = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 1.35, 5),
    mats.valleyHill
  );
  leftRidge.position.set(1.55, 0.66, 1.45);
  leftRidge.scale.set(1.2, 1, 0.28);
  leftRidge.castShadow = true;
  leftRidge.receiveShadow = true;
  leftDuskGroup.add(leftRidge);

  // Folded sea wave strips (lz < 0 -> world z > 0 front edge)
  const waveMeshes = [];
  for (let i = 0; i < 3; i++) {
    const wave = new THREE.Mesh(
      new THREE.BoxGeometry(3.8 - i * 0.35, 0.22 + i * 0.06, 0.04),
      i % 2 === 0 ? mats.seaWaveFront : mats.seaWaveBack
    );
    wave.position.set(2.2, 0.11 + i * 0.03, -2.35 + i * 0.25);
    wave.castShadow = true;
    wave.receiveShadow = true;
    leftPopRoot.add(wave);
    waveMeshes.push(wave);
  }

  // Island Cliff & Extinguished Lighthouse (lx = 3.05 -> world x = -3.05, lz = 0.35 -> world z = -0.35)
  const lighthouseFoldGroup = new THREE.Group();
  lighthouseFoldGroup.position.set(3.05, 0, 0.35);
  leftPopRoot.add(lighthouseFoldGroup);

  const cliff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 1.02, 0.62, 7),
    mats.cliffPaper
  );
  cliff.position.set(0, 0.31, 0);
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  lighthouseFoldGroup.add(cliff);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 1.65, 8),
    mats.lighthouseBody
  );
  tower.position.set(0, 1.42, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;
  registerPickable(tower, 'lighthouse');
  lighthouseFoldGroup.add(tower);

  const balcony = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.32, 0.09, 8),
    mats.darkRoof
  );
  balcony.position.set(0, 2.26, 0);
  balcony.castShadow = true;
  lighthouseFoldGroup.add(balcony);

  // Open octagonal lantern room (strictly unlit dark core!)
  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.32, 8),
    new THREE.MeshStandardMaterial({
      color: 0x1e2030,
      roughness: 0.7,
      metalness: 0.1,
    })
  );
  lanternRoom.position.set(0, 2.46, 0);
  lanternRoom.castShadow = true;
  registerPickable(lanternRoom, 'lighthouse');
  lighthouseFoldGroup.add(lanternRoom);

  const lighthouseCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.34, 8),
    mats.darkRoof
  );
  lighthouseCap.position.set(0, 2.79, 0);
  lighthouseCap.castShadow = true;
  registerPickable(lighthouseCap, 'lighthouse');
  lighthouseFoldGroup.add(lighthouseCap);

  // Smoke wisps from extinguished lighthouse
  const smokeWisps = [];
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2cc,
    roughness: 0.95,
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(
      new THREE.TorusGeometry(0.08 + i * 0.02, 0.025, 6, 12),
      smokeMat.clone()
    );
    wisp.position.set(0, 2.95 + i * 0.22, 0);
    wisp.visible = false;
    lighthouseFoldGroup.add(wisp);
    smokeWisps.push({ mesh: wisp, phase: i * 0.25 });
  }
  let smokeTimer = 2.6;

  // Spine Footpath bridge piece
  const spineBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.04, 0.68),
    mats.creamPaper
  );
  spineBridge.position.set(0, 0.04, 0.52);
  spineBridge.receiveShadow = true;
  bookRoot.add(spineBridge);

  // =========================================================================
  // RIGHT PAGE POP-UPS: Lantern Valley, Closed Gate, Brass Bell, Signs & Wren
  // =========================================================================
  const rightBackdropGroup = new THREE.Group();
  rightPopRoot.add(rightBackdropGroup);

  const rightSky = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 2.45, 0.045),
    mats.duskArchMid
  );
  rightSky.position.set(2.35, 1.22, -2.2);
  rightSky.castShadow = true;
  rightSky.receiveShadow = true;
  rightBackdropGroup.add(rightSky);
  addBackStrut(rightBackdropGroup, 2.35, 0.68, -2.48, 0.3, 1.25, mats.creamPaper);

  const valleyWallL = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 1.55, 4),
    mats.valleyHill
  );
  valleyWallL.position.set(0.9, 0.76, -1.65);
  valleyWallL.scale.set(0.9, 1, 0.35);
  valleyWallL.castShadow = true;
  rightBackdropGroup.add(valleyWallL);

  const valleyWallR = new THREE.Mesh(
    new THREE.ConeGeometry(1.25, 1.75, 4),
    mats.valleyHill
  );
  valleyWallR.position.set(3.8, 0.86, -1.55);
  valleyWallR.scale.set(0.95, 1, 0.35);
  valleyWallR.castShadow = true;
  rightBackdropGroup.add(valleyWallR);

  // --- Hero Closed Gate (no handles!) ---
  const gateFoldGroup = new THREE.Group();
  gateFoldGroup.position.set(2.45, 0, -0.45);
  rightPopRoot.add(gateFoldGroup);

  // Left & Right Stone/Wood Gate Pillars
  const pillarGeo = new THREE.BoxGeometry(0.42, 2.55, 0.36);
  const pillarL = new THREE.Mesh(pillarGeo, mats.gateFrame);
  pillarL.position.set(-1.12, 1.27, 0);
  pillarL.castShadow = true;
  pillarL.receiveShadow = true;
  const pillarR = new THREE.Mesh(pillarGeo, mats.gateFrame);
  pillarR.position.set(1.12, 1.27, 0);
  pillarR.castShadow = true;
  pillarR.receiveShadow = true;
  gateFoldGroup.add(pillarL, pillarR);

  // Back paper support struts for the gate (authentic pop-up engineering!)
  addBackStrut(gateFoldGroup, -1.08, 0.72, -0.44, 0.22, 1.38, mats.creamPaper);
  addBackStrut(gateFoldGroup, 1.08, 0.72, -0.44, 0.22, 1.38, mats.creamPaper);

  // Overhanging folded eaves roof
  const eavesMain = new THREE.Mesh(
    new THREE.BoxGeometry(3.05, 0.24, 0.64),
    mats.darkRoof
  );
  eavesMain.position.set(0, 2.58, 0.04);
  eavesMain.castShadow = true;
  eavesMain.receiveShadow = true;
  const eavesRidge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.42, 2.7, 4),
    mats.darkRoof
  );
  eavesRidge.rotation.z = Math.PI / 2;
  eavesRidge.rotation.x = Math.PI / 4;
  eavesRidge.position.set(0, 2.82, 0.04);
  eavesRidge.castShadow = true;
  gateFoldGroup.add(eavesMain, eavesRidge);

  // Closed Double Timber Door Panels (explicitly NO handle!)
  const doorGeo = new THREE.BoxGeometry(0.92, 2.28, 0.14);
  const doorL = new THREE.Mesh(doorGeo, mats.gateTimber);
  doorL.position.set(-0.47, 1.14, 0);
  doorL.castShadow = true;
  doorL.receiveShadow = true;
  registerPickable(doorL, 'gate');

  const doorR = new THREE.Mesh(doorGeo, mats.gateTimber);
  doorR.position.set(0.47, 1.14, 0);
  doorR.castShadow = true;
  doorR.receiveShadow = true;
  registerPickable(doorR, 'gate');
  gateFoldGroup.add(doorL, doorR);

  // --- 4 Hanging Paper Lanterns ---
  const lanterns = [];
  const lanternPositions = [
    [-1.32, 2.2, 0.28],
    [1.32, 2.2, 0.28],
    [-0.95, 2.28, 0.28],
    [0.95, 2.28, 0.28],
  ];
  const lanternLight = new THREE.PointLight(0xff9e44, 1.4, 5.5, 1.7);
  lanternLight.position.set(0, 2.1, 0.55);
  gateFoldGroup.add(lanternLight);

  lanternPositions.forEach(([lx, ly, lz], idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6),
      mats.darkRoof
    );
    cord.position.set(0, -0.11, 0);
    const bodyMat = mats.lanternPaper.clone();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.24, 6),
      bodyMat
    );
    body.position.set(0, -0.31, 0);
    body.castShadow = true;
    registerPickable(body, 'lantern', { lanternIndex: idx });
    pivot.add(cord, body);
    gateFoldGroup.add(pivot);
    lanterns.push({ pivot, bodyMat, boost: 0, phase: idx * 1.4 });
  });

  // --- Miniature Postbox beside right pillar ---
  const postbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.26, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x3b5875, roughness: 0.8 })
  );
  postbox.position.set(1.48, 0.58, 0.22);
  postbox.castShadow = true;
  const postLeg = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.48, 0.06),
    mats.gateFrame
  );
  postLeg.position.set(1.48, 0.24, 0.22);
  gateFoldGroup.add(postbox, postLeg);

  // --- Brass Bell Mechanism (Hero Interactive Prop) ---
  const bellMount = new THREE.Group();
  bellMount.position.set(0.76, 1.22, 0.14);
  gateFoldGroup.add(bellMount);

  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.06, 0.26),
    mats.darkRoof
  );
  bracket.position.set(0, 0.16, 0.06);
  bellMount.add(bracket);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 0.14, 0.18);
  bellMount.add(bellPivot);

  const bellShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.18, 0.24, 14),
    mats.brassBell
  );
  bellShell.position.set(0, -0.13, 0);
  bellShell.castShadow = true;
  registerPickable(bellShell, 'bell');

  const bellRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.025, 8, 16),
    mats.brassBell
  );
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.set(0, -0.24, 0);
  registerPickable(bellRim, 'bell');

  const clapperPivot = new THREE.Group();
  clapperPivot.position.set(0, -0.12, 0);
  const clapper = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 10),
    mats.brassBell
  );
  clapper.position.set(0, -0.16, 0);
  clapperPivot.add(clapper);

  const bellCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6),
    mats.creamPaper
  );
  bellCord.position.set(0, -0.4, 0);
  registerPickable(bellCord, 'bell');

  // Generous invisible hit proxy for effortless touch & drag
  const bellHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.72, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bellHitProxy.position.set(0, -0.28, 0);
  registerPickable(bellHitProxy, 'bell');

  bellPivot.add(bellShell, bellRim, clapperPivot, bellCord, bellHitProxy);

  // Golden origami sound-wave rings (wish pulse)
  const wishRings = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4c86a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.245, 24), ringMat);
    ring.position.set(0.68, 1.35, 0.32);
    gateFoldGroup.add(ring);
    wishRings.push({ mesh: ring, mat: ringMat, offset: i * 0.25 });
  }

  // --- Concealed Pop-Out Hinged Signs: Reminder & Notes ---
  const signsGroup = new THREE.Group();
  signsGroup.visible = false; // strictly hidden pre-bell!
  gateFoldGroup.add(signsGroup);

  function createHingedSign(id, label, iconSvg, xPos, yPos) {
    const root = new THREE.Group();
    root.position.set(xPos, yPos, 0.09);

    // Accordion paper strut behind sign
    const strut = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.32, 0.28),
      mats.creamPaper
    );
    strut.position.set(0, 0, -0.14);
    root.add(strut);

    // Inner base card (reveals origami silhouette icon when front flap opens)
    const innerTex = createSignFaceTexture('', iconSvg);
    const innerCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.56, 0.035),
      [
        mats.creamPaper,
        mats.creamPaper,
        mats.creamPaper,
        mats.creamPaper,
        new THREE.MeshStandardMaterial({ map: innerTex, roughness: 0.85 }),
        mats.creamPaper,
      ]
    );
    innerCard.castShadow = true;
    innerCard.receiveShadow = true;
    registerPickable(innerCard, id);
    root.add(innerCard);

    // Front hinged flap (hinged along top edge y = +0.28)
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, 0.28, 0.025);
    root.add(flapPivot);

    const frontTex = createSignFaceTexture(label);
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.56, 0.03),
      [
        mats.creamPaper,
        mats.creamPaper,
        mats.creamPaper,
        mats.creamPaper,
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.82 }),
        mats.creamPaper,
      ]
    );
    flap.position.set(0, -0.28, 0);
    flap.castShadow = true;
    flap.receiveShadow = true;
    registerPickable(flap, id);
    flapPivot.add(flap);

    signsGroup.add(root);
    return { root, flapPivot, flapAngle: 0, baseZ: 0.09 };
  }

  const reminderSign = createHingedSign('reminder', 'Reminder', reminderIconSvg, -0.49, 1.84);
  const notesSign = createHingedSign('notes', 'Notes', notesIconSvg, 0.49, 1.84);

  // --- Characters: Pip & Wren ---
  const pip = createPipPuppet();
  const pipLeftAnchor = new THREE.Group();
  pipLeftAnchor.position.set(0, -0.03, 0);
  pipLeftAnchor.rotation.z = Math.PI;
  coverPivot.add(pipLeftAnchor);
  pipLeftAnchor.add(pip.root);
  pip.root.traverse((obj) => {
    if (obj.isMesh && obj.userData.pickTarget) {
      pickables.push(obj);
    }
  });

  const wren = createWrenPuppet();
  gateFoldGroup.add(wren.root);
  wren.root.traverse((obj) => {
    if (obj.isMesh && obj.userData.pickTarget) {
      pickables.push(obj);
    }
  });

  // Bell pendulum state
  let bellAngle = 0;
  let bellVel = 0;
  let bellDragTarget = null;
  let bellImpulse = 0;

  function impulseBell(strength = 1) {
    bellVel += (bellVel >= 0 ? 1 : -1) * (6.2 * strength);
    bellImpulse = Math.max(bellImpulse, strength);
  }

  function boostLantern(idx) {
    if (lanterns[idx]) lanterns[idx].boost = 1;
  }

  function triggerSmoke() {
    smokeTimer = 3.2;
  }

  // Pip path curve across spine from left lighthouse cliff to right gate courtyard
  const pathStart = new THREE.Vector3(-2.45, 0.04, 0.58);
  const pathMid = new THREE.Vector3(0.0, 0.05, 0.54);
  const pathEnd = new THREE.Vector3(1.58, 0.02, 0.78);
  const tmpPos = new THREE.Vector3();

  // Wren perches: postbox eaves vs sign-side perch (clear of lanterns)
  const wrenPerchPre = new THREE.Vector3(1.48, 0.71, 0.22);
  const wrenPerchPost = new THREE.Vector3(1.22, 2.04, 0.42);
  let wrenFlyBlend = 0;

  function update(state, t, dt, reducedMotion = false) {
    const p = state.openProgress;
    coverPivot.rotation.z = p * Math.PI;

    // Reversible pop-up fold on all stage groups
    const foldLeftFar = computePopUpFold(p, 0.65, 0.7);
    const foldLeftMid = computePopUpFold(p, 0.45, 0.4);
    const foldRightMid = computePopUpFold(p, 0.45, 0.5);
    const foldGate = computePopUpFold(p, 0.5, 0.85);

    leftDuskGroup.scale.y = Math.max(0.0001, foldLeftMid);
    leftDuskGroup.visible = foldLeftMid > 0.01;

    lighthouseFoldGroup.scale.y = Math.max(0.0001, foldLeftFar);
    lighthouseFoldGroup.visible = foldLeftFar > 0.01;

    rightBackdropGroup.scale.y = Math.max(0.0001, foldRightMid);
    rightBackdropGroup.visible = foldRightMid > 0.01;

    gateFoldGroup.scale.y = Math.max(0.0001, foldGate);
    gateFoldGroup.visible = foldGate > 0.01;

    // Sea waves gentle parallax
    waveMeshes.forEach((w, i) => {
      const sway = reducedMotion ? 0 : Math.sin(t * 1.4 + i * 1.1) * 0.04;
      w.scale.y = Math.max(0.0001, foldLeftMid);
      w.position.y = (0.11 + i * 0.03) * foldLeftMid + sway * foldLeftMid;
      w.visible = foldLeftMid > 0.01;
    });

    // Subtle dusk darkening after bell ring
    const duskShift = state.bellRung ? 0.82 : 1.0;
    sunLight.intensity = (1.95 * duskShift);
    lanternLight.intensity = (state.stage === STAGES.STAGE_1_JOURNEY ? 0.65 : 1.55) * foldGate;

    // Lantern sway & glow
    lanterns.forEach((l) => {
      if (l.boost > 0) l.boost = Math.max(0, l.boost - dt * 1.2);
      const sway = reducedMotion
        ? 0
        : Math.sin(t * 1.8 + l.phase) * (0.04 + l.boost * 0.16 + bellImpulse * 0.12);
      l.pivot.rotation.z = sway;
      l.bodyMat.emissiveIntensity =
        (state.stage === STAGES.STAGE_1_JOURNEY ? 0.18 : 0.42) + l.boost * 0.65;
    });
    if (bellImpulse > 0) bellImpulse = Math.max(0, bellImpulse - dt * 1.5);

    // Extinguished lighthouse smoke wisps
    if (smokeTimer > 0 && foldLeftFar > 0.7) {
      smokeTimer = Math.max(0, smokeTimer - dt);
      smokeWisps.forEach((w) => {
        const life = ((3.2 - smokeTimer + w.phase * 2.2) % 1.8) / 1.8;
        w.mesh.visible = true;
        w.mesh.position.y = 2.95 + life * 0.75;
        w.mesh.position.x = Math.sin(life * 5) * 0.08;
        w.mesh.scale.setScalar(0.6 + life * 0.8);
        w.mesh.material.opacity = (1 - life) * 0.52;
      });
    } else {
      smokeWisps.forEach((w) => {
        w.mesh.visible = false;
      });
    }

    // Brass bell damped pendulum physics
    if (bellDragTarget !== null) {
      bellAngle += (bellDragTarget - bellAngle) * Math.min(1, dt * 18);
      bellVel = 0;
    } else {
      const springK = 36;
      const damping = 3.2;
      bellVel += (-springK * bellAngle - damping * bellVel) * dt;
      bellAngle += bellVel * dt;
    }
    const hintSway =
      state.bellUnlocked && !state.bellRung && !reducedMotion && bellDragTarget === null
        ? Math.sin(t * 2.6) * 0.045
        : 0;
    bellPivot.rotation.z = bellAngle + hintSway;
    clapperPivot.rotation.z = -(bellAngle * 0.55);

    // Unlocked bell subtle warm gold glint
    mats.brassBell.emissiveIntensity =
      state.bellUnlocked && !state.bellRung
        ? 0.24 + (reducedMotion ? 0 : Math.sin(t * 3.5) * 0.12)
        : 0.14;

    // Wish sound-wave pulse rings
    wishRings.forEach((r) => {
      if (state.wishPulse > 0.01) {
        const prog = Math.max(0, 1 - state.wishPulse - r.offset);
        if (prog > 0 && prog < 0.75) {
          const u = prog / 0.75;
          r.mesh.visible = true;
          r.mesh.scale.setScalar(1 + u * 6.5);
          r.mat.opacity = (1 - u) * 0.58;
        } else {
          r.mesh.visible = false;
        }
      } else {
        r.mesh.visible = false;
      }
    });

    // Reminder & Notes signs (strictly hidden until bellRung & open)
    const showSigns = getSignCavityVisibility(state, p);
    signsGroup.visible = showSigns;
    if (showSigns) {
      const updateSign = (signObj, pop, isOpen) => {
        const spring = pop < 1 ? 1 - Math.pow(1 - pop, 3) * Math.cos(pop * Math.PI * 1.5) : 1;
        signObj.root.scale.setScalar(Math.max(0.01, spring));
        signObj.root.position.z = signObj.baseZ + spring * 0.24;
        const targetFlap = isOpen ? -Math.PI * 0.74 : 0;
        signObj.flapAngle += (targetFlap - signObj.flapAngle) * Math.min(1, dt * 10);
        signObj.flapPivot.rotation.x = signObj.flapAngle;
      };
      updateSign(reminderSign, state.signPopProgress.reminder, state.openSign === 'reminder');
      updateSign(notesSign, state.signPopProgress.notes, state.openSign === 'notes');
    }

    // Pip placement & gait across spine (attached to left page when j < 0.5, right page when j >= 0.5)
    const j = state.journeyProgress;
    if (j < 0.5) {
      if (pip.root.parent !== pipLeftAnchor) {
        pipLeftAnchor.add(pip.root);
      }
      tmpPos.lerpVectors(pathStart, pathMid, j * 2);
    } else {
      if (pip.root.parent !== bookRoot) {
        bookRoot.add(pip.root);
      }
      tmpPos.lerpVectors(pathMid, pathEnd, (j - 0.5) * 2);
    }
    const pipFold = computePopUpFold(p, 0.3, 0.3);
    pip.root.position.copy(tmpPos);
    pip.root.position.y *= pipFold;
    pip.root.scale.set(1, Math.max(0.001, pipFold), 1);
    pip.root.visible = pipFold > 0.05;
    // Face right toward gate when running, slight turn toward gate front when stopped
    pip.root.rotation.y = j < 1 ? -0.15 : 0.42;
    pip.update(t, dt, {
      isMoving: state.stage === STAGES.STAGE_1_JOURNEY && j < 1,
      moveSpeed: 1,
      wishPulse: state.wishPulse,
      bellRung: state.bellRung,
      reducedMotion,
    });

    // Wren perch flight & reaction
    const targetFly = state.bellRung ? 1 : 0;
    const prevFly = wrenFlyBlend;
    wrenFlyBlend += (targetFly - wrenFlyBlend) * Math.min(1, dt * 2.8);
    const isFlying = Math.abs(targetFly - wrenFlyBlend) > 0.05 && Math.abs(wrenFlyBlend - prevFly) > 0.0001;
    wren.root.position.lerpVectors(wrenPerchPre, wrenPerchPost, wrenFlyBlend);
    wren.root.position.y += Math.sin(wrenFlyBlend * Math.PI) * 0.42;
    wren.update(t, dt, {
      focus: state.wrenFocus,
      isFlying,
      reducedMotion,
    });
  }

  return {
    pickables,
    pip,
    wren,
    bellPivot,
    update,
    impulseBell,
    boostLantern,
    triggerSmoke,
    setBellDragTarget(angle) {
      bellDragTarget = angle;
    },
  };
}
