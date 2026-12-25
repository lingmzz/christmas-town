// 礼盒定制引擎：统一节日预设、URL 分享解码、本地预览与离线单页 HTML 安全导出。
const PREVIEW_KEY='snow-town-custom-preview-v1', MAX_HASH_B64=88000
const ITEM_META=[['milk','牛奶猫'],['peach','蜜桃兔'],['bakery','黄油面包房'],['cocoa','可可猫'],['snowman','糯米雪人'],['pudding','布丁小狗'],['lemon','柚子兔'],['mail','星星邮筒'],['grey','芝麻猫'],['cookie','曲奇小狗'],['mint','薄荷兔'],['sled','糖果雪橇'],['windmill','风车花房'],['carousel','星光旋转木马'],['market','热可可摊'],['rink','企鹅溜冰场'],['train','糖果小火车'],['lamp','许愿路灯'],['giftpile','缎带礼物堆'],['starlight','极光许愿球']]
export const presetList=[{id:'christmas',label:'圣诞原版'},{id:'birthday',label:'生日惊喜'},{id:'spring',label:'新春灯会'}]

const escAttr=s=>String(s).replace(/[\r\n]+/g,' ').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const escText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const escScriptJson=v=>JSON.stringify(v).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
const safeStr=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):''
const parseObj=(raw,src)=>{if(!raw)return null;const p=JSON.parse(raw);return p&&typeof p==='object'&&!Array.isArray(p)?{...p,_source:src}:null}

