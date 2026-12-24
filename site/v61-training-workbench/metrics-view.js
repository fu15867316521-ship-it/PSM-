(() => {
  const system=document.body.dataset.metricSystem;
  const data=window.psmIndicatorCatalog[system];
  const board=document.querySelector('#board');
  const mode=document.querySelector('#mode');
  if(!data||!board||!mode)return;
  const groups={
    安全管理基础要素:['安全领导力','安全生产责任制','安全教育和培训'],
    认识风险理解风险管理:['合规性管理','安全检查和隐患排查管理'],
    重点风险管控:['设备完整性','操作安全','作业安全','相关方','化学品安全和危险化学品重大危险源','变更管理','应急准备与响应'],
    吸取教训和持续改进:['事故和事件','绩效评估与持续改进']
  }[system];
  const needsReview=new Map([
    ['安全生产责任书签订覆盖率','原公式的分母括号需要确认。'],
    ['安全费用提取与使用合规率','原分子使用不合规项目，需核对名称、公式和标准的方向。'],
    ['劳务派遣人员培训纳入率','原公式使用承包商人员，需确认适用对象。'],
    ['开车阶段工艺失控、泄漏、非计划停车次数','原公式仅统计非计划停车，需确认是否包含标题中的其他事件。'],
    ['作业许可票证合规率','原公式以不合规票证为分子，与“合规率”名称和 100% 标准需核对。'],
    ['化学品普查覆盖率','原公式使用承包商业绩评价数据，需确认适用公式。'],
    ['变更后相关人员培训覆盖率','原公式使用培训场次，需确认是否按受训人员统计。']
  ]);
  const esc=v=>String(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  function row([name,definition],isDemo,index){
    const check=needsReview.get(name);
    const example=name==='安全管理专职人员配置符合率'?2.5:78+(index*13)%23;
    const visual=check?'<span class="metric-state">口径待核对</span>':!isDemo?'<span class="metric-state">暂无数据</span>':
      '<div class="metric-visual"><meter min="0" max="100" value="'+example+'" aria-label="'+esc(name)+'演示值（百分比）"></meter><strong>'+example+'%</strong></div>';
    return '<details class="metric-row"><summary><span>'+esc(name)+'</span>'+visual+'</summary><div class="metric-definition"><strong>原始版指标说明</strong><p>'+esc(definition)+'</p>'+ (check?'<p>'+esc(check)+'</p>':'')+'</div></details>';
  }
  function mount(){
    if(board.classList.contains('risk-info-board')||board.querySelector('.workbench-metrics')||!board.firstElementChild)return;
    const hash=location.hash;
    if(hash.startsWith('#queue')||hash.startsWith('#todo/')||hash==='#reports')return;
    const groupFromHash=Number(hash.match(/^#tab\/(\d+)$/)?.[1]??-1);
    const isRisk=system==='认识风险理解风险管理';
    const riskGroup=isRisk?window.psmRiskDisplay.groupIndex(hash):-1;
    const riskModule=Number(hash.match(/^#module\/([0-5])$/)?.[1]??-1);
    const active=isRisk?(riskGroup>=0?riskGroup:[1,4].indexOf(riskModule)):groupFromHash;
    if(isRisk&&riskModule>=0&&active<0)return;
    const selected=active>=0?[active]:groups.map((_,i)=>i);
    if(!selected.every(i=>data[i]))return;
    const isDemo=mode.value==='demo';
    const panel=document.createElement('section');
    panel.className='panel workbench-metrics';
    panel.innerHTML='<h2>关键指标</h2><p>'+ (isDemo?'图中数值仅供演示。点击指标可查原计算方式及标准。':'点开指标可查原计算方式及标准。暂无确认的业务取数，缺数项显示「暂无数据」。')+'</p>'+
      selected.map(i=>{
        const rows=data[i].map((entry,j)=>row(entry,isDemo,i*8+j)).join('');
        return selected.length===1?rows:'<details class="metric-group" '+(i===selected[0]?'open':'')+'><summary>'+esc(groups[i])+' <small>'+data[i].length+' 项</small></summary>'+rows+'</details>';
      }).join('');
    const stats=board.querySelector(':scope > :is(.stats,.priority-summary)');
    if(stats)stats.after(panel);else board.append(panel);
  }
  new MutationObserver(mount).observe(board,{childList:true});
  mount();
})();
