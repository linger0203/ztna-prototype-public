/* ==========================================================================
   资源 › API资源（1.8.4.0）
   事实源：views/Resource/Application/Api/index.vue + ApiEdit.vue + EditSteps/FirstStep|SecondStep.vue
     index.vue：左树两个页签（应用系统 / API分组）+ sag-search(6) + 表格(7 列) + 新增/删除
     ApiEdit：sag-drawer 650，Steps 标题 = API请求信息 / API服务信息 / 完成向导
      第一步 基本信息（名称/接口分组/敏感等级/状态）+ 接口请求（请求方法/请求路径）+ 接口策略（CC/熔断/数据安全）
      第二步 API服务（服务提供者/服务类型/目标方法/内容类型/目标路径）+ 参数转换（双列名 + 双位置 + 缺省值）
   文案取 public/locales/zh-CN/resource.json 的 resource.api.* 与 common.json 的 step_finish_wizard / finish。
   ========================================================================== */
(function () {
  var ROUTE = '/resource/application/api';
  var S = { treeType: 'system', node: '', F: {}, more: false, page: 1, size: 10, hidden: {} };

  var SENS = ['低敏', '中敏', '高敏'];
  var TYPE_OPTS = ['http/https', 'WebSocket'];

  /* ---------------------------- 数据 ---------------------------- */
  function dcRes() {
    return API_RES.filter(function (a) { return !a.dc || a.dc === window.APP_DC; });
  }
  function providers() {
    var out = [], seen = {};
    dcRes().forEach(function (a) {
      if (seen[a.app]) return;
      seen[a.app] = 1;
      out.push({ label: a.app, id: a.appId });
    });
    return out;
  }
  function groupsOf() {
    return API_GROUPS.filter(function (g) { return g.indexOf('空分组') < 0; });
  }
  function norm(a) {
    return {
      name: a.name,
      path: a.path,
      method: a.method,
      app: a.app,
      type: a.type,
      sensTxt: SENS[a.sens - 1] || '',
      enableTxt: a.enable ? '启用' : '禁用',
      grp: a.grp,
      raw: a
    };
  }
  function rows() {
    var list = dcRes().map(norm);
    if (S.treeType === 'system' && S.node) list = list.filter(function (r) { return r.app === S.node; });
    if (S.treeType === 'group' && S.node) list = list.filter(function (r) { return r.grp === S.node; });
    var F = S.F;
    list = list.filter(function (r) {
      if (F.name && r.name.toLowerCase().indexOf(F.name.toLowerCase()) < 0) return false;
      if (F.app && r.app.toLowerCase().indexOf(F.app.toLowerCase()) < 0) return false;
      if (F.method && r.method !== F.method) return false;
      if (F.type && r.type !== F.type) return false;
      if (F.sens && r.sensTxt !== F.sens) return false;
      if (F.enable && r.enableTxt !== F.enable) return false;
      return true;
    });
    return list;
  }

  /* ---------------------------- 结构 ---------------------------- */
  function treeHtml() {
    var all = dcRes();
    var isSys = S.treeType === 'system';
    var h = '<div class="sag-tree-panel"><div class="api-tree-tabs">'
      + '<span class="api-tree-tab' + (isSys ? ' is-on' : '') + '" data-tt="system">应用系统</span>'
      + '<span class="api-tree-tab' + (!isSys ? ' is-on' : '') + '" data-tt="group">API分组</span>'
      + '</div><div class="sag-tree-body" style="padding-top:8px">'
      + '<div class="sag-tree-node' + (S.node === '' ? ' is-current' : '') + '" data-node="">'
      + '<span class="node-label">' + (isSys ? '所有分组' : '所有接口') + '</span>'
      + '<span class="node-count">' + all.length + '</span></div>';
    if (isSys) {
      providers().forEach(function (p) {
        var cnt = all.filter(function (a) { return a.app === p.label; }).length;
        h += '<div class="sag-tree-node' + (S.node === p.label ? ' is-current' : '') + '" data-node="' + esc(p.label) + '">'
          + '<span class="node-label">' + esc(p.label) + '</span><span class="node-count">' + cnt + '</span></div>';
      });
    } else {
      API_GROUPS.forEach(function (g) {
        var cnt = all.filter(function (a) { return a.grp === g; }).length;
        if (!cnt && g.indexOf('空分组') > -1) return;
        h += '<div class="sag-tree-node' + (S.node === g ? ' is-current' : '') + '" data-node="' + esc(g) + '">'
          + '<span class="node-label">' + esc(g) + '</span><span class="node-count">' + cnt + '</span></div>';
      });
    }
    return h + '</div></div>';
  }

  function searchHtml() {
    /* 占位文案取 index.vue 的 searchOptions：直接使用 resource.api.* 的字段名，
       不带「请输入 / 请选择」前缀（与其他资源页不同，按 API 页实现为准）。 */
    var defs = [
      { k: 'name', ph: 'API名称' },
      { k: 'app', ph: '提供服务的应用名称' },
      { k: 'method', ph: '请求方法', opts: API_METHODS },
      { k: 'type', ph: 'API类型', opts: TYPE_OPTS },
      { k: 'sens', ph: '数据敏感等级', opts: ['高敏', '中敏', '低敏'] },
      { k: 'enable', ph: 'API状态', opts: ['启用', '禁用'] }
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
          + '<input class="el-input__inner" placeholder="' + esc(f.ph) + '" data-f="' + f.k + '" value="' + esc(v) + '"></span></span></div>';
      }
    });
    h += '<button class="el-button is-text sag-search-toggle" data-more style="display:none">更多筛选'
      + sagIcon('arrow_down', 12) + '</button></div></div><div class="sag-search-actions">'
      + '<button class="el-button" data-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-query>查询</button></div></div>';
    return h;
  }

  function sensTag(v) {
    var tone = v === '高敏' ? 'danger' : v === '中敏' ? 'warning' : 'success';
    var cls = tone === 'danger' ? 'el-tag--danger' : tone === 'warning' ? 'el-tag--warning' : 'el-tag--success';
    return '<span class="el-tag el-tag--small ' + cls + '">' + esc(v) + '</span>';
  }
  function stTag(v) {
    return v === '启用'
      ? '<span class="st is-green"><i class="dot"></i>启用</span>'
      : '<span class="st is-red"><i class="dot"></i>禁用</span>';
  }

  function tableHtml(list) {
    var page = Math.max(1, Math.min(S.page, Math.max(1, Math.ceil(list.length / S.size))));
    S.page = page;
    var slice = list.slice((page - 1) * S.size, page * S.size);
    var h = '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
      + '<button class="el-button el-button--primary" data-add>新增</button>'
      + '<button class="el-button" data-need="1" disabled data-del>删除</button>'
      + '</div><div class="sag-table-actions-right">'
      + '</div></div>';
    var cols = [
      { t: 'API名称', w: 135 },
      { t: '请求路径', w: 158 },
      { t: '请求方式', w: 100 },
      { t: '服务提供者', w: 152 },
      { t: 'API类型', w: 100 },
      { t: '数据敏感等级', w: 110 },
      { t: 'API状态', w: 90 }
    ];
    var totalW = 44 + cols.reduce(function (n, c) { return n + c.w; }, 0) + 132;
    h += '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
      + '<col style="width:44px">' + cols.map(function (c, i) { return '<col data-col="' + i + '" style="width:' + c.w + 'px">'; }).join('')
      + '<col style="width:132px"></colgroup><thead><tr>'
      + '<th class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</th>'
      + cols.map(function (c, i) { return '<th class="el-table__cell" data-col="' + i + '">' + c.t + '</th>'; }).join('')
      + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
    if (!slice.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="9">'
        + '<img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    slice.forEach(function (r, i) {
      h += '<tr data-row="' + i + '">'
        + '<td class="el-table__cell col-check">' + UI.checkboxHtml(false) + '</td>'
        + '<td class="el-table__cell" data-col="0"><span class="ellipsis" style="display:block" title="' + esc(r.name) + '">' + esc(r.name) + '</span></td>'
        + '<td class="el-table__cell" data-col="1"><span class="ellipsis mono" style="display:block" title="' + esc(r.path) + '">' + esc(r.path) + '</span></td>'
        + '<td class="el-table__cell" data-col="2">' + esc(r.method) + '</td>'
        + '<td class="el-table__cell" data-col="3"><span class="ellipsis" style="display:block">' + esc(r.app) + '</span></td>'
        + '<td class="el-table__cell" data-col="4">' + esc(r.type) + '</td>'
        + '<td class="el-table__cell" data-col="5">' + sensTag(r.sensTxt) + '</td>'
        + '<td class="el-table__cell" data-col="6">' + stTag(r.enableTxt) + '</td>'
        + '<td class="el-table__cell col-actions">'
        + '<button class="el-button is-text" data-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-op="del">删除</button>'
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

  var COLS = ['API名称', '请求路径', '请求方式', '服务提供者', 'API类型', '数据敏感等级', 'API状态'];

  function paintCols(host) {
    COLS.forEach(function (t, i) {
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
      + COLS.map(function (t, i) {
        return '<label class="ps-pop-item"><input type="checkbox" data-cs="' + i + '"'
          + (S.hidden[i] ? '' : ' checked') + '><i></i>' + esc(t) + '</label>';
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

  /* ====================== 新增 / 编辑：两步向导 ====================== */
  function wizDefaults(row) {
    return {
      name: row ? row.name : '',
      group_ids: row ? [row.grp] : [],
      sens: row ? (SENS[row.sens - 1] || '') : '',
      enable: row ? (row.enable ? '启用' : '禁用') : '启用',
      request_method: row ? row.method : '',
      request_path: row ? row.path : '',
      cc_enable: false, cc_type: false, cc_policy: '',
      fuse_enable: false, fuse_policy: '',
      desen_enable: false, desen_policy: '',
      provider: row ? row.app : '',
      dest_type: row ? row.type : '',
      /* 编辑回填目标侧信息：研发第二步用同一份表单数据，编辑时直接带入已存值 */
      dest_method: row ? (row.dest_method || '') : '',
      content_type: row ? (row.content_type || '') : '',
      dest_path: row ? (row.dest_path || '') : '',
      params: row && row.params ? row.params.slice() : []
    };
  }

  function openWizard(row) {
    var isEdit = !!row;
    var d = wizDefaults(row);
    var stp = { step: 1 };
    var POL = { cc: ['默认CC防护策略', '登录接口防护'], fuse: ['默认熔断策略', '慢接口熔断'], desen: ['客户手机号脱敏', '身份证号脱敏'] };

    UI.drawer({
      title: isEdit ? '编辑API' : '新增API',
      width: 650,
      bodyClass: 'has-cards',
      body: '<div id="rwRoot" class="rw-root"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button" data-wz="prev" style="display:none">上一步</button>'
        + '<button class="el-button" data-wz="next">下一步</button>'
        + '<button class="el-button el-button--primary" data-wz="done" style="display:none">完成</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#rwRoot');
        var footer = box.querySelector('.sag-drawer-footer');
        var bPrev = footer.querySelector('[data-wz="prev"]');
        var bNext = footer.querySelector('[data-wz="next"]');
        var bDone = footer.querySelector('[data-wz="done"]');

        function stepTick() {
          return '<svg viewBox="0 0 12 12" width="11" height="11" fill="none" aria-hidden="true">'
            + '<path d="M2.3 6.15l2.4 2.4 5-5.2" stroke="#fff" stroke-width="1.7" '
            + 'stroke-linecap="round" stroke-linejoin="round"/></svg>';
        }
        function stepsHtml() {
          var titles = ['API请求信息', 'API服务信息', '完成向导'];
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
        function card(title, inner) {
          return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title) + '</div>'
            + '<div class="drawer-card-body">' + inner + '</div></div>';
        }
        function frow(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + (opts.tip ? UI.tipHtml(opts.tip) : '') + '</label>'
            + '<div class="el-form-item__content" style="flex-wrap:wrap">' + ctl
            + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
        }
        function inp(k, ph, extra) {
          return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
            + esc(d[k] == null ? '' : d[k]) + '" ' + (extra || '') + '>';
        }
        function inpCount(k, ph, max, extra) {
          var v = d[k] == null ? '' : String(d[k]);
          return '<span class="wz-inp-count"><input class="wz-inp" data-f="' + k + '" maxlength="' + max
            + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (extra || '') + '>'
            + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
        }
        /* opts 支持字符串数组，也支持 { v: 值, t: 显示, dis: 是否禁选 } */
        function selInp(k, opts, ph, cfg) {
          cfg = cfg || {};
          var body = opts.map(function (o) {
            var v = typeof o === 'string' ? o : o.v;
            var t = typeof o === 'string' ? o : (o.t || o.v);
            var dis = typeof o === 'string' ? false : !!o.dis;
            return '<option value="' + esc(v) + '"' + (d[k] === v ? ' selected' : '') + (dis ? ' disabled' : '') + '>'
              + esc(t) + '</option>';
          }).join('');
          return '<select class="wz-sel" data-f="' + k + '"' + (cfg.disabled ? ' disabled' : '') + '>'
            + (ph ? '<option value=""' + (d[k] ? '' : ' selected') + '>' + esc(ph) + '</option>' : '')
            + body + '</select>';
        }
        function radios(k, opts) {
          return opts.map(function (o) {
            return '<label class="wz-radio"><input type="radio" data-f="' + k + '" name="api_' + k
              + '" value="' + esc(o) + '"' + (d[k] === o ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('');
        }
        function check(k, label, dis) {
          return '<label class="wz-check"><input type="checkbox" data-f="' + k + '"'
            + (d[k] ? ' checked' : '') + (dis ? ' disabled' : '') + '><i></i>' + esc(label) + '</label>';
        }
        function policyRow(labelKey, k, opts, place, desc, goto) {
          var on = d[k + '_enable'];
          var ctl = '<div style="display:flex;align-items:center;gap:12px;width:100%">'
            + selInp(k + '_policy', opts, place, { disabled: !on }) + '</div>';
          return frow(labelKey, '<div style="width:100%">'
            + '<div style="display:flex;align-items:center;gap:16px;margin-bottom:10px">'
            + check(k + '_enable', '开启')
            + (k === 'cc' ? check('cc_type', '基于消费者控制', !on) : '')
            + '</div>' + ctl
            + '<div class="el-form-item__tip" style="margin-top:6px">' + desc
            + '<div style="margin-top:4px">' + goto + ' <span style="color:var(--sag-primary-color);cursor:pointer">前往</span></div>'
            + '</div>'
            + '</div>');
        }

        /* ---------------- 第一步 ---------------- */
        function step1() {
          var h = '';
          h += card('基本信息',
            frow('API名称', inpCount('name', '请输入API名称', 20, isEdit ? 'disabled' : ''), { required: !isEdit })
            + frow('接口分组', '<div style="width:100%"><span class="el-select" data-multi="group_ids" data-opts=\''
              + JSON.stringify(API_GROUPS) + '\' data-ph="请选择接口分组" data-value="'
              + esc(d.group_ids.join(',')) + '"><span class="el-select__wrapper">'
              + '<span class="el-select__placeholder' + (d.group_ids.length ? ' has-value' : '') + '">'
              + esc(d.group_ids.length ? d.group_ids.join('、') : '请选择接口分组')
              + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span></div>',
              { required: true })
            + frow('数据敏感等级', selInp('sens', ['高敏', '中敏', '低敏'], '请选择API接口数据敏感等级'), { required: true })
            + frow('状态', radios('enable', ['启用', '禁用']), { required: true }));

          h += card('接口请求',
            frow('请求方法', selInp('request_method', API_METHODS, '请选择请求方法'), { required: true })
            + frow('请求路径', inp('request_path', '请输入接口请求路径', 'maxlength="200"'), { required: true }));

          h += card('接口策略',
            policyRow('CC防护', 'cc', POL.cc, '请选择CC防护策略', 'CC防护是针对恶意攻击的流量防护措施',
              '如您想确认CC防护策略内容，请前往【安全】-【流量安全】-【CC防护】查看。')
            + policyRow('熔断保护', 'fuse', POL.fuse, '请选择熔断防护策略', '熔断防护是针对服务提供者的响应超时的保护措施',
              '如您想确认熔断防护策略内容，请前往【安全】-【流量安全】-【熔断防护】查看。')
            + policyRow('数据安全', 'desen', POL.desen, '请选择数据脱敏策略', '数据脱敏是针对服务提供者的数据安全的防护措施',
              '如您想确认数据安全策略内容，请前往【安全】-【数据安全】查看。'));
          return h;
        }

        /* ---------------- 第二步 ---------------- */
        function paramTable() {
          var h = '<table class="wz-mini"><colgroup><col><col><col><col><col style="width:90px">'
            + '<col style="width:70px"></colgroup><thead>'
            + '<tr><th colspan="2">参数名</th><th colspan="2">位置</th><th rowspan="2">缺省值</th><th rowspan="2">操作</th></tr>'
            + '<tr><th>请求</th><th>目标</th><th>请求</th><th>目标</th></tr></thead><tbody>';
          if (!d.params.length) {
            h += '<tr><td colspan="6" class="wz-mini-empty">还没有参数转换规则</td></tr>';
          } else {
            d.params.forEach(function (p, i) {
              h += '<tr><td>' + esc(p.from_name) + '</td><td>' + esc(p.to_name) + '</td>'
                + '<td>' + esc(p.from_location) + '</td><td>' + esc(p.to_location) + '</td>'
                + '<td>' + esc(p.default_value || '') + '</td>'
                + '<td><button class="el-button is-text is-danger-text" data-param-del="' + i + '">移除</button></td></tr>';
            });
          }
          return h + '</tbody></table>';
        }
        function step2() {
          var isWs = d.request_method === 'WebSocket';
          var h = '';
          /* 服务类型：请求方法是 WebSocket 时研发把下拉禁用；普通请求时 WebSocket 选项置灰 */
          var typeOpts = TYPE_OPTS.map(function (t) {
            return { v: t, t: t, dis: !isWs && t === 'WebSocket' };
          });
          var svc = frow('服务提供者', selInp('provider', providers().map(function (p) { return p.label; }), '请选择服务提供者'), { required: true })
            + frow('服务类型', selInp('dest_type', typeOpts, '请选择服务类型', { disabled: isWs }), { required: true });
          if (!isWs) {
            svc += frow('目标方法', selInp('dest_method', API_METHODS.filter(function (m) { return m !== 'WebSocket'; }), '请选择目标方法'), { required: true });
            if (d.dest_method === 'POST' || d.dest_method === 'PUT') {
              svc += frow('内容类型', selInp('content_type', API_CONTENT_TYPES, '请选择内容类型'), { required: true });
            }
            svc += frow('目标路径', inp('dest_path', '请输入API目标路径', 'maxlength="200"'), { required: true });
          }
          h += card('API服务', svc);

          if (!isWs) {
            var canAdd = !!(d.pf_from_name && d.pf_to_name && d.pf_from_loc && d.pf_to_loc);
            var addBtn = '<button class="el-button el-button--primary" data-param-add'
              + (canAdd ? '' : ' disabled') + '>添加</button>';
            h += card('参数转换',
              frow('参数名称', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
                + inp('pf_from_name', '请求参数', 'maxlength="100" style="flex:1;width:0"')
                + '<span style="color:#c8c8c8">-</span>'
                + inp('pf_to_name', '目标参数', 'maxlength="100" style="flex:1;width:0"') + '</div>')
              + frow('参数位置', '<div style="display:flex;align-items:center;gap:8px;width:100%">'
                + selInp('pf_from_loc', API_PARAM_LOC, '请选择参数位置')
                + '<span style="color:#c8c8c8">-</span>'
                + selInp('pf_to_loc', API_PARAM_LOC, '请选择参数位置') + '</div>')
              + frow('缺省值', '<div style="display:flex;align-items:center;gap:12px;width:100%">'
                + inp('pf_default', '请输入请求参数缺省值', 'maxlength="200"' + (d.pf_from_loc === 'PATH' ? ' disabled' : ''))
                + addBtn + '</div>')
              + paramTable());
          }
          return h;
        }

        /* 完成向导：照发布环境（图标 + 「应用数据已更新」 + 一行说明），按钮留在抽屉底部 */
        function step3() {
          return UI.completeStep({});
        }

        function paint() {
          var stray = document.querySelector('.el-select-pop');
          if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
          var stray2 = document.querySelector('.ps-pop');
          if (stray2 && stray2.parentNode) stray2.parentNode.removeChild(stray2);
          root.innerHTML = stepsHtml() + (stp.step === 1 ? step1() : stp.step === 2 ? step2() : step3());
          var body = box.querySelector('.sag-drawer-body');
          if (body) body.classList.toggle('is-done', stp.step === 3);
          /* 完成页底部只留「取消 + 完成」，和发布环境一致 */
          footer.style.display = '';
          bPrev.style.display = stp.step === 2 ? '' : 'none';
          bNext.style.display = stp.step === 1 ? '' : 'none';
          bDone.style.display = stp.step >= 2 ? '' : 'none';
          bDone.textContent = stp.step === 3 ? '完成' : '保存';
          bindStep();
        }

        function readForm() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            if (el.type === 'radio') { if (el.checked) d[k] = el.value; }
            else if (el.type === 'checkbox') d[k] = el.checked;
            else d[k] = el.value;
          });
        }

        /* 参数转换「添加」：研发按 4 个字段是否齐全禁用按钮 */
        function syncParamAdd() {
          var b = root.querySelector('[data-param-add]');
          if (!b) return;
          b.disabled = !(d.pf_from_name && d.pf_to_name && d.pf_from_loc && d.pf_to_loc);
        }

        var REPAINT = { cc_enable: 1, fuse_enable: 1, desen_enable: 1, dest_method: 1, pf_from_loc: 1 };

        function bindStep() {
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            var ev = (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') ? 'change' : 'input';
            el.addEventListener(ev, function () {
              readForm();
              var wrap = el.parentNode;
              var cnt = wrap && wrap.classList && wrap.classList.contains('wz-inp-count') ? wrap.querySelector('.wz-count') : null;
              if (cnt) cnt.textContent = el.value.length + '/' + el.getAttribute('maxlength');
              if (k.indexOf('pf_') === 0) syncParamAdd();
              if (REPAINT[k]) paint();
            });
          });

          /* 接口分组：多选弹层（研发是 multiple el-select） */
          var multi = root.querySelector('[data-multi="group_ids"]');
          if (multi) multi.onclick = function (e) {
            e.stopPropagation();
            openMulti(multi);
          };

          root.querySelectorAll('[data-param-del]').forEach(function (b) {
            b.onclick = function () {
              readForm();
              d.params.splice(+b.getAttribute('data-param-del'), 1);
              paint();
            };
          });
          var pa = root.querySelector('[data-param-add]');
          if (pa) pa.onclick = function () {
            readForm();
            if (!d.pf_from_name || !d.pf_to_name) return UI.toast('请填写参数名称', 'error');
            if (!d.pf_from_loc || !d.pf_to_loc) return UI.toast('请选择参数位置', 'error');
            d.params.push({
              from_name: d.pf_from_name, to_name: d.pf_to_name,
              from_location: d.pf_from_loc, to_location: d.pf_to_loc,
              default_value: d.pf_default || ''
            });
            d.pf_from_name = ''; d.pf_to_name = ''; d.pf_default = '';
            paint(); UI.toast('添加成功', 'success');
          };

          var wc = root.querySelector('[data-wz-close]');
          if (wc) wc.onclick = function () { close(); render(document.getElementById('pageHost')); };
        }

        function openMulti(anchor) {
          var old = document.querySelector('.ps-pop');
          if (old) old.remove();
          var el = document.createElement('div');
          el.className = 'ps-pop';
          el.style.position = 'fixed';
          el.style.right = 'auto';
          el.style.zIndex = '3000';
          el.innerHTML = '<div class="ps-pop-list">'
            + API_GROUPS.map(function (g) {
              return '<label class="ps-pop-item"><input type="checkbox" data-ms="' + esc(g) + '"'
                + (d.group_ids.indexOf(g) > -1 ? ' checked' : '') + '><i></i>' + esc(g) + '</label>';
            }).join('') + '</div>';
          document.body.appendChild(el);
          var r = anchor.getBoundingClientRect();
          el.style.left = Math.min(window.innerWidth - 232, r.left) + 'px';
          el.style.top = (r.bottom + 4) + 'px';
          /* 复刻 el-select multiple：勾选即生效、即时回显，点外面关闭（无「确定」按钮） */
          var ph = anchor.querySelector('.el-select__placeholder');
          el.querySelectorAll('[data-ms]').forEach(function (cb) {
            cb.onchange = function () {
              var g = cb.getAttribute('data-ms');
              if (cb.checked) { if (d.group_ids.indexOf(g) < 0) d.group_ids.push(g); }
              else d.group_ids = d.group_ids.filter(function (x) { return x !== g; });
              anchor.dataset.value = d.group_ids.join(',');
              if (d.group_ids.length) {
                ph.textContent = d.group_ids.join('、');
                ph.classList.add('has-value');
              } else {
                ph.textContent = '请选择接口分组';
                ph.classList.remove('has-value');
              }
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

        function badPort(v) { return !/^\d+$/.test(v); }

        function validate1() {
          if (!d.name) return '请输入API名称';
          if (!d.group_ids.length) return '请选择接口分组';
          if (!d.sens) return '请选择数据敏感等级';
          if (!d.enable) return '请选择状态';
          if (!d.request_method) return '请输入请求方法';
          if (!d.request_path) return '请输入请求路径';
          if (d.cc_enable && !d.cc_policy) return '请选择CC防护策略';
          if (d.fuse_enable && !d.fuse_policy) return '请选择熔断防护策略';
          if (d.desen_enable && !d.desen_policy) return '请选择数据脱敏策略';
          return '';
        }
        function validate2() {
          if (!d.provider) return '请选择服务提供者';
          if (!d.dest_type) return '请选择服务类型';
          if (d.request_method !== 'WebSocket') {
            if (!d.dest_method) return '请选择目标方法';
            if ((d.dest_method === 'POST' || d.dest_method === 'PUT') && !d.content_type) return '请选择请求内容类型';
            if (!d.dest_path) return '请选择目标路径';
          }
          return '';
        }

        function commit() {
          var rec = row || { dc: window.APP_DC, grp: d.group_ids[0] };
          rec.name = d.name;
          rec.grp = d.group_ids[0] || rec.grp;
          rec.sens = SENS.indexOf(d.sens) + 1;
          rec.enable = d.enable === '启用' ? 1 : 0;
          rec.method = d.request_method;
          rec.path = d.request_path;
          rec.type = d.dest_type || rec.type || 'http/https';
          rec.app = d.provider || rec.app;
          rec.appId = (providers().filter(function (p) { return p.label === d.provider; })[0] || {}).id || rec.appId || '';
          if (!row) API_RES.unshift(rec);
          UI.toast(isEdit ? '已保存修改' : '已新增', 'success');
        }

        bNext.onclick = function () {
          readForm();
          var e = validate1();
          if (e) return UI.toast(e, 'error');
          /* 请求方法是 WebSocket 时服务类型固定为 WebSocket（研发把该下拉禁用） */
          if (d.request_method === 'WebSocket') d.dest_type = 'WebSocket';
          stp.step = 2;
          paint();
        };
        bPrev.onclick = function () { readForm(); stp.step = 1; paint(); };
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
      }
    });
  }

  /* ---------------------------- 渲染 / 绑定 ---------------------------- */
  function render(host) {
    var list = rows();
    host.innerHTML = '<div class="md-layout">' + treeHtml()
      + '<div class="md-right">' + searchHtml() + tableHtml(list) + '</div></div>';
    bind(host, list);
    paintCols(host);
  }

  function bind(host, list) {
    host.querySelectorAll('[data-tt]').forEach(function (t) {
      t.onclick = function () {
        S.treeType = t.getAttribute('data-tt');
        S.node = '';
        S.page = 1;
        render(host);
      };
    });
    host.querySelectorAll('.sag-tree-node[data-node]').forEach(function (n) {
      n.onclick = function () { S.node = n.getAttribute('data-node'); S.page = 1; render(host); };
    });

    var bq = host.querySelector('[data-query]');
    if (bq) bq.onclick = function () {
      S.F = {};
      host.querySelectorAll('[data-f]').forEach(function (i) { S.F[i.getAttribute('data-f')] = i.value.trim(); });
      host.querySelectorAll('.el-select[data-key]').forEach(function (el) { S.F[el.getAttribute('data-key')] = el.dataset.value || ''; });
      S.page = 1;
      render(host);
      UI.toast('已按当前条件查询', 'success');
    };
    var br = host.querySelector('[data-reset]');
    if (br) br.onclick = function () { S.F = {}; S.page = 1; render(host); };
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
      if (e.target.closest('[data-add]')) { openWizard(null); return; }
      var op = e.target.closest('[data-op]');
      if (op) {
        var r = list[+op.closest('tr').getAttribute('data-row')];
        if (op.getAttribute('data-op') === 'edit') { openWizard(r.raw); return; }
        UI.confirm({
          title: '确认删除?', text: '删除后该「' + r.name + '」将不再出现在 API 清单里。', okText: '删除', tone: 'danger',
          onOk: function () {
            var i = API_RES.indexOf(r.raw);
            if (i > -1) API_RES.splice(i, 1);
            UI.toast('删除成功', 'success');
            render(host);
          }
        });
        return;
      }
      if (e.target.closest('[data-del]')) {
        var ids = Object.keys(sel).map(function (k) { return sel[k].raw; });
        if (!ids.length) { UI.toast('请选择要操作的行', 'warning'); return; }
        UI.confirm({
          title: '确认删除?', text: '将删除选中的 ' + ids.length + ' 个 API。', okText: '删除', tone: 'danger',
          onOk: function () {
            for (var i = API_RES.length - 1; i >= 0; i--) if (ids.indexOf(API_RES[i]) > -1) API_RES.splice(i, 1);
            UI.toast('删除成功', 'success');
            render(host);
          }
        });
      }
    };
  }

  window.PAGES[ROUTE] = { title: 'API资源', render: function (host) { render(host); } };

  window.addEventListener('dc-change', function () {
    S.node = '';
    S.page = 1;
    if (location.hash.replace(/^#/, '').split('?')[0] === ROUTE) render(document.getElementById('pageHost'));
  });
})();
