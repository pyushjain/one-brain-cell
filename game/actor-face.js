import * as THREE from 'three'
import { joint } from './actor-mesh.js'

const ink = 0x191933, peach = 0xffc38e, hair = 0x442c37

// Draw the mouth in four curved ribbons on the jaw. All four use the same
// corner positions and smile arc, so teeth stay inside even on a grimace.
function buildMouth(head) {
  const count = 24
  const uv = [], colors = [], indices = []
  for (const tint of [ink, 0x511f37, 0xff6189, 0xfff9ee]) {
    const color = new THREE.Color(tint)
    for (let i = 0; i <= count; i++) {
      const j = uv.length / 2
      uv.push(i / count, 0, i / count, 1)
      colors.push(color.r,color.g,color.b,color.r,color.g,color.b)
      if (i) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
    }
  }
  const points = new THREE.BufferAttribute(new Float32Array(colors.length), 3)
  points.setUsage(THREE.DynamicDrawUsage)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', points)
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }))
  mesh.name = 'Mouth'
  mesh.frustumCulled = false
  head.add(mesh)
  return (width, open, smile, skew, teeth) => {
    let j = 0
    function vertex(x, y, depth) {
      points.setXYZ(j++, x, -.313 + y, .42 + .55 * y - 1.1 * y * y - .77 * x * x + depth)
    }
    for (let layer = 0; layer < 4; layer++) {
      for (let i = 0; i <= count; i++) {
        const u = 2 * i / count - 1
        const v = layer === 2 ? u * .65 - .21 : layer === 3 ? u * .76 : u
        const x = (width + (layer === 0 ? .019 : 0)) * v
        const center = smile * (v * v - .32) + skew * v
        const radius = (open + (layer === 0 ? .018 : 0)) * Math.pow(1 - v * v, .39)
        let bottom = center - radius, top = center + radius
        if (layer === 2) top = bottom + radius * .77 * (1 - u * u)
        if (layer === 3) bottom = top - radius * teeth * Math.sqrt(1 - u * u)
        vertex(x, bottom, layer * .005)
        vertex(x, top, layer * .005)
      }
    }
    points.needsUpdate = true
  }
}

export function buildFace(hips, batch) {
  const head = joint(hips, 'Head', 0, 1.336, 0)
  const face = batch(head)
  face.profile(peach, [
    [-.504,0,0],[-.49,.148,.141,.025],[-.455,.267,.235,.04],[-.39,.391,.32,.037],
    [-.303,.482,.375,.025],[-.18,.539,.413,.01],[-.036,.568,.441],[.144,.558,.446],
    [.31,.492,.409],[.421,.389,.34],[.483,.238,.239],[.522,0,0]
  ], .016, 32)
  face.oval(hair,0,.22,-.127,.603,.414,.445,0,0,.015)
  for (const s of [-1,1]) {
    face.oval(peach,s*.603,-.092,.016,.16,.161,.108,-s*.26,0,.016)
    face.oval(0xfe9068,s*.652,-.091,.098,.068,.086,.028,-s*.26)
    face.sweep(0x8e4c47,[[s*.604,-.119,.118,.009,.009],[s*.64,-.063,.128,.017,.011],
      [s*.672,-.052,.127,.014,.01],[s*.697,-.085,.117,.005,.007]])
    face.oval(0xff8d79,s*.374,-.191,.312,.113,.052,.021,s*.1,s*.75)
    face.sweep(hair,[[s*.531,-.088,.158,.026,.037],[s*.558,.014,.154,.058,.101],
      [s*.563,.18,.102,.087,.207],[s*.511,.352,.098,.116,.227],
      [s*.411,.452,.11,.114,.192],[s*.286,.486,.113,.062,.135]], .008)
  }
  face.oval(0xffb178,0,-.146,.474,.093,.058,.071,-.18,0,.012)
  face.finish()

  const fringe = joint(head,'Quiff',0,.386,0)
  const curls = batch(fringe)
  curls.sweep(hair,[[.397,-.024,.126,.129,.13],[.263,.101,.182,.166,.236],
    [.081,.166,.21,.178,.246],[-.127,.168,.206,.158,.248],[-.343,.121,.184,.139,.217],
    [-.478,.126,.17,.106,.157],[-.587,.165,.164,.078,.102],[-.644,.235,.151,.045,.065],
    [-.677,.335,.131,0,0]],.013)
  curls.sweep(hair,[[.268,.079,.224,.108,.125],[.114,.049,.309,.131,.176],
    [-.082,.023,.365,.118,.16],[-.267,-.006,.351,.118,.161],[-.438,-.029,.316,.112,.146],
    [-.576,-.024,.268,.091,.115],[-.697,.024,.204,.062,.08],[-.791,.119,.152,0,0]],.013)
  curls.sweep(hair,[[.344,.062,.21,.121,.133],[.284,.026,.288,.127,.157],
    [.195,-.056,.357,.106,.138],[.087,-.112,.411,.082,.112],
    [-.035,-.141,.434,.046,.069],[-.147,-.149,.441,0,0]],.008)
  curls.sweep(0x76453c,[[.224,.209,.323,.001,.001],[.093,.237,.404,.031,.03],
    [-.094,.235,.431,.048,.04],[-.301,.182,.391,.042,.042],
    [-.466,.168,.318,.037,.038],[-.577,.194,.252,0,0]])
  curls.sweep(0x714135,[[-.12,.073,.509,0,0],[-.293,.04,.496,.034,.022],
    [-.444,.022,.444,.032,.026],[-.57,.02,.365,.02,.02],[-.699,.053,.272,0,0]])
  curls.finish()

  const eyes = [-1,1].map(sign => {
    const eye = joint(head, sign < 0 ? 'Right eye' : 'Left eye', sign*.207, .01 - sign*.008, .393)
    eye.rotation.y = sign * .142
    const lids = joint(eye,'Lids')
    const h = sign < 0 ? .217 : .232
    const shell = batch(lids, true)
    shell.oval(ink,0,0,0,.226,h+.023,.114)
    shell.oval(0xffffff,0,0,.024,.203,h,.112)
    shell.finish()
    const pupil = joint(lids,'Pupil')
    const iris = batch(pupil, true)
    iris.oval(ink,0,0,0,.062,.086,.022)
    iris.oval(0xffffff,.018,.029,.021,.02,.022,.007)
    iris.finish()
    const brow = joint(eye,'Brow')
    const arch = batch(brow, true)
    arch.sweep(ink,[[-.13,-.018,0,0,0],[-.101,.002,0,.021,.021],[-.05,.015,0,.026,.026],
      [.04,.015,0,.025,.025],[.101,0,0,.02,.02],[.13,-.019,0,0,0]])
    arch.finish()
    return { sign, lids, pupil, brow, h }
  })
  return { head, fringe, eyes, mouth: buildMouth(head) }
}
