/* ==========================================================================
   资源 › Web应用（/resource/application/system）
   全部逻辑按 1.8.4.0 研发代码复刻：
     views/Resource/Application/System/index.vue           列表 / 搜索 / 工具条 / 行操作
     .../ApplicationEdit.vue + EditSteps/FirstStep|SecondStep.vue   新增/编辑 三步向导
     .../ApplicationDetail.vue                             详情（750）
     .../ApiServiceEdit.vue                                API 服务
     .../ExceptEdit.vue                                     例外（认证校验 / WAF 校验）
     .../TrafficColor.vue                                   流量染色（800）
     .../AppMaintain.vue                                    维护（560 弹窗）
     .../ChangeGroup.vue                                    修改分组（弹窗）
   ========================================================================== */
(function () {
  var curGrp = '';          /* '' = 全部应用 */
  var showEmpty = true;     /* 是否显示空分组 */
  var F = { kwName: '', kwId: '', kwAddr: '', proto: '', server: '' };

  var PROTO = ['HTTP', 'HTTPS', 'HTTPS → HTTP', 'HTTP → HTTPS'];
  var SERVER = ['HTTP/HTTPS', 'WebSocket', 'dubbo', 'SpringCloud', '无API服务'];
  var ACCESS = ['域名', '泛域名', '虚拟IP', '真实IP'];
  /* 复刻 utils/config.ts 的 getPlatformMap：operation 即数组下标 */
  var PLATFORMS = ['默认', 'Windows', 'MacOS', 'Linux', 'Android', 'IOS', 'HarmonyNext', 'HarmonyMobile'];
  var BROWSERS = ['系统默认浏览器', 'Chrome', 'Edge', 'Firefox', 'Safari'];

  /* 内置图标：复刻实际发布环境的下拉清单（15 项预置 + 本地上传）
     前 4 项 id 与研发 TYPE_ID_MAP 对齐：web=1 / mail=2 / main=3 / sub=4 */
  function icoSvg(inner, bg) {
    return 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
      + '<rect width="32" height="32" rx="7" fill="' + bg + '"/>' + inner + '</svg>');
  }
  var APP_ICONS = [
    { id: 'web', name: 'Web应用', src: icoSvg(
      '<rect x="6.5" y="8.5" width="19" height="15" rx="2" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M6.5 13h19" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="9.5" cy="10.8" r=".9" fill="#fff"/><circle cx="12.2" cy="10.8" r=".9" fill="#fff"/>', '#7B61FF') },
    { id: 'mail', name: '邮件应用', src: icoSvg(
      '<rect x="6" y="9.5" width="20" height="13" rx="2" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M6.8 10.6L16 17.4l9.2-6.8" stroke="#fff" stroke-width="1.8" fill="none"/>', '#FF7D00') },
    { id: 'main', name: '主机资源', src: icoSvg(
      '<rect x="7" y="7.5" width="18" height="12" rx="1.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M11 23.5h10M16 19.5v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#2E7CF6') },
    { id: 'sub', name: '子网资源', src: icoSvg(
      '<circle cx="16" cy="9" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="8.5" cy="22" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="23.5" cy="22" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M16 11.6v3.9M14 16.2l-4.2 3.6M18 16.2l4.2 3.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#FFB400') },
    { id: 'office', name: '协同办公', src: icoSvg(
      '<circle cx="12" cy="12.5" r="3.2" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="21" cy="12.5" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M6.5 22.5c0-3.2 2.5-5.2 5.5-5.2s5.5 2 5.5 5.2M19 17.8c2.9 0 4.8 1.9 4.8 4.7" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#2E7CF6') },
    { id: 'cloud', name: '云服务', src: icoSvg(
      '<path d="M11.2 22.5h10.4a4 4 0 0 0 .5-8 5.6 5.6 0 0 0-10.7-1.4 3.9 3.9 0 0 0-.2 9.4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>', '#3B82F6') },
    { id: 'design', name: '设计中心', src: icoSvg(
      '<path d="M16 6.5l2.4 6.1 6.1 2.4-6.1 2.4L16 23.5l-2.4-6.1L7.5 15l6.1-2.4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>', '#F0524B') },
    { id: 'doc', name: '文档中心', src: icoSvg(
      '<path d="M10 6.5h8.2L23 11.3v14.2H10z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'
      + '<path d="M18 6.5v5h5M13 16h7M13 19.5h5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#2D7FF9') },
    { id: 'data', name: '数据分析', src: icoSvg(
      '<path d="M8 23.5V17M13.4 23.5V11.5M18.8 23.5V14.5M24.2 23.5V8.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>', '#FF9F0A') },
    { id: 'monitor', name: '监控系统', src: icoSvg(
      '<path d="M6.5 19.5a9.5 9.5 0 1 1 19 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'
      + '<path d="M16 19.5l4.6-4.2" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'
      + '<circle cx="16" cy="19.5" r="1.8" fill="#fff"/>'
      + '<path d="M6.5 24h19" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#0095E5') },
    { id: 'manage', name: '管理系统', src: icoSvg(
      '<circle cx="16" cy="16" r="3.2" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M16 6.5v3M16 22.5v3M25.5 16h-3M9.5 16h-3M22.7 9.3l-2.1 2.1M11.4 20.6l-2.1 2.1M22.7 22.7l-2.1-2.1M11.4 11.4L9.3 9.3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#22B07D') },
    { id: 'db', name: '数据库', src: icoSvg(
      '<ellipse cx="16" cy="9.5" rx="7.5" ry="3" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M8.5 9.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M8.5 16c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" fill="none" stroke="#fff" stroke-width="1.8"/>', '#1E7BD6') },
    { id: 'debug', name: '调试工具', src: icoSvg(
      '<path d="M20.4 8.2a5 5 0 0 0-6.3 6.3L7.5 21.1a1.9 1.9 0 1 0 2.7 2.7l6.6-6.6a5 5 0 0 0 6.3-6.3l-2.7 2.7-2.4-.6-.6-2.4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>', '#8E5BF0') },
    { id: 'vcs', name: '版本控制', src: icoSvg(
      '<circle cx="10" cy="9" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="10" cy="23" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<circle cx="22" cy="13" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/>'
      + '<path d="M10 11.6v8.8M22 15.6c0 4.2-3.4 5.2-6.2 5.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', '#F97316') },
    { id: 'security', name: '安全系统', src: icoSvg(
      '<path d="M16 6.5l8 3v6.9c0 4.4-3.2 7.6-8 9.1-4.8-1.5-8-4.7-8-9.1V9.5z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'
      + '<path d="M12.6 16.2l2.4 2.4 4.6-4.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', '#00B42A') }
  ];

  /* 维护时间：研发 status 2=维护中（已生效）、3=计划维护（未开始） */
  var MAINTAIN = {
    kms: { st: 2, b: '2026-12-10 09:00:00', e: '2026-12-20 09:00:00' },
    report: { st: 3, b: '2026-12-15 00:00:00', e: '' }
  };

  /* ---------------------------- 数据口径 ---------------------------- */
  function extId(a) { return a.id; }
  function portOf(a) {
    var m = /:(\d+)$/.exec(a.addr || '');
    return m ? m[1] : '';
  }
  function maintOf(a) {
    if (a.maintain === '维护中') return { st: 2, txt: '维护中', b: (MAINTAIN[a.id] || {}).b || '2026-12-10 09:00:00', e: (MAINTAIN[a.id] || {}).e || '' };
    if (a.maintain === '定时维护') return { st: 3, txt: '计划维护', b: (MAINTAIN[a.id] || {}).b || '2026-12-15 00:00:00', e: (MAINTAIN[a.id] || {}).e || '' };
    return { st: 1, txt: '正常' };
  }
  function publishedOf(a) { return a.st === '已发布' ? 1 : 0; }

  /* 数据中心是资源列表的上下文：切中心后只列本中心的应用（研发各 index.vue 都带 data_center_id） */
  function dcApps() {
    return WEB_APPS.filter(function (a) { return !a.dc || a.dc === window.APP_DC; });
  }

  function groups() {
    var names = [], list = dcApps();
    list.forEach(function (a) { if (names.indexOf(a.grp) < 0) names.push(a.grp); });
    /* 研发接口按 empty_enable 返回空分组；这里固定带一个空组，供「显示/隐藏空分组」切换 */
    if (names.indexOf('空分组') < 0) names.push('空分组');
    return names.map(function (n) {
      return { name: n, count: list.filter(function (a) { return a.grp === n; }).length };
    });
  }

  function rowsOf() {
    var list = dcApps().filter(function (a) {
      if (curGrp && a.grp !== curGrp) return false;
      if (F.kwName && a.name.indexOf(F.kwName) < 0) return false;
      if (F.kwId && extId(a).indexOf(F.kwId) < 0) return false;
      if (F.kwAddr && (a.addr + ' ' + a.addrC).indexOf(F.kwAddr) < 0) return false;
      if (F.proto && a.proto !== F.proto) return false;
      return true;
    });
    return list;
  }

  /* ---------------------------- 页面 ---------------------------- */
  function render(host) {
    var rows = rowsOf();
    var gs = groups();
    var h = '<div class="md-layout">'
      + '<div class="sag-tree-panel">'
      + '<div class="sag-tree-head"><span class="title">应用分组</span>'
      + '<span class="act" data-act="toggle-empty">' + (showEmpty ? '隐藏空分组' : '显示空分组') + '</span></div>'
      + '<div class="sag-tree-body">'
      + '<div class="sag-tree-node' + (curGrp === '' ? ' is-current' : '') + '" data-grp="">'
      + '<span class="node-label">全部应用</span><span class="node-count">' + dcApps().length + '</span></div>'
      + gs.filter(function (g) { return showEmpty || g.count > 0; }).map(function (g) {
        return '<div class="sag-tree-node' + (curGrp === g.name ? ' is-current' : '') + '" data-grp="' + esc(g.name) + '">'
          + '<span class="node-label">' + esc(g.name) + '</span><span class="node-count">' + g.count + '</span></div>';
      }).join('')
      + '</div></div>'
      + '<div class="md-right">' + searchHtml() + tableHtml(rows) + '</div></div>';
    host.innerHTML = h;
    bind(host);
  }

  /* 搜索区：复刻 sag-web-tool 的 Search.vue —— 只给 placeholder 不给 label，
     一行放不下就折叠，按钮「更多筛选 / 收起」内嵌在表单流里（不是外挂一行） */
  function searchHtml() {
    function inp(ph, key) {
      return '<span class="el-input"><span class="el-input__wrapper">'
        + '<input class="el-input__inner" placeholder="' + esc(ph) + '" data-f="' + key + '"'
        + ' value="' + esc(F[key] || '') + '"></span></span>';
    }
    function sel(ph, opts, key) {
      var v = F[key] || '';
      return '<span class="el-select" data-opts=\'' + JSON.stringify(opts) + '\' data-ph="' + esc(ph)
        + '" data-key="' + key + '" data-value="' + esc(v) + '">'
        + '<span class="el-select__wrapper"><span class="el-select__placeholder' + (v ? ' has-value' : '') + '">'
        + esc(v || ph) + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
    }
    return '<div class="sag-search"><div class="sag-search-form"><div class="sag-search-form-inner">'
      + '<div class="sag-search-item" data-search-item>' + inp('请输入应用系统名称', 'kwName') + '</div>'
      + '<div class="sag-search-item" data-search-item>' + inp('请输入应用标识', 'kwId') + '</div>'
      + '<div class="sag-search-item" data-search-item>' + inp('请输入应用域名或IP地址', 'kwAddr') + '</div>'
      + '<div class="sag-search-item" data-search-item>' + sel('请选择使用的协议', PROTO, 'proto') + '</div>'
      + '<div class="sag-search-item" data-search-item>' + sel('请选择API服务类型', SERVER, 'server') + '</div>'
      + '<button class="el-button is-text sag-search-toggle" data-more style="display:none">更多筛选'
      + sagIcon('arrow_down', 12) + '</button>'
      + '</div></div><div class="sag-search-actions">'
      + '<button class="el-button" data-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-query>查询</button></div></div>';
  }

  /* 折叠逻辑按 Search.vue 的 calculateLayout：量第一行能放几项，超出的收起 */
  var searchMore = false;
  function layoutSearch(host) {
    var inner = host.querySelector('.sag-search-form-inner');
    if (!inner) return;
    var items = Array.prototype.slice.call(inner.querySelectorAll('[data-search-item]'));
    var more = inner.querySelector('[data-more]');
    if (!items.length || !more) return;
    var i;
    for (i = 0; i < items.length; i++) items[i].style.display = '';
    var firstTop = items[0].offsetTop, fit = items.length;
    for (i = 0; i < items.length; i++) { if (items[i].offsetTop > firstTop) { fit = i; break; } }
    var overflow = fit < items.length;
    more.style.display = overflow ? '' : 'none';
    if (!overflow) { searchMore = false; return; }
    more.innerHTML = (searchMore ? '收起' : '更多筛选')
      + sagIcon('arrow_down', 12, searchMore ? 'ico-flip' : '');
    if (!searchMore) for (i = fit; i < items.length; i++) items[i].style.display = 'none';
  }

  function tableHtml(rows) {
    var cols = [
      { t: '应用系统', w: 152, v: function (a) { return '<span class="ellipsis" style="display:block" title="' + esc(a.name) + '">' + esc(a.name) + '</span>'; } },
      { t: '应用标识', w: 100, v: function (a) { return '<span class="ellipsis" style="display:block" title="' + esc(extId(a)) + '">' + esc(extId(a)) + '</span>'; } },
      { t: '访问地址(无端)', w: 150, v: function (a) { return '<span class="ellipsis" style="display:block" title="' + esc(a.addr) + '">' + esc(a.addr) + '</span>'; } },
      { t: '访问地址(有端)', w: 150, v: function (a) { return '<span class="ellipsis" style="display:block" title="' + esc(a.addrC) + '">' + esc(a.addrC) + '</span>'; } },
      { t: '虚拟IP', w: 96, tip: '虚拟IP是由平台自动分配给应用的逻辑IP地址，在网络通信过程中用于替代其真实IP地址，实现应用隐身安全', v: function (a) { return esc(a.vip); } },
      { t: '应用分组', w: 112, v: function (a) { return esc(a.grp); } },
      { t: '协议类型', w: 112, v: function (a) { return esc(a.proto); } },
      { t: '发布状态', w: 88, v: function (a) {
          return publishedOf(a) ? '<span class="st is-green"><i class="dot"></i>已发布</span>' : '<span class="st is-gray"><i class="dot"></i>未发布</span>';
        } },
      { t: 'API数量', w: 82, align: 'right', v: function (a) { return a.api; } },
      { t: '维护状态', w: 104, v: function (a) {
          var m = maintOf(a);
          var tone = m.st === 2 ? 'orange' : m.st === 3 ? 'gray' : 'green';
          return '<span class="st is-' + tone + '" style="display:inline-flex;align-items:center"><i class="dot"></i>' + m.txt
            + (m.st > 1 ? '<span class="tip-i" style="margin-left:6px" data-mtip="' + m.st + '|' + m.b + '|' + (m.e || '—') + '">?</span>' : '')
            + '</span>';
        } }
    ];
    var h = '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
      + '<button class="el-button el-button--primary" data-add>新增</button>'
      + '<button class="el-button el-button--primary" data-need="1" disabled data-grp-change>修改分组</button>'
      + '<button class="el-button el-button--primary" data-need="1" disabled data-maintain>维护</button>'
      + '<button class="el-button el-button--primary" data-need="1" disabled data-maintain-cancel>取消维护</button>'
      + '<button class="el-button" data-need="1" disabled data-del>删除</button>'
      + '</div><div class="sag-table-actions-right">'
      + '</div></div>';

    var totalW = 44 + cols.reduce(function (n, c) { return n + c.w; }, 0) + 158;
    h += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
      + '<col style="width:44px">' + cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('')
      + '<col style="width:158px"></colgroup><thead><tr>'
      + '<th class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</th>'
      + cols.map(function (c) {
        return '<th class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + c.t
          + (c.tip ? UI.tipInfo(c.tip) : '') + '</th>';
      }).join('')
      + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="12"><img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    rows.forEach(function (a, i) {
      h += '<tr data-row="' + i + '">'
        + '<td class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</td>'
        + cols.map(function (c) {
          return '<td class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + c.v(a) + '</td>';
        }).join('')
        + '<td class="el-table__cell col-actions">'
        + '<button class="el-button is-text" data-op="detail">详情</button>'
        + '<button class="el-button is-text" data-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-op="del">删除</button>'
        + '<button class="el-button is-text" data-row-more style="letter-spacing:1px">···</button>'
        + '<div class="op-more hide">'
        + '<div class="el-dropdown-menu__item" data-op="api">API服务</div>'
        + '<div class="el-dropdown-menu__item" data-op="except">例外</div>'
        + '<div class="el-dropdown-menu__item" data-op="stain">染色</div></div>'
        + '</td></tr>';
    });
    h += '</tbody></table></div>'
      + '<button class="sag-table-column-setting-icon" title="列设置">' + sagIcon('set-up', 15) + '</button>'
      + '</div>' + UI.paginationHtml(rows.length, 1, 20);
    return h;
  }

  function bind(host) {
    /* 树 */
    host.querySelectorAll('.sag-tree-node[data-grp]').forEach(function (n) {
      n.onclick = function () { curGrp = n.getAttribute('data-grp'); render(host); };
    });
    var tg = host.querySelector('[data-act="toggle-empty"]');
    if (tg) tg.onclick = function () { showEmpty = !showEmpty; render(host); };

    /* 查询 / 重置 */
    host.querySelector('[data-query]').onclick = function () {
      host.querySelectorAll('[data-f]').forEach(function (i) { F[i.getAttribute('data-f')] = i.value.trim(); });
      host.querySelectorAll('.el-select[data-key]').forEach(function (s) { F[s.getAttribute('data-key')] = s.dataset.value || ''; });
      render(host);
      UI.toast('已按当前条件查询', 'success');
    };
    host.querySelector('[data-reset]').onclick = function () {
      F = { kwName: '', kwId: '', kwAddr: '', proto: '', server: '' };
      render(host);
    };

    /* 搜索区折叠：量完第一行再决定藏哪几项 */
    var more = host.querySelector('[data-more]');
    if (more) more.onclick = function () { searchMore = !searchMore; layoutSearch(host); };
    layoutSearch(host);

    /* 勾选 */
    var rows = rowsOf();
    var sel = {};
    function syncSel() {
      var n = Object.keys(sel).length;
      host.querySelectorAll('[data-need]').forEach(function (b) { b.disabled = !n; });
      var all = host.querySelector('thead .col-check .el-checkbox');
      if (all) all.classList.toggle('is-checked', n > 0 && n === rows.length);
    }
    host.addEventListener('click', function (e) {
      var cb = e.target.closest('td.col-check .el-checkbox');
      if (cb) {
        var idx = cb.closest('tr').getAttribute('data-row');
        var on = !cb.classList.contains('is-checked');
        cb.classList.toggle('is-checked', on);
        if (on) sel[idx] = rows[+idx]; else delete sel[idx];
        syncSel(); return;
      }
      var allCb = e.target.closest('thead .col-check .el-checkbox');
      if (allCb) {
        var onAll = !allCb.classList.contains('is-checked');
        sel = {};
        host.querySelectorAll('tbody td.col-check .el-checkbox').forEach(function (c, i) {
          c.classList.toggle('is-checked', onAll);
          if (onAll) sel[i] = rows[i];
        });
        syncSel(); return;
      }
      /* 维护状态 ? 气泡 */
      var tp = e.target.closest('[data-mtip]');
      if (tp) {
        var p = tp.getAttribute('data-mtip').split('|');
        UI.dialog({
          title: '维护时间', width: 380,
          body: '<div class="kv" style="grid-template-columns:96px 1fr">'
            + '<dt>维护状态</dt><dd>' + p[0].replace('2', '维护中').replace('3', '计划维护') + '</dd>'
            + '<dt>维护开始时间</dt><dd>' + p[1] + '</dd>'
            + '<dt>维护结束时间</dt><dd>' + (p[2] === '—' ? '长期维护' : p[2]) + '</dd></div>',
          footer: '<button class="el-button el-button--primary" data-act="cancel">关闭</button>'
        });
        return;
      }
      /* 行内更多 */
      var moreBtn = e.target.closest('[data-row-more]');
      if (moreBtn) {
        var box = moreBtn.parentNode.querySelector('.op-more');
        var r = moreBtn.getBoundingClientRect();
        var open = box.classList.contains('hide');
        box.classList.toggle('hide', !open);
        if (open) {
          box.style.position = 'fixed'; box.style.top = (r.bottom + 4) + 'px';
          box.style.left = Math.max(12, r.right - 120) + 'px'; box.style.zIndex = 2500;
          var off = function (ev) { if (!box.contains(ev.target)) { box.classList.add('hide'); document.removeEventListener('click', off); } };
          setTimeout(function () { document.addEventListener('click', off); }, 0);
        }
        return;
      }
      var op = e.target.closest('[data-op]');
      if (op) {
        var a = rows[+op.closest('tr').getAttribute('data-row')];
        var k = op.getAttribute('data-op');
        if (k === 'detail') return openDetail(a);
        if (k === 'edit') return openWizard(a);
        if (k === 'del') return delApps([a]);
        if (k === 'api') return apiServiceDrawer(a);
        if (k === 'except') return exceptDrawer(a);
        if (k === 'stain') return stainDrawer(a);
      }
      if (e.target.closest('[data-add]')) return openWizard(null);
      if (e.target.closest('[data-grp-change]')) return changeGroup(sel);
      if (e.target.closest('[data-maintain]')) return maintainDialog(sel, 1);
      if (e.target.closest('[data-maintain-cancel]')) return maintainDialog(sel, 0);
      if (e.target.closest('[data-del]')) return delApps(Object.keys(sel).map(function (k) { return sel[k]; }));
    });
  }

  /* ============================ 新增 / 编辑：三步向导 ============================ */
  function defaults(a) {
    var f = {
      app_name: a ? a.name : '',
      external_app_id: a ? extId(a) : '',
      group_name: a ? a.grp : '',
      app_icon_content: '',
      access_protocol: a ? (a.proto === 'HTTP' ? 'HTTP' : 'HTTPS') : 'HTTP',
      app_protocol: a ? (a.proto === 'HTTPS → HTTP' ? 'HTTP' : a.proto === 'HTTP → HTTPS' ? 'HTTPS' : a.proto === 'HTTP' ? 'HTTP' : 'HTTPS') : 'HTTP',
      access_type: '域名',
      domain: a ? (a.addr || '').replace(/:\d+$/, '') : '',
      domain_prefix: '', domain_suffix: '',
      app_port: a ? portOf(a) : '',
      handle_method: '应用主机处理',
      redirect_url: '',
      pass_code: '302', block_code: '403',
      crt_type: 'RSA证书', is_signed: false,
      is_app_center_access_allow: false,
      start_pc: '', start_pc_type: '地址',
      start_mobile: '', start_mobile_type: '地址',
      open_limit: false, max_limit_num: '', access_timeout: '60',
      nginx_strategy: 'IP Hash',
      appIp: a ? [{ app_router: '/', ip: (a.addr || '').replace(/:\d+$/, ''), port: portOf(a), target_path: '/' }] : []
    };
    return f;
  }
  function protoType(f) {
    if (f.access_protocol === 'HTTP') return f.app_protocol === 'HTTP' ? 'HTTP' : 'HTTP → HTTPS';
    return f.app_protocol === 'HTTP' ? 'HTTPS → HTTP' : 'HTTPS';
  }

  function openWizard(a) {
    var isEdit = !!a;
    var f = defaults(a);
    var st = { step: 1 };
    var d = UI.drawer({
      title: isEdit ? '编辑应用' : '新增应用',
      width: 650,
      bodyClass: 'has-cards',
      body: '<div id="wzRoot"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button" data-wz="prev" style="display:none">上一步</button>'
        + '<button class="el-button" data-wz="next">下一步</button>'
        + '<button class="el-button el-button--primary" data-wz="finish" style="display:none">完成</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#wzRoot');
        var footer = box.querySelector('.sag-drawer-footer');
        var bPrev = footer.querySelector('[data-wz="prev"]');
        var bNext = footer.querySelector('[data-wz="next"]');
        var bFin = footer.querySelector('[data-wz="finish"]');

        /* 步骤条：复制 layout/Steps.vue —— 序号圆点 + 19 号选中态，只显示标题不显示描述 */
        /* 步骤条：复制 layout/Steps.vue
           未到 = 白底灰边灰序号；当前 = 蓝底白序号；已完成 = 蓝底白勾（同一颗 20px 圆） */
        function stepTick() {
          return '<svg viewBox="0 0 12 12" width="11" height="11" fill="none" aria-hidden="true">'
            + '<path d="M2.3 6.15l2.4 2.4 5-5.2" stroke="#fff" stroke-width="1.7" '
            + 'stroke-linecap="round" stroke-linejoin="round"/></svg>';
        }
        function stepsHtml() {
          var titles = ['基本信息', '应用主机', '完成向导'];
          var h = '<div class="form-step"><div class="wz-steps">';
          titles.forEach(function (t, i) {
            var no = i + 1;
            var done = st.step > no;
            var cur = st.step === no;
            h += '<div class="wz-step' + (done ? ' is-done' : '') + (cur ? ' is-cur' : '') + '">'
              + '<span class="wz-step-no">' + (done ? stepTick() : no) + '</span>'
              + '<span class="wz-step-t">' + t + '</span></div>';
            if (i < titles.length - 1) h += '<span class="wz-step-line' + (st.step > no ? ' is-done' : '') + '"></span>';
          });
          return h + '</div></div>';
        }

        function card(title, inner, tip) {
          return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
            + (tip ? '<span class="title-tip">' + esc(tip) + '</span>' : '') + '</div>'
            + '<div class="drawer-card-body">' + inner + '</div></div>';
        }
        function row(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + (opts.tip ? UI.tipInfo(opts.tip) : '') + '</label>'
            + '<div class="el-form-item__content">' + ctl
            + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
        }
        function inp(k, ph, extra) {
          return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="' + esc(f[k] == null ? '' : f[k]) + '" ' + (extra || '') + '>';
        }
        /* 带字数统计的输入框：字数贴框内末尾，不另起一行（研发 el-input show-word-limit 口径） */
        function inpCount(k, ph, max, extra) {
          var v = f[k] == null ? '' : String(f[k]);
          return '<span class="wz-inp-count">'
            + '<input class="wz-inp" data-f="' + k + '" maxlength="' + max + '" placeholder="' + esc(ph)
            + '" value="' + esc(v) + '" ' + (extra || '') + '>'
            + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
        }
        function selInp(k, opts) {
          return '<select class="wz-sel" data-f="' + k + '">' + opts.map(function (o) {
            return '<option' + (f[k] === o ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        function radio(k, opts) {
          return opts.map(function (o) {
            return '<label class="wz-radio"><input type="radio" data-f="' + k + '" name="' + k + '" value="' + esc(o) + '"' + (f[k] === o ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('');
        }
        function check(k, label) {
          return '<label class="wz-check"><input type="checkbox" data-f="' + k + '"' + (f[k] ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
        }

        /* ---------- 应用图标：复刻 AppIcon.vue（当前图标 + 更换图标下拉 + 本地上传） ---------- */
        function iconOf() {
          if (f.app_icon_src) return { id: 'custom', name: '已上传', src: f.app_icon_src };
          return APP_ICONS.filter(function (i) { return i.id === (f.app_icon || 'web'); })[0] || APP_ICONS[0];
        }
        function iconField() {
          var cur = iconOf();
          return '<div class="app-icon-field">'
            + '<img class="app-icon-thumb" src="' + cur.src + '" alt="app-logo">'
            + '<span class="app-icon-trigger" data-icon-open>更换图标' + sagIcon('arrow_down', 12) + '</span>'
            + '<span class="app-icon-tip">支持 2M 以内 (png, jpg, jpeg, gif, svg, webp)</span>'
            + '<div class="app-icon-menu" data-icon-menu hidden>'
            + '<div class="app-icon-list">'
            + APP_ICONS.map(function (ic) {
              return '<div class="app-icon-item' + (ic.id === cur.id ? ' is-on' : '') + '" data-icon="' + ic.id + '">'
                + '<img src="' + ic.src + '" alt=""><span>' + ic.name + '</span>'
                + (ic.id === cur.id ? sagIcon('check-arrow', 14) : '') + '</div>';
            }).join('')
            + '</div>'
            + '<div class="app-icon-sep"></div>'
            + '<label class="app-icon-upload"><input type="file" accept=".png,.jpg,.jpeg,.gif,.svg,.webp" data-icon-file hidden>本地上传</label>'
            + '</div></div>';
        }

        /* ---------- 应用启动：复刻 PlatformSelect.vue ---------- */
        function starts() {
          if (!f.starts || !f.starts.length) f.starts = [{ op: 0, type: 1, url: '', browser: '', pc_type: 1, pc_url: '', mob_type: 1, mob_url: '' }];
          return f.starts;
        }
        function curStart() {
          var list = starts();
          var hit = list.filter(function (x) { return x.op === f.start_tab; })[0];
          return hit || list[0];
        }
        function typeSel(op, field, val, opts) {
          return '<select class="ps-type" data-st="' + op + '|' + field + '">' + opts.map(function (o, i) {
            return '<option value="' + (i + 1) + '"' + (+val === i + 1 ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        function launchAddr(it, field, typeField) {
          var isLocal = +it[typeField] === 3;
          var ph = isLocal ? '用户可以在客户端关联本地程序访问应用'
            : (+it[typeField] === 2 ? '请输入启动应用的URL Schema 地址' : '请输入访问应用的URL地址');
          return '<div class="el-input-group">'
            + '<span class="el-input-group__prepend">' + typeSel(it.op, typeField, it[typeField], ['URL地址', 'URL Schema', '本地程序']) + '</span>'
            + '<input class="wz-inp" data-st="' + it.op + '|' + field + '" placeholder="' + esc(ph) + '"'
            + ' value="' + esc(it[field] || '') + '"' + (isLocal ? ' disabled' : '') + '>'
            + '<span class="ps-info tip-i" data-tip="' + esc(field === 'pc_url'
              ? '若不填写PC端地址，应用中心将不会在PC设备上展示此应用'
              : field === 'mob_url'
                ? '若不填写移动端地址，应用中心将不会在移动设备上展示此应用'
                : 'URL地址用系统默认浏览器打开；URL Schema 用于拉起客户端；本地程序用于关联客户端程序') + '">?</span>'
            + '</div>';
        }
        function startHtml() {
          var allow = !!f.allow_quick;
          var h = row('快捷访问', check('allow_quick', '允许在应用中心快捷访问'));
          h += row('启动方式', '<span class="ps-gray">请设置应用系统的启动方式</span>');
          if (!allow) return h;

          var list = starts();
          if (f.start_tab == null) f.start_tab = list[0].op;
          var cur = curStart();
          f.start_tab = cur.op;

          h += '<div class="ps-head"><div class="ps-tabs">'
            + list.map(function (it) {
              return '<span class="ps-tab' + (it.op === cur.op ? ' is-on' : '') + '" data-start-tab="' + it.op + '">'
                + PLATFORMS[it.op] + '</span>';
            }).join('')
            + '</div><span class="ps-add" data-start-add>' + sagIcon('plus', 16) + '</span>';

          h += '</div>';

          if (cur.op === 0) {
            h += '<div class="ps-default-tip">设置应用默认启动地址，对URL地址访问时使用系统默认浏览器</div>'
              + row('PC终端', launchAddr(cur, 'pc_url', 'pc_type'))
              + row('移动终端', '<div class="el-input-group">'
                + '<span class="el-input-group__prepend">' + typeSel(cur.op, 'mob_type', cur.mob_type, ['URL地址', 'URL Schema']) + '</span>'
                + '<input class="wz-inp" data-st="' + cur.op + '|mob_url" placeholder="' + esc(+cur.mob_type === 2 ? '请输入启动应用的URL Schema 地址' : '请输入访问应用的URL地址')
                + '" value="' + esc(cur.mob_url || '') + '">'
                + '<span class="ps-info tip-i" data-tip="若不填写移动端地址，应用中心将不会在移动设备上展示此应用">?</span>'
                + '</div>');
          } else {
            h += row('启动地址', launchAddr(cur, 'url', 'type'));
            if (+cur.type === 1 && cur.op !== 4 && cur.op !== 5) {
              h += row('浏览器', '<select class="wz-sel" data-st="' + cur.op + '|browser">'
                + BROWSERS.map(function (b) {
                  return '<option' + (b === cur.browser ? ' selected' : '') + '>' + esc(b) + '</option>';
                }).join('') + '</select>');
            }
          }
          return h;
        }

        function step1() {
          var h = '';
          h += card('应用信息',
            row('应用系统', '<div style="display:flex;gap:8px;align-items:center">' + inpCount('app_name', '请输入应用系统名称', 20, isEdit ? 'disabled' : '') + '</div>', { required: !isEdit })
            + row('应用标识', inpCount('external_app_id', '请输入应用标识', 100), { required: true })
            + row('应用分组', selInp('group_name', groups().map(function (g) { return g.name; })), { required: true })
            + row('应用图标', iconField()));

          h += card('协议类型',
            row('访问协议', selInp('access_protocol', ['HTTP', 'HTTPS']), { required: true })
            + row('应用协议', selInp('app_protocol', ['HTTP', 'HTTPS']), { required: true }));

          var addrCtl;
          if (f.access_type === '泛域名') {
            addrCtl = '<div style="display:flex;align-items:center;gap:8px;width:100%">'
              + inp('domain_prefix', '域名前缀，必须添加通配符*', 'maxlength="200" style="width:228px"')
              + '<span>.</span>'
              + inp('domain_suffix', '请输入后缀域名', 'maxlength="200" style="width:218px"')
              + '</div>';
          } else {
            addrCtl = '<div class="el-input-group"><span class="el-input-group__prepend">' + (f.access_protocol === 'HTTP' ? 'http://' : 'https://') + '</span>'
              + inp('domain', f.access_type === '真实IP' ? '请输入IP地址' : '域名长度为1-128字符', 'maxlength="128"') + '</div>';
          }
          h += card('访问地址',
            row('访问方式', selInp('access_type', ACCESS), { required: true })
            + row('访问地址', addrCtl, { required: true })
            + row('端口号', '<div style="display:flex;align-items:center;gap:12px;width:100%">' + inp('app_port', '请输入端口号', 'maxlength="5"')
              + UI.tipInfo('请输入网关上为本应用开放的访问端口号（端口范围1-65535）。建议集中使用网关上已开放的端口，避免网关开放过多端口导致风险扩大。') + '</div>', { required: true }));

          h += card('响应处理',
            row('处理方式', radio('handle_method', ['应用主机处理', '网关强制重定向']), { required: true })
            + row('认证回调地址', '<div style="display:flex;align-items:flex-start;gap:12px;width:100%">'
              + '<textarea class="wz-ta" data-f="redirect_url" maxlength="255" placeholder="请输入http://、https://开头的地址信息" style="flex:1;width:0">' + esc(f.redirect_url) + '</textarea>'
              + UI.tipInfo('请输入身份认证成功后应用的跳转地址，若不设置将会跳转到应用访问地址。') + '</div>')
            + row('响应状态码', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
              + inp('pass_code', '请输入认证响应状态码', 'style="flex:1;width:0"')
              + UI.tipInfo('认证响应状态码，用于表示认证异常，网关在无法成功跳转至认证页面时，通过它告知应用进行页面重定向，默认为302。')
              + inp('block_code', '请输入阻断响应状态码', 'style="flex:1;width:0"')
              + UI.tipInfo('阻断响应状态码，用于表示网关阻断访问时返回给应用的状态码，默认为403。')
              + '</div>', { required: true }));

          var pt = protoType(f);
          if ((pt === 'HTTPS' || pt === 'HTTPS → HTTP') && f.access_type !== '虚拟IP' && f.access_type !== '真实IP') {
            h += card('应用证书',
              row('应用证书', '<div style="width:100%">' + radio('crt_type', ['RSA标准证书', 'SM2国密证书']) + '<div style="margin-top:8px">' + check('is_signed', '未匹配到有效证书时，使用自签证书') + '</div></div>')
              + '<div class="sag-resource-tip is-info" style="margin-top:8px">'
              + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content">网关通过该证书进行应用流量加解密，如您想确认应用证书上传情况，请前往【资源】-【基本配置】-【应用证书】查看。<span class="wz-link" data-go-cert>点击前往</span></div>'
              + '</div>');
          }
          h += card('应用启动', startHtml());
          return h;
        }

        function step2() {
          /* 必填星号：研发 addRules 里 ip / port / app_router / target_path 都 required */
          var req = '<i class="wz-req">*</i>';
          var tbl = '<div class="wz-route-form" style="margin-top:0">'
            + '<div class="wz-rf-row"><label>' + req + '目标主机' + UI.tipInfo('目标主机指应用部署的服务器主机，此处可填写目标主机的ip地址或域名地址，若应用主机之前有负载设备，可直接填写应用负载的映射地址。若应用主机是网段地址，格式为172.16.10.0/24。') + '</label>'
            + '<input class="wz-inp" data-f="rt_ip" placeholder="请输入应用主机IP或域名" style="flex:1">'
            + '<input class="wz-inp" data-f="rt_port" placeholder="端口" style="width:96px"></div>'
            + '<div class="wz-rf-row"><label>' + req + '请求路由' + UI.tipInfo('请求路由是指网关接收到的应用请求中包含的URl路由参数。1.请求路由必须以/或.开始，如：/aaa，.aaa。2.当请求路由包含"."时，目标路由必须填写为"/"。3.若无路由转发要求，请求路由和目标路由只需填写"/"。4.路由规则列表读取优先级/aaa&gt;.aaa&gt;/。') + '</label>'
            + '<input class="wz-inp" data-f="rt_router" placeholder="以 / 或 . 开头，如 /portal" style="flex:1"></div>'
            + '<div class="wz-rf-row"><label>' + req + '目标路由' + UI.tipInfo('请求路由是指网关接收到的应用请求中包含的URl路由参数。1.请求路由必须以/或.开始，如：/aaa，.aaa。2.当请求路由包含"."时，目标路由必须填写为"/"。3.若无路由转发要求，请求路由和目标路由只需填写"/"。4.路由规则列表读取优先级/aaa&gt;.aaa&gt;/。') + '</label>'
            + '<input class="wz-inp" data-f="rt_target" placeholder="以 / 或 . 开头，如 /" style="flex:1">'
            + '<button class="el-button el-button--primary" data-add-route>添加</button></div></div>'
            + '<table class="wz-mini"><colgroup><col><col style="width:150px"><col style="width:80px"><col style="width:150px"><col style="width:90px"></colgroup>'
            + '<thead><tr><th>请求路由</th><th>主机地址</th><th>端口</th><th>目标路由</th><th>操作</th></tr></thead><tbody>';
          if (!f.appIp.length) {
            tbl += '<tr><td colspan="5" class="wz-mini-empty">还没有路由，填写后点「添加」</td></tr>';
          } else {
            f.appIp.forEach(function (r, i) {
              tbl += '<tr><td class="mono">' + esc(r.app_router) + '</td><td>' + esc(r.ip) + '</td><td>' + esc(r.port)
                + '</td><td class="mono">' + esc(r.target_path) + '</td>'
                + '<td><button class="el-button is-text" data-route-del="' + i + '">删除</button></td></tr>';
            });
          }
          tbl += '</tbody></table>';
          var limit = '<div class="el-form-item"><label class="el-form-item__label">连接限制</label><div class="el-form-item__content">'
            + check('open_limit', '开启') + '</div></div>'
            + row('最大连接数', '<div style="display:flex;align-items:center;gap:12px;width:100%"><input class="wz-inp" data-f="max_limit_num" placeholder="请输入最大应用连接数" value="' + esc(f.max_limit_num) + '"' + (f.open_limit ? '' : ' disabled') + '>'
            + UI.tipInfo('网关与应用建立的最大并发连接数，请填写小于应用可承载的最大并发数。') + '</div>')
            + row('超时时间(秒)', '<div style="display:flex;align-items:center;gap:12px;width:100%"><input class="wz-inp" data-f="access_timeout" value="' + esc(f.access_timeout) + '" placeholder="请输入应用主机响应超时时间">'
            + UI.tipInfo('超时时间指网关可等待应用响应返回的最大时间。一旦超时，网关启动熔断保护策略自动断开应用连接。') + '</div>', { required: true });

          var lb = row('负载均衡策略', '<div style="display:flex;align-items:center;gap:12px;width:100%">' + selInp('nginx_strategy', ['IP Hash', '加权轮询', '轮询', '随机'])
            + UI.tipInfo('IP Hash：根据终端IP地址哈希分配，保证同一客户端请求发送到同一服务器上。\n加权轮询：按应用服务器性能权重分配请求，可确保服务器负载均衡和性能优化。\n轮询：按应用服务器按顺序排列接受请求，平衡负载。\n随机：随机选择服务器处理请求，简单易行但可能不均。') + '</div>', { required: true });
          return card('路由设置', tbl, '(主机配置决定了网关将安全流量转发至应用主机的实际路径地址)')
            + card('连接限制', limit, '(连接限制配置决定了网关与应用能够建立的最大连接数以及响应的超时时间)')
            + card('负载均衡', lb, '(负载均衡配置决定了网关在转发应用请求时所采用的负载策略)');
        }

        /* 完成向导：照发布环境（图标 + 「应用数据已更新」 + 一行说明），按钮留在抽屉底部 */
        function step3() {
          return UI.completeStep({});
        }

        function paint() {
          /* 重绘前清掉挂在 body 上的平台浮层，避免残留 */
          var stray = document.querySelector('.ps-pop');
          if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
          root.innerHTML = stepsHtml() + (st.step === 1 ? step1() : st.step === 2 ? step2() : step3());
          /* 完成页整页白底（复刻 CompleteStep 的 :has(.complete-step) 规则） */
          root.parentNode.classList.toggle('is-done', st.step === 3);
          /* 完成页底部只留「取消 + 完成」，和发布环境一致 */
          footer.style.display = '';
          bPrev.style.display = st.step === 2 ? '' : 'none';
          bFin.style.display = st.step >= 2 ? '' : 'none';
          bFin.textContent = st.step === 3 ? '完成' : '保存';
          bNext.style.display = st.step >= 2 ? 'none' : '';
          bindStep();
        }

        function readForm() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            if (el.type === 'radio') { if (el.checked) f[k] = el.value; }
            else if (el.type === 'checkbox') f[k] = el.checked;
            else f[k] = el.value;
          });
          readStarts();
        }

        /* 启动地址 / 类型 / 浏览器：写回当前平台项 */
        function readStarts() {
          root.querySelectorAll('[data-st]').forEach(function (el) {
            var p = el.getAttribute('data-st').split('|');
            var it = starts().filter(function (x) { return x.op === +p[0]; })[0];
            if (it) it[p[1]] = el.value;
          });
        }

        function validate1() {
          if (!f.app_name) return '请填写应用系统名称';
          if (!f.external_app_id) return '请填写应用标识';
          if (!f.group_name) return '请选择应用分组';
          if (f.access_type === '泛域名') {
            if (!f.domain_prefix) return '请填写域名前缀正则';
            if (!f.domain_suffix) return '请填写域名后缀';
          } else if (!f.domain) return '请填写访问地址';
          if (!f.app_port) return '请填写端口号';
          if (!/^\d+$/.test(f.app_port) || +f.app_port < 1 || +f.app_port > 65535) return '端口号取值 1–65535';
          if (f.access_type === '真实IP' && !/^(\d{1,3}\.){3}\d{1,3}$/.test(f.domain)) return '访问方式为真实IP时，访问地址需填 IP';
          return '';
        }
        function validate2() {
          if (!f.appIp.length) return '请至少添加一条路由';
          if (!f.access_timeout) return '请填写超时时间';
          if (+f.access_timeout <= 0 || +f.access_timeout > 1000) return '超时时间取值 1–1000 秒';
          if (f.open_limit && !f.max_limit_num) return '开启连接限制后需填写最大连接数';
          return '';
        }

        function bindStep() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            var ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' ? 'change' : 'input';
            el.addEventListener(ev, function () {
              readForm();
              /* 字数统计实时回写（不重绘，避免输入焦点丢失） */
              var wrap = el.parentNode;
              var cnt = wrap && wrap.classList && wrap.classList.contains('wz-inp-count')
                ? wrap.querySelector('.wz-count') : null;
              if (cnt) cnt.textContent = el.value.length + '/' + el.getAttribute('maxlength');
              /* 联动：切换访问方式 / 协议 / 连接限制 / 快捷访问 时重绘 */
              if (k === 'access_type' || k === 'access_protocol' || k === 'app_protocol'
                || k === 'open_limit' || k === 'crt_type' || k === 'allow_quick') {
                paint();
              }
              if (k === 'app_protocol' && st.step === 2) paint();
            });
          });

          /* ---------- 应用图标：下拉 / 选内置 / 本地上传 ---------- */
          var icoTrigger = root.querySelector('[data-icon-open]');
          var icoMenu = root.querySelector('[data-icon-menu]');
          if (icoTrigger && icoMenu) {
            icoTrigger.onclick = function (e) {
              e.stopPropagation();
              icoMenu.hidden = !icoMenu.hidden;
            };
            root.querySelectorAll('[data-icon]').forEach(function (it) {
              it.onclick = function () {
                readForm();
                f.app_icon = it.getAttribute('data-icon');
                f.app_icon_src = '';
                paint();
              };
            });
            var icoFile = root.querySelector('[data-icon-file]');
            if (icoFile) icoFile.onchange = function () {
              var fl = icoFile.files && icoFile.files[0];
              if (!fl) return;
              if (fl.size > 2 * 1024 * 1024) {
                UI.toast('图标大小不能超过 2M', 'error');
                icoFile.value = '';
                return;
              }
              var rd = new FileReader();
              rd.onload = function () {
                readForm();
                f.app_icon = 'custom';
                f.app_icon_src = rd.result;
                paint();
                UI.toast('图标已更新', 'success');
              };
              rd.readAsDataURL(fl);
            };
          }

          /* ---------- 应用启动：平台页签 / 新增平台 / 启动地址 ---------- */
          root.querySelectorAll('[data-start-tab]').forEach(function (t) {
            t.onclick = function () {
              readForm();
              f.start_tab = +t.getAttribute('data-start-tab');
              f.platPop = false;
              paint();
            };
          });
          /* 选操作系统：浮层挂 body（对齐 el-popover 的 teleport），避免被抽屉滚动容器裁掉 */
          var psAdd = root.querySelector('[data-start-add]');
          var psPop = null;
          function closePlatPop() {
            if (!psPop) return;
            if (psPop.parentNode) psPop.parentNode.removeChild(psPop);
            psPop = null;
            document.removeEventListener('click', onDocClick);
          }
          function onDocClick(ev) {
            if (!psPop) return;
            if (psPop.contains(ev.target) || (ev.target.closest && ev.target.closest('[data-start-add]'))) return;
            closePlatPop();
          }
          function openPlatPop(anchor) {
            readForm();
            f.platTmp = starts().map(function (x) { return x.op; });
            var el = document.createElement('div');
            el.className = 'ps-pop';
            el.style.cssText = 'position:fixed;z-index:3000;';
            el.innerHTML = '<div class="ps-pop-t">请选择操作系统</div><div class="ps-pop-list">'
              + PLATFORMS.map(function (name, op) {
                return '<label class="ps-pop-item"><input type="checkbox" data-plat="' + op + '"'
                  + (f.platTmp.indexOf(op) > -1 ? ' checked' : '') + '><i></i>' + esc(name) + '</label>';
              }).join('')
              + '</div><div class="ps-pop-foot">'
              + '<button class="el-button el-button--primary el-button--small" data-plat-ok>确定</button></div>';
            document.body.appendChild(el);
            var r = anchor.getBoundingClientRect();
            el.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
            el.style.top = Math.max(8, r.top - el.offsetHeight - 8) + 'px';
            psPop = el;
            el.querySelectorAll('[data-plat]').forEach(function (cb) {
              cb.onchange = function () {
                var op = +cb.getAttribute('data-plat');
                if (cb.checked) {
                  if (f.platTmp.indexOf(op) < 0) f.platTmp.push(op);
                } else {
                  f.platTmp = f.platTmp.filter(function (x) { return x !== op; });
                }
              };
            });
            el.querySelector('[data-plat-ok]').onclick = function () {
              var old = starts();
              var ops = f.platTmp.slice().sort(function (a, b) { return a - b; });
              if (!ops.length) return UI.toast('请至少选择一个操作系统', 'error');
              f.starts = ops.map(function (op) {
                var hit = old.filter(function (x) { return x.op === op; })[0];
                return hit || { op: op, type: 1, url: '', browser: '', pc_type: 1, pc_url: '', mob_type: 1, mob_url: '' };
              });
              f.start_tab = ops[0];
              closePlatPop();
              paint();
            };
            setTimeout(function () { document.addEventListener('click', onDocClick); }, 0);
          }
          if (psAdd) psAdd.onclick = function (e) {
            e.stopPropagation();
            if (psPop) { closePlatPop(); return; }
            openPlatPop(psAdd);
          };
          root.querySelectorAll('[data-st]').forEach(function (el) {
            var ev = el.tagName === 'SELECT' ? 'change' : 'input';
            el.addEventListener(ev, function () {
              var p = el.getAttribute('data-st').split('|');
              var it = starts().filter(function (x) { return x.op === +p[0]; })[0];
              if (!it) return;
              it[p[1]] = el.value;
              /* 类型切换会改 placeholder / disabled，需要重绘 */
              if (/^(type|pc_type|mob_type)$/.test(p[1])) paint();
            });
          });

          var add = root.querySelector('[data-add-route]');
          if (add) add.onclick = function () {
            readForm();
            var ip = (f.rt_ip || '').trim(), port = (f.rt_port || '').trim();
            var router = (f.rt_router || '').trim(), target = (f.rt_target || '').trim();
            if (!ip) return UI.toast('请填写目标主机', 'error');
            if (!port) return UI.toast('请填写端口', 'error');
            if (!/^[/.]/.test(router)) return UI.toast('请求路由必须以 / 或 . 开头', 'error');
            if (!/^[/.]/.test(target)) return UI.toast('目标路由必须以 / 或 . 开头', 'error');
            var dup = f.appIp.some(function (r) { return r.ip === ip && String(r.port) === port && r.app_router === router; });
            if (dup) return UI.toast('该路由已存在', 'error');
            f.appIp.push({ app_router: router, ip: ip, port: port, target_path: target });
            f.rt_router = ''; f.rt_target = '';
            paint(); UI.toast('已添加', 'success');
          };
          root.querySelectorAll('[data-route-del]').forEach(function (b) {
            b.onclick = function () { f.appIp.splice(+b.getAttribute('data-route-del'), 1); paint(); UI.toast('已删除', 'success'); };
          });
          var gc = root.querySelector('[data-go-cert]');
          if (gc) gc.onclick = function () { close(); location.hash = '#/resource/application/certificate'; };
          /* 完成页的「完成」在页内（CompleteStep 的 extra 插槽） */
          var wc = root.querySelector('[data-wz-close]');
          if (wc) wc.onclick = function () { close(); };
        }

        bNext.onclick = function () {
          readForm();
          if (st.step === 3) { save(); close(); return; }
          var e = validate1();
          if (e) return UI.toast(e, 'error');
          st.step = 2; paint();
        };
        bPrev.onclick = function () { readForm(); st.step = Math.max(1, st.step - 1); paint(); };
        bFin.onclick = function () {
          /* 完成页的「完成」＝关掉抽屉回列表，不再提交 */
          if (st.step === 3) { close(); render(document.getElementById('pageHost')); return; }
          readForm();
          var e = validate2();
          if (e) return UI.toast(e, 'error');
          save();
          st.step = 3; paint();
        };

        function save() {
          var pt = protoType(f);
          var addr = f.domain + ':' + f.app_port;
          if (isEdit) {
            a.name = f.app_name; a.grp = f.group_name; a.proto = pt;
            a.addr = addr; a.addrC = addr;
          } else {
            WEB_APPS.unshift({
              name: f.app_name, id: f.external_app_id, addr: addr, addrC: addr,
              vip: '—', grp: f.group_name, proto: pt, st: '未发布', api: 0, maintain: '正常'
            });
          }
          UI.toast('操作成功', 'success');
          render(document.getElementById('pageHost'));
        }

        paint();
      }
    });
  }

  /* ============================ 详情（ApplicationDetail.vue，750） ============================ */
  function openDetail(a) {
    var TABS = [
      { key: 'security', name: '安全防护', cols: ['时间', '用户ID', '用户IP', '策略类型', '防护策略', '触发原因'] },
      { key: 'single', name: '单包鉴权', cols: ['时间', '终端标识', '终端IP', 'SDP服务', '授权网关', '数据通道', '结果'] },
      { key: 'user', name: '用户鉴权', cols: ['时间', '用户ID', '用户IP', 'SDP服务', '网关节点', '数据通道', '结果'] },
      { key: 'data', name: '数据安全', cols: ['时间', '用户ID', '用户IP', 'URL地址', '数据标签', '敏感等级', '脱敏前数据', '脱敏后数据'] }
    ];
    var TIMES = [[1, '今日'], [2, '7日'], [3, '本周'], [4, '本月']];
    var RANK_IPS = ['203.0.113.24', '198.51.100.7', '192.0.2.55', '203.0.113.88', '198.51.100.31', '192.0.2.146'];
    var RANK_LOCS = ['中国 北京', '中国 广东 深圳', '中国 浙江 杭州', '中国 上海', '中国 江苏 南京', '美国 加利福尼亚'];
    var USERS = [
      ['demo62', '192.168.8.99', 'ZT-8F3A21C4'],
      ['demo55', '10.20.21.118', 'ZT-8F3A22D9'],
      ['demo57', '10.20.21.121', 'ZT-8F3A230B'],
      ['demo01', '10.20.9.72', 'ZT-8F3A244E'],
      ['demo58', '10.21.3.44', 'ZT-8F3A2517'],
      ['demo02', '10.20.22.44', 'ZT-8F3A268A']
    ];
    var CHANNELS = ['微隧道', '隧道传输', '透明代理', '令牌接入'];
    var GATEWAYS = ['网关-深圳-01', '网关-深圳-02', '网关-北京-01'];
    var MASK = [
      ['/api/user/info', '身份证号', '高敏感', '440301199001011234', '440301********1234'],
      ['/seeyon/rest/hr/employee', '手机号', '中敏感', '13812345678', '138****5678'],
      ['/report/finance/detail', '银行卡号', '高敏感', '6222020200112233445', '**** **** **** 3445'],
      ['/api/contact/list', '邮箱地址', '低敏感', 'demo68@example.com', 'zh***@example.com']
    ];
    var SDP_NAME = '默认网关集群 / David-SDP';
    var seed = 0, i;
    for (i = 0; i < (a.name || 'app').length; i++) seed += (a.name || 'app').charCodeAt(i);

    var ch = { sec: 1, visit: 1, audit: 1, tab: 'security', page: 1, size: 10 };

    function multi(t) { return t === 1 ? 1 : t === 2 ? 4.5 : t === 3 ? 2.7 : 10.8; }
    function secOf(t) {
      var m = multi(t);
      var total = Math.max(4, Math.round((46 + (seed % 9) * 4) * m));
      var high = Math.round(total * 0.16), mid = Math.round(total * 0.4), low = Math.max(0, total - high - mid);
      var def = Math.round(total * 0.91), block = Math.round(def * 0.68), black = Math.round((def - block) * 0.52), replenish = Math.max(0, def - block - black);
      var weights = [0.28, 0.21, 0.17, 0.12, 0.22], names = ['SQL注入攻击', 'XSS脚本攻击', '命令执行攻击', '路径穿越攻击', '其它攻击'];
      var types = [], used = 0;
      names.forEach(function (nm, idx) {
        var v = idx === names.length - 1 ? Math.max(0, total - used) : Math.max(1, Math.round(total * weights[idx]));
        used += v; types.push({ name: nm, value: v });
      });
      var ranks = [0.3, 0.22, 0.17, 0.12, 0.1, 0.09].map(function (w, idx) {
        return { ip: RANK_IPS[(seed + idx) % RANK_IPS.length], location: RANK_LOCS[(seed + idx) % RANK_LOCS.length], frequency: Math.max(1, Math.round(total * w)) };
      }).sort(function (x, y) { return y.frequency - x.frequency; });
      return {
        total: total, high: high, mid: mid, low: low,
        def: def, block: block, black: black, replenish: replenish,
        types: types, ranks: ranks
      };
    }
    function axisOf(t) {
      var L = [], k;
      if (t === 1) { for (k = 0; k <= 23; k += 2) L.push(('0' + k).slice(-2) + ':00'); }
      else if (t === 2) { for (k = 6; k >= 0; k--) L.push('12/' + (15 - k)); }
      else if (t === 3) L = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
      else { for (k = 1; k <= 30; k += 2) L.push(k + '日'); }
      return L;
    }
    function trendOf(t) {
      var ax = axisOf(t), base = 58 + (seed % 11) * 4;
      return { axis: ax, vals: ax.map(function (_, k) { return Math.max(1, Math.round(base * (0.68 + ((seed + k * 13 + t * 7) % 50) / 100))); }) };
    }
    function stampOf(t, k) {
      var day = t === 1 ? 15 : t === 2 ? 15 - (k % 7) : t === 3 ? 9 + (k % 7) : 1 + (k % 15);
      var hh = 8 + (k % 10), mm = (k * 17 + seed) % 60;
      return '2026-12-' + ('0' + day).slice(-2) + ' ' + ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2) + ':0' + (k % 10);
    }
    function auditRows(tab, t) {
      var rows = [], n, u, idx = seed + t * 3;
      for (n = 0; n < 12; n++) {
        u = USERS[(idx + n) % USERS.length];
        if (tab === 'security') {
          rows.push([
            stampOf(t, n), u[0], u[1],
            ['访问控制策略', '安全防护策略', '终端准入策略', '数据保护策略'][(idx + n) % 4],
            ['阻断', '二次认证', '黑名单'][(idx + n) % 3],
            ['未授权访问应用', '终端环境不合规', '来源IP存在攻击行为', '非工作时间访问'][(idx + n) % 4]
          ]);
        } else if (tab === 'single') {
          rows.push([stampOf(t, n), u[2], u[1], SDP_NAME, GATEWAYS[(idx + n) % GATEWAYS.length], CHANNELS[(idx + n) % CHANNELS.length], n % 6 === 5 ? '失败' : '成功']);
        } else if (tab === 'user') {
          rows.push([stampOf(t, n), u[0], u[1], SDP_NAME, GATEWAYS[(idx + n) % GATEWAYS.length], CHANNELS[(idx + n) % CHANNELS.length], n % 7 === 6 ? '失败' : '成功']);
        } else {
          var mk = MASK[(idx + n) % MASK.length];
          rows.push([stampOf(t, n), u[0], u[1], mk[0], mk[1], mk[2], mk[3], mk[4]]);
        }
      }
      return rows;
    }

    function seg(kind, cur) {
      return '<span class="sdp-tseg" data-ad-time="' + kind + '">' + TIMES.map(function (o) {
        return '<span class="sdp-tseg-item' + (o[0] === cur ? ' is-active' : '') + '" data-v="' + o[0] + '">' + o[1] + '</span>';
      }).join('') + '</span>';
    }
    function cinfo(title, total, metrics) {
      var cls = ['is-red', 'is-orange', 'is-green'];
      return '<div class="sdp-cinfo"><div class="sdp-cinfo-head"><span>' + esc(title) + '</span><b>' + LP.num(total) + '</b></div>'
        + '<div class="sdp-cinfo-row">' + metrics.map(function (m, k) {
          return '<span>' + esc(m[0]) + ':<b class="' + cls[k] + '">' + LP.num(m[1]) + '</b></span>';
        }).join('') + '</div></div>';
    }
    function dRow(k, v) { return '<div class="wz-desc-i"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }

    var dcName = '总部深圳数据中心';
    if (typeof DATA_CENTERS !== 'undefined') {
      var dc = DATA_CENTERS.filter(function (d) { return d.id === a.dc || d.n === a.dc; })[0];
      if (dc) dcName = dc.n;
    }

    var body = ''
      + '<div class="drawer-card ad-basic"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
      + '<div class="wz-desc">'
      + dRow('应用名称', a.name) + dRow('数据中心', dcName)
      + dRow('应用分组', a.grp || '—') + dRow('协议类型', a.proto || '—')
      + dRow('发布状态', publishedOf(a) ? '已发布' : '未发布') + dRow('SDP服务', SDP_NAME)
      + '</div></div></div>'

      + '<div class="drawer-card"><div class="drawer-card-title sdp-card-title"><span>安全防护</span>' + seg('sec', 1) + '</div>'
      + '<div class="drawer-card-body">'
      + '<div class="sdp-sec-cards" data-ad-metrics></div>'
      + '<div class="sdp-sec-analysis">'
      + '<div class="sdp-sec-col"><div class="sdp-chart-t">攻击类型分布</div><div class="sdp-chart-box" data-ad-pie></div></div>'
      + '<div class="sdp-sec-col"><div class="sdp-chart-t">攻击源排名(TOP10)</div>'
      + '<div class="sdp-rank-table" data-ad-rank></div></div>'
      + '</div></div></div>'

      + '<div class="drawer-card"><div class="drawer-card-title sdp-card-title"><span>访问用户趋势</span>' + seg('visit', 1) + '</div>'
      + '<div class="drawer-card-body"><div class="sdp-trend-box"><div class="sdp-trend-t">访问用户趋势</div>'
      + '<div class="sdp-chart-host" data-ad-trend></div></div></div></div>'

      + '<div class="drawer-card"><div class="drawer-card-title sdp-card-title"><span>应用审计</span>' + seg('audit', 1) + '</div>'
      + '<div class="drawer-card-body">'
      + '<div class="sdp-btabs" data-ad-tabs>' + TABS.map(function (t, k) {
        return '<span class="sdp-btab' + (k === 0 ? ' is-active' : '') + '" data-ad-tab="' + t.key + '">' + t.name + '</span>';
      }).join('') + '</div>'
      + '<div class="sdp-btable" data-ad-table></div></div></div>';

    UI.drawer({
      titleHtml: '<span class="sdp-detail-title">' + sagIcon('platform', 18) + '<span>应用详情</span></span>',
      width: 750, bodyClass: 'has-cards ad-detail-drawer', body: body,
      footer: '<button class="el-button el-button--primary" data-act="cancel">关闭</button>',
      onMount: function (root) {
        function q(sel) { return root.querySelector(sel); }

        function drawSec() {
          var d = secOf(ch.sec);
          var mb = q('[data-ad-metrics]');
          if (mb) {
            mb.innerHTML = cinfo('攻击总数', d.total, [['高危', d.high], ['中危', d.mid], ['低危', d.low]])
              + cinfo('主动防御', d.def, [['阻断', d.block], ['黑名单', d.black], ['二次认证', d.replenish]]);
          }
          var pie = q('[data-ad-pie]');
          if (pie) {
            var items = d.types.map(function (it, k) {
              return { name: it.name, value: it.value, color: CH.PIE_COLORS[k % CH.PIE_COLORS.length] };
            });
            pie.innerHTML = CH.donut({
              w: Math.max(200, pie.clientWidth || 270), h: 210, legendRight: false, labels: false, outer: 0.8, items: items
            }) + '<div class="sdp-pie-legend">' + items.map(function (it) {
              return '<span><i style="background:' + it.color + '"></i>' + esc(it.name) + '<b>' + LP.num(it.value) + '</b></span>';
            }).join('') + '</div>';
          }
          var tb = q('[data-ad-rank]');
          if (tb) {
            var h = '<table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + ['排名', '攻击源', 'IP归属地', '攻击次数'].map(function (c) { return '<th class="el-table__cell">' + c + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            d.ranks.forEach(function (row, k) {
              h += '<tr><td class="el-table__cell">' + (k + 1) + '</td><td class="el-table__cell">' + esc(row.ip) + '</td>'
                + '<td class="el-table__cell">' + esc(row.location) + '</td><td class="el-table__cell">' + LP.num(row.frequency) + '</td></tr>';
            });
            tb.innerHTML = h + '</tbody></table>';
          }
        }
        function drawTrend() {
          var box = q('[data-ad-trend]');
          if (!box) return;
          var t = trendOf(ch.visit);
          box.innerHTML = CH.line({
            w: Math.max(200, box.clientWidth || 660), h: Math.max(120, box.clientHeight || 280),
            labels: t.axis, series: [{ data: t.vals, color: '#5B8FF9', area: false }], minInterval: 1
          });
        }
        function drawTable() {
          var box = q('[data-ad-table]');
          if (!box) return;
          var def = TABS.filter(function (t) { return t.key === ch.tab; })[0] || TABS[0];
          var rows = auditRows(ch.tab, ch.audit);
          var total = rows.length;
          var pages = Math.max(1, Math.ceil(total / ch.size));
          if (ch.page > pages) ch.page = pages;
          var slice = rows.slice((ch.page - 1) * ch.size, ch.page * ch.size);
          var minW = Math.max(710, def.cols.length * 112);
          var h = '<div class="sdp-btable-wrap"><table class="el-table is-fixed-layout" style="width:100%;min-width:' + minW + 'px"><thead><tr>'
            + def.cols.map(function (c) { return '<th class="el-table__cell">' + c + '</th>'; }).join('')
            + '</tr></thead><tbody>';
          slice.forEach(function (r) {
            h += '<tr>' + r.map(function (v) { return '<td class="el-table__cell" title="' + esc(String(v)) + '">' + esc(String(v)) + '</td>'; }).join('') + '</tr>';
          });
          if (!slice.length) h += '<tr><td class="el-table__cell sdp-empty" colspan="' + def.cols.length + '">暂无数据</td></tr>';
          h += '</tbody></table></div>' + LP.pager(total, ch.page, ch.size);
          box.innerHTML = h;
          box.querySelectorAll('[data-pg]').forEach(function (btn) {
            btn.onclick = function () {
              var v = btn.getAttribute('data-pg');
              if (v === 'prev') ch.page = Math.max(1, ch.page - 1);
              else if (v === 'next') ch.page = Math.min(pages, ch.page + 1);
              else ch.page = +v || ch.page;
              drawTable();
            };
          });
          var jp = box.querySelector('[data-pg-jump]');
          if (jp) jp.onkeydown = function (e) {
            if (e.key !== 'Enter') return;
            ch.page = Math.min(pages, Math.max(1, parseInt(jp.value, 10) || 1));
            drawTable();
          };
        }

        root.addEventListener('click', function (e) {
          var s = e.target.closest('.sdp-tseg-item');
          if (s) {
            var wrap = s.closest('[data-ad-time]');
            if (!wrap) return;
            var kind = wrap.getAttribute('data-ad-time');
            wrap.querySelectorAll('.sdp-tseg-item').forEach(function (x) { x.classList.remove('is-active'); });
            s.classList.add('is-active');
            ch[kind] = +s.getAttribute('data-v');
            if (kind === 'sec') drawSec();
            else if (kind === 'visit') drawTrend();
            else { ch.page = 1; drawTable(); }
            return;
          }
          var tab = e.target.closest('.sdp-btab');
          if (tab) {
            root.querySelectorAll('.sdp-btab').forEach(function (x) { x.classList.remove('is-active'); });
            tab.classList.add('is-active');
            ch.tab = tab.getAttribute('data-ad-tab');
            ch.page = 1;
            drawTable();
          }
        });

        drawSec();
        drawTrend();
        drawTable();
      }
    });
  }
  function dRow(k, v) { return '<div class="wz-desc-i"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }
  function pieSvg(data) {
    var total = data.reduce(function (s, d) { return s + d.v; }, 0);
    var colors = ['#0095E5', '#5AD8A6', '#FF9D4D', '#C2C8D5'];
    var start = -Math.PI / 2;
    var cx = 80, cy = 80, r = 62;
    var paths = data.map(function (d, i) {
      var ang = d.v / total * Math.PI * 2;
      var x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
      var x2 = cx + r * Math.cos(start + ang), y2 = cy + r * Math.sin(start + ang);
      var large = ang > Math.PI ? 1 : 0;
      var p = 'M' + cx + ' ' + cy + 'L' + x1 + ' ' + y1 + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2 + 'Z';
      start += ang;
      return '<path d="' + p + '" fill="' + colors[i % 4] + '"/>';
    }).join('');
    return '<div class="wz-pie"><svg viewBox="0 0 160 160" width="160" height="160">' + paths
      + '<circle cx="80" cy="80" r="34" fill="#fff"/>'
      + '<text x="80" y="76" text-anchor="middle" font-size="11" fill="#8F9195">攻击总数</text>'
      + '<text x="80" y="94" text-anchor="middle" font-size="18" font-weight="600" fill="#2E3239">' + total + '</text></svg>'
      + '<div class="wz-pie-lg">' + data.map(function (d, i) {
        return '<div><i style="background:' + colors[i % 4] + '"></i>' + esc(d.n) + ' <b>' + d.v + '</b></span></div>';
      }).join('') + '</div></div>';
  }
  function lineSvg(arr) {
    var W = 400, H = 170, PL = 34, PB = 24, PT = 10, PR = 10;
    var iw = W - PL - PR, ih = H - PT - PB;
    var max = Math.max.apply(null, arr) * 1.15;
    var pts = arr.map(function (v, i) {
      return [PL + iw / (arr.length - 1) * i, PT + ih - v / max * ih];
    });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var grid = '';
    for (var g = 0; g <= 4; g++) {
      var gy = PT + ih / 4 * g;
      grid += '<line x1="' + PL + '" y1="' + gy + '" x2="' + (W - PR) + '" y2="' + gy + '" stroke="#EEF0F3"/>'
        + '<text x="' + (PL - 6) + '" y="' + (gy + 4) + '" font-size="10" fill="#8F9195" text-anchor="end">' + Math.round(max - max / 4 * g) + '</text>';
    }
    var area = d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (PT + ih) + 'L' + PL + ' ' + (PT + ih) + 'Z';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="wz-line">' + grid
      + '<path d="' + area + '" fill="#0095E5" fill-opacity=".08"/>'
      + '<path d="' + d + '" fill="none" stroke="#0095E5" stroke-width="2"/>'
      + pts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#fff" stroke="#0095E5" stroke-width="2"/>'; }).join('')
      + '</svg>';
  }
  function auditTabs() {
    var tabs = ['安全防护', '单次认证', '用户认证', '数据安全'];
    return '<div class="wz-atabs">' + tabs.map(function (t, i) {
      return '<span class="wz-atab' + (i === 0 ? ' is-active' : '') + '" data-atab="' + i + '">' + t + '</span>';
    }).join('') + '</div><div id="atBody">' + auditTable(0) + '</div>';
  }
  function auditTable(k) {
    var cols = {
      0: ['时间', '用户ID', '用户IP', '策略类型', '防护策略', '触发原因'],
      1: ['时间', '终端标识', '终端IP', 'SDP服务', '授权网关', '数据通道', '结果'],
      2: ['时间', '用户ID', '用户IP', 'SDP服务', '网关节点', '数据通道', '结果'],
      3: ['时间', '用户ID', '用户IP', 'URL地址', '数据标签', '敏感等级', '脱敏前', '脱敏后']
    }[k];
    var rows = [
      ['2026-12-11 10:32:11', 'demo62', '192.168.8.99', 'WAF', '阻断', '检测到 SQL 注入'],
      ['2026-12-11 09:58:02', 'demo22', '192.168.9.61', '可信访问', '二次认证', '接入位置变更为外网'],
      ['2026-12-10 17:41:35', 'demo08', '10.20.8.14', 'IP 策略', '阻断', '命中黑名单 IP']
    ];
    var h = '<table class="wz-mini" style="margin-top:8px"><thead><tr>'
      + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>' + cols.map(function (c, i) { return '<td>' + (r[i] == null ? '—' : r[i]) + '</td>'; }).join('') + '</tr>';
    });
    return h + '</tbody></table>';
  }

  /* ============================ API 服务 ============================ */
  function apiServiceDrawer(a) {
    var f = { auth_enable: true, auth_type: '应用密钥校验', app_key: 'app_' + (a.id || 'demo'), app_secret: '••••••••', support_http: a.proto !== '无API服务', support_ws: true };
    UI.drawer({
      title: 'API服务', width: 560, bodyClass: 'has-cards',
      body: '<div id="apiRoot"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-save>保存</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#apiRoot');
        function row(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '"><label class="el-form-item__label">' + esc(label)
            + (opts.tip ? UI.tipInfo(opts.tip) : '') + '</label><div class="el-form-item__content">' + ctl + '</div></div>';
        }
        function switchHtml(k, on) {
          return '<span class="wz-switch' + (on ? ' is-on' : '') + '" data-sw="' + k + '"><i></i><em>' + (on ? '✓' : 'X') + '</em></span>';
        }
        function paint() {
          var h = '';
          h += '<div class="drawer-card"><div class="drawer-card-title">应用鉴权</div><div class="drawer-card-body">'
            + row('身份鉴权', '<label class="wz-check"><input type="checkbox" data-f="auth_enable"' + (f.auth_enable ? ' checked' : '') + '><i></i>开启</label>')
            + row('鉴权方式', '<div style="display:flex;align-items:center;gap:8px;width:100%"><select class="wz-sel" data-f="auth_type"' + (f.auth_enable ? '' : ' disabled') + '>'
              + ['应用密钥校验', '消费者密钥透传校验'].map(function (o) { return '<option' + (f.auth_type === o ? ' selected' : '') + '>' + o + '</option>'; }).join('')
              + '</select><span class="tip-i" data-tip="应用密钥校验：由 SAG 校验应用身份\n消费者密钥透传校验：透传调用方密钥，由后端服务自行校验">?</span></div>', { required: f.auth_enable });
          if (f.auth_type === '应用密钥校验') {
            h += row('身份ID', '<input class="wz-inp" data-f="app_key" value="' + esc(f.app_key) + '" placeholder="请输入身份ID"' + (f.auth_enable ? '' : ' disabled') + '>', { required: f.auth_enable })
              + row('身份密钥', '<input class="wz-inp" data-f="app_secret" type="password" value="' + esc(f.app_secret) + '" placeholder="请输入身份密钥"' + (f.auth_enable ? '' : ' disabled') + '>', { required: f.auth_enable });
          } else if (f.auth_enable) {
            h += '<div class="wz-warn"><b>重要提示</b>选择消费者密钥透传校验后，SAG 不再校验应用身份，后端服务需要自行校验请求方密钥，请确认后端已实现。</div>';
          }
          h += '</div></div>';

          h += '<div class="drawer-card"><div class="drawer-card-title" style="justify-content:space-between"><span>HTTP接口</span>'
            + switchHtml('support_http', f.support_http) + '</div><div class="drawer-card-body">'
            + '<div class="wz-warn"><b>重要提示</b>关闭后该应用的 HTTP 接口不再经 SAG 代理，终端访问会被拒绝。</div></div></div>';

          h += '<div class="drawer-card"><div class="drawer-card-title" style="justify-content:space-between"><span>WebSocket接口</span>'
            + switchHtml('support_ws', f.support_ws) + '</div><div class="drawer-card-body">'
            + '<div class="wz-warn"><b>重要提示</b>关闭后 WebSocket 长连接无法建立，页面上使用实时推送的功能会失效。</div></div></div>';
          root.innerHTML = h;
          bind();
        }
        function bind() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            el.addEventListener('change', function () {
              if (el.type === 'checkbox') f[el.getAttribute('data-f')] = el.checked;
              else f[el.getAttribute('data-f')] = el.value;
              if (el.getAttribute('data-f') === 'auth_type' || el.getAttribute('data-f') === 'auth_enable') paint();
            });
          });
          root.querySelectorAll('[data-sw]').forEach(function (s) {
            s.onclick = function () {
              var k = s.getAttribute('data-sw');
              f[k] = !f[k]; paint();
            };
          });
        }
        paint();
        box.querySelector('[data-save]').onclick = function () {
          if (f.auth_enable && f.auth_type === '应用密钥校验' && (!f.app_key || !f.app_secret)) return UI.toast('请填写身份ID与身份密钥', 'error');
          UI.toast('保存成功', 'success'); close();
        };
      }
    });
  }

  /* ============================ 例外（认证校验 / WAF 校验） ============================ */
  function exceptDrawer(a) {
    var S = {
      tab: 0,
      auth: { open: false, systems: [], ipOpen: false, ips: ['10.20.9.34'], skipIndex: true, urls: ['/login', '/api/health'], params: [{ k: 'ticket', v: 'ignore' }] },
      waf: { urls: [{ url: '/upload', rules: 'SQL注入, XSS' }], ipOpen: false, ips: [] }
    };
    var PLATS = ['统一身份认证平台', '企业微信', '钉钉', 'AD 域', 'LDAP'];

    UI.drawer({
      title: '例外设置', width: 620, bodyClass: 'has-cards',
      body: '<div id="exRoot"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-save>保存</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#exRoot');
        function row(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '"><label class="el-form-item__label">' + esc(label) + '</label>'
            + '<div class="el-form-item__content">' + ctl + '</div></div>';
        }
        function warn(text) { return '<div class="wz-warn">' + text + '</div>'; }
        function mini(cols, rows, delAttr) {
          var h = '<table class="wz-mini"><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('');
          if (delAttr) h += '<th style="width:80px">操作</th>';
          h += '</tr></thead><tbody>';
          if (!rows.length) h += '<tr><td colspan="' + (cols.length + (delAttr ? 1 : 0)) + '" class="wz-mini-empty">暂无数据</td></tr>';
          rows.forEach(function (r, i) {
            var cells = typeof r === 'string' ? [r] : r;
            h += '<tr>' + cells.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('')
              + (delAttr ? '<td><button class="el-button is-text is-danger-text" data-' + delAttr + '="' + i + '">删除</button></td>' : '') + '</tr>';
          });
          return h + '</tbody></table>';
        }

        function authTab() {
          var A = S.auth;
          var h = '';
          h += '<div class="drawer-card"><div class="drawer-card-title">免认证平台</div><div class="drawer-card-body">'
            + row('', '<label class="wz-check"><input type="checkbox" data-k="auth.open"' + (A.open ? ' checked' : '') + '><i></i>开启</label>')
            + row('选择平台', '<div class="wz-chips" data-chips="auth.systems"' + (A.open ? '' : ' data-disabled="1"') + '>'
              + PLATS.map(function (p) {
                return '<span class="wz-chip' + (A.systems.indexOf(p) > -1 ? ' is-on' : '') + '">' + esc(p) + '</span>';
              }).join('') + '</div>')
            + '</div></div>';
          h += '<div class="drawer-card"><div class="drawer-card-title">免认证IP</div><div class="drawer-card-body">'
            + row('', '<label class="wz-check"><input type="checkbox" data-k="auth.ipOpen"' + (A.ipOpen ? ' checked' : '') + '><i></i>开启</label>')
            + row('', '<div style="display:flex;gap:12px;width:100%"><input class="wz-inp" id="exIp" placeholder="请输入免认证 IP 或网段，如 10.20.9.0/24" style="flex:1">'
              + '<button class="el-button el-button--primary" data-add-ip>添加</button></div>')
            + mini(['IP / 网段'], A.ips, 'del-ip')
            + '</div></div>';
          h += '<div class="drawer-card"><div class="drawer-card-title">根路径免认证</div><div class="drawer-card-body">'
            + row('', '<label class="wz-check"><input type="checkbox" data-k="auth.skipIndex"' + (A.skipIndex ? ' checked' : '') + '><i></i>开启</label>')
            + '</div></div>';
          h += '<div class="drawer-card"><div class="drawer-card-title" style="justify-content:space-between"><span>免校验 URL 列表</span>'
            + '<button class="el-button" data-smart>智能学习</button></div><div class="drawer-card-body">'
            + row('', '<div style="display:flex;gap:12px;width:100%"><input class="wz-inp" id="exUrl" placeholder="请输入免校验 URL 路径" style="flex:1">'
              + '<button class="el-button el-button--primary" data-add-url>添加到列表</button></div>')
            + mini(['免校验 URL'], A.urls, 'del-url')
            + warn('<div><b>重要提示</b>支持绝对地址、前缀匹配（/ + *）与完全匹配；路径越短放行范围越大，请谨慎填写。</div>')
            + '</div></div>';
          h += '<div class="drawer-card"><div class="drawer-card-title">免认证参数列表</div><div class="drawer-card-body">'
            + A.params.map(function (p, i) {
              return '<div class="wz-param-row"><input class="wz-inp" data-param-k="' + i + '" value="' + esc(p.k) + '" placeholder="参数名">'
                + '<span>-</span><input class="wz-inp" data-param-v="' + i + '" value="' + esc(p.v) + '" placeholder="参数值">'
                + (i === A.params.length - 1 ? '<button class="el-button el-button--primary" data-add-param>添加</button>' : '')
                + '<button class="el-button el-button--danger" data-del-param="' + i + '">删除</button></div>';
            }).join('') || '<button class="el-button el-button--primary" data-add-param>添加</button>'
            + '</div></div>';
          return h;
        }
        function wafTab() {
          var W = S.waf;
          return '<div class="drawer-card"><div class="drawer-card-title">免校验 URL 列表</div><div class="drawer-card-body">'
            + row('', '<div style="display:flex;gap:12px;width:100%"><input class="wz-inp" id="wafUrl" placeholder="请输入免校验 URL 路径" style="flex:1">'
              + '<button class="el-button el-button--primary" data-add-waf>添加到列表</button></div>')
            + '<table class="wz-mini"><thead><tr><th>免校验 URL</th><th>免检规则</th><th style="width:80px">操作</th></tr></thead><tbody>'
            + (W.urls.length ? W.urls.map(function (u, i) {
              return '<tr><td>' + esc(u.url) + '</td><td><span class="wz-rule-cell"><span class="ellipsis">' + esc(u.rules) + '</span>'
                + '<i class="tip-i" data-waf-rule="' + i + '" style="font-style:normal">' + sagIcon('set-up', 13) + '</i></span></td>'
                + '<td><button class="el-button is-text is-danger-text" data-del-waf="' + i + '">删除</button></td></tr>';
            }).join('') : '<tr><td colspan="3" class="wz-mini-empty">暂无数据</td></tr>')
            + '</tbody></table></div></div>';
        }

        function paint() {
          var tabs = ['认证校验', 'WAF校验'];
          root.innerHTML = '<div class="wz-ctabs">' + tabs.map(function (t, i) {
            return '<span class="wz-ctab' + (i === S.tab ? ' is-active' : '') + '" data-etab="' + i + '">' + t + '</span>';
          }).join('') + '</div>' + (S.tab === 0 ? authTab() : wafTab());
          bind();
        }
        function bind() {
          root.querySelectorAll('[data-etab]').forEach(function (t) {
            t.onclick = function () { S.tab = +t.getAttribute('data-etab'); paint(); };
          });
          root.querySelectorAll('[data-k]').forEach(function (c) {
            c.onchange = function () {
              var k = c.getAttribute('data-k').split('.');
              S[k[0]][k[1]] = c.checked; paint();
            };
          });
          root.querySelectorAll('[data-chips]').forEach(function (box2) {
            box2.querySelectorAll('.wz-chip').forEach(function (c) {
              c.onclick = function () {
                if (box2.dataset.disabled) return UI.toast('请先开启免认证平台', 'warning');
                var p = c.textContent;
                var arr = S.auth.systems;
                var i = arr.indexOf(p);
                if (i > -1) arr.splice(i, 1); else arr.push(p);
                paint();
              };
            });
          });
          var aip = root.querySelector('[data-add-ip]');
          if (aip) aip.onclick = function () {
            var v = (root.querySelector('#exIp').value || '').trim();
            if (!v) return UI.toast('请输入 IP 或网段', 'error');
            S.auth.ips.push(v); paint();
          };
          var aurl = root.querySelector('[data-add-url]');
          if (aurl) aurl.onclick = function () {
            var v = (root.querySelector('#exUrl').value || '').trim();
            if (!v) return UI.toast('请输入 URL 路径', 'error');
            S.auth.urls.push(v); paint();
          };
          var smart = root.querySelector('[data-smart]');
          if (smart) smart.onclick = function () {
            UI.dialog({
              title: '免认证智能学习', width: 460,
              body: '<div class="el-form-item"><label class="el-form-item__label">学习开关</label><div class="el-form-item__content">'
                + '<label class="wz-check"><input type="checkbox" checked><i></i>开启</label></div></div>'
                + '<div class="el-form-item"><label class="el-form-item__label">截止时间</label><div class="el-form-item__content">'
                + '<input class="wz-inp" value="2026-12-31 23:59:59"></div></div>'
                + '<div class="el-form-item"><label class="el-form-item__label">首个校验URL</label><div class="el-form-item__content">'
                + '<textarea class="wz-ta" placeholder="如 /sso/login">/sso/login</textarea></div></div>'
                + '<div class="wz-warn">学习期内 SAG 记录该应用的免校验 URL，到期自动停止；学习结果需人工确认后才生效。</div>',
              footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确认</button>',
              onOk: function () { UI.toast('已保存智能学习配置', 'success'); }
            });
          };
          var ap = root.querySelector('[data-add-param]');
          if (ap) ap.onclick = function () { S.auth.params.push({ k: '', v: '' }); paint(); };
          root.querySelectorAll('[data-del-param]').forEach(function (b) {
            b.onclick = function () { S.auth.params.splice(+b.getAttribute('data-del-param'), 1); paint(); };
          });
          root.querySelectorAll('[data-param-k]').forEach(function (i) {
            i.oninput = function () { S.auth.params[+i.getAttribute('data-param-k')].k = i.value; };
          });
          root.querySelectorAll('[data-param-v]').forEach(function (i) {
            i.oninput = function () { S.auth.params[+i.getAttribute('data-param-v')].v = i.value; };
          });
          root.querySelectorAll('[data-del-ip]').forEach(function (b) {
            b.onclick = function () { S.auth.ips.splice(+b.getAttribute('data-del-ip'), 1); paint(); };
          });
          root.querySelectorAll('[data-del-url]').forEach(function (b) {
            b.onclick = function () { S.auth.urls.splice(+b.getAttribute('data-del-url'), 1); paint(); };
          });
          var aw = root.querySelector('[data-add-waf]');
          if (aw) aw.onclick = function () {
            var v = (root.querySelector('#wafUrl').value || '').trim();
            if (!v) return UI.toast('请输入 URL 路径', 'error');
            S.waf.urls.push({ url: v, rules: '' }); paint();
          };
          root.querySelectorAll('[data-del-waf]').forEach(function (b) {
            b.onclick = function () { S.waf.urls.splice(+b.getAttribute('data-del-waf'), 1); paint(); };
          });
          root.querySelectorAll('[data-waf-rule]').forEach(function (b) {
            b.onclick = function () {
              var i = +b.getAttribute('data-waf-rule');
              UI.dialog({
                title: '设置例外规则 · ' + S.waf.urls[i].url, width: 720,
                body: '<div class="wz-tree-sel">'
                  + '<div class="wz-ts-tree"><div class="wz-ts-t">可选规则</div>'
                  + ['SQL注入', 'XSS', '命令执行', '文件上传', '路径穿越', '敏感信息泄露'].map(function (r) {
                    return '<label class="wz-check" style="display:flex"><input type="checkbox"><i></i>' + r + '</label>';
                  }).join('') + '</div>'
                  + '<div class="wz-ts-picked"><div class="wz-ts-t">已选规则</div><div id="wtsPicked" class="wz-ts-list">'
                  + (S.waf.urls[i].rules || '—').split(/,\s*/).filter(Boolean).map(function (r) {
                    return '<div class="wz-ts-item"><span>' + esc(r) + '</span><em data-rm="' + esc(r) + '">×</em></div>';
                  }).join('') + '</div></div></div>',
                footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确认</button>',
                onMount: function (bx) {
                  bx.addEventListener('change', function (e) {
                    var c = e.target.closest('.wz-check');
                    if (!c) return;
                    var name = c.textContent.trim();
                    var list = bx.querySelector('#wtsPicked');
                    var exist = Array.prototype.some.call(list.querySelectorAll('.wz-ts-item span'), function (s) { return s.textContent === name; });
                    if (c.querySelector('input').checked && !exist) {
                      list.insertAdjacentHTML('beforeend', '<div class="wz-ts-item"><span>' + esc(name) + '</span><em data-rm="' + esc(name) + '">×</em></div>');
                    } else if (!c.querySelector('input').checked) {
                      Array.prototype.forEach.call(list.querySelectorAll('.wz-ts-item'), function (it) {
                        if (it.querySelector('span').textContent === name) it.remove();
                      });
                    }
                  });
                  bx.addEventListener('click', function (e) {
                    var rm = e.target.closest('[data-rm]');
                    if (rm) rm.closest('.wz-ts-item').remove();
                  });
                },
                onOk: function (bx) {
                  var names = Array.prototype.map.call(bx.querySelectorAll('#wtsPicked .wz-ts-item span'), function (s) { return s.textContent; });
                  S.waf.urls[i].rules = names.join(', ');
                  UI.toast('已设置例外规则', 'success');
                  paint();
                }
              });
            };
          });
        }
        paint();
        box.querySelector('[data-save]').onclick = function () { UI.toast('保存成功', 'success'); close(); };
      }
    });
  }

  /* ============================ 流量染色（800） ============================ */
  function stainDrawer(a) {
    var S = {
      req: [{ url: '/api/user/info', open: true, items: [{ op: '新增', key: 'X-SAG-Tag', val: 'employee' }] }],
      res: [],
      body: [],
      replace: [{ url: '/api/report', items: [{ key: 'phone', from: '13800138000', to: '138****8000' }] }]
    };
    var HEADER_KEYS = ['X-SAG-Tag', 'X-User-Id', 'X-Dept', 'X-SAG-Trace', '自定义字段'];
    UI.drawer({
      title: '流量染色', width: 800, bodyClass: 'has-cards',
      body: '<div id="stRoot"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-save>完成</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#stRoot');
        function sec(title, sub, key, withOp) {
          var list = S[key];
          var h = '<div class="drawer-card"><div class="drawer-card-title" style="justify-content:space-between">'
            + '<span>' + title + '<span class="title-tip">' + sub + '</span></span>'
            + '<i class="wz-add-circle" data-add-group="' + key + '">' + sagIcon('plus', 18) + '</i></div><div class="drawer-card-body">';
          if (!list.length) {
            h += '<div class="wz-empty-line">还没有配置，点右上角「+」添加一条 URL</div>';
          }
          list.forEach(function (g, gi) {
            h += '<div class="wz-stain-group"><div class="wz-sg-head" data-toggle="' + key + '.' + gi + '">'
              + '<i>' + (g.open === false ? '▸' : '▾') + '</i><span>请求URL</span>'
              + '<input class="wz-inp is-plain" data-url="' + key + '.' + gi + '" value="' + esc(g.url) + '" placeholder="请输入 URL 路径，如 /api/user/info">'
              + '<em data-del-group="' + key + '.' + gi + '">' + sagIcon('del', 15) + '</em></div>';
            if (g.open !== false) {
              h += '<div class="wz-sg-body">';
              (g.items || []).forEach(function (it, ii) {
                h += '<div class="wz-sg-row"><span>字段属性</span>'
                  + '<select class="wz-sel" data-op="' + key + '.' + gi + '.' + ii + '">'
                  + ['新增', '修改', '删除'].map(function (o) { return '<option' + (it.op === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
                if (withOp) {
                  h += '<select class="wz-sel" data-key="' + key + '.' + gi + '.' + ii + '">'
                    + HEADER_KEYS.map(function (o) { return '<option' + (it.key === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
                } else {
                  h += '<input class="wz-inp" data-key="' + key + '.' + gi + '.' + ii + '" value="' + esc(it.key) + '" placeholder="字段名">';
                }
                if (it.op === '修改') {
                  h += '<input class="wz-inp" data-from="' + key + '.' + gi + '.' + ii + '" value="' + esc(it.from || '') + '" placeholder="原值">';
                }
                if (it.op !== '删除') h += '<input class="wz-inp" data-val="' + key + '.' + gi + '.' + ii + '" value="' + esc(it.val || '') + '" placeholder="新值">';
                h += '<button class="el-button is-text is-danger-text" data-del-item="' + key + '.' + gi + '.' + ii + '">删除</button>';
                if (ii === (g.items || []).length - 1) h += '<button class="el-button is-text" data-add-item="' + key + '.' + gi + '">+ 加字段</button>';
                h += '</div>';
              });
              if (!(g.items || []).length) h += '<button class="el-button" data-add-item="' + key + '.' + gi + '">+ 加字段</button>';
              h += '</div>';
            }
            h += '</div>';
          });
          return h + '</div></div>';
        }
        function paint() {
          root.innerHTML = sec('请求头染色', '按 URL 匹配后修改请求头，用于把身份标签透传给后端', 'req', true)
            + sec('响应头染色', '修改返回给终端的响应头', 'res', true)
            + sec('响应内容染色', '替换响应体中的字段值（JSON）', 'body', false)
            + sec('数据替换', '把响应中的敏感值替换为脱敏值', 'replace', false);
          bind();
        }
        function bind() {
          root.querySelectorAll('[data-add-group]').forEach(function (b) {
            b.onclick = function () { S[b.getAttribute('data-add-group')].push({ url: '', open: true, items: [] }); paint(); };
          });
          root.querySelectorAll('[data-del-group]').forEach(function (b) {
            b.onclick = function () {
              var p = b.getAttribute('data-del-group').split('.');
              S[p[0]].splice(+p[1], 1); paint();
            };
          });
          root.querySelectorAll('[data-toggle]').forEach(function (h) {
            h.onclick = function (e) {
              if (e.target.closest('input') || e.target.closest('[data-del-group]')) return;
              var p = h.getAttribute('data-toggle').split('.');
              var g = S[p[0]][+p[1]];
              g.open = g.open === false; paint();
            };
          });
          root.querySelectorAll('[data-url]').forEach(function (i) {
            i.oninput = function () {
              var p = i.getAttribute('data-url').split('.');
              S[p[0]][+p[1]].url = i.value;
            };
          });
          root.querySelectorAll('[data-add-item]').forEach(function (b) {
            b.onclick = function () {
              var p = b.getAttribute('data-add-item').split('.');
              var g = S[p[0]][+p[1]];
              g.items = g.items || [];
              g.items.push({ op: '新增', key: '', val: '' }); paint();
            };
          });
          root.querySelectorAll('[data-del-item]').forEach(function (b) {
            b.onclick = function () {
              var p = b.getAttribute('data-del-item').split('.');
              S[p[0]][+p[1]].items.splice(+p[2], 1); paint();
            };
          });
          root.querySelectorAll('[data-op]').forEach(function (s) {
            s.onchange = function () {
              var p = s.getAttribute('data-op').split('.');
              S[p[0]][+p[1]].items[+p[2]].op = s.value; paint();
            };
          });
          ['key', 'from', 'val'].forEach(function (f) {
            root.querySelectorAll('[data-' + f + ']').forEach(function (i) {
              if (i.tagName === 'SELECT') return;
              i.oninput = function () {
                var p = i.getAttribute('data-' + f).split('.');
                var it = S[p[0]][+p[1]].items[+p[2]];
                it[f === 'key' ? 'key' : f === 'val' ? 'val' : 'from'] = i.value;
              };
            });
            root.querySelectorAll('select[data-' + f + ']').forEach(function (s) {
              s.onchange = function () {
                var p = s.getAttribute('data-' + f).split('.');
                S[p[0]][+p[1]].items[+p[2]].key = s.value;
              };
            });
          });
        }
        paint();
        box.querySelector('[data-save]').onclick = function () {
          var bad = [];
          ['req', 'res', 'body', 'replace'].forEach(function (k) { S[k].forEach(function (g) { if (!g.url) bad.push(k); }); });
          if (bad.length) return UI.toast('请填写请求URL', 'error');
          UI.toast('保存成功', 'success'); close();
        };
      }
    });
  }

  /* ============================ 维护 / 修改分组 / 删除 ============================ */
  function maintainDialog(sel, action) {
    var ids = Object.keys(sel).map(function (k) { return sel[k]; });
    if (!ids.length) return UI.toast('请勾选应用系统', 'warning');
    if (action === 0) {
      return UI.confirm({
        title: '取消维护', text: '确定取消所选应用的维护状态吗？取消后立即恢复正常访问。',
        onOk: function () {
          ids.forEach(function (a) { a.maintain = '正常'; });
          UI.toast('取消维护成功', 'success');
          render(document.getElementById('pageHost'));
        }
      });
    }
    UI.dialog({
      title: '确认维护', width: 560,
      body: '<div class="wz-warn"><b>提示</b>维护期内终端访问这些应用会被拦截并提示维护中；开始时间留空表示立即生效，结束时间留空表示长期维护。</div>'
        + '<div class="wz-time-row"><span>维护时间</span>'
        + '<input class="wz-inp" id="mtB" placeholder="立即生效" value="">'
        + '<em>至</em>'
        + '<input class="wz-inp" id="mtE" placeholder="长期维护" value=""></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确定</button>',
      onOk: function (bx) {
        var b = bx.querySelector('#mtB').value.trim(), e = bx.querySelector('#mtE').value.trim();
        if (b && e && new Date(e.replace(/-/g, '/')) <= new Date(b.replace(/-/g, '/'))) {
          UI.toast('结束时间必须晚于开始时间', 'error'); return false;
        }
        ids.forEach(function (a) {
          a.maintain = b && new Date(b.replace(/-/g, '/')) > new Date() ? '定时维护' : '维护中';
          MAINTAIN[a.id] = { st: a.maintain === '维护中' ? 2 : 3, b: b || '2026-12-12 00:00:00', e: e };
        });
        UI.toast('设置成功', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  function changeGroup(sel) {
    var ids = Object.keys(sel).map(function (k) { return sel[k]; });
    if (!ids.length) return UI.toast('请勾选应用系统', 'warning');
    UI.dialog({
      title: '修改分组', width: 480,
      body: '<div class="el-form-item"><label class="el-form-item__label">目标分组</label>'
        + '<div class="el-form-item__content"><select class="wz-sel" id="cgSel">'
        + groups().map(function (g) { return '<option>' + esc(g.name) + '</option>'; }).join('')
        + '</select></div></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确定</button>',
      onOk: function (bx) {
        var g = bx.querySelector('#cgSel').value;
        if (!g) return UI.toast('请选择分组', 'error');
        ids.forEach(function (a) { a.grp = g; });
        UI.toast('更新成功', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  function delApps(list) {
    if (!list || !list.length) return UI.toast('请勾选应用系统', 'warning');
    UI.confirm({
      title: '删除应用', tone: 'danger', okText: '删除',
      text: '确定删除所选 ' + list.length + ' 个应用吗？删除后应用的发布配置、应用画像一并失效，且不可恢复。',
      onOk: function () {
        list.forEach(function (a) {
          var i = WEB_APPS.indexOf(a);
          if (i > -1) WEB_APPS.splice(i, 1);
        });
        UI.toast('删除成功', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  window.PAGES['/resource/application/system'] = { title: 'Web应用', render: render };

  /* 数据中心切换后当前页重新按新中心取数（研发每个 index.vue 的请求都带 data_center_id） */
  window.addEventListener('dc-change', function () {
    curGrp = '';
    F = { kwName: '', kwId: '', kwAddr: '', proto: '', server: '' };
    if (location.hash.replace(/^#/, '').split('?')[0] === '/resource/application/system') {
      render(document.getElementById('pageHost'));
    }
  });
})();
