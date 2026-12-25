import * as T from 'three'
import {group,block,ball,star,ring,path,mesh,bake,cyl,red,wine,pine,cream,gold,white,lamp,glow,shadow,sprig} from './clay.js'
import {gateLabel} from './gift.js'
import {bounds} from './collection.js'

// 按原盒底和盒壁的尺寸铺雪。折痕保留，四边露出缎带和金色包边。
export function village(town){
  const land=group(town), strings=group(town),grove=[]
  const obstacles=[]
  const {half,side,end}=bounds
  const snow='#ece3ea'
  const trim='#db9851'
  block(land,snow,0,-.048,0,8.64,.087,8.64,.04)
  const lane='#e4b895'
  const plank='#f5d5b8'
  for(let i=0;i<4;i++){
    const wing=group(land),long=i%2===1
    wing.rotation.y=i*Math.PI/2
    const edge=long?side:end
    const center=(edge+half)/2
    block(wing,snow,0,-.044,center,8.637,.08,edge-half-.05,.039)
    // 外沿用三层包装纸和垂下来的红缎带包住。
    for(const k of [-1,1]){
      block(wing,wine,k*4.29,-.326,center,.121,.421,edge-half)
      block(wing,gold,k*4.293,-.184,center,.135,.041,edge-half+.034)
      block(wing,trim,k*4.202,.002,center,.025,.014,edge-half-.19)
    }
    block(wing,wine,0,-.331,edge+.071,8.638,.41,.174)
    for(const y of [-.496,-.142])block(wing,gold,0,y,edge+.156,8.58,.041,.055)
    for(let j=-6;j<=6;j++)if(Math.abs(j)>1)star(wing,gold,j*.64,-.326,edge+.16,.092,4)
    block(wing,red,0,-.35,edge+.188,1.386,.537,.092)
    block(wing,red,0,-.038,edge-.214,1.382,.085,.881,.026)
    for(const k of [-1,1]){
      block(wing,gold,k*.588,-.321,edge+.241,.03,.509,.016)
      block(wing,gold,k*.588,.009,edge-.214,.031,.012,.879)
    }
    for(const [x,z,r] of [[-3.94,edge-.29,.32],[3.51,edge-.26,.43],[3.91,edge-.34,.28],[-3.47,edge-.212,.23]]){
      ball(wing,white,x,.006,z,r,.144,r*.741)
    }
    for(let j=0;j<(long?19:14);j++){
      const z=2.3+j*.488
      for(let k=0;k<2;k++){
        const x=(k?1:-1)*.365
        const tile=mesh(wing,new T.BoxGeometry(.686,.021,.429),j%3===k?lane:plank,x,.005,z)
        tile.rotation.y=.041*Math.sin(j+k)
      }
    }
    for(const k of [-1,1]){
      const fence=group(wing,k*2.755,0,edge-.394)
      block(fence,'#ce8263',0,.226,0,2.262,.132,.119)
      for(let j=-2;j<=2;j++){
        block(fence,j%2?pine:'#37766c',j*.531,.279,0,.209,.58,.157)
        ball(fence,white,j*.531,.577,0,.153,.088,.132)
      }
    }
    shadow(wing,0,center,11.781,(edge-half)*1.59,.45,-.616)
  }
  shadow(land,0,0,13.28,13.28,.416,-.615)
  // 中央广场和四角的碎石。
  cyl(land,plank,0,.002,0,2.433,.014)
  for(const r of [2.36,2.21])ring(land,trim,0,.014,0,r,.03).rotation.x=Math.PI/2
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const s=star(land,cream,Math.cos(a)*1.946,.013,Math.sin(a)*1.946,.12,4)
    s.rotation.x=-Math.PI/2
  }
  for(const k of [-1,1])for(const j of [-1,1]){
    for(let f=0;f<5;f++)ball(land,'#d7bec0',k*(1.81+f*.456),.005,j*(1.966+f*.38),.197,.033,.154)
  }
  for(const [x,z,size] of [[-10.76,-2.64,1.06],[-9.62,-3.22,.7],[-10.94,2.32,.72],[-5.13,-3.27,.9],[10.84,-2.72,1.23],[10.82,2.43,.83],[5.19,-3.287,.77],[-3.38,-8.399,1.12],[3.4,-8.42,.881],[.97,-8.247,.834],[-3.473,5.214,.754],[3.318,5.201,.824]]){
    const g=group(town,x,0,z)
    g.scale.setScalar(size)
    cyl(g,'#aa7353',0,.292,0,.121,.568)
    for(let j=0;j<3;j++){
      const y=.748+j*.541,r=.831-j*.142
      cyl(g,j%2?'#388278':'#4c917e',0,y,0,r,.97,.045)
      cyl(g,snow,0,y+.184,0,r*.923,.903,.039)
      ball(g,white,0,y-.238,0,r*.92,.121,r*.922)
    }
    shadow(land,x,z,size*2.23,size*1.849,.35)
    obstacles.push({x,z,r:.846*size})
    grove.push({g,size})
    bake(g)
  }
  // 入口拱门的门牌独立于收礼人名字。
  const gate=group(land,-.342,0,8.222)
  for(const k of [-1,1]){
    const g=group(gate,k*1.292,0,0)
    cyl(g,pine,0,.188,0,.252,.379)
    cyl(g,cream,0,1.182,0,.117,1.892)
    for(let j=0;j<6;j++)cyl(g,red,0,.482+.277*j,0,.126,.146).rotation.z=-.26
    ball(g,gold,0,2.158,0,.187)
    obstacles.push({x:-.342+k*1.292,z:8.222,r:.22})
  }
  path(gate,pine,[[-1.37,2.017,0],[-.73,2.265,0],[0,2.33,0],[.73,2.265,0],[1.37,2.017,0]],.111)
  block(gate,wine,0,2.218,.099,2.32,.655,.166,.078)
  block(gate,gold,0,2.225,.171,2.22,.542,.051)
  block(gate,red,0,2.225,.196,2.16,.491,.042)
  for(const k of [-1,1])star(gate,cream,k*.95,2.223,.23,.089)
  sprig(gate,0,2.577,.165,1.16)
  const label=document.createElement('canvas')
  label.width=768;label.height=192
  const ctx=label.getContext('2d')
  ctx.fillStyle='#fff5c9';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 120px "Microsoft YaHei","PingFang SC",sans-serif'
  ctx.fillText(gateLabel,384,96,744)
  const map=new T.CanvasTexture(label)
  map.colorSpace=T.SRGBColorSpace
  mesh(gate,new T.PlaneGeometry(1.68,.42),new T.MeshBasicMaterial({map,transparent:true}),0,2.225,.223)
  for(const k of [-1,1]){
    const poles=[4.841,7.18,10.258]
    for(const x of poles){
      const z=1.338
      cyl(land,pine,k*x,1.078,z,.067,2.084)
      cyl(land,pine,k*x,.175,z,.161,.357)
      ball(land,lamp,k*x,2.089,z,.165)
      glow(land,k*x,2.089,z,.979)
      obstacles.push({x:k*x,z,r:.188})
    }
    for(let j=0;j<2;j++){
      const curve=[]
      for(let l=0;l<=10;l++){
        const x=k*T.MathUtils.lerp(poles[j],poles[j+1],l/10), y=1.989-.57*Math.sin(Math.PI*l/10)
        curve.push([x,y,1.338])
        if(l>0&&l<10){
          ball(strings,l%2?lamp:gold,x,y-.059,1.338,.066)
          glow(strings,x,y,1.338,.498,l%2?'#ffd894':'#ff9762')
        }
      }
      path(strings,'#96523f',curve,.017)
    }
  }
  bake(land);bake(strings)
  // 栅栏同样参与落点检测。
  for(const k of [-1,1])for(const j of [-1,1])for(let i=0;i<7;i++){
    const offset=k*(1.58+i*.384)
    obstacles.push({x:offset,z:j*(end-.394),r:.215},{x:j*(side-.394),z:offset,r:.215})
  }
  return {strings,obstacles,grove}
}
