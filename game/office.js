import * as THREE from 'three'
import { decor } from './decor.js'
import { print } from './artwork.js'
import { parquet, city, logo, meeting, poster } from './officeArt.js'

const palette = {
  ink:0x20233a, navy:0x203c59, teal:0x247989, cream:0xffefcf, paper:0xfff9ec,
  oak:0xe3a366, walnut:0x8a4a38, coral:0xff6c5a, gold:0xffbe39, brass:0xffb958,
  leaf:0x339c62, pine:0x147369, mint:0x8ed668
}
const halfTurn = Math.PI / 2

function shell(kit,room) {
  const {block,panel,paint,box,add} = kit
  const navy=paint('navy'), cream=paint('cream'), teal=paint('teal')
  const wood=paint('oak','wood')
  block(room,17.12,.52,9.12,.13,navy,[0,-.271,0],null,2)
  panel(room,17,9,print(2048,1024,parquet,palette.oak,true),[0,0,0],[-halfTurn,0,0])
  block(room,17.14,.155,.142,.052,wood,[0,-.118,4.494])
  block(room,17.08,.032,.11,.013,paint('gold'),[0,-.238,4.51])
  block(room,17,3.68,.32,.07,paint(0xadced0),[0,1.83,-4.66])
  block(room,17.11,.18,.46,.07,navy,[0,3.64,-4.63])
  block(room,16.94,.064,.06,.014,cream,[0,3.5,-4.418])
  box(room,16.78,.89,.075,teal,[0,.447,-4.464])
  for (let i=-17;i<=17;i++) {
    box(room,.028,.835,.042,navy,[i*.472,.45,-4.42])
  }
  block(room,16.85,.113,.165,.033,wood,[0,.922,-4.422])
  block(room,16.85,.129,.098,.026,navy,[0,.062,-4.403])
  // Cut-down walls keep both side aisles visible through the full camera arc.
  const profile = new THREE.Shape()
  profile.moveTo(-4.48,0)
  profile.lineTo(4.4,0)
  profile.lineTo(4.4,.24)
  profile.lineTo(.72,.49)
  profile.bezierCurveTo(-3.3,.88,-1.81,3.63,-3.94,3.63)
  profile.lineTo(-4.48,3.63)
  profile.closePath()
  const side = new THREE.ExtrudeGeometry(profile,{depth:.186,bevelSize:.04,bevelThickness:.042,bevelSegments:3})
  side.rotateY(-halfTurn)
  for (const sign of [-1,1]) {
    add(room,side,teal,[sign*8.34+.093,0,0])
    block(room,.083,.164,8.86,.029,navy,[sign*8.164,.08,-.025])
  }
}

function windowWall(kit,room) {
  const {block,panel,group,paint,cyl,sph} = kit
  const g=group(room,-4.07,2.083,-4.45)
  const cream=paint('cream'), wood=paint('oak','wood')
  block(g,4.6,2.82,.129,.061,paint('navy'),[0,0,0])
  panel(g,4.36,2.57,print(1024,640,city,0x8cd9ff),[0,0,.074])
  for(const side of [-1,1]) {
    block(g,.113,2.69,.133,.039,cream,[side*2.193,0,.097])
    block(g,.072,2.61,.094,.027,cream,[side*.73,0,.106])
  }
  block(g,4.422,.074,.105,.032,cream,[0,.537,.104])
  block(g,4.464,.153,.168,.052,cream,[0,-1.31,.125])
  block(g,4.692,.134,.379,.049,wood,[0,-1.409,.201])
  block(g,4.601,.143,.241,.05,wood,[0,1.353,.147])
  for(let i=0;i<3;i++) block(g,4.347,.064,.19,.022,cream,[0,1.234-i*.09,.165],[.41,0,0])
  cyl(g,.012,.012,.975,cream,[2.052,.817,.244])
  sph(g,.044,paint('brass','metal'),[2.052,.328,.244],[1,1.54,1])
  kit.planter(g,-1.86,.21,.43,-1.342,'coral')
}

