import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2021',
  legalComments: 'inline',
})
const html = await readFile('src/page.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const page = html.replace(
  '<!--book-->',
  () => `<script>/*${license}*/
if (document.querySelector('#world').getContext('webgl2', {
  alpha: true, antialias: true, powerPreference: 'high-performance'
})) {
  ${result.outputFiles[0].text}
}
</script>`,
)
await mkdir('dist', { recursive: true })
for (const file of ['index.html', 'dist/The-Bell-of-Lantern-Valley.html']) await writeFile(file, page)
