// Generate one portable book. Do not require file access to sibling assets.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, basename } from "node:path";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (name) => readFileSync(resolve(root, name), "utf8");
const embed = (name) => {
  const type = name.endsWith(".svg") ? "svg+xml" : "webp";
  return (
    "data:image/" +
    type +
    ";base64," +
    readFileSync(resolve(root, name)).toString("base64")
  );
};
const art = {};
for (const file of readdirSync(resolve(root, "assets"))) {
  if (
    file.endsWith(".webp") &&
    ![
      "paper.webp",
      "cloth.webp",
      "Naga.webp",
      "silver.webp",
      "gold.webp",
    ].includes(file)
  )
    art[basename(file, ".webp")] = embed("assets/" + file);
}
const model = gzipSync(readFileSync(resolve(root, "model/pop-up-book.glb")), {
  level: 9,
}).toString("base64");

const script = (code) =>
  "<script>" + code.replace(/<\/script/gi, "<\\/script") + "</script>";
const page = read("index.html")
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/>/,
    () => "<style>" + read("style.css") + "</style>",
  )
  .replace("assets/first-spread.mp3", () => "data:audio/mpeg;base64," + readFileSync(resolve(root, "assets/first-spread.mp3")).toString("base64"))
  .replace(/assets\/[\w-]+\.(?:webp|svg)/g, embed)
  .replace(/<script (?:defer )?src="([\w.]+\.js)"><\/script>/g, (_, name) => {
    const prelude =
      name === "reader.js"
        ? "window.embeddedArt=" + JSON.stringify(art) + ";"
        : name === "viewer.min.js"
          ? "window.packedBook=" + JSON.stringify(model) + ";"
          : "";
    return script(prelude + read(name));
  });
mkdirSync(resolve(root, "dist"), { recursive: true });
writeFileSync(resolve(root, "dist/Dragon-Masters.html"), page);
console.log(
  "dist/Dragon-Masters.html",
  (page.length / 1048576).toFixed(1),
  "MiB",
);
