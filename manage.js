(()=>{
  const form=document.querySelector('form'),status=document.querySelector('[role=status]')
  if(location.origin!=='https://jbourque71.github.io'||window!==top){
    form.remove()
    status.textContent='Online editing is available only at https://jbourque71.github.io/ after deployment. For local editing use Edit Website.command.'
    return
  }
  const repo='/repos/jbourque71/jbourque71.github.io'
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
  function paths(data){
    const files=new Set()
    for(const name of [data.resume,...['photos','trips','personal','professional','journal','education'].flatMap(k=>data[k].flatMap(x=>[x.image,x.thumb,x.darkImage]))]){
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
    for(const key of ['photos','trips','personal','professional','journal','education'])for(const item of view[key]){
      for(const field of ['image','thumb'])if(media.has(item[field]))item[field]=media.get(item[field]).url
    }
    if(media.has(view.resume))view.resume=media.get(view.resume).url
    return view
  }
  function update(view){
    const names=new Map([...media].map(([path,file])=>[file.url,path]))
    draft=JSON.parse(JSON.stringify(view,(k,v)=>['image','thumb','resume'].includes(k)&&names.has(v)?names.get(v):v))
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
      if((await head()).sha!==base.sha)throw Error('Another update reached GitHub. Copy your edits before reloading. Nothing was overwritten.')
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
    }finally{busy=false}
  }
  const dirty=()=>JSON.stringify(original)!==JSON.stringify(draft)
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
      if(user.login.toLowerCase()!=='jbourque71')throw Error('Only the website owner can edit this site.')
      base=await head()
      const file=await api(repo+'/contents/content.js?ref='+base.sha)
      const text=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))
      original=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))
      original.education??=[]
      paths(original)
      draft=structuredClone(original)
      window.websiteSession={read,update,changes,dirty,upload,publish,editing:true,
        discard(){draft=structuredClone(original)},
        logout(){if(busy)return;draft=original;clear();location.replace('./')}}
      document.querySelector('main').hidden=true
      const frame=document.createElement('iframe')
      frame.title='Website editor'
      frame.src='./index.html?editing#desk'
      document.body.append(frame)
    }catch(error){clear();status.textContent=error.message;button.disabled=false}
  }
})()
