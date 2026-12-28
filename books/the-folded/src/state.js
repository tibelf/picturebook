export const STAGES = {
  COVER: 'COVER',
  STAGE_1_JOURNEY: 'STAGE_1_JOURNEY',
  STAGE_2_GATE: 'STAGE_2_GATE',
  STAGE_3_REVEALED: 'STAGE_3_REVEALED',
};

const JOURNEY_DURATION_SEC = 4.6;
const SIGN_POP_DURATION_SEC = 0.65;
const NOTES_STAGGER_SEC = 0.25;
const WISH_PULSE_DURATION_SEC = 2.4;

export function clamp01(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

export function createInitialState() {
  return {
    stage: STAGES.COVER,
    openProgress: 0,
    targetOpenProgress: 0,
    journeyProgress: 0,
    bellUnlocked: false,
    bellRung: false,
    bellRingCount: 0,
    lighthouseLit: false,
    wishPulse: 0,
    revealElapsed: 0,
    signPopProgress: {
      reminder: 0,
      notes: 0,
    },
    openSign: null,
    wrenFocus: 'gate',
    muted: false,
  };
}

export function openBook(state) {
  state.targetOpenProgress = 1;
  return state;
}

export function closeBook(state) {
  state.targetOpenProgress = 0;
  return state;
}

export function setOpenProgress(state, p, syncTarget = true) {
  const next = clamp01(p);
  state.openProgress = next;
  if (syncTarget) {
    state.targetOpenProgress = next;
  }
  if (state.stage === STAGES.COVER && next >= 0.85) {
    state.stage = STAGES.STAGE_1_JOURNEY;
  }
  return state;
}

export function stepNarrative(state, dt) {
  const safeDt = Math.max(0, Math.min(0.2, Number.isFinite(dt) ? dt : 0));
  if (safeDt === 0) return state;

  // Smoothly approach targetOpenProgress when not actively dragged
  if (Math.abs(state.targetOpenProgress - state.openProgress) > 0.0005) {
    const rate = 1 - Math.exp(-5.5 * safeDt);
    setOpenProgress(
      state,
      state.openProgress + (state.targetOpenProgress - state.openProgress) * rate,
      false
    );
  } else {
    setOpenProgress(state, state.targetOpenProgress, false);
  }

  if (state.stage === STAGES.STAGE_1_JOURNEY && state.openProgress >= 0.72) {
    state.journeyProgress = clamp01(
      state.journeyProgress + safeDt / JOURNEY_DURATION_SEC
    );
    if (state.journeyProgress >= 1) {
      state.stage = STAGES.STAGE_2_GATE;
      state.bellUnlocked = true;
      state.wrenFocus = 'pip';
    }
  }

  if (state.stage === STAGES.STAGE_3_REVEALED) {
    state.revealElapsed += safeDt;
    state.signPopProgress.reminder = clamp01(
      state.revealElapsed / SIGN_POP_DURATION_SEC
    );
    state.signPopProgress.notes = clamp01(
      Math.max(0, state.revealElapsed - NOTES_STAGGER_SEC) / SIGN_POP_DURATION_SEC
    );
    if (state.wishPulse > 0) {
      state.wishPulse = clamp01(state.wishPulse - safeDt / WISH_PULSE_DURATION_SEC);
    }
  }

  return state;
}

export function triggerBell(state, strength = 1) {
  const clampedStrength = Math.max(0.25, Math.min(1.5, Number.isFinite(strength) ? strength : 1));
  if (!state.bellUnlocked || state.openProgress < 0.7) {
    return {
      accepted: false,
      firstReveal: false,
      soundStrength: clampedStrength * 0.35,
    };
  }

  if (!state.bellRung) {
    state.stage = STAGES.STAGE_3_REVEALED;
    state.bellRung = true;
    state.bellRingCount = 1;
    state.wishPulse = 1;
    state.revealElapsed = 0;
    state.wrenFocus = 'bell';
    // Invariant: Pip's wish never lights the lighthouse prematurely
    state.lighthouseLit = false;
    return {
      accepted: true,
      firstReveal: true,
      soundStrength: clampedStrength,
    };
  }

  state.bellRingCount += 1;
  state.lighthouseLit = false;
  return {
    accepted: true,
    firstReveal: false,
    soundStrength: clampedStrength,
  };
}

export function toggleSign(state, signId) {
  if (!state.bellRung) return false;
  if (signId !== 'reminder' && signId !== 'notes') return false;
  if ((state.signPopProgress[signId] || 0) < 0.7) return false;

  if (state.openSign === signId) {
    state.openSign = null;
    state.wrenFocus = 'gate';
  } else {
    state.openSign = signId;
    state.wrenFocus = signId;
  }
  return true;
}

export function resetToPreBell(state) {
  state.openProgress = 1;
  state.targetOpenProgress = 1;
  state.journeyProgress = 1;
  state.stage = STAGES.STAGE_2_GATE;
  state.bellUnlocked = true;
  state.bellRung = false;
  state.bellRingCount = 0;
  state.lighthouseLit = false;
  state.wishPulse = 0;
  state.revealElapsed = 0;
  state.signPopProgress = { reminder: 0, notes: 0 };
  state.openSign = null;
  state.wrenFocus = 'pip';
  return state;
}

/**
 * Deterministic reversible pop-up fold factor [0..1] purely from openProgress.
 * Objects further from spine or taller fold flat slightly earlier so they clear the closing cover.
 */
export function computePopUpFold(openProgress, distFromSpine = 0.5, heightFactor = 0.5) {
  const p = clamp01(openProgress);
  if (p <= 0.08) return 0;
  const start = 0.08 + clamp01(distFromSpine) * 0.08 + clamp01(heightFactor) * 0.08;
  const span = Math.max(0.25, 0.96 - start);
  const t = clamp01((p - start) / span);
  // Smooth cubic ease-out for crisp paper pop-up tension
  return 1 - Math.pow(1 - t, 2.2);
}

/**
 * Strictly hides the Reminder/Notes cavity & signs before the bell is rung or while folded.
 */
export function getSignCavityVisibility(state, openProgress = state.openProgress) {
  return Boolean(state.bellRung && clamp01(openProgress) >= 0.35);
}
