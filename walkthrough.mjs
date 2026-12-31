export const STEPS = [
  {
    "title": "Schedule a class",
    "route": "#overview",
    "selector": "[data-action=\"newClass\"]",
    "control": "Schedule class",
    "body": "Click Schedule class to open a form. Nothing is saved automatically."
  },
  {
    "title": "Choose appearance",
    "route": "#overview",
    "selector": ".apple-quick-theme",
    "control": "Light / Dark",
    "body": "Click the appearance button to switch light or dark. System mode is in Admin settings."
  },
  {
    "title": "Register a sample member",
    "route": "#members",
    "selector": "[data-action=\"newMember\"]",
    "control": "Add member",
    "body": "Click Add member; use a sample label beginning Demo Member and choose a plan."
  },
  {
    "title": "Find a member",
    "route": "#members",
    "selector": "#search",
    "control": "Search member",
    "body": "Click Search to find a sample member by label or ID."
  },
  {
    "title": "Plan recurring sessions",
    "route": "#classes",
    "selector": "[data-action=\"weeklySeries\"]",
    "control": "Weekly class series",
    "body": "Click Weekly class series to open the recurring-session form."
  },
  {
    "title": "Reserve a seat",
    "route": "#bookings",
    "selector": "[data-action=\"newBooking\"]",
    "control": "Reserve seat",
    "body": "Click Reserve seat to choose an active sample member and an available class; capacity validation still applies."
  },
  {
    "title": "Filter bookings",
    "route": "#bookings",
    "selector": "#booking-status",
    "control": "Booking status",
    "body": "Click the Status filter to inspect booked, checked-in or cancelled records."
  },
  {
    "title": "Review renewal dates",
    "route": "#memberships",
    "selector": "#due",
    "control": "Renewal window",
    "body": "Click Renewal window to select seven, thirty, ninety days or all members."
  },
  {
    "title": "Review attendance",
    "route": "#attendance",
    "selector": "#attendance-member",
    "control": "Member filter",
    "body": "Click Member to inspect recorded sample check-ins for one member."
  },
  {
    "title": "Export capacity",
    "route": "#reports",
    "selector": "[data-action=\"exportReport\"]",
    "control": "Download CSV",
    "body": "Set From and To to filter inclusive dates; Click Download CSV for the class report or Print / Save as PDF. Clear range shows all dates."
  },
  {
    "title": "Explore the club map",
    "route": "#locations",
    "selector": ".location-plan-grid a[href=\"#members\"]",
    "control": "Member-area map link",
    "body": "Click the highlighted map link to open member records. This is an illustrative club layout only."
  }
];
export const GUIDE_KEY="flexdesk-guide-seen-v2";
const IDs={"panel": "walkthrough-dialog", "opener": "walkthrough-open", "progress": "walkthrough-step", "heading": "walkthrough-title", "text": "walkthrough-body", "status": "walkthrough-status", "back": "walkthrough-back", "next": "walkthrough-next", "close": "walkthrough-close", "skip": "walkthrough-skip", "locate": "walkthrough-explore", "meter": "walkthrough-progress"};

