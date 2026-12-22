const calendarGroups=[
  ['Personal','#3478d4'],['Travel','#138465'],['Holiday','#8554ca'],
  ['Social','#c64c7b'],['Other','#bc5414']
]
const calendarEditor=(()=>{
  const grid=document.querySelector('.year-grid')
  const events=siteContent.events
  const year=2027
  const dates=new Map()
  const monthName=n=>new Date(year,n,1).toLocaleString('en',{month:'long'})
  const category=e=>calendarGroups.find(([name])=>name===e.category)||calendarGroups[0]
  function node(parent,tag,text='',cls=''){
    const el=document.createElement(tag)
    el.className=cls;el.textContent=text;parent.append(el)
    return el
  }
  function action(parent,text,click,label=text){
    const b=node(parent,'button',text)
    b.type='button';b.ariaLabel=label;b.onclick=click
    return b
  }
  const toolbar=node(grid.parentElement,'div','','cal-tools')
  grid.before(toolbar)
  let edit,filter='',month=-1
  function remember(){
    try{sessionStorage.setItem('calendarView',JSON.stringify({month,filter}))}catch{}
  }
  const select=node(toolbar,'select')
  select.ariaLabel='Calendar view'
  select.add(new Option('Full year','-1'))
  for(let m=0;m<12;m++)select.add(new Option(monthName(m),m))
  select.onchange=()=>view(Number(select.value))
  const previous=action(toolbar,'‹',()=>view(month-1),'Previous month')
  const next=action(toolbar,'›',()=>view(month+1),'Next month')
  const legend=node(grid.parentElement,'div','','cal-key')
  grid.before(legend)
  for(const [name,color] of calendarGroups){
    const b=action(legend,name,()=>{filter=filter===name?'':name;remember();render()})
    b.style.setProperty('--event',color)
    b.title='Filter by '+name
  }
  const dialog=node(grid.parentElement,'dialog','','day-panel')
  dialog.setAttribute('aria-labelledby','day-title')
  window.addEventListener('hashchange',()=>dialog.close())
  function format(date){
    return new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
  }
  function timing(e){
    const range=e.endDate&&e.endDate!==e.date
    const clock=t=>t?new Date('2027-01-01T'+t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):''
    const start=clock(e.startTime),end=clock(e.endTime)
    if(range)return [format(e.date),start].join(' ').trim()+' – '+[format(e.endDate),end].join(' ').trim()
    return start?start+(end?' – '+end:''):e.timeTBD?'Time TBD':'All day'
  }
  function openDay(date){
    const {label,items}=dates.get(date)
    if(!items.length&&edit)return edit(-1,date)
    dialog.replaceChildren()
    const close=action(dialog,'×',()=>dialog.close(),'Close day')
    close.className='cal-close'
    node(dialog,'h2',label).id='day-title'
    if(!items.length)node(dialog,'p','No events scheduled.')
    for(const event of items){
      const [name,color]=category(event)
      const card=node(dialog,'div','','day-event')
      card.style.setProperty('--event',color)
      node(card,'small',(event.visibility==='private'?'Private · ':'')+name+' · '+timing(event))
      node(card,'h3',event.title)
      if(event.location)node(card,'p',event.location)
      if(event.body)node(card,'p',event.body)
      if(edit)action(card,'Edit or remove',()=>{dialog.close();edit(events.indexOf(event),date)})
    }
    if(edit)action(dialog,'+ Add event',()=>{dialog.close();edit(-1,date)})
    dialog.showModal()
    dialog.scrollTop=0
  }
  for(let m=0;m<12;m++){
    const table=node(grid,'table')
    const caption=table.createCaption()
    action(caption,monthName(m),()=>view(month===m?-1:m))
    const row=table.createTHead().insertRow()
    for(const day of ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']){
      const th=node(row,'th',day.slice(0,2));th.scope='col';th.abbr=day
    }
    const body=table.createTBody()
    const length=new Date(year,m+1,0).getDate()
    for(let start=1-new Date(year,m,1).getDay();start<=length;start+=7){
      const week=body.insertRow()
      for(let d=start;d<start+7;d++){
        const cell=week.insertCell()
        if(d<1||d>length)continue
        const date=[year,String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
        const label=new Date(year,m,d).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
        const button=action(cell,'',()=>openDay(date),label)
        const time=node(button,'time',d)
        time.dateTime=date
        if(new Date(year,m,d).toDateString()===new Date().toDateString())button.setAttribute('aria-current','date')
        const items=events.filter(e=>e.date<=date&&(e.endDate||e.date)>=date)
          .sort((a,b)=>(a.startTime||'').localeCompare(b.startTime||''))
        dates.set(date,{label,button,items,bubbles:node(button,'span','','bubbles')})
      }
    }
  }
  function render(){
    for(const b of legend.children)b.setAttribute('aria-pressed',filter===b.textContent)
    for(const {label,button,items,bubbles} of dates.values()){
      const visible=items.filter(e=>!filter||category(e)[0]===filter)
      bubbles.replaceChildren()
      const titles=visible.map(e=>e.title).join(', ')
      button.title=titles
      button.ariaLabel=label+(titles?', '+titles:'')
      const limit=month<0?3:2
      for(const event of visible.slice(0,limit)){
        const bubble=node(bubbles,'span',month<0?'':event.title,'cal-bubble')
        bubble.style.setProperty('--event',category(event)[1])
      }
      if(visible.length>limit)node(bubbles,'span','+'+(visible.length-limit),'cal-more')
    }
  }
  function view(n){
    month=n;select.value=String(n);remember()
    previous.disabled=n<=0;next.disabled=n===11
    grid.classList.toggle('one-month',n>=0)
    Array.from(grid.children).forEach((t,i)=>t.hidden=n>=0&&i!==n)
    render()
    if(toolbar.getBoundingClientRect().top<0)toolbar.scrollIntoView({block:'start'})
  }
  try{
    const state=JSON.parse(sessionStorage.getItem('calendarView'))
    if(state && Number.isInteger(state.month)&&state.month>=0&&state.month<12)month=state.month
    if(state && calendarGroups.some(([name])=>name===state.filter))filter=state.filter
  }catch{}
  view(month)
  return handler=>{
    edit=handler
    action(toolbar,'+ Add event',()=>edit(-1,'')).className='cal-new'
  }
})()
