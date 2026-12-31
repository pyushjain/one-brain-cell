import { rounded, dot, blend, noise, type, brain, planks, vignette } from './artwork.js'

// One floor draw, including seams, pile, window light, and perimeter occlusion.
// Drawing coordinates are world metres relative to the centre of the room.
export function parquet(c) {
  const rand = noise()
  c.scale(2048/17,1024/9)
  c.translate(8.5,4.5)
  planks(c,rand)
  // Tufted rug with a thick bound edge and four stitched sunbursts.
  rounded(c,-3.68,-1.56,7.43,4.64,.5,'#693e4040')
  rounded(c,-3.68,-1.58,7.36,4.58,.48,'#165866')
  rounded(c,-3.67,-1.62,7.34,4.57,.47,'#269197')
  rounded(c,-3.54,-1.49,7.08,4.31,.4,'#48b5b6','#ffe0a9',.052)
  rounded(c,-3.43,-1.38,6.86,4.09,.33,blend(c,3,'#50bebc','#46a6b2'),'#217d8b',.028)
  c.setLineDash([.045,.061])
  rounded(c,-3.605,-1.555,7.21,4.44,.4,null,'#a8e4cf',.016)
  c.setLineDash([])
  for (const side of [-1,1]) for (const end of [-1,1]) {
    c.save()
    c.translate(side*2.84,.665+end*1.44)
    c.scale(side,end)
    c.strokeStyle = '#2b909c85'
    c.lineWidth = .068
    c.beginPath()
    for (const r of [.28,.43]) {
      c.moveTo(-2.6,r)
      c.lineTo(0,r)
      c.arc(0,0,r,Math.PI/2,0,true)
      c.lineTo(r,-1.22)
    }
    c.stroke()
    c.rotate(Math.PI/4)
    rounded(c,-.101,-.101,.202,.202,.022,'#ffe3a6')
    c.restore()
  }
  for (let i=0;i<34000;i++) {
    c.fillStyle = i%2 ? '#d8fff716' : '#12566b16'
    c.fillRect(rand()*6.74-3.37,rand()*4-1.33,.012,.024)
  }

  // Storytelling floor details: a scattered resume page & coaster near the spilled props.
  c.save()
  c.translate(-2.45,-.36)
  c.rotate(-.24)
  rounded(c,-.44,-.33,.88,.66,.04,'#fff7e3','#d9c49e',.02)
  for(let i=0;i<4;i++) rounded(c,-.32,-.2+i*.11,i===3?.34:.58,.03,.01,'#9ab0bf')
  c.restore()
  dot(c,-3.0,1.9,.34,'#ffd88a')
  dot(c,-3.0,1.9,.27,'#ff9472')

  // The morning glow follows the three mullions of the left window.
  c.save()
  c.transform(1,0,.85,1,-5.84,-3.5)
  const light = blend(c,5.72,'#fffac599','#fff0ac32')
  c.fillStyle=light
  c.shadowColor='#fff2b3'
  c.shadowBlur=22
  for (let i=0;i<3;i++) {
    for (const [y,h] of [[0,3.94],[4.14,1.55]]) {
      rounded(c,i*1.42,y,1.3,h,.08,light)
    }
  }
  c.restore()
  vignette(c)
}

