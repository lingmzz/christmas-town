import {readFileSync,writeFileSync} from 'node:fs'
import {recipient} from '../src/gift.js'
import {gzipSync,gunzipSync} from 'node:zlib'

const escScriptJson=v=>JSON.stringify(v).replaceAll('<','\\u003c').replaceAll('>','\\u003e')

function packSingle(){
  const outDir='dist',title='我的圣诞小镇',outFile='我的圣诞小镇.html'
  const read=name=>readFileSync(`${outDir}/${name}`,'utf8')
  const page=read('index.html')
  const js=read(page.match(/src="([^"]+\.js)"/)[1])
  const css=read(page.match(/href="([^"]+\.css)"/)[1])
  if(/url\((?!["']?data:)/.test(css))throw Error('仍有外部资源')
  const licenses=['Three-LICENSE.txt','Great-Vibes-LICENSE.txt'].map(read).join('\n')
  const payload=JSON.stringify([css,js,licenses])
  const packed=gzipSync(payload,{level:9})
  if(gunzipSync(packed).toString()!==payload)throw Error('压缩校验失败')
  const favicon='data:image/svg+xml;base64,'+Buffer.from(read('gift.svg')).toString('base64')
  const body=page.split('<body>')[1].split('</body>')[0].replace(/\n\s*/g,'').trim()
  const packJson=escScriptJson({packed:packed.toString('base64'),favicon,body})
  const write=(name,file)=>{
    const label=name.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<!-- 收件人名字请改下一行的 content，留空即不显示名字。 -->
<meta name="recipient" content="${label}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title><link rel="icon" href="${favicon}"></head><body style="background:#676995" hidden>${body}
<script>
window.__GIFT_SINGLE__=${packJson};
(async()=>{try{
const bin=atob(window.__GIFT_SINGLE__.packed),bytes=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
const [css,js,licenses]=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
document.head.appendChild(document.createElement("style")).textContent=css;
const l=document.createElement("script");l.type="text/plain";l.textContent=licenses;document.head.append(l);
const a=document.createElement("script");a.type="module";a.textContent=js;
document.body.hidden=false;document.body.append(a)
}catch(e){document.body.hidden=false;document.body.textContent="请在支持 WebGL 2 和 gzip 解压的现代浏览器中打开本文件。";console.error(e)}})()
</script></body></html>`
    writeFileSync(file,html)
    console.log(file,Buffer.byteLength(html),'bytes')
  }
  write(recipient,outFile)
  if(recipient.trim())write('',outFile.replace(/\.html$/,'-不署名.html'))
}

packSingle()
