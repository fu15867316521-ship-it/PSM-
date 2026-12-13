(() => {
  'use strict';
  const storageKey = 'psm-leadership-pilot-year';
  const thisYear = new Intl.DateTimeFormat('en', {year:'numeric', timeZone:'Asia/Shanghai'}).format(new Date());
  let year = sessionStorage.getItem(storageKey) || thisYear;
  let database;
  const names = {
    '0,0': ['1.1.2', '公司级年度安全生产目标', '填写年度目标、主要风险管控和上年度未实现目标，保存负责人签字件及访谈或答卷。'],
    '1,2': ['1.1.3', '目标责任书签订', '按部门、车间检查责任书，并为每项目标选择对应的安全生产职责。'],
    '0,4': ['1.1.3', '年度目标逐项考核', '逐项登记考核结果，保存访谈或答卷佐证。'],
    '2,0': ['1.1.4', '年度计划覆盖核验', '登记公司、部门及车间的计划，查看尚未覆盖的单位。'],
  };
  function openDb() {
    if (!database) database = new Promise((resolve, reject) => {
      const req = indexedDB.open('psm-leadership-pilot', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('years');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return database;
  }
  async function access(mode, key, update) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('years', mode);
      const store = tx.objectStore('years');
      const req = store.get(key);
      let record;
      req.onsuccess = () => {
        record = req.result || {};
        if (update) store.put(update(record), key);
      };
      tx.oncomplete = () => resolve(record);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }
  function el(tag, text, parent) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  }
  function field(parent, label, value, type = 'text') {
    const wrap = el('label', label, parent);
    const input = el(type === 'textarea' ? 'textarea' : 'input', '', wrap);
    if (type !== 'textarea') input.type = type;
    if (type === 'checkbox') input.checked = !!value;
    else if (type !== 'file') input.value = value || '';
    if (type === 'textarea') input.rows = 3;
    return input;
  }
  function evidence(parent, title, existing) {
    const input = field(parent, title, '', 'file');
    if (existing) {
      const button = el('button', '下载已保存材料 · ' + existing.name, parent);
      button.type = 'button';
      button.onclick = () => {
        const link = el('a');
        link.href = URL.createObjectURL(existing);
        link.download = existing.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      };
    }
    return () => input.files[0] || existing;
  }
  const lines = value => [...new Set(value.split(/\r?\n/).map(s => s.trim()).filter(Boolean))];
  const status = (parent, missing, complete) =>
    el('p', missing.length ? '待补充 · ' + missing.join('、') : complete, parent);
  function formTarget(parent, state) {
    const t = state.target || {};
    const goals = field(parent, '年度目标（每行一项，可写目标值）', (t.goals || []).join('\n'), 'textarea');
    const risks = field(parent, '公司主要风险管控（必填）', t.risks, 'textarea');
    const previous = field(parent, '上一年度未实现目标（必填，无则填写“无”）', t.previous, 'textarea');
    const signed = evidence(parent, '主要负责人签字件（必交）', t.signed);
    const confirmed = field(parent, '已人工核对该签字件', t.confirmed, 'checkbox');
    parent.querySelector('input[type=file]').addEventListener('change', () => { confirmed.checked = false; });
    const interview = evidence(parent, '访谈或答卷记录', t.interview);
    status(parent, [!t.goals?.length && '年度目标', !t.risks && '风险管控', !t.previous && '上年未实现目标', !t.signed && '签字件', !t.confirmed && '人工核对签字', !t.interview && '访谈或答卷'].filter(Boolean), '本节点材料齐全，签字已人工核对。');
    return () => ({target:{goals:lines(goals.value), risks:risks.value.trim(), previous:previous.value.trim(), signed:signed(), confirmed:!!signed() && confirmed.checked, interview:interview()}});
  }
  function formCoverage(parent, state, type) {
    const isPlan = type === 'plans';
    const roster = state.roster || [];
    const records = state[type] || {};
    const get = key => Object.hasOwn(records, key) ? records[key] : {};
    const rosterInput = field(parent, '应覆盖的部门和车间（每行一个，写全称）', roster.join('\n'), 'textarea');
    const dateName = isPlan ? 'planDue' : 'contractDue';
    const due = field(parent, '提交截止日期', state[dateName], 'date');
    const units = isPlan ? ['公司级', ...roster] : roster;
    const pending = units.filter(unit => !get(unit).file);
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Shanghai'}).format(new Date());
    el('p', roster.length ? `材料覆盖 ${units.length - pending.length}/${units.length}` : '请先填写并保存部门和车间名单，再提交各单位材料。', parent);
    if (pending.length) el('p', (state[dateName] && today > state[dateName] ? '已逾期，待提示单位及主管部门 · ' : '待提交 · ') + pending.join('、'), parent);
    const uploads = new Map(units.map(unit => [unit, evidence(parent, unit + (isPlan ? '年度计划' : '目标责任书'), get(unit).file)]));
    const extra = {};
    if (!isPlan) {
      const duties = field(parent, '安全生产职责清单（每行一项）', (state.duties || []).join('\n'), 'textarea');
      const assignments = new Map();
      for (const goal of state.target?.goals || []) {
        const wrap = el('label', goal + ' 对应职责', parent);
        const select = el('select', '', wrap);
        select.setAttribute('aria-label', goal + ' 对应职责');
        el('option', '请选择对应职责', select).value = '';
        for (const duty of state.duties || []) el('option', duty, select).value = duty;
        select.value = state.assignments?.[goal] || '';
        assignments.set(goal, select);
      }
      if (!assignments.size) el('p', '请先在「年度目标 → 制定」保存年度目标。', parent);
      const unlinked = [...assignments.keys()].filter(goal => !(state.duties || []).includes(state.assignments?.[goal]));
      if (unlinked.length) status(parent, unlinked, '');
      extra.read = () => {
        const updated = lines(duties.value);
        return {
          duties:updated,
          assignments:Object.fromEntries([...assignments].filter(([,el]) => updated.includes(el.value)).map(([g,el]) => [g,el.value])),
        };
      };
    }
    return record => {
      const updatedRoster = lines(rosterInput.value).filter(unit => unit !== '公司级');
      const allowed = new Set(isPlan ? ['公司级', ...updatedRoster] : updatedRoster);
      const files = {...record[type]};
      for (const [unit, read] of uploads) if (allowed.has(unit) && read()) files[unit] = {file:read()};
      return {roster:updatedRoster, [dateName]:due.value, [type]:files, ...extra.read?.()};
    };
  }
  function formReview(parent, state) {
    const goals = state.target?.goals || [];
    const results = new Map(goals.map(goal => [goal, field(parent, goal + ' · 考核结果（必填）', state.results?.[goal], 'textarea')]));
    const interview = evidence(parent, '访谈或答卷记录', state.reviewEvidence);
    if (!goals.length) el('p', '请先在「年度目标 → 制定」保存年度目标。', parent);
    else status(parent, [...goals.filter(goal => !state.results?.[goal]), !state.reviewEvidence && '访谈或答卷'].filter(Boolean), '全部年度目标均已填写考核结果，佐证已提交。');
    return () => ({results:Object.fromEntries([...results].map(([goal,input]) => [goal,input.value.trim()])), reviewEvidence:interview()});
  }
  async function mount(host, key, selectedYear, message) {
    const [clause, title, description] = names[key];
    host.replaceChildren();
    el('h3', clause + ' · ' + title, host);
    el('p', description, host);
    const input = field(host, '核验年度', selectedYear, 'number');
    input.min = 2000; input.max = 2100;
    input.onchange = () => {
      if (!input.checkValidity() || !input.value) { input.value = selectedYear; return; }
      year = input.value;
      sessionStorage.setItem(storageKey, year);
      mount(host, key, year);
      document.dispatchEvent(new Event('psm-leadership-updated'));
    };
    const box = el('div', '', host);
    const msg = el('p', message || '正在读取本机记录…', host);
    msg.setAttribute('role', 'status');
    try {
      const state = await access('readonly', selectedYear);
      if (!box.isConnected) return;
      const read = key === '0,0' ? formTarget(box, state) : key === '0,4' ? formReview(box,state)
        : formCoverage(box, state, key === '2,0' ? 'plans' : 'contracts');
      const save = el('button', '保存本节点核验记录', box);
      save.type = 'button';
      msg.textContent = message || '试点材料仅保存在当前浏览器。';
      save.onclick = async () => {
        save.disabled = true;
        msg.textContent = '正在保存…';
        try {
          await access('readwrite', selectedYear, existing => ({...existing, ...read(existing)}));
          await mount(host, key, selectedYear, '已保存并更新本节点的核验状态。');
          document.dispatchEvent(new Event('psm-leadership-updated'));
        } catch {
          msg.textContent = '本机保存失败，请检查浏览器存储空间后重试。';
        } finally { save.disabled = false; }
      };
    } catch { msg.textContent = '无法读取本机记录。请使用浏览器打开试点页面。'; }
  }
  document.addEventListener('click', event => {
    const key = event.target.closest('button[data-step]')?.dataset.step;
    const form = document.querySelector('#material-form');
    if (!key || !Object.hasOwn(names,key) || form?.dataset.group !== '0') return;
    const host = el('section');
    host.className = 'leadership-pilot';
    form.before(host);
    mount(host,key,year);
  });
  window.psmLeadershipLocal = {
    year: () => year,
    read: key => access('readonly', key),
    save: (key, update) => access('readwrite', key, update),
  };
  const requestedStep = new URLSearchParams(window.location.search).get('pilot-step');
  if (Object.hasOwn(names, requestedStep)) {
    document.querySelector(`button[data-step="${requestedStep}"]`)?.click();
  }
})();