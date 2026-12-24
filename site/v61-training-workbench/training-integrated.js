window.TrainingIntegrated = (() => {
  const running = [['sessions','实施与归档'],['archive','一人一档'],['uploads','过程记录上传']];
  const integrated = new Set(['people','needs','matrix','plans', ...running.map(([route]) => route)]);
  const deskGroups = [
    ['总览', [['dashboard','工作台首页'],['alerts','预警中心']]],
    ['基础管理', [['org','组织架构'],['posts','岗位任职标准'],['courses','课程库']]],
    ['培训运行', [['activities','班组安全活动']]],
    ['特定人员', [['specials','三级／转岗教育'],['visitors','外来人员教育'],['certs','证书台账']]],
    ['评价与档案', [['assessments','履职能力评估'],['evidence','证据包']]],
    ['系统', [['clause','标准条款对照'],['settings','设置']]]
  ];
  const onDesk = document.body.classList.contains('training-desk-original');
  const deskRoleRoutes = {
    dept: ['dashboard','alerts','posts','courses','activities','specials','visitors','certs','assessments','clause'],
    team: ['dashboard','alerts','activities','clause']
  };
  const labels = ['课件','培训签到表','培训效果评价表'];

  function redirect(route) {
    if (onDesk === !integrated.has(route)) return false;
    location.replace((onDesk ? '../training.html' : 'training-desk/index.html') + location.search + location.hash);
    return true;
  }

  function connect(main, route) {
    if (onDesk) {
      const sidebar = document.querySelector('#sidebar');
      const role = DB.S.role;
      const groups = role === 'emp' ? [['我的', [['my','我的培训档案']]]] : deskGroups;
      sidebar.replaceChildren(...groups.flatMap(([label, entries]) => {
        const allowed = deskRoleRoutes[role];
        const visible = allowed ? entries.filter(([key]) => allowed.includes(key)) : entries;
        if (!visible.length) return [];
        const group = document.createElement('div');
        group.className = 'nav-group';
        const title = document.createElement('div');
        title.className = 'nav-title';
        title.textContent = label;
        group.append(title);
        for (const [key, name] of visible) {
          const link = document.createElement('a');
          link.className = 'nav-item' + (key === route ? ' active' : '');
          link.href = '#/' + key;
          link.textContent = name;
          if (key === route) link.setAttribute('aria-current','page');
          group.append(link);
        }
        return group;
      }));
      return;
    }
    const tools = document.querySelector('#training-tools');
    const group = running.some(([key]) => key === route) ? running : [];
    tools.replaceChildren(...group.map(([key, label]) => {
      const link = document.createElement('a');
      link.href = '#/' + key;
      link.className = 'btn sm ' + (key === route ? '' : 'ghost');
      link.textContent = label;
      if (key === route) link.setAttribute('aria-current','page');
      return link;
    }));
    tools.hidden = !group.length;
    const title = main.querySelector('.page-head h2');
    if (title && route === 'people') title.textContent = '人员资质和档案管理';
  }

  async function files(mode, operation) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('psm-training-process-files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('records', { keyPath: 'id', autoIncrement: true });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction('records', mode);
        const request = operation(transaction.objectStore('records'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error);
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  function uploads(main) {
    main.innerHTML = '<section class="card training-materials"><div class="card-head"><h1>过程记录上传</h1></div>'+
      '<div class="card-body"><p>可将课件、培训签到表、培训效果评价表归到同一条培训记录。文件保存在当前浏览器。</p>'+
      '<form class="form-grid"><label class="field"><span>培训名称</span><input class="input" name="title" required maxlength="150"></label>'+
      '<label class="field"><span>关联实施记录（选填）</span><select class="input" name="session"><option value="">请选择</option></select></label>'+
      labels.map((label, i) => '<label class="field"><span>'+label+'</span><input class="input" type="file" name="file'+i+'" multiple></label>').join('')+
      '<div class="field"><button class="btn" type="submit">保存过程记录</button></div></form>'+
      '<p class="training-upload-message" role="status"></p><h2>已保存的过程记录</h2><ul class="training-material-list"></ul></div></section>';
    const form = main.querySelector('form');
    const status = main.querySelector('[role=status]');
    const list = main.querySelector('ul');
    for (const entry of DB.all('sessions')) {
      const label = [entry.date, entry.title || entry.name || entry.id].filter(Boolean).join(' · ');
      form.elements.session.add(new Option(label, entry.id));
    }
    async function reload() {
      const records = await files('readonly', store => store.getAll());
      list.replaceChildren();
      if (!records.length) list.textContent = '暂无上传记录。';
      for (const record of records.reverse()) {
        const item = document.createElement('li');
        const heading = document.createElement('strong');
        heading.textContent = [record.title, record.sessionLabel].filter(Boolean).join(' · ');
        item.append(heading);
        for (const { label, file } of record.attachments) {
          const button = document.createElement('button');
          button.className = 'btn ghost sm';
          button.textContent = label + ' · 下载 ' + file.name;
          button.onclick = () => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(file);
            link.download = file.name;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
          };
          item.append(button);
        }
        list.append(item);
      }
    }
    form.onsubmit = async event => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      const attachments = labels.flatMap((label, i) => Array.from(form.elements['file'+i].files, file => ({ label, file })));
      if (!title || !attachments.length) { status.textContent = '请填写培训名称并选择至少一个文件。'; return; }
      const session = form.elements.session;
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        await files('readwrite', store => store.add({ title, session: session.value,
          sessionLabel: session.value ? session.selectedOptions[0].textContent : '', attachments }));
        form.reset();
        await reload();
        status.textContent = '过程记录已保存。';
      } catch {
        status.textContent = '无法保存过程记录，请检查浏览器存储空间后重试。';
      } finally {
        button.disabled = false;
      }
    };
    reload().catch(() => { status.textContent = '无法读取本机文件记录。'; });
  }

  return { connect, redirect, uploads };
})();
