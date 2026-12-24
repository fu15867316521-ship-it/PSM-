(() => {
 const moduleIndex=()=>indicator;
 const names=['目标与责任状','主要负责人承诺','安全生产会议','组织机构','安全生产费用','个人安全行动计划','领导带班与值班','安全文化'];
 const native=['#annual-board','#commitment-workspace','#meeting-home','#leadership-process-home','#leadership-process-home','#personal-action-home','#duty-workspace','#culture-workspace'];
 const tabNames={0:['目标与分解','目标责任状','年度工作计划'],2:['安委会','安全例会'],3:['机构任命','人员配置资料','组织架构资料'],4:['年度费用计划','费用申请与审批','支出及归档']};
 const params=new URLSearchParams(location.search);
 const workMode=params.get('view')==='work';
 const recordNames=['目标及责任状记录','承诺记录','会议记录','机构资料记录','费用记录','个人行动计划','带班及值班记录','安全文化记录'];
 const flow=document.querySelector('#flows');
 const root=document.createElement('section');
 root.id='leadership-register';
 document.querySelector('main').append(root);
 document.body.classList.add('leadership-integrated');
 if(workMode)root.hidden=true;
 else document.body.classList.add('leadership-module-summary');
 const order=[0,1,3,2,4,5,6,7];
 const states={
  3:['待上传','已登记'],4:['费用计划','待提交申请','待审批','待提取或归档','待归档','已归档'],
  5:['待编制','待审批','待签订发布','已签订发布','已保存考核材料'],
  6:['草稿','待审核','待审批','待签订发布','已签订发布','已提交考核'],
  7:['草稿','待审核','待审批','待签订发布','待实施','待感知度调研','待总结','已总结']
 };
 const trainingCommitment={pending:'待审批',approved:'待登记公示',published:'已公示',returned:'已退回'};
 const meetingPhase=['待召开','待形成纪要','决议跟踪','待归档','已归档'];
 const annualType=['目标分解','岗位责任状','年度工作计划','组织责任状'];
 const levels=[['公司级','部门级','装置级'],['公司领导','专业部门','运行装置']];
 const finalStatus=new Set(['已登记','已归档','已保存考核材料','已提交考核','已总结','已公示','已考核','已签订','已审批','已签订发布']);
 const demo=[
  [
   {title:'演示：公司年度安全生产目标',kind:'目标分解 / 公司级',extra:'—',status:'已审批',pane:0},
   {title:'演示：生产运行部年度目标',kind:'目标分解 / 部门级',extra:'公司年度安全生产目标',status:'已审批',pane:0},
   {title:'演示：合成装置安全目标',kind:'目标分解 / 装置级',extra:'生产运行部年度目标',status:'待审批',pane:0},
   {title:'演示：生产运行部目标责任状',kind:'组织责任状 / 部门级',extra:'生产运行部年度目标',status:'已签订',pane:1},
   {title:'演示：合成装置目标责任状',kind:'组织责任状 / 装置级',extra:'生产运行部目标责任状',status:'待签订',pane:1},
   {title:'演示：生产运行部年度隐患治理计划',kind:'年度工作计划 / 部门级',extra:'生产运行部年度目标',status:'已提报',pane:2},
   {title:'演示：合成装置年度巡检计划',kind:'年度工作计划 / 装置级',extra:'生产运行部年度隐患治理计划',status:'待审批',pane:2}
  ],
  [{title:'演示：公司负责人安全承诺',kind:'公司负责人',status:'已公示',extra:'第 1 版'},{title:'演示：部门负责人安全承诺',kind:'部门负责人',status:'待审批',extra:'第 2 版'}],
  [{title:'演示：季度安委会',kind:'安委会',status:'待形成纪要',date:'2026-12-10',pane:0},{title:'演示：月度安全例会',kind:'安全例会',status:'已归档',date:'2026-12-08',pane:1}],
  [{title:'演示：安全管理机构设置通知',kind:'机构登记',status:'已登记',extra:'拟办〔2026〕01 号',pane:0},{title:'演示：专职人员配置资料',kind:'人员配置资料',status:'已登记',pane:1},{title:'演示：组织架构文件',kind:'组织架构资料',status:'已登记',pane:2}],
  [{title:'演示：年度安全费用计划',kind:'费用计划',status:'费用计划',pane:0},{title:'演示：安全培训费用申请',kind:'费用事项',status:'待审批',pane:1},{title:'演示：劳保用品费用事项',kind:'费用事项',status:'已归档',pane:2}],
  [{title:'演示：公司负责人年度行动计划',kind:'公司负责人',status:'已签订发布'},{title:'演示：部门负责人年度行动计划',kind:'部门负责人',status:'待审批'}],
  [{title:'演示：装置带班检查记录',kind:'领导带班',status:'已签订发布'},{title:'演示：公司值班记录',kind:'领导值班',status:'待审批'}],
  [{title:'演示：年度安全文化建设方案',kind:'方案记录',status:'待感知度调研'}]
 ];
 const recordSeeds=[
  [
   [0,'目标分解 / 部门级','公司年度安全生产目标',['安全环保部年度目标','设备动力部年度目标','储运车间年度目标','公用工程车间年度目标','质量管理部年度目标'],['已审批','待审批','已提报']],
   [1,'组织责任状 / 部门级','公司年度安全生产目标',['安全环保部目标责任状','设备动力部目标责任状','储运车间目标责任状','公用工程车间目标责任状','质量管理部目标责任状','技术管理部目标责任状'],['已签订','待签订']],
   [2,'年度工作计划 / 部门级','公司年度安全生产目标',['安全环保部年度培训计划','设备动力部年度检验计划','储运车间年度应急演练计划','公用工程车间年度点检计划','质量管理部年度抽查计划','技术管理部年度风险复核计划'],['已提报','待审批','已审批']]
  ],
  [[undefined,'部门负责人','第 1 版',['生产运行部负责人安全承诺','安全环保部负责人安全承诺','设备动力部负责人安全承诺','储运车间主任安全承诺','公用工程车间主任安全承诺','质量管理部负责人安全承诺'],['待审批','待登记公示','已公示']]],
  [
   [0,'安委会','公司主要负责人',['年度安全目标专题会议','重大风险复核专题会议','汛前安全部署会议','二季度安全形势分析会议','承包商安全专题会议','应急管理专题会议','年度安全绩效会议'],meetingPhase],
   [1,'安全例会','安全环保部负责人',['一月开工安全例会','二月隐患整改例会','三月装置检维修例会','四月承包商管理例会','五月应急演练例会','六月危险作业管控例会','七月安全培训例会'],meetingPhase]
  ],
  [
   [0,'机构登记','拟办〔2026〕',['安全生产委员会成员调整通知','安全环保部设置及职责通知','专职安全管理岗位任命通知','应急指挥机构成员任命通知','消防管理小组组建通知','承包商安全协调小组任命通知','装置安全联络员任命通知'],['已登记','待上传']],
   [1,'人员配置资料','配资〔2026〕',['安全管理人员编制表','注册安全工程师配置台账','专职消防人员配置表','治安保卫岗位配置表','车间兼职安全员名册','应急值班人员轮值表','安全管理人员岗位核对表'],['已登记','待上传']],
   [2,'组织架构资料','架构〔2026〕',['公司安全生产管理网络图','安全生产委员会架构图','生产运行部安全管理架构图','储运车间安全管理网络图','应急指挥组织架构图','义务消防组织架构图','承包商安全协调联络图'],['已登记','待上传']]
  ],
  [
   [0,'费用计划','2026 年',['隐患治理费用计划','安全培训费用计划','应急物资费用计划','劳动防护用品费用计划','设备检测费用计划','安全标识费用计划','职业健康监测费用计划'],['费用计划']],
   [1,'费用事项','2026 年',['安全阀检测费用申请','隐患整改设备采购申请','应急物资补充费用申请','安全警示标识更新申请','防护装备配发费用申请','应急演练保障费用申请','职业健康检测费用申请'],['待提交申请','待审批']],
   [2,'费用事项','2026 年',['设备检测费用归档','应急装备支出凭证','隐患治理工程结算','培训材料费用凭证','安全标识制作支出','职业健康检测支出','应急演练用车结算'],['待归档','已归档']]
  ],
  [[undefined,'部门负责人','1 份',['储运车间负责人季度检查计划','设备动力部负责人专项巡查计划','生产运行部负责人月度隐患排查计划','质量管理部负责人培训计划','技术管理部负责人风险复核计划','安全环保部负责人承包商走访计划'],['待审批','待签订发布','已签订发布']]],
  [[undefined,'领导带班','1 份',['节假日装置带班检查','储罐区夜间值班交接','公用工程节前带班巡检','检维修期间现场带班','应急值班室交接记录','重点作业夜班带班记录'],['待审核','待审批','已签订发布']]],
  [[undefined,'方案记录','1 份',['班前安全分享活动方案','安全建议征集方案','安全警示教育月方案','应急技能竞赛方案','班组安全经验交流方案','安全文化感知度调研方案','年度安全文化活动总结'],['待审批','待实施','待感知度调研','已总结']]]
 ];
 recordSeeds.forEach((groups,module)=>groups.forEach(([pane,kind,extra,titles,statuses])=>{
  titles.forEach((title,index)=>demo[module].push({
   title:'演示：'+title,kind,pane,status:statuses[index%statuses.length],
   extra:module===3?extra+String(index+2).padStart(2,'0')+' 号':extra,
   date:module===2?'2026-0'+(index+1)+'-15':undefined
  }));
 }));
 const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let view=0,year=new Date().getFullYear(),mode=params.get('demo')==='1'?'demo':'auto',filter='',generation=0;
 let annual=[],annualError=false,readError=false;
 const stored=key=>{
  try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(r=>r&&typeof r==='object'):[];}
  catch{readError=true;return [];}
 };
 const fileCount=(record)=>Object.values(record.saved||{}).reduce((n,s)=>n+(Array.isArray(s?.files)?s.files.filter(Boolean).length:0),0);
 function rows(i){
  if(i===0)return annual;
  if(i===1)return stored('psm-risk-commitments-v1').flatMap(r=>{
   const v=Array.isArray(r.versions)?r.versions.at(-1):null;
   return v?[{title:[v.unit||v.company,v.person].filter(Boolean).join(' / ')||'安全风险承诺书',kind:v.level||'公司负责人',status:trainingCommitment[v.status]||'待核对',date:v.date,extra:v.number?'第 '+v.number+' 版':'—',id:r.id}]:[];
  });
  if(i===2)return [0,1].flatMap(n=>stored('psm-leadership-work-v1:'+year+':2:'+n).filter(r=>r.track===0).map(r=>({
   title:r.name||'安全生产会议',kind:n===0?'安委会':'安全例会',status:meetingPhase[r.meetingPhase??(r.stage>=1?1:0)]||'待核对',date:r.held||r.date,extra:r.chair||r.owner,id:r.id,pane:n
  })));
  const base=stored('psm-leadership-process-v1:'+i);
  if(i===3)return base.flatMap(r=>{
   const s=r.saved?.[0],files=s?.files||[];
   const mapping=[0,1,2,0];
   const labels=['机构设置与岗位任命','治安保卫人员配置','安全生产管理网络','专职消防队机构及招录'];
   const registered=Array.isArray(files)?files.flatMap((f,n)=>f&&mapping[n]!==undefined?[{title:r.name||labels[n],kind:labels[n],status:'已登记',extra:s?.answers?.[1],id:r.id,pane:mapping[n]}]:[]):[];
   return registered.length?registered:[{title:r.name||'机构资料',kind:'机构登记',status:states[3][r.step]||'待核对',extra:s?.answers?.[1],id:r.id,pane:0}];
  });
  return base.map(r=>({
   title:r.name||names[i],kind:i===5?r.level||'历史计划（未归类）':i===6?r.kind||'带班值班记录':i===4?'费用事项':'方案记录',
   status:states[i]?.[r.step]||'待核对',extra:i===4?r.saved?.[0]?.answers?.[1]||'—':fileCount(r)+' 份',
   id:r.id,step:r.step,pane:i===4?(r.step===0?0:r.step>=3?2:1):undefined
  }));
 }
 async function loadAnnual(){
  const token=++generation;
  annual=[];annualError=false;render();
  try{
   const database=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('PSM年度目标办理',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('data');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   });
   const stored=await new Promise((resolve,reject)=>{
    const req=database.transaction('data').objectStore('data').get(year+':records');
    req.onsuccess=()=>resolve(req.result||{});req.onerror=()=>reject(req.error);
   }).finally(()=>database.close());
   if(token!==generation)return;
   annual=Object.entries(stored).flatMap(([key,v])=>{
    try{
     const [s,g,unit,review]=JSON.parse(key);
     if(!annualType[s]||!v?.status)return [];
     return [{title:unit,kind:annualType[s]+(review?' / 考核':'')+' / '+(levels[s===1?1:0][g]||''),status:v.status,extra:v.parent||'—',pane:s===0?0:s===2?2:1,annualSection:s,annualLevel:g,review}];
    }catch{return [];}
   });
  }catch{if(token===generation)annualError=true;}
  if(token===generation&&moduleIndex()===0)render();
 }
 const fieldLabels={0:['对象','业务及层级','上级引用'],1:['承诺记录','负责人层级','版本'],2:['会议名称','类型','主持人或召集人'],3:['登记名称','材料类别','文件编号或说明'],4:['费用事项','类别','计划年度'],5:['计划','负责人层级','已附材料'],6:['记录','管理对象','已附材料'],7:['方案','类别','已附材料']};
 function navigation(i){
  const nav=document.querySelector('#indicators');
  if(!nav)return;
  const existing=[...nav.querySelectorAll('a[href^="#indicator/"]')];
  if(existing.length!==8)return;
  for(const j of order){
   const a=existing.find(x=>x.hash.startsWith('#indicator/'+j+'/'));
   if(a){a.textContent=names[j];nav.append(a);}
  }
  if(!nav.querySelector('[data-reports]')){
   const a=document.createElement('a');a.href='安全管理基础要素.html#reports';a.textContent='报表与输出';a.dataset.reports='';nav.append(a);
  }
  const back=document.querySelector('aside .back');
  if(back){back.href='安全管理基础要素.html';back.textContent='返回第一系统工作台';}
 }
 function openRecord(i,r){
  const panel=document.querySelector(native[i]);
  if(!panel)return;
  const byText=(scope,text)=>[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
  const matching=(scope,selector,key)=>[...scope.querySelectorAll(selector)].find(b=>b.getAttribute(key)===String(r.id));
  if(i===0){
   const field=panel.querySelector('#annual-year');
   if(field&&Number(field.value)!==year){
    field.value=year;field.dispatchEvent(new Event('change',{bubbles:true}));
    const watch=new MutationObserver(()=>{
     if(field.isConnected)return;
     watch.disconnect();
     if(moduleIndex()===0)openRecord(i,r);
    });
    watch.observe(panel,{childList:true});
    setTimeout(()=>watch.disconnect(),2000);
    return;
   }
   const trigger=[...panel.querySelectorAll('[data-card]')].find(b=>b.dataset.card===[r.annualSection,r.annualLevel,'明细'].join(','));
   trigger?.click();
   const line=[...document.querySelectorAll('#annual-dialog[open] tbody tr')].find(tr=>tr.cells[0]?.textContent===r.title);
   if(line)(r.review?byText(line,'考核'):line.querySelector('[data-open]'))?.click();
  }
  if(i===1){
   const card=[...panel.querySelectorAll('.commitment-role-card')].find(node=>node.querySelector('h3')?.textContent===r.kind);
   (card?.querySelector('[data-filter]')||panel.querySelector('[data-filter]'))?.click();
   panel.querySelector('[data-record-filter="all"]')?.click();
   const open=[...panel.querySelectorAll('[data-mode="detail"]')].find(b=>b.dataset.item===r.id);
   open?.click();
  }
  if(i===2){
   const field=panel.querySelector('input[type="number"]');
   if(field&&Number(field.value)!==year){field.value=year;field.dispatchEvent(new Event('change',{bubbles:true}));}
   panel.querySelector('[data-list]')?.click();
   matching(document,'#meeting-picker[open] [data-record]','data-record')?.click();
  }
  if(i===3||i===4){
   panel.querySelector(i===4&&r.step===1?'[data-process-new]':'[data-process-list]')?.click();
   matching(document,'#leadership-process-picker[open] [data-open]','data-open')?.click();
  }
  if(i===5||i===6){
   const card=[...panel.querySelectorAll('article, .commitment-role-card')].find(node=>node.querySelector('h3,h4')?.textContent===r.kind);
   const stage=i===5?'编制':['编制','审核','审批','审批','监督管理','监督管理'][r.step];
   if(card)byText(card,stage)?.click();
   else if(i===5)panel.querySelector('[data-personal-view="编制"]')?.click();
   const root=document.querySelector('#detail');
   if(i===5&&r.kind==='历史计划（未归类）'){
    const button=matching(root,'[data-unassigned]','data-unassigned');
    if(button?.closest('details'))button.closest('details').open=true;
    button?.click();
   }else matching(root,i===5?'[data-plan]':'[data-duty-open]',i===5?'data-plan':'data-duty-open')?.click();
  }
  if(i===7){
   const stage=['编制','审核','审批','审批','实施','感知度调研','总结','总结'][r.step];
   byText(panel,stage)?.click();
   matching(document,'#dialog[open] [data-plan]','data-plan')?.click();
  }
 }
 function render(){
  const i=moduleIndex(), labels=fieldLabels[i];if(!labels)return;
  navigation(i);
  const currentNative=document.querySelector(native[i]);
  if(currentNative&&!currentNative.hidden)flow.hidden=true;
  if(workMode)return;
  readError=false;
  const pane=i===0||i===2?selected:view;
  const inPane=r=>r.pane===undefined||r.pane===pane;
  const local=rows(i).filter(inPane);
  const demoMode=mode==='demo'||mode==='auto'&&!local.length&&!readError&&!(i===0&&annualError);
  const all=demoMode?demo[i].filter(inPane):local;
  const scoped=all.filter(r=>!filter||[r.title,r.kind,r.extra,r.status].some(v=>String(v??'').includes(filter)));
  const pending=scoped.filter(r=>/^待|退回|跟踪/.test(r.status)).length;
  const archived=scoped.filter(r=>finalStatus.has(r.status)).length;
  const showDate=i===1||i===2;
  const tabs=tabNames[i];
  const workLink='?view=work#indicator/'+i+'/object/'+((i===0||i===2)?pane:0);
  root.innerHTML='<section class="lead-metrics" aria-label="当前范围统计">'+[[recordNames[i],scoped.length],['待处理',pending],['已确认或归档',archived]].map(([label,n])=>'<div><span>'+e(label)+'</span><strong>'+n+'</strong></div>').join('')+'</section>'+
   '<div class="lead-entry"><a class="lead-work-link" href="'+workLink+'">进入办理</a></div>'+
   '<section class="lead-panel"><div class="lead-head"><div><h2>'+e(names[i])+'台账</h2></div>'+
   '<div class="lead-controls">'+([0,2].includes(i)?'<label>台账年度 <input data-year type="number" min="2000" max="2100" value="'+year+'"></label>':'')+
   '<button type="button" data-mode aria-pressed="'+demoMode+'">'+(demoMode?'切换到本机台账':'查看演示台账')+'</button><button type="button" data-export>导出清单</button></div></div>'+
   (tabs?'<nav class="lead-tabs" aria-label="台账分类">'+tabs.map((label,j)=>i===0||i===2?'<a href="#indicator/'+i+'/object/'+j+'" '+(j===pane?'aria-current="page"':'')+'>'+label+'</a>':'<button type="button" data-tab="'+j+'" aria-pressed="'+(j===pane)+'">'+label+'</button>').join('')+'</nav>':'')+
   (readError||i===0&&annualError?'<p role="status">部分本机记录无法读取。</p>':'')+
   '<form class="lead-search"><label>查找记录 <input name="query" type="search" value="'+e(filter)+'" placeholder="输入名称、类别或状态"></label> <button type="submit">查询</button></form>'+
   '<div class="lead-scroll"><table><thead><tr>'+[labels[0],labels[1],...(showDate?['日期']:[]),labels[2],'状态','操作'].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
   (scoped.length?scoped.map((r,n)=>'<tr><td>'+e(r.title)+'</td><td>'+e(r.kind)+'</td>'+(showDate?'<td>'+e(r.date||'—')+'</td>':'')+'<td>'+e(r.extra||'—')+'</td><td><span class="lead-status">'+e(r.status)+'</span></td>'+
      '<td>'+(demoMode?'<button type="button" data-ledger-example>查看示例</button>':i===0||r.id&&(i!==4||r.step>=1)?'<button type="button" data-record-index="'+n+'">打开记录</button>':'—')+'</td></tr>').join(''):'<tr><td class="lead-empty" colspan="'+(showDate?6:5)+'">'+(filter?'没有匹配的记录。':'当前范围暂无记录。')+'</td></tr>')+'</tbody></table></div></section>';
  root.querySelectorAll('[data-record-index]').forEach(b=>b.onclick=()=>openRecord(i,scoped[Number(b.dataset.recordIndex)]));
  root.querySelector('[data-mode]').onclick=()=>{mode=demoMode?'local':'demo';filter='';render();};
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{view=Number(b.dataset.tab);filter='';render();});
  root.querySelector('[data-year]')?.addEventListener('change',event=>{
   const input=event.target;if(input.checkValidity()&&input.value){year=Number(input.value);i===0?loadAnnual():render();}
  });
  root.querySelector('form').onsubmit=event=>{event.preventDefault();filter=event.currentTarget.elements.query.value.trim();render();root.querySelector('[name=query]').focus();};
  root.querySelector('[data-export]').disabled=!scoped.length;
  root.querySelector('[data-export]').onclick=()=>download(i,scoped,demoMode);
 }
 function download(i,data,demoMode){
  const csv=row=>row.map(v=>{const text=String(v??'');return '"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)?"'":"")+text.replaceAll('"','""')+'"';}).join(',');
  const header=['数据范围','事项','类别','日期','材料或备注','状态'];
  const lines=[header,...data.map(r=>[demoMode?'演示':'本机',r.title,r.kind,r.date,r.extra,r.status])].map(csv);
  const url=URL.createObjectURL(new Blob(['\uFEFF',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=names[i]+(demoMode?'（演示）':'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 if(workMode){
  window.addEventListener('hashchange',render);
  render();
  return;
 }
 window.addEventListener('hashchange',()=>{view=0;filter='';moduleIndex()===0?loadAnnual():render();});
 window.addEventListener('storage',()=>moduleIndex()===0?loadAnnual():render());
 window.addEventListener('focus',()=>moduleIndex()===0?loadAnnual():render());
 document.addEventListener('change',event=>{
  if(!event.target.matches('#annual-year,#meeting-year')||!event.target.value||!event.target.checkValidity())return;
  const next=Number(event.target.value);
  if(next!==year){year=next;moduleIndex()===0?loadAnnual():render();}
 });
 document.addEventListener('close',()=>moduleIndex()===0?loadAnnual():render(),true);
 // Some existing dialogs replace their content without closing after a save.
 const last=new Map();
 setInterval(()=>{
  const i=moduleIndex();
  if(i===0||mode==='demo'||document.querySelector('dialog[open]'))return;
  const snapshot=JSON.stringify(rows(i));
  if(last.get(i)!==snapshot){last.set(i,snapshot);if(!root.contains(document.activeElement))render();else last.delete(i);}
 },900);
 if(moduleIndex()===0)loadAnnual();else render();
})();
