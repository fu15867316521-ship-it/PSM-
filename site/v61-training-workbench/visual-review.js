(() => {
  const board=document.querySelector('#board');
  if(!board)return;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const work=(file,index,query='')=>`${file}.html${query}#indicator/${index}/object/0`;
  const make=(name,module,scope,status,url,period)=>({name,module,scope,status,url,period});
  const scopes=['公司级','部门级','装置／车间级'];
  const riskStates=['待排查','待整改','待验证'];
  const deviceGroups=['设备安装','设备缺陷','检验检测','预防性维护'];
  const months=['9月','10月','11月','12月'];
  const leadership=[
    ['目标指标','年度目标待考核',0,3],['风险承诺','承诺待登记公示',1,1],['组织机构','岗位任命资料待核对',3,2],['安全会议','会议纪要待整理',2,4],
    ['安全费用','费用事项待审批',4,2],['行动计划','行动计划待审批',5,3],['带班值班','值班记录待审核',6,2],['安全文化','安全文化方案待审核',7,1]
  ];
  const riskRows=[
    ['年度排查计划','公司级','待排查',4],['公用工程排查清单','部门级','待排查',4],['法规目录更新核对','公司级','待整改',1],
    ['设备台账关联资料','部门级','待整改',4],['检维修现场复查','部门级','待验证',4],['作业现场整改记录','装置／车间级','待整改',4],
    ['装置周期检查','装置／车间级','待排查',4],['班组检查结果核对','装置／车间级','待验证',4],['装置现场复核记录','装置／车间级','待验证',4],
    ['操作规程对照检查','部门级','待整改',1]
  ].map(([name,scope,status,index])=>make(name,index===1?'合规性管理':'隐患排查管理',scope,status,work(index===1?'安全生产信息与合规审核':'安全风险管理和双重预防机制建设',1)));
  const deviceRows=[
    [0,0,'一号机组安装验收','待验收'],[0,2,'公用系统试运行记录','待验收'],[1,0,'泵组缺陷记录','待处置'],[1,1,'设备巡检缺陷','待闭环'],[1,1,'装置设备异常记录','待评估'],
    [1,3,'设备缺陷复核记录','待闭环'],[2,0,'在用设备定检资料','待登记'],[2,2,'装置检验结果','待核对'],[3,1,'维护计划资料','待审核'],[3,3,'预防性维护记录','待登记']
  ].map(([i,period,name,status])=>make(name,deviceGroups[i],'设备完整性',status,work('设备完整性',[2,3,4,5][i]),period));
  const improvementRows=[
    ['事故事件管理','整改资料复核',0,'已验证'],['自评管理','自评整改材料',0,'待验证'],['绩效考核管理','考核反馈记录',1,'已办结'],
    ['事故事件管理','调查资料待补充',1,'待办理'],['自评管理','复评验收记录',1,'已验证'],['事故事件管理','事件整改验证',2,'已验证'],
    ['自评管理','自评报告整改',2,'待验证'],['绩效考核管理','兑现依据待核对',2,'待办理'],['事故事件管理','事件复查记录',3,'待验证'],
    ['自评管理','自评问题回访',3,'已验证'],['自评管理','整改复评资料',3,'待验证'],['绩效考核管理','考核材料归集',3,'已办结']
  ].map(([module,name,period,status])=>make(name,module,months[period],status,module==='事故事件管理'?work('事故和事件',0):work('绩效评估与持续改进',module==='自评管理'?1:0),period));
  const responsibilityRows=[
    ['生产运行部责任制','部门与基层单位','已发布'],['公用工程车间责任制','部门与基层单位','待审核'],['储运班组责任制','部门与基层单位','待审批'],
    ['运行班长岗位责任制','岗位','已发布'],['巡检岗位责任制','岗位','待审批'],['设备维护岗位责任制','岗位','待审核'],
    ['安全管理部责任制','部门与基层单位','已发布'],['设备管理部责任制','部门与基层单位','已发布'],
    ['仪表岗位责任制','岗位','待审批'],['作业监护岗位责任制','岗位','已发布'],['设备运行岗位责任制','岗位','待审核']
  ].map(([name,scope,status])=>make(name,'安全生产责任制管理',scope,status,work('安全生产责任制',0)));
  const trainingKinds=['新员工培训','转岗培训','取证培训','班组安全活动'];
  const trainingRows=[
    [0,'新员工三级安全教育','已完成'],[0,'新员工入厂培训计划','待实施'],[1,'运行岗位转岗培训','已完成'],[1,'装置班组转岗培训','待实施'],
    [1,'仪表岗位转岗培训','待实施'],[2,'特种作业人员培训','已完成'],[2,'人员复训记录','待实施'],[3,'班组月度安全活动','已完成'],[3,'应急处置班组学习','已完成'],[3,'班组安全例会计划','待实施']
  ].map(([i,name,status])=>make(name,trainingKinds[i],trainingKinds[i],status,work('安全教育和培训',i===3?3:0)));
  const options=[
    {name:'安全领导力',title:'八要素待办雷达',url:'index.html#tab/0',note:'以待办件数为轴。点雷达节点或要素名称筛选右侧清单。',rows:leadership.flatMap(([module,name,id,count])=>Array.from({length:count},(_,i)=>make(name+(count>1?' '+(i+1):''),module,['公司级','部门级','装置／车间级'][i%3],'待办理',work('安全领导力',id,'?view=work'))))},
    {name:'风险管理',title:'各层级隐患与合规待办',url:'认识风险理解风险管理.html',note:'横条长度表示待办件数，点某段查看该层级相应状态的事项。',rows:riskRows},
    {name:'设备完整性',title:'设备待办周历气泡图',url:'重点风险管控.html#tab/0',note:'气泡大小表示待办件数。点气泡查看这一周的同类事项。',rows:deviceRows},
    {name:'持续改进',title:'月度办理状态趋势',url:'吸取教训和持续改进.html',note:'点折线节点或月份，查看当月事故、考核及自评事项。',rows:improvementRows,style:'line'},
    {name:'责任制',title:'责任制版本分布与发布占比',url:'index.html#tab/1',note:'点柱中任一颜色筛选对应类型与状态；点环图图例查看全部已发布或待办版本。',rows:responsibilityRows,axes:[['部门与基层单位','岗位'],['待审核','待审批','已发布']],style:'responsibility'},
    {name:'教育培训',title:'培训计划与实施对照',url:'index.html#tab/2',note:'点培训类别查看该类计划。点条形图的任一色块，可直接筛选已完成或待实施事项。',rows:trainingRows,axes:[trainingKinds,['已完成','待实施']],style:'compare'},
    {name:'隐患排查',title:'隐患待办分布与复核重点',url:'认识风险理解风险管理.html#module/4',note:'比较三级待办积压，点色段查看对应的排查、整改或验证事项。',rows:riskRows.filter(row=>row.module==='隐患排查管理'),axes:[scopes,riskStates],style:'risk-lanes'},
    {name:'绩效与自评',title:'绩效考核与自评月度对照',url:'吸取教训和持续改进.html#tab/1',note:'点月份看对应考核和自评事项。台账分开标注两类业务，可进入各自的原办理页。',rows:improvementRows.filter(row=>row.module!=='事故事件管理'),style:'trend'}
  ].concat(window.psmVisualBusinessSamples||[]);
  const isDone=row=>row.status==='已办结'||row.status==='已验证';
  let current=-1, selection='';
  const file=decodeURIComponent(location.pathname.split('/').at(-1))||'index.html';
  const hideDirectoryOnOverview=file==='index.html'||file==='重点风险管控.html';
  function active(){
    return options.findIndex(o=>o.url===file+location.hash);
  }
  const tabs=index=>{
    const selected=options[index]?.url.split('#')[0];
    const entries=options.map((o,i)=>({o,i}));
    const link=({o,i})=>'<a href="'+o.url+'" '+(i===index?'aria-current="page"':'')+'>'+esc(o.name)+'</a>';
    return '<div class="rv-options" aria-label="可视化选样">'+entries.filter(({o})=>selected&&o.url.split('#')[0]===selected).map(link).join('')+
      '<details class="rv-directory" '+(index<0?'open':'')+'><summary>全部可视化样稿</summary><div>'+entries.map(link).join('')+'</div></details></div>';
  };
  function radar(canvas,rows){
    const ctx=canvas.getContext('2d'),x=235,y=113,r=85;
    const point=(i,z)=>[x+Math.sin(i*Math.PI/4)*z,y-Math.cos(i*Math.PI/4)*z];
    function shape(values){ctx.beginPath();values.forEach((v,i)=>i?ctx.lineTo(...point(i,v)):ctx.moveTo(...point(i,v)));ctx.closePath();}
    ctx.clearRect(0,0,470,232);
    ctx.strokeStyle='#ccd9e6';ctx.fillStyle='#52657a';ctx.font='12px Microsoft YaHei, sans-serif';
    for(let i=1;i<=4;i++){shape(Array(8).fill(r*i/4));ctx.stroke();ctx.fillText(String(i),x+5,y-r*i/4+13);}
    const counts=leadership.map(([label])=>rows.filter(row=>row.module===label).length);
    const points=counts.map((n,i)=>point(i,r*n/4));
    leadership.forEach(([label],i)=>{
      const [ex,ey]=point(i,r); const [lx,ly]=point(i,r+23);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.strokeStyle='#d7e2ed';ctx.stroke();
      ctx.fillStyle=selection===label?'#1a5b83':'#41556d';ctx.textAlign='center';ctx.fillText(label,lx,ly+4);
    });
    shape(counts.map(n=>r*n/4));ctx.fillStyle='#387eaf26';ctx.fill();ctx.strokeStyle='#28648c';ctx.lineWidth=2;ctx.stroke();ctx.lineWidth=1;
    points.forEach(([px,py],i)=>{ctx.beginPath();ctx.arc(px,py,selection===leadership[i][0]?6:4,0,Math.PI*2);ctx.fillStyle=selection===leadership[i][0]?'#a34e17':'#2873a1';ctx.fill();});
    canvas.onclick=event=>{
      const rect=canvas.getBoundingClientRect(),px=(event.clientX-rect.left)*470/rect.width,py=(event.clientY-rect.top)*232/rect.height;
      const i=points.findIndex(([cx,cy])=>Math.hypot(px-cx,py-cy)<13);
      if(i>=0)choose(leadership[i][0]);
    };
  }
  function drawTrend(canvas,rows){
    const ctx=canvas.getContext('2d'), max=Math.max(4,...months.map((_,i)=>rows.filter(row=>row.period===i).length));
    const x=i=>55+127*i, y=n=>174-n/max*142;
    const taken=months.map((_,i)=>rows.filter(row=>row.period===i));
    ctx.clearRect(0,0,490,206);ctx.font='12px Microsoft YaHei, sans-serif';
    for(let n=0;n<=max;n++){
      ctx.strokeStyle='#dbe5ee';ctx.beginPath();ctx.moveTo(55,y(n));ctx.lineTo(436,y(n));ctx.stroke();
      ctx.fillStyle='#50657a';ctx.textAlign='right';ctx.fillText(n,43,y(n)+4);
    }
    ctx.textAlign='left';ctx.fillText('件',26,21);
    if(selection!==''){ctx.fillStyle='#eaf2fa';ctx.fillRect(x(Number(selection))-14,25,28,150);}
    const series=[[taken.map(list=>list.filter(isDone).length),'#26658f'],[taken.map(list=>list.filter(row=>!isDone(row)).length),'#a95120']];
    for(const [values,color] of series){
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();values.forEach((n,i)=>i?ctx.lineTo(x(i),y(n)):ctx.moveTo(x(i),y(n)));ctx.stroke();
      values.forEach((n,i)=>{ctx.beginPath();ctx.arc(x(i),y(n),String(i)===selection?6:4,0,Math.PI*2);ctx.fillStyle='white';ctx.fill();ctx.stroke();});
    }
    canvas.onclick=event=>{const box=canvas.getBoundingClientRect();const month=Math.round(((event.clientX-box.left)*490/box.width-55)/127);if(month>=0&&month<months.length)choose(String(month));};
  }
  const signalColors=['#4087b8','#c36b39','#2c8476'];
  function statusLegend(states){
    return '<div class="rv-signal-legend">'+states.map((state,i)=>'<span><i style="--signal:'+signalColors[i]+'"></i>'+esc(state)+'</span>').join('')+'</div>';
  }
  function statusButton(label,state,count,key,color){
    return '<button type="button" data-filter="'+key+'" aria-pressed="'+(selection===key)+'" aria-label="'+esc(label+' '+state+' '+count+' 项')+'" title="'+esc(label+' · '+state+' '+count+' 项')+'" style="--part:'+count+';--signal:'+color+'">'+count+'</button>';
  }
  function responsibilityChart(rows,[groups,states]){
    const counts=groups.map(group=>states.map(state=>rows.filter(r=>r.scope===group&&r.status===state).length));
    const totals=counts.map(values=>values.reduce((a,b)=>a+b,0));
    const max=Math.max(...totals);
    const published=rows.filter(row=>row.status==='已发布').length;
    const percent=Math.round(100*published/rows.length);
    return '<div class="rv-responsibility"><section><h4>对象类型与版本状态</h4><div class="rv-column-plot"><div class="rv-ticks"><span>'+max+'</span><span>'+Math.floor(max/2)+'</span><span>0 件</span></div><div class="rv-column-body">'+groups.map((label,i)=>
      '<div class="rv-column-group"><div class="rv-column-track"><div class="rv-stack-column" style="--height:'+totals[i]/max*100+'%">'+counts[i].map((count,j)=>count?statusButton(label,states[j],count,i+':'+j,signalColors[j]):'').join('')+'</div></div><strong>'+esc(label)+'</strong><small>'+totals[i]+' 个版本</small></div>').join('')+'</div></div>'+statusLegend(states)+'</section>'+
      '<section class="rv-publish"><h4>版本发布占比</h4><div class="rv-progress-ring" style="--published:'+percent+'%"><div><strong>'+percent+'%</strong><small>'+published+' / '+rows.length+' 个版本</small></div></div><div class="rv-publish-actions">'+[['已发布',published,'published'],['待办版本',rows.length-published,'pending']].map(([label,count,key])=>'<button type="button" data-filter="'+key+'" aria-pressed="'+(selection===key)+'"><span>'+label+'</span><strong>'+count+'</strong></button>').join('')+'</div></section></div>';
  }
  function riskLanes(rows){
    const counts=scopes.map(scope=>riskStates.map(status=>rows.filter(row=>row.scope===scope&&row.status===status).length));
    const totals=counts.map(group=>group.reduce((a,b)=>a+b,0));
    const max=Math.max(...totals);
    return '<div class="rv-risk-lanes"><h4>待办负荷</h4>'+statusLegend(riskStates)+scopes.map((scope,i)=>'<div class="rv-lane"><strong>'+esc(scope)+'</strong><span>'+totals[i]+' 件</span><div class="rv-lane-track"><div style="--width:'+totals[i]/max*100+'%">'+counts[i].map((count,j)=>count?statusButton(scope,riskStates[j],count,i+':'+j,signalColors[j]):'').join('')+'</div></div></div>').join('')+'</div>';
  }
  function equipmentBubbles(rows){
    const weeks=['第1周','第2周','第3周','第4周'];
    const count=(module,week)=>rows.filter(row=>row.module===module&&row.period===week).length;
    return '<div class="rv-bubbles"><span></span>'+weeks.map(label=>'<span>'+label+'</span>').join('')+deviceGroups.map((module,i)=>'<strong>'+esc(module)+'</strong>'+weeks.map((label,j)=>{
      const n=count(module,j),key=i+':'+j;
      if(!n)return '<span class="rv-bubble-zero" aria-label="'+esc(module+' '+label+' 0 项')+'">·</span>';
      return '<button type="button" data-filter="'+key+'" aria-pressed="'+(selection===key)+'" aria-label="'+esc(module+' '+label+' '+n+' 项')+'"><span style="--diameter:'+Math.round(22*Math.sqrt(n)+10)+'px">'+n+'</span></button>';
    }).join('')).join('')+'</div>';
  }
  function chart(index,rows){
    if(index===0)return '<canvas class="rv-radar" width="470" height="232" role="img" aria-label="八要素待办件数雷达图，下方按钮可按要素筛选"></canvas><div class="rv-tags">'+leadership.map(([label])=>'<button type="button" data-filter="'+label+'" aria-pressed="'+(selection===label)+'">'+label+'</button>').join('')+'</div>';
    if(index===1)return riskLanes(rows);
    if(index===2)return equipmentBubbles(rows);
    const option=options[index];
    if(option.kind)return businessChart(option,rows);
    if(option.style==='responsibility')return responsibilityChart(rows,option.axes);
    if(option.style==='risk-lanes')return riskLanes(rows);
    if(option.style==='line')return '<canvas class="rv-trend-line" width="490" height="206" role="img" aria-label="月度事项完成和待办理折线图"></canvas><div class="rv-months">'+months.map((month,i)=>'<button type="button" data-filter="'+i+'" aria-label="'+month+' '+rows.filter(row=>row.period===i).length+' 条" aria-pressed="'+(selection===String(i))+'">'+month+'</button>').join('')+'</div><div class="rv-key"><span><b>●</b> 已完成</span><span><b>●</b> 待办理</span></div>';
    if(option.style==='compare'){
      const [kinds,states]=option.axes;
      return '<div class="rv-compare">'+kinds.map((kind,i)=>{
        const total=rows.filter(row=>row.scope===kind).length;
        return '<div><button type="button" class="rv-series" data-filter="'+i+'" aria-pressed="'+(selection===String(i))+'">'+kind+' <strong>'+total+'</strong></button><div class="rv-compare-track">'+states.map((state,j)=>{
          const key=i+':'+j,count=rows.filter(row=>row.scope===kind&&row.status===state).length;
          return '<button type="button" style="flex:'+count+'" data-filter="'+key+'" aria-pressed="'+(selection===key)+'" aria-label="'+kind+' '+state+' '+count+' 项">'+count+'</button>';
        }).join('')+'</div></div>';
      }).join('')+'</div><div class="rv-key"><span><b>●</b> 已完成</span><span><b>●</b> 待实施</span></div>';
    }
    return '<div class="rv-chart">'+months.map((month,i)=>{
      const monthRows=rows.filter(r=>r.period===i),done=monthRows.filter(isDone).length,total=monthRows.length;
      return '<button type="button" data-filter="'+i+'" aria-label="'+month+' '+total+' 条" aria-pressed="'+(selection===String(i))+'"><span class="rv-stack" style="--load:'+total*22+'%"><i style="flex:'+done+'"></i><i style="flex:'+(total-done)+'"></i></span>'+month+'</button>';
    }).join('')+'</div><div class="rv-key"><span><b>●</b> 已完成</span><span><b>●</b> 待办理</span></div>';
  }
  function categories(rows){
    return [...new Set(rows.map(row=>row.module))];
  }
  function businessChart(option,rows){
    const labels=categories(rows), counts=labels.map(label=>rows.filter(row=>row.module===label).length), max=Math.max(...counts);
    const colors=['#267288','#4679b0','#af602c','#795ca0','#387953'];
    const attrs=(label,i)=>'type="button" data-filter="extra:'+i+'" aria-pressed="'+(selection==='extra:'+i)+'" aria-label="'+esc(label+' '+counts[i]+' 项')+'" style="--accent:'+colors[i%colors.length]+';--value:'+counts[i]/max*100+'%;--count:'+counts[i]+'"';
    if(option.kind==='ring'){
      let offset=0;
      const stops=counts.map((count,i)=>{const start=offset;offset+=count/rows.length*100;return colors[i%colors.length]+' '+start+'% '+offset+'%';});
      return '<div class="rv-ring-layout"><div class="rv-ring" style="background:conic-gradient('+stops.join(',')+')"><div><strong>'+rows.length+'</strong><small>演示事项</small></div></div><div class="rv-ring-actions">'+labels.map((label,i)=>'<button '+attrs(label,i)+'><i></i><span>'+esc(label)+'</span><b>'+counts[i]+'</b></button>').join('')+'</div></div>';
    }
    const kinds={tiles:'rv-tiles',columns:'rv-columns',bars:'rv-horizontal',lollipop:'rv-lollipop',calendar:'rv-calendar',timeline:'rv-timeline'};
    const axis=['columns','bars','lollipop'].includes(option.kind)?'<p class="rv-chart-scale">单位：件 · 刻度 0 至 '+max+' 件</p>':'';
    return '<div class="rv-business-chart '+kinds[option.kind]+'" style="--groups:'+labels.length+'">'+labels.map((label,i)=>'<button '+attrs(label,i)+'><span>'+esc(label)+'</span><i aria-hidden="true"></i><b>'+counts[i]+'</b></button>').join('')+'</div>'+axis;
  }
  function filtered(index,rows){
    if(!selection)return [rows,'全部演示事项'];
    if(index===0)return [rows.filter(r=>r.module===selection),selection];
    const option=options[index];
    if(option.kind){const label=categories(rows)[Number(selection.split(':')[1])];return [rows.filter(row=>row.module===label),label];}
    if(option.style==='responsibility'&&(selection==='published'||selection==='pending')){
      return selection==='published'?[rows.filter(r=>r.status==='已发布'),'全部已发布版本']:[rows.filter(r=>r.status!=='已发布'),'全部待办版本'];
    }
    if(index===3||option.style==='trend')return [rows.filter(r=>r.period===Number(selection)),months[Number(selection)]];
    const [i,j]=selection.split(':').map(Number);
    if(option.axes){
      const [axes,states]=option.axes;
      return [rows.filter(r=>r.scope===axes[i]&&(j===undefined||r.status===states[j])),[axes[i],states[j]].filter(Boolean).join(' · ')];
    }
    if(index===1)return [rows.filter(r=>r.scope===scopes[i]&&r.status===riskStates[j]),scopes[i]+' · '+riskStates[j]];
    return [rows.filter(r=>r.module===deviceGroups[i]&&r.period===j),deviceGroups[i]+' · 第'+(j+1)+'周'];
  }
  function render(section,index){
    const option=options[index], [rows,label]=filtered(index,option.rows);
    section.innerHTML=tabs(index)+'<div class="rv-header"><h2>'+option.title+'</h2><span class="rv-badge">交互预览 · 演示记录</span></div>'+
      '<div class="rv-grid"><section class="rv-card rv-plot">'+chart(index,option.rows)+'<p class="rv-note">'+option.note+'</p></section><section class="rv-card"><div class="rv-card-top"><h3>'+esc(label)+'（'+rows.length+'）</h3><button type="button" data-filter="">清除筛选</button></div>'+
      (rows.length?'<div class="rv-scroll"><table class="rv-table"><thead><tr><th scope="col">事项</th><th scope="col">状态</th><th scope="col">业务入口</th></tr></thead><tbody>'+rows.slice(0,selection?rows.length:5).map(row=>'<tr><td>'+esc(row.name)+(index===7?'<small class="rv-record-kind">'+esc(row.module)+'</small>':'')+'</td><td><span class="rv-tag">'+esc(row.status)+'</span></td><td><a href="'+esc(row.url)+'">进入办理</a></td></tr>').join('')+'</tbody></table></div>':'<p class="rv-empty">这个选择下没有演示记录。</p>')+
      (!selection&&rows.length>5?'<p class="rv-note">当前显示前 5 条，点选图表可看该组记录。</p>':'')+'<p class="rv-note">入口打开原业务页面，演示事项仅用于体验筛选。</p></section></div>';
    if(index===0)radar(section.querySelector('canvas'),option.rows);
    if(option.style==='line')drawTrend(section.querySelector('canvas'),option.rows);
  }
  function choose(next){
    const section=board.querySelector('.psm-review');
    selection=next===selection?'':next;
    render(section,current);
    [...section.querySelectorAll('[data-filter]')].find(b=>b.dataset.filter===next)?.focus({preventScroll:true});
  }
  function mount(){
    if(board.querySelector('.psm-review')||!board.firstElementChild)return;
    const index=active();
    if(index<0&&(location.hash||hideDirectoryOnOverview))return;
    if(index!==current){current=index;selection='';}
    const section=document.createElement('section');section.className='psm-review';
    section.setAttribute('aria-label','业务内可视化参考');
    if(index>=0){render(section,index);section.addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(button)choose(button.dataset.filter);});}
    else section.innerHTML=tabs(-1);
    const stats=board.querySelector(':scope > .stats');
    const notice=board.querySelector(':scope > .notice');
    if(stats&&index>=0)stats.after(section);else if(notice)notice.after(section);else board.prepend(section);
  }
  new MutationObserver(mount).observe(board,{childList:true});
  mount();
})();
