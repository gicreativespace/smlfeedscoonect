const roleScreen=document.getElementById('roleScreen');
const dashboardScreen=document.getElementById('dashboardScreen');
const detailScreen=document.getElementById('detailScreen');
const subRoleArea=document.getElementById('subRoleArea');
const workspaceGrid=document.getElementById('workspaceGrid');
let selectedPath=[];
const today=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
const dayKey=new Date().toLocaleDateString('en-CA');
document.getElementById('todayDate').textContent=today;

const workspaceByRole={
 Management:[['Final Daily Report','View approved production, stock and sales summary','▥'],['Power Report','Electrical daily power summary','ϟ'],['Department Overview','View department status','◫']],
 Manager:[['Production Approval','Review consolidated production and approval status','✓'],['Power Report','View Electrical daily report','ϟ']],
 'General Incharge':[['Power Report','View Electrical report','ϟ'],['Corrections','Review returned entries and corrections','↻']],
 'Shift Incharge':[['Power Report','View Electrical report','ϟ']],
 Electrical:[['Power Report Entry','Enter APEPDCL, Solar and DG readings','ϟ'],['Submitted Power Reports','View previous submissions','▤']],
 Godown:[],
 Sales:[]
};
const feedData={
 Vannamei:{items:['1C','2C','2P','3S','3SP','3P','4S','4M'],columns:['Unit 1 Opening','Unit 2 Opening','Unit 1 Production','Unit 2 Production','Unit 3 Production','Sale','Closing'],production:[2,3,4]},
 Monodon:{items:['1C','2C','2P','3S','3P','4S','4M','4L'],columns:['Opening','Production','Sale','Closing'],production:[1]}
};
let activeFeed='Vannamei';
const readRecords=(key)=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return[]}};
const saveRecord=(key,record)=>{const rows=readRecords(key);rows.push({...record,recordId:record.recordId||('r'+Date.now()+'_'+Math.random().toString(36).slice(2,7))});localStorage.setItem(key,JSON.stringify(rows))};
const updateRecord=(key,recordId,patch)=>{const rows=readRecords(key),i=rows.findIndex(x=>x.recordId===recordId);if(i<0)return false;rows[i]={...rows[i],...patch,updatedAt:new Date().toISOString()};localStorage.setItem(key,JSON.stringify(rows));return true;};
const todayRows=key=>readRecords(key).filter(x=>x.date===dayKey);
const num=v=>Number.isFinite(Number(v))?Number(v):0;
function showRole(){roleScreen.hidden=false;dashboardScreen.hidden=true;detailScreen.hidden=true;subRoleArea.hidden=true;subRoleArea.innerHTML='';const grid=document.getElementById('roleGrid');if(grid)grid.hidden=false;const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=false;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=false;document.querySelectorAll('.role-card').forEach(card=>card.disabled=false);}
function showDashboard(){
 roleScreen.hidden=true;dashboardScreen.hidden=false;detailScreen.hidden=true;
 const role=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':selectedPath[selectedPath.length-1];
 document.getElementById('dashboardTitle').textContent=role+' Dashboard';
 document.getElementById('rolePath').textContent=selectedPath.join('  ›  ');
 const homeEntry=document.getElementById('homeEntryPanel');if(homeEntry){homeEntry.remove();}
 const homeReport=document.getElementById('homeDayReport');if(homeReport){homeReport.innerHTML='';renderUnifiedDailyTable(homeReport,true);}
 updateDashboardSummary();
 const workspaceHeading=document.getElementById('workspaceSectionTitle');workspaceGrid.innerHTML='';workspaceGrid.hidden=!(workspaceByRole[role]||[]).length;if(workspaceHeading)workspaceHeading.hidden=workspaceGrid.hidden;
 (workspaceByRole[role]||[]).forEach(([title,desc,icon])=>{
  const btn=document.createElement('button');btn.className='workspace-card';
  const ic=document.createElement('span');ic.className='tile-icon';ic.textContent=icon;
  const name=document.createElement('b');name.textContent=title;
  const detail=document.createElement('span');detail.textContent=desc;
  btn.append(ic,name,detail);btn.addEventListener('click',()=>openDetail(title,desc));workspaceGrid.appendChild(btn);
 });
}
function choiceButtons(items,onChoose){const row=document.createElement('div');row.className='choice-row';items.forEach(item=>{const b=document.createElement('button');b.className='choice-btn';b.textContent=item;b.onclick=()=>onChoose(item);row.appendChild(b)});return row;}
function chooseRole(role){
 selectedPath=[role];
 subRoleArea.hidden=false;
 subRoleArea.innerHTML='';
 const grid=document.getElementById('roleGrid');
 if(role==='Production'){
  if(grid)grid.hidden=true;
  const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=true;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=true;
  subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">PRODUCTION DEPARTMENT</span><button type="button" class="subrole-back" id="backToSections">← All Sections</button></div><h3>Select Your Incharge Role</h3><p class="muted small">Choose your responsibility to continue.</p>';
  document.getElementById('backToSections').onclick=()=>{subRoleArea.hidden=true;subRoleArea.innerHTML='';if(grid)grid.hidden=false;const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=false;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=false;selectedPath=[];};
  const cards=document.createElement('div');cards.className='production-role-grid';
  [['General Incharge','All Units','Overall production monitoring'],['Shift Incharge','Assigned Unit & Shift','Shift-wise production entry']].forEach(([type,tagline,desc])=>{
   const b=document.createElement('button');b.type='button';b.className='production-role-card';
   b.innerHTML='<span class="production-role-icon">'+(type==='General Incharge'?'◉':'◈')+'</span><span class="production-role-copy"><b>'+type+'</b><small>'+tagline+'</small><em>'+desc+'</em></span><span class="production-role-arrow">→</span>';
   b.onclick=()=>{
    selectedPath=['Production',type];
    if(type==='General Incharge'){
     subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">GENERAL INCHARGE</span><button type="button" class="subrole-back" id="backToProduction">← Back</button></div><h3>Welcome, General Incharge</h3><p class="muted small">Enter your employee name to open the production dashboard.</p><div class="field-grid production-name-field"><div class="field"><label>Employee Name</label><input id="generalEmployeeName" required placeholder="Enter your name"></div></div><button type="button" class="primary-btn production-continue" id="generalContinue">Continue to Dashboard →</button>';
     document.getElementById('backToProduction').onclick=()=>chooseRole('Production');
     document.getElementById('generalContinue').onclick=()=>{const name=document.getElementById('generalEmployeeName').value.trim();if(!name){document.getElementById('generalEmployeeName').focus();return;}selectedPath=['Production','General Incharge',name];finishRole();};
     return;
    }
    subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">SHIFT INCHARGE</span><button type="button" class="subrole-back" id="backToProduction">← Back</button></div><h3>Shift Incharge Details</h3><p class="muted small">Select your name, unit and shift.</p><div class="field-grid"><div class="field"><label>Employee Name</label><input id="shiftEmployeeName" required placeholder="Enter your name"></div></div><h3 class="select-unit-heading">Select Unit</h3>';
    document.getElementById('backToProduction').onclick=()=>chooseRole('Production');
    subRoleArea.appendChild(choiceButtons(['Unit 1','Unit 2','Unit 3'],unit=>{
     const employee=document.getElementById('shiftEmployeeName')?.value.trim()||'';
     if(!employee){const field=document.getElementById('shiftEmployeeName');if(field)field.focus();return;}
     selectedPath=['Production','Shift Incharge',unit,employee];
     subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">SHIFT INCHARGE</span><button type="button" class="subrole-back" id="backToProduction">← Back</button></div><h3>Select Your Shift</h3><p class="muted small">'+employee+' · '+unit+'</p>';
     document.getElementById('backToProduction').onclick=()=>chooseRole('Production');
     subRoleArea.appendChild(choiceButtons(['Shift 1','Shift 2','Shift 3'],shift=>{selectedPath=['Production','Shift Incharge',unit,shift,employee];finishRole();}));
    }));
   };
   cards.appendChild(b);
  });
  subRoleArea.appendChild(cards);
  return;
 }
 if(grid)grid.hidden=false;
 finishRole();
}
function finishRole(){localStorage.setItem('sfc_last_role',JSON.stringify(selectedPath));showDashboard();}
document.querySelectorAll('.role-card').forEach(btn=>btn.addEventListener('click',()=>chooseRole(btn.dataset.role)));
document.getElementById('changeRoleBtn').onclick=()=>{localStorage.removeItem('sfc_last_role');selectedPath=[];showRole();};
const entryStatusToggle=document.getElementById('dashboardEntryStatusToggle');
if(entryStatusToggle){
 entryStatusToggle.addEventListener('click',()=>{
  const details=document.getElementById('dashboardEntryStatusDetails');
  const expanded=entryStatusToggle.getAttribute('aria-expanded')==='true';
  entryStatusToggle.setAttribute('aria-expanded',String(!expanded));
  details.hidden=expanded;
  entryStatusToggle.classList.toggle('is-expanded',!expanded);
 });
}

