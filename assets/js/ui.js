/* ==========================================================================
   ZTNA 管控台原型 · 通用件
   口径取自 1.8.4.0 工程：sag-search / sag-table / sag-drawer / sag-dialog
   分页、搜索区、按钮位置按《竹云视觉设计规范》2.0：重置在左、查询在右；
   批量操作未选中时置灰；单行操作最多 3 个，超出收进「…」。
   ========================================================================== */

var UI = (function () {

  /* 本层自带的转义，避免依赖 shell.js 的加载顺序 */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ------------------------- 基础反馈 ------------------------- */
  /* toast：同一位置只留一条，新提示直接替换旧提示，避免两条叠在一起互相压住 */
  var toastTimer = null;
  function toast(msg, type) {
    Array.prototype.forEach.call(document.querySelectorAll('.lp-toast'), function (n) { n.remove(); });
    clearTimeout(toastTimer);
    var el = document.createElement('div');
    el.className = 'lp-toast' + (type ? ' is-' + type : '');
    el.innerHTML = (type === 'success' ? sagIcon('icon-tick', 16) : '') + '<span>' + esc(msg) + '</span>';
    document.body.appendChild(el);
    toastTimer = setTimeout(function () { el.remove(); }, 2200);
  }

  /* 提示图标口径：研发 BaseCard 的 titleSmall 与 sag-table 表头 tooltip 统一用 sag-icon name="details" */
  function tipHtml(text) {
    return '<i class="tip-i" data-tip="' + esc(text) + '">' + sagIcon('details', 14, 'sag-table-header-tip-icon') + '</i>';
  }
  /* 字段级提示：发布环境里是「实心灰圆 + 白色感叹号」（sag-icon name="info"） */
  function tipInfo(text) {
    return '<i class="tip-info" data-tip="' + esc(text) + '">'
      + '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">'
      + '<circle cx="8" cy="8" r="8" fill="#A9AEB8"/>'
      + '<rect x="7.1" y="3.4" width="1.8" height="5.6" rx=".9" fill="#fff"/>'
      + '<circle cx="8" cy="11.5" r="1.05" fill="#fff"/></svg></i>';
  }

  /* 说明气泡：hover 即出，贴元素定位 */
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t) return;
    var text = t.getAttribute('data-tip');
    if (!text) return;
    var pop = document.createElement('div');
    pop.className = 'tip-pop';
    pop.textContent = text;
    document.body.appendChild(pop);
    var r = t.getBoundingClientRect();
    var w = Math.min(326, Math.max(180, text.length * 13));
    pop.style.maxWidth = w + 'px';
    var left = Math.min(window.innerWidth - w - 12, Math.max(12, r.left - w / 2));
    pop.style.left = left + 'px';
    pop.style.top = (r.bottom + 6) + 'px';
    t._tipPop = pop;
  });
  document.addEventListener('mouseout', function (e) {
    var t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (t && t._tipPop) { t._tipPop.remove(); t._tipPop = null; }
  });

  /* ------------------------- 遮罩 / 抽屉 / 弹窗 ------------------------- */
  function openOverlay() {
    var ov = document.createElement('div');
    ov.className = 'el-overlay';
    document.body.appendChild(ov);
    return ov;
  }

  function drawer(cfg) {
    var ov = openOverlay();
    var box = document.createElement('div');
    box.className = 'sag-drawer';
    box.style.width = (cfg.width || 500) + 'px';
    /* bodyClass：抽屉内容用 drawer-card 白卡分节时传 has-cards，抽屉底恢复规范灰底 */
    box.innerHTML =
      '<div class="sag-drawer-header"><div class="sag-drawer-title">'
      + (cfg.titleHtml || esc(cfg.title))
      + '</div><span class="close">×</span></div>'
      + '<div class="sag-drawer-body' + (cfg.bodyClass ? ' ' + cfg.bodyClass : '') + '">' + cfg.body + '</div>'
      + (cfg.footer === false ? '' :
        '<div class="sag-drawer-footer">' + (cfg.footer || '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">保存</button>') + '</div>');
    document.body.appendChild(box);

    function close() { ov.remove(); box.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    box.querySelector('.close').onclick = function () { close(); cfg.onCancel && cfg.onCancel(); };
    ov.onclick = function () { close(); cfg.onCancel && cfg.onCancel(); };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'cancel') { close(); cfg.onCancel && cfg.onCancel(); }
      if (act === 'ok') {
        if (cfg.onOk && cfg.onOk(box, close) === false) return;
        close();
      }
    });
    if (cfg.onMount) cfg.onMount(box, close);
    return { el: box, close: close };
  }

  function dialog(cfg) {
    var ov = openOverlay();
    var box = document.createElement('div');
    box.className = 'el-dialog';
    box.style.width = (cfg.width || 480) + 'px';
    box.innerHTML =
      '<div class="el-dialog__header">' + esc(cfg.title || '提示') + '<span class="close">×</span></div>'
      + '<div class="el-dialog__body">' + (cfg.body || '') + '</div>'
      + '<div class="el-dialog__footer">' + (cfg.footer || '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确定</button>') + '</div>';
    document.body.appendChild(box);
    function close() { ov.remove(); box.remove(); }
    box.querySelector('.close').onclick = close;
    ov.onclick = close;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'cancel') { close(); cfg.onCancel && cfg.onCancel(); }
      if (act === 'ok') { if (cfg.onOk && cfg.onOk(box, close) === false) return; close(); }
    });
    if (cfg.onMount) cfg.onMount(box, close);
    return { el: box, close: close };
  }

  function confirm(cfg) {
    var tone = cfg.tone || 'info';
    var okCls = tone === 'danger' ? 'el-button el-button--danger' : 'el-button el-button--primary';
    return dialog({
      title: cfg.title || '确认',
      width: cfg.width || 496,
      body: '<div style="display:flex;gap:10px;align-items:flex-start">'
        + '<span style="color:' + (tone === 'danger' ? 'var(--sag-danger-color)' : tone === 'warn' ? 'var(--sag-yellow-6)' : 'var(--sag-primary-color)') + '">'
        + sagIcon(tone === 'danger' || tone === 'warn' ? 'info' : 'question', 18) + '</span>'
        + '<div style="line-height:22px">' + (cfg.text || '') + '</div></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="' + okCls + '" data-act="ok">' + (cfg.okText || '确定') + '</button>',
      onOk: function () { cfg.onOk && cfg.onOk(); }
    });
  }

  /* ------------------------- 表格 ------------------------- */
  function stCell(v, tone, dot) {
    if (v == null || v === '') return '—';
    return '<span class="st' + (tone ? ' is-' + tone : '') + '">' + (dot === false ? '' : '<i class="dot"></i>') + esc(v) + '</span>';
  }

  function checkboxHtml(checked) {
    return '<span class="el-checkbox' + (checked ? ' is-checked' : '') + '"><span class="el-checkbox__box">'
      + (checked ? '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="#fff" stroke-width="2.2"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>' : '')
      + '</span></span>';
  }

  function toolbarHtml(cfg) {
    var left = (cfg.buttons || []).map(function (b, i) {
      var cls = 'el-button' + (b.primary ? ' el-button--primary' : '');
      var dis = b.needSelect ? ' disabled' : '';   /* 未勾选时批量操作置灰，勾选后由 syncBatch 打开 */
      return '<button class="' + cls + '"' + (b.needSelect ? ' data-need-select="1"' : '') + dis + '>' + esc(b.name) + '</button>';
    }).join('');
    var right = (cfg.rightButtons || []).map(function (b) {
      return '<button class="el-button">' + esc(b.name) + '</button>';
    }).join('');
    if (cfg.quickSearch) {
      right = '<span class="el-input" style="width:220px"><span class="el-input__wrapper">'
        + '<input class="el-input__inner" placeholder="' + esc(cfg.quickSearch) + '">'
        + '<span class="el-input__suffix">' + sagIcon('search', 14) + '</span></span></span>' + right;
    }
    return '<div class="sag-table-toolbar"><div class="sag-table-actions-left">' + left
      + '</div><div class="sag-table-actions-right">' + right + '</div></div>';
  }

  function paginationHtml(total, page, size) {
    if (total < 10 && page === 1) return '';   /* 规范：数据不足一页不展示分页 */
    var pages = Math.max(1, Math.ceil(total / size));
    var h = '<div class="sag-table-pagination"><span>共 ' + total + ' 条</span>'
      + '<span class="el-pagination' + (pages <= 1 ? ' is-disabled' : '') + '">'
      + '<span class="btn-prev">‹</span><span class="el-pager">';
    for (var i = 1; i <= Math.min(pages, 5); i++) h += '<li class="' + (i === page ? 'is-active' : '') + '">' + i + '</li>';
    if (pages > 5) h += '<li>…</li>';
    h += '</span><span class="btn-next">›</span></span>'
      + '<span class="el-select" style="width:96px"><span class="el-select__wrapper"><span class="el-select__placeholder has-value">' + size + ' 条/页</span>'
      + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>'
      + '<span class="el-pagination__jump">前往<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" style="text-align:center" value="1"></span></span>页</span></div>';
    return h;
  }

  /**
   * 列表页：搜索区 + 工具条 + 表格 + 分页
   * cfg = { search:[{label,type,ph,options,value}], buttons, rightButtons, quickSearch,
   *         columns:[{t,k,w,render,align}], rows, ops:[{n,fn,tone}], select, index, total, page, size }
   */
  function list(host, cfg) {
    var st = { selected: {}, selectedCount: 0 };
    /* 筛选条件挂在 host 上，查询/重置后重绘不丢 */
    var F = host.__lf || {};
    var allRows = cfg.rows || [];
    var rows = allRows.filter(function (r) {
      if (cfg.match) return cfg.match(r, F);
      for (var k in F) {
        var q = F[k];
        if (!q) continue;
        var v = r[k] == null ? '' : String(r[k]);
        if (v.indexOf(q) < 0) return false;
      }
      return true;
    });
    var page = cfg.page || 1;
    var size = cfg.size || 10;
    var total = cfg.total != null ? cfg.total : rows.length;
    var cols = cfg.columns || [];
    var ops = cfg.ops || [];

    var html = '<div class="page-list">';
    /* 搜索区 */
    if (cfg.search && cfg.search.length) {
      html += '<div class="sag-search"><div class="sag-search-form" id="lpSearch">';
      cfg.search.forEach(function (s, i) {
        html += '<div class="sag-search-item"><div class="el-form-item"><label class="el-form-item__label">' + esc(s.label) + '</label>'
          + '<div class="el-form-item__content">' + fieldHtml(s, 's' + i, s.value) + '</div></div></div>';
      });
      html += '</div><div class="sag-search-actions">'
        + '<button class="el-button" data-reset="1">重置</button>'
        + '<button class="el-button el-button--primary" data-query="1">查询</button>'
        + '</div></div>';
      if ((cfg.buttons || []).length) html += '<div class="search-table-divider"></div>';
    }

    /* 工具条 + 表格 */
    html += '<div class="sag-table">';
    if ((cfg.buttons || []).length || (cfg.rightButtons || []).length || cfg.quickSearch) html += toolbarHtml(cfg).replace('id="lpTb"', '');
    html += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table' + (cfg.fixedLayout ? ' is-fixed-layout' : '') + '">';
    /* 固定布局用 colgroup 定宽，比 th 上的 style 更可靠（表格 auto 布局会按内容重新分配） */
    if (cfg.fixedLayout) {
      var cg = '<colgroup>';
      if (cfg.select) cg += '<col style="width:44px">';
      if (cfg.index) cg += '<col style="width:56px">';
      cols.forEach(function (c) { cg += '<col' + (c.w ? ' style="width:' + c.w + '"' : '') + '>'; });
      if (ops.length) cg += '<col style="width:' + (cfg.opWidth || 160) + 'px">';
      cg += '</colgroup>';
      html += cg;
    }
    html += '<thead><tr>';
    if (cfg.select) html += '<th class="el-table__cell col-check">' + checkboxHtml(false) + '</th>';
    if (cfg.index) html += '<th class="el-table__cell col-index">序号</th>';
    cols.forEach(function (c) {
      html += '<th class="el-table__cell"' + (c.w ? ' style="width:' + c.w + '"' : '') + '>' + esc(c.t)
        + (c.tip ? tipHtml(c.tip) : '') + '</th>';
    });
    if (ops.length) html += '<th class="el-table__cell col-actions" style="width:' + (cfg.opWidth || 160) + 'px">操作</th>';
    html += '</tr></thead><tbody>';

    if (!rows.length) {
      html += '<tr><td class="el-table__cell el-table__empty" colspan="' + (cols.length + (cfg.select ? 1 : 0) + (cfg.index ? 1 : 0) + (ops.length ? 1 : 0)) + '">'
        + '<img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    } else {
      rows.forEach(function (r, i) {
        html += '<tr data-row="' + i + '">';
        if (cfg.select) html += '<td class="el-table__cell col-check">' + checkboxHtml(false) + '</td>';
        if (cfg.index) html += '<td class="el-table__cell col-index">' + (i + 1) + '</td>';
        cols.forEach(function (c) {
          var v = c.render ? c.render(r, i) : esc(r[c.k]);
          html += '<td class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + v + '</td>';
        });
        if (ops.length) {
          var shown = ops.slice(0, 3);
          var more = ops.slice(3);
          var opHtml = shown.map(function (o, oi) {
            return '<button class="el-button is-text' + (o.tone === 'danger' ? ' is-danger-text' : '') + '" data-op="' + oi + '">' + esc(o.n) + '</button>';
          }).join('');
          if (more.length) {
            opHtml += '<button class="el-button is-text" data-more="1" style="letter-spacing:1px">···</button>';
            opHtml += '<div class="op-more hide">' + more.map(function (o, oi) {
              return '<div class="el-dropdown-menu__item" data-op="' + (oi + 3) + '">' + esc(o.n) + '</div>';
            }).join('') + '</div>';
          }
          html += '<td class="el-table__cell col-actions">' + opHtml + '</td>';
        }
        html += '</tr>';
      });
    }
    html += '</tbody></table></div>'
      + '<button class="sag-table-column-setting-icon" title="列设置">' + sagIcon('set-up', 15) + '</button></div>';
    html += paginationHtml(total, page, size);
    html += '</div></div>';

    host.innerHTML = html;

    /* 交互：批量勾选 → 批量按钮启用 */
    var tbButtons = host.querySelectorAll('[data-need-select]');
    function syncBatch() {
      tbButtons.forEach(function (b) { b.disabled = !st.selectedCount; });
      var all = host.querySelector('thead .col-check .el-checkbox');
      if (all) all.classList.toggle('is-checked', st.selectedCount > 0 && st.selectedCount === rows.length);
    }
    host.onclick = function (e) {
      var cb = e.target.closest('td.col-check .el-checkbox');
      if (cb) {
        var tr = cb.closest('tr');
        var idx = tr.getAttribute('data-row');
        var on = !cb.classList.contains('is-checked');
        cb.classList.toggle('is-checked', on);
        if (on) st.selected[idx] = 1; else delete st.selected[idx];
        st.selectedCount = Object.keys(st.selected).length;
        syncBatch();
        return;
      }
      var allCb = e.target.closest('thead .col-check .el-checkbox');
      if (allCb) {
        var on = !allCb.classList.contains('is-checked');
        st.selected = {};
        host.querySelectorAll('tbody td.col-check .el-checkbox').forEach(function (c, i) {
          c.classList.toggle('is-checked', on);
          if (on) st.selected[i] = 1;
        });
        st.selectedCount = on ? rows.length : 0;
        syncBatch();
        return;
      }
      /* 行内更多 */
      var moreBtn = e.target.closest('[data-more]');
      if (moreBtn) {
        var moreBox = moreBtn.parentNode.querySelector('.op-more');
        if (moreBox) {
          var rect = moreBtn.getBoundingClientRect();
          if (moreBox.classList.contains('hide')) {
            moreBox.classList.remove('hide');
            moreBox.style.position = 'fixed';
            moreBox.style.top = (rect.bottom + 4) + 'px';
            moreBox.style.left = Math.max(12, rect.right - 120) + 'px';
            moreBox.style.zIndex = 2500;
            var off = function (ev) {
              if (!moreBox.contains(ev.target)) { moreBox.classList.add('hide'); document.removeEventListener('click', off); }
            };
            setTimeout(function () { document.addEventListener('click', off); }, 0);
          } else moreBox.classList.add('hide');
        }
        return;
      }
      var opBtn = e.target.closest('[data-op]');
      if (opBtn) {
        var row = opBtn.closest('tr');
        var r = rows[+row.getAttribute('data-row')];
        var o = ops[+opBtn.getAttribute('data-op')];
        if (o && o.fn) o.fn(r, row, host);
        return;
      }
      if (e.target.closest('[data-query]')) {
        var nf = {};
        host.querySelectorAll('#lpSearch [data-field]').forEach(function (el) {
          var k = el.getAttribute('data-field');
          if (!k) return;
          var inp = el.querySelector ? el.querySelector('input') : null;
          var val = inp ? inp.value : (el.dataset.value || '');
          if (val) nf[k] = String(val).trim();
        });
        host.__lf = nf;
        list(host, cfg);
        toast('已按当前条件查询', 'success');
        return;
      }
      if (e.target.closest('[data-reset]')) {
        host.__lf = {};
        list(host, cfg);
        return;
      }
    };

    if (cfg.onMount) cfg.onMount(host, st);
    return { select: st };
  }

  /* 搜索项控件 */
  function fieldHtml(f, id, value) {
    var v = value || '';
    var fk = f.k ? ' data-field="' + esc(f.k) + '"' : '';
    if (f.type === 'select') {
      /* data-opts 走通用下拉交互（选中值写回 dataset.value） */
      var opts = f.opts ? " data-opts='" + JSON.stringify(f.opts).replace(/'/g, '&#39;') + "'" : '';
      return '<span class="el-select"' + fk + opts + ' data-ph="' + esc(f.ph || '请选择') + '"><span class="el-select__wrapper">'
        + '<span class="el-select__placeholder' + (v ? ' has-value' : '') + '">' + esc(v || f.ph || '请选择') + '</span>'
        + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
    }
    if (f.type === 'date') {
      return '<span class="el-input"' + fk + '><span class="el-input__wrapper"><input class="el-input__inner" placeholder="' + esc(f.ph || '请选择日期') + '" value="' + esc(v) + '">'
        + '<span class="el-input__suffix">' + sagIcon('calendar', 14) + '</span></span></span>';
    }
    return '<span class="el-input"' + fk + '><span class="el-input__wrapper"><input class="el-input__inner" placeholder="' + esc(f.ph || '请输入') + '" value="' + esc(v) + '"></span></span>';
  }

  /* 表单项（抽屉 / 弹窗内） */
  function formRow(label, control, opts) {
    opts = opts || {};
    return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
      + '<label class="el-form-item__label">' + esc(label) + (opts.tip ? tipHtml(opts.tip) : '') + '</label>'
      + '<div class="el-form-item__content">' + control
      + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
  }
  function input(ph, value, attrs) {
    return '<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" placeholder="' + esc(ph || '') + '" value="' + esc(value || '') + '" ' + (attrs || '') + '></span></span>';
  }
  function select(ph, value, opts) {
    return '<span class="el-select"><span class="el-select__wrapper"><span class="el-select__placeholder' + (value ? ' has-value' : '') + '">'
      + esc(value || ph || '请选择') + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
  }
  function textarea(ph, value) {
    return '<span class="el-textarea"><textarea class="el-textarea__inner" placeholder="' + esc(ph || '') + '">' + esc(value || '') + '</textarea></span>';
  }
  function radios(name, options, value) {
    return options.map(function (o) {
      var on = o === value;
      return '<span class="el-radio' + (on ? ' is-checked' : '') + '" style="margin-right:24px"><span class="el-radio__box' + (on ? ' is-checked' : '') + '"></span>'
        + '<span class="el-radio__label">' + esc(o) + '</span></span>';
    }).join('');
  }

  /* 页签 */
  function tabs(items, active, onSwitch) {
    var h = '<div class="el-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">';
    items.forEach(function (it, i) {
      h += '<div class="el-tabs__item' + (i === active ? ' is-active' : '') + '" data-tab="' + i + '">' + esc(it) + '</div>';
    });
    return h + '</div></div><div class="el-tabs__content" id="lpTabBody"></div></div>';
  }

  /* 左树（240px，可折叠；节点写 route 则跨页跳转） */
  function tree(host, cfg) {
    var h = '<div class="sag-tree-panel"><div class="sag-tree-head">'
      + '<span class="title">' + esc(cfg.title || '') + '</span>'
      + (cfg.action ? '<span class="act">' + esc(cfg.action) + '</span>' : '')
      + '</div><div class="sag-tree-body">';
    cfg.nodes.forEach(function (n, i) {
      h += '<div class="sag-tree-node' + (cfg.active === i ? ' is-current' : '') + '" data-node="' + i + '">'
        + '<span class="node-label">' + esc(n.label) + '</span>'
        + (n.count != null ? '<span class="node-count">' + n.count + '</span>' : '')
        + '</div>';
      if (n.children) {
        n.children.forEach(function (c, ci) {
          h += '<div class="sag-tree-node is-child' + (cfg.activeChild === ci ? ' is-current' : '') + '" data-child="' + ci + '">'
            + '<span class="node-label">' + esc(c.label) + '</span>'
            + (c.count != null ? '<span class="node-count">' + c.count + '</span>' : '') + '</div>';
        });
      }
    });
    return h + '</div></div>';
  }


  /* ------------------------- 下拉（静态 select 的可点版） -------------------------
     <span class="el-select" data-opts='["A","B"]' data-ph="请选择">…</span>
     选中后写回 placeholder，并把值挂到 el.dataset.value */
  document.addEventListener('click', function (e) {
    var sel = e.target.closest ? e.target.closest('.el-select[data-opts]') : null;
    if (!sel) return;
    e.stopPropagation();
    var opts;
    try { opts = JSON.parse(sel.getAttribute('data-opts')); } catch (err) { opts = []; }
    var old = document.querySelector('.el-select-pop');
    if (old) old.remove();
    var pop = document.createElement('div');
    pop.className = 'el-select-dropdown el-select-pop';
    pop.style.position = 'fixed';
    pop.style.minWidth = sel.getBoundingClientRect().width + 'px';
    pop.innerHTML = opts.map(function (o) {
      return '<div class="el-select-dropdown__item' + (o === sel.dataset.value ? ' is-selected' : '') + '" data-v="' + esc(o) + '">' + esc(o) + '</div>';
    }).join('') || '<div class="el-select-dropdown__item is-disabled">暂无选项</div>';
    document.body.appendChild(pop);
    var r = sel.getBoundingClientRect();
    pop.style.left = Math.min(window.innerWidth - pop.offsetWidth - 8, r.left) + 'px';
    pop.style.top = (r.bottom + 4) + 'px';
    pop.addEventListener('click', function (ev) {
      var it = ev.target.closest('[data-v]');
      if (!it) return;
      sel.dataset.value = it.getAttribute('data-v');
      var ph = sel.querySelector('.el-select__placeholder');
      ph.textContent = sel.dataset.value;
      ph.classList.add('has-value');
      pop.remove();
      if (sel.dataset.cascade) {
        var tgt = document.getElementById(sel.dataset.cascade);
        if (tgt) {
          var next = (window.CASCADE_DATA || {})[sel.dataset.value] || [];
          tgt.setAttribute('data-opts', JSON.stringify(next));
          tgt.dataset.value = '';
          var tph = tgt.querySelector('.el-select__placeholder');
          tph.textContent = tgt.getAttribute('data-ph') || '请选择';
          tph.classList.remove('has-value');
        }
      }
      if (sel.dataset.onchange && window[sel.dataset.onchange]) window[sel.dataset.onchange](sel.dataset.value);
    });
    setTimeout(function () {
      document.addEventListener('click', function off(ev) {
        if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('click', off); }
      });
    }, 0);
  });

  /* 完成向导页：完全照发布环境截图还原（2026-12-12 沁指认）
     绿色三角 + 白勾图标（#00B42A）/ 标题「应用数据已更新」/ 一行灰说明；
     按钮在抽屉底部（取消 + 完成），页内不放按钮。
     注：研发 CompleteStep.vue 走的是 el-result，与实际发布环境不一致，以发布环境为准。 */
  function completeStep(opts) {
    opts = opts || {};
    var title = opts.title || '应用数据已更新';
    var text = opts.text || '点「完成」返回列表；新增的应用处于未发布状态，需要在「应用发布」里发布后才生效。';
    return '<div class="wz-complete">'
      + '<span class="wc-ic">'
      + '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">'
      + '<path d="M8 55 L56 55 L56 8 Z" fill="#00B42A" stroke="#00B42A" stroke-width="6" '
      + 'stroke-linejoin="round"/>'
      + '<path d="M24.5 34.5l7.6 7.6L46 25" fill="none" stroke="#fff" stroke-width="5" '
      + 'stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
      + '<div class="wc-t">' + esc(title) + '</div>'
      + '<div class="wc-d">' + esc(text) + '</div>'
      + '</div>';
  }

  return {
    toast: toast, tipHtml: tipHtml, tipInfo: tipInfo, drawer: drawer, dialog: dialog, confirm: confirm,
    list: list, stCell: stCell, toolbarHtml: toolbarHtml, paginationHtml: paginationHtml,
    formRow: formRow, input: input, select: select, textarea: textarea, radios: radios,
    checkboxHtml: checkboxHtml, tabs: tabs, tree: tree, fieldHtml: fieldHtml, esc: esc,
    completeStep: completeStep
  };
})();

/* 页面脚本会直接用 esc()，这里兜一个全局，避免加载顺序依赖 */
window.esc = window.esc || UI.esc;
