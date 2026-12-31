import { CanvasTexture, SRGBColorSpace } from 'three'

// Small inked marks, drawn once and shared by every burst in the room.
const marks = {
  star: ['#ffdc36', 'M48 6L59 34L91 35L66 54L75 86L48 68L19 86L29 55L6 34L37 34Z', 'M45 37L48 26L51 42L34 43Z'],
  gleam: ['#fffce1', 'M48 5Q54 41 88 48Q54 55 48 91Q42 55 8 48Q42 41 48 5Z'],
  sweat: ['#47dffa', 'M48 5C52 22 79 43 76 64C72 98 22 94 20 64C18 46 39 26 48 5Z', 'M29 58Q30 45 42 38L36 58Q32 64 29 58Z'],
  puff: ['#fff8e9', 'M26 75C-1 75 1 44 20 43C19 12 58 7 65 32C86 27 97 55 82 66Q76 76 62 72Q47 87 26 75Z'],
  streak: ['#fffbe7', 'M5 48L79 39Q95 48 79 57Z'],
  chirp: ['#fffce1', 'M19 39L60 7L73 24ZM28 49L87 41L87 59ZM19 60L74 74L59 90Z']
}

function lettering(text, color) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=224
  const c=canvas.getContext('2d')
  c.font='64px "Lilita One", sans-serif'
  c.lineJoin='round'
  c.textAlign='center'
  c.translate(112,112)
  c.transform(1,0,-.15,1,0,0)
  c.strokeStyle='#201c3e'
  c.lineWidth=18
  c.strokeText(text,0,25,190)
  c.strokeStyle='#fff8db'
  c.lineWidth=11
  c.strokeText(text,0,18,190)
  c.strokeStyle='#201c3e'
  c.lineWidth=6
  c.strokeText(text,0,18,190)
  c.fillStyle=color
  c.fillText(text,0,18,190)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  return texture
}

export function effectMaps() {
  const maps = Object.fromEntries(Object.entries(marks).map(([name, [color, path, highlight]]) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.lineJoin = 'round'
    ctx.lineWidth = name === 'puff' ? 4 : 6
    ctx.strokeStyle = name === 'puff' ? '#855979' : '#201c3e'
    ctx.fillStyle = color
    const shape = new Path2D(path)
    ctx.fill(shape)
    ctx.stroke(shape)
    if (highlight) {
      ctx.fillStyle = '#fff'
      ctx.fill(new Path2D(highlight))
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return [name, texture]
  }))
  maps.eat=lettering('CHOMP!', '#ffdc36')
  maps.drink=lettering('SLURP!', '#7af3ff')
  return maps
}
