(() => {
  window.psmDemoLedgerUnits = [
    '生产运行部','安全环保部','设备动力部','储运车间',
    '合成装置','公用工程车间','质量管理部','技术管理部'
  ];
  const workspaces = [
    { title: '安全领导力', file: '安全领导力.html', modules: [
      [0, '目标指标管理'], [1, '安全风险承诺与研判管理'], [3, '组织机构设置'], [2, '安全生产会议管理'],
      [4, '安全生产费用管理'], [5, '个人行动计划管理'], [6, '领导带班、值班管理'], [7, '安全文化管理']
    ] },
    { title: '安全生产责任制', file: '安全生产责任制.html', modules: [[0, '安全生产责任制管理']] },
    { title: '安全教育和培训', file: '安全教育和培训.html', modules: [
      [0, '安全培训管理'], [1, '人员资质和档案管理'], [2, '履职能力验证管理'], [3, '班组安全活动管理']
    ] }
  ];
  const riskHome = '认识风险理解风险管理.html';
  const riskPages = ['安全生产信息与合规审核','安全风险管理和双重预防机制建设'];
  const riskModules = ['安全生产信息管理','合规性管理','安全管理制度管理','安全风险辨识与评价管理','安全检查和隐患排查管理','工艺危害分析管理'];
  const riskSummary = index => `${riskHome}#module/${index}`;
  const riskGroupIndex = hash => Number(hash.match(/^#group\/([01])$/)?.[1] ?? -1);
  const riskWork = (index, object = 0) => `${riskPages[Math.floor(index / 3)]}.html#indicator/${index % 3}/object/${object}`;
  const home = 'index.html';
  const trainingPage = 'training.html';
  const trainingRoutes = [
    ['人员资质和档案管理', 'people'], ['需求调研', 'needs'], ['岗位课程矩阵', 'matrix'],
    ['年度计划', 'plans'], ['实施与归档', 'sessions'], ['过程记录上传', 'uploads']
  ];
  const priorityHome = '重点风险管控.html';
  const priorityPages = ['设备完整性','操作安全','作业安全','相关方','化学品安全和危险化学品重大危险源','变更管理','应急准备与响应'];
  const improvementHome = '吸取教训和持续改进.html';
  const improvementPages = ['事故和事件','绩效评估与持续改进'];
  const businessFunctions = {
    "设备完整性": ["设备基础管理（分级）","设备采购、验收管理","设备安装管理","设备缺陷管理","设备检验检测管理","设备预防性维护管理","设备检验维修管理","设备腐蚀、泄漏管理","特种设备管理","关键装置重点部位管理","安全设施管理","设备润滑管理","安全仪表系统管理","气体检测报警系统管理","设备完整性数据库管理"],
    "操作安全": ["操作规程与工艺卡片管理","开停车管理","交接班管理","工艺巡检管理","报警、联锁管理","异常工况管理"],
    "作业安全": ["特殊作业管理","一般作业管理"],
    "相关方": ["承包商管理"],
    "化学品安全和危险化学品重大危险源": ["分析、化验室管理","化学品安全管理","储存安全管理","剧毒、易制毒化学品安全管理","包保责任制管理","重大危险源管理"],
    "变更管理": ["变更管理"],
    "应急准备与响应": ["应急预案管理","应急物资管理","应急演练管理","应急响应管理"],
    "事故和事件": ["事故事件管理"],
    "绩效评估与持续改进": ["绩效考核管理","自评管理"]
  };
  const file = decodeURIComponent(location.pathname.split('/').at(-1));
  const isTraining = file === trainingPage;
  const improvementGroup = improvementPages.indexOf(file.replace(/\.html$/, ''));
  const isImprovementHome = file === improvementHome;
  const isImprovement = isImprovementHome || improvementGroup >= 0;
  const priorityGroup = priorityPages.indexOf(file.replace(/\.html$/, ''));
  const isPriorityHome = file === priorityHome;
  const isPriority = isPriorityHome || priorityGroup >= 0;
  const riskGroup = riskPages.indexOf(file.replace(/\.html$/, ''));
  const isRiskHome = file === riskHome;
  const isRisk = isRiskHome || riskGroup >= 0;
  const activeGroup = workspaces.findIndex(workspace => workspace.file === file);
  const isOverview = document.body.classList.contains('preview-overview');
  if (isRiskHome) window.psmRiskDisplay = { pages: riskPages, modules: riskModules, summary: riskSummary, work: riskWork, groupIndex: riskGroupIndex };
  if (activeGroup >= 0 || riskGroup >= 0 || priorityGroup >= 0 || improvementGroup >= 0) {
    document.body.classList.add('preview-business');
    const rail = document.createElement('aside');
    rail.className = 'preview-rail';
    rail.innerHTML = improvementGroup>=0
      ? '<a class="preview-brand" href="'+improvementHome+'"><b>PSM</b><strong>吸取教训和持续改进</strong></a><nav id="preview-nav" aria-label="第四系统导航"></nav>'
      : priorityGroup>=0
      ? '<a class="preview-brand" href="'+priorityHome+'"><b>PSM</b><strong>重点风险管控</strong></a><nav id="preview-nav" aria-label="第三系统导航"></nav>'
      : riskGroup>=0
      ? '<a class="preview-brand" href="'+riskHome+'"><b>PSM</b><strong>认识风险理解风险管理<small>第二系统 · 业务工作台</small></strong></a><nav id="preview-nav" aria-label="第二系统导航"></nav>'
      : '<a class="preview-brand" href="index.html"><b>PSM</b><strong>安全管理基础要素</strong></a><nav id="preview-nav" aria-label="第一系统导航"></nav>';
    document.body.prepend(rail);
    if (riskGroup >= 0 || priorityGroup >= 0 || improvementGroup >= 0) {
      const skin = document.createElement('link');
      skin.rel = 'stylesheet';
      skin.href = 'preview.css';
      document.head.append(skin);
    }
  }
  const nav = document.querySelector('#preview-nav');
  if (!nav) return;
  if (document.querySelector('#board')) {
    const page = isRiskHome ? '认识风险理解风险管理' : isPriorityHome ? '重点风险管控' : isImprovementHome ? '吸取教训和持续改进' : '安全管理基础要素';
    document.body.dataset.metricSystem = page;
    const previewSkin=document.createElement('link');
    previewSkin.rel='stylesheet';
    previewSkin.href='visual-review.css';
    document.head.append(previewSkin);
    for(const path of ['metrics-catalog.js','metrics-view.js','visual-business-samples.js','visual-review.js']){
      const script=document.createElement('script');
      script.src=path;
      script.async=false;
      document.head.append(script);
    }
  }

  const workspaceUrl = group => `${home}#tab/${group}`;
  function makeLink(label, href, match) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return { link, match };
  }
  function systemPanel(label, open) {
    const panel = document.createElement('details');
    const heading = document.createElement('summary');
    const links = document.createElement('div');
    panel.className = 'preview-system';
    panel.open = open;
    heading.textContent = label;
    links.className = 'preview-system-links';
    panel.append(heading, links);
    nav.append(panel);
    return links;
  }
  const foundationNav = systemPanel('安全管理基础要素', !isRisk && !isPriority && !isImprovement);
  const riskNav = systemPanel('认识风险理解风险管理', isRisk);
  const priorityNav = systemPanel('重点风险管控', isPriority);
  const improvementNav = systemPanel('吸取教训和持续改进', isImprovement);
  const items = [makeLink('安全管理基础要素看板', home, hash => !isRisk && !isPriority && !isImprovement && !isOverview && visibleGroup(hash) < 0 && !hash)];
  const branches = [];
  function businessPanel(target, label, match) {
    const panel = document.createElement('details');
    const heading = document.createElement('summary');
    const links = document.createElement('div');
    panel.className = 'preview-business-menu';
    heading.textContent = label;
    links.className = 'preview-nav-children';
    panel.append(heading, links);
    target.append(panel);
    branches.push({ panel, match, active: false });
    return links;
  }
  function appendLink(target, label, href, match = () => false) {
    const item = makeLink(label, href, match);
    items.push(item);
    target.append(item.link);
  }
  function visibleGroup(hash) {
    if (isTraining) return 2;
    if (activeGroup >= 0) return activeGroup;
    return isOverview || isRisk || isPriority || isImprovement ? -1 : Number(hash.match(/^#tab\/([0-2])$/)?.[1] ?? -1);
  }
  foundationNav.append(items[0].link);
  workspaces.forEach((workspace, group) => {
    const submenu = businessPanel(foundationNav, workspace.title, hash => visibleGroup(hash) === group);
    appendLink(submenu, workspace.title + '看板', workspaceUrl(group), hash => !isTraining && activeGroup < 0 && visibleGroup(hash) === group);
    if (group === 2) {
      for (const [name, route] of trainingRoutes) {
        appendLink(submenu, name, trainingPage + '#/' + route, hash => isTraining &&
            (hash === '#/' + route || (route === 'sessions' && hash === '#/archive')));
      }
      return;
    }
    for (const [unit, label] of workspace.modules) {
      const entry = makeLink(label, `${workspace.file}#indicator/${unit}/object/0`, hash =>
        activeGroup === group && Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0) === unit);
      submenu.append(entry.link);
      items.push(entry);
    }
  });
  function appendUtilities(target, risk) {
   for (const [label, route] of [['审批待办', 'queue'], ['报表与输出', 'reports']]) {
    const item = makeLink(label, `${risk ? riskHome : home}#${route}`, hash => risk
      ? isRiskHome && hash === `#${route}` : !isRisk && !isPriority && !isImprovement && activeGroup < 0 && (isOverview ? route === 'reports' : hash.split('/')[0] === `#${route}`));
    items.push(item);
    target.append(item.link);
   }
  }
  appendUtilities(foundationNav, false);
  const riskIndex = hash => riskGroup >= 0 ? 3 * riskGroup + Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0)
    : isRiskHome ? Number(hash.match(/^#module\/([0-5])$/)?.[1] ?? -1) : -1;
  const riskBoard = makeLink('认识风险管理风险看板', riskHome, hash => isRiskHome && !hash);
  riskNav.append(riskBoard.link);
  items.push(riskBoard);
  riskPages.forEach((label, group) => {
    const onBoard = hash => isRiskHome && riskGroupIndex(hash) === group;
    const submenu = businessPanel(riskNav, label, hash => onBoard(hash) || Math.floor(riskIndex(hash) / 3) === group);
    appendLink(submenu, label + '看板', riskHome + '#group/' + group, onBoard);
    for (let index = group * 3; index < group * 3 + 3; index++) {
      appendLink(submenu, riskModules[index], riskSummary(index), hash => riskIndex(hash) === index);
    }
  });
  appendUtilities(riskNav, true);
  for (const [target, label, href, pages, onBoard, activePage] of [
    [priorityNav, '重点风险管控', priorityHome, priorityPages, isPriorityHome, priorityGroup],
    [improvementNav, '吸取教训和持续改进', improvementHome, improvementPages, isImprovementHome, improvementGroup]
  ]) {
    appendLink(target, label + '看板', href, hash => onBoard && !hash);
    pages.forEach((name, index) => {
      const tab = '#tab/' + index;
      const onTab = hash => onBoard && hash === tab;
      const submenu = businessPanel(target, name, hash => activePage === index || onTab(hash));
      appendLink(submenu, name + '看板', href + tab, onTab);
      businessFunctions[name].forEach((unit, unitIndex) => {
        appendLink(submenu, unit, name + '.html#indicator/' + unitIndex + '/object/0', hash =>
          activePage === index && Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0) === unitIndex);
      });
    });
    for (const [name, hash] of [['审批待办', '#queue'], ['报表与输出', '#reports']]) {
      appendLink(target, name, href + hash, current => onBoard && current === hash);
    }
  }
  function markCurrent() {
    for (const branch of branches) {
      const active = branch.match(location.hash);
      branch.panel.classList.toggle('is-current', active);
      if (active && !branch.active) {
        branch.panel.open = true;
        branch.panel.closest('.preview-system').open = true;
      }
      branch.active = active;
    }
    for (const { link, match } of items) {
      if (match(location.hash)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange', markCurrent);
  markCurrent();

  nav.closest('body').addEventListener('click', event => {
    const button = event.target.closest('[data-ledger-example]');
    if (!button) return;
    const row = button.closest('tr');
    const headers = row?.closest('table')?.tHead?.rows[0]?.cells;
    if (!headers) return;
    const detail = document.createElement('dialog');
    const heading = document.createElement('h2');
    heading.textContent = '演示记录';
    const fields = document.createElement('dl');
    Array.from(row.cells).slice(0, -1).forEach((cell, index) => {
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = headers[index].textContent;
      value.textContent = cell.textContent;
      fields.append(term,value);
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '关闭';
    close.onclick = () => detail.close();
    detail.append(heading,fields,close);
    detail.addEventListener('close',()=>detail.remove(),{once:true});
    document.body.append(detail);
    detail.showModal();
  });

  if (activeGroup >= 0 || isOverview || riskGroup >= 0 || priorityGroup >= 0 || improvementGroup >= 0) {
    const context = document.createElement('div');
    const breadcrumb = document.createElement('p');
    const header = document.querySelector('body > header');
    const outputControls = document.querySelector('.cloud-library-bar');
    context.className = 'preview-context';
    if (improvementGroup >= 0) {
      breadcrumb.append(makeLink('吸取教训和持续改进', improvementHome).link, ' / ',makeLink(improvementPages[improvementGroup],`${improvementHome}#tab/${improvementGroup}`).link,' / 办理');
    } else if (priorityGroup >= 0) {
      breadcrumb.append(makeLink('重点风险管控', priorityHome).link, ' / ',makeLink(priorityPages[priorityGroup],`${priorityHome}#tab/${priorityGroup}`).link,' / 办理');
    } else if (riskGroup >= 0) {
      breadcrumb.append(makeLink('认识风险理解风险管理', riskHome).link, ' / ');
      const moduleTitle = document.createElement('span');
      const syncTitle = () => {
        const index = riskIndex(location.hash);
        moduleTitle.replaceChildren(makeLink(riskModules[index], riskSummary(index)).link, ' / 办理');
      };
      syncTitle();
      addEventListener('hashchange', syncTitle);
      breadcrumb.append(moduleTitle);
    } else if (activeGroup >= 0) {
      breadcrumb.append(makeLink('安全管理基础要素', home).link, ' / ');
      breadcrumb.append(makeLink(workspaces[activeGroup].title, workspaceUrl(activeGroup)).link, ' / ');
      const moduleTitle = document.createElement('span');
      const inLeadershipWork = activeGroup === 0 && new URLSearchParams(location.search).get('view') === 'work';
      const syncTitle = () => {
        const title = document.querySelector('#title').textContent;
        if(inLeadershipWork){
          const overview = makeLink(title, `${file}${location.hash}`).link;
          moduleTitle.replaceChildren(overview, ' / 办理');
        } else moduleTitle.textContent = title;
      };
      syncTitle();
      addEventListener('hashchange', syncTitle);
      breadcrumb.append(moduleTitle);
    } else {
      breadcrumb.append(makeLink('安全管理基础要素', home).link, ' / ');
      breadcrumb.append('报表与输出');
    }
    context.append(breadcrumb);
    if (outputControls) context.append(outputControls);
    header.before(context);
  }
})();
