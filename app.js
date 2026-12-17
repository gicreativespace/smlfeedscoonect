const roleScreen=document.getElementById('roleScreen');
const dashboardScreen=document.getElementById('dashboardScreen');
const detailScreen=document.getElementById('detailScreen');
const subRoleArea=document.getElementById('subRoleArea');
const workspaceGrid=document.getElementById('workspaceGrid');

/* Single source of truth for visible app screens.
   Inline important display + hidden + inert prevents legacy responsive CSS
   from allowing an inactive screen to remain visible or interactive. */
function setActiveScreen(activeScreen){
 [roleScreen,dashboardScreen,detailScreen].forEach(screen=>{
  const active=screen===activeScreen;
  screen.hidden=!active;
  screen.style.setProperty('display',active?'block':'none','important');
  screen.setAttribute('aria-hidden',String(!active));
  screen.inert=!active;
 });
 window.scrollTo({top:0,left:0,behavior:'instant'});
}

let selectedPath=[];
const today=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
const dayKey=new Date().toLocaleDateString('en-CA');
const factoryDayKey=()=>{const now=new Date();if(now.getHours()<6)now.setDate(now.getDate()-1);return now.toLocaleDateString('en-CA');};
const factoryBounds=(key)=>{const start=new Date(key+'T06:00:00');const end=new Date(start);end.setDate(end.getDate()+1);return {start,end};};
const factoryRows=(key,dateKey=factoryDayKey())=>{const {start,end}=factoryBounds(dateKey);return readRecords(key).filter(row=>{const stamp=row.updatedAt||row.submittedAt;if(stamp){const t=Date.parse(stamp);return Number.isFinite(t)&&t>=start.getTime()&&t<end.getTime();}return row.date===dateKey;});};
const factoryMonth=dateKey=>dateKey.slice(0,7);


