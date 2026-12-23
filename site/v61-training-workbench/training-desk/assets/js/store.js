/* =========================================================
   存储层：IndexedDB（离线）+ Supabase REST（云端共享，可选）
   ========================================================= */
(function (w) {
  'use strict';

  var DB_NAME = 'aqjy_workbench';
  var STORE = 'kv';
  var FALLBACK_KEY = 'aqjy_workbench_data';

  var S = {
    data: {},
    role: null,          // admin | dept | team | emp
    userName: '',
    deptId: '',
    personId: '',
    cloud: null,         // {url, key, bucket}
    lastSync: '',
    online: false,
    idb: null,
    useFallback: false,
    pending: {}
  };

  /* ---------------- 工具 ---------------- */
  function uid(p) {
    return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function now() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function today() { return now().slice(0, 10); }
  function daysBetween(a, b) {
    if (!a || !b) return 0;
    return Math.round((new Date(b) - new Date(a)) / 86400000);
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }

  /* ---------------- IndexedDB ---------------- */
  function openIDB() {
    return new Promise(function (res, rej) {
      if (!w.indexedDB) return rej(new Error('no idb'));
      var rq = indexedDB.open(DB_NAME, 1);
      rq.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      rq.onsuccess = function (e) { res(e.target.result); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function idbGet(key) {
    return new Promise(function (res, rej) {
      var tx = S.idb.transaction(STORE, 'readonly');
      var rq = tx.objectStore(STORE).get(key);
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function idbPut(key, val) {
    return new Promise(function (res, rej) {
      var tx = S.idb.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(val, key);
      tx.oncomplete = function () { res(true); };
      tx.onerror = function () { rej(tx.error); };
    });
  }
  function idbAll() {
    return new Promise(function (res, rej) {
      var tx = S.idb.transaction(STORE, 'readonly');
      var store = tx.objectStore(STORE);
      var out = {};
      var rq = store.openCursor();
      rq.onsuccess = function (e) {
        var c = e.target.result;
        if (c) { out[c.key] = c.value; c.continue(); } else { res(out); }
      };
      rq.onerror = function () { rej(rq.error); };
    });
  }

  /* ---------------- 云端（Supabase REST） ---------------- */
  function cloudHeaders(extra) {
    var h = {
      'apikey': S.cloud.key,
      'Authorization': 'Bearer ' + S.cloud.key,
      'Content-Type': 'application/json'
    };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function cloudPull() {
    if (!S.cloud || !S.cloud.url) return Promise.resolve(false);
    var url = S.cloud.url.replace(/\/$/, '') + '/rest/v1/app_kv?select=key,value';
    return fetch(url, { headers: cloudHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        if (!rows || !rows.length) return false;
        rows.forEach(function (row) { if (row.value !== undefined && row.value !== null) S.data[row.key] = row.value; });
        S.lastSync = now();
        return true;
      });
  }
  function cloudPush(key) {
    if (!S.cloud || !S.cloud.url) return Promise.resolve(false);
    var url = S.cloud.url.replace(/\/$/, '') + '/rest/v1/app_kv';
    var body = JSON.stringify([{ key: key, value: S.data[key], updated_at: new Date().toISOString() }]);
    return fetch(url, {
      method: 'POST',
      headers: cloudHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: body
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      S.lastSync = now();
      return true;
    });
  }
  function pushAll() {
    var keys = Object.keys(S.data);
    return Promise.all(keys.map(function (k) { return cloudPush(k).catch(function () { return false; }); }));
  }

  /* ---------------- 本地持久化 ---------------- */
  function persist(key) {
    var val = S.data[key];
    if (S.idb && !S.useFallback) {
      return idbPut(key, val).catch(function () {
        S.useFallback = true;
        return fallbackWrite(key, val);
      });
    }
    return Promise.resolve(fallbackWrite(key, val));
  }
  function fallbackWrite(key, val) {
    try {
      var all = JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}');
      all[key] = val;
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(all));
    } catch (e) { console.warn('本地存储写入失败', e); }
  }
  function readFallback() {
    try { return JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}'); } catch (e) { return {}; }
  }

  /* ---------------- 初始化 ---------------- */
  function seedIfEmpty() {
    if (!S.data.settings) {
      S.data.settings = JSON.parse(JSON.stringify(w.SCHEMA.DEFAULT_SETTINGS));
      persist('settings');
    }
    if (!S.data.org) {
      S.data.org = JSON.parse(JSON.stringify(w.SCHEMA.DEFAULT_ORG));
      persist('org');
    }
    if (!S.data.posts || !S.data.posts.length) {
      S.data.posts = w.SCHEMA.POST_LIB.map(function (r, i) {
        return {
          id: 'P' + (i + 1), code: r[0], name: r[1], category: r[2], isKey: !!r[3],
          duty: r[5], tasks: '', std_major: '', std_edu: (r[2] === '操作岗位' || r[2] === '特种作业' || r[2] === '特种设备') ? '高中' : '大专',
          std_title: r[4], std_years: 0, std_specialCert: r[4].indexOf('持') >= 0 ? r[4] : '',
          std_annualHours: 20, std_knowledge: '', std_skill: '', std_emergency: '', std_physical: '', std_contra: ''
        };
      });
      persist('posts');
    }
    if (!S.data.courses || !S.data.courses.length) {
      S.data.courses = w.SCHEMA.COURSE_LIB.map(function (r, i) {
        return { id: 'C' + (i + 1), code: r[0], name: r[1], type: r[2], hours: r[3], method: r[4], goal: r[5], content: '' };
      });
      persist('courses');
    }
    w.SCHEMA.COLL_KEYS.forEach(function (k) {
      if (!S.data[k]) S.data[k] = [];
    });
    if (!S.data.matrix) S.data.matrix = {};
  }

  function init() {
    return openIDB().then(function (db) {
      S.idb = db;
      return idbAll();
    }).catch(function () {
      S.useFallback = true;
      return readFallback();
    }).then(function (all) {
      S.data = all || {};
      seedIfEmpty();
    });
  }

  /* ---------------- 读写 API ---------------- */
  function get(key) { return S.data[key]; }
  function all(key) { return Array.isArray(S.data[key]) ? S.data[key] : []; }
  function set(key, val) {
    S.data[key] = val;
    persist(key);
    if (S.cloud && S.cloud.url) cloudPush(key).catch(function () { });
    return val;
  }
  function upsert(key, rec) {
    var list = all(key).slice();
    if (!rec.id) { rec.id = uid(key.slice(0, 2)); rec._created = now(); }
    rec._updated = now();
    var i = -1;
    for (var j = 0; j < list.length; j++) if (list[j].id === rec.id) { i = j; break; }
    if (i >= 0) list[i] = rec; else list.push(rec);
    set(key, list);
    return rec;
  }
  function remove(key, id) {
    set(key, all(key).filter(function (r) { return r.id !== id; }));
  }
  function byId(key, id) {
    var list = all(key);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------------- 名称解析 ---------------- */
  function dept(id) {
    var o = S.data.org || { depts: [] };
    for (var i = 0; i < o.depts.length; i++) if (o.depts[i].id === id) return o.depts[i];
    return null;
  }
  function deptName(id) { var d = dept(id); return d ? d.name : ''; }
  function deptPath(id) {
    var names = [], guard = 0, d = dept(id);
    while (d && guard++ < 10) { names.unshift(d.name); d = dept(d.parentId); }
    return names.join(' / ');
  }
  function areaName(id) {
    var o = S.data.org || { areas: [] };
    for (var i = 0; i < (o.areas || []).length; i++) if (o.areas[i].id === id) return o.areas[i].name;
    return '';
  }
  function post(id) { return byId('posts', id); }
  function postName(id) { var p = post(id); return p ? p.name : ''; }
  function person(id) { return byId('people', id); }
  function personName(id) {
    var p = person(id);
    return p ? (p.name + (p.code ? '（' + p.code + '）' : '')) : '';
  }
  function personShort(id) { var p = person(id); return p ? p.name : ''; }
  function teamList() {
    var o = S.data.org || { depts: [] };
    return (o.depts || []).filter(function (d) { return d.type === '班组'; });
  }
  function childDepts(id) {
    var o = S.data.org || { depts: [] };
    var out = [];
    (function walk(pid, depth) {
      (o.depts || []).forEach(function (d) {
        if (d.parentId === pid) { out.push({ d: d, depth: depth }); walk(d.id, depth + 1); }
      });
    })(id, 0);
    return out;
  }

  /* ---------------- 示例数据 ---------------- */
  function loadDemo() {
    var surnames = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨';
    var given = '强军伟磊洋勇涛明超辉鹏刚建国东海峰亮斌';
    var depts = [['D2', '安全环保部'], ['D4', '合成车间'], ['D8', '储运车间']];
    var posts = all('posts');
    var people = [];
    for (var i = 0; i < 36; i++) {
      var d = depts[i % 3];
      var p = posts[i % posts.length];
      var team = teamList()[i % Math.max(1, teamList().length)];
      people.push({
        id: 'U' + (i + 1),
        code: 'A' + (1001 + i),
        name: surnames[i % surnames.length] + given[i % given.length] + (i % 2 ? '' : '华'),
        gender: i % 4 === 0 ? '女' : '男',
        birth: (1970 + (i % 25)) + '-' + ('0' + (1 + i % 12)).slice(-2),
        id4: String(1000 + i * 7).slice(-4),
        deptId: d[0],
        areaId: 'A' + (1 + i % 4),
        postId: p.id,
        employType: i % 11 === 0 ? '劳务派遣' : '正式',
        hireDate: (2015 + i % 9) + '-' + ('0' + (1 + i % 12)).slice(-2) + '-01',
        edu: ['高中', '中专/技校', '大专', '本科'][i % 4],
        major: ['化工工艺', '化工机械', '安全工程', '电气自动化'][i % 4],
        title: ['无', '员级', '助理级', '中级'][i % 4],
        certs: i % 3 === 0 ? '低压电工' : '',
        phone: '139' + String(10000000 + i * 137).slice(0, 8),
        status: '在岗',
        leaveDate: '',
        remark: '',
        teamId: team ? team.id : ''
      });
    }
    set('people', people);

    var plans = [], sessions = [], certs = [], assessments = [], specials = [], activities = [], visitors = [];
    var year = new Date().getFullYear();
    for (var m = 1; m <= 6; m++) {
      var pl = {
        id: 'PL' + m, code: 'PX-' + year + '-' + ('0' + m).slice(-2),
        name: ['安全生产法律法规与制度', '岗位操作规程与工艺指标', '特殊作业许可与监护', '应急处置与空气呼吸器', '典型事故案例警示', '消防设施使用与疏散'][m - 1],
        category: m === 4 ? '专项' : '日常再培训', year: year,
        objType: '全员', postIds: '', personIds: '', hours: [4, 6, 6, 6, 2, 4][m - 1],
        method: ['授课', '授课', '授课', '实操', '授课', '实操'][m - 1],
        trainer: ['王安全', '李工艺', '张工', '赵应急', '王安全', '刘消防'][m - 1],
        month: m, deptId: 'D2', budget: 2000, assess: '笔试+实操', status: m <= 3 ? '已完成' : '未开始'
      };
      plans.push(pl);
      if (m <= 3) {
        var att = people.slice(0, 20 + m * 4).map(function (x) { return x.id; });
        sessions.push({
          id: 'SS' + m, title: pl.name, planId: pl.id, date: year + '-' + ('0' + m).slice(-2) + '-15',
          place: '培训中心', trainer: pl.trainer, attend: att, hours: pl.hours, passLine: 80,
          m_sign: true, m_paper: true, m_score: true, m_eval: true, m_photo: true,
          m_notice: false, m_ppt: false, m_summary: false,
          eval_reaction: 92, eval_learning: 88, eval_behavior: 85, eval_result: 80,
          summary: '按计划完成，参训人员考核合格。', scores: {}
        });
      }
    }
    set('plans', plans);
    set('sessions', sessions);

    people.slice(0, 12).forEach(function (p, i) {
      if (i % 3 === 0) {
        certs.push({
          id: 'CT' + i, personId: p.id, type: i % 2 ? '特种作业操作证' : '特种设备作业人员证',
          name: i % 2 ? '低压电工作业' : '叉车司机', no: 'T' + (2020000 + i),
          authority: '市应急管理局', issue: (year - 2) + '-05-10',
          expire: i % 4 === 0 ? (year + 1) + '-05-09' : (year - 1) + '-05-09',
          reviewCycle: 36, remark: ''
        });
      }
    });
    set('certs', certs);

    people.slice(0, 10).forEach(function (p, i) {
      assessments.push({
        id: 'AS' + i, year: year, personId: p.id,
        stdFail: i % 4 === 0 ? 1 : 0, stdBonus: 0, dutyRef: 85 + (i % 3) * 5,
        e_self: 90, e_leader: 85, e_dept: 82, e_peer: 88, peerCount: 10,
        action: i % 4 === 0 ? '再培训' : '无', approver: '王安全', remark: ''
      });
    });
    set('assessments', assessments);

    people.slice(20, 26).forEach(function (p, i) {
      specials.push({
        id: 'SP' + i, type: i < 3 ? '三级教育' : '转岗教育', personId: p.id,
        startDate: year + '-0' + (1 + i % 6) + '-05',
        s1_date: year + '-0' + (1 + i % 6) + '-06', s1_hours: 24, s1_by: '王安全', s1_score: 92,
        s2_date: i < 3 ? year + '-0' + (1 + i % 6) + '-07' : '', s2_hours: i < 3 ? 24 : 0, s2_by: i < 3 ? '李车间' : '', s2_score: i < 3 ? 88 : '',
        s3_date: i < 2 ? year + '-0' + (1 + i % 6) + '-08' : '', s3_hours: i < 2 ? 24 : 0, s3_by: i < 2 ? '张班长' : '', s3_score: i < 2 ? 90 : '',
        mentor: i < 2 ? '张班长' : '', mentorEval: i < 2 ? '能独立操作' : '',
        onboardBy: i < 2 ? '李主任' : '', onboardTime: i < 2 ? year + '-0' + (1 + i % 6) + '-09' : '',
        status: i < 2 ? '已完成' : '进行中', remark: ''
      });
    });
    set('specials', specials);

    teamList().forEach(function (t, ti) {
      for (var k = 0; k < 3; k++) {
        activities.push({
          id: 'AC' + ti + k, teamId: t.id, date: year + '-' + ('0' + (k + 1)).slice(-2) + '-10',
          host: '张班长', category: ['事故案例', '操作规程', '应急处置'][k],
          topic: ['同行业泄漏事故复盘', '本岗位操作规程对照', '空气呼吸器佩戴演练'][k],
          should: 12, actual: 11 - k, absentIds: '', content: '按主题组织学习并讨论。',
          issues: '个别人员对应急处置步骤不熟', fixes: '下月重复演练', photo: '',
          score: 95 - k * 3, leaderName: ti === 0 ? '李主任' : '', leaderRole: ti === 0 ? '车间主任' : '', remark: ''
        });
      }
    });
    set('activities', activities);

    visitors.push({
      id: 'VS1', unit: '××设计院', head: '刘工', count: 4, purpose: '参观',
      dateIn: year + '-03-12', dateOut: year + '-03-12', escort: '王安全', eduBy: '王安全',
      content: '厂区禁令、禁火区范围、行走路线、应急集合点、陪同要求', noticeNo: 'GZ-' + year + '-001', remark: ''
    });
    set('visitors', visitors);
    return true;
  }

  function clearAll() {
    S.data = {};
    try { localStorage.removeItem(FALLBACK_KEY); } catch (e) { }
    if (S.idb) {
      var tx = S.idb.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
    }
    seedIfEmpty();
  }

  w.DB = {
    S: S, init: init, get: get, all: all, set: set, upsert: upsert, remove: remove, byId: byId,
    deptName: deptName, deptPath: deptPath, areaName: areaName, postName: postName, post: post,
    person: person, personName: personName, personShort: personShort, teamList: teamList, childDepts: childDepts,
    uid: uid, now: now, today: today, daysBetween: daysBetween, num: num,
    loadDemo: loadDemo, clearAll: clearAll, cloudPull: function () { return cloudPull(); },
    pushAll: pushAll, persist: persist, cloudPush: cloudPush
  };
})(window);