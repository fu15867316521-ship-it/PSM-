(() => {
  const workspaces = [
    { title: '安全领导力', file: '安全领导力.html', modules: [
      '目标指标管理', '安全风险承诺与研判管理', '安全生产会议管理', '组织机构设置',
      '安全生产费用管理', '个人行动计划管理', '领导带班、值班管理', '安全文化管理'
    ], order: [0, 1, 3, 2, 4, 5, 6, 7] },
    { title: '安全生产责任制', file: '安全生产责任制.html', modules: ['安全生产责任制管理'], order: [0] },
    { title: '安全教育和培训', file: '安全教育和培训.html', modules: [
      '安全培训管理', '人员资质和档案管理', '履职能力验证管理', '班组安全活动管理'
    ], order: [0, 1, 2, 3] }
  ];
  const home = 'index.html';
  const file = decodeURIComponent(location.pathname.split('/').at(-1));
  const activeGroup = workspaces.findIndex(workspace => workspace.file === file);
  const isOverview = document.body.classList.contains('preview-overview');
  if (activeGroup >= 0) {
    document.body.classList.add('preview-business');
    const rail = document.createElement('aside');
    rail.className = 'preview-rail';
    rail.innerHTML = '<a class="preview-brand" href="index.html"><b>PSM</b><strong>安全管理基础要素<small>第一系统 · 业务工作台</small></strong></a><nav id="preview-nav" aria-label="第一系统导航"></nav>';
    document.body.prepend(rail);
  }
  const nav = document.querySelector('#preview-nav');
  if (!nav) return;

  const routeFor = (group, unit) => `${workspaces[group].file}#indicator/${unit}/object/0`;
  function makeLink(label, href, match) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return { link, match };
  }
  const items = [makeLink('首页看板', home, hash => activeGroup < 0 && !isOverview && !hash)];
  nav.append(items[0].link);
  workspaces.forEach((workspace, group) => {
    const details = document.createElement('details');
    const title = document.createElement('summary');
    const children = document.createElement('div');
    details.open = activeGroup === group || (activeGroup < 0 && group === 0);
    title.textContent = workspace.title;
    children.className = 'preview-nav-children';
    details.append(title, children);
    nav.append(details);
    workspace.order.forEach(unit => {
      const item = makeLink(workspace.modules[unit], routeFor(group, unit), hash => {
        const current = Number(hash.match(/^#indicator\/(\d+)/)?.[1] ?? 0);
        return activeGroup === group && current === unit;
      });
      children.append(item.link);
      items.push(item);
    });
  });
  for (const [label, route] of [['审批待办', 'queue'], ['报表与输出', 'reports']]) {
    const item = makeLink(label, `${home}#${route}`, hash => activeGroup < 0 && (isOverview ? route === 'reports' : hash.split('/')[0] === `#${route}`));
    items.push(item);
    nav.append(item.link);
  }
  function markCurrent() {
    for (const { link, match } of items) {
      if (match(location.hash)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange', markCurrent);
  markCurrent();

  if (activeGroup >= 0 || isOverview) {
    const context = document.createElement('div');
    const breadcrumb = document.createElement('p');
    const header = document.querySelector('body > header');
    const outputControls = document.querySelector('.cloud-library-bar');
    context.className = 'preview-context';
    breadcrumb.textContent = `PSM / 安全管理基础要素 / ${workspaces[activeGroup]?.title ?? '报表与输出'}`;
    context.append(breadcrumb);
    if (outputControls) context.append(outputControls);
    header.before(context);
  }
})();