function b64urlEncode(str){
  const bytes=new TextEncoder().encode(str), parts=[]
  for(let i=0;i<bytes.length;i+=0x8000)parts.push(String.fromCharCode(...bytes.subarray(i,i+0x8000)))
  return btoa(parts.join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function b64urlDecode(str){
  const bin=atob(str.replaceAll('-','+').replaceAll('_','/')+(str.length%4?'='.repeat(4-str.length%4):''))
  const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}
const readHashConfig=()=>{try{const m=(globalThis.location?.hash||'').match(/(?:^|[#&])gift=([A-Za-z0-9_-]+)/);return m&&m[1].length<=MAX_HASH_B64?parseObj(b64urlDecode(m[1]),'hash'):null}catch{return null}}
function readPreviewConfig(){
  if(typeof window==='undefined')return null
  for(const s of [window.localStorage,window.sessionStorage]){try{const c=parseObj(s?.getItem?.(PREVIEW_KEY),'preview');if(c)return c}catch{}}
  return null
}
const readEmbeddedConfig=()=>{try{return parseObj(globalThis.document?.getElementById?.('gift-config')?.textContent?.trim(),'embedded')}catch{return null}}

export function savePreviewConfig(cfg){
  if(typeof window==='undefined')return false
  const raw=cfg?JSON.stringify(cfg):null;let ok=false
  for(const s of [window.localStorage,window.sessionStorage]){
    try{if(!s)continue;raw===null?s.removeItem(PREVIEW_KEY):s.setItem(PREVIEW_KEY,raw);ok=true;if(raw!==null)break}catch{}
  }
  return ok
}
export const clearPreviewConfig=()=>savePreviewConfig(null)
export const hasPreviewConfig=()=>!!readPreviewConfig()
export function encodeShareUrl(cfg,baseHref=globalThis.location?.href||''){
  const clean={...cfg};delete clean._source
  const url=new URL(baseHref||'https://example.com/');url.searchParams.delete('edit')
  url.hash='gift='+b64urlEncode(JSON.stringify(clean));return url.toString()
}
export const canExportSingleHtml=()=>!!globalThis.window?.__GIFT_SINGLE__?.packed

export function exportStandaloneHtml(cfg){
  const pack=globalThis.window?.__GIFT_SINGLE__
  if(!pack?.packed)return null
  const clean={...cfg};delete clean._source
  const name=safeStr(clean.recipient,64), pageTitle=escText(safeStr(clean.townName,64)||(name?name+' 的专属小镇':'我的圣诞小镇'))
  const packJson=escScriptJson({packed:pack.packed,favicon:pack.favicon,body:pack.body})
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<!-- 收件人名字请改下一行的 content，留空即不显示名字。 -->
<meta name="recipient" content="${escAttr(name)}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${pageTitle}</title><link rel="icon" href="${pack.favicon}"></head><body style="background:#676995" hidden>${pack.body}
<script id="gift-config" type="application/json">${escScriptJson(clean)}</script>
<script>window.__GIFT_SINGLE__=${packJson};(async()=>{try{const b=atob(window.__GIFT_SINGLE__.packed),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const [c,j,l]=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).json();document.head.appendChild(document.createElement("style")).textContent=c;const x=document.createElement("script");x.type="text/plain";x.textContent=l;document.head.append(x);const a=document.createElement("script");a.type="module";a.textContent=j;document.body.hidden=false;document.body.append(a)}catch(e){document.body.hidden=false;document.body.textContent="请在支持 WebGL 2 和 gzip 解压的现代浏览器中打开本文件。";console.error(e)}})()</script></body></html>`
}

const PRESETS={
  christmas:{
    meta:f=>({title:'Merry Christmas',intro:f?'送给 '+f+' 的圣诞礼物':'送给你的圣诞礼物',townName:f?f+' 的圣诞小镇':'圣诞小镇',gateLabel:'我的圣诞小镇',
      greetings:{cat:'喵，'+(f||'你')+'来啦！',rabbit:'来和我一起踩雪呀！',tree:'许个愿吧，我替你保密。',machine:'小镇入口又来了新包裹！',grove:'接住一小朵雪花吧！',cabin:'炉子上有热牛奶。',cottage:'来烤烤火吧。',celebration:f?'圣诞快乐，'+f+'！':'圣诞快乐！',letterTitle:f?'亲爱的 '+f+'，':'亲爱的朋友，',signature:'一直站在你这边的朋友'},
      letter:['写这封信的时候，我一直在想，如果能把冬天装进一个小盒子里，我想送你什么？','后来有了这棵会发光的树，有了等你回家的小屋，还有一群见到你就蹦蹦跳跳的小家伙。它们替我说一句平时有点不好意思说的话，能和你成为朋友，我真的很开心。','新的一年，愿你有很多值得期待的明天，也有随时可以停下来歇歇的地方。等我们下次见面，一起去吃点甜的吧。',(f?'圣诞快乐，'+f+'。':'圣诞快乐！')+'下场雪也一起看吧！']}),
    gifts:[
      ['发一张赖床许可证','今天可以在被窝里多待十分钟。小猫已经替你按掉了闹钟，理由是它还没睡够。','再睡五分钟嘛。'],['好消息接收器','两只长耳朵，一只听你说话，一只替你收集好消息。有想说的事，随时都可以来找我。','听见你在想我了！'],
      ['一张甜品兑换券','凭这张纸条找我换一块喜欢的蛋糕。第一口、最后一口，还有最大那颗草莓，全都归你。','刚烤好，吹吹再吃。'],['给今天的你盖个章','你总能把很普通的一天讲得特别有趣。和你聊天，是我每天都很期待的一件小事。','盖章成功，优秀！'],
      ['申请暂停一小会儿','要是今天有点累，就和雪人并排站一会儿。它一整天什么也没做，还是很讨人喜欢。','我在练习发呆。'],['一张奶茶兑换券','下次见面，奶茶我请。甜度你定，小料管够，散步的时候我们可以把近况慢慢聊完。','汪！奶茶外送到啦！'],
      ['把小事讲给我听','路上遇到的猫，形状奇怪的云，刚出炉的面包。你分享的这些小事，让我也多过了半天好日子。','看，云朵像不像兔子？'],['寄往明年今天','希望那时的你打开这座小镇，会笑着想，原来去年偷偷许的愿望，真的实现了呀。','愿望已寄出！'],
      ['分你一点猫的勇气','小猫第一次跳上窗台也犹豫了好久。想试的事就慢慢试，我会在旁边为你鼓掌。','跳上去啦！'],['今天也很想你','小狗一见到你就摇尾巴。要是我也有一条尾巴，估计早就藏不住见到你时的好心情了。','一起散步，好不好？'],
      ['预约一次散步','想和你找个不用赶时间的下午，边走边聊，走到天色变成草莓牛奶那样的粉红色。','我带路，你跟上！'],['一车份的偏爱','雪橇上装了好多礼物，绕了一大圈，又全都运到了你家。没办法，收件人只写了一个名字。','下一站，去你家！'],
      ['把心事交给风','把最近的烦恼说给风车听。每转一圈，它就帮你把烦恼吹远一点。','风来啦，呼噜噜。'],['游乐园通票','今天的快乐可以无限续杯。坐上最喜欢的那匹小马，转几圈都行，我在围栏边给你拍照。','下一圈一起坐！'],
      ['热可可加棉花糖','第一口是巧克力，第二口是棉花糖，第三口是想约你出来玩的我。','加两颗棉花糖吧！'],['摔跤也算跳舞','小企鹅刚学会在冰上转圈，还不会刹车。它说，没关系，先享受转圈的快乐。','给你表演一个转身！'],
      ['慢慢到站','这趟车不赶时间。路过好看的风景，我们可以随时停下来，等看够了再出发。','呜——请上车！'],['晚归的路','把一点暖光装进口袋。下次天黑得太早，记得还有我可以陪你走一段。','我把路照亮了。'],
      ['惊喜不用等节日','愿你在很普通的星期三，也收到刚好喜欢的东西，碰到刚好想见的人。','最上面那份是你的！'],['你抽中了整片星空','悄悄告诉你，今天夜空的开关藏在这颗小小的水晶球里。准备好了吗？大家都在等你一起看礼花。','星星都为你点亮啦！']
    ]
  },
  birthday:{
    meta:f=>({title:'Happy Birthday',intro:f?'送给 '+f+' 的生日礼盒':'送给今天的寿星',townName:f?f+' 的生日小镇':'生日惊喜小镇',gateLabel:'生日快乐小镇',
      greetings:{cat:'喵，寿星 '+(f||'你')+' 来啦！',rabbit:'快去许个大大的生日愿！',tree:'点亮蜡烛，把愿望悄悄告诉我。',machine:'生日盲盒准备就绪啦！',grove:'吹落一片雪花当彩带！',cabin:'屋里藏着切好的蛋糕。',cottage:'来开一场温暖的派对吧。',celebration:f?'生日快乐，'+f+'！':'生日快乐！',letterTitle:f?'亲爱的寿星 '+f+'，':'亲爱的寿星，',signature:'年年都想陪你过生日的朋友'},
      letter:['做这座生日小镇的时候，我把最喜欢的灯光、雪景和一群爱蹦跶的小动物都塞了进去，想当成一份可以随时打开的立体生日卡送给你。','谢谢你又认真、温暖地陪世界走过了一年。那些你觉得微不足道的小瞬间，其实在朋友眼里一直都很闪闪发光。','新的一岁，不催你一定要变得多厉害，只希望你吃得香、睡得稳，心里装的都是喜欢的事，身边留的都是懂你的人。',(f?f+'，':'')+'生日快乐！愿你今年许下的所有愿望，都排着队来敲你的门。']}),
    gifts:[
      ['寿星特权卡','今天你是全小镇最大的主角，不想回的消息可以明天再回，不想早起就睡到自然醒。','今天你最大！'],['好消息接收器','新的一岁，两只长耳朵只替你拦截坏心情，把所有好运和好消息都第一时间送到你手边。','新岁好运正在派送！'],
      ['生日大蛋糕兑换券','凭这张纸条随时兑换你最爱的蛋糕口味，蜡烛点满，第一口奶油和最大的草莓都留给你。','蛋糕刚出炉啦！'],['成长勋章一枚','又平安又厉害地走过了一整年！不管顺不顺利，把日子认真过下来的你已经非常棒了。','新的一岁也超棒！'],
      ['永远保留发呆的权利','长了一岁也不必事事都端着，想偷懒、想放空、想当小朋友的时候，就来和雪人并排站一会儿。','祝你自由又松弛！'],['庆祝奶茶管够券','下次见面请你喝最喜欢的饮品，加满最爱的小料，把这一年的开心事慢慢讲给我听。','汪！寿星干杯！'],
      ['收藏日常小甜头','愿你新的一岁每天都有一点小小的甜——刚好赶上的绿灯、热乎的面包，还有聊得来的人。','今天也要甜甜的！'],['寄给下一岁的自己','点开邮筒写下今年的生日愿望吧，等明年今日再打开看看，说不定已经悄悄实现啦。','把生日愿望塞进来！'],
      ['勇气加满卡','新的一岁想去的新地方、想试的新念头，都大胆往前迈一步，身后永远有为你鼓掌的人。','大胆去试吧！'],['见到你就好开心','小狗一听说今天是你生日，尾巴摇得像小螺旋桨一样。谢谢你出现在我的世界里呀！','摇尾巴祝你生日快乐！'],
      ['把烦恼一键清空','深吸一口清清爽爽的薄荷风，把上一岁剩下的小郁闷全都留在昨天，轻装迈进新一年。','呼——烦恼清零！'],['满载偏爱的花车','雪橇绕了小镇一整圈，车上堆满丝带礼盒，每一件的收件人栏里都只写了你的名字。','生日花车送货上门！'],
      ['把顺风吹向你','风车每转一圈，就帮你把未来一年的路吹得再顺一点，愿你事事有回响、步步都踏实。','祝你一路顺风！'],['快乐无限续杯','不管几岁，开心万岁！坐上最闪亮的小木马转几圈，愿你永远保有一颗会发光的童心。','不管几岁，开心万岁！'],
      ['冬日暖手特饮','捧一杯加双份棉花糖的热可可，愿你往后的每个季节都有暖灯、热茶和贴心的人。','加双份甜度！'],['跌倒也能跳成舞','新的一岁不必追求满分，小企鹅滑冰摔跤照样笑嘻嘻。允许自己慢慢来，开心最重要。','转个圈庆祝一下！'],
      ['下一站叫心想事成','这趟生日专列已经发车，沿途停靠「健康」「暴富」「平安」和「永远快乐」。','呜——生日专列出发！'],['永远为你留一盏灯','不管走多远、回多晚，回头看时总有一盏暖暖的路灯和一扇随时欢迎你的门。','前方一路明亮！'],
      ['惊喜不只今天有','希望拆礼物的快乐不只停在生日这一天，普通的周二周四也能撞见让你眼睛一亮的好事。','快拆开看看！'],['整片夜空为你点亮','最特别的生日压轴礼物到啦！闭上眼睛许个愿吧，整座小镇的烟花和八音盒正准备为你绽放。','祝你生日快乐！']
    ]
  },
  spring:{
    meta:f=>({title:'Happy New Year',intro:f?'送给 '+f+' 的新春福礼':'送给你的新春福礼',townName:f?f+' 的新春灯会':'新春灯会小镇',gateLabel:'新春灯会小镇',
      greetings:{cat:'喵，'+(f||'你')+' 过年好呀！',rabbit:'新年大吉，一起逛灯会！',tree:'挂个红灯笼，许个新年愿！',machine:'新年福气盲盒开扭啦！',grove:'瑞雪兆丰年，接住好运！',cabin:'屋里热饺子刚出锅。',cottage:'进来围炉守岁烤烤火。',celebration:f?'新年快乐，'+f+'！万事顺意！':'新年快乐，万事顺意！',letterTitle:f?'给亲爱的 '+f+'：':'给亲爱的朋友：',signature:'祝你岁岁欢喜的朋友'},
      letter:['辞旧迎新的时候，总想送你一份不一样的新年礼物——于是把灯会、瑞雪、小火车和满天烟花都装进了这个小盒子里。','过去一年辛苦啦！不管是闪闪发光的高光时刻，还是默默咬牙扛过来的寻常日子，都成了新一年最稳的底气。','新岁启封，愿你所求皆如愿，所行化坦途；钱包鼓鼓、睡眠足足、笑口常开，常有热饭吃、常有好友伴。',(f?f+'，':'')+'新年快乐！祝我们今年胜旧年，岁岁常欢愉！']}),
    gifts:[
      ['新春睡懒觉特权','过年放假最重要的事就是把平时欠的觉补回来！小猫替你守好门，安心睡到日上三竿。','过年就要睡个够！'],['招财进宝顺风耳','两只长耳朵新年专门替你听好消息——升职加薪、身体健康、好事成双统统往你这儿跑！','新年好消息来啦！'],
      ['年夜饭加餐券','不管是饺子、汤圆还是甜点，新年胃口倍儿棒、吃嘛嘛香，而且怎么吃都不怕长胖！','新年吃顿好的！'],['旧岁圆满小红花','过去一年无论顺逆都翻篇啦，可可猫郑重给你盖个“满分过关”大红章！','旧岁圆满，新年更好！'],
      ['瑞雪兆丰年','一场好雪盖住所有旧疲惫，新的一年像刚压好的雪地一样，干净明亮、任你走出新脚印。','瑞雪兆丰年呀！'],['旺旺拜年小红包','小狗叼着好运来拜年啦！祝你新年钱包鼓鼓、人气旺旺，出门就能碰见顺心事。','汪！新年大吉大利！'],
      ['万事有“柚”顺','柚子圆滚滚，寓意新年团团圆圆、保佑平安。平时忙归忙，记得常给自己泡杯热茶。','祝你平平安安！'],['新年心愿投递口','点开邮筒写下今年最想实现的新年目标吧，放飞一盏许愿天灯，年底咱们来验收！','新年愿望寄出啦！'],
      ['芝麻开花节节高','愿你新的一年像芝麻开花一样节节高，每一点用心耕耘都能等到踏踏实实的收获。','新年节节高！'],['常聚常暖预约券','过年热闹，平时也要常联系呀！新的一年咱们多约饭、多散步，把好交情越熬越香。','新年常聚呀！'],
      ['霉运退散清风券','一阵清风把去年的小水逆、小焦躁统统吹跑，留下满格的好状态迎接新春天。','水逆退散！'],['一车年货送到门','雪橇装满瓜子糖果和沉甸甸的祝福，叮叮当当一路送到你家门口，请签收这份红火热闹！','年货祝福到家啦！'],
      ['时来运转小红车','新年转转大风车，把好风好运全都转进门来，往后日子越转越顺溜！','时来运转，呼噜噜！'],['灯会游园通票','逛庙会看花灯怎么能少得了撒欢？坐上旋转木马，愿你新的一年始终保持热烈和欢喜。','逛灯会咯！'],
      ['围炉煮茶小摊','寒冬岁末最惬意的事，莫过于手捧一杯热饮聊聊天。愿你新年手里有暖茶、心里有光亮。','围炉热饮管够！'],['滑进顺遂新一年','小企鹅在冰上灵活转圈，祝你新年面对大小事都游刃有余、轻轻松松稳稳通关！','新年稳稳通关！'],
      ['开往春天的专列','呜——新春专列鸣笛出发啦！冬天再长也会迎来春天，好风景就在前面等着我们。','呜——开往春天！'],['岁岁年年长明灯','点亮一盏暖黄花灯，照亮回家的路，也照亮你新一年想去的每一个远方。','灯火可亲，前路明亮！'],
      ['福气盲盒堆成山','拆不完的小惊喜、接不完的好福气，愿你的新年每天都像拆礼盒一样满怀期待。','福气满满一箩筐！'],['漫天烟花贺新岁','最盛大的新春烟花秀藏在这颗许愿球里！抬头看夜空，祝你新的一年璀璨又自在！','新年快乐，烟花送你！']
    ]
  }
}

export function buildPreset(key,friend=''){
  const p=Object.hasOwn(PRESETS,key)?PRESETS[key]:null
  return p?{preset:key,...p.meta(friend),gifts:ITEM_META.map(([id,name],i)=>({id,name,heading:p.gifts[i][0],text:p.gifts[i][1],say:p.gifts[i][2]}))}:null
}

export function resolveGift(base){
  const metaRec=globalThis.document?.querySelector?.('meta[name=recipient]')?.content
  const cfg=readHashConfig()||readPreviewConfig()||readEmbeddedConfig()
  const oldRec=cfg?safeStr(cfg.recipient,64):'', metaEdited=!!(cfg&&cfg._source==='embedded'&&metaRec!=null&&metaRec.trim()!==oldRec)
  const friend=safeStr(metaEdited?metaRec:(cfg?.recipient??metaRec??base.recipient),64), baseDef=base.build(friend)
  if(!cfg)return {...baseDef,recipient:base.recipient,friend,saveId:base.savePrefix+(friend||'anonymous'),legacySaveId:friend&&base.legacyPrefix?base.legacyPrefix+friend+'-v1':null,presetId:base.presetId,customSource:null}
  const requested=safeStr(cfg.preset,32)
  const np=Object.hasOwn(PRESETS,requested)?requested:base.presetId, active=(np&&np!==base.presetId?buildPreset(np,friend):null)||baseDef
  const oldActive=metaEdited?((np&&np!==base.presetId?buildPreset(np,oldRec):null)||base.build(oldRec)):null
  const pick=(v,cur,old,max=120)=>{const s=safeStr(v,max);return !s||(oldActive&&s===old)?cur:s}
  const greetings={...active.greetings}
  if(cfg.greetings&&typeof cfg.greetings==='object')for(const k of Object.keys(active.greetings))if(Object.hasOwn(cfg.greetings,k))greetings[k]=pick(cfg.greetings[k],active.greetings[k],oldActive?.greetings[k],80)
  for(const k of ['signature','letterTitle','celebration'])if(Object.hasOwn(cfg,k))greetings[k]=pick(cfg[k],greetings[k],oldActive?.greetings[k],80)
  const gm=cfg.gifts&&typeof cfg.gifts==='object'?cfg.gifts:{}
  const gifts=active.gifts.map(g=>{
    const o=Array.isArray(gm)?gm.find(x=>x?.id===g.id):(Object.hasOwn(gm,g.id)?gm[g.id]:null)
    return o&&typeof o==='object'?{id:g.id,name:safeStr(o.name,32)||g.name,heading:safeStr(o.heading,64)||g.heading,text:safeStr(o.text,300)||g.text,say:safeStr(o.say,64)||g.say}:g
  })
  const rawL=Array.isArray(cfg.letter)?cfg.letter.map(t=>safeStr(t,400)).filter(Boolean).slice(0,20):[]
  const letter=rawL.length&&!(oldActive&&rawL.length===oldActive.letter.length&&rawL.every((s,i)=>s===oldActive.letter[i]))?rawL:active.letter
  const tag=np&&np!==base.presetId?np+'-':''
  return {
    recipient:friend,friend,title:pick(cfg.title,active.title,oldActive?.title,64),intro:pick(cfg.intro,active.intro,oldActive?.intro,80),
    townName:pick(cfg.townName,active.townName,oldActive?.townName,64),gateLabel:pick(cfg.gateLabel,active.gateLabel,oldActive?.gateLabel,32),
    greetings,gifts,letter,saveId:base.savePrefix+tag+(friend||'anonymous'),
    legacySaveId:!tag&&friend&&base.legacyPrefix?base.legacyPrefix+friend+'-v1':null,presetId:np||base.presetId,customSource:cfg._source
  }
}