const workspaceByRole={
 Management:[['Production Reports','View production reports and approvals','▥'],['Power Reports','Daily and Monthly Power Reports','ϟ'],['Monthly Reports File','Monthly Sales + Stock report archive','▧'],['Department Overview','View department status','◫']],
 Manager:[['Production Updates','View live production entries and update activity','✓'],['Production Reports','View production reports','▥'],['Power Reports','Daily and Monthly Power Reports','ϟ'],['Monthly Reports File','Monthly Sales + Stock report archive','▧']],
 'General Incharge':[['Shift Report','Review all Unit & Shift production reports','▥'],['Production Reports','View production reports','▤'],['Power Reports','Daily and Monthly Power Reports','ϟ'],['Monthly Reports File','Monthly Sales + Stock report archive','▧'],['Corrections','Review returned entries and corrections','↻']],
 'Shift Incharge':[['My Shift Report','View your Unit & Shift production reports','▥'],['Power Reports','Daily and Monthly Power Reports','ϟ'],['Monthly Reports File','Monthly Sales + Stock report archive','▧']],
 Electrical:[['Daily Power Report Entry','Enter and submit daily electrical readings','ϟ'],['Power Reports','View monthly summary, day-wise reports and Excel download','▤'],['SML Profile','View and update service number, solar plant and power limits','⚙']],
 Godown:[['Opening Stock Update','Update day-wise opening stock','＋']],
 Sales:[['Day-wise Stock Update','Update daily sales quantities in the stock report','↻']]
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
function showRole(){roleScreen.classList.remove('showing-subrole');setActiveScreen(roleScreen);subRoleArea.hidden=true;subRoleArea.innerHTML='';const grid=document.getElementById('roleGrid');if(grid)grid.hidden=false;const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=false;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=false;document.querySelectorAll('.role-card').forEach(card=>card.disabled=false);}
function updatePowerSubmissionStatus(){const badge=document.getElementById('powerReportStatus');if(!badge)return;const submitted=readRecords('sfc_power_reports').some(r=>r.date===dayKey);badge.textContent=submitted?'Submitted':'Not Submitted';badge.className='power-status-badge '+(submitted?'is-submitted':'is-pending');}
function updatePowerDashboardClock(){
 const dateNode=document.getElementById('powerTodayDate'),timeNode=document.getElementById('powerTodayTime');
 if(dateNode)dateNode.textContent=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
 if(timeNode)timeNode.textContent=new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(new Date());
}
updatePowerDashboardClock();setInterval(updatePowerDashboardClock,1000);
function showDashboard(){
 document.getElementById('detailScreen')?.classList.remove('power-report-active');
 roleScreen.classList.remove('showing-subrole');setActiveScreen(dashboardScreen);
 const role=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':selectedPath[selectedPath.length-1];
 document.getElementById('dashboardTitle').textContent=role+' Dashboard';
 document.getElementById('rolePath').textContent=selectedPath.join('  ›  ');
 const homeEntry=document.getElementById('homeEntryPanel');if(homeEntry){homeEntry.remove();}
 const isElectrical=role==='Electrical';
 const powerCard=document.getElementById('powerDashboardCard');if(powerCard){powerCard.hidden=!isElectrical;powerCard.style.setProperty('display',isElectrical?'grid':'none','important');}
 updatePowerSubmissionStatus();updatePowerDashboardClock();
 const homeReportPanel=document.querySelector('.home-report-panel');
 if(homeReportPanel)homeReportPanel.hidden=isElectrical;
 const summary=document.querySelector('.summary-strip');
 if(summary)summary.hidden=false;
 const homeReport=document.getElementById('homeDayReport');if(homeReport){homeReport.innerHTML='';if(!isElectrical)renderUnifiedDailyTable(homeReport,true);}
 if(!isElectrical)updateDashboardSummary();
 const nameRole=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':'';const nameEdit=document.getElementById('editEmployeeNameBtn');if(nameEdit)nameEdit.remove();if(nameRole){const edit=document.createElement('button');edit.id='editEmployeeNameBtn';edit.type='button';edit.className='secondary-btn';edit.textContent='Edit Name';edit.onclick=editSavedEmployeeName;document.getElementById('rolePath').after(edit);}
 const workspaceHeading=document.getElementById('workspaceSectionTitle');workspaceGrid.innerHTML='';workspaceGrid.hidden=!(workspaceByRole[role]||[]).length;if(workspaceHeading)workspaceHeading.hidden=workspaceGrid.hidden;
 (workspaceByRole[role]||[]).forEach(([title,desc,icon])=>{
  const btn=document.createElement('button');btn.className='workspace-card'+((role==='Electrical'||(role==='Management'&&title==='SML Profile'))?' power-workspace-card':'');
  const ic=document.createElement('span');ic.className='tile-icon';ic.textContent=icon;
  const name=document.createElement('b');name.textContent=title;
  const detail=document.createElement('span');detail.textContent=desc;
  btn.append(ic,name,detail);btn.addEventListener('click',()=>openDetail(title,desc));workspaceGrid.appendChild(btn);
 });

}
function choiceButtons(items,onChoose){const row=document.createElement('div');row.className='choice-row';items.forEach(item=>{const b=document.createElement('button');b.className='choice-btn';b.textContent=item;b.onclick=()=>onChoose(item);row.appendChild(b)});return row;}
function chooseRole(role){
 selectedPath=[role];
 if(role==='Production')roleScreen.classList.add('showing-subrole');
 subRoleArea.hidden=false;
 subRoleArea.innerHTML='';
 const grid=document.getElementById('roleGrid');
 if(role==='Production'){
  if(grid)grid.hidden=true;
  const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=true;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=true;
  subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">PRODUCTION DEPARTMENT</span><button type="button" class="subrole-back" id="backToSections">← All Sections</button></div><h3>Select Your Incharge Role</h3><p class="muted small">Choose your responsibility to continue.</p>';
  document.getElementById('backToSections').onclick=()=>{roleScreen.classList.remove('showing-subrole');subRoleArea.hidden=true;subRoleArea.innerHTML='';if(grid)grid.hidden=false;const leadership=document.querySelector('.leadership-group');if(leadership)leadership.hidden=false;const operations=document.querySelector('.operations-group');if(operations)operations.hidden=false;selectedPath=[];};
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
    subRoleArea.innerHTML='<div class="subrole-topline"><span class="subrole-kicker">SHIFT INCHARGE</span><button type="button" class="subrole-back" id="backToProduction">← Back</button></div><h3>Welcome, Shift Incharge</h3><p class="muted small">Enter your name to open your production dashboard. Select the Unit and Shift separately when submitting each report.</p><div class="field-grid production-name-field"><div class="field"><label>Employee Name</label><input id="shiftEmployeeName" required placeholder="Enter your name" autocomplete="name"></div></div><button type="button" class="primary-btn production-continue" id="shiftContinue">Continue to Dashboard →</button>';
    document.getElementById('backToProduction').onclick=()=>chooseRole('Production');
    document.getElementById('shiftContinue').onclick=()=>{const employee=document.getElementById('shiftEmployeeName').value.trim();if(!employee){document.getElementById('shiftEmployeeName').focus();return;}selectedPath=['Production','Shift Incharge',employee];finishRole();};
   };
   cards.appendChild(b);
  });
  subRoleArea.appendChild(cards);
  return;
 }
 if(grid)grid.hidden=false;
 finishRole();
}
function finishRole(){localStorage.setItem('sfc_last_role',JSON.stringify(selectedPath));const role=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':'';if(role&&selectedPath[2])localStorage.setItem('sfc_employee_'+role,selectedPath[2]);showDashboard();}
document.querySelectorAll('.role-card').forEach(btn=>btn.addEventListener('click',()=>chooseRole(btn.dataset.role)));
document.getElementById('changeRoleBtn').onclick=()=>{localStorage.removeItem('sfc_last_role');selectedPath=[];showRole();};
function editSavedEmployeeName(){const role=selectedPath.includes('Shift Incharge')?'Shift Incharge':selectedPath.includes('General Incharge')?'General Incharge':'';if(!role)return;const old=selectedPath[2]||'';const next=prompt('Edit Employee Name',old);if(next===null)return;const name=next.trim();if(!name){alert('Please enter your name.');return;}selectedPath[2]=name;localStorage.setItem('sfc_employee_'+role,name);localStorage.setItem('sfc_last_role',JSON.stringify(selectedPath));showDashboard();}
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

let detailBackHandler=()=>showDashboard();
function addPowerReportNavigation(root){
 document.getElementById('detailScreen')?.classList.add('power-report-active');
 const nav=document.createElement('nav');nav.className='power-report-nav';nav.setAttribute('aria-label','Power report navigation');
 const back=document.createElement('button');back.type='button';back.className='power-report-nav-btn power-report-nav-back';back.innerHTML='<span class="power-report-nav-icon" aria-hidden="true">←</span><span class="power-report-nav-copy"><b>Back</b><small>Previous page</small></span>';back.addEventListener('click',()=>detailBackHandler());
 const home=document.createElement('button');home.type='button';home.className='power-report-nav-btn power-report-nav-home';home.innerHTML='<span class="power-report-nav-icon" aria-hidden="true">⌂</span><span class="power-report-nav-copy"><b>Dashboard</b><small>Go to Role Home</small></span>';home.addEventListener('click',()=>showDashboard());
 nav.append(back,home);root.append(nav);
}
document.getElementById('backBtn').onclick=()=>detailBackHandler();
const detailHead=document.querySelector('#detailScreen .dashboard-head');
if(detailHead&&!document.getElementById('detailHomeBtn')){const home=document.createElement('button');home.id='detailHomeBtn';home.type='button';home.className='outline-btn';home.textContent='⌂ Home';home.addEventListener('click',()=>showDashboard());detailHead.append(home);}
function latestEntryStamp(key){
 const rows=todayRows(key);
 return rows.reduce((latest,row)=>{const stamp=row.updatedAt||row.submittedAt;return stamp&&(!latest||Date.parse(stamp)>Date.parse(latest))?stamp:latest;},'');
}
function renderReportActivity(root){
 const bar=document.createElement('section');bar.className='report-activity-bar';

 const dateBox=document.createElement('div');dateBox.className='report-activity-date';
 const dateLabel=document.createElement('span');dateLabel.className='report-activity-label';dateLabel.textContent='REPORT DATE';
 const dateValue=document.createElement('strong');dateValue.textContent=today;
 const liveTime=document.createElement('small');liveTime.className='report-live-time';
 const updateLiveTime=()=>{liveTime.textContent='Live Time · '+new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(new Date());};
 updateLiveTime();setInterval(updateLiveTime,1000);
 dateBox.append(dateLabel,dateValue,liveTime);bar.append(dateBox);

 const categories=[
  ['OPENING','sfc_stock_samples'],['PRODUCTION','sfc_production_samples'],['SALES','sfc_sales_samples']
 ];
 categories.forEach(([label,key])=>{
  const item=document.createElement('div');item.className='report-activity-item';
  const name=document.createElement('span');name.className='report-activity-label';name.textContent=label;
  const time=document.createElement('strong');time.className='report-activity-time';
  const status=document.createElement('small');status.className='report-activity-state';
  const stamp=latestEntryStamp(key);
  if(stamp){
   time.textContent=new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(stamp));
   status.textContent='Updated';status.classList.add('is-updated');
   time.dateTime=stamp;
  }else{time.textContent='—';status.textContent='Not Updated';status.classList.add('is-not-updated');}
  item.append(name,time,status);bar.append(item);
 });
 root.append(bar);
}
function makeHead(root,kicker,title,subtitle,showActivity=true){
 const head=document.createElement('div');head.className='feed-report-head';
 const left=document.createElement('div');const tag=document.createElement('span');tag.className='report-kicker';tag.textContent=kicker;
 const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=subtitle;
 left.append(tag,h,p);head.append(left);root.append(head);
 if(showActivity)renderReportActivity(root);
}
function makeFeedSwitch(root,onChange){
 const sw=document.createElement('div');sw.className='feed-switch';
 ['Vannamei','Monodon'].forEach(feed=>{const b=document.createElement('button');b.type='button';b.className='feed-option'+(feed===activeFeed?' active':'');b.textContent=feed+' Feed';b.setAttribute('aria-pressed',feed===activeFeed?'true':'false');b.onclick=()=>onChange(feed);sw.append(b)});
 root.append(sw);
}
function getOpening(feed,item){
 const rows=factoryRows('sfc_stock_samples').filter(x=>x.feed===feed);
 const latest=rows[rows.length-1];if(!latest)return {u1:0,u2:0,total:0};
 if(feed==='Vannamei'){const u1=num(latest.values[item]?.u1),u2=num(latest.values[item]?.u2);return {u1,u2,total:u1+u2};}
 const total=num(latest.values[item]?.opening);return {u1:0,u2:0,total};
}
function getProduction(feed,item){
 const rows=factoryRows('sfc_production_samples').filter(x=>x.feed===feed&&x.values[item]!=null&&x.status!=='returned_to_shift');
 const sums={u1:0,u2:0,u3:0};let totalOnly=0;
 rows.forEach(x=>{if(x.unit==='Monodon'||x.unit==='All Units'){totalOnly+=num(x.values[item]);return;}const k=x.unit==='Unit 1'?'u1':x.unit==='Unit 2'?'u2':'u3';sums[k]+=num(x.values[item]);});
 return {...sums,total:sums.u1+sums.u2+sums.u3+totalOnly};
}
function getSales(feed,item){return factoryRows('sfc_sales_samples').filter(x=>x.feed===feed&&x.item===item).reduce((s,x)=>s+num(x.quantity),0)}
function renderShiftReports(root){
 makeHead(root,'PRODUCTION','Production Updates','Live production entries from all Units and Shifts. No approval workflow.');
 const records=factoryRows('sfc_production_samples').slice().sort((a,b)=>(Date.parse(b.updatedAt||b.submittedAt)||0)-(Date.parse(a.updatedAt||a.submittedAt)||0));
 const panel=document.createElement('div');panel.className='transaction-list';
 const heading=document.createElement('h3');heading.textContent='Unit-wise & Monodon Production Updates';panel.append(heading);
 ['Unit 1','Unit 2','Unit 3','Monodon'].forEach(unit=>{
  const section=document.createElement('div');section.className='shift-unit-block';
  const title=document.createElement('h3');title.textContent=unit;section.append(title);
  ['A','B','C','General'].forEach(shift=>{
   const matches=records.filter(r=>r.unit===unit&&(r.shift||'General')===shift);
   const line=document.createElement('div');line.className='transaction-row';
   const label=document.createElement('span');label.textContent=shift+' · '+(matches.length?matches.map(r=>(r.feed||'Feed')+' · '+(r.employee||'—')).join(' / '):'No update');
   line.append(label);
   if(matches.length){const view=document.createElement('button');view.type='button';view.className='secondary-btn';view.textContent='View';view.onclick=()=>{const detail=document.createElement('div');detail.className='transaction-list';const h=document.createElement('h3');h.textContent=unit+' · '+shift;detail.append(h);matches.forEach(r=>{const p=document.createElement('p');p.className='muted small';p.textContent=(r.feed||'Feed')+' · '+(r.employee||'—')+' · '+new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit'}).format(new Date(r.updatedAt||r.submittedAt));detail.append(p);});section.append(detail);};line.append(view);}
   section.append(line);
  });
  panel.append(section);
 });
 root.append(panel);
 const consolidated=document.createElement('div');consolidated.className='transaction-list';const h=document.createElement('h3');h.textContent='Consolidated Production';consolidated.append(h);
 ['Vannamei','Monodon'].forEach(feed=>{const sums={};records.filter(r=>r.feed===feed).forEach(r=>Object.entries(r.values||{}).forEach(([item,value])=>{if(value!=null)sums[item]=(sums[item]||0)+num(value);}));const p=document.createElement('p');p.className='muted small';p.textContent=feed+' · '+(Object.entries(sums).map(([item,value])=>item+': '+value.toFixed(3)+' MT').join(' | ')||'No production updated');consolidated.append(p);});
 root.append(consolidated);
}
function changeProdStatus(id,status){const all=readRecords('sfc_production_samples');const r=all.find(x=>x.recordId===id);if(r){r.status=status;r.statusAt=new Date().toISOString();localStorage.setItem('sfc_production_samples',JSON.stringify(all));}const root=document.getElementById('detailContent');root.innerHTML='';renderShiftReports(root);}
function statusLabel(s){return ({submitted_to_general:'Updated',reviewed_by_general:'Updated',pending_manager:'Updated',approved:'Updated',consolidated_by_general:'Updated',returned_to_shift:'Returned'})[s]||'Updated';}
function renderMyShiftReports(root){
 makeHead(root,'MY REPORTS','My Shift Production','Track reports submitted from your assigned Unit and Shift.');
 const employee=selectedPath.length>4?selectedPath[4]:(selectedPath[2]||'');
 const rows=factoryRows('sfc_production_samples').filter(x=>x.employee===employee);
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
 const rows=factoryRows('sfc_production_samples').filter(x=>x.status==='pending_manager');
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
 const approved=factoryRows('sfc_production_samples').filter(x=>x.status==='approved');
 const status=document.createElement('div');status.className='transaction-list';const sh=document.createElement('h3');sh.textContent='Approval Status';status.append(sh);
 ['Vannamei','Monodon'].forEach(feed=>{const list=approved.filter(x=>x.feed===feed);const p=document.createElement('p');p.className='muted small';p.textContent=feed+' · '+(list.length?'Approved ('+list.length+' shift entries)':'Not approved yet');status.append(p);});
 root.append(status);
}
function renderLastUpdated(root){
 const sections=[
  {key:'sfc_stock_samples',title:'Opening Stock',subtitle:'Godown · Opening entries',group:x=>x.feed||'Feed',fallback:'Godown'},
  {key:'sfc_production_samples',title:'Production Reports',subtitle:'Shift Incharges · Unit & Shift reports',group:x=>(x.unit||'Unit')+' · '+(x.shift||'Shift')+' · '+(x.feed||'Feed'),fallback:'Shift Incharge'},
  {key:'sfc_sales_samples',title:'Sales Reports',subtitle:'Sales team · Daily sales entries',group:x=>x.feed||'Feed',fallback:'Sales'}
 ];
 const wrap=document.createElement('section');wrap.className='report-updates-section';
 const heading=document.createElement('div');heading.className='report-updates-heading';
 const title=document.createElement('h3');title.textContent='Report Update Activity';
 const hint=document.createElement('span');hint.textContent='Today · Latest 3 in each section';
 heading.append(title,hint);wrap.append(heading);
 const grid=document.createElement('div');grid.className='report-updates-grid';
 sections.forEach(section=>{
  const rows=todayRows(section.key).filter(row=>row.updatedAt||row.submittedAt).map(row=>({
   label:section.group(row),person:row.employee||section.fallback,
   state:section.key==='sfc_production_samples'?statusLabel(row.status||'submitted_to_general'):'Submitted',
   stamp:row.updatedAt||row.submittedAt
  })).sort((a,b)=>(Date.parse(b.stamp)||0)-(Date.parse(a.stamp)||0));
  const card=document.createElement('article');card.className='report-update-card';
  const cardHead=document.createElement('div');cardHead.className='report-update-card-head';
  const name=document.createElement('b');name.textContent=section.title;
  const count=document.createElement('span');count.className='report-update-count';count.textContent=rows.length+' update(s)';
  cardHead.append(name,count);card.append(cardHead);
  const desc=document.createElement('p');desc.className='report-update-subtitle';desc.textContent=section.subtitle;card.append(desc);
  const list=document.createElement('div');list.className='report-update-list';
  const renderRows=(items)=>{list.innerHTML='';
   if(!items.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='No Recent Updates';list.append(empty);return;}
   items.forEach(update=>{
    const line=document.createElement('div');line.className='report-update-row';
    const left=document.createElement('div');left.className='report-update-main';
    const sectionName=document.createElement('strong');sectionName.textContent=update.label;
    const person=document.createElement('span');person.textContent=update.person;left.append(sectionName,person);
    const right=document.createElement('div');right.className='report-update-meta';
    const state=document.createElement('span');state.className='report-update-state';state.textContent=update.state;
    const when=document.createElement('time');when.dateTime=update.stamp;
    when.textContent=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(update.stamp));
    right.append(state,when);line.append(left,right);list.append(line);
   });
  };
  let expanded=false;renderRows(rows.slice(0,3));
  card.append(list);
  if(rows.length>3){
   const view=document.createElement('button');view.type='button';view.className='secondary-btn';view.textContent='View all updates ('+rows.length+')';
   view.onclick=()=>{expanded=!expanded;renderRows(expanded?rows:rows.slice(0,3));view.textContent=expanded?'Show latest 3':'View all updates ('+rows.length+')';};
   card.append(view);
  }
  grid.append(card);
 });
 wrap.append(grid);root.append(wrap);
}
function updateDashboardSummary(){
 const detail=document.getElementById('dashboardEntryStatusDetails');
 const overall=document.getElementById('dashboardEntryStatusOverall');
 const salesStatus=document.getElementById('dashboardSalesStatus');
 const salesUpdatedBy=document.getElementById('dashboardSalesUpdatedBy');
 const stockRows=factoryRows('sfc_stock_samples');
 const productionRows=factoryRows('sfc_production_samples');
 const openingComplete=['Vannamei','Monodon'].every(feed=>stockRows.some(x=>x.feed===feed));
 const unitKeys=new Set(productionRows.map(x=>x.unit||''));
 const prodStates=productionRows.map(x=>x.status||'approved');
 let productionState='Pending';
 if(productionRows.length){
  if(prodStates.includes('returned_to_shift'))productionState='Returned';
  else if(unitKeys.size===3)productionState='Completed';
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
 const salesRows=factoryRows('sfc_sales_samples');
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
 const godown=!forceView&&role==='Godown',salesMode=!forceView&&role==='Sales';
 const shiftProduction=!forceView&&role==='Shift Incharge';
 const generalProduction=!forceView&&role==='General Incharge';
 const managerProduction=!forceView&&role==='Manager';
 const legacyUnit=selectedPath.find(x=>/^Unit [123]$/.test(x))||'';
 const employeeName=selectedPath.includes('General Incharge')?(selectedPath[2]||''):(shiftProduction?(selectedPath[2]||''):(managerProduction?'Manager':''));
 const production=shiftProduction||generalProduction||managerProduction;
 const assignment={date:dayKey,shift:'General'};
 const vannamei=activeFeed==='Vannamei';
 const selectedShift=production?'General':(selectedPath.find(x=>/^Shift [123]$/.test(x))||'');
 const editable=godown||salesMode||production;
 makeHead(root,'DAILY OPERATIONS','Feed-wise Daily Report','All quantities in MT · Opening + Production − Sale = Closing');
 if(forceView&&['Godown','Sales','Shift Incharge','General Incharge','Manager'].includes(role)){
  const entry=document.createElement('button');entry.type='button';entry.className='entry-icon-btn';entry.innerHTML='<span aria-hidden="true">✎</span><b>Entry</b>';
  entry.setAttribute('aria-label','Open role-specific entry');
  entry.onclick=()=>{root.innerHTML='';renderUnifiedDailyTable(root,false);};
  root.append(entry);
 }
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderUnifiedDailyTable(root,forceView);});
 if(production){
  const assignmentNote=document.createElement('p');assignmentNote.className='production-assignment-hint';assignmentNote.textContent=vannamei?'Update all three Vannamei Unit production columns in one report.':'Update the combined Monodon production column in one report.';root.append(assignmentNote);
 }
 const data=feedData[activeFeed],van=activeFeed==='Vannamei';
 const salesRows=factoryRows('sfc_sales_samples').filter(x=>x.feed===activeFeed);
 const salesFor=item=>salesRows.filter(x=>x.item===item).reduce((sum,x)=>sum+num(x.quantity),0);
 const inputs=[],wrap=document.createElement('div');wrap.className='feed-table-wrap';
 const table=document.createElement('table');table.className='feed-table';
 const heads=van?['Item','U1 Opening (MT)','U2 Opening (MT)','U1 Production (MT)','U2 Production (MT)','U3 Production (MT)','Sale (MT)','Closing (MT)']:['Item','Opening (MT)','Production (MT)','Sale (MT)','Closing (MT)'];
 const thead=document.createElement('thead'),hr=document.createElement('tr');heads.forEach(label=>{const th=document.createElement('th');th.textContent=label;hr.append(th);});thead.append(hr);table.append(thead);
 const body=document.createElement('tbody');
 const latestProd=(u,item)=>factoryRows('sfc_production_samples').filter(x=>x.feed===activeFeed&&x.unit===u&&(!selectedShift||x.shift===selectedShift)&&x.values?.[item]!=null).slice(-1)[0];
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
  if(van){['Unit 1','Unit 2','Unit 3'].forEach((u,i)=>{const k='u'+(i+1),allowed=production&&!!selectedShift;cell(tr,p[k],allowed,item,k+'Production');});}
  else cell(tr,p.total,production&&!!selectedShift,item,'totalProduction');
  cell(tr,sale,salesMode,item,'sale');
  const closing=document.createElement('td');closing.className='closing-value';closing.textContent=(opening.total+p.total-sale).toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3});tr.append(closing);body.append(tr);
 });
 const totalRow=document.createElement('tr');totalRow.className='daily-total-row';
 const totalLabel=document.createElement('th');totalLabel.scope='row';totalLabel.textContent='TOTAL';totalRow.append(totalLabel);
 const totals={u1Opening:0,u2Opening:0,opening:0,u1Production:0,u2Production:0,u3Production:0,sale:0,closing:0};
 data.items.forEach(item=>{
  const opening=getOpening(activeFeed,item),p=getProduction(activeFeed,item),sale=salesFor(item);
  if(van){totals.u1Opening+=opening.u1;totals.u2Opening+=opening.u2;}else totals.opening+=opening.total;
  totals.u1Production+=p.u1;totals.u2Production+=p.u2;totals.u3Production+=p.u3;totals.totalProduction=(totals.totalProduction||0)+(van?p.total:p.total);
  totals.sale+=sale;totals.closing+=opening.total+p.total-sale;
 });
 const totalKeys=van?['u1Opening','u2Opening','u1Production','u2Production','u3Production','sale','closing']:['opening','totalProduction','sale','closing'];
 totalKeys.forEach(key=>{const td=document.createElement('td');td.textContent=totals[key].toLocaleString('en-IN',{minimumFractionDigits:3,maximumFractionDigits:3});if(key==='sale'||key==='closing')td.className='daily-total-highlight';totalRow.append(td);});
 body.append(totalRow);
 table.append(body);wrap.append(table);
 if(!editable){root.append(wrap);if(forceView)renderLastUpdated(root);const note=document.createElement('p');note.className='report-footnote';note.textContent='View only · All quantities are in MT.';root.append(note);return;}
 const form=document.createElement('form');form.className='entry-submit';
 form.innerHTML='';
 form.append(wrap);
 const submit=document.createElement('button');submit.className='primary-btn';submit.type='submit';
 submit.textContent=godown?'Submit Opening Stock →':salesMode?'Submit Sales →':'Update Production →';
 const feedback=document.createElement('p');feedback.className='save-feedback';feedback.setAttribute('aria-live','polite');form.append(submit,feedback);
 form.onsubmit=e=>{
  e.preventDefault();if(!inputs.some(input=>input.value!=='')){feedback.textContent='Please enter at least one quantity.';return;}
  const employee=employeeName||(localStorage.getItem('sfc_employee_'+role)||role),date=dayKey,stamp=new Date().toISOString();
  if(godown){
   const values={};data.items.forEach(item=>{values[item]=van?{u1:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='u1Opening')?.value),u2:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='u2Opening')?.value)}:{opening:num(inputs.find(x=>x.dataset.item===item&&x.dataset.key==='opening')?.value)};});
   const old=factoryRows('sfc_stock_samples').filter(x=>x.feed===activeFeed).slice(-1)[0],record={date,feed:activeFeed,employee,entryType:'Opening Entry',values,submittedAt:stamp,updatedAt:stamp};if(old)updateRecord('sfc_stock_samples',old.recordId,record);else saveRecord('sfc_stock_samples',record);
  }else if(salesMode){
   data.items.forEach(item=>{const input=inputs.find(x=>x.dataset.item===item);if(!input||input.value==='')return;const delta=num(input.value)-salesFor(item);if(Math.abs(delta)>0.000001)saveRecord('sfc_sales_samples',{date,feed:activeFeed,item,quantity:delta,employee,entryType:'Sale Entry',adjustment:true,submittedAt:stamp,updatedAt:stamp});});
  }else if(shiftProduction||generalProduction||managerProduction){
   if(!selectedShift){feedback.textContent='Please select Shift before updating Production.';return;}
   const unitNames=vannamei?['Unit 1','Unit 2','Unit 3']:['Monodon'];
   unitNames.forEach((recordUnit,index)=>{
    const key=vannamei?'u'+(index+1)+'Production':'totalProduction',values={};
    data.items.forEach(item=>{const input=inputs.find(x=>x.dataset.item===item&&x.dataset.key===key);values[item]=input&&input.value!==''?num(input.value):null;});
    if(!Object.values(values).some(value=>value!==null))return;
    const existing=factoryRows('sfc_production_samples').filter(x=>x.date===date&&x.feed===activeFeed&&x.unit===recordUnit&&((x.shift||'General')===selectedShift)).slice(-1)[0];
    const record={date,feed:activeFeed,unit:recordUnit,shift:selectedShift,employee,entryType:'Production Entry',values,status:'approved',approvedAt:stamp,submittedAt:existing?.submittedAt||stamp,updatedAt:stamp};
    if(existing)updateRecord('sfc_production_samples',existing.recordId,record);else saveRecord('sfc_production_samples',record);
   });
   window.sfcProductionAssignment=null;
  }
  feedback.textContent='✓ Production report submitted successfully. Day Report has been updated.';
  feedback.classList.add('is-success');
  feedback.setAttribute('role','status');
  submit.textContent='Update Production Again →';
  updateDashboardSummary();
  let backButton=form.querySelector('.production-back-dashboard');
  if(!backButton){backButton=document.createElement('button');backButton.type='button';backButton.className='secondary-btn production-back-dashboard';backButton.textContent='← Back to Day Report';backButton.onclick=showDashboard;form.append(backButton);}
 };
 root.append(form);
 const note=document.createElement('p');note.className='report-footnote';
 note.textContent=godown?'Only Opening Stock columns are editable.':salesMode?'Only Sales quantities are editable.':production?(vannamei?'All Unit Production columns are editable together.':'Monodon has one combined Production column.')+' Day Report updates immediately.':'';
 root.append(note);
}

