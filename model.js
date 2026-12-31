export const PLANS=['Starter','Flex','Unlimited'];
export const MEMBER_STATUSES=['Active','Paused','Expired'];
export const CLASS_TYPES=['Mobility','Indoor cycling','Strength circuit','Yoga basics','Core workshop'];
export const COACHES=['Demo Coach A','Demo Coach B','Demo Coach C'];
export const BOOKING_STATUSES=['Booked','Checked in','Cancelled'];
export const KEY='flexdesk-demo-v1';
export const RENEWAL_TERMS=[30,90,365];
const clone=s=>JSON.parse(JSON.stringify(s));
const require=(condition,message)=>{if(!condition)throw Error(message)};
export function today(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
export function addDays(value,n){const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+n);return today(d)}
function offset(n){return addDays(today(),n)}
function dateValid(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;let d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===v}
export function seed(){
 const members=Array.from({length:8},(_,i)=>({id:'MB-'+(1001+i),label:'Demo Member '+String(i+1).padStart(2,'0'),plan:PLANS[i%3],status:i===6?'Paused':i===7?'Expired':'Active',expiresOn:offset(i===7?-4:([4,8,18,28,45,60,15][i]))}));
 const classes=[
  ['Indoor cycling',0,0,'07:00',12],
  ['Mobility',1,0,'09:00',10],
  ['Strength circuit',2,0,'17:30',8],
  ['Yoga basics',0,1,'08:30',10],
  ['Core workshop',1,1,'17:00',8],
 ].map(([type,coach,day,time,capacity],i)=>({id:'CL-'+(1001+i),type,coach:COACHES[coach],date:offset(day),time,capacity}));
 const bookings=[[0,0,'Checked in'],[0,1,'Booked'],[0,2,'Booked'],[1,3,'Checked in'],[2,4,'Booked'],[2,5,'Booked'],[3,2,'Booked']]
 .map(([c,m,status],i)=>({id:'BK-'+(1001+i),classId:classes[c].id,memberId:members[m].id,status,...(status==='Checked in'?{checkedInOn:classes[c].date}:{})}));
 return {version:1,nextMember:1009,nextClass:1006,nextBooking:1008,nextRenewal:1001,members,classes,bookings,renewals:[]};
}
export function readState(storage){try {const s=JSON.parse(storage.getItem(KEY)||'null');if(s?.version===1&&Array.isArray(s.members)&&Array.isArray(s.classes)&&Array.isArray(s.bookings)&&['nextMember','nextClass','nextBooking'].every(k=>Number.isInteger(s[k])))return {...s,members:s.members.map(m=>({...m,expiresOn:dateValid(m.expiresOn)?m.expiresOn:offset(m.status==='Expired'?-1:30)})),bookings:s.bookings.map(b=>({...b,...(b.status==='Checked in'&&!b.checkedInOn?{checkedInOn:s.classes.find(c=>c.id===b.classId)?.date}:{})})),renewals:Array.isArray(s.renewals)?s.renewals:[],nextRenewal:Number.isInteger(s.nextRenewal)?s.nextRenewal:1001}}catch{}return seed()}
export function storeState(state,storage){try{storage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
export function saveMember(state,input,id=null){
 const s=clone(state),label=String(input.label||'').trim();
 require(/^Demo Member [A-Za-z0-9 -]{1,35}$/.test(label),'Use a sample label beginning with "Demo Member ".');
 require(PLANS.includes(input.plan),'Choose a membership plan.'); require(MEMBER_STATUSES.includes(input.status),'Choose a valid membership status.');
 require(!s.members.some(m=>m.label.toLowerCase()===label.toLowerCase()&&m.id!==id),'That demo label is already in the directory.');
 if(id)require(s.members.some(m=>m.id===id),'Unknown member.');
 // Pausing membership cannot silently cancel outstanding reservations.
 if(id&&input.status!=='Active')require(!s.bookings.some(b=>b.memberId===id&&b.status==='Booked'),'Cancel this member’s reservations before pausing or expiring membership.');
 const expiresOn=input.expiresOn||s.members.find(m=>m.id===id)?.expiresOn||offset(30);
 require(dateValid(expiresOn),'Choose a valid membership expiry date.');
 const entry={id:id||'MB-'+s.nextMember++,label,plan:input.plan,status:input.status,expiresOn};
 if(id)s.members=s.members.map(m=>m.id===id?entry:m);else s.members.push(entry);return s;
}
export function deleteMember(state,id){
 require(state.members.some(m=>m.id===id),'Unknown member.');require(!state.bookings.some(b=>b.memberId===id),'Remove this member’s booking history before deleting.');
 const s=clone(state);require(!s.renewals?.some(r=>r.memberId===id),'Membership renewal history refers to this member.');s.members=s.members.filter(m=>m.id!==id);return s;
}
export function classCapacity(state,id){return state.bookings.filter(b=>b.classId===id&&b.status!=='Cancelled').length}
export function saveClass(state,input,id=null){
 const s=clone(state),capacity=Number(input.capacity);
 require(CLASS_TYPES.includes(input.type),'Choose a sample class type.');
 require(COACHES.includes(input.coach),'Choose a sample coach.');
 require(dateValid(input.date),'Choose a valid date.');
 require(/^([01]\d|2[0-3]):(00|30)$/.test(input.time),'Choose a 30-minute time slot.');
 require(Number.isInteger(capacity)&&capacity>=1&&capacity<=60,'Capacity must be 1–60.');
 require(!s.classes.some(c=>c.id!==id&&c.date===input.date&&c.time===input.time&&c.coach===input.coach),'This coach has a class in that slot.');
 if(id){const old=s.classes.find(c=>c.id===id);require(old,'Unknown class.');require(classCapacity(s,id)<=capacity,'Capacity is below existing reservations.');if(s.bookings.some(b=>b.classId===id&&b.status!=='Cancelled'))require(old.date===input.date&&old.time===input.time,'Cancel existing reservations before moving the class.');}
 const c={id:id||'CL-'+s.nextClass++,type:input.type,coach:input.coach,date:input.date,time:input.time,capacity};
 if(id)s.classes=s.classes.map(x=>x.id===id?c:x);else s.classes.push(c);return s;
}
export function deleteClass(state,id){require(state.classes.some(c=>c.id===id),'Unknown class.');require(!state.bookings.some(b=>b.classId===id),'Remove this class’s booking history first.');const s=clone(state);s.classes=s.classes.filter(c=>c.id!==id);return s}
export function book(state,classId,memberId){
 const s=clone(state),c=s.classes.find(c=>c.id===classId),m=s.members.find(m=>m.id===memberId);
 require(c,'Unknown class.');require(m?.status==='Active','Only active demo members can book.');require(c.date>=today(),'Cannot reserve a past class.');require(!m.expiresOn||c.date<=m.expiresOn,'Membership expires before this class; renew it before booking.');
 require(classCapacity(s,classId)<c.capacity,'This class is full.');
 require(!s.bookings.some(b=>b.classId===classId&&b.memberId===memberId&&b.status!=='Cancelled'),'This member already has a reservation.');
 require(!s.bookings.some(b=>{const other=s.classes.find(x=>x.id===b.classId);return b.memberId===memberId&&b.status!=='Cancelled'&&other?.date===c.date&&other?.time===c.time;}),'This member has another class in that slot.');
 s.bookings.push({id:'BK-'+s.nextBooking++,classId,memberId,status:'Booked'});return s;
}
export function updateBooking(state,id,status){
 const s=clone(state),b=s.bookings.find(b=>b.id===id);require(b,'Unknown booking.');require(['Cancelled','Checked in'].includes(status),'Invalid action.');require(b.status==='Booked','Only booked reservations can be checked in or cancelled.');
 if(status==='Checked in'){const m=s.members.find(m=>m.id===b.memberId);require(m?.status==='Active','Membership must be active.');require(!m.expiresOn||m.expiresOn>=today(),'Membership has expired; renew before checking in.');require(s.classes.find(c=>c.id===b.classId)?.date===today(),'Check-in is available on the class date only.')}
 b.status=status;if(status==='Checked in')b.checkedInOn=today();return s;
}
export function deleteBooking(state,id){require(state.bookings.some(b=>b.id===id),'Unknown booking.');const s=clone(state);s.bookings=s.bookings.filter(b=>b.id!==id);return s}
export function metrics(state,date=today()){
 const c=state.classes.filter(x=>x.date===date), ids=new Set(c.map(x=>x.id));
 const b=state.bookings.filter(x=>ids.has(x.classId)&&x.status!=='Cancelled');
 return {members:state.members.length,active:state.members.filter(m=>m.status==='Active').length,classes:c.length,reserved:b.length,checkedIn:b.filter(x=>x.status==='Checked in').length,seats:c.reduce((n,v)=>n+v.capacity,0)};
}
export const TIMES=Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));

