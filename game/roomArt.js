import { blend, brain, dot, noise, planks, rounded, type, vignette } from './artwork.js'

function sunriseRug(c, night) {
  c.save()
  c.translate(-.02,.22)
  c.scale(1,.715)
  const rim = night ? '#efa053' : '#e75a68'
  const ground = night ? '#574ba1' : '#249ba3'
  dot(c,.04,.077,3.24,'#3d203966')
  dot(c,0,0,3.2,rim)
  dot(c,0,0,3.04,'#ffe3ae')
  dot(c,0,0,2.92,ground)
  c.strokeStyle='#ffe7ba'
  c.lineWidth=.024
  c.setLineDash([.086,.05])
  for (const r of [3.13,2.81]) {
    c.beginPath()
    c.arc(0,0,r,0,2*Math.PI)
    c.stroke()
  }
  c.setLineDash([])
  for (let i=0;i<24;i++) {
    c.rotate(Math.PI/12)
    rounded(c,i%2?1.83:1.65,-.073,i%2 ? .55:.9,.146,.073,night?'#9382da':'#68c8bb')
    dot(c,2.67,0,.043,'#ffd39f')
  }
  dot(c,0,0,1.52,night?'#a695e9':'#ffba62')
  dot(c,0,0,1.404,night?'#8776cc':'#ffdb8c')
  c.restore()
}

function tiles(c, gym, lunch) {
  const unit=gym?1.28:1.06
  const colors=gym?['#2c3e5e','#34496e']:lunch?['#f4cea2','#fff1d4']:['#94dcd0','#faf0d3']
  c.fillStyle=gym?'#22304a':lunch?'#b87c5a':'#ad9b8a'
  c.fillRect(-8.5,-4.5,17,9)
  for(let i=-8;i<=8;i++) for(let j=-5;j<=4;j++) {
    c.save()
    c.translate((i-.5)*unit,j*unit)
    rounded(c,.008,.008,unit-.016,unit-.016,.042,colors[(i+j)&1])
    rounded(c,.033,.018,unit-.069,.024,.01,'#ffffff42')
    if (!gym) {
      c.rotate(Math.PI/4)
      rounded(c,-.084,-.084,.168,.168,.028,lunch?'#cc6b4b':'#3d9a97','#fff7d9',.017)
    }
    c.restore()
  }
  if (gym) {
    for(let i=-12;i<=12;i++) for(const side of [-1,1]) {
      rounded(c,i*.4,side*3.15-.031,.044,i%3 ? .076:.151,.014,'#a8d886')
    }
    for (const x of [-4.2,4.2]) {
      c.fillStyle='#446086'
      for(let i=0;i<3;i++) {
        c.beginPath()
        c.moveTo(x-.68,1-i*.41)
        c.lineTo(x,.64-i*.41)
        c.lineTo(x+.68,1-i*.41)
        c.lineTo(x+.68,.81-i*.41)
        c.lineTo(x,.45-i*.41)
        c.lineTo(x-.68,.81-i*.41)
        c.fill()
      }
    }
    // Painted weight-drop rubber pads beneath both starting dumbbells.
    for (const [wx,wz] of [[-3,-1.6],[3,1.2]]) {
      dot(c,wx,wz,.78,'#212e47')
      c.strokeStyle='#ffbd4299'
      c.lineWidth=.055
      c.setLineDash([.16,.11])
      c.beginPath()
      c.arc(wx,wz,.72,0,2*Math.PI)
      c.stroke()
      c.setLineDash([])
    }
  }
}

