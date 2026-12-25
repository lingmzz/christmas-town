// 远景按视口与时段缓存，晴雪/流星/天灯/烟花使用合批绘制，零每帧冗余分配。
const palettes=[
  ['#518ec4','#9ad4ee','#fff5d8','#fffefa','#d1e3f6','#84b3c5','#5a90a1','#caddf1'],
  ['#485280','#9e90be','#ffbdab','#ffebdb','#dfd8ef','#988eaf','#5c6988','#bbb5d3'],
  ['#101836','#283666','#677cb0','#afb9d9','#808fbf','#535a86','#28385a','#737cac']
]
const tau=Math.PI*2, pathCache=new Map(), hillsCache=new Map()
const FIR_DARK='M-32 -9Q-24 -22 -7 -47Q0 -64 8 -47L32 -9C42 7 -43 7 -32 -9'
const FIR_SNOW='M-31 -13Q-21 -22 -5 -51Q0 -60 5 -51Q17 -25 31 -13Q40 0 20 -7Q13 0 2 -9Q-8 2 -17 -6Q-39 0 -31 -13'
let hillsSize=''

export const getTimeMode=(date=new Date())=>{const h=date.getHours();return h>=6&&h<16?0:h>=16&&h<19?1:2}
const cachedPath=d=>{let p=pathCache.get(d);if(!p)pathCache.set(d,p=new Path2D(d));return p}

