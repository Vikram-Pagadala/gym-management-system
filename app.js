import {validRange,periodLabel,printReport} from './report-tools.mjs?v=20270104-reports';
import {PLANS,MEMBER_STATUSES,CLASS_TYPES,COACHES,BOOKING_STATUSES,TIMES,today,seed,readState,storeState,saveMember,deleteMember,saveClass,deleteClass,book,updateBooking,deleteBooking,classCapacity,metrics,RENEWAL_TERMS,renewMember,membershipDue,weeklySeries,attendanceRows,capacityRows,capacityCSV,dashboardCharts} from './model.js?v=20270104-reports';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
let state=readState(storage),view='',filters={},onSubmit;
window.workspaceSearchRecords=()=>[...state.members.map(r=>({label:r.label+' · '+r.id,route:'#members'})),...state.classes.map(r=>({label:r.type+' · '+r.date+' '+r.time,route:'#classes'}))];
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
function chartRows(rows,total){
 return rows.map((r,i)=>'<div class="chart-row"><span>'+esc(r.label)+'</span><div class="chart-track" aria-hidden="true"><i class="tone-'+i+'" style="width:'+(total?r.value/total*100:0)+'%"></i></div><strong>'+r.value+'</strong></div>').join('');
}
function historyChart(records){return '<article class="panel apple-history"><h2>Class trends</h2><p>Seven-day sample schedule</p>'+Array.from({length:7},(_,i)=>{const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()-6+i);const key=today(d);return '<div class="chart-row"><span>'+key+'</span><strong>'+records.filter(r=>r.date===key).length+'</strong></div>'}).join('')+'</article>';}
function gymCharts(){
 const d=dashboardCharts(state), memberTotal=d.members.reduce((sum,r)=>sum+r.value,0), bookingTotal=d.bookings.reduce((sum,r)=>sum+r.value,0),capacity=d.capacity;
 const panel=(title,sub,body)=>'<article class="insight-card"><h2>'+title+'</h2><p>'+sub+'</p>'+body+'</article>';
 return '<section class="insights" aria-label="Club analytics">'+
 panel('Membership status','All current sample members',memberTotal?chartRows(d.members,memberTotal):'<p class="chart-empty">No member records.</p>')+
 panel('Reservation outcomes','All local booking records',bookingTotal?chartRows(d.bookings,bookingTotal):'<p class="chart-empty">No booking records.</p>')+
 panel('Today’s seat capacity',capacity.total?'Reserved '+capacity.reserved+' of '+capacity.total+' seats':'No sessions today',capacity.total?chartRows([{label:'Reserved',value:capacity.reserved},{label:'Available',value:capacity.available}],capacity.total):'<p class="chart-empty">Schedule a class to track seats.</p>')+'</section>';
}
function overview(){
 const m=metrics(state);const todays=sorted(state.classes.filter(c=>c.date===today()));
 const due=membershipDue(state,30).length; const prev=new Date(today()+'T12:00:00');prev.setDate(prev.getDate()-1);const prior=today(prev);const previousClasses=state.classes.filter(c=>c.date===prior).length;
 const planCounts=PLANS.map(p=>'<div class="plan-card"><strong>'+state.members.filter(m=>m.plan===p&&m.status==='Active').length+'</strong><span>'+p+'</span></div>').join('');
 return '<section class="dashboard-hero"><div><p class="eyebrow">FLEXDESK / DAILY CLUB OPS</p><h1>Club overview</h1><p>Manage sessions, member availability and check-ins · '+esc(dateText(today()))+'</p><button class="button primary" data-action="newClass">+ Schedule class</button></div><img src="dashboard-art.svg" alt="" width="600" height="300"></section>'+
 '<section class="grid4" aria-label="Club metrics">'+stat('Active members',m.active,m.members+' total sample members')+stat('Classes today',m.classes,'Scheduled sessions · '+previousClasses+' yesterday')+stat('Seats reserved',m.reserved,m.seats+' total capacity')+stat('Checked in',m.checkedIn,'Today’s class attendances')+'</section>'+
 historyChart(state.classes)+gymCharts()+operationsFlow()+
 workflowGrid(due)+
 '<div class="split"><article class="panel">'+panelTitle('Today’s class schedule','Capacity and sample coach assignments','<a class="link" href="#classes">View all →</a>')+'<div class="body">'+(todays.length?todays.map(c=>'<div class="metric-label" style="font-size:13px;gap:10px"><strong>'+esc(c.time+' · '+c.type)+'</strong><span>'+esc(c.coach)+'</span></div>'+track(classCapacity(state,c.id),c.capacity)).join(''):'<div class="empty">No classes today.</div>')+'</div></article><div><article class="panel">'+panelTitle('Membership mix','Active members by sample plan','<a class="link" href="#members">Directory →</a>')+'<div class="body plan-cards" style="margin-top:0">'+planCounts+'</div></article><article class="dark-callout"><small>CLUB OPERATIONS / 01</small><h2>One workspace for your club.</h2><p>Reserve seats, record a check-in, and review membership availability using sample data. No payments or health tracking.</p><a href="#bookings">Manage bookings →</a></article></div></div>';
}
function membersRows(){
 const q=(filters.q||'').toLowerCase(),f=filters.memberStatus||'';
 const rows=state.members.filter(m=>(m.label+' '+m.id).toLowerCase().includes(q)&&(!f||m.status===f));
 if(!rows.length)return '<div class="empty">No members match these filters.</div>';
 return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Member label</th><th scope="col">Plan</th><th scope="col">Membership</th><th scope="col">Expiry</th><th scope="col">Current reservations</th><th scope="col">Actions</th></tr></thead><tbody>'+rows.map(m=>'<tr><td><strong>'+esc(m.label)+'</strong><small>'+esc(m.id)+'</small></td><td>'+esc(m.plan)+'</td><td>'+badge(m.status)+'</td><td>'+esc(m.expiresOn||'—')+'</td><td>'+state.bookings.filter(b=>b.memberId===m.id&&b.status==='Booked').length+'</td><td><div class="actions">'+mini('Edit','editMember',m.id)+mini('Renew','renewMember',m.id)+mini('Delete','deleteMember',m.id,true)+'</div></td></tr>').join('')+'</tbody></table></div>';
}
function membersView(){
 return header('Member directory','Manage sample administrative labels, plan types and membership status.','newMember','Add member')+
 '<article class="panel">'+panelTitle('Members',state.members.length+' member records')+'<div class="toolbar"><label for="search">Search</label><input id="search" type="search" placeholder="Member label or ID" value="'+esc(filters.q||'')+'"><label for="member-status">Status</label><select id="member-status">'+opts([['','All memberships'],...MEMBER_STATUSES],filters.memberStatus||'')+'</select></div><div id="results">'+membersRows()+'</div></article>'+
 '<div class="plan-summary"><h2 style="font-size:18px">Membership plans</h2><p style="font-size:13px;color:var(--muted)">Organizational categories only. This workspace does not manage payments, renewal billing or membership fees.</p><div class="plan-cards">'+PLANS.map(p=>'<div class="plan-card"><strong>'+state.members.filter(m=>m.plan===p).length+'</strong><span>'+p+' members</span></div>').join('')+'</div></div>';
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
 '<div class="filterbar"><button class="button secondary" data-action="weeklySeries">+ Weekly class series</button><label for="date">Date</label><input id="date" type="date" value="'+esc(filters.date||'')+'"><button class="button secondary" data-action="clearFilters">Show all dates</button></div><div id="results">'+classRows()+'</div>';
}
function bookingRows(){
 const q=(filters.q||'').toLowerCase(),status=filters.bookingStatus||'';
 const list=state.bookings.filter(b=>[b.id,b.memberId,member(b.memberId)?.label,cls(b.classId)?.type,cls(b.classId)?.date].some(v=>String(v||'').toLowerCase().includes(q))&&(!status||b.status===status)).sort((a,b)=>{const ca=cls(a.classId),cb=cls(b.classId);return (ca.date+ca.time).localeCompare(cb.date+cb.time)});
 if(!list.length)return '<div class="empty">No bookings match these filters.</div>';
 return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Member</th><th scope="col">Class</th><th scope="col">Schedule</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>'+list.map(b=>{const c=cls(b.classId);return '<tr><td><strong>'+esc(member(b.memberId)?.label||b.memberId)+'</strong><small>'+esc(b.id)+'</small></td><td>'+esc(c?.type)+'<small>'+esc(c?.coach)+'</small></td><td>'+esc(dateText(c.date)+' · '+c.time)+'</td><td>'+badge(b.status)+'</td><td><div class="actions">'+(b.status==='Booked'?(c.date===today()?mini('Check in','checkIn',b.id):'')+mini('Cancel','cancelBooking',b.id):'')+mini('Delete','deleteBooking',b.id,true)+'</div></td></tr>'}).join('')+'</tbody></table></div>';
}
function bookingsView(){
 return header('Booking desk','Reserve classes, manage cancellations, and record same-day check-ins.','newBooking','Reserve seat')+
 '<article class="panel">'+panelTitle('Booking records',state.bookings.length+' sample reservations')+'<div class="toolbar"><label for="search">Search</label><input id="search" type="search" placeholder="Member label, class, date or ID" value="'+esc(filters.q||'')+'"><label for="booking-status">Status</label><select id="booking-status">'+opts([['','All booking statuses'],...BOOKING_STATUSES],filters.bookingStatus||'')+'</select></div><div id="results">'+bookingRows()+'</div></article>';
}
function workflowGrid(due){
 const cards=[
 ['member operations','Create member','newMember','Add a sample label'],
 ['member operations','Directory','#members','Edit, search and manage status'],
 ['membership desk','Renew membership','#memberships',due+' due within 30 days'],
 ['membership desk','Renewal history','#memberships','Review recorded extensions'],
 ['class desk','Schedule class','newClass','Create a session'],
 ['class desk','Weekly series','weeklySeries','Schedule 2–12 recurring sessions'],
 ['booking desk','Reserve seat','newBooking','Create a capacity-checked booking'],
 ['booking desk','Bookings & check-ins','#bookings','Manage, cancel and check in'],
 ['reporting','Attendance history','#attendance','Filter checked-in visits'],
 ['reporting','Capacity report','#reports','Review and export CSV'],
 ];
 return '<section class="workflow-section"><div class="panel-title"><div><h2>Core workflows</h2><p>Ten shortcuts to supported club tasks</p></div></div><div class="workflow-grid">'+cards.map(([section,title,link,desc])=>link.startsWith('#')?'<a class="workflow" href="'+link+'"><small>'+section+'</small><strong>'+title+'</strong><span>'+desc+' →</span></a>':'<button class="workflow" data-action="'+link+'"><small>'+section+'</small><strong>'+title+'</strong><span>'+desc+' →</span></button>').join('')+'</div></section>';
}
function membershipRows(){
 const list=filters.due==='all'?[...state.members].sort((a,b)=>a.expiresOn.localeCompare(b.expiresOn)):membershipDue(state,Number(filters.due||30));
 if(!list.length)return '<div class="empty">No memberships due in this window. Select All memberships for the full directory.</div>';
 return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Member</th><th scope="col">Plan</th><th scope="col">Status</th><th scope="col">Expiry date</th><th scope="col">Action</th></tr></thead><tbody>'+list.map(m=>'<tr><td><strong>'+esc(m.label)+'</strong><small>'+esc(m.id)+'</small></td><td>'+esc(m.plan)+'</td><td>'+badge(m.status)+'</td><td>'+esc(m.expiresOn)+'</td><td>'+mini('Renew','renewMember',m.id)+'</td></tr>').join('')+'</tbody></table></div>';
}
function membershipsView(){
 const history=[...(state.renewals||[])].reverse();
 return header('Membership desk','Monitor upcoming expirations, extend synthetic plans, and review renewal history.')+
 '<div class="grid4">'+stat('Due this week',membershipDue(state,7).length,'Includes overdue')+stat('Due in 30 days',membershipDue(state,30).length,'Includes overdue')+stat('Recorded renewals',history.length,'Sample term extensions')+stat('Plans',PLANS.length,'Non-financial membership types')+'</div>'+
 '<article class="panel" style="margin-top:18px">'+panelTitle('Expiry tracker','Dates are inclusive; renewals extend the current term or restart from today.')+'<div class="toolbar"><label for="due">Renewal window</label><select id="due">'+opts([['7','Next 7 days'],['30','Next 30 days'],['90','Next 90 days'],['all','All memberships']],filters.due||'30')+'</select></div><div id="results">'+membershipRows()+'</div></article>'+
 '<article class="panel" style="margin-top:18px">'+panelTitle('Renewal history','Local record of each sample membership extension')+(history.length?'<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Member</th><th scope="col">Renewed on</th><th scope="col">Term</th><th scope="col">Previous expiry</th><th scope="col">New expiry</th></tr></thead><tbody>'+history.map(r=>'<tr><td>'+esc(member(r.memberId)?.label||r.memberId)+'<small>'+esc(r.id)+'</small></td><td>'+esc(r.renewedOn)+'</td><td>'+r.term+' days</td><td>'+esc(r.previousExpiry||'None')+'</td><td>'+esc(r.expiresOn)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No renewals yet. Renew a sample membership to record its first extension.</div>')+'</article>';
}
function dateFilters(){return '<div class="toolbar report-tools"><label for="start">From</label><input id="start" type="date" value="'+esc(filters.start||'')+'"><label for="end">To</label><input id="end" type="date" value="'+esc(filters.end||'')+'"><button class="button secondary" data-action="clearFilters">Clear range</button></div>'}
function attendanceResults(){
 const rows=attendanceRows(state,filters.start,filters.end,filters.attendanceMember);
 return rows.length?'<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Member</th><th scope="col">Class</th><th scope="col">Check-in date</th><th scope="col">Class start</th><th scope="col">Booking ID</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><strong>'+esc(r.memberLabel)+'</strong></td><td>'+esc(r.classType)+'</td><td>'+esc(r.date)+'</td><td>'+esc(r.time)+'</td><td>'+esc(r.bookingId)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No check-ins match this filter. Record a same-day check-in from Bookings.</div>';
}
function attendanceView(){
 return header('Attendance history','Filter recorded synthetic check-ins by member and date. Each visit appears once.')+
 '<article class="panel">'+panelTitle('Check-in log','Sample class attendance, not physical activity or health metrics.','<a class="link" href="#bookings">Booking desk →</a>')+dateFilters()+'<div class="toolbar"><label for="attendance-member">Member</label><select id="attendance-member">'+opts([['','All members'],...state.members.map(m=>[m.id,m.label])],filters.attendanceMember||'')+'</select></div><div id="results">'+attendanceResults()+'</div></article>';
}
function reportResults(){
 const rows=capacityRows(state,filters.start,filters.end),totals=rows.reduce((n,r)=>({capacity:n.capacity+r.capacity,reserved:n.reserved+r.reserved,checkedIn:n.checkedIn+r.checkedIn,cancelled:n.cancelled+r.cancelled}),{capacity:0,reserved:0,checkedIn:0,cancelled:0});
 return '<p class="report-period">Period: '+esc(periodLabel(filters.start,filters.end))+' (inclusive)</p><div class="report-stats">'+stat('Total seats',totals.capacity,'Across filtered classes')+stat('Reservations',totals.reserved,'Booked and checked in')+stat('Check-ins',totals.checkedIn,'Recorded attendance')+stat('Cancellations',totals.cancelled,'Retained booking records')+'</div>'+
 (rows.length?'<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Class</th><th scope="col">Date and time</th><th scope="col">Capacity</th><th scope="col">Reserved</th><th scope="col">Checked in</th><th scope="col">Cancelled</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><strong>'+esc(r.type)+'</strong><small>'+esc(r.coach)+'</small></td><td>'+esc(r.date+' · '+r.time)+'</td><td>'+r.capacity+'</td><td>'+r.reserved+'</td><td>'+r.checkedIn+'</td><td>'+r.cancelled+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">No class rows match the date range. Clear the range or schedule a class.</div>');
}
function reportsView(){
 return header('Reports &amp; exports','Analyze reservations, attendance and cancellations by sample class.')+
 '<article class="panel">'+panelTitle('Class utilization report','Download the filtered non-personal operational summary as CSV.','<div class="report-tools"><button class="button primary" data-action="exportReport">↓ Download CSV</button><button class="button secondary" data-action="printReport">Print / Save as PDF</button></div>')+dateFilters()+'<div id="results">'+reportResults()+'</div></article>';
}
function exportReport(){
 try{validRange(filters.start,filters.end)}catch(e){$('notice').textContent=e.message;$('notice').hidden=false;return}
 const blob=new Blob([capacityCSV(state,filters.start,filters.end)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='flexdesk-capacity-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $('notice').textContent='Synthetic class capacity report downloaded.';$('notice').hidden=false;
}
function operationsFlow(){return "<section class=\"flow-card\"><h2>Operations workflow</h2><p>Navigate the end-to-end workflow using the available records and tools.</p><ol class=\"flow-steps\"><li><a href=\"#members\"><span>1</span>Add member</a></li><li><a href=\"#classes\"><span>2</span>Schedule class</a></li><li><a href=\"#bookings\"><span>3</span>Reserve seat</a></li><li><a href=\"#bookings\"><span>4</span>Check in</a></li><li><a href=\"#attendance\"><span>5</span>Review attendance</a></li></ol></section>";}
function locationView(){return header("Club floor plan","Illustrative club layout \u2014 not a real venue address or active navigation map.")+"<article class=\"location-plan\"><div class=\"location-plan-grid\"><a href=\"#members\">Reception<span>Open workspace \u2192</span></a><a href=\"#classes\">Group studio<span>Open workspace \u2192</span></a><a href=\"#classes\">Training area<span>Open workspace \u2192</span></a><div class=\"map-hall\">Central corridor</div><a href=\"#bookings\">Check-in desk<span>Open workspace \u2192</span></a><a href=\"#memberships\">Member services<span>Open workspace \u2192</span></a><a href=\"#overview\">Main entrance<span>Open workspace \u2192</span></a></div><p class=\"map-caption\">Illustrative club layout \u2014 not a real venue address or active navigation map.</p></article><div class=\"flow-card\"><h2>Ready to schedule?</h2><p>Book a local sample record from the scheduling workspace. No request reaches a real facility.</p><a class=\"button primary\" href=\"#bookings\">Reserve a class \u2192</a></div>";}
const pages={overview,locations:locationView,members:membersView,classes:classesView,bookings:bookingsView,memberships:membershipsView,attendance:attendanceView,reports:reportsView};
const titles={overview:'Overview',locations:'Club map',members:'Members',classes:'Classes',bookings:'Bookings',memberships:'Membership desk',attendance:'Attendance',reports:'Reports & exports'};
function render(){const h=location.hash.slice(1),next=Object.hasOwn(pages,h)?h:'overview';if(next!==view){filters={};view=next}
 document.querySelectorAll('nav a[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=titles[view]+' · Flexdesk'; $('content').innerHTML=pages[view]();}
function write(next,msg){state=next;const saved=storeState(state,storage);render();$('notice').textContent=msg+(saved?'':' Storage is unavailable; these changes will disappear on reload.');$('notice').hidden=false;globalThis.PortfolioMotion?.feedback($('notice'),saved?'success':'info');}
const field=(label,name,html,help='')=>'<div class="field"><label for="'+name+'">'+label+'</label>'+html+(help?'<small>'+help+'</small>':'')+'</div>';
const select=(name,values,value)=>'<select id="'+name+'" name="'+name+'" required>'+opts(values,value)+'</select>';
const input=(name,type,value,extra='')=>'<input id="'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'>';
function modal(title,fields,submit,label='Save',danger=false){
 $('dialog-title').textContent=title;$('fields').innerHTML=fields;$('error').hidden=true;$('submit').textContent=label;$('submit').className='button '+(danger?'danger':'primary');onSubmit=submit;$('dialog').showModal();
}
function confirm(title,message,cb,label='Confirm'){modal(title,'<p class="confirm">'+esc(message)+'</p>',cb,label,true)}
function memberEditor(id=null){
 const m=member(id)||{label:'Demo Member ',plan:PLANS[0],status:'Active',expiresOn:''};
 modal(id?'Edit member':'Add member',field('Sample member label','label',input('label','text',m.label,'maxlength="48"'),'Must begin with Demo Member. Never enter a real name.')+field('Plan','plan',select('plan',PLANS,m.plan))+field('Status','status',select('status',MEMBER_STATUSES,m.status))+field('Expiry date (optional for new member)','expiresOn','<input id="expiresOn" name="expiresOn" type="date" value="'+esc(m.expiresOn||'')+'">','Defaults to 30 days for new demo members.'),data=>write(saveMember(state,data,id),id?'Member updated.':'Member added.'),id?'Save changes':'Add member');
}
function renewalEditor(id){
 const m=member(id);modal('Renew '+m.label,field('Term','term',select('term',RENEWAL_TERMS.map(n=>[String(n),n+' days']),'30'))+'<p class="confirm">A sample renewal extends the existing term (or restarts from today if overdue) and records history. No payment occurs.</p>',data=>write(renewMember(state,id,Number(data.term)),'Demo membership renewed.'),'Renew membership');
}
function seriesEditor(){
 modal('Schedule weekly series',field('Class type','type',select('type',CLASS_TYPES,CLASS_TYPES[0]))+field('Sample coach','coach',select('coach',COACHES,COACHES[0]))+field('First date','date',input('date','date',today()))+field('Start time','time',select('time',TIMES,'10:00'))+field('Capacity','capacity',input('capacity','number',10,'min="1" max="60" step="1"'))+field('Number of repeat sessions','weeks',input('weeks','number',4,'min="2" max="12" step="1"'),'One session per week, including the first date.'),data=>write(weeklySeries(state,data,Number(data.weeks)),'Weekly class series scheduled.'),'Create series');
}
function classEditor(id=null){
 const c=cls(id)||{type:CLASS_TYPES[0],coach:COACHES[0],date:today(),time:'10:00',capacity:10};
 modal(id?'Edit class':'Schedule class',field('Class type','type',select('type',CLASS_TYPES,c.type))+field('Sample coach','coach',select('coach',COACHES,c.coach))+field('Date','date',input('date','date',c.date))+field('Start time','time',select('time',TIMES,c.time))+field('Capacity','capacity',input('capacity','number',c.capacity,'min="1" max="60" step="1"')),data=>write(saveClass(state,data,id),id?'Class updated.':'Class scheduled.'),id?'Save changes':'Schedule class');
}
function bookingEditor(id=null){
 const available=state.classes.filter(c=>c.date>=today()&&classCapacity(state,c.id)<c.capacity);
 const active=state.members.filter(m=>m.status==='Active');
 modal('Reserve seat',field('Class','classId',select('classId',[['','Choose a class'],...sorted(available).map(c=>[c.id,c.type+' · '+dateText(c.date)+' '+c.time])],id||''))+field('Active member','memberId',select('memberId',[['','Choose a member'],...active.map(m=>[m.id,m.label])],'')),data=>write(book(state,data.classId,data.memberId),'Seat reserved.'),'Reserve seat');
}
function run(target){const {action,id}=target.dataset;
 switch(action){
  case 'newMember':memberEditor();break;
  case 'editMember':memberEditor(id);break;
  case 'renewMember':renewalEditor(id);break;
  case 'weeklySeries':seriesEditor();break;
  case 'exportReport':exportReport();break;
  case 'printReport':printReport('Flexdesk · Class utilization report',$('results'));break;
  case 'deleteMember':confirm('Delete member','A member may be removed only when no booking records refer to them.',()=>write(deleteMember(state,id),'Member deleted.'),'Delete');break;
  case 'newClass':classEditor();break;
  case 'editClass':classEditor(id);break;
  case 'deleteClass':confirm('Delete class','A class may be deleted only after its booking history is removed.',()=>write(deleteClass(state,id),'Class deleted.'),'Delete');break;
  case 'book':bookingEditor(id);break;
  case 'newBooking':bookingEditor();break;
  case 'checkIn':modal('Record class check-in','<p class="confirm">Mark this reservation as checked in for this sample class.</p>',()=>write(updateBooking(state,id,'Checked in'),'Check-in recorded.'),'Check in');break;
  case 'cancelBooking':confirm('Cancel reservation','The reserved seat will become available. Cancellation remains in the booking history.',()=>write(updateBooking(state,id,'Cancelled'),'Reservation cancelled.'),'Cancel reservation');break;
  case 'deleteBooking':confirm('Delete booking record','The local synthetic booking history will be removed.',()=>write(deleteBooking(state,id),'Booking deleted.'),'Delete');break;
  case 'clearFilters':filters={};render();break;
 }}
$('content').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)run(b)});
$('content').addEventListener('input',e=>{if(e.target.id==='search'){filters.q=e.target.value;$('results').innerHTML=view==='members'?membersRows():bookingRows()}});
$('content').addEventListener('change',e=>{const id=e.target.id;if(id==='date'){filters.date=e.target.value;$('results').innerHTML=classRows()}else if(id==='member-status'){filters.memberStatus=e.target.value;$('results').innerHTML=membersRows()}else if(id==='booking-status'){filters.bookingStatus=e.target.value;$('results').innerHTML=bookingRows()}else if(id==='due'){filters.due=e.target.value;$('results').innerHTML=membershipRows()}else if(id==='attendance-member'){filters.attendanceMember=e.target.value;$('results').innerHTML=attendanceResults()}else if(id==='start'||id==='end'){const next={...filters,[id]:e.target.value};try{validRange(next.start,next.end);filters=next;$('results').innerHTML=view==='attendance'?attendanceResults():reportResults()}catch(error){e.target.value=filters[id]||'';$('notice').textContent=error.message;$('notice').hidden=false}}});
$('form').addEventListener('submit',e=>{e.preventDefault();try{onSubmit?.(Object.fromEntries(new FormData(e.target)));$('dialog').close()}catch(error){$('error').textContent=error.message;$('error').hidden=false}});
$('close').addEventListener('click',()=>$('dialog').close());$('cancel').addEventListener('click',()=>$('dialog').close());
$('reset').addEventListener('click',()=>confirm('Reset workspace','Replace all local changes with the original synthetic records.',()=>write(seed(),'Workspace reset.'),'Reset data'));
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});render();