export function roomFloor(c, room, later, width, height) {
  const rand=noise()
  const home=room==='bedroom', gym=room==='gym'
  c.scale(width/17,height/9)
  c.translate(8.5,4.5)
  if (home) {
    planks(c,rand)
    if(later) {
      c.fillStyle='#24205e82'
      c.fillRect(-8.5,-4.5,17,9)
    }
    // Soft woven runner beside the bed for extra bedroom warmth.
    rounded(c,-5.92,-2.72,1.06,2.10,.18,later?'#443a7a':'#f4c78d',later?'#c9a66b':'#fff2d6',.04)
    sunriseRug(c,later)
  } else tiles(c,gym,later)
  for(let i=0;i<17500;i++){
    c.fillStyle=i%2?'#fff5e21e':'#25264314'
    c.fillRect(rand()*17-8.5,rand()*9-4.5,.024,.024)
  }
  const night=home&&later
  if (night) {
    // Warm honey pools cast on the night planks below the bedside and floor lamps.
    for (const [lx,ly,r] of [[2.1,-3.2,2.4],[-6.2,-2.5,2.9]]) {
      const pool=c.createRadialGradient(lx,ly,0,lx,ly,r)
      pool.addColorStop(0,'#ffb85c66')
      pool.addColorStop(1,'#ffb85c00')
      c.fillStyle=pool
      c.fillRect(lx-r,ly-r,r*2,r*2)
    }
  }
  c.save()
  c.transform(1,0,gym ? .74:later?-.45:.62,1,home?-2.51:gym?-6.7:-1.14,-3.77)
  c.shadowBlur=26
  c.shadowColor=night?'#b1ccff':gym?'#ff864a66':'#ffcd7444'
  for (const x of gym?[0,10.4]:[0]) {
    const sun=blend(c,5.6,night?'#a6dcff82':gym?'#ff965a80':later?'#ffdc8a99':'#ffe8a69a',night?'#92deff14':'#fff0ac1c')
    for (const dx of [0,1.37]) for (const [y,h] of [[0,2.39],[2.56,2.77]]) {
      rounded(c,x+dx,y,1.25,h,.07,sun)
    }
  }
  c.restore()
  vignette(c)
}

export function skyline(c,mode) {
  const night=mode==='night', dusk=mode==='sunset'
  const {width:w,height:h}=c.canvas
  const rand=noise()
  c.fillStyle=blend(c,h,night?'#171852':dusk?'#e85a68':'#42b8ff',night?'#7c76cc':dusk?'#ffd073':'#ffefbf')
  c.fillRect(0,0,w,h)
  const sun=mode==='morning' ? .25:.74
  dot(c,w*sun,h*.3,h*.26,'#fff2ac44')
  dot(c,w*sun,h*.3,h*.17,'#fff2ac')
  if(night) {
    dot(c,w*sun+h*.075,h*.228,h*.146,'#2f3073')
    for(let i=0;i<54;i++) dot(c,rand()*w,rand()*h,rand()*2.1,'#fff5d6')
  } else for(let i=0;i<4;i++) {
    const x=rand()*w,y=h*(.17+rand()*.3)
    rounded(c,x-44,y,99,15,8,'#fff4dc')
    dot(c,x-23,y,12,'#fff4dc')
    dot(c,x,y,19,'#fff4dc')
  }
  for (let i=0;i<14;i++) {
    const x=i*45-16,y=h*(.56+.19*rand())
    c.fillStyle=night?'#21224f':dusk?'#9c4a62':'#7aa6cc'
    c.fillRect(x,y,48,h)
    c.fillRect(x+10,y-13,22,14)
    for(let j=0;j<4;j++) for(let k=0;k<3;k++){
      c.fillStyle=rand()>.58?'#ffe6a0':'#ffffff3c'
      c.fillRect(x+6+k*12,y+j*16+7,6,8)
    }
  }
  if(!dusk) for(let i=0;i<36;i++) dot(c,rand()*w,h*.94+rand()*26,16+rand()*38,night?'#172852':i%2?'#479e88':'#67b477')
}

export function gymSign(c) {
  c.fillStyle='#1b2e4c'
  c.fillRect(0,0,768,240)
  for(let i=0;i<28;i++) {
    c.fillStyle='#274166'
    c.beginPath()
    c.moveTo(130,118)
    c.lineTo(130+720*Math.cos(i*.225),118+720*Math.sin(i*.225))
    c.lineTo(130+720*Math.cos(i*.225+.08),118+720*Math.sin(i*.225+.08))
    c.fill()
  }
  brain(c,133,124,1.02)
  rounded(c,31,86,203,26,10,'#ffdb50','#1a1a33',5)
  rounded(c,33,94,199,7,3,'#e55968')
  type(c,'BRAIN GYM',495,134,101,'#101530',454)
  type(c,'BRAIN GYM',495,126,101,'#fff7d9',454)
  type(c,'ONE   MORE   REP!',490,195,56,'#ddf844',371)
}

export function kitchenSign(c,lunch) {
  c.fillStyle=lunch?'#28303d':'#23434a'
  c.fillRect(0,0,320,396)
  rounded(c,10,10,300,376,14,null,lunch?'#ffcf77':'#c9e2bc',5)
  type(c,lunch?'PIZZA':'TOAST',160,88,78,'#fff6d6',250)
  brain(c,160,204,1.03)
  type(c,lunch?'By the slice':'Rise & dine',160,345,52,'#ffc659',250)
}

