# The Folded

《The Folded》交互式立体绘本工程目录。

## 本地阅读

在仓库根目录启动静态服务器：

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

访问 [The Folded](http://127.0.0.1:4173/books/the-folded/)，或直接用浏览器打开单文件离线版 [The-Folded.html](dist/The-Folded.html)。

## 构建与测试

在仓库根目录执行：

```sh
npm --prefix books/the-folded/src ci
node --test books/the-folded/src/*.test.mjs
npm --prefix books/the-folded/src run standalone
```

- `npm run build` 将 `src/viewer.js` 打包为 `viewer.min.js`。
- `npm run standalone` 会先构建 `viewer.min.js`，再将 HTML、CSS、内嵌图标与三段中文旁白 MP3 打包为 `dist/The-Folded.html`。

## 操作说明

- **翻开 / 合拢封面**：点击封面、点击顶部“合上封面 / 翻开绘本”按钮，或按 `O` / `Space` 键，也可拖动书页左右边缘进行可逆折合。
- **摇响黄铜铃**：Pip 抵达灯笼谷大门后，点击或左右拖动门上的黄铜铃（或按 `Space` / `Enter`）。
- **查看牌子**：摇铃弹出 `Reminder` 和 `Notes` 后，点击对应牌子（或按 `1` / `2` 键）翻看折纸剪影图案。
- **自由探索**：拖动桌面/空白处 360° 环视立体书，滚轮缩放；点击灯塔、木门、灯笼、Pip、Wren 均有对应动画与音效。按 `R` 重置视角，按 `M` 静音。
