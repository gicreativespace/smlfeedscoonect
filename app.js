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

function showRole(){roleScreen.hidden=false;dashboardScreen.hidden=true;detailScreen.hidden=true;subRoleArea.hidden=true;}
function showDashboard(){
 roleScreen.hidden=true;dashboardScreen.hidden=false;detailScreen.hidden=true;
 const role=selectedPath[selectedPath.length-1];
 document.getElementById('dashboardTitle').textContent=role+' Dashboard';
 document.getElementById('rolePath').textContent=selectedPath.join('  ›  ');
 workspaceGrid.innerHTML='';
 (workspaceByRole[role]||[]).forEach(([title,desc,icon])=>{
  const btn=document.createElement('button');btn.className='workspace-card';
  btn.innerHTML=`<span class="tile-icon">${icon}</span><b>${title}</b><span>${desc}</span>`;
  btn.addEventListener('click',()=>openDetail(title,desc));workspaceGrid.appendChild(btn);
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
 const box=document.createElement('div');box.className='placeholder';
 box.innerHTML=`<h3>${title}</h3><p>This section is included in the development scaffold. Its exact entry fields and approval workflow will be added after the report formats are confirmed.</p><p><b>Current role:</b> ${selectedPath.join(' › ')}</p>`;
 content.appendChild(box);
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;btn.onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;btn.hidden=true;};});
