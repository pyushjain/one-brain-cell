import * as THREE from 'three'
import { joint } from './actor-mesh.js'

const cream = 0xfff9ee, peach = 0xffc38e, navy = 0x272340
const green = 0x46d881, rib = 0x148b68

export function dress(hips, batch) {
  const body = batch(hips)
  body.profile(green,[[-.173,0,0],[-.146,.321,.224],[-.082,.411,.272],[.03,.428,.293],[.183,.395,.278],[.19,0,0]])
  body.profile(0xffc32a,[
    [.11,0,0],[.136,.366,.267],[.198,.398,.291,.009],[.25,.427,.305,.01],[.323,.415,.307,.009],
    [.452,.425,.297],[.6,.48,.291],[.718,.457,.27],[.787,.348,.247],[.83,.221,.176],[.832,0,0]
  ],.014)
  body.profile(0x703d37,[[.073,.416,.296],[.09,.432,.31],[.172,.425,.309],[.191,.397,.296]],.009)
  body.patch(0xffc737,[[-.096,.083],[.096,.083],[.096,.173],[-.096,.173]],.312,.029)
  body.patch(navy,[[-.036,.122],[.036,.122],[.036,.137],[-.036,.137]],.344,.004)
  body.oval(peach,0,.849,0,.176,.186,.161)
  body.profile(cream,[[.732,.259,.211],[.78,.301,.235],[.837,.248,.199],[.855,.165,.165]])
  for (const s of [-1,1]) {
    body.patch(cream,[[s*.316,.746],[s*.148,.802],[s*.008,.679],[s*.181,.568]],.257,.027)
  }
  body.patch(0xa180ff,[[-.097,.699],[-.042,.744],[.043,.744],[.097,.699],[.051,.615],[-.051,.615]],.311,.056)
  body.finish()
}

export function buildArm(hips, batch, side, sign) {
  const [fabric,cuff,trim] = sign > 0 ? [0xff4250,0xff8375,0xc02649] : [0x3283ff,0x67caff,0x3047bb]
  const upper = joint(hips,side + ' shoulder')
  const lower = joint(hips,side + ' elbow')
  const hand = joint(lower,side + ' wrist',0,-.396,0)
  const fingers = joint(hand,side + ' fingers',0,-.15,.018)
  const sleeve = batch(upper)
  sleeve.profile(fabric,[[-.51,0,0],[-.466,.112,.113],[-.39,.155,.154],[-.223,.164,.169],
    [-.107,.186,.18],[-.029,.183,.178],[.044,.164,.155],[.099,.108,.105],[.126,0,0]],.012)
  sleeve.finish()
  const forearm = batch(lower)
  forearm.profile(fabric,[[-.384,0,0],[-.37,.134,.121],[-.305,.16,.142],[-.263,.155,.144],[-.17,.151,.14],
    [-.038,.161,.154],[.027,.154,.15],[.083,.112,.115],[.117,0,0]],.011)
  forearm.profile(cuff,[[-.418,0,0],[-.414,.145,.131],[-.397,.162,.151],[-.322,.162,.153],[-.304,.149,.138]],.009)
  forearm.profile(trim,[[-.36,.164,.153],[-.341,.164,.155]])
  forearm.finish()
  const palm = batch(hand)
  palm.profile(peach,[[-.216,0,0],[-.197,.143,.078],[-.156,.17,.094],[-.097,.158,.106],[-.048,.14,.103],
    [.018,.127,.081],[.037,0,0]],.008,16)
  palm.oval(peach,-sign*.144,-.092,.066,.074,.116,.068,-sign*.55,0,.007)
  palm.finish()
  const knuckles = batch(fingers)
  for (let i = 0; i < 4; i++) {
    const shift = i - 1.5
    const length = [.105,.116,.111,.092][i]
    knuckles.oval(peach,sign*shift*.076,-length*.57,.012,.057,length,.067,sign*shift*.088)
  }
  knuckles.finish()
  return { side, sign, upper, lower, hand, fingers, anchor: new THREE.Vector3(sign*.459,.66,.002),
    pole: new THREE.Vector3(sign*.68,-.17,-.54), held: false, timer: 0, toss: false, shake: false }
}

export function buildLeg(hips, facing, batch, sign) {
  const side = sign < 0 ? 'Right' : 'Left'
  const thigh = joint(hips,side + ' hip')
  const calf = joint(hips,side + ' knee')
  const shoe = joint(facing,side + ' sneaker')
  const pants = batch(thigh)
  pants.profile(green,[[-.476,0,0],[-.445,.117,.113],[-.374,.169,.172],[-.208,.197,.187],
    [-.038,.216,.198],[.055,.181,.167],[.099,0,0]],.01)
  pants.finish()
  const leg = batch(calf)
  leg.profile(green,[[-.279,0,0],[-.246,.151,.148],[-.143,.165,.157],[-.033,.173,.169],
    [.037,.163,.153],[.094,.118,.121],[.113,0,0]],.009)
  leg.profile(rib,[[-.279,.149,.143],[-.269,.167,.159],[-.22,.17,.161],[-.211,.161,.152]],.005)
  leg.profile(cream,[[-.358,.13,.123],[-.337,.141,.129],[-.252,.144,.137]])
  leg.profile(rib,[[-.322,.146,.134],[-.301,.146,.137]])
  leg.finish()
  const sneaker = batch(shoe)
  sneaker.profile(0xb4c3e1,[[-.166,0,0,.087],[-.159,.174,.285,.092],[-.14,.207,.314,.09],
    [-.113,.217,.324,.09],[-.073,.217,.322,.09],[-.056,.209,.308,.09],[-.056,0,0,.09]],.011)
  sneaker.profile(navy,[[-.082,.219,.326,.092],[-.062,.218,.326,.092]])
  sneaker.profile(cream,[[-.072,0,0,.093],[-.067,.216,.322,.093],[-.028,.213,.317,.095],
    [.012,.196,.294,.089],[.049,.178,.249,.062],[.09,.162,.183,.01],[.128,.147,.151,-.009],[.13,0,0]])
  sneaker.oval(0xe8edff,0,.02,-.139,.17,.108,.073)
  sneaker.oval(0xe5eafd,0,-.021,.31,.171,.066,.091)
  sneaker.oval(cream,0,.087,.139,.116,.074,.069)
  for (let i = 0; i < 3; i++) {
    const y = .113 - i*.027, z = .163 + i*.052
    sneaker.sweep(navy,[[-.099,y-.018,z,.008,.01],[0,y+.018,z+.033,.016,.016],[.099,y-.018,z,.008,.01]])
  }
  for (let i = 0; i < 4; i++) {
    const z = .255 - i*.107
    sneaker.sweep(0x667596,[[-.102,-.168,z,.009,.009],[0,-.17,z+.032,.009,.016],[.102,-.168,z,.009,.009]])
  }
  sneaker.finish()
  return { sign, thigh, calf, shoe, anchor: new THREE.Vector3(sign*.207,-.015,0),
    pole: new THREE.Vector3(sign*.12,0,1) }
}
