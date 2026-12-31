import { PointLight } from 'three'
import { decor } from './decor.js'
import { print } from './artwork.js'
import { gymSign, kitchenSign, pizzeriaMenu, tileBacksplash, breakfastMat, sleepy, roomFloor, placeSetting, brickwork } from './roomArt.js'

const palette = {
  cream:0xfff2d3, paper:0xfffaf0, brass:0xf6b547, ink:0x21243d, navy:0x233653, oak:0xd48b53,
  walnut:0x763c30, gold:0xffc345, coral:0xf95263, leaf:0x48ab71, mint:0x86ce65, pine:0x137366, teal:0x258689
}

export function pizzaCounter(kit,room,objects) {
  const {paint,block,group,panel,sph,cyl,tor}=kit
  const brick=print(768,360,brickwork,0xca6749,true)
  // Meet the white rail at y = 1.385 without painting over the lower wall.
  for (const x of [-3.48,4.08]) panel(room,4.9,2.08,brick,[x,2.422,-4.455])

  // Each scallop shares the paint of its sloping stripe. The whole valance
  // batches into two colours and stays above the shelving and play area.
  const canopy=group(room,0,3.32,-4.15)
  for (let i=-12;i<=12;i++) {
    const cloth=paint(i%2 ? 'cream' : 0xeb3844)
    block(canopy,.466,.092,.82,.035,cloth,[i*.46,0,0],[.40,0,0])
    sph(canopy,.23,cloth,[i*.46,-.17,.365],[1,.85,.27],14,8)
  }
  const carton=paint(0xffda92)
  for (let i=0;i<4;i++) {
    const box=group(room,1.545,1.024+i*.14,-4.086,.16*Math.sin(i*4))
    block(box,.814,.141,.69,.021,carton,[0,.071,0])
    block(box,.842,.048,.71,.012,paint(i%2?'cream':'coral'),[0,.124,0])
    block(box,.16,.046,.018,.009,paint('walnut'),[0,.071,.349])
  }

  // Chalkboard specials menu on the right brick wall underneath the floating shelf.
  const menu=group(room,3.55,1.67,-4.42)
  block(menu,1.28,.80,.10,.04,paint('walnut','wood'),[0,0,0])
  panel(menu,1.16,.68,print(348,204,pizzeriaMenu,0x242c3b),[0,0,.058])

  // Hanging copper cookware rack on the left brick wall.
  const copper=paint(0xd87b4a,'metal')
  cyl(room,.024,.024,1.45,paint('ink'),[-3.2,1.92,-4.34],[0,0,Math.PI/2],8)
  for (const [px,rad] of [[-3.65,.17],[-3.2,.14],[-2.78,.16]]) {
    cyl(room,.016,.016,.24,copper,[px,1.78,-4.34],null,6)
    cyl(room,rad,rad,.05,copper,[px,1.58,-4.34],[Math.PI/2,0,0],14)
    tor(room,rad-.02,.018,paint('brass','metal'),[px,1.58,-4.31],null,6,14)
  }

  // Parmesan & chili flake shakers on the counter.
  cyl(room,.06,.06,.16,paint('cream','plastic'),[4.28,1.11,-4.02],null,10)
  cyl(room,.065,.065,.04,paint('brass','metal'),[4.28,1.20,-4.02],null,10)
  cyl(room,.058,.058,.15,paint('coral','plastic'),[4.46,1.10,-4.08],null,10)
  cyl(room,.062,.062,.04,paint('brass','metal'),[4.46,1.19,-4.08],null,10)

  const mat=print(320,256,placeSetting,0xffebcb,true)
  for (const [kind,x,z] of objects) {
    if (kind==='book') continue
    const setting=group(room,x,.012,z,kind==='pizza'?-.22:.12)
    panel(setting,1.52,1.216,mat,[0,0,0],[-Math.PI/2,0,0])
  }
}

export function breakfastDetails(kit,room,objects) {
  const {paint,block,group,panel}=kit
  // Glossy mint-and-cream subway tile backsplash above the morning counters.
  const tile=print(768,256,tileBacksplash,0xe5f8ef,true)
  panel(room,10.6,1.16,tile,[0,1.62,-4.455])
  // Wooden cutting board + butter dish on counter.
  const board=group(room,-1.52,1.028,-4.12,.08)
  block(board,.72,.05,.46,.02,paint('oak','wood'),[0,.025,0])
  block(board,.26,.11,.18,.03,paint(0xffe678),[0,.09,0])

  // Flat woven breakfast mats under the bread & banana pickup spots.
  const mat=print(288,224,breakfastMat,0xe5b16f,true)
  for (const [kind,x,z] of objects) {
    if (kind==='coffee') continue
    const setting=group(room,x,.012,z,kind==='bread'?.14:-.18)
    panel(setting,1.38,1.08,mat,[0,0,0],[-Math.PI/2,0,0])
  }
}

