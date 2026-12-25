import * as T from 'three'
import {group,block,ball,mesh,path,star,sprig,ring,gold,cream,bake,shadow,tempGeo} from './clay.js'
import {friend} from './gift.js'

const silk='#d82e43', trim='#ffbd68', paper='#ffe4b5', vec=a=>new T.Vector3(...a)
const PANEL_DECOR=[[.63,.55,.115,4],[1.23,1,.145,5],[.71,1.52,.097,4],[1.36,.39,.048],[.57,1.06,.054],[1.23,1.6,.04],[.95,.77,.044],[.94,.31,.032]]

function ribbon(parent,points,width,loop){
  const curve=new T.CatmullRomCurve3(points.map(vec)), v=[], ix=[], edges=[[],[]], N=28, m=8
  for(let i=0;i<=N;i++){
    const t=i/N, center=curve.getPoint(t), tan=curve.getTangent(t)
    const side=loop?vec([0,-.265,1]):vec([1,0,0])
    side.addScaledVector(tan,-tan.dot(side)).normalize()
    side.applyAxisAngle(tan,loop?.115*Math.sin(6*t):.052*Math.sin(5*t))
    const normal=new T.Vector3().crossVectors(tan,side), w=width*(loop?.54+.52*Math.sin(t*Math.PI):.68+.38*t)
    const pt=(a,b)=>center.clone().addScaledVector(side,a*w).addScaledVector(normal,b*.036+(1-a*a)*.042)
    for(let j=0;j<m;j++){
      const a=Math.PI*2*j/m;v.push(...pt(Math.cos(a),Math.sin(a)).toArray())
      const u=i*m+j, q=i*m+(j+1)%m;if(i<N)ix.push(u,q,u+m,q,q+m,u+m)
    }
    edges[0].push(pt(.99,0).toArray());edges[1].push(pt(-.99,0).toArray())
  }
  for(let j=1;j<m-1;j++)ix.push(0,j+1,j,N*m,N*m+j,N*m+j+1)
  const geo=tempGeo(new T.BufferGeometry())
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals()
  mesh(parent,geo,new T.MeshStandardMaterial({color:silk,roughness:.29,metalness:.1,side:T.DoubleSide}))
  edges.forEach(e=>path(parent,trim,e,.013))
}
function tag(lid,disposables){
  path(lid,gold,[[.074,.531,.234],[.428,.419,.706],[.903,.358,1.192],[1.085,.35,1.623],[1.104,.281,1.778],[1.03,-.17,1.83]],.021)
  const g=group(lid,1.04,-.15,1.83);g.rotation.set(-.12,0,.26)
  ring(g,gold,0,-.01,0,.074,.02);block(g,gold,0,-.45,0,.69,.86,.072,.06)
  block(g,'#ffefcb',0,-.45,.025,.65,.82,.07,.06);ball(g,'#986239',0,-.11,.063,.042,.042,.01)
  const cv=document.createElement('canvas');cv.width=384;cv.height=480
  const ctx=cv.getContext('2d');ctx.fillStyle='#a3313c';ctx.textAlign='center'
  ctx.font='italic bold 90px Georgia,serif';if(friend)ctx.fillText('To',190,158)
  ctx.font='bold 172px Georgia,serif';ctx.fillText(friend||'✦',192,friend?327:273,335)
  ctx.font='78px serif';ctx.fillText('♥',192,419)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry(.635,.81), mat=new T.MeshBasicMaterial({map,transparent:true})
  disposables.push(map,geo,mat)
  mesh(g,geo,mat,0,-.455,.064)
}
export function makeBox(p,{openOnly=false}={}){
  const root=group(p), panels=[], bands=[], tails=[], disposables=[]
  root.rotation.y=-.34
  const base=block(root,paper,0,.095,0,3.2,.19,3.2,.065)
  shadow(root,0,0,5.9,5.7,.62)
  for(let i=0;i<4;i++){
    const face=group(root);face.rotation.y=i*Math.PI/2
    const panel=group(face,0,.12,1.52);panels.push(panel)
    block(panel,paper,0,1,0,3.18,2,.155,.055);block(panel,'#e4a15a',0,.115,.082,3.14,.035,.015,.008)
    if(!openOnly)for(const k of [-1,1])for(const [x,y,r,n] of PANEL_DECOR)
      n?(star(panel,'#efab48',x*k,y,.085,r,n).rotation.z=n===5?.22*k:0):ball(panel,'#e59d46',x*k,y,.083,r,r,.012)
    bake(panel)
    if(!openOnly){
      const band=group(panel,0,1,.095)
      block(band,silk,0,0,0,.64,2.22,.067,.033)
      for(const k of [-1,1])block(band,trim,k*.27,0,.035,.015,2.2,.01)
      bands.push(bake(band))
    }
  }
  const lid=group(root,0,2.25,0), bow=group(lid,0,.687,0)
  if(openOnly){
    lid.visible=false;root.position.y=-.587;root.rotation.y=0
    panels.forEach((w,i)=>{w.rotation.x=Math.PI/2;if(i%2)w.scale.y=1.425})
    return {root,lid,bow,tails,panels,bands,base,loosen(){},disposeLid(){}}
  }
  const lidBody=group(lid)
  block(lidBody,'#c98c52',0,-.272,0,3.28,.12,3.28,.05);block(lidBody,cream,0,0,0,3.43,.59,3.43,.085);block(lidBody,'#ffbd5e',0,-.193,0,3.44,.04,3.44,.019)
  for(let i=0;i<2;i++){
    const g=group(lidBody);g.rotation.y=i*Math.PI/2;const lift=i*.018
    block(g,silk,0,.015+lift,0,.66,.677,3.49,.052)
    for(const k of [-1,1]){
      block(g,trim,k*.279,.015+lift,0,.016,.685,3.498,.008)
      for(const s of [-1,1])for(let j=0;j<4;j++)ball(g,gold,k*(.54+.314*j),.036,s*1.712,.03)
    }
  }
  tag(lidBody,disposables);bake(lidBody)
  for(const k of [-1,1]){
    ribbon(bow,[[.052*k,.035,0],[.573*k,.458,-.095],[1.152*k,.667,-.05],[1.418*k,.377,.023],[1.255*k,.079,.041],[.703*k,-.012,.042],[.05*k,.015,.093]],.373,true)
    const tail=group(lid,0,.468,0);tail.rotation.order='YXZ';tail.rotation.y=k*Math.PI/2
    ribbon(tail,[[0,0,0],[-k*.316,.032,.392],[-k*.661,-.014,.957],[-k*.862,-.02,1.515],[-k*.887,-.051,1.711],[-k*.903,-.155,1.827],[-k*.912,-.362,1.866],[-k*.901,-.731,1.907],[-k*.822,-.885,1.982]],.259,false)
    tails.push(bake(tail))
  }
  block(bow,'#e83141',0,.047,.11,.59,.514,.74,.2);sprig(bow,.11,.095,.469,1.19)
  for(const k of [-1,1]){
    const bell=group(bow,.11+k*.126,-.066,.53);bell.rotation.z=.28*k
    ball(bell,gold,0,0,0,.139,.149,.139);ring(bell,'#ffcf64',0,-.048,0,.137,.02).rotation.x=Math.PI/2;ball(bell,'#8f4425',0,-.114,.084,.033)
  }
  bake(bow)
  let disposed=false
  return {
    root,lid,bow,tails,panels,bands,base,
    loosen(u,sway=0){
      bow.position.y=.687+u*.65;bow.scale.set(1+.25*u,1-.94*u,1-.76*u);bow.rotation.z=sway
      for(const t of tails){t.position.set(Math.sign(t.rotation.y)*u*.369,.468+u*.035,0);t.rotation.x=-u*.268;t.scale.x=1-u*.986}
    },
    disposeLid(){
      if(disposed)return;disposed=true
      for(const o of [lid,...bands]){o.traverse(m=>{if(m.isMesh&&m.geometry?.attributes?.color)m.geometry.dispose()});o.removeFromParent()}
      for(const d of disposables)d.dispose()
    }
  }
}
