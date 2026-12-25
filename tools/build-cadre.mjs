import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { build as viteBuild } from 'vite'
import { recipient } from '../src/gift-cadre.js'

const norm = p => resolve(p).toLowerCase()
const defaultGift = norm('src/gift.js')
const cadreGift = resolve('src/gift-cadre.js')
const outDir = 'dist-cadre'

await viteBuild({
  configFile: false,
  base: './',
  plugins: [
    {
      name: 'cadre-gift-variant',
      enforce: 'pre',
      async resolveId(source, importer, options) {
        if (!importer) return null
        const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
        if (resolved && norm(resolved.id) === defaultGift) return cadreGift
        return null
      }
    }
  ],
  build: {
    outDir,
    chunkSizeWarningLimit: 650,
    modulePreload: false,
    assetsInlineLimit: 8192
  }
})

const read = name => readFileSync(`${outDir}/${name}`, 'utf8')
const page = read('index.html')
const js = read(page.match(/src="([^"]+\.js)"/)[1])
const css = read(page.match(/href="([^"]+\.css)"/)[1])
if (!js.includes('snow-town-cadre-v1-') || js.includes('snow-town-v3-')) {
  throw Error('构建校验失败：未能正确替换为村干部版文案')
}
const licenses = ['Three-LICENSE.txt', 'Great-Vibes-LICENSE.txt'].map(read).join('\n')
const packed = gzipSync(JSON.stringify([css, js, licenses]), { level: 9 })
if (gunzipSync(packed).toString() !== JSON.stringify([css, js, licenses])) throw Error('压缩校验失败')
if (/url\((?!["']?data:)/.test(css)) throw Error('仍有外部资源')

const favicon = 'data:image/svg+xml;base64,' + Buffer.from(read('gift.svg')).toString('base64')
const body = page.split('<body>')[1].split('</body>')[0].replace(/\n\s*/g, '').trim()

function buildSingle(name, file) {
  const label = name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<!-- 收件人名字请改下一行的 content，留空即不显示名字。 -->
<meta name="recipient" content="${label}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>暖冬歇脚小镇</title><link rel="icon" href="${favicon}"></head><body style="background:#676995" hidden>${body}
<script>
(async()=>{try{
const bytes=Uint8Array.from(atob("${packed.toString('base64')}"),c=>c.charCodeAt(0));
const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
const [css,js,licenses]=await new Response(stream).json();
document.head.appendChild(document.createElement("style")).textContent=css;
const license=document.createElement("script");license.type="text/plain";license.textContent=licenses;document.head.append(license);
const app=document.createElement("script");app.type="module";app.textContent=js;
document.body.hidden=false;document.body.append(app)
}catch(e){document.body.hidden=false;document.body.textContent="请在支持 WebGL 2 和 gzip 解压的现代浏览器中打开本文件。";console.error(e)}})()
</script></body></html>`
  writeFileSync(file, html)
  console.log(file, Buffer.byteLength(html), 'bytes')
}

buildSingle(recipient, '暖冬歇脚小镇.html')
