import { buildSync } from "../src/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { join } from "node:path";
const here = fileURLToPath(new URL(".", import.meta.url));
const read = (name, encoding = "base64") =>
  readFileSync(join(here, name), encoding);
const art =
  process.env.DRAGON_CAST_DIR ||
  join(homedir(), "Documents/漫剧资产/驯龙大师/角色");
const js = buildSync({
  entryPoints: [join(here, "review.js")],
  bundle: true,
  minify: true,
  nodePaths: [join(here, "../src/node_modules")],
  write: false,
}).outputFiles[0].text;
const html = read("review.html", "utf8")
  .replace(
    "SOURCE_PNG",
    "data:image/png;base64," + readFileSync(join(art, "Drake.png"), "base64"),
  )
  .replace("GLB_BYTES", read("Drake.glb"))
  .replace("REVIEW_JS", () => js.replaceAll("</script", "<\\/script"));
mkdirSync(join(here, "../../dist"), { recursive: true });
writeFileSync(join(here, "../../dist/drake.html"), html);