export function paint(canvas,w,h,mode){
  if(w<=0||h<=0)return
  const q=Math.min(devicePixelRatio||1,1)*.65, cw=Math.max(1,Math.round(w*q)), ch=Math.max(1,Math.round(h*q))
  const sizeKey=cw+'x'+ch
  if(sizeKey!==hillsSize){hillsCache.clear();hillsSize=sizeKey}
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  const canOff=typeof document!=='undefined'&&typeof document.createElement==='function'
  if(canOff&&hillsCache.has(mode)){const o=canvas.getContext('2d');o.clearRect(0,0,cw,ch);o.drawImage(hillsCache.get(mode),0,0);return}
  const raw=canOff?Object.assign(document.createElement('canvas'),{width:cw,height:ch}):null
  const ctx=(raw||canvas).getContext('2d');ctx.scale(q,q)
  let seed=3489
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const [a,b,c,d,e,f,g,i]=palettes[mode]||palettes[1], night=mode===2, stamps=new Map()
  const grad=(y,Y,...cols)=>{const gr=ctx.createLinearGradient(0,y,0,Y);cols.forEach((v,j)=>gr.addColorStop(j/(cols.length-1),v));return gr}
  const oval=(t,x,y,r,s,col)=>{t.fillStyle=col;t.beginPath();t.ellipse(x,y,r,s,0,0,tau);t.fill()}
  const bloom=(t,x,y,r,col='#ffbc5c',str=1)=>{
    const gr=t.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(.22,col+'89');gr.addColorStop(1,col+'00')
    t.save();t.globalAlpha*=str;oval(t,x,y,r,r,gr);t.restore()
  }
  const fill=(t,col,p)=>{t.fillStyle=col;t.fill(cachedPath(p))}
  const drawFirBody=(t,dark,snow,lights)=>{
    oval(t,0,0,40,4,'#61578628');t.fillStyle=dark;t.fillRect(-4,-32,8,32)
    for(let j=0;j<4;j++){
      t.save();t.translate(0,-10-j*17.5);t.scale(1-j*.161,1-j*.088)
      fill(t,dark,FIR_DARK);fill(t,snow,FIR_SNOW)
      if(lights)for(let k=-1;k<2;k++){const u=k*20+rand()*7,v=-8-rand()*9;bloom(t,u,v,6,'#ff9e1f');oval(t,u,v,1.17,1.17,'#fffdce')}
      t.restore()
    }
  }
  const drawFir=(x,y,size,dark,snow,lights=false)=>{
    if(canOff&&!lights){
      let sp=stamps.get(dark+snow)
      if(!sp){sp=Object.assign(document.createElement('canvas'),{width:100,height:120});const fc=sp.getContext('2d');fc.translate(50,112);drawFirBody(fc,dark,snow,false);stamps.set(dark+snow,sp)}
      const s=size/100;ctx.drawImage(sp,x-50*s,y-112*s,100*s,120*s);return
    }
    ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);drawFirBody(ctx,dark,snow,lights);ctx.restore()
  }
  const hill=(y,amp,col,phase)=>{
    ctx.beginPath();ctx.moveTo(0,h)
    for(let x=0;x<=w+6;x+=6)ctx.lineTo(x,h*(y+amp*Math.cos(x/w*6+phase)+.013*Math.sin(x/w*15+phase)))
    ctx.lineTo(w,h);ctx.fillStyle=col;ctx.fill()
  }
  const cottage=(x,y,size)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);oval(ctx,0,0,78,8,'#7763894a')
    fill(ctx,g,'M-45 0V-58L0 -96L45 -58V0');fill(ctx,f,'M15 -78V-106H29V-68')
    fill(ctx,i,'M-70 -49L-6 -105Q0 -109 6 -105L69 -49Q65 -40 53 -44L0 -86L-53 -44Q-66 -41 -70 -49')
    fill(ctx,d,'M-70 -51L-6 -109Q0 -114 6 -109L69 -51L52 -50L0 -94L-53 -50Z')
    for(let j=-1;j<2;j++){
      const v=j?-31:-60;ctx.fillStyle='#ffe69d';ctx.fillRect(j*26-6,v-9,12,18);bloom(ctx,j*26,v,35,'#ff9d37',.96)
      ctx.fillStyle='#ffefaf';for(let k=0;k<2;k++)ctx.fillRect(j*26-6+k*7,v-9,5,17)
    }
    ctx.restore()
  }
  ctx.fillStyle=grad(0,h*.66,a,b,c,d);ctx.fillRect(0,0,w,h)
  bloom(ctx,w*.43,h*.542,h*.44,night?'#92cbee':'#fff3b2',.52)
  for(let j=0;j<w*h/4200;j++){
    const x=rand()*w, y=rand()*h*.58, r=rand()**4*2+.46;oval(ctx,x,y,r,r,'#fff9eaa6')
    if(j%5===0&&(Math.abs(x-w/2)>Math.min(w*.31,h*.4)||y>h*.248)){
      bloom(ctx,x,y,18,'#ffea97',.55);ctx.save();ctx.translate(x,y);const s=rand()*.92+.51;ctx.scale(s,s)
      fill(ctx,'#fffacb','M0 -8Q1 0 6 0Q1 0 0 8Q-1 0 -6 0Q-1 0 0 -8');ctx.restore()
    }
  }
  if(night){bloom(ctx,.19*w,h*.25,108,'#fff5bd',.45);oval(ctx,.19*w,h*.25,24,24,'#fff6ce')}
  ctx.globalAlpha=.36;hill(.486,.049,f,2.04)
  for(let j=0;j<152;j++){const x=rand();drawFir(x*w,h*(.546+.024*Math.sin(x*13)),h*(.02+.107*rand()),f,i)}
  ctx.globalAlpha=1;hill(.555,.029,grad(.487*h,.63*h,d,i),1.63);ctx.globalAlpha=.84
  const unit=Math.min(w*.83,h)
  for(const dir of [-1,1]){
    const X=delta=>dir===-1?delta:w-delta
    for(let j=0;j<23;j++)drawFir(X(rand()*w*.39),h*(.582+rand()*.033),unit*(.081+rand()*.156),f,e)
    cottage(X(w*(dir===1?.236:.21)),h*.594,(dir===1?.084:.119)*unit)
    cottage(X(w*(dir===1?.171:.138)),h*.613,(dir===1?.147:.175)*unit)
    drawFir(X(w*.085),h*.635,unit*.285,g,e,true);drawFir(X(w*.248),h*.62,unit*.122,g,d)
  }
  ctx.globalAlpha=1;hill(.615,.019,grad(.579*h,.803*h,d,i,e),3.04)
  for(let j=0;j<83;j++)oval(ctx,w*rand(),h*(.63+.35*rand()),rand()*12+1,rand()*1.9+.4,'#ffffff42')
  for(const dir of [-1,1]){
    const X=delta=>dir===-1?delta:w-delta
    drawFir(X(w*.036),h*.718,unit*(dir===1?.445:.381),g,d,true);drawFir(X(w*(dir===1?.122:.105)),h*.692,unit*(dir===1?.184:.224),g,d,true)
  }
  hill(.876,.09,grad(.77*h,h,d,e),3.14)
  for(let j=0;j<58;j++){const x=w*rand(), y=h*rand(), r=rand()*rand()*8+1;if(Math.abs(x-w/2)>.28*w){oval(ctx,x,y,r,r,'#fff4c440');bloom(ctx,x,y,r*3,'#ffeaa9',.39)}}
  if(raw){
    const cached=Object.assign(document.createElement('canvas'),{width:cw,height:ch}), out=cached.getContext('2d'), pad=Math.ceil(6*q)
    if('filter' in out)out.filter=`blur(${2.4*q}px)`
    out.drawImage(raw,-pad,-pad,cw+pad*2,ch+pad*2);hillsCache.set(mode,cached)
    const dst=canvas.getContext('2d');dst.clearRect(0,0,cw,ch);dst.drawImage(cached,0,0)
  }
}

