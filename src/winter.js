// 远景按视口重绘，近景、村庄和礼物由 Three.js 渲染。
const palettes=[
  ['#518ec4','#9ad4ee','#fff5d8','#fffefa','#d1e3f6','#84b3c5','#5a90a1','#caddf1'],
  ['#485280','#9e90be','#ffbdab','#ffebdb','#dfd8ef','#988eaf','#5c6988','#bbb5d3'],
  ['#101836','#283666','#677cb0','#afb9d9','#808fbf','#535a86','#28385a','#737cac']
]
export function paint(canvas,w,h,mode) {
  const q=Math.min(devicePixelRatio,2)
  canvas.width=w*q
  canvas.height=h*q
  const ctx=canvas.getContext('2d')
  ctx.scale(q,q)
  let seed=3489
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const [a,b,c,d,e,f,g,i]=palettes[mode]
  const night=mode===2
  function gradient(y,Y,...colors){
    const grad=ctx.createLinearGradient(0,y,0,Y)
    colors.forEach((v,j)=>grad.addColorStop(j/(colors.length-1),v))
    return grad
  }
  function oval(x,y,r,s,color){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,r,s,0,0,Math.PI*2)
    ctx.fill()
  }
  function bloom(x,y,r,col='#ffbc5c',strength=1) {
    const grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,col)
    grad.addColorStop(.22,col+'89')
    grad.addColorStop(1,col+'00')
    ctx.save()
    ctx.globalAlpha*=strength
    oval(x,y,r,r,grad)
    ctx.restore()
  }
  function fill(color,path){
    ctx.fillStyle=color
    ctx.fill(new Path2D(path))
  }
  ctx.fillStyle=gradient(0,h*.66,a,b,c,d)
  ctx.fillRect(0,0,w,h)
  bloom(w*.43,h*.542,h*.44,night?'#92cbee':'#fff3b2',.52)
  for(let j=0;j<w*h/4200;j++){
    const x=rand()*w,y=rand()*h*.58,r=rand()**4*2+.46
    oval(x,y,r,r,'#fff9eaa6')
    if(j%5===0&&(Math.abs(x-w/2)>Math.min(w*.31,h*.4)||y>h*.248)){
      bloom(x,y,18,'#ffea97',.55)
      ctx.save()
      ctx.translate(x,y)
      const scale=rand()*.92+.51
      ctx.scale(scale,scale)
      fill('#fffacb','M0 -8Q1 0 6 0Q1 0 0 8Q-1 0 -6 0Q-1 0 0 -8')
      ctx.restore()
    }
  }
  if(night){
    bloom(.19*w,h*.25,108,'#fff5bd',.45)
    oval(.19*w,h*.25,24,24,'#fff6ce')
  }
  function hill(y,amp,col,phase) {
    ctx.beginPath()
    ctx.moveTo(0,h)
    for(let x=0;x<=w+4;x+=4)ctx.lineTo(x,h*(y+amp*Math.cos(x/w*6+phase)+.013*Math.sin(x/w*15+phase)))
    ctx.lineTo(w,h)
    ctx.fillStyle=col
    ctx.fill()
  }
  function fir(x,y,size,dark,snow,lights=false) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(size/100,size/100)
    oval(0,0,40,4,'#61578628')
    ctx.fillStyle=dark
    ctx.fillRect(-4,-32,8,32)
    for(let j=0;j<4;j++){
      ctx.save()
      ctx.translate(0,-10-j*17.5)
      ctx.scale(1-j*.161,1-j*.088)
      fill(dark,'M-32 -9Q-24 -22 -7 -47Q0 -64 8 -47L32 -9C42 7 -43 7 -32 -9')
      fill(snow,'M-31 -13Q-21 -22 -5 -51Q0 -60 5 -51Q17 -25 31 -13Q40 0 20 -7Q13 0 2 -9Q-8 2 -17 -6Q-39 0 -31 -13')
      if(lights)for(let k=-1;k<2;k++){
        const u=k*20+rand()*7,v=-8-rand()*9
        bloom(u,v,6,'#ff9e1f')
        oval(u,v,1.17,1.17,'#fffdce')
      }
      ctx.restore()
    }
    ctx.restore()
  }
  function cottage(x,y,size){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(size/100,size/100)
    oval(0,0,78,8,'#7763894a')
    fill(g,'M-45 0V-58L0 -96L45 -58V0')
    fill(f,'M15 -78V-106H29V-68')
    fill(i,'M-70 -49L-6 -105Q0 -109 6 -105L69 -49Q65 -40 53 -44L0 -86L-53 -44Q-66 -41 -70 -49')
    fill(d,'M-70 -51L-6 -109Q0 -114 6 -109L69 -51L52 -50L0 -94L-53 -50Z')
    for(let j=-1;j<2;j++){
      const v=j?-31:-60
      ctx.fillStyle='#ffe69d'
      ctx.fillRect(j*26-6,v-9,12,18)
      bloom(j*26,v,35,'#ff9d37',.96)
      ctx.fillStyle='#ffefaf'
      for(let k=0;k<2;k++)ctx.fillRect(j*26-6+k*7,v-9,5,17)
    }
    ctx.restore()
  }
  ctx.globalAlpha=.36
  hill(.486,.049,f,2.04)
  for(let j=0;j<152;j++){
    const x=rand()
    fir(x*w,h*(.546+.024*Math.sin(x*13)),h*(.02+.107*rand()),f,i)
  }
  ctx.globalAlpha=1
  hill(.555,.029,gradient(.487*h,.63*h,d,i),1.63)
  ctx.globalAlpha=.84
  const unit=Math.min(w*.83,h)
  for(const dir of [-1,1]){
    const X=delta=>dir===-1?delta:w-delta
    for(let j=0;j<23;j++)fir(X(rand()*w*.39),h*(.582+rand()*.033),unit*(.081+rand()*.156),f,e)
    cottage(X(w*(dir===1?.236:.21)),h*.594,(dir===1?.084:.119)*unit)
    cottage(X(w*(dir===1?.171:.138)),h*.613,(dir===1?.147:.175)*unit)
    fir(X(w*.085),h*.635,unit*.285,g,e,true)
    fir(X(w*.248),h*.62,unit*.122,g,d)
  }
  ctx.globalAlpha=1
  hill(.615,.019,gradient(.579*h,.803*h,d,i,e),3.04)
  for(let j=0;j<83;j++){
    const x=w*rand(), y=h*(.63+.35*rand())
    oval(x,y,rand()*12+1,rand()*1.9+.4,'#ffffff42')
  }
  for(const dir of [-1,1]){
    const X=delta=>dir===-1?delta:w-delta
    fir(X(w*.036),h*.718,unit*(dir===1?.445:.381),g,d,true)
    fir(X(w*(dir===1?.122:.105)),h*.692,unit*(dir===1?.184:.224),g,d,true)
  }
  hill(.876,.09,gradient(.77*h,h,d,e),3.14)
  for(let j=0;j<58;j++){
    const x=w*rand(),y=h*rand(),r=rand()*rand()*8+1
    if(Math.abs(x-w/2)>.28*w){
      oval(x,y,r,r,'#fff4c440')
      bloom(x,y,r*3,'#ffeaa9',.39)
    }
  }
}
export function weather(canvas){
  const sky=document.querySelector('#sky')
  const ctx=sky.getContext('2d'),front=canvas.getContext('2d')
  const flakes=Array.from({length:200},()=>[Math.random(),Math.random(),Math.random()**2])
  const shells=[]
  let next=0,burst=0
  const palette=['#ffe79b','#ffc1da','#acfff6','#ffc482','#ff9eb6','#ebc6ff']
  const tau=Math.PI*2
  function trail(x,y,X,Y,col,width){
    ctx.strokeStyle=col
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(X,Y)
    ctx.stroke()
  }
  function glow(x,y,r,c,strength){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c);g.addColorStop(1,c+'00')
    ctx.globalAlpha=strength
    ctx.fillStyle=g
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  function rocket(t,x,y,r,shape){
    const shade=palette[burst++%palette.length]
    const rays=[]
    for(let k=0;k<92;k++){
      const a=k/92*tau
      const radius=k%3?.88+Math.random()*.12:.26+Math.random()*.42
      let vx=Math.cos(a),vy=Math.sin(a)
      if(shape===1){
        vx=Math.sin(a)**3
        vy=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16
      }
      if(shape===2){
        const length=.72+.28*Math.cos(5*a)
        vx*=length;vy*=length
      }
      rays.push({vx:vx*radius,vy:vy*radius,width:Math.random()*1.32+1,k})
    }
    shells.push({t,x,y,r,rays,shade})
  }
  return (time,mode,party,w,h,fx,reduce)=>{
    const t=reduce?0:time
    const q=Math.min(devicePixelRatio,1.5)
    if(canvas.width!==Math.floor(w*q)||canvas.height!==Math.floor(h*q)){
      canvas.width=w*q; canvas.height=h*q
      sky.width=canvas.width;sky.height=canvas.height
      front.scale(q,q);ctx.scale(q,q)
    }
    front.clearRect(0,0,w,h)
    ctx.clearRect(0,0,w,h)
    if(mode===2){
      ctx.globalCompositeOperation='lighter'
      for(let layer=0;layer<(party?3:2);layer++){
        const col=['#b67aff','#85ffe4','#87bfff'][layer]
        for(let x=0;x<w;x+=4){
          const u=x/w
          const y=h*(.23+.06*layer+.079*Math.sin(7*u+t*.46+layer)+.053*Math.sin(13*u-t*.35))
          const grad=ctx.createLinearGradient(x,y-h*.281,x,y+28)
          grad.addColorStop(0,col+'00')
          const alpha=Math.round((party?90:61)+6*Math.sin(x*.28+t)+11*Math.sin(x*.057+t*.6))
          grad.addColorStop(.81,col+alpha.toString(16))
          grad.addColorStop(1,col+'00')
          ctx.fillStyle=grad
          ctx.fillRect(x,y-h*.281,4,h*.281+28)
        }
      }
      ctx.globalCompositeOperation='source-over'
    }
    for(let j=0;j<Math.min(200,w*h/4300+55);j++){
      const [x,y,r]=flakes[j]
      const v=(y*(h+30)+t*(10+r*36))%(h+30)-15
      front.fillStyle='rgba(255,255,255,'+(.9-r*.59)+')'
      front.beginPath()
      front.arc(x*w+Math.sin(j+t*.53)*14,v,.7+r*r*4,0,7)
      front.fill()
    }
    const unit=Math.min(w,h)
    if(fx[0]||party){
      for(let j=0;j<46;j++){
        const x=(Math.sin(63.51*j)*.49+.5)*w+14*Math.sin(t+j)
        const y=h*(.825-((j*.354+t*.039)%1)*.644)
        const pulse=.5+.5*Math.sin(2.4*t+j*16)
        glow(x,y,6+6*pulse,'#ffd15a',pulse*.77)
        ctx.globalAlpha=pulse
        ctx.fillStyle='#fff6bd'
        ctx.fillRect(x-1,y-2,2,5);ctx.fillRect(x-2,y-1,5,2)
      }
    }
    if(fx[1]||party){
      // 先换算成屏幕像素，再沿实际飞行方向向后取一段尾迹。
      const dx=-w*.435,dy=h*.436
      const tail=unit*.2/Math.hypot(dx,dy)
      for(let j=0;j<6;j++){
        const v=(t*.383+j*.387)%1
        // 最亮的时刻在轨迹中点，两边留出淡入淡出的空间。
        const midX=w*(.17+.78*((j*.367+.326)%1))
        const x=midX+(v-.5)*dx,y=-.047*h+v*dy
        const X=x-dx*tail,Y=y-dy*tail
        const g=ctx.createLinearGradient(x,y,X,Y)
        g.addColorStop(0,'#fff5bf')
        g.addColorStop(1,'#fffeea00')
        ctx.globalAlpha=Math.sin(v*Math.PI)**2
        trail(x,y,X,Y,g,1.891)
        glow(x,y,7,'#fffad8',ctx.globalAlpha)
      }
    }
    if(fx[2]||party){
      for(let j=0;j<14;j++){
        const u=(j*.371+t*.046)%1
        const x=(j%2?.776:.057)*w+(j*.0353%.18)*w+Math.sin(t*.48+j)*12
        const y=h*(.621-u*.672)
        const r=unit*(.006+.006*(j%3))
        glow(x,y,r*3.6,'#ffa85c',.72*Math.sin(u*Math.PI))
        ctx.globalAlpha=.93*Math.sin(u*Math.PI)
        const g=ctx.createLinearGradient(x,y-r,x,y+r)
        g.addColorStop(0,'#ee7058')
        g.addColorStop(1,'#fff797')
        ctx.fillStyle=g
        ctx.beginPath()
        ctx.moveTo(x-r*.48,y+r)
        ctx.lineTo(x-r*.77,y-r)
        ctx.quadraticCurveTo(x,y-1.28*r,x+r*.77,y-r)
        ctx.lineTo(x+r*.48,y+r)
        ctx.fill()
        trail(x-r*.48,y+r,x+r*.48,y+r,'#bf623b',1.4)
      }
    }
    // 礼花先升空再绽放。几轮双侧齐放穿插心形、五角星和金色拖尾。
    if(!party){next=0;burst=0;shells.length=0}
    else if(party>next){
      const volley=party<1.2||party>12.5||burst%6===2
      const side=burst%2
      const n=volley?2:1
      for(let j=0;j<n;j++){
        const x=((j+side)%2?.704:.095)+Math.random()*.2
        rocket(t+j*.11+(reduce?-.88:0),x,.128+Math.random()*.153,.112+Math.random()*.079,burst%5<3?0:burst%5-2)
      }
      next=party+(volley?.354:.329)
    }
    ctx.globalCompositeOperation='lighter'
    for(let j=shells.length-1;j>=0;j--){
      const s=shells[j]
      const dt=t-s.t,x=w*s.x,y=h*s.y
      if(dt>2.6||reduce&&j<shells.length-4){shells.splice(j,1);continue}
      if(dt<0)continue
      if(dt<.53){
        const f=1-dt/.53
        const py=y+h*.489*f*f
        const g=ctx.createLinearGradient(x,py,x,py+unit*.12)
        g.addColorStop(0,s.shade)
        g.addColorStop(1,s.shade+'00')
        ctx.globalAlpha=.94
        trail(x,py,x,py+unit*.12,g,2)
        glow(x,py,8,s.shade,.814)
        continue
      }
      const u=(dt-.53)/2.07
      const r=unit*s.r*(1-(1-u)**4)
      const tail=unit*s.r*(1-(1-Math.max(0,u-.112))**4)
      glow(x,y,unit*s.r*.78,s.shade,.49*(1-u)**6)
      for(const ray of s.rays){
        const px=x+ray.vx*r,py=y+ray.vy*r+u*u*unit*.112
        const color=ray.k%4===0?'#fff3aa':s.shade
        const alpha=(1-u*u)*(.82+.18*Math.sin(ray.k+t*16))
        ctx.globalAlpha=alpha*.743
        trail(px,py,x+ray.vx*tail,y+ray.vy*tail+Math.max(0,u-.112)**2*unit*.112,color,ray.width*.819)
        ctx.fillStyle=color
        ctx.globalAlpha=alpha
        ctx.fillRect(px-1,py-1,ray.width,ray.width)
      }
    }
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=1
  }
}