const powerReportKey='sfc_power_reports';
const powerProfileKey='sfc_power_profile';
const defaultPowerProfile={serviceNumber:'',solarPlantName:'',solarPlantCapacityMW:'',maxMD:2350,maxSolarGenerationUnits:4000};
const readPowerProfile=()=>{try{return {...defaultPowerProfile,...JSON.parse(localStorage.getItem(powerProfileKey)||'{}')}}catch(e){return {...defaultPowerProfile}}};
const canEditPowerProfile=()=>selectedPath[0]==='Electrical';
function ensurePowerProfileStyles(){
 if(document.getElementById('sfcPowerProfileStyles'))return;
 const style=document.createElement('style');style.id='sfcPowerProfileStyles';
 style.textContent='.power-profile-summary{background:linear-gradient(145deg,#ffffff 0%,#f1fbfc 100%);border:1px solid #c8e6eb;border-radius:14px;padding:14px 16px;margin:0 0 16px;box-shadow:0 5px 16px rgba(12,83,99,.06)}.power-profile-summary .power-profile-head h3{font-size:14px;letter-spacing:.04em}.power-profile-summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-top:12px}.power-profile-summary-item{display:flex;flex-direction:column;gap:4px;padding:9px 10px;border-radius:10px;background:#fff;border:1px solid #e0f0f2;min-width:0}.power-profile-summary-item span{font-size:11px;color:#587781}.power-profile-summary-item b{font-size:13px;color:#124d5c;overflow-wrap:anywhere}.power-workspace-card{position:relative;overflow:hidden;border:1px solid #c7e6eb!important;border-radius:18px!important;background:linear-gradient(145deg,#ffffff 0%,#f0fbfc 100%)!important;box-shadow:0 8px 22px rgba(12,83,99,.09)!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}.power-workspace-card:before{content:"";position:absolute;inset:0 auto 0 0;width:4px;background:linear-gradient(180deg,#19b8c4,#087b91)}.power-workspace-card:hover{transform:translateY(-2px);border-color:#72cbd2!important;box-shadow:0 12px 28px rgba(12,83,99,.15)!important}.power-workspace-card .tile-icon{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:#dff6f7;color:#087b91;font-size:25px;margin-bottom:10px}.power-workspace-card b{color:#124d5c}.power-workspace-card>span:last-child{color:#587781;line-height:1.45}.power-profile-panel{background:#f3fbfc;border:1px solid #c8e6eb;border-radius:14px;padding:16px;margin:0 0 18px}.power-profile-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.power-profile-head h3{margin:0;color:#15596a}.power-profile-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:14px}.power-profile-grid .power-field input{width:100%;box-sizing:border-box}.power-profile-readonly{display:flex;flex-wrap:wrap;gap:10px 18px;margin-top:12px;color:#245765;font-size:13px}.power-profile-readonly b{color:#123f4b}.power-profile-note{font-size:12px;color:#52717a;margin:8px 0 0}.power-profile-actions{display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap}.power-md-warning{display:block;color:#c62828;font-weight:800;font-size:12px;margin-top:5px}.power-md-exceeded{color:#c62828!important;border-color:#c62828!important;background:#fff1f1!important;font-weight:800!important}.power-md-exceeded-text{color:#c62828!important;font-weight:900!important}';
 document.head.append(style);
}
function renderPowerProfilePanel(root,editable=canEditPowerProfile()){
 ensurePowerProfileStyles();
 const profile=readPowerProfile(),panel=document.createElement('section');panel.className='power-profile-panel';
 const head=document.createElement('div');head.className='power-profile-head';const title=document.createElement('h3');title.textContent='SML POWER PROFILE';head.append(title);
 const status=document.createElement('span');status.className='muted small';status.textContent=editable?'Edit Settings':'View Only';head.append(status);panel.append(head);
 const fields=[['serviceNumber','APEPDCL Service Number','text'],['solarPlantName','Solar Plant Name','text'],['solarPlantCapacityMW','Solar Plant Capacity (MW)','number'],['maxMD','Maximum MD (KVA)','number'],['maxSolarGenerationUnits','Maximum Solar Generation (Units)','number']];
 if(editable){
  const form=document.createElement('div');form.className='power-profile-grid';
  fields.forEach(([key,label,type])=>{const wrap=document.createElement('div');wrap.className='power-field';const lab=document.createElement('label');lab.textContent=label;const input=document.createElement('input');input.name=key;input.type=type;input.value=profile[key]??'';if(type==='number'){input.min='0';input.step='any';input.inputMode='decimal';}wrap.append(lab,input);form.append(wrap);});
  const actions=document.createElement('div');actions.className='power-profile-actions';const save=document.createElement('button');save.type='button';save.className='primary-btn';save.textContent='Save SML Profile';const feedback=document.createElement('span');feedback.className='save-feedback';feedback.setAttribute('aria-live','polite');actions.append(save,feedback);form.append(actions);
  save.onclick=()=>{const next={};fields.forEach(([key,,type])=>{next[key]=form.querySelector('[name="'+key+'"]').value.trim();if(type==='number')next[key]=Number(next[key]||0);});if(!(next.maxMD>0)||!(next.maxSolarGenerationUnits>0)){feedback.textContent='Maximum MD and Maximum Solar Generation must be greater than zero.';return;}localStorage.setItem(powerProfileKey,JSON.stringify({...defaultPowerProfile,...next,updatedAt:new Date().toISOString()}));feedback.textContent='SML Power Profile saved successfully on this device.';};
  panel.append(form);
 }else{
  const info=document.createElement('div');info.className='power-profile-readonly';
  fields.forEach(([key,label])=>{const item=document.createElement('span');const b=document.createElement('b');b.textContent=label+': ';item.append(b,document.createTextNode(profile[key]!==''&&profile[key]!==undefined?String(profile[key]):'Not set'));info.append(item);});panel.append(info);
  const note=document.createElement('p');note.className='power-profile-note';note.textContent='SML Profile settings can be updated by the Electrical Power Section role or Management.';panel.append(note);
 }
 root.append(panel);
}
function powerProfileForRecord(record){return {...defaultPowerProfile,...(record?.maxSolarGenerationUnits?{maxSolarGenerationUnits:record.maxSolarGenerationUnits}:{}),...(record?.maxMD?{maxMD:record.maxMD}:{}),...(record?.powerProfileSnapshot||{})};}
function powerSolarLimitForRecord(record){return Number(powerProfileForRecord(record).maxSolarGenerationUnits||readPowerProfile().maxSolarGenerationUnits||4000);}
function renderPowerProfileSummary(root,profile){
 ensurePowerProfileStyles();
 const panel=document.createElement('section');panel.className='power-profile-summary';
 const head=document.createElement('div');head.className='power-profile-head';
 const title=document.createElement('h3');title.textContent='SML POWER PROFILE';head.append(title);
 const tag=document.createElement('span');tag.className='muted small';tag.textContent='Report Reference';head.append(tag);panel.append(head);
 const grid=document.createElement('div');grid.className='power-profile-summary-grid';
 [['APEPDCL Service Number',profile.serviceNumber||'Not set'],['Solar Plant Name',profile.solarPlantName||'Not set'],['Solar Plant Capacity',((profile.solarPlantCapacityMW??'')!==''?profile.solarPlantCapacityMW:'Not set')+' MW'],['Maximum MD',(powerFmt(profile.maxMD)+' KVA')],['Maximum Solar Generation',powerFmt(profile.maxSolarGenerationUnits)+' Units']].forEach(([label,value])=>{const item=document.createElement('div');item.className='power-profile-summary-item';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=value;item.append(name,val);grid.append(item);});
 panel.append(grid);root.append(panel);return panel;
}

