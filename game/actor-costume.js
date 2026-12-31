import * as THREE from 'three'
import { joint } from './actor-mesh.js'

const cream = 0xfff9ee, peach = 0xffc38e, navy = 0x201c38
const green = 0x46d881, rib = 0x148b68

export function dress(hips, batch) {
  const body = batch(hips)
  // Green trousers pelvis with clean comic ink contour.
  body.profile(green,[[-.173,0,0],[-.146,.321,.224],[-.082,.411,.272],[.03,.428,.293],[.183,.395,.278],[.19,0,0]],.011)
  // Sunny yellow sweater-vest / shirt torso.
  body.profile(0xffc72e,[
    [.11,0,0],[.136,.366,.267],[.198,.398,.291,.009],[.25,.427,.305,.01],[.323,.415,.307,.009],
    [.452,.425,.297],[.6,.476,.292],[.718,.455,.272],[.787,.348,.247],[.83,.221,.176],[.832,0,0]
  ],.015)
  // Leather belt + four belt loops wrapping all the way around the back.
  body.profile(0x6d3b34,[[.073,.416,.296],[.09,.434,.312],[.172,.427,.311],[.191,.397,.296]],.01)
  for (const [bx, bz, yaw] of [[-.28,.23,-.65],[.28,.23,.65],[-.24,-.26,-2.45],[.24,-.26,2.45]]) {
    body.oval(0x522a27,bx,.132,bz,.032,.072,.024,0,yaw)
  }
  // Bold golden belt buckle with inner navy notch.
  body.oval(0xffce3d,0,.13,.318,.102,.064,.034,0,0,.009)
  body.patch(navy,[[-.034,.118],[.034,.118],[.034,.141],[-.034,.141]],.348,.006)
  // Neck + rounded white collar band.
  body.oval(peach,0,.852,0,.176,.186,.161)
  body.profile(cream,[[.736,.264,.214],[.784,.308,.242],[.84,.254,.204],[.858,.168,.168]],.008)
  // Sculpted pointed-but-rounded folded cartoon shirt collar lapels with crisp navy ink backing.
  for (const s of [-1,1]) {
    body.patch(navy,[[s*.026,.757],[s*.169,.780],[s*.253,.718],[s*.178,.561],[s*.045,.659]],.227,.056)
    body.patch(cream,[[s*.038,.754],[s*.162,.774],[s*.238,.718],[s*.174,.582],[s*.054,.670]],.234,.055)
  }
  // Plump, softly rounded violet tie knot with crisp comic ink rim.
  body.oval(0x8862ff,0,.696,.314,.088,.072,.058,0,0,.01)
  body.oval(0xaa8dff,-.018,.716,.356,.032,.022,.016,.25)
  body.finish()
}

export function buildArm(hips, batch, side, sign) {
  const [fabric,cuff,trim] = sign > 0 ? [0xff4b57,0xff8e80,0xb82246] : [0x3888ff,0x73ceff,0x2742b0]
  const upper = joint(hips,side + ' shoulder')
  const lower = joint(hips,side + ' elbow')
  const hand = joint(lower,side + ' wrist',0,-.396,0)
  const fingers = joint(hand,side + ' fingers',0,-.148,.018)
  const sleeve = batch(upper)
  // Fuller rounded shoulder puff merges seamlessly into the torso vest.
  sleeve.profile(fabric,[[-.51,0,0],[-.466,.115,.115],[-.39,.156,.155],[-.223,.168,.172],
    [-.102,.192,.186],[-.02,.192,.185],[.052,.174,.166],[.106,.124,.12],[.136,0,0]],.014)
  sleeve.finish()
  const forearm = batch(lower)
  forearm.profile(fabric,[[-.384,0,0],[-.37,.135,.124],[-.305,.162,.146],[-.263,.157,.146],[-.17,.153,.142],
    [-.038,.163,.156],[.027,.156,.152],[.083,.114,.117],[.117,0,0]],.013)
  // Rolled cuff with bold readable outline + stripe even at mobile scale.
  forearm.profile(cuff,[[-.422,0,0],[-.418,.148,.136],[-.398,.168,.158],[-.32,.168,.158],[-.302,.152,.142]],.012)
  forearm.profile(trim,[[-.368,.171,.161],[-.341,.171,.162]])
  forearm.finish()
  const palm = batch(hand)
  palm.profile(peach,[[-.218,0,0],[-.198,.148,.082],[-.154,.176,.098],[-.096,.164,.108],[-.046,.144,.104],
    [.018,.126,.082],[.037,0,0]],.010,16)
  // Distinct cartoon thumb with crisp outline.
  palm.oval(peach,-sign*.154,-.09,.066,.074,.122,.068,-sign*.62,0,.009)
  palm.finish()
  const knuckles = batch(fingers)
  for (let i = 0; i < 4; i++) {
    const shift = i - 1.5
    const length = [.106,.122,.114,.094][i]
    knuckles.oval(peach,sign*shift*.079,-length*.56,.012,.056,length,.065,sign*shift*.125,0,.008)
  }
  knuckles.finish()
  return { side, sign, upper, lower, hand, fingers, anchor: new THREE.Vector3(sign*.454,.658,.002),
    pole: new THREE.Vector3(sign*.68,-.17,-.54), held: false, timer: 0, toss: false, shake: false }
}

