(() => {
  const names=[
    ['安全领导力','安全领导力.html',['目标指标管理','安全风险承诺与研判管理','安全生产会议管理','组织机构设置','安全生产费用管理','个人行动计划管理','领导带班、值班管理','安全文化管理']],
    ['安全生产责任制','安全生产责任制.html',['安全生产责任制管理']],
    ['安全教育和培训','安全教育和培训.html',['安全培训管理','人员资质和档案管理','履职能力验证管理','班组安全活动管理']]
  ];
  const groups=names.map(([name,file,modules])=>({name,modules:modules.map((title,i)=>({title,url:file+'#indicator/'+i+'/object/0'}))}));
  const nav=[['home','工作台'],['tab/0',names[0][0]],['tab/1',names[1][0]],['tab/2',names[2][0]],['queue','审核与审批'],['reports','报表与输出']];
  const sample=[
    [1,0,'演示：装置班长岗位责任制','待审核修订','审核',2],
    [1,0,'演示：生产部责任制修订版','待审批','审批',2],
    [1,0,'演示：设备岗位责任制','已发布','完成',1],
    [0,5,'演示：装置负责人个人行动计划','待签订发布','发布'],
    [0,1,'演示：部门负责人承诺书','待审批','审批'],
    [0,3,'演示：生产部门岗位任命资料','已登记','完成'],
    [2,0,'演示：新员工培训档案','已完成','完成'],
    [2,0,'演示：转岗培训实施记录','待登记培训','办理'],
    [2,3,'演示：运行班组月度活动计划','待提交检查记录','办理']
  ];
  const $=s=>document.querySelector(s), board=$('#board'), mode=$('#mode');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const row=(g,i,title,status,category,version)=>({group:g,title:String(title),status,category,version,url:groups[g].modules[i].url,module:groups[g].modules[i].title});
  let errors=[];
  function read(key){
    try{const rows=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(rows))throw Error();return rows.filter(x=>x&&typeof x==='object');}
    catch{errors.push(key);return [];}
  }
  function localRows(){
    const out=[];
    const add=(g,i,r,states,title)=>{
      const state=states[r.step];
      if(state)out.push(row(g,i,title||r.name||groups[g].modules[i].title,...state));
    };
    for(const r of read('psm-responsibility-workspace-v1')){
      const state=[['草稿','办理'],['待审核修订','审核'],['待审批','审批'],['待发布','发布'],['已发布','完成']][r.stage];
      if(state)out.push(row(1,0,[r.object||'责任制',r.kind,r.year].filter(Boolean).join(' / '),...state,r.version));
    }
    for(const r of read('psm-risk-commitments-v1')){
      const latest=Array.isArray(r.versions)?r.versions.at(-1):null;
      const state={pending:['待审批','审批'],approved:['待登记公示','发布'],published:['已公示','完成'],returned:['待修改','办理']}[latest?.status];
      if(state)out.push(row(0,1,[latest.unit||latest.company,latest.person].filter(Boolean).join(' / ')||'承诺书',...state,latest.number));
    }
    const leadershipStates={
      3:[['待上传材料','办理'],['已登记','完成']],
      4:[['费用计划','办理'],['待申请','办理'],['待审批','审批'],['待提取或归档','办理'],['待归档','办理'],['已归档','完成']],
      5:[['待编制','办理'],['待审批','审批'],['待签订发布','发布'],['已签订发布','办理'],['已保存考核材料','完成']],
      6:[['草稿','办理'],['待审核','审核'],['待审批','审批'],['待签订发布','发布'],['已签订发布','办理'],['已提交考核','完成']],
      7:[['草稿','办理'],['待审核','审核'],['待审批','审批'],['待签订发布','发布'],['待实施','办理'],['待感知度调研','办理'],['待总结','办理'],['已总结','完成']]
    };
    for(const [i,states] of Object.entries(leadershipStates))for(const r of read('psm-leadership-process-v1:'+i))add(0,Number(i),r,states);
    for(const r of read('psm-training-workspace-v1')){
      if([1,2].includes(r.group))out.push(row(2,r.group,r.name||'培训材料','已保存','完成'));
      if(r.group===0)add(2,0,r,[['草稿','办理'],['待编制计划','办理'],['待登记培训','办理'],['待填写评价','办理'],['待归档','办理'],['已完成','完成']]);
      if(r.group===3)add(2,3,r,[['待发布计划','发布'],['待记录活动','办理'],['待提交检查记录','办理'],['已完成','完成']]);
    }
    return out;
  }
  const panel=(title,content)=>'<section class="panel"><h2>'+title+'</h2>'+content+'</section>';
  const table=(head,rows,empty='暂无记录')=>'<div class="scroll"><table><thead><tr>'+head.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.length?rows.map(c=>'<tr>'+c.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+head.length+'">'+empty+'</td></tr>')+'</tbody></table></div>';
  const href=(url,text)=>'<a href="'+esc(url)+'">'+text+'</a>';
  const records=(rows)=>table(['事项','业务模块','版本','状态','操作'],rows.map(r=>[esc(r.title),esc(r.module),r.version==null?'—':esc(r.version),'<span class="badge">'+esc(r.status)+'</span>',href(r.url,'进入模块')]));
  const stat=(label,no,description,url)=>'<a class="stat" href="'+url+'"><span>'+label+'</span><strong>'+no+'</strong><small>'+description+'</small></a>';
  const statuses=['审核','审批','发布','办理'];
  const tasks=rows=>'<div class="task-grid">'+statuses.map(s=>'<a class="task" href="#queue/'+encodeURIComponent(s)+'"><strong>'+rows.filter(r=>r.category===s).length+'</strong>'+({审核:'待审核',审批:'待审批',发布:'待发布或签订',办理:'其他办理'})[s]+'</a>').join('')+'</div>';
  function home(rows){
    const unfinished=rows.filter(r=>r.category!=='完成');
    const counts=groups.map((g,i)=>[g.name,rows.filter(r=>r.group===i).length]);
    const max=Math.max(1,...counts.map(([,n])=>n));
    const bars=counts.map(([name,n])=>'<div class="bar-label"><span>'+name+'</span><strong>'+n+' 条</strong></div><div class="bar"><b style="width:'+n/max*100+'%"></b></div>').join('');
    return '<div class="stats">'+stat('业务页面',13,'覆盖三个业务板块','#tab/0')+
      stat('责任制记录',rows.filter(r=>r.group===1).length,'按现有记录统计','#tab/1')+
      stat('待处理记录',unfinished.length,'按当前记录状态统计','#queue')+
      stat('培训相关记录',rows.filter(r=>r.group===2).length,'包含培训、档案等','#tab/2')+'</div>'+
      panel('待办事项',tasks(rows))+
      '<div class="split">'+panel('待办清单',records(unfinished.slice(0,6)))+
      panel('各板块记录量',bars+'<p class="note">当前仅汇总已接入的记录状态，覆盖率与考核分数待业务口径确认。</p>')+'</div>'+
      panel('业务入口',table(['板块','业务页','入口'],groups.map((g,i)=>[g.name,g.modules.length+' 个',href('#tab/'+i,'查看业务清单')])));
  }
  function groupView(g,index,rows){
    return panel('业务清单',table(['业务页面','本表收录记录','操作'],g.modules.map(m=>{
      const n=rows.filter(r=>r.module===m.title).length;
      const connected=index!==0||![g.modules[0].title,g.modules[2].title].includes(m.title);
      return [m.title,connected?n+' 条':'在原页面查看',href(m.url,'打开原业务')];
    })))+panel(index===1?'责任制版本台账':'已接入的记录',records(rows.filter(r=>r.group===index)));
  }
  function queue(rows,url){
    const active=statuses.find(s=>url==='#queue/'+encodeURIComponent(s))||null;
    return panel('待办分类',tasks(rows)+'<div class="button-row"><a class="button secondary" href="#queue">查看全部待办</a></div>')+
      panel(active?active+'记录':'全部待办',records(rows.filter(r=>active?r.category===active:r.category!=='完成')));
  }
  function reports(){
    return panel('报表导出',table(['报表','内容','操作'],[
      ['第一系统记录清单','已接入的模块、记录和当前状态','<button class="button" data-export="all">导出 CSV</button>'],
      ['责任制版本清单','责任对象、版本及状态','<button class="button" data-export="responsibility">导出 CSV</button>']
    ]))+panel('原有材料与成果','<p>从原业务页面打开对应成果和材料。CSV 汇总保留当前数据范围。</p><div class="button-row">'+
      '<a class="button secondary" href="#tab/1">责任制台账</a><a class="button secondary" href="安全管理基础要素原概览.html">原指标与成果说明</a><button class="button secondary" data-print>打印报表清单</button></div>');
  }
  function render(){
    errors=[];
    const route=location.hash.slice(1)||'home',isDemo=mode.value==='demo';
    const rows=isDemo?sample.map(args=>row(...args)):localRows();
    const groupIndex=['tab/0','tab/1','tab/2'].indexOf(route);
    const section=groupIndex>=0?route:route.startsWith('queue')?'queue':route==='reports'?'reports':'home';
    $('#rail').innerHTML=nav.map(([id,label])=>'<a href="#'+id+'" '+(section===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'<a href="认识风险理解风险管理.html">第二系统工作台</a>';
    $('#page-title').textContent=nav.find(([id])=>id===section)[1];
    board.innerHTML='<p class="notice">'+(isDemo?'当前为演示数据，仅用于查看工作台，未写入原业务。':'仅显示当前站点、当前浏览器中的已接入记录。')+'</p>'+
      (errors.length?'<p class="notice error">有 '+errors.length+' 类本机记录无法读取，统计可能不完整。</p>':'')+
      (groupIndex>=0?groupView(groups[groupIndex],groupIndex,rows):section==='queue'?queue(rows,location.hash):section==='reports'?reports():home(rows));
    board.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>download(b.dataset.export,rows,isDemo));
    board.querySelector('[data-print]')?.addEventListener('click',()=>window.print());
  }
  function download(kind,rows,isDemo){
    const data=[['数据范围','业务板块','模块','事项','版本','状态'],...rows.filter(r=>kind==='all'||r.group===1)
      .map(r=>[isDemo?'演示':'本机',groups[r.group].name,r.module,r.title,r.version??'',r.status])];
    const cell=x=>{const s=String(x);return '"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';};
    const url=URL.createObjectURL(new Blob(['\uFEFF',data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='PSM-'+(kind==='all'?'记录清单':'责任制版本清单')+(isDemo?'-演示':'-本机')+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  try{if(sessionStorage.getItem('psm-first-workbench-mode')==='local')mode.value='local';}catch{}
  mode.addEventListener('change',()=>{
    try{sessionStorage.setItem('psm-first-workbench-mode',mode.value);}catch{}
    render();
  });
  window.addEventListener('hashchange',render);
  window.addEventListener('storage',render);
  window.addEventListener('pageshow',render);
  render();
})();
