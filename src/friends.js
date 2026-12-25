import {decoration} from './festival.js'
import {group,block,ball,star,ring,path,mesh,bake,cyl,red,wine,cocoa,pine,cream,gold,white,sprig,lamp,glow} from './clay.js'
import * as T from 'three'
export const pets={
  cat:['#ffdfac','#cc793c',red], rabbit:[white,'#ffb6ac',pine],
  pudding:['#ffdeab','#b56a40','#63aaa1'],cookie:['#ffefe0','#835144','#ce454b'],
  milk:[white,'#df9862','#6ca2ba'],peach:['#fff0e0','#ffb5aa','#ef7787'],
  cocoa:['#d69b72','#8d584e',pine],lemon:['#fff6da','#ffb09a','#e5a128'],
  grey:['#c6c3ca','#79798d',red],mint:['#e3fffa','#f4b6ba','#528caf']
}
export function pet(id) {
  const p=new T.Group(), [fur,patch,scarf]=pets[id], bunny=['rabbit','peach','mint','lemon'].includes(id)
  const dog=id==='cookie'||id==='pudding'
  const body=group(p)
  ball(body,fur,0,.44,0,.393,.421,.34)
  ball(body,cream,0,.377,.146,.287,.313,.23)
  if(dog)path(body,patch,[[0,.32,-.25],[-.135,.42,-.46],[-.175,.62,-.498],[-.104,.67,-.513]],.078)
  else ball(body,white,0,.38,-.334,.155)
  for(const k of [-1,1]){
    ball(body,fur,k*.23,.131,.175,.203,.145,.214)
    const waving=(id==='cat'&&k===-1)||(id==='rabbit'&&k===1)
    ball(body,fur,k*(waving?.411:.32),waving?.586:.415,.21,.134,.205,.133).rotation.z=(waving?-.78:.43)*k
  }
  ring(body,scarf,0,.689,0,.344,.093).rotation.x=Math.PI/2
  block(body,scarf,.164,.49,.381,.154,.352,.084,.042).rotation.z=.22
  ball(body,gold,.041,.63,.415,.078)
  bake(body)
  const head=group(p,0,1.05,0)
  ball(head,fur,0,0,0,.56,.444,.484)
  for(const k of [-1,1]){
    const ear=group(head,k*(bunny?.22:.355),bunny?.55:.302,0)
    ear.rotation.z=-k*(bunny?.185:.47)
    if(dog){
      ball(head,patch,k*.509,.045,.043,.155,.322,.207).rotation.z=k*.286
      ball(head,cream,k*.076,-.107,.43,.129,.102,.111)
      ball(head,patch,k*.209,.119,.427,.066,.025,.024)
    }else if(bunny){
      ball(ear,fur,0,.065,0,.15,.424,.138)
      ball(ear,patch,0,.104,.054,.093,.308,.093)
    }else{
      for(const [r,h,z,col] of [[.207,.26,0,patch],[.112,.15,.101,'#ffae99']]){
        ball(ear,col,0,.038,z,r,h,r*.804)
        ball(ear,col,0,h*.54,z,r*.72,h*.66,r*.6)
      }
    }
    ball(head,'#ffaca1',k*.34,-.097,.353,.096,.055,.03).rotation.y=k*.6
    ball(head,'#392128',k*.214,-.008,.442,.057,.069,.043)
    ball(head,lamp,k*.214-.011,.018,.483,.015)
    if(!dog)path(head,cocoa,[[0,-.092,.476],[.045*k,-.123,.47],[.088*k,-.087,.47]],.011)
    if(!bunny&&!dog)for(let j=0;j<2;j++)path(head,cocoa,[[k*.394,-.062-j*.066,.34],[k*.506,-.044-j*.106,.292]],.009)
  }
  if(dog){
    ball(head,cocoa,0,-.058,.553,.069,.047,.036)
    ball(head,'#ee8e91',0,-.186,.499,.062,.072,.032)
    sprig(head,-.25,.339,.194,.658)
  }else ball(head,bunny?'#c16363':'#813c34',0,-.068,.484,.035,.024,.021)
  if(dog){
    ball(body,gold,-.076,.61,.416,.047)
  }else if(!bunny){
    for(let i=-1;i<=1;i++)ball(head,patch,i*.112,.306,.296,.034,.127,.044).rotation.x=-.78
    if(id==='cat'||id==='grey'){
      const h=group(head,-.138,.369,0)
      h.rotation.z=.26
      cyl(h,red,0,.175,0,.345,.384,.11)
      ball(h,red,.024,.348,0,.136,.107,.11)
      ball(h,white,.139,.387,.012,.125)
      ring(h,white,0,.012,0,.329,.081).rotation.x=Math.PI/2
    }else sprig(head,-.28,.283,.272,.77)
  }else {
    sprig(head,.296,.329,.215,.74)
    if(id==='mint'||id==='rabbit'){
      for(let k of [-1,1])ball(head,scarf,k*.544,.014,0,.108,.194,.183)
      path(head,scarf,[[-.56,0,0],[-.46,.325,0],[0,.46,0],[.46,.325,0],[.56,0,0]],.04)
    }
  }
  bake(head)
  p.userData.head=head
  return p
}
export function house(color,roof) {
  const p=new T.Group()
  block(p,color,0,.61,0,1.55,1.18,1.26,.097)
  block(p,color,0,1.153,0,1.02,1.02,1.21).rotation.z=Math.PI/4
  block(p,'#cc8050',.496,1.64,-.282,.298,.824,.312)
  block(p,white,.496,2.032,-.282,.401,.141,.402)
  for(const k of [-1,1]){
    const slope=group(p,k*.45,1.505,0)
    slope.rotation.z=-k*.798
    block(slope,roof,0,0,0,1.485,.192,1.641)
    block(slope,white,0,.128,0,1.49,.196,1.68,.096)
    for(let j=-2;j<=2;j++)ball(slope,white,k*.69,.087,.298*j,.094,.141,.201)
    for(const side of [false,true]){
      const f=group(p,0,0,0)
      if(side)f.rotation.y=k*Math.PI/2
      const z=side?.782:.645
      const x=side?0:k*.501
      block(f,cream,x,.691,z,.386,.465,.099)
      block(f,lamp,x,.691,z+.054,.31,.381,.038)
      block(f,roof,x,.691,z+.075,.025,.402,.03)
      block(f,roof,x,.691,z+.075,.316,.026,.03)
      block(f,white,x,.471,z+.088,.43,.095,.142)
      glow(f,x,.71,z+.149,1.044,'#ffa32d',.55)
    }
  }
  block(p,roof,0,.417,.64,.521,.856,.146,.07)
  ring(p,pine,0,.65,.716,.125,.034)
  sprig(p,0,.733,.76,.303)
  ball(p,gold,.148,.39,.734,.031)
  block(p,white,0,.072,.72,.639,.141,.34)
  cyl(p,lamp,0,1.321,.622,.153,.057).rotation.x=Math.PI/2
  ring(p,cream,0,1.321,.659,.153,.029)
  star(p,gold,0,1.321,.66,.108)
  return bake(p)
}
export function surprise(id) {
  if(pets[id])return pet(id)
  if(id==='bakery')return house('#f49a73','#9d3843')
  if(!['snowman','mail','sled'].includes(id))return decoration(id)
  const p=new T.Group()
  if(id==='snowman'){
    ball(p,white,0,.422,0,.459)
    ball(p,white,0,1,0,.363)
    ring(p,red,0,.744,0,.32,.077).rotation.x=Math.PI/2
    cyl(p,pine,0,1.32,0,.39,.08)
    cyl(p,pine,0,1.452,0,.253,.26)
    sprig(p,0,1.41,.249,.477)
    for(const k of [-1,1]){
      ball(p,cocoa,k*.136,1.052,.336,.036)
      path(p,cocoa,[[k*.37,.505,0],[k*.61,.759,0]],.038)
    }
    for(const y of [.315,.507])ball(p,cocoa,0,y,.45,.036)
    cyl(p,'#fd893c',0,.986,.45,.058,.214,.009).rotation.x=Math.PI/2
  }
  if(id==='mail'){
    cyl(p,pine,0,.476,0,.093,.923)
    block(p,red,0,1.037,0,.791,.647,.586,.147)
    block(p,white,0,1.337,0,.819,.174,.648,.086)
    block(p,cocoa,0,1.113,.297,.518,.08,.028)
    star(p,gold,0,.899,.309,.123)
    ball(p,white,0,.047,0,.27,.151,.263)
  }
  if(id==='sled'){
    for(const k of [-1,1]){
      path(p,gold,[[-.73,.291,k*.31],[-.588,.079,k*.31],[.578,.061,k*.31],[.769,.318,k*.31]],.044)
      block(p,red,0,.178,k*.31,.87,.249,.093)
    }
    block(p,red,0,.324,0,1.237,.115,.812)
    for(const k of [-1,1]){
      block(p,k<0?pine:gold,k*.289,.605,0,.513,.462,.474)
      block(p,white,k*.289,.605,0,.113,.474,.489)
      sprig(p,k*.289,.853,0,.566)
    }
  }
  return bake(p)
}
