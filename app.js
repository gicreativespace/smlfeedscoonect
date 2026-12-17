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
const readRecords=(key)=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return[]}};
const saveRecord=(key,record)=>{const rows=readRecords(key);rows.push({...record,recordId:record.recordId||('r'+Date.now()+'_'+Math.random().toString(36).slice(2,7))});localStorage.setItem(key,JSON.stringify(rows))};
const updateRecord=(key,recordId,patch)=>{const rows=readRecords(key),i=rows.findIndex(x=>x.recordId===recordId);if(i<0)return false;rows[i]={...rows[i],...patch,updatedAt:new Date().toISOString()};localStorage.setItem(key,JSON.stringify(rows));return true;};
const todayRows=key=>readRecords(key).filter(x=>x.date===dayKey);
const num=v=>Number.isFinite(Number(v))?Number(v):0;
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
 if(feed==='Monodon')return {u1:0,u2:0,u3:0,total:rows.reduce((s,x)=>s+num(x.values[item]),0)};
 const sums={u1:0,u2:0,u3:0};
 rows.forEach(x=>{const k=x.unit==='Unit 1'?'u1':x.unit==='Unit 2'?'u2':'u3';sums[k]+=num(x.values[item]);});
 return {...sums,total:sums.u1+sums.u2+sums.u3};
}
function getSales(feed,item){return todayRows('sfc_sales_samples').filter(x=>x.feed===feed&&x.item===item).reduce((s,x)=>s+num(x.quantity),0)}
function renderShiftReports(root){
 makeHead(root,'GENERAL INCHARGE','Shift Production Review','Review reports submitted by all Unit and Shift Incharges.');
 const rows=todayRows('sfc_production_samples').filter(x=>['submitted_to_general','returned_to_shift'].includes(x.status||'submitted_to_general'));
 const box=document.createElement('div');box.className='transaction-list';const h=document.createElement('h3');h.textContent='Reports waiting for review ('+rows.length+')';box.append(h);
 rows.slice().reverse().forEach(r=>{const row=document.createElement('div');row.className='transaction-row';const label=document.createElement('span');label.textContent=r.feed+' · '+r.unit+' · '+r.shift+' · '+r.employee+' · '+statusLabel(r.status||'submitted_to_general');const accept=document.createElement('button');accept.type='button';accept.className='secondary-btn';accept.textContent='Accept';accept.onclick=()=>changeProdStatus(r.recordId,'reviewed_by_general');const back=document.createElement('button');back.type='button';back.className='secondary-btn';back.textContent='Return';back.onclick=()=>changeProdStatus(r.recordId,'returned_to_shift');row.append(label,accept,back);box.append(row);});
 if(!rows.length){const p=document.createElement('p');p.className='muted small';p.textContent='No reports are waiting for review.';box.append(p);}root.append(box);
 const reviewed=todayRows('sfc_production_samples').filter(x=>x.status==='reviewed_by_general');
 const send=document.createElement('button');send.type='button';send.className='primary-btn';send.textContent='Send reviewed reports to Manager ('+reviewed.length+')';send.disabled=!reviewed.length;send.onclick=()=>{const all=readRecords('sfc_production_samples');all.forEach(x=>{if(x.date===dayKey&&x.status==='reviewed_by_general'){x.status='pending_manager';x.sentToManagerAt=new Date().toISOString();}});localStorage.setItem('sfc_production_samples',JSON.stringify(all));renderShiftReports(root);};root.append(send);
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
 makeHead(root,'MANAGER','Production Approval','Approve reviewed reports before they appear in the main daily report.');
 const rows=todayRows('sfc_production_samples').filter(x=>x.status==='pending_manager');
 const box=document.createElement('div');box.className='transaction-list';const h=document.createElement('h3');h.textContent='Pending reports ('+rows.length+')';box.append(h);
 rows.forEach(r=>{const row=document.createElement('div');row.className='transaction-row';const label=document.createElement('span');label.textContent=r.feed+' · '+r.unit+' · '+r.shift+' · '+r.employee;row.append(label);box.append(row);});
 if(!rows.length){const p=document.createElement('p');p.className='muted small';p.textContent='No production reports are waiting for approval.';box.append(p);}root.append(box);
 const approve=document.createElement('button');approve.type='button';approve.className='primary-btn';approve.textContent='Approve All Pending Reports';approve.disabled=!rows.length;approve.onclick=()=>{const all=readRecords('sfc_production_samples');all.forEach(x=>{if(x.date===dayKey&&x.status==='pending_manager'){x.status='approved';x.managerApprovedAt=new Date().toISOString();}});localStorage.setItem('sfc_production_samples',JSON.stringify(all));renderManagerApproval(root);};root.append(approve);
}
function renderDailyReport(root){
 makeHead(root,'DAILY OPERATIONS','Feed-wise Daily Report','Opening + Production − Sale = Closing');
 makeFeedSwitch(root,feed=>{activeFeed=feed;root.innerHTML='';renderDailyReport(root)});
 const data=feedData[activeFeed],wrap=document.createElement('div');wrap.className='feed-table-wrap';
 const table=document.createElement('table');table.className='feed-table';
 const headers=activeFeed==='Vannamei'?['Item','U1 Opening','U2 Opening','U1 Production','U2 Production','U3 Production','Sale','Closing']:['Item','Opening','Production','Sale','Closing'];
 const thead=document.createElement('thead'),trh=document.createElement('tr');headers.forEach(x=>{const th=document.createElement('th');th.textContent=x;trh.append(th)});thead.append(trh);table.append(thead);
 const tbody=document.createElement('tbody');
 data.items.forEach(item=>{
  const opening=getOpening(activeFeed,item),prod=getProduction(activeFeed,item),sale=getSales(activeFeed,item),closing=opening.total+prod.total-sale;
  const values=activeFeed==='Vannamei'?[item,opening.u1,opening.u2,prod.u1,prod.u2,prod.u3,sale,closing]:[item,opening.total,prod.total,sale,closing];
  const tr=document.createElement('tr');values.forEach((v,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=i===0?v:num(v).toLocaleString('en-IN',{maximumFractionDigits:2});if(i===values.length-1)td.className='closing-value';tr.append(td)});tbody.append(tr);
 });
 table.append(tbody);wrap.append(table);root.append(wrap);
 const note=document.createElement('p');note.className='report-footnote';note.textContent='Today’s locally saved development entries only. Final approval and shared cloud data will be connected with Firebase later.';root.append(note);
}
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
 const select=form.elements.item;items.forEach(item=>{const o=document.createElement('option');o.value=item;o.textContent=item;select.append(o)});form.elements.saleDate.value=dayKey;
 const editId=document.createElement('input');editId.type='hidden';editId.name='editRecordId';form.append(editId);
 form.onsubmit=e=>{e.preventDefault();const record={date:form.elements.saleDate.value,feed:activeFeed,item:select.value,quantity:num(form.elements.quantity.value),employee:form.querySelector('[name="employee"]').value.trim(),submittedAt:new Date().toISOString()};if(editId.value&&updateRecord('sfc_sales_samples',editId.value,record)){form.querySelector('.save-feedback').textContent='Sales transaction updated.';editId.value='';form.querySelector('button').textContent='Save Sales Transaction →';}else{saveRecord('sfc_sales_samples',record);form.querySelector('.save-feedback').textContent='Sales transaction saved. You can enter the next sale separately.';}form.reset();form.elements.saleDate.value=dayKey;};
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
 if(title==='Production Entry'){renderProductionEntry(content,title);return;}\n if(title==='Production Reports'){renderShiftReports(content);return;}\n if(title==='My Shift Report'){renderMyShiftReports(content);return;}\n if(title==='Approval Desk'){renderManagerApproval(content);return;}
 if(title==='Production Reports'){renderDailyReport(content);return;}
 if(title==='Stock Entry'){renderStockEntry(content);return;}
 if(title==='Sales Entry'){renderSalesEntry(content);return;}
 if(['Daily Report','Final Daily Report'].includes(title)){renderDailyReport(content);return;}
 const box=document.createElement('div');box.className='placeholder';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent='This section is part of the development preview. Its detailed workflow will be added after the remaining report fields are confirmed.';box.append(h,p);content.append(box);
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;btn.onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;btn.hidden=true;};});
try{const saved=JSON.parse(localStorage.getItem('sfc_last_role')||'null');if(Array.isArray(saved)&&saved.length){selectedPath=saved;showDashboard();}}catch(e){}
