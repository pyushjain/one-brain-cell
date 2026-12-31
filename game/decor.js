import * as THREE from 'three'
import { surface } from './graphics.js'

// A kit is scoped to one room. Repeated paints share material instances and
// each furnishing uses local, floor-relative coordinates for easy placement.
export function decor(ctx, palette) {
  const materials = new Map()
  function paint(name, finish = 'paint') {
    const color = palette[name] ?? name
    const key = finish+color
    if (!materials.has(key)) materials.set(key, surface(finish,color))
    return materials.get(key)
  }
  function group(parent,x,y,z,yaw=0,scale=1) {
    const g = new THREE.Group()
    g.position.set(x,y,z)
    g.rotation.y=yaw
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }
  function wire(parent, points, radius, mat) {
    const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
    return ctx.add(parent,new THREE.TubeGeometry(path,16,radius,6,false),mat)
  }
  function panel(parent,w,h,mat,at,rotation) {
    return ctx.add(parent,new THREE.PlaneGeometry(w,h),mat,at,rotation)
  }
  const block = (parent,w,h,d,r,mat,at,rot,segments=1) =>
    ctx.rbox(parent,w,h,d,r,mat,at,rot,segments)
  const {cyl,tor,sph,box,makeShadow} = ctx
  const brass=paint('brass','metal'), cream=paint('cream'), ink=paint('ink')
  const oak=paint('oak','wood'), walnut=paint('walnut','wood')

  function planter(parent,x,z,size=1,y=0,color='cream') {
    const g=group(parent,x,y,z,0,size)
    makeShadow(g,0,0,.62,.58,.96)
    cyl(g,.29,.27,.09,brass,[0,.056,0])
    cyl(g,.365,.28,.53,paint(color),[0,.345,0])
    tor(g,.348,.038,paint(color),[0,.61,0],[Math.PI/2,0,0])
    cyl(g,.326,.326,.027,walnut,[0,.614,0])
    // Broad ribbed leaves curve from their stems to pointed tips.
    for (let i=0;i<10;i++) {
      const angle = i*2.4
      const h = .47+(i%5)*.207, w = .69-(i%5)*.115
      const leaf = group(g,0,.59,0,angle)
      const mat=paint(['leaf','mint','pine','leaf'][i%4])
      const mesh=new THREE.PlaneGeometry(1,1,4,8)
      const vertices=mesh.attributes.position
      for (let j=0;j<vertices.count;j++) {
        const t=vertices.getY(j)+.5, side=vertices.getX(j)
        const breadth=Math.sin(t*Math.PI)**.72
        vertices.setXYZ(j,side*breadth*.44,h*t+.19*breadth-.15*t**5,w*t*t+Math.abs(side)*breadth*.19)
      }
      mesh.computeVertexNormals()
      mat.side=THREE.DoubleSide
      ctx.add(leaf,mesh,mat)
    }
    return g
  }

  function papers(parent,x,y,z,count=3,yaw=0) {
    const g=group(parent,x,y,z,yaw)
    const sheet=paint('paper')
    for (let i=0;i<count;i++) {
      const packet=group(g,0,.045*i,0,.15*Math.sin(i*4.5))
      block(packet,.49,.016,.396,.006,paint(['coral','gold','mint'][i%3]),[0,.008,0])
      box(packet,.456,.029,.37,sheet,[0,.0305,0])
      box(packet,.09,.018,.053,paint('gold'),[.123,.014,.212])
    }
    for (let i=0;i<4;i++) {
      box(g,i===3?.17:.299,.003,.012,paint(0x8ea9ae),[i===3?-.061:0,count*.045+.002,i*.046-.098])
    }
    return g
  }

  function bookshelf(parent,x,z,yaw=0) {
    const g=group(parent,x,0,z,yaw)
    makeShadow(g,0,0,1.62,.68,.98)
    block(g,1.98,2.47,.12,.05,walnut,[0,1.335,-.228])
    for (const side of [-1,1]) block(g,.11,2.56,.54,.044,oak,[side*.94,1.28,0])
    for (const [row,y] of [.165,.76,1.35,1.95,2.55].entries()) {
      block(g,2.02,.097,.57,.04,oak,[0,y,0])
      if (row===4) break
      for(let i=0;i<8;i++) {
        const bx=-.778+.204*i, color=['navy','teal','mint','cream','coral','gold'][(i+row*2)%6]
        if (row%2===0 && i>=5) {
          if (i===5) papers(g,.546,y+.052,0,7)
          continue
        }
        const h=.435+.036*Math.sin(i*1.44+row)
        block(g,.191,h,.39,.024,paint(color),[bx,y+.05+h*.5,.044])
        box(g,.119,.081,.009,cream,[bx,y+.12+h*.5,.24])
        cyl(g,.027,.027,.01,ink,[bx,y+.144,.24],[Math.PI/2,0,0],8)
      }
    }
    return g
  }

  // Cozy bedroom cubby shelf with leaning novels, woven baskets, cactus, and a
  // smiling pink brain plushie — distinct from the office ring-binder shelf.
  function bedroomShelf(parent,x,z,yaw=0,night=false) {
    const g=group(parent,x,0,z,yaw)
    makeShadow(g,0,0,1.52,.66,.95)
    const frame=paint(night?0x8a72ab:0xe2a36c,'wood')
    const back=paint(night?0x5c4e7d:0xf6dfc2)
    block(g,1.86,2.24,.10,.04,back,[0,1.18,-.22])
    for (const side of [-1,1]) {
      block(g,.11,2.30,.52,.04,frame,[side*.88,1.15,0])
      cyl(g,.05,.04,.16,frame,[side*.82,.08,.18])
      cyl(g,.05,.04,.16,frame,[side*.82,.08,-.18])
    }
    const shelves=[.18,.78,1.38,1.98,2.28]
    for (const y of shelves) block(g,1.92,.09,.56,.036,frame,[0,y,0])

    // Bottom cubby: two cozy woven fabric storage baskets with handles.
    for (const s of [-1,1]) {
      const basketCol=paint(s<0?(night?0x7b6cc7:0xff8f7a):(night?0x5898b8:0x66c7b4),'fabric')
      block(g,.76,.44,.42,.06,basketCol,[s*.42,.44,.04])
      block(g,.24,.06,.04,.02,cream,[s*.42,.52,.26])
    }

    // Second shelf: tilted bedtime novels + mini yellow lamp/trophy.
    const novelCols=[0xff6b7a,0xffcc4d,0x65caff,0x8b74e8,0x62d99b]
    for (let i=0;i<5;i++) {
      const h=.34+.04*(i%3)
      block(g,.11,h,.34,.02,paint(novelCols[i]),[-.66+i*.135,.82+h*.5,.04],[0,0,i===4?-.24:0])
    }
    // Folded cozy quilt stack on right of second shelf.
    block(g,.54,.14,.38,.05,paint(night?0x9b8ee0:0xffa3b5,'fabric'),[.42,.89,.04])
    block(g,.48,.12,.36,.05,paint(0xfff1b8,'fabric'),[.42,1.02,.04])

    // Third shelf: smiling pink brain plushie + potted mini cactus!
    const plush=group(g,-.34,1.61,.05,-.12)
    const pink=paint(0xff8eb5,'fabric')
    sph(plush,.19,pink,[0,.01,0],[1.18,.88,.85],12,10)
    sph(plush,.13,pink,[-.16,.05,.02],[.95,.9,.85],10,8)
    sph(plush,.13,pink,[.16,.05,.02],[.95,.9,.85],10,8)
    sph(plush,.12,pink,[0,.13,-.02],[1.1,.85,.8],10,8)
    for (const s of [-1,1]) sph(plush,.026,ink,[s*.075,.02,.155],null,8,6)
    // Tiny cactus in terracotta pot
    cyl(g,.11,.085,.17,paint('coral'),[.46,1.51,.05],null,12)
    sph(g,.095,paint('leaf'),[.46,1.66,.05],[.85,1.35,.85],10,8)
    sph(g,.045,paint('gold'),[.46,1.79,.05],null,8,6)

    // Top of shelf: cute framed photo + stack of comics.
    block(g,.38,.44,.06,.02,paint('gold'),[-.46,2.52,.04],[-.12,.22,0])
    box(g,.28,.34,.02,paint(0x88dcff),[-.45,2.52,.08],[-.12,.22,0])
    block(g,.44,.09,.34,.02,paint('coral'),[.36,2.37,.04],[0,.14,0])
    block(g,.42,.09,.32,.02,paint('teal'),[.34,2.46,.04],[0,-.1,0])
    return g
  }

  function cabinet(parent,x,z,yaw,width,bays=2,drawers=2) {
    const g=group(parent,x,0,z,yaw)
    makeShadow(g,0,0,width*.95,.74,.98)
    block(g,width-.14,.19,.49,.04,walnut,[0,.095,0])
    block(g,width,.85,.57,.045,paint('navy'),[0,.56,0])
    block(g,width+.106,.114,.676,.052,oak,[0,1,0],null,2)
    const dx=(width-.083)/bays, dy=.77/drawers
    for (let i=0;i<bays;i++) for(let j=0;j<drawers;j++) {
      const X=dx*(i-(bays-1)*.5), Y=.181+dy*(j+.5)
      block(g,dx-.018,dy-.018,.075,.03,paint('teal'),[X,Y,.301])
      block(g,.235,.044,.073,.018,brass,[X,Y+.034,.359])
      if (drawers===2) box(g,.146,.052,.009,cream,[X,Y-.067,.343])
    }
    return g
  }

  function cup(parent,x,y,z,color='cream') {
    const g=group(parent,x,y,z)
    const glaze=paint(color,'plastic')
    cyl(g,.112,.096,.21,glaze,[0,.11,0])
    tor(g,.062,.019,glaze,[.114,.113,0])
    tor(g,.106,.012,glaze,[0,.216,0],[Math.PI/2,0,0])
    cyl(g,.1,.1,.012,walnut,[0,.211,0])
    return g
  }

  function couch(parent,x,z,yaw=0) {
    const sofa=group(parent,x,0,z,yaw)
    const textile=paint('gold','fabric'), ochre=paint(0xe18232,'fabric')
    makeShadow(sofa,0,0,2.22,1.18,1.0)
    block(sofa,2.62,.33,1.14,.127,ochre,[0,.322,0],null,2)
    block(sofa,2.68,1.12,.37,.174,ochre,[0,.777,-.454],[-.11,0,0],3)
    for (const s of [-1,1]) {
      for(const f of [-1,1]) cyl(sofa,.067,.05,.22,walnut,[s*1.116,.11,f*.412],[0,0,-s*.114])
      block(sofa,1.033,.309,.95,.127,textile,[s*.523,.542,.103],null,2)
      block(sofa,1.065,.87,.39,.178,textile,[s*.539,.982,-.269],[-.12,0,0],3)
      block(sofa,.324,.671,1.155,.15,textile,[s*1.19,.646,.018],null,3)
      for(const t of [-1,1]) sph(sofa,.044,ochre,[s*.539+t*.184,1.064,-.083],[1,1,.51],8,6)
    }
    block(sofa,.51,.535,.244,.116,paint('coral','fabric'),[.77,.87,.141],[-.28,-.26,-.28],3)
    return sofa
  }
  return {...ctx,paint,group,wire,panel,block,planter,papers,bookshelf,bedroomShelf,cabinet,cup,couch}
}
