export const GUIDE_KEY="flexdesk-guide-seen-v1";
export const STEPS=[
  {
    "title": "Welcome to Flexdesk",
    "body": "Use the overview to see membership activity, the daily schedule, seat capacity and attendance. The workflow cards open the available administrative actions.",
    "selector": "nav [href=\"#overview\"]"
  },
  {
    "title": "Manage membership records",
    "body": "Open Members, use Add member, then enter a sample label beginning with Demo Member. Choose a plan and status, edit the record or extend it through Renewals. Never add real names.",
    "selector": "nav [href=\"#members\"]"
  },
  {
    "title": "Plan classes and sessions",
    "body": "Open Classes. Schedule a class with the available type, coach, date, time and capacity, or use the weekly-series action to add repeated sessions.",
    "selector": "nav [href=\"#classes\"]"
  },
  {
    "title": "Reserve seats and record attendance",
    "body": "Open Bookings, reserve a seat for an active sample member in an available class, then check in or cancel the reservation. Capacity validation prevents overbooking.",
    "selector": "nav [href=\"#bookings\"]"
  },
  {
    "title": "Track membership dates",
    "body": "Open Renewals to view due and overdue membership dates and recorded extensions. Select a term to renew a sample membership; no billing or payment occurs.",
    "selector": "nav [href=\"#memberships\"]"
  },
  {
    "title": "Review attendance and reports",
    "body": "Open Attendance to filter sample check-in records. In Reports choose a date range to inspect capacity and download CSV. Reset data restores the original sample records.",
    "selector": "nav [href=\"#reports\"]"
  }
];

/** Stores only whether this quick guide has been dismissed. No personal information. */
export function initWalkthrough(doc=document, store=globalThis.localStorage) {
  const byId=id=>doc.getElementById(id);
  const dialog=byId("walkthrough-dialog"), opener=byId("walkthrough-open");
  if(!dialog || !opener || typeof dialog.showModal!=="function") return null;
  let index=0,returnFocus=opener;
  const markSeen=()=>{try{store?.setItem(GUIDE_KEY,"seen");}catch{/* optional browser storage */}};
  const render=()=>{
    const step=STEPS[index];
    byId("walkthrough-step").textContent=`Quick guide · Step ${index+1} of ${STEPS.length}`;
    byId("walkthrough-title").textContent=step.title;
    byId("walkthrough-body").textContent=step.body;
    byId("walkthrough-progress").style.width=`${(index+1)/STEPS.length*100}%`;
    byId("walkthrough-back").disabled=index===0;
    byId("walkthrough-next").textContent=index===STEPS.length-1?"Finish":"Next";
  };
  const open=()=>{index=0;returnFocus=opener;render();if(!dialog.open)dialog.showModal();byId("walkthrough-next").focus();};
  const close=()=>{markSeen();if(dialog.open)dialog.close();};
  opener.addEventListener("click",open);
  byId("walkthrough-close").addEventListener("click",close);
  byId("walkthrough-skip").addEventListener("click",close);
  byId("walkthrough-back").addEventListener("click",()=>{if(index>0){index--;render();}});
  byId("walkthrough-next").addEventListener("click",()=>{if(index===STEPS.length-1){close();return;}index++;render();});
  byId("walkthrough-explore").addEventListener("click",()=>{
    const target=doc.querySelector(STEPS[index].selector);
    if(target)returnFocus=target;
    close();
    if(target){target.click();target.focus();}
  });
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("close",()=>{markSeen();returnFocus.focus();});
  let seen=false;try{seen=store?.getItem(GUIDE_KEY)==="seen";}catch{/* still open for current visit */}
  if(!seen && byId('workspace-login')?.hidden !== false)open();
  if(!seen && byId('workspace-login')?.hidden === false && typeof window!=='undefined')window.addEventListener('workspace-opened',open,{once:true});
  return {open,close};
}
if(typeof document!=="undefined"){
  let storage;try{storage=globalThis.localStorage;}catch{/* optional */}
  initWalkthrough(document,storage??null);
}
