(function render(data){
  const find=s=>document.querySelector(s)
  function add(parent,tag,text='',cls=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.append(el)
    return el
  }
  find('#life p').textContent=data.bio
  const blank='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1450" height="1000"><rect width="100%" height="100%" fill="white"/></svg>')
  function projectImage(post){
    return document.documentElement.classList.contains('night')&&post.darkImage?post.darkImage:post.image||blank
  }
  const routes=new Map()
  const journal=add(find('#life'),'div','','journal')
  if(data.journal.length)add(journal,'h2','Journal')
  for(const key of ['journal','trips','professional','personal']){
    const parent=key==='journal'?journal:find(key==='trips'?'.trips':'#'+key)
    const compact=key==='trips'||key==='journal'
    if(!compact&&!data[key].length){
      add(parent,'h2','Projects')
      add(parent,'p','No projects yet.')
    }
    for(const post of data[key])renderStory(parent,key,post,compact)
  }
  function renderStory(parent,key,post,compact){
      const trip=key==='trips'
      const item=add(parent,trip?'article':'details','','project')
      const summary=add(item,trip?'a':'summary')
      if(trip)summary.href='#travel/'+encodeURIComponent(post.id)
      if(post.image||key!=='journal'){
        const photo=add(summary,compact?'span':'button','',compact?'trip-photo':'project-photo'+(post.sample?'':' website'))
        if(!compact){
          photo.type='button'
          photo.ariaLabel='Enlarge image for '+post.title
          const thumb=add(photo,'img')
          thumb.src=post.thumb||post.image||blank
          photo.onclick=e=>{
            e.preventDefault()
            e.stopPropagation()
            openImage(thumb,projectImage(post),post.title)
          }
        }else{
          const chosen=trip&&post.days?.find(day=>day.id===post.previewDay&&day.image)
          const preview=chosen||(post.image?post:!post.flagGrid&&post.days?.find(day=>day.image))
          const index=chosen||key==='days'?post.previewIndex:preview?.previewIndex
          const flag=post.flag||post.days?.[0]?.flag
          if(trip&&post.flagGrid&&!preview){
            photo.classList.add('flag-grid')
            const flags=[...new Set(post.days.map(day=>day.flag).filter(Boolean))]
            flags.splice(3,0,null)
            for(const src of flags){
              if(!src){add(photo,'span','🇻🇦');continue}
              const icon=add(photo,'img')
              icon.alt=''
              icon.src=src
            }
          }else if(!preview&&flag){
            photo.classList.add('country-flag')
            const img=add(photo,'img')
            img.alt=''
            img.src=flag
          }
          if(preview){
            const img=add(photo,'img')
            img.alt=''
            img.src=(index>0&&(preview.extraThumbs?.[index-1]||preview.extras?.[index-1]))||preview.thumb||preview.image
          }
        }
      }
      const text=compact?add(summary,'span'):summary
      if(key==='days'&&post.endDate&&post.endDate>post.date){
        const dates=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'})
        add(text,'small',dates.formatRange(new Date(post.date+'T12:00:00'),new Date(post.endDate+'T12:00:00')))
      }else if(post.date)add(text,'small',key==='days'
        ? new Date(post.date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})
        : post.date)
      add(text,'span',post.title,'project-title')
      add(text,'span',post.summary,compact?'trip-preview':'project-description')
      add(summary,'span',compact?'':'Details','project-toggle')
      if(trip){
        const panel=add(find('#travel'),'div','','trip-detail')
        routes.set(summary.hash.slice(1),panel)
        add(panel,'a','← All trips','all-trips').href='#travel'
        add(panel,'h1',post.title)
        if(post.body||post.summary)add(panel,'p',post.body||post.summary)
        if(post.image){
          const cover=add(panel,'img','','trip-cover')
          cover.loading='lazy'
          cover.src=post.image
          cover.alt=post.title
        }
        const days=add(panel,'div','','trips days')
        if(!post.days?.length)add(days,'p','Day-by-day notes coming soon.')
        else for(const day of post.days)renderStory(days,'days',day,true)
        return
      }
      const body=add(item,'div','','project-body')
      if(key==='days'&&post.image){
        const images=[post.image,...(post.extras||[])]
        const grid=add(body,'div','','day-gallery')
        grid.style.setProperty('--count',Math.min(4,images.length))
        images.forEach((url,i)=>{
          const button=add(grid,'button')
          button.type='button'
          const img=add(button,'img')
          img.loading='lazy'
          img.alt=post.title+' · Photo '+(i+1)
          img.src=(i?post.extraThumbs?.[i-1]:post.thumb)||url
          button.onclick=()=>openImage(img,url,img.alt)
        })
      }else if(post.image){
        const large=add(body,'img')
        large.src=post.image
        if(!compact){
          large.alt=post.title
          large.tabIndex=0
          large.role='button'
          large.onclick=()=>openImage(large,projectImage(post),post.title)
          large.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();large.click()}}
        }
      }
      if(post.darkImage){
        for(const image of item.querySelectorAll('img')){
          const stack=document.createElement('span')
          stack.className='project-shots'
          image.replaceWith(stack)
          stack.append(image)
          const night=add(stack,'img')
          night.alt=''
          night.src=post.darkImage
        }
      }
      add(body,'p',post.body)
      if(post.tags)add(body,'small',post.tags)
  }
  function travelMap(){
    const map=add(find('#travel'),'div','','travel-map')
    find('#travel>.trips').before(map)
    const chart=add(map,'div','','world')
    const ns='http://www.w3.org/2000/svg'
    function svg(parent,tag,attrs){
      const node=document.createElementNS(ns,tag)
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
      parent.append(node)
      return node
    }
    const canvas=svg(chart,'svg',{viewBox:'0 0 1000 400','aria-hidden':true})
    const tools=add(map,'div','','atlas-tools')
    map.prepend(tools)
    const tip=add(chart,'span','','atlas-tip')
    tip.hidden=true
    const result=add(map,'div','','atlas-result')
    result.setAttribute('aria-live','polite')
    const countries={
      USA:[-100,39,'trips0'],TWN:[121,24,'trips1'],GBR:[-3,55,'trips2'],
      PRT:[-8,39],ESP:[-4,40],FXX:[2,47,'trips3'],CHE:[8,47,'trips3'],ITA:[12,43],
      HRV:[16,45],BEL:[4.5,50.6],NLD:[5.5,52.5],VAT:[12.45,41.9]
    }
    const europe=data.trips.find(t=>t.id==='aa1c7704-ca67-4f2e-a010-330c4d4086da')
    const buttons=['World','Europe','U.S. states','Asia-Pacific'].map((label,i)=>{
      const b=add(tools,'button',label)
      b.onclick=()=>draw(i)
      return b
    })
    const key=add(map,'div','','map-key')
    add(key,'span','Visited','visited')
    const manual=new Set(data.visitedPlaces||[])
    let saveVisits
    map.enableVisitEditing=changed=>{
      saveVisits=changed
      const hint=add(map,'small','Select a country or state to mark it visited. Select it again to undo.')
      hint.style.display='block'
      hint.style.textAlign='center'
      tools.after(hint)
      draw(0)
    }
    function draw(mode){
      const us=mode===2,close=mode===1
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)))
      tip.hidden=true
      result.replaceChildren()
      canvas.replaceChildren()
      canvas.setAttribute('viewBox',us?'-20 -20 890 585':close?'465 65 100 75':mode===3?'655 65 350 310':'0 0 1000 400')
      const land=svg(canvas,'g',{class:'land'})
      const pins=svg(canvas,'g',{})
      let selected
      const places=us?window.stateLand:{...window.travelLand,VAT:{name:'Vatican City',d:''}}
      for(const [code,{name,d}] of Object.entries(places)){
        const path=svg(land,'path',{d})
        const [lon,lat,id]=us?(code==='HI'?[0,0,'trips0']:[]):countries[code]||[]
        const trips=[data.trips.find(t=>t.id===id),!us&&lon!=null&&(!id||id==='trips3')&&europe].filter(Boolean)
        const visited=trips.some(trip=>trip.days?.some(stop=>{
          if(trip===europe){
            const country=code==='NLD'?'Netherlands':name
            if(code==='VAT'){
              if(!stop.title.startsWith('Rome ·'))return false
            }else if(!stop.title.endsWith(' · '+country))return false
          }
          return new Date(stop.date+'T00:00:00')<=new Date()
        }))
        const place=us?'US-'+code:code
        const marked=manual.has(place)
        const tone=visited||marked?'visited':''
        if(!us)path.dataset.country=code
        if(saveVisits&&d){
          path.setAttribute('role','button')
          path.setAttribute('tabindex','0')
          path.setAttribute('aria-label',name)
          path.setAttribute('aria-pressed',String(!!tone))
          path.onkeydown=e=>{
            if(e.key==='Enter'||e.key===' '){
              e.preventDefault()
              if(!e.repeat)choose()
            }
          }
        }
        path.setAttribute('class',tone)
        let dot
        if(tone&&lon!=null){
          dot=svg(pins,'circle',{cx:us?254:500+lon*25/9,cy:us?495:(84-lat)*25/9,r:close?1.2:us?10:mode===3?4:lon>30||lon< -30?9:4.6,class:tone})
        }
        function choose(){
          tip.hidden=true
          selected?.classList.remove('selected')
          selected=path
          path.classList.add('selected')
          result.replaceChildren()
          if(saveVisits){
            if(visited){
              result.textContent=name+' is marked visited by an existing trip.'
              return
            }
            if(marked)manual.delete(place)
            else manual.add(place)
            if(manual.size)data.visitedPlaces=[...manual].sort()
            else delete data.visitedPlaces
            saveVisits()
            const focused=document.activeElement===path
            draw(mode)
            if(focused)canvas.querySelector(us?'[data-state="'+code+'"]':'[data-country="'+code+'"]')?.focus({preventScroll:true})
            result.textContent=name+(marked?' removed from visited places.':' marked as visited.')
            return
          }
          if(code==='USA')return draw(2)
          if(trips.length===1){location.hash='travel/'+encodeURIComponent(trips[0].id);return}
          add(result,'strong',name)
          if(!trips.length)add(result,'span',marked?'Visited':'No trips yet')
          for(const t of trips)add(result,'a',t.title+' →').href='#travel/'+encodeURIComponent(t.id)
        }
        if(us)path.dataset.state=code
        for(const target of [path,dot].filter(Boolean)){
          target.onclick=choose
          target.onmouseenter=e=>{
            if(e.sourceCapabilities?.firesTouchEvents)return
            if(!us&&code==='USA')path.style.transform='none'
            path.classList.add('lit')
            dot?.classList.add('lit')
            tip.textContent=name
            tip.hidden=false
          }
          target.onmousemove=e=>{
            const box=chart.getBoundingClientRect()
            tip.style.left=Math.max(64,Math.min(box.width-64,e.clientX-box.left))+'px'
            tip.style.top=e.clientY-box.top+'px'
          }
          target.onmouseleave=()=>{
            path.classList.remove('lit')
            dot?.classList.remove('lit')
            tip.hidden=true
          }
        }
      }
    }
    draw(0)
  }
  if(window.travelLand)travelMap()
  window.showTrip=route=>{
    const map=find('.travel-map')
    if(map)map.hidden=routes.has(route)
    const current=routes.get(route)
    find('#travel>h1').hidden=!!current
    find('#travel>.trips').hidden=!!current
    for(const panel of routes.values())panel.hidden=panel!==current
  }
  window.showTrip(location.hash.slice(1))
  const education=find('#education')
  data.education??=[]
  if(!data.education.length){
    add(education,'h2','Education')
    add(education,'p','No credentials listed yet.')
  }
  const diploma=add(document.body,'dialog','','diploma-view')
  diploma.setAttribute('aria-label','Image viewer')
  const close=add(diploma,'button','Close ×')

  const zoom=add(diploma,'button','Zoom in','zoom-toggle')
  const stage=add(diploma,'div','','diploma-stage')
  const full=add(stage,'img')
  function setZoom(on){
    stage.classList.toggle('zoomed',on)
    zoom.textContent=on?'Fit image':'Zoom in'
    stage.scrollTo((stage.scrollWidth-stage.clientWidth)/2,(stage.scrollHeight-stage.clientHeight)/2)
  }
  zoom.onclick=full.onclick=()=>setZoom(!stage.classList.contains('zoomed'))
  let source,transition,closing=false
  function animateDiploma(back){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      if(back)diploma.close()
      return
    }
    const a=source.getBoundingClientRect(),b=full.getBoundingClientRect()
    const ratio=source.naturalWidth?source.naturalWidth/source.naturalHeight:a.width/a.height
    const scale=Math.min(a.width,a.height*ratio)/Math.min(b.width,b.height*ratio)
    const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2
    const options={duration:360,easing:'cubic-bezier(.22,.7,.22,1)',direction:back?'reverse':'normal'}
    transition=full.animate([{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'none'}],options)
    diploma.animate([{backgroundColor:'transparent'},{backgroundColor:'#16181b'}],options)
    for(const control of [close,zoom])control.animate([{opacity:0},{opacity:1}],options)
    if(back)transition.onfinish=()=>diploma.close()
  }
  function openImage(thumb,url,title){
    source=thumb
    full.src=url
    full.alt=title
    diploma.showModal()
    setZoom(false)
    animateDiploma(false)
  }
  function dismiss(){
    if(closing)return
    closing=true
    if(transition?.playState==='running'){
      for(const animation of diploma.getAnimations({subtree:true}))animation.reverse()
      transition.onfinish=()=>diploma.close()
    }else animateDiploma(true)
  }
  close.onclick=dismiss
  diploma.oncancel=e=>{e.preventDefault();dismiss()}
  diploma.onclose=()=>{
    closing=false
    full.removeAttribute('src')
  }
  window.addEventListener('hashchange',()=>diploma.close())
  const photos=add(education,'div','','degree-photos')
  for(const degree of data.education){
    const figure=add(photos,'figure')
    const open=add(figure,'button','','degree-open')
    open.ariaLabel=degree.title
    if(degree.ratio)open.style.aspectRatio=degree.ratio
    const thumb=add(open,'img')
    thumb.src=degree.thumb||degree.image||blank
    thumb.alt=degree.title
    open.onclick=()=>openImage(thumb,degree.image||blank,degree.title)
    const caption=add(figure,'figcaption')
    add(caption,'span',degree.title,'project-title')
    add(caption,'span',degree.school,'project-description')
  }
  if(data.contact)find('#contact h1').after(add(document.createDocumentFragment(),'p',data.contact,'contact-copy'))
  if(data.resume){
    find('#resume p').textContent='Résumé'
    const link=find('#resume a')
    link.href=data.resume
    link.download='Jeremy-Bourque-Resume.pdf'
    const preview=document.createElement('iframe')
    preview.title='Résumé'
    preview.src=data.resume
    find('#resume img').replaceWith(preview)
  }
})(window.siteContent)
