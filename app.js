const roleScreen=document.getElementById('roleScreen');
const dashboardScreen=document.getElementById('dashboardScreen');
const detailScreen=document.getElementById('detailScreen');
const subRoleArea=document.getElementById('subRoleArea');
const workspaceGrid=document.getElementById('workspaceGrid');
let selectedPath=[];
const today=new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
document.getElementById('todayDate').textContent=today;

const workspaceByRole={
 Management:[['Final Daily Report','View approved production, stock and sales summary','▥'],['Power Report','Electrical daily power summary','ϟ'],['Department Overview','View department status','◫']],
 Manager:[['Daily Report','Review consolidated production, stock and sales','▥'],['Power Report','View Electrical daily report','ϟ'],['Approval Desk','Review, approve or return reports','✓']],
 'General Incharge':[['Production Reports','Review all 3 units and 3 shifts','▦'],['Daily Report','Prepare consolidated daily report','▥'],['Power Report','View Electrical report','ϟ'],['Corrections','Review returned entries and corrections','↻']],
 'Shift Incharge':[['Production Entry','Enter item-wise production for assigned unit','＋'],['My Shift Report','Review and submit shift report','▤'],['Daily Report','View shared daily report','▥'],['Power Report','View Electrical report','ϟ']],
 Electrical:[['Power Report Entry','Enter APEPDCL, Solar and DG readings','ϟ'],['Submitted Power Reports','View previous submissions','▤']],
 Godown:[['Stock Entry','Enter opening stock for Unit 1 and Unit 2','＋'],['Daily Report','View shared daily report','▥']],
 Sales:[['Sales Entry','Record each sales transaction','＋'],['Daily Report','View shared daily report and daily totals','▥']]
};
const feedData={
 Vannamei:{items:['1C','2C','2P','3S','3SP','3P','4S','4M'],columns:['Unit 1 Opening','Unit 2 Opening','Unit 1 Production','Unit 2 Production','Unit 3 Production','Sale','Closing'],production:[2,3,4]},
 Monodon:{items:['1C','2C','2P','3S','3P','4S','4M','4L'],columns:['Opening','Production','Sale','Closing'],production:[1]}
};
let activeFeed='Vannamei';

function showRole(){roleScreen.hidden=false;dashboardScreen.hidden=true;detailScreen.hidden=true;subRoleArea.hidden=true;}
function showDashboard(){
 roleScreen.hidden=true;dashboardScreen.hidden=false;detailScreen.hidden=true;
 const role=selectedPath[selectedPath.length-1];
 document.getElementById('dashboardTitle').textContent=role+' Dashboard';
 document.getElementById('rolePath').textContent=selectedPath.join('  ›  ');
 workspaceGrid.innerHTML='';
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
 selectedPath=[role];subRoleArea.hidden=false;subRoleArea.innerHTML='';
 if(role==='Incharges'){
  subRoleArea.innerHTML='<h3>Select Incharge Type</h3>';
  subRoleArea.appendChild(choiceButtons(['General Incharge','Shift Incharge'],type=>{
   selectedPath=['Incharges',type];
   if(type==='General Incharge'){finishRole();return;}
   subRoleArea.innerHTML='<h3>Select Unit</h3>';
   subRoleArea.appendChild(choiceButtons(['Unit 1','Unit 2','Unit 3'],unit=>{
    selectedPath=['Incharges','Shift Incharge',unit];
    subRoleArea.innerHTML='<h3>Select Shift</h3>';
    subRoleArea.appendChild(choiceButtons(['Shift 1','Shift 2','Shift 3'],shift=>{selectedPath.push(shift);finishRole()}));
   }));
  }));
 }else finishRole();
}
function finishRole(){localStorage.setItem('sfc_last_role',JSON.stringify(selectedPath));showDashboard();}
document.querySelectorAll('.role-card').forEach(btn=>btn.addEventListener('click',()=>chooseRole(btn.dataset.role)));
document.getElementById('changeRoleBtn').onclick=showRole;
document.getElementById('backBtn').onclick=showDashboard;

