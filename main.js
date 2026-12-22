(() => {
  const projects={
    techfest:{
      name:'TechFest',
      description:'A university festival platform for event registration, team judging, published rankings and appeals.',
      views:['Desktop','Mobile'],
      links:[['Live site','https://techfest-p02.vercel.app/'],['Source code','https://github.com/Umar-Khan-28/WebTask28']]
    },
    bharosa:{
      name:'Bharosa',
      description:'An Android app where customers request local services and providers accept and manage tasks.',
      views:['Home','Categories','Services','Sign in']
    },
    pines:{
      name:'The Pines',
      description:'One reservation system for hotel rooms, camping pods and restaurant tables, with separate views for guests, staff and managers.',
      views:['Home','Rooms','Dining','Camping']
    }
  };
  const keys=Object.keys(projects);
  const nav=document.querySelector('#nav'), menu=document.querySelector('#menu');
  const items=[...nav.querySelectorAll('a')],parts=items.map(a=>document.querySelector(a.hash));
  const header=document.querySelector('header');
  function toggle(open){
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
    nav.classList.toggle('show',open);
  }
  menu.onclick=()=>toggle(!nav.classList.contains('show'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('show')){toggle(false);menu.focus()}
  });
  header.addEventListener('focusout',e=>{ if(!header.contains(e.relatedTarget))toggle(false) });
  function update(){
    header.classList.toggle('stuck',scrollY>16);
    let active=parts.findLastIndex(e=>e.getBoundingClientRect().top<innerHeight*.34);
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-4){
      const atSkills=location.hash==='#skills' && parts[2].getBoundingClientRect().top>=header.offsetHeight-3;
      active=atSkills?2:parts.length-1;
    }
    items.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  window.addEventListener('hashchange',update);
  update();

  // Each technology belongs to projects that actually use it.
  const tools=[
    ['React','tp','<circle cx="12" cy="12" r="1.75" fill="currentColor"/>'+[0,60,120].map(r=>'<ellipse cx="12" cy="12" rx="11" ry="4.1" transform="rotate('+r+' 12 12)"/>').join('')],
    ['JavaScript','tp','<rect x="2" y="2" width="20" height="20" rx="2"/><path d="M11 10.5v6a2.2 2.2 0 0 1-4.2.9m11.4-5.9c-2.1-2.6-5.8.3-2.9 2.1l2.2 1.2c3.1 1.9-.6 5.8-3.6 2.5"/>'],
    ['CSS','tp','<path d="m3 2 1.7 18 7.3 2 7.3-2L21 2zM7.5 7h9L16 11H9l-.7 4.7 3.8 1.3 3.4-1 .5-5"/>'],
    ['Node.js','tp','<path d="m12 1 9.5 5.5v11L12 23l-9.5-5.5v-11zM8 16V8l8 8V8"/>'],
    ['Express','tp','<path d="M10 15c-1 3.8-9 3.8-9-3.1 0-7.2 9.4-7.2 9.4 0H1M13.5 6.8 22 17.4M22 6.8l-8.5 10.6"/>'],
    ['MongoDB','tp','<path d="M12 1.2C1 13.2 9 18.4 12 20c4-2 10-7 0-18.8zM12 9v14"/>'],
    ['Flutter','b','<path d="M15 2h5L7 15l-2.5-2.5zM15 11h5l-5.5 5.5L20 22h-5l-5.5-5.5z" fill="currentColor" stroke-width=".6"/>'],
    ['Dart','b','<path d="m1.7 8.8 5.6 13.5H19l3.3-3.4L22 8.1 15.5 2H8.2zM8.2 2.3v13.4l6.4 6.6M2 9h10l10.2 10.1"/>'],
    ['Firebase','b','<path d="m3 18 3-16 4 7 2-4 2.4 4.6L19 5l2 13-9 5zM3 18l11.4-8.4M10 9l-7 9"/>'],
    ['Firestore','b','<path d="m3 6 9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4M12 15v5"/>'],
    ['GitHub','t','<use href="#git"/>'],
    ['Vercel','t','<path d="M12 3 23 21H1z" fill="currentColor" stroke="none"/>']
  ];
  const stack=document.querySelector('.stack'),filters=[...document.querySelectorAll('[data-stack]')];
  function renderStack(id){
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.stack===id)));
    stack.innerHTML=tools.filter(([,membership])=>id==='all'||membership.includes(id[0])).map(([name,,icon],i)=>
      '<li style="--d:'+i*24+'ms"><svg aria-hidden="true" viewBox="0 0 24 24">'+icon+'</svg>'+name+'</li>'
    ).join('');
    update();
  }
  filters.forEach(b=>b.onclick=()=>renderStack(b.dataset.stack));
  renderStack('all');

  const dialog=document.querySelector('dialog');
  const closeBtn=dialog.querySelector('#close');
  const views=dialog.querySelector('.views'),screen=dialog.querySelector('#detail');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  function revealSections(){
    if(!('IntersectionObserver' in window)||reduced.matches)return;
    const entries=document.querySelectorAll('.section>h2,.skill-heading,.project,.stack,.studies article');
    const observe=new IntersectionObserver((changes,observer)=>{
      for(const change of changes){
        if(!change.isIntersecting)continue;
        change.target.classList.replace('awaiting','revealed');
        observer.unobserve(change.target);
      }
    },{rootMargin:'0px 0px 24px'});
    entries.forEach(item=>{
      item.classList.add('awaiting');
      observe.observe(item);
    });
  }
  if(document.documentElement.classList.contains('opening')){
    document.addEventListener('portfolio:ready',revealSections,{once:true});
  }else revealSections();

  let current,screenIndex;
  function showScreen(i){
    const name=projects[current].name;
    const oldVideo=screen.querySelector('video');
    if(oldVideo)oldVideo.pause();
    const isMobile=current==='bharosa'||(current==='techfest'&&i===1);
    screen.className=current+(isMobile?' phone':'');
    screenIndex=i;
    if(current==='pines'){
      if(!screen.querySelector('.resort')){
        screen.innerHTML='<img class="resort" alt="" src="media/pines-site.webp">';
      }
      const img=screen.querySelector('img');
      img.alt=['The Pines resort landing page','Hotel room bookings','The Timber Grill restaurant reservations','Camping pod bookings'][i];
      img.style.transform='translateY(-'+(i*1330/6038*100)+'%)';
    }else if(current==='techfest'&&!isMobile){
      screen.innerHTML='<video controls muted playsinline preload="metadata" aria-label="TechFest homepage animation" poster="media/techfest-home.webp" src="media/techfest.mp4"></video>';
      const video=screen.querySelector('video');
      if(!reduced.matches)video.play().catch(()=>{});
    }else{
      const src=current==='techfest'?'techfest-mobile':'bharosa-'+['home','categories','services','login'][i];
      screen.innerHTML='<div class="device"><img src="media/'+src+(current==='techfest'?'.png':'.webp')+'" alt="'+name+' '+projects[current].views[i]+' screen"></div>';
    }
    [...views.children].forEach((b,index)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function showProject(id){
    const changing=dialog.open;
    current=id;
    const project=projects[id];
    dialog.dataset.project=id;
    dialog.querySelector('h2').textContent=project.name;
    dialog.querySelector('p').textContent=project.description;
    dialog.querySelector('.project-links').innerHTML=(project.links||[]).map(([title,url])=>
      '<a target="_blank" rel="noopener" href="'+url+'">'+title+'</a>').join('');
    views.replaceChildren();
    project.views.forEach((view,i)=>{
      const b=document.createElement('button');b.textContent=view;
      b.onclick=()=>{if(screenIndex!==i)showScreen(i)};
      views.appendChild(b);
    });
    showScreen(0);
    if(!dialog.open)dialog.showModal();
    if(changing&&!reduced.matches){
      for(const item of [screen,dialog.querySelector('h2'),dialog.querySelector('.info')]){
        item.animate([{opacity:.12,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
         {duration:390,easing:'cubic-bezier(.2,.74,.24,1)'});
      }
    }
    dialog.scrollTop=0;
    closeBtn.focus({preventScroll:true});
  }
  document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>showProject(b.dataset.id));
  dialog.querySelector('#next').onclick=()=>showProject(keys[(keys.indexOf(current)+1)%keys.length]);
  function dismiss(){
    if(!dialog.open||dialog.classList.contains('leaving'))return;
    if(reduced.matches){dialog.close();return}
    dialog.classList.add('leaving');
    setTimeout(()=>{dialog.close();dialog.classList.remove('leaving')},210);
  }
  closeBtn.onclick=dismiss;
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  dialog.addEventListener('close',()=>{screen.replaceChildren()});
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dismiss();
  });
  dialog.addEventListener('keydown',e=>{
    if(e.target.tagName==='VIDEO')return;
    const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(delta){
      e.preventDefault();const n=views.children.length;
      showScreen((screenIndex+delta+n)%n);
      views.children[screenIndex].focus({preventScroll:true});
    }
  });
})();
