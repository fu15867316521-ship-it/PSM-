/* =========================================================
   UI 基础组件：弹窗、表单引擎、表格引擎、导出、打印、二维码
   ========================================================= */
(function (w) {
  'use strict';

  var UI = {};

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstChild;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- toast ---------- */
  function toast(msg, type) {
    var wrap = document.getElementById('toastWrap');
    var t = el('<div class="toast ' + (type || '') + '">' + esc(msg) + '</div>');
    wrap.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2200);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2600);
  }

  /* ---------- modal ---------- */
  function openModal(opts) {
    var mask = document.getElementById('modalMask');
    var box = document.getElementById('modal');
    var size = opts.size || 'md';
    box.className = 'modal ' + size;
    box.innerHTML =
      '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3>' +
      '<button class="icon-btn" data-close>×</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.footer === false ? '' : '<div class="modal-foot">' + (opts.footer || '<button class="btn" data-close>关闭</button>') + '</div>');
    mask.classList.add('show');
    $$('[data-close]', box).forEach(function (b) { b.onclick = closeModal; });
    if (opts.onMount) opts.onMount(box);
    return box;
  }
  function closeModal() {
    document.getElementById('modalMask').classList.remove('show');
    document.getElementById('modal').innerHTML = '';
  }
  function confirmBox(msg, onOk, okText) {
    openModal({
      title: '请确认', size: 'sm',
      body: '<p class="confirm-txt">' + esc(msg) + '</p>',
      footer: '<button class="btn ghost" data-close>取消</button><button class="btn danger" id="btnOk">' + esc(okText || '确定') + '</button>',
      onMount: function (box) {
        box.querySelector('#btnOk').onclick = function () { closeModal(); onOk(); };
      }
    });
  }

  /* ---------- 选择器 ---------- */
  function openPicker(opt) {
    var items = opt.items || [];
    var sel = (opt.selected || []).slice();
    var kw = '';
    var box = openModal({
      title: opt.title || '选择', size: 'md',
      body: '<div class="pick-wrap"><input class="input" id="pickSearch" placeholder="输入关键词筛选…">' +
        '<div class="pick-list" id="pickList"></div></div>',
      footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="pickOk">确定（<span id="pickCnt">' + sel.length + '</span>）</button>',
      onMount: function (b) {
        function draw() {
          var k = kw.trim().toLowerCase();
          var list = items.filter(function (it) {
            return !k || (it.label + ' ' + (it.sub || '')).toLowerCase().indexOf(k) >= 0;
          });
          b.querySelector('#pickList').innerHTML = list.map(function (it) {
            var on = sel.indexOf(it.id) >= 0;
            return '<label class="pick-row ' + (on ? 'on' : '') + '">' +
              '<input type="checkbox" value="' + esc(it.id) + '" ' + (on ? 'checked' : '') + '>' +
              '<span class="pick-label">' + esc(it.label) + '</span>' +
              '<span class="pick-sub">' + esc(it.sub || '') + '</span></label>';
          }).join('') || '<div class="empty">无可选项</div>';
          $$('#pickList input', b).forEach(function (cb) {
            cb.onchange = function () {
              var id = cb.value;
              if (opt.multi === false) {
                sel = [id];
                $$('#pickList input', b).forEach(function (o) { if (o !== cb) o.checked = false; });
                $$('#pickList .pick-row', b).forEach(function (r) { r.classList.remove('on'); });
                cb.parentNode.classList.add('on');
              } else {
                if (cb.checked) { if (sel.indexOf(id) < 0) sel.push(id); }
                else sel = sel.filter(function (x) { return x !== id; });
                cb.parentNode.classList.toggle('on', cb.checked);
              }
              b.querySelector('#pickCnt').textContent = sel.length;
            };
          });
        }
        b.querySelector('#pickSearch').oninput = function () { kw = this.value; draw(); };
        draw();
        b.querySelector('#pickOk').onclick = function () {
          closeModal();
          if (opt.onOk) opt.onOk(opt.multi === false ? (sel[0] || '') : sel);
        };
      }
    });
    setTimeout(function () { var s = box.querySelector('#pickSearch'); if (s) s.focus(); }, 50);
  }

  /* ---------- 表单引擎 ---------- */
  function deptOptions() {
    var out = [];
    (DB.S.data.org.depts || []).forEach(function (d) {
      var depth = 0, p = d.parentId, guard = 0;
      while (p && guard++ < 10) {
        depth++;
        var pd = (DB.S.data.org.depts || []).filter(function (x) { return x.id === p; })[0];
        p = pd ? pd.parentId : '';
      }
      out.push({ id: d.id, label: new Array(depth + 1).join('　') + d.name, sub: d.type });
    });
    return out;
  }

  function fieldHtml(f, rec) {
    var v = rec[f.k];
    if (v === undefined || v === null) v = '';
    var id = 'f_' + f.k;
    var wide = (f.type === 'textarea' || f.w === 0) ? ' full' : '';
    var h = '<div class="field' + wide + '" data-k="' + f.k + '"><label>' + esc(f.label) +
      (f.req ? '<i class="req">*</i>' : '') + '</label>';

    switch (f.type) {
      case 'textarea':
        h += '<textarea class="input" id="' + id + '" rows="3" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
        break;
      case 'select':
        h += '<select class="input" id="' + id + '"><option value="">请选择</option>' +
          (f.opts || []).map(function (o) {
            return '<option value="' + esc(o) + '" ' + (String(v) === String(o) ? 'selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        break;
      case 'checkbox':
        h += '<label class="chk"><input type="checkbox" id="' + id + '" ' + (v ? 'checked' : '') + '> <span>已完成/具备</span></label>';
        break;
      case 'dept':
        h += '<select class="input" id="' + id + '"><option value="">请选择</option>' +
          deptOptions().map(function (o) {
            return '<option value="' + esc(o.id) + '" ' + (v === o.id ? 'selected' : '') + '>' + esc(o.label) + '</option>';
          }).join('') + '</select>';
        break;
      case 'area':
        h += '<select class="input" id="' + id + '"><option value="">请选择</option>' +
          ((DB.S.data.org.areas || []).map(function (o) {
            return '<option value="' + esc(o.id) + '" ' + (v === o.id ? 'selected' : '') + '>' + esc(o.name) + '</option>';
          }).join('')) + '</select>';
        break;
      case 'post':
        h += '<select class="input" id="' + id + '"><option value="">请选择</option>' +
          DB.all('posts').map(function (p) {
            return '<option value="' + esc(p.id) + '" ' + (v === p.id ? 'selected' : '') + '>' + esc(p.name) + '</option>';
          }).join('') + '</select>';
        break;
      case 'person':
      case 'people':
      case 'posts': {
        var multi = f.type !== 'person';
        var cv = multi ? (Array.isArray(v) ? v : (v ? [v] : [])) : (v ? [v] : []);
        var label = '';
        if (f.type === 'posts') label = cv.map(function (x) { return DB.postName(x); }).filter(Boolean).join('、');
        else label = cv.map(function (x) { return DB.personShort(x); }).filter(Boolean).join('、');
        h += '<div class="picker-field" data-type="' + f.type + '" data-multi="' + (multi ? 1 : 0) + '">' +
          '<button type="button" class="input picker-btn" id="' + id + '">' + (label ? esc(label) : '<span class="ph">点击选择</span>') + '</button>' +
          '<input type="hidden" id="' + id + '_v" value="' + esc(JSON.stringify(cv)) + '"></div>';
        break;
      }
      case 'plan':
        h += '<select class="input" id="' + id + '"><option value="">请选择</option>' +
          DB.all('plans').map(function (p) {
            return '<option value="' + esc(p.id) + '" ' + (v === p.id ? 'selected' : '') + '>' + esc((p.code || '') + ' ' + (p.name || '')) + '</option>';
          }).join('') + '</select>';
        break;
      case 'number':
        h += '<input class="input" type="number" id="' + id + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '">';
        break;
      case 'date':
        h += '<input class="input" type="date" id="' + id + '" value="' + esc(v) + '">';
        break;
      default:
        h += '<input class="input" type="text" id="' + id + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '">';
    }
    h += '</div>';
    return h;
  }

  function openForm(collKey, rec, onSaved) {
    var def = SCHEMA.COLLS[collKey];
    var record = rec ? JSON.parse(JSON.stringify(rec)) : {};
    var body = '<div class="form-grid">' + def.fields.map(function (f) { return fieldHtml(f, record); }).join('') + '</div>';
    openModal({
      title: (rec && rec.id ? '编辑' : '新增') + def.single,
      size: 'lg',
      body: body,
      footer: '<button class="btn ghost" data-close>取消</button><button class="btn" id="btnSave">保存</button>',
      onMount: function (box) {
        $$('.picker-field', box).forEach(function (pf) {
          var type = pf.getAttribute('data-type');
          var multi = pf.getAttribute('data-multi') === '1';
          var btn = pf.querySelector('.picker-btn');
          var hidden = pf.querySelector('input[type=hidden]');
          btn.onclick = function () {
            var items, title;
            if (type === 'posts') {
              items = DB.all('posts').map(function (p) { return { id: p.id, label: p.name, sub: p.category }; });
              title = '选择岗位';
            } else {
              items = DB.all('people').map(function (p) {
                return { id: p.id, label: p.name, sub: (p.code || '') + ' ' + DB.deptName(p.deptId) + ' ' + DB.postName(p.postId) };
              });
              title = '选择人员（' + items.length + '人）';
            }
            var cur = [];
            try { cur = JSON.parse(hidden.value || '[]'); } catch (e) { }
            openPicker({
              title: title, items: items, selected: cur, multi: multi,
              onOk: function (v) {
                var arr = multi ? v : (v ? [v] : []);
                hidden.value = JSON.stringify(arr);
                var txt = arr.map(function (x) { return type === 'posts' ? DB.postName(x) : DB.personShort(x); }).filter(Boolean).join('、');
                btn.innerHTML = txt ? esc(txt) : '<span class="ph">点击选择</span>';
              }
            });
          };
        });

        box.querySelector('#btnSave').onclick = function () {
          var out = {}, missing = [];
          def.fields.forEach(function (f) {
            var id = 'f_' + f.k;
            var node = box.querySelector('#' + id);
            var v = '';
            if (f.type === 'checkbox') v = node.checked;
            else if (f.type === 'person' || f.type === 'people' || f.type === 'posts') {
              try { v = JSON.parse((box.querySelector('#' + id + '_v') || {}).value || '[]'); } catch (e) { v = []; }
              if (f.type === 'person') v = v[0] || '';
            } else if (f.type === 'number') v = node.value === '' ? '' : Number(node.value);
            else v = node.value;
            if (f.req && (v === '' || v === null || (Array.isArray(v) && !v.length))) missing.push(f.label);
            out[f.k] = v;
          });
          if (missing.length) { toast('请填写：' + missing.join('、'), 'err'); return; }
          out.id = record.id || '';
          if (record._created) out._created = record._created;
          var saved = DB.upsert(collKey, out);
          closeModal();
          toast('已保存');
          if (onSaved) onSaved(saved);
        };
      }
    });
  }

  /* ---------- 表格引擎 ---------- */
  var tableState = {};
  function renderTable(opt) {
    var key = opt.key || 'tbl';
    var st = tableState[key] || (tableState[key] = { page: 1, kw: '', filters: {}, sort: null, dir: 1 });
    if (opt.reset) { st.page = 1; st.kw = ''; st.filters = {}; }
    var cols = opt.cols;
    var rows = opt.rows.slice();
    Object.keys(st.filters).forEach(function (k) {
      var v = st.filters[k];
      if (v) rows = rows.filter(function (r) { return String(r[k]) === String(v); });
    });
    if (st.kw) {
      var k = st.kw.toLowerCase();
      rows = rows.filter(function (r) {
        return (opt.search || []).some(function (f) { return String(r[f] || '').toLowerCase().indexOf(k) >= 0; });
      });
    }
    if (st.sort) {
      rows.sort(function (a, b) {
        var x = a[st.sort], y = b[st.sort];
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * st.dir;
        return String(x || '').localeCompare(String(y || ''), 'zh') * st.dir;
      });
    }
    var total = rows.length;
    var ps = opt.pageSize || 50;
    var pages = Math.max(1, Math.ceil(total / ps));
    if (st.page > pages) st.page = pages;
    var pageRows = rows.slice((st.page - 1) * ps, st.page * ps);

    var filterHtml = (opt.filters || []).map(function (f) {
      var field = f[0], label = f[1], opts2 = f[2];
      if (!opts2) {
        var seen = {}, vals = [];
        opt.rows.forEach(function (r) {
          var v = r[field];
          if (v === '' || v === undefined || v === null) return;
          if (!seen[v]) { seen[v] = 1; vals.push(v); }
        });
        opts2 = vals.map(function (v) { return [v, f[3] ? f[3](v) : v]; });
      }
      return '<select class="input sm" data-filter="' + field + '"><option value="">' + esc(label) + '：全部</option>' +
        opts2.map(function (o) {
          var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
          return '<option value="' + esc(val) + '" ' + (String(st.filters[field]) === String(val) ? 'selected' : '') + '>' + esc(lab) + '</option>';
        }).join('') + '</select>';
    }).join('');

    var head = cols.map(function (c) {
      var arrow = st.sort === c.k ? (st.dir > 0 ? ' ▲' : ' ▼') : '';
      return '<th style="' + (c.w ? 'min-width:' + c.w + 'px' : '') + '" data-sort="' + c.k + '">' + esc(c.label) + arrow + '</th>';
    }).join('');

    var bodyHtml = pageRows.map(function (r) {
      var tds = cols.map(function (c) {
        var v = c.fmt ? c.fmt(r) : r[c.k];
        if (v === undefined || v === null) v = '';
        return '<td>' + (c.raw ? v : esc(v)) + '</td>';
      }).join('');
      return '<tr data-id="' + esc(r.id) + '">' + tds + (opt.rowActions ? '<td class="ops">' + opt.rowActions(r) + '</td>' : '') + '</tr>';
    }).join('') || '<tr><td colspan="' + (cols.length + 1) + '" class="empty">暂无数据</td></tr>';

    var html =
      '<div class="tbl-tools">' +
      '<input class="input sm search" placeholder="搜索…" value="' + esc(st.kw) + '" data-kw>' +
      filterHtml +
      '<div class="grow"></div>' +
      '<button class="btn ghost sm" data-export>导出 Excel</button>' +
      (opt.onAdd ? '<button class="btn sm" data-add>+ ' + esc(opt.addLabel || '新增') + '</button>' : '') +
      '</div>' +
      '<div class="tbl-scroll"><table class="tbl"><thead><tr>' + head + (opt.rowActions ? '<th>操作</th>' : '') + '</tr></thead><tbody>' + bodyHtml + '</tbody></table></div>' +
      '<div class="tbl-foot"><span>共 ' + total + ' 条 · 第 ' + st.page + '/' + pages + ' 页</span>' +
      '<div class="pager"><button class="btn ghost sm" data-pg="-1" ' + (st.page <= 1 ? 'disabled' : '') + '>上一页</button>' +
      '<button class="btn ghost sm" data-pg="1" ' + (st.page >= pages ? 'disabled' : '') + '>下一页</button></div></div>';

    var container = opt.container;
    container.innerHTML = html;

    container.querySelector('[data-kw]').oninput = function () {
      st.kw = this.value; st.page = 1; renderTable(opt);
    };
    $$('[data-filter]', container).forEach(function (s) {
      s.onchange = function () { st.filters[s.getAttribute('data-filter')] = s.value; st.page = 1; renderTable(opt); };
    });
    $$('th[data-sort]', container).forEach(function (th) {
      th.onclick = function () {
        var k2 = th.getAttribute('data-sort');
        if (st.sort === k2) st.dir = -st.dir; else { st.sort = k2; st.dir = 1; }
        renderTable(opt);
      };
    });
    $$('[data-pg]', container).forEach(function (b) {
      b.onclick = function () { st.page += Number(b.getAttribute('data-pg')); renderTable(opt); };
    });
    var addBtn = container.querySelector('[data-add]');
    if (addBtn) addBtn.onclick = function () { opt.onAdd(); };
    container.querySelector('[data-export]').onclick = function () {
      exportCSV(opt.exportName || '导出', cols.filter(function (c) { return !c.noExport; }), rows);
    };
    $$('tbody tr[data-id]', container).forEach(function (tr) {
      tr.onclick = function (e) {
        if (e.target.closest('button')) return;
        var rec = opt.rows.filter(function (r) { return r.id === tr.getAttribute('data-id'); })[0];
        if (rec && opt.onRow) opt.onRow(rec);
      };
    });
    return st;
  }

  /* ---------- 导出 ---------- */
  function exportCSV(name, cols, rows) {
    var head = cols.map(function (c) { return '"' + String(c.label).replace(/"/g, '""') + '"'; }).join(',');
    var lines = rows.map(function (r) {
      return cols.map(function (c) {
        var v = c.fmt ? c.fmt(r) : r[c.k];
        if (v === undefined || v === null) v = '';
        v = String(v).replace(/<[^>]+>/g, '').replace(/"/g, '""');
        return '"' + v + '"';
      }).join(',');
    });
    var csv = '\ufeff' + [head].concat(lines).join('\r\n');
    download(name + '.csv', csv, 'text/csv;charset=utf-8');
  }
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/octet-stream' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- 打印 ---------- */
  function printHTML(title, body, extraCss) {
    var css = '@page{size:A4;margin:14mm 12mm;}body{font-family:"Microsoft YaHei","微软雅黑",sans-serif;color:#111;font-size:12px;line-height:1.6;}' +
      'h1{font-size:18px;text-align:center;margin:0 0 4px;}h2{font-size:14px;margin:14px 0 6px;border-left:3px solid #0b3a67;padding-left:6px;}' +
      'table{width:100%;border-collapse:collapse;margin:6px 0;}th,td{border:1px solid #333;padding:4px 6px;font-size:11px;vertical-align:top;}' +
      'th{background:#eef2f7;font-weight:600;text-align:left;} .sub{text-align:center;color:#555;font-size:11px;margin-bottom:8px;}' +
      '.kv{display:flex;flex-wrap:wrap;gap:4px 18px;} .kv div{min-width:30%;} .sign{margin-top:26px;display:flex;justify-content:space-between;}' +
      '.sign div{border-top:1px solid #333;padding-top:4px;width:30%;text-align:center;font-size:11px;} .muted{color:#666;}' +
      (extraCss || '');
    var doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
    var iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    var d = iframe.contentWindow.document;
    d.open(); d.write(doc); d.close();
    setTimeout(function () {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(function () { iframe.remove(); }, 1500);
    }, 350);
  }

  /* ---------- 二维码 ---------- */
  function qr(text) {
    try {
      if (!w.qrcode) return '<div class="muted">二维码库未加载</div>';
      var q = w.qrcode(0, 'M');
      q.addData(text);
      q.make();
      return q.createImgTag(4, 8);
    } catch (e) {
      return '<div class="muted">二维码生成失败</div>';
    }
  }

  function tag(text, cls) { return '<span class="tag ' + (cls || '') + '">' + esc(text) + '</span>'; }

  function barChart(data, opt) {
    opt = opt || {};
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    return '<div class="bars">' + data.map(function (d) {
      var pct = Math.max(2, Math.round(d.value / max * 100));
      return '<div class="bar-row"><span class="bar-label">' + esc(d.label) + '</span>' +
        '<span class="bar-track"><i style="width:' + pct + '%;background:' + (opt.color || '#1a6fc4') + '"></i></span>' +
        '<span class="bar-val">' + esc(d.value) + (opt.unit || '') + '</span></div>';
    }).join('') + '</div>';
  }
  function lineChart(data, opt) {
    opt = opt || {};
    if (!data.length) return '<div class="empty">暂无数据</div>';
    var W = opt.w || 520, H = opt.h || 160, pad = 28;
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    var step = data.length > 1 ? (W - pad * 2) / (data.length - 1) : 0;
    var pts = data.map(function (d, i) {
      var x = pad + i * step;
      var y = H - pad - (d.value / max) * (H - pad * 2);
      return [x, y];
    });
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var dots = pts.map(function (p, i) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#1a6fc4"/>' +
        '<text x="' + p[0] + '" y="' + (H - 8) + '" text-anchor="middle" font-size="9" fill="#666">' + esc(data[i].label) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart"><path d="' + path + '" fill="none" stroke="#1a6fc4" stroke-width="2"/>' + dots + '</svg>';
  }

  w.UI = {
    esc: esc, el: el, $: $, $$: $$, toast: toast, openModal: openModal, closeModal: closeModal,
    confirm: confirmBox, openPicker: openPicker, openForm: openForm, renderTable: renderTable,
    exportCSV: exportCSV, download: download, printHTML: printHTML, qr: qr, tag: tag,
    barChart: barChart, lineChart: lineChart, tableState: tableState, deptOptions: deptOptions
  };
})(window);