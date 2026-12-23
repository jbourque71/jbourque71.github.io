(()=>{
  const form=document.querySelector('form'),status=document.querySelector('[role=status]')
  if(location.origin!=='https://jerbrq.github.io'||window!==top){
    form.remove()
    status.textContent='Online editing is available only at https://jerbrq.github.io/ after deployment. For local editing use Edit Website.command.'
    return
  }
  const repo='/repos/jerbrq/jerbrq.github.io'
  const button=form.querySelector('button'),input=form.querySelector('input')
  let token='',base,original,draft,busy=false
  const media=new Map()
  button.disabled=false
  async function api(route,method='GET',body){
    const response=await fetch('https://api.github.com'+route,{
      method,redirect:'error',cache:'no-store',credentials:'omit',
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:body&&JSON.stringify(body)
    })
    if(!response.ok){
      if([409,422].includes(response.status))throw Error('The update was rejected. Check for newer changes on GitHub before retrying.')
      if([401,403,404].includes(response.status))throw Error('Check the token owner, expiration, repository selection and Contents read/write permission.')
      throw Error('GitHub returned '+response.status+'. Check the repository before retrying.')
    }
    return response.json()
  }
  const head=()=>api(repo+'/commits/main')
  const calendarRepo='/repos/jerbrq/website-private'
  const calendarPath=calendarRepo+'/contents/events.json'
  let privateBase=[],privateDraft=[],fileSha,privateReady=false
  async function checkPrivate(){
    const info=await api(calendarRepo)
    if(info.private!==true||info.owner?.id!==18158370||info.owner?.login?.toLowerCase()!=='jerbrq'||info.fork)
      throw Error('Use a separate private website-private repository owned by jerbrq.')
  }
  async function loadPrivate(){
    await checkPrivate()
    const files=await api(calendarRepo+'/contents/')
    if(!Array.isArray(files))throw Error('Initialize the private repository with a README.')
    if(files.some(f=>f.name==='events.json')){
      const file=await api(calendarPath)
      const entries=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
      if(!Array.isArray(entries)||!file.sha)throw Error('Invalid private calendar.')
      privateBase=entries.map(event=>({...event,visibility:'private'}))
      fileSha=file.sha
    }
    privateDraft=structuredClone(privateBase)
    privateReady=true
  }
  const privateDirty=()=>JSON.stringify(privateDraft)!==JSON.stringify(privateBase)
  const publicDirty=()=>JSON.stringify(draft)!==JSON.stringify(original)
  async function savePrivate(){
    if(!privateReady)throw Error('Private calendar unavailable. Nothing was made public.')
    await checkPrivate()
    const bytes=new TextEncoder().encode(JSON.stringify(privateDraft,null,2))
    const content=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''))
    const result=await api(calendarPath,'PUT',{message:'Update private calendar',content,sha:fileSha})
    fileSha=result.content.sha
    privateBase=structuredClone(privateDraft)
  }
  function paths(data){
    const files=new Set()
    for(const name of [data.resume,...['photos','trips','personal','professional','journal','education'].flatMap(k=>data[k].flatMap(x=>[x.image,x.thumb,x.darkImage,...(x.days||[]).flatMap(day=>[day.flag,day.image,day.thumb,...(day.extras||[]),...(day.extraThumbs||[])])]))]){
      if(!name)continue
      if(!/^uploads\/[a-f0-9-]{36}\.(jpg|pdf)$/.test(name))throw Error('Unexpected media path.')
      files.add(name)
    }
    return files
  }
  function changes(){
    const before=paths(original),after=paths(draft)
    return {added:[...after].filter(f=>!before.has(f)),removed:[...before].filter(f=>!after.has(f))}
  }
  function read(){
    const view=structuredClone(draft)
    for(const key of ['photos','trips','personal','professional','journal','education'])for(const item of view[key].flatMap(entry=>[entry,...(entry.days||[])])){
      for(const field of ['extras','extraThumbs'])if(item[field])item[field]=item[field].map(path=>media.get(path)?.url||path)
      for(const field of ['image','thumb'])if(media.has(item[field]))item[field]=media.get(item[field]).url
    }
    if(media.has(view.resume))view.resume=media.get(view.resume).url
    view.events.push(...structuredClone(privateDraft))
    return view
  }
  function update(view){
    const names=new Map([...media].map(([path,file])=>[file.url,path]))
    const publicEvents=[],hidden=[]
    for(const event of view.events){
      if(event.visibility==='private')hidden.push(event)
      else if(event.visibility==null||event.visibility==='public')publicEvents.push(event)
      else throw Error('Unknown event visibility.')
    }
    privateDraft=structuredClone(hidden)
    draft=JSON.parse(JSON.stringify({...view,events:publicEvents},(k,v)=>['extras','extraThumbs'].includes(k)?v.map(url=>names.get(url)||url):['image','thumb','resume'].includes(k)&&names.has(v)?names.get(v):v))
  }
  function upload(blob){
    const name='uploads/'+crypto.randomUUID()+(blob.type==='application/pdf'?'.pdf':'.jpg')
    const url=URL.createObjectURL(blob)
    media.set(name,{url,blob})
    return url
  }
  async function publish(){
    if(busy)throw Error('Already publishing.')
    busy=true
    try{
      if(!publicDirty()){
        if(privateDirty())await savePrivate()
        return
      }
      if(draft.events.some(e=>e.visibility&&e.visibility!=='public'))throw Error('Unsafe public calendar.')
      if((await head()).sha!==base.sha)throw Error('Another update reached GitHub. Copy your edits before reloading. Nothing was overwritten.')
      // Save newly protected entries before removing the old public copies.
      // Keep deleted private entries until any public transfer succeeds.
      const removing=privateBase.some(e=>!privateDraft.some(d=>d.id===e.id))
      if(privateDirty()&&!removing)await savePrivate()
      const {added,removed}=changes()
      const tree=[{path:'content.js',mode:'100644',type:'blob',content:'window.siteContent = '+JSON.stringify(draft,null,2)+';\n'}]
      for(const path of added){
        const content=await new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result.split(',')[1])
          reader.onerror=()=>reject(Error('Cannot read photo or PDF.'))
          reader.readAsDataURL(media.get(path).blob)
        })
        const blob=await api(repo+'/git/blobs','POST',{encoding:'base64',content})
        tree.push({path,mode:'100644',type:'blob',sha:blob.sha})
      }
      for(const path of removed)tree.push({path,mode:'100644',type:'blob',sha:null})
      const snapshot=await api(repo+'/git/trees','POST',{base_tree:base.commit.tree.sha,tree})
      const commit=await api(repo+'/git/commits','POST',{message:'Update website content',parents:[base.sha],tree:snapshot.sha})
      await api(repo+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
      base={sha:commit.sha,commit:{tree:snapshot}}
      original=structuredClone(draft)
      if(privateDirty())await savePrivate()
    }finally{busy=false}
  }
  const dirty=()=>publicDirty()||privateDirty()
  function clear(){
    token='';input.value=''
    for(const file of media.values())URL.revokeObjectURL(file.url)
    media.clear()
  }
  window.addEventListener('beforeunload',e=>{if(dirty()||busy){e.preventDefault();e.returnValue=true}})
  window.addEventListener('pagehide',clear)
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  form.onsubmit=async e=>{
    e.preventDefault()
    token=input.value.trim()
    input.value=''
    button.disabled=true
    status.textContent='Checking access…'
    try{
      if(!token.startsWith('github_pat_'))throw Error('Use a fine-grained token, not your GitHub password.')
      const user=await api('/user')
      if(user.id!==18158370||user.login.toLowerCase()!=='jerbrq')throw Error('Only the website owner can edit this site.')
      base=await head()
      const file=await api(repo+'/contents/content.js?ref='+base.sha)
      const text=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))
      original=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))
      original.education??=[]
      paths(original)
      draft=structuredClone(original)
      try{await loadPrivate()}catch{privateReady=false}
      window.websiteSession={privateReady,privateDirty,publicDirty,read,update,changes,dirty,upload,publish,editing:true,
        discard(){draft=structuredClone(original);privateDraft=structuredClone(privateBase)},
        logout(){if(busy)return;draft=original;privateDraft=privateBase;clear();location.replace('./')}}
      document.querySelector('main').hidden=true
      const frame=document.createElement('iframe')
      frame.title='Website editor'
      frame.src='./index.html?editing#desk'
      document.body.append(frame)
    }catch(error){clear();status.textContent=error.message;button.disabled=false}
  }
})()
