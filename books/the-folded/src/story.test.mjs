import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK_META, SEGMENTS, SIGN_SPECS } from '../story.js';
import {
  STAGES,
  createInitialState,
  openBook,
  setOpenProgress,
  stepNarrative,
  triggerBell,
  toggleSign,
  resetToPreBell,
  computePopUpFold,
  getSignCavityVisibility,
} from './state.js';

test('story.js preserves verbatim Chinese narration and English terms', () => {
  assert.equal(BOOK_META.title, 'The Folded');
  assert.equal(SEGMENTS.length, 3);
  assert.equal(
    SEGMENTS[0].text,
    '岛上的灯塔熄灭了。小狐狸 Pip 必须在黄昏之前，把信号传递到岛的另一端。'
  );
  assert.equal(
    SEGMENTS[1].text,
    '他来到灯笼谷，一座关闭的大门挡住去路。门边住着鸟邮差 Wren。门上没有能直接打开它的把手，只有一只黄铜铃。'
  );
  assert.equal(
    SEGMENTS[2].text,
    'Pip 摇响铜铃，希望有人提醒他在黄昏点亮灯塔。门上出现两块牌子，分别写着 Reminder 和 Notes。'
  );
  assert.equal(SIGN_SPECS.reminder.label, 'Reminder');
  assert.equal(SIGN_SPECS.notes.label, 'Notes');
});

test('narrative progresses COVER -> STAGE_1_JOURNEY -> STAGE_2_GATE -> STAGE_3_REVEALED', () => {
  const s = createInitialState();
  assert.equal(s.stage, STAGES.COVER);
  assert.equal(s.bellUnlocked, false);
  assert.equal(s.lighthouseLit, false);

  openBook(s);
  for (let i = 0; i < 15; i += 1) stepNarrative(s, 0.1);
  assert.equal(s.stage, STAGES.STAGE_1_JOURNEY);
  assert.ok(s.openProgress > 0.85);

  // Clicking bell while Pip is still running must not reveal signs
  const earlyRing = triggerBell(s, 1);
  assert.equal(earlyRing.accepted, false);
  assert.equal(earlyRing.firstReveal, false);
  assert.equal(s.bellRung, false);
  assert.equal(getSignCavityVisibility(s), false);

  // Finish Pip's journey to the gate
  for (let i = 0; i < 60; i += 1) stepNarrative(s, 0.1);
  assert.equal(s.stage, STAGES.STAGE_2_GATE);
  assert.equal(s.bellUnlocked, true);
  assert.equal(s.journeyProgress, 1);
  assert.equal(getSignCavityVisibility(s), false);

  // Ring bell in Stage 2
  const ring1 = triggerBell(s, 1);
  assert.equal(ring1.accepted, true);
  assert.equal(ring1.firstReveal, true);
  assert.equal(s.stage, STAGES.STAGE_3_REVEALED);
  assert.equal(s.bellRung, true);
  assert.equal(s.bellRingCount, 1);
  assert.equal(s.wishPulse, 1);
  assert.equal(s.lighthouseLit, false);
  assert.equal(getSignCavityVisibility(s), true);

  // Verify Reminder pops before Notes (staggered)
  stepNarrative(s, 0.2);
  assert.ok(s.signPopProgress.reminder > 0.2);
  assert.equal(s.signPopProgress.notes, 0);

  for (let i = 0; i < 15; i += 1) stepNarrative(s, 0.1);
  assert.equal(s.signPopProgress.reminder, 1);
  assert.equal(s.signPopProgress.notes, 1);

  // Repeat ringing increments count without resetting signs or lighting lighthouse
  const ring2 = triggerBell(s, 0.9);
  assert.equal(ring2.accepted, true);
  assert.equal(ring2.firstReveal, false);
  assert.equal(s.bellRingCount, 2);
  assert.equal(s.lighthouseLit, false);
});

test('sign toggling only works after reveal and updates wrenFocus', () => {
  const s = createInitialState();
  setOpenProgress(s, 1);
  assert.equal(toggleSign(s, 'reminder'), false);

  for (let i = 0; i < 60; i += 1) stepNarrative(s, 0.1);
  triggerBell(s, 1);
  // Before signs pop out, toggle is blocked
  assert.equal(toggleSign(s, 'reminder'), false);

  for (let i = 0; i < 15; i += 1) stepNarrative(s, 0.1);
  assert.equal(toggleSign(s, 'reminder'), true);
  assert.equal(s.openSign, 'reminder');
  assert.equal(s.wrenFocus, 'reminder');

  assert.equal(toggleSign(s, 'notes'), true);
  assert.equal(s.openSign, 'notes');
  assert.equal(s.wrenFocus, 'notes');

  assert.equal(toggleSign(s, 'notes'), true);
  assert.equal(s.openSign, null);
  assert.equal(s.wrenFocus, 'gate');
});

test('computePopUpFold is strictly reversible and flat when closed', () => {
  assert.equal(computePopUpFold(0, 0.5, 0.5), 0);
  assert.equal(computePopUpFold(0.05, 0.5, 0.5), 0);

  const forward = computePopUpFold(0.55, 0.4, 0.6);
  const backward = computePopUpFold(0.55, 0.4, 0.6);
  assert.equal(forward, backward);
  assert.ok(forward > 0 && forward < 1);
  assert.equal(computePopUpFold(1, 0.4, 0.6), 1);
});

test('resetToPreBell cleanly restores Stage 2 state', () => {
  const s = createInitialState();
  setOpenProgress(s, 1);
  for (let i = 0; i < 60; i += 1) stepNarrative(s, 0.1);
  triggerBell(s, 1);
  for (let i = 0; i < 15; i += 1) stepNarrative(s, 0.1);
  toggleSign(s, 'reminder');

  resetToPreBell(s);
  assert.equal(s.stage, STAGES.STAGE_2_GATE);
  assert.equal(s.bellRung, false);
  assert.equal(s.bellRingCount, 0);
  assert.equal(s.openSign, null);
  assert.equal(s.signPopProgress.reminder, 0);
  assert.equal(s.signPopProgress.notes, 0);
  assert.equal(getSignCavityVisibility(s), false);
});
