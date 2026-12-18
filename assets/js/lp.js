/* ==========================================================================
   通用列表页框架（LP）
   用途：审计 / 终端 / 网络 / 系统 各列表页共用同一套「搜索区 + 工具条 + 表格 + 分页 + 抽屉表单」，
        页面文件只写列定义、行数据、筛选口径和表单字段，避免 40 多个页面各写一套 DOM。
   口径来源：1.8.4.0 工程 business-components/sag-table + sag-search + sag-drawer；
            搜索区「更多筛选 / 收起」与 Web应用页同一套算法（量第一行能放几项，超出的收起）。
   使用约定：
     - 重绘型页面用 host.onclick 覆盖，本文件内所有交互悬挂在传入的 host 上；
     - 表单值统一走 data-f / data-mf，重绘前回读到 cfg 的 d 上；
     - 表格列必须给实际宽度（w），表头不靠 auto 布局分配。
   ========================================================================== */
window.LP = (function () {
  function esc(v) { return UI.esc(v == null ? '' : String(v)); }
  function row(el) {
    var tr = el && el.closest ? el.closest('tr') : null;
    if (tr && tr.__lpRow) return tr.__lpRow;
    /* 行操作溢出菜单会被移到 body（脱离表格，避免被 overflow 裁切），行对象挂在菜单上 */
    var box = el && el.closest ? el.closest('.lp-ops-more') : null;
    return box && box.__tr ? box.__tr.__lpRow : null;
  }
  function num(v) { return String(v == null ? 0 : v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function tag(text, tone) {
    return '<span class="el-tag el-tag--small el-tag--' + (tone || 'info') + '">' + esc(text) + '</span>';
  }
  function mono(v) { return '<span class="mono">' + esc(v) + '</span>'; }
  function ell(v, w) {
    return '<span class="ellipsis" style="display:block' + (w ? ';max-width:' + w + 'px' : '') + '" title="' + esc(v) + '">' + esc(v) + '</span>';
  }
  /* 状态点：正常/启用=绿，异常/禁用=红，中间态=橙 */
  function st(v, tone, dot) {
    if (v == null || v === '') return '—';
    return '<span class="st' + (tone ? ' is-' + tone : '') + '">' + (dot === false ? '' : '<i class="dot"></i>') + esc(v) + '</span>';
  }
  var TONE_OK = ['正常', '在线', '启用', '成功', '已发布', '是', '已升级', '已通知', '通过', '已使用', '可信'];
  var TONE_BAD = ['离线', '禁用', '失败', '异常', '告警', '不通过', '未使用', '未通知', '不可信'];
  var TONE_WARN = ['待审批', '维护中', '部分可用', '灰度中'];
  function autoSt(v) {
    if (TONE_OK.indexOf(v) > -1) return st(v, 'green');
    if (TONE_BAD.indexOf(v) > -1) return st(v, 'red');
    if (TONE_WARN.indexOf(v) > -1) return st(v, 'orange');
    return esc(v);
  }

  /* ---------------------------- 分页 ----------------------------
     研发 sag-table：show-pagination 为 true 就渲染，layout 默认
     `total, sizes, prev, pager, next, jumper`（Table.vue props.layout）。
     所以只有一条数据也要出「共 N 条 / N条/页 / 上页 1 下页 / 前往 X 页」。 */
  function pager(total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    var h = '<div class="sag-table-pagination"><span class="el-pagination__total">共 ' + total + ' 条</span>'
      + '<span class="el-select pw-size"><span class="el-select__wrapper">'
      + '<span class="el-select__placeholder has-value">' + size + ' 条/页</span>'
      + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>'
      + '<span class="el-pagination' + (pages <= 1 ? ' is-disabled' : '') + '">'
      + '<span class="btn-prev" data-pg="prev">‹</span><span class="el-pager">';
    for (var i = 1; i <= Math.min(pages, 5); i++) {
      h += '<li class="' + (i === page ? 'is-active' : '') + '" data-pg="' + i + '">' + i + '</li>';
    }
    if (pages > 5) h += '<li>…</li>';
    return h + '</span><span class="btn-next" data-pg="next">›</span></span>'
      + '<span class="el-pagination__jump">前往<input class="el-pagination__editor" data-pg-jump value="'
      + page + '">页</span></div>';
  }

  /* ---------------------------- 搜索区 ---------------------------- */
  /* fields: { k, ph, type:'select'|'date'|'daterange'|'text', opts:[], w }
     sag-search 单条件形态（searchOptions 只有 1 项）：加了 is-reverse、输入框带放大镜前缀、
     不渲染「重置 / 查询」按钮（组件里 v-if="searchList.length > 1"），输入即查。 */
  function searchHtml(fields, S, opts) {
    opts = opts || {};
    var single = fields.length === 1;
    var h = '<div class="sag-search' + (single ? ' is-reverse is-single' : '') + '"><div class="sag-search-form"><div class="sag-search-form-inner">';
    fields.forEach(function (f) {
      var v = S.F[f.k] || '';
      if (f.type === 'select') {
        h += '<div class="sag-search-item" data-search-item><span class="el-select" data-opts=\''
          + JSON.stringify(f.opts || []) + '\' data-ph="' + esc(f.ph) + '" data-key="' + f.k
          + '" data-value="' + esc(v) + '"><span class="el-select__wrapper">'
          + '<span class="el-select__placeholder' + (v ? ' has-value' : '') + '">' + esc(v || f.ph)
          + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span></div>';
      } else if (f.type === 'date') {
        h += '<div class="sag-search-item" data-search-item><span class="el-input"><span class="el-input__wrapper">'
          + '<input class="el-input__inner" readonly placeholder="' + esc(f.ph) + '" data-f="' + f.k
          + '" value="' + esc(v) + '"><span class="el-input__suffix">' + sagIcon('calendar', 14) + '</span></span></span></div>';
      } else if (f.type === 'daterange') {
        var a = S.F[f.k + 'Start'] || '', b = S.F[f.k + 'End'] || '';
        h += '<div class="sag-search-item is-daterange" data-search-item><span class="el-input" style="flex:1">'
          + '<span class="el-input__wrapper"><input class="el-input__inner" readonly placeholder="' + esc(f.ph[0])
          + '" data-f="' + f.k + 'Start" value="' + esc(a) + '"><span class="el-input__suffix">'
          + sagIcon('calendar', 14) + '</span></span></span>'
          + '<span class="lp-range-sep">至</span>'
          + '<span class="el-input" style="flex:1"><span class="el-input__wrapper">'
          + '<input class="el-input__inner" readonly placeholder="' + esc(f.ph[1]) + '" data-f="' + f.k + 'End" value="'
          + esc(b) + '"><span class="el-input__suffix">' + sagIcon('calendar', 14) + '</span></span></span></div>';
      } else {
        h += '<div class="sag-search-item" data-search-item><span class="el-input' + (single ? ' el-input--prefix' : '')
          + '"><span class="el-input__wrapper">'
          + (single ? '<span class="el-input__prefix">' + sagIcon('search', 14) + '</span>' : '')
          + '<input class="el-input__inner" placeholder="' + esc(f.ph) + '" data-f="' + f.k + '" value="'
          + esc(v) + '"></span></span></div>';
      }
    });
    /* 单条件形态没有「更多筛选」（研发 Search.vue 的 isOverflow 需多项才可能触发） */
    h += (single ? '' : '<button class="el-button is-text sag-search-toggle" data-lp-more style="display:none">更多筛选'
      + sagIcon('arrow_down', 12) + '</button>') + '</div></div>';
    /* 单条件不渲染 actions：研发 Search.vue 的「重置 / 查询」是 v-if="searchList.length > 1" */
    h += '<div class="sag-search-actions">' + (single ? '' :
      '<button class="el-button" data-lp-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-lp-query>查询</button>') + '</div></div>';
    return h;
  }

  /* 搜索区折叠：按容器宽度累加判断第一行能放几项，放不下的收进「更多筛选」。
     原先用 offsetTop 判断，在 1080 这类窄宽度下会把本该在第一行的项也判成换行，
     导致只剩日期区间、其余 4 项全被收起（沁 2026-12-13 指出间距与收起都不对）。*/
  function layoutSearch(host, S) {
    var inner = host.querySelector('.sag-search-form-inner');
    if (!inner) return;
    var items = [].slice.call(inner.querySelectorAll('[data-search-item]'));
    var more = inner.querySelector('[data-lp-more]');
    if (!items.length || !more) return;

    items.forEach(function (x) { x.style.display = ''; });
    more.style.display = 'none';

    var boxW = inner.clientWidth;
    /* 「更多筛选」必须和最后一个可见筛选项在同一行（现网 01_现网实采/shots/审计_04_终端鉴权.png）：
       算第一行能放几项时要给按钮预留宽度，否则第 3 项刚好占满、按钮被 flex 换到第二行独占一行。 */
    var moreW = more.offsetWidth || 94;
    var gap = 16;
    var sum = 0, fit = items.length, i;
    for (i = 0; i < items.length; i++) {
      var cs = getComputedStyle(items[i]);
      var w = items[i].getBoundingClientRect().width
        + (parseFloat(cs.marginRight) || 0) + (parseFloat(cs.marginLeft) || 0);
      /* i>0：至少留一项在第一行 */
      if (i > 0 && sum + w > boxW + 1) { fit = i; break; }
      sum += w;
    }
    /* 会出「更多筛选」时，若最后一行放不下按钮，就再收一项回来 */
    if (fit < items.length) {
      while (fit > 1 && sum + moreW + gap > boxW + 1) {
        fit--;
        var c2 = getComputedStyle(items[fit]);
        sum -= items[fit].getBoundingClientRect().width
          + (parseFloat(c2.marginRight) || 0) + (parseFloat(c2.marginLeft) || 0);
      }
    }

    var overflow = fit < items.length;
    more.style.display = overflow ? '' : 'none';
    if (!overflow) { S.more = false; return; }
    more.innerHTML = (S.more ? '收起' : '更多筛选') + sagIcon('arrow_down', 12, S.more ? 'ico-flip' : '');
    if (!S.more) for (i = fit; i < items.length; i++) items[i].style.display = 'none';
  }

  /* ---------------------------- 列表主体 ----------------------------
     cfg:
       S          状态 {F:{}, page, size, tab?, node?, more?}
       title      页签/树之外的主标题（可选）
       tabs       [{k,t}] 页签（可选）
       tree       {title, nodes:[{k,t,count}]} 左树（可选）
       cols       数组 或 函数返回数组：{t, w, align, render(r)}
       rows()     当前数据（已按 tab / node 过滤）
       match(r,F) 搜索过滤
       addText    新增按钮文案；falsy 不显示
       extraBtn   工具条左额外按钮 html
       exportBtn  右侧「导出」
       noSelect   true 不显示勾选列
       rowOps(r)  行内操作 html；falsy 用默认「编辑 / 删除」
       empty      空表文案
       edit(row, host) / remove(ids)
       onQuery(S) 查询后回调（可选）
  ------------------------------------------------------------------ */
  /* 列设置：勾掉即隐藏该列（至少保留一列） */
  function colSet(host, cfg, allCols) {
    var S = cfg.S;
    var hidden = (S.hidden || []).slice();
    UI.dialog({
      title: '列设置', width: 460,
      body: '<div class="lp-colset">' + allCols.map(function (c, i) {
        return '<label class="wz-check"><input type="checkbox" data-cset="' + esc(c.t) + '"'
          + (hidden.indexOf(c.t) > -1 ? '' : ' checked') + '><i></i>' + esc(c.t) + '</label>';
      }).join('') + '</div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
      onOk: function (box, close) {
        var next = [];
        box.querySelectorAll('[data-cset]').forEach(function (cb) {
          if (!cb.checked) next.push(cb.getAttribute('data-cset'));
        });
        if (next.length === allCols.length) return UI.toast('至少保留一列', 'warning'), false;
        S.hidden = next;
        close();
        listPage(host, cfg);
      }
    });
  }

  function listPage(host, cfg) {
    var S = cfg.S = cfg.S || {};
    S.F = S.F || {};
    /* 上一屏挂在 body 上的行操作菜单已失效（宿主节点被重绘），先清掉 */
    document.querySelectorAll('.lp-ops-more--float').forEach(function (n) { n.remove(); });
    S.page = S.page || 1;
    S.size = S.size || 10;
    var allCols = typeof cfg.cols === 'function' ? cfg.cols() : cfg.cols;
    var cols = allCols.filter(function (c) { return (S.hidden || []).indexOf(c.t) < 0; });
    var all = cfg.rows();
    var rows = cfg.match ? all.filter(function (r) { return cfg.match(r, S.F || {}); }) : all;
    var page = Math.max(1, Math.min(S.page || 1, Math.max(1, Math.ceil(rows.length / S.size))));
    S.page = page;
    var slice = rows.slice((page - 1) * S.size, page * S.size);
    var showOps = typeof cfg.noOps === 'function' ? !cfg.noOps() : cfg.noOps !== true;
    var showSel = cfg.noSelect !== true;
    /* extraBtn 支持函数：页签切换后按钮组不同（如终端注册 待审批多「同意 / 不同意」） */
    var extraBtnHtml = typeof cfg.extraBtn === 'function' ? (cfg.extraBtn() || '') : (cfg.extraBtn || '');
    /* extraRight：工具条右侧额外按钮（如 WAF 防护策略的「全局WAF」，研发 index.vue 绝对定位在表格右上） */
    var extraRightHtml = typeof cfg.extraRight === 'function' ? (cfg.extraRight() || '') : (cfg.extraRight || '');

    var h = '<div class="' + (cfg.tree ? 'md-layout' : 'st-single') + '">';
    if (cfg.tree) {
      var tr = cfg.tree;
      h += '<div class="sag-tree-panel"><div class="sag-tree-head"><span class="title">'
        + esc(tr.title || '') + '</span>' + (tr.head || '') + '</div><div class="sag-tree-body">';
      (tr.nodes || []).forEach(function (n) {
        /* 研发 BusinessI18nTree 底下是 el-tree：根节点带展开箭头（default-expand-all 时为向下），
           子节点按层级缩进，末级补一个等宽占位保证文字左边界对齐。 */
        var pad = n.depth ? ' style="padding-left:' + (14 + n.depth * 18) + 'px"' : '';
        var caret = n.caret
          ? '<span class="sag-tree-caret">' + sagIcon('arrow_down', 12) + '</span>'
          : (n.depth ? '<span class="sag-tree-caret is-empty"></span>' : '');
        h += '<div class="sag-tree-node' + ((S.node || '') === n.k ? ' is-current' : '') + '" data-lp-node="'
          + esc(n.k) + '"' + pad + '>'
          + caret
          + '<span class="node-label">' + esc(n.t) + '</span>'
          + (n.count != null ? '<span class="node-count">' + n.count + '</span>' : '') + '</div>';
      });
      h += '</div></div>';
    }
    h += '<div class="' + (cfg.tree ? 'md-right' : '') + '">';
    if (cfg.tabs && cfg.tabs.length) {
      h += '<div class="el-tabs lp-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">';
      cfg.tabs.forEach(function (t) {
        h += '<div class="el-tabs__item' + ((S.tab || cfg.tabs[0].k) === t.k ? ' is-active' : '')
          + '" data-lp-tab="' + esc(t.k) + '">' + esc(t.t) + '</div>';
      });
      h += '</div></div></div>';
    }
    /* search 支持函数：页签切换时筛选项不同（如终端注册 待审批/已审批） */
    var sFields = typeof cfg.search === 'function' ? cfg.search(S) : cfg.search;
    /* searchInput：页面无 sag-search，只有表格右上角独立 el-input（研发 IP策略 index.vue：
       width 300、!absolute right-18px、放大镜前缀、clearable，Enter 才查） */
    var si = cfg.searchInput || null;
    /* searchInline：搜索与工具条同一行（研发终端分组页：工具条在左、单条件搜索在右 215px） */
    if (sFields && !cfg.searchInline && !si) h += searchHtml(sFields, S, cfg);
    /* 工具条：只读列表（无新增 / 无导出 / 显式 colset:false）不渲染，
       否则会留下一条只有右侧图标、左侧全空的横条，把筛选区和表头隔开（沁 2026-12-13 指出）。*/
    var hasToolbar = !!(cfg.addText || cfg.extraBtn || extraRightHtml || cfg.exportBtn || si || (sFields && cfg.searchInline));
    /* 研发 SearchTableDivider：有工具条时，筛选区与表格之间加一条分隔线（margin:0），
       工具条改为 margin:16px 0（见 app.css .search-table-divider 规则） */
    if (hasToolbar && cfg.search && !cfg.searchInline && !si) h += '<div class="search-table-divider"></div>';
    if (hasToolbar) {
      var clearSvg = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">'
        + '<circle cx="8" cy="8" r="7" fill="currentColor"/>'
        + '<path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>';
      h += '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
        + (cfg.addText ? '<button class="el-button el-button--primary" data-lp-add>' + esc(cfg.addText) + '</button>' : '')
        + (cfg.addText ? '<button class="el-button" data-lp-del>删除</button>' : '')
        + extraBtnHtml
        + (sFields && cfg.searchInline ? '<div class="lp-inline-search">' + searchHtml(sFields, S, cfg) + '</div>' : '')
        + '</div><div class="sag-table-actions-right">'
        + (si ? '<span class="el-input el-input--prefix lp-search-input" style="width:' + (si.w || 300) + 'px">'
          + '<span class="el-input__wrapper">'
          + '<span class="el-input__prefix">' + sagIcon('search', 14) + '</span>'
          + '<input class="el-input__inner" data-lp-search-input autocomplete="off" placeholder="'
          + esc(si.ph || '') + '" value="' + esc(S.F[si.k] || '') + '">'
          + '<span class="el-input__suffix"><span class="lp-search-clear" data-lp-search-clear title="清空" style="display:'
          + (S.F[si.k] ? '' : 'none') + '">' + clearSvg + '</span></span>'
          + '</span></span>' : '')
        + extraRightHtml
        + (cfg.exportBtn ? '<button class="el-button" data-lp-export>' + esc(cfg.exportText || '导出') + '</button>' : '')
        + '</div></div>';
    }

    var opsHtml = function (r) {
      return typeof cfg.rowOps === 'function' ? cfg.rowOps(r)
        : (cfg.rowOps != null ? cfg.rowOps :
          '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
          + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>');
    };
    /* 行操作溢出折叠：照 sag-web-tool Table/TableRowActions.vue —— 列宽内最多展示 N 个，
       其余收进「···」下拉；maximum 默认 3，与 getVisibleOperationCount 一致 */
    function splitOps(html) {
      var maxN = cfg.opsMax;
      if (!maxN) return html;
      var box = document.createElement('div');
      box.innerHTML = html;
      var nodes = Array.prototype.slice.call(box.children);
      if (nodes.length <= maxN) return html;
      var head = nodes.slice(0, maxN), rest = nodes.slice(maxN);
      return head.map(function (n) { return n.outerHTML; }).join('')
        + '<button class="el-button is-text lp-ops-more-btn" data-lp-ops-more style="letter-spacing:1px">···</button>'
        + '<div class="lp-ops-more hide">' + rest.map(function (n) { return n.outerHTML; }).join('') + '</div>';
    }
    var opsW = cfg.opsW || S.opsW || 130;
    var totalW = (showSel ? 44 : 0) + cols.reduce(function (n, c) { return n + (c.w || 120); }, 0) + (showOps ? opsW : 0);
    /* 研发 sag-table：列设置（齿轮）是表头行最右端的浮层（absolute top:0 right:0，32×表头高、底色同表头），
       不占工具条一行；.sag-table-content 是定位容器，内层 .sag-table-scroll 负责滚动，
       所以齿轮不会随宽表横向滚动滑走。 */
    var colsetIcon = cfg.colset === false ? ''
      : '<button class="sag-table-column-setting-icon" title="列设置" data-lp-colset>' + sagIcon('set-up', 15) + '</button>';
    h += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
      + (showSel ? '<col style="width:44px">' : '')
      + cols.map(function (c) { return '<col style="width:' + (c.w || 120) + 'px">'; }).join('')
      + (showOps ? '<col style="width:' + opsW + 'px">' : '')
      + '</colgroup><thead><tr>'
      + (showSel ? '<th class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</th>' : '')
      + cols.map(function (c) {
        return '<th class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>'
          + esc(c.t) + (c.tip ? UI.tipHtml(c.tip) : '') + '</th>';
      }).join('')
      + (showOps ? '<th class="el-table__cell col-actions">操作</th>' : '')
      + '</tr></thead><tbody>';
    if (!slice.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="'
        + (cols.length + (showSel ? 1 : 0) + (showOps ? 1 : 0)) + '">'
        + '<img src="assets/img/no-data.png" alt=""><div>' + esc(cfg.empty || '暂无数据') + '</div></td></tr>';
    }
    slice.forEach(function (r, i) {
      h += '<tr data-row="' + i + '">'
        + (showSel ? '<td class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</td>' : '')
        + cols.map(function (c) {
          return '<td class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>'
            + c.render(r) + '</td>';
        }).join('')
        + (showOps ? '<td class="el-table__cell col-actions">' + splitOps(opsHtml(r)) + '</td>' : '')
        + '</tr>';
    });
    h += '</tbody></table></div>' + colsetIcon + '</div>' + pager(rows.length, page, S.size);
    h += '</div></div>';

    host.innerHTML = h;
    /* 行对象回挂到 <tr>：分页 / 筛选后按钮取数一律走 LP.row(el)，不再按全局数组下标猜 */
    host.querySelectorAll('.sag-table-content tbody tr[data-row]').forEach(function (tr) {
      tr.__lpRow = slice[+tr.getAttribute('data-row')];
    });
    /* 操作列宽度自适应：按钮多（3 个以上）时按实际内容加宽，避免“删除”被裁切 */
    if (showOps && !cfg.opsW && slice.length) {
      var tda = host.querySelector('td.col-actions');
      if (tda && tda.scrollWidth > tda.clientWidth + 1) {
        S.opsW = tda.scrollWidth + 2;
        listPage(host, cfg);
        return;
      }
    }
    layoutSearch(host, S);
    bind(host, cfg, rows, slice, allCols);
  }

  function bind(host, cfg, rows, slice, allCols) {
    var S = cfg.S;
    var sel = {};

    host.querySelectorAll('[data-lp-node]').forEach(function (n) {
      n.onclick = function () {
        S.node = n.getAttribute('data-lp-node'); S.page = 1;
        /* onNode：节点切换会换数据源 / 列 / 搜索项的页面（如数据脱敏三棵树）自己接管重绘，
           否则只换数据仍用当前列的页面走默认重绘 */
        if (cfg.onNode) return cfg.onNode(S.node, host);
        listPage(host, cfg);
      };
    });
    /* 树头图标操作（研发 TreeHeader 的 control-buttons：新增 / 编辑 / 删除树节点） */
    host.querySelectorAll('[data-lp-tree-act]').forEach(function (n) {
      n.onclick = function (e) {
        e.stopPropagation();
        cfg.treeAct && cfg.treeAct(n.getAttribute('data-lp-tree-act'), host);
      };
    });
    host.querySelectorAll('[data-lp-tab]').forEach(function (n) {
      n.onclick = function () {
        S.tab = n.getAttribute('data-lp-tab'); S.page = 1;
        listPage(host, cfg);
      };
    });
    var more = host.querySelector('[data-lp-more]');
    if (more) more.onclick = function () { S.more = !S.more; listPage(host, cfg); };
    var q = host.querySelector('[data-lp-query]');
    /* 单条件（无查询按钮）：研发 Search.vue 在 change 时直接 handleSearch，输入即查 */
    if (!q) {
      host.querySelectorAll('.sag-search input[data-f]').forEach(function (inp) {
        var run = function () {
          var next = {};
          host.querySelectorAll('.sag-search input[data-f]').forEach(function (i) {
            next[i.getAttribute('data-f')] = i.value.trim();
          });
          host.querySelectorAll('.sag-search .el-select[data-key]').forEach(function (el) {
            var k = el.getAttribute('data-key');
            if (el.dataset.value) next[k] = el.dataset.value;
          });
          if (cfg.beforeQuery && cfg.beforeQuery(next, S) === false) return;
          S.F = next;
          S.page = 1;
          listPage(host, cfg);
        };
        inp.onchange = run;
        inp.onkeydown = function (e) { if (e.key === 'Enter') run(); };
      });
    }
    if (q) q.onclick = function () {
      var next = {};
      host.querySelectorAll('[data-f]').forEach(function (i) { next[i.getAttribute('data-f')] = i.value.trim(); });
      host.querySelectorAll('.el-select[data-key]').forEach(function (el) {
        var k = el.getAttribute('data-key');
        if (el.dataset.value) next[k] = el.dataset.value;
      });
      /* 研发 sag-search 有必填项校验（如在线设备「连接时间不能为空」），
         由页面传 beforeQuery 拦截，返回 false 则不发起查询。 */
      if (cfg.beforeQuery && cfg.beforeQuery(next, S) === false) return;
      S.F = next;
      S.page = 1;
      listPage(host, cfg);
      cfg.onQuery ? cfg.onQuery(S) : UI.toast('已按当前条件查询', 'success');
    };
    var rs = host.querySelector('[data-lp-reset]');
    if (rs) rs.onclick = function () {
      /* 重置回到研发 searchData 的初始值（如在线设备时间区间仍保留近 3 天），
         而不是一律清空，否则重置后直接查询会命中必填校验。 */
      S.F = cfg.resetData ? (cfg.resetData() || {}) : {};
      S.node = (cfg.tree && !cfg.keepNode) ? '' : S.node;
      S.page = 1;
      listPage(host, cfg);
    };

    /* 独立搜索框（searchInput）：Enter 才查；clearable 清空并回到全量。
       研发 IP策略 index.vue：el-input v-model=state.search @keydown.enter=handleSearch clearable */
    var tsi = host.querySelector('[data-lp-search-input]');
    if (tsi && cfg.searchInput) {
      var tsk = cfg.searchInput.k;
      var tclr = host.querySelector('[data-lp-search-clear]');
      var syncClr = function () { if (tclr) tclr.style.display = tsi.value ? '' : 'none'; };
      tsi.oninput = syncClr;
      var runTop = function () {
        var next = {};
        Object.keys(S.F || {}).forEach(function (k) { next[k] = S.F[k]; });
        next[tsk] = tsi.value.trim();
        if (cfg.beforeQuery && cfg.beforeQuery(next, S) === false) return;
        S.F = next;
        S.page = 1;
        listPage(host, cfg);
      };
      tsi.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); runTop(); } };
      if (tclr) tclr.onclick = function () {
        tsi.value = ''; syncClr();
        runTop();
      };
    }

    var add = host.querySelector('[data-lp-add]');
    if (add) add.onclick = function () { cfg.edit(null, host); };
    var del = host.querySelector('[data-lp-del]');
    if (del) del.onclick = function () {
      var picked = Object.keys(sel).map(function (k) { return slice[k]; });
      if (!picked.length) return UI.toast(cfg.delEmptyText || '请选择要删除的行', 'error');
      UI.confirm({
        title: '提示', text: cfg.delText || '确认删除吗？', tone: 'warn',
        onOk: function () {
          cfg.remove(picked.map(function (r) { return r.id; }));
          UI.toast('删除成功', 'success');
          listPage(host, cfg);
        }
      });
    };
    var ex = host.querySelector('[data-lp-export]');
    if (ex) ex.onclick = function () {
      if (typeof cfg.onExport === 'function') { cfg.onExport(rows, S, cfg, ex); return; }
      UI.toast('已导出当前筛选结果（' + rows.length + ' 条）', 'success');
    };
    var xb = host.querySelector('[data-lp-extra]');
    if (xb) xb.onclick = function () { cfg.extra && cfg.extra(host); };
    var cs = host.querySelector('[data-lp-colset]');
    if (cs) cs.onclick = function () { colSet(host, cfg, allCols); };
    /* 分页「前往 X 页」：回车才跳，输入过程不重绘 */
    var jp = host.querySelector('[data-pg-jump]');
    if (jp) jp.onkeydown = function (e) {
      if (e.key !== 'Enter') return;
      var pages = Math.max(1, Math.ceil(rows.length / S.size));
      S.page = Math.min(pages, Math.max(1, parseInt(jp.value, 10) || 1));
      listPage(host, cfg);
    };

    /* 委托点击只绑一次：重绘时只更新 host.__lpState，
       否则每次查询/翻页都会把页面在外层包的那层 host.onclick 冲掉（详情按钮就失效）。 */
    host.__lpState = { cfg: cfg, rows: rows, slice: slice, allCols: allCols, sel: sel };
    if (host.__lpHandler) return;

    var lpHandler = function (e) {
      var st = host.__lpState;
      if (!st) return;
      var C = st.cfg, SL = st.slice, RW = st.rows, SEL = st.sel, S2 = C.S;
      var cb = e.target.closest ? e.target.closest('td.col-check .el-checkbox') : null;
      if (cb) {
        var idx = cb.closest('tr').getAttribute('data-row');
        var on = !cb.classList.contains('is-checked');
        cb.classList.toggle('is-checked', on);
        if (on) SEL[idx] = 1; else delete SEL[idx];
        return;
      }
      var all = e.target.closest ? e.target.closest('thead .col-check .el-checkbox') : null;
      if (all) {
        var onAll = !all.classList.contains('is-checked');
        Object.keys(SEL).forEach(function (k) { delete SEL[k]; });
        host.querySelectorAll('tbody td.col-check .el-checkbox').forEach(function (c, i) {
          c.classList.toggle('is-checked', onAll);
          if (onAll) SEL[i] = 1;
        });
        return;
      }
      var pg = e.target.closest ? e.target.closest('[data-pg]') : null;
      if (pg) {
        var pv = pg.getAttribute('data-pg');
        var pages = Math.max(1, Math.ceil(RW.length / S2.size));
        if (pv === 'prev') S2.page = Math.max(1, S2.page - 1);
        else if (pv === 'next') S2.page = Math.min(pages, S2.page + 1);
        else S2.page = +pv;
        listPage(host, C);
        return;
      }      var opsMore = e.target.closest ? e.target.closest('[data-lp-ops-more]') : null;
      if (opsMore) {
        var obox = opsMore.parentNode.querySelector('.lp-ops-more');
        if (!obox) {
          /* 首次展开后菜单已移到 body，再点「···」要能找到并收起 */
          var tr0 = opsMore.closest('tr');
          obox = Array.prototype.filter.call(document.querySelectorAll('.lp-ops-more--float'), function (n) {
            return n.__tr === tr0;
          })[0];
        }
        if (obox) {
          if (!obox.classList.contains('hide')) { obox.classList.add('hide'); return; }
          var orect = opsMore.getBoundingClientRect();
          /* 表格容器是 overflow:auto，固定定位仍会被裁切 —— 菜单挂到 body 再定位 */
          obox.__tr = opsMore.closest('tr');
          obox.__td = opsMore.parentNode;
          if (!obox.__bound) {
            obox.__bound = true;
            obox.addEventListener('click', function (ev) {
              var btn = ev.target.closest('[data-lp-op]');
              if (!btn || !obox.__td) return;
              var kind = btn.getAttribute('data-lp-op');
              obox.classList.add('hide');
              /* 在操作列里临时插一个同 kind 的按钮派发事件，页面既有处理器照常执行
                 （菜单已挂到 body，事件冒泡不到表格，所以要在原位置补一次） */
              var tmp = document.createElement('button');
              tmp.setAttribute('data-lp-op', kind);
              obox.__td.appendChild(tmp);
              tmp.click();
              tmp.remove();
            });
          }
          document.body.appendChild(obox);
          obox.classList.add('lp-ops-more--float');
          obox.classList.remove('hide');
          obox.style.position = 'fixed';
          obox.style.top = (orect.bottom + 4) + 'px';
          obox.style.left = Math.max(12, orect.right - 136) + 'px';
          obox.style.zIndex = 2500;
          var ooff = function (ev) {
            if (!obox.contains(ev.target)) {
              obox.classList.add('hide');
              document.removeEventListener('click', ooff);
            }
          };
          setTimeout(function () { document.addEventListener('click', ooff); }, 0);
        }
        return;
      }
      var op = e.target.closest ? e.target.closest('[data-lp-op]') : null;
      if (op) {
        var r = LP.row(op) || SL[+op.closest('tr').getAttribute('data-row')];
        var kind = op.getAttribute('data-lp-op');
        if (kind === 'edit') return C.edit && C.edit(r, host);
        if (kind === 'del') {
          /* 研发 feedback.confirm(content)：标题走 common.tip「提示」，正文是 network.confirm_delete，
             按钮 确定/取消、warning 图标；不是自造的「确认删除?」+ 红色删除按钮 */
          return UI.confirm({
            title: '提示', text: C.delText || '确认删除吗？', tone: 'warn',
            onOk: function () { C.remove([r.id]); UI.toast('删除成功', 'success'); listPage(host, C); }
          });
        }
        return C.op && C.op(kind, r, host);
      }
    };
    host.__lpHandler = lpHandler;
    if (!host.onclick) {
      host.onclick = lpHandler;
    } else {
      /* 页面在首次 listPage 之前就挂了处理器：LP 逻辑先跑，再交给页面那层 */
      host.onclick = (function (prev) {
        return function (e) { lpHandler(e); prev(e); };
      })(host.onclick);
    }
  }

  /* ---------------------------- 抽屉表单 ----------------------------
     cfg: { title, width, row, blank, cardTitle, fields(d,frow,input,select,checks), validate, save(d), after() }
     fields 里可用：
       frow(label, ctl, {required, help, tip})
       input(k, ph, attrs) / select(k, opts, ph) / checks(k, opts) / switch(k, label)
  ------------------------------------------------------------------ */
  function formDrawer(cfg) {
    var d = cfg.row ? JSON.parse(JSON.stringify(cfg.row)) : JSON.parse(JSON.stringify(cfg.blank || {}));
    UI.drawer({
      title: cfg.title,
      width: cfg.width || 620,
      bodyClass: 'has-cards',
      body: '<div id="lpForm" class="st-root"></div>',
      /* footerLeft：研发抽屉把开关放页脚左侧（如防火墙的「立即启用」），取消/保存仍在右 */
      footer: (cfg.footerLeft ? '<div class="lp-footer-left">' + cfg.footerLeft + '</div>' : '')
        + '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-lp-save>' + esc(cfg.saveText || '保存') + '</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#lpForm');
        function frow(label, ctl, o) {
          o = o || {};
          return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + (o.tip ? UI.tipHtml(o.tip) : '') + '</label>'
            + '<div class="el-form-item__content">' + ctl
            + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
        }
        function input(k, ph, attrs) {
          return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
            + esc(d[k] == null ? '' : d[k]) + '" ' + (attrs || '') + '>';
        }
        function select(k, opts, ph, attrs) {
          var cur = d[k] == null ? '' : String(d[k]);
          /* 占位项只当 placeholder 用：有值时不可选、不出现在展开列表（研发 el-select 无 clearable，选不回去） */
          return '<select class="wz-sel" data-f="' + k + '"' + (attrs ? ' ' + attrs : '') + '><option value=""'
            + (cur ? ' disabled hidden' : '') + '>' + esc(ph) + '</option>'
            + opts.map(function (o) {
              var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
              return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
            }).join('') + '</select>';
        }
        function textarea(k, ph, rows, attrs) {
          return '<textarea class="wz-inp" data-f="' + k + '" rows="' + (rows || 3) + '" placeholder="'
            + esc(ph) + '"' + (attrs ? ' ' + attrs : '') + '>' + esc(d[k] || '') + '</textarea>';
        }
        function checks(k, opts) {
          var arr = d[k] || [];
          return opts.map(function (o) {
            return '<label class="wz-check" style="margin-right:18px"><input type="checkbox" data-mf="' + k
              + '" value="' + esc(o) + '"' + (arr.indexOf(o) > -1 ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('');
        }
        function sw(k, label) {
          return '<label class="wz-check"><input type="checkbox" data-sw="' + k + '" value="1"'
            + (d[k] ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
        }
        function paint() {
          var inner = cfg.fields(d, frow, input, select, checks, textarea, sw);
          root.innerHTML = inner.indexOf('drawer-card') > -1 ? inner
            : '<div class="drawer-card"><div class="drawer-card-title">' + esc(cfg.cardTitle || '基础信息')
            + '</div><div class="drawer-card-body">' + inner + '</div></div>';
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var key = el.getAttribute('data-f');
            var sync = function () {
              d[key] = el.value;
              /* 字数统计（研发 el-input show-word-limit）：容器 .wz-inp-count 里带 .wz-count */
              var cnt = el.parentNode ? el.parentNode.querySelector('.wz-count') : null;
              if (cnt && el.maxLength > 0) cnt.textContent = el.value.length + '/' + el.maxLength;
            };
            el.oninput = sync;
            el.onchange = function () {
              sync();
              /* repaintOn：这些字段变化会带动其它只读项/文案（如换集群后网关类型、地址标签要跟着变） */
              if (cfg.repaintOn && cfg.repaintOn.indexOf(key) > -1) paint();
            };
          });
          root.querySelectorAll('[data-mf]').forEach(function (cb) {
            cb.onchange = function () {
              var k = cb.getAttribute('data-mf'), v = cb.value;
              d[k] = d[k] || [];
              if (cb.checked) { if (d[k].indexOf(v) < 0) d[k].push(v); }
              else d[k] = d[k].filter(function (x) { return x !== v; });
            };
          });
          root.querySelectorAll('[data-sw]').forEach(function (cb) {
            cb.onchange = function () { d[cb.getAttribute('data-sw')] = cb.checked ? 1 : 0; };
          });
          /* 页面自定义控件（开关 / 复选 / 子表增删）：交给 cfg.mount，回调里可用 d 与 paint */
          cfg.mount && cfg.mount(root, d, paint);
          /* 页脚开关（[data-df]）：勾选值直接写进 d，保存时随表单一起提交 */
          box.querySelectorAll('[data-df]').forEach(function (el) {
            var k = el.getAttribute('data-df');
            el.onchange = function () { d[k] = el.checked ? 1 : 0; };
          });
        }
        paint();
        box.querySelector('[data-lp-save]').onclick = function () {
          var err = cfg.validate ? cfg.validate(d) : '';
          if (err) return UI.toast(err, 'error');
          cfg.save(d);
          UI.toast(cfg.okText || '操作成功', 'success');
          close();
          cfg.after && cfg.after();
        };
      }
    });
  }

  /* 只读详情抽屉：kv 列表 */
  function detailDrawer(cfg) {
    var rows = cfg.rows || [];
    var h = '<div class="drawer-card"><div class="drawer-card-title">' + esc(cfg.cardTitle || '详情')
      + '</div><div class="drawer-card-body"><div class="lp-kv">'
      + rows.map(function (r) {
        return '<div class="lp-kv-item"><span class="k">' + esc(r[0]) + '</span><span class="v">'
          + (r[2] ? r[1] : esc(r[1])) + '</span></div>';
      }).join('') + '</div></div></div>';
    if (cfg.extra) h += cfg.extra;
    UI.drawer({
      title: cfg.title, width: cfg.width || 560, bodyClass: 'has-cards', body: h,
      footer: '<button class="el-button" data-act="cancel">关闭</button>'
    });
  }

  /* 原型未展开的次级按钮（如上传、选择应用）统一给一句提示，避免点了没反应 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-lp-noop]') : null;
    if (!t) return;
    UI.toast('该操作在原型中不展开', 'info');
  });

  return {
    esc: esc, num: num, row: row, tag: tag, mono: mono, ell: ell, st: st, autoSt: autoSt,
    listPage: listPage, formDrawer: formDrawer, detailDrawer: detailDrawer,
    searchHtml: searchHtml, layoutSearch: layoutSearch, pager: pager
  };
})();