function backWall(kit,room) {
  const {group,block,paint,panel,box,cyl} = kit
  const oak=paint('oak','wood'), cream=paint('cream')
  const slats=group(room,.09,1.797,-4.443)
  box(slats,3.636,3.56,.109,paint('walnut','wood'),[0,0,0])
  for(let i=-10;i<=10;i++) {
    block(slats,.127,3.505,.092,.022,oak,[i*.173,0,.066])
  }
  const sign=group(slats,0,.293,.166)
  sign.rotation.z=.034
  block(sign,3.411,1.025,.144,.07,paint('navy'),[0,0,0],null,3)
  block(sign,3.342,.947,.067,.03,paint('brass','metal'),[0,0,.062])
  panel(sign,3.255,.863,print(1024,256,logo,palette.navy),[0,0,.098])
  const art=group(room,-7.213,2.011,-4.401)
  block(art,1.3,1.694,.11,.05,paint('navy'),[0,0,0])
  box(art,1.23,1.608,.023,cream,[0,0,.055])
  panel(art,1.125,1.501,print(384,512,poster,palette.gold),[0,0,.071])
  const board=group(room,4.82,2.255,-4.414)
  block(board,2.75,1.672,.131,.056,paint('navy'),[0,0,0])
  block(board,2.669,1.588,.035,.018,cream,[0,0,.078])
  panel(board,2.6,1.506,print(768,448,meeting,palette.paper,true),[0,0,.099])
  for (let i=0;i<3;i++) {
    const note=group(board,.574+i*.285,.425-(i%2)*.095,.115)
    note.rotation.z=.13-i*.16
    box(note,.269,.25,.019,paint(['gold','coral','mint'][i]),[0,0,0])
    for(let j=0;j<2;j++) box(note,.148,.013,.007,paint('walnut'),[0,j*.048,.012])
  }
  block(board,1.7,.046,.184,.018,oak,[0,-.775,.176])
  for(let i=0;i<3;i++) {
    cyl(board,.025,.025,.226,paint(['navy','teal','coral'][i]),[.251-i*.262,-.728,.18],[0,0,halfTurn],8)
  }
}

function clock(kit,room,root,anims) {
  const {cyl,box,tor,paint,group}=kit
  const x=2.707, y=2.95, z=-4.369
  const g=group(room,x,y,z)
  const edge=paint('coral','plastic'), ink=paint('ink')
  cyl(g,.388,.388,.145,edge,[0,0,0],[halfTurn,0,0],32)
  cyl(g,.348,.348,.034,paint('cream'),[0,0,.076],[halfTurn,0,0],32)
  tor(g,.356,.041,edge,[0,0,.081],null,8,32)
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6
    box(g,.018,i%3?.035:.069,.011,ink,[Math.sin(a)*.279,Math.cos(a)*.279,.098],[0,0,-a])
  }
  box(g,.153,.043,.024,ink,[-.062,.018,.105],[0,0,-.24])
  box(g,.025,.247,.024,ink,[0,-.102,.113])
  cyl(g,.032,.032,.058,edge,[0,0,.129],[halfTurn,0,0])
  const seconds=group(root,x,y,z+.138)
  box(seconds,.016,.299,.012,edge,[0,.1,0])
  anims.push((_state,t)=>{seconds.rotation.z=-t*Math.PI/30})
}

