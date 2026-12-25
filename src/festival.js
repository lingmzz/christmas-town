import * as T from 'three'
import {group,block,ball,star,ring,path,bake,cyl,red,wine,pine,cream,gold,white,sprig,lamp,glow,cocoa} from './clay.js'

// 会动的部件单独烘焙，避免每帧重建小镇。
export function decoration(id){
  const p=new T.Group()
  let rotor
  const top=(y,r,c=red)=>{cyl(p,c,0,y,0,r,.44,.064);ball(p,gold,0,y+.258,0,.092)}
  if(id==='carousel'){
    cyl(p,wine,0,.14,0,1.066,.24)
    for(const y of [.226,1.671])ring(p,gold,0,y,0,1.027,.052).rotation.x=Math.PI/2
    cyl(p,gold,0,.938,0,.112,1.54)
    top(1.963,1.078)
    rotor=group(p)
    for(let i=0;i<6;i++){
      const g=group(rotor)
      g.rotation.y=i*Math.PI/3
      cyl(g,gold,0,.92,.727,.026,1.5)
      ball(g,i%2?pine:cream,0,.819,.729,.32,.176,.143)
      ball(g,white,.207,1.01,.729,.135,.175,.118).rotation.z=-.46
      ball(g,cocoa,.25,1.052,.831,.021)
      ball(g,red,-.02,.938,.735,.146,.117,.168)
      for(const k of [-1,1])ball(g,cream,k*.172,.669,.716,.05,.14,.064).rotation.z=k*.33
      ball(g,cream,-.311,.718,.73,.102,.168,.092).rotation.z=.56
      ball(g,i%2?cream:red,0,1.716,.922,.503,.174,.192)
      star(g,lamp,0,1.739,1.13,.086)
    }
  }
  if(id==='windmill'){
    block(p,'#f1ad88',0,1,0,1.103,2.04,1.083)
    block(p,wine,0,.463,.54,.513,.924,.105)
    block(p,lamp,0,.543,.608,.309,.324,.05)
    for(const k of [-1,1])block(p,white,0,1.14,k*.556,1.269,.129,.136)
    top(2.25,.91,pine)
    // 屋檐最外沿 z=.91，转子背面 z=1.047，轮轴将叶片与塔身隔开。
    cyl(p,wine,0,1.73,.816,.105,.62).rotation.x=Math.PI/2
    rotor=group(p,0,1.73,1.1)
    for(let j=0;j<4;j++){
      const g=group(rotor)
      g.rotation.z=j*Math.PI*.5
      block(g,cream,0,.59,0,.262,.923,.106)
      block(g,red,.05,.689,.053,.144,.543,.044)
    }
    ball(rotor,gold,0,0,.069,.163)
  }
  if(id==='market'){
    block(p,pine,0,.373,0,1.644,.752,.89)
    block(p,cream,0,.739,.031,1.883,.124,1.09)
    for(const k of [-1,1])cyl(p,gold,k*.786,1.22,-.3,.059,1.027)
    for(let j=-3;j<=3;j++){
      const c=j%2?red:cream
      block(p,c,j*.273,1.672,0,.28,.132,1.419).rotation.x=.3
      ball(p,c,j*.273,1.425,.648,.141,.16,.081)
    }
    for(const x of [-.48,0,.48]){
      cyl(p,red,x,.937,0,.122,.267)
      ball(p,white,x,1.066,0,.122,.076,.122)
      ring(p,red,x+.13,.959,0,.077,.022)
    }
    sprig(p,0,.434,.493,1.48)
  }
  if(id==='rink'){
    cyl(p,'#74b4cb',0,.079,0,1.135,.161)
    ring(p,white,0,.166,0,1.086,.084).rotation.x=Math.PI/2
    rotor=group(p,0,.163,0)
    for(let j=0;j<2;j++){
      const g=group(rotor,0,0,j?.62:-.62)
      g.rotation.y=j?1:-1
      ball(g,'#40546b',0,.38,0,.275,.341,.266)
      ball(g,cream,0,.329,.132,.201,.23,.167)
      ball(g,'#40546b',0,.692,0,.257)
      ring(g,j?red:gold,0,.543,0,.233,.043).rotation.x=Math.PI/2
      for(const k of [-1,1]){
        ball(g,cocoa,k*.1,.728,.23,.032)
        ball(g,gold,k*.103,.05,.105,.09,.05,.176)
        ball(g,'#40546b',k*.305,.402,0,.149,.056,.135)
      }
      ball(g,gold,0,.654,.262,.092,.041,.064)
    }
  }
  if(id==='train'){
    block(p,pine,0,.377,0,1.733,.244,.712)
    cyl(p,red,.307,.732,0,.344,.927).rotation.z=Math.PI/2
    cyl(p,wine,.594,1.17,0,.106,.374,.177)
    block(p,red,-.464,.952,0,.732,.948,.727)
    block(p,lamp,-.462,1.092,0,.475,.382,.76)
    ball(p,lamp,.765,.748,0,.059,.147,.148)
    ring(p,gold,.765,.748,0,.147,.025).rotation.y=Math.PI/2
    block(p,pine,-.463,1.476,0,.922,.142,.856)
    block(p,white,-.463,1.55,0,.932,.118,.86)
    for(const k of [-1,1])for(const x of [-.56,0,.56]){
      cyl(p,wine,x,.219,k*.359,.215,.147).rotation.x=Math.PI/2
      ball(p,gold,x,.219,k*.435,.097)
    }
  }
  if(id==='giftpile'){
    for(const [x,y,z,size,c] of [[-.258,.386,-.14,.75,pine],[.384,.246,.276,.466,red],[-.269,1.031,-.096,.511,'#ffad6d']]){
      block(p,c,x,y,z,size,size,size)
      block(p,cream,x,y,z,size*.201,size+.021,size+.024)
      sprig(p,x,y+size/2,z,.782)
    }
  }
  if(id==='lamp'){
    cyl(p,pine,0,.128,0,.298,.256,.209)
    cyl(p,pine,0,.81,0,.083,1.565)
    block(p,lamp,0,1.673,0,.427,.524,.419)
    for(const y of [1.406,1.928])block(p,pine,0,y,0,.531,.098,.521)
    top(2.065,.414,pine)
    glow(p,0,1.704,.207,1.879)
    sprig(p,0,1.307,.15)
  }
  if(id==='starlight'){
    cyl(p,'#735385',0,.17,0,.767,.342,.714)
    for(const y of [.056,.291])ring(p,gold,0,y,0,.746,.051).rotation.x=Math.PI/2
    const globe=ball(p,new T.MeshPhongMaterial({color:'#66c9fc',transparent:true,opacity:.31,depthWrite:false,shininess:81}),0,.978,0,.813)
    globe.castShadow=false
    ball(p,white,-.522,1.331,.516,.065,.144,.057).rotation.z=-.632
    rotor=group(p,0,.98,0)
    star(rotor,gold,0,0,0,.49)
    star(rotor,lamp,0,0,.153,.38)
    for(let k=0;k<7;k++)ball(rotor,lamp,.651*Math.cos(k*.9),Math.sin(k*3)*.32,.651*Math.sin(k*.9),.052)
    glow(p,0,.95,.213,2.32,'#ffda79')
    sprig(p,0,.238,.729)
  }
  if(rotor){
    bake(rotor)
    p.userData.rotor=rotor
  }
  return bake(p)
}