const powerFields=[
 {section:'01 · APEPDCL',subtitle:'Grid power readings and monthly cumulative consumption',fields:[
  ['aShift','A Shift Units','units'],['bShift','B Shift Units','units'],['cShift','C Shift Units','units'],
  ['dayUnits','Day Units Consumption','units',true],['tillUnits','Till Date Units Consumption','units',true],
  ['mdRecorded','MD Recorded','kva'],['powerCutTime','Power Cut Duration','duration']
 ]},
 {section:'02 · SOLAR',subtitle:'Daily generation and monthly cumulative generation',fields:[
  ['dayGeneration','Day Generation','units'],['generationPercent','Generation %','percent',true],['tillGeneration','Till Date Generation','units',true]
 ]},
 {section:'03 · 750 KVA DG',subtitle:'Daily generator readings · Monthly running total shown below',fields:[
  ['dg750Run','Run Time','duration'],['dg750Units','DG Units','units'],['dg750Diesel','Diesel Consumption','litres']
 ]},
 {section:'04 · 180 KVA DG',subtitle:'Daily generator readings · Monthly running total shown below',fields:[
  ['dg180Run','Run Time','duration'],['dg180Units','DG Units','units'],['dg180Diesel','Diesel Consumption','litres']
 ]},
 {section:'05 · DAILY SUMMARY',subtitle:'Automatically calculated daily DG totals',fields:[
  ['totalDgUnits','Total DG Units','units',true],['dayDiesel','Day Diesel Consumption','litres',true]
 ]}
];
const powerNumberKeys=['aShift','bShift','cShift','mdRecorded','dayGeneration','generationPercent','dg750Units','dg750Diesel','dg180Units','dg180Diesel'];
const monthKey=date=>(date||'').slice(0,7);
const powerDateLabel=date=>{if(!date)return '—';const [y,m,d]=date.split('-');return d+'/'+m+'/'+y;};
const powerRecords=()=>readRecords(powerReportKey).slice().sort((a,b)=>b.date.localeCompare(a.date));
const powerFmt=(v,digits=0)=>Number(v||0).toLocaleString('en-IN',{maximumFractionDigits:digits});
const durationMinutes=value=>{if(!value)return 0;const parts=String(value).split(':').map(Number);return (parts[0]||0)*60+(parts[1]||0);};
const minutesDuration=minutes=>{const n=Math.max(0,Math.round(minutes||0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
const monthRows=(date,records=readRecords(powerReportKey))=>records.filter(r=>monthKey(r.date)===monthKey(date)&&r.date<=date);
const monthTotals=(date,records=readRecords(powerReportKey))=>{
 const rows=monthRows(date,records);
 const sum=key=>rows.reduce((n,r)=>n+Number(r[key]||0),0);
 return {
  tillUnits:sum('dayUnits'),tillGeneration:sum('dayGeneration'),tillDiesel:sum('dayDiesel'),
  dg750Run:minutesDuration(rows.reduce((n,r)=>n+durationMinutes(r.dg750Run),0)),
  dg750Units:sum('dg750Units'),dg750Diesel:sum('dg750Diesel'),
  dg180Run:minutesDuration(rows.reduce((n,r)=>n+durationMinutes(r.dg180Run),0)),
  dg180Units:sum('dg180Units'),dg180Diesel:sum('dg180Diesel'),
  totalDgUnits:sum('totalDgUnits'),dayDiesel:sum('dayDiesel')
 };
};
function powerFieldInput(field,record={}){
 const [key,label,type,calculated]=field;
 const wrap=document.createElement('div');wrap.className='power-field';
 const lab=document.createElement('label');lab.htmlFor='power_'+key;lab.textContent=label;wrap.append(lab);
 const input=document.createElement('input');input.id='power_'+key;input.name=key;input.dataset.powerKey=key;
 input.type=type==='duration'?'text':'number';
 if(input.type==='number'){input.min='0';input.step=type==='percent'?'0.01':'any';input.inputMode='decimal';}
 else {input.inputMode='numeric';input.pattern='[0-9]{1,2}:[0-5][0-9]';input.maxLength=5;input.autocomplete='off';input.addEventListener('keydown',event=>{const start=input.selectionStart,end=input.selectionEnd;if(event.key==='Backspace'&&start===end&&start===3){event.preventDefault();input.setRangeText('',1,2,'end');input.dispatchEvent(new Event('input',{bubbles:true}));}else if(event.key==='Delete'&&start===end&&start===2){event.preventDefault();input.setRangeText('',3,4,'end');input.dispatchEvent(new Event('input',{bubbles:true}));}});input.addEventListener('input',()=>{const start=input.selectionStart??input.value.length;const before=input.value.slice(0,start).replace(/\D/g,'').length;const digits=input.value.replace(/\D/g,'').slice(0,4);const formatted=digits.length>2?digits.slice(0,2)+':'+digits.slice(2):digits;input.value=formatted;let pos=before+(before>2?1:0);if(digits.length===2&&pos===2)pos=3;input.setSelectionRange(Math.min(pos,formatted.length),Math.min(pos,formatted.length));});}
 input.placeholder=type==='duration'?'HH:MM':'Enter value';
 if(record[key]!==undefined&&record[key]!==null)input.value=record[key];
 if(calculated){input.readOnly=true;input.classList.add('power-calculated');}
 wrap.append(input);
 const unit=document.createElement('small');unit.textContent=type==='litres'?'Litres':type==='percent'?'%':type==='kva'?'KVA':type==='duration'?'Duration (HH:MM)':'Units';wrap.append(unit);
 return wrap;
}
function appendMonthlyRunning(root,date,recordOverride=null){
 const totals=monthTotals(date);
 const panel=document.createElement('div');panel.className='power-running-total';
 const heading=document.createElement('b');heading.textContent='Month Running Total · Up to '+powerDateLabel(date);panel.append(heading);
 const grid=document.createElement('div');grid.className='power-running-grid';
 const rows=[
  ['750 KVA DG · Run Time',totals.dg750Run],['750 KVA DG · Units',powerFmt(totals.dg750Units,2)],['750 KVA DG · Diesel',powerFmt(totals.dg750Diesel,2)+' L'],
  ['180 KVA DG · Run Time',totals.dg180Run],['180 KVA DG · Units',powerFmt(totals.dg180Units,2)],['180 KVA DG · Diesel',powerFmt(totals.dg180Diesel,2)+' L']
 ];
 rows.forEach(([label,value])=>{const item=document.createElement('div');item.className='power-running-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=value;item.append(l,v);grid.append(item)});
 panel.append(grid);root.append(panel);
}
function renderPowerEntry(root,startEditingRecord=null){
 makeHead(root,'ELECTRICAL DEPARTMENT','Daily Power Report','One report per day · Monthly cumulative values calculate automatically.',false);
 const form=document.createElement('form');form.className='power-entry-form';
 const top=document.createElement('div');top.className='power-entry-date';
 const dateWrap=document.createElement('div');dateWrap.className='power-field';const label=document.createElement('label');label.textContent='Report Date (DD/MM/YYYY)';label.htmlFor='powerReportDate';const date=document.createElement('input');date.type='date';date.id='powerReportDate';date.name='date';date.value=dayKey;date.required=true;date.max=dayKey;dateWrap.append(label,date);top.append(dateWrap);
 const dateStatus=document.createElement('p');dateStatus.className='power-entry-hint';dateStatus.textContent='Display format: DD/MM/YYYY. Monthly totals include this date and earlier submitted days in the same month.';top.append(dateStatus);form.append(top);
 const profileAtEntry={...readPowerProfile(),...(startEditingRecord?.powerProfileSnapshot||{}),...(startEditingRecord?.maxMD?{maxMD:startEditingRecord.maxMD}:{}),...(startEditingRecord?.maxSolarGenerationUnits?{maxSolarGenerationUnits:startEditingRecord.maxSolarGenerationUnits}:{})};
 const sections=[];
 powerFields.forEach(group=>{
  const fields=group.fields.map(field=>{const copy=[...field];if(copy[0]==='mdRecorded')copy[1]='MD Recorded (Max '+profileAtEntry.maxMD+' KVA)';if(copy[0]==='generationPercent')copy[1]='Generation % (of '+powerFmt(profileAtEntry.maxSolarGenerationUnits)+' Units)';return copy;});
  const section=document.createElement('section');section.className='power-entry-section';
  const head=document.createElement('div');head.className='power-section-heading';
  const copy=document.createElement('div');const h=document.createElement('h3');h.textContent=group.section;const p=document.createElement('p');p.textContent=group.subtitle;copy.append(h,p);
  const icon=document.createElement('span');icon.className='power-section-mark';icon.textContent='✓';head.append(copy,icon);section.append(head);
  const grid=document.createElement('div');grid.className='power-fields-grid';
  fields.forEach(field=>grid.append(powerFieldInput(field)));section.append(grid);form.append(section);sections.push(section);
 });
 const runningMount=document.createElement('div');runningMount.className='power-running-mount';form.append(runningMount);
 const employee=document.createElement('div');employee.className='power-entry-footer';
 const emp=document.createElement('div');emp.className='power-field';const empLabel=document.createElement('label');empLabel.textContent='Submitted By';empLabel.htmlFor='powerEmployee';const empInput=document.createElement('input');empInput.id='powerEmployee';empInput.name='employee';empInput.required=true;empInput.placeholder='Enter employee name';emp.append(empLabel,empInput);
 const submit=document.createElement('button');submit.type='submit';submit.className='primary-btn';submit.textContent='Submit Daily Power Report →';employee.append(emp,submit);form.append(employee);
 const feedback=document.createElement('p');feedback.className='save-feedback';feedback.setAttribute('aria-live','polite');form.append(feedback);
 let editingRecordId=null;
 const val=k=>Number(form.elements[k]?.value||0);
 const mdWarning=document.createElement('small');mdWarning.className='power-md-warning';mdWarning.setAttribute('role','alert');const mdInput=form.elements.mdRecorded;mdInput.closest('.power-field').append(mdWarning);
 const updateMDWarning=()=>{const exceeded=val('mdRecorded')>Number(profileAtEntry.maxMD||2350);mdInput.classList.toggle('power-md-exceeded',exceeded);mdWarning.textContent=exceeded?'⚠ WARNING: MD limit exceeded ('+profileAtEntry.maxMD+' KVA). Report can still be submitted.':'';};
 const updateDerived=()=>{
  form.elements.dayUnits.value=(val('aShift')+val('bShift')+val('cShift')).toFixed(2).replace(/\.?0+$/,'');
  form.elements.generationPercent.value=(val('dayGeneration')/Number(profileAtEntry.maxSolarGenerationUnits||4000)*100).toFixed(2).replace(/\.?0+$/,'');
  updateMDWarning();
  form.elements.totalDgUnits.value=(val('dg750Units')+val('dg180Units')).toFixed(2).replace(/\.?0+$/,'');
  form.elements.dayDiesel.value=(val('dg750Diesel')+val('dg180Diesel')).toFixed(2).replace(/\.?0+$/,'');
 };
 const updateCumulative=()=>{
  updateDerived();
  const prior=monthTotals(date.value,readRecords(powerReportKey).filter(r=>!editingRecordId||r.recordId!==editingRecordId));
  form.elements.tillUnits.value=(prior.tillUnits+val('dayUnits')).toFixed(2).replace(/\.?0+$/,'');
  form.elements.tillGeneration.value=(prior.tillGeneration+val('dayGeneration')).toFixed(2).replace(/\.?0+$/,'');
  runningMount.innerHTML='';
  const preview={...prior,dg750Run:minutesDuration(durationMinutes(prior.dg750Run)+durationMinutes(form.elements.dg750Run.value)),dg750Units:prior.dg750Units+val('dg750Units'),dg750Diesel:prior.dg750Diesel+val('dg750Diesel'),dg180Run:minutesDuration(durationMinutes(prior.dg180Run)+durationMinutes(form.elements.dg180Run.value)),dg180Units:prior.dg180Units+val('dg180Units'),dg180Diesel:prior.dg180Diesel+val('dg180Diesel')};
  const panel=document.createElement('div');panel.className='power-running-total';
  const heading=document.createElement('b');heading.textContent='Month Running Total · Up to '+powerDateLabel(date.value);panel.append(heading);
  const grid=document.createElement('div');grid.className='power-running-grid';
  [['750 KVA DG · Run Time',preview.dg750Run],['750 KVA DG · Units',powerFmt(preview.dg750Units,2)],['750 KVA DG · Diesel',powerFmt(preview.dg750Diesel,2)+' L'],['180 KVA DG · Run Time',preview.dg180Run],['180 KVA DG · Units',powerFmt(preview.dg180Units,2)],['180 KVA DG · Diesel',powerFmt(preview.dg180Diesel,2)+' L']].forEach(([l,v])=>{const item=document.createElement('div');item.className='power-running-item';const name=document.createElement('span');name.textContent=l;const value=document.createElement('strong');value.textContent=v;item.append(name,value);grid.append(item)});
  panel.append(grid);runningMount.append(panel);
 };
 const lockExisting=record=>{
  editingRecordId=record.recordId||null;
  form.querySelectorAll('input,button').forEach(el=>el.disabled=true);
  date.disabled=false;
  dateStatus.textContent='Report Submitted · '+powerDateLabel(record.date);
  feedback.textContent='Submitted by '+(record.employee||'Electrical')+' · '+new Date(record.submittedAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
  submit.textContent='Already Submitted ✓';
  const edit=document.createElement('button');edit.type='button';edit.className='secondary-btn power-edit-report';edit.textContent='Edit Submitted Report';edit.disabled=false;
  edit.onclick=()=>{form.querySelectorAll('.power-entry-section input').forEach(input=>{input.disabled=false;const key=input.dataset.powerKey;if(key&&record[key]!==undefined)input.value=record[key];});empInput.disabled=false;empInput.value=record.employee||'';date.disabled=true;submit.disabled=false;submit.textContent='Update & Resubmit Report →';edit.remove();editingRecordId=record.recordId||null;dateStatus.textContent='Editing submitted report · '+powerDateLabel(record.date);updateCumulative();};
  employee.insertBefore(edit,submit);
  runningMount.innerHTML='';appendMonthlyRunning(runningMount,record.date);
 };
 const syncDate=()=>{
  const found=readRecords(powerReportKey).find(x=>x.date===date.value);
  form.querySelectorAll('.power-entry-section input').forEach(i=>{if(!i.readOnly)i.value='';});
  empInput.value='';
  form.querySelectorAll('input,button').forEach(el=>el.disabled=false);
  editingRecordId=null;employee.querySelector('.power-edit-report')?.remove();
  if(found){lockExisting(found);return;}
  dateStatus.textContent='No report submitted for '+powerDateLabel(date.value)+'.';
  feedback.textContent='';
  updateCumulative();
 };
 ['aShift','bShift','cShift','dayGeneration','dg750Run','dg750Units','dg750Diesel','dg180Run','dg180Units','dg180Diesel','mdRecorded'].forEach(k=>form.elements[k].addEventListener('input',updateCumulative));
 date.addEventListener('change',syncDate);
 syncDate();
 if(startEditingRecord){const editButton=form.querySelector('.power-edit-report');if(editButton)editButton.click();}
 form.onsubmit=e=>{
  e.preventDefault();
  const selectedDate=date.value;
  const existing=readRecords(powerReportKey).find(x=>x.date===selectedDate);
  if(existing&&(!editingRecordId||existing.recordId!==editingRecordId)){feedback.textContent='A report already exists for this date.';return;}
  const mdValue=Number(form.elements.mdRecorded.value||0);const mdExceeded=mdValue>Number(profileAtEntry.maxMD||2350);
  for(const key of ['powerCutTime','dg750Run','dg180Run']){const value=form.elements[key].value||'00:00';if(!/^\d{1,2}:[0-5]\d$/.test(value)){feedback.textContent='Enter all durations in HH:MM format.';form.elements[key].focus();return;}}
  updateCumulative();
  const previous=editingRecordId?readRecords(powerReportKey).find(x=>x.recordId===editingRecordId):null;
  const record={...(previous||{}),date:selectedDate,employee:empInput.value.trim(),submittedAt:previous?.submittedAt||new Date().toISOString(),editedAt:previous?new Date().toISOString():null,editCount:(previous?.editCount||0)+(previous?1:0)};
  powerNumberKeys.forEach(k=>record[k]=Number(form.elements[k]?.value||0));
  record.powerProfileSnapshot={...profileAtEntry};record.mdLimitExceeded=mdExceeded;record.serviceNumber=profileAtEntry.serviceNumber;record.solarPlantName=profileAtEntry.solarPlantName;record.solarPlantCapacityMW=profileAtEntry.solarPlantCapacityMW;record.maxMD=Number(profileAtEntry.maxMD||2350);record.maxSolarGenerationUnits=Number(profileAtEntry.maxSolarGenerationUnits||4000);
  ['powerCutTime','dg750Run','dg180Run'].forEach(k=>record[k]=form.elements[k]?.value||'00:00');
  record.dayUnits=val('dayUnits');record.tillUnits=val('tillUnits');record.generationPercent=val('generationPercent');record.tillGeneration=val('tillGeneration');record.totalDgUnits=val('totalDgUnits');record.dayDiesel=val('dayDiesel');const dieselPriorRecords=readRecords(powerReportKey).filter(r=>!editingRecordId||r.recordId!==editingRecordId);record.tillDiesel=monthTotals(selectedDate,dieselPriorRecords).tillDiesel+record.dayDiesel;
  if(previous){const all=readRecords(powerReportKey),idx=all.findIndex(x=>x.recordId===editingRecordId);if(idx>=0){all[idx]={...record,recordId:editingRecordId};localStorage.setItem(powerReportKey,JSON.stringify(all));record.recordId=editingRecordId;}}
  else {saveRecord(powerReportKey,record);record.recordId=readRecords(powerReportKey).find(x=>x.date===selectedDate)?.recordId;}
  editingRecordId=null;feedback.textContent=(previous?'Daily Power Report updated and resubmitted successfully.':'Daily Power Report submitted successfully.')+(mdExceeded?' ⚠ WARNING: MD exceeded the configured limit; report saved in RED.':'');
  lockExisting(record);updatePowerSubmissionStatus();
 };
 root.append(form);
}
function renderPowerReportDetail(root,record){
 makeHead(root,'DAILY POWER REPORT',powerDateLabel(record.date),'Submitted by '+(record.employee||'Electrical')+' · '+new Date(record.submittedAt).toLocaleString('en-IN'),false);
 addPowerReportNavigation(root);
 // Prefer non-empty historical profile values; use the current SML Profile for missing legacy fields.
 const currentProfile=readPowerProfile();
 const snapshot=record?.powerProfileSnapshot||{};
 const textValue=(key)=>snapshot[key]!==undefined&&snapshot[key]!==null&&String(snapshot[key]).trim()!==''?snapshot[key]:(record?.[key]!==undefined&&record?.[key]!==null&&String(record[key]).trim()!==''?record[key]:(currentProfile[key]??''));
 const numberValue=(key)=>Number(snapshot[key]||record?.[key]||currentProfile[key]||defaultPowerProfile[key]||0);
 const savedProfile={
  ...currentProfile,
  serviceNumber:textValue('serviceNumber'),
  solarPlantName:textValue('solarPlantName'),
  solarPlantCapacityMW:textValue('solarPlantCapacityMW'),
  maxMD:numberValue('maxMD'),
  maxSolarGenerationUnits:numberValue('maxSolarGenerationUnits')
 };
 const mdLimit=Number(savedProfile.maxMD||2350);
 const mdExceeded=Number(record.mdRecorded||0)>mdLimit;
 renderPowerProfileSummary(root,savedProfile);
 if(mdExceeded){const warning=document.createElement('p');warning.className='power-md-warning';warning.textContent='⚠ WARNING: Maximum MD exceeded. Recorded '+powerFmt(record.mdRecorded,2)+' KVA against '+powerFmt(mdLimit,2)+' KVA. Report was submitted.';root.append(warning);}
 // Legacy reports may contain saved calculated totals but not the original shift/DG inputs.
 const hasInputs=(r,keys)=>keys.some(k=>r?.[k]!==undefined&&r?.[k]!==null&&r[k]!=='');
 const dailyUnits=r=>hasInputs(r,['aShift','bShift','cShift'])?Number(r.aShift||0)+Number(r.bShift||0)+Number(r.cShift||0):Number(r.dayUnits||0);
 const dailyDgUnits=r=>hasInputs(r,['dg750Units','dg180Units'])?Number(r.dg750Units||0)+Number(r.dg180Units||0):Number(r.totalDgUnits||0);
 const dailyDiesel=r=>hasInputs(r,['dg750Diesel','dg180Diesel'])?Number(r.dg750Diesel||0)+Number(r.dg180Diesel||0):Number(r.dayDiesel||0);
 const viewRecord={...record};
 viewRecord.dayUnits=dailyUnits(record);
 viewRecord.generationPercent=Number(savedProfile.maxSolarGenerationUnits)>0?Number(record.dayGeneration||0)/Number(savedProfile.maxSolarGenerationUnits)*100:0;
 viewRecord.totalDgUnits=dailyDgUnits(record);
 viewRecord.dayDiesel=dailyDiesel(record);
 const monthRecords=readRecords(powerReportKey).filter(r=>monthKey(r.date)===monthKey(record.date)&&r.date<=record.date);
 const sum=key=>monthRecords.reduce((n,r)=>n+Number(r[key]||0),0);
 const tillUnits=monthRecords.reduce((n,r)=>n+dailyUnits(r),0);
 const tillGeneration=sum('dayGeneration');
 const tillDiesel=monthRecords.reduce((n,r)=>n+dailyDiesel(r),0);
 const totals={
  tillUnits,tillGeneration,tillDiesel,
  dg750Run:minutesDuration(monthRecords.reduce((n,r)=>n+durationMinutes(r.dg750Run),0)),
  dg750Units:sum('dg750Units'),dg750Diesel:sum('dg750Diesel'),
  dg180Run:minutesDuration(monthRecords.reduce((n,r)=>n+durationMinutes(r.dg180Run),0)),
  dg180Units:sum('dg180Units'),dg180Diesel:sum('dg180Diesel')
 };
 viewRecord.tillUnits=tillUnits;
 viewRecord.tillGeneration=tillGeneration;
 powerFields.forEach(group=>{
  const section=document.createElement('section');section.className='power-view-section';
  const h=document.createElement('h3');h.textContent=group.section;const p=document.createElement('p');p.className='power-view-subtitle';p.textContent=group.subtitle;section.append(h,p);
  const grid=document.createElement('div');grid.className='power-view-grid';
  group.fields.forEach(([key,baseLabel,type])=>{
   const label=key==='mdRecorded'?'MD Recorded (Max '+mdLimit+' KVA)':key==='generationPercent'?'Generation % (of '+powerFmt(savedProfile.maxSolarGenerationUnits)+' Units)':baseLabel;
   const item=document.createElement('div');item.className='power-view-item';const name=document.createElement('span');name.textContent=label;
   const value=document.createElement('b');const v=viewRecord[key];value.textContent=(v===undefined||v===null||v==='')?'—':(type==='duration'?v:powerFmt(v,type==='percent'?2:0)+(type==='litres'?' L':type==='kva'?' KVA'));if(key==='mdRecorded'&&mdExceeded)value.classList.add('power-md-exceeded-text');item.append(name,value);grid.append(item);
  });section.append(grid);root.append(section);
 });
 const running=document.createElement('section');running.className='power-view-section';const h=document.createElement('h3');h.textContent='Month Running Totals · Up to '+powerDateLabel(record.date);running.append(h);
 const grid=document.createElement('div');grid.className='power-view-grid';
 [['APEPDCL Till Date Units',totals.tillUnits],['Solar Till Date Generation',totals.tillGeneration],['750 KVA DG Run Time',totals.dg750Run],['750 KVA DG Units',powerFmt(totals.dg750Units,2)],['750 KVA DG Diesel',powerFmt(totals.dg750Diesel,2)+' L'],['180 KVA DG Run Time',totals.dg180Run],['180 KVA DG Units',powerFmt(totals.dg180Units,2)],['180 KVA DG Diesel',powerFmt(totals.dg180Diesel,2)+' L'],['Till Date Diesel',totals.tillDiesel]].forEach(([l,v])=>{const item=document.createElement('div');item.className='power-view-item';const name=document.createElement('span');name.textContent=l;const value=document.createElement('b');value.textContent=typeof v==='number'?powerFmt(v,2):v;item.append(name,value);grid.append(item)});
 running.append(grid);root.append(running);
 if(selectedPath[0]==='Electrical'){
  const actions=document.createElement('div');actions.className='power-detail-actions';
  const edit=document.createElement('button');edit.type='button';edit.className='primary-btn';edit.textContent='Edit Report';
  edit.onclick=()=>{root.innerHTML='';renderPowerEntry(root,record);};
  actions.append(edit);root.append(actions);
 }
}
function downloadPowerMonthExcel(month,records){
 const monthDate=new Date(month+'-01T00:00:00');
 const monthName=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(monthDate).toUpperCase();
 const rows=records.filter(r=>monthKey(r.date)===month).slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(!rows.length)return;
 const latestProfile=powerProfileForRecord(rows[rows.length-1]);
 const maxMd=Number(latestProfile.maxMD||0);
 const headers=[
  'Date','A Shift','B Shift','C Shift','Day Units Consumption','Till Date Units Consumption',
  'MD Recorded','Power Cut Time','Day Generation','% Generation','Till Date Generation',
  '750 KVA Run Time (HH:MM)','750 KVA DG Units','750 KVA Diesel Consumption (Ltrs)',
  '180 KVA Run Time (HH:MM)','180 KVA DG Units','180 KVA Diesel Consumption (Ltrs)',
  'Total DG Units','Day Diesel Consumption (Ltrs)','Till Date Diesel Consumption (Ltrs)'
 ];
 const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 let tillUnits=0,tillGeneration=0,tillDiesel=0,tillSolarLimit=0;
 let powerCutMinutes=0,dg750Minutes=0,dg180Minutes=0;
 let sumA=0,sumB=0,sumC=0,sumDayUnits=0,sumDayGeneration=0,sum750Units=0,sum750Diesel=0,sum180Units=0,sum180Diesel=0,sumTotalDg=0,sumDayDiesel=0;
 const bodyRows=rows.map(r=>{
  const p=powerProfileForRecord(r);
  const a=Number(r.aShift||0),b=Number(r.bShift||0),c=Number(r.cShift||0);
  const dayUnits=a+b+c;
  const dayGeneration=Number(r.dayGeneration||0);
  const dg750Units=Number(r.dg750Units||0),dg180Units=Number(r.dg180Units||0);
  const dg750Diesel=Number(r.dg750Diesel||0),dg180Diesel=Number(r.dg180Diesel||0);
  const totalDg=dg750Units+dg180Units;
  const dayDiesel=dg750Diesel+dg180Diesel;
  tillUnits+=dayUnits;tillGeneration+=dayGeneration;tillDiesel+=dayDiesel;
  tillSolarLimit+=powerSolarLimitForRecord(r);
  powerCutMinutes+=durationMinutes(r.powerCutTime);
  dg750Minutes+=durationMinutes(r.dg750Run);dg180Minutes+=durationMinutes(r.dg180Run);
  sumA+=a;sumB+=b;sumC+=c;sumDayUnits+=dayUnits;sumDayGeneration+=dayGeneration;
  sum750Units+=dg750Units;sum750Diesel+=dg750Diesel;sum180Units+=dg180Units;sum180Diesel+=dg180Diesel;
  sumTotalDg+=totalDg;sumDayDiesel+=dayDiesel;
  const dayPercent=Number(p.maxSolarGenerationUnits)>0?dayGeneration/Number(p.maxSolarGenerationUnits)*100:0;
  return [
   powerDateLabel(r.date),a,b,c,dayUnits,tillUnits,Number(r.mdRecorded||0),r.powerCutTime||'00:00',
   dayGeneration,dayPercent,tillGeneration,minutesDuration(durationMinutes(r.dg750Run)),
   dg750Units,dg750Diesel,minutesDuration(durationMinutes(r.dg180Run)),dg180Units,dg180Diesel,
   totalDg,dayDiesel,tillDiesel
  ];
 });
 const totalSolarPercent=tillSolarLimit>0?sumDayGeneration/tillSolarLimit*100:0;
 const totals=[
  'MONTH TOTAL',sumA,sumB,sumC,sumDayUnits,tillUnits,
  rows.reduce((m,r)=>Math.max(m,Number(r.mdRecorded||0)),0),minutesDuration(powerCutMinutes),
  sumDayGeneration,totalSolarPercent.toFixed(2)+'%',tillGeneration,
  minutesDuration(dg750Minutes),sum750Units,sum750Diesel,
  minutesDuration(dg180Minutes),sum180Units,sum180Diesel,
  sumTotalDg,sumDayDiesel,tillDiesel
 ];
 const groupRow='<tr class="group-row">'+
  '<th rowspan="2" class="date-head">DATE</th>'+
  '<th colspan="5">APEPDCL UNITS</th>'+
  '<th rowspan="2">MD RECORDED<br>(MAX '+esc(powerFmt(maxMd))+' KVA)</th>'+
  '<th rowspan="2">POWER CUT<br>TIME</th>'+
  '<th colspan="3">SOLAR GENERATION</th>'+
  '<th colspan="3">750 KVA DG</th>'+
  '<th colspan="3">180 KVA DG</th>'+
  '<th colspan="3">DG SUMMARY</th></tr>';
 const subHead='<tr class="subhead-row">'+
  ['A SHIFT','B SHIFT','C SHIFT','DAY UNITS','TILL DATE UNITS',
   'DAY GENERATION','% GENERATION','TILL DATE GENERATION',
   'RUN TIME (HH:MM)','DG UNITS','DIESEL (LTRS)',
   'RUN TIME (HH:MM)','DG UNITS','DIESEL (LTRS)',
   'TOTAL DG UNITS','DAY DIESEL (LTRS)','TILL DATE DIESEL (LTRS)']
  .map((h,i)=>'<th class="'+(i===0?'apepdcl-sub':'')+'">'+esc(h)+'</th>').join('')+'</tr>';
 const renderRow=(row,cls='')=>'<tr class="'+cls+'">'+row.map((v,i)=>'<td class="'+(i===0?'date-col':(i===5||i===10||i===19?'cumulative-col':''))+'">'+esc(typeof v==='number'?powerFmt(v,2):v)+'</td>').join('')+'</tr>';
 const htmlDoc='<!DOCTYPE html><html><head><meta charset="UTF-8"><style>'+
  '@page{size:landscape;margin:12mm}body{font-family:Calibri,Arial,sans-serif;color:#173b48;background:#fff}table{border-collapse:separate;border-spacing:0;width:100%;font-size:9pt;border:1px solid #b8d5dc}th,td{border-right:1px solid #d5e4e8;border-bottom:1px solid #d5e4e8;padding:8px 9px;text-align:center;white-space:nowrap}th{font-weight:700} .report-title{background:#e5f4f6;color:#14566a;font-size:17pt;letter-spacing:1px;padding:16px;border-bottom:2px solid #69aeba}.report-subtitle{background:#f5fafb;color:#54727b;font-size:9pt;font-weight:600;padding:8px}.group-row th{background:#167d91;color:#fff;font-size:9pt;padding:10px 7px}.subhead-row th{background:#e7f3f5;color:#205767;font-size:8pt;padding:9px 6px;white-space:normal}.date-head{background:#167d91!important}.date-col{font-weight:700;color:#14566a;background:#f0f8fa}.cumulative-col{background:#f1f8f7;font-weight:700;color:#155b61}.data-row:nth-child(even) td{background:#f8fbfc}.data-row:nth-child(even) td.date-col{background:#eaf4f6}.total-row td{background:#dceff1!important;color:#124d5a;font-weight:700;border-top:2px solid #5c9eaa;padding:10px 8px}.note{font-size:8pt;color:#6b858c;padding-top:9px;text-align:right}.number{mso-number-format:0.00}</style></head><body>'+
  '<table><tr><th class="report-title" colspan="20">'+monthName+' POWER REPORT</th></tr>'+
  '<tr><td class="report-subtitle" colspan="20">SANDHYA MARINES LTD · MONTHLY ELECTRICAL PERFORMANCE STATEMENT</td></tr>'+
  groupRow+subHead+bodyRows.map(row=>renderRow(row,'data-row')).join('')+renderRow(totals,'total-row')+
  '</table><div class="note">Cumulative Solar % = Total Solar Generation ÷ Sum of each submitted day\'s saved Maximum Solar Generation × 100</div></body></html>';
 const blob=new Blob(['\ufeff',htmlDoc],{type:'application/vnd.ms-excel;charset=utf-8;'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;
 a.download=monthName.toLowerCase().replace(/ /g,'-')+'-power-report.xls';
 document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function renderPowerMonthDetail(root,month,records){
 const list=records.filter(r=>monthKey(r.date)===month).sort((a,b)=>a.date.localeCompare(b.date));
 const monthName=new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric'}).format(new Date(month+'-01T00:00:00'));
 makeHead(root,'MONTHLY POWER REPORT','Detailed Month View · '+monthName,list.length+' daily report(s) · Complete cumulative breakdown.',false);
 addPowerReportNavigation(root);
 const profileRecord=list[list.length-1]||records[0]||null;
 renderPowerProfileSummary(root,powerProfileForRecord(profileRecord));
 if(!list.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='No daily reports submitted for this month.';root.append(empty);return;}
 const sum=k=>list.reduce((n,r)=>n+Number(r[k]||0),0);
 const latest=list[list.length-1];
 const run750=minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.dg750Run),0));
 const run180=minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.dg180Run),0));
 const solarCapacityTotal=list.reduce((n,r)=>n+powerSolarLimitForRecord(r),0);
 const daysUpTo=list.length;
 const cumulativeSolarPercent=solarCapacityTotal&&daysUpTo?sum('dayGeneration')/solarCapacityTotal*100:0;
 const section=(headingText,subtitle,items)=>{
  const panel=document.createElement('section');panel.className='power-view-section power-month-section';
  const h=document.createElement('h3');h.textContent=headingText;const p=document.createElement('p');p.className='power-view-subtitle';p.textContent=subtitle;panel.append(h,p);
  const grid=document.createElement('div');grid.className='power-view-grid power-month-metrics';
  items.forEach(([label,value,unit=''])=>{const item=document.createElement('div');item.className='power-view-item power-month-metric';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=(typeof value==='number'?powerFmt(value,2):value)+(unit?' '+unit:'');item.append(name,val);grid.append(item);});
  panel.append(grid);root.append(panel);
 };
 section('01 · APEPDCL','Monthly cumulative grid power',[
  ['Till Date Units Consumption',sum('dayUnits'),'Units'],
  ['Highest MD Recorded',Math.max(...list.map(r=>Number(r.mdRecorded||0))),'KVA'],
  ['Power Cut Duration',minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.powerCutTime),0)),'HH:MM']
 ]);
 const breaches=list.filter(r=>Number(r.mdRecorded||0)>Number(r.powerProfileSnapshot?.maxMD||r.maxMD||2350));
 if(breaches.length){const warning=document.createElement('p');warning.className='power-md-warning';warning.textContent='⚠ '+breaches.length+' daily report(s) exceeded Maximum MD.';root.append(warning);}
 section('02 · SOLAR','Monthly cumulative solar generation · Maximum daily generation × '+daysUpTo+' days up to',[
  ['Till Date Generation',sum('dayGeneration'),'Units'],['Cumulative Generation',cumulativeSolarPercent,'%']
 ]);
 section('03 · 750 KVA DG','Monthly generator totals',[
  ['Run Time',run750,'HH:MM'],['DG Units',sum('dg750Units'),'Units'],['Diesel Consumption',sum('dg750Diesel'),'L']
 ]);
 section('04 · 180 KVA DG','Monthly generator totals',[
  ['Run Time',run180,'HH:MM'],['DG Units',sum('dg180Units'),'Units'],['Diesel Consumption',sum('dg180Diesel'),'L']
 ]);
 section('05 · TOTAL DG SUMMARY','Combined monthly generator totals',[
  ['Total DG Units',sum('totalDgUnits'),'Units'],['Total Diesel Consumption',sum('dayDiesel'),'L']
 ]);
 const daily=document.createElement('section');daily.className='power-month-panel';
 const heading=document.createElement('div');heading.className='power-list-heading';const h=document.createElement('h3');h.textContent='Day-wise Records · '+monthName;const count=document.createElement('span');count.textContent=list.length+' reports';heading.append(h,count);daily.append(heading);
 const tableWrap=document.createElement('div');tableWrap.className='power-month-table-wrap';const table=document.createElement('table');table.className='power-day-table';
 const thead=document.createElement('thead');const tr=document.createElement('tr');['Date','APEPDCL Units','Solar Generation','Solar Day %','MD Recorded','750 DG Units','180 DG Units','Total DG Units','TOTAL Diesel CONSUMPTION','Action'].forEach(v=>{const th=document.createElement('th');th.textContent=v;tr.append(th)});thead.append(tr);table.append(thead);
 const body=document.createElement('tbody');
 list.slice().reverse().forEach(record=>{
  const row=document.createElement('tr');const solarLimit=powerSolarLimitForRecord(record);const solarPercent=solarLimit?Number(record.dayGeneration||0)/solarLimit*100:0;const mdLimit=Number(record.powerProfileSnapshot?.maxMD||record.maxMD||2350);const over=Number(record.mdRecorded||0)>mdLimit;
  [powerDateLabel(record.date),powerFmt(record.dayUnits,2),powerFmt(record.dayGeneration,2),powerFmt(solarPercent,2)+'%',powerFmt(record.mdRecorded,2)+' KVA',powerFmt(record.dg750Units,2),powerFmt(record.dg180Units,2),powerFmt(record.totalDgUnits,2),powerFmt(record.dayDiesel,2)+' L'].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===4&&over)td.className='power-md-exceeded-text';row.append(td)});
  const action=document.createElement('td');const view=document.createElement('button');view.type='button';view.className='secondary-btn';view.textContent='View Day';view.onclick=()=>{detailBackHandler=()=>{root.innerHTML='';renderPowerMonthDetail(root,month,records);};root.innerHTML='';renderPowerReportDetail(root,record);};action.append(view);row.append(action);body.append(row);
 });
 const totals={dayUnits:list.reduce((n,r)=>n+Number(r.dayUnits||0),0),dayGeneration:list.reduce((n,r)=>n+Number(r.dayGeneration||0),0),dg750Units:list.reduce((n,r)=>n+Number(r.dg750Units||0),0),dg180Units:list.reduce((n,r)=>n+Number(r.dg180Units||0),0),totalDgUnits:list.reduce((n,r)=>n+Number(r.totalDgUnits||0),0),dayDiesel:list.reduce((n,r)=>n+Number(r.dayDiesel||0),0)};
 const totalRow=document.createElement('tr');totalRow.className='power-total-row';['Till Date Total',powerFmt(totals.dayUnits,2),powerFmt(totals.dayGeneration,2),'—','—',powerFmt(totals.dg750Units,2),powerFmt(totals.dg180Units,2),powerFmt(totals.totalDgUnits,2),powerFmt(totals.dayDiesel,2)+' L','—'].forEach(v=>{const td=document.createElement('td');td.textContent=v;totalRow.append(td)});body.append(totalRow);
 table.append(body);tableWrap.append(table);daily.append(tableWrap);const maxMd=document.createElement('p');maxMd.className='power-entry-hint';maxMd.textContent='Maximum MD (SML Profile): '+powerFmt(powerProfileForRecord(profileRecord).maxMD)+' KVA';daily.append(maxMd);root.append(daily);

}
function renderPowerReportList(root,mode='combined'){
 detailBackHandler=()=>{root.innerHTML='';if(selectedPath[0]==='Electrical')renderPowerSectionHub(root);else showDashboard();};
 const rows=powerRecords();
 const currentMonth=monthKey(dayKey);
 const months=[...new Set(rows.map(x=>monthKey(x.date)))].sort().reverse();
 makeHead(root,'ELECTRICAL REPORTS','Power Report','SML Power Profile · Day-wise reports · Monthly cumulative report.',false);
 addPowerReportNavigation(root);
 const toolbar=document.createElement('div');toolbar.className='power-month-tools';
 const monthSelect=document.createElement('select');monthSelect.className='power-month-select';
 months.forEach(m=>{const opt=document.createElement('option');opt.value=m;opt.textContent=new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric'}).format(new Date(m+'-01T00:00:00'));monthSelect.append(opt)});
 if(months.includes(currentMonth))monthSelect.value=currentMonth;else if(months.length)monthSelect.value=months[0];
 const exportBtn=document.createElement('button');exportBtn.type='button';exportBtn.className='primary-btn power-excel-btn';exportBtn.textContent='Download Monthly Excel ↓';exportBtn.disabled=!months.length;
 exportBtn.onclick=()=>{const m=monthSelect.value;if(m)downloadPowerMonthExcel(m,rows.filter(r=>monthKey(r.date)===m));};
 toolbar.append(monthSelect,exportBtn);root.append(toolbar);
 const profileMount=document.createElement('div');root.append(profileMount);
 const currentProfile=readPowerProfile();renderPowerProfileSummary(profileMount,currentProfile);
 const listWrap=document.createElement('section');listWrap.className='power-month-panel';
 const heading=document.createElement('div');heading.className='power-list-heading';
 const title=document.createElement('h3');title.textContent='Day-wise Power Reports · Service No: '+(currentProfile.serviceNumber||'Not set')+' · MD MAX: '+powerFmt(currentProfile.maxMD)+' KVA';
 const count=document.createElement('span');heading.append(title,count);listWrap.append(heading);
 const tableMount=document.createElement('div');tableMount.className='power-month-table-wrap';listWrap.append(tableMount);root.append(listWrap);
 const monthPanel=document.createElement('section');monthPanel.className='power-month-panel';
 const monthHead=document.createElement('div');monthHead.className='power-list-heading';
 const mh=document.createElement('h3');mh.textContent='Monthly Cumulative Power Report · MD MAX: '+powerFmt(currentProfile.maxMD)+' KVA';
 const monthCount=document.createElement('span');monthCount.textContent='Monthly Summary';monthHead.append(mh,monthCount);
 const monthAction=document.createElement('button');monthAction.type='button';monthAction.className='secondary-btn';monthAction.textContent='View Detailed Month';monthHead.append(monthAction);monthPanel.append(monthHead);
 const summary=document.createElement('div');summary.className='power-month-summary';monthPanel.append(summary);
 const note=document.createElement('p');note.className='power-entry-hint';monthPanel.append(note);root.append(monthPanel);
 const renderMonth=()=>{
  const selected=monthSelect.value;
  const list=rows.filter(x=>monthKey(x.date)===selected).sort((a,b)=>a.date.localeCompare(b.date));
  const monthName=selected?new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric'}).format(new Date(selected+'-01T00:00:00')):'No Month Selected';
  const dayList=list.slice().reverse();count.textContent=dayList.length+' reports';
  tableMount.innerHTML='';
  if(!dayList.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='No day-wise power records available.';tableMount.append(empty);}
  else{
   const wrap=document.createElement('div');wrap.className='power-day-table-wrap';const table=document.createElement('table');table.className='power-day-table';
   const head=document.createElement('thead');const tr=document.createElement('tr');['Date','APEPDCL Units','Solar Generation','Solar Day %','MD Recorded','750 DG Units','180 DG Units','Total DG','TOTAL Diesel CONSUMPTION','Action'].forEach(t=>{const th=document.createElement('th');th.textContent=t;tr.append(th)});head.append(tr);table.append(head);
   const body=document.createElement('tbody');
   dayList.forEach(record=>{
    const row=document.createElement('tr');const solarLimit=powerSolarLimitForRecord(record);const solarPercent=solarLimit?Number(record.dayGeneration||0)/solarLimit*100:0;const mdLimit=Number(record.powerProfileSnapshot?.maxMD||record.maxMD||2350);const over=Number(record.mdRecorded||0)>mdLimit;
    [powerDateLabel(record.date),powerFmt(record.dayUnits,2),powerFmt(record.dayGeneration,2),powerFmt(solarPercent,2)+'%',powerFmt(record.mdRecorded,2)+' KVA',powerFmt(record.dg750Units,2),powerFmt(record.dg180Units,2),powerFmt(record.totalDgUnits,2),powerFmt(record.dayDiesel,2)+' L'].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===4&&over)td.className='power-md-exceeded-text';row.append(td)});
    const action=document.createElement('td');const view=document.createElement('button');view.type='button';view.className='secondary-btn';view.textContent='View Day';view.onclick=()=>{detailBackHandler=()=>{root.innerHTML='';renderPowerReportList(root,'combined');};root.innerHTML='';renderPowerReportDetail(root,record);};action.append(view);row.append(action);body.append(row);
   });
   const totals={dayUnits:list.reduce((n,r)=>n+Number(r.dayUnits||0),0),dayGeneration:list.reduce((n,r)=>n+Number(r.dayGeneration||0),0),dg750Units:list.reduce((n,r)=>n+Number(r.dg750Units||0),0),dg180Units:list.reduce((n,r)=>n+Number(r.dg180Units||0),0),totalDgUnits:list.reduce((n,r)=>n+Number(r.totalDgUnits||0),0),dayDiesel:list.reduce((n,r)=>n+Number(r.dayDiesel||0),0)};
   const totalRow=document.createElement('tr');totalRow.className='power-total-row';['Till Date Total',powerFmt(totals.dayUnits,2),powerFmt(totals.dayGeneration,2),'—','—',powerFmt(totals.dg750Units,2),powerFmt(totals.dg180Units,2),powerFmt(totals.totalDgUnits,2),powerFmt(totals.dayDiesel,2)+' L','—'].forEach(v=>{const td=document.createElement('td');td.textContent=v;totalRow.append(td)});body.append(totalRow);
   table.append(body);wrap.append(table);tableMount.append(wrap);
   const maxMd=document.createElement('p');maxMd.className='power-entry-hint';maxMd.textContent='Maximum MD (SML Profile): '+powerFmt(currentProfile.maxMD)+' KVA';tableMount.append(maxMd);
  }
  summary.innerHTML='';
  if(!list.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='No daily reports submitted for this month.';summary.append(empty);note.textContent='Monthly summary will appear after daily reports are submitted.';monthAction.disabled=true;return;}
  monthAction.disabled=false;monthAction.textContent='View Detailed Month';
  const sum=k=>list.reduce((n,r)=>n+Number(r[k]||0),0);
  const run750=minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.dg750Run),0)),run180=minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.dg180Run),0));
  const solarCapacityTotal=list.reduce((n,r)=>n+powerSolarLimitForRecord(r),0);
  const daysUpTo=list.length;
  const solarPercent=solarCapacityTotal&&daysUpTo?sum('dayGeneration')/solarCapacityTotal*100:0;
  const section=(headingText,subtitle,items)=>{
   const panel=document.createElement('section');panel.className='power-view-section power-month-section';const top=document.createElement('div');top.className='power-month-section-head';const h=document.createElement('h3');h.textContent=headingText;const p=document.createElement('p');p.className='power-view-subtitle';p.textContent=subtitle;top.append(h,p);
   const grid=document.createElement('div');grid.className='power-view-grid power-month-metrics';items.forEach(([label,value,unit=''])=>{const item=document.createElement('div');item.className='power-view-item power-month-metric';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=(typeof value==='number'?powerFmt(value,2):value)+(unit?' '+unit:'');item.append(name,val);grid.append(item);});panel.append(top,grid);summary.append(panel);
  };
  section('01 · APEPDCL','Monthly cumulative grid power',[
   ['Till Date Units Consumption',sum('dayUnits'),'Units'],
   ['Highest MD Recorded',Math.max(...list.map(r=>Number(r.mdRecorded||0))),'KVA'],
   ['Power Cut Duration',minutesDuration(list.reduce((n,r)=>n+durationMinutes(r.powerCutTime),0)),'HH:MM']
  ]);
  const breaches=list.filter(r=>Number(r.mdRecorded||0)>Number(r.powerProfileSnapshot?.maxMD||r.maxMD||2350));
  if(breaches.length){const warning=document.createElement('p');warning.className='power-md-warning';warning.textContent='⚠ '+breaches.length+' report(s) exceeded Maximum MD. View the highlighted day-wise reports.';summary.append(warning);}
  section('02 · SOLAR','Monthly cumulative solar generation · Maximum daily generation × '+daysUpTo+' days up to',[
   ['Till Date Generation',sum('dayGeneration'),'Units'],['Cumulative Generation',solarPercent,'%']
  ]);
  section('03 · 750 KVA DG','Monthly generator totals',[
   ['Run Time',run750,'HH:MM'],['DG Units',sum('dg750Units'),'Units'],['Diesel Consumption',sum('dg750Diesel'),'L']
  ]);
  section('04 · 180 KVA DG','Monthly generator totals',[
   ['Run Time',run180,'HH:MM'],['DG Units',sum('dg180Units'),'Units'],['Diesel Consumption',sum('dg180Diesel'),'L']
  ]);
  section('05 · TOTAL DG SUMMARY','Combined monthly generator totals',[
   ['Total DG Units',sum('totalDgUnits'),'Units'],['Total Diesel Consumption',sum('dayDiesel'),'L']
  ]);
  note.textContent='Consolidated from '+list.length+' daily report(s) for '+monthName+'.';
 };
 monthAction.onclick=()=>{const chosenMonth=monthSelect.value;if(chosenMonth){detailBackHandler=()=>{root.innerHTML='';renderPowerReportList(root,'combined');};root.innerHTML='';renderPowerMonthDetail(root,chosenMonth,rows);}};
 monthSelect.addEventListener('change',renderMonth);renderMonth();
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
 const editTarget=factoryRows('sfc_production_samples').filter(x=>x.feed===activeFeed&&x.unit===unit&&x.shift===savedShift&&x.status==='returned_to_shift').slice(-1)[0];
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
 const stockRows=factoryRows('sfc_stock_samples').filter(x=>x.feed===activeFeed);const editTarget=stockRows.slice(-1)[0];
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
 const sales=factoryRows('sfc_sales_samples').filter(x=>x.feed===activeFeed);
 const list=document.createElement('div');list.className='transaction-list';const h=document.createElement('h3');h.textContent='Today’s Transactions';list.append(h);
 if(!sales.length){const p=document.createElement('p');p.className='muted small';p.textContent='No sales entered today.';list.append(p)}else sales.slice().reverse().forEach(s=>{const row=document.createElement('div');row.className='transaction-row';const left=document.createElement('span');left.textContent=s.item+' · '+s.employee;const right=document.createElement('b');right.textContent=num(s.quantity).toLocaleString('en-IN')+' qty';row.append(left,right);const edit=document.createElement('button');edit.type='button';edit.className='secondary-btn';edit.textContent='Edit';edit.onclick=()=>{editId.value=s.recordId||'';select.value=s.item;form.elements.quantity.value=s.quantity;form.elements.employee.value=s.employee||'';form.elements.saleDate.value=s.date;form.querySelector('button').textContent='Update Sales Transaction →';form.scrollIntoView({behavior:'smooth',block:'center'});};row.append(edit);list.append(row)});
 root.append(list);
}
function factoryDateLabel(key){if(!key)return '—';const [y,m,d]=key.split('-');return d+'/'+m+'/'+y;}
function factoryDatePicker(root,selected,onChange){const bar=document.createElement('div');bar.className='power-month-tools';const label=document.createElement('label');label.textContent='Factory Day (6:00 AM – next day 6:00 AM)';const input=document.createElement('input');input.type='date';input.value=selected;input.max=factoryDayKey();input.addEventListener('change',()=>onChange(input.value));bar.append(label,input);root.append(bar);}
function renderFactoryDaily(root,kind){
 makeHead(root,'FACTORY REPORTS',kind==='stock'?'Daily Opening Report':'Daily Sales Report','Factory day: 6:00 AM to next day 6:00 AM',false);
 let selected=factoryDayKey();
 const mount=document.createElement('div');root.append(mount);
 const draw=()=>{mount.innerHTML='';const key=kind==='stock'?'sfc_stock_samples':'sfc_sales_samples';const rows=factoryRows(key,selected).sort((a,b)=>(a.feed||'').localeCompare(b.feed||''));
 const wrap=document.createElement('div');wrap.className='power-month-panel';const heading=document.createElement('div');heading.className='power-list-heading';const h=document.createElement('h3');h.textContent=(kind==='stock'?'Opening Stock':'Sales')+' · '+factoryDateLabel(selected);const count=document.createElement('span');count.textContent=rows.length+' entries';heading.append(h,count);wrap.append(heading);
 if(!rows.length){const empty=document.createElement('p');empty.className='report-update-empty';empty.textContent='No entries for this Factory Day.';wrap.append(empty);}
 else {const table=document.createElement('table');table.className='power-day-table';const thead=document.createElement('thead');const tr=document.createElement('tr');(kind==='stock'?['Feed','Employee','Opening quantities','Updated at']:['Feed','Item','Quantity (MT)','Employee','Submitted at']).forEach(x=>{const th=document.createElement('th');th.textContent=x;tr.append(th)});thead.append(tr);table.append(thead);const body=document.createElement('tbody');rows.forEach(r=>{const tr=document.createElement('tr');const vals=kind==='stock'?[r.feed||'—',r.employee||'—',Object.entries(r.values||{}).map(([item,v])=>item+': '+(typeof v==='object'?(num(v.u1)+num(v.u2)):num(v))).join(' · '),new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit'}).format(new Date(r.updatedAt||r.submittedAt))]:[r.feed||'—',r.item||'—',num(r.quantity).toFixed(3),r.employee||'—',new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit'}).format(new Date(r.updatedAt||r.submittedAt))];vals.forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr)});table.append(body);wrap.append(table);}
 mount.append(wrap);};
 factoryDatePicker(root,selected,value=>{selected=value;draw();});draw();
}
function renderMonthlyFile(root){
 makeHead(root,'FILE','Monthly Sales & Stock Report','One combined monthly report table · based on Factory Days (6 AM – 6 AM)',false);
 const all=[...factoryRows('sfc_sales_samples','1900-01-01'),...factoryRows('sfc_stock_samples','1900-01-01')];
 const keys=[...new Set([...readRecords('sfc_sales_samples'),...readRecords('sfc_stock_samples')].map(r=>{const stamp=r.updatedAt||r.submittedAt;return stamp?factoryMonth((()=>{const d=new Date(stamp);if(d.getHours()<6)d.setDate(d.getDate()-1);return d.toLocaleDateString('en-CA')})()):factoryMonth(r.date||'');}).filter(Boolean))].sort().reverse();
 const toolbar=document.createElement('div');toolbar.className='power-month-tools';const select=document.createElement('select');select.className='power-month-select';keys.forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric'}).format(new Date(k+'-01T00:00:00'));select.append(o)});if(keys.includes(factoryMonth(factoryDayKey())))select.value=factoryMonth(factoryDayKey());toolbar.append(select);root.append(toolbar);
 const panel=document.createElement('section');panel.className='power-month-panel';root.append(panel);
 const draw=()=>{panel.innerHTML='';const month=select.value;const sales=readRecords('sfc_sales_samples').filter(r=>{const stamp=r.updatedAt||r.submittedAt;let d=r.date||'';if(stamp){const dt=new Date(stamp);if(dt.getHours()<6)dt.setDate(dt.getDate()-1);d=dt.toLocaleDateString('en-CA');}return d.slice(0,7)===month;});const stock=readRecords('sfc_stock_samples').filter(r=>{const stamp=r.updatedAt||r.submittedAt;let d=r.date||'';if(stamp){const dt=new Date(stamp);if(dt.getHours()<6)dt.setDate(dt.getDate()-1);d=dt.toLocaleDateString('en-CA');}return d.slice(0,7)===month;});
 const head=document.createElement('div');head.className='power-list-heading';const title=document.createElement('h3');title.textContent='Monthly Report · '+(month||'No data');const total=document.createElement('span');total.textContent=sales.length+' sales entries · '+stock.length+' stock entries';head.append(title,total);panel.append(head);
 const table=document.createElement('table');table.className='power-day-table';const thead=document.createElement('thead');const hr=document.createElement('tr');['Report Type','Feed','Item / Stock Detail','Quantity / Opening','Employee','Factory Date'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th)});thead.append(hr);table.append(thead);const body=document.createElement('tbody');
 const add=(type,r)=>{const tr=document.createElement('tr');const vals=type==='Sales'?['Sales',r.feed||'—',r.item||'—',num(r.quantity).toFixed(3)+' MT',r.employee||'—',r.date||'—']:['Stock',r.feed||'—',Object.keys(r.values||{}).join(', '),Object.entries(r.values||{}).map(([k,v])=>k+': '+(typeof v==='object'?(num(v.u1)+num(v.u2)):num(v))).join(' · '),r.employee||'—',r.date||'—'];vals.forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});body.append(tr)};
 sales.forEach(r=>add('Sales',r));stock.forEach(r=>add('Stock',r));if(!sales.length&&!stock.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=6;td.textContent='No monthly sales or stock records.';tr.append(td);body.append(tr);}table.append(body);panel.append(table);
 };select.addEventListener('change',draw);draw();
}
function renderPowerSectionHub(root){
 document.getElementById('detailScreen')?.classList.remove('power-report-active');
 makeHead(root,'ELECTRICAL DEPARTMENT','Power Section','Daily entry, reports and SML power configuration.',false);
 const cards=document.createElement('div');cards.className='workspace-grid power-section-cards';
 const items=[
  ['Daily Power Report Entry','Enter and submit daily electrical readings','ϟ',()=>{root.innerHTML='';renderPowerEntry(root);}],
  ['Power Reports','View monthly summary, day-wise reports and Excel download','▤',()=>{root.innerHTML='';renderPowerReportList(root,'combined');}],
  ['SML Profile','View and update service number, solar plant and power limits','⚙',()=>{root.innerHTML='';makeHead(root,'POWER CONFIGURATION','SML Profile','Company power settings used in daily and monthly report calculations.',false);renderPowerProfilePanel(root,canEditPowerProfile());}]
 ];
 items.forEach(([title,desc,icon,action])=>{const card=document.createElement('button');card.type='button';card.className='workspace-card power-section-card';const ic=document.createElement('span');ic.className='tile-icon';ic.textContent=icon;const name=document.createElement('b');name.textContent=title;const detail=document.createElement('span');detail.textContent=desc;card.append(ic,name,detail);card.addEventListener('click',action);cards.append(card);});
 root.append(cards);
}
function renderPowerReportsHub(root){renderPowerSectionHub(root);}


