# Interactive Picturebooks

本仓库容纳多本交互式立体绘本。每本书在 `books/<book-id>/` 下独立保存原文、创作档案、素材、场景代码、配音和发布文件。

## 目录

| 位置 | 内容 |
| --- | --- |
| [books/lantern-valley/](books/lantern-valley/) | The Bell of Lantern Valley，Pip 与鸟邮差 Wren 的英文单跨页立体绘本 |
| [books/dragon-masters/](books/dragon-masters/) | Dragon Masters，现有英文立体绘本及完整工程 |
| [books/the-folded/](books/the-folded/) | The Folded，中文交互式折纸立体绘本（熄灭的灯塔与灯笼谷铜铃） |
| [skills/interactive-popup-book/](skills/interactive-popup-book/SKILL.md) | 跨书复用的设计流程、技术方法与案例档案 |
| [dist/interactive-popup-book.zip](dist/interactive-popup-book.zip) | 通用 Skill 的可迁移副本，本地生成文件 |
| [index.html](index.html) | 书目入口 |

## 本地阅读

在仓库根目录启动静态服务器。

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

可直接打开《The Bell of Lantern Valley》的 [离线单文件](books/lantern-valley/dist/The-Bell-of-Lantern-Valley.html)，或在静态服务器上阅读 [The Bell of Lantern Valley](http://127.0.0.1:4173/books/lantern-valley/)。

访问 [书目入口](http://127.0.0.1:4173/)、[Dragon Masters](http://127.0.0.1:4173/books/dragon-masters/#1) 或 [The Folded](http://127.0.0.1:4173/books/the-folded/)。也可以直接打开单文件离线版 `books/dragon-masters/dist/Dragon-Masters.html` 或 `books/the-folded/dist/The-Folded.html`。

## 新增绘本

在 `books/` 下新建有意义的书目目录，先写 `BOOK.md`，记录原文来源、阅读语言、角色、素材和设计确认进度。按 [Skill](skills/interactive-popup-book/SKILL.md) 先梳理叙事、提问、逐页设计，经用户确认后制作。每本书可以采用合适的内部结构，在自己的 README 中记录启动、构建和验证命令。完成阅读入口后，在根目录书目页和本文件中添加链接。

作品专属的 `index.html`、脚本、样式、`assets/`、音频、模型和 `dist/` 都放在该书目录中。通用规则和方法放在仓库根目录与 `skills/`。目前没有提取公共运行时引擎，后续出现实际可复用的运行时代码时再抽取，保留各书相对路径与独立发布能力。

## Dragon Masters 开发

在仓库根目录执行以下命令。详细约定见 [创作档案](books/dragon-masters/BOOK.md) 和 [本书 README](books/dragon-masters/README.md)。

```sh
npm --prefix books/dragon-masters/model/src ci
node --test books/dragon-masters/model/src/*.test.mjs
npm --prefix books/dragon-masters/model/src run standalone
```

发布文件写入 `books/dragon-masters/dist/Dragon-Masters.html`。从本书目录执行时，可使用原来的 `model/src` 相对路径。
