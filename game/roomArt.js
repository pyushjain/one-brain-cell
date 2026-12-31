import { blend, brain, dot, noise, planks, rounded, type, vignette } from './artwork.js'

function sunriseRug(c, night) {
  c.save()
  c.translate(-.02,.22)
  c.scale(1,.715)
  const rim = night ? '#efa053' : '#e75a68'
  const ground = night ? '#574ba1' : '#249ba3'
  dot(c,.04,.077,3.21,'#3d203966')
  dot(c,0,0,3.2,rim)
  dot(c,0,0,3.04,'#ffe3ae')
  dot(c,0,0,2.92,ground)
  c.strokeStyle='#ffe7ba'
  c.lineWidth=.023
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
  const colors=gym?['#324565','#384e70']:lunch?['#f5d7b1','#fff0cf']:['#9ddbd0','#f9edcf']
  c.fillStyle=gym?'#273750':'#bb9984'
  c.fillRect(-8.5,-4.5,17,9)
  for(let i=-8;i<=8;i++) for(let j=-5;j<=4;j++) {
    c.save()
    c.translate((i-.5)*unit,j*unit)
    rounded(c,.006,.006,unit-.012,unit-.012,.037,colors[(i+j)&1])
    rounded(c,.033,.018,unit-.069,.021,.008,'#ffffff3a')
    if (!gym) {
      c.rotate(Math.PI/4)
      rounded(c,-.083,-.083,.166,.166,.028,lunch?'#d18d69':'#419b99','#fff7d9',.016)
    }
    c.restore()
  }
  if (gym) {
    for(let i=-12;i<=12;i++) for(const side of [-1,1]) {
      rounded(c,i*.4,side*3.15-.031,.044,i%3 ? .076:.151,.014,'#a0c88a')
    }
    for (const x of [-4.2,4.2]) {
      c.fillStyle='#446081'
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
      c.fillStyle='#2c286c78'
      c.fillRect(-8.5,-4.5,17,9)
    }
    sunriseRug(c,later)
  } else tiles(c,gym,later)
  for(let i=0;i<17500;i++){
    c.fillStyle=i%2?'#fff5e21c':'#25264312'
    c.fillRect(rand()*17-8.5,rand()*9-4.5,.022,.022)
  }
  const night=home&&later
  c.save()
  c.transform(1,0,gym ? .69:later?-.72:.6,1,home?-2.51:gym?-6.6:-1.14,-3.77)
  c.shadowBlur=24
  c.shadowColor=night?'#b1ccff':'#ffcd7444'
  for (const x of gym?[0,10.4]:[0]) {
    const sun=blend(c,5.6,night?'#a6dcff79':gym?'#ff865a66':'#ffe6a092',night?'#92deff14':'#fff0ac1c')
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
  c.fillStyle=blend(c,h,night?'#1a1b55':dusk?'#f46869':'#45b9fc',night?'#857dd2':dusk?'#ffcb70':'#ffedbf')
  c.fillRect(0,0,w,h)
  const sun=mode==='morning' ? .25:.74
  dot(c,w*sun,h*.3,h*.243,'#fff2ac38')
  dot(c,w*sun,h*.3,h*.17,'#fff2ac')
  if(night) {
    dot(c,w*sun+h*.075,h*.228,h*.146,'#333479')
    for(let i=0;i<48;i++) dot(c,rand()*w,rand()*h,rand()*1.8,'#fff3d1')
  } else for(let i=0;i<4;i++) {
    const x=rand()*w,y=h*(.17+rand()*.3)
    rounded(c,x-44,y,99,15,8,'#fff4dc')
    dot(c,x-23,y,12,'#fff4dc')
    dot(c,x,y,19,'#fff4dc')
  }
  for (let i=0;i<14;i++) {
    const x=i*45-16,y=h*(.56+.19*rand())
    c.fillStyle=night?'#242553':dusk?'#b45867':'#7da9ce'
    c.fillRect(x,y,48,h)
    c.fillRect(x+10,y-13,22,14)
    for(let j=0;j<4;j++) for(let k=0;k<3;k++){
      c.fillStyle=rand()>.6?'#ffe6a0':'#ffffff38'
      c.fillRect(x+6+k*12,y+j*16+7,6,8)
    }
  }
  if(!dusk) for(let i=0;i<36;i++) dot(c,rand()*w,h*.94+rand()*26,16+rand()*38,night?'#172852':i%2?'#479e88':'#67b477')
}

export function gymSign(c) {
  c.fillStyle='#203654'
  c.fillRect(0,0,768,240)
  for(let i=0;i<28;i++) {
    c.fillStyle='#2b4463'
    c.beginPath()
    c.moveTo(130,118)
    c.lineTo(130+720*Math.cos(i*.225),118+720*Math.sin(i*.225))
    c.lineTo(130+720*Math.cos(i*.225+.08),118+720*Math.sin(i*.225+.08))
    c.fill()
  }
  brain(c,133,124,1.01)
  rounded(c,31,86,203,26,10,'#ffdb50','#1a1a33',5)
  rounded(c,33,94,199,7,3,'#e55968')
  type(c,'BRAIN GYM',495,134,101,'#131937',454)
  type(c,'BRAIN GYM',495,126,101,'#fff7d9',454)
  type(c,'ONE   MORE   REP!',490,195,56,'#ddf844',371)
}

export function kitchenSign(c,lunch) {
  c.fillStyle='#23434a'
  c.fillRect(0,0,320,396)
  rounded(c,10,10,300,376,14,null,'#c9e2bc',5)
  type(c,lunch?'PIZZA':'TOAST',160,88,78,'#fff6d6',250)
  brain(c,160,204,1.03)
  type(c,lunch?'By the slice':'Rise & dine',160,345,52,'#ffc659',250)
}

// Flat, washable picnic mats mark the original serving spots after pickup.
export function placeSetting(c,w,h) {
  c.fillStyle='#fff2d5'
  c.fillRect(0,0,w,h)
  c.fillStyle='#df30436b'
  for (let x=0;x<w;x+=64) c.fillRect(x,0,32,h)
  for (let y=0;y<h;y+=64) c.fillRect(0,y,w,32)
  rounded(c,5,5,w-10,h-10,2,null,'#fff8da',5)
  c.translate(w/2,h/2)
  dot(c,3,7,109,'#761e4054')
  dot(c,0,0,108,'#e2be92')
  dot(c,0,0,104,'#fffcef')
  dot(c,0,0,96,'#297677')
  dot(c,0,0,91,'#fffcef')
  dot(c,0,0,78,'#ebdccc')
  dot(c,0,3,76,'#fff4d9')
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

export function sleepy(c,night) {
  c.fillStyle=night?'#504376':'#80ddd7'
  c.fillRect(0,0,320,396)
  dot(c,160,160,134,'#fff0ad')
  brain(c,161,162,1.19)
  type(c,night?'ZZZ…':'5 MORE MIN',160,355,57,night?'#ffda8f':'#223951',275)
}
