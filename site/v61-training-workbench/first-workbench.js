(() => {
  const names=[
    ['安全领导力','安全领导力.html',['目标指标管理','安全风险承诺与研判管理','安全生产会议管理','组织机构设置','安全生产费用管理','个人行动计划管理','领导带班、值班管理','安全文化管理']],
    ['安全生产责任制','安全生产责任制.html',['安全生产责任制管理']],
    ['安全教育和培训','安全教育和培训.html',['安全培训管理','人员资质和档案管理','履职能力验证管理','班组安全活动管理']]
  ];
  const groups=names.map(([name,file,modules])=>({name,modules:modules.map((title,i)=>({title,url:file+'#indicator/'+i+'/object/0'}))}));
  const nav=[['home','安全管理基础要素看板'],['tab/0',names[0][0]],['tab/1',names[1][0]],['tab/2',names[2][0]],['queue','审批待办'],['reports','报表与输出']];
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
  const records=(rows)=>table(['事项','业务模块','版本','状态','操作'],rows.map(r=>[esc(r.title),esc(r.module),r.version==null?'—':esc(r.version),'<span class="badge" '+(r.category==='完成'?'data-complete':'data-pending')+'>'+esc(r.status)+'</span>',href(r.url,'打开模块')]));
  const stat=(label,no,description,url)=>{
    const contents='<span>'+label+'</span><strong>'+no+'</strong><small>'+description+'</small>';
    return url?'<a class="stat" href="'+url+'">'+contents+'</a>':'<div class="stat">'+contents+'</div>';
  };
  const statuses=['审核','审批','发布','办理'];
  const taskLabels={审核:'待审核',审批:'待审批',发布:'待发布或签订',办理:'其他办理'};
  const tasks=rows=>'<div class="task-grid">'+statuses.map(s=>'<a class="task" href="#queue/'+encodeURIComponent(s)+'"><strong>'+rows.filter(r=>r.category===s).length+'</strong>'+taskLabels[s]+'</a>').join('')+'</div>';
  const moduleLink=(url,title,label)=>'<a class="module-link" href="'+esc(url)+'"><strong>'+esc(title)+'</strong><span>'+esc(label)+' <span aria-hidden="true">→</span></span></a>';
  function home(rows){
    const unfinished=rows.filter(r=>r.category!=='完成');
    const counts=groups.map((g,i)=>[g.name,rows.filter(r=>r.group===i).length]);
    const max=Math.max(1,...counts.map(([,n])=>n));
    const bars=counts.map(([name,n])=>'<div class="bar-label"><span>'+name+'</span><strong>'+n+' 条</strong></div><div class="bar"><b style="width:'+n/max*100+'%"></b></div>').join('');
    return panel('业务板块','<div class="module-grid">'+groups.map((g,i)=>moduleLink('#tab/'+i,g.name,g.modules.length+' 项业务')).join('')+'</div><div class="button-row"><a class="button secondary" href="认识风险理解风险管理.html">进入第二系统 · 认识风险理解风险管理</a><a class="button secondary" href="重点风险管控.html">进入第三系统 · 重点风险管控</a><a class="button secondary" href="吸取教训和持续改进.html">进入第四系统 · 吸取教训和持续改进</a></div>')+
      '<div class="stats">'+stat('业务页面',13,'覆盖三个业务板块','#tab/0')+
      stat('责任制记录',rows.filter(r=>r.group===1).length,'按现有记录统计','#tab/1')+
      stat('待处理记录',unfinished.length,'按当前记录状态统计','#queue')+
      stat('培训相关记录',rows.filter(r=>r.group===2).length,'包含培训、档案等','#tab/2')+'</div>'+
      panel('待办事项',tasks(rows))+
      '<div class="split">'+panel('待办清单',records(unfinished.slice(0,6)))+
      panel('各板块记录量',bars)+'</div>';
  }
  function leadershipCharts(isDemo){
    const axes=['目标指标','风险承诺与研判','组织机构','安全生产会议','安全生产费用','个人行动计划','领导带班与值班','安全文化'];
    const scores=isDemo?[85,95,100,89,44,83,80,96]:null;
    const radarPoint=(i,radius)=>{
      const angle=i*Math.PI/4;
      return [250+radius*Math.sin(angle),142-radius*Math.cos(angle)];
    };
    const polygon=(radii)=>radii.map((r,i)=>radarPoint(i,r).join(',')).join(' ');
    const radarGrid=[24,48,72,96].map(r=>'<polygon class="chart-grid" points="'+polygon(Array(8).fill(r))+'"/>').join('');
    const radarAxes=axes.map((label,i)=>{
      const [x,y]=radarPoint(i,96), [lx,ly]=radarPoint(i,116);
      const anchor=i===0||i===4?'middle':i<4?'start':'end';
      return '<line class="chart-grid" x1="250" y1="142" x2="'+x+'" y2="'+y+'"/>'+
        '<text x="'+lx+'" y="'+(ly+4)+'" text-anchor="'+anchor+'">'+label+(scores?' '+scores[i]:'')+'</text>';
    }).join('');
    const scoreShape=scores?'<polygon class="chart-radar" points="'+polygon(scores.map(s=>s*.96))+'"/>':'';
    const radar=panel('八要素雷达图','<p class="chart-caption">'+(isDemo?'演示评分 · 0–100 分':'本机暂无统一的八要素评分，待录入或接入评分来源。')+'</p>'+
      '<svg class="lead-chart" viewBox="0 0 500 288" role="img" aria-label="'+(scores?axes.map((label,i)=>label+' '+scores[i]+' 分').join('，'):'安全领导力八要素评分暂无数据')+'">'+radarGrid+radarAxes+scoreShape+'</svg>');

    const year=new Date().getFullYear();
    const meetings=isDemo?[3,2,3,3,2,2,3,2,2,3,3,0]:Array(12).fill(0);
    const culture=isDemo?[0,0,0,0,0,3,0,0,2,0,2,0]:null;
    if(!isDemo){
      for(const kind of [0,1])for(const record of read('psm-leadership-work-v1:'+year+':2:'+kind)){
        const match=String(record.held??'').match(new RegExp('^'+year+'-(0[1-9]|1[0-2])-\\d{2}$'));
        if(record.track===0&&match)meetings[Number(match[1])-1]++;
      }
    }
    const max=Math.max(3,...meetings,...(culture??[]));
    const tick=Math.ceil(max/3), x=i=>47+i*39, y=n=>232-n/(tick*3)*186;
    const grid=Array.from({length:4},(_,i)=>i*tick).map(n=>'<line class="chart-grid" x1="47" y1="'+y(n)+'" x2="476" y2="'+y(n)+'"/>'+ 
      '<text x="35" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>').join('');
    const months=meetings.map((_,i)=>'<text x="'+x(i)+'" y="255" text-anchor="middle">'+(i+1)+'月</text>').join('');
    const series=(values,style,name)=>'<polyline class="'+style+'" points="'+values.map((n,i)=>x(i)+','+y(n)).join(' ')+'"/>'+ 
      values.map((n,i)=>'<circle class="'+style+'" cx="'+x(i)+'" cy="'+y(n)+'" r="3"><title>'+(i+1)+'月 '+name+'：'+n+' 次</title></circle>').join('');
    const trend=panel('会议与文化活动月度分布','<div class="chart-legend"><span>'+ (isDemo?'演示数据':year+' 年 · 本机记录')+'</span><span><b class="chart-meetings-key"></b>会议</span><span><b class="chart-culture-key"></b>文化活动'+(culture?'':'（暂无逐次日期）')+'</span></div>'+
      '<svg class="lead-chart" viewBox="0 0 500 288" role="img" aria-label="会议与文化活动一至十二月次数，见月度明细">'+grid+months+series(meetings,'chart-meetings','会议')+(culture?series(culture,'chart-culture','文化活动'):'')+'</svg>'+
      '<details><summary>月度明细</summary>'+table(['月份','会议次数','文化活动次数'],meetings.map((n,i)=>[(i+1)+' 月',n,culture?.[i]??'—']))+'</details>');
    return '<div class="leadership-charts">'+radar+trend+'</div>';
  }
  function groupView(index,rows,isDemo){
    const group=groups[index];
    const recordsInGroup=rows.filter(r=>r.group===index);
    const pending=recordsInGroup.filter(r=>r.category!=='完成');
    const totals=group.modules.map(module=>recordsInGroup.filter(r=>r.module===module.title).length);
    const max=Math.max(1,...totals);
    const bars=group.modules.map((module,unit)=>{
      const label='<div class="bar-label"><span>'+esc(module.title)+'</span><strong>';
      if(!isDemo && index===0 && [0,2].includes(unit))return label+'业务页查看</strong></div>';
      const count=totals[unit];
      return label+count+' 条</strong></div><div class="bar"><b style="width:'+count/max*100+'%"></b></div>';
    }).join('');
    const trainingDesk=index===2?panel('安全教育培训工作台',
      '<p>从这里办理年度培训计划、培训实施与归档、班组活动、证书台账和履职能力评估。下方看板沿用 PSM 的展示数据。</p>'+
      '<div class="button-row"><a class="button" href="training-desk/index.html">打开培训工作台</a></div>'):'';
    return trainingDesk+'<div class="stats">'+stat('业务模块',group.modules.length,'左侧可进入办理')+
      stat('已汇总记录',recordsInGroup.length,isDemo?'演示记录':'本机记录')+
      stat('待处理',pending.length,'含待审核、待审批等')+
      stat('已完成',recordsInGroup.length-pending.length,'按当前记录状态汇总')+'</div>'+
      panel('待办事项','<div class="task-grid">'+statuses.map(status=>'<div class="task"><strong>'+pending.filter(r=>r.category===status).length+'</strong>'+taskLabels[status]+'</div>').join('')+'</div>')+
      (index===0?leadershipCharts(isDemo):'')+
      '<div class="split">'+panel('待办清单',records(pending))+panel('各业务记录量',bars)+'</div>';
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
    ]))+panel('原有材料与成果','<p>按当前数据范围导出。成果与材料可在对应业务中查看。</p><div class="button-row">'+
      '<a class="button secondary" href="#tab/1">责任制台账</a><a class="button secondary" href="安全管理基础要素原概览.html">指标与成果</a><a class="button secondary" href="https://psm-output-library-fu2026.mighty-rhino-9335.chatgpt.site/library.html" target="_blank" rel="noopener">打开输出库</a><button class="button secondary" data-print>打印报表清单</button></div>');
  }
  function render(){
    errors=[];
    const route=location.hash.slice(1)||'home',isDemo=mode.value==='demo';
    const rows=isDemo?sample.map(args=>row(...args)):localRows();
    const groupIndex=['tab/0','tab/1','tab/2'].indexOf(route);
    const section=groupIndex>=0?route:route.startsWith('queue')?'queue':route==='reports'?'reports':'home';
    $('#page-title').textContent=nav.find(([id])=>id===section)[1]+(groupIndex>=0?'看板':'');
    document.title=$('#page-title').textContent+' · 安全管理基础要素';
    const content=groupIndex>=0?groupView(groupIndex,rows,isDemo):section==='queue'?queue(rows,location.hash):section==='reports'?reports():home(rows);
    board.innerHTML='<p class="notice">'+(isDemo?'当前显示演示数据。进入业务页面可使用原有表单办理。':'仅显示当前站点、当前浏览器中的已接入记录。')+'</p>'+
      (errors.length?'<p class="notice error">有 '+errors.length+' 类本机记录无法读取，统计可能不完整。</p>':'')+
      content;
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
  try{if(sessionStorage.getItem('psm-first-preview-mode')==='local')mode.value='local';}catch{}
  mode.addEventListener('change',()=>{
    try{sessionStorage.setItem('psm-first-preview-mode',mode.value);}catch{}
    render();
  });
  window.addEventListener('hashchange',render);
  window.addEventListener('storage',render);
  window.addEventListener('pageshow',render);
  render();
})();
