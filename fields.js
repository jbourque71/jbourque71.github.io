function editingFields({data,el,button,apply,send,changed}){
  const $=s=>document.querySelector(s)
  function inline(node,key){
    node.contentEditable='plaintext-only'
    node.classList.add('writable')
    node.oninput=()=>{
      data[key]=node.innerText
      changed()
    }
  }
  inline($('#life>p'),'bio')
  if(!$('.contact-copy')){
    const p=document.createElement('p')
    p.className='contact-copy'
    $('#contact h1').after(p)
  }
  inline($('.contact-copy'),'contact')
  const modal=el(document.body,'dialog','','cms-modal')
  const names={photos:'photograph',trips:'travel story',events:'event',journal:'journal entry',personal:'personal project',professional:'professional project',resume:'résumé'}
  async function upload(file){
    if(file.size>=40*1024*1024)throw Error('Choose a file smaller than 40 MB.')
    if(file.type==='application/pdf')return send('upload',file)
    const bitmap=await createImageBitmap(file)
    const ratio=bitmap.width/bitmap.height
    async function jpeg(width,quality){
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=Math.round(width/ratio)
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
      if(!blob)throw Error('Unable to resize this picture.')
      return send('upload',blob)
    }
    try{
      const image=await jpeg(bitmap.width,.95)
      return {ratio,image,thumb:bitmap.width>900?await jpeg(900,.84):image}
    }finally{bitmap.close()}
  }
  function edit(key,index=-1,date=''){
    const pdf=key==='resume',photo=key==='photos',event=key==='events'
    const list=data[key],old=!pdf&&list[index],item=old?{...old}:{id:crypto.randomUUID()}
    modal.replaceChildren()
    const form=el(modal,'form')
    const head=el(form,'div','','cms-row')
    el(head,'h2',(pdf?'Replace ':old?'Edit ':'Add ')+names[key])
    button(head,'×',()=>modal.close())
    function field(label,name,type='text',required=false,choices){
      const wrap=el(form,'label',label)
      const input=el(wrap,choices?'select':type==='area'?'textarea':'input')
      if(choices)for(const [value,text] of choices)input.add(new Option(text,value))
      else if(type!=='area')input.type=type
      input.name=name;input.required=required
      if(type!=='file')input.value=item[name]??(choices?choices[0][0]:'')
      return input
    }
    if(!pdf)field(photo?'Photo title':'Title','title','text',true)
    if(event||key==='journal'){
      const d=field('Date','date','date',true)
      if(date)d.value=date
      if(event){d.min='2027-01-01';d.max='2027-12-31'}
    }
    if(photo){
      field('Category','category','text',true,['Landscape','Street','Travel','Portrait'].map(s=>[s,s]))
      field('Caption or camera settings','caption')
      field('Related trip','trip','text',false,[['','None'],...data.trips.map(t=>[t.id,t.title])])
    }else if(!pdf){
      if(!event)field('Short preview','summary')
      field(event?'Details':'Full text','body','area')
      if(['personal','professional'].includes(key))field('Skills or tools','tags')
    }
    let file
    if(!event){
      file=field(pdf?'PDF file':'Drop a photo here or choose a file','media','file',pdf||photo&&!old)
      file.accept=pdf?'application/pdf':'image/jpeg,image/png,image/webp'
      if(item.image&&!photo)button(form,'Remove picture',e=>{
        delete item.image;delete item.thumb;e.target.textContent='Picture removed'
      })
    }
    const message=el(form,'small',window.localEditor?'Apply to preview, then save changes on this Mac.':'Apply to your draft. Publish before leaving this tab.')
    const row=el(form,'div','','cms-row')
    if(old||pdf&&data.resume)button(row,pdf?'Restore placeholder':'Delete',()=>{
      if(!confirm('Remove this '+names[key]+' from the website?'))return
      if(pdf)data.resume=''
      else list.splice(index,1)
      apply()
    })
    if(old)for(const [offset,label] of [[-1,'Move up'],[1,'Move down']]){
      if(list[index+offset]&&!event)button(row,label,()=>{
        list.splice(index,1);list.splice(index+offset,0,old);apply()
      })
    }
    const submit=el(row,'button','Apply','cms accent')
    form.onsubmit=async e=>{
      e.preventDefault()
      const fields=new FormData(form);fields.delete('media')
      Object.assign(item,Object.fromEntries(fields))
      const selected=file?.files[0]
      try{
        form.inert=true
        message.textContent='Preparing preview…'
        if(selected){
          if(pdf!==(selected.type==='application/pdf'))throw Error('Choose the correct file type.')
          const result=await upload(selected)
          if(pdf)data.resume=result
          else Object.assign(item,result)
        }
        if(!pdf){
          item.sample=false
          if(old)list[index]=item
          else list.unshift(item)
        }
        apply()
      }catch(err){message.textContent=err.message;form.inert=false}
    }
    modal.showModal()
  }
  for(const [key,selector] of Object.entries({journal:'.journal',trips:'.trips',professional:'#professional',personal:'#personal'})){
    const parent=$(selector)
    const add=button(parent,'+ Add '+names[key],()=>edit(key))
    parent.prepend(add)
    parent.querySelectorAll('details').forEach((entry,i)=>{
      button(entry.querySelector('.project-body'),'Edit or remove',()=>edit(key,i))
    })
  }
  const resume=button($('#resume'),'Replace résumé PDF',()=>edit('resume'))
  $('#resume').prepend(resume)
  const addPhoto=button($('#photography'),'+ Add photograph',()=>edit('photos'))
  $('.filters').before(addPhoto)
  $('.gallery').addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    e.stopPropagation()
    edit('photos',Number(b.dataset.photo))
  },true)
  const addEvent=button($('#timeline'),'+ Add event',()=>edit('events'))
  $('.year-grid').before(addEvent)
  document.querySelectorAll('.year-grid time').forEach(day=>{
    day.tabIndex=0;day.role='button'
    day.onclick=()=>edit('events',-1,day.dateTime)
    day.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();day.click()}}
  })
  const sorted=[...data.events].sort((a,b)=>a.date.localeCompare(b.date))
  document.querySelectorAll('.events details').forEach((entry,i)=>{
    button(entry,'Edit or remove',()=>edit('events',data.events.indexOf(sorted[i])))
  })
}
