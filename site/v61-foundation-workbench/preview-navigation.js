(() => {
  const workspaces = [
    { title: '安全领导力', file: '安全领导力.html' },
    { title: '安全生产责任制', file: '安全生产责任制.html' },
    { title: '安全教育和培训', file: '安全教育和培训.html' }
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

  const workspaceUrl = group => `${home}#tab/${group}`;
  function makeLink(label, href, match) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    return { link, match };
  }
  const items = [makeLink('首页看板', home, hash => activeGroup < 0 && !isOverview && !hash)];
  nav.append(items[0].link);
  workspaces.forEach((workspace, group) => {
    const item = makeLink(workspace.title, workspaceUrl(group), hash =>
      activeGroup === group || (activeGroup < 0 && !isOverview && hash === `#tab/${group}`));
    nav.append(item.link);
    items.push(item);
  });
  for (const [label, route] of [['审批待办', 'queue'], ['报表与输出', 'reports']]) {
    const item = makeLink(label, `${home}#${route}`, hash => activeGroup < 0 && (isOverview ? route === 'reports' : hash.split('/')[0] === `#${route}`));
    items.push(item);
    nav.append(item.link);
  }
  function markCurrent() {
    for (const { link, match } of items) {
      if (match(location.hash)) link.setAttribute('aria-current', activeGroup >= 0 ? 'location' : 'page');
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
    breadcrumb.append(makeLink('安全管理基础要素', home).link, ' / ');
    if (activeGroup >= 0) {
      breadcrumb.append(makeLink(workspaces[activeGroup].title, workspaceUrl(activeGroup)).link, ' / ');
      const moduleTitle = document.createElement('span');
      const syncTitle = () => { moduleTitle.textContent = document.querySelector('#title').textContent; };
      syncTitle();
      addEventListener('hashchange', syncTitle);
      breadcrumb.append(moduleTitle);
    } else {
      breadcrumb.append('报表与输出');
    }
    context.append(breadcrumb);
    if (outputControls) context.append(outputControls);
    header.before(context);
  }
})();

