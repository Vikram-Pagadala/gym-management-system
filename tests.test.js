import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seed,today,metrics,saveMember,deleteMember,saveClass,deleteClass,book,updateBooking,deleteBooking,classCapacity,readState,storeState,renewMember,membershipDue,weeklySeries,attendanceRows,capacityRows,capacityCSV,addDays,dashboardCharts} from './model.js';
test('synthetic seed and metrics',()=>{
 const s=seed();assert.ok(s.members.every(m=>m.label.startsWith('Demo Member ')));assert.deepEqual(metrics(s),{members:8,active:6,classes:3,reserved:6,checkedIn:2,seats:30});
});
test('member labels/status and history validation',()=>{
 let s=seed();assert.throws(()=>saveMember(s,{label:'Real User',plan:'Flex',status:'Active'}),/sample/);
 s=saveMember(s,{label:'Demo Member Test',plan:'Flex',status:'Active'});
 const m=s.members.at(-1);s=saveMember(s,{...m,label:'Demo Member New'},m.id);assert.match(s.members.at(-1).label,/New/);
 assert.throws(()=>saveMember(s,{...s.members[1],status:'Paused'},s.members[1].id),/reservations/);
 assert.throws(()=>deleteMember(s,'MB-1001'),/history/);
 s=deleteMember(s,m.id);assert.equal(s.members.length,8);
});
test('capacity and class schedule validation',()=>{
 let s=seed(),c=s.classes[0];assert.throws(()=>saveClass(s,{...c,capacity:1},c.id),/capacity is below/i);
 assert.throws(()=>saveClass(s,{...c,date:'2026-02-30'}),/valid date/);
 assert.throws(()=>saveClass(s,{...c,time:'10:15'}),/30-minute/);
 assert.throws(()=>saveClass(s,c),/coach has a class/);
 assert.throws(()=>saveClass(s,{...c,time:'15:00'},c.id),/moving the class/);
 assert.throws(()=>deleteClass(s,c.id),/booking history/);
 s=saveClass(s,{...c,time:'18:30',capacity:5});assert.equal(s.classes.length,6);
 s=deleteClass(s,s.classes.at(-1).id);assert.equal(s.classes.length,5);
});
test('reserve seat, collisions and inactive status',()=>{
 let s=seed(),c=s.classes[2];
 assert.throws(()=>book(s,c.id,'MB-1007'),/active demo/);
 assert.throws(()=>book(s,c.id,'MB-1005'),/already has a reservation/);
 s=book(s,c.id,'MB-1001');assert.equal(classCapacity(s,c.id),3);
 const newClass=saveClass(s,{...c,coach:'Demo Coach A',capacity:2}).classes.at(-1);
 s=saveClass(s,{...c,coach:'Demo Coach A',capacity:2});assert.throws(()=>book(s,newClass.id,'MB-1001'),/another class/);
 s=book(s,newClass.id,'MB-1002');s=book(s,newClass.id,'MB-1003');
 assert.throws(()=>book(s,newClass.id,'MB-1004'),/full/);
});
test('check-in and cancellation rules',()=>{
 let s=seed(),reservation=s.bookings.find(b=>b.status==='Booked'&&s.classes.find(c=>c.id===b.classId).date===today());
 s=updateBooking(s,reservation.id,'Checked in');assert.equal(s.bookings.find(b=>b.id===reservation.id).status,'Checked in');
 assert.throws(()=>updateBooking(s,reservation.id,'Cancelled'),/Only booked/);
 const future=s.bookings.find(b=>s.classes.find(c=>c.id===b.classId).date>today());assert.throws(()=>updateBooking(s,future.id,'Checked in'),/class date/);
 const old=classCapacity(s,future.classId);s=updateBooking(s,future.id,'Cancelled');assert.equal(classCapacity(s,future.classId),old-1);
 s=deleteBooking(s,future.id);assert.equal(s.bookings.find(b=>b.id===future.id),undefined);
});
test('local storage round trip and unavailable storage fallback',()=>{
 const map=new Map(),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};let s=seed();s=saveMember(s,{label:'Demo Member Z',plan:'Unlimited',status:'Active'});
 assert.equal(storeState(s,store),true);assert.deepEqual(readState(store),s);assert.equal(readState({getItem:()=>'{'}).members.length,8);
 assert.equal(storeState(s,{setItem:()=>{throw Error('disabled')}}),false);
});
test('actual app module renders all seven views with a minimal DOM contract',async()=>{
 const elements=new Map();function el(id){if(!elements.has(id))elements.set(id,{addEventListener(){},setAttribute(){},removeAttribute(){},innerHTML:'',textContent:''});return elements.get(id)}
 const events={};globalThis.document={getElementById:el,querySelectorAll:()=>[]};globalThis.location={hash:'#overview'};
 globalThis.window={localStorage:{getItem:()=>null,setItem(){}},addEventListener:(key,fn)=>events[key]=fn,scrollTo(){}};
 try{await import('./app.js');assert.match(el('content').innerHTML,/Today’s class schedule/);assert.match(el('content').innerHTML,/Membership status/);assert.match(el('content').innerHTML,/dashboard-art.svg/);assert.equal((el('content').innerHTML.match(/insight-card/g)||[]).length,3);for(const [hash,pattern] of [['#members',/Demo Member 01/],['#classes',/Indoor cycling/],['#bookings',/Booking records/],['#memberships',/Renewal history/],['#attendance',/Check-in log/],['#reports',/Download CSV/]]){location.hash=hash;events.hashchange();assert.match(el('content').innerHTML,pattern)}}finally{delete globalThis.document;delete globalThis.location;delete globalThis.window}
});