function openDetail(title,desc){
 dashboardScreen.hidden=true;detailScreen.hidden=false;
 document.getElementById('detailTitle').textContent=title;
 document.getElementById('detailSubtitle').textContent=desc;
 const content=document.getElementById('detailContent');content.innerHTML='';
 if(['Production Entry','My Shift Report','Production Reports'].includes(title)){
  renderFeedReport(content,title);
  return;
 }
 const box=document.createElement('div');box.className='placeholder';
 box.innerHTML='<h3></h3><p>This section is included in the development scaffold. Its exact entry fields and approval workflow will be added after the report formats are confirmed.</p><p><b>Current role:</b></p>';
 box.querySelector('h3').textContent=title;box.lastElementChild.append(document.createTextNode(selectedPath.join(' › ')));
 content.appendChild(box);
}
function renderFeedReport(root,title){
 const isEntry=title==='Production Entry';
 const isShift=selectedPath.includes('Shift Incharge');
 const unit=selectedPath.find(x=>/^Unit [123]$/.test(x))||'Unit 1';
 const shift=selectedPath.find(x=>/^Shift [123]$/.test(x))||'';
 const head=document.createElement('div');head.className='feed-report-head';
 head.innerHTML='<div><span class="report-kicker">PRODUCTION REPORT</span><h2>Feed-wise Production</h2><p>Choose a feed to view its item-wise report.</p></div><span class="report-date">'+today+'</span>';
 root.appendChild(head);
 const switcher=document.createElement('div');switcher.className='feed-switch';
 ['Vannamei','Monodon'].forEach(feed=>{
  const btn=document.createElement('button');btn.type='button';btn.className='feed-option'+(feed===activeFeed?' active':'');btn.textContent=feed+' Feed';
  btn.setAttribute('aria-pressed',feed===activeFeed?'true':'false');
  btn.onclick=()=>{activeFeed=feed;renderFeedReport(root,title);};switcher.appendChild(btn);
 });
 root.appendChild(switcher);
 const meta=document.createElement('div');meta.className='feed-context';
 meta.innerHTML='<span>Selected feed</span><strong>'+activeFeed+' Feed</strong><span class="context-divider"></span><span>'+ (isShift?unit+' · '+shift:'All Units · Consolidated View')+'</span>';
 root.appendChild(meta);
 const data=feedData[activeFeed];
 const wrap=document.createElement('div');wrap.className='feed-table-wrap';
 const table=document.createElement('table');table.className='feed-table';
 const thead=document.createElement('thead'),hr=document.createElement('tr');
 ['Item',...data.columns].forEach(label=>{const th=document.createElement('th');th.textContent=label;hr.appendChild(th);});
 thead.appendChild(hr);table.appendChild(thead);
 const tbody=document.createElement('tbody');
 data.items.forEach(item=>{
  const tr=document.createElement('tr');const itemCell=document.createElement('th');itemCell.scope='row';itemCell.textContent=item;tr.appendChild(itemCell);
  data.columns.forEach((col,index)=>{
   const td=document.createElement('td');
   const canEdit=isEntry&&isShift&&data.production.includes(index);
   if(canEdit){
    const input=document.createElement('input');input.type='number';input.min='0';input.step='any';input.inputMode='decimal';input.placeholder='0';input.setAttribute('aria-label',item+' '+col);
    input.dataset.item=item;input.dataset.column=col;input.className='qty-input';td.appendChild(input);
   }else{td.textContent='—';td.className='empty-value';}
   tr.appendChild(td);
  });
  tbody.appendChild(tr);
 });
 table.appendChild(tbody);wrap.appendChild(table);root.appendChild(wrap);
 const foot=document.createElement('div');foot.className='report-footnote';
 foot.textContent=isEntry?'Enter production only in your assigned unit column. Opening, sale and closing values are shown in the consolidated report.':'Opening, production, sale and closing columns follow the approved feed-wise report format.';
 root.appendChild(foot);
 if(isEntry){
  const form=document.createElement('form');form.className='entry-submit';
  form.innerHTML='<div class="field-grid"><div class="field"><label for="entryEmployee">Employee Name</label><input id="entryEmployee" name="employee" required placeholder="Enter your name"></div><div class="field"><label for="entryShift">Shift</label><select id="entryShift" name="shift" required><option value="">Select shift</option><option>Shift 1</option><option>Shift 2</option><option>Shift 3</option></select></div></div><button class="primary-btn" type="submit">Save Production Entry <span>→</span></button><p class="save-feedback" aria-live="polite"></p>';
  const shiftSelect=form.querySelector('#entryShift');if(shift)shiftSelect.value=shift;
  form.addEventListener('submit',e=>{
   e.preventDefault();
   const employee=form.querySelector('#entryEmployee').value.trim();const chosenShift=shiftSelect.value;
   if(!employee||!chosenShift)return;
   const values={};form.closest('.detail-panel').querySelectorAll('.qty-input').forEach(input=>{values[input.dataset.item]=input.value===''?null:Number(input.value);});
   const record={feed:activeFeed,unit,shift:chosenShift,employee,values,submittedAt:new Date().toISOString(),status:'Development sample'};
   const key='sfc_production_samples';const records=JSON.parse(localStorage.getItem(key)||'[]');records.push(record);localStorage.setItem(key,JSON.stringify(records));
   form.querySelector('.save-feedback').textContent='Sample entry saved on this device. Firebase sync will be connected later.';
   form.querySelector('button').textContent='Saved ✓';
  });
  root.appendChild(form);
 }
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;btn.onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;btn.hidden=true;};});
try{const saved=JSON.parse(localStorage.getItem('sfc_last_role')||'null');if(Array.isArray(saved)&&saved.length){selectedPath=saved;showDashboard();}}catch(e){}