export function buildLeg(hips, facing, batch, sign) {
  const side = sign < 0 ? 'Right' : 'Left'
  const thigh = joint(hips,side + ' hip')
  const calf = joint(hips,side + ' knee')
  const shoe = joint(facing,side + ' sneaker')
  const pants = batch(thigh)
  pants.profile(green,[[-.476,0,0],[-.445,.118,.114],[-.374,.17,.173],[-.208,.198,.188],
    [-.038,.216,.198],[.055,.181,.167],[.099,0,0]],.012)
  pants.finish()
  const leg = batch(calf)
  leg.profile(green,[[-.279,0,0],[-.246,.151,.148],[-.143,.165,.157],[-.033,.173,.169],
    [.037,.163,.153],[.094,.118,.121],[.113,0,0]],.011)
  leg.profile(rib,[[-.279,.149,.143],[-.269,.168,.16],[-.22,.171,.162],[-.211,.162,.153]],.007)
  leg.profile(cream,[[-.358,.13,.123],[-.337,.141,.129],[-.252,.144,.137]],.006)
  leg.profile(rib,[[-.322,.147,.135],[-.301,.147,.138]])
  leg.finish()
  const sneaker = batch(shoe)
  // Chunky outlined comic sneaker sole & cream upper matching hero.svg.
  sneaker.profile(0xb4c3e1,[[-.168,0,0,.087],[-.16,.178,.289,.092],[-.14,.211,.318,.09],
    [-.113,.221,.328,.09],[-.073,.221,.326,.09],[-.056,.212,.312,.09],[-.056,0,0,.09]],.013)
  sneaker.profile(navy,[[-.084,.224,.331,.092],[-.061,.223,.331,.092]])
  sneaker.profile(cream,[[-.072,0,0,.093],[-.067,.218,.324,.093],[-.028,.215,.319,.095],
    [.012,.198,.296,.089],[.049,.18,.251,.062],[.09,.164,.185,.01],[.128,.148,.153,-.009],[.13,0,0]],.011)
  sneaker.oval(0xe4ebff,0,.022,-.142,.172,.108,.073,0,0,.006)
  sneaker.oval(0xe5eafd,0,-.02,.314,.173,.068,.092)
  sneaker.oval(cream,0,.089,.139,.118,.076,.07)
  for (let i = 0; i < 3; i++) {
    const y = .114 - i*.027, z = .163 + i*.052
    sneaker.sweep(navy,[[-.102,y-.018,z,.01,.011],[0,y+.018,z+.034,.018,.017],[.102,y-.018,z,.01,.011]])
  }
  for (let i = 0; i < 4; i++) {
    const z = .255 - i*.107
    sneaker.sweep(0x556485,[[-.104,-.169,z,.01,.01],[0,-.171,z+.032,.01,.016],[.104,-.169,z,.01,.01]])
  }
  sneaker.finish()
  return { sign, thigh, calf, shoe, anchor: new THREE.Vector3(sign*.207,-.015,0),
    pole: new THREE.Vector3(sign*.12,0,1) }
}
