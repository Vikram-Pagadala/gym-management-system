import {PLANS,MEMBER_STATUSES,CLASS_TYPES,COACHES,BOOKING_STATUSES,TIMES,today,seed,readState,storeState,saveMember,deleteMember,saveClass,deleteClass,book,updateBooking,deleteBooking,classCapacity,metrics} from './model.js';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
let state=readState(storage),view='',filters={},onSubmit;
const member=id=>state.members.find(v=>v.id===id),cls=id=>state.classes.find(v=>v.id===id);
const dateText=d=>new Date(d+'T00:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',weekday:'short'});
const sorted=list=>[...list].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const badge=s=>'<span class="badge badge-'+esc(s.replaceAll(' ','-'))+'">'+esc(s)+'</span>';
const opts=(values,chosen)=>values.map(v=>{const [id,label]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(id)+'"'+(chosen===id?' selected':'')+'>'+esc(label)+'</option>'}).join('');
const header=(title,sub,action='',label='')=>'<section class="header"><div><p class="eyebrow">CLUB ADMINISTRATION</p><h1>'+title+'</h1><p>'+sub+'</p></div>'+(action?'<button class="button primary" data-action="'+action+'">+ '+label+'</button>':'')+'</section>';
const stat=(name,value,sub)=>'<article class="stat"><span>'+name+'</span><strong>'+value+'</strong><small>'+sub+'</small></article>';
const mini=(label,action,id,danger=false)=>'<button class="mini'+(danger?' remove':'')+'" data-action="'+action+'" data-id="'+esc(id)+'">'+label+'</button>';
const track=(reserved,capacity)=>'<div class="metric-label"><strong>'+reserved+' / '+capacity+'</strong><span>seats reserved</span></div><div class="track" role="progressbar" aria-label="Reserved seats" aria-valuemin="0" aria-valuemax="'+capacity+'" aria-valuenow="'+reserved+'"><span style="width:'+(100*reserved/capacity)+'%"></span></div>';
const panelTitle=(title,sub,link='')=>'<div class="panel-title"><div><h2>'+title+'</h2><p>'+sub+'</p></div>'+link+'</div>';
function overview(){
 const m=metrics(state);const todays=sorted(state.classes.filter(c=>c.date===today()));
 const planCounts=PLANS.map(p=>'<div class="plan-card"><strong>'+state.members.filter(m=>m.plan===p&&m.status==='Active').length+'</strong><span>'+p+'</span></div>').join('');
 return header('Club overview','Your daily operations at a glance · '+esc(dateText(today())),'newClass','Schedule class')+
 '<section class="grid4" aria-label="Club metrics">'+stat('Active demo members',m.active,m.members+' total fictional members')+stat('Classes today',m.classes,'Scheduled sessions')+stat('Seats reserved',m.reserved,m.seats+' total capacity')+stat('Checked in',m.checkedIn,'Today’s class attendances')+'</section>'+
 '<div class="split"><article class="panel">'+panelTitle('Today’s class schedule','Capacity and fictional coach assignments','<a class="link" href="#classes">View all →</a>')+'<div class="body">'+(todays.length?todays.map(c=>'<div class="metric-label" style="font-size:13px;gap:10px"><strong>'+esc(c.time+' · '+c.type)+'</strong><span>'+esc(c.coach)+'</span></div>'+track(classCapacity(state,c.id),c.capacity)).join(''):'<div class="empty">No classes today.</div>')+'</div></article><div><article class="panel">'+panelTitle('Membership mix','Active members by fictional plan','<a class="link" href="#members">Directory →</a>')+'<div class="body plan-cards" style="margin-top:0">'+planCounts+'</div></article><article class="dark-callout"><small>FLEXDESK DEMO / 01</small><h2>One workspace for your club.</h2><p>Reserve seats, record a check-in, and review membership availability using fictional data. No payments or health tracking.</p><a href="#bookings">Manage bookings →</a></article></div></div>';
}
function membersRows(){
 const q=(filters.q||'').toLowerCase(),f=filters.memberStatus||'';
 const rows=state.members.filter(m=>(m.label+' '+m.id).toLowerCase().includes(q)&&(!f||m.status===f));
 if(!rows.length)return '<div class="empty">No members match these filters.</div>';
 return '<div class="table-wrap"><table><thead><tr><th scope="col">Member label</th><th scope="col">Plan</th><th scope="col">Membership</th><th scope="col">Current reservations</th><th scope="col">Actions</th></tr></thead><tbody>'+rows.map(m=>'<tr><td><strong>'+esc(m.label)+'</strong><small>'+esc(m.id)+'</small></td><td>'+esc(m.plan)+'</td><td>'+badge(m.status)+'</td><td>'+state.bookings.filter(b=>b.memberId===m.id&&b.status==='Booked').length+'</td><td><div class="actions">'+mini('Edit','editMember',m.id)+mini('Delete','deleteMember',m.id,true)+'</div></td></tr>').join('')+'</tbody></table></div>';
}
function membersView(){
 return header('Member directory','Manage fictional administrative labels, plan types and membership status.','newMember','Add member')+
 '<article class="panel">'+panelTitle('Members',state.members.length+' demo member records')+'<div class="toolbar"><label for="search">Search</label><input id="search" type="search" placeholder="Member label or ID" value="'+esc(filters.q||'')+'"><label for="member-status">Status</label><select id="member-status">'+opts([['','All memberships'],...MEMBER_STATUSES],filters.memberStatus||'')+'</select></div><div id="results">'+membersRows()+'</div></article>'+
 '<div class="plan-summary"><h2 style="font-size:18px">Membership plans</h2><p style="font-size:13px;color:var(--muted)">Organizational categories only. The demo does not manage payments, renewal billing or membership fees.</p><div class="plan-cards">'+PLANS.map(p=>'<div class="plan-card"><strong>'+state.members.filter(m=>m.plan===p).length+'</strong><span>'+p+' members</span></div>').join('')+'</div></div>';
}
function classRows(){
 const list=sorted(state.classes.filter(c=>!filters.date||c.date===filters.date));
 if(!list.length)return '<div class="empty">No classes for the selected date.</div>';
 return '<div class="class-cards">'+list.map(c=>{
 const reserved=classCapacity(state,c.id);
 return '<article class="class-card"><div class="card-top"><span class="class-time">'+esc(dateText(c.date)+' · '+c.time)+'</span><span class="badge '+(reserved>=c.capacity?'badge-full':'')+'">'+(reserved>=c.capacity?'Full':'Open')+'</span></div><h2>'+esc(c.type)+'</h2><p>'+esc(c.coach)+' · '+esc(c.id)+'</p>'+track(reserved,c.capacity)+'<div class="actions"><button class="button primary" data-action="book" data-id="'+esc(c.id)+'"'+(reserved>=c.capacity||c.date<today()?' disabled':'')+'>Reserve seat</button>'+mini('Edit','editClass',c.id)+mini('Delete','deleteClass',c.id,true)+'</div></article>';
 }).join('')+'</div>';
}
function classesView(){
 return header('Class schedule','Plan synthetic sessions, track capacity and reserve seats.','newClass','Add class')+
 '<div class="filterbar"><label for="date">Date</label><input id="date" type="date" value="'+esc(filters.date||'')+'"><button class="button secondary" data-action="clearFilters">Show all dates</button></div><div id="results">'+classRows()+'</div>';
}
function bookingRows(){
 const q=(filters.q||'').toLowerCase(),status=filters.bookingStatus||'';
 const list=state.bookings.filter(b=>[b.id,b.memberId,member(b.memberId)?.label,cls(b.classId)?.type,cls(b.classId)?.date].some(v=>String(v||'').toLowerCase().includes(q))&&(!status||b.status===status)).sort((a,b)=>{const ca=cls(a.classId),cb=cls(b.classId);return (ca.date+ca.time).localeCompare(cb.date+cb.time)});
 if(!list.length)return '<div class="empty">No bookings match these filters.</div>';
 return '<div class="table-wrap"><table><thead><tr><th scope="col">Member</th><th scope="col">Class</th><th scope="col">Schedule</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>'+list.map(b=>{const c=cls(b.classId);return '<tr><td><strong>'+esc(member(b.memberId)?.label||b.memberId)+'</strong><small>'+esc(b.id)+'</small></td><td>'+esc(c?.type)+'<small>'+esc(c?.coach)+'</small></td><td>'+esc(dateText(c.date)+' · '+c.time)+'</td><td>'+badge(b.status)+'</td><td><div class="actions">'+(b.status==='Booked'?(c.date===today()?mini('Check in','checkIn',b.id):'')+mini('Cancel','cancelBooking',b.id):'')+mini('Delete','deleteBooking',b.id,true)+'</div></td></tr>'}).join('')+'</tbody></table></div>';
}
function bookingsView(){
 return header('Booking desk','Reserve classes, manage cancellations, and record same-day check-ins.','newBooking','Reserve seat')+
 '<article class="panel">'+panelTitle('Booking records',state.bookings.length+' fictional reservations')+'<div class="toolbar"><label for="search">Search</label><input id="search" type="search" placeholder="Member label, class, date or ID" value="'+esc(filters.q||'')+'"><label for="booking-status">Status</label><select id="booking-status">'+opts([['','All booking statuses'],...BOOKING_STATUSES],filters.bookingStatus||'')+'</select></div><div id="results">'+bookingRows()+'</div></article>';
}
const pages={overview,members:membersView,classes:classesView,bookings:bookingsView};
const titles={overview:'Overview',members:'Members',classes:'Classes',bookings:'Bookings'};
function render(){const h=location.hash.slice(1),next=Object.hasOwn(pages,h)?h:'overview';if(next!==view){filters={};view=next}
 document.querySelectorAll('nav a[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=titles[view]+' · Flexdesk'; $('content').innerHTML=pages[view]();}
function write(next,msg){state=next;const saved=storeState(state,storage);render();$('notice').textContent=msg+(saved?'':' Storage is unavailable; these changes will disappear on reload.');$('notice').hidden=false;}
const field=(label,name,html,help='')=>'<div class="field"><label for="'+name+'">'+label+'</label>'+html+(help?'<small>'+help+'</small>':'')+'</div>';
const select=(name,values,value)=>'<select id="'+name+'" name="'+name+'" required>'+opts(values,value)+'</select>';
const input=(name,type,value,extra='')=>'<input id="'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'>';
function modal(title,fields,submit,label='Save',danger=false){
 $('dialog-title').textContent=title;$('fields').innerHTML=fields;$('error').hidden=true;$('submit').textContent=label;$('submit').className='button '+(danger?'danger':'primary');onSubmit=submit;$('dialog').showModal();
}
function confirm(title,message,cb,label='Confirm'){modal(title,'<p class="confirm">'+esc(message)+'</p>',cb,label,true)}
function memberEditor(id=null){
 const m=member(id)||{label:'Demo Member ',plan:PLANS[0],status:'Active'};
 modal(id?'Edit demo member':'Add demo member',field('Fictional member label','label',input('label','text',m.label,'maxlength="48"'),'Must begin with Demo Member. Never enter a real name.')+field('Plan','plan',select('plan',PLANS,m.plan))+field('Status','status',select('status',MEMBER_STATUSES,m.status)),data=>write(saveMember(state,data,id),id?'Member updated.':'Member added.'),id?'Save changes':'Add member');
}
function classEditor(id=null){
 const c=cls(id)||{type:CLASS_TYPES[0],coach:COACHES[0],date:today(),time:'10:00',capacity:10};
 modal(id?'Edit demo class':'Schedule demo class',field('Class type','type',select('type',CLASS_TYPES,c.type))+field('Fictional coach','coach',select('coach',COACHES,c.coach))+field('Date','date',input('date','date',c.date))+field('Start time','time',select('time',TIMES,c.time))+field('Capacity','capacity',input('capacity','number',c.capacity,'min="1" max="60" step="1"')),data=>write(saveClass(state,data,id),id?'Class updated.':'Class scheduled.'),id?'Save changes':'Schedule class');
}
function bookingEditor(id=null){
 const available=state.classes.filter(c=>c.date>=today()&&classCapacity(state,c.id)<c.capacity);
 const active=state.members.filter(m=>m.status==='Active');
 modal('Reserve a demo seat',field('Class','classId',select('classId',[['','Choose a class'],...sorted(available).map(c=>[c.id,c.type+' · '+dateText(c.date)+' '+c.time])],id||''))+field('Active demo member','memberId',select('memberId',[['','Choose a demo member'],...active.map(m=>[m.id,m.label])],'')),data=>write(book(state,data.classId,data.memberId),'Seat reserved.'),'Reserve seat');
}
function run(target){const {action,id}=target.dataset;
 switch(action){
  case 'newMember':memberEditor();break;
  case 'editMember':memberEditor(id);break;
  case 'deleteMember':confirm('Delete demo member','A member may be removed only when no booking records refer to them.',()=>write(deleteMember(state,id),'Member deleted.'),'Delete');break;
  case 'newClass':classEditor();break;
  case 'editClass':classEditor(id);break;
  case 'deleteClass':confirm('Delete demo class','A class may be deleted only after its booking history is removed.',()=>write(deleteClass(state,id),'Class deleted.'),'Delete');break;
  case 'book':bookingEditor(id);break;
  case 'newBooking':bookingEditor();break;
  case 'checkIn':modal('Record class check-in','<p class="confirm">Mark this reservation as checked in for this fictional class.</p>',()=>write(updateBooking(state,id,'Checked in'),'Demo check-in recorded.'),'Check in');break;
  case 'cancelBooking':confirm('Cancel reservation','The reserved seat will become available. Cancellation remains in the booking history.',()=>write(updateBooking(state,id,'Cancelled'),'Reservation cancelled.'),'Cancel reservation');break;
  case 'deleteBooking':confirm('Delete booking record','The local synthetic booking history will be removed.',()=>write(deleteBooking(state,id),'Booking deleted.'),'Delete');break;
  case 'clearFilters':filters={};render();break;
 }}
$('content').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)run(b)});
$('content').addEventListener('input',e=>{if(e.target.id==='search'){filters.q=e.target.value;$('results').innerHTML=view==='members'?membersRows():bookingRows()}});
$('content').addEventListener('change',e=>{const id=e.target.id;if(id==='date'){filters.date=e.target.value;$('results').innerHTML=classRows()}else if(id==='member-status'){filters.memberStatus=e.target.value;$('results').innerHTML=membersRows()}else if(id==='booking-status'){filters.bookingStatus=e.target.value;$('results').innerHTML=bookingRows()}});
$('form').addEventListener('submit',e=>{e.preventDefault();try{onSubmit?.(Object.fromEntries(new FormData(e.target)));$('dialog').close()}catch(error){$('error').textContent=error.message;$('error').hidden=false}});
$('close').addEventListener('click',()=>$('dialog').close());$('cancel').addEventListener('click',()=>$('dialog').close());
$('reset').addEventListener('click',()=>confirm('Reset demo workspace','Replace all local demo changes with the original synthetic records.',()=>write(seed(),'Demo workspace reset.'),'Reset data'));
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});render();