test('renewal records preserve previous expiry and active status',()=>{
 let s=seed();const m=s.members.at(-1),prior=m.expiresOn;s=renewMember(s,m.id,30);
 assert.equal(s.members.at(-1).expiresOn,addDays(today(),30));assert.equal(s.members.at(-1).status,'Active');
 assert.equal(s.renewals[0].previousExpiry,prior);assert.equal(s.renewals[0].term,30);
 const expiry=s.members.at(-1).expiresOn;s=renewMember(s,m.id,90);assert.equal(s.members.at(-1).expiresOn,addDays(expiry,90));
 assert.throws(()=>renewMember(s,m.id,15),/renewal duration/);
 assert.ok(membershipDue(s,30).every(m=>m.expiresOn<=addDays(today(),30)));
});
test('weekly series is all-or-nothing and reserves distinct dates',()=>{
 const original=seed(), template={type:'Mobility',coach:'Demo Coach C',date:addDays(today(),2),time:'12:00',capacity:10};
 const s=weeklySeries(original,template,4);
 assert.equal(s.classes.length,original.classes.length+4);assert.equal(original.classes.length,5);
 assert.deepEqual(s.classes.slice(-4).map(c=>c.date),[0,7,14,21].map(n=>addDays(template.date,n)));
 assert.throws(()=>weeklySeries(s,{...template,date:addDays(template.date,-7)},3),/coach has a class/);
 assert.equal(s.classes.length,9);
});
test('attendance and capacity reports reflect records and CSV',()=>{
 let s=seed();assert.equal(attendanceRows(s,today(),today()).length,2);
 const b=s.bookings.find(b=>b.status==='Booked'&&s.classes.find(c=>c.id===b.classId).date===today());
 s=updateBooking(s,b.id,'Checked in');assert.equal(attendanceRows(s,today(),today()).length,3);
 assert.equal(capacityRows(s,today(),today()).reduce((t,r)=>t+r.checkedIn,0),3);
 assert.match(capacityCSV(s,today(),today()),/^id,date,time,type,coach,capacity,reserved,checkedIn,cancelled/);
 assert.equal(capacityRows(s,'2099-01-01').length,0);
});
test('old local storage upgrades to expiry fields and history without losing members',()=>{
 let s=seed();delete s.renewals;delete s.nextRenewal;s.members.forEach(m=>delete m.expiresOn);
 const migrated=readState({getItem:()=>JSON.stringify(s)});
 assert.equal(migrated.members.length,s.members.length);assert.ok(migrated.members.every(m=>m.expiresOn));
 assert.deepEqual(migrated.renewals,[]);
});

test('dashboard charts reconcile state and reflect member and booking edits',()=>{
 const state=seed(),chart=dashboardCharts(state);
 assert.equal(chart.members.reduce((sum,r)=>sum+r.value,0),state.members.length);
 assert.equal(chart.bookings.reduce((sum,r)=>sum+r.value,0),state.bookings.length);
 assert.equal(chart.capacity.reserved+chart.capacity.available,chart.capacity.total);
 const next=saveMember(state,{label:'Demo Member Test Chart',plan:'Flex',status:'Active'});
 assert.equal(dashboardCharts(next).members[0].value,chart.members[0].value+1);
 const empty=dashboardCharts({...state,members:[],classes:[],bookings:[]});
 assert.equal(empty.capacity.total,0);assert.ok(empty.members.every(r=>r.value===0));
});
