import { CanvasTexture, SRGBColorSpace } from 'three'

// Crisp inked comic marks, drawn once and shared by every burst in the room.
const marks = {
  star: ['#ffdc36', 'M48 5L60 33L92 34L66 54L76 87L48 68L18 87L28 54L5 34L36 33Z', 'M45 36L48 22L52 41L33 42Z'],
  gleam: ['#fffce1', 'M48 4Q55 40 90 48Q55 56 48 92Q41 56 6 48Q41 40 48 4Z'],
  sweat: ['#47dffa', 'M48 5C53 22 80 43 76 65C72 96 22 94 20 65C18 46 39 26 48 5Z', 'M29 58Q30 44 43 37L37 58Q32 65 29 58Z'],
  puff: ['#fff8eb', 'M26 75C-1 75 1 44 20 43C19 12 58 7 65 32C86 27 97 55 82 66Q76 76 62 72Q47 87 26 75Z'],
  streak: ['#fffbe7', 'M4 48L79 38Q95 48 79 58Z'],
  chirp: ['#fffce1', 'M19 39L60 7L73 24ZM28 49L87 41L87 59ZM19 60L74 74L59 90Z'],
  confA: ['#ff5964', 'M18 28L78 18L84 68L24 78Z', 'M26 36L68 30L70 42L28 48Z'],
  confB: ['#42a5ff', 'M16 32L80 22L74 74L22 68Z', 'M24 38L66 32L64 42L26 46Z'],
  confC: ['#5ef295', 'M20 22L82 34L72 78L16 64Z', 'M28 32L68 40L64 48L26 42Z'],
}

function lettering(text, color, burstColor) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.translate(128, 128)

  // Punchy comic starburst behind the action word.
  if (burstColor) {
    c.beginPath()
    const spikes = 12
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2
      const r = i % 2 === 0 ? 114 : 74
      const x = Math.cos(a) * r, y = Math.sin(a) * r * .74
      if (i === 0) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.closePath()
    c.fillStyle = burstColor
    c.fill()
    c.strokeStyle = '#191933'
    c.lineWidth = 9
    c.stroke()
  }

  c.font = '68px "Lilita One", sans-serif'
  c.transform(1, 0, -.15, 1, 0, 0)
  c.strokeStyle = '#191933'
  c.lineWidth = 20
  c.strokeText(text, 0, 27, 214)
  c.strokeStyle = '#fff9df'
  c.lineWidth = 12
  c.strokeText(text, 0, 20, 214)
  c.strokeStyle = '#191933'
  c.lineWidth = 6
  c.strokeText(text, 0, 20, 214)
  c.fillStyle = color
  c.fillText(text, 0, 20, 214)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function effectMaps() {
  const maps = Object.fromEntries(Object.entries(marks).map(([name, [color, path, highlight]]) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 144
    const ctx = canvas.getContext('2d')
    ctx.scale(1.5, 1.5)
    ctx.lineJoin = 'round'
    ctx.lineWidth = name === 'puff' ? 4 : 6
    ctx.strokeStyle = name === 'puff' ? '#7b5878' : '#191933'
    ctx.fillStyle = color
    const shape = new Path2D(path)
    ctx.fill(shape)
    ctx.stroke(shape)
    if (highlight) {
      ctx.fillStyle = '#ffffffcc'
      ctx.fill(new Path2D(highlight))
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return [name, texture]
  }))
  maps.eat = lettering('CHOMP!', '#ffdc36', '#ff6978')
  maps.drink = lettering('SLURP!', '#7af3ff', '#ffdd57')
  maps.bonk = lettering('BONK!', '#ff8370', '#ffea61')
  maps.nice = lettering('NICE!', '#69ff9c', '#fff29c')
  return maps
}