export function pizzeriaMenu(c,w,h) {
  c.fillStyle='#242c3b'
  c.fillRect(0,0,w,h)
  rounded(c,10,10,w-20,h-20,10,null,'#ffd278',5)
  type(c,'SPECIALS',w/2,50,38,'#ffdb63',w-44)
  rounded(c,34,60,w-68,4,2,'#ff7a6b')
  type(c,'1. CHEESE SLICE',w/2,92,23,'#fff7e2',w-48)
  type(c,'2. BANANA?',w/2,120,23,'#a3f0c8',w-48)
  type(c,'3. HOT COFFEE',w/2,148,23,'#ffd294',w-48)
  type(c,'5-SEC RULE!',w/2,179,25,'#ff8aa8',w-44)
}

export function tileBacksplash(c,w,h) {
  const rand=noise()
  c.fillStyle='#d2e5dc'
  c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=32) for(let x=y%64 ? -40 : 0;x<w;x+=80) {
    const tint=['#f7fff9','#e8f9f1','#d8f3e8','#fffcf0'][Math.floor(rand()*4)]
    rounded(c,x+2,y+2,76,28,4,tint)
    rounded(c,x+6,y+4,68,4,2,'#ffffff99')
  }
}

export function breakfastMat(c,w,h) {
  // Warm woven straw placemat filling the full opaque canvas + ceramic breakfast plate.
  c.fillStyle='#e5b16f'
  c.fillRect(0,0,w,h)
  c.fillStyle='#f6d9a6'
  for(let y=10;y<h-6;y+=16) c.fillRect(0,y,w,5)
  c.fillStyle='#b87a3d38'
  for(let x=14;x<w-8;x+=28) c.fillRect(x,0,4,h)
  c.strokeStyle='#b87a3d'
  c.lineWidth=8
  c.strokeRect(4,4,w-8,h-8)
  c.setLineDash([10,7])
  rounded(c,14,14,w-28,h-28,6,null,'#fff6dc',3)
  c.setLineDash([])
  c.translate(w/2,h/2)
  dot(c,3,6,90,'#6e3b1f44')
  dot(c,0,0,89,'#e0ba8a')
  dot(c,0,0,86,'#fffbf0')
  dot(c,0,0,78,'#4bb5a3')
  dot(c,0,0,73,'#fffdf5')
  dot(c,0,2,59,'#efe4ce')
  dot(c,0,4,56,'#fff8e6')
}

// Flat, washable picnic mats mark the original serving spots after pickup.
export function placeSetting(c,w,h) {
  c.fillStyle='#fff2d5'
  c.fillRect(0,0,w,h)
  c.fillStyle='#df304372'
  for (let x=0;x<w;x+=64) c.fillRect(x,0,32,h)
  for (let y=0;y<h;y+=64) c.fillRect(0,y,w,32)
  rounded(c,5,5,w-10,h-10,2,null,'#fff8da',5)
  // Cute flatware silhouettes flanking the plate.
  rounded(c,22,74,10,108,5,'#d4dee8','#5a6880',2)
  rounded(c,w-32,74,10,108,5,'#d4dee8','#5a6880',2)
  c.translate(w/2,h/2)
  dot(c,3,7,106,'#761e4054')
  dot(c,0,0,105,'#e2be92')
  dot(c,0,0,101,'#fffcef')
  dot(c,0,0,93,'#297677')
  dot(c,0,0,88,'#fffcef')
  dot(c,0,0,75,'#ebdccc')
  dot(c,0,3,73,'#fff4d9')
}

export function brickwork(c,w,h) {
  const rand=noise()
  c.fillStyle='#ffca9a'
  c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=36) for(let x=y%72 ? -42 : 0;x<w;x+=84) {
    const tint=['#bb4f39','#cc5c40','#c9553f','#d97250'][Math.floor(rand()*4)]
    rounded(c,x+1,y+1,82,34,5,tint)
    rounded(c,x+5,y+2,74,3,1.5,'#ffb07266')
  }
}

export function plyoFront(c,w,h) {
  c.fillStyle='#e2b178'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#bd8249'
  c.lineWidth=10
  c.strokeRect(8,8,w-16,h-16)
  rounded(c,w*.32,h*.14,w*.36,h*.16,14,'#473026')
  type(c,'24"',w/2,h*.74,98,'#25344f',w*.75)
}

export function sleepy(c,night) {
  c.fillStyle=night?'#483c6e':'#78dcd6'
  c.fillRect(0,0,320,396)
  dot(c,160,160,134,'#fff0ad')
  brain(c,161,162,1.19)
  type(c,night?'ZZZ…':'5 MORE MIN',160,355,57,night?'#ffda8f':'#223951',275)
}