function reception(kit,room) {
  const {group,block,paint,cyl,wire,box,makeShadow,tor} = kit
  const desk=group(room,.075,0,-4.183)
  const oak=paint('oak','wood'), walnut=paint('walnut','wood')
  const brass=paint('brass','metal'), navy=paint('navy'), black=paint('ink')
  makeShadow(desk,0,0,3.25,.76,1.0)
  for (const side of [-1,1]) {
    const base=group(desk,side*1.276,0,0)
    block(base,.712,.211,.511,.047,walnut,[0,.106,0])
    block(base,.811,.836,.56,.067,navy,[0,.556,0],null,2)
    for(let i=0;i<3;i++) {
      block(base,.741,.232,.062,.028,paint('teal'),[0,.3+.247*i,.28])
      block(base,.232,.046,.065,.019,brass,[0,.324+.247*i,.324])
    }
  }
  block(desk,1.84,.509,.127,.044,walnut,[0,.687,-.066])
  block(desk,3.633,.111,.684,.049,walnut,[0,.937,0])
  block(desk,3.73,.15,.741,.071,oak,[0,1.035,0],null,3)
  // Brass H.R. desk nameplate perched on the front edge.
  block(desk,.48,.11,.12,.02,walnut,[.26,1.145,.26],[0,-.12,0])
  block(desk,.42,.07,.04,.01,brass,[.26,1.15,.31],[0,-.12,0])
  const screen=group(desk,-.934,1.117,-.057,.22,.844)
  block(screen,.457,.044,.286,.019,black,[0,.022,0])
  block(screen,.106,.227,.072,.017,navy,[0,.147,0])
  block(screen,1.014,.59,.106,.047,black,[0,.458,0],[-.073,0,0],2)
  block(screen,.914,.492,.018,.008,paint(0x347cab),[0,.467,.056],[-.073,0,0])
  box(screen,.678,.334,.019,paint('cream'),[-.047,.464,.073],[-.073,0,0])
  for(let i=0;i<3;i++) box(screen,.345,.029,.012,paint('teal'),[.02,.385+i*.061,.099])
  box(screen,.136,.119,.008,paint('coral'),[-.265,.509,.1])
  block(screen,.624,.036,.18,.016,navy,[.072,.025,.229])
  wire(desk,[[-1,1.388,-.19],[-1.31,1.117,-.19],[-1.529,1.116,.103],[-1.881,1.033,.048],[-1.891,.5,.008],[-1.79,.039,.114],[-1.524,.049,.218]],.018,black)
  kit.papers(desk,.658,1.111,.07,3,-.13)
  const cup=kit.cup(desk,-.072,1.111,.056,'cream')
  cyl(cup,.062,.062,.014,paint('coral'),[0,.129,.098],[halfTurn,0,0],16)
  for(const s of [-1,1]) cyl(cup,.009,.009,.009,black,[s*.021,.129,.107],[halfTurn,0,0],8)
  const lamp=group(desk,1.446,1.111,-.008)
  cyl(lamp,.16,.185,.061,navy,[0,.031,0])
  wire(lamp,[[0,.052,0],[.086,.344,0],[.027,.61,0],[-.184,.672,0]],.027,brass)
  const head=group(lamp,-.193,.59,0)
  lamp.scale.setScalar(.865)
  head.rotation.z=-.53
  cyl(head,.082,.209,.232,paint('coral','plastic'),[0,0,0])
  tor(head,.202,.015,brass,[0,-.111,0],[halfTurn,0,0])
  cyl(head,.191,.191,.013,paint(0xffde88,'light'),[0,-.117,0])
}

function cooler(kit,room,root,anims) {
  const {block,group,paint,cyl,sph,tor,makeShadow}=kit
  const at=[-6.68,0,-3.342,.487]
  const g=group(room,...at)
  makeShadow(g,0,0,.84,.76,.98)
  block(g,.751,1.274,.69,.096,paint('paper'),[0,.637,0],null,2)
  block(g,.699,.118,.64,.055,paint('navy'),[0,.09,0])
  block(g,.527,.456,.071,.032,paint('navy'),[0,.813,.329])
  block(g,.532,.056,.166,.02,paint('teal'),[0,.606,.375])
  for (const s of [-1,1]) {
    block(g,.129,.093,.108,.029,paint(s===1?'coral':'teal'),[s*.122,1.025,.39])
    cyl(g,.038,.029,.122,paint('cream'),[s*.122,.941,.4])
  }
  const jug=paint(0x38baf7,'plastic')
  cyl(g,.272,.221,.151,jug,[0,1.326,0])
  cyl(g,.309,.31,.679,jug,[0,1.723,0],null,24)
  sph(g,.308,jug,[0,2.049,0],[1,.49,1])
  for(const h of [1.468,1.905]) tor(g,.304,.031,jug,[0,h,0],[halfTurn,0,0])
  sph(g,.076,paint(0xb8f5ff),[-.121,2.093,.235],[.663,.911,.277])
  const water=group(root,...at)
  const bubbles=[-.122,.039,.137].map((x,i)=>sph(water,.026+i*.006,paint(0xb8f5ff),[x,1.6,Math.sqrt(.31**2-x*x)],[1,1,.5],8,6))
  anims.push((_state,t)=>bubbles.forEach((b,i)=>{
    const v=(t*.414+i/3)%1
    b.position.y=1.434+v*.578
    b.scale.setScalar(Math.sin(v*Math.PI))
  }))
}

