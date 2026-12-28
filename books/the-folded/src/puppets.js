import * as THREE from 'three';

function makeThickCard(w, h, depth, mat) {
  const geo = new THREE.BoxGeometry(w, h, depth);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makePaperMat(hex, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness,
    metalness: 0.02,
  });
}

/**
 * Little Fox Pip (~0.78 units tall, planted at y=0 paws).
 * Multi-layered thick paper-cut puppet with articulated legs, tail, head, ears, and eyes.
 */
export function createPipPuppet() {
  const root = new THREE.Group();
  root.name = 'Pip';

  const furOrange = makePaperMat(0xd96e34);
  const furLight = makePaperMat(0xf5e8d0);
  const furDark = makePaperMat(0x3a2a24);
  const scarfTeal = makePaperMat(0x3b6978);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.28, 0);
  root.add(pelvis);

  // Torso card (front + back thickness)
  const torso = makeThickCard(0.32, 0.26, 0.075, furOrange);
  torso.position.set(0, 0.06, 0);
  torso.userData.pickTarget = 'pip';
  pelvis.add(torso);

  // Cream chest bib
  const chest = makeThickCard(0.18, 0.19, 0.086, furLight);
  chest.position.set(0.06, 0.05, 0);
  chest.userData.pickTarget = 'pip';
  pelvis.add(chest);

  // Teal folded traveler scarf
  const scarf = makeThickCard(0.24, 0.07, 0.095, scarfTeal);
  scarf.position.set(0.03, 0.18, 0);
  scarf.userData.pickTarget = 'pip';
  pelvis.add(scarf);

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.14, 0.02, 0);
  pelvis.add(tailPivot);

  const tailBase = makeThickCard(0.26, 0.12, 0.06, furOrange);
  tailBase.position.set(-0.11, 0.08, 0);
  tailBase.rotation.z = -0.45;
  tailBase.userData.pickTarget = 'pip';
  tailPivot.add(tailBase);

  const tailTip = makeThickCard(0.11, 0.1, 0.064, furLight);
  tailTip.position.set(-0.22, 0.14, 0);
  tailTip.rotation.z = -0.45;
  tailTip.userData.pickTarget = 'pip';
  tailPivot.add(tailTip);

  // 4 Articulated Legs (planted at y = 0 when pelvis is at 0.28)
  function makeLeg(x, z) {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, -0.04, z);
    const upper = makeThickCard(0.075, 0.18, 0.045, furOrange);
    upper.position.set(0, -0.09, 0);
    upper.userData.pickTarget = 'pip';
    const paw = makeThickCard(0.082, 0.07, 0.05, furDark);
    paw.position.set(0.01, -0.205, 0);
    paw.userData.pickTarget = 'pip';
    legPivot.add(upper, paw);
    pelvis.add(legPivot);
    return legPivot;
  }

  const legFL = makeLeg(0.09, 0.038);
  const legFR = makeLeg(0.09, -0.038);
  const legBL = makeLeg(-0.09, 0.038);
  const legBR = makeLeg(-0.09, -0.038);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0.08, 0.22, 0);
  pelvis.add(headPivot);

  const head = makeThickCard(0.28, 0.24, 0.085, furOrange);
  head.position.set(0.02, 0.11, 0);
  head.userData.pickTarget = 'pip';
  headPivot.add(head);

  // Snout & nose
  const snout = makeThickCard(0.14, 0.1, 0.075, furLight);
  snout.position.set(0.16, 0.07, 0);
  snout.userData.pickTarget = 'pip';
  headPivot.add(snout);

  const nose = makeThickCard(0.045, 0.045, 0.082, furDark);
  nose.position.set(0.22, 0.09, 0);
  headPivot.add(nose);

  // Folded ears (front/back visible)
  function makeEar(zOffset) {
    const earGeo = new THREE.ConeGeometry(0.06, 0.16, 4);
    const ear = new THREE.Mesh(earGeo, furOrange);
    ear.position.set(-0.02, 0.27, zOffset);
    ear.rotation.y = Math.PI * 0.25;
    ear.castShadow = true;
    ear.userData.pickTarget = 'pip';
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), furDark);
    earTip.position.set(-0.02, 0.32, zOffset);
    earTip.rotation.y = Math.PI * 0.25;
    headPivot.add(ear, earTip);
  }
  makeEar(0.045);
  makeEar(-0.045);

  // Eyes (both sides of head card for 360° orbit legibility)
  for (const side of [1, -1]) {
    const eye = makeThickCard(0.045, 0.048, 0.015, furDark);
    eye.position.set(0.09, 0.14, side * 0.048);
    headPivot.add(eye);
  }

  let hopTimer = 0;

  return {
    root,
    triggerHop() {
      hopTimer = 0.65;
    },
    update(t, dt, params) {
      const {
        isMoving = false,
        moveSpeed = 0,
        wishPulse = 0,
        bellRung = false,
        reducedMotion = false,
      } = params;

      if (hopTimer > 0) {
        hopTimer = Math.max(0, hopTimer - dt);
      }
      const hopArc = hopTimer > 0 ? Math.sin((hopTimer / 0.65) * Math.PI) * 0.18 : 0;

      // Gait vs idle breathing
      if (isMoving && !reducedMotion) {
        const phase = t * (8.5 + moveSpeed * 2);
        const stride = 0.42;
        legFL.rotation.z = Math.sin(phase) * stride;
        legBR.rotation.z = Math.sin(phase) * stride;
        legFR.rotation.z = -Math.sin(phase) * stride;
        legBL.rotation.z = -Math.sin(phase) * stride;
        pelvis.position.y = 0.28 + Math.abs(Math.sin(phase)) * 0.045 + hopArc;
        tailPivot.rotation.z = Math.sin(phase * 0.5) * 0.18;
      } else {
        const breathe = reducedMotion ? 0 : Math.sin(t * 2.2) * 0.012;
        legFL.rotation.z = 0;
        legBL.rotation.z = 0;
        legBR.rotation.z = 0;
        // Raise right front paw when reaching for the bell cord on wishPulse
        const reach = wishPulse > 0.35 ? Math.sin(((wishPulse - 0.35) / 0.65) * Math.PI) * 0.65 : 0;
        legFR.rotation.z = reach;
        pelvis.position.y = 0.28 + breathe + hopArc;
        tailPivot.rotation.z = reducedMotion ? 0 : Math.sin(t * 2.8) * 0.12;
      }

      // Head gaze: look back toward lighthouse during wishPulse, else tilt slightly upward toward gate/signs
      let targetHeadYaw = 0;
      let targetHeadPitch = bellRung ? 0.22 : 0.12;
      if (wishPulse > 0.05) {
        // Glance back over shoulder toward left lighthouse
        targetHeadYaw = Math.sin(wishPulse * Math.PI) * -1.15;
        targetHeadPitch = 0.18;
      } else if (hopTimer > 0) {
        targetHeadPitch = 0.36;
      }

      headPivot.rotation.y += (targetHeadYaw - headPivot.rotation.y) * Math.min(1, dt * 7);
      headPivot.rotation.z += (targetHeadPitch - headPivot.rotation.z) * Math.min(1, dt * 7);
    },
  };
}

