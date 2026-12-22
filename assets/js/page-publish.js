/* ==========================================================================
   资源 › 应用发布（/resource/publish/index）
   事实源：1.8.4.0 views/Resource/Publish/Index/index.vue（列表 + 左树 + 搜索 + 批量）
           views/Resource/Publish/Index/EditPublish.vue（新增 / 编辑发布抽屉）
   文案：public/locales/zh-CN/resource.json resource.publish.* / resource.system.*
   ========================================================================== */
(function () {
  var ROUTE = '/resource/publish/index';

  /* ---------------- 接入服务 / 网关集群（研发 SDP 与网关集群都来自网络模块接口） ---------------- */
  var PUB_SDP = [
    { id: 'apsz-office', name: '深圳办公网 SDP服务', dc: 'dc-sz' },
    { id: 'apsz-prod', name: '深圳生产网 SDP服务', dc: 'dc-sz' },
    { id: 'apbj-dr', name: '北京灾备网 SDP服务', dc: 'dc-bj' }
  ];
  var PUB_WG = [
    { id: 'wg-sz-01', name: '深圳网关集群01', sdp: 'apsz-office' },
    { id: 'wg-sz-02', name: '深圳网关集群02', sdp: 'apsz-prod' },
    { id: 'wg-bj-01', name: '北京网关集群01', sdp: 'apbj-dr' }
  ];

  /* 协议类型：src/utils/config.ts protocolType */
  var PROTOCOLS = ['HTTP', 'HTTPS', 'HTTPS → HTTP', 'TCP', 'UDP', 'HTTP → HTTPS', 'SMTP', 'IMAP', 'POP3'];
  /* 应用类型：src/types/resource.ts ResourceAppType（0 起） */
  var TYPES = ['Web应用', '邮件系统', '网络资源', 'MCP服务'];
  /* 可信平台：src/utils/config.ts getPlatformMap */
  var PLATFORMS = ['默认', 'Windows', 'MacOS', 'Linux', 'Android', 'IOS', 'HarmonyNext', 'HarmonyMobile'];

  /* 应用识别模式（化学工程需求）：默认匹配 / 严格匹配 */
  var ID_MODES = ['默认匹配', '严格匹配'];
  var ID_MODE_TIP = '默认匹配：按「上一跳地址 → Host 头 → 协议默认端口」逐层识别，兼容直连与多级代理。\n严格匹配：只认请求的原始目的地址（域名 + 端口），不读 Host、不补默认端口，匹配不到即拦截。\n使用场景：请求经过 WAF / 反向代理，需防 Host 注入与地址篡改。';

  /* 策略 / 认证下拉：统一从 window.SEC_DATA（安全模块的同一份清单）取名称。
     研发这些下拉都走远程接口，原型里安全模块列表与这里共用 SEC_DATA，
     发布记录存策略名，安全页才能算「被 N 个应用引用」。 */
  function polNames(k) {
    return (window.SEC_DATA[k] || []).map(function (x) { return x.name; });
  }
  var POL = {
    get waf() { return polNames('waf'); },
    get cc() { return polNames('cc'); },
    get fuse() { return polNames('fusing'); },
    get wm() { return polNames('wm'); },
    get desen() { return polNames('desen'); },
    get auth() { return polNames('identity'); },
    get replenish() { return polNames('replenish'); },
    get trusted() { return polNames('trusted'); },
    get mcpAuth() { return polNames('agent'); }
  };

  var S = { node: '', F: {}, page: 1, size: 10, hidden: {} };
  var PUB_ROWS = [];

  function esc(v) { return UI.esc(v == null ? '' : String(v)); }
  function sdpOf(dc) { var s = PUB_SDP.filter(function (x) { return x.dc === dc; })[0]; return s ? s.id : ''; }
  function wgOf(dc) { var w = PUB_WG.filter(function (x) { return x.sdp === sdpOf(dc); })[0]; return w ? w.id : ''; }
  function sdpName(id) { var s = PUB_SDP.filter(function (x) { return x.id === id; })[0]; return s ? s.name : ''; }
  function wgName(id) { var w = PUB_WG.filter(function (x) { return x.id === id; })[0]; return w ? w.name : ''; }
  function protoIdx(p) { var i = PROTOCOLS.indexOf(p); return i < 0 ? 1 : i; }
  function transportText(v) { return v === 1 ? '透明代理' : v === 3 ? 'TCP 隧道' : '隧道传输'; }
  function typeOfApp(id) {
    var hit = -1;
    [window.WEB_APPS, window.MAIL_APPS, window.NET_APPS || window.NET_RES, window.MCP_APPS].forEach(function (arr, i) {
      if (hit > -1) return;
      if ((arr || []).some(function (a) { return a.id === id; })) hit = i;
    });
    return hit;
  }

  /* ---------------- 发布记录：按四类应用的已建应用生成（已发布 / 已配置发布的才进列表） ---------------- */
  function seed() {
    if (PUB_ROWS.length) return;
    var out = [];
    /* 同一数据中心有多个 SDP 服务时按顺序轮流归属，避免全压到第一个上 */
    var seq = {};
    function nextSdp(dc) {
      var list = PUB_SDP.filter(function (s) { return s.dc === dc; });
      if (!list.length) return '';
      var i = seq[dc] = (seq[dc] == null ? 0 : seq[dc] + 1);
      return list[i % list.length].id;
    }
    function wgOfSdp(sdp) {
      var w = PUB_WG.filter(function (x) { return x.sdp === sdp; })[0];
      return w ? w.id : '';
    }
    (window.WEB_APPS || []).forEach(function (a, i) {
      if (a.st === '未发布') return;
      var S0 = window.SEC_DATA;
      out.push({
        id: 'pb-web-' + a.id, code: a.id, name: a.name, type: 0, dc: a.dc || 'dc-sz',
        url: a.addr, proto: protoIdx(a.proto), sdp: nextSdp(a.dc || 'dc-sz'), wg: '',
        transport: 1, dev: 1, user: 1, trust: i % 3 === 0 ? 1 : 0, safe: 1, st: 1, log: 1,
        /* Web 应用默认都挂了 WAF，部分再挂 CC / 熔断 / 水印 / 脱敏，安全页据此算引用数 */
        wafPolicy: S0.waf[i % S0.waf.length].name,
        ccPolicy: i % 2 ? S0.cc[0].name : '',
        fusePolicy: i % 3 === 0 ? S0.fusing[0].name : '',
        wmPolicy: i % 2 ? S0.wm[0].name : '',
        desenPolicy: i % 3 === 1 ? S0.desen[0].name : '',
        desenUrls: i % 3 === 1 ? '/api/user/\n/api/order/' : '',
        authMethod: S0.identity[i % S0.identity.length].name,
        replenish: [S0.replenish[i % S0.replenish.length].name]
      });
    });
    (window.MAIL_APPS || []).forEach(function (a, i) {
      if (a.published !== 1) return;
      out.push({
        id: 'pb-mail-' + a.id, code: a.id, name: a.name, type: 1, dc: a.dc || 'dc-sz',
        url: a.url + ':' + a.port, proto: protoIdx(a.proto), sdp: nextSdp(a.dc || 'dc-sz'), wg: '',
        transport: 2, dev: 1, user: 1, trust: 0, safe: 0, st: 1, log: 1
      });
    });
    ((window.NET_APPS || window.NET_RES) || []).forEach(function (a) {
      if (a.published !== 1) return;
      out.push({
        id: 'pb-net-' + a.id, code: a.id, name: a.name, type: 2, dc: a.dc || 'dc-sz',
        url: a.url + ':' + a.port, proto: protoIdx(a.proto), sdp: nextSdp(a.dc || 'dc-sz'), wg: '',
        transport: 3, dev: 1, user: 0, trust: 0, safe: 0, st: 1, log: 0
      });
    });
    (window.MCP_APPS || []).forEach(function (a) {
      if (a.published !== 1) return;
      out.push({
        id: 'pb-mcp-' + a.id, code: a.id, name: a.name, type: 3, dc: a.dc || 'dc-sz',
        url: a.domain + a.endpoint, proto: protoIdx(a.access), sdp: nextSdp(a.dc || 'dc-sz'), wg: '',
        transport: 1, dev: 1, user: 0, trust: 0, safe: 0, st: 1, log: 1,
        mcpAuth: (window.SEC_DATA.agent[0] || {}).name || ''
      });
    });
    /* 网关集群跟着 SDP 服务走（研发里网关集群按 SDP 过滤） */
    out.forEach(function (r) { r.wg = wgOfSdp(r.sdp); });
    PUB_ROWS = out;
  }

  function rows() {
    var dc = window.APP_DC;
    var f = S.F;
    return PUB_ROWS.filter(function (r) {
      if (r.dc !== dc) return false;
      if (S.node && r.sdp !== S.node) return false;
      if (f.app_alias && r.name.indexOf(f.app_alias) < 0) return false;
      if (f.app_identification && r.code.indexOf(f.app_identification) < 0) return false;
      if (f.app_domain && r.url.indexOf(f.app_domain) < 0) return false;
      if (f.app_type !== '' && f.app_type != null && Number(f.app_type) !== r.type) return false;
      if (f.protocol_type !== '' && f.protocol_type != null && Number(f.protocol_type) !== r.proto) return false;
      if (f.wg_group_id && f.wg_group_id !== wgName(r.wg)) return false;
      if (f.status !== '' && f.status != null && Number(f.status) !== r.st) return false;
      return true;
    });
  }

  /* ---------------------------- 左树 ---------------------------- */
  function treeHtml() {
    var list = PUB_ROWS.filter(function (r) { return r.dc === window.APP_DC; });
    var h = '<div class="sag-tree-panel"><div class="sag-tree-head"><span class="title">接入服务</span></div>'
      + '<div class="sag-tree-body">'
      + '<div class="sag-tree-node' + (S.node === '' ? ' is-current' : '') + '" data-node="">'
      + '<span class="node-label">所有服务</span><span class="node-count">' + list.length + '</span></div>';
    PUB_SDP.filter(function (s) { return s.dc === window.APP_DC; }).forEach(function (s) {
      var cnt = list.filter(function (r) { return r.sdp === s.id; }).length;
      h += '<div class="sag-tree-node' + (S.node === s.id ? ' is-current' : '') + '" data-node="' + esc(s.id) + '">'
        + '<span class="node-label">' + esc(s.name) + '</span><span class="node-count">' + cnt + '</span></div>';
    });
    return h + '</div></div>';
  }

  /* ---------------------------- 搜索（searchOptions 逐项对应 index.vue） ---------------------------- */
  function searchHtml() {
    var defs = [
      { k: 'app_alias', ph: '请输入应用系统名称' },
      { k: 'app_identification', ph: '请输入应用标识', max: 100 },
      { k: 'app_domain', ph: '请输入应用域名或IP地址', max: 128 },
      { k: 'app_type', ph: '请选择资源类型', opts: TYPES },
      { k: 'protocol_type', ph: '请选择协议类型', opts: PROTOCOLS },
      { k: 'wg_group_id', ph: '请选择网关集群', opts: PUB_WG.map(function (w) { return w.name; }) },
      { k: 'status', ph: '请选择发布状态', opts: ['正常', '禁用'] }
    ];
    var h = '<div class="sag-search"><div class="sag-search-form"><div class="sag-search-form-inner">';
    defs.forEach(function (f) {
      var v = S.F[f.k] || '';
      if (f.opts) {
        h += '<div class="sag-search-item" data-search-item>'
          + '<span class="el-select" data-opts=\'' + JSON.stringify(f.opts) + '\' data-ph="' + esc(f.ph)
          + '" data-key="' + f.k + '" data-value="' + esc(v) + '"><span class="el-select__wrapper">'
          + '<span class="el-select__placeholder' + (v ? ' has-value' : '') + '">' + esc(v || f.ph)
          + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span></div>';
      } else {
        h += '<div class="sag-search-item" data-search-item><span class="el-input"><span class="el-input__wrapper">'
          + '<input class="el-input__inner" placeholder="' + esc(f.ph) + '" data-f="' + f.k + '"'
          + (f.max ? ' maxlength="' + f.max + '"' : '') + ' value="' + esc(v) + '"></span></span></div>';
      }
    });
    h += '<button class="el-button is-text sag-search-toggle" data-more style="display:none">更多筛选'
      + sagIcon('arrow_down', 12) + '</button></div></div><div class="sag-search-actions">'
      + '<button class="el-button" data-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-query>查询</button></div></div>';
    return h;
  }

  /* ---------------------------- 表格（tableColumns 逐列对应） ---------------------------- */
  var COLS = [
    { k: 'name', t: '系统名称', w: 150 },
    { k: 'code', t: '资源标识', w: 130 },
    { k: 'type', t: '资源类型', w: 100 },
    { k: 'url', t: '访问地址', w: 190 },
    { k: 'proto', t: '协议', w: 120 },
    { k: 'sdp', t: 'SDP服务', w: 160 },
    { k: 'transport', t: '数据传输', w: 100 },
    { k: 'dev', t: '设备认证', w: 88 },
    { k: 'user', t: '用户认证', w: 88 },
    { k: 'trust', t: '可信访问', w: 88 },
    { k: 'safe', t: '安全策略', w: 88 },
    { k: 'st', t: '发布状态', w: 96 }
  ];

  function tick(on) {
    return '<div class="text-center">' + (on
      ? '<span class="publish-check">✓</span>'
      : '') + '</div>';
  }

  function tableHtml(list) {
    var page = Math.max(1, Math.min(S.page, Math.max(1, Math.ceil(list.length / S.size))));
    S.page = page;
    var slice = list.slice((page - 1) * S.size, page * S.size);
    var h = '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
      + '<button class="el-button el-button--primary" data-add>应用发布</button>'
      + '<button class="el-button" data-need="1" disabled data-del>删除</button>'
      + '<button class="el-button" data-need="1" disabled data-en>启用</button>'
      + '<button class="el-button" data-need="1" disabled data-dis>禁用</button>'
      + '</div><div class="sag-table-actions-right">'
      + '</div></div>';
    var totalW = 44 + COLS.reduce(function (n, c) { return n + c.w; }, 0) + 190;
    h += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
      + '<col style="width:44px">' + COLS.map(function (c, i) { return '<col data-col="' + i + '" style="width:' + c.w + 'px">'; }).join('')
      + '<col style="width:190px"></colgroup><thead><tr>'
      + '<th class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</th>'
      + COLS.map(function (c, i) { return '<th class="el-table__cell" data-col="' + i + '">' + c.t + '</th>'; }).join('')
      + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
    if (!slice.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="' + (COLS.length + 2) + '">'
        + '<img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    slice.forEach(function (r, i) {
      h += '<tr data-row="' + i + '">'
        + '<td class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</td>'
        + '<td class="el-table__cell" data-col="0"><span class="ellipsis" style="display:block" title="' + esc(r.name) + '">' + esc(r.name) + '</span></td>'
        + '<td class="el-table__cell" data-col="1"><span class="ellipsis mono" style="display:block" title="' + esc(r.code) + '">' + esc(r.code) + '</span></td>'
        + '<td class="el-table__cell" data-col="2">' + esc(TYPES[r.type]) + '</td>'
        + '<td class="el-table__cell" data-col="3"><span class="ellipsis" style="display:block" title="' + esc(r.url) + '">' + esc(r.url) + '</span></td>'
        + '<td class="el-table__cell" data-col="4">' + esc(PROTOCOLS[r.proto] || '') + '</td>'
        + '<td class="el-table__cell" data-col="5"><span class="ellipsis" style="display:block" title="' + esc(sdpName(r.sdp)) + '">' + esc(sdpName(r.sdp)) + '</span></td>'
        + '<td class="el-table__cell" data-col="6">' + esc(transportText(r.transport)) + '</td>'
        + '<td class="el-table__cell" data-col="7">' + tick(r.dev === 1) + '</td>'
        + '<td class="el-table__cell" data-col="8">' + tick(r.user === 1) + '</td>'
        + '<td class="el-table__cell" data-col="9">' + tick(r.trust === 1) + '</td>'
        + '<td class="el-table__cell" data-col="10">' + tick(r.safe === 1) + '</td>'
        + '<td class="el-table__cell" data-col="11"><span class="' + (r.st ? 'text-#00B42A' : 'text-#F54141') + '"'
        + ' style="color:' + (r.st ? '#00B42A' : '#F54141') + '">' + (r.st ? '正常' : '禁用') + '</span></td>'
        + '<td class="el-table__cell col-actions">'
        + '<button class="el-button is-text" data-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-op="del">删除</button>'
        + (r.st
          ? '<button class="el-button is-text" data-op="dis">禁用</button>'
          : '<button class="el-button is-text" data-op="en">启用</button>')
        + '</td></tr>';
    });
    h += '</tbody></table></div>'
      + '<button class="sag-table-column-setting-icon" title="列设置" data-colset>' + sagIcon('set-up', 15) + '</button>'
      + '</div>' + UI.paginationHtml(list.length, page, S.size);
    return h;
  }

  function layoutSearch(host) {
    var inner = host.querySelector('.sag-search-form-inner');
    if (!inner) return;
    var items = [].slice.call(inner.querySelectorAll('[data-search-item]'));
    var more = inner.querySelector('[data-more]');
    if (!items.length || !more) return;
    var i;
    for (i = 0; i < items.length; i++) items[i].style.display = '';
    var firstTop = items[0].offsetTop, fit = items.length;
    for (i = 0; i < items.length; i++) { if (items[i].offsetTop > firstTop) { fit = i; break; } }
    var overflow = fit < items.length;
    more.style.display = overflow ? '' : 'none';
    if (!overflow) { S.more = false; return; }
    more.innerHTML = (S.more ? '收起' : '更多筛选') + sagIcon('arrow_down', 12, S.more ? 'ico-flip' : '');
    if (!S.more) for (i = fit; i < items.length; i++) items[i].style.display = 'none';
  }

  function paintCols(host) {
    COLS.forEach(function (c, i) {
      var hide = !!S.hidden[i];
      host.querySelectorAll('[data-col="' + i + '"]').forEach(function (el) { el.style.display = hide ? 'none' : ''; });
    });
  }

  function openColSet(anchor, host) {
    var old = document.querySelector('.el-popover.col-set');
    if (old) { old.remove(); return; }
    var el = document.createElement('div');
    el.className = 'el-popover col-set';
    el.style.position = 'fixed';
    el.innerHTML = '<div class="col-set-t">列设置</div><div class="col-set-list">'
      + COLS.map(function (c, i) {
        return '<label class="ps-pop-item"><input type="checkbox" data-cs="' + i + '"'
          + (S.hidden[i] ? '' : ' checked') + '><i></i>' + esc(c.t) + '</label>';
      }).join('') + '</div>';
    document.body.appendChild(el);
    var r = anchor.getBoundingClientRect();
    el.style.left = Math.min(window.innerWidth - el.offsetWidth - 12, r.right - el.offsetWidth) + 'px';
    el.style.top = (r.bottom + 6) + 'px';
    el.onclick = function (ev) { ev.stopPropagation(); };
    el.querySelectorAll('[data-cs]').forEach(function (cb) {
      cb.onchange = function () {
        var i = +cb.getAttribute('data-cs');
        if (cb.checked) delete S.hidden[i]; else S.hidden[i] = 1;
        paintCols(host);
      };
    });
    setTimeout(function () {
      document.addEventListener('click', function off(ev) {
        if (!el.contains(ev.target)) { el.remove(); document.removeEventListener('click', off); }
      });
    }, 0);
  }

  /* ==========================================================================
     新增 / 编辑应用发布（复刻 EditPublish.vue）
     ========================================================================== */
  function appOptions(dc) {
    var out = [];
    function put(type, arr, nameKey, idKey) {
      (arr || []).forEach(function (a) {
        if ((a.dc || 'dc-sz') !== dc) return;
        out.push({ type: type, id: a[idKey], name: a[nameKey] || a.name, proto: a.proto || a.access || 'HTTPS' });
      });
    }
    put(0, window.WEB_APPS, 'name', 'id');
    put(3, window.MCP_APPS, 'name', 'id');
    put(1, window.MAIL_APPS, 'name', 'id');
    put(2, window.NET_APPS || window.NET_RES, 'name', 'id');
    return out;
  }

  function newDraft(row) {
    var d = {
      id: row ? row.id : '',
      dc: row ? row.dc : '',
      appId: row ? row.code : '',
      appType: row ? row.type : null,
      sdp: row ? row.sdp : '',
      wg: row ? row.wg : '',
      /* 化学工程定制：应用识别模式，默认匹配 / 严格匹配 */
      idMode: row ? (row.idMode || '默认匹配') : '默认匹配',
      platforms: [0],
      cur: 0,
      secTab: 'traffic',
      log: row ? row.log : 0,
      waf: row ? (row.wafPolicy ? 1 : 0) : 0, wafPolicy: row ? (row.wafPolicy || '') : '',
      cc: row ? (row.ccPolicy ? 1 : 0) : 0, ccPolicy: row ? (row.ccPolicy || '') : '',
      fuse: row ? (row.fusePolicy ? 1 : 0) : 0, fusePolicy: row ? (row.fusePolicy || '') : '',
      wm: row ? (row.wmPolicy ? 1 : 0) : 0, wmPolicy: row ? (row.wmPolicy || '') : '',
      desen: row ? (row.desenPolicy ? 1 : 0) : 0, desenPolicy: row ? (row.desenPolicy || '') : '',
      desenUrls: row ? (row.desenUrls || '') : '',
      rules: {}
    };
    d.rules[0] = {
      equip: row ? row.dev : 1,
      userCert: row ? row.user : 0,
      authMethod: row ? (row.authMethod || '') : '', replenish: row && row.replenish ? row.replenish.slice() : [],
      mailTime: 120,
      trusted: row ? row.trust : 0, tools: [],
      transport: row ? row.transport : 1,
      mcpAuth: ''
    };
    return d;
  }

  function openPublish(row) {
    seed();
    var isEdit = !!row;
    var D = newDraft(row);
    var isWeb = function () { return D.appType === 0; };
    var isMail = function () { return D.appType === 1; };
    var isNet = function () { return D.appType === 2; };
    var isMcp = function () { return D.appType === 3; };

    UI.drawer({
      title: isEdit ? '编辑应用发布' : '新增应用发布',
      width: 650,
      bodyClass: 'has-cards',
      body: '<div id="pbRoot" class="pb-root"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-pb="submit">发布</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#pbRoot');
        var bSubmit = box.querySelector('[data-pb="submit"]');

        /* ---------------- 基础件 ---------------- */
        function card(title, inner) {
          return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title) + '</div>'
            + '<div class="drawer-card-body">' + inner + '</div></div>';
        }
        function frow(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + (opts.tip ? UI.tipInfo(opts.tip) : '') + '</label>'
            + '<div class="el-form-item__content">' + ctl
            + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
        }
        function sel(k, opts, ph, extra) {
          var cur = D[k] == null ? '' : String(D[k]);
          return '<select class="wz-sel" data-f="' + k + '" ' + (extra || '') + '>'
            + '<option value=""' + (cur === '' ? ' selected' : '') + '>' + esc(ph) + '</option>'
            + opts.map(function (o) {
              var v = typeof o === 'object' ? o.v : o;
              var t = typeof o === 'object' ? o.t : o;
              return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
            }).join('') + '</select>';
        }
        function multi(k, arrKey, opts, ph, extra) {
          var arr = D[arrKey] || (D.rules[D.cur] && D.rules[D.cur][arrKey]) || [];
          var txt = arr.length ? arr.join('、') : ph;
          return '<span class="el-select" data-multi="' + k + '" data-opts=\'' + JSON.stringify(opts)
            + '\' data-ph="' + esc(ph) + '" data-value="' + esc(arr.join(',')) + '" ' + (extra || '')
            + '><span class="el-select__wrapper"><span class="el-select__placeholder'
            + (arr.length ? ' has-value' : '') + '">' + esc(txt)
            + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
        }
        function radio(k, opts, val, extra) {
          return opts.map(function (o) {
            return '<label class="wz-radio"><input type="radio" data-f="' + k + '" name="pb_' + k
              + '" value="' + o.v + '"' + (val === o.v ? ' checked' : '') + ' ' + (extra || '') + '><i></i>'
              + esc(o.t) + (o.tip ? UI.tipInfo(o.tip) : '') + '</label>';
          }).join('');
        }
        function check(k, label, val, extra) {
          return '<label class="wz-check"><input type="checkbox" data-f="' + k + '"'
            + (val ? ' checked' : '') + ' ' + (extra || '') + '><i></i>' + esc(label) + '</label>';
        }
        function tip(text) { return UI.tipInfo(text); }
        function tipLink(text, more) {
          return '<i class="tip-info" data-tip="' + esc(text + ' ' + more) + '">'
            + '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">'
            + '<circle cx="8" cy="8" r="8" fill="#A9AEB8"/>'
            + '<rect x="7.1" y="3.4" width="1.8" height="5.6" rx=".9" fill="#fff"/>'
            + '<circle cx="8" cy="11.5" r="1.05" fill="#fff"/></svg></i>';
        }
        function infoBar(text) {
          return '<div class="sag-resource-tip is-info" style="margin-bottom:12px">'
            + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
            + '<div class="sag-resource-tip-content">' + esc(text) + '</div></div>';
        }

        function rule() { return D.rules[D.cur] || D.rules[0]; }

        /* ---------------- 卡片 1：应用系统 ---------------- */
        function cardApp() {
          var apps = D.dc ? appOptions(D.dc) : [];
          var groups = [0, 3, 1, 2];
          var opts = '';
          groups.forEach(function (t) {
            var list = apps.filter(function (a) { return a.type === t; });
            if (!list.length) return;
            opts += '<optgroup label="' + esc(TYPES[t]) + '">'
              + list.map(function (a) {
                return '<option value="' + esc(a.id) + '"' + (D.appId === a.id ? ' selected' : '') + '>'
                  + esc(a.name) + '</option>';
              }).join('') + '</optgroup>';
          });
          var dcOpts = '<select class="wz-sel" data-f="dc"' + (isEdit ? ' disabled' : '') + '>'
            + '<option value=""' + (D.dc ? '' : ' selected') + '>请选择数据中心</option>'
            + DATA_CENTERS.map(function (x) {
              return '<option value="' + esc(x.id) + '"' + (D.dc === x.id ? ' selected' : '') + '>' + esc(x.n) + '</option>';
            }).join('') + '</select>';
          var appSel = '<select class="wz-sel" data-f="appId"' + (isEdit || !D.dc ? ' disabled' : '') + '>'
            + '<option value=""' + (D.appId ? '' : ' selected') + '>请选择目标资源</option>' + opts + '</select>';
          return card('应用系统',
            frow('数据中心', dcOpts, { required: true })
            + frow('目标资源', appSel, { required: true }));
        }

        /* ---------------- 卡片 2：网络授权 ---------------- */
        function cardNet() {
          var sdps = PUB_SDP.filter(function (s) { return s.dc === D.dc; });
          var wgs = PUB_WG.filter(function (w) { return w.sdp === D.sdp; });
          return card('网络授权',
            frow('SDP服务',
              sel('sdp', sdps.map(function (s) { return { v: s.id, t: s.name }; }), '请选择允许访问应用的SDP服务'), {
                required: true,
                help: '<span style="display:inline-flex;align-items:center;gap:2px">'
                  + tipLink('SDP服务是指通过本平台相关能力构建的虚拟网络边界，用于区分外网、内网、多数据中心网络等逻辑业务网络。',
                    '如您想创建SDP服务，请前往【网络】-【网络管理】-【SDP服务】处添加。')
                  + '</span>'
              })
            + frow('网关集群',
              '<select class="wz-sel" data-f="wg"' + (D.sdp ? '' : ' disabled') + '>'
              + '<option value=""' + (D.wg ? '' : ' selected') + '>请选择安全接入网关集群</option>'
              + wgs.map(function (w) {
                return '<option value="' + esc(w.id) + '"' + (D.wg === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>';
              }).join('') + '</select>', {
                required: true,
                help: '<span style="display:inline-flex;align-items:center;gap:2px">'
                  + tipLink('网关集群是SDP服务中实现应用隐身等防护的代理服务，确保流量安全转发到应用。',
                    '如您想创建网关集群，请前往【网络】-【设备管理】-【网关集群】处添加。')
                  + '</span>'
              })
            + frow('应用识别模式',
              '<select class="wz-sel" data-f="idMode">'
              + ID_MODES.map(function (m) {
                return '<option value="' + esc(m) + '"' + ((D.idMode || '默认匹配') === m ? ' selected' : '') + '>' + esc(m) + '</option>';
              }).join('') + '</select>',
              { tip: ID_MODE_TIP }));
        }

        /* ---------------- 卡片 3：可信连接 ---------------- */
        function cardTrust() {
          var r = rule();
          var tabs = '<div class="pb-tabs">' + D.platforms.map(function (id) {
            return '<span class="pb-tab' + (D.cur === id ? ' is-on' : '') + '" data-plat="' + id + '">'
              + esc(PLATFORMS[id]) + '</span>';
          }).join('') + '</div>';

          var body = '';
          /* 设备认证：研发对所有应用类型都出，网络资源禁用（走隧道，无客户端认证环节） */
          body += frow('设备认证', check('equip', '开启（用户需通过零信任客户端访问，本能力才可生效）', r.equip === 1, isNet() ? 'disabled' : ''));
          if (isMcp()) {
            body += frow('身份验证', sel('mcpAuth', POL.mcpAuth, '请选择身份认证服务'), { required: true });
          } else if (!isNet()) {
            var userBlock = frow('用户认证',
              '<div style="width:100%">'
              + '<div class="pb-sub">' + check('userCert', '开启', r.userCert === 1) + '</div>'
              + (isWeb()
                ? '<div class="pb-sub" style="margin-top:6px">'
                  + sel('authMethod', POL.auth, '请选择用户认证策略(单选)', r.userCert ? '' : 'disabled')
                  + tipLink('用户认证策略决定了在网关上进行用户身份校验的登录方式。若应用集成了认证服务，认证通过后将直接单点登录。',
                    '如您想了解认证策略配置，请前往【安全】-【身份安全】-【用户认证】查看。')
                  + '</div>'
                : '')
              + '<div class="pb-sub" style="margin-top:6px">'
              + multi('replenish', 'replenish', isMail() ? POL.auth : POL.replenish,
                isMail() ? '请选择认证方式' : '请选择二次认证(补充因素认证)方式（多选，最多三种）',
                r.userCert ? '' : 'data-disabled="1"')
              + tipLink('二次认证决定了用户身份补充认证的校验方式。',
                '如您想了解认证策略配置，请前往【安全】-【身份安全】-【用户认证】查看。')
              + '</div></div>');
            body += userBlock;
            if (isMail()) {
              body += frow('认证时效',
                '<input class="wz-inp" data-f="mailTime" maxlength="5" placeholder="请输入认证时效(秒)" value="'
                + esc(r.mailTime || '') + '"' + (r.userCert ? '' : ' disabled') + '>');
            }
          }
          if (isMcp() || !isNet()) {
            body += frow('可信访问',
              '<div style="width:100%">'
              + '<div class="pb-sub">' + check('trusted', '开启（限制用户必须通过指定的工具访问）', r.trusted === 1) + '</div>'
              + '<div class="pb-sub" style="margin-top:6px">'
              + multi('tools', 'tools', POL.trusted, '请选择可信访问的应用工具', r.trusted ? '' : 'data-disabled="1"')
              + '</div></div>');
          }
          /* 数据传输：Web/MCP 有透明代理；非邮件有 TCP 隧道；每项都带说明 */
          var transOpts = [];
          if (isWeb() || isMcp()) transOpts.push({ v: 1, t: '透明代理', tip: '透明代理是客户端与网关间不构建零信任加密隧道，网关使用应用原有访问方式将流量从客户端代理到应用服务端。' });
          transOpts.push({ v: 2, t: '隧道传输', tip: '隧道传输是客户端与网关间建立DTLS加密隧道的4层代理传输方式。需在防火墙上提前为网关开通UDP访问端口，此传输方式采用短连接，稳定性和性能更优，建议选择。' });
          if (!isMail()) transOpts.push({ v: 3, t: 'TCP 隧道', tip: 'TCP 隧道通过网关的 TCP 转发端口把客户端流量代理到应用服务端。' });
          body += frow('数据传输', '<div class="pb-radios">' + radio('transport', transOpts, r.transport) + '</div>');
          if (isMcp() || !isNet()) {
            body += frow('日志审计', check('log', '开启（记录该应用的所有访问行为日志)', D.log === 1)
              + tipLink('可在【审计】-【日志审计】-【应用访问记录】查看。', ''));
          }

          return '<div class="drawer-card"><div class="drawer-card-title">可信连接'
            + '<span class="pb-addplat" data-addplat title="选择或取消终端平台">+</span></div>'
            + '<div class="drawer-card-body">' + tabs + body + '</div></div>';
        }

        /* ---------------- 卡片 4：安全策略（仅 Web 应用） ---------------- */
        function policyRow(label, onKey, polKey, ph, onTip, moreTip) {
          var on = D[onKey] === 1;
          return frow(label,
            '<div style="width:100%">'
            + '<div class="pb-sub">' + check(onKey, '开启', on) + '</div>'
            + '<div class="pb-sub" style="margin-top:6px;display:flex;align-items:center;gap:2px">'
            + sel(polKey, POL[polKey.replace('Policy', '')] || [], ph, on ? '' : 'disabled')
            + (onTip ? tip(moreTip ? onTip + ' ' + moreTip : onTip) : '')
            + '</div></div>');
        }

        function cardSafe() {
          if (!isWeb()) return '';
          var tabs = '<div class="pb-tabs">'
            + '<span class="pb-tab' + (D.secTab === 'traffic' ? ' is-on' : '') + '" data-sec="traffic">流量安全</span>'
            + '<span class="pb-tab' + (D.secTab === 'data' ? ' is-on' : '') + '" data-sec="data">数据安全</span>'
            + '</div>';
          var body = '';
          if (D.secTab === 'traffic') {
            body = infoBar('流量安全提供深度流量解析的安全防护。通过制定的流量安全策略，网管根据策略对流量进行安全检查，只让安全流量代理转发到应用。')
              + policyRow('WAF防护', 'waf', 'wafPolicy', '请选择WAF防护策略',
                'WAF防护是专门保护Web应用程序免受各种网络攻击的防护策略。',
                '如您想确认WAF防护策略内容，请前往【安全】-【流量安全】-【WAF防护】查看。')
              + policyRow('CC防护', 'cc', 'ccPolicy', '请选择CC防护策略',
                'CC防护是针对恶意攻击的流量防护措施。',
                '如您想确认CC防护策略内容，请前往【安全】-【流量安全】-【CC防护】查看。')
              + policyRow('熔断防护', 'fuse', 'fusePolicy', '请选择熔断防护策略',
                '熔断防护是针对应用响应超时的保护措施。',
                '如您想确认熔断防护策略内容，请前往【安全】-【流量安全】-【熔断防护】查看。');
          } else {
            body = infoBar('数据安全为应用提供数据防泄露安全防护。网关提供策略规则对数据进行标记和处理，防止数据泄露。')
              + policyRow('页面安全', 'wm', 'wmPolicy', '请选择页面安全策略')
              + policyRow('数据脱敏', 'desen', 'desenPolicy', '请选择数据脱敏策略')
              + frow('', '<div style="width:100%;display:flex;align-items:flex-start;gap:6px">'
                + '<textarea class="wz-inp" data-f="desenUrls" rows="5" maxlength="1024" placeholder="请输入需要数据脱敏的URL地址清单，每行一个，不包含应用域名，格式为：&#10;/api/&#10;/userinfo/getuserID"'
                + (D.desen === 1 ? '' : ' disabled') + '>' + esc(D.desenUrls) + '</textarea>'
                + tip('若所有页面都需要数据脱敏，填写"/",该设置对网关性能压力较大，请谨慎填写。')
                + '</div>');
          }
          return card('安全策略', tabs + body);
        }

        /* ---------------- 绘制 / 回读 ---------------- */
        function read() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            var r = rule();
            if (el.type === 'checkbox') {
              if (k === 'log' || k === 'waf' || k === 'cc' || k === 'fuse' || k === 'wm' || k === 'desen') D[k] = el.checked ? 1 : 0;
              else r[k] = el.checked ? 1 : 0;
            } else if (el.type === 'radio') {
              if (el.checked) r[k] = Number(el.value);
            } else if (k === 'dc' || k === 'appId' || k === 'sdp' || k === 'wg' || k === 'idMode') {
              D[k] = el.value;
            } else if (k === 'wafPolicy' || k === 'ccPolicy' || k === 'fusePolicy' || k === 'wmPolicy' || k === 'desenPolicy' || k === 'desenUrls') {
              D[k] = el.value;
            } else if (k === 'mailTime' || k === 'authMethod' || k === 'mcpAuth') {
              r[k] = el.value;
            }
          });
          root.querySelectorAll('[data-multi]').forEach(function (el) {
            var k = el.getAttribute('data-multi');
            var v = el.dataset.value ? el.dataset.value.split(',').filter(Boolean) : [];
            var r = rule();
            if (k === 'replenish') r.replenish = v; else if (k === 'tools') r.tools = v;
          });
        }

        function paint() {
          var stray = document.querySelector('.ps-pop');
          if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
          root.innerHTML = cardApp() + cardNet() + cardTrust() + cardSafe();
          bind();
        }

        /* ---------------- 多选浮层（复刻 el-select multiple：勾选即生效） ---------------- */
        function openMulti(anchor) {
          var old = document.querySelector('.ps-pop');
          if (old) old.remove();
          if (anchor.getAttribute('data-disabled')) return;
          var key = anchor.getAttribute('data-multi');
          var opts = [];
          try { opts = JSON.parse(anchor.getAttribute('data-opts')); } catch (e) { opts = []; }
          read();
          var r = rule();
          var cur = key === 'replenish' ? r.replenish : r.tools;
          var max = key === 'replenish' ? (isMail() ? 1 : 3) : 99;
          var ph = anchor.getAttribute('data-ph');
          var el = document.createElement('div');
          el.className = 'ps-pop';
          el.style.position = 'fixed';
          el.style.zIndex = '3000';
          el.innerHTML = '<div class="ps-pop-list">' + opts.map(function (o) {
            return '<label class="ps-pop-item"><input type="checkbox" data-ms="' + esc(o) + '"'
              + (cur.indexOf(o) > -1 ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('') + '</div>';
          document.body.appendChild(el);
          var rect = anchor.getBoundingClientRect();
          el.style.left = Math.min(window.innerWidth - 232, rect.left) + 'px';
          el.style.top = (rect.bottom + 4) + 'px';
          var phEl = anchor.querySelector('.el-select__placeholder');
          el.querySelectorAll('[data-ms]').forEach(function (cb) {
            cb.onchange = function () {
              var v = cb.getAttribute('data-ms');
              var arr = key === 'replenish' ? rule().replenish : rule().tools;
              if (cb.checked) {
                if (arr.length >= max) { cb.checked = false; UI.toast('最多选择 ' + max + ' 项', 'warning'); return; }
                if (arr.indexOf(v) < 0) arr.push(v);
              } else {
                arr = arr.filter(function (x) { return x !== v; });
              }
              if (key === 'replenish') rule().replenish = arr; else rule().tools = arr;
              anchor.dataset.value = arr.join(',');
              phEl.textContent = arr.length ? arr.join('、') : ph;
              phEl.classList.toggle('has-value', !!arr.length);
            };
          });
          setTimeout(function () {
            document.addEventListener('click', function off(ev) {
              if (!el.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-multi]'))) {
                el.remove();
                document.removeEventListener('click', off);
              }
            });
          }, 0);
        }

        /* ---------------- 平台选择弹层 ---------------- */
        function openPlatforms(anchor) {
          var old = document.querySelector('.el-popover.pb-plat-pop');
          if (old) { old.remove(); return; }
          var el = document.createElement('div');
          el.className = 'el-popover pb-plat-pop';
          el.style.position = 'fixed';
          el.innerHTML = '<div class="pb-plat-t">请选择或取消终端平台</div>'
            + PLATFORMS.map(function (p, i) {
              if (i === 0) return '';
              return '<label class="ps-pop-item"><input type="checkbox" data-pl="' + i + '"'
                + (D.platforms.indexOf(i) > -1 ? ' checked' : '') + '><i></i>' + esc(p) + '</label>';
            }).join('');
          document.body.appendChild(el);
          var r = anchor.getBoundingClientRect();
          el.style.left = Math.min(window.innerWidth - 200, r.right - 180) + 'px';
          el.style.top = (r.bottom + 6) + 'px';
          el.onclick = function (ev) { ev.stopPropagation(); };
          el.querySelectorAll('[data-pl]').forEach(function (cb) {
            cb.onchange = function () {
              read();
              var id = +cb.getAttribute('data-pl');
              if (cb.checked) {
                if (D.platforms.indexOf(id) < 0) D.platforms.push(id);
                if (!D.rules[id]) D.rules[id] = { equip: 1, userCert: 0, authMethod: '', replenish: [], mailTime: 120, trusted: 0, tools: [], transport: rule().transport, mcpAuth: '' };
              } else {
                D.platforms = D.platforms.filter(function (x) { return x !== id; });
                delete D.rules[id];
                if (D.cur === id) D.cur = 0;
              }
              D.platforms.sort(function (a, b) { return a - b; });
              paint();
            };
          });
          setTimeout(function () {
            document.addEventListener('click', function off(ev) {
              if (!el.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-addplat]'))) {
                el.remove(); document.removeEventListener('click', off);
              }
            });
          }, 0);
        }

        /* ---------------- 绑定 ---------------- */
        function bind() {
          root.querySelectorAll('[data-plat]').forEach(function (t) {
            t.onclick = function () { read(); D.cur = +t.getAttribute('data-plat'); paint(); };
          });
          root.querySelectorAll('[data-sec]').forEach(function (t) {
            t.onclick = function () { read(); D.secTab = t.getAttribute('data-sec'); paint(); };
          });
          root.querySelectorAll('[data-multi]').forEach(function (m) {
            m.onclick = function (e) { e.stopPropagation(); read(); openMulti(m); };
          });
          var addp = root.querySelector('[data-addplat]');
          if (addp) addp.onclick = function (e) { e.stopPropagation(); openPlatforms(addp); };

          /* 数据中心：切换后重算目标资源 / SDP / 网关集群 */
          var dcSel = root.querySelector('[data-f="dc"]');
          if (dcSel) dcSel.onchange = function () {
            read();
            D.appId = ''; D.appType = null; D.sdp = sdpOf(D.dc); D.wg = wgOf(D.dc);
            paint();
          };
          /* 目标资源：带出应用类型 + 协议 + 默认传输方式 */
          var appSelEl = root.querySelector('[data-f="appId"]');
          if (appSelEl) appSelEl.onchange = function () {
            read();
            var hit = appOptions(D.dc).filter(function (a) { return a.id === D.appId; })[0];
            D.appType = hit ? hit.type : null;
            if (!D.sdp) D.sdp = sdpOf(D.dc);
            if (!D.wg) D.wg = wgOf(D.dc);
            var defT = hit && /^(TCP|UDP)$/.test(hit.proto) ? 2 : 1;
            Object.keys(D.rules).forEach(function (k) { D.rules[k].transport = defT; });
            if (D.appType !== 0) {
              D.secTab = 'traffic';
              D.waf = D.cc = D.fuse = D.wm = D.desen = 0;
            }
            paint();
          };
          /* SDP 改变：网关集群重置 */
          var sdpSel = root.querySelector('[data-f="sdp"]');
          if (sdpSel) sdpSel.onchange = function () {
            read();
            D.wg = wgOf(D.dc);
            if (D.sdp) {
              var w = PUB_WG.filter(function (x) { return x.sdp === D.sdp; })[0];
              D.wg = w ? w.id : '';
            }
            paint();
          };
          /* 开关类：勾选 / 取消后重绘（下游下拉的禁用态要跟着变） */
          root.querySelectorAll('input[type="checkbox"][data-f]').forEach(function (cb) {
            var k = cb.getAttribute('data-f');
            if (['log'].indexOf(k) > -1) return;
            cb.onchange = function () { read(); paint(); };
          });
        }

        /* ---------------- 校验（与 EditPublish.vue 同序） ---------------- */
        function validate() {
          read();
          if (!D.dc) return '请选择数据中心';
          if (!D.appId) return '请选择目标资源';
          if (!D.sdp) return '请选择接入服务';
          if (!D.wg) return '请选择网关集群';
          var ks = Object.keys(D.rules);
          for (var i = 0; i < ks.length; i++) {
            var r = D.rules[ks[i]];
            if (isMcp()) {
              if (!r.mcpAuth) return '请选择身份认证服务';
            } else if (r.userCert === 1) {
              if (isWeb()) {
                if (!r.authMethod) return '请选择用户认证方式';
                if (!r.replenish.length) return '请选择补充认证方式';
              } else if (isMail()) {
                if (!r.replenish.length) return '请选择认证方式';
                if (!r.mailTime) return '请输入认证时效';
              }
            }
            if (!isMcp() && r.trusted === 1 && !r.tools.length) return '请选择可信访问工具';
          }
          if (isWeb()) {
            if (D.waf === 1 && !D.wafPolicy) return '请选择WAF防护策略';
            if (D.cc === 1 && !D.ccPolicy) return '请选择CC防护策略';
            if (D.fuse === 1 && !D.fusePolicy) return '请选择熔断防护策略';
            if (D.wm === 1 && !D.wmPolicy) return '请选择页面安全策略';
            if (D.desen === 1) {
              if (!D.desenPolicy) return '请选择数据脱敏策略';
              if (!D.desenUrls) return '请输入数据脱敏请求URL';
            }
          }
          return '';
        }

        function warnLines() {
          var lines = [];
          if (isWeb() && D.waf !== 1) lines.push('· WAF防护未启用');
          var names = [];
          Object.keys(D.rules).forEach(function (k) {
            var r = D.rules[k];
            var unsafe = isMcp() ? !r.mcpAuth : (r.userCert !== 1 && r.trusted !== 1);
            if (unsafe) names.push(PLATFORMS[+k]);
          });
          if (names.length) lines.push('· 平台【' + names.join(', ') + '】未启用用户认证和可信访问');
          return lines;
        }

        function commit() {
          var hit = appOptions(D.dc).filter(function (a) { return a.id === D.appId; })[0];
          var r0 = D.rules[0] || {};
          var rowNew = {
            id: isEdit ? row.id : 'pb-new-' + Date.now(),
            code: D.appId,
            name: hit ? hit.name : (row ? row.name : D.appId),
            type: D.appType,
            dc: D.dc,
            url: row && row.code === D.appId ? row.url : (hit && hit.addr ? hit.addr : D.appId),
            proto: row && row.code === D.appId ? row.proto : protoIdx(hit ? hit.proto : 'HTTPS'),
            sdp: D.sdp,
            wg: D.wg,
            idMode: D.idMode || '默认匹配',
            transport: r0.transport || 1,
            dev: r0.equip === 1 ? 1 : 0,
            user: isNet() || isMcp() ? 0 : (r0.userCert === 1 ? 1 : 0),
            trust: isMcp() ? 0 : (r0.trusted === 1 ? 1 : 0),
            safe: isWeb() && D.waf === 1 ? 1 : 0,
            st: row ? row.st : 1,
            log: isNet() ? 0 : D.log,
            /* 策略名一起落库：安全模块据此反查引用关系 */
            wafPolicy: isWeb() && D.waf === 1 ? D.wafPolicy : '',
            ccPolicy: isWeb() && D.cc === 1 ? D.ccPolicy : '',
            fusePolicy: isWeb() && D.fuse === 1 ? D.fusePolicy : '',
            wmPolicy: isWeb() && D.wm === 1 ? D.wmPolicy : '',
            desenPolicy: isWeb() && D.desen === 1 ? D.desenPolicy : '',
            desenUrls: isWeb() && D.desen === 1 ? D.desenUrls : '',
            authMethod: isWeb() && r0.userCert === 1 ? (r0.authMethod || '') : '',
            replenish: r0.replenish || []
          };
          if (isEdit) {
            var i = PUB_ROWS.findIndex(function (x) { return x.id === row.id; });
            if (i > -1) PUB_ROWS[i] = rowNew; else PUB_ROWS.push(rowNew);
          } else {
            PUB_ROWS.unshift(rowNew);
          }
          UI.toast('操作成功', 'success');
          close();
          render(document.getElementById('pageHost'));
        }

        bSubmit.onclick = function () {
          var err = validate();
          if (err) return UI.toast(err, 'error');
          var lines = warnLines();
          if (!lines.length) return commit();
          UI.confirm({
            title: '当前应用存在安全配置缺失',
            html: true,
            text: '<div style="line-height:22px">' + lines.join('<br>')
              + '<br><br>以上是应用安全的核心防线，缺失将导致应用极易遭受恶意攻击。是否仍要继续发布？</div>',
            okText: '继续发布',
            onOk: function () { commit(); }
          });
        };

        /* 编辑态：先把行上的类型 / 传输等回填到规则里 */
        if (isEdit && D.appType != null) {
          var rr = D.rules[0];
          rr.transport = row.transport || 1;
        }
        paint();
      }
    });
  }

  /* ---------------------------- 渲染 / 绑定 ---------------------------- */
  function render(host) {
    seed();
    var list = rows();
    host.innerHTML = '<div class="md-layout">' + treeHtml()
      + '<div class="md-right">' + searchHtml() + tableHtml(list) + '</div></div>';
    bind(host, list);
    paintCols(host);
  }

  function bind(host, list) {
    host.querySelectorAll('.sag-tree-node[data-node]').forEach(function (n) {
      n.onclick = function () { S.node = n.getAttribute('data-node'); S.page = 1; render(host); };
    });

    var bq = host.querySelector('[data-query]');
    if (bq) bq.onclick = function () {
      S.F = {};
      host.querySelectorAll('[data-f]').forEach(function (i) { S.F[i.getAttribute('data-f')] = i.value.trim(); });
      host.querySelectorAll('.el-select[data-key]').forEach(function (el) {
        var k = el.getAttribute('data-key');
        var v = el.dataset.value || '';
        /* 下拉显示文案 → 提交值：应用类型 / 协议类型 / 发布状态按索引与数值对齐 */
        if (k === 'app_type') S.F[k] = v ? TYPES.indexOf(v) : '';
        else if (k === 'protocol_type') S.F[k] = v ? PROTOCOLS.indexOf(v) : '';
        else if (k === 'status') S.F[k] = v === '正常' ? 1 : v === '禁用' ? 0 : '';
        else S.F[k] = v;
      });
      S.page = 1;
      render(host);
      UI.toast('已按当前条件查询', 'success');
    };
    var br = host.querySelector('[data-reset]');
    if (br) br.onclick = function () { S.F = {}; S.node = ''; S.page = 1; render(host); };
    var more = host.querySelector('[data-more]');
    if (more) more.onclick = function () { S.more = !S.more; layoutSearch(host); };
    layoutSearch(host);

    var sel = {};
    function syncSel() {
      var n = Object.keys(sel).length;
      host.querySelectorAll('[data-need]').forEach(function (b) { b.disabled = !n; });
      var all = host.querySelector('thead .col-check .el-checkbox');
      if (all) all.classList.toggle('is-checked', n > 0 && n === list.length);
    }

    function needRows() {
      var ids = Object.keys(sel).map(function (k) { return sel[k].id; });
      if (!ids.length) { UI.toast('请选择要删除的行', 'warning'); return null; }
      return ids;
    }

    host.onclick = function (e) {
      var gear = e.target.closest('[data-colset]');
      if (gear) { openColSet(gear, host); return; }

      var cb = e.target.closest('td.col-check .el-checkbox');
      if (cb) {
        var idx = cb.closest('tr').getAttribute('data-row');
        var on = !cb.classList.contains('is-checked');
        cb.classList.toggle('is-checked', on);
        if (on) sel[idx] = list[idx]; else delete sel[idx];
        syncSel(); return;
      }
      var allCb = e.target.closest('thead .col-check .el-checkbox');
      if (allCb) {
        var onAll = !allCb.classList.contains('is-checked');
        sel = {};
        host.querySelectorAll('tbody td.col-check .el-checkbox').forEach(function (c, i) {
          c.classList.toggle('is-checked', onAll);
          if (onAll) sel[i] = list[i];
        });
        syncSel(); return;
      }
      if (e.target.closest('[data-add]')) { openPublish(null); return; }

      var op = e.target.closest('[data-op]');
      if (op) {
        var r = list[+op.closest('tr').getAttribute('data-row')];
        var kind = op.getAttribute('data-op');
        if (kind === 'edit') { openPublish(r); return; }
        if (kind === 'del') {
          UI.confirm({
            title: '确认删除?', text: '删除后该「' + r.name + '」的发布配置将不再生效。', okText: '删除', tone: 'danger',
            onOk: function () {
              var i = PUB_ROWS.findIndex(function (x) { return x.id === r.id; });
              if (i > -1) PUB_ROWS.splice(i, 1);
              UI.toast('删除成功', 'success');
              render(host);
            }
          });
          return;
        }
        if (kind === 'en' || kind === 'dis') {
          r.st = kind === 'en' ? 1 : 0;
          UI.toast(kind === 'en' ? '启用成功' : '禁用成功', 'success');
          render(host);
        }
        return;
      }
      if (e.target.closest('[data-del]')) {
        var ids = needRows(); if (!ids) return;
        UI.confirm({
          title: '确认删除?', text: '将删除选中的 ' + ids.length + ' 条发布配置。', okText: '删除', tone: 'danger',
          onOk: function () {
            for (var i = PUB_ROWS.length - 1; i >= 0; i--) if (ids.indexOf(PUB_ROWS[i].id) > -1) PUB_ROWS.splice(i, 1);
            UI.toast('删除成功', 'success');
            render(host);
          }
        });
        return;
      }
      if (e.target.closest('[data-en]') || e.target.closest('[data-dis]')) {
        var on2 = !!e.target.closest('[data-en]');
        var ids2 = needRows(); if (!ids2) return;
        PUB_ROWS.forEach(function (x) { if (ids2.indexOf(x.id) > -1) x.st = on2 ? 1 : 0; });
        UI.toast(on2 ? '启用成功' : '禁用成功', 'success');
        render(host);
      }
    };
  }

  /* 安全模块反查引用关系用（data.js 的 secRefApps 调它） */
  window.PUB_ROWS_CACHE = function () { seed(); return PUB_ROWS; };

  window.PAGES[ROUTE] = { title: '应用发布', render: function (host) { render(host); } };

  window.addEventListener('dc-change', function () {
    S.node = '';
    S.page = 1;
    S.F = {};
    if (location.hash.replace(/^#/, '').split('?')[0] === ROUTE) render(document.getElementById('pageHost'));
  });
})();
