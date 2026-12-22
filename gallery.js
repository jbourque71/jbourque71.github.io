(()=>{
  const gallery=document.querySelector('.gallery'), filters=document.querySelector('.filters')
  const viewer=document.querySelector('#viewer'), stage=viewer.querySelector('.stage'), image=stage.querySelector('img')
  const [zoom,close,prev,next]=viewer.querySelectorAll('button')
  const story=viewer.querySelector('a'), motion=matchMedia('(prefers-reduced-motion:no-preference)')
  const mobile=matchMedia('(max-width:600px)')
  const photos=siteContent.photos.map(({category,ratio,title,trip:link,image,caption},i)=>{
    const trip=siteContent.trips.findIndex(t=>t.id===link)
    const src=image||'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+ratio*1200+'" height="1200"><rect width="100%" height="100%" fill="white"/></svg>')
    const button=document.createElement('button'), thumb=new Image()
    button.dataset.photo=i
    thumb.src=siteContent.photos[i].thumb||src
    thumb.alt=image?title:'Blank preview '+(i+1)+' — '+title
    button.append(thumb)
    button.onclick=()=>{viewer.showModal();display(selection.indexOf(photo),true)}
    const photo={category,ratio,title,trip,src,button,caption,image}
    return photo
  })
  let selection=photos,index=0,scale=1,timer
  function layout(){
    const rows=[], remaining=selection.slice()
    while(remaining.length){
      const n=mobile.matches?(remaining[0].ratio>=1.8||(remaining.length%2===1&&remaining[0].ratio>=1.5)?1:2):remaining.length===5?2:3
      const group=remaining.splice(0,n), row=document.createElement('div')
      row.style.gridTemplateColumns=group.map(p=>p.ratio*2+"fr").join(' ')
      row.append(...group.map(p=>p.button))
      rows.push(row)
    }
    gallery.replaceChildren(...rows)
  }
  for(const name of ['All','Landscape','Street','Travel','Portrait']){
    const filter=document.createElement('button')
    filter.textContent=name
    filter.setAttribute('aria-pressed',name==='All')
    filter.onclick=()=>{
      const old=new Map(selection.map(p=>[p,p.button.getBoundingClientRect()]))
      for(const el of filters.children)el.setAttribute('aria-pressed',el===filter)
      selection=photos.filter(p=>name==='All'||p.category===name)
      layout()
      if(motion.matches)for(const p of selection){
        const a=old.get(p),b=p.button.getBoundingClientRect()
        p.button.animate([a?{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px) scale('+(a.width/b.width)+')'}:{opacity:0},{transform:'none',opacity:1}],{duration:330,easing:'ease-out'})
      }
    }
    filters.append(filter)
  }
  layout()
  mobile.addEventListener('change',layout)
  function wake(){
    viewer.classList.remove('idle')
    clearTimeout(timer)
    timer=setTimeout(()=>viewer.classList.add('idle'),3000)
  }
  function setZoom(value){
    scale=Math.min(4,Math.max(1,value))
    image.style.transform='scale('+scale+')'
    zoom.textContent=scale>1?'−':'＋'
  }
  function transition(back){
    if(!motion.matches)return
    const a=selection[index].button.getBoundingClientRect(),b=image.getBoundingClientRect()
    const start={transform:'translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale('+a.width/b.width+')'}
    return image.animate([start,{transform:'none'}],{duration:300,easing:'ease-in-out',direction:back?'reverse':'normal'})
  }
  function display(i,opening=false){
    index=(i+selection.length)%selection.length
    const p=selection[index]
    image.src=p.src
    image.alt=p.button.firstChild.alt
    image.style.width='min(92vw,'+72*p.ratio+'dvh)'
    image.style.aspectRatio=p.ratio
    viewer.querySelector('.tools span').textContent=(index+1)+' / '+selection.length
    viewer.querySelector('strong').textContent=p.title+(p.image?'':' · Preview')
    viewer.querySelector('.caption div').textContent=p.image?p.caption||'':'Sample settings · FUJIFILM X-S20 · 35mm · ƒ/5.6 · 1/500s · ISO 160'
    story.hidden=p.trip<0
    story.textContent='Read the travel story →'
    setZoom(1)
    wake()
    if(opening)transition(false)
  }
  function dismiss(){
    setZoom(1)
    const animation=transition(true)
    if(animation)animation.onfinish=()=>viewer.close()
    else viewer.close()
  }
  story.onclick=()=>{
    const trip=document.querySelectorAll('.trips details')[selection[index].trip]
    trip.open=true
    viewer.close()
    window.addEventListener('hashchange',()=>trip.scrollIntoView({block:'center'}),{once:true})
  }
  close.onclick=dismiss
  viewer.oncancel=e=>{e.preventDefault();dismiss()}
  prev.onclick=()=>display(index-1)
  next.onclick=()=>display(index+1)
  zoom.onclick=()=>setZoom(scale>1?1:2)
  viewer.onkeydown=e=>{
    wake()
    if(e.key==='ArrowLeft')prev.click()
    if(e.key==='ArrowRight')next.click()
  }
  viewer.onpointermove=viewer.onpointerdown=wake
  stage.onwheel=e=>{e.preventDefault();setZoom(scale-e.deltaY*.004);wake()}
  let start,initial
  const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  stage.ontouchstart=e=>{
    start=e.touches.length===1?e.touches[0]:null
    if(e.touches.length===2)initial=distance(e.touches)/scale
  }
  stage.ontouchmove=e=>{if(e.touches.length===2)setZoom(distance(e.touches)/initial)}
  stage.ontouchend=e=>{
    if(!start||scale>1)return
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
    if(dy>70&&dy>Math.abs(dx))dismiss()
    else if(Math.abs(dx)>50)display(index-Math.sign(dx))
    start=null
  }
  window.addEventListener('hashchange',()=>viewer.close())
})()