function initGuide(doc, store, steps, ids, key, mark, browser=globalThis) {
 const by=id=>doc.getElementById(ids[id]||id);
 const panel=by('panel'),opener=by('opener'); if(!panel||!opener)return null;
 let index=0,active=false,target=null,prior=null,timer=0,serial=0;const arrow=doc.createElement('div');arrow.className='guide-arrow';arrow.textContent='▼ CLICK HERE';arrow.setAttribute('aria-hidden','true');arrow.hidden=true;doc.body.append(arrow);
 const locate=by('locate'), status=by('status'), heading=by('heading');
 function seen(){try{store?.setItem(key,mark)}catch{}}
 function clear(){arrow.hidden=true;if(target){target.classList.remove('guide-spotlight');target.removeAttribute('data-guide-hint');target=null}panel.classList.remove('guide-panel-top')}
 function visible(node){return !!node && !node.disabled && !node.closest?.('[hidden]') && (typeof node.getClientRects!=='function'||node.getClientRects().length>0)}
 function point(move=false){
   if(!active)return;clear();const step=steps[index];const candidates=[...doc.querySelectorAll(step.selector)];
   target=candidates.find(visible)||null;
   locate.disabled=!target;
   status.textContent=target?'↓ Find the blue outlined control: '+step.control:'Control not available in this state. Continue or go back.';
   if(!target)return;
   target.classList.add('guide-spotlight');target.setAttribute('data-guide-hint','← CLICK HERE');
   if(move)target.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});
   positionArrow();
 }
 function positionArrow(){if(!active||!target)return;const r=target.getBoundingClientRect?.();if(!r)return;
   const viewportH=browser.innerHeight||900,viewportW=browser.innerWidth||1200;
   panel.classList.toggle('guide-panel-top',r.top>viewportH/2);
   arrow.hidden=r.bottom<0||r.top>viewportH||r.right<0||r.left>viewportW;
   arrow.style.left=Math.max(4,Math.min(viewportW-136,r.left))+'px';arrow.style.top=Math.max(4,r.top-31)+'px';
 }
 function schedule(move){const token=++serial;browser.clearTimeout?.(timer);timer=browser.setTimeout(()=>{if(active&&serial===token)point(move)},60)}
 function render(){
   const step=steps[index];clear();
   by('progress').textContent='Step '+(index+1)+' of '+steps.length;heading.textContent=step.title;by('text').textContent=step.body;
   by('back').disabled=index===0;by('next').textContent=index===steps.length-1?'Finish':'Next →';
   if(ids.meter)by('meter').style.width=100*(index+1)/steps.length+'%';
   if(browser.location?.hash!==step.route)browser.location.hash=step.route;
   locate.disabled=true;status.textContent='Opening '+step.control+'…';schedule(true);
   heading.focus({preventScroll:true});
 }
 function open(){if(active)return;prior=doc.activeElement||opener;active=true;index=0;panel.hidden=false;opener.setAttribute('aria-controls',panel.id);opener.setAttribute('aria-expanded','true');doc.body.classList.add('guide-active');render()}
 function close(){if(!active)return;active=false;serial++;browser.clearTimeout?.(timer);clear();panel.hidden=true;opener.setAttribute('aria-expanded','false');doc.body.classList.remove('guide-active');seen();if(panel.contains(doc.activeElement))(prior?.isConnected?prior:opener).focus({preventScroll:true})}
 opener.addEventListener('click',()=>active?close():open());
 by('close').addEventListener('click',close);by('skip').addEventListener('click',close);by('back').addEventListener('click',()=>{if(index>0){index--;render()}});
 by('next').addEventListener('click',()=>{if(index===steps.length-1)close();else{index++;render()}});
 locate.addEventListener('click',()=>{if(browser.location.hash!==steps[index].route){browser.location.hash=steps[index].route;schedule(true);return}point(true);target?.focus({preventScroll:true})});
 doc.addEventListener?.('keydown',e=>{if(active&&e.key==='Escape'&&!doc.querySelector('dialog[open]')){e.preventDefault();close()}});
 browser.addEventListener('hashchange',()=>{if(!active)return;if(browser.location.hash===steps[index].route)schedule(true);else{clear();status.textContent='This step uses '+steps[index].route.slice(1)+'. Select Show control to return.';locate.disabled=false}});
 
 browser.addEventListener('resize',()=>{if(active)schedule(false)});browser.addEventListener('scroll',positionArrow,{passive:true,capture:true});
 // Retarget after app replaces dynamic content; observe only content children, never attributes.
 if(browser.MutationObserver){const content=doc.getElementById('content');if(content)new browser.MutationObserver(()=>{if(active&&browser.location.hash===steps[index].route)schedule(false)}).observe(content,{childList:true,subtree:true})}
 const login=by('workspace-login'),signout=by('workspace-logout');signout?.addEventListener('click',close);
 opener.setAttribute('aria-expanded','false');let dismissed=false;try{dismissed=store?.getItem(key)===mark}catch{}
 if(!dismissed && login?.hidden!==false)open();
 if(!dismissed && login?.hidden===false)browser.addEventListener('workspace-opened',open,{once:true});
 return {open,close,point};
}

export function initWalkthrough(doc=document,store=null,browser=window){return initGuide(doc,store,STEPS,IDs,GUIDE_KEY,"seen",browser)}
if(typeof document!=="undefined"){let store;try{store=localStorage}catch{}initWalkthrough(document,store??null,window)}