function openDetail(title,desc){
 document.getElementById('detailScreen')?.classList.remove('power-report-active');
 detailBackHandler=()=>showDashboard();
 setActiveScreen(detailScreen);
 document.getElementById('detailTitle').textContent=title;document.getElementById('detailSubtitle').textContent=desc;
 const content=document.getElementById('detailContent');content.innerHTML='';
 if(title==='Power Section'){renderPowerSectionHub(content);return;}
 if(title==='SML Profile'){makeHead(content,'POWER CONFIGURATION','SML Profile','Company power settings and operating limits.',false);renderPowerProfilePanel(content,canEditPowerProfile());return;}
 if(title==='Monthly Reports File'){renderMonthlyFile(content);return;}
 if(title==='Production Reports'||title==='Production Updates'){renderShiftReports(content);return;}
 if(title==='My Shift Report'){renderMyShiftReports(content);return;}
 if(title==='Opening Stock Update'){renderStockEntry(content);return;}
 if(title==='Day-wise Stock Update'){renderUnifiedDailyTable(content,false);return;}
 if(title==='Daily Power Report Entry'||title==='Power Report Entry'){renderPowerEntry(content);return;}
 if(title==='Daily Power Reports'){renderPowerReportList(content,'combined');return;}
 if(title==='Monthly Power Reports'){renderPowerReportList(content,'combined');return;}
 if(title==='All Power Reports'||title==='Power Reports'||title==='Submitted Power Reports'||title==='Power Report'){renderPowerReportList(content,'combined');return;}
 if(['Production Entry','Stock Entry','Sales Entry','Daily Report','Final Daily Report','Role Entry'].includes(title)){renderUnifiedDailyTable(content,false);return;}
 if(title==='Production Reports'||title==='Shift Report'){renderShiftReports(content);return;}
 if(title==='My Shift Report'){renderMyShiftReports(content);return;}
 if(title==='Approval Desk'||title==='Production Approval'){renderShiftReports(content);return;}
 const box=document.createElement('div');box.className='placeholder';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent='This section is part of the development preview. Its detailed workflow will be added after the remaining report fields are confirmed.';box.append(h,p);content.append(box);
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;btn.onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;btn.hidden=true;};});
try{const saved=JSON.parse(localStorage.getItem('sfc_last_role')||'null');if(Array.isArray(saved)&&saved.length){selectedPath=saved;showDashboard();}}catch(e){localStorage.removeItem('sfc_last_role');}

/* GI Creative Space credit popup */
(function initGICredits(){
 const modal=document.getElementById('giModal');
 if(!modal)return;
 let lastTrigger=null;
 const open=trigger=>{
  lastTrigger=trigger||document.activeElement;
  modal.hidden=false;
  document.body.classList.add('gi-modal-open');
  const close=modal.querySelector('[data-close-gi]');
  if(close)close.focus();
 };
 const close=()=>{
  modal.hidden=true;
  document.body.classList.remove('gi-modal-open');
  if(lastTrigger&&typeof lastTrigger.focus==='function')lastTrigger.focus();
 };
 document.querySelectorAll('[data-open-gi]').forEach(btn=>btn.addEventListener('click',()=>open(btn)));
 modal.querySelectorAll('[data-close-gi]').forEach(btn=>btn.addEventListener('click',close));
 modal.addEventListener('click',event=>{if(event.target===modal)close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!modal.hidden)close();});
})();
