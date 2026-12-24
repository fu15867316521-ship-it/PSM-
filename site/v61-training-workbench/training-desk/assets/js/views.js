/* =========================================================
   业务视图：看板、台账、矩阵、档案、评估、预警、设置
   ========================================================= */
(function (w) {
  'use strict';
  var V = {};
  var esc = UI.esc;

  /* ================= 通用计算 ================= */
  var EDU_RANK = { '初中及以下': 1, '高中': 2, '中专/技校': 2, '大专': 3, '本科': 4, '硕士及以上': 5 };
  var TITLE_RANK = { '无': 0, '员级': 1, '助理级': 2, '中级': 3, '副高级': 4, '正高级': 5 };

  function settings() { return DB.S.data.settings || SCHEMA.DEFAULT_SETTINGS; }
  function years() {
    var ys = {}, cy = new Date().getFullYear();
    DB.all('plans').forEach(function (p) { if (p.year) ys[p.year] = 1; });
    DB.all('assessments').forEach(function (p) { if (p.year) ys[p.year] = 1; });
    DB.all('needs').forEach(function (p) { if (p.year) ys[p.year] = 1; });
    ys[cy] = 1;
    return Object.keys(ys).map(Number).sort(function (a, b) { return b - a; });
  }
  function curYear() { return new Date().getFullYear(); }

  function hoursOf(pid, y) {
    var h = 0, ys = String(y);
    DB.all('sessions').forEach(function (s) {
      if ((s.attend || []).indexOf(pid) >= 0 && String(s.date || '').slice(0, 4) === ys) h += DB.num(s.hours);
    });
    DB.all('specials').forEach(function (sp) {
      if (sp.personId === pid && String(sp.startDate || '').slice(0, 4) === ys) {
        h += DB.num(sp.s1_hours) + DB.num(sp.s2_hours) + DB.num(sp.s3_hours);
      }
    });
    return h;
  }
  function personHoursMap(y) {
    var m = {};
    DB.all('people').forEach(function (p) { m[p.id] = 0; });
    DB.all('sessions').forEach(function (s) {
      if (String(s.date || '').slice(0, 4) !== String(y)) return;
      (s.attend || []).forEach(function (pid) { if (m[pid] === undefined) m[pid] = 0; m[pid] += DB.num(s.hours); });
    });
    DB.all('specials').forEach(function (sp) {
      if (String(sp.startDate || '').slice(0, 4) !== String(y)) return;
      var pid = sp.personId;
      if (!pid) return;
      if (m[pid] === undefined) m[pid] = 0;
      m[pid] += DB.num(sp.s1_hours) + DB.num(sp.s2_hours) + DB.num(sp.s3_hours);
    });
    return m;
  }
  function certState(c) {
    var d = DB.daysBetween(DB.today(), c.expire);
    if (!c.expire) return { txt: '无期限', cls: '' };
    if (d < 0) return { txt: '已过期', cls: 'red' };
    if (d <= (settings().rules.certWarnDays || 60)) return { txt: '临期' + d + '天', cls: 'amber' };
    return { txt: '有效', cls: 'green' };
  }
  function personCerts(pid) {
    return DB.all('certs').filter(function (c) { return c.personId === pid; });
  }
  function validCert(pid, kw) {
    return personCerts(pid).some(function (c) {
      if (DB.daysBetween(DB.today(), c.expire) < 0) return false;
      if (!kw) return true;
      return (c.type + c.name + (c.remark || '')).indexOf(kw) >= 0;
    });
  }

  /* 岗位任职标准硬校验 */
  function forceCheck(p) {
    var post = DB.post(p.postId);
    var items = [], severe = false;
    if (!post) return { items: ['未匹配岗位标准'], severe: true };
    if (post.std_edu && (EDU_RANK[p.edu] || 0) < (EDU_RANK[post.std_edu] || 0)) {
      items.push('学历低于标准（要求' + post.std_edu + '）');
    }
    var cat = post.category;
    var isChem = (p.major || '').indexOf('化工') >= 0 || (p.major || '').indexOf('化学') >= 0 || (p.major || '').indexOf('安全') >= 0;
    if (cat === '主要负责人' || cat === '分管安全负责人') {
      if (!(isChem && (EDU_RANK[p.edu] || 0) >= 3) && (TITLE_RANK[p.title] || 0) < 3) {
        items.push('不具备化工/化学/安全类大专以上学历或化工类中级职称'); severe = true;
      }
      if (!validCert(p.id, '主要负责人') && !validCert(p.id, '考核合格')) { items.push('未取得应急管理部门考核合格证'); severe = true; }
    }
    if (cat === '安全总监' || cat === '专职安全管理人员') {
      var hasMid = (TITLE_RANK[p.title] || 0) >= 3;
      var hasCse = validCert(p.id, '注册安全工程师');
      if (!hasMid && !hasCse) { items.push('无中级及以上化工职称或注册安全工程师资格'); severe = true; }
    }
    if ((cat === '特种作业' || cat === '特种设备')) {
      if (!personCerts(p.id).length) { items.push('特种作业/设备作业证缺失'); severe = true; }
      else if (!validCert(p.id)) { items.push('特种作业/设备作业证已过期'); severe = true; }
    }
    if (post.std_specialCert && !personCerts(p.id).length && cat !== '特种作业' && cat !== '特种设备') {
      items.push('岗位要求持证（' + post.std_specialCert + '），台账中无证书');
    }
    if ((cat === '操作岗位' || cat === '班组长') && (EDU_RANK[p.edu] || 0) < 2) {
      items.push('一线岗位未达高中及以上学历且无危化品培训合格记录'); severe = true;
    }
    return { items: items, severe: severe };
  }

  /* 履职能力评估计分 */
  function assessCalc(r) {
    var a = settings().assess;
    var std = a.stdFull - Math.min(a.stdFull, DB.num(r.stdFail) * a.deduct);
    std = Math.min(a.stdFull, std + Math.min(DB.num(r.stdBonus), a.bonusMax));
    var d = DB.num(r.dutyRef);
    var duty = d > 90 ? 30 : d > 75 ? 20 : d >= 60 ? 10 : (d > 0 ? 5 : 0);
    function f(x, full) {
      if (x === '' || x === undefined || x === null) return 0;
      var v = DB.num(x);
      return v > 90 ? full : v >= 80 ? full * 0.8 : v >= 70 ? full * 0.7 : full * 0.5;
    }
    var ev = f(r.e_self, a.evalSelf) + f(r.e_leader, a.evalLeader) + f(r.e_dept, a.evalDept) + f(r.e_peer, a.evalPeer);
    var total = Math.round((std + duty + ev) * 10) / 10;
    var level = total >= 90 ? '优秀' : total >= 80 ? '良好' : total >= 60 ? '合格' : '不胜任';
    return { std: Math.round(std * 10) / 10, duty: duty, ev: Math.round(ev * 10) / 10, total: total, level: level };
  }

  /* ================= 页面骨架 ================= */
  function page(title, sub, body, toolsHtml) {
    return '<div class="page"><div class="page-head"><div><h2>' + esc(title) + '</h2>' +
      (sub ? '<p class="muted">' + esc(sub) + '</p>' : '') + '</div>' +
      '<div class="page-tools">' + (toolsHtml || '') + '</div></div>' + body + '</div>';
  }
  function card(title, body, cls) {
    return '<section class="card ' + (cls || '') + '"><div class="card-head"><h3>' + esc(title) + '</h3></div><div class="card-body">' + body + '</div></section>';
  }
  function kpi(label, value, unit, hint, cls) {
    return '<div class="kpi ' + (cls || '') + '"><div class="kpi-label">' + esc(label) + '</div>' +
      '<div class="kpi-value">' + esc(value) + '<i>' + esc(unit || '') + '</i></div>' +
      (hint ? '<div class="kpi-hint">' + esc(hint) + '</div>' : '') + '</div>';
  }

  /* ================= 首页看板 ================= */
  V.dashboard = function (main) {
    var y = curYear();
    var people = DB.all('people').filter(function (p) { return p.status !== '离职'; });
    var onDuty = people.filter(function (p) { return p.status === '在岗'; });
    var hm = personHoursMap(y);

    var okCount = 0;
    people.forEach(function (p) { if (!forceCheck(p).items.length) okCount++; });
    var stdRate = people.length ? Math.round(okCount / people.length * 100) : 0;

    var plans = DB.all('plans').filter(function (p) { return Number(p.year) === y; });
    var doneIds = {};
    DB.all('sessions').forEach(function (s) { if (s.planId) doneIds[s.planId] = 1; });
    var donePlan = plans.filter(function (p) { return p.status === '已完成' || doneIds[p.id]; }).length;
    var planRate = plans.length ? Math.round(donePlan / plans.length * 100) : 0;

    var needHours = 0, reach = 0;
    onDuty.forEach(function (p) {
      var post = DB.post(p.postId);
      var need = post && post.std_annualHours ? DB.num(post.std_annualHours) : DB.num(settings().base.annualHours) || 20;
      needHours++;
      if ((hm[p.id] || 0) >= need) reach++;
    });
    var hourRate = needHours ? Math.round(reach / needHours * 100) : 0;

    var needCert = onDuty.filter(function (p) {
      var post = DB.post(p.postId);
      return post && (post.std_specialCert || post.category === '特种作业' || post.category === '特种设备');
    });
    var hasCert = needCert.filter(function (p) { return validCert(p.id); }).length;
    var certRate = needCert.length ? Math.round(hasCert / needCert.length * 100) : 100;

    var sp3 = DB.all('specials').filter(function (s) { return s.type === '三级教育'; });
    var sp3done = sp3.filter(function (s) { return s.status === '已完成'; }).length;
    var spRate = sp3.length ? Math.round(sp3done / sp3.length * 100) : 100;

    var teams = DB.teamList();
    var ym = DB.today().slice(0, 7);
    var actTeams = {};
    DB.all('activities').forEach(function (a) { if (String(a.date || '').slice(0, 7) === ym) actTeams[a.teamId] = (actTeams[a.teamId] || 0) + 1; });
    var actDone = teams.filter(function (t) { return (actTeams[t.id] || 0) >= (settings().rules.activityPerMonth || 2); }).length;
    var actRate = teams.length ? Math.round(actDone / teams.length * 100) : 0;

    var asm = DB.all('assessments').filter(function (a) { return Number(a.year) === y; });
    var asmP = {};
    asm.forEach(function (a) { asmP[a.personId] = 1; });
    var asmRate = onDuty.length ? Math.round(Object.keys(asmP).length / onDuty.length * 100) : 0;

    var kpis = '<div class="kpi-grid">' +
      kpi('在册人数', onDuty.length, '人', '含在岗，不含离职') +
      kpi('岗位达标率', stdRate, '%', (people.length - okCount) + ' 人存在缺项') +
      kpi('年度计划完成率', planRate, '%', donePlan + ' / ' + plans.length + ' 项') +
      kpi('年度学时达标率', hourRate, '%', reach + ' / ' + needHours + ' 人') +
      kpi('特种作业持证率', certRate, '%', hasCert + ' / ' + needCert.length + ' 人') +
      kpi('三级教育闭环率', spRate, '%', sp3done + ' / ' + sp3.length + ' 人') +
      kpi('本月班组活动完成', actRate, '%', actDone + ' / ' + teams.length + ' 个班组') +
      kpi('履职评估覆盖率', asmRate, '%', Object.keys(asmP).length + ' 人已评') +
      '</div>';

    /* 月度学时趋势 */
    var months = {};
    for (var m = 1; m <= 12; m++) months[m] = 0;
    DB.all('sessions').forEach(function (s) {
      if (String(s.date || '').slice(0, 4) !== String(y)) return;
      var mm = Number(String(s.date).slice(5, 7));
      if (mm) months[mm] += DB.num(s.hours) * (s.attend || []).length;
    });
    var trend = [];
    for (var i2 = 1; i2 <= 12; i2++) trend.push({ label: i2 + '月', value: months[i2] });

    /* 部门完成率 */
    var deptRows = {};
    DB.all('people').filter(function (p) { return p.status === '在岗'; }).forEach(function (p) {
      var d = p.deptId || '未分配';
      deptRows[d] = deptRows[d] || { total: 0, ok: 0 };
      deptRows[d].total++;
      if (!forceCheck(p).items.length) deptRows[d].ok++;
    });
    var deptBars = Object.keys(deptRows).map(function (d) {
      return { label: DB.deptName(d) || d, value: Math.round(deptRows[d].ok / deptRows[d].total * 100) };
    }).sort(function (a, b) { return b.value - a.value; }).slice(0, 8);

    /* 未达标名单 */
    var bad = people.filter(function (p) { return forceCheck(p).items.length; }).slice(0, 8);
    var badRows = bad.map(function (p) {
      return '<tr><td>' + esc(p.name) + '</td><td>' + esc(DB.deptName(p.deptId)) + '</td><td>' + esc(DB.postName(p.postId)) + '</td><td>' + esc(forceCheck(p).items.join('；')) + '</td></tr>';
    }).join('') || '<tr><td colspan="4" class="empty">全部达标</td></tr>';

    var alerts = buildAlerts();
    var alertHtml = alerts.length ? '<ul class="alert-list">' + alerts.slice(0, 10).map(function (a) {
      return '<li class="' + a.cls + '"><span class="dot"></span><b>' + esc(a.title) + '</b><span class="muted">' + esc(a.desc) + '</span></li>';
    }).join('') + '</ul>' : '<div class="empty">当前无预警</div>';

    var body = kpis +
      '<div class="grid-2">' +
      card('预警提醒（' + alerts.length + '）', alertHtml) +
      card('月度培训学时趋势（' + y + '年）', UI.lineChart(trend)) +
      '</div>' +
      '<div class="grid-2">' +
      card('部门岗位达标率', deptBars.length ? UI.barChart(deptBars, { unit: '%' }) : '<div class="empty">暂无数据</div>') +
      card('未达标人员（前 8）', '<table class="tbl mini"><thead><tr><th>姓名</th><th>部门</th><th>岗位</th><th>缺项</th></tr></thead><tbody>' + badRows + '</tbody></table>') +
      '</div>';

    main.innerHTML = page('安全教育培训工作台', 'GB 45673—2025 第 5.4 条 · 安全教育、培训和能力建设', body,
      '<button class="btn ghost sm" id="btnRefresh">刷新计算</button>');
    main.querySelector('#btnRefresh').onclick = function () { V.dashboard(main); UI.toast('已重新计算'); };
  };

  /* ================= 预警 ================= */
  function buildAlerts() {
    var out = [], y = curYear(), rules = settings().rules;
    DB.all('certs').forEach(function (c) {
      var st = certState(c);
      if (st.cls === 'red' || st.cls === 'amber') {
        out.push({ cls: st.cls === 'red' ? 'red' : 'amber', title: '证书' + st.txt, desc: DB.personShort(c.personId) + ' · ' + (c.name || c.type) + ' · 有效期至 ' + (c.expire || '') });
      }
    });
    var curM = new Date().getMonth() + 1;
    DB.all('plans').forEach(function (p) {
      if (Number(p.year) !== y) return;
      if (p.status === '已完成' || p.status === '取消') return;
      if (Number(p.month) && Number(p.month) < curM) out.push({ cls: 'amber', title: '计划逾期', desc: (p.code || '') + ' ' + p.name + '（计划 ' + p.month + ' 月）' });
    });
    DB.all('specials').forEach(function (s) {
      if (s.status === '已完成') return;
      out.push({ cls: 'red', title: s.status === '禁止上岗' ? '禁止上岗未解除' : '三级/转岗教育未闭环', desc: DB.personShort(s.personId) + ' · ' + s.type });
    });
    DB.all('people').forEach(function (p) {
      if (p.status !== '离岗' || !p.leaveDate) return;
      var d = DB.daysBetween(p.leaveDate, DB.today());
      if (d >= (rules.absenceDays || 180)) {
        var has = DB.all('specials').some(function (s) {
          return s.personId === p.id && (s.type === '脱岗复岗' || s.type === '转岗教育') && s.status === '已完成';
        });
        if (!has) out.push({ cls: 'red', title: '脱岗超半年未复岗培训', desc: p.name + ' · 离岗 ' + d + ' 天' });
      }
    });
    var ym = DB.today().slice(0, 7);
    DB.teamList().forEach(function (t) {
      var cnt = DB.all('activities').filter(function (a) { return a.teamId === t.id && String(a.date || '').slice(0, 7) === ym; }).length;
      if (cnt < (rules.activityPerMonth || 2)) out.push({ cls: 'amber', title: '本月班组活动未达标', desc: t.name + '：已开展 ' + cnt + ' 次' });
    });
    return out;
  }

  V.alerts = function (main) {
    var list = buildAlerts();
    var body = list.length ? '<table class="tbl"><thead><tr><th style="width:60px">级别</th><th>事项</th><th>详情</th></tr></thead><tbody>' +
      list.map(function (a) {
        return '<tr><td>' + (a.cls === 'red' ? UI.tag('红色', 'red') : UI.tag('黄色', 'amber')) + '</td><td>' + esc(a.title) + '</td><td>' + esc(a.desc) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">当前无预警</div>';
    main.innerHTML = page('预警中心', '自动巡检：证书到期、计划逾期、教育未闭环、复岗未培训、班组活动缺项', body,
      '<button class="btn ghost sm" id="btnExp">导出清单</button>');
    main.querySelector('#btnExp').onclick = function () {
      UI.exportCSV('预警清单_' + DB.today(), [{ k: 'title', label: '事项' }, { k: 'desc', label: '详情' }], list);
    };
  };

  /* ================= 通用台账 ================= */
  var LABELS = {
    postCat: '岗位类别', closedFlag: '归档状态', daysLeft: '证书状态', stdScore: '任职标准',
    dutyScore: '责任制', evalScore: '综合评价', total: '总分', level: '等级'
  };

  V.list = function (main, collKey, opt) {
    opt = opt || {};
    var def = SCHEMA.COLLS[collKey];
    var rows = DB.all(collKey);
    // 部门级账号只看本部门数据
    if (DB.S.role === 'dept' && DB.S.deptId) {
      var myDept = DB.S.deptId;
      var deptSet = {};
      deptSet[myDept] = 1;
      DB.childDepts(myDept).forEach(function (c) { deptSet[c.d.id] = 1; });
      if (collKey === 'people') rows = rows.filter(function (r) { return deptSet[r.deptId]; });
      if (collKey === 'activities') rows = rows.filter(function (r) { return deptSet[r.teamId]; });
      if (collKey === 'plans') rows = rows.filter(function (r) { return !r.deptId || deptSet[r.deptId]; });
    }
    // 数据补全（关联名称、计算列）
    rows = rows.map(function (r) {
      var o = Object.assign({}, r);
      o._deptName = DB.deptName(r.deptId);
      o._postName = DB.postName(r.postId);
      o._personName = DB.personShort(r.personId);
      o._teamName = DB.deptName(r.teamId);
      o.postName = o._postName;
      o.postCat = (DB.post(r.postId) || {}).category || '';
      if (collKey === 'sessions') {
        var ms = ['m_sign', 'm_paper', 'm_score', 'm_eval', 'm_photo'];
        var lack = ms.filter(function (k) { return !r[k]; }).length;
        o.closedFlag = lack ? '未闭环（缺' + lack + '项）' : '已闭环';
      }
      if (collKey === 'certs') o.daysLeft = certState(r).txt;
      if (collKey === 'assessments') {
        var c = assessCalc(r);
        o.stdScore = c.std; o.dutyScore = c.duty; o.evalScore = c.ev; o.total = c.total; o.level = c.level;
      }
      if (collKey === 'plans') o.planStatusShow = r.status;
      return o;
    });

    if (!rows.length && document.body.classList.contains('training-integrated')) {
      var exampleYear = new Date().getFullYear();
      var examples = {
        people: [
          { code:'DEMO-001', name:'演示：李师傅', deptId:'D4', _deptName:'合成车间', _postName:'装置操作员', postCat:'操作岗位', edu:'大专', title:'技能等级三级', status:'在岗' },
          { code:'DEMO-002', name:'演示：周安全', deptId:'D2', _deptName:'安全环保部', _postName:'安全管理人员', postCat:'管理岗位', edu:'本科', title:'注册安全工程师', status:'在岗' }
        ],
        plans: [
          { code:'DEMO-JH-01', name:'演示：合成装置岗位复训', year:exampleYear, category:'在岗再培训', hours:8, month:6, _deptName:'合成车间', trainer:'李讲师', planStatusShow:'待审批' },
          { code:'DEMO-JH-02', name:'演示：储运车间应急培训', year:exampleYear, category:'专项培训', hours:4, month:7, _deptName:'储运车间', trainer:'周讲师', planStatusShow:'已批准' }
        ],
        sessions: [
          { date:exampleYear+'-06-16', title:'演示：合成装置岗位复训', _planName:'DEMO-JH-01', trainer:'李讲师', hours:8, closedFlag:'已闭环' },
          { date:exampleYear+'-07-04', title:'演示：储运车间应急培训', _planName:'DEMO-JH-02', trainer:'周讲师', hours:4, closedFlag:'未闭环（缺1项）' }
        ]
      };
      var additional = [
        ['王工','D4','合成车间','工艺技术员','工艺异常识别与报告',4],
        ['陈师傅','D8','储运车间','罐区操作员','罐区泄漏应急演练',4],
        ['赵工','D2','安全环保部','安全管理人员','隐患排查与闭环复核',6],
        ['钱师傅','D4','合成车间','装置检修人员','检维修作业安全交底',4],
        ['孙师傅','D8','储运车间','班组长','岗位交接与现场巡检',3],
        ['郑工','D2','安全环保部','培训管理员','年度培训效果评价',3]
      ];
      additional.forEach(function (entry, i) {
        var no=String(i+3).padStart(2,'0'), code='DEMO-JH-'+no;
        examples.people.push({ code:'DEMO-0'+no, name:'演示：'+entry[0], deptId:entry[1], _deptName:entry[2],
          _postName:entry[3], postCat:entry[1]==='D2'?'管理岗位':'技术及操作岗位', edu:i%2?'大专':'本科', title:'—', status:'在岗' });
        examples.plans.push({ code:code, name:'演示：'+entry[4], year:exampleYear, category:'专项培训', hours:entry[5],
          month:3+i, _deptName:entry[2], trainer:'示例讲师', planStatusShow:i%3?'已批准':'待审批' });
        examples.sessions.push({ date:exampleYear+'-0'+(3+i)+'-16', title:'演示：'+entry[4], _planName:code,
          trainer:'示例讲师', hours:entry[5], closedFlag:i%2?'已闭环':'未闭环（缺1项）' });
      });
      rows = (examples[collKey] || []).map(function (record, index) {
        return Object.assign({ id:'demo-ledger-'+index, ledgerExample:true },record);
      });
    }

    var cols = def.listCols.map(function (k) {
      var f = def.fields.filter(function (x) { return x.k === k; })[0];
      var label = f ? f.label : (LABELS[k] || k), w = f ? f.w : 0;
      if (k === 'deptId') return { k: k, label: label, w: w, fmt: function (r) { return r._deptName; } };
      if (k === 'teamId') return { k: k, label: label, w: w, fmt: function (r) { return r._teamName; } };
      if (k === 'postId') return { k: k, label: label, w: w, fmt: function (r) { return r._postName; } };
      if (k === 'personId') return { k: k, label: label, w: w, fmt: function (r) { return r._personName; } };
      if (k === 'planId') {
        return {
          k: k, label: label, w: w, fmt: function (r) {
            var p = DB.byId('plans', r.planId); return r._planName || (p ? (p.code || p.name) : '');
          }
        };
      }
      if (k === 'closedFlag') return { k: k, label: '归档状态', w: 110, raw: true, fmt: function (r) { return r.closedFlag.indexOf('已') === 0 ? UI.tag(r.closedFlag, 'green') : UI.tag(r.closedFlag, 'amber'); } };
      if (k === 'level') return { k: k, label: '等级', w: 80, raw: true, fmt: function (r) { return UI.tag(r.level, r.level === '不胜任' ? 'red' : r.level === '合格' ? 'amber' : 'green'); } };
      if (k === 'daysLeft') return { k: k, label: '状态', w: 90, fmt: function (r) { return r.daysLeft; } };
      if (k === 'score' && collKey === 'activities') return { k: k, label: label, w: 100, fmt: function (r) { return r.score ? r.score + ' 分' : '未抽查'; } };
      return { k: k, label: label, w: w };
    });

    var container = document.createElement('div');
    var body = '<div id="tblHost"></div>';
    var extraTools = '';
    if (collKey === 'plans') extraTools = '<button class="btn ghost sm" id="btnPrintPlans">打印年度计划表</button>';
    if (collKey === 'assessments') extraTools = '<button class="btn ghost sm" id="btnBatchAssess">批量发起年度评估</button>';
    if (collKey === 'certs') extraTools = '<button class="btn ghost sm" id="btnCertBackup">证书到期分析</button>';
    main.innerHTML = page(def.title, opt.sub || '', body, extraTools);
    main.querySelector('#tblHost').appendChild(container);

    var tOpt = {
      key: collKey,
      container: container,
      rows: rows,
      cols: cols,
      search: def.search,
      filters: (def.filters || []).map(function (f) {
        if (f[0] === 'deptId' || f[0] === 'teamId') return [f[0], f[1], null, function (v) { return DB.deptName(v) || v; }];
        return f;
      }),
      exportName: def.title + '_' + DB.today(),
      pageSize: 50,
      onAdd: function () { UI.openForm(collKey, null, function () { V.list(main, collKey, opt); }); },
      onRow: function (r) { if (!r.ledgerExample) V.detail(collKey, r.id, function () { V.list(main, collKey, opt); }); },
      rowActions: function (r) { return r.ledgerExample?'<button type="button" class="btn ghost xs" data-ledger-example>查看示例</button>':'<button class="btn ghost xs" data-edit="' + esc(r.id) + '">编辑</button>'; }
    };
    UI.renderTable(tOpt);
    container.addEventListener('click', function (e) {
      var b = e.target.closest('[data-edit]');
      if (!b) return;
      var rec = DB.byId(collKey, b.getAttribute('data-edit'));
      UI.openForm(collKey, rec, function () { V.list(main, collKey, opt); });
    });

    var bp = main.querySelector('#btnPrintPlans');
    if (bp) bp.onclick = function () { printPlanSheet(); };
    var ba = main.querySelector('#btnBatchAssess');
    if (ba) ba.onclick = function () { batchAssess(main); };
    var bc = main.querySelector('#btnCertBackup');
    if (bc) bc.onclick = function () { certAnalysis(); };
  };

  /* ================= 详情 ================= */
  V.detail = function (collKey, id, onChanged) {
    var def = SCHEMA.COLLS[collKey];
    var r = DB.byId(collKey, id);
    if (!r) return;
    var rowsHtml = def.fields.filter(function (f) { return f.w !== 0; }).map(function (f) {
      var v = r[f.k];
      if (f.type === 'dept') v = DB.deptPath(v) || DB.deptName(v);
      else if (f.type === 'post') v = DB.postName(v);
      else if (f.type === 'person') v = DB.personName(v);
      else if (f.type === 'people' || f.type === 'posts') v = (v || []).map(function (x) { return f.type === 'posts' ? DB.postName(x) : DB.personShort(x); }).join('、');
      else if (f.type === 'checkbox') v = v ? '✓ 已具备' : '✗ 缺失';
      else if (f.type === 'plan') { var pl = DB.byId('plans', v); v = pl ? pl.name : v; }
      return '<div class="kv-row"><span>' + esc(f.label) + '</span><b>' + (v === '' || v === undefined ? '—' : esc(v)) + '</b></div>';
    }).join('');
    var extra = '';
    if (collKey === 'sessions') extra = sessionExtra(r);
    if (collKey === 'assessments') extra = assessExtra(r);
    if (collKey === 'specials') extra = specialExtra(r);
    if (collKey === 'visitors') extra = '<div class="mt8"><button class="btn sm" id="btnNotice">打印《外来人员安全告知书》</button></div>';
    if (collKey === 'plans') extra = planExtra(r);

    UI.openModal({
      title: def.single + '详情',
      size: 'lg',
      body: '<div class="kv-grid">' + rowsHtml + '</div>' + extra,
      footer: '<button class="btn ghost" data-close>关闭</button>' +
        '<button class="btn ghost" id="btnDel">删除</button>' +
        '<button class="btn" id="btnEdit">编辑</button>',
      onMount: function (box) {
        box.querySelector('#btnEdit').onclick = function () {
          UI.openForm(collKey, r, function () { UI.closeModal(); if (onChanged) onChanged(); });
        };
        box.querySelector('#btnDel').onclick = function () {
          UI.confirm('确认删除该记录？删除后不可恢复。', function () {
            DB.remove(collKey, id); UI.closeModal(); UI.toast('已删除'); if (onChanged) onChanged();
          }, '删除');
        };
        var bn = box.querySelector('#btnNotice');
        if (bn) bn.onclick = function () { printVisitorNotice(r); };
        if (collKey === 'sessions') bindSessionExtra(box, r, onChanged);
        if (collKey === 'assessments') bindAssessExtra(box, r, onChanged);
        if (collKey === 'plans') bindPlan(box, r, onChanged);
      }
    });
  };

  function sessionExtra(r) {
    var att = (r.attend || []).map(function (pid) { return DB.person(pid); }).filter(Boolean);
    var rows = att.map(function (p, i) {
      var sc = (r.scores || {})[p.id];
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.code || '') + '</td><td>' + esc(DB.deptName(p.deptId)) + '</td>' +
        '<td><input class="input xs score-in" data-pid="' + esc(p.id) + '" type="number" value="' + (sc === undefined ? '' : sc) + '"></td>' +
        '<td>' + (sc !== undefined && sc !== '' ? (Number(sc) >= Number(r.passLine || 80) ? UI.tag('合格', 'green') : UI.tag('不合格', 'red')) : '—') + '</td></tr>';
    }).join('');
    return '<h4 class="blk">参训与成绩（' + att.length + ' 人）</h4>' +
      '<table class="tbl mini"><thead><tr><th>#</th><th>姓名</th><th>工号</th><th>部门</th><th style="width:90px">成绩</th><th>判定</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="empty">未登记参训人员</td></tr>') + '</tbody></table>' +
      '<div class="row-gap"><button class="btn sm" id="btnSaveScores">保存成绩</button>' +
      '<button class="btn ghost sm" id="btnPrintSign">打印签到表</button>' +
      '<button class="btn ghost sm" id="btnQR">签到二维码</button></div>';
  }
  function bindSessionExtra(box, r, onChanged) {
    var bs = box.querySelector('#btnSaveScores');
    if (bs) bs.onclick = function () {
      var scores = {};
      UI.$$('.score-in', box).forEach(function (i) {
        if (i.value !== '') scores[i.getAttribute('data-pid')] = Number(i.value);
      });
      r.scores = scores;
      r.m_score = Object.keys(scores).length > 0;
      DB.upsert('sessions', r);
      UI.toast('成绩已保存');
      if (onChanged) onChanged();
    };
    var bp = box.querySelector('#btnPrintSign');
    if (bp) bp.onclick = function () { printSignSheet(r); };
    var bq = box.querySelector('#btnQR');
    if (bq) bq.onclick = function () {
      var url = location.origin + location.pathname + '#/sign/' + r.id;
      UI.openModal({
        title: '现场扫码签到', size: 'sm',
        body: '<div class="qr-wrap">' + UI.qr(url) + '</div><p class="muted center">' + esc(url) + '</p>' +
          '<p class="muted center">参训人员用手机扫码 → 输入工号 → 完成签到</p>'
      });
    };
  }

  function planExtra(r) {
    var aps = r.approvals || [];
    var steps = [['编制', '安全部'], ['审核', '分管负责人'], ['批准', '主要负责人']];
    var rows = steps.map(function (s) {
      var got = aps.filter(function (a) { return a.role === s[0]; })[0];
      return '<tr><td>' + s[0] + '（' + s[1] + '）</td><td>' + (got ? esc(got.name) + ' <i class="e-sign">' + esc(got.name) + '</i>' : '待签') + '</td><td>' + (got ? esc(got.time) : '') + '</td>' +
        '<td>' + (got ? UI.tag('已签', 'green') : '<button class="btn xs" data-sign="' + s[0] + '">电子签</button>') + '</td></tr>';
    }).join('');
    var chg = (r.changes || []).map(function (c) {
      return '<li>' + esc(c.time) + '　' + esc(c.type) + '　' + esc(c.reason) + '</li>';
    }).join('');
    return '<h4 class="blk">审批留痕（电子签）</h4>' +
      '<table class="tbl mini"><thead><tr><th>环节</th><th>签署人</th><th>签署时间</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h4 class="blk">计划变更留痕</h4>' +
      (chg ? '<ul class="chg-list">' + chg + '</ul>' : '<p class="muted">暂无变更</p>') +
      '<div class="row-gap"><button class="btn sm" id="btnGenSession">生成实施记录</button><button class="btn ghost sm" id="btnChange">登记计划变更</button></div>';
  }
  function bindPlan(box, r, onChanged) {
    UI.$$('[data-sign]', box).forEach(function (b) {
      b.onclick = function () {
        var role = b.getAttribute('data-sign');
        UI.openModal({
          title: role + '签署', size: 'sm',
          body: '<div class="field"><label>签署人姓名</label><input class="input" id="sgName" placeholder="输入姓名作为电子签"></div>' +
            '<p class="muted mt8">签署后记录姓名与时间，不可撤销（如需更正请重新签署）。</p>',
          footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="sgOk">确认签署</button>',
          onMount: function (b2) {
            b2.querySelector('#sgOk').onclick = function () {
              var n = b2.querySelector('#sgName').value.trim();
              if (!n) { UI.toast('请填写姓名', 'err'); return; }
              r.approvals = (r.approvals || []).filter(function (a) { return a.role !== role; });
              r.approvals.push({ role: role, name: n, time: DB.now() });
              DB.upsert('plans', r);
              UI.closeModal(); UI.toast('已签署'); if (onChanged) onChanged();
              V.detail('plans', r.id, onChanged);
            };
          }
        });
      };
    });
    var bg = box.querySelector('#btnGenSession');
    if (bg) bg.onclick = function () {
      var att = [];
      if (r.objType === '全员') att = DB.all('people').filter(function (p) { return p.status === '在岗'; }).map(function (p) { return p.id; });
      else if (r.objType === '按岗位') {
        var pids = r.postIds || [];
        att = DB.all('people').filter(function (p) { return p.status === '在岗' && pids.indexOf(p.postId) >= 0; }).map(function (p) { return p.id; });
      } else att = r.personIds || [];
      var s = DB.upsert('sessions', {
        planId: r.id, title: r.name, date: DB.today(), place: '', trainer: r.trainer || '',
        attend: att, hours: r.hours || '', passLine: 80, scores: {}
      });
      r.status = '进行中';
      DB.upsert('plans', r);
      UI.closeModal(); UI.toast('已生成实施记录（参训 ' + att.length + ' 人）');
      if (onChanged) onChanged();
      V.detail('sessions', s.id, onChanged);
    };
    var bc = box.querySelector('#btnChange');
    if (bc) bc.onclick = function () {
      UI.openModal({
        title: '登记计划变更', size: 'sm',
        body: '<div class="form-grid"><div class="field full"><label>变更类型</label><select class="input" id="chType">' +
          ['延期', '取消', '新增', '内容调整'].map(function (t) { return '<option>' + t + '</option>'; }).join('') +
          '</select></div><div class="field full"><label>变更原因</label><textarea class="input" id="chReason" rows="3"></textarea></div></div>',
        footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="chOk">保存</button>',
        onMount: function (b2) {
          b2.querySelector('#chOk').onclick = function () {
            var t = b2.querySelector('#chType').value, reason = b2.querySelector('#chReason').value.trim();
            if (!reason) { UI.toast('请填写原因', 'err'); return; }
            r.changes = r.changes || [];
            r.changes.push({ type: t, reason: reason, time: DB.now() });
            if (t === '延期') r.status = '延期';
            if (t === '取消') r.status = '取消';
            DB.upsert('plans', r);
            UI.closeModal(); UI.toast('已记录'); if (onChanged) onChanged();
            V.detail('plans', r.id, onChanged);
          };
        }
      });
    };
  }

  function assessExtra(r) {
    var c = assessCalc(r);
    var p = DB.person(r.personId) || {};
    var post = DB.post(p.postId);
    return '<h4 class="blk">计分结果</h4>' +
      '<table class="tbl mini"><thead><tr><th>维度</th><th>满分</th><th>得分</th><th>说明</th></tr></thead><tbody>' +
      '<tr><td>岗位任职标准</td><td>40</td><td><b>' + c.std + '</b></td><td>不符合 ' + DB.num(r.stdFail) + ' 项（每项扣 ' + settings().assess.deduct + '），加分 ' + DB.num(r.stdBonus) + '</td></tr>' +
      '<tr><td>安全生产责任制履职</td><td>30</td><td><b>' + c.duty + '</b></td><td>考核得分 ' + (r.dutyRef || '—') + '</td></tr>' +
      '<tr><td>综合评价</td><td>30</td><td><b>' + c.ev + '</b></td><td>自我 ' + (r.e_self || '—') + '｜直属领导 ' + (r.e_leader || '—') + '｜部门 ' + (r.e_dept || '—') + '｜协作 ' + (r.e_peer || '—') + '</td></tr>' +
      '<tr><td><b>合计</b></td><td>100</td><td><b>' + c.total + '</b></td><td>等级：' + UI.tag(c.level, c.level === '不胜任' ? 'red' : 'green') + '</td></tr>' +
      '</tbody></table>' +
      '<div class="row-gap"><button class="btn sm" id="btnPrintAssess">打印签字版评估表</button>' +
      (post ? '<span class="muted">岗位标准：' + esc(post.name) + '｜学历 ' + esc(post.std_edu || '—') + '｜职称 ' + esc(post.std_title || '—') + '</span>' : '') + '</div>';
  }
  function bindAssessExtra(box, r, onChanged) {
    var b = box.querySelector('#btnPrintAssess');
    if (b) b.onclick = function () { printAssessForm(r); };
  }
  function specialExtra(r) {
    var steps = [
      ['厂级', r.s1_date, r.s1_hours, r.s1_by, r.s1_score],
      ['车间级', r.s2_date, r.s2_hours, r.s2_by, r.s2_score],
      ['班组级', r.s3_date, r.s3_hours, r.s3_by, r.s3_score]
    ];
    var rows = steps.map(function (s, i) {
      var ok = s[1] && s[4] !== '' && s[4] !== undefined;
      return '<tr><td>' + (i + 1) + '</td><td>' + s[0] + '</td><td>' + esc(s[1] || '') + '</td><td>' + esc(s[2] || '') + '</td><td>' + esc(s[3] || '') + '</td><td>' + esc(s[4] === undefined ? '' : s[4]) + '</td><td>' + (ok ? UI.tag('完成', 'green') : UI.tag('未完成', 'amber')) + '</td></tr>';
    }).join('');
    var totalH = DB.num(r.s1_hours) + DB.num(r.s2_hours) + DB.num(r.s3_hours);
    return '<h4 class="blk">分级教育完成情况（合计 ' + totalH + ' 学时）</h4>' +
      '<table class="tbl mini"><thead><tr><th>#</th><th>级别</th><th>日期</th><th>学时</th><th>教育人</th><th>成绩</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="kv-grid mt8"><div class="kv-row"><span>师带徒·师傅</span><b>' + esc(r.mentor || '—') + '</b></div>' +
      '<div class="kv-row"><span>师带徒评价</span><b>' + esc(r.mentorEval || '—') + '</b></div>' +
      '<div class="kv-row"><span>上岗审批</span><b>' + esc(r.onboardBy || '—') + ' ' + esc(r.onboardTime || '') + '</b></div></div>' +
      (r.status === '禁止上岗' ? '<div class="warn-box">该人员三级教育未闭环，系统标记「禁止上岗」，须完成全部级别教育并审批后方可上岗。</div>' : '');
  }

  /* ================= 打印件 ================= */
  function head(title, sub) {
    var s = settings();
    return '<h1>' + esc(title) + '</h1><div class="sub">' + esc(s.company.name) + (sub ? '　' + esc(sub) : '') + '</div>';
  }
  function printSignSheet(r) {
    var att = (r.attend || []).map(function (id) { return DB.person(id); }).filter(Boolean);
    var rows = att.map(function (p, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.code || '') + '</td><td>' + esc(DB.deptName(p.deptId)) + '</td><td></td></tr>';
    }).join('');
    var body = head('安全教育培训签到表', '') +
      '<table><tr><th style="width:18%">培训项目</th><td colspan="3">' + esc(r.title) + '</td></tr>' +
      '<tr><th>培训时间</th><td>' + esc(r.date) + '</td><th style="width:18%">学时</th><td>' + esc(r.hours || '') + '</td></tr>' +
      '<tr><th>培训地点</th><td>' + esc(r.place || '') + '</td><th>主讲人</th><td>' + esc(r.trainer || '') + '</td></tr></table>' +
      '<table><thead><tr><th style="width:8%">序号</th><th style="width:22%">姓名</th><th style="width:20%">工号</th><th style="width:28%">部门</th><th>签到</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="sign"><div>组织人签字</div><div>车间/部门负责人</div><div>日期</div></div>';
    UI.printHTML('签到表', body);
  }
  function printVisitorNotice(v) {
    var s = settings();
    var body = '<h1>外来人员入厂安全告知书</h1><div class="sub">编号：' + esc(v.noticeNo || '') + '</div>' +
      '<p>欢迎您来到 ' + esc(s.company.name) + '。为保障您的人身安全，请认真阅读并遵守以下安全要求：</p>' +
      '<table><tr><th style="width:20%">来访单位</th><td>' + esc(v.unit) + '</td><th style="width:16%">带队人</th><td>' + esc(v.head || '') + '</td></tr>' +
      '<tr><th>来访人数</th><td>' + esc(v.count || '') + '</td><th>来访事由</th><td>' + esc(v.purpose || '') + '</td></tr>' +
      '<tr><th>入厂时间</th><td>' + esc(v.dateIn || '') + '</td><th>陪同人</th><td>' + esc(v.escort || '') + '</td></tr></table>' +
      '<h2>一、厂区安全禁令</h2><p>1. 严禁携带火种、非防爆电子设备进入防爆区域；2. 严禁在厂区内吸烟；3. 严禁擅自触碰阀门、开关、仪表及设备；4. 严禁擅自脱离陪同人员单独行动；5. 严禁穿化纤服装、钉鞋进入易燃易爆区域。</p>' +
      '<h2>二、禁火区范围</h2><p>合成装置区、罐区、装卸区为禁火区，禁止一切明火与可能产生火花的作业。</p>' +
      '<h2>三、行走路线</h2><p>请沿指定参观通道行走，不得跨越管廊、围堰，不得进入警戒区域。</p>' +
      '<h2>四、应急集合点与撤离</h2><p>应急集合点：厂前区旗杆广场。听到警报后，请在陪同人员引导下沿上风向撤离至集合点，不得返回。</p>' +
      '<h2>五、劳动防护</h2><p>进入生产区域须佩戴安全帽，必要时佩戴防护眼镜、耳塞；进入有毒有害区域须服从佩戴过滤式防毒面具的要求。</p>' +
      '<div class="sign"><div>教育人签字：' + esc(v.eduBy || '') + '</div><div>来访负责人签字：</div><div>日期：' + esc(v.dateIn || '') + '</div></div>';
    UI.printHTML('外来人员安全告知书', body);
  }
  function printPlanSheet() {
    var y = curYear();
    var rows = DB.all('plans').filter(function (p) { return Number(p.year) === y; });
    var html = rows.map(function (p, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.code || '') + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.category) + '</td>' +
        '<td>' + esc(p.objType === '按岗位' ? (p.postIds || []).map(DB.postName).join('、') : p.objType) + '</td>' +
        '<td>' + esc(p.hours || '') + '</td><td>' + esc(p.method || '') + '</td><td>' + esc(p.trainer || '') + '</td>' +
        '<td>' + esc(p.month || '') + '月</td><td>' + esc(DB.deptName(p.deptId)) + '</td><td>' + esc(p.status || '') + '</td></tr>';
    }).join('');
    var body = head(y + ' 年度安全教育培训计划', '') +
      '<table><thead><tr><th>序号</th><th>编号</th><th>培训项目</th><th>类别</th><th>对象</th><th>学时</th><th>方式</th><th>讲师</th><th>时间</th><th>责任部门</th><th>状态</th></tr></thead><tbody>' + html + '</tbody></table>' +
      '<div class="sign"><div>编制：安全部</div><div>审核：分管负责人</div><div>批准：主要负责人</div></div>';
    UI.printHTML('年度培训计划', body);
  }
  function printAssessForm(r) {
    var p = DB.person(r.personId) || {}, post = DB.post(p.postId) || {}, c = assessCalc(r);
    var body = head('从业人员岗位履职能力评估表', r.year + ' 年度') +
      '<table><tr><th style="width:14%">姓名</th><td>' + esc(p.name) + '</td><th style="width:14%">工号</th><td>' + esc(p.code || '') + '</td><th style="width:14%">岗位</th><td>' + esc(post.name || '') + '</td></tr>' +
      '<tr><th>部门</th><td>' + esc(DB.deptName(p.deptId)) + '</td><th>学历/职称</th><td>' + esc(p.edu || '') + ' / ' + esc(p.title || '') + '</td><th>评估年度</th><td>' + esc(r.year) + '</td></tr></table>' +
      '<h2>一、岗位任职标准（40 分）</h2>' +
      '<table><thead><tr><th>评分项</th><th>标准要求</th><th>实际情况</th><th>判定</th></tr></thead><tbody>' +
      '<tr><td>学历</td><td>' + esc(post.std_edu || '—') + '</td><td>' + esc(p.edu || '—') + '</td><td>—</td></tr>' +
      '<tr><td>职称/资格</td><td>' + esc(post.std_title || '—') + '</td><td>' + esc(p.title || '—') + '</td><td>—</td></tr>' +
      '<tr><td>工作经历</td><td>' + esc(post.std_years || '—') + ' 年</td><td>—</td><td>—</td></tr>' +
      '<tr><td colspan="3">不符合项：' + DB.num(r.stdFail) + ' 项（每项扣 20 分，扣完为止）；学历/职称提升加分：' + DB.num(r.stdBonus) + '</td><td><b>' + c.std + '</b></td></tr></tbody></table>' +
      '<h2>二、安全生产责任制履职考核（30 分）</h2>' +
      '<table><tr><th style="width:30%">责任制考核得分</th><td>' + esc(r.dutyRef || '—') + '</td><th style="width:20%">折算得分</th><td><b>' + c.duty + '</b></td></tr></table>' +
      '<h2>三、综合评价（30 分）</h2>' +
      '<table><thead><tr><th>评价主体</th><th>权重</th><th>评分</th><th>得分</th></tr></thead><tbody>' +
      '<tr><td>自我评价</td><td>5</td><td>' + esc(r.e_self || '') + '</td><td>' + (DB.num(r.e_self) > 90 ? 5 : DB.num(r.e_self) >= 80 ? 4 : DB.num(r.e_self) >= 70 ? 3.5 : 2.5) + '</td></tr>' +
      '<tr><td>直属领导评价</td><td>10</td><td>' + esc(r.e_leader || '') + '</td><td>' + (DB.num(r.e_leader) > 90 ? 10 : DB.num(r.e_leader) >= 80 ? 8 : DB.num(r.e_leader) >= 70 ? 7 : 5) + '</td></tr>' +
      '<tr><td>部门/车间负责人评价</td><td>10</td><td>' + esc(r.e_dept || '') + '</td><td>' + (DB.num(r.e_dept) > 90 ? 10 : DB.num(r.e_dept) >= 80 ? 8 : DB.num(r.e_dept) >= 70 ? 7 : 5) + '</td></tr>' +
      '<tr><td>协作部门岗位评价（随机 ' + esc(r.peerCount || settings().assess.peerCount) + ' 人）</td><td>5</td><td>' + esc(r.e_peer || '') + '</td><td>' + (DB.num(r.e_peer) > 90 ? 5 : DB.num(r.e_peer) >= 80 ? 4 : DB.num(r.e_peer) >= 70 ? 3.5 : 2.5) + '</td></tr>' +
      '</tbody></table>' +
      '<h2>四、评估结论</h2>' +
      '<table><tr><th style="width:20%">总分</th><td><b>' + c.total + '</b></td><th style="width:20%">等级</th><td><b>' + esc(c.level) + '</b></td><th style="width:20%">结果应用</th><td>' + esc(r.action || '') + '</td></tr>' +
      '<tr><th>改进要求</th><td colspan="5">' + esc(r.remark || '（不胜任者须制定再培训计划并复评，复评仍不合格的调整岗位）') + '</td></tr></table>' +
      '<div class="sign"><div>被评估人签字</div><div>评估小组/审核人：' + esc(r.approver || '') + '</div><div>日期</div></div>';
    UI.printHTML('履职能力评估表', body);
  }

  /* ================= 批量发起评估 ================= */
  function batchAssess(main) {
    var y = curYear();
    var exist = {};
    DB.all('assessments').forEach(function (a) { if (Number(a.year) === y) exist[a.personId] = 1; });
    var todo = DB.all('people').filter(function (p) { return p.status === '在岗' && !exist[p.id]; });
    if (!todo.length) { UI.toast('本年度全员评估已发起'); return; }
    UI.confirm('将为 ' + todo.length + ' 名在岗人员生成本年度评估任务（任职标准不符合项已自动计算），继续？', function () {
      todo.forEach(function (p) {
        var chk = forceCheck(p);
        DB.upsert('assessments', {
          year: y, personId: p.id, stdFail: chk.items.length, stdBonus: 0, dutyRef: '',
          e_self: '', e_leader: '', e_dept: '', e_peer: '', peerCount: settings().assess.peerCount,
          action: '无', approver: '', remark: ''
        });
      });
      UI.toast('已生成 ' + todo.length + ' 条评估任务');
      V.list(main, 'assessments');
    }, '生成');
  }
  function certAnalysis() {
    var list = DB.all('certs').map(function (c) {
      var st = certState(c);
      return '<tr><td>' + esc(DB.personShort(c.personId)) + '</td><td>' + esc(c.type) + '</td><td>' + esc(c.name || '') + '</td><td>' + esc(c.expire || '') + '</td><td>' + esc(st.txt) + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="empty">无证书记录</td></tr>';
    UI.openModal({
      title: '证书到期分析（预警阈值 ' + (settings().rules.certWarnDays || 60) + ' 天）', size: 'lg',
      body: '<table class="tbl mini"><thead><tr><th>姓名</th><th>类型</th><th>作业项目</th><th>有效期至</th><th>状态</th></tr></thead><tbody>' + list + '</tbody></table>'
    });
  }

  /* ================= 岗位—课程矩阵 ================= */
  V.matrix = function (main) {
    var posts = DB.all('posts');
    var courses = DB.all('courses');
    if (!DB.S.data.matrix) DB.S.data.matrix = {};
    var mx = DB.S.data.matrix;
    function cell(p, c) {
      var v = (mx[p.id] || {})[c.id];
      return v || null;
    }
    var head = '<tr><th class="sticky-col">岗位 \\ 课程</th>' + courses.map(function (c) {
      return '<th class="mx-head"><span>' + esc(c.name) + '</span><i>' + esc(c.type) + '</i></th>';
    }).join('') + '<th style="width:70px">合计</th></tr>';
    var body = posts.map(function (p) {
      var total = 0;
      var tds = courses.map(function (c) {
        var v = cell(p, c);
        if (v && v.hours) total += DB.num(v.hours);
        var txt = v ? ('<b>' + esc(v.hours || '') + 'h</b>' + (v.method ? '<i>' + esc(v.method) + '</i>' : '')) : '';
        return '<td class="mx-cell ' + (v ? 'on' : '') + '" data-p="' + esc(p.id) + '" data-c="' + esc(c.id) + '">' + txt + '</td>';
      }).join('');
      return '<tr><td class="sticky-col"><b>' + esc(p.name) + '</b><i>' + esc(p.category) + '</i></td>' + tds + '<td><b>' + total + '</b></td></tr>';
    }).join('');

    var body2 = '<div class="hint-box">点击单元格设置「学时 / 方式 / 预期目标」；空白格点击即新增。矩阵即为岗位能力标准转化为培训目标的落地表，可直接打印作为附件。</div>' +
      '<div class="tbl-scroll mx"><table class="tbl mx-tbl"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';

    main.innerHTML = page('岗位—课程矩阵', '行=岗位，列=课程，格=学时+方式+预期目标（来源：岗位能力标准 → 培训目标 → 课程）', body2,
      '<button class="btn ghost sm" id="btnMxPrint">打印矩阵（A3 横向）</button><button class="btn ghost sm" id="btnMxExp">导出 Excel</button>');
    UI.$$('.mx-cell', main).forEach(function (td) {
      td.onclick = function () {
        var pid = td.getAttribute('data-p'), cid = td.getAttribute('data-c');
        var p = DB.byId('posts', pid), c = DB.byId('courses', cid);
        var v = cell(p, c) || { hours: c.hours || '', method: c.method || '', goal: c.goal || '' };
        UI.openModal({
          title: p.name + ' × ' + c.name, size: 'sm',
          body: '<div class="form-grid"><div class="field"><label>学时</label><input class="input" id="mxh" type="number" value="' + esc(v.hours) + '"></div>' +
            '<div class="field"><label>方式</label><select class="input" id="mxm">' + SCHEMA.ENUM.method.map(function (m) {
              return '<option ' + (v.method === m ? 'selected' : '') + '>' + m + '</option>';
            }).join('') + '</select></div>' +
            '<div class="field full"><label>预期目标</label><textarea class="input" id="mxg" rows="2">' + esc(v.goal) + '</textarea></div></div>',
          footer: '<button class="btn ghost" data-close>取消</button><button class="btn ghost" id="mxDel">清除</button><button class="btn" id="mxSave">保存</button>',
          onMount: function (box) {
            box.querySelector('#mxSave').onclick = function () {
              var hours = box.querySelector('#mxh').value;
              mx[pid] = mx[pid] || {};
              if (hours === '' && !box.querySelector('#mxg').value) delete mx[pid][cid];
              else mx[pid][cid] = { hours: hours, method: box.querySelector('#mxm').value, goal: box.querySelector('#mxg').value };
              DB.set('matrix', mx);
              UI.closeModal(); UI.toast('已保存'); V.matrix(main);
            };
            box.querySelector('#mxDel').onclick = function () {
              if (mx[pid]) delete mx[pid][cid];
              DB.set('matrix', mx); UI.closeModal(); V.matrix(main);
            };
          }
        });
      };
    });
    main.querySelector('#btnMxPrint').onclick = function () {
      var h = '<h1>岗位—课程培训矩阵</h1><div class="sub">' + esc(settings().company.name) + '</div><table><thead><tr><th>岗位</th>' +
        courses.map(function (c) { return '<th>' + esc(c.name) + '</th>'; }).join('') + '<th>合计</th></tr></thead><tbody>' +
        posts.map(function (p) {
          var t = 0;
          var tds = courses.map(function (c) {
            var v = cell(p, c);
            if (v && v.hours) t += DB.num(v.hours);
            return '<td>' + (v ? (v.hours || '') + 'h/' + (v.method || '') : '') + '</td>';
          }).join('');
          return '<tr><td>' + esc(p.name) + '</td>' + tds + '<td>' + t + '</td></tr>';
        }).join('') + '</tbody></table>';
      UI.printHTML('岗位课程矩阵', h, '@page{size:A3 landscape;}');
    };
    main.querySelector('#btnMxExp').onclick = function () {
      var cols = [{ k: 'post', label: '岗位' }].concat(courses.map(function (c) {
        return {
          k: c.id, label: c.name, fmt: function (r) {
            var v = (r.cells || {})[c.id];
            return v ? (v.hours || '') + 'h/' + (v.method || '') + '/' + (v.goal || '') : '';
          }
        };
      }));
      var rows = posts.map(function (p) {
        var cells = {};
        courses.forEach(function (c) { var v = cell(p, c); if (v) cells[c.id] = v; });
        return { post: p.name, cells: cells };
      });
      UI.exportCSV('岗位课程矩阵_' + DB.today(), cols, rows);
    };
  };

  /* ================= 一人一档 ================= */
  V.archive = function (main, pid) {
    var people = DB.all('people');
    var sel = pid || (DB.S.personId || '');
    var p = DB.person(sel) || people[0];
    if (!p) {
      main.innerHTML = page('一人一档', '', '<div class="empty">请先在人员台账中录入人员</div>');
      return;
    }
    sel = p.id;
    var post = DB.post(p.postId) || {};
    var y = curYear();
    var hm = personHoursMap(y);
    var chk = forceCheck(p);
    var certs = personCerts(p.id);
    var mySessions = DB.all('sessions').filter(function (s) { return (s.attend || []).indexOf(p.id) >= 0; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var mySpecial = DB.all('specials').filter(function (s) { return s.personId === p.id; });
    var myActs = DB.all('activities').filter(function (a) { return (a.absentIds || []).indexOf(p.id) < 0 && a.teamId === p.teamId; });
    var myAsm = DB.all('assessments').filter(function (a) { return a.personId === p.id; });
    var need = post.std_annualHours || settings().base.annualHours || 20;

    var selHtml = '<select class="input" id="arcSel" style="min-width:260px">' + people.map(function (x) {
      return '<option value="' + esc(x.id) + '" ' + (x.id === sel ? 'selected' : '') + '>' + esc(x.name + '（' + (x.code || '') + '）' + DB.deptName(x.deptId)) + '</option>';
    }).join('') + '</select>';

    var body =
      '<div class="arch-head">' +
      '<div class="arch-id"><div class="arch-name">' + esc(p.name) + '</div><div class="muted">' + esc(p.code || '') + '｜' + esc(DB.deptPath(p.deptId)) + '｜' + esc(post.name || '') + '</div>' +
      '<div class="arch-no">档案编号：' + esc('AQJY-' + y + '-' + (p.code || p.id)) + '</div></div>' +
      '<div class="arch-stats">' +
      '<div><b>' + (hm[p.id] || 0) + '</b><span>本年度学时 / 应培 ' + need + '</span></div>' +
      '<div><b>' + certs.length + '</b><span>证书（有效 ' + certs.filter(function (c) { return DB.daysBetween(DB.today(), c.expire) >= 0; }).length + '）</span></div>' +
      '<div><b>' + mySessions.length + '</b><span>培训记录</span></div>' +
      '<div><b>' + (chk.items.length ? chk.items.length : '0') + '</b><span>标准缺项</span></div>' +
      '</div></div>' +

      card('一、基本信息与岗位对标',
        '<div class="kv-grid">' +
        '<div class="kv-row"><span>性别/年龄</span><b>' + esc(p.gender || '') + ' / ' + (p.birth ? (y - Number(String(p.birth).slice(0, 4))) + '岁' : '—') + '</b></div>' +
        '<div class="kv-row"><span>用工性质</span><b>' + esc(p.employType || '') + '</b></div>' +
        '<div class="kv-row"><span>岗位类别</span><b>' + esc(post.category || '') + '</b></div>' +
        '<div class="kv-row"><span>入职日期</span><b>' + esc(p.hireDate || '') + '</b></div>' +
        '<div class="kv-row"><span>学历/专业</span><b>' + esc(p.edu || '') + ' ' + esc(p.major || '') + '</b></div>' +
        '<div class="kv-row"><span>职称</span><b>' + esc(p.title || '') + '</b></div>' +
        '<div class="kv-row"><span>装置/区域</span><b>' + esc(DB.areaName(p.areaId) || '—') + '</b></div>' +
        '<div class="kv-row"><span>联系电话</span><b>' + esc(p.phone || '') + '</b></div>' +
        '</div>' +
        '<table class="tbl mini mt8"><thead><tr><th>标准项</th><th>岗位要求</th><th>本人情况</th><th>判定</th></tr></thead><tbody>' +
        '<tr><td>学历</td><td>' + esc(post.std_edu || '—') + '</td><td>' + esc(p.edu || '—') + '</td><td>' + ((EDU_RANK[p.edu] || 0) >= (EDU_RANK[post.std_edu] || 0) ? UI.tag('符合', 'green') : UI.tag('不符合', 'red')) + '</td></tr>' +
        '<tr><td>职称/资格</td><td>' + esc(post.std_title || '—') + '</td><td>' + esc(p.title || '—') + '</td><td>' + UI.tag('见硬校验', '') + '</td></tr>' +
        '<tr><td>特种作业/设备证</td><td>' + esc(post.std_specialCert || '—') + '</td><td>' + esc(certs.map(function (c) { return c.name; }).join('、') || '无') + '</td><td>' + (post.std_specialCert ? (validCert(p.id) ? UI.tag('持证有效', 'green') : UI.tag('缺证/过期', 'red')) : UI.tag('不要求', '')) + '</td></tr>' +
        '</tbody></table>' +
        (chk.items.length ? '<div class="warn-box">' + (chk.severe ? '【重大隐患风险】' : '【缺项】') + esc(chk.items.join('；')) + '</div>' : '<div class="ok-box">岗位任职标准全部符合</div>')) +

      card('二、培训与教育记录',
        '<table class="tbl mini"><thead><tr><th>日期</th><th>培训内容</th><th>学时</th><th>成绩</th><th>结论</th></tr></thead><tbody>' +
        (mySessions.map(function (s) {
          var sc = (s.scores || {})[p.id];
          return '<tr><td>' + esc(s.date) + '</td><td>' + esc(s.title) + '</td><td>' + esc(s.hours || '') + '</td><td>' + esc(sc === undefined ? '' : sc) + '</td><td>' + (sc === undefined ? '—' : (Number(sc) >= Number(s.passLine || 80) ? UI.tag('合格', 'green') : UI.tag('不合格', 'red'))) + '</td></tr>';
        }).join('') ||
          mySpecial.map(function (s) {
            return '<tr><td>' + esc(s.startDate) + '</td><td>' + esc(s.type) + '（' + (DB.num(s.s1_hours) + DB.num(s.s2_hours) + DB.num(s.s3_hours)) + ' 学时）</td><td>' + (DB.num(s.s1_hours) + DB.num(s.s2_hours) + DB.num(s.s3_hours)) + '</td><td>' + esc([s.s1_score, s.s2_score, s.s3_score].filter(function (x) { return x !== '' && x !== undefined; }).join('/')) + '</td><td>' + esc(s.status) + '</td></tr>';
          }).join('') ||
          '<tr><td colspan="5" class="empty">暂无培训记录</td></tr>') +
        '</tbody></table>') +

      card('三、证书与复训',
        '<table class="tbl mini"><thead><tr><th>证书</th><th>编号</th><th>发证机关</th><th>有效期至</th><th>状态</th></tr></thead><tbody>' +
        (certs.map(function (c) {
          var st = certState(c);
          return '<tr><td>' + esc(c.name || c.type) + '</td><td>' + esc(c.no || '') + '</td><td>' + esc(c.authority || '') + '</td><td>' + esc(c.expire || '') + '</td><td>' + UI.tag(st.txt, st.cls) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="empty">暂无证书</td></tr>') + '</tbody></table>') +

      card('四、履职能力评估',
        '<table class="tbl mini"><thead><tr><th>年度</th><th>任职标准</th><th>责任制</th><th>综合评价</th><th>总分</th><th>等级</th><th>结果应用</th></tr></thead><tbody>' +
        (myAsm.map(function (a) {
          var c = assessCalc(a);
          return '<tr><td>' + esc(a.year) + '</td><td>' + c.std + '</td><td>' + c.duty + '</td><td>' + c.ev + '</td><td><b>' + c.total + '</b></td><td>' + UI.tag(c.level, c.level === '不胜任' ? 'red' : 'green') + '</td><td>' + esc(a.action || '') + '</td></tr>';
        }).join('') || '<tr><td colspan="7" class="empty">本年度尚未评估</td></tr>') + '</tbody></table>') +

      card('五、班组安全活动参加情况',
        '<table class="tbl mini"><thead><tr><th>日期</th><th>主题</th><th>类别</th><th>是否参加</th></tr></thead><tbody>' +
        (myActs.slice(0, 10).map(function (a) {
          return '<tr><td>' + esc(a.date) + '</td><td>' + esc(a.topic) + '</td><td>' + esc(a.category) + '</td><td>' + ((a.absentIds || []).indexOf(p.id) >= 0 ? UI.tag('缺席', 'amber') : UI.tag('参加', 'green')) + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="empty">暂无记录</td></tr>') + '</tbody></table>') +
      (p.remark ? card('备注', '<p>' + esc(p.remark) + '</p>') : '');

    main.innerHTML = page('一人一档 · 教育培训档案', 'GB 45673 5.4.1.3 要求的全员培训档案（时间、内容、考核结果、复训情况）', body,
      selHtml + '<button class="btn ghost sm" id="btnArcPrint">打印档案卡</button><button class="btn ghost sm" id="btnArcWord">导出 Word</button>');
    main.querySelector('#arcSel').onchange = function () { V.archive(main, this.value); };
    main.querySelector('#btnArcPrint').onclick = function () { printArchive(p); };
    main.querySelector('#btnArcWord').onclick = function () { exportArchiveWord(p); };
  };

  function archiveHtml(p) {
    var y = curYear();
    var post = DB.post(p.postId) || {};
    var hm = personHoursMap(y);
    var certs = personCerts(p.id);
    var mySessions = DB.all('sessions').filter(function (s) { return (s.attend || []).indexOf(p.id) >= 0; });
    var mySpecial = DB.all('specials').filter(function (s) { return s.personId === p.id; });
    var myAsm = DB.all('assessments').filter(function (a) { return a.personId === p.id; });
    var need = post.std_annualHours || settings().base.annualHours || 20;
    return head('从业人员安全教育培训档案', '编号 AQJY-' + y + '-' + (p.code || p.id)) +
      '<table><tr><th style="width:12%">姓名</th><td>' + esc(p.name) + '</td><th style="width:12%">工号</th><td>' + esc(p.code || '') + '</td><th style="width:12%">性别</th><td>' + esc(p.gender || '') + '</td></tr>' +
      '<tr><th>部门</th><td>' + esc(DB.deptPath(p.deptId)) + '</td><th>岗位</th><td>' + esc(post.name || '') + '</td><th>用工性质</th><td>' + esc(p.employType || '') + '</td></tr>' +
      '<tr><th>学历/专业</th><td>' + esc(p.edu || '') + ' ' + esc(p.major || '') + '</td><th>职称</th><td>' + esc(p.title || '') + '</td><th>入职日期</th><td>' + esc(p.hireDate || '') + '</td></tr></table>' +
      '<h2>一、本年度培训学时</h2><table><tr><th style="width:26%">本年度累计学时</th><td>' + (hm[p.id] || 0) + ' 学时</td><th style="width:20%">岗位应培学时</th><td>' + need + ' 学时</td><th style="width:16%">结论</th><td>' + ((hm[p.id] || 0) >= need ? '达标' : '未达标') + '</td></tr></table>' +
      '<h2>二、培训记录</h2><table><thead><tr><th>日期</th><th>培训内容</th><th>学时</th><th>考核成绩</th><th>结论</th></tr></thead><tbody>' +
      (mySessions.map(function (s) {
        var sc = (s.scores || {})[p.id];
        return '<tr><td>' + esc(s.date) + '</td><td>' + esc(s.title) + '</td><td>' + esc(s.hours || '') + '</td><td>' + esc(sc === undefined ? '' : sc) + '</td><td>' + (sc === undefined ? '' : (Number(sc) >= Number(s.passLine || 80) ? '合格' : '不合格')) + '</td></tr>';
      }).join('') + mySpecial.map(function (s) {
        return '<tr><td>' + esc(s.startDate) + '</td><td>' + esc(s.type) + '（厂级/车间级/班组级）</td><td>' + (DB.num(s.s1_hours) + DB.num(s.s2_hours) + DB.num(s.s3_hours)) + '</td><td>' + esc([s.s1_score, s.s2_score, s.s3_score].filter(function (x) { return x !== '' && x !== undefined; }).join('/')) + '</td><td>' + esc(s.status) + '</td></tr>';
      }).join('') || '<tr><td colspan="5">暂无</td></tr>') + '</tbody></table>' +
      '<h2>三、证书与复审</h2><table><thead><tr><th>证书名称</th><th>编号</th><th>发证机关</th><th>发证日期</th><th>有效期至</th><th>状态</th></tr></thead><tbody>' +
      (certs.map(function (c) {
        return '<tr><td>' + esc(c.name || c.type) + '</td><td>' + esc(c.no || '') + '</td><td>' + esc(c.authority || '') + '</td><td>' + esc(c.issue || '') + '</td><td>' + esc(c.expire || '') + '</td><td>' + certState(c).txt + '</td></tr>';
      }).join('') || '<tr><td colspan="6">暂无</td></tr>') + '</tbody></table>' +
      '<h2>四、履职能力评估</h2><table><thead><tr><th>年度</th><th>任职标准</th><th>责任制履职</th><th>综合评价</th><th>总分</th><th>等级</th><th>结果应用</th></tr></thead><tbody>' +
      (myAsm.map(function (a) {
        var c = assessCalc(a);
        return '<tr><td>' + esc(a.year) + '</td><td>' + c.std + '</td><td>' + c.duty + '</td><td>' + c.ev + '</td><td>' + c.total + '</td><td>' + c.level + '</td><td>' + esc(a.action || '') + '</td></tr>';
      }).join('') || '<tr><td colspan="7">暂无</td></tr>') + '</tbody></table>' +
      '<div class="sign"><div>本人签字</div><div>部门负责人</div><div>安全部门审核</div></div>';
  }
  function printArchive(p) { UI.printHTML('教育培训档案', archiveHtml(p)); }
  function exportArchiveWord(p) {
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8">' +
      '<style>body{font-family:"Microsoft YaHei";font-size:11pt;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #333;padding:4px;font-size:10pt;}h1{font-size:16pt;text-align:center;}h2{font-size:12pt;}</style></head><body>' +
      archiveHtml(p) + '</body></html>';
    UI.download('教育培训档案_' + p.name + '.doc', html, 'application/msword');
  }

  /* ================= 标准条款对照 ================= */
  V.clause = function (main) {
    var chk = DB.S.data.clauseCheck || {};
    var rows = SCHEMA.CLAUSES.map(function (c) {
      var st = chk[c[0]] || '';
      return '<tr><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td>' + esc(c[2]) + '</td><td>' + esc(c[3]) + '</td>' +
        '<td><select class="input xs clause-sel" data-cl="' + esc(c[0]) + '"><option value="">未评价</option>' +
        ['符合', '部分符合', '不符合'].map(function (o) { return '<option ' + (st === o ? 'selected' : '') + '>' + o + '</option>'; }).join('') +
        '</select></td></tr>';
    }).join('');
    var body = '<div class="hint-box">本表把 GB 45673—2025 第 5.4 条逐条对应到工作台功能与可出示的证据材料，检查时按表取证即可。</div>' +
      '<div class="tbl-scroll"><table class="tbl"><thead><tr><th style="width:80px">条款</th><th style="width:34%">标准要求</th><th style="width:22%">对应功能</th><th>证据材料</th><th style="width:110px">自评</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    main.innerHTML = page('标准条款对照（5.4 安全教育、培训和能力建设）', '2025-04-25 发布，2025-11-01 实施，强制性国家标准', body,
      '<button class="btn ghost sm" id="btnClauseExp">导出自评表</button>');
    UI.$$('.clause-sel', main).forEach(function (s) {
      s.onchange = function () {
        var c = DB.S.data.clauseCheck || {};
        c[s.getAttribute('data-cl')] = s.value;
        DB.set('clauseCheck', c);
      };
    });
    main.querySelector('#btnClauseExp').onclick = function () {
      var c2 = DB.S.data.clauseCheck || {};
      UI.exportCSV('5.4条款自评表_' + DB.today(),
        [{ k: 0, label: '条款' }, { k: 1, label: '标准要求' }, { k: 2, label: '对应功能' }, { k: 3, label: '证据材料' }, { k: 4, label: '自评' }],
        SCHEMA.CLAUSES.map(function (x) { return [x[0], x[1], x[2], x[3], c2[x[0]] || '']; }));
    };
  };

  /* ================= 组织架构 ================= */
  V.org = function (main) {
    var org = DB.S.data.org;
    function draw() {
      var rows = (function () {
        var out = [];
        (function walk(pid, d) {
          org.depts.filter(function (x) { return x.parentId === pid; }).forEach(function (x) {
            out.push({ d: x, depth: d });
            walk(x.id, d + 1);
          });
        })('', 0);
        return out;
      })();
      var tbl = '<table class="tbl"><thead><tr><th>层级</th><th>名称</th><th>类型</th><th>操作</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td>' + new Array(r.depth + 1).join('　') + (r.depth ? '└ ' : '') + '</td><td>' + esc(r.d.name) + '</td><td>' + esc(r.d.type) + '</td>' +
            '<td><button class="btn ghost xs" data-edit="' + esc(r.d.id) + '">编辑</button> <button class="btn ghost xs" data-add="' + esc(r.d.id) + '">加下级</button> <button class="btn ghost xs danger" data-del="' + esc(r.d.id) + '">删除</button></td></tr>';
        }).join('') + '</tbody></table>';
      var areas = '<table class="tbl mini"><thead><tr><th>装置/区域</th><th>操作</th></tr></thead><tbody>' +
        (org.areas || []).map(function (a) {
          return '<tr><td>' + esc(a.name) + '</td><td><button class="btn ghost xs" data-areadel="' + esc(a.id) + '">删除</button></td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="row-gap"><input class="input sm" id="areaNew" placeholder="新增装置/区域名称" style="max-width:240px"><button class="btn sm" id="areaAdd">添加</button></div>';

      main.innerHTML = page('组织架构与区域', '公司—部门/分厂—车间—工段—班组 四级，另设装置/区域标签', card('层级结构', tbl) +
        card('装置 / 区域', areas), '<button class="btn sm" id="addRoot">+ 新增顶级单位</button>');
      bind();
    }
    function bind() {
      main.querySelector('#addRoot').onclick = function () { editDept(null, ''); };
      UI.$$('[data-edit]', main).forEach(function (b) {
        b.onclick = function () { editDept(org.depts.filter(function (x) { return x.id === b.getAttribute('data-edit'); })[0], null); };
      });
      UI.$$('[data-add]', main).forEach(function (b) {
        b.onclick = function () { editDept(null, b.getAttribute('data-add')); };
      });
      UI.$$('[data-del]', main).forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-del');
          var hasChild = org.depts.some(function (x) { return x.parentId === id; });
          var hasPeople = DB.all('people').some(function (p) { return p.deptId === id; });
          if (hasChild || hasPeople) { UI.toast('该层级下仍有下级或人员，不能删除', 'err'); return; }
          UI.confirm('确认删除该层级？', function () {
            org.depts = org.depts.filter(function (x) { return x.id !== id; });
            DB.set('org', org); draw();
          }, '删除');
        };
      });
      UI.$$('[data-areadel]', main).forEach(function (b) {
        b.onclick = function () {
          org.areas = org.areas.filter(function (x) { return x.id !== b.getAttribute('data-areadel'); });
          DB.set('org', org); draw();
        };
      });
      main.querySelector('#areaAdd').onclick = function () {
        var v = main.querySelector('#areaNew').value.trim();
        if (!v) return;
        org.areas = org.areas || [];
        org.areas.push({ id: DB.uid('A'), name: v });
        DB.set('org', org); draw();
      };
    }
    function editDept(d, parentId) {
      var isNew = !d;
      d = d || { id: DB.uid('D'), name: '', type: '部门', parentId: parentId || '' };
      UI.openModal({
        title: isNew ? '新增层级' : '编辑层级', size: 'sm',
        body: '<div class="form-grid"><div class="field"><label>名称</label><input class="input" id="dname" value="' + esc(d.name) + '"></div>' +
          '<div class="field"><label>类型</label><select class="input" id="dtype">' +
          ['公司', '部门', '分厂', '车间', '工段', '班组'].map(function (t) { return '<option ' + (d.type === t ? 'selected' : '') + '>' + t + '</option>'; }).join('') +
          '</select></div><div class="field full"><label>上级</label><select class="input" id="dparent"><option value="">（顶级）</option>' +
          org.depts.filter(function (x) { return x.id !== d.id; }).map(function (x) {
            return '<option value="' + esc(x.id) + '" ' + (d.parentId === x.id ? 'selected' : '') + '>' + esc(x.name) + '</option>';
          }).join('') + '</select></div></div>',
        footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="dsave">保存</button>',
        onMount: function (box) {
          box.querySelector('#dsave').onclick = function () {
            d.name = box.querySelector('#dname').value.trim();
            d.type = box.querySelector('#dtype').value;
            d.parentId = box.querySelector('#dparent').value;
            if (!d.name) { UI.toast('请填写名称', 'err'); return; }
            if (isNew) org.depts.push(d);
            DB.set('org', org); UI.closeModal(); draw();
          };
        }
      });
    }
    draw();
  };

  /* ================= 设置 ================= */
  V.settings = function (main) {
    var s = settings();
    var body =
      card('一、企业信息', '<div class="form-grid">' +
        '<div class="field"><label>公司全称</label><input class="input" id="coName" value="' + esc(s.company.name) + '"></div>' +
        '<div class="field"><label>简称</label><input class="input" id="coShort" value="' + esc(s.company.short) + '"></div>' +
        '<div class="field"><label>所在地</label><input class="input" id="coLoc" value="' + esc(s.company.loc) + '"></div>' +
        '<div class="field"><label>Logo 文字（1-2 字）</label><input class="input" id="coLogo" value="' + esc(s.company.logo) + '"></div></div>' +
        '<div class="row-gap"><button class="btn sm" id="saveCo">保存企业信息</button></div>') +
      card('二、学时与预警基线', '<div class="form-grid">' +
        '<div class="field"><label>在岗人员年度应培学时（默认）</label><input class="input" type="number" id="baseAnnual" value="' + esc(s.base.annualHours) + '"></div>' +
        '<div class="field"><label>主要负责人/管理人员再培训学时</label><input class="input" type="number" id="baseMgr" value="' + esc(s.base.mgrHours) + '"></div>' +
        '<div class="field"><label>新员工三级教育总学时（参考值，计划中人工设定）</label><input class="input" type="number" id="baseNew" value="' + esc(s.base.newTotal) + '"></div>' +
        '<div class="field"><label>证书到期预警天数</label><input class="input" type="number" id="ruleCert" value="' + esc(s.rules.certWarnDays) + '"></div>' +
        '<div class="field"><label>脱岗复岗触发天数</label><input class="input" type="number" id="ruleAbs" value="' + esc(s.rules.absenceDays) + '"></div>' +
        '<div class="field"><label>班组活动每月应开展次数</label><input class="input" type="number" id="ruleAct" value="' + esc(s.rules.activityPerMonth) + '"></div>' +
        '</div><div class="row-gap"><button class="btn sm" id="saveBase">保存基线</button></div>') +
      card('三、安全培训空间（5.4.6，规模以上企业）', '<div class="form-grid">' +
        '<div class="field full"><label>培训制度</label><input class="input" id="spInst" placeholder="如《安全教育培训管理办法》AQ-JY-001，2025版" value="' + esc((s.space || {}).inst || '') + '"></div>' +
        '<div class="field full"><label>课程体系</label><input class="input" id="spCourse" placeholder="如 三级教育+岗位技能+应急处置 三大模块，共 20 门课程" value="' + esc((s.space || {}).course || '') + '"></div>' +
        '<div class="field full"><label>培训场所</label><input class="input" id="spPlace" placeholder="如 综合楼三楼培训室 120㎡、实操训练区 200㎡" value="' + esc((s.space || {}).place || '') + '"></div>' +
        '<div class="field full"><label>线上平台</label><input class="input" id="spOnline" placeholder="如 本工作台 + 企业微信培训群" value="' + esc((s.space || {}).online || '') + '"></div>' +
        '<div class="field full"><label>培训团队</label><input class="input" id="spTeam" placeholder="如 专职 3 人、兼职内训师 12 人（附名单）" value="' + esc((s.space || {}).team || '') + '"></div>' +
        '</div><div class="row-gap"><button class="btn sm" id="saveSpace">保存</button></div>') +
      card('四、数据管理', '<div class="row-gap">' +
        '<button class="btn ghost sm" id="btnExportJson">导出全量 JSON 备份</button>' +
        '<button class="btn ghost sm" id="btnImportJson">导入 JSON 备份</button>' +
        '<button class="btn ghost sm" id="btnDemo">载入示例数据</button>' +
        '<button class="btn ghost sm danger" id="btnClear">清空全部数据</button></div>' +
        '<p class="muted mt8">导出 JSON 可备份当前浏览器内的演示记录。</p>' +
        '<input type="file" id="fileJson" accept=".json" style="display:none">');

    main.innerHTML = page('设置', '企业信息、学时基线与本地数据备份', body);
    main.querySelector('#saveCo').onclick = function () {
      s.company = {
        name: main.querySelector('#coName').value, short: main.querySelector('#coShort').value,
        loc: main.querySelector('#coLoc').value, logo: main.querySelector('#coLogo').value || '安'
      };
      DB.set('settings', s); applyBrand(); UI.toast('已保存');
    };
    main.querySelector('#saveBase').onclick = function () {
      s.base.annualHours = Number(main.querySelector('#baseAnnual').value) || 20;
      s.base.mgrHours = Number(main.querySelector('#baseMgr').value) || 20;
      s.base.newTotal = Number(main.querySelector('#baseNew').value) || 72;
      s.rules.certWarnDays = Number(main.querySelector('#ruleCert').value) || 60;
      s.rules.absenceDays = Number(main.querySelector('#ruleAbs').value) || 180;
      s.rules.activityPerMonth = Number(main.querySelector('#ruleAct').value) || 2;
      DB.set('settings', s); UI.toast('已保存');
    };
    main.querySelector('#saveSpace').onclick = function () {
      s.space = {
        inst: main.querySelector('#spInst').value, course: main.querySelector('#spCourse').value,
        place: main.querySelector('#spPlace').value, online: main.querySelector('#spOnline').value,
        team: main.querySelector('#spTeam').value
      };
      DB.set('settings', s); UI.toast('已保存');
    };
    main.querySelector('#btnExportJson').onclick = function () {
      UI.download('安全培训工作台备份_' + DB.today() + '.json', JSON.stringify(DB.S.data, null, 1), 'application/json');
    };
    main.querySelector('#btnImportJson').onclick = function () { main.querySelector('#fileJson').click(); };
    main.querySelector('#fileJson').onchange = function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var obj = JSON.parse(fr.result);
          Object.keys(obj).forEach(function (k) { DB.set(k, obj[k]); });
          UI.toast('导入完成'); setTimeout(function () { location.reload(); }, 600);
        } catch (err) { UI.toast('文件格式错误', 'err'); }
      };
      fr.readAsText(f);
    };
    main.querySelector('#btnDemo').onclick = function () {
      UI.confirm('将写入 36 名示例人员及配套培训、证书、评估、班组活动数据（不清除现有数据），继续？', function () {
        DB.loadDemo(); UI.toast('示例数据已载入'); setTimeout(function () { location.reload(); }, 600);
      });
    };
    main.querySelector('#btnClear').onclick = function () {
      UI.confirm('将清空本机全部业务数据（保留岗位库与课程库），确定？', function () {
        DB.clearAll(); UI.toast('已清空'); setTimeout(function () { location.reload(); }, 600);
      }, '清空');
    };
  };

  /* ================= 扫码签到页（手机端） ================= */
  V.signPage = function (main, sid) {
    var s = DB.byId('sessions', sid);
    if (!s) {
      main.innerHTML = '<div class="mobile-page"><div class="card"><h2>签到链接无效</h2><p class="muted">请向组织人重新获取签到二维码。</p></div></div>';
      return;
    }
    var already = (s.attend || []).length;
    main.innerHTML = '<div class="mobile-page">' +
      '<div class="m-card"><h2>' + esc(s.title) + '</h2>' +
      '<p class="muted">' + esc(s.date) + '｜' + esc(s.place || '') + '｜' + esc(s.hours || '') + ' 学时</p>' +
      '<p class="muted">已签到 ' + already + ' 人</p>' +
      '<div class="field"><label>工号</label><input class="input" id="sCode" inputmode="text" placeholder="请输入工号"></div>' +
      '<div class="field"><label>姓名</label><input class="input" id="sName" placeholder="请输入姓名"></div>' +
      '<button class="btn block" id="sBtn">确认签到</button>' +
      '<div id="sMsg" class="m-msg"></div></div></div>';
    main.querySelector('#sBtn').onclick = function () {
      var code = main.querySelector('#sCode').value.trim();
      var name = main.querySelector('#sName').value.trim();
      var msg = main.querySelector('#sMsg');
      if (!code || !name) { msg.className = 'm-msg err'; msg.textContent = '请填写工号与姓名'; return; }
      var p = DB.all('people').filter(function (x) { return String(x.code) === code || x.name === name; })[0];
      if (!p) { msg.className = 'm-msg err'; msg.textContent = '未找到该人员，请核对工号'; return; }
      if (p.name !== name) { msg.className = 'm-msg err'; msg.textContent = '工号与姓名不匹配'; return; }
      s.attend = s.attend || [];
      if (s.attend.indexOf(p.id) >= 0) { msg.className = 'm-msg ok'; msg.textContent = p.name + '，您已签到，无需重复操作'; return; }
      s.attend.push(p.id);
      s.m_sign = true;
      DB.upsert('sessions', s);
      msg.className = 'm-msg ok';
      msg.textContent = p.name + ' 签到成功（' + DB.now().slice(11) + '）';
    };
  };

  /* ================= 员工问卷页 ================= */
  V.surveyPage = function (main, year) {
    year = year || curYear();
    main.innerHTML = '<div class="mobile-page"><div class="m-card">' +
      '<h2>' + year + ' 年度安全教育培训需求调研</h2>' +
      '<p class="muted">请如实填写，安全部汇总后纳入年度培训计划。</p>' +
      '<div class="field"><label>工号</label><input class="input" id="qCode"></div>' +
      '<div class="field"><label>姓名</label><input class="input" id="qName"></div>' +
      '<div class="field"><label>本岗位能力差距（最需要提升的 1-3 项）</label><textarea class="input" id="qGap" rows="3"></textarea></div>' +
      '<div class="field"><label>希望开展的培训内容/形式建议</label><textarea class="input" id="qSug" rows="3"></textarea></div>' +
      '<button class="btn block" id="qBtn">提交问卷</button><div id="qMsg" class="m-msg"></div></div></div>';
    main.querySelector('#qBtn').onclick = function () {
      var code = main.querySelector('#qCode').value.trim();
      var name = main.querySelector('#qName').value.trim();
      var p = DB.all('people').filter(function (x) { return String(x.code) === code && x.name === name; })[0];
      var msg = main.querySelector('#qMsg');
      if (!p) { msg.className = 'm-msg err'; msg.textContent = '工号与姓名不匹配'; return; }
      DB.upsert('surveys', {
        year: year, personId: p.id,
        gap: main.querySelector('#qGap').value, suggest: main.querySelector('#qSug').value,
        submitTime: DB.now()
      });
      msg.className = 'm-msg ok'; msg.textContent = '提交成功，感谢参与！';
      main.querySelector('#qGap').value = ''; main.querySelector('#qSug').value = '';
    };
  };

  /* ================= 员工本人查询 ================= */
  V.myArchive = function (main) {
    if (DB.S.personId) { V.archive(main, DB.S.personId); return; }
    main.innerHTML = page('我的培训档案', '请输入工号与姓名验证身份', card('身份验证',
      '<div class="form-grid"><div class="field"><label>工号</label><input class="input" id="mCode"></div>' +
      '<div class="field"><label>姓名</label><input class="input" id="mName"></div></div>' +
      '<div class="row-gap"><button class="btn" id="mGo">查询我的档案</button></div>'));
    main.querySelector('#mGo').onclick = function () {
      var code = main.querySelector('#mCode').value.trim();
      var name = main.querySelector('#mName').value.trim();
      var p = DB.all('people').filter(function (x) { return String(x.code) === code && x.name === name; })[0];
      if (!p) { UI.toast('工号与姓名不匹配', 'err'); return; }
      DB.S.personId = p.id;
      V.archive(main, p.id);
    };
  };

  /* ================= 需求调研汇总 ================= */
  V.needSummary = function (main, year) {
    year = year || curYear();
    var needs = DB.all('needs').filter(function (n) { return Number(n.year) === year; });
    var sv = DB.all('surveys').filter(function (n) { return Number(n.year) === year; });
    var byDim = {};
    needs.forEach(function (n) { byDim[n.dimension] = (byDim[n.dimension] || 0) + 1; });
    var dims = Object.keys(byDim).map(function (k) { return { label: k, value: byDim[k] }; });
    var adopted = needs.filter(function (n) { return n.status === '已采纳'; }).length;
    var body = '<div class="kpi-grid four">' +
      kpi('需求条目', needs.length, '条') +
      kpi('员工问卷', sv.length, '份') +
      kpi('已采纳', adopted, '条') +
      kpi('未采纳', needs.filter(function (n) { return n.status === '未采纳'; }).length, '条') + '</div>' +
      '<div class="grid-2">' + card('需求来源维度分布', dims.length ? UI.barChart(dims) : '<div class="empty">暂无</div>') +
      card('员工问卷（最新 10 份）', '<table class="tbl mini"><thead><tr><th>填报人</th><th>能力差距</th><th>建议</th><th>时间</th></tr></thead><tbody>' +
        (sv.slice(-10).reverse().map(function (x) {
          return '<tr><td>' + esc(DB.personShort(x.personId)) + '</td><td>' + esc(x.gap) + '</td><td>' + esc(x.suggest) + '</td><td>' + esc(x.submitTime || '') + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="empty">暂无问卷</td></tr>') + '</tbody></table>') + '</div>' +
      '<div class="hint-box">手机问卷地址：<b>' + esc(location.origin + location.pathname + '#/survey/' + year) + '</b>（可生成二维码张贴）</div>' +
      card('需求清单', '<table class="tbl mini"><thead><tr><th>来源</th><th>维度</th><th>需求内容</th><th>涉及岗位</th><th>学时</th><th>状态</th><th>说明</th></tr></thead><tbody>' +
        (needs.map(function (n) {
          return '<tr data-need="' + esc(n.id) + '"><td>' + esc(n.source || '') + '</td><td>' + esc(n.dimension || '') + '</td><td>' + esc(n.content || '') + '</td>' +
            '<td>' + esc(DB.postName(n.postId) || '—') + '</td><td>' + esc(n.hours || '') + '</td><td>' + UI.tag(n.status || '待审议', n.status === '已采纳' ? 'green' : n.status === '未采纳' ? 'red' : 'amber') + '</td>' +
            '<td>' + esc(n.reason || '') + '</td></tr>';
        }).join('') || '<tr><td colspan="7" class="empty">暂无需求条目，点右上「新增需求」</td></tr>') + '</tbody></table>');
    main.innerHTML = page(year + ' 年度培训需求调研汇总', '汇总线上问卷与人工录入需求，采纳后转入年度计划', body,
      '<button class="btn ghost sm" id="qQR">问卷二维码</button><button class="btn sm" id="btnAddNeed">+ 新增需求</button>');
    main.querySelector('#btnAddNeed').onclick = function () {
      UI.openForm('needs', { year: year, status: '待审议', source: '年度调研' }, function () { V.needSummary(main, year); });
    };
    UI.$$('[data-need]', main).forEach(function (tr) {
      tr.onclick = function () { V.detail('needs', tr.getAttribute('data-need'), function () { V.needSummary(main, year); }); };
    });
    main.querySelector('#qQR').onclick = function () {
      var url = location.origin + location.pathname + '#/survey/' + year;
      UI.openModal({ title: '员工需求问卷二维码', size: 'sm', body: '<div class="qr-wrap">' + UI.qr(url) + '</div><p class="muted center">' + esc(url) + '</p>' });
    };
  };

  /* ================= 证据包 ================= */
  V.evidence = function (main) {
    var y = curYear();
    var items = [
      ['岗位任职标准清单', DB.all('posts').length, function () { exportPosts(); }],
      ['岗位—课程矩阵', DB.all('posts').length, function () { V.matrix(main); }],
      ['年度培训计划', DB.all('plans').filter(function (p) { return Number(p.year) === y; }).length, function () { printPlanSheet(); }],
      ['培训实施与归档记录', DB.all('sessions').length, function () { exportSessions(); }],
      ['培训需求调研', DB.all('needs').length + DB.all('surveys').length, function () { V.needSummary(main, y); }],
      ['班组安全活动记录', DB.all('activities').length, function () { printActivities(); }],
      ['外来人员与承包商教育', DB.all('visitors').length, function () { exportVisitors(); }],
      ['证书与复训台账', DB.all('certs').length, function () { exportCerts(); }],
      ['履职能力评估', DB.all('assessments').filter(function (a) { return Number(a.year) === y; }).length, function () { exportAssess(); }],
      ['一人一档', DB.all('people').length, function () { exportPeople(); }]
    ];
    var body = '<div class="hint-box">检查（含外部审核、应急管理部门检查）时按下列顺序取证，每项可一键导出或打印。</div>' +
      '<table class="tbl"><thead><tr><th style="width:44px">#</th><th>证据材料</th><th style="width:110px">在库数量</th><th style="width:160px">操作</th></tr></thead><tbody>' +
      items.map(function (it, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(it[0]) + '</td><td>' + it[1] + '</td><td><button class="btn ghost xs" data-ev="' + i + '">导出/打印</button></td></tr>';
      }).join('') + '</tbody></table>';
    main.innerHTML = page('证据包（5.4 证实材料）', '按 GB 45673 5.4.7 证实方法组织的检查资料目录', body);
    UI.$$('[data-ev]', main).forEach(function (b) {
      b.onclick = function () { items[Number(b.getAttribute('data-ev'))][2](); };
    });
  };
  function exportPosts() {
    UI.exportCSV('岗位任职标准_' + DB.today(), [
      { k: 'code', label: '岗位编号' }, { k: 'name', label: '岗位名称' }, { k: 'category', label: '类别' },
      { k: 'std_edu', label: '学历' }, { k: 'std_title', label: '职称/资格' }, { k: 'std_years', label: '年限' },
      { k: 'std_specialCert', label: '持证要求' }, { k: 'std_annualHours', label: '年度学时' },
      { k: 'std_knowledge', label: '知识' }, { k: 'std_skill', label: '技能' }, { k: 'std_emergency', label: '应急' }
    ], DB.all('posts'));
  }
  function exportSessions() {
    var rows = DB.all('sessions').map(function (s) {
      var lack = ['m_sign', 'm_paper', 'm_score', 'm_eval', 'm_photo'].filter(function (k) { return !s[k]; });
      return Object.assign({}, s, { closed: lack.length ? '未闭环' : '已闭环', cnt: (s.attend || []).length });
    });
    UI.exportCSV('培训实施记录_' + DB.today(), [
      { k: 'date', label: '日期' }, { k: 'title', label: '培训内容' }, { k: 'trainer', label: '主讲人' },
      { k: 'hours', label: '学时' }, { k: 'cnt', label: '参训人数' }, { k: 'closed', label: '归档状态' }
    ], rows);
  }
  function exportVisitors() {
    UI.exportCSV('外来人员教育台账_' + DB.today(), [
      { k: 'dateIn', label: '入厂日期' }, { k: 'unit', label: '单位' }, { k: 'head', label: '带队人' },
      { k: 'count', label: '人数' }, { k: 'purpose', label: '事由' }, { k: 'eduBy', label: '教育人' }, { k: 'noticeNo', label: '告知书编号' }
    ], DB.all('visitors'));
  }
  function exportCerts() {
    var rows = DB.all('certs').map(function (c) { return Object.assign({}, c, { p: DB.personShort(c.personId), st: certState(c).txt }); });
    UI.exportCSV('证书台账_' + DB.today(), [
      { k: 'p', label: '持证人' }, { k: 'type', label: '类型' }, { k: 'name', label: '项目' }, { k: 'no', label: '编号' },
      { k: 'authority', label: '发证机关' }, { k: 'expire', label: '有效期至' }, { k: 'st', label: '状态' }
    ], rows);
  }
  function exportAssess() {
    var rows = DB.all('assessments').map(function (a) {
      var c = assessCalc(a);
      return Object.assign({}, a, { p: DB.personShort(a.personId), std: c.std, duty: c.duty, ev: c.ev, total: c.total, level: c.level });
    });
    UI.exportCSV('履职能力评估_' + DB.today(), [
      { k: 'year', label: '年度' }, { k: 'p', label: '姓名' }, { k: 'std', label: '任职标准' }, { k: 'duty', label: '责任制' },
      { k: 'ev', label: '综合评价' }, { k: 'total', label: '总分' }, { k: 'level', label: '等级' }, { k: 'action', label: '结果应用' }
    ], rows);
  }
  function exportPeople() {
    var y = curYear(), hm = personHoursMap(y);
    var rows = DB.all('people').map(function (p) {
      return Object.assign({}, p, {
        dept: DB.deptName(p.deptId), post: DB.postName(p.postId),
        hours: hm[p.id] || 0, no: 'AQJY-' + y + '-' + (p.code || p.id),
        chk: forceCheck(p).items.join('；')
      });
    });
    UI.exportCSV('全员培训档案台账_' + DB.today(), [
      { k: 'no', label: '档案编号' }, { k: 'code', label: '工号' }, { k: 'name', label: '姓名' }, { k: 'dept', label: '部门' },
      { k: 'post', label: '岗位' }, { k: 'edu', label: '学历' }, { k: 'title', label: '职称' }, { k: 'hours', label: '年度学时' },
      { k: 'status', label: '状态' }, { k: 'chk', label: '缺项' }
    ], rows);
  }
  function printActivities() {
    var rows = DB.all('activities').slice(0, 100);
    var body = '<h1>班组安全活动记录</h1><table><thead><tr><th>日期</th><th>班组</th><th>主题</th><th>类别</th><th>实到/应到</th><th>主持人</th><th>抽查得分</th></tr></thead><tbody>' +
      rows.map(function (a) {
        return '<tr><td>' + esc(a.date) + '</td><td>' + esc(DB.deptName(a.teamId)) + '</td><td>' + esc(a.topic) + '</td><td>' + esc(a.category) + '</td><td>' + esc((a.actual || 0) + '/' + (a.should || 0)) + '</td><td>' + esc(a.host || '') + '</td><td>' + esc(a.score || '') + '</td></tr>';
      }).join('') + '</tbody></table>';
    UI.printHTML('班组安全活动记录', body);
  }

  /* ================= 品牌 ================= */
  function applyBrand() {
    var s = settings();
    var lg = document.getElementById('brandLogo');
    if (lg) lg.textContent = s.company.logo || '安';
    var t = document.getElementById('brandTitle');
    if (t) t.textContent = s.company.short ? s.company.short + ' · 安全教育和培训' : '安全教育和培训';
  }
  function applySync() {
    var d = document.getElementById('syncDot');
    if (!d) return;
    if (DB.S.cloud && DB.S.cloud.url) {
      d.textContent = '云端 ' + (DB.S.lastSync ? DB.S.lastSync.slice(11) : '');
      d.className = 'sync-dot on';
    } else {
      d.textContent = '本地';
      d.className = 'sync-dot';
    }
  }

  w.VIEWS = V;
  w.VIEWS.applyBrand = applyBrand;
  w.VIEWS.applySync = applySync;
  w.VIEWS.forceCheck = forceCheck;
  w.VIEWS.assessCalc = assessCalc;
  w.VIEWS.hoursOf = hoursOf;
  w.VIEWS.buildAlerts = buildAlerts;
  w.VIEWS.settings = V.settings;
})(window);