function coffeeStation(kit,room) {
  const {group,paint,block,box,cyl,tor,wire} = kit
  const bar=kit.cabinet(room,6.738,-1.75,-1.135,2.12)
  const g=group(bar,.274,1.057,0)
  const caseMat=paint('coral','plastic'), dark=paint('ink'), chrome=paint(0xe9f2ff,'metal')
  block(g,.847,.808,.431,.086,caseMat,[0,.414,-.072],null,3)
  block(g,.698,.726,.13,.052,dark,[0,.396,.135])
  block(g,.812,.102,.454,.046,chrome,[0,.064,.138])
  block(g,.844,.302,.287,.086,caseMat,[0,.678,.178],null,2)
  for(const s of [-1,1]) {
    cyl(g,.058,.058,.049,chrome,[s*.227,.694,.327],[halfTurn,0,0])
    cyl(g,.04,.033,.091,chrome,[s*.107,.496,.24])
    kit.cup(g,s*.153,.116,.208)
  }
  cyl(g,.081,.081,.041,dark,[0,.698,.318],[halfTurn,0,0])
  cyl(g,.062,.062,.041,paint('cream'),[0,.698,.329],[halfTurn,0,0])
  box(g,.012,.058,.012,dark,[.005,.712,.35],[0,0,-.369])
  wire(g,[[.399,.356,0],[.554,.44,0],[.541,.883,-.131],[.298,.889,-.141],[.356,.747,-.15]],.014,dark)
  block(bar,.66,.072,.529,.03,paint(0xffa5b5),[-.614,1.093,0])
  for(const s of [-1,1]) {
    tor(bar,.095,.057,paint('oak'),[-.617+s*.154,1.171,.034],[halfTurn,0,0])
    tor(bar,.095,.051,paint(s===1?'walnut':0xff89a4),[-.617+s*.154,1.20,.034],[halfTurn,0,0])
  }
}

export function buildOffice(ctx, root, anims) {
  const kit=decor(ctx,palette)
  const room=kit.group(root,0,0,0)
  room.name='Brain Cell Inc.'
  room.userData.static=true
  shell(kit,room)
  windowWall(kit,room)
  backWall(kit,room)
  clock(kit,room,root,anims)
  reception(kit,room)
  cooler(kit,room,root,anims)
  coffeeStation(kit,room)

  // The simulation allows items out to x ±5.45 and z ±3.55. Furniture
  // stays in the deeper rear recess and along the two cutaway wings.
  kit.bookshelf(room,7.29,-3.981,-.038)
  const credenza=kit.cabinet(room,4.837,-4.14,0,2.604,3)
  kit.planter(credenza,.859,.021,.526,1.061,'gold')
  kit.papers(credenza,-.756,1.06,.019,4,-.114)
  kit.papers(credenza,-.172,1.06,-.068,2,.093)
  kit.planter(room,2.292,-4.13,.76,0,'coral')
  kit.planter(room,-5.288,-4.028,.98,0,'teal')
  const files=kit.cabinet(room,-6.746,-1.862,1.189,1.15,1,3)
  kit.papers(files,0,1.059,0,5,.074)
  kit.couch(room,-6.698,.57,1.39)
  kit.planter(room,-6.635,2.845,1.245,0,'coral')
  kit.planter(room,6.619,.355,1.304,0,'cream')
  // The overflow tray is kept outside the play area.
  const tray=kit.group(room,6.22,0,2.53,-.28)
  kit.makeShadow(tray,0,0,1.04,.80,.96)
  kit.block(tray,.927,.343,.695,.05,kit.paint('navy'),[0,.18,0])
  kit.block(tray,.956,.045,.736,.02,kit.paint('brass','metal'),[0,.349,0])
  for (let i=0;i<4;i++) kit.papers(tray,0,.377+i*.135,0,3,.13*(i%2?1:-1))
  kit.papers(room,5.74,.025,3.01,2,.285)
}
