import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {recipient} from '../src/gift.js'

// 只压缩本项目的 Vite 产物。HTML 文件开头的收件人名字保留为可编辑的明文。
const read=name=>readFileSync('dist/'+name,'utf8')
const page=read('index.html')
const js=read(page.match(/src="([^"]+\.js)"/)[1])
const css=read(page.match(/href="([^"]+\.css)"/)[1])
const licenses=['Three-LICENSE.txt','Great-Vibes-LICENSE.txt'].map(read).join('\n')
const packed=gzipSync(JSON.stringify([css,js,licenses]),{level:9})
if(gunzipSync(packed).toString()!==JSON.stringify([css,js,licenses]))throw Error('压缩校验失败')
if(/url\((?!["']?data:)/.test(css))throw Error('仍有外部资源')
const favicon='data:image/svg+xml;base64,'+Buffer.from(read('gift.svg')).toString('base64')
const body=page.split('<body>')[1].split('</body>')[0].replace(/\n\s*/g,'').trim()
function build(name,file){
  const label=name.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<!-- 收件人名字请改下一行的 content，留空即不显示名字。 -->
<meta name="recipient" content="${label}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>我的圣诞小镇</title><link rel="icon" href="${favicon}"></head><body style="background:#676995" hidden>${body}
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
  writeFileSync(file,html)
  console.log(file,Buffer.byteLength(html),'bytes')
}
build(recipient,'我的圣诞小镇.html')
if(recipient.trim())build('','我的圣诞小镇-不署名.html')