export function weather(canvas){
  const sky=document.querySelector('#sky'), ctx=sky.getContext('2d'), front=canvas.getContext('2d')
  const flakes=Array.from({length:180},()=>[Math.random(),Math.random(),Math.random()**2])
  const shells=[], wishLanterns=[], palette=['#ffe79b','#ffc1da','#acfff6','#ffc482','#ff9eb6','#ebc6ff'], glowCache=new Map()
  const canOff=typeof document!=='undefined'&&typeof document.createElement==='function'
  let next=0, burst=0, lastRawT=0

  const getGlow=c=>{
    let sp=glowCache.get(c)
    if(!sp){
      sp=Object.assign(document.createElement('canvas'),{width:64,height:64})
      const gc=sp.getContext('2d'), gr=gc.createRadialGradient(32,32,0,32,32,32)
      gr.addColorStop(0,c);gr.addColorStop(1,c+'00');gc.fillStyle=gr;gc.fillRect(0,0,64,64);glowCache.set(c,sp)
    }
    return sp
  }
  let auroraCanvas=null, auroraCtx=null, auroraStrips=null
  if(canOff){
    auroraCanvas=Object.assign(document.createElement('canvas'),{width:200,height:100});auroraCtx=auroraCanvas.getContext('2d')
    auroraStrips=['#b67aff','#85ffe4','#87bfff'].map(col=>{
      const s=Object.assign(document.createElement('canvas'),{width:2,height:64}), sc=s.getContext('2d'), gr=sc.createLinearGradient(0,0,0,64)
      gr.addColorStop(0,col+'00');gr.addColorStop(.81,col+'ff');gr.addColorStop(1,col+'00');sc.fillStyle=gr;sc.fillRect(0,0,2,64);return s
    })
  }
  const glow=(x,y,r,c,str,t=ctx)=>{
    t.globalAlpha=str
    if(canOff&&t.drawImage){t.drawImage(getGlow(c),x-r,y-r,r*2,r*2);return}
    const gr=t.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,c+'00');t.fillStyle=gr;t.fillRect(x-r,y-r,r*2,r*2)
  }
  const drawLantern=(t,x,y,r,fade,label='')=>{
    glow(x,y,r*(label?4.6:3.6),label?'#ffbe62':'#ffa85c',(label?.85:.72)*fade,t)
    t.globalAlpha=(label?.97:.93)*fade
    const gr=t.createLinearGradient(x,y-r,x,y+r);gr.addColorStop(0,label?'#f26d52':'#ee7058');gr.addColorStop(1,label?'#fff9ad':'#fff797')
    t.fillStyle=gr;t.beginPath();t.moveTo(x-r*.5,y+r);t.lineTo(x-r*.8,y-r);t.quadraticCurveTo(x,y-1.3*r,x+r*.8,y-r);t.lineTo(x+r*.5,y+r);t.fill()
    t.strokeStyle='#bf623b';t.lineWidth=label?1.6:1.4;t.beginPath();t.moveTo(x-r*.5,y+r);t.lineTo(x+r*.5,y+r);t.stroke()
    if(label&&t.fillText){
      t.font='700 13px "Microsoft YaHei","PingFang SC",sans-serif';t.textAlign='center'
      t.fillStyle='#532e3b99';t.fillText('✦ '+label,x+1,y+r+18);t.fillStyle='#fff9e6';t.fillText('✦ '+label,x,y+r+17)
    }
  }
  function rocket(t0,x,y,r,shape,manual=false){
    const shade=palette[burst++%palette.length], rays=[]
    for(let k=0;k<72;k++){
      const a=k/72*tau, rad=k%3?.88+Math.random()*.12:.26+Math.random()*.42
      let vx=Math.cos(a), vy=Math.sin(a)
      if(shape===1){vx=Math.sin(a)**3;vy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16}
      else if(shape===2){const l=.72+.28*Math.cos(5*a);vx*=l;vy*=l}
      rays.push({vx:vx*rad,vy:vy*rad,w:Math.random()*1.32+1,gold:k%4===0})
    }
    shells.push({t0,x,y,r,rays,shade,manual});if(shells.length>18)shells.shift()
  }

  function render(time,mode,party,w,h,fx,reduce){
    if(w<=0||h<=0)return
    const t=reduce?0:time;lastRawT=time
    const q=Math.min(devicePixelRatio||1,1.25), cw=Math.floor(w*q), ch=Math.floor(h*q)
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=sky.width=cw;canvas.height=sky.height=ch;front.scale(q,q);ctx.scale(q,q)}
    front.clearRect(0,0,w,h);ctx.clearRect(0,0,w,h)
    if(mode===2){
      ctx.globalCompositeOperation='lighter'
      if(auroraCtx&&ctx.drawImage){
        const aw=auroraCanvas.width, ah=auroraCanvas.height;auroraCtx.clearRect(0,0,aw,ah);auroraCtx.globalCompositeOperation='lighter'
        for(let l=0;l<(party?3:2);l++)for(let x=0;x<aw;x+=3){
          const u=x/aw, y=ah*(.44+.11*l+.15*Math.sin(7*u+t*.46+l)+.1*Math.sin(13*u-t*.35))
          auroraCtx.globalAlpha=Math.max(.05,(party?.35:.24)+.03*Math.sin(u*40+t)+.045*Math.sin(u*14+t*.6))
          auroraCtx.drawImage(auroraStrips[l],x,y-ah*.53,3.5,ah*.62)
        }
        auroraCtx.globalAlpha=1;auroraCtx.globalCompositeOperation='source-over';ctx.drawImage(auroraCanvas,0,0,w,h*.55)
      }else for(let l=0;l<(party?3:2);l++){
        const col=['#b67aff','#85ffe4','#87bfff'][l]
        for(let x=0;x<w;x+=12){
          const u=x/w, y=h*(.23+.06*l+.079*Math.sin(7*u+t*.46+l)+.053*Math.sin(13*u-t*.35))
          const gr=ctx.createLinearGradient(x,y-h*.281,x,y+28), al=Math.max(0,Math.min(255,Math.round((party?90:61)+6*Math.sin(x*.28+t)+11*Math.sin(x*.057+t*.6))))
          gr.addColorStop(0,col+'00');gr.addColorStop(.81,col+al.toString(16).padStart(2,'0'));gr.addColorStop(1,col+'00')
          ctx.fillStyle=gr;ctx.fillRect(x,y-h*.281,12,h*.281+28)
        }
      }
      ctx.globalCompositeOperation='source-over'
    }
    // 3 档透明度合批绘制雪花（180 粒 -> 仅 3 次 fill，零字符串拼接）
    const flakeCount=Math.min(flakes.length,w*h/5200+50)
    front.fillStyle='#ffffff'
    for(let b=0;b<3;b++){
      front.globalAlpha=.35+b*.25;front.beginPath()
      for(let j=b;j<flakeCount;j+=3){
        const [x,y,r]=flakes[j], rad=.7+r*r*4, cx=x*w+Math.sin(j+t*.53)*14, cy=(y*(h+30)+t*(10+r*36))%(h+30)-15
        front.moveTo(cx+rad,cy);front.arc(cx,cy,rad,0,tau)
      }
      front.fill()
    }
    front.globalAlpha=1
    const unit=Math.min(w,h)
    if(fx[0]||party)for(let j=0;j<40;j++){
      const x=(Math.sin(63.51*j)*.49+.5)*w+14*Math.sin(t+j), y=h*(.825-((j*.354+t*.039)%1)*.644), pulse=.5+.5*Math.sin(2.4*t+j*16)
      glow(x,y,6+6*pulse,'#ffd15a',pulse*.77);ctx.globalAlpha=pulse;ctx.fillStyle='#fff6bd'
      ctx.fillRect(x-1,y-2,2,5);ctx.fillRect(x-2,y-1,5,2)
    }
    if(fx[1]||party){
      const dx=-w*.435, dy=h*.436, tail=unit*.2/Math.hypot(dx,dy);ctx.lineWidth=1.891
      for(let j=0;j<6;j++){
        const v=(t*.383+j*.387)%1, x=w*(.17+.78*((j*.367+.326)%1))+(v-.5)*dx, y=-.047*h+v*dy, X=x-dx*tail, Y=y-dy*tail
        const gr=ctx.createLinearGradient(x,y,X,Y);gr.addColorStop(0,'#fff5bf');gr.addColorStop(1,'#fffeea00')
        const a=Math.sin(v*Math.PI)**2;ctx.globalAlpha=a;ctx.strokeStyle=gr
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();glow(x,y,7,'#fffad8',a)
      }
    }
    if(fx[2]||party)for(let j=0;j<14;j++){
      const u=(j*.371+t*.046)%1
      drawLantern(ctx,(j%2?.776:.057)*w+(j*.0353%.18)*w+Math.sin(t*.48+j)*12,h*(.621-u*.672),unit*(.006+.006*(j%3)),Math.sin(u*Math.PI))
    }
    for(let j=wishLanterns.length-1;j>=0;j--){
      const l=wishLanterns[j], u=(time-l.t0)/13
      if(u>1){wishLanterns.splice(j,1);continue}
      if(u<0)continue
      front.save?.()
      drawLantern(front,l.x*w+Math.sin(time*.7+j)*18,h*(.72-u*.78),Math.max(11,unit*.019),Math.sin(Math.min(1,u*5)*Math.PI/2)*(1-Math.max(0,(u-.78)/.22)),l.label)
      front.restore?.()
    }
    if(!party){next=0;burst=0}
    else if(party>next){
      const volley=party<1.2||party>12.5||burst%6===2, side=burst%2
      for(let j=0;j<(volley?2:1);j++)rocket(t+j*.11+(reduce?-.88:0),((j+side)%2?.704:.095)+Math.random()*.2,.128+Math.random()*.153,.112+Math.random()*.079,burst%5<3?0:burst%5-2)
      next=party+(volley?.354:.329)
    }
    ctx.globalCompositeOperation='lighter'
    for(let j=shells.length-1;j>=0;j--){
      const s=shells[j], dt=(s.manual?time:t)-s.t0, x=w*s.x, y=h*s.y
      if(dt>2.6||(!s.manual&&reduce&&j<shells.length-4)){shells.splice(j,1);continue}
      if(dt<0)continue
      if(dt<.53){
        const py=y+h*.489*(1-dt/.53)**2, gr=ctx.createLinearGradient(x,py,x,py+unit*.12)
        gr.addColorStop(0,s.shade);gr.addColorStop(1,s.shade+'00')
        ctx.globalAlpha=.94;ctx.strokeStyle=gr;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,py);ctx.lineTo(x,py+unit*.12);ctx.stroke()
        glow(x,py,8,s.shade,.814);continue
      }
      const u=(dt-.53)/2.07, r=unit*s.r*(1-(1-u)**4), tail=unit*s.r*(1-(1-Math.max(0,u-.112))**4)
      const grav=u*u*unit*.112, tGrav=Math.max(0,u-.112)**2*unit*.112, baseA=1-u*u
      glow(x,y,unit*s.r*.78,s.shade,.49*(1-u)**6);ctx.lineWidth=1.45
      for(let pass=0;pass<2;pass++){
        const isGold=pass===1, col=isGold?'#fff3aa':s.shade
        ctx.strokeStyle=ctx.fillStyle=col;ctx.globalAlpha=baseA*.76;ctx.beginPath()
        for(const ray of s.rays)if(ray.gold===isGold){ctx.moveTo(x+ray.vx*r,y+ray.vy*r+grav);ctx.lineTo(x+ray.vx*tail,y+ray.vy*tail+tGrav)}
        ctx.stroke();ctx.globalAlpha=baseA
        for(const ray of s.rays)if(ray.gold===isGold)ctx.fillRect(x+ray.vx*r-1,y+ray.vy*r+grav-1,ray.w,ray.w)
      }
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  }
  render.firework=(nx,ny,shape)=>rocket(lastRawT,Math.max(.06,Math.min(.94,nx)),Math.max(.08,Math.min(.62,ny)),.105+Math.random()*.065,shape??(burst%5<3?0:burst%5-2),true)
  render.wishLantern=(nx=.5,text='')=>{wishLanterns.push({t0:lastRawT,x:Math.max(.18,Math.min(.82,nx)),label:String(text||'').trim().slice(0,14)});if(wishLanterns.length>10)wishLanterns.shift()}
  return render
}
