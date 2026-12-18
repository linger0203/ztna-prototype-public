/* ==========================================================================
   资源 › 邮件系统 / 网络资源 / MCP服务（1.8.4.0）
   全部按研发代码复刻，不做自造口径：
     views/Resource/Application/Mail/index.vue + EditMain.vue + EditStep/*   左分组树 + sag-search(5) + 表格(10 列) + 新增三步向导
     views/Resource/Application/Net/index.vue  + EditNet.vue  + EditSteps/*  左分组树 + sag-search(6) + 表格(10 列) + 新增三步向导
     views/Resource/Application/Mcp/index.vue  + EditMcp.vue  + McpHostForm  左分组树 + sag-search(2) + 表格(7 列)  + 新增三步向导
   文案取 public/locales/zh-CN/resource.json 的 resource.mail.* / resource.net.* / resource.mcp.* / resource.system.*，
   以及 common.json 的 step_basic_info / step_app_host / step_finish_wizard / app_data_update_success。
   三张列表都按当前数据中心（window.APP_DC）过滤——研发每个 index.vue 的请求都带 data_center_id。
   ========================================================================== */
(function () {
  var STATES = {};

  function st(route) {
    if (!STATES[route]) STATES[route] = { grp: '', F: {}, showEmpty: true, more: false, page: 1, size: 10 };
    return STATES[route];
  }

  function esc2(s) { return esc(s); }
  function pubTxt(v) { return v ? '已发布' : '未发布'; }
  function pubTag(v) {
    return v
      ? '<span class="st is-green"><i class="dot"></i>已发布</span>'
      : '<span class="st is-gray"><i class="dot"></i>未发布</span>';
  }
  function td(v, mono) {
    return '<span class="ellipsis' + (mono ? ' mono' : '') + '" style="display:block" title="' + esc2(v) + '">' + esc2(v) + '</span>';
  }

  /* 安全连接的取值口径（resource.mail.plaintext_conn / ssl_tls_conn / starttls_conn，研发值 1/0/2） */
  var MAIL_CONN = ['安全连接(SSL/TLS)', '明文连接', '明文升级安全连接(StartTLS)'];
  var MAIL_FWD = ['安全连接(SSL/TLS)', '明文连接'];
  var NET_MATCH = ['主机资源', '子网资源'];
  var NET_ACCESS = ['域名', '虚拟IP', '真实IP', '网段', '泛域名'];
  var MCP_AUTH = ['无认证', 'API Key', 'Basic Auth', 'Bearer Token'];
  var LB = ['IP Hash', '加权轮询', '轮询', '随机'];

  /* ---------------------------- 各页配置 ---------------------------- */
  var CFG = {
    '/resource/application/mail': {
      kind: 'mail',
      icon: 'email',
      title: '邮件系统',
      groupLabel: '应用分组',
      allLabel: '所有应用',
      nameLabel: '应用名称',
      namePh: '请输入应用名称',
      wizTitle: { add: '新增邮件系统', edit: '编辑邮件系统' },
      groups: function () { return MAIL_GROUPS; },
      apps: function () { return MAIL_APPS; },
      search: [
        { k: 'name', ph: '请输入应用系统名称' },
        { k: 'id', ph: '请输入应用标识' },
        { k: 'url', ph: '请输入服务地址' },
        { k: 'proto', ph: '请选择服务类型', type: 'select', opts: ['SMTP', 'IMAP', 'POP3'] },
        { k: 'pub', ph: '请选择发布状态', type: 'select', opts: ['未发布', '已发布'] }
      ],
      cols: [
        { t: '应用名称', w: 130, v: function (a) { return td(a.name); } },
        { t: '应用标识', w: 104, v: function (a) { return td(a.id); } },
        { t: '应用分组', w: 96, v: function (a) { return td(a.grp); } },
        { t: '服务类型', w: 84, v: function (a) { return a.proto; } },
        { t: '服务地址', w: 144, v: function (a) { return td(a.url, 1); } },
        { t: '服务端口', w: 88, align: 'right', v: function (a) { return a.port; } },
        { t: '访问连接', w: 112, v: function (a) { return MAIL_CONN[a.tls] || '—'; } },
        { t: '转发连接', w: 100, v: function (a) { return MAIL_FWD[a.ftls] || '—'; } },
        { t: 'FakeIP', w: 100, v: function (a) { return td(a.fakeip, 1); } },
        { t: '发布状态', w: 84, v: function (a) { return pubTag(a.published); } }
      ]
    },
    '/resource/application/net': {
      kind: 'net',
      icon: 'web-net',
      title: '网络资源',
      groupLabel: '资源分组',
      allLabel: '所有分组',
      nameLabel: '资源名称',
      namePh: '请输入资源名称',
      wizTitle: { add: '新增网络资源', edit: '编辑网络资源' },
      groups: function () { return NET_GROUPS; },
      apps: function () { return NET_APPS; },
      search: [
        { k: 'name', ph: '请输入资源名称' },
        { k: 'id', ph: '请输入资源标识' },
        { k: 'url', ph: '请输入域名或IP地址' },
        { k: 'proto', ph: '请选择协议类型', type: 'select', opts: ['TCP', 'UDP'] },
        { k: 'matchTxt', ph: '请选择资源类型', type: 'select', opts: ['主机资源', '子网资源'] },
        { k: 'pub', ph: '请选择发布状态', type: 'select', opts: ['未发布', '已发布'] }
      ],
      cols: [
        { t: '资源名称', w: 150, v: function (a) { return td(a.name); } },
        { t: '资源标识', w: 120, v: function (a) { return td(a.id); } },
        { t: '资源分组', w: 120, v: function (a) { return td(a.grp); } },
        { t: '资源类型', w: 100, v: function (a) { return NET_MATCH[a.match - 1] || '—'; } },
        { t: '访问协议', w: 90, v: function (a) { return a.proto; } },
        { t: '访问方式', w: 100, v: function (a) { return NET_ACCESS[a.accessType] || '—'; } },
        { t: '访问地址(有端)', w: 170, v: function (a) { return td(a.url + ':' + a.port, 1); } },
        { t: '访问端口', w: 100, v: function (a) { return td(a.port, 1); } },
        { t: 'FakeIP', w: 112, v: function (a) { return td(a.fakeip, 1); } },
        { t: '发布状态', w: 96, v: function (a) { return pubTag(a.published); } }
      ]
    },
    '/resource/application/mcp': {
      kind: 'mcp',
      icon: 'API_invocations',
      title: 'MCP服务',
      groupLabel: '服务分组',
      allLabel: '所有分组',
      nameLabel: '服务名称',
      namePh: '请输入MCP服务名称',
      wizTitle: { add: '新增MCP服务', edit: '编辑MCP服务' },
      groups: function () { return MCP_GROUPS; },
      apps: function () { return MCP_APPS; },
      search: [
        { k: 'name', ph: '请输入MCP服务名称' },
        { k: 'id', ph: '请输入服务标识' }
      ],
      cols: [
        { t: '服务名称', w: 150, v: function (a) { return td(a.name); } },
        { t: '服务标识', w: 120, v: function (a) { return td(a.id); } },
        { t: 'FakeIP', w: 112, v: function (a) { return td(a.fakeip, 1); } },
        { t: '服务分组', w: 120, v: function (a) { return td(a.grp); } },
        { t: '端口', w: 90, align: 'right', v: function (a) { return a.port; } },
        { t: '出向认证', w: 120, v: function (a) { return MCP_AUTH[a.outAuth] || '—'; } },
        { t: '发布状态', w: 96, v: function (a) { return pubTag(a.published); } }
      ]
    }
  };

  /* ---------------------------- 数据访问 ---------------------------- */
  function dcApps(cfg) {
    return cfg.apps().filter(function (a) { return !a.dc || a.dc === window.APP_DC; });
  }
  /* 分组件两件事：显示空分组 / 表单里可选分组（空分组是演示用的空节点，不进下拉） */
  function realGroups(cfg) {
    return cfg.groups().filter(function (g) { return g.indexOf('空分组') < 0; });
  }
  function norm(a) {
    var o = {};
    for (var k in a) o[k] = a[k];
    o.matchTxt = NET_MATCH[a.match - 1] || '';
    o.accTxt = NET_ACCESS[a.accessType] || '';
    o.authTxt = MCP_AUTH[a.outAuth] || '';
    o.pub = pubTxt(a.published);
    return o;
  }
  function rowsOf(route, cfg) {
    var s = st(route), list = dcApps(cfg);
    if (s.grp) list = list.filter(function (a) { return a.grp === s.grp; });
    list = list.filter(function (a) {
      var n = norm(a);
      for (var i = 0; i < cfg.search.length; i++) {
        var f = cfg.search[i], v = (s.F[f.k] || '').trim();
        if (!v) continue;
        if (f.type === 'select') { if (n[f.k] !== v) return false; }
        else if (String(n[f.k] || '').toLowerCase().indexOf(v.toLowerCase()) < 0) return false;
      }
      return true;
    });
    return list;
  }

  /* ---------------------------- 结构 ---------------------------- */
  function treeHtml(route, cfg) {
    var s = st(route), all = dcApps(cfg), names = cfg.groups().slice();
    var h = '<div class="sag-tree-panel"><div class="sag-tree-head"><span class="title">' + cfg.groupLabel + '</span>'
      + '<span class="act" data-act="toggle-empty">' + (s.showEmpty ? '隐藏空分组' : '显示空分组') + '</span></div>'
      + '<div class="sag-tree-body">'
      + '<div class="sag-tree-node' + (s.grp === '' ? ' is-current' : '') + '" data-grp="">'
      + '<span class="node-label">' + cfg.allLabel + '</span><span class="node-count">' + all.length + '</span></div>';
    names.forEach(function (n) {
      var cnt = all.filter(function (a) { return a.grp === n; }).length;
      if (!s.showEmpty && !cnt) return;
      h += '<div class="sag-tree-node' + (s.grp === n ? ' is-current' : '') + '" data-grp="' + esc2(n) + '">'
        + '<span class="node-label">' + esc2(n) + '</span><span class="node-count">' + cnt + '</span></div>';
    });
    return h + '</div></div>';
  }

  function searchHtml(route, cfg) {
    var s = st(route);
    var h = '<div class="sag-search"><div class="sag-search-form"><div class="sag-search-form-inner">';
    cfg.search.forEach(function (f) {
      if (f.type === 'select') {
        var v = s.F[f.k] || '';
        h += '<div class="sag-search-item" data-search-item>'
          + '<span class="el-select" data-opts=\'' + JSON.stringify(f.opts) + '\' data-ph="' + esc2(f.ph)
          + '" data-key="' + f.k + '" data-value="' + esc2(v) + '"><span class="el-select__wrapper">'
          + '<span class="el-select__placeholder' + (v ? ' has-value' : '') + '">' + esc2(v || f.ph)
          + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span></div>';
      } else {
        h += '<div class="sag-search-item" data-search-item><span class="el-input"><span class="el-input__wrapper">'
          + '<input class="el-input__inner" placeholder="' + esc2(f.ph) + '" data-f="' + f.k + '" value="' + esc2(s.F[f.k] || '') + '"></span></span></div>';
      }
    });
    h += '<button class="el-button is-text sag-search-toggle" data-more style="display:none">更多筛选'
      + sagIcon('arrow_down', 12) + '</button></div></div><div class="sag-search-actions">'
      + '<button class="el-button" data-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-query>查询</button></div></div>';
    return h;
  }

  function tableHtml(route, cfg, rows) {
    var s = st(route);
    var page = Math.max(1, Math.min(s.page, Math.max(1, Math.ceil(rows.length / s.size))));
    s.page = page;
    var slice = rows.slice((page - 1) * s.size, page * s.size);

    var h = '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
      + '<button class="el-button el-button--primary" data-add>新增</button>'
      + '<button class="el-button el-button--primary" data-need="1" disabled data-grp-change>更换分组</button>'
      + '<button class="el-button" data-need="1" disabled data-del>删除</button>'
      + '</div><div class="sag-table-actions-right">'
      + '</div></div>';

    var totalW = 44 + cfg.cols.reduce(function (n, c) { return n + c.w; }, 0) + 112;
    h += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
      + '<col style="width:44px">' + cfg.cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('')
      + '<col style="width:112px"></colgroup><thead><tr>'
      + '<th class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</th>'
      + cfg.cols.map(function (c) {
        return '<th class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + c.t + '</th>';
      }).join('')
      + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
    if (!slice.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="' + (cfg.cols.length + 2) + '">'
        + '<img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    slice.forEach(function (a, i) {
      h += '<tr data-row="' + i + '">'
        + '<td class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</td>'
        + cfg.cols.map(function (c) {
          return '<td class="el-table__cell"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + c.v(a) + '</td>';
        }).join('')
        + '<td class="el-table__cell col-actions">'
        + '<button class="el-button is-text" data-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-op="del">删除</button>'
        + '</td></tr>';
    });
    h += '</tbody></table></div>'
      + '<button class="sag-table-column-setting-icon" title="列设置">' + sagIcon('set-up', 15) + '</button>'
      + '</div>' + UI.paginationHtml(rows.length, page, s.size);
    return h;
  }

  /* 搜索区折叠：量第一行能放几项，超出的收进「更多筛选」（与 Web应用页同一套算法） */
  function layoutSearch(host, s) {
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
    if (!overflow) { s.more = false; return; }
    more.innerHTML = (s.more ? '收起' : '更多筛选') + sagIcon('arrow_down', 12, s.more ? 'ico-flip' : '');
    if (!s.more) for (i = fit; i < items.length; i++) items[i].style.display = 'none';
  }

  /* ======================================================================
     新增 / 编辑：三步向导
     步骤条 layout/Steps.vue 默认标题 = 基本信息 / 应用主机 / 完成向导
     ====================================================================== */
  var PLATS = ['默认', 'Windows', 'MacOS', 'Linux', 'Android', 'IOS', 'HarmonyNext', 'HarmonyMobile'];
  var BROWSERS = ['系统默认浏览器', 'Chrome', 'Edge', 'Firefox', 'Safari'];
  /* 内置可选图标：研发 AppIcon 的内置图标来自服务端图标库，原型用同风格线性图形占位 */
  var ICON_PICK = [
    { id: 'email', name: '邮件' },
    { id: 'web-net', name: '网络' },
    { id: 'API_invocations', name: '接口' },
    { id: 'web', name: 'Web 应用' },
    { id: 'cert', name: '证书' },
    { id: 'people', name: '人员' }
  ];

  function newPlat(op) {
    return {
      op: op, type: 1, url: '', browser: '',
      pc_type: 1, pc_url: '', mob_type: 1, mob_url: ''
    };
  }

  function wizDefaults(cfg, row) {
    var d = {
      app_name: row ? row.name : '',
      external_app_id: row ? row.id : '',
      group_name: row ? row.grp : (realGroups(cfg)[0] || ''),
      app_icon: cfg.icon,
      icon_src: '',
      allow_quick: false,
      plats: [newPlat(0)],
      plat_tab: 0,
      plat_tmp: [],
      nginx_strategy: 'IP Hash',
      appIp: row ? [{ ip: row.url || '', port: String(row.port || '') }] : []
    };
    if (cfg.kind === 'mail') {
      d.protocol_type = row ? row.proto : 'SMTP';
      d.domain = row ? row.url : '';
      d.app_port = row ? String(row.port) : '465';
      d.is_mail_tls = row ? (MAIL_CONN[row.tls] || MAIL_CONN[0]) : MAIL_CONN[0];
      d.is_mail_app_tls = MAIL_FWD[0];
      d.crt_type = 'RSA标准证书';
      d.is_signed = false;
      d.access_timeout = '60';
    } else if (cfg.kind === 'net') {
      d.match_type = row ? (NET_MATCH[row.match - 1] || '主机资源') : '主机资源';
      d.protocol = row ? row.proto : 'TCP';
      d.access_type = row ? (NET_ACCESS[row.accessType] || '域名') : '域名';
      d.domain = row ? row.url : '';
      d.domain_prefix = '';
      d.domain_suffix = '';
      d.app_port = row ? String(row.port) : '';
    } else {
      d.access_protocol = row && row.access === 'HTTP' ? 'HTTP' : 'HTTPS';
      d.app_protocol = 'HTTP';
      d.domain = row && row.domain ? row.domain : '';
      d.app_port = row ? String(row.port) : '8443';
      d.endpoint = row && row.endpoint ? row.endpoint : '';
      d.crt_type = 'RSA标准证书';
      d.is_signed = false;
      d.out_auth_type = row ? (MCP_AUTH[row.outAuth] || '无认证') : '无认证';
      d.out_auth_key = '';
      d.out_auth_secret = '';
      d.out_auth_token = '';
      d.hosts = row && row.hosts ? row.hosts.map(function (h) {
        return { ip: h.ip, port: String(h.port), path: h.path || '/' };
      }) : [];
      d.mcp_ip = '';
      d.mcp_port = '';
      d.mcp_path = '';
    }
    return d;
  }

  function openWizard(route, cfg, row) {
    var isEdit = !!row;
    var d = wizDefaults(cfg, row);
    var s = st(route);
    var stp = { step: 1 };

    UI.drawer({
      title: isEdit ? cfg.wizTitle.edit : cfg.wizTitle.add,
      width: 650,
      bodyClass: 'has-cards',
      body: '<div id="rwRoot" class="rw-root"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button" data-wz="prev" style="display:none">上一步</button>'
        + '<button class="el-button" data-wz="next">下一步</button>'
        + '<button class="el-button el-button--primary" data-wz="done" style="display:none">'
        + (cfg.kind === 'mcp' ? '完成' : '保存') + '</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#rwRoot');
        var footer = box.querySelector('.sag-drawer-footer');
        var bPrev = footer.querySelector('[data-wz="prev"]');
        var bNext = footer.querySelector('[data-wz="next"]');
        var bDone = footer.querySelector('[data-wz="done"]');

        /* ---------------- 基础件 ---------------- */
        function stepTick() {
          return '<svg viewBox="0 0 12 12" width="11" height="11" fill="none" aria-hidden="true">'
            + '<path d="M2.3 6.15l2.4 2.4 5-5.2" stroke="#fff" stroke-width="1.7" '
            + 'stroke-linecap="round" stroke-linejoin="round"/></svg>';
        }
        function stepsHtml() {
          var titles = ['基本信息', '应用主机', '完成向导'];
          var h = '<div class="form-step"><div class="wz-steps">';
          titles.forEach(function (t, i) {
            var no = i + 1, done = stp.step > no, cur = stp.step === no;
            h += '<div class="wz-step' + (done ? ' is-done' : '') + (cur ? ' is-cur' : '') + '">'
              + '<span class="wz-step-no">' + (done ? stepTick() : no) + '</span>'
              + '<span class="wz-step-t">' + t + '</span></div>';
            if (i < titles.length - 1) h += '<span class="wz-step-line' + (stp.step > no ? ' is-done' : '') + '"></span>';
          });
          return h + '</div></div>';
        }
        function card(title, inner, tip) {
          return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
            + (tip ? '<span class="title-tip">' + esc(tip) + '</span>' : '') + '</div>'
            + '<div class="drawer-card-body">' + inner + '</div></div>';
        }
        function frow(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + (opts.tip ? UI.tipHtml(opts.tip) : '') + '</label>'
            + '<div class="el-form-item__content">' + ctl
            + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
        }
        function inp(k, ph, extra) {
          var v = d[k] == null ? '' : d[k];
          return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (extra || '') + '>';
        }
        function inpCount(k, ph, max, extra) {
          var v = d[k] == null ? '' : String(d[k]);
          return '<span class="wz-inp-count">'
            + '<input class="wz-inp" data-f="' + k + '" maxlength="' + max + '" placeholder="' + esc(ph)
            + '" value="' + esc(v) + '" ' + (extra || '') + '>'
            + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
        }
        function selInp(k, opts) {
          return '<select class="wz-sel" data-f="' + k + '">' + opts.map(function (o) {
            return '<option' + (d[k] === o ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        function radio(k, opts) {
          return opts.map(function (o) {
            return '<label class="wz-radio"><input type="radio" data-f="' + k + '" name="rw_' + k
              + '" value="' + esc(o) + '"' + (d[k] === o ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('');
        }
        function check(k, label) {
          return '<label class="wz-check"><input type="checkbox" data-f="' + k + '"'
            + (d[k] ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
        }

        /* ---------------- 应用图标（复刻 AppIcon.vue：当前图标 + 更换图标 + 本地上传） ---------------- */
        function iconField() {
          var cur = d.app_icon;
          var thumb = d.icon_src
            ? '<img class="app-icon-thumb" src="' + d.icon_src + '" alt="app-logo">'
            : '<span class="app-icon-thumb is-line">' + sagIcon(cur, 20) + '</span>';
          return '<div class="app-icon-field">' + thumb
            + '<span class="app-icon-trigger" data-icon-open>更换图标' + sagIcon('arrow_down', 12) + '</span>'
            + '<span class="app-icon-tip">支持 2M 以内 (png, jpg, jpeg, gif, svg, webp)</span>'
            + '<div class="app-icon-menu" data-icon-menu hidden>'
            + '<div class="app-icon-list">'
            + ICON_PICK.map(function (ic) {
              return '<div class="app-icon-item' + (ic.id === cur && !d.icon_src ? ' is-on' : '') + '" data-icon="' + ic.id + '">'
                + '<span class="ico">' + sagIcon(ic.id, 18) + '</span><span>' + ic.name + '</span>'
                + (ic.id === cur && !d.icon_src ? sagIcon('check-arrow', 14) : '') + '</div>';
            }).join('')
            + '</div><div class="app-icon-sep"></div>'
            + '<label class="app-icon-upload"><input type="file" accept=".png,.jpg,.jpeg,.gif,.svg,.webp" data-icon-file hidden>本地上传</label>'
            + '</div></div>';
        }

        /* ---------------- 应用搜索（复刻 ApplicationSearch.vue）
             研发是 el-popover 标题「应用搜索」+ 远程 select「请选择应用系统名称」；
             选中的应用回填 名称 + 标识（应用标识取应用的 app_identification）。 ---------------- */
        function appSearchBtn() {
          return '<button class="el-button el-button--primary" data-app-search title="应用搜索" style="flex:none;width:34px;min-width:34px;padding:0">'
            + sagIcon('search', 15) + '</button>';
        }

        /* ---------------- 应用启动（复刻 PlatformSelect.vue） ---------------- */
        function starts() {
          if (!d.plats || !d.plats.length) d.plats = [newPlat(0)];
          return d.plats;
        }
        function curStart() {
          var list = starts();
          return list.filter(function (x) { return x.op === d.plat_tab; })[0] || list[0];
        }
        function typeSel(op, field, val, opts) {
          return '<select class="ps-type" data-st="' + op + '|' + field + '">' + opts.map(function (o, i) {
            return '<option value="' + (i + 1) + '"' + (+val === i + 1 ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('') + '</select>';
        }
        function addrCtl(it, field, typeField) {
          var isLocal = +it[typeField] === 3;
          var ph = isLocal ? '用户可以在客户端关联本地程序访问应用'
            : (+it[typeField] === 2 ? '请输入启动应用的URL Schema 地址' : '请输入访问应用的URL地址');
          return '<div class="el-input-group">'
            + '<span class="el-input-group__prepend">'
            + typeSel(it.op, typeField, it[typeField], ['URL地址', 'URL Schema', '本地程序']) + '</span>'
            + '<input class="wz-inp" data-st="' + it.op + '|' + field + '" placeholder="' + esc(ph) + '"'
            + ' value="' + esc(it[field] || '') + '"' + (isLocal ? ' disabled' : '') + '>'
            + '</div>';
        }
        function launchHtml() {
          var h = frow('快捷访问', check('allow_quick', '允许在应用中心快捷访问'));
          if (!d.allow_quick) return h;
          var list = starts();
          var cur = curStart();
          d.plat_tab = cur.op;
          h += frow('启动方式', '<span class="ps-gray">请设置应用系统的启动方式</span>');
          h += '<div class="ps-head"><div class="ps-tabs">'
            + list.map(function (it) {
              return '<span class="ps-tab' + (it.op === cur.op ? ' is-on' : '') + '" data-start-tab="' + it.op + '">'
                + PLATS[it.op] + '</span>';
            }).join('')
            + '</div><span class="ps-add" data-start-add>' + sagIcon('plus', 16) + '</span></div>';
          if (cur.op === 0) {
            h += frow('PC终端', addrCtl(cur, 'pc_url', 'pc_type'))
              + frow('移动终端', '<div class="el-input-group">'
                + '<span class="el-input-group__prepend">'
                + typeSel(cur.op, 'mob_type', cur.mob_type, ['URL地址', 'URL Schema']) + '</span>'
                + '<input class="wz-inp" data-st="' + cur.op + '|mob_url" placeholder="'
                + esc(+cur.mob_type === 2 ? '请输入启动应用的URL Schema 地址' : '请输入访问应用的URL地址')
                + '" value="' + esc(cur.mob_url || '') + '"></div>');
          } else {
            h += frow('启动地址', addrCtl(cur, 'url', 'type'));
            if (+cur.type === 1) {
              h += frow('浏览器', '<select class="wz-sel" data-st="' + cur.op + '|browser">'
                + BROWSERS.map(function (b) {
                  return '<option' + (b === cur.browser ? ' selected' : '') + '>' + esc(b) + '</option>';
                }).join('') + '</select>');
            }
          }
          return h;
        }

        /* ---------------- 路由设置（复刻 TargetHostAdd.vue） ---------------- */
        function hostTable() {
          var list = d.appIp || [];
          var h = '<table class="wz-mini"><colgroup><col style="width:56px"><col><col style="width:110px"><col style="width:110px">'
            + '</colgroup><thead><tr><th>序号</th><th>主机地址</th><th>端口号</th><th>操作</th></tr></thead><tbody>';
          if (!list.length) {
            h += '<tr><td colspan="4" class="wz-mini-empty">还没有目标主机，填写后点「添加」</td></tr>';
          } else {
            list.forEach(function (r, i) {
              h += '<tr><td>' + (i + 1) + '</td><td class="mono">' + esc(r.ip) + '</td><td>' + esc(r.port)
                + '</td><td><button class="el-button is-text" data-host-edit="' + i + '">编辑</button>'
                + '<button class="el-button is-text is-danger-text" data-host-del="' + i + '">删除</button></td></tr>';
            });
          }
          return h + '</tbody></table>';
        }
        function hostAddRow(portPh) {
          return '<div class="el-form-item is-required"><label class="el-form-item__label">目标主机</label>'
            + '<div class="el-form-item__content"><div style="display:flex;gap:12px;width:100%">'
            + inp('ap_ip', '请输入目标主机', 'style="flex:1;width:0"')
            + inp('ap_port', portPh || '请输入端口', 'maxlength="5" style="width:150px"')
            + '<button class="el-button el-button--primary" data-host-add>添加</button>'
            + '</div></div></div>';
        }

        /* ---------------- 第一步：按资源类型分卡 ---------------- */
        function step1() {
          var h = '';
          /* 研发只在邮件系统 / 网络资源的第一步提供「从已有应用选择」（ApplicationSearch），MCP 没有 */
          var withSearch = !isEdit && cfg.kind !== 'mcp';
          var nameRow = frow(cfg.nameLabel,
            '<div style="display:flex;gap:8px;align-items:center;width:100%">'
            + inpCount('app_name', cfg.namePh, 20, isEdit ? 'disabled' : '')
            + (withSearch ? appSearchBtn() : '') + '</div>',
            { required: !isEdit });

          if (cfg.kind === 'mail') {
            h += card('应用信息',
              nameRow
              + frow('应用标识', inpCount('external_app_id', '请输入应用标识', 100), { required: true })
              + frow('应用分组', selInp('group_name', realGroups(cfg)), { required: true })
              + frow('应用图标', iconField()));

            h += card('邮件服务',
              frow('服务类型', selInp('protocol_type', ['SMTP', 'IMAP', 'POP3']), { required: true })
              + frow('服务地址', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
                + inp('domain', '请输入服务域名，如smtp.example.com', 'maxlength="200" style="flex:1;width:0"')
                + '<span>.</span>'
                + inp('app_port', '请输入端口号', 'maxlength="5" style="width:120px"')
                + '</div>', { required: true })
              + frow('安全连接', selInp('is_mail_tls', MAIL_CONN)));

            var showCert = d.is_mail_tls === MAIL_CONN[0] || d.is_mail_tls === MAIL_CONN[2];
            h += card('应用证书',
              (showCert
                ? frow('应用证书', '<div style="width:100%">' + radio('crt_type', ['RSA标准证书'])
                  + '<div style="margin-top:8px">' + check('is_signed', '未匹配到有效证书时，使用自签证书') + '</div></div>')
                : '')
              + '<div class="sag-resource-tip is-info" style="margin-top:' + (showCert ? '8px' : '0') + '">'
              + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content">当前域名未设置应用证书，您需要通过【证书管理】新增应用证书后才可操作。</div></div>');

            h += card('应用启动', launchHtml());
            return h;
          }

          if (cfg.kind === 'net') {
            h += card('资源信息',
              nameRow
              + frow('资源标识', inpCount('external_app_id', '请输入资源标识', 100), { required: true })
              + frow('资源分组', selInp('group_name', realGroups(cfg)), { required: true })
              + frow('资源类型', selInp('match_type', NET_MATCH), { required: true })
              + frow('应用图标', iconField()));

            h += card('访问协议',
              frow('协议类型', selInp('protocol', ['TCP', 'UDP']), { required: true }));

            var isHost = d.match_type === '主机资源';
            var addrRow = '';
            if (isHost && (d.access_type === '域名' || d.access_type === '真实IP' || d.access_type === '泛域名')) {
              if (d.access_type === '泛域名') {
                addrRow = frow('访问地址', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
                  + inp('domain_prefix', '域名前缀，必须添加通配符*', 'maxlength="200" style="flex:1;width:0"')
                  + '<span>.</span>'
                  + inp('domain_suffix', '请输入域名后缀', 'maxlength="200" style="flex:1;width:0"')
                  + '</div>', { required: true });
              } else {
                addrRow = frow('访问地址',
                  inp('domain', d.access_type === '真实IP'
                    ? '请输入访问IP地址'
                    : '请输入不带http://、https://开头的应用访问地址', 'maxlength="200"'),
                  { required: true });
              }
            }
            var portIsSag = !isHost || d.access_type === '真实IP';
            h += card('访问地址',
              (isHost
                ? frow('访问方式', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
                  + selInp('access_type', NET_ACCESS) + '</div>', { required: true })
                : '')
              + addrRow
              + frow('端口号', inp('app_port', portIsSag
                ? '请输入端口号,英文逗号分隔，如444,446-450,232'
                : '请输入端口号'), { required: true })
              + '<div class="sag-resource-tip is-info">'
              + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content"><b style="color:var(--sag-primary-color)">提示:</b>'
              + '<div style="margin-top:8px">1. 如果通过IP地址访问时，IP地址为应用主机真实地址，如果应用有多台主机，建议您在应用主机之前增加LB设备设置V-IP实现应用系统的正常访问。</div>'
              + '<div style="margin-top:8px">2. 如果通过域名访问时，零信任网关将通过域名识别应用系统，并自带负载均衡算法实现多台应用主机的请求分发。</div>'
              + '</div></div>');

            h += card('应用启动', launchHtml());
            return h;
          }

          /* MCP */
          h += card('基本信息',
            nameRow
            + frow('服务标识', inpCount('external_app_id', '请输入服务标识', 100), { required: true })
            + frow('服务分组', selInp('group_name', realGroups(cfg)), { required: true }));

          h += card('协议类型',
            frow('访问协议', selInp('access_protocol', ['HTTP', 'HTTPS']))
            + frow('应用协议', selInp('app_protocol', ['HTTP', 'HTTPS'])),
            '通信方式仅支持 streamable-http');

          h += card('访问地址',
            frow('网关地址', '<div class="el-input-group"><span class="el-input-group__prepend">'
              + (d.access_protocol === 'HTTP' ? 'http://' : 'https://') + '</span>'
              + inp('domain', '请输入MCP服务网关域名，不支持IP地址', 'maxlength="200"') + '</div>', { required: true })
            + frow('端口', inp('app_port', '请输入端口', 'maxlength="5"'), { required: true })
            + frow('网关端点', inp('endpoint', '请输入端点', 'maxlength="200"'), { required: true }));

          if (d.access_protocol === 'HTTPS') {
            h += card('应用证书',
              frow('应用证书', '<div style="width:100%">' + radio('crt_type', ['RSA标准证书', 'SM2国密证书'])
                + '<div style="margin-top:8px">' + check('is_signed', '未匹配到有效证书时，使用自签证书') + '</div></div>')
              + '<div class="sag-resource-tip is-info">'
              + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content">网关通过该证书进行应用流量加解密，可前往【资源】-【基础配置】-【应用证书】查看已上传的证书。'
              + '<span class="wz-link" data-go-cert>查看应用证书</span></div></div>');
          }
          return h;
        }

        /* ---------------- 第二步：应用主机 + 负载均衡 ---------------- */
        function mcpHostTable() {
          var list = d.hosts || [];
          var h = '<table class="wz-mini"><colgroup><col style="width:56px"><col><col style="width:100px"><col>'
            + '<col style="width:110px"></colgroup><thead><tr><th>序号</th><th>主机地址</th><th>端口</th>'
            + '<th>端点</th><th>操作</th></tr></thead><tbody>';
          if (!list.length) {
            h += '<tr><td colspan="5" class="wz-mini-empty">还没有应用主机，填写后点「添加」</td></tr>';
          } else {
            list.forEach(function (r, i) {
              h += '<tr><td>' + (i + 1) + '</td><td class="mono">' + esc(r.ip) + '</td><td>' + esc(r.port)
                + '</td><td class="mono">' + esc(r.path || '/') + '</td>'
                + '<td><button class="el-button is-text" data-mcp-edit="' + i + '">编辑</button>'
                + '<button class="el-button is-text is-danger-text" data-mcp-del="' + i + '">删除</button></td></tr>';
            });
          }
          return h + '</tbody></table>';
        }
        function mcpHostForm() {
          return '<div class="el-form-item is-required"><label class="el-form-item__label">主机地址</label>'
            + '<div class="el-form-item__content"><div style="display:flex;gap:12px;width:100%">'
            + inp('mcp_ip', '请输入应用主机IP或域名', 'maxlength="200" style="flex:1;width:0"')
            + inp('mcp_port', '端口', 'maxlength="5" style="width:120px"')
            + '</div></div></div>'
            + '<div class="el-form-item is-required"><label class="el-form-item__label">端点</label>'
            + '<div class="el-form-item__content"><div style="display:flex;gap:12px;width:100%">'
            + inp('mcp_path', '请输入端点', 'maxlength="200" style="flex:1;width:0"')
            + '<button class="el-button el-button--primary" data-mcp-add>添加</button>'
            + '</div></div></div>';
        }

        function step2() {
          if (cfg.kind === 'mail') {
            return card('路由设置',
              hostAddRow('请输入端口')
              + hostTable()
              + frow('安全连接', selInp('is_mail_app_tls', MAIL_FWD)))
              + card('负载均衡',
                frow('负载均衡策略', selInp('nginx_strategy', LB), { required: true })
                + frow('超时时间(秒)', inp('access_timeout', '请输入响应超时时间', 'maxlength="4"'), { required: true }));
          }
          if (cfg.kind === 'net') {
            return card('路由设置', hostAddRow('请输入端口') + hostTable())
              + card('负载均衡', frow('负载均衡策略', selInp('nginx_strategy', LB), { required: true }));
          }
          var auth = frow('认证方式', selInp('out_auth_type', MCP_AUTH), { required: true });
          if (d.out_auth_type === 'API Key' || d.out_auth_type === 'Basic Auth') {
            auth += frow(d.out_auth_type === 'API Key' ? 'API Key' : '用户名', inp('out_auth_key', '请输入认证凭据'), { required: true })
              + frow(d.out_auth_type === 'API Key' ? 'API Secret' : '密码',
                '<span class="el-input"><span class="el-input__wrapper">'
                + '<input class="el-input__inner" type="password" data-f="out_auth_secret" placeholder="请输入认证凭据" value="'
                + esc(d.out_auth_secret) + '"></span></span>', { required: true });
          } else if (d.out_auth_type === 'Bearer Token') {
            auth += frow('Bearer Token', inp('out_auth_token', '请输入认证凭据'), { required: true });
          }
          return card('路由设置', mcpHostForm() + mcpHostTable())
            + card('出向认证', auth)
            + card('负载均衡', frow('负载均衡策略', selInp('nginx_strategy', LB), { required: true }));
        }

        /* 完成向导：照发布环境（图标 + 「应用数据已更新」 + 一行说明），按钮留在抽屉底部 */
        function step3() {
          return UI.completeStep({});
        }

        function paint() {
          var stray = document.querySelector('.ps-pop');
          if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
          var stray2 = document.querySelector('.app-search-pop');
          if (stray2 && stray2.parentNode) stray2.parentNode.removeChild(stray2);
          root.innerHTML = stepsHtml() + (stp.step === 1 ? step1() : stp.step === 2 ? step2() : step3());
          var dbody = box.querySelector('.sag-drawer-body');
          if (dbody) dbody.classList.toggle('is-done', stp.step === 3);
          /* 完成页底部只留「取消 + 完成」，和发布环境一致 */
          footer.style.display = '';
          bPrev.style.display = stp.step === 2 ? '' : 'none';
          bNext.style.display = stp.step === 1 ? '' : 'none';
          bDone.style.display = stp.step >= 2 ? '' : 'none';
          bDone.textContent = stp.step === 3 ? '完成' : (cfg.kind === 'mcp' ? '完成' : '保存');
          bindStep();
        }

        function readForm() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            if (el.type === 'radio') { if (el.checked) d[k] = el.value; }
            else if (el.type === 'checkbox') d[k] = el.checked;
            else d[k] = el.value;
          });
          root.querySelectorAll('[data-st]').forEach(function (el) {
            var p = el.getAttribute('data-st').split('|');
            var it = starts().filter(function (x) { return x.op === +p[0]; })[0];
            if (it) it[p[1]] = el.value;
          });
        }

        /* ---------------- 校验（按研发 EditMain/EditNet/EditMcp 的 rules） ---------------- */
        function badPort(v) { return !/^\d+$/.test(v) || +v < 1 || +v > 65535; }

        function validate1() {
          if (!d.app_name) return '请填写' + cfg.nameLabel;
          if (!d.external_app_id) return '请填写应用标识';
          if (!d.group_name) return '请选择应用分组';

          if (cfg.kind === 'mail') {
            if (!d.domain) return '请输入服务域名';
            if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}$/.test(d.domain)) return '请输入正确的域名';
            if (!d.app_port) return '请输入端口号';
            if (badPort(d.app_port)) return '请输入正确的端口';
            return '';
          }
          if (cfg.kind === 'net') {
            if (d.match_type === '主机资源') {
              if (!d.access_type) return '请选择访问方式';
              if (d.access_type === '泛域名') {
                if (!d.domain_prefix) return '请输入域名前缀';
                if (!d.domain_suffix) return '请输入域名后缀';
              } else if (d.access_type === '域名' || d.access_type === '真实IP') {
                if (!d.domain) return d.access_type === '真实IP' ? '请输入访问IP地址' : '请输入访问地址';
              }
            }
            if (!d.app_port) return '请输入端口号';
            if (/^\d+$/.test(d.app_port)) {
              if (badPort(d.app_port)) return '请输入正确的端口';
            } else if (d.app_port !== '*' && !/^[\d,\-*]+$/.test(d.app_port)) {
              return '请输入端口号,英文逗号分隔，如444,446-450,232';
            }
            return '';
          }
          if (!d.domain) return '请输入MCP服务网关域名';
          if (/^\d{1,3}(\.\d{1,3}){3}$/.test(d.domain)) return '网关地址不支持 IP 地址';
          if (!d.app_port) return '请输入端口';
          if (badPort(d.app_port)) return '请输入正确的端口';
          if (!d.endpoint) return '请输入端点';
          return '';
        }

        function validate2() {
          if (cfg.kind === 'mcp') {
            if (!d.hosts.length) return '应用主机列表不能为空';
            if (d.out_auth_type && d.out_auth_type !== '无认证') {
              if (d.out_auth_type === 'Bearer Token') { if (!d.out_auth_token) return '请输入认证凭据'; }
              else if (!d.out_auth_key || !d.out_auth_secret) return '请输入认证凭据';
            }
            return '';
          }
          if (!d.appIp.length) return '应用主机IP和端口列表不能为空';
          if (cfg.kind === 'mail') {
            if (!d.access_timeout) return '请输入响应超时时间';
            if (+d.access_timeout <= 0 || +d.access_timeout > 1000) return '超时时间取值 1–1000 秒';
          }
          return '';
        }

        /* ---------------- 保存回数据 ---------------- */
        function commit() {
          var list = cfg.apps();
          var rec = row || { dc: window.APP_DC, published: 0, fakeip: '' };
          rec.name = d.app_name;
          rec.id = d.external_app_id;
          rec.grp = d.group_name;
          if (cfg.kind === 'mail') {
            rec.proto = d.protocol_type;
            rec.url = d.domain;
            rec.port = +d.app_port;
            rec.tls = MAIL_CONN.indexOf(d.is_mail_tls);
            rec.ftls = MAIL_FWD.indexOf(d.is_mail_app_tls);
          } else if (cfg.kind === 'net') {
            rec.match = NET_MATCH.indexOf(d.match_type) + 1;
            rec.proto = d.protocol;
            rec.accessType = d.match_type === '子网资源'
              ? 3
              : Math.max(0, NET_ACCESS.indexOf(d.access_type));
            rec.url = d.match_type === '子网资源'
              ? rec.url
              : (d.access_type === '泛域名' ? d.domain_prefix + '.' + d.domain_suffix : d.domain);
            rec.port = d.app_port;
          } else {
            rec.outAuth = Math.max(0, MCP_AUTH.indexOf(d.out_auth_type));
            rec.access = d.access_protocol;
            rec.domain = d.domain;
            rec.endpoint = d.endpoint;
            rec.port = +d.app_port;
            rec.hosts = d.hosts.slice();
            rec.fakeip = rec.fakeip || '';
          }
          if (!row) {
            rec.fakeip = rec.fakeip || '';
            list.unshift(rec);
          }
          UI.toast(isEdit ? '已保存修改' : '已新增', 'success');
        }

        /* ---------------- 交互绑定 ---------------- */
        function bindStep() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            var ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' ? 'change' : 'input';
            el.addEventListener(ev, function () {
              readForm();
              var wrap = el.parentNode;
              var cnt = wrap && wrap.classList && wrap.classList.contains('wz-inp-count')
                ? wrap.querySelector('.wz-count') : null;
              if (cnt) cnt.textContent = el.value.length + '/' + el.getAttribute('maxlength');
              /* 会改变后续字段可见性的，重绘 */
              if (k === 'allow_quick' || k === 'match_type' || k === 'access_type'
                || k === 'is_mail_tls' || k === 'access_protocol' || k === 'out_auth_type') {
                paint();
              }
            });
          });
          root.querySelectorAll('[data-st]').forEach(function (el) {
            var ev = el.tagName === 'SELECT' ? 'change' : 'input';
            el.addEventListener(ev, function () {
              var p = el.getAttribute('data-st').split('|');
              var it = starts().filter(function (x) { return x.op === +p[0]; })[0];
              if (!it) return;
              it[p[1]] = el.value;
              if (/^(type|pc_type|mob_type)$/.test(p[1])) paint();
            });
          });

          /* 应用图标 */
          var icoTrigger = root.querySelector('[data-icon-open]');
          var icoMenu = root.querySelector('[data-icon-menu]');
          if (icoTrigger && icoMenu) {
            icoTrigger.onclick = function (e) { e.stopPropagation(); icoMenu.hidden = !icoMenu.hidden; };
            root.querySelectorAll('[data-icon]').forEach(function (it) {
              it.onclick = function () {
                readForm();
                d.app_icon = it.getAttribute('data-icon');
                d.icon_src = '';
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
                d.icon_src = rd.result;
                paint();
                UI.toast('图标已更新', 'success');
              };
              rd.readAsDataURL(fl);
            };
          }

          /* 应用搜索浮层（挂 body + fixed，避免被抽屉裁切） */
          var searchBtn = root.querySelector('[data-app-search]');
          if (searchBtn) searchBtn.onclick = function (e) {
            e.stopPropagation();
            readForm();
            openAppSearch(searchBtn);
          };

          /* 应用启动：平台页签 / 新增平台 */
          root.querySelectorAll('[data-start-tab]').forEach(function (t) {
            t.onclick = function () {
              readForm();
              d.plat_tab = +t.getAttribute('data-start-tab');
              paint();
            };
          });
          var psAdd = root.querySelector('[data-start-add]');
          if (psAdd) psAdd.onclick = function (e) {
            e.stopPropagation();
            readForm();
            openPlatPop(psAdd);
          };

          /* 路由设置：添加 / 编辑 / 删除 */
          var add = root.querySelector('[data-host-add]');
          if (add) add.onclick = function () {
            readForm();
            var ip = (d.ap_ip || '').trim(), port = (d.ap_port || '').trim();
            if (!ip) return UI.toast('请输入目标主机', 'error');
            if (!port) return UI.toast('请输入端口', 'error');
            if (badPort(port)) return UI.toast('请输入正确的端口', 'error');
            if (d.appIp.some(function (r) { return r.ip === ip && String(r.port) === port; })) {
              return UI.toast('请勿重复添加', 'error');
            }
            d.appIp.push({ ip: ip, port: port });
            d.ap_ip = ''; d.ap_port = '';
            paint(); UI.toast('添加成功', 'success');
          };
          root.querySelectorAll('[data-host-del]').forEach(function (b) {
            b.onclick = function () {
              d.appIp.splice(+b.getAttribute('data-host-del'), 1);
              paint(); UI.toast('删除成功', 'success');
            };
          });
          root.querySelectorAll('[data-host-edit]').forEach(function (b) {
            b.onclick = function () {
              var i = +b.getAttribute('data-host-edit');
              var cur = d.appIp[i];
              UI.dialog({
                title: '编辑路由设置', width: 440,
                body: '<div class="res-form">'
                  + UI.formRow('主机地址', UI.input('请输入IP地址', cur.ip, 'data-hf="ip"'), { required: true })
                  + UI.formRow('端口号', UI.input('请输入端口', cur.port, 'data-hf="port"'), { required: true })
                  + '</div>',
                onOk: function (bx) {
                  var ip = bx.querySelector('[data-hf="ip"]').value.trim();
                  var port = bx.querySelector('[data-hf="port"]').value.trim();
                  if (!ip) { UI.toast('请输入主机地址', 'error'); return false; }
                  if (!port || badPort(port)) { UI.toast('请输入正确的端口', 'error'); return false; }
                  d.appIp[i] = { ip: ip, port: port };
                  paint(); UI.toast('已保存', 'success');
                }
              });
            };
          });

          /* MCP 应用主机 */
          var mAdd = root.querySelector('[data-mcp-add]');
          if (mAdd) mAdd.onclick = function () {
            readForm();
            var ip = (d.mcp_ip || '').trim(), port = (d.mcp_port || '').trim(), path = (d.mcp_path || '').trim();
            if (!ip) return UI.toast('请输入正确的应用主机IP或域名', 'error');
            if (!port || badPort(port)) return UI.toast('请输入正确的端口', 'error');
            if (!path) return UI.toast('请输入端点', 'error');
            if (d.hosts.some(function (h) { return h.ip === ip && String(h.port) === port && h.path === path; })) {
              return UI.toast('目标主机地址不能重复', 'error');
            }
            d.hosts.push({ ip: ip, port: port, path: path });
            d.mcp_ip = ''; d.mcp_port = ''; d.mcp_path = '';
            paint(); UI.toast('添加成功', 'success');
          };
          root.querySelectorAll('[data-mcp-del]').forEach(function (b) {
            b.onclick = function () {
              d.hosts.splice(+b.getAttribute('data-mcp-del'), 1);
              paint(); UI.toast('删除成功', 'success');
            };
          });
          root.querySelectorAll('[data-mcp-edit]').forEach(function (b) {
            b.onclick = function () {
              var i = +b.getAttribute('data-mcp-edit');
              var cur = d.hosts[i];
              UI.dialog({
                title: '编辑目标主机', width: 440,
                body: '<div class="res-form">'
                  + UI.formRow('主机地址', UI.input('请输入应用主机IP或域名', cur.ip, 'data-hf="ip"'), { required: true })
                  + UI.formRow('端口', UI.input('端口', cur.port, 'data-hf="port"'), { required: true })
                  + UI.formRow('端点', UI.input('请输入端点', cur.path, 'data-hf="path"'), { required: true })
                  + '</div>',
                onOk: function (bx) {
                  var ip = bx.querySelector('[data-hf="ip"]').value.trim();
                  var port = bx.querySelector('[data-hf="port"]').value.trim();
                  var path = bx.querySelector('[data-hf="path"]').value.trim();
                  if (!ip || !port || badPort(port) || !path) { UI.toast('请检查主机地址 / 端口 / 端点', 'error'); return false; }
                  d.hosts[i] = { ip: ip, port: port, path: path };
                  paint(); UI.toast('已保存', 'success');
                }
              });
            };
          });

          var gc = root.querySelector('[data-go-cert]');
          if (gc) gc.onclick = function () { close(); location.hash = '#/resource/application/certificate'; };
          var wc = root.querySelector('[data-wz-close]');
          if (wc) wc.onclick = function () { close(); render(document.getElementById('pageHost')); };
        }

        /* 选操作系统浮层 */
        function openPlatPop(anchor) {
          readForm();
          d.plat_tmp = starts().map(function (x) { return x.op; });
          var old = document.querySelector('.ps-pop');
          if (old) old.remove();
          var el = document.createElement('div');
          el.className = 'ps-pop';
          el.style.cssText = 'position:fixed;z-index:3000;';
          el.innerHTML = '<div class="ps-pop-t">请选择操作系统</div><div class="ps-pop-list">'
            + PLATS.map(function (name, op) {
              return '<label class="ps-pop-item"><input type="checkbox" data-plat="' + op + '"'
                + (d.plat_tmp.indexOf(op) > -1 ? ' checked' : '') + '><i></i>' + esc(name) + '</label>';
            }).join('')
            + '</div><div class="ps-pop-foot"><button class="el-button el-button--primary el-button--small" data-plat-ok>确定</button></div>';
          document.body.appendChild(el);
          var r = anchor.getBoundingClientRect();
          el.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
          el.style.top = Math.max(8, r.top - el.offsetHeight - 8) + 'px';
          el.querySelectorAll('[data-plat]').forEach(function (cb) {
            cb.onchange = function () {
              var op = +cb.getAttribute('data-plat');
              if (cb.checked) { if (d.plat_tmp.indexOf(op) < 0) d.plat_tmp.push(op); }
              else d.plat_tmp = d.plat_tmp.filter(function (x) { return x !== op; });
            };
          });
          el.querySelector('[data-plat-ok]').onclick = function () {
            var oldList = starts();
            var ops = d.plat_tmp.slice().sort(function (a, b) { return a - b; });
            if (!ops.length) return UI.toast('请至少选择一个操作系统', 'error');
            d.plats = ops.map(function (op) {
              var hit = oldList.filter(function (x) { return x.op === op; })[0];
              return hit || newPlat(op);
            });
            d.plat_tab = ops[0];
            el.remove();
            paint();
          };
          setTimeout(function () {
            document.addEventListener('click', function off(ev) {
              if (!el.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-start-add]'))) {
                el.remove();
                document.removeEventListener('click', off);
              }
            });
          }, 0);
        }

        /* 从已有应用选择：查当前数据中心的 Web 应用 */
        function openAppSearch(anchor) {
          var old = document.querySelector('.app-search-pop');
          if (old) old.remove();
          var pool = (window.WEB_APPS || []).filter(function (a) {
            return !a.dc || a.dc === window.APP_DC;
          });
          var el = document.createElement('div');
          el.className = 'app-search-pop';
          el.innerHTML = '<div class="t">应用搜索</div><div class="b">'
            + '<span class="el-select" data-app-pick data-value=""><span class="el-select__wrapper">'
            + '<span class="el-select__placeholder">请选择应用系统名称</span>'
            + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>'
            + '<div data-app-list style="display:none;max-height:220px;overflow:auto;border:1px solid var(--sag-border);border-radius:4px">'
            + (pool.length
              ? pool.map(function (a) {
                return '<div class="app-search-opt" data-app-name="' + esc(a.name) + '" data-app-id="' + esc(a.id) + '">'
                  + esc(a.name) + '<span class="mono" style="color:var(--sag-helper-color);margin-left:8px">' + esc(a.id) + '</span></div>';
              }).join('')
              : '<div class="app-search-opt is-empty">暂无数据</div>')
            + '</div></div>';
          document.body.appendChild(el);
          var r = anchor.getBoundingClientRect();
          el.style.left = Math.max(12, Math.min(window.innerWidth - 292, r.left - 220)) + 'px';
          el.style.top = (r.bottom + 6) + 'px';
          var trigger = el.querySelector('[data-app-pick]');
          var listBox = el.querySelector('[data-app-list]');
          trigger.onclick = function (ev) {
            ev.stopPropagation();
            listBox.style.display = listBox.style.display === 'none' ? '' : 'none';
          };
          el.querySelectorAll('[data-app-name]').forEach(function (opt) {
            opt.onclick = function () {
              readForm();
              d.app_name = opt.getAttribute('data-app-name');
              d.external_app_id = opt.getAttribute('data-app-id');
              el.remove();
              paint();
            };
          });
          setTimeout(function () {
            document.addEventListener('click', function off(ev) {
              if (!el.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-app-search]'))) {
                el.remove();
                document.removeEventListener('click', off);
              }
            });
          }, 0);
        }

        /* ---------------- 底部按钮 ---------------- */
        bNext.onclick = function () {
          readForm();
          var e = validate1();
          if (e) return UI.toast(e, 'error');
          stp.step = 2;
          paint();
        };
        bPrev.onclick = function () {
          readForm();
          stp.step = 1;
          paint();
        };
        bDone.onclick = function () {
          if (stp.step === 3) { close(); render(document.getElementById('pageHost')); return; }
          readForm();
          var e = validate2();
          if (e) return UI.toast(e, 'error');
          commit();
          stp.step = 3;
          paint();
        };

        paint();
      },
      onCancel: function () { /* 关闭时不落盘，与研发 before-close 一致 */ }
    });
  }

  /* 更换分组 */
  function openGroup(route, cfg, ids) {
    var opts = realGroups(cfg);
    UI.dialog({
      title: '更换分组', width: 440,
      body: '<div class="res-form">' + UI.formRow('目标分组',
        '<span class="el-select" data-cmpf="grp" data-opts=\'' + JSON.stringify(opts) + '\' data-ph="请选择分组" data-value="">'
        + '<span class="el-select__wrapper"><span class="el-select__placeholder">请选择分组</span>'
        + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>', { required: true }) + '</div>',
      okText: '确定',
      onOk: function (box) {
        var el = box.querySelector('[data-cmpf="grp"]');
        var v = el && el.dataset.value;
        if (!v) { UI.toast('请选择分组', 'warning'); return false; }
        cfg.apps().forEach(function (a) { if (ids.indexOf(a.id) > -1) a.grp = v; });
        UI.toast('变更成功', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  /* ---------------------------- 渲染 / 绑定 ---------------------------- */
  function render(host) {
    var route = (location.hash.replace(/^#/, '').split('?')[0]) || '/resource/application/mail';
    var cfg = CFG[route];
    if (!cfg) return;
    var s = st(route);
    var rows = rowsOf(route, cfg);
    host.innerHTML = '<div class="md-layout">' + treeHtml(route, cfg)
      + '<div class="md-right">' + searchHtml(route, cfg) + tableHtml(route, cfg, rows) + '</div></div>';
    bind(host, route, cfg, rows);
  }

  function bind(host, route, cfg, rows) {
    var s = st(route);

    host.querySelectorAll('.sag-tree-node[data-grp]').forEach(function (n) {
      n.onclick = function () { s.grp = n.getAttribute('data-grp'); s.page = 1; render(host); };
    });
    var tg = host.querySelector('[data-act="toggle-empty"]');
    if (tg) tg.onclick = function () { s.showEmpty = !s.showEmpty; render(host); };

    var bq = host.querySelector('[data-query]');
    if (bq) bq.onclick = function () {
      host.querySelectorAll('[data-f]').forEach(function (i) { s.F[i.getAttribute('data-f')] = i.value.trim(); });
      host.querySelectorAll('.el-select[data-key]').forEach(function (el) { s.F[el.getAttribute('data-key')] = el.dataset.value || ''; });
      s.page = 1;
      render(host);
      UI.toast('已按当前条件查询', 'success');
    };
    var br = host.querySelector('[data-reset]');
    if (br) br.onclick = function () {
      s.F = {};
      s.page = 1;
      render(host);
    };

    var more = host.querySelector('[data-more]');
    if (more) more.onclick = function () { s.more = !s.more; layoutSearch(host, s); };
    layoutSearch(host, s);

    /* 勾选：更换分组 / 删除按钮跟着可用 */
    var sel = {};
    function syncSel() {
      var n = Object.keys(sel).length;
      host.querySelectorAll('[data-need]').forEach(function (b) { b.disabled = !n; });
      var all = host.querySelector('thead .col-check .el-checkbox');
      if (all) all.classList.toggle('is-checked', n > 0 && n === rows.length);
    }

    host.onclick = function (e) {
      var cb = e.target.closest('td.col-check .el-checkbox');
      if (cb) {
        var idx = cb.closest('tr').getAttribute('data-row');
        var on = !cb.classList.contains('is-checked');
        cb.classList.toggle('is-checked', on);
        if (on) sel[idx] = rows[idx]; else delete sel[idx];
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
      if (e.target.closest('[data-add]')) { openWizard(route, cfg, null); return; }
      var op = e.target.closest('[data-op]');
      if (op) {
        var tr = op.closest('tr');
        var row = rows[+tr.getAttribute('data-row')];
        if (op.getAttribute('data-op') === 'edit') { openWizard(route, cfg, row); return; }
        if (op.getAttribute('data-op') === 'del') {
          UI.confirm({
            title: '确认删除?', text: '删除后该「' + row.name + '」将不再出现在资源清单里。', okText: '删除', tone: 'danger',
            onOk: function () {
              var list = cfg.apps();
              var i = list.indexOf(row);
              if (i > -1) list.splice(i, 1);
              UI.toast('删除成功', 'success');
              render(host);
            }
          });
          return;
        }
      }
      if (e.target.closest('[data-grp-change]')) {
        var ids = Object.keys(sel).map(function (k) { return sel[k].id; });
        if (!ids.length) { UI.toast('请选择要操作的行', 'warning'); return; }
        openGroup(route, cfg, ids); return;
      }
      if (e.target.closest('[data-del]')) {
        var ids2 = Object.keys(sel).map(function (k) { return sel[k].id; });
        if (!ids2.length) { UI.toast('请选择要操作的行', 'warning'); return; }
        UI.confirm({
          title: '确认删除?', text: '将删除选中的 ' + ids2.length + ' 行资源。', okText: '删除', tone: 'danger',
          onOk: function () {
            var list = cfg.apps();
            for (var i = list.length - 1; i >= 0; i--) if (ids2.indexOf(list[i].id) > -1) list.splice(i, 1);
            UI.toast('删除成功', 'success');
            render(host);
          }
        });
      }
    };
  }

  Object.keys(CFG).forEach(function (route) {
    window.PAGES[route] = {
      title: CFG[route].title,
      render: function (host) { render(host); }
    };
  });

  /* 数据中心切换后，当前页重新按新中心取数 */
  window.addEventListener('dc-change', function () {
    Object.keys(STATES).forEach(function (r) { STATES[r].grp = ''; STATES[r].page = 1; });
    if (CFG[location.hash.replace(/^#/, '').split('?')[0]]) render(document.getElementById('pageHost'));
  });
})();
