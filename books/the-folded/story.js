export const BOOK_META = {
  id: 'the-folded',
  title: 'The Folded',
  subtitle: '熄灭的灯塔与灯笼谷铜铃',
  lang: 'zh-CN',
};

export const SEGMENTS = [
  {
    id: 1,
    stage: 'STAGE_1_JOURNEY',
    text: '岛上的灯塔熄灭了。小狐狸 Pip 必须在黄昏之前，把信号传递到岛的另一端。',
    audio: 'assets/narration-1.mp3',
    durationSec: 7.52,
  },
  {
    id: 2,
    stage: 'STAGE_2_GATE',
    text: '他来到灯笼谷，一座关闭的大门挡住去路。门边住着鸟邮差 Wren。门上没有能直接打开它的把手，只有一只黄铜铃。',
    audio: 'assets/narration-2.mp3',
    durationSec: 11.0,
  },
  {
    id: 3,
    stage: 'STAGE_3_REVEALED',
    text: 'Pip 摇响铜铃，希望有人提醒他在黄昏点亮灯塔。门上出现两块牌子，分别写着 Reminder 和 Notes。',
    audio: 'assets/narration-3.mp3',
    durationSec: 10.19,
  },
];

export const SIGN_SPECS = {
  reminder: {
    id: 'reminder',
    label: 'Reminder',
    iconKey: 'reminder',
    staggerSec: 0,
  },
  notes: {
    id: 'notes',
    label: 'Notes',
    iconKey: 'notes',
    staggerSec: 0.25,
  },
};
