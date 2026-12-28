# Dragon Masters · Eye of the Earthquake Dragon

本档案只适用于这本书。工程、素材和构建命令以本目录为基准。视觉验收按 [README 的首跨页目标](README.md#first-spread-visual-goal) 对照[参考站首跨页](https://rosy-wisdom-dw86.here.now/#gate)。

## 本书约定

- 当前审核对象是第一章首个跨页 **A Flash of Green**。保留已有后续跨页。只要求调研或方案时停在相应阶段，按用户指定的范围实施。
- 网站、字幕和朗读使用英语。按 [source.js](source.js) 的 `manuscript[0]` 对齐朗读，摘要见 [story.js](story.js)，声线见 [casting.md](casting.md)。这一页以 Worm 在 Drake 心里回答 “You are welcome.” 结束。去龙穴的指令属于下一页。
- 四组搭档为 Drake 与 Worm、Rori 与 Vulcan、Jean 与 Argent、Darma 与 Hema。儿童同尺度，龙明显大于人。Worm 黄棕、绿眼、无足、迷你双翼，腹部贴地，心灵传音时闭口。Argent 有银色蝶纹大翼，如悬停须持续拍翼。
- 本地素材库为 `~/Documents/漫剧资产/驯龙大师`。训练室用 `魔法阵.png`，后续法师围困场面用 `法师围困紫晶魔球.png`。用户已确认可使用 `龙/废弃/Vulcan.png`。复用参考站的表演逻辑，地下训练室的动作应来自本书情节。

## 开发与验收

- 入口见 [README](README.md)。优先编辑 [model/src](model/src/) 和 [龙的 SVG](assets/dragons/)。核对 [opening.js](opening.js) 的录音时间与 [opening-pose.js](model/src/opening-pose.js) 的搭档动作。用构建命令更新生成文件。
- 对可见改动，在本书目录执行 `node --test model/src/*.test.mjs`，按需执行 `npm --prefix model/src run standalone`。在浏览器对照首跨页的阅读视角、斜侧面、背面和翻页中途。验证拖门、点按搭档、龙石传音、暂停续播及仅自动翻一页。报告已实测和仍未验证的部分。
