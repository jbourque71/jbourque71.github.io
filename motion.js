const scene=document.querySelector('.scene');
const fallback=[...scene.querySelectorAll('a')].map(a=>[a,a.style.cssText]);
let pose, active;
function stop(){
  pose?.finishIntro?.();
  if(!active)return;
  cancelAnimationFrame(active.frame);
  pose(active.id,0);
  scene.classList.remove('playing');
  active=null;
  showPage();
}
function restore(){
  stop();
  pose=null;
  scene.classList.remove('live');
  for(const [link,style] of fallback)link.style.cssText=style;
}
try{
  pose=buildStudio(scene);
  scene.querySelector('canvas').addEventListener('webglcontextlost',restore);
}catch(error){console.warn('Using static desk',error);restore()}
window.addEventListener('hashchange',stop);
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
document.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(link?.classList.contains('edit-site'))return;
  if(!link||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  stop();
  highlight();
  const source=document.querySelector('main section:not([hidden])').id;
  const destination=link.hash.slice(1);
  const returning=destination==='desk';
  if(!pose||reduceMotion.matches||!link.matches('nav a, .scene a, .back, .name'))return;
  if(source===destination&&source==="travel")return;
  e.preventDefault();
  if(source===destination&&!returning)return;

  const switching=source!=='desk'&&!returning;
  const durationScale=switching && link.closest("header nav") ? 1.15 : 1;
  const outTime={contact:1200,timeline:1250,engineering:1650,photography:1300,travel:1100,life:1300};
  const inTime={contact:1820,timeline:1980,engineering:2450,photography:1950,travel:1750,life:2150};
  const steps=[];
  if(source===destination)steps.push({id:"desk",ms:670});
  if(source!=='desk')steps.push({id:source,reverse:true,ms:switching?840:outTime[source]});
  if(!returning)steps.push({id:destination,reverse:false,ms:switching?inTime[destination]*.54:inTime[destination]});

  // The intermediate desk is visual only. Commit navigation once at the destination.
  if(returning&&source!==destination)history.pushState(null,'',link.hash);
  if(source!=='desk'){
    showPage('desk');window.scrollTo(0,0);
    pose(source,1,true);
  }
  scene.classList.add('playing');
  let start=performance.now();
  active=steps.shift();
  function tick(now){
    const {id,reverse,ms}=active;
    const t=Math.max(0,Math.min(1,(now-start)/(ms*durationScale)));
    const route=switching?{from:source,to:destination,progress:(reverse?t-1:t)*ms/950}:null;
    pose(id,reverse?1-t:t,reverse,route);
    if(t===1&&steps.length){
      active=steps.shift();
      start=now;
    }else if(t===1){
      if(!returning)history.pushState(null,'',link.hash);
      stop();window.scrollTo(0,0);
      if(source===destination)return;
      if(returning){
        scene.querySelector('a[href="#'+source+'"]').focus({preventScroll:true,focusVisible:false});
        return
      }
      const target=document.getElementById(destination);
      target.classList.add('arriving');
      target.addEventListener('animationend',()=>target.classList.remove('arriving'),{once:true});
      const title=target.querySelector('h1');
      title.tabIndex=-1;title.focus({preventScroll:true,focusVisible:false});
      return
    }
    active.frame=requestAnimationFrame(tick)
  }
  active.frame=requestAnimationFrame(tick)

});

const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function highlight(link){
  const hash=link?.classList.contains('edit-site')||active||scene.closest('section').hidden?'':link?.hash||(link?'#lamp':'');
  for(const item of document.querySelectorAll('nav a,nav button')){
    item.classList.toggle('highlight',(item.hash||'#lamp')===hash)
  }
  pose?.hover(reduceMotion.matches?'':hash?.slice(1)||'')
}
for(const link of document.querySelectorAll('nav a, .scene a, .lamp')){
  link.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')highlight(link)});
  link.addEventListener('pointerleave',()=>highlight());
  link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))highlight(link)});
  link.addEventListener('blur',()=>highlight());
}
window.addEventListener('hashchange',()=>highlight());
reduceMotion.addEventListener('change',()=>{pose?.finishIntro?.();highlight()});
if(pose&&!reduceMotion.matches&&!scene.closest('section').hidden)pose.intro();
document.documentElement.classList.remove('intro-pending');

function setLamp(on,instant=false){
  document.documentElement.classList.toggle('night',on);
  for(const button of document.querySelectorAll('.lamp')){
    button.setAttribute('aria-pressed',String(on));
    button.title=on?'Switch to daylight':'Turn on the desk lamp'
  }
  pose?.light(on,instant||reduceMotion.matches)
}
for(const button of document.querySelectorAll('.lamp')){
  button.addEventListener('click',()=>{
    pose?.finishIntro?.();
    const on=!document.documentElement.classList.contains('night');
    setLamp(on);
    try{localStorage.setItem('jeremy-desk-light',String(on))}catch{}
  })
}
let savedNight=false;
try{savedNight=localStorage.getItem('jeremy-desk-light')==='true'}catch{}
setLamp(savedNight,true)
