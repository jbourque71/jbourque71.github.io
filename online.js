(()=>{
  const session=window.parent.websiteSession
  if(!session)return
  const $=s=>document.querySelector(s)
  const el=(parent,name,text='',cls='')=>{
    const node=document.createElement(name)
    node.className=cls;node.textContent=text;parent.append(node)
    return node
  }
  function button(parent,label,run,cls=''){
    const b=el(parent,'button',label,'cms '+cls)
    b.type='button';b.onclick=run
    return b
  }
  const css=el(document.head,'link')
  css.rel='stylesheet';css.href='online.css'
  const data=window.siteContent
  if(session.tab)selectTab(document.getElementById(session.tab))
  if(session.scroll)requestAnimationFrame(()=>scrollTo(0,session.scroll))
  function refresh(){
    session.tab=$('.eng-tabs [aria-selected=true]').id
    session.scroll=scrollY
    location.reload()
  }
  const bar=el(document.body,'div','','cms-bar')
  const label=el(bar,'span',session.dirty()?'Draft in this tab':'Online editor')
  button(bar,session.editing?'Preview':'Edit',()=>{session.editing=!session.editing;refresh()})
  const publish=button(bar,'Publish',async()=>{
    const {added,removed}=session.changes()
    if(!confirm('Publish all content edits publicly to jbourque71.github.io? '+added.length+' new media files, '+removed.length+' removed. Removed files remain in Git history.'))return
    document.body.inert=true
    label.textContent='Publishing…'
    try{
      await session.publish()
      label.textContent='Pushed to GitHub'
      discard.hidden=publish.hidden=true
      alert('Published to main. GitHub Pages may take a few minutes to update.')
    }catch(e){label.textContent='Draft in this tab';alert(e.message)}
    finally{document.body.inert=false}
  },'accent')
  const discard=button(bar,'Discard',()=>{
    if(confirm('Discard all unpublished edits?')){session.discard();refresh()}
  })
  discard.hidden=publish.hidden=!session.dirty()
  button(bar,'Sign out',()=>{
    if(!session.dirty()||confirm('Discard unpublished edits and sign out?'))session.logout()
  })
  function changed(){
    session.update(data)
    label.textContent='Draft in this tab'
    discard.hidden=publish.hidden=false
  }
  if(session.editing)editingFields({data,el,button,changed,apply(){changed();refresh()},send:(_,file)=>session.upload(file)})
})()
