(() => {
const {PI,sin,cos,min,max,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=v=>min(1,max(0,v))
function ease(start,end,t){
  const p=clamp((t-start)/(end-start))
  return p*p*(3-2*p)
}
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const prologue=document.querySelector('#prologue')
const skip=prologue.querySelector('button')
const landscape=document.querySelector('.landscape')
const home=document.querySelector('#home')
const ridge=home.querySelector('#ridge')
const light=home.querySelector('#light')
const dust=home.querySelector('#dust')
const film=prologue.querySelector('canvas')
const ctx=film.getContext('2d')
const stars=dust.getContext('2d')
let density=1, intro=root.classList.contains('opening')
let setup,field,paint,loop=0,previous=-100,fieldTime=0,visible=true
let targetX=0,targetY=0,px=0,py=0
function sizeScreen(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  canvas.width=Math.round(w*density)
  canvas.height=Math.round(h*density)
  canvas.getContext('2d').setTransform(density,0,0,density,0,0)
}
function resize(){
  density=min(2,devicePixelRatio,1980/innerWidth)
  sizeScreen(dust)
  if(intro)sizeScreen(film)
  if(reduced.matches && field)renderRange(1)
}

// Cache soft light once for all the particles.
function sprite(rgb){
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=128
  const c=stamp.getContext('2d')
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [offset,a] of [[0,1],[.06,.79],[.2,.32],[.52,.066],[1,0]])g.addColorStop(offset,'rgba('+rgb+','+a+')')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
  return stamp
}
const red=sprite('252,23,53'),pearl=sprite('222,213,214'),wine=sprite('131,9,33')
function glint(c,stamp,x,y,r,alpha,sy=r){
  c.globalAlpha=clamp(alpha)
  c.drawImage(stamp,x-r,y-sy,2*r,2*sy)
}
const motes=Array.from({length:420},()=>({
  x:Math.random(),y:Math.random(),phase:Math.random()*PI*2,
  radius:.25+Math.random()**5*1.12,velocity:.003+Math.random()*.02
}))
function atmosphere(c,w,h,t,alpha,wide){
  c.save()
  c.globalCompositeOperation='lighter'
  for(const m of motes){
    const x=(m.x+sin(t*.24+m.phase)*.012)*w
    const y=((m.y+1-(t*m.velocity)%1)%1)*h
    let power=alpha*(.49+.39*sin(m.phase+t*.7))*min(1,y*.012,(h-y)*.011)
    if(!wide)power*=ease(.25,.73,m.x)
    if(power<.012)continue
    if(m.radius>1)glint(c,red,x,y,m.radius*6,power*.58)
    c.fillStyle=m.phase<4.4?'#ee435a':'#a9a8ae'
    c.globalAlpha=power*.8
    c.fillRect(x,y,m.radius,m.radius)
  }
  c.restore()
}
function prepareRange(){
  const w=innerWidth<760?1100:min(1770,max(1330,Math.round(innerWidth*1.13)))
  const h=Math.round(w*.548)
  ridge.width=w
  ridge.height=h
  light.width=Math.round(w/5)
  light.height=Math.round(h/5)
  const c=ridge.getContext('2d',{alpha:false})
  const glow=light.getContext('2d',{alpha:false})
  const frame=c.createImageData(w,h)
  setup=buildRidges(w,h,frame.data)
  paint=()=>{
    c.putImageData(frame,0,0)
    glow.drawImage(ridge,0,0,light.width,light.height)
    landscape.classList.add('lit')
  }
}
function renderRange(lift){
  if(!field)return
  px=mix(px,targetX,.085)
  py=mix(py,targetY,.085)
  field(fieldTime,lift,px,py)
  paint()
  const w=dust.width/density,h=dust.height/density
  stars.clearRect(0,0,w,h)
  atmosphere(stars,w,h,fieldTime,lift,w<=760)
}

// Read the actual crest to keep every drawn stroke aligned with the header logo.
const glyphs=[...document.querySelectorAll('#crest polygon')].map((glyph,index)=>{
  const points=Array.from(glyph.points,p=>[p.x-60,p.y-57])
  const path=new Path2D()
  path.moveTo(...points[0])
  for(const p of points.slice(1))path.lineTo(...p)
  path.closePath()
  let length=0
  const sides=points.map((a,i)=>{
    const b=points[(i+1)%points.length]
    const distance=hypot(a[0]-b[0],a[1]-b[1])
    length+=distance
    return {a,b,distance,end:length}
  })
  function tip(progress){
    const d=length*progress
    const side=sides.find(s=>s.end>=d)||sides[sides.length-1]
    const f=1-(side.end-d)/side.distance
    return [mix(side.a[0],side.b[0],f),mix(side.a[1],side.b[1],f)]
  }
  return {index,path,length,tip,anchor:points[0],start:1.67+index*.145}
})
const fragments=[]
function sampleMark(){
  const c=document.createElement('canvas').getContext('2d')
  for(const shape of glyphs){
    for(let j=0;j<2350;j++){
      const x=120*Math.random()-60,y=114*Math.random()-57
      if(c.isPointInPath(shape.path,x,y)){
        fragments.push({x,y,wind:Math.random()-.5,depth:Math.random(),red:shape.index===4||Math.random()<.46})
      }
    }
  }
}

// Five trails spiral in, each landing exactly on the start of a letter.
function streak(shape,t,w,h,scale){
  const {index:i,start,anchor}=shape
  if(t>start+.87)return
  const p=clamp((t+1.26)/(start+1.26))
  const a=anchor[0]*scale,b=anchor[1]*scale
  const alpha=1-ease(start,start+.87,t)
  const cool=i===0||i===2, spread=min(w,h)
  const phase=[-1.67,3.32,-.39,2.28,.97][i]
  function point(u,f){
    const tail=1-u
    const theta=phase-4.4*tail-f*.021*tail
    const r=tail*(.55+.72*tail)*(.99+f*.013)
    return [
      a*u+cos(theta)*w*r+f*tail*2,
      b*u+sin(theta)*h*r*.78+spread*.056*sin(13*u+phase+f*.088)*tail
    ]
  }
  const head=point(p,0)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  const amount=clamp((t-start)/.79)
  const first=max(0,p-.62+amount*.62)
  for(let f=-10;f<=10;f++){
    ctx.beginPath()
    for(let j=0;j<=78;j++)ctx.lineTo(...point(mix(first,p,j/78),f))
    const from=point(first,f)
    const brush=ctx.createLinearGradient(...from,...head)
    brush.addColorStop(0,'rgba(100,5,10,0)')
    brush.addColorStop(.66,cool?'#635967':'#a11035')
    brush.addColorStop(1,cool?'#ece0de':'#fe7786')
    ctx.strokeStyle=brush
    ctx.globalAlpha=alpha*(f===0?.93:.22*(1-Math.abs(f)/13))
    ctx.lineWidth=f===0?1.36:.74
    ctx.stroke()
  }
  for(let j=0;j<92;j++){
    const u=p-.48*j/92
    const [x,y]=point(u,0)
    const scatter=j*spread*.00034
    glint(ctx,cool?pearl:red,x+scatter*cos(j*33+i),y+scatter*sin(j*81+i),3,alpha*(1-j/92)*.82)
  }
  glint(ctx,cool?pearl:red,...head,85,alpha*.53)
  glint(ctx,red,...head,31,alpha*.64)
  glint(ctx,pearl,...head,10,alpha)
  ctx.restore()
}

function drawPiece(piece,t){
  const {index,path,start,length}=piece
  const u=ease(start,start+2.28,t)
  if(u<=0)return
  const ruby=index===4
  ctx.save()
  ctx.globalAlpha=ease(.12,.85,u)*.72
  ctx.fillStyle=ruby?'#480418':'#18161d'
  ctx.fill(path)
  if(t>3.28){
    const lamp=mix(-165,165,ease(3.9,6.6,t))
    const brushed=ctx.createLinearGradient(lamp-95,-23,lamp+95,23)
    const colors=ruby?['#70041d','#c9223d','#fd8a8d','#d22140','#6e0417']:['#85858c','#c1bfc0','#eee9e4','#b6b7be','#54545d']
    ;[0,.39,.5,.6,1].forEach((x,j)=>brushed.addColorStop(x,colors[j]))
    ctx.globalAlpha=ease(3.28+index*.09,4.65,t)
    ctx.fillStyle=brushed
    ctx.fill(path)
  }
  ctx.setLineDash([length,length])
  ctx.lineDashOffset=length*(1-u)
  ctx.lineJoin='round'
  ctx.lineWidth=1.05
  ctx.globalAlpha=.88*(1-ease(3.7,5.6,t))
  ctx.strokeStyle=ruby?'#ff2548':'#e03c50'
  ctx.shadowBlur=12*density
  ctx.shadowColor='#fb1838'
  ctx.stroke(path)
  ctx.shadowBlur=0
  ctx.lineWidth=.43
  ctx.strokeStyle=ruby?'#f38986':'#edcec8'
  ctx.globalAlpha=.92-.65*ease(3.8,5.6,t)
  ctx.stroke(path)
  if(u<1){
    const [x,y]=piece.tip(u)
    const alpha=1-ease(.78,1,u)
    ctx.globalCompositeOperation='lighter'
    glint(ctx,red,x,y,22,alpha)
    glint(ctx,pearl,x,y,5,alpha)
  }
  ctx.restore()
}

function drawPrologue(t){
  const w=film.width/density,h=film.height/density
  const side=min(w,h),middle=h*.461
  const scale=min(w*.341,h*.229)/120*(1.09-.1*ease(0,5.3,t)+.025*ease(5.3,6.7,t))
  const breakUp=ease(6.12,7.98,t)
  ctx.clearRect(0,0,w,h)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  glint(ctx,wine,w*.5,middle,side*.78,(.15+.23*sin(t*.61)**2)*(1-breakUp))
  ctx.restore()
  atmosphere(ctx,w,h,t,.68*(1-breakUp),true)
  ctx.save()
  ctx.translate(w*.5,middle)
  if(t<3.23)for(const glyph of glyphs)streak(glyph,t,w,h,scale)
  ctx.save()
  ctx.scale(scale,scale)
  const boundary=-64+162*ease(6.12,7.57,t)
  if(breakUp<1){
    ctx.save()
    ctx.beginPath()
    ctx.rect(-65,boundary,130,150)
    ctx.clip()
    for(const glyph of glyphs)drawPiece(glyph,t)
    ctx.restore()
    if(breakUp>0){
      ctx.globalCompositeOperation='lighter'
      for(const p of fragments){
        const d=clamp((boundary-p.y)/(34+p.depth*76))
        if(d<=0||d>=1)continue
        const x=p.x*(1+d*d*3)+p.wind*d*(110+380*d)
        const y=p.y+sin(d*4+p.wind*8)*d*42+d*(p.depth-.48)*144
        ctx.globalAlpha=(1-d)*.95
        ctx.fillStyle=p.red?'#da2547':'#ccc2bc'
        ctx.fillRect(x,y,.59+p.depth,.42+p.depth*.54)
      }
    }
  }
  ctx.restore()
  if(t>3.75 && t<6.84){
    const a=ease(3.75,4.91,t)*(1-ease(5.92,6.84,t))
    const title='MUHAMMAD UMAR ALI KHAN'
    const fs=min(16,w*.031)
    ctx.font='400 '+fs+'px DM, monospace'
    const pitch=fs*(1.14-.18*ease(3.74,5.82,t))
    ctx.textAlign='center'
    ctx.fillStyle='#c5c2c5'
    for(let i=0;i<title.length;i++){
      const reveal=ease(3.75+.028*i,4.53+.028*i,t)
      ctx.globalAlpha=a*reveal
      ctx.fillText(title[i],(i-(title.length-1)/2)*pitch,59*scale+side*.056+14*(1-reveal))
    }
  }
  if(t>5.95){
    const speed=ease(5.95,7.46,t)
    const y=scale*boundary
    const alpha=ease(5.95,6.53,t)*(1-ease(6.75,7.84,t))
    ctx.globalCompositeOperation='lighter'
    glint(ctx,red,0,y,side*.72,alpha*.6,side*.10)
    glint(ctx,red,0,y,(w*.18+speed*w),alpha*.92,3)
    glint(ctx,pearl,0,y,side*.23,alpha*.84,1.1)
    glint(ctx,red,0,y,side*.35,alpha*.7)
  }
  ctx.restore()
}

// Retain a single readable heading while animating its individual letters.
for(const heading of document.querySelectorAll('h1,.section h2')){
  heading.setAttribute('aria-label',heading.textContent)
  const rows=heading.children.length?[...heading.children]:[heading]
  for(const line of rows){
    const label=line.textContent
    const copy=document.createElement('span')
    copy.setAttribute('aria-hidden','true')
    copy.className='letters'
    Array.from(label).forEach((ch,index)=>{
      if(ch===' '){copy.append(' ');return}
      const letter=document.createElement('i')
      letter.textContent=ch
      letter.style.setProperty('--i',index)
      copy.appendChild(letter)
    })
    line.replaceChildren(copy)
  }
}

const start=performance.now()
function finish(){
  if(!intro)return
  intro=false
  landscape.style.removeProperty('opacity')
  root.classList.remove('opening')
  root.classList.add('arrived')
  document.dispatchEvent(new Event('portfolio:ready'))
  if(document.activeElement===skip)document.querySelector('header .mark').focus({preventScroll:true})
  setTimeout(()=>{prologue.remove();film.width=film.height=0;fragments.length=0},600)
}
function frame(now){
  loop=0
  if(document.hidden||(!visible&&!intro))return
  const elapsed=(now-start)/1000
  if(intro){
    if(elapsed>=8.55)finish()
    else drawPrologue(elapsed)
  }
  // Build the mesh in small steps, including on less powerful devices.
  if(!field){
    if(!setup)prepareRange()
    const deadline=performance.now()+(intro?3:6)
    do{
      const step=setup.next()
      if(step.done){field=step.value;setup=null;break}
    }while(performance.now()<deadline)
  }
  if(!intro||elapsed>6.68){
    const lift=intro?ease(6.68,8.55,elapsed):1
    if(now-previous>=31||!field||reduced.matches){
      fieldTime+=min(.08,(now-previous)/1000)
      previous=now
      renderRange(lift)
      if(intro)landscape.style.opacity=ease(6.68,7.7,elapsed)
    }
  }
  if(!reduced.matches||!field)loop=requestAnimationFrame(frame)
}
function resume(){
  if(!loop&&!document.hidden&&(intro||visible))loop=requestAnimationFrame(frame)
}
if(intro){
  sampleMark()
  skip.addEventListener('click',finish)
  document.addEventListener('keydown',event=>{if(event.key==='Escape')finish()})
  window.addEventListener('hashchange',finish,{once:true})
}else prologue.remove()
home.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||reduced.matches||intro)return
  const bounds=home.getBoundingClientRect()
  targetX=2*event.clientX/bounds.width-1
  targetY=2*(event.clientY-bounds.top)/bounds.height-1
})
home.addEventListener('pointerleave',()=>{targetX=targetY=0})
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible)resume()
}).observe(home)
reduced.addEventListener('change',()=>{
  if(reduced.matches)finish()
  resume()
})
document.addEventListener('visibilitychange',resume)
window.addEventListener('resize',resize,{passive:true})
resize()
resume()
})()
