(() => {
  const {pages, modules, summary, work, groupIndex} = window.psmRiskDisplay;
  const board = document.querySelector('#board');
  const mode = document.querySelector('#mode');
  const title = document.querySelector('#page-title');
  const objects = [
    ['化学品危险性信息','工艺技术信息','设备设施信息','事故事件信息'], ['法律法规标准'],
    ['安全生产规章制度'], ['操作风险','设备设施风险'], ['隐患排查'], ['工艺危害分析']
  ];
  const exampleSubjects=[
    ['生产运行部工艺技术资料目录','公用工程车间设备设计资料','合成装置危险化学品清册','质量管理部化学品标识资料','安全环保部事故事件信息汇编','设备动力部检验检测资料'],
    ['危化品储存要求对照记录','特种作业持证要求核查','设备检验周期符合性记录','作业许可制度适用性评价','承包商准入要求复核','应急演练管理要求核对'],
    ['特殊作业管理制度修订稿','教育培训制度发布记录','承包商安全管理制度送审稿','应急物资管理制度现行版','变更管理制度会签稿','设备检验管理制度考核记录'],
    ['储运装卸操作风险评价','合成装置运行风险辨识','公用工程设备风险分级','设备检维修风险措施','班组交接操作风险复核','生产运行部巡检风险评价'],
    ['设备动力部专项排查记录','合成装置班组巡检问题记录','储运车间罐区专项检查','公用工程车间整改复核记录','公司节前联合检查记录','生产运行部月度检查记录'],
    ['合成装置工艺风险分析报告','罐区工艺危害分析报告','公用工程供汽系统分析报告','装卸设施分析报告','循环水系统分析报告','工艺变更复核分析报告']
  ];
  const states = [
    ['收集','识别','储存','更新','应用','监督'], ['收集','符合性评价','保管','更新','合规审核'],
    ['编制','审核修订','审批','发布','监督考核'], ['单元划分','危害辨识与更新','评估与分级','管控措施制定','评审与批准','培训与告知'],
    ['计划编制','排查实施','整改与闭环','统计分析'], ['上传']
  ];
  const examples = [
    {module:0,object:0,next:6,name:'储运车间化学品安全技术说明书'},
    {module:1,object:0,next:4,name:'安全环保部合规性评价记录'},
    {module:2,object:0,next:5,name:'设备完整性管理制度现行版'},
    {module:3,object:1,next:4,name:'储运车间设备设施风险管控措施'},
    {module:4,object:0,next:4,name:'公司月度安全检查汇总',inspectionScope:'公司级'},
    {module:5,object:0,next:0,name:'储运设施工艺危害分析报告'},
    {module:0,object:2,next:3,name:'设备设施资料清单'}, {module:1,object:0,next:1,name:'法规标准目录'},
    {module:2,object:0,next:3,name:'管理制度修订稿'}, {module:3,object:0,next:2,name:'操作风险清单'},
    {module:4,object:0,next:2,name:'装置隐患检查记录',inspectionScope:'装置／车间级'},
    {module:5,object:0,next:1,name:'工艺危害分析报告'}
  ];
  exampleSubjects.forEach((subjects,module)=>subjects.forEach((name,i)=>{
    examples.push({module,name,object:i%objects[module].length,next:i%(states[module].length+1),
      inspectionScope:module===4?['公司级','部门级','装置／车间级'][i%3]:undefined});
  }));
  const escape = value => String(value??'').replace(/[&<>"']/g, mark => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[mark]));
  function localRecords(){
    const records=[];
    let invalid=false;
    pages.forEach((page,index)=>{
      try {
        const values=JSON.parse(localStorage.getItem('psm-risk-management-v1:'+page)||'[]');
        if(!Array.isArray(values))throw Error();
        for(const row of values){
          if(!row || !Number.isInteger(row.group) || row.group<0 || row.group>2 || !Number.isInteger(row.next) || row.next<0)continue;
          const module=3*index+row.group;
          if(!objects[module][row.object] || !Number.isInteger(row.object))continue;
          records.push({...row,module});
        }
      } catch {invalid=true;}
    });
    return {records,invalid};
  }
  function status(row){
    if(row.returned)return '已退回编制';
    if(row.next>=states[row.module].length)return row.module===4?'排查资料已登记':'已办结';
    if(row.module===2&&row.next===3)return '已审批，待发布';
    return '待'+states[row.module][row.next];
  }
  const complete = row => !row.returned && row.next>=states[row.module].length;
  const reviewSteps = new Set(['合规审核','审核修订','审批','评审与批准']);
  const panel = (name,body) => '<section class="panel"><h2>'+name+'</h2>'+body+'</section>';
  const stat = (name,value) => '<div class="stat"><span>'+name+'</span><strong>'+value+'</strong></div>';
  function table(rows,isDemo,onDashboard){
    return '<div class="scroll"><table><thead><tr><th scope="col">记录</th><th scope="col">'+(onDashboard?'业务模块':'业务对象')+'</th><th scope="col">状态</th><th scope="col">操作</th></tr></thead><tbody>'+
      (rows.map(row=>{
        const url=onDashboard?summary(row.module):work(row.module,row.object);
        const object=[objects[row.module][row.object],row.module===4?row.inspectionScope:''].filter(Boolean).join(' · ');
        return '<tr><td>'+escape((isDemo?'演示：':'')+(row.name||'未命名记录'))+'</td><td>'+escape(onDashboard?modules[row.module]:object)+'</td><td><span class="badge" '+(complete(row)?'data-complete':'data-pending')+'>'+escape(status(row))+'</span></td><td>'+(!onDashboard&&isDemo?'<button type="button" data-ledger-example>查看示例</button>':'<a href="'+escape(url)+'">'+(onDashboard?'查看台账':'进入办理')+'</a>')+'</td></tr>';
      }).join('')||'<tr><td class="empty" colspan="4">暂无记录</td></tr>')+'</tbody></table></div>';
  }
  function exportRecords(rows,isDemo){
    const cell=value=>{
      const text=String(value??'');
      return '"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)?"'":"")+text.replaceAll('"','""')+'"';
    };
    const data=[['数据范围','业务模块','业务对象','组织层级','记录','状态'],...rows.map(row=>[
      isDemo?'演示':'本机',modules[row.module],objects[row.module][row.object],row.module===4?row.inspectionScope:'',row.name||'未命名记录',status(row)
    ])];
    const url=URL.createObjectURL(new Blob(['\uFEFF',data.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='认识风险理解风险管理记录清单'+(isDemo?'（演示）':'')+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function groupBoard(group, records, isDemo) {
    const scoped=records.filter(row=>Math.floor(row.module/3)===group);
    const pending=scoped.filter(row=>!complete(row));
    const cards=modules.slice(group*3,group*3+3).map((name,offset)=>{
      const index=group*3+offset;
      const total=scoped.filter(row=>row.module===index).length;
      const todo=pending.filter(row=>row.module===index).length;
      return '<a class="module-link" href="'+escape(summary(index))+'"><strong>'+escape(name)+'</strong><span>'+
        total+' 条记录 · '+todo+' 条待处理</span></a>';
    }).join('');
    const done=scoped.length-pending.length;
    const progress='<label for="risk-group-progress">办结或登记进度</label>'+
      '<progress id="risk-group-progress" max="'+Math.max(1,scoped.length)+'" value="'+done+'"></progress>'+
      '<strong>'+done+' / '+scoped.length+' 条</strong>';
    return '<div class="stats">'+stat('业务模块',3)+stat('已汇总记录',scoped.length)+
      stat('待处理',pending.length)+stat('已办结或登记',done)+'</div>'+
      panel('业务模块','<div class="module-grid">'+cards+'</div>')+
      panel('办理进度','<div class="risk-group-progress">'+progress+'</div>')+
      panel('待办清单',table(pending,isDemo,true));
  }
  function render(){
    const embedded = !location.hash;
    mode.closest('label').hidden = embedded;
    board.classList.toggle('risk-info-board', embedded);
    if (embedded) {
      title.textContent = '认识风险管理风险看板';
      document.title = title.textContent + ' · 认识风险理解风险管理';
      if (!board.querySelector('.risk-info-frame')) {
        board.innerHTML = '<iframe class="risk-info-frame" src="safety-info/index.html?embedded=1" title="安全生产信息管理平台"></iframe>';
      }
      return;
    }
    const active=Number(location.hash.match(/^#module\/([0-5])$/)?.[1]??-1);
    const group=groupIndex(location.hash);
    const isDemo=mode.value==='demo';
    const {records,invalid}=isDemo?{records:examples,invalid:false}:localRecords();
    const scoped=active<0?records:records.filter(row=>row.module===active);
    const pending=scoped.filter(row=>!complete(row));
    const queue=location.hash==='#queue', reports=location.hash==='#reports';
    title.textContent=queue?'审批待办':reports?'报表与输出':group>=0?pages[group]+'看板':active<0?'风险管理看板':modules[active];
    document.title=title.textContent+' · 认识风险理解风险管理';
    const notice=invalid?'<p class="notice error">部分本机记录无法读取，统计可能不完整。</p>':'';
    if(group>=0){
      board.innerHTML=notice+groupBoard(group,records,isDemo);
      return;
    }
    if(queue){
      board.innerHTML=notice+panel('待审核与审批',table(pending.filter(row=>!row.returned&&reviewSteps.has(states[row.module][row.next])),isDemo,true));
      return;
    }
    if(reports){
      board.innerHTML=notice+panel('风险管理记录清单','<p>按所选数据范围导出，共 '+records.length+' 条。</p><div class="button-row"><button class="button" id="risk-export" type="button">导出 CSV</button><a class="button secondary" href="https://psm-output-library-fu2026.mighty-rhino-9335.chatgpt.site/library.html" target="_blank" rel="noopener">打开输出库</a></div>');
      board.querySelector('#risk-export').onclick=()=>exportRecords(records,isDemo);
      return;
    }
    board.innerHTML=notice+'<div class="stats">'+stat(active<0?'业务模块':'业务对象',active<0?modules.length:objects[active].length)+
      stat('已汇总记录',scoped.length)+stat('待处理',pending.length)+stat('已办结或登记',scoped.length-pending.length)+'</div>'+
      (active<0?panel('待办清单',table(pending,isDemo,true)):
        '<div class="button-row"><a class="button" href="'+escape(work(active))+'">进入办理</a></div>'+panel(modules[active]+'台账',table(scoped,isDemo,false)));
  }
  try {if(sessionStorage.getItem('psm-first-preview-mode')==='local')mode.value='local';} catch {}
  mode.addEventListener('change',()=>{
    try {sessionStorage.setItem('psm-first-preview-mode',mode.value);} catch {}
    render();
  });
  for(const event of ['hashchange','pageshow','storage'])window.addEventListener(event,render);
  render();
})();
