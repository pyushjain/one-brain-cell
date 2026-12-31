import * as THREE from 'three'
import { joint, sculptor } from './actor-mesh.js'
import { handshakePoint } from './handshake.js'

const ink = 0x201c38, skin = 0xce7951, shirt = 0xfff7dc, gold = 0xffc142
const suit = 0x393773, lapel = 0x6256a6, silk = 0xff4b71, hair = 0x40324e

// A double-breasted suit, silk scarf, gold hoops and a very stern clipboard.
export function buildInterviewer(ctx, parent, x, z) {
  const root = joint(parent, 'Interviewer', x, 0, z)
  const batch = sculptor()
  const body = joint(root, 'Suit', 0, .62)
  const head = joint(body, 'Head', 0, 1.19)
  const shadow = ctx.makeShadow(parent, x, z, .83, .73, .97)

  const base = batch(root)
  for (const s of [-1, 1]) {
    base.oval(ink, s*.19,.14,.067,.18,.132,.268,0,s*.11,.013)
    base.oval(0x75596a,s*.19,.197,.21,.123,.035,.046,0,s*.11)
    base.oval(suit,s*.182,.45,0,.165,.35,.167,0,0,.012)
  }
  base.finish()
  const coat = batch(body)
  coat.profile(suit, [[-.09,0,0],[-.06,.34,.24],[.03,.416,.273],[.38,.373,.259],
    [.62,.427,.26],[.735,.405,.216],[.8,.166,.155],[.81,0,0]],.015)
  coat.oval(skin,0,.82,0,.153,.226,.151)
  coat.patch(shirt,[[-.21,.759],[0,.336],[.21,.759]],.255,.02)
  for (const s of [-1,1]) {
    coat.patch(lapel,[[s*.23,.76],[s*.302,.637],[s*.208,.603],[s*.274,.522],[0,.254]],.257,.02)
    coat.oval(gold,s*.105,.16,.27,.031,.031,.018)
    coat.oval(silk,s*.104,.712,.316,.11,.071,.064,s*.29,0,.011)
  }
  coat.oval(0xb62853,0,.70,.368,.061,.066,.042)
  coat.patch(gold,[[.226,.465],[.313,.465],[.313,.412],[.226,.412]],.234,.026)
  coat.finish()

  const face = batch(head)
  face.profile(skin,[[-.432,0,0],[-.399,.205,.216,.04],[-.338,.365,.312,.044],
    [-.23,.448,.377,.03],[-.056,.49,.417],[.163,.464,.403],[.348,.37,.324],[.432,0,0]],.016)
  face.oval(hair,0,.144,-.119,.531,.451,.44,0,0,.02)
  // The offset bun reads above the coiffure from the gameplay camera.
  face.oval(0x2a253d,.18,.508,-.175,.296,.151,.278,-.26)
  face.oval(silk,.197,.565,-.167,.282,.072,.25,-.26)
  face.oval(hair,.25,.692,-.172,.301,.256,.284,-.18,0,.018)
  face.oval(0x68506b,.214,.816,.034,.135,.045,.028,.23)
  for (const s of [-1,1]) {
    face.oval(skin,s*.486,-.06,0,.106,.129,.089,0,0,.012)
    face.oval(gold,s*.525,-.137,.044,.051,.05,.046)
    face.oval(gold,s*.534,-.226,.05,.061,.082,.052,0,0,.009)
    face.oval(0xf36568,s*.304,-.188,.321,.093,.044,.027,0,s*.43)
    face.oval(hair,s*.427,.175,.038,.102,.214,.237,s*.11)
  }
  face.oval(hair,-.14,.355,.243,.413,.161,.184,.286,0,.012)
  face.oval(0x72516d,-.133,.425,.392,.216,.036,.021,.28)
  face.oval(hair,.34,.306,.215,.235,.147,.172,-.708,0,.012)
  face.oval(0xf49968,0,-.107,.428,.079,.059,.064)
  face.finish()

  const eyes = []
  const frames = batch(head,true)
  for (const s of [-1,1]) {
    const cx=s*.198
    frames.oval(ink,cx,.005,.39,.193,.182,.052)
    frames.oval(0xfff4df,cx,.005,.405,.161,.153,.049)
    frames.oval(gold,s*.389,.056,.397,.038,.033,.03)
    const eye = joint(head, 'Eye',cx,0,.454)
    const pupil=batch(eye,true)
    pupil.oval(ink,0,0,0,.064,.088,.022)
    pupil.oval(0xffffff,-.018,.035,.02,.021,.021,.011)
    pupil.finish()
    const brow = joint(head,'Brow',cx,.215,.392)
    const arc=batch(brow,true)
    arc.oval(ink,0,0,0,.117,.032,.024)
    arc.finish()
    eyes.push({s,eye,brow})
  }
  frames.oval(ink,0,.015,.424,.04,.023,.014)
  frames.finish()
  const mouth = joint(head,'Mouth',0,-.254,.409)
  const lips = batch(mouth,true)
  lips.oval(0x471c38,0,0,0,.126,.06,.02)
  lips.oval(0xff7284,0,-.029,.019,.064,.022,.008)
  lips.oval(0xfff4df,0,.023,.016,.088,.016,.008)
  lips.finish()
  const board = joint(body,'Report card',.413,.619,.005)
  const papers = batch(board)
  papers.oval(suit,.051,-.233,.082,.135,.331,.138,.132,0,.013)
  papers.oval(skin,.037,-.438,.226,.142,.133,.131,0,0,.012)
  papers.patch(0x9b4b31,[[-.218,-.65],[.226,-.65],[.226,-.073],[-.218,-.073]],.303,.046)
  papers.patch(shirt,[[-.182,-.616],[.19,-.616],[.19,-.107],[-.182,-.107]],.35,.008)
  papers.patch(ink,[[-.097,-.159],[.097,-.159],[.097,-.061],[-.097,-.061]],.361,.019)
  for (let i=0;i<3;i++) {
    const y=-.259-i*.114
    papers.oval(i<2?0x39a886:silk,-.102,y,.37,.034,.034,.01)
    papers.oval(0x8091ad,.059,y,.37,.082,.016,.01)
  }
  papers.oval(skin,.189,-.412,.346,.066,.098,.062,-.28)
  papers.finish()
  board.rotation.set(-.344,-.157,-.193)

  // Scale only the sleeve along its local axis. Palm size stays constant
  // throughout a quick pump, even when the other player backs away.
  const arm=joint(body,'Offered arm',-.406,.604,0)
  const sleeve=batch(arm)
  sleeve.profile(suit,[[-1,0,0],[-.96,.122,.122],[-.34,.149,.144],[-.02,.144,.135],
    [.13,.11,.104],[.18,0,0]],.014)
  sleeve.oval(shirt,0,-.93,0,.131,.092,.133)
  sleeve.finish()
  const palm=joint(body,'Palm')
  const fingers=batch(palm)
  fingers.oval(skin,0,0,0,.131,.163,.126,0,0,.011)
  fingers.oval(skin,.093,.113,0,.066,.114,.068,-.243,0,.01)
  fingers.finish()
  const down=new THREE.Vector3(0,-1,0), aim=new THREE.Vector3(), contact=new THREE.Vector3()
  const {clamp,damp,smoothstep}=THREE.MathUtils
  let time, reach=0, turn=-.48, handshake, stepSide=1
  return {
    update(g,t) {
      const b=g.body
      if (!b) return
      const dt=time===undefined ? 0 : Math.min(.1, Math.max(0,t-time))
      time=t
      // Leave the authoritative interaction zone fixed. Take a little side
      // step when the candidate walks straight into the interviewer's mark.
      const gap=Math.hypot(b.x-x,b.z-z)
      if (gap>2.15 || Math.abs(b.x-x)>1.6) stepSide=b.x>x?-1:1
      const sidestep = clamp(1.56-(x-b.x)*stepSide,0,1.54)*(1-smoothstep(gap,1.27,2.15))
      const before=root.position.x
      root.position.x=damp(before,x+stepSide*sidestep,14,dt)
      root.position.z=damp(root.position.z,z+Math.min(0,(z-b.z)*.21)*sidestep,10,dt)
      shadow.position.x=root.position.x
      shadow.position.z=root.position.z
      const shuffle = Math.min(1,Math.abs(root.position.x-before)/Math.max(.001,3*dt))
      root.position.y=shuffle*.087*Math.abs(Math.sin(t*13))
      const angle = Math.atan2(b.x-root.position.x,Math.max(.7,b.z-root.position.z))
      turn=damp(turn,clamp(angle*.73,-1.17,1.17),8,dt)
      root.rotation.y=turn
      const angry=g.employability<80 || (g.phase==='break' && !g.results.at(-1))
      const delighted=g.task>=2 && !angry
      const shocked=b.fall>0 || g.items.some(o=>o.kind==='laptop' && o.hand)
      body.position.y=.62+.017*Math.sin(t*3.2)+(delighted ? .06*Math.abs(Math.sin(t*8)):0)
      body.rotation.x=shocked?-.15:0
      const nod = delighted || b.talk>0
      head.rotation.set(-.34+(nod ? .123*Math.sin(t*11):.033*Math.sin(t*3)),(angle-turn)*.3,
        angry?-.12:shocked ? .136:.036*Math.cos(t*2.4))
      const blink = 1-.982*smoothstep(Math.cos(t*1.97),.986,1)
      for(const {s,eye,brow} of eyes) {
        eye.position.x=s*.182+clamp(angle-turn,-.54,.54)*.08
        eye.scale.y=blink*(shocked ? .73:angry ? .64:1)
        brow.rotation.z=s*(angry ? .47:-.246)
        brow.position.y=.192+(shocked ? .063:0)+s*(angry ? .01:.028)
      }
      mouth.scale.set(shocked ? .58:1,angry ? .31:shocked?1.47:nod?1+.43*Math.sin(t*16):.81,1)
      board.rotation.x=-.344+.07*Math.sin(t*3)-(shocked ? .48:0)

      if (g.task===0) handshake=null
      else if (b.left>.43 || b.right>.43) handshake=b.left>b.right?'left':'right'
      const timer=handshake ? b[handshake] : 0
      const wave=delighted && timer<.2
      aim.set(wave?-.79+.164*Math.sin(t*11):-.55,wave?1.12:g.task===0 ? .52+.037*Math.sin(t*5):-.023,
        wave ? .38:g.task===0 ? .673:.241)
      reach=damp(reach,smoothstep(timer,0,.19),22,dt)
      if (reach>.001 && handshake) {
        const {x,y,z}=handshakePoint(b,handshake,root.position)
        aim.lerp(body.worldToLocal(contact.set(x,y,z)),reach)
      }
      aim.sub(arm.position).clampLength(.235,1.06)
      palm.position.copy(arm.position).add(aim)
      palm.rotation.z=wave?-.31:0
      arm.scale.y=Math.max(.18,aim.length()-.076)
      arm.quaternion.setFromUnitVectors(down,aim.normalize())
    }
  }
}