export function renewMember(state,id,term,date=today()){
 const s=clone(state), m=s.members.find(m=>m.id===id);
 require(m,'Unknown member.');require(RENEWAL_TERMS.includes(Number(term)),'Choose a renewal duration.');require(dateValid(date),'Invalid renewal date.');
 const prior=m.expiresOn; const start=prior&&prior>=date?prior:date;
 m.expiresOn=addDays(start,Number(term));m.status='Active';
 s.renewals??=[];s.nextRenewal??=1001;s.renewals.push({id:'RN-'+s.nextRenewal++,memberId:id,renewedOn:date,previousExpiry:prior||null,expiresOn:m.expiresOn,term:Number(term)});
 return s;
}
export function membershipDue(state,days=30,date=today()){
 const limit=addDays(date,days);return state.members.filter(m=>m.expiresOn<=limit).sort((a,b)=>a.expiresOn.localeCompare(b.expiresOn));
}
export function weeklySeries(state,input,weeks){
 require(Number.isInteger(Number(weeks))&&Number(weeks)>=2&&Number(weeks)<=12,'Choose 2–12 weekly sessions.');
 require(dateValid(input.date),'Choose a valid start date.');
 let next=state;for(let i=0;i<Number(weeks);i++)next=saveClass(next,{...input,date:addDays(input.date,i*7)});
 return next;
}
export function attendanceRows(state,start='',end='',memberId=''){
 return state.bookings.filter(b=>b.status==='Checked in'&&(!memberId||b.memberId===memberId)).map(b=>({
   bookingId:b.id,memberLabel:state.members.find(m=>m.id===b.memberId)?.label,classType:state.classes.find(c=>c.id===b.classId)?.type,date:b.checkedInOn||state.classes.find(c=>c.id===b.classId)?.date,time:state.classes.find(c=>c.id===b.classId)?.time
 })).filter(r=>(!start||r.date>=start)&&(!end||r.date<=end)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
}
export function capacityRows(state,start='',end=''){
 return state.classes.filter(c=>(!start||c.date>=start)&&(!end||c.date<=end)).map(c=>({
  id:c.id,date:c.date,time:c.time,type:c.type,coach:c.coach,capacity:c.capacity,reserved:classCapacity(state,c.id),checkedIn:state.bookings.filter(b=>b.classId===c.id&&b.status==='Checked in').length,cancelled:state.bookings.filter(b=>b.classId===c.id&&b.status==='Cancelled').length
 })).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
export function capacityCSV(state,start='',end=''){
 const rows=capacityRows(state,start,end), header=['id','date','time','type','coach','capacity','reserved','checkedIn','cancelled'];
 function quote(v){let t=String(v??'');if(/^[\s]*[=+@-]/.test(t)||/^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 return [header.join(','),...rows.map(row=>header.map(k=>quote(row[k])).join(','))].join('\r\n')+'\r\n';
}

/** Live dashboard distribution counts, and today's available capacity. */
export function dashboardCharts(state,date=today()){
 const m=metrics(state,date);
 return {members:MEMBER_STATUSES.map(label=>({label,value:state.members.filter(row=>row.status===label).length})),bookings:BOOKING_STATUSES.map(label=>({label,value:state.bookings.filter(row=>row.status===label).length})),capacity:{reserved:m.reserved,available:Math.max(0,m.seats-m.reserved),total:m.seats}};
}
