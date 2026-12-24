(() => {
  const board = document.querySelector('#board');
  const host = board || document.querySelector('.training-content, body.preview-business .layout main, body.preview-business main');
  if (!host) return;

  const topics = [
    [/目标指标|目标与责任/, '目标执行', '项目', ['公司级目标','部门分解','装置与班组']],
    [/费用/, '费用计划执行', '项目', ['隐患治理','安全培训','防护与应急']],
    [/会议/, '会议决议落实', '事项', ['安委会决议','专题会议决议','例会议定事项']],
    [/带班|值班/, '带班值班落实', '班次', ['日班','夜班','节假日']],
    [/组织机构|责任制/, '岗位责任落实', '项', ['管理职责','岗位职责','基层落实']],
    [/承诺|行动计划|安全文化/, '计划任务落实', '事项', ['公司层面','部门层面','班组层面']],
    [/人员资质|一人一档/, '人员档案核对', '人', ['管理人员','技术人员','操作人员']],
    [/调研/, '培训需求反馈', '份', ['岗位技能','法规制度','应急能力']],
    [/矩阵/, '岗位课程覆盖', '项', ['通用课程','岗位课程','专项课程']],
    [/培训|教育|班组|实施与归档|年度计划|过程记录|履职/, '培训任务跟踪', '项', ['新员工与转岗','在岗复训','班组活动']],
    [/合规/, '法规条款核查', '项', ['适用性评价','符合性核查','整改复查']],
    [/制度/, '制度版本管理', '份', ['编制修订','宣贯执行','监督考核']],
    [/双重预防|隐患|安全检查/, '隐患治理进展', '项', ['公司级','部门级','装置与车间级']],
    [/辨识|工艺危害分析/, '风险分析进展', '项', ['操作风险','设备风险','工艺风险']],
    [/安全生产信息|合规审查/, '安全生产资料核对', '份', ['化学品资料','工艺资料','设备设施资料']],
    [/设备|仪表|润滑|腐蚀|报警/, '设备管理任务', '项', ['台账登记','检验维护','复核归档']],
    [/作业/, '作业票证办理', '张', ['申请与分析','现场执行','验收与归档']],
    [/承包商|相关方/, '承包商管理任务', '项', ['资质准入','现场履约','业绩评价']],
    [/化学品|重大危险源|化验室|包保/, '化学品与危险源管理', '项', ['信息登记','现场核查','跟踪复核']],
    [/变更/, '变更任务进展', '项', ['申请与评审','实施与验证','关闭归档']],
    [/应急|演练/, '应急准备任务', '项', ['预案','物资','培训与演练']],
    [/事故|事件/, '事故事件处置', '项', ['报告登记','调查分析','整改验证']],
    [/绩效|自评|持续改进/, '考核与改进任务', '项', ['指标考核','自评问题','改进措施']],
    [/操作|工艺|交接|巡检|规程/, '操作管理任务', '项', ['规程与交接','巡检与监控','异常跟踪']]
  ];
  const statuses = ['待办理','办理中','已办结'];
  const colors = ['#e48936','#3885c7','#1f967f'];
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'business-showcase.css';
  document.head.append(style);

  function context() {
    if (['#queue','#reports','#todo/','#/sign/','#/survey/'].some(prefix=>location.hash.startsWith(prefix))
      || host.classList.contains('risk-info-board')) return '';
    if (location.hash === '#/archive') return '一人一档';
    return document.querySelector('#preview-nav a[aria-current=page]')?.textContent.trim()
      || (board ? document.querySelector('#page-title')?.textContent.trim() : '');
  }

  function draw(section, name) {
    const topic = topics.find(([pattern]) => pattern.test(name));
    const [, title, unit, labels] = topic || [null, name.replace(/看板$/, '') + '办理情况', '项', ['资料准备','实施办理','验收与归档']];
    const seed = Array.from(name).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 997, 7);
    const months = ['1月','2月','3月','4月','5月','6月'];
    const samples = months.map((_, month) => labels.map((_, group) => {
      const scale = (seed + 17 * month + 23 * group) % 11;
      return [2 + (scale + group) % 8, 4 + (scale + month) % 9, 8 + (scale * 3 + month) % 17];
    }));
    const total = values => values.reduce((sum, count) => sum + count, 0);
    const monthTotals = samples.map(groups => total(groups.map(total)));
    const max = Math.max(...monthTotals);
    let month = months.length - 1;
    let status = -1;
    section.innerHTML = '<header class="showcase-head"><h2></h2><span>演示数据</span></header>'+
      '<div class="showcase-grid"><section class="showcase-card"><h3>月度办理量</h3><div class="showcase-months"></div></section>'+
      '<section class="showcase-card"><h3>办理状态分布</h3><div class="showcase-ring-wrap"><div class="showcase-ring"><strong></strong><small></small></div>'+
      '<div class="showcase-legend"></div></div></section><section class="showcase-card"><h3>分项办理量</h3>'+
      '<div class="showcase-breakdown" aria-live="polite"></div></section></div>';
    section.querySelector('h2').textContent = title;
    section.querySelector('.showcase-ring small').textContent = unit;
    const monthsHost = section.querySelector('.showcase-months');
    const legend = section.querySelector('.showcase-legend');
    const breakdown = section.querySelector('.showcase-breakdown');

    months.forEach((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = '<strong>'+monthTotals[index]+'</strong><i></i><span>'+label+'</span>';
      button.style.setProperty('--height', Math.round(monthTotals[index] / max * 100)+'%');
      button.setAttribute('aria-label', label+' '+monthTotals[index]+unit);
      button.addEventListener('click', () => { month=index; status=-1; update(); });
      monthsHost.append(button);
    });
    statuses.forEach((label,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.setProperty('--tone',colors[index]);
      button.innerHTML = '<i></i><span>'+label+'</span><strong></strong>';
      button.addEventListener('click', () => { status=status===index?-1:index; update(); });
      legend.append(button);
    });
    function update() {
      const current = samples[month];
      const counts = statuses.map((_,index)=>total(current.map(group=>group[index])));
      const sum = total(counts);
      const first = counts[0]/sum*100;
      const second = first + counts[1]/sum*100;
      const ring = section.querySelector('.showcase-ring');
      ring.style.background = 'conic-gradient('+colors[0]+' 0 '+first+'%, '+colors[1]+' '+first+'% '+second+'%, '+colors[2]+' '+second+'% 100%)';
      ring.querySelector('strong').textContent = sum;
      Array.from(monthsHost.children).forEach((button,index)=>button.setAttribute('aria-pressed',index===month));
      Array.from(legend.children).forEach((button,index)=>{
        button.querySelector('strong').textContent = counts[index];
        button.setAttribute('aria-pressed',index===status);
      });
      const values = current.map(group=>status<0?total(group):group[status]);
      const peak = Math.max(1,...values);
      const range = document.createElement('p');
      range.textContent = months[month]+' · '+(status<0?'全部状态':statuses[status]);
      breakdown.replaceChildren(range);
      labels.forEach((label,index)=>{
        const row = document.createElement('div');
        row.className = 'showcase-bar';
        row.innerHTML = '<span></span><strong></strong><meter min="0"></meter>';
        row.querySelector('span').textContent = label;
        row.querySelector('strong').textContent = values[index]+' '+unit;
        const meter = row.querySelector('meter');
        meter.max=peak;
        meter.value=values[index];
        meter.setAttribute('aria-label',label);
        breakdown.append(row);
      });
    }
    update();
  }

  function mount() {
    const name = context();
    const previous = host.querySelector(':scope > .business-showcase');
    if (!name) { previous?.remove(); return; }
    if (previous?.dataset.subject === name) return;
    const section = document.createElement('section');
    section.className = 'business-showcase';
    section.dataset.subject = name;
    draw(section,name);
    if (previous) previous.replaceWith(section);
    else host.append(section);
  }
  if (board) new MutationObserver(mount).observe(board,{childList:true});
  addEventListener('hashchange',mount);
  mount();
})();
