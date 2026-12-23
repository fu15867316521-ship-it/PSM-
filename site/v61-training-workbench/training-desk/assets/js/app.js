/* =========================================================
   应用壳层：路由、导航、登录、角色权限
   ========================================================= */
(function (w) {
  'use strict';

  var NAV = [
    {
      group: '总览', items: [
        { key: 'dashboard', label: '工作台首页', icon: '▤', roles: ['admin', 'dept', 'team'] },
        { key: 'alerts', label: '预警中心', icon: '！', roles: ['admin', 'dept', 'team'] }
      ]
    },
    {
      group: '基础管理', items: [
        { key: 'people', label: '人员台账', icon: '人', roles: ['admin', 'dept'] },
        { key: 'org', label: '组织架构', icon: '组', roles: ['admin'] },
        { key: 'posts', label: '岗位任职标准', icon: '岗', roles: ['admin', 'dept'] },
        { key: 'courses', label: '课程库', icon: '课', roles: ['admin', 'dept'] }
      ]
    },
    {
      group: '培训运行', items: [
        { key: 'needs', label: '需求调研', icon: '需', roles: ['admin', 'dept'] },
        { key: 'plans', label: '年度计划', icon: '计', roles: ['admin', 'dept'] },
        { key: 'matrix', label: '岗位课程矩阵', icon: '阵', roles: ['admin', 'dept'] },
        { key: 'sessions', label: '实施与归档', icon: '实', roles: ['admin', 'dept', 'team'] },
        { key: 'activities', label: '班组安全活动', icon: '班', roles: ['admin', 'dept', 'team'] }
      ]
    },
    {
      group: '特定人员', items: [
        { key: 'specials', label: '三级/转岗教育', icon: '专', roles: ['admin', 'dept'] },
        { key: 'visitors', label: '外来人员教育', icon: '外', roles: ['admin', 'dept'] },
        { key: 'certs', label: '证书台账', icon: '证', roles: ['admin', 'dept'] }
      ]
    },
    {
      group: '评价与档案', items: [
        { key: 'assessments', label: '履职能力评估', icon: '评', roles: ['admin', 'dept'] },
        { key: 'archive', label: '一人一档', icon: '档', roles: ['admin', 'dept', 'team'] },
        { key: 'evidence', label: '证据包', icon: '证', roles: ['admin'] }
      ]
    },
    {
      group: '系统', items: [
        { key: 'clause', label: '标准条款对照', icon: '条', roles: ['admin', 'dept', 'team'] },
        { key: 'settings', label: '设置', icon: '⚙', roles: ['admin'] }
      ]
    }
  ];
  var ROLE_NAME = { admin: '管理员（安全部）', dept: '部门/车间培训员', team: '班组', emp: '员工本人' };

  var state = { role: localStorage.getItem('aqjy_role') || '', userName: localStorage.getItem('aqjy_user') || '', deptId: localStorage.getItem('aqjy_dept') || '' };

  function routes() {
    var h = location.hash.replace(/^#\/?/, '') || 'dashboard';
    var parts = h.split('/');
    return { key: parts[0], param: parts[1] || '' };
  }

  function renderNav() {
    var sb = document.getElementById('sidebar');
    var cur = routes().key;
    var html = '';
    if (!state.role) {
      sb.innerHTML = '<div class="nav-empty"><p>选择身份后可体验相应模块</p><button class="btn sm" id="navLogin">选择演示身份</button></div>';
      document.getElementById('navLogin').onclick = openLogin;
      return;
    }
    if (state.role === 'emp') {
      sb.innerHTML = '<div class="nav-group"><div class="nav-title">我的</div>' +
        '<a class="nav-item active" href="#/my">▤　我的培训档案</a></div>';
      return;
    }
    NAV.forEach(function (g) {
      var items = g.items.filter(function (it) { return it.roles.indexOf(state.role) >= 0; });
      if (!items.length) return;
      html += '<div class="nav-group"><div class="nav-title">' + g.group + '</div>' +
        items.map(function (it) {
          return '<a class="nav-item ' + (cur === it.key ? 'active' : '') + '" href="#/' + it.key + '"><i>' + it.icon + '</i>' + it.label + '</a>';
        }).join('') + '</div>';
    });
    sb.innerHTML = html;
  }

  function openLogin() {
    UI.openModal({
      title: '选择演示身份', size: 'md',
      body: '<div class="role-grid">' +
        ['admin', 'dept', 'team', 'emp'].map(function (r) {
          return '<label class="role-card" data-r="' + r + '"><input type="radio" name="role" value="' + r + '" ' + (state.role === r ? 'checked' : '') + '>' +
            '<b>' + ROLE_NAME[r] + '</b><span>' + ({ admin: '全量数据、设置与审批', dept: '本部门人员与培训业务', team: '本班组签到与活动记录', emp: '仅查看本人档案' })[r] + '</span></label>';
        }).join('') + '</div>' +
        '<div class="form-grid mt8"><div class="field"><label>姓名 / 标识</label><input class="input" id="lgName" value="' + UI.esc(state.userName) + '" placeholder="如：王安全"></div>' +
        '<div class="field full" id="lgDeptWrap" style="display:none"><label>所属部门</label><select class="input" id="lgDept">' +
        UI.deptOptions().map(function (o) { return '<option value="' + UI.esc(o.id) + '" ' + (state.deptId === o.id ? 'selected' : '') + '>' + UI.esc(o.label) + '</option>'; }).join('') +
        '</select></div></div>' +
        '<p class="muted mt8">公开演示 · 试填记录仅保存在当前浏览器，请使用示例资料。</p>',
      footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="lgOk">进入</button>',
      onMount: function (box) {
        function sync() {
          var r = (box.querySelector('input[name=role]:checked') || {}).value;
          box.querySelector('#lgDeptWrap').style.display = (r === 'dept' || r === 'team') ? '' : 'none';
          UI.$$('.role-card', box).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-r') === r); });
        }
        UI.$$('input[name=role]', box).forEach(function (i) { i.onchange = sync; });
        UI.$$('.role-card', box).forEach(function (c) {
          c.onclick = function () { c.querySelector('input').checked = true; sync(); };
        });
        sync();
        box.querySelector('#lgOk').onclick = function () {
          var r = (box.querySelector('input[name=role]:checked') || {}).value;
          if (!Object.prototype.hasOwnProperty.call(ROLE_NAME, r)) { UI.toast('请选择演示身份', 'err'); return; }
          state.role = r;
          state.userName = box.querySelector('#lgName').value || ROLE_NAME[r];
          state.deptId = box.querySelector('#lgDept') ? box.querySelector('#lgDept').value : '';
          localStorage.setItem('aqjy_role', state.role);
          localStorage.setItem('aqjy_user', state.userName);
          localStorage.setItem('aqjy_dept', state.deptId);
          DB.S.role = state.role; DB.S.userName = state.userName; DB.S.deptId = state.deptId; DB.S.personId = '';
          UI.closeModal();
          document.getElementById('userTag').textContent = ROLE_NAME[state.role] + ' · ' + state.userName;
          location.hash = state.role === 'emp' ? '#/my' : '#/dashboard';
          renderNav();
          route();
        };
      }
    });
  }

  function route() {
    var r = routes();
    var main = document.getElementById('main');
    UI.closeModal();

    // 公共页面（无需登录）
    if (r.key === 'sign') { document.body.classList.add('public'); VIEWS.signPage(main, r.param); return; }
    if (r.key === 'survey') { document.body.classList.add('public'); VIEWS.surveyPage(main, r.param); return; }
    document.body.classList.remove('public');

    if (!state.role) {
      main.innerHTML = '<div class="welcome"><h1>安全教育培训工作台</h1>' +
        '<p class="muted">GB 45673—2025 第 5.4 条 · 安全教育、培训和能力建设</p><p class="muted">公网演示 · 数据仅保存在当前浏览器</p>' +
        '<div class="welcome-grid">' +
        ['岗位任职标准', '需求调研', '年度计划与矩阵', '实施与归档', '班组安全活动', '特定人员专项', '履职能力评估', '一人一档'].map(function (t) {
          return '<div class="welcome-card">' + t + '</div>';
        }).join('') + '</div>' +
        '<button class="btn lg" id="wLogin">选择身份，进入演示</button></div>';
      main.querySelector('#wLogin').onclick = openLogin;
      return;
    }

    switch (r.key) {
      case 'my': VIEWS.myArchive(main); break;
      case 'dashboard': VIEWS.dashboard(main); break;
      case 'alerts': VIEWS.alerts(main); break;
      case 'people': VIEWS.list(main, 'people'); break;
      case 'posts': VIEWS.list(main, 'posts'); break;
      case 'courses': VIEWS.list(main, 'courses'); break;
      case 'plans': VIEWS.list(main, 'plans'); break;
      case 'sessions': VIEWS.list(main, 'sessions'); break;
      case 'activities': VIEWS.list(main, 'activities'); break;
      case 'visitors': VIEWS.list(main, 'visitors'); break;
      case 'specials': VIEWS.list(main, 'specials'); break;
      case 'certs': VIEWS.list(main, 'certs'); break;
      case 'assessments': VIEWS.list(main, 'assessments'); break;
      case 'needs': VIEWS.needSummary(main); break;
      case 'matrix': VIEWS.matrix(main); break;
      case 'archive': VIEWS.archive(main); break;
      case 'evidence': VIEWS.evidence(main); break;
      case 'clause': VIEWS.clause(main); break;
      case 'org': VIEWS.org(main); break;
      case 'settings': VIEWS.settings(main); break;
      default: VIEWS.dashboard(main);
    }
    renderNav();
    window.scrollTo(0, 0);
  }

  function boot() {
    VIEWS.applyBrand();
    document.getElementById('btnLogin').onclick = openLogin;
    if (state.role) {
      DB.S.role = state.role; DB.S.userName = state.userName; DB.S.deptId = state.deptId;
      document.getElementById('userTag').textContent = ROLE_NAME[state.role] + ' · ' + state.userName;
    }
    DB.init().then(function () {
      VIEWS.applyBrand();
      VIEWS.applySync();
      renderNav();
      route();
    }).catch(function (e) {
      document.getElementById('main').innerHTML = '<div class="welcome"><h1>初始化失败</h1><p class="muted">' + UI.esc(e.message) + '</p>' +
        '<button class="btn" onclick="location.reload()">重新加载</button></div>';
    });
    window.addEventListener('hashchange', route);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);