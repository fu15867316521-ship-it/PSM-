(() => {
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
  const riskWork = (index, object = 0) => `${riskPages[Math.floor(index / 3)]}.html#indicator/${index % 3}/object/${object}`;
  const home = 'index.html';
  const file = decodeURIComponent(location.pathname.split('/').at(-1));
  const riskGroup = riskPages.indexOf(file.replace(/\.html$/, ''));
  const isRiskHome = file === riskHome;
  const isRisk = isRiskHome || riskGroup >= 0;
  const activeGroup = workspaces.findIndex(workspace => workspace.file === file);
  const isOverview = document.body.classList.contains('preview-overview');
  if (isRiskHome) window.psmRiskDisplay = { pages: riskPages, modules: riskModules, summary: riskSummary, work: riskWork };
  if (activeGroup >= 0 || riskGroup >= 0) {
    document.body.classList.add('preview-business');
    const rail = document.createElement('aside');
    rail.className = 'preview-rail';
    rail.innerHTML = riskGroup>=0
      ? '<a class="preview-brand" href="'+riskHome+'"><b>PSM</b><strong>认识风险理解风险管理<small>第二系统 · 业务工作台</small></strong></a><nav id="preview-nav" aria-label="第二系统导航"></nav>'
      : '<a class="preview-brand" href="index.html"><b>PSM</b><strong>安全管理基础要素</strong></a><nav id="preview-nav" aria-label="第一系统导航"></nav>';
    document.body.prepend(rail);
    if (riskGroup >= 0) {
      const skin = document.createElement('link');
      skin.rel = 'stylesheet';
      skin.href = 'preview.css';
      document.head.append(skin);
    }
  }
  const nav = document.querySelector('#preview-nav');
  if (!nav) return;

  const workspaceUrl = group => `${home}#tab/${group}`;
  function makeLink(label, href, match) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return { link, match };
  }
  const items = [makeLink(isRisk ? '安全管理基础要素' : '安全管理基础要素看板', home, hash => !isRisk && !isOverview && visibleGroup(hash) < 0 && !hash)];
  const submenus = [];
  function visibleGroup(hash) {
    if (activeGroup >= 0) return activeGroup;
    return isOverview ? -1 : Number(hash.match(/^#tab\/([0-2])$/)?.[1] ?? -1);
  }
  nav.append(items[0].link);
  if (!isRisk) workspaces.forEach((workspace, group) => {
    const item = makeLink(workspace.title, workspaceUrl(group), hash => activeGroup < 0 && visibleGroup(hash) === group);
    nav.append(item.link);
    items.push(item);
    const submenu = document.createElement('div');
    submenu.className = 'preview-nav-children';
    for (const [unit, label] of workspace.modules) {
      const entry = makeLink(label, `${workspace.file}#indicator/${unit}/object/0`, hash =>
        activeGroup === group && Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0) === unit);
      submenu.append(entry.link);
      items.push(entry);
    }
    nav.append(submenu);
    submenus.push(submenu);
  });
  function appendUtilities() {
   for (const [label, route] of [['审批待办', 'queue'], ['报表与输出', 'reports']]) {
    const item = makeLink(label, `${isRisk ? riskHome : home}#${route}`, hash => isRisk
      ? isRiskHome && hash === `#${route}` : activeGroup < 0 && (isOverview ? route === 'reports' : hash.split('/')[0] === `#${route}`));
    items.push(item);
    nav.append(item.link);
   }
  }
  if (!isRisk) appendUtilities();
  const riskIndex = hash => riskGroup >= 0 ? 3 * riskGroup + Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0)
    : Number(hash.match(/^#module\/([0-5])$/)?.[1] ?? -1);
  const riskBoard = makeLink(isRisk ? '认识风险管理风险' : '认识风险理解风险管理', riskHome, hash => isRiskHome && !hash);
  if (!isRisk) riskBoard.link.classList.add('preview-system-switch');
  nav.append(riskBoard.link);
  items.push(riskBoard);
  if (isRisk) {
    const menu = document.createElement('div');
    menu.className = 'preview-nav-children';
    riskModules.forEach((label, index) => {
      const item = makeLink(label, riskSummary(index), hash => riskIndex(hash) === index);
      menu.append(item.link);
      items.push(item);
    });
    nav.append(menu);
    appendUtilities();
  }
  function markCurrent() {
    const group = visibleGroup(location.hash);
    submenus.forEach((submenu, index) => { submenu.hidden = index !== group; });
    for (const { link, match } of items) {
      if (match(location.hash)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange', markCurrent);
  markCurrent();

  if (activeGroup >= 0 || isOverview || riskGroup >= 0) {
    const context = document.createElement('div');
    const breadcrumb = document.createElement('p');
    const header = document.querySelector('body > header');
    const outputControls = document.querySelector('.cloud-library-bar');
    context.className = 'preview-context';
    if (riskGroup >= 0) {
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

