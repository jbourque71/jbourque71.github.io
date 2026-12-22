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
        const photo=add(summary,'span','',compact?'trip-photo':'project-photo'+(post.sample?'':' website'))
        if(post.image)add(photo,'img').src=post.thumb||post.image
      }
      const text=compact?add(summary,'span'):summary
      if(post.date)add(text,'small',post.date)
      add(text,'span',post.title,'project-title')
      add(text,'span',post.summary,compact?'trip-preview':'project-description')
      add(summary,'span',compact?'':'Details','project-toggle')
      const body=add(item,'div','','project-body')
      if(post.image)add(body,'img').src=post.image
      add(body,'p',post.body)
      if(post.tags)add(body,'small',post.tags)
    }
  }
  const events=add(find('#timeline'),'div','','events')
  for(const event of [...data.events].sort((a,b)=>a.date.localeCompare(b.date))){
    const date=find('.year-grid time[datetime="'+event.date+'"]')
    const entry=add(events,'details')
    add(entry,'summary',event.date+' · '+event.title)
    add(entry,'p',event.body)
    if(date){
      date.classList.add('marked')
      date.tabIndex=0
      date.role='button'
      date.title=[date.title,event.title].filter(Boolean).join(', ')
      date.onclick??=()=>{entry.open=true;entry.scrollIntoView({block:'center'})}
      date.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();date.click()}}
    }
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