export function city(c) {
  const rand=noise()
  c.fillStyle = blend(c,480,'#54c4ff','#fff2cc')
  c.fillRect(0,0,1024,640)
  const glow = c.createRadialGradient(265,201,55,265,201,229)
  glow.addColorStop(0,'#fff6afdd')
  glow.addColorStop(1,'#ffffc000')
  c.fillStyle=glow
  c.fillRect(0,0,620,530)
  dot(c,265,201,65,'#fffece')
  for (const [x,y,s] of [[31,255,1],[652,103,.72],[852,210,.92],[411,284,.5]]) {
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    for (const [a,b,r] of [[0,0,40],[61,-25,65],[126,-6,46],[175,9,31]]) dot(c,a,b,r,'#fffefa')
    rounded(c,-44,0,247,40,18,'#fffefa')
    c.restore()
  }
  for (const layer of [0,1,2]) {
    let x = -30
    while (x<1024) {
      const w=61+50*rand()+layer*20, y=268+layer*82+rand()*151
      c.fillStyle=['#b2d9ed','#96c6e6','#70abd9'][layer]
      c.fillRect(x,y,w,410)
      c.fillRect(x+12,y-19,w*.4,22)
      c.fillRect(x+16,y-60,4,60)
      c.fillStyle='#4f8bc838'
      c.fillRect(x+w*.73,y,w*.27,410)
      for (let i=x+11;i<x+w*.65;i+=26) for (let j=y+14;j<620;j+=31) {
        c.fillStyle=rand()<.22?'#fff4c1':'#e5f8ff99'
        c.fillRect(i,j,14,17)
      }
      x+=w+rand()*14
    }
  }
  c.transform(1,0,-.45,1,0,0)
  c.fillStyle='#ffffff26'
  for (const [x,w] of [[290,98],[409,30],[883,49],[966,145]]) c.fillRect(x,0,w,640)
}

export function logo(c) {
  c.fillStyle=blend(c,256,'#164165','#112a4c')
  c.fillRect(0,0,1024,256)
  dot(c,131,128,114,'#ffda83')
  brain(c,131,133,1)
  type(c,'BRAIN CELL',620,162,154,'#0d213f',708)
  type(c,'BRAIN CELL',620,151,154,'#fff4da',708)
  type(c,'I  N  C  .',619,220,59,'#ffbd64',205)
  for (const x of [300,740]) rounded(c,x,196,196,7,3,'#ffc467')
}

export function poster(c) {
  c.fillStyle=blend(c,512,'#ffb845','#f47c43')
  c.fillRect(0,0,384,512)
  dot(c,192,236,155,'#fff2bd')
  brain(c,192,242,1.3)
  type(c,'THINK',192,89,102,'#19375a',315)
  type(c,'(ONCE)',192,474,96,'#19375a',300)
}

export function meeting(c) {
  c.fillStyle='#fff9ec'
  c.fillRect(0,0,768,448)
  type(c,'BIG IDEAS',251,93,82,'#285068',399)
  c.lineWidth=9
  c.strokeStyle='#38618c'
  c.beginPath()
  c.moveTo(52,135)
  c.lineTo(52,395)
  c.lineTo(496,395)
  c.stroke()
  for (const [i,h] of [30,45,62,84,193].entries()) {
    rounded(c,80+i*83,382-h,54,h,6,i===4?'#f47263':'#38a9bb')
  }
  c.strokeStyle='#f26450'
  c.lineWidth=11
  c.beginPath()
  c.moveTo(85,300)
  c.quadraticCurveTo(349,296,439,126)
  c.lineTo(400,137)
  c.moveTo(439,126)
  c.lineTo(450,166)
  c.stroke()
  brain(c,625,282,.83)
}

// Miniature art for the throwables. Keep shapes large enough to read at 50px.
export function display(c) {
  c.fillStyle='#163050'
  c.fillRect(0,0,320,200)
  rounded(c,8,8,304,184,10,'#44bfed')
  dot(c,160,102,83,'#ffe69b')
  brain(c,160,103,.72)
}

export function handbook(c) {
  c.fillStyle='#643bbc'
  c.fillRect(0,0,208,264)
  rounded(c,8,8,192,248,12,null,'#e2a0ff',6)
  type(c,'PLAN B',104,70,48,'#fff6c9',166)
  dot(c,104,154,67,'#ffcc52')
  brain(c,104,157,.53)
  rounded(c,68,233,72,6,2,'#e2a0ff')
}

export function keyboard(c) {
  c.fillStyle='#46557b'
  c.fillRect(0,0,256,112)
  for (let i=0;i<4;i++) for(let j=0;j<10;j++) {
    if (i===3 && j>2 && j<7) continue
    rounded(c,5+25*j,4+27*i,i===3 && j===2?122:21,20,4,'#1c1b33','#8994bd',1)
  }
}