/**
 * Postman Bird Wren (~0.34 units tall, planted at y=0).
 * Warm chestnut & cream folded songbird with indigo postman cap and tiny mail satchel.
 */
export function createWrenPuppet() {
  const root = new THREE.Group();
  root.name = 'Wren';

  const plumage = makePaperMat(0x9b5a3c);
  const belly = makePaperMat(0xf4e3c8);
  const capBlue = makePaperMat(0x2d4166);
  const beakGold = makePaperMat(0xd69f42);
  const eyeDark = makePaperMat(0x1f1d2b);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const body = makeThickCard(0.22, 0.18, 0.11, plumage);
  body.position.set(0, 0.12, 0);
  body.userData.pickTarget = 'wren';
  bodyGroup.add(body);

  const chest = makeThickCard(0.14, 0.13, 0.118, belly);
  chest.position.set(-0.03, 0.11, 0);
  chest.userData.pickTarget = 'wren';
  bodyGroup.add(chest);

  // Tiny postman satchel
  const satchel = makeThickCard(0.09, 0.08, 0.135, capBlue);
  satchel.position.set(0.02, 0.1, 0);
  satchel.userData.pickTarget = 'wren';
  bodyGroup.add(satchel);

  // Wings (mirrored pivots)
  function makeWing(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.02, 0.16, side * 0.06);
    const wing = makeThickCard(0.18, 0.09, 0.022, plumage);
    wing.position.set(0.05, 0, side * 0.01);
    wing.userData.pickTarget = 'wren';
    pivot.add(wing);
    bodyGroup.add(pivot);
    return pivot;
  }
  const leftWing = makeWing(1);
  const rightWing = makeWing(-1);

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.11, 0.13, 0);
  const tail = makeThickCard(0.15, 0.055, 0.04, plumage);
  tail.position.set(0.07, 0.03, 0);
  tail.rotation.z = 0.4;
  tail.userData.pickTarget = 'wren';
  tailPivot.add(tail);
  bodyGroup.add(tailPivot);

  // Head pivot + cap + beak + eyes
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.07, 0.21, 0);
  bodyGroup.add(headPivot);

  const head = makeThickCard(0.15, 0.14, 0.1, plumage);
  head.position.set(0, 0.06, 0);
  head.userData.pickTarget = 'wren';
  headPivot.add(head);

  const cap = makeThickCard(0.14, 0.05, 0.108, capBlue);
  cap.position.set(0, 0.135, 0);
  cap.userData.pickTarget = 'wren';
  headPivot.add(cap);

  const visor = makeThickCard(0.08, 0.025, 0.09, capBlue);
  visor.position.set(-0.06, 0.115, 0);
  headPivot.add(visor);

  const beak = makeThickCard(0.08, 0.035, 0.04, beakGold);
  beak.position.set(-0.1, 0.06, 0);
  headPivot.add(beak);

  for (const side of [1, -1]) {
    const eye = makeThickCard(0.028, 0.028, 0.015, eyeDark);
    eye.position.set(-0.04, 0.075, side * 0.055);
    headPivot.add(eye);
  }

  let reactionTimer = 0;
  let reactionMode = 'idle';

  return {
    root,
    triggerReaction(mode = 'chirp') {
      reactionMode = mode;
      reactionTimer = 0.75;
    },
    update(t, dt, params) {
      const {
        focus = 'gate',
        isFlying = false,
        reducedMotion = false,
      } = params;

      if (reactionTimer > 0) {
        reactionTimer = Math.max(0, reactionTimer - dt);
      }

      if (isFlying && !reducedMotion) {
        const flap = Math.sin(t * 28) * 0.85;
        leftWing.rotation.x = flap;
        rightWing.rotation.x = -flap;
        bodyGroup.position.y = Math.abs(Math.sin(t * 14)) * 0.03;
      } else {
        const flutter =
          reactionTimer > 0 && !reducedMotion
            ? Math.sin(t * 26) * 0.45 * (reactionTimer / 0.75)
            : 0;
        leftWing.rotation.x = 0.15 + flutter;
        rightWing.rotation.x = -0.15 - flutter;
        bodyGroup.position.y = reducedMotion ? 0 : Math.sin(t * 3.1) * 0.008;
      }

      // Tail flick
      const tailFlick =
        reactionMode === 'notes' && reactionTimer > 0
          ? Math.sin(t * 22) * 0.35
          : reducedMotion
          ? 0
          : Math.sin(t * 2.4) * 0.08;
      tailPivot.rotation.z = tailFlick;

      // Head orientation toward focus
      let targetYaw = 0;
      let targetTilt = 0;
      if (focus === 'pip') targetYaw = 0.45;
      else if (focus === 'bell') targetYaw = 0.25;
      else if (focus === 'reminder') {
        targetYaw = 0.65;
        targetTilt = 0.18;
      } else if (focus === 'notes') {
        targetYaw = -0.35;
        targetTilt = -0.18;
      }

      if (reactionTimer > 0 && reactionMode === 'reminder') {
        targetTilt += Math.sin(t * 16) * 0.2;
      }

      headPivot.rotation.y += (targetYaw - headPivot.rotation.y) * Math.min(1, dt * 8);
      headPivot.rotation.z += (targetTilt - headPivot.rotation.z) * Math.min(1, dt * 8);
    },
  };
}
