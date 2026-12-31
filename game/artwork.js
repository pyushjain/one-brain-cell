import * as THREE from 'three'

// Keep the recipe, not two texture sizes. The view picks a resolution before
// the first upload and only repaints the affected maps on a preset change.
export function print(width, height, paint, fallback, lit = false) {
  const Material = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial
  if (typeof document === 'undefined') return new Material({color:fallback})
  const material = new Material()
  material.userData.setDetail = (limit=2048) => {
    const scale = Math.min(1, limit/width)
    if (material.map?.image.width===width*scale) return
    const canvas = document.createElement('canvas')
    canvas.width = width*scale
    canvas.height = Math.round(height*scale)
    const c = canvas.getContext('2d')
    c.lineJoin = c.lineCap = 'round'
    c.scale(scale,scale)
    paint(c,width,height)
    material.map?.dispose()
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    material.map=map
  }
  return material
}

export function rounded(c, x, y, w, h, r, fill, line, thickness) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  if (fill) { c.fillStyle = fill; c.fill() }
  if (line) { c.strokeStyle = line; c.lineWidth = thickness; c.stroke() }
}

export function dot(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fill()
}

export function blend(c, height, a, b) {
  const wash = c.createLinearGradient(0,0,0,height)
  wash.addColorStop(0,a)
  wash.addColorStop(1,b)
  return wash
}

export function noise() {
  let seed = 12345
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
}

export function type(c,text,x,y,size,ink,w) {
  c.fillStyle=ink
  c.textAlign='center'
  c.font=size+'px "Lilita One", "Arial Black", sans-serif'
  c.fillText(text,x,y,w)
}

export function brain(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  c.fillStyle='#ff8caa'
  c.strokeStyle='#482f4b'
  c.lineWidth=8
  c.beginPath()
  c.moveTo(-87,21)
  c.bezierCurveTo(-115,1,-100,-35,-77,-39)
  c.bezierCurveTo(-80,-70,-43,-79,-28,-72)
  c.bezierCurveTo(-7,-99,31,-87,35,-74)
  c.bezierCurveTo(63,-86,89,-55,85,-39)
  c.bezierCurveTo(119,-28,109,20,87,26)
  c.bezierCurveTo(91,62,51,73,31,66)
  c.bezierCurveTo(-5,81,-32,76,-37,65)
  c.bezierCurveTo(-59,77,-93,58,-87,21)
  c.fill()
  c.stroke()
  c.strokeStyle='#dc5476'
  c.lineWidth=7
  c.beginPath()
  c.moveTo(-28,-72)
  c.quadraticCurveTo(-5,-61,-18,-40)
  c.moveTo(57,-48)
  c.quadraticCurveTo(24,-50,28,-26)
  c.moveTo(-77,-39)
  c.quadraticCurveTo(-57,-36,-62,-21)
  c.stroke()
  for(const side of [-1,1]) {
    dot(c,side*34,3,12,'#31213a')
    dot(c,side*34-3,0,4,'white')
    dot(c,side*60,20,10,'#ff5477')
  }
  c.strokeStyle='#31213a'
  c.beginPath()
  c.arc(0,10,16,.31,Math.PI-.31)
  c.stroke()
  c.restore()
}

export function planks(c,rand) {
  c.fillStyle = '#bd8155'
  c.fillRect(-8.5,-4.5,17,9)
  const oak = ['#e6ac75','#eab686','#e7af7f','#eab27d','#efbc8b']
  for (let row = 0; row < 14; row++) {
    const y = row*9/14-4.5
    for (let x = -11.3 + rand()*2.6; x<8.5; x+=2.91) {
      rounded(c,x,y,2.898,.633,.025,oak[Math.floor(rand()*oak.length)])
      c.fillStyle = '#fff4c445'
      c.fillRect(x+.04,y+.012,2.8,.016)
      for (let i=0;i<12;i++) {
        const dx = x+.07+rand()*1.4, dy = y+.06+rand()*.5
        c.strokeStyle = i%2 ? '#9e513519' : '#fff4ca37'
        c.lineWidth = .006+rand()*.013
        c.beginPath()
        c.moveTo(dx,dy)
        c.bezierCurveTo(dx+.23,dy-.035,dx+.42,dy+.034,dx+.65+rand()*.62,dy)
        c.stroke()
      }
      if (rand()>.52) {
        c.beginPath()
        c.ellipse(x+.25+rand()*2.3,y+.16+rand()*.33,.103,.025,0,0,2*Math.PI)
        c.strokeStyle='#ac5b4030'
        c.stroke()
      }
    }
  }

}

export function vignette(c) {
  for (const [x,y,w,h] of [[0,-4.53,11,.88],[-8,0,2.2,7],[8,0,2.2,7],[0,5.4,13,2.1]]) {
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    const shade = c.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#38284572')
    shade.addColorStop(1,'#38284500')
    c.fillStyle=shade
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
}
