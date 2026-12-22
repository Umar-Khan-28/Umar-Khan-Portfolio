// Generate the depth layers progressively, leaving time for the opening animation.
function* buildRidges(width,height,pixels){
  const {sin,cos,abs,min,max,exp,floor}=Math
  let seed=84254
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const lattice=Float32Array.from({length:65536},()=>random()-.5)
  const smooth=x=>x*x*(3-2*x)
  function noise(a,b){
    const i=floor(a),j=floor(b)
    const ix=(i&255)+((j&255)<<8)
    const x=smooth(a-i),y=smooth(b-j)
    return ((1-x)*lattice[ix]+x*lattice[(ix+1)&65535])*(1-y)+((1-x)*lattice[(ix+256)&65535]+x*lattice[(ix+257)&65535])*y
  }
  const clamp=x=>max(0,min(1,x))
  const fade=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
  const heat=new Float32Array(width*height)
  const out=new Uint32Array(pixels.buffer)
  const hues=new Uint32Array(4096)
  for(let i=0;i<hues.length;i++){
    const v=i/255
    const r=3+floor(252*(1-exp(-1.72*v))),g=3+floor(235*(1-exp(-.126*v-.044*v*v))),b=4+floor(227*(1-exp(-.24*v-.022*v*v)))
    hues[i]=0xff000000|(b<<16)|(g<<8)|r
  }
  // Sample the folded terrain along successive contour lines.
  const factor=width/1440
  const rows=Math.round(176*factor),cols=Math.round(1050*factor)
  const samples=new Float32Array(rows*cols*6)
  let count=0
  function range(x,z){
    const a=x+(z-.32)*.065+.018*cos(18*x+9*z)
    let peak=max(0,
      .437-1.74*abs(a-.757+(z-.32)*.12)-.64*abs(z-.32),
      .20-1.48*abs(a-.88)-.72*abs(z-.09),
      .272-1.49*abs(a-.63)-.70*abs(z-.12),
      .31-1.75*abs(a-1.0)-.72*abs(z-.45),
      .134-1.11*abs(a-.54)-.56*abs(z-.2))
    const u=x+.021*noise(23*x,7*z)
    const h=.075*noise(20*u,7*z)+.070*noise(40*u,11*z)+.029*noise(66*u,25*z)+.018*noise(130*x,55*z)+.009*noise(260*x,79*z)+.006*noise(390*x,125*z)
    peak=max(0,peak+h*.62)
    const fore=.094+.093*sin(x*16-9*z-4)+.05*cos(7*z-x*10)+.025*cos(27*x+9*z)+h*.18
    const h2=max(0,fore)*fade(.15,.54,z)
    return max(h2,peak)+.029*sin(15*x+z*5)+.042*cos(z*13+x*5)+.04*sin(z*10+x*15)
  }
  for(let j=0;j<rows;j++){
    if(j%4===0)yield
    const z=j/rows
    for(let i=0;i<cols;i++){
      const x=(i/cols)*.839+.209+.007*sin(14*z+9*i/cols)
      const h=range(x,z), slope=(range(x-.001,z)-h)*1000
      const y=.611+.22*z+.41*z*z-h
      let bright=.078+.91*clamp(.34+slope*.27)+.075*sin(27*z+33*x)
      bright*=fade(.25,.68,x)*fade(1,.78,y)*(.24+.80*fade(0,.32,z))
      const k=count++*6
      samples[k]=x*width+random()*.23
      samples[k+1]=y*height+(random()-.5)**7*90
      samples[k+2]=(.53+1.35*random()**2.3+12*random()**124)*bright*330*(j%9===0?2.52:.78)
      samples[k+3]=x*18+z*6
      samples[k+4]=z*19-x*6
      samples[k+5]=z
    }
  }
  const N=8192
  const table=Float32Array.from({length:N},(_,i)=>sin(i*Math.PI*2/N))
  const wave=a=>table[(a*(N/(2*Math.PI))) & (N-1)]
  const ash=Float32Array.from({length:6*Math.round(21000*factor*factor)},random)
  for(let i=0;i<ash.length;i+=6){
    if(i%7200===0)yield
    const z=ash[i+1]*.62,x=.37+ash[i]*.7
    ash[i]=x*width
    ash[i+1]=(.611+.22*z+.41*z*z-range(x,z))*height
    ash[i+2]=ash[i+2]**2*height*.128
    ash[i+3]*=6.28
    ash[i+4]=ash[i+4]**4*1400*fade(.38,.67,x)
  }

  // Distribute each point over adjacent pixels to avoid shimmering as the field moves.
  function scatter(x,y,a){
    if(y<=0||x<=0||x>=width-1||y>=height-1)return
    const ix=x|0,iy=y|0,idx=iy*width+ix
    const dx=x-ix,dy=y-iy
    heat[idx]+=a*(1-dx)*(1-dy)
    heat[idx+1]+=a*dx*(1-dy)
    heat[idx+width]+=a*(1-dx)*dy
    heat[idx+width+1]+=a*dx*dy
  }
  return function draw(time,progress,rx,ry){
    heat.fill(0)
    const t=time*.5,origin=.55*height
    for(let k=0;k<count*6;k+=6){
      const x=samples[k]+width*(.007*wave(t+samples[k+4]*.4)+rx*(samples[k+5]-.45)*.066)
      let y=samples[k+1]+height*(.019*wave(1.6+t*1.1+samples[k+3])+.016*wave(samples[k+4]-t)+ry*(samples[k+5]-.45)*.1)
      let level=1
      if(progress<1){
        const build=clamp(progress*1.36-abs(x/width-.55)*.38-samples[k+5]*.13)
        const lift=smooth(build)
        y=origin+(y-origin)*lift+height*.08*wave(x*.013+t*4+samples[k+5]*3)*lift*(1-lift)
        level=.014+lift*.986
      }
      let v=wave(2.4*t-1.75*samples[k+3]-.7*samples[k+4])
      v=v*v;v=v*v;v=v*v;v=v*v
      scatter(x,y,level*samples[k+2]*(.69+.26*wave(3*t-.8*samples[k+3]-samples[k+4])+2.5*v))
    }
    const breeze=fade(.48,.9,progress)
    for(let k=0;k<ash.length;k+=6){
      const v=(ash[k+5]+time*.09)%1
      const x=ash[k]+wave(ash[k+3]+t+v*4)*9+v*v*27
      const y=ash[k+1]-v*ash[k+2]+wave(t+ash[k+3])*height*.03
      scatter(x,y,ash[k+4]*breeze*v*(1-v))
    }
    for(let i=0;i<heat.length;i++)out[i]=hues[min(4095,heat[i]|0)]
  }
}