document.getElementById('backBtn').onclick=showDashboard;
function makeHead(root,kicker,title,subtitle){
 const head=document.createElement('div');head.className='feed-report-head';
 const left=document.createElement('div');const tag=document.createElement('span');tag.className='report-kicker';tag.textContent=kicker;
 const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=subtitle;
 left.append(tag,h,p);const date=document.createElement('span');date.className='report-date';date.textContent=today;head.append(left,date);root.append(head);
}
function makeFeedSwitch(root,onChange){
 const sw=document.createElement('div');sw.className='feed-switch';
 ['Vannamei','Monodon'].forEach(feed=>{const b=document.createElement('button');b.type='button';b.className='feed-option'+(feed===activeFeed?' active':'');b.textContent=feed+' Feed';b.setAttribute('aria-pressed',feed===activeFeed?'true':'false');b.onclick=()=>onChange(feed);sw.append(b)});
 root.append(sw);
}
function getOpening(feed,item){
 const rows=todayRows('sfc_stock_samples').filter(x=>x.feed===feed);
 const latest=rows[rows.length-1];if(!latest)return {u1:0,u2:0,total:0};
 if(feed==='Vannamei'){const u1=num(latest.values[item]?.u1),u2=num(latest.values[item]?.u2);return {u1,u2,total:u1+u2};}
 const total=num(latest.values[item]?.opening);return {u1:0,u2:0,total};
}
function getProduction(feed,item){
 const rows=todayRows('sfc_production_samples').filter(x=>x.feed===feed&&x.status==='approved'&&x.values[item]!=null);
 const sums={u1:0,u2:0,u3:0};
 rows.forEach(x=>{const k=x.unit==='Unit 1'?'u1':x.unit==='Unit 2'?'u2':'u3';sums[k]+=num(x.values[item]);});
 return {...sums,total:sums.u1+sums.u2+sums.u3};
}
function getSales(feed,item){return todayRows('sfc_sales_samples').filter(x=>x.feed===feed&&x.item===item).reduce((s,x)=>s+num(x.quantity),0)}
function renderShiftReports(root){
 makeHead(root,'GENERAL INCHARGE','Shift Report','Shift-wise submissions and consolidated production for today.');
 const records=todayRows('sfc_production_samples');
 const statuses=['submitted_to_general','reviewed_by_general','pending_manager','approved','returned_to_shift'];
 const panel=document.createElement('div');panel.className='transaction-list';
 const heading=document.createElement('h3');heading.textContent='Unit-wise Shift Status';panel.append(heading);
 ['Unit 1','Unit 2','Unit 3'].forEach(unit=>{
  const section=document.createElement('div');section.className='shift-unit-block';
  const title=document.createElement('h3');title.textContent=unit;section.append(title);
  ['Shift 1','Shift 2','Shift 3'].forEach(shift=>{
   const matches=records.filter(r=>r.unit===unit&&r.shift===shift);
   const latest=matches.slice().reverse();
   const line=document.createElement('div');line.className='transaction-row';
   const label=document.createElement('span');label.textContent=shift+' · '+(latest.length?latest.map(r=>r.feed+' '+statusLabel(r.status||'submitted_to_general')).join(' / '):'No submission');
   line.append(label);
   if(latest.length){latest.forEach(r=>{if((r.status||'submitted_to_general')==='submitted_to_general'){const accept=document.createElement('button');accept.type='button';accept.className='secondary-btn';accept.textContent='Accept '+r.feed;accept.onclick=()=>changeProdStatus(r.recordId,'reviewed_by_general');const back=document.createElement('button');back.type='button';back.className='secondary-btn';back.textContent='Return';back.onclick=()=>changeProdStatus(r.recordId,'returned_to_shift');line.append(accept,back);}});const view=document.createElement('button');view.type='button';view.className='secondary-btn';view.textContent='View';view.onclick=()=>{const detail=document.createElement('div');detail.className='transaction-list';const h=document.createElement('h3');h.textContent=unit+' · '+shift+' report details';detail.append(h);latest.forEach(r=>{const p=document.createElement('p');p.className='muted small';p.textContent=r.feed+' · '+r.employee+' · '+statusLabel(r.status||'submitted_to_general');detail.append(p);});section.append(detail);};line.append(view);}
   section.append(line);
  });
  panel.append(section);
 });
 root.append(panel);
 const consolidate=document.createElement('div');consolidate.className='transaction-list';
 const ch=document.createElement('h3');ch.textContent='Consolidated Production';consolidate.append(ch);
 ['Vannamei','Monodon'].forEach(feed=>{
  const relevant=records.filter(r=>r.feed===feed&&!['returned_to_shift'].includes(r.status));
  const approvedForGeneral=relevant.filter(r=>['submitted_to_general','reviewed_by_general'].includes(r.status||'submitted_to_general'));
  const sums={};
  relevant.forEach(r=>Object.entries(r.values||{}).forEach(([item,value])=>{if(value==null)return;sums[item]=(sums[item]||0)+num(value);}));
  const h=document.createElement('p');h.innerHTML='<b>'+feed+'</b> · '+approvedForGeneral.length+' shift reports awaiting General review';consolidate.append(h);
  const table=document.createElement('div');table.className='transaction-row';table.textContent=Object.entries(sums).map(([item,value])=>item+': '+value.toFixed(3)+' MT').join('  |  ')||'No production submitted';consolidate.append(table);
 });
 root.append(consolidate);
 const reviewed=records.filter(x=>x.status==='reviewed_by_general');
 const send=document.createElement('button');send.type='button';send.className='primary-btn';send.textContent='Send Consolidated Report to Manager ('+reviewed.length+' reviewed entries)';send.disabled=!reviewed.length;
 send.onclick=()=>{
  const all=readRecords('sfc_production_samples'),auto=localStorage.getItem('sfc_auto_approve')==='true',stamp=new Date().toISOString();
  all.forEach(x=>{if(x.date===dayKey&&x.status==='reviewed_by_general'){x.status=auto?'approved':'pending_manager';x.sentToManagerAt=stamp;if(auto){x.managerApprovedAt=stamp;x.approvalMode='auto';}}});
  localStorage.setItem('sfc_production_samples',JSON.stringify(all));
  root.innerHTML='';renderShiftReports(root);
 };
 root.append(send);
 const note=document.createElement('p');note.className='report-footnote';note.textContent='Only reports reviewed by General Incharge are sent. Returned and pending shift reports are excluded.';root.append(note);
}
function changeProdStatus(id,status){const all=readRecords('sfc_production_samples');const r=all.find(x=>x.recordId===id);if(r){r.status=status;r.statusAt=new Date().toISOString();localStorage.setItem('sfc_production_samples',JSON.stringify(all));}const root=document.getElementById('detailContent');root.innerHTML='';renderShiftReports(root);}
function statusLabel(s){return ({submitted_to_general:'Waiting for General',reviewed_by_general:'Reviewed',pending_manager:'Waiting for Manager',approved:'Approved',returned_to_shift:'Returned to Shift'})[s]||s;}
function renderMyShiftReports(root){
 makeHead(root,'MY REPORTS','My Shift Production','Track reports submitted from your assigned Unit and Shift.');
 const unit=selectedPath.find(x=>/^Unit [123]$/.test(x)),shift=selectedPath.find(x=>/^Shift [123]$/.test(x));
 const rows=todayRows('sfc_production_samples').filter(x=>x.unit===unit&&x.shift===shift);
 const box=document.createElement('div');box.className='transaction-list';const h=document.createElement('h3');h.textContent='Today’s submissions';box.append(h);
 if(!rows.length){const p=document.createElement('p');p.className='muted small';p.textContent='No production reports submitted yet.';box.append(p);}
 rows.slice().reverse().forEach(r=>{const row=document.createElement('div');row.className='transaction-row';const label=document.createElement('span');label.textContent=r.feed+' · '+r.employee+' · '+statusLabel(r.status||'submitted_to_general');row.append(label);box.append(row);});
 root.append(box);
}
function renderManagerApproval(root){
 makeHead(root,'MANAGER','Production Approval','Consolidated reports received from General Incharge.');
 const auto=localStorage.getItem('sfc_auto_approve')==='true';
 const settings=document.createElement('div');settings.className='transaction-list';
 const line=document.createElement('div');line.className='transaction-row';
 const label=document.createElement('span');label.textContent='Auto Approve · Automatically approve reports when received';
 const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=auto;toggle.setAttribute('aria-label','Auto approve production reports');
 toggle.onchange=()=>{localStorage.setItem('sfc_auto_approve',String(toggle.checked));};
 line.append(label,toggle);settings.append(line);root.append(settings);
 const rows=todayRows('sfc_production_samples').filter(x=>x.status==='pending_manager');
 const groups=['Vannamei','Monodon'].map(feed=>({feed,items:rows.filter(r=>r.feed===feed)})).filter(g=>g.items.length);
 const box=document.createElement('div');box.className='transaction-list';const h=document.createElement('h3');h.textContent='Pending consolidated approvals ('+groups.length+')';box.append(h);
 groups.forEach(group=>{
  const section=document.createElement('div');section.className='transaction-row';
  const label=document.createElement('span');label.textContent=group.feed+' · '+group.items.length+' reviewed shift entries';
  const approve=document.createElement('button');approve.type='button';approve.className='secondary-btn';approve.textContent='Approve '+group.feed;
  approve.onclick=()=>{const all=readRecords('sfc_production_samples'),stamp=new Date().toISOString();all.forEach(x=>{if(x.date===dayKey&&x.feed===group.feed&&x.status==='pending_manager'){x.status='approved';x.managerApprovedAt=stamp;x.approvalMode='manual';}});localStorage.setItem('sfc_production_samples',JSON.stringify(all));renderManagerApproval(root);};
  const back=document.createElement('button');back.type='button';back.className='secondary-btn';back.textContent='Return';back.onclick=()=>{const all=readRecords('sfc_production_samples');all.forEach(x=>{if(x.date===dayKey&&x.feed===group.feed&&x.status==='pending_manager'){x.status='returned_to_shift';x.returnedBy='Manager';x.statusAt=new Date().toISOString();}});localStorage.setItem('sfc_production_samples',JSON.stringify(all));renderManagerApproval(root);};
  section.append(label,approve,back);box.append(section);
 });
 if(!groups.length){const p=document.createElement('p');p.className='muted small';p.textContent='No production reports are waiting for approval.';box.append(p);}
 root.append(box);
 const approved=todayRows('sfc_production_samples').filter(x=>x.status==='approved');
 const status=document.createElement('div');status.className='transaction-list';const sh=document.createElement('h3');sh.textContent='Approval Status';status.append(sh);
 ['Vannamei','Monodon'].forEach(feed=>{const list=approved.filter(x=>x.feed===feed);const p=document.createElement('p');p.className='muted small';p.textContent=feed+' · '+(list.length?'Approved ('+list.length+' shift entries)':'Not approved yet');status.append(p);});
 root.append(status);
}
function renderLastUpdated(root){
 const sections=[
  {key:'sfc_stock_samples',title:'Opening Stock',subtitle:'Godown · Opening entries',kind:'Opening Entry',group:x=>x.feed||'Feed'},
  {key:'sfc_production_samples',title:'Production Reports',subtitle:'Shift Incharges · Unit & Shift reports',kind:'Production Entry',group:x=>(x.unit||'Unit')+' · '+(x.shift||'Shift')+' · '+(x.feed||'Feed')},
  {key:'sfc_sales_samples',title:'Sales Reports',subtitle:'Sales team · Daily sales entries',kind:'Sale Entry',group:x=>x.feed||'Feed'}
 ];
 const wrap=document.createElement('section');wrap.className='report-updates-section';
 const heading=document.createElement('div');heading.className='report-updates-heading';
 const title=document.createElement('h3');title.textContent='Report Update Activity';
 const hint=document.createElement('span');hint.textContent='Today · Latest submission by section';
 heading.append(title,hint);wrap.append(heading);
 const grid=document.createElement('div');grid.className='report-updates-grid';
 sections.forEach(section=>{
  const rows=todayRows(section.key).filter(x=>x.updatedAt||x.submittedAt);
  const latestByGroup=new Map();
  rows.forEach(row=>{
   const key=section.group(row),stamp=Date.parse(row.updatedAt||row.submittedAt)||0;
   if(!latestByGroup.has(key)||stamp>(Date.parse(latestByGroup.get(key).updatedAt||latestByGroup.get(key).submittedAt)||0))latestByGroup.set(key,row);
  });
  const card=document.createElement('article');card.className='report-update-card';
  const cardHead=document.createElement('div');cardHead.className='report-update-card-head';
  const name=document.createElement('b');name.textContent=section.title;
  const count=document.createElement('span');count.className='report-update-count';count.textContent=rows.length?latestByGroup.size+' section(s)':'No entries';
  cardHead.append(name,count);
  const desc=document.createElement('p');desc.className='report-update-subtitle';desc.textContent=section.subtitle;
  card.append(cardHead,desc);
  const list=document.createElement('div');list.className='report-update-list';
  const ordered=[...latestByGroup.entries()].sort((a,b)=>(Date.parse(b[1].updatedAt||b[1].submittedAt)||0)-(Date.parse(a[1].updatedAt||a[1].submittedAt)||0));
  if(!ordered.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='Waiting for today’s report';list.append(empty);}
  ordered.forEach(([label,row])=>{
   const line=document.createElement('div');line.className='report-update-row';
   const left=document.createElement('div');left.className='report-update-main';
   const sectionName=document.createElement('strong');sectionName.textContent=label;
   const person=document.createElement('span');person.textContent=row.employee|| (section.key==='sfc_stock_samples'?'Godown':section.key==='sfc_sales_samples'?'Sales':'Shift Incharge');
   left.append(sectionName,person);
   const right=document.createElement('div');right.className='report-update-meta';
   const state=document.createElement('span');state.className='report-update-state';state.textContent=section.key==='sfc_production_samples'?statusLabel(row.status||'submitted_to_general'):'Submitted';
   const stamp=row.updatedAt||row.submittedAt,when=document.createElement('time');when.dateTime=stamp;
   when.textContent=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(stamp));
   right.append(state,when);line.append(left,right);list.append(line);
  });
  card.append(list);grid.append(card);
 });
 wrap.append(grid);root.append(wrap);
}
function updateDashboardSummary(){
 const detail=document.getElementById('dashboardEntryStatusDetails');
 const overall=document.getElementById('dashboardEntryStatusOverall');
 const salesStatus=document.getElementById('dashboardSalesStatus');
 const salesUpdatedBy=document.getElementById('dashboardSalesUpdatedBy');
 const stockRows=todayRows('sfc_stock_samples');
 const productionRows=todayRows('sfc_production_samples');
 const openingComplete=['Vannamei','Monodon'].every(feed=>stockRows.some(x=>x.feed===feed));
 const unitKeys=new Set(productionRows.filter(x=>x.status==='approved').map(x=>x.unit||''));
 const prodStates=productionRows.map(x=>x.status||'submitted_to_general');
 let productionState='Pending';
 if(productionRows.length){
  if(prodStates.includes('returned_to_shift'))productionState='Returned';
  else if(prodStates.includes('pending_manager')||prodStates.includes('reviewed_by_general'))productionState='Approval Waiting';
  else if(prodStates.includes('submitted_to_general'))productionState='Review Waiting';
  else if(unitKeys.size===3&&prodStates.every(x=>['approved','consolidated_by_general'].includes(x)))productionState='Completed';
  else productionState='In Progress';
 }
 const openingState=openingComplete?'Completed':'Pending';
 if(detail){
  detail.innerHTML='';
  const addStatus=(label,state)=>{
   const row=document.createElement('div');row.className='entry-status-row';
   const name=document.createElement('span');name.textContent=label;
   const badge=document.createElement('b');badge.className='entry-status-badge '+(state==='Completed'?'is-complete':state==='Pending'?'is-pending':state==='Returned'?'is-returned':'is-waiting');badge.textContent=state;
   row.append(name,badge);detail.append(row);
  };
  addStatus('Today Opening · Godown',openingState);
  addStatus('Today Production',productionState);
 }
 if(overall){
  const complete=openingComplete&&productionState==='Completed';
  overall.textContent=complete?'All Completed':(!stockRows.length&&!productionRows.length?'Awaiting Entries':'Updates Pending');
  overall.className='entry-status-overall '+(complete?'is-complete':(!stockRows.length&&!productionRows.length?'is-pending':'is-waiting'));
 }
 const salesRows=todayRows('sfc_sales_samples');
 const latest=salesRows.slice().sort((a,b)=>(Date.parse(b.updatedAt||b.submittedAt)||0)-(Date.parse(a.updatedAt||a.submittedAt)||0))[0];
 if(salesStatus)salesStatus.textContent=latest?'Submitted':'Not Submitted';
 if(salesUpdatedBy){
  if(latest){
   const stamp=latest.updatedAt||latest.submittedAt;
   const timeText=stamp?new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(stamp)):'Time unavailable';
   salesUpdatedBy.textContent=(latest.feed||'Sales')+' · '+(latest.employee||'Sales team')+' · '+timeText;
  }else salesUpdatedBy.textContent='No sales entry submitted yet';
 }
}
function renderUnifiedDailyTable(root,forceView=false){
 const role=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':(selectedPath[selectedPath.length-1]||'Management');
 const unit=selectedPath.find(x=>/^Unit [123]$/.test(x))||'';
 const employeeName=selectedPath.includes('General Incharge')?(selectedPath[2]||''):(selectedPath.length>4?selectedPath[4]:'');
 const godown=!forceView&&role==='Godown',salesMode=!forceView&&role==='Sales';
 const shiftProduction=!forceView&&role==='Shift Incharge';
 const generalProduction=!forceView&&role==='General Incharge';
 const production=shiftProduction||generalProduction;
 const editable=godown||salesMode||production;
 makeHead(root,'DAILY OPERATIONS','Feed-wise Daily Report','All quantities in MT · Opening + Approved Production − Sale = Closing');
 if(forceView&&['Godown','Sales','Shift Incharge','General Incharge','Manager'].includes(role)){
  const entry=document.createElement('button');entry.type='button';entry.className='entry-icon-btn';entry.innerHTML='<span aria-hidden="true">✎</span><b>Entry</b>';
  entry.setAttribute('aria-label','Open role-specific entry');
  entry.onclick=()=>{if(role==='Manager'){openDetail('Production Approval','Review production submitted by General Incharge');return;}openDetail('Role Entry','Update only the fields permitted for your role');};
  root.append(entry);
 }
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderUnifiedDailyTable(root,forceView);});
 const data=feedData[activeFeed],van=activeFeed==='Vannamei';
 const salesRows=todayRows('sfc_sales_samples').filter(x=>x.feed===activeFeed);
 const salesFor=item=>salesRows.filter(x=>x.item===item).reduce((sum,x)=>sum+num(x.quantity),0);
 const inputs=[],wrap=document.createElement('div');wrap.className='feed-table-wrap';
 const table=document.createElement('table');table.className='feed-table';
 const heads=van?['Item','U1 Opening (MT)','U2 Opening (MT)','U1 Production (MT)','U2 Production (MT)','U3 Production (MT)','Sale (MT)','Closing (MT)']:['Item','Opening (MT)','U1 Production (MT)','U2 Production (MT)','U3 Production (MT)','Sale (MT)','Closing (MT)'];
 const thead=document.createElement('thead'),hr=document.createElement('tr');heads.forEach(label=>{const th=document.createElement('th');th.textContent=label;hr.append(th);});thead.append(hr);table.append(thead);
 const body=document.createElement('tbody');
 const latestProd=(u,item)=>todayRows('sfc_production_samples').filter(x=>x.feed===activeFeed&&x.unit===u&&x.values?.[item]!=null&&['submitted_to_general','reviewed_by_general'].includes(x.status)).slice(-1)[0];
 const cell=(tr,value,canEdit,item,key)=>{
  const td=document.createElement('td');
  if(canEdit){const input=document.createElement('input');input.type='number';input.min='0';input.step='0.001';input.inputMode='decimal';input.className='qty-input';input.dataset.item=item;input.dataset.key=key;input.value=value!==''&&value!=null?String(value):'';input.placeholder='0.000';inputs.push(input);td.append(input);}
  else td.textContent=num(value).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3});
  tr.append(td);
 };
 data.items.forEach(item=>{
  const opening=getOpening(activeFeed,item),p=getProduction(activeFeed,item),sale=salesFor(item),tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=item;tr.append(th);
  if(van){cell(tr,opening.u1,godown,item,'u1Opening');cell(tr,opening.u2,godown,item,'u2Opening');}
  else cell(tr,opening.total,godown,item,'opening');
  ['Unit 1','Unit 2','Unit 3'].forEach((u,i)=>{
   const k='u'+(i+1),allowed=generalProduction||(shiftProduction&&unit===u);
   let value=p[k];
   if(production){const pending=latestProd(u,item);if(pending)value=pending.values[item];}
   cell(tr,value,allowed,item,k+'Production');
  });
  cell(tr,sale,salesMode,item,'sale');
  const closing=document.createElement('td');closing.className='closing-value';closing.textContent=(opening.total+p.total-sale).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3});tr.append(closing);body.append(tr);
 });
 table.append(body);wrap.append(table);
 if(!editable){root.append(wrap);if(forceView)renderLastUpdated(root);const note=document.createElement('p');note.className='report-footnote';note.textContent='View only · Production is included in stock closing only after Manager approval. All quantities are in MT.';root.append(note);return;}
 const form=document.createElement('form');form.className='entry-submit';
 form.innerHTML='<div class="entry-form-heading"><b>Entry Details</b><span>Only your permitted fields are editable</span></div><div class="field-grid"><div class="field"><label>Employee Name</label><input name="employee" required placeholder="Enter your name"></div><div class="field"><label>Entry Date</label><input name="entryDate" type="date" required></div></div>';
 form.elements.entryDate.value=dayKey;form.elements.entryDate.readOnly=true;form.append(wrap);if(employeeName)form.elements.employee.value=employeeName;
 const submit=document.createElement('button');submit.className='primary-btn';submit.type='submit';
 submit.textContent=godown?'Submit Opening Stock →':salesMode?'Submit Sales →':generalProduction?'Review & Send Production to Manager →':'Submit Production to General →';
 const feedback=document.createElement('p');feedback.className='save-feedback';feedback.setAttribute('aria-live','polite');form.append(submit,feedback);
 form.onsubmit=e=>{
  e.preventDefault();if(!inputs.some(input=>input.value!=='')){feedback.textContent='Please enter at least one quantity.';return;}
  const employee=form.elements.employee.value.trim(),date=form.elements.entryDate.value,stamp=new Date().toISOString();
  if(godown){
   const values={};data.items.forEach(item=>{values[item]=van?{u1:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='u1Opening')?.value),u2:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='u2Opening')?.value)}:{opening:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='opening')?.value)};});
   const old=todayRows('sfc_stock_samples').filter(x=>x.feed===activeFeed).slice(-1)[0],record={date,feed:activeFeed,employee,entryType:'Opening Entry',values,submittedAt:stamp,updatedAt:stamp};if(old)updateRecord('sfc_stock_samples',old.recordId,record);else saveRecord('sfc_stock_samples',record);
  }else if(salesMode){
   data.items.forEach(item=>{const input=inputs.find(x=>x.dataset.item===item);if(!input||input.value==='')return;const delta=num(input.value)-salesFor(item);if(Math.abs(delta)>0.000001)saveRecord('sfc_sales_samples',{date,feed:activeFeed,item,quantity:delta,employee,entryType:'Sale Entry',adjustment:true,submittedAt:stamp,updatedAt:stamp});});
  }else if(shiftProduction){
   const values={};data.items.forEach(item=>{const input=inputs.find(x=>x.dataset.item===item&&x.dataset.key===({ 'Unit 1':'u1','Unit 2':'u2','Unit 3':'u3'}[unit]+'Production'));values[item]=input&&input.value!==''?num(input.value):null;});
   saveRecord('sfc_production_samples',{date,feed:activeFeed,unit,employee,entryType:'Production Entry',values,status:'submitted_to_general',submittedAt:stamp,updatedAt:stamp});
  }else if(generalProduction){
   ['Unit 1','Unit 2','Unit 3'].forEach((u,i)=>{
    const key='u'+(i+1)+'Production',values={};data.items.forEach(item=>{const input=inputs.find(x=>x.dataset.item===item&&x.dataset.key===key);values[item]=input&&input.value!==''?num(input.value):null;});
    if(Object.values(values).some(v=>v!==null))saveRecord('sfc_production_samples',{date,feed:activeFeed,unit:u,employee,entryType:'Production Entry',values,status:'pending_manager',reviewedByGeneral:true,submittedAt:stamp,updatedAt:stamp,sentToManagerAt:stamp});
    const all=readRecords('sfc_production_samples');all.forEach(row=>{if(row.date===date&&row.feed===activeFeed&&row.unit===u&&row.status==='submitted_to_general'){row.status='consolidated_by_general';row.reviewedByGeneral=true;row.reviewedAt=stamp;}});localStorage.setItem('sfc_production_samples',JSON.stringify(all));
   });
  }
  showDashboard();updateDashboardSummary();
 };
 root.append(form);
 const note=document.createElement('p');note.className='report-footnote';
 note.textContent=godown?'Only Opening Stock columns are editable.':salesMode?'Only Sales quantities are editable.':shiftProduction?'Only your assigned Unit Production column is editable. Submitted entries await General Incharge review.': 'All three Unit Production columns are editable. Your submitted production goes to Manager approval; it enters official stock closing only after approval.';
 root.append(note);
}
function renderDailyReport(root){renderUnifiedDailyTable(root,true);}
function renderProductionEntry(root,title){
 const unit=selectedPath.find(x=>/^Unit [123]$/.test(x))||'Unit 1',savedShift=selectedPath.find(x=>/^Shift [123]$/.test(x))||'';
 makeHead(root,'PRODUCTION ENTRY','Feed-wise Production','Enter production quantities for your assigned unit.');
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderProductionEntry(root,title)});
 const data=feedData[activeFeed];
 const meta=document.createElement('div');meta.className='feed-context';meta.textContent=activeFeed+' Feed  ·  '+unit+(savedShift?' · '+savedShift:'');root.append(meta);
 const wrap=document.createElement('div');wrap.className='feed-table-wrap';const table=document.createElement('table');table.className='feed-table';
 const hr=document.createElement('tr');['Item','Production Qty'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th)});const thead=document.createElement('thead');thead.append(hr);table.append(thead);
 const tbody=document.createElement('tbody'),inputs=[];
 data.items.forEach(item=>{const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=item;const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='0';input.step='any';input.inputMode='decimal';input.placeholder='0';input.className='qty-input';input.dataset.item=item;inputs.push(input);td.append(input);tr.append(th,td);tbody.append(tr)});table.append(tbody);wrap.append(table);root.append(wrap);
 const form=document.createElement('form');form.className='entry-submit';form.innerHTML='<div class="field-grid"><div class="field"><label>Employee Name</label><input name="employee" required placeholder="Enter your name"></div><div class="field"><label>Shift</label><select name="shift" required><option value="">Select shift</option><option>Shift 1</option><option>Shift 2</option><option>Shift 3</option></select></div></div><button class="primary-btn" type="submit">Save Production Entry →</button><p class="save-feedback" aria-live="polite"></p>';
 const shiftSelect=form.querySelector('select');if(savedShift)shiftSelect.value=savedShift;
 const editTarget=todayRows('sfc_production_samples').filter(x=>x.feed===activeFeed&&x.unit===unit&&x.shift===savedShift&&x.status==='returned_to_shift').slice(-1)[0];
 const editId=document.createElement('input');editId.type='hidden';editId.name='editRecordId';form.append(editId);
 if(editTarget){editId.value=editTarget.recordId||'';inputs.forEach(i=>{const v=editTarget.values?.[i.dataset.item];i.value=v==null?'':v});if(editTarget.shift)shiftSelect.value=editTarget.shift;form.querySelector('[name="employee"]').value=editTarget.employee||'';form.querySelector('button').textContent='Update Production Entry →';}
 form.onsubmit=e=>{e.preventDefault();const values={};inputs.forEach(i=>values[i.dataset.item]=i.value===''?null:num(i.value));if(!Object.values(values).some(v=>v!==null)){form.querySelector('.save-feedback').textContent='Enter at least one production quantity.';return;}const record={date:dayKey,feed:activeFeed,unit,shift:shiftSelect.value,employee:form.querySelector('[name="employee"]').value.trim(),values,status:'submitted_to_general',submittedAt:new Date().toISOString()};if(editId.value){updateRecord('sfc_production_samples',editId.value,record);form.querySelector('.save-feedback').textContent='Corrected report resubmitted to General Incharge.';}else{saveRecord('sfc_production_samples',record);form.querySelector('.save-feedback').textContent='Production report sent to General Incharge for review.';}form.querySelector('button').textContent='Saved ✓';};
 root.append(form);
}
function renderStockEntry(root){
 makeHead(root,'GODOWN','Opening Stock Entry','Enter the day opening stock by feed and item.');
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderStockEntry(root)});
 const data=feedData[activeFeed],van=activeFeed==='Vannamei';
 const wrap=document.createElement('div');wrap.className='feed-table-wrap';const table=document.createElement('table');table.className='feed-table';
 const hr=document.createElement('tr');(van?['Item','Unit 1 Opening','Unit 2 Opening']:['Item','Opening Stock']).forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th)});const thead=document.createElement('thead');thead.append(hr);table.append(thead);
 const tbody=document.createElement('tbody'),inputs=[];
 data.items.forEach(item=>{const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=item;tr.append(th);(van?['u1','u2']:['opening']).forEach(key=>{const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='0';input.step='any';input.inputMode='decimal';input.placeholder='0';input.className='qty-input';input.dataset.item=item;input.dataset.unit=key;inputs.push(input);td.append(input);tr.append(td)});tbody.append(tr)});table.append(tbody);wrap.append(table);root.append(wrap);
 const form=document.createElement('form');form.className='entry-submit';form.innerHTML='<div class="field-grid"><div class="field"><label>Employee Name</label><input name="employee" required placeholder="Enter your name"></div><div class="field"><label>Stock Date</label><input name="stockDate" type="date" required></div></div><button class="primary-btn" type="submit">Save Opening Stock →</button><p class="save-feedback" aria-live="polite"></p>';form.elements.stockDate.value=dayKey;
 const stockRows=todayRows('sfc_stock_samples').filter(x=>x.feed===activeFeed);const editTarget=stockRows.slice(-1)[0];
 const editId=document.createElement('input');editId.type='hidden';editId.name='editRecordId';form.append(editId);
 if(editTarget){editId.value=editTarget.recordId||'';inputs.forEach(i=>{const v=editTarget.values?.[i.dataset.item]?.[i.dataset.unit];i.value=v==null?'':v});form.elements.employee.value=editTarget.employee||'';form.querySelector('button').textContent='Update Opening Stock →';}
 form.onsubmit=e=>{e.preventDefault();const values={};inputs.forEach(i=>{values[i.dataset.item]??={};values[i.dataset.item][i.dataset.unit]=i.value===''?0:num(i.value)});const record={date:form.elements.stockDate.value,feed:activeFeed,employee:form.querySelector('[name="employee"]').value.trim(),values,submittedAt:new Date().toISOString()};if(editId.value&&updateRecord('sfc_stock_samples',editId.value,record)){form.querySelector('.save-feedback').textContent='Opening stock updated.';}else{saveRecord('sfc_stock_samples',record);form.querySelector('.save-feedback').textContent='Opening stock saved on this device. Latest entry is used in today’s report.';}form.querySelector('button').textContent='Saved ✓';};
 root.append(form);
 const records=document.createElement('div');records.className='transaction-list';const rh=document.createElement('h3');rh.textContent='Today’s Opening Stock Entries';records.append(rh);
 stockRows.slice().reverse().forEach(r=>{const row=document.createElement('div');row.className='transaction-row';const label=document.createElement('span');label.textContent=(r.employee||'Godown')+' · '+r.date;const edit=document.createElement('button');edit.type='button';edit.className='secondary-btn';edit.textContent='Edit';edit.onclick=()=>{editId.value=r.recordId||'';inputs.forEach(i=>{const v=r.values?.[i.dataset.item]?.[i.dataset.unit];i.value=v==null?'':v;});form.querySelector('[name="employee"]').value=r.employee||'';form.elements.stockDate.value=r.date;form.querySelector('button').textContent='Update Opening Stock →';form.scrollIntoView({behavior:'smooth',block:'center'});};row.append(label,edit);records.append(row);});
 root.append(records);
}
function renderSalesEntry(root){
 makeHead(root,'SALES','Sales Transaction','Record each sale separately. Daily totals update automatically.');
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderSalesEntry(root)});
 const form=document.createElement('form');form.className='entry-submit';
 const items=feedData[activeFeed].items;
 form.innerHTML='<div class="field-grid"><div class="field"><label>Item</label><select name="item" required></select></div><div class="field"><label>Quantity Sold</label><input name="quantity" type="number" min="0.01" step="any" required placeholder="Enter quantity"></div><div class="field"><label>Employee Name</label><input name="employee" required placeholder="Enter your name"></div><div class="field"><label>Sale Date</label><input name="saleDate" type="date" required></div></div><button class="primary-btn" type="submit">Save Sales Transaction →</button><p class="save-feedback" aria-live="polite"></p>';
 const select=form.querySelector('select[name="item"]');items.forEach(item=>{const o=document.createElement('option');o.value=item;o.textContent=item;select.append(o)});form.querySelector('[name="saleDate"]').value=dayKey;
 const editId=document.createElement('input');editId.type='hidden';editId.name='editRecordId';form.append(editId);
 form.onsubmit=e=>{e.preventDefault();const record={date:form.elements.saleDate.value,feed:activeFeed,item:select.value,quantity:num(form.elements.quantity.value),employee:form.querySelector('[name="employee"]').value.trim(),submittedAt:new Date().toISOString()};if(editId.value&&updateRecord('sfc_sales_samples',editId.value,record)){form.querySelector('.save-feedback').textContent='Sales transaction updated.';editId.value='';form.querySelector('button').textContent='Save Sales Transaction →';}else{saveRecord('sfc_sales_samples',record);form.querySelector('.save-feedback').textContent='Sales transaction saved. You can enter the next sale separately.';}form.reset();form.querySelector('[name="saleDate"]').value=dayKey;};
 root.append(form);
 const sales=todayRows('sfc_sales_samples').filter(x=>x.feed===activeFeed);
 const list=document.createElement('div');list.className='transaction-list';const h=document.createElement('h3');h.textContent='Today’s Transactions';list.append(h);
 if(!sales.length){const p=document.createElement('p');p.className='muted small';p.textContent='No sales entered today.';list.append(p)}else sales.slice().reverse().forEach(s=>{const row=document.createElement('div');row.className='transaction-row';const left=document.createElement('span');left.textContent=s.item+' · '+s.employee;const right=document.createElement('b');right.textContent=num(s.quantity).toLocaleString('en-IN')+' qty';row.append(left,right);const edit=document.createElement('button');edit.type='button';edit.className='secondary-btn';edit.textContent='Edit';edit.onclick=()=>{editId.value=s.recordId||'';select.value=s.item;form.elements.quantity.value=s.quantity;form.elements.employee.value=s.employee||'';form.elements.saleDate.value=s.date;form.querySelector('button').textContent='Update Sales Transaction →';form.scrollIntoView({behavior:'smooth',block:'center'});};row.append(edit);list.append(row)});
 root.append(list);
}
function openDetail(title,desc){
 dashboardScreen.hidden=true;detailScreen.hidden=false;
 document.getElementById('detailTitle').textContent=title;document.getElementById('detailSubtitle').textContent=desc;
 const content=document.getElementById('detailContent');content.innerHTML='';
 if(['Production Entry','Stock Entry','Sales Entry','Daily Report','Final Daily Report','Role Entry'].includes(title)){renderUnifiedDailyTable(content,false);return;}
 if(title==='Production Reports'||title==='Shift Report'){renderShiftReports(content);return;}
 if(title==='My Shift Report'){renderMyShiftReports(content);return;}
 if(title==='Approval Desk'||title==='Production Approval'){renderManagerApproval(content);return;}
 const box=document.createElement('div');box.className='placeholder';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent='This section is part of the development preview. Its detailed workflow will be added after the remaining report fields are confirmed.';box.append(h,p);content.append(box);
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;btn.onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;btn.hidden=true;};});
try{const saved=JSON.parse(localStorage.getItem('sfc_last_role')||'null');if(Array.isArray(saved)&&saved.length){selectedPath=saved;showDashboard();}}catch(e){localStorage.removeItem('sfc_last_role');}
