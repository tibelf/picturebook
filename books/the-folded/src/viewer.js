import * as THREE from 'three';
import { SEGMENTS } from '../story.js';
import {
  STAGES,
  createInitialState,
  openBook,
  closeBook,
  setOpenProgress,
  stepNarrative,
  triggerBell,
  toggleSign,
  resetToPreBell,
  getSignCavityVisibility,
} from './state.js';
import { createBookScene } from './scene.js';
import { createAudioEngine } from './audio.js';

const DEFAULT_CAM = { yaw: 0.0, pitch: 0.58, dist: 9.8 };

function init() {
  const stageEl = document.getElementById('stage');
  const captionEl = document.getElementById('captionText');
  const hintEl = document.getElementById('hintBadge');
  const btnFold = document.getElementById('btnFold');
  const btnReplay = document.getElementById('btnReplay');
  const btnResetBell = document.getElementById('btnResetBell');
  const btnResetView = document.getElementById('btnResetView');
  const btnMute = document.getElementById('btnMute');

  const reducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Renderer & Scene ---
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    document.body.classList.add('no-webgl');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageEl.clientWidth, stageEl.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1d2b);
  scene.fog = new THREE.Fog(0x1f1d2b, 16, 30);

  const camera = new THREE.PerspectiveCamera(
    38,
    stageEl.clientWidth / stageEl.clientHeight,
    0.1,
    60
  );

  const camState = { ...DEFAULT_CAM };
  const targetLookAt = new THREE.Vector3(0, 0.7, 0);

  function updateCamera() {
    // Frame cover centered when closed, full spread centered at x=0 when open
    // On narrow portrait screens, pull back smoothly so the full spread fits horizontally
    const aspectScale = camera.aspect < 1.15 ? 1.28 / Math.max(0.45, camera.aspect) : 1;
    const effectiveDist = camState.dist * Math.min(2.65, aspectScale);
    const focusX = (1 - state.openProgress) * 2.3;
    targetLookAt.set(focusX, 0.72, 0.1);
    const cosP = Math.cos(camState.pitch);
    camera.position.set(
      focusX + Math.sin(camState.yaw) * cosP * effectiveDist,
      Math.sin(camState.pitch) * effectiveDist,
      Math.cos(camState.yaw) * cosP * effectiveDist
    );
    camera.lookAt(targetLookAt);
  }

  const state = createInitialState();
  const book = createBookScene(scene);
  const audio = createAudioEngine();

  let prevStage = state.stage;
  let lastCaptionStage = null;

  function syncUI() {
    let text = '《The Folded》—— 点击封面或按空格键翻开这本立体绘本。';
    let hint = '点击或向右翻开封面';

    if (state.stage === STAGES.STAGE_1_JOURNEY) {
      text = SEGMENTS[0].text;
      hint = 'Pip 正在穿过灯塔小路赶往灯笼谷…';
    } else if (state.stage === STAGES.STAGE_2_GATE) {
      text = SEGMENTS[1].text;
      hint = '点击或左右拖动门上的黄铜铃';
    } else if (state.stage === STAGES.STAGE_3_REVEALED) {
      text = SEGMENTS[2].text;
      hint = state.openSign
        ? `正在查看 ${state.openSign === 'reminder' ? 'Reminder' : 'Notes'} · 再次点击合拢`
        : '点击 Reminder 或 Notes 翻看折纸牌';
    }

    if (lastCaptionStage !== state.stage + ':' + (state.openSign || '')) {
      lastCaptionStage = state.stage + ':' + (state.openSign || '');
      captionEl.textContent = text;
      hintEl.textContent = hint;
    }

    btnFold.textContent = state.openProgress > 0.5 ? '合上封面' : '翻开绘本';
    btnResetBell.hidden = !state.bellRung;
    btnMute.textContent = state.muted ? '声音：关' : '声音：开';
    btnMute.setAttribute('aria-pressed', String(state.muted));
  }

  function handleStageTransitions() {
    if (state.stage === prevStage) return;
    if (state.stage === STAGES.STAGE_1_JOURNEY && prevStage === STAGES.COVER) {
      audio.playPageRustle();
      audio.playSegment(1, () => {
        if (state.stage === STAGES.STAGE_2_GATE) {
          audio.playSegment(2);
        }
      });
    } else if (state.stage === STAGES.STAGE_2_GATE && prevStage === STAGES.STAGE_1_JOURNEY) {
      if (audio.getActiveSegmentId() !== 1) {
        audio.playSegment(2);
      }
    }
    prevStage = state.stage;
  }

  function doOpenCover() {
    audio.unlock();
    openBook(state);
    syncUI();
  }

  function doRingBell(strength = 1) {
    audio.unlock();
    const res = triggerBell(state, strength);
    book.impulseBell(res.soundStrength);
    if (res.accepted) {
      audio.playBrassBell(res.soundStrength);
      if (res.firstReveal) {
        audio.playMechanismUnfold();
        audio.playSegment(3);
        book.wren.triggerReaction('chirp');
      } else {
        book.wren.triggerReaction('chirp');
      }
    } else {
      // Early click during Pip's run: soft clink only
      audio.playBrassBell(0.35);
    }
    syncUI();
  }

  function doToggleSign(id) {
    audio.unlock();
    if (toggleSign(state, id)) {
      audio.playPaperFlap();
      audio.playWrenChirp(id === 'notes');
      book.wren.triggerReaction(id);
      syncUI();
    }
  }

  // --- Pointer / Raycast Gesture Disambiguation ---
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pickAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    const activePickables = book.pickables.filter((mesh) => {
      if (!mesh.visible) return false;
      const t = mesh.userData.pickTarget;
      if (t === 'cover' && state.openProgress >= 0.85) return false;
      if ((t === 'reminder' || t === 'notes') && !getSignCavityVisibility(state)) {
        return false;
      }
      return true;
    });

    const hits = raycaster.intersectObjects(activePickables, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  let dragMode = null; // 'orbit' | 'bell' | 'fold'
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let downTarget = null;
  let maxMove = 0;
  let bellDragTriggered = false;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    audio.unlock();
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    maxMove = 0;
    bellDragTriggered = false;

    const hit = pickAt(e.clientX, e.clientY);
    downTarget = hit ? hit.userData.pickTarget : null;
    const hitMeta = hit ? hit.userData : {};
    downTarget = hit ? { target: hit.userData.pickTarget, meta: hitMeta } : null;

    if (downTarget && downTarget.target === 'bell') {
      dragMode = 'bell';
    } else if (downTarget && downTarget.target === 'cover' && state.openProgress < 0.85) {
      dragMode = 'fold';
    } else {
      dragMode = 'orbit';
    }
    renderer.domElement.setPointerCapture(e.pointerId);
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!dragMode) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    maxMove = Math.max(maxMove, Math.hypot(e.clientX - downX, e.clientY - downY));

    if (dragMode === 'bell') {
      const totalDx = e.clientX - downX;
      const angle = Math.max(-0.55, Math.min(0.55, totalDx * 0.008));
      book.setBellDragTarget(angle);
      if (!bellDragTriggered && Math.abs(totalDx) > 22) {
        bellDragTriggered = true;
        doRingBell(1.05);
      }
    } else if (dragMode === 'fold') {
      const totalDx = e.clientX - downX;
      const deltaP = -totalDx / Math.max(220, stageEl.clientWidth * 0.35);
      setOpenProgress(state, Math.max(0, Math.min(1, deltaP)));
    } else if (dragMode === 'orbit') {
      camState.yaw -= dx * 0.007;
      camState.pitch = Math.max(0.22, Math.min(1.36, camState.pitch + dy * 0.006));
    }
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!dragMode) return;
    if (dragMode === 'bell') {
      book.setBellDragTarget(null);
      if (!bellDragTriggered && maxMove < 8) {
        doRingBell(1);
      }
    } else if (dragMode === 'fold') {
      if (maxMove < 8) {
        doOpenCover();
      } else {
        if (state.openProgress > 0.45) openBook(state);
        else closeBook(state);
      }
    } else if (dragMode === 'orbit' && maxMove < 6 && downTarget) {
      const { target, meta } = downTarget;
      if (target === 'reminder' || target === 'notes') {
        doToggleSign(target);
      } else if (target === 'gate') {
        audio.playWoodKnock();
        book.wren.triggerReaction('chirp');
      } else if (target === 'pip') {
        book.pip.triggerHop();
        audio.playFoxHop();
      } else if (target === 'wren') {
        audio.playWrenChirp(state.bellRung);
        book.wren.triggerReaction(state.bellRung ? 'notes' : 'bell');
      } else if (target === 'lighthouse') {
        book.triggerSmoke();
        audio.playLighthouseWind();
        state.wishPulse = Math.max(state.wishPulse, 0.55);
      } else if (target === 'lantern') {
        book.boostLantern(meta.lanternIndex || 0);
        audio.playPaperFlap();
      }
    }

    dragMode = null;
    downTarget = null;
    if (renderer.domElement.hasPointerCapture(e.pointerId)) {
      renderer.domElement.releasePointerCapture(e.pointerId);
    }
  });

  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camState.dist = Math.max(5.5, Math.min(15.5, camState.dist + e.deltaY * 0.008));
    },
    { passive: false }
  );

  // --- Button & Keyboard Controls ---
  btnFold.addEventListener('click', () => {
    audio.unlock();
    if (state.openProgress > 0.5) {
      closeBook(state);
      audio.stopNarration();
      audio.playPageRustle();
    } else {
      doOpenCover();
    }
    syncUI();
  });

  btnReplay.addEventListener('click', () => {
    audio.unlock();
    if (state.stage === STAGES.COVER) {
      doOpenCover();
    } else if (state.stage === STAGES.STAGE_1_JOURNEY) {
      audio.playSegment(1);
    } else if (state.stage === STAGES.STAGE_2_GATE) {
      audio.playSegment(2);
    } else {
      audio.playSegment(3);
    }
  });

  btnResetBell.addEventListener('click', () => {
    audio.unlock();
    resetToPreBell(state);
    prevStage = state.stage;
    audio.playSegment(2);
    syncUI();
  });

  btnResetView.addEventListener('click', () => {
    Object.assign(camState, DEFAULT_CAM);
  });

  btnMute.addEventListener('click', () => {
    audio.unlock();
    state.muted = audio.setMuted(!state.muted);
    syncUI();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      if (state.stage === STAGES.COVER || state.openProgress < 0.7) {
        doOpenCover();
      } else {
        doRingBell(1);
      }
    } else if (e.key === '1') {
      doToggleSign('reminder');
    } else if (e.key === '2') {
      doToggleSign('notes');
    } else if (e.key === 'o' || e.key === 'O') {
      btnFold.click();
    } else if (e.key === 'r' || e.key === 'R') {
      Object.assign(camState, DEFAULT_CAM);
    } else if (e.key === 'm' || e.key === 'M') {
      btnMute.click();
    } else if (e.key === 'ArrowLeft') {
      camState.yaw -= 0.14;
    } else if (e.key === 'ArrowRight') {
      camState.yaw += 0.14;
    }
  });

  window.addEventListener('resize', () => {
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Expose deterministic test/inspection hook
  window.__THE_FOLDED__ = {
    getState: () => ({
      stage: state.stage,
      openProgress: state.openProgress,
      journeyProgress: state.journeyProgress,
      bellUnlocked: state.bellUnlocked,
      bellRung: state.bellRung,
      bellRingCount: state.bellRingCount,
      lighthouseLit: state.lighthouseLit,
      signPopProgress: { ...state.signPopProgress },
      openSign: state.openSign,
      muted: state.muted,
    }),
    openCover: () => doOpenCover(),
    setOpenProgress: (p) => {
      setOpenProgress(state, p);
      syncUI();
    },
    advanceToGate: () => {
      setOpenProgress(state, 1);
      for (let i = 0; i < 60; i++) stepNarrative(state, 0.1);
      prevStage = state.stage;
      syncUI();
    },
    ringBell: () => doRingBell(1),
    toggleSign: (id) => doToggleSign(id),
    resetPreBell: () => {
      resetToPreBell(state);
      prevStage = state.stage;
      syncUI();
    },
    setCamera: (yaw, pitch, dist = DEFAULT_CAM.dist) => {
      camState.yaw = yaw;
      camState.pitch = pitch;
      camState.dist = dist;
    },
  };

  // --- Animation Loop ---
  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    stepNarrative(state, dt);
    handleStageTransitions();
    book.update(state, now / 1000, dt, reducedMotion);
    updateCamera();
    syncUI();
    renderer.render(scene, camera);
  }

  syncUI();
  updateCamera();
  requestAnimationFrame(animate);
}

init();
