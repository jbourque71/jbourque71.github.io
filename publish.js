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
  const journal=add(find('#life'),'div','','journal')
  if(data.journal.length)add(journal,'h2','Journal')
  for(const key of ['journal','trips','professional','personal']){
    const parent=key==='journal'?journal:find(key==='trips'?'.trips':'#'+key)
    const compact=key==='trips'||key==='journal'
    if(!compact&&!data[key].length){
      add(parent,'h2','Projects')
      add(parent,'p','No projects yet.')
    }
    for(const post of data[key]){
      const item=add(parent,'details','','project')
      const summary=add(item,'summary')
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
        }else if(post.image)add(photo,'img').src=post.thumb||post.image
      }
      const text=compact?add(summary,'span'):summary
      if(post.date)add(text,'small',post.date)
      add(text,'span',post.title,'project-title')
      add(text,'span',post.summary,compact?'trip-preview':'project-description')
      add(summary,'span',compact?'':'Details','project-toggle')
      const body=add(item,'div','','project-body')
      if(post.image){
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
  }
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