// Return a kit so that the scene can add matching details to its own furniture.
export function dressRoom(ctx, room, theme, later=false) {
  room.userData.static=true
  const kit=decor(ctx,palette)
  const {paint,panel,block}=kit
  panel(room,16.55,8.94,print(1536,832,(c,w,h)=>roomFloor(c,theme,later,w,h),0xd19971,true),
    [0,.004,-.09],[-Math.PI/2,0,0])

  function frame(x,y,width,height,art) {
    const g=kit.group(room,x,y,-4.426)
    block(g,width+.15,height+.15,.115,.05,paint('walnut','wood'),[0,0,0])
    block(g,width+.078,height+.078,.044,.021,paint('cream'),[0,0,.058])
    panel(g,width,height,print(320,396,art,0x398c9c),[0,0,.084])
  }
  if(theme==='bedroom') {
    frame(-4.021,2.014,1.32,1.61,c=>sleepy(c,later))
    const rail=paint(later?0x71699d:0xd48262)
    for(let i=-16;i<=16;i++) block(room,.033,.767,.046,.012,rail,[i*.49,.494,-4.432])
    const garland=[]
    for(let i=0;i<=12;i++) {
      const f=i/12
      garland.push([-6.2+12.4*f,3.24-Math.sin(f*Math.PI)*.26,-4.381])
    }
    kit.wire(room,garland,.014,paint(later?0x735984:0xb67553))
    kit.planter(room,.931,-4.034,.828,0,later?'gold':'coral')
    kit.bedroomShelf(room,-6.16,-4.033,.025,later)
    if (later) {
      // Two warm practicals cast amber pools within the cool moonlight fill.
      for(const [x,y,z] of [[2.09,1.458,-3.82],[-7.1,1.88,-3.18]]) {
        const lamp=new PointLight(0xff9d47,5.2,4.6,1.5)
        lamp.position.set(x,y,z)
        room.add(lamp)
      }
    }
  } else if(theme==='kitchen') {
    frame(-5.193,2.109,1.076,1.333,c=>kitchenSign(c,later))
    const brass=paint('brass','metal')
    // Pendants and open shelving keep the sight line to the sink clear.
    for(const x of [-1.648,2.132]) {
      kit.cyl(room,.016,.016,.772,paint('ink'),[x,3.1,-3.981],null,8)
      kit.cyl(room,.062,.077,.133,brass,[x,2.735,-3.981])
      kit.cyl(room,.105,.337,.296,paint(later?'coral':'gold'),[x,2.55,-3.981],null,24)
      kit.tor(room,.323,.023,brass,[x,2.405,-3.981],[Math.PI/2,0,0])
      kit.sph(room,.106,paint(0xffdb85,'light'),[x,2.408,-3.981],[1,.808,1])
    }
    kit.planter(room,4.988,-4.075,.511,1.025,'coral')
    kit.planter(room,-4.57,-4.084,.415,1.025,'gold')
    for(const x of [-2.9,-2.55,3.1]) {
      kit.cyl(room,.146,.147,.048,brass,[x,2.57,-4.28])
      block(room,.135,.091,.024,.01,paint('cream'),[x,2.438,-4.149])
    }
    for(let i=0;i<4;i++) kit.cyl(room,.047,.047,.08,brass,[-3.438+i*.296,.855,-3.68],[Math.PI/2,0,0])
    const tray=kit.group(room,-1.43,1.028,-4.12,.11)
    if (later) {
      block(tray,.733,.064,.43,.03,paint('oak','wood'),[0,.038,0])
      for(let i=0;i<3;i++) kit.sph(tray,.122,paint('coral'),[i*.204-.207,.167,.051],[1,.951,1])
      kit.tor(room,.267,.018,paint(0xd9ae72),[2.8,1.114,-4.06],[Math.PI/2,0,0])
      // Warm trattoria pendant glow over the pizza counter.
      const warm=new PointLight(0xffae5c,3.8,6.2,1.5)
      warm.position.set(.3,2.2,-3.6)
      room.add(warm)
    }
  } else {
    const steel=paint('navy')
    const sign=kit.group(room,0,1.831,-4.398)
    block(sign,5.24,1.92,.133,.065,steel,[0,0,0])
    // Crisp glowing neon-accent frame around the BRAIN GYM marquee.
    block(sign,5.12,1.81,.078,.03,paint(0x5ae6ff,'light'),[0,0,.058])
    block(sign,5.04,1.74,.072,.025,paint('coral'),[0,0,.068])
    panel(sign,4.96,1.67,print(768,240,gymSign,0x203654),[0,0,.108])
    for(const side of [-1,1]) {
      for(let i=0;i<2;i++) {
        const locker=kit.group(room,side*(2.986+i*.568),0,-4.148)
        block(locker,.568,2.411,.602,.061,steel,[0,1.219,0])
        block(locker,.519,2.313,.058,.027,paint(i?0x278eac:0x3abacc),[0,1.212,.298])
        for(let j=0;j<3;j++) block(locker,.298,.037,.029,.01,steel,[0,2.189-j*.097,.32])
        block(locker,.063,.257,.068,.021,paint('cream'),[.144,1.25,.354])
        kit.cyl(locker,.041,.041,.038,paint('gold'),[.144,1.036,.343],[Math.PI/2,0,0])
      }
    }
  }
  return kit
}
