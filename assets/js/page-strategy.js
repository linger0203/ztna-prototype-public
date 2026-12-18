/* ==========================================================================
   安全 › 策略页面（1.8.4.0 复刻）
   路由与事实源：
     /strategy/network/ip        Strategy/Network/Ip/index.vue + IpPolicyEdit.vue
     /strategy/network/risk_ip   Strategy/Network/RiskIp/index.vue + RiskIpSet.vue
     /strategy/identity/auth     Strategy/Identity/index.vue + IdentityServerEdit.vue
     /strategy/identity/agent    Strategy/Identity/Agent/index.vue + AgentAuthEdit.vue
     /strategy/data/watermark    Strategy/Data/Watermark/index.vue + WaterConfig.vue
     /strategy/data/masking      Strategy/Data/Masking/index.vue + StrategyEdit.vue
     /strategy/flow/waf          Strategy/Flow/Waf/index.vue + ProtectEdit.vue
     /strategy/flow/cc           Strategy/Flow/CC/index.vue + CCEdit.vue
     /strategy/flow/fusing       Strategy/Flow/Fusing/index.vue + FushingEdit.vue
   数据：window.SEC_DATA 与应用发布共用（发布时选的就是这里的策略）
   文案：public/locales/zh-CN/strategy.json
   ========================================================================== */
(function () {
  function esc(v) { return UI.esc(v == null ? '' : String(v)); }
  function D() { return window.SEC_DATA; }
  function num(v) { return String(v == null ? 0 : v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var LEVEL = { 1: ['高危', 'danger'], 2: ['中危', 'warning'], 3: ['低危', 'primary'] };
  var ACTION = { 0: ['阻断', 'danger'], 1: ['放行', 'success'], 2: ['立即放行', 'primary'] };

  function tag(text, tone) {
    return '<span class="el-tag el-tag--small el-tag--' + (tone || 'info') + '">' + esc(text) + '</span>';
  }
  function refCell(list) {
    if (!list || !list.length) return '<span class="st-ref is-none">未被引用</span>';
    return '<span class="st-ref" data-tip="' + esc(list.join('、')) + '">' + list.length + ' 个应用</span>';
  }

  /* ---------------------------- 列表骨架 ----------------------------
     1.8.5 起本文件不再自带列表骨架：原先私有 listPage 与公共 LP.listPage 重名，
     把 LP 的调用整个遮住（cfg.tree 被当函数调、search-table-divider / 分页 / 列设置全丢），
     WAF / CC / 熔断 / IP策略 等 9 个策略页的样式问题都出在这。统一别名到 LP。 */
  var listPage = LP.listPage;

  /* 私有 simpleSearch 已删（1.8.5 迁 LP 后不再需要）。
     它返回的是 HTML 字符串，但 LP 只认 cfg.search 的**字段数组**——
     把 searchHtml: simpleSearch(...) 留在 cfg 里的结果就是搜索区整块不渲染（IP策略 / 智能体认证 / CC / 熔断
     四页都踩了），所以引用处一律写 search: [{k, ph, type}]。 */

  /* ---------------------------- 策略抽屉控件（CC / 熔断 / IP策略 三页共用） ----------------------------
     对照 CCEdit.vue / FushingEdit.vue / IpPolicyEdit.vue：
       · 编辑态名称、描述 disabled（研发 :disabled="!!props.data?.id"）
       · 新增态 show-word-limit：名称 maxlength 20、描述 textarea maxlength 200 → wz-inp-count
       · 描述是 el-input type=textarea → .wz-area（不是 input）
       · 类型 / 应用范围是 el-radio → .wz-radio-group */
  function posInt(v) { return /^\d+$/.test(String(v)) && Number(v) > 0; }
  var SF = {
    card: function (title, body) {
      return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
        + '</div><div class="drawer-card-body">' + body + '</div></div>';
    },
    field: function (label, ctl, o) {
      o = o || {};
      return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
        + '<label class="el-form-item__label">' + esc(label) + '</label>'
        + '<div class="el-form-item__content">' + ctl
        + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
    },
    inp: function (d, k, ph, attrs) {
      return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
        + esc(d[k] == null ? '' : d[k]) + '" ' + (attrs || '') + '>';
    },
    inpCount: function (d, k, ph, max, attrs) {
      var v = d[k] == null ? '' : String(d[k]);
      return '<span class="wz-inp-count"><input class="wz-inp" data-f="' + k + '" maxlength="' + max
        + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (attrs || '') + '>'
        + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
    },
    area: function (d, k, ph, attrs) {
      return '<textarea class="wz-area" data-f="' + k + '" rows="3" placeholder="' + esc(ph || '') + '" '
        + (attrs || '') + '>' + esc(d[k] == null ? '' : d[k]) + '</textarea>';
    },
    areaCount: function (d, k, ph, max, attrs) {
      var v = d[k] == null ? '' : String(d[k]);
      return '<span class="wz-inp-count is-area"><textarea class="wz-area" data-f="' + k + '" rows="3"'
        + ' maxlength="' + max + '" placeholder="' + esc(ph || '') + '" ' + (attrs || '') + '>'
        + esc(v) + '</textarea><i class="wz-count">' + v.length + '/' + max + '</i></span>';
    },
    sel: function (d, k, opts, ph, attrs) {
      var cur = d[k] == null ? '' : String(d[k]);
      return '<select class="wz-sel" data-f="' + k + '" ' + (attrs || '') + '>'
        + '<option value="">' + esc(ph) + '</option>'
        + opts.map(function (o) {
          return '<option value="' + esc(o[0]) + '"' + (cur === String(o[0]) ? ' selected' : '') + '>'
            + esc(o[1]) + '</option>';
        }).join('') + '</select>';
    },
    radio: function (d, k, opts, attrs) {
      var cur = d[k] == null ? '' : String(d[k]);
      return '<span class="wz-radio-group">' + opts.map(function (o) {
        var on = cur === String(o[0]);
        return '<label class="el-radio' + (on ? ' is-checked' : '') + '"><input type="radio" name="' + k
          + '" data-r="' + k + '" value="' + esc(o[0]) + '"' + (on ? ' checked' : '') + (attrs || '') + '>'
          + '<span class="el-radio__box' + (on ? ' is-checked' : '') + '"></span>'
          + '<span class="el-radio__label">' + esc(o[1]) + '</span></label>';
      }).join('') + '</span>';
    }
  };
  /* 表单绑定：data-f 同步 d + 更新 wz-count；data-r 单选变更后回调（IP应用范围切换要重绘） */
  function bindFields(root, d, onChange) {
    root.querySelectorAll('[data-f]').forEach(function (el) {
      var k = el.getAttribute('data-f');
      function upd() {
        d[k] = el.value;
        var wrap = el.parentNode;
        if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
          var c = wrap.querySelector('.wz-count');
          if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
        }
      }
      el.oninput = upd;
      el.onchange = upd;
    });
    root.querySelectorAll('[data-r]').forEach(function (el) {
      el.onchange = function () {
        d[el.getAttribute('data-r')] = el.value;
        onChange && onChange();
      };
    });
  }


  /* ---------------------------- 通用抽屉表单 ---------------------------- */
  function formDrawer(cfg) {
    var d = cfg.row ? JSON.parse(JSON.stringify(cfg.row)) : (cfg.blank || {});
    if (!cfg.row && cfg.blank && cfg.blank.apps) d.apps = [];
    UI.drawer({
      title: cfg.title,
      width: cfg.width || 620,
      bodyClass: 'has-cards',
      body: '<div id="stRoot" class="st-root"></div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-st-save>保存</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#stRoot');
        function frow(label, ctl, opts) {
          opts = opts || {};
          return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + '">'
            + '<label class="el-form-item__label">' + esc(label) + '</label>'
            + '<div class="el-form-item__content">' + ctl
            + (opts.help ? '<div class="el-form-item__tip">' + opts.help + '</div>' : '') + '</div></div>';
        }
        function input(k, ph, extra) {
          return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
            + esc(d[k] == null ? '' : d[k]) + '" ' + (extra || '') + '>';
        }
        function select(k, opts, ph, extra) {
          var cur = d[k] == null ? '' : String(d[k]);
          return '<select class="wz-sel" data-f="' + k + '" ' + (extra || '') + '>'
            + '<option value="">' + esc(ph) + '</option>'
            + opts.map(function (o) {
              var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
              return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
            }).join('') + '</select>';
        }
        function checks(k, opts) {
          var arr = d[k] || [];
          return opts.map(function (o) {
            return '<label class="wz-check" style="margin-right:18px"><input type="checkbox" data-mf="' + k
              + '" value="' + esc(o) + '"' + (arr.indexOf(o) > -1 ? ' checked' : '') + '><i></i>' + esc(o) + '</label>';
          }).join('');
        }
        function paint() {
          var inner = cfg.fields(d, frow, input, select, checks);
          root.innerHTML = inner.indexOf('drawer-card') > -1 ? inner
            : '<div class="drawer-card"><div class="drawer-card-title">' + esc(cfg.cardTitle || '基础信息')
            + '</div><div class="drawer-card-body">' + inner + '</div></div>';
          root.querySelectorAll('[data-f]').forEach(function (el) {
            var k = el.getAttribute('data-f');
            el.oninput = el.onchange = function () {
              if (el.type === 'checkbox') {
                if (el.getAttribute('data-f') === 'enable' || el.getAttribute('data-f') === 'oversea'
                  || el.getAttribute('data-f') === 'page' || el.getAttribute('data-f') === 'dlp') {
                  d[k] = el.checked ? 1 : 0;
                  return;
                }
              }
              d[k] = el.value;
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
          /* 页面自定义控件（密码明文切换 / 子表增删）：交给 cfg.mount，回调里可用 d 与 paint */
          cfg.mount && cfg.mount(root, d, paint);
        }
        paint();
        box.querySelector('[data-st-save]').onclick = function () {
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

  /* ==========================================================================
     1. IP策略（/strategy/network/ip）

     事实源：Strategy/Network/Ip/index.vue + IpPolicyEdit.vue
       列（index.vue tableColumns，minWidth）：类型 120(valueMap 纯文本) / IP地址/地址段 120 /
         状态 120(ip_enable 0 正常·1 禁用) / 应用清单 180 / 描述 180；操作列宽 110
       工具栏：新增 / 删除 / 重置（重置清空搜索框）
       搜索：研发不是 sag-search，是表格右上角独立 el-input（300px、!absolute right-18px、
         放大镜前缀、clearable，@keydown.enter 才查），由 LP searchInput 配置渲染
       抽屉（IpPolicyEdit.vue）2 卡：
         基本信息  IP地址(段) / 类型(radio 黑名单0·白名单1) / 描述(textarea, resize none)
         规则清单  应用范围(radio 所有应用0·指定应用1) → 指定应用时出 多选下拉 + 添加 + 应用小表
                   （序号 / 应用系统 / 访问地址 / 删除）
         footer 左侧「立即启用」checkbox（不在表单体内）
       校验：IP 必填 + IpValidate（IPv4 / IPv6 / 区间，不支持 CIDR）；提交时指定应用至少 1 个
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/network/ip';
    var S = { F: {}, page: 1, size: 10 };
    var TYPE = ['黑名单', '白名单'];
    var V4 = '(25[0-5]|2[0-4]\\d|[01]?\\d\\d?)';
    var V4ADDR = '(?:' + V4 + '\\.){3}' + V4;
    var V6G = '[\\da-fA-F]{1,4}';
    var V6ADDR = '(?:(?:' + V6G + ':){7}' + V6G
      + '|:(?:(?::' + V6G + '){1,6}|:)'
      + '|(?:' + V6G + ':(?:(?::' + V6G + '){1,5}|:))'
      + '|(?:' + V6G + ':){2}(?:(?::' + V6G + '){1,4}|:)'
      + '|(?:' + V6G + ':){3}(?:(?::' + V6G + '){1,3}|:)'
      + '|(?:' + V6G + ':){4}(?:(?::' + V6G + '){1,2}|:)'
      + '|(?:' + V6G + ':){5}:(?:' + V6G + ')?'
      + '|(?:' + V6G + ':){6}:)';
    function v4ok(s) { return new RegExp('^' + V4ADDR + '$').test(s); }
    function v6ok(s) { return new RegExp('^' + V6ADDR + '$').test(s); }
    /* IpValidate：单个 IPv4/IPv6 或 同族「a-b」区间（不含 CIDR） */
    function ipOk(v) {
      var p = String(v).split('-');
      if (p.length === 2) return (v4ok(p[0]) && v4ok(p[1])) || (v6ok(p[0]) && v6ok(p[1]));
      return v4ok(v) || v6ok(v);
    }

    function cols() {
      return [
        /* ip_type 是 valueMap（sag-table 渲染为纯文本，不是 el-tag） */
        { t: '类型', w: 120, render: function (r) { return esc(TYPE[r.type]); } },
        { t: 'IP地址/地址段', w: 120, render: function (r) { return '<span class="mono">' + esc(r.ip) + '</span>'; } },
        {
          t: '状态', w: 120, render: function (r) {
            return r.enable === 1
              ? '<span class="st is-green"><i class="dot"></i>正常</span>'
              : '<span class="st is-red"><i class="dot"></i>禁用</span>';
          }
        },
        { t: '应用清单', w: 180, render: function (r) { return r.apps && r.apps.length ? esc(r.apps.join('、')) : '所有应用'; } },
        { t: '描述', w: 180, render: function (r) { return '<span class="ellipsis" style="display:block">' + esc(r.detail) + '</span>'; } }
      ];
    }

    function edit(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row))
        : { type: 0, ip: '', enable: 1, apps: [], detail: '', isAll: 0 };
      d.apps = (d.apps || []).slice();
      d.type = d.type == null ? 0 : Number(d.type);
      d.enable = d.enable == null ? 1 : Number(d.enable);
      /* 指定应用：现有行 apps 非空即视为指定应用（研发 isAll=AppExternalList.length ? 1 : 0） */
      d.isAll = d.isAll == null ? (d.apps.length ? 1 : 0) : Number(d.isAll);
      if (!isEdit) { d.isAll = 0; }
      var pick = [];   /* 本次多选待添加的应用名 */

      function appsHtml() {
        var added = d.apps || [];
        var pool = (window.WEB_APPS || []).filter(function (a) { return added.indexOf(a.name) < 0; });
        var chips = pool.length
          ? '<div class="wz-multi">' + pool.map(function (a) {
              return '<button type="button" class="wz-chip' + (pick.indexOf(a.name) > -1 ? ' is-on' : '')
                + '" data-ip-app="' + esc(a.name) + '">' + esc(a.name) + '</button>';
            }).join('') + '</div>'
          : '<span class="st-ref is-none">无可选应用</span>';
        var rows = added.map(function (name, i) {
          var w = (window.WEB_APPS || []).filter(function (a) { return a.name === name; })[0] || {};
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(name) + '</td><td>' + esc(w.addr || '') + '</td>'
            + '<td><button type="button" class="el-button is-text is-danger-text" data-ip-app-del="'
            + esc(name) + '">删除</button></td></tr>';
        }).join('');
        var table = '<table class="wz-sub-table"><colgroup><col style="width:56px"><col>'
          + '<col style="width:180px"><col style="width:72px"></colgroup>'
          + '<thead><tr><th>序号</th><th>应用系统</th><th>访问地址</th><th>操作</th></tr></thead><tbody>'
          + (rows || '<tr><td class="wz-sub-empty" colspan="4">请选择应用并添加到应用列表中</td></tr>')
          + '</tbody></table>';
        return '<div class="wz-pick">' + chips
          + '<button type="button" class="el-button el-button--primary" data-ip-app-add>添加</button></div>'
          + table;
      }

      function body() {
        return SF.card('基本信息',
            SF.field('IP地址(段)', SF.inp(d, 'ip', '请输入IP地址或IP地址段(0.0.0.0-0.0.0.1)'), { required: true })
          + SF.field('类型', SF.radio(d, 'type', [[0, '黑名单'], [1, '白名单']]), { required: true })
          + SF.field('描述', '<textarea class="wz-area" data-f="detail" rows="3" style="resize:none">'
              + esc(d.detail == null ? '' : d.detail) + '</textarea>'))
          + SF.card('规则清单',
            SF.field('应用范围', SF.radio(d, 'isAll', [[0, '所有应用'], [1, '指定应用']])
              + (Number(d.isAll) === 1 ? appsHtml() : ''), { required: true }));
      }

      function paint() {
        root.innerHTML = body();
        bindFields(root, d, paint);
        root.querySelectorAll('[data-ip-app]').forEach(function (btn) {
          btn.onclick = function () {
            var n = btn.getAttribute('data-ip-app');
            var i = pick.indexOf(n);
            if (i > -1) pick.splice(i, 1); else pick.push(n);
            paint();
          };
        });
        var addBtn = root.querySelector('[data-ip-app-add]');
        if (addBtn) addBtn.onclick = function () {
          if (!pick.length) return UI.toast('请先选择应用', 'warning');
          pick.forEach(function (n) { if (d.apps.indexOf(n) < 0) d.apps.push(n); });
          pick = [];
          paint();
        };
        root.querySelectorAll('[data-ip-app-del]').forEach(function (btn) {
          btn.onclick = function () {
            var n = btn.getAttribute('data-ip-app-del');
            d.apps = d.apps.filter(function (x) { return x !== n; });
            paint();
          };
        });
      }

      var root;
      UI.drawer({
        title: isEdit ? '编辑IP策略' : '新增IP策略',
        width: 620, bodyClass: 'has-cards',
        body: '<div id="ipRoot"></div>',
        footer: '<span class="st-foot-left"><label class="wz-check"><input type="checkbox" data-ip-enable'
          + (d.enable === 1 ? ' checked' : '') + '><i></i>立即启用</label></span>'
          + '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-ip-save>保存</button>',
        onMount: function (box, close) {
          root = box.querySelector('#ipRoot');
          paint();
          box.querySelector('[data-ip-enable]').onchange = function () {
            d.enable = this.checked ? 1 : 0;
          };
          box.querySelector('[data-ip-save]').onclick = function () {
            var err = validate(d);
            if (err) return UI.toast(err, 'error');
            /* 研发：表单项校验通过后再判 isAll===1 且应用列表为空 → feedback.warning */
            if (Number(d.isAll) === 1 && !d.apps.length) return UI.toast('请至少选择一个指定应用', 'warning');
            var list = D().ip;
            d.type = Number(d.type);
            d.isAll = Number(d.isAll);
            d.enable = Number(d.enable) === 1 ? 1 : 0;
            if (d.isAll !== 1) d.apps = [];
            if (d.id) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else {
              d.id = 'ip-' + Date.now();
              list.unshift(d);
            }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    function validate(d) {
      if (!d.ip) return '请输入IP地址或IP地址段';
      if (!ipOk(d.ip)) return '请输入正确的IP地址或IP地址段';
      if (d.type !== 0 && d.type !== 1 && d.type !== '0' && d.type !== '1') return '请选择类型';
      if (d.isAll !== 0 && d.isAll !== 1 && d.isAll !== '0' && d.isAll !== '1') return '请选择应用';
      return '';
    }

    var cfg = {
      S: S, addText: '新增', opsW: 110, cols: cols,
      /* 研发 Ip/index.vue：无 sag-search，表格右上角独立 el-input（300 / 放大镜前缀 / clearable / Enter 查） */
      searchInput: { k: 'ip', ph: '请输入IP地址/地址段', w: 300 },
      /* 工具栏 3 个按钮：新增 / 删除 / 重置（重置清空搜索框，研发 tableButtons index.vue L70-76） */
      extraBtn: '<button class="el-button" data-lp-extra>重置</button>',
      extra: function (host) { S.F.ip = ''; listPage(host, cfg); },
      rows: function () { return D().ip; },
      match: function (r, F) { return !F.ip || r.ip.indexOf(F.ip) > -1; },
      remove: function (ids) {
        var list = D().ip;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: edit
    };

    window.PAGES[ROUTE] = { title: 'IP策略', render: function (host) { listPage(host, cfg); } };
  })();

  /* ==========================================================================
     2. 智能IP封禁（/strategy/network/risk_ip）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/network/risk_ip';
    var S = { F: {}, page: 1, size: 10 };
    var TYPE = { 1: '智能封禁', 2: '风险封禁', 3: 'SPA封禁' };

    var cfg = {
      S: S, addText: '设置', cols: function () {
        return [
          { t: '类型', w: 110, render: function (r) { return esc(TYPE[r.type]); } },
          {
            t: '状态', w: 96, render: function (r) {
              return r.state === 1
                ? '<span class="st is-red"><i class="dot"></i>已封禁</span>'
                : '<span class="st is-green"><i class="dot"></i>已解禁</span>';
            }
          },
          { t: 'IP地址', w: 140, render: function (r) { return '<span class="mono">' + esc(r.ip) + '</span>'; } },
          { t: 'IP归属地', w: 150, render: function (r) { return esc(r.home); } },
          { t: '封禁原因', w: 240, render: function (r) { return '<span class="ellipsis" style="display:block" title="' + esc(r.reason) + '">' + esc(r.reason) + '</span>'; } },
          { t: '封禁时间', w: 140, render: function (r) { return esc(r.bt); } },
          { t: '解封时间', w: 140, render: function (r) { return esc(r.ut); } }
        ];
      },
      /* 行操作：编辑 / 删除 / 解禁（研发 RiskIp/index.vue 的 operationMap 三项） */
      rowOps: function (r) {
        return '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
          + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>'
          + (r.state === 1 ? '<button class="el-button is-text" data-lp-op="unban">解禁</button>' : '');
      },
      op: function (kind, r, host) {
        if (kind !== 'unban') return;
        UI.confirm({
          title: '确认解禁吗？', okText: '解禁',
          onOk: function () { r.state = 2; UI.toast('解禁成功', 'success'); listPage(host, cfg); }
        });
      },
      search: [
        { k: 'block_type', ph: '封禁类型', type: 'select', opts: ['智能封禁', '风险封禁', 'SPA封禁'] },
        { k: 'ip', ph: '请输入IP地址' }
      ],
      opsW: 190,
      rows: function () { return D().risk; },
      match: function (r, F) {
        if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
        if (F.block_type && TYPE[r.type] !== F.block_type) return false;
        return true;
      },
      remove: function (ids) {
        var list = D().risk;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: function () { setDlg(); },
      extra: function () { setDlg(); }
    };

    /* 「设置」/「新增」都打开封禁条件 + 封禁策略（RiskIpSet.vue） */
    function setDlg() {
      formDrawer({
        title: '设置', cardTitle: '封禁条件',
        blank: { total: '100', stat: '触发WAF防护', mode: '临时封禁', time: '600', oversea: 0, except: '' },
        fields: function (d, frow, input, select) {
          return frow('累计防护(次)', input('total', '请输入累计防护(次)'), { required: true })
            + frow('统计类别', select('stat', ['触发WAF防护', '触发CC防护'], '请选择统计类别'), { required: true })
            + '</div></div><div class="drawer-card"><div class="drawer-card-title">封禁策略</div><div class="drawer-card-body">'
            + frow('封禁模式', select('mode', ['临时封禁', '永久封禁'], '请选择封禁模式'), { required: true })
            + frow('封禁时间(秒)', input('time', '请输入封禁时间'))
            + frow('境外访问', '<label class="wz-check"><input type="checkbox" data-f="oversea" value="1"'
              + (d.oversea === 1 ? ' checked' : '') + '><i></i>禁止境外IP访问</label>')
            + frow('例外IP清单', '<textarea class="wz-inp" data-f="except" rows="3" placeholder="请输入例外IP地址或IP子网，格式为x.x.x.x">'
              + esc(d.except || '') + '</textarea>');
        },
        validate: function (d) {
          if (!d.total || !/^\d+$/.test(d.total) || +d.total <= 0) return '请输入累计防护次数';
          if (!d.stat) return '请选择统计类别';
          if (!d.mode) return '请选择封禁模式';
          return '';
        },
        save: function () { UI.toast('设置成功', 'success'); },
        after: function () { listPage(document.getElementById('pageHost'), cfg); }
      });
    }

    window.PAGES[ROUTE] = {
      title: '智能IP封禁',
      render: function (host) {
        host.onclick = null;
        host.__lpHandler = null;
        listPage(host, cfg);
      }
    };
  })();

  /* ==========================================================================
     3. 用户认证（/strategy/identity/auth）
     事实源：Strategy/Identity/index.vue（左树认证服务 + 右表认证方式）
             IdentityServerEdit.vue（550 抽屉：基本信息 / 认证系统 / Token校验 / 用户认证）
             IdentityItemEdit.vue（500 抽屉：基本信息 + 集成参数）
             config.ts（认证系统 → 页面提供者 → 认证方式 三级联动，A_90xx 编码）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/identity/auth';
    var S = { F: {}, page: 1, size: 10, node: '' };

    /* 认证系统（config.ts getAuthSystemConfig，顺序同 getAuthSystemOptions） */
    var SYS_ORDER = ['auth-server-idp6', 'auth-server-idp7', 'auth-server-idp6-10', 'auth-server-idp6-10-ciam', 'auth-server-siam'];
    var SYS_NAME = {
      'auth-server-idp6': '竹云IAM6.9',
      'auth-server-idp7': '竹云IAM7.0',
      'auth-server-idp6-10': '竹云IAM6.10',
      'auth-server-idp6-10-ciam': '竹云CIAM6.10',
      'auth-server-siam': '竹云零信任认证中心'
    };
    /* 搜索下拉（index.vue searchOptions 只有 4 项，不含 CIAM） */
    var SYS_SEARCH = ['竹云IAM6.9', '竹云IAM6.10', '竹云IAM7.0', '竹云零信任认证中心'];

    /* 认证方式字典：data.js SEC_DATA.ways（config.ts getAuthWayMap），仅两条带集成说明 */
    var WAY_TIPS = {
      'A_9000': '对应用请求中携带的身份票据（Token）进行验证，验证通过才可继续访问，不通过将阻断当前访问请求。该方式适合Web应用的用户身份合法性验证。',
      'A_9001': '对应用请求中携带的身份票据（Token）进行验证，通过才可继续访问，不通过或未携带身份票据的请求将强制跳转到认证服务中设定的“认证页面”完成用户身份认证。该方式适合Web应用的强制身份认证检查。'
    };
    var WAYS = (window.SEC_WAYS || []).map(function (w) {
      return { id: w.code, name: w.name, tip: WAY_TIPS[w.code] };
    });
    var WAY_TIP_DEF = '该认证方式需要认证系统提供的API接口集成完成用户认证流程，认证系统是否具备API集成的能力，同时在认证系统中预先设置认证链。';
    function wayOf(id) { return WAYS.filter(function (x) { return x.id === id; })[0]; }
    function wayName(id) { var w = wayOf(id); return w ? w.name : (id || '—'); }

    var PROV_NAME = { 1: 'IDP认证页面', 2: '控制器认证页面', 3: '客户端认证页面', 4: '可信APP认证' };
    var SYS_PROVS = {
      'auth-server-idp6': [1, 2, 3], 'auth-server-idp7': [1, 2, 3], 'auth-server-idp6-10': [1, 2, 3],
      'auth-server-idp6-10-ciam': [1, 2], 'auth-server-siam': [2, 3, 4]
    };
    var DEF_PROV = {
      'auth-server-idp6': 1, 'auth-server-idp7': 1, 'auth-server-idp6-10': 1,
      'auth-server-idp6-10-ciam': 1, 'auth-server-siam': 2
    };
    var IDP610_LOCAL = ['A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007', 'A_9011', 'A_9012'];
    var INIT_WAYS = {
      'auth-server-idp6': ['A_9000', 'A_9001', 'A_9013'],
      'auth-server-idp6-10': ['A_9001', 'A_9011', 'A_9012']
    };
    var SYS_WAYS = {
      'auth-server-idp6': { 1: ['A_9000', 'A_9001'], 2: ['A_9002', 'A_9003', 'A_9013'], 3: ['A_9002', 'A_9003', 'A_9013'] },
      'auth-server-idp7': { 1: ['A_9000', 'A_9001'], 2: ['A_9002', 'A_9003', 'A_9014'], 3: ['A_9002', 'A_9003', 'A_9014'] },
      'auth-server-idp6-10': { 1: ['A_9001'], 2: IDP610_LOCAL, 3: IDP610_LOCAL },
      'auth-server-idp6-10-ciam': { 1: ['A_9001'], 2: ['A_9002', 'A_9003'] },
      'auth-server-siam': {
        2: ['A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007'],
        3: ['A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007', 'A_9008'],
        4: ['A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007', 'A_9009']
      }
    };
    /* 研发 getAuthWayOptions：换认证系统优先取 initialWayIds，换页面提供者取 providerWayIds */
    function sysWays(sys, prov, first) {
      var m = SYS_WAYS[sys] || {};
      var ids = (first && INIT_WAYS[sys]) ? INIT_WAYS[sys] : (m[prov] || []);
      return WAYS.filter(function (w) { return ids.indexOf(w.id) > -1; });
    }
    function servers() { return D().identityServers; }
    function srvOf(id) { return servers().filter(function (x) { return x.id === id; })[0] || {}; }
    function methods() { return D().identity; }

    /* ---------------------------- 服务抽屉（550） ---------------------------- */
    function svcDrawer(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        id: '', name: '', auth_system: '', api_key: '', api_secret: '', is_open_encrypt: 0, encrypt_secret: '',
        check_token_url: '', single_host: '', token_keyword: '', cookie_enable: 2,
        auth_page_provider: 1, auth_page_url: '', auth_way: []
      };
      if (!d.auth_way) d.auth_way = [];

      UI.drawer({
        title: isEdit ? '编辑认证服务' : '新增认证服务',
        width: 550, bodyClass: 'has-cards', body: '<div id="idSrv" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-id-save>确定</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#idSrv');
          function frow(label, ctl, o) {
            o = o || {};
            return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
              + '<label class="el-form-item__label">' + esc(label) + (o.tip ? UI.tipInfo(o.tip) : '') + '</label>'
              + '<div class="el-form-item__content">' + ctl
              + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
          }
          function input(k, ph, attrs) {
            return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
              + esc(d[k] == null ? '' : d[k]) + '" ' + (attrs || '') + '>';
          }
          /* 字数统计贴框内末尾（研发 el-input show-word-limit 口径） */
          function inpCount(k, ph, max, attrs) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><input class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (attrs || '') + '>'
              + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
          function select(k, opts, ph, attrs) {
            var cur = d[k] == null ? '' : String(d[k]);
            return '<select class="wz-sel" data-f="' + k + '" ' + (attrs || '') + '><option value="">' + esc(ph) + '</option>'
              + opts.map(function (o) {
                var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
                return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
              }).join('') + '</select>';
          }
          function ck(k, label, on, tip) {
            return '<label class="wz-check"><input type="checkbox" data-ck="' + k + '"' + (on ? ' checked' : '')
              + '><i></i>' + esc(label) + (tip ? UI.tipInfo(tip) : '') + '</label>';
          }

          function html() {
            var sys = d.auth_system || '';
            var provs = SYS_PROVS[sys] || [];
            var prov = +(d.auth_page_provider || DEF_PROV[sys] || 1);
            var ways = sys ? sysWays(sys, prov, isEdit) : [];
            var picked = d.auth_way || [];
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('认证服务名称',
                isEdit ? input('name', '', 'disabled') : inpCount('name', '请输入认证服务名称', 20),
                { required: !isEdit })
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">认证系统</div><div class="drawer-card-body">'
              + frow('认证系统', select('auth_system', SYS_ORDER.map(function (v) { return { v: v, t: SYS_NAME[v] }; }),
                '请选择认证服务集成的认证系统类型'), { required: true })
              + frow('身份ID', input('api_key', '请输入身份ID/AppKey'), { required: true })
              + frow('身份密钥', input('api_secret', '请输入身份密钥', 'type="password"'),
                { required: true, help: ck('is_open_encrypt', '是否开启密码加密', d.is_open_encrypt === 1) })
              + (d.is_open_encrypt === 1
                ? frow('加密密钥', input('encrypt_secret', '请输入加密密钥', 'type="password"'), { required: true })
                : '')
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">Token校验</div><div class="drawer-card-body">'
              + frow('Token校验地址', input('check_token_url', '请输入Token校验URL地址'), { required: true })
              + frow('单点域名', input('single_host', '请输入单点域名'), { required: true })
              + frow('Token关键字', input('token_keyword', '请输入Token关键字'), {
                required: true,
                help: ck('cookie_enable', '单点cookie编码', d.cookie_enable === 1,
                  '网关向认证服务发起认证请求时，携带cookie要求URL编码则需要开启此开关，默认竹云AM6.9需开启、竹云AM7.0和零信任认证无需开启')
              })
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">用户认证</div><div class="drawer-card-body">'
              + frow('页面提供者', select('auth_page_provider', provs.map(function (p) { return { v: p, t: PROV_NAME[p] }; }),
                '请选择认证页面提供者'), { required: true })
              + frow('认证页面地址', input('auth_page_url', '请输入认证页面地址,为空时不提供统一用户登录页面',
                prov === 3 ? 'disabled' : ''))
              + frow('认证方式', '<div class="id-way">'
                + (ways.length
                  ? '<div class="id-way-hint">请选择认证系统能够提供的认证方式</div><div class="id-way-grid">'
                    + ways.map(function (w) {
                      return '<label class="wz-check"><input type="checkbox" data-ckway="' + w.id + '"'
                        + (picked.indexOf(w.id) > -1 ? ' checked' : '') + '><i></i>' + esc(w.name) + '</label>';
                    }).join('') + '</div>'
                  : '<div class="id-way-empty">请先选择认证系统与页面提供者</div>')
                + '</div>', { required: true })
              + '</div></div>';
          }

          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              function upd() {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              }
              el.oninput = upd;
              el.onchange = upd;
              if (el.tagName === 'SELECT' && k === 'auth_system') {
                el.onchange = function () {
                  upd();
                  d.auth_page_provider = DEF_PROV[d.auth_system] || 1;
                  d.auth_way = [];
                  paint();
                };
              }
              if (el.tagName === 'SELECT' && k === 'auth_page_provider') {
                el.onchange = function () { upd(); d.auth_way = []; paint(); };
              }
            });
            root.querySelectorAll('[data-ck]').forEach(function (cb) {
              cb.onchange = function () {
                var k = cb.getAttribute('data-ck');
                if (k === 'cookie_enable') d.cookie_enable = cb.checked ? 1 : 2;
                else d[k] = cb.checked ? 1 : 0;
                paint();
              };
            });
            root.querySelectorAll('[data-ckway]').forEach(function (cb) {
              cb.onchange = function () {
                var id = cb.getAttribute('data-ckway');
                var max = (+d.auth_page_provider === 1) ? 1 : 8;
                d.auth_way = d.auth_way || [];
                if (cb.checked) {
                  if (d.auth_way.length >= max) {
                    cb.checked = false;
                    return UI.toast('认证方式最多选择 ' + max + ' 项', 'warning');
                  }
                  if (d.auth_way.indexOf(id) < 0) d.auth_way.push(id);
                } else {
                  d.auth_way = d.auth_way.filter(function (x) { return x !== id; });
                }
              };
            });
          }
          function paint() { root.innerHTML = html(); bind(); }
          paint();

          box.querySelector('[data-id-save]').onclick = function () {
            if (!d.name) return UI.toast('请输入认证服务名称', 'error');
            if (!d.auth_system) return UI.toast('请选择认证系统', 'error');
            if (!d.api_key) return UI.toast('请输入身份ID/AppKey', 'error');
            if (!d.api_secret) return UI.toast('请输入身份密钥', 'error');
            if (d.is_open_encrypt === 1 && !d.encrypt_secret) return UI.toast('请输入加密密钥', 'error');
            if (!d.check_token_url) return UI.toast('请输入Token校验URL地址', 'error');
            if (!d.single_host) return UI.toast('请输入单点域名', 'error');
            if (!d.token_keyword) return UI.toast('请输入Token关键字', 'error');
            if (!d.auth_way.length) return UI.toast('请选择认证方式', 'error');
            d.auth_page_provider = +d.auth_page_provider;
            var list = servers();
            if (isEdit) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else {
              d.id = 'isrv-' + Date.now();
              list.push(d);
              S.node = d.id;
            }
            UI.toast('保存成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ---------------------------- 认证方式抽屉（500） ---------------------------- */
    function wayDrawer(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        id: '', auth_srv_id: S.node || '', auth_way_code: '', name: '', app_id: '', app_secret: '', auth_page_url: ''
      };

      UI.drawer({
        title: isEdit ? '编辑认证方式' : '新增认证方式',
        width: 500, bodyClass: 'has-cards', body: '<div id="idWay" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-id-save>确定</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#idWay');
          function frow(label, ctl, o) {
            o = o || {};
            return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
              + '<label class="el-form-item__label">' + esc(label) + '</label>'
              + '<div class="el-form-item__content">' + ctl
              + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
          }
          function input(k, ph, attrs) {
            return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
              + esc(d[k] == null ? '' : d[k]) + '" ' + (attrs || '') + '>';
          }
          function inpCount(k, ph, max, attrs) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><input class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (attrs || '') + '>'
              + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
          function select(k, opts, ph) {
            var cur = d[k] == null ? '' : String(d[k]);
            return '<select class="wz-sel" data-f="' + k + '"><option value="">' + esc(ph) + '</option>'
              + opts.map(function (o) {
                var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
                return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
              }).join('') + '</select>';
          }

          function html() {
            var srv = srvOf(d.auth_srv_id);
            var codes = srv.auth_way || [];
            var opts = WAYS.filter(function (w) { return codes.indexOf(w.id) > -1; });
            var w = wayOf(d.auth_way_code);
            var tip = (w && w.tip) ? w.tip : WAY_TIP_DEF;
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('认证服务', select('auth_srv_id',
                servers().map(function (x) { return { v: x.id, t: x.name }; }), '请选择认证服务'), { required: true })
              + frow('认证方式', select('auth_way_code',
                opts.map(function (x) { return { v: x.id, t: x.name }; }),
                opts.length ? '请选择认证方式' : '请先选择已配置认证方式的认证服务'), { required: true })
              + frow('显示名称',
                isEdit ? input('name', '', 'disabled') : inpCount('name', '请输入显示名称', 20),
                { required: !isEdit })
              + '<div class="sag-resource-tip is-warning" style="margin:2px 0 0">'
              + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content"><b>提示</b><div>' + esc(tip) + '</div></div></div>'
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">集成参数</div><div class="drawer-card-body">'
              + frow('应用ID', input('app_id', '请输入应用ID', 'maxlength="200"'))
              + frow('应用密钥', input('app_secret', '请输入应用密钥', 'maxlength="200" type="password"'))
              + '</div></div>';
          }

          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              function upd() {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              }
              el.oninput = upd;
              el.onchange = upd;
              if (el.tagName === 'SELECT' && k === 'auth_srv_id') {
                el.onchange = function () {
                  upd();
                  d.auth_way_code = '';
                  var srv = srvOf(d.auth_srv_id);
                  d.auth_page_url = srv.auth_page_url || d.auth_page_url || '';
                  paint();
                };
              }
              if (el.tagName === 'SELECT' && k === 'auth_way_code') {
                el.onchange = function () { upd(); paint(); };
              }
            });
          }
          function paint() { root.innerHTML = html(); bind(); }
          paint();

          box.querySelector('[data-id-save]').onclick = function () {
            if (!d.auth_srv_id) return UI.toast('请选择认证服务', 'error');
            if (!d.auth_way_code) return UI.toast('请选择认证方式', 'error');
            if (!d.name) return UI.toast('请输入显示名称', 'error');
            var list = methods();
            d.auth_page_url = d.auth_page_url || srvOf(d.auth_srv_id).auth_page_url || '';
            if (isEdit) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else {
              d.id = 'id-' + Date.now();
              list.unshift(d);
            }
            UI.toast('保存成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    var cfg = {
      S: S, addText: '新增',
      cols: function () {
        return [
          { t: '认证方式', w: 170, render: function (r) { return esc(wayName(r.auth_way_code)); } },
          { t: '显示名称', w: 200, render: function (r) { return esc(r.name); } },
          { t: '认证服务', w: 180, render: function (r) { return esc(srvOf(r.auth_srv_id).name || '—'); } },
          { t: '认证系统', w: 150, render: function (r) { return esc(SYS_NAME[srvOf(r.auth_srv_id).auth_system] || '—'); } },
          {
            t: 'Web认证URL', w: 260, render: function (r) {
              var u = r.auth_page_url || srvOf(r.auth_srv_id).auth_page_url || '';
              return '<span class="ellipsis mono" style="display:block" title="' + esc(u) + '">' + esc(u) + '</span>';
            }
          },
          { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('identity', r.name)); } }
        ];
      },
      /* 搜索：认证系统（label 下拉）+ 显示名称（index.vue searchOptions 两项） */
      search: [
        { k: 'auth_system', ph: '请选择认证系统', type: 'select', opts: SYS_SEARCH },
        { k: 'name', ph: '请输入显示名称' }
      ],
      /* 左树：根节点「认证服务」+ 各服务（研发 BusinessI18nTree，树头带新增/编辑/删除） */
      get tree() {
        var nodes = [{ k: '', t: '认证服务', count: methods().length }];
        servers().forEach(function (x) {
          nodes.push({
            k: x.id, t: x.name, count: methods().filter(function (m) { return m.auth_srv_id === x.id; }).length
          });
        });
        return {
          title: '认证服务',
          head: '<span class="tree-acts">'
            + '<span class="tree-ico" data-lp-tree-act="add" title="新增认证服务">' + sagIcon('plus', 15) + '</span>'
            + '<span class="tree-ico' + (S.node ? '' : ' is-off') + '" data-lp-tree-act="edit" title="编辑认证服务">' + sagIcon('edit', 15) + '</span>'
            + '<span class="tree-ico' + (S.node ? '' : ' is-off') + '" data-lp-tree-act="del" title="删除认证服务">' + sagIcon('del', 15) + '</span>'
            + '</span>',
          nodes: nodes
        };
      },
      treeAct: function (kind, host) {
        var cur = S.node ? srvOf(S.node) : null;
        if (kind === 'add') return svcDrawer(null, host);
        if (!cur || !cur.id) return UI.toast('请先选择认证服务', 'warning');
        if (kind === 'edit') return svcDrawer(cur, host);
        UI.confirm({
          title: '确认删除?', text: '确认删除认证服务「' + esc(cur.name) + '」?', okText: '删除', tone: 'danger',
          onOk: function () {
            var list = servers();
            var i = list.findIndex(function (x) { return x.id === cur.id; });
            if (i > -1) list.splice(i, 1);
            S.node = '';
            UI.toast('删除成功', 'success');
            listPage(host, cfg);
          }
        });
      },
      rows: function () { return methods(); },
      match: function (r, F) {
        if (S.node && r.auth_srv_id !== S.node) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.auth_system && SYS_NAME[srvOf(r.auth_srv_id).auth_system] !== F.auth_system) return false;
        return true;
      },
      remove: function (ids) {
        var list = methods();
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: function (row, host) { wayDrawer(row, host); }
    };

    window.PAGES[ROUTE] = { title: '用户认证', render: function (host) { listPage(host, cfg); } };
  })();

  /* ==========================================================================
     4. 智能体认证（/strategy/identity/agent）
     事实源：Strategy/Identity/Agent/index.vue + AgentAuthEdit.vue
       列（研发 columns）：认证服务 / 服务地址 / 注册API-Key / 身份ID / 身份密钥
         · 身份密钥列是「eye 切换 + 密文 ******」，空值显示 --（研发 #api_secret 插槽）
       抽屉（AgentAuthEdit.vue）：width 700，三卡
         基本信息：认证服务 / 服务类型(禁用) / 注册API-Key
         认证系统：服务地址 / 身份ID / 身份密钥(show-password)
         缓存策略：JWKS公钥(分钟) / 鉴权策略(分钟)
       文案：strategy.json › agent_auth / identity / common
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/identity/agent';
    var S = { F: {}, page: 1, size: 10 };
    var HOST = null;
    /* 研发 row.secretVisible：只在当前渲染内有效，重绘即回掩码 */
    var seen = {};

    /* 注册API-Key 下拉：研发取 fetchGetAgentAuthApiKeys，label = name || access_key_id */
    var KEY_OPTS = [{ v: 'mcp-gateway', t: 'mcp-gateway' }, { v: 'ta-agent', t: 'ta-agent' }];

    var cfg = {
      S: S, addText: '新增认证服务',
      colset: true,
      cols: function () {
        return [
          { t: '认证服务', w: 180, render: function (r) { return esc(r.name); } },
          { t: '服务地址', w: 240, render: function (r) { return '<span class="mono ellipsis" style="display:block" title="' + esc(r.url) + '">' + esc(r.url) + '</span>'; } },
          { t: '注册API-Key', w: 150, render: function (r) { return esc(r.keyName); } },
          { t: '身份ID', w: 160, render: function (r) { return '<span class="mono">' + esc(r.keyId) + '</span>'; } },
          { t: '身份密钥', w: 190, render: function (r) {
            if (!r.secret) return '<span class="st-ref is-none">--</span>';
            var on = !!seen[r.id];
            return '<span class="sec-secret">'
              + '<i class="sec-eye" data-ag-eye="' + esc(r.id) + '" title="显示或隐藏身份密钥">'
              + sagIcon(on ? 'hide-password' : 'eye', 14) + '</i>'
              + '<span class="mono">' + esc(on ? r.secret : '******') + '</span></span>';
          } },
          { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('agent', r.name)); } }
        ];
      },
      search: [{ k: 'name', ph: '认证服务' }],
      rows: function () { return D().agent; },
      match: function (r, F) { return !F.name || r.name.indexOf(F.name) > -1; },
      remove: function (ids) {
        var list = D().agent;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: function (row, host) {
        formDrawer({
          row: row, title: row ? '编辑认证服务' : '新增认证服务', width: 700,
          blank: {
            name: '', url: '', keyName: '', keyId: '', secret: '',
            jwks_public_key_minutes: 60, auth_policy_minutes: 10
          },
          fields: function (d, frow, input, select) {
            var nameV = d.name == null ? '' : String(d.name);
            var nameCtl = '<span class="wz-inp-count"><input class="wz-inp" data-f="name" maxlength="50"'
              + ' placeholder="请输入认证服务名称" value="' + esc(nameV) + '">'
              + '<i class="wz-count">' + nameV.length + '/50</i></span>';
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('认证服务', nameCtl, { required: true })
              + frow('服务类型', '<select class="wz-sel" disabled><option>智能体认证服务</option></select>')
              + frow('注册API-Key', select('keyName', KEY_OPTS, '请选择AIAM系统端点注册的授权API-Key'), { required: true })
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">认证系统</div><div class="drawer-card-body">'
              + frow('服务地址', input('url', 'https://aiam.company.com:2443'), { required: true })
              + frow('身份ID', input('keyId', '请输入身份ID/AppKey'))
              + frow('身份密钥', '<span class="wz-pwd"><input class="wz-inp" type="password" data-f="secret"'
                + ' placeholder="请输入身份密钥" value="' + esc(d.secret == null ? '' : d.secret) + '">'
                + '<i class="wz-pwd-eye" data-ag-pwd title="显示或隐藏身份密钥">' + sagIcon('eye', 14) + '</i></span>')
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">缓存策略</div><div class="drawer-card-body">'
              + frow('JWKS公钥', '<div class="el-input-group is-append"><input class="wz-inp" data-f="jwks_public_key_minutes"'
                + ' value="' + esc(d.jwks_public_key_minutes == null ? 60 : d.jwks_public_key_minutes) + '">'
                + '<span class="el-input-group__append">分钟</span></div>', { required: true })
              + frow('鉴权策略', '<div class="el-input-group is-append"><input class="wz-inp" data-f="auth_policy_minutes"'
                + ' value="' + esc(d.auth_policy_minutes == null ? 10 : d.auth_policy_minutes) + '">'
                + '<span class="el-input-group__append">分钟</span></div>', { required: true })
              + '</div></div>';
          },
          mount: function (root, d) {
            /* 研发 el-input show-password：点眼睛切明文，图标 eye / hide-password 互换 */
            var eye = root.querySelector('[data-ag-pwd]');
            if (eye) eye.onclick = function () {
              var inp = root.querySelector('[data-f="secret"]');
              var show = inp.type === 'password';
              inp.type = show ? 'text' : 'password';
              eye.innerHTML = sagIcon(show ? 'hide-password' : 'eye', 14);
            };
          },
          validate: function (d) {
            if (!d.name) return '请输入认证服务名称';
            if (!d.keyName) return '请选择AIAM系统端点注册的授权API-Key';
            if (!d.url) return '请输入访问地址';
            var isPosInt = function (v) { return /^\d+$/.test(String(v)) && Number(v) > 0; };
            if (!isPosInt(d.jwks_public_key_minutes)) return '请输入正整数';
            if (!isPosInt(d.auth_policy_minutes)) return '请输入正整数';
            return '';
          },
          save: function (d) {
            var list = D().agent;
            d.jwks_public_key_minutes = Number(d.jwks_public_key_minutes);
            d.auth_policy_minutes = Number(d.auth_policy_minutes);
            if (d.id) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else { d.id = 'ag-' + Date.now(); list.unshift(d); }
          },
          after: function () { listPage(host, cfg); }
        });
      }
    };

    /* 列表里的 eye 切换：列内按钮不属于行操作，单独委托，只重绘列表 */
    document.addEventListener('click', function (e) {
      var eye = e.target.closest ? e.target.closest('[data-ag-eye]') : null;
      if (!eye) return;
      var id = eye.getAttribute('data-ag-eye');
      if (seen[id]) delete seen[id]; else seen[id] = 1;
      if (HOST) listPage(HOST, cfg);
    });

    window.PAGES[ROUTE] = {
      title: '智能体认证',
      render: function (host) { HOST = host; seen = {}; listPage(host, cfg); }
    };
  })();

  /* ==========================================================================
     5. 页面安全（/strategy/data/watermark）
     事实源：Strategy/Data/Watermark/index.vue + WaterConfig.vue + WaterPreview.ts
     结构与研发一致：左树（BusinessI18nTree，树头只有 plus，节点 hover 才出 del）
                    + 右区 WaterConfig 表单（页面水印 / 水印样式 / 页面防泄漏 三张卡）
                    + 预览（浅色效果 / 深色效果 两块 262px 画布水印）
     研发这一页没有列表、没有搜索、没有抽屉；原「列表 + 抽屉」的做法与研发不符。
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/data/watermark';
    var HOST = null;
    var S = { id: null, fresh: true, work: null, dis: false };

    function D() { return window.SEC_DATA; }
    function list() { return D().wm; }

    /* 勾选分组：顺序、label 全部照 WaterConfig.vue 的 el-form-item（文案取 strategy.json data_watermark.*） */
    var TAGS = [
      ['用户属性', [['is_user_id', '用户ID'], ['is_user_name', '用户名称'], ['is_user_org', '部门'],
        ['is_user_mobile', '手机号后四位'], ['is_mail', '邮箱账号']]],
      ['终端属性', [['is_agent_host', '主机名'], ['is_agent_mac', 'MAC地址'], ['is_ad', '域信息'],
        ['is_agent_device_id', '终端指纹'], ['is_computer_name', '本机系统账号'],
        ['is_agent_group', '终端组'], ['is_agent_id', '终端标识']]],
      ['环境属性', [['is_date', '当前日期'], ['is_time', '当前时间'], ['is_user_ip', '当前IP']]]
    ];
    var FLAGS = [
      ['权限策略', [['is_print', '禁止打印'], ['is_download', '禁止下载'], ['is_right', '禁止右键'],
        ['is_debug', '禁止开发调试'], ['is_copy', '禁止复制'], ['is_paste', '禁止粘贴']]],
      ['窗口策略', [['is_page_drag_drop', '禁止页面拖放'], ['is_page_scrolling', '禁止页面滚动'],
        ['is_page_zooming', '禁止页面缩放']]],
      ['资源策略', [['is_link_jump', '禁止链接跳转'], ['is_audio_playback', '禁止音频播放'],
        ['is_video_playback', '禁止视频播放'], ['is_camera', '禁止访问摄像头和麦克风'],
        ['is_location', '禁止获取地址位置信息']]]
    ];

    /* WaterConfig.vue 的 defaultConfig：勾选项一律 1（:false-label），名称预置「自定义水印」 */
    function blank() {
      var fs = {};
      FLAGS.forEach(function (g) { g[1].forEach(function (f) { fs[f[0]] = 1; }); });
      return {
        name: '自定义水印', is_user_id: 1, is_user_ip: 1, is_time: 1,
        alpha: 30, angle: 30, content: '', font_color: '#e2e2e2',
        font_size: 14, row_interval: 5, width_interval: 5, id: null,
        detail_conf: {
          is_user_name: 1, is_user_org: 1, is_mail: 1, is_date: 1, is_user_mobile: 1,
          is_agent_host: 1, is_agent_mac: 1, is_agent_id: 1, is_agent_device_id: 1,
          is_agent_group: 1, is_ad: 1, is_computer_name: 1,
          functional_strategy: fs
        }
      };
    }

    function cur() { return S.work; }

    function pick(id) {
      var it = list().filter(function (x) { return x.id === id; })[0];
      if (!it) { S.id = null; S.fresh = true; S.work = blank(); return; }
      S.id = it.id;
      S.fresh = false;
      S.work = JSON.parse(JSON.stringify(it));
    }

    /* 属性取值：三个开关在根上，其余在 detail_conf，防泄漏在 detail_conf.functional_strategy */
    function get(d, k) {
      if (k === 'is_user_id' || k === 'is_time' || k === 'is_user_ip') return d[k];
      var dc = d.detail_conf || {};
      if (k in dc) return dc[k];
      return (dc.functional_strategy || {})[k];
    }
    function set(d, k, v) {
      if (k === 'is_user_id' || k === 'is_time' || k === 'is_user_ip') { d[k] = v; return; }
      d.detail_conf = d.detail_conf || {};
      if (k in d.detail_conf) { d.detail_conf[k] = v; return; }
      d.detail_conf.functional_strategy = d.detail_conf.functional_strategy || {};
      d.detail_conf.functional_strategy[k] = v;
    }

    /* ---------------------------- 左树 ---------------------------- */
    function treeHtml() {
      var h = '<div class="sag-tree-panel wm-tree"><div class="sag-tree-head">'
        + '<span class="title">页面安全策略</span>'
        + '<span class="tree-acts"><span class="tree-ico" data-wm-add title="新增">' + sagIcon('plus', 16) + '</span></span>'
        + '</div><div class="sag-tree-body">';
      list().forEach(function (it) {
        h += '<div class="sag-tree-node wm-node' + (S.id === it.id ? ' is-current' : '') + '" data-wm-id="' + esc(it.id) + '">'
          + '<span class="node-label">' + esc(it.name) + '</span>'
          + '<span class="node-del" data-wm-del="' + esc(it.id) + '" title="删除">' + sagIcon('del', 14) + '</span></div>';
      });
      return h + '</div></div>';
    }

    /* ---------------------------- 表单元件 ---------------------------- */
    function fitem(label, content) {
      return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
        + '<div class="el-form-item__content">' + content + '</div></div>';
    }
    function inp(k, ph, val, opt) {
      opt = opt || {};
      return '<div class="el-input' + (opt.dis ? ' is-disabled' : '') + '"' + (opt.w ? ' style="width:' + opt.w + '"' : '') + '>'
        + '<span class="el-input__wrapper"><input class="el-input__inner" data-wm-f="' + k + '" type="text"'
        + ' value="' + esc(val == null ? '' : val) + '" placeholder="' + esc(ph || '') + '"'
        + (opt.max ? ' maxlength="' + opt.max + '"' : '') + (opt.dis ? ' disabled' : '') + '></span></div>';
    }
    /* bordered = 页面水印里的属性标签（el-checkbox border，勾选后右下角出三角勾）；
       防泄漏三组是普通 el-checkbox，不带边框 */
    function chk(k, label, bordered) {
      var on = Number(get(cur(), k)) === 2;
      var box = bordered ? '' : '<span class="wm-box">'
        + (on ? '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="#fff" stroke-width="2.2"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>' : '')
        + '</span>';
      return '<span class="wm-chk' + (bordered ? ' is-bordered' : '') + (on ? ' is-checked' : '') + '" data-wm-chk="' + k + '">'
        + box + '<span class="wm-chk__text">' + esc(label) + '</span></span>';
    }

    /* ---------------------------- 表单 ---------------------------- */
    function formHtml(d) {
      var dis = !d.name;   /* WaterConfig：disabled = !name */

      var h = '<div class="wm-config"><div class="el-form wm-form">';
      /* 策略名称：编辑态 disabled；新增态 maxlength 20 + 字数 */
      h += '<div class="el-form-item"><label class="el-form-item__label">策略名称</label>'
        + '<div class="el-form-item__content wm-name-row">'
        + '<div class="el-input' + (S.fresh ? '' : ' is-disabled') + '" style="max-width:360px">'
        + '<span class="el-input__wrapper"><input class="el-input__inner" data-wm-f="name" type="text"'
        + ' value="' + esc(d.name) + '" placeholder="请输入策略名称"'
        + (S.fresh ? ' maxlength="20"' : ' disabled') + '></span></div>'
        + (S.fresh ? '<span class="input-count" data-wm-count>' + String(d.name || '').length + '/20</span>' : '')
        + '</div></div>';

      /* 卡 1：页面水印 */
      h += '<div class="drawer-card"><div class="drawer-card-title">页面水印'
        + '<span class="title-tip">(精选不超过四个标签效果更佳)</span></div><div class="drawer-card-body">';
      TAGS.forEach(function (g) {
        h += fitem(g[0], '<div class="wm-chk-row">' + g[1].map(function (x) { return chk(x[0], x[1], true); }).join('') + '</div>');
      });
      h += fitem('自定义信息', inp('content', '请输入自定义信息', d.content,
        { dis: dis || !S.fresh, max: 20, w: '360px' }));
      h += '</div></div>';

      h += '<div class="el-divider"></div>';

      /* 卡 2：水印样式 */
      h += '<div class="drawer-card"><div class="drawer-card-title">水印样式</div><div class="drawer-card-body">';
      h += fitem('字号', '<div class="wm-inline">' + inp('font_size', '请输入12-72之间字号', d.font_size, { dis: dis, w: '70%', max: 4 })
        + '<span class="wm-unit">px</span></div>');
      h += fitem('颜色', '<div class="wm-inline">'
        + '<span class="wm-color" data-wm-color title="选择颜色"><i style="background:' + esc(d.font_color) + '"></i></span>'
        + '<input type="color" class="wm-color-inp" data-wm-colorinp value="' + esc(d.font_color) + '">'
        + inp('font_color', '#E0E0E0', d.font_color, { dis: dis, w: 'calc(70% - 42px)', max: 7 })
        + '</div>');
      h += fitem('透明度', '<div class="wm-inline">'
        + '<input type="range" class="wm-range" min="0" max="100" step="1" value="' + Number(d.alpha)
        + '" data-wm-range="alpha"' + (dis ? ' disabled' : '') + '>'
        + inp('alpha', '', d.alpha, { dis: dis, w: '128px' }) + '<span class="wm-unit">%</span></div>');
      h += fitem('旋转角度', '<div class="wm-inline">' + inp('angle', '请输入0-90之间数值', d.angle, { dis: dis, w: '70%', max: 4 })
        + '<span class="wm-unit">度</span></div>');
      h += fitem('字列间距', '<div class="wm-inline">' + inp('width_interval', '请输入1-20之间,以0.5递增数值', d.width_interval, { dis: dis, w: '70%', max: 4 })
        + '<span class="wm-unit">px</span></div>');
      h += fitem('段落行间距', '<div class="wm-inline">' + inp('row_interval', '请输入1-20之间,以0.5递增数值', d.row_interval, { dis: dis, w: '70%', max: 4 })
        + '<span class="wm-unit">px</span></div>');
      h += '</div></div>';

      h += '<div class="el-divider"></div>';

      /* 卡 3：页面防泄漏 */
      h += '<div class="drawer-card"><div class="drawer-card-title">页面防泄漏</div><div class="drawer-card-body">';
      FLAGS.forEach(function (g) {
        h += fitem(g[0], '<div class="wm-chk-row is-plain">' + g[1].map(function (x) { return chk(x[0], x[1], false); }).join('') + '</div>');
      });
      h += '</div></div>';

      h += '<div class="wm-actions"><button class="el-button" data-wm-cancel>取消</button>'
        + '<button class="el-button el-button--primary" data-wm-save>保存</button></div>';
      return h + '</div></div>';
    }

    /* ---------------------------- 预览 ---------------------------- */
    function previewHtml() {
      return '<div class="wm-preview"><div class="wm-preview-scroll">'
        + '<h4>预览效果</h4>'
        + '<p class="water-mark-label">浅色效果</p>'
        + '<div class="water-mark" id="waterMarkLight"></div>'
        + '<p class="water-mark-label">深色效果</p>'
        + '<div class="water-mark deep-water-mark" id="waterMarkDark"></div>'
        + '</div></div>';
    }

    var MC = document.createElement('canvas').getContext('2d');
    function mw(text, font) { MC.font = font; return MC.measureText(text).width; }

    /* WaterPreview.ts wrapText：有 ☆ 时按 ☆ 切词，否则逐字切，按画布 85% 宽折行 */
    function wrapText(text, font, maxW) {
      if (!text) return [];
      var sep = text.indexOf('☆') > -1;
      var words = sep ? text.split('☆') : text.split('');
      var lines = [], line = words[0];
      for (var i = 1; i < words.length; i++) {
        var test = sep ? line + '☆' + words[i] : line + words[i];
        if (mw(test, font) <= maxW) line = test;
        else { lines.push(line); line = words[i]; }
      }
      lines.push(line);
      return lines;
    }
    function chunk(str, n) {
      var out = [];
      for (var i = 0; i < str.length; i += n) out.push(str.slice(i, i + n));
      return out;
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    /* index.vue handleRenderWarter 的 dataMap：按此顺序拼 ☆ 分隔的第一行 */
    function dynLine(d) {
      var dc = d.detail_conf || {};
      var now = new Date();
      var map = {
        user: d.is_user_id === 2 ? 'user' : '',
        userName: dc.is_user_name === 2 ? 'name' : '',
        department: dc.is_user_org === 2 ? 'department' : '',
        mobile: dc.is_user_mobile === 2 ? 'mobile' : '',
        host: dc.is_agent_host === 2 ? 'host' : '',
        mac: dc.is_agent_mac === 2 ? 'mac' : '',
        ad: dc.is_ad === 2 ? 'ad' : '',
        deviceId: dc.is_agent_device_id === 2 ? 'agentDeviceId' : '',
        computer: dc.is_computer_name === 2 ? 'computerName' : '',
        agentId: dc.is_agent_id === 2 ? 'agentId' : '',
        group: dc.is_agent_group === 2 ? 'agentGroup' : '',
        date: dc.is_date === 2 ? now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) : '',
        ip: d.is_user_ip === 2 ? '127.0.0.1' : '',
        time: d.is_time === 2 ? pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds()) : '',
        mail: dc.is_mail === 2 ? 'mail' : ''
      };
      return Object.keys(map).map(function (k) { return map[k]; }).filter(Boolean).join('☆');
    }

    function tile(d) {
      var W = 280, H = 180, fs = Number(d.font_size) || 14;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      var font = fs + 'px Arial';
      ctx.font = font;
      ctx.fillStyle = d.font_color || '#e2e2e2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var arr = [];
      var dyn = dynLine(d);
      if (dyn) arr.push(dyn);
      arr = arr.concat(chunk(String(d.content || ''), 18));
      if (!arr.length) arr = [''];

      var all = wrapText(arr[0], font, W * 0.85).concat(arr.slice(1));
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-Math.PI / 180 * (Number(d.angle) || 0));

      var gap = (Number(d.row_interval) || 0) * 0.7;
      var total = all.length * fs + (all.length - 1) * gap;
      var y0 = -total / 2 + fs / 2;
      var wi = Number(d.width_interval) || 0;
      all.forEach(function (line, i) {
        var y = y0 + i * (fs + gap);
        if (wi > 0) {
          var x = -(mw(line, font) + (line.length - 1) * wi) / 2;
          Array.prototype.forEach.call(line, function (ch) {
            ctx.fillText(ch, x, y);
            x += ctx.measureText(ch).width + wi;
          });
        } else {
          ctx.fillText(line, 0, y);
        }
      });

      var div = document.createElement('div');
      div.className = 'wm-tile';
      div.style.backgroundImage = 'url(' + cv.toDataURL('image/png') + ')';
      div.style.backgroundSize = W + 'px ' + H + 'px';
      div.style.opacity = String((Number(d.alpha) || 0) / 100);
      return div;
    }

    function draw() {
      if (!HOST) return;
      var d = cur();
      ['waterMarkLight', 'waterMarkDark'].forEach(function (id) {
        var box = HOST.querySelector('#' + id);
        if (!box) return;
        box.querySelectorAll('.wm-tile').forEach(function (el) { el.remove(); });
        box.appendChild(tile(d));
      });
    }

    /* ---------------------------- 校验（index.vue checkData） ---------------------------- */
    function check(d) {
      if (!d.name) return '请输入策略名称';
      var fs = Number(d.font_size);
      if (isNaN(fs) || fs < 12 || fs > 72 || fs % 1 !== 0) return '请输入字号12~72之间的整数';
      var ag = Number(d.angle);
      if (isNaN(ag) || ag < 0 || ag > 90) return '请输入0~90之间角度';
      var wi = Number(d.width_interval);
      if (isNaN(wi) || wi < 1 || wi > 20 || (wi * 2) % 1 !== 0) return '请输入字间距值为1-20之间，以0.5递增的数值';
      var ri = Number(d.row_interval);
      if (isNaN(ri) || ri < 1 || ri > 20 || (ri * 2) % 1 !== 0) return '请输入行间距值为1-20之间，以0.5递增的数值';
      return '';
    }

    function save() {
      var d = cur();
      var msg = check(d);
      if (msg) { UI.toast(msg, 'error'); return; }
      var rec = JSON.parse(JSON.stringify(d));
      ['font_size', 'angle', 'width_interval', 'row_interval', 'alpha'].forEach(function (k) {
        rec[k] = Number(rec[k]);
      });
      var arr = list();
      if (S.fresh) {
        rec.id = 'wm-' + Date.now();
        arr.push(rec);
        S.id = rec.id;
        S.fresh = false;
      } else {
        var i = arr.findIndex(function (x) { return x.id === S.id; });
        if (i > -1) arr[i] = rec;
      }
      S.work = JSON.parse(JSON.stringify(rec));
      UI.toast('操作成功', 'success');
      paint();
    }

    /* ---------------------------- 渲染与事件 ---------------------------- */
    function paint() {
      if (!HOST) return;
      HOST.innerHTML = '<div class="wm-page"><div class="wm-layout">'
        + treeHtml() + '<div class="wm-main">' + formHtml(cur()) + previewHtml() + '</div></div></div>';
      bind();
      draw();
      S.dis = !cur().name;
    }

    function bind() {
      HOST.querySelectorAll('[data-wm-id]').forEach(function (n) {
        n.onclick = function () {
          pick(n.getAttribute('data-wm-id'));
          paint();
        };
      });
      HOST.querySelectorAll('[data-wm-del]').forEach(function (n) {
        n.onclick = function (e) {
          e.stopPropagation();
          var id = n.getAttribute('data-wm-del');
          var it = list().filter(function (x) { return x.id === id; })[0];
          if (!it) return;
          UI.confirm({
            title: '提示', text: '确认删除' + it.name + '?', tone: 'warn',
            onOk: function () {
              var arr = list();
              var i = arr.findIndex(function (x) { return x.id === id; });
              if (i > -1) arr.splice(i, 1);
              UI.toast('删除成功！', 'success');
              pick((arr[0] || {}).id || null);
              paint();
            }
          });
        };
      });
      var add = HOST.querySelector('[data-wm-add]');
      if (add) add.onclick = function () { pick(null); paint(); };

      HOST.querySelectorAll('[data-wm-f]').forEach(function (el) {
        el.oninput = function () {
          var k = el.getAttribute('data-wm-f');
          cur()[k] = el.value;
          if (k === 'name') {
            var c = HOST.querySelector('[data-wm-count]');
            if (c) c.textContent = el.value.length + '/20';
            if ((!el.value) !== S.dis) { paint(); return; }
          }
          if (k === 'alpha') {
            var r = HOST.querySelector('[data-wm-range]');
            if (r) r.value = el.value;
          }
          draw();
        };
      });

      HOST.querySelectorAll('[data-wm-chk]').forEach(function (el) {
        el.onclick = function () {
          if (!cur().name) return;   /* disabled = !name */
          var k = el.getAttribute('data-wm-chk');
          set(cur(), k, Number(get(cur(), k)) === 2 ? 1 : 2);
          paint();
        };
      });

      var r = HOST.querySelector('[data-wm-range]');
      if (r) r.oninput = function () {
        cur().alpha = Number(r.value);
        var t = HOST.querySelector('[data-wm-f="alpha"]');
        if (t) t.value = r.value;
        draw();
      };

      var sw = HOST.querySelector('[data-wm-color]');
      var ci = HOST.querySelector('[data-wm-colorinp]');
      if (sw && ci) {
        sw.onclick = function () { ci.click(); };
        ci.oninput = function () {
          cur().font_color = ci.value;
          var t = HOST.querySelector('[data-wm-f="font_color"]');
          if (t) t.value = ci.value;
          sw.querySelector('i').style.background = ci.value;
          draw();
        };
      }

      var sv = HOST.querySelector('[data-wm-save]');
      if (sv) sv.onclick = save;

      var ca = HOST.querySelector('[data-wm-cancel]');
      if (ca) ca.onclick = function () {
        UI.confirm({
          title: '提示', text: '确认取消？', tone: 'warn',
          onOk: function () {
            pick(S.fresh ? ((list()[0] || {}).id || null) : S.id);
            paint();
          }
        });
      };
    }

    window.PAGES[ROUTE] = {
      title: '页面安全',
      render: function (host) {
        HOST = host;
        HOST.onclick = null;   /* 自定义渲染页：清掉上一页的行委托 */
        pick(S.id && list().some(function (x) { return x.id === S.id; }) ? S.id : ((list()[0] || {}).id || null));
        paint();
      }
    };
  })();

  /* ==========================================================================
     6. 数据脱敏（/strategy/data/masking）

     事实源：Strategy/Data/Masking/
       index.vue      左树（BusinessI18nTree：脱敏策略 / 脱敏规则 + 数据分类子节点 / 脱敏算法库）
                      + 三类列表（tableColumnMap.strategy|rule|mask）+ 树头新增/删除分类
       StrategyEdit   脱敏策略抽屉：基本信息（策略名称/策略描述）+ 脱敏规则（多选+添加+子表）
                      + 识别规则（多选+添加+子表）；两表都空报 at_least_one_rule
       RuleEdit       脱敏规则抽屉：基本信息 5 项 + 规则定义三页签（检测/例外/验证，4+2+2 个
                      checkbox+textarea 对）+ 处置方式（脱敏算法）；四检测项全关报 at_least_one_check
       MaskAdd        脱敏算法抽屉：基本信息 2 项 + 脱敏算法按 mask_type 三分支
                      （1 固定字符 8 项 / 2 指定数值 2 项 / 3 运算数值 1 项）
       RuleDetail     脱敏规则详情：5 张卡（基本信息/检测规则/例外规则/验证规则/处置方式）
       MaskDetail     脱敏算法详情：2 张卡（基本信息/脱敏算法）

     文案取值：public/locales/zh-CN/strategy.json → data_masking.*（126 条）+ common.config.*
     枚举取值：RuleEdit.vue CONST（SENSITIVE_LEVELS / DATA_TYPES / CHECK|EXCEPTION|VERIFY_CONFIG）
               MaskAdd.vue CONST（MASK_TYPES / CHARACTER_LIST / ALGO_TYPES）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/data/masking';

    /* -------------------- 枚举（逐字取源码 CONST / locale，不内联） -------------------- */
    var LV = { 1: '高敏', 2: '中敏', 3: '低敏' };
    var LV_TONE = { 1: 'danger', 2: 'warning', 3: '' };
    /* RuleEdit.vue CONST.SENSITIVE_LEVELS + MaskAdd.vue CONST.MASK_TYPES */
    var SENSITIVE_LEVELS = [[1, '高敏'], [2, '中敏'], [3, '低敏']];
    var MASK_TYPES = [[1, '固定字符'], [2, '指定数值'], [3, '运算数值']];
    var MASK_TYPE_NAME = { 1: '固定字符', 2: '指定数值', 3: '运算数值' };
    /* RuleEdit.vue CONST.DATA_TYPES（common.config.valgo_*） */
    var DATA_TYPES = [
      [1, '身份证号码(IDCARD)'], [2, '银行账户代码(ABA_ROUTING)'], [3, '信用卡卡号(CREDIT_CARD)'],
      [4, '域名(DOMAIN)'], [5, '比特币(BITCOIN)']
    ];
    /* MaskAdd.vue CONST.CHARACTER_LIST（忽略字符集，多选） */
    var CHAR_KINDS = [['1', '数字0-9'], ['3', '小写字母'], ['2', '大写字母'], ['4', '空白符'], ['5', '标点符号']];
    /* MaskAdd.vue CONST.ALGO_TYPES（置换算法，运算数值用） */
    var ALGO_TYPES = [[1, 'BASE64'], [2, 'MD5'], [3, 'CRC32'], [4, '中文地址掩码'], [5, '数字掩码']];
    var ALGO_TYPE_NAME = { 1: 'BASE64', 2: 'MD5', 3: 'CRC32', 4: '中文地址掩码', 5: '数字掩码' };
    /* 指定数值 → 置换策略（common.config.displace_*） */
    var DISPLACE_TYPES = [[1, '固定数值'], [2, '抹除数据'], [3, '数据标签']];
    var DISPLACE_NAME = { 1: '固定数值', 2: '抹除数据', 3: '数据标签' };
    /* RuleEdit.vue CONST.CHECK_CONFIG / EXCEPTION_CONFIG / VERIFY_CONFIG
       每项 = [label, enableProp, prop, title(checkbox 文案), placeholder] */
    var CHECK_CONFIG = [
      ['正则匹配', 'detect_kreg_enable', 'detect_kreg', '根据主键(KEY)匹配规则', '请输入数据主键(KEY)匹配的正则表达式'],
      ['', 'detect_vreg_enable', 'detect_vreg', '数据值(VALUE)匹配规则', '请输入数据值(VALUE)匹配的正则表达式'],
      ['关键字匹配', 'detect_kdict_enable', 'detect_kdict', '根据主键(KEY)关键字', '请输入数据主键(KEY)匹配的关键字集合，以英文逗号分隔'],
      ['', 'detect_vdict_enable', 'detect_vdict', '数据值(VALUE)关键字', '请输入数据值(VALUE)匹配的关键字集合，以英文逗号分隔']
    ];
    var EXCEPTION_CONFIG = [
      ['正则匹配', 'filter_breg_enable', 'filter_breg', '数据值(VALUE)正则匹配，符合时中止脱敏处理', '请输入数据值(VALUE)匹配的正则表达式'],
      ['关键字匹配', 'filter_bdict_enable', 'filter_bdict', '例外关键字匹配，符合时中止脱敏处理', '请输入数据值(VALUE)匹配的关键字集合，以英文逗号分隔']
    ];
    var VERIFY_CONFIG = [
      ['正则校验', 'verify_vreg_enable', 'verify_vreg', '上下文正则表达式检查，符合时进行脱敏处理', '请输入上下文校验的正则表达式'],
      ['关键字校验', 'verify_vdict_enable', 'verify_vdict', '上下文关键字校验，符合时进行脱敏处理', '请输入上下文校验的关键字集合，以英文逗号分开']
    ];
    /* 源码 getInitialForm 的开关默认值 = 2（关闭） */
    var OFF = 2, ON = 1;

    /* -------------------- 演示数据（规则 7 列 / 算法 5 列 / 策略 4 列） -------------------- */
    /* 脱敏规则：rule_from=1 为内置规则（编辑/删除/勾选 disabled，对应 handleTableSelect） */
    var RULES = [
      { id: 1, name: '身份证号', cat: '个人信息', tag: 'IDCARD', level: 1, mask: '保留前 6 后 4', mask_code: 'MASK_KEEP', st: 1, from: 1 },
      { id: 2, name: '手机号码', cat: '个人信息', tag: 'MOBILE', level: 1, mask: '保留前 3 后 4', mask_code: 'MASK_KEEP', st: 1, from: 1 },
      { id: 3, name: '银行卡号', cat: '金融数据', tag: 'BANKCARD', level: 1, mask: '保留后 4 位', mask_code: 'MASK_TAIL', st: 1, from: 1 },
      { id: 4, name: '电子邮箱', cat: '个人信息', tag: 'EMAIL', level: 2, mask: '固定字符替换', mask_code: 'MASK_STAR', st: 1, from: 1 },
      { id: 5, name: '详细地址', cat: '个人信息', tag: 'ADDRESS', level: 2, mask: '数字掩码', mask_code: 'MASK_NUM', st: 1, from: 1 },
      { id: 6, name: 'IPv4 地址', cat: '网络信息', tag: 'IPV4', level: 3, mask: '保留后 1 位', mask_code: 'MASK_TAIL', st: 1, from: 1 },
      { id: 7, name: '登录口令', cat: '账号凭据', tag: 'PASSWORD', level: 1, mask: '抹除数据', mask_code: 'MASK_ERASE', st: 2, from: 1 },
      { id: 8, name: '工资流水明细', cat: '金融数据', tag: 'SALARY', level: 1, mask: '运算后数值', mask_code: 'MASK_CALC', st: 1, from: 2 },
      { id: 9, name: '内部工号', cat: '企业信息', tag: 'EMPNO', level: 3, mask: '保留后 2 位', mask_code: 'MASK_TAIL', st: 2, from: 2 },
      { id: 10, name: '病历主诉', cat: '医疗健康', tag: 'MEDICAL', level: 1, mask: '固定字符替换', mask_code: 'MASK_STAR', st: 1, from: 2 }
    ];
    /* 数据分类（左树「脱敏规则」下的子节点，class_from=1 为内置不可删） */
    var CLASSES = [
      { id: 'c1', name: '个人信息', from: 1 },
      { id: 'c2', name: '金融数据', from: 1 },
      { id: 'c3', name: '网络信息', from: 1 },
      { id: 'c4', name: '账号凭据', from: 1 },
      { id: 'c5', name: '企业信息', from: 2 },
      { id: 'c6', name: '医疗健康', from: 2 }
    ];
    /* 脱敏算法库：mask_from=1 为预定义（编辑/删除/勾选 disabled） */
    var ALGOS = [
      { id: 'a1', code: 'MASK_KEEP', name: '保留前后位', from: 1, type: 1, detail: '从前往后 · 置换 * · 最长 4 · 保留尾部 2', is_reverse: 2, mask_value: '*', ignore_kind_names: ['数字0-9'], replace_offset: 0, replace_type: 1, replace_length: 4 },
      { id: 'a2', code: 'MASK_TAIL', name: '保留后位', from: 1, type: 1, detail: '从后往前 · 置换 * · 保留尾部 4', is_reverse: 1, mask_value: '*', ignore_kind_names: ['空白符'], replace_offset: 0, replace_type: 2, replace_padding: 4 },
      { id: 'a3', code: 'MASK_STAR', name: '固定字符替换', from: 1, type: 2, detail: '固定数值 ****', displace_type: 1, displace_char: '****' },
      { id: 'a4', code: 'MASK_ERASE', name: '抹除数据', from: 1, type: 2, detail: '抹除数据', displace_type: 2 },
      { id: 'a5', code: 'MASK_NUM', name: '数字掩码', from: 1, type: 3, detail: '数字掩码', algo_type: 5 },
      { id: 'a6', code: 'MASK_CALC', name: '运算后数值', from: 2, type: 3, detail: '中文地址掩码', algo_type: 4 },
      { id: 'a7', code: 'MASK_B64', name: 'BASE64 编码', from: 2, type: 3, detail: 'BASE64', algo_type: 1 }
    ];

    var S = { F: {}, page: 1, size: 10, root: 'strategy', cls: '' };
    var TREE = [
      { k: 'strategy', t: '脱敏策略' },
      { k: 'rule', t: '脱敏规则' },
      { k: 'mask', t: '脱敏算法库' }
    ];
    function clsName(id) {
      var c = CLASSES.filter(function (x) { return x.id === id; })[0];
      return c ? c.name : '';
    }
    function algoName(code) {
      var a = ALGOS.filter(function (x) { return x.code === code; })[0];
      return a ? a.name : '';
    }
    /* 规则/算法被哪些策略引用 */
    function usedBy(kind, rowId) {
      return D().desen.filter(function (p) {
        var ids = kind === 'rule' ? (p.rule_ids || []) : (p.identify_ids || []);
        return ids.indexOf(rowId) > -1;
      }).map(function (p) { return p.name; });
    }

    /* -------------------- 搜索区（研发 searchOptionsMap 逐项） -------------------- */
    var SEARCH_OPTS = {
      strategy: [{ k: 'name', ph: '策略名称' }, { k: 'detail', ph: '策略描述' }],
      rule: [
        { k: 'level', ph: '数据敏感等级', opts: ['高敏', '中敏', '低敏'] },
        { k: 'rule_tag', ph: '数据标签' },
        { k: 'id', ph: '规则ID' },
        { k: 'name', ph: '规则名称' }
      ],
      mask: [
        { k: 'mask_type', ph: '脱敏方式', opts: ['固定字符', '指定数值', '运算数值'] },
        { k: 'code', ph: '算法编码' },
        { k: 'name', ph: '算法名称' }
      ]
    };

    /* -------------------- 列表列（tableColumnMap 逐列） -------------------- */
    function cols() {
      if (S.root === 'rule') {
        return [
          { t: '规则ID', w: 90, render: function (r) { return esc(r.id); } },
          { t: '规则名称', w: 170, render: function (r) { return esc(r.name) + (r.from === 1 ? '<span class="el-tag el-tag--small el-tag--info wz-builtin">内置</span>' : ''); } },
          { t: '数据分类', w: 110, render: function (r) { return esc(r.cat); } },
          { t: '数据标签', w: 120, render: function (r) { return '<span class="mono">' + esc(r.tag) + '</span>'; } },
          { t: '敏感等级', w: 90, align: 'center', render: function (r) { return tag(LV[r.level], LV_TONE[r.level]); } },
          { t: '脱敏算法', w: 150, render: function (r) { return esc(algoName(r.mask_code) || r.mask); } },
          { t: '状态', w: 80, align: 'center', render: function (r) { return tag(r.st === 1 ? '√' : '×', r.st === 1 ? 'success' : 'danger'); } }
        ];
      }
      if (S.root === 'mask') {
        return [
          { t: '算法编码', w: 140, render: function (r) { return '<span class="mono">' + esc(r.code) + '</span>'; } },
          { t: '算法名称', w: 150, render: function (r) { return esc(r.name); } },
          { t: '类型', w: 90, render: function (r) { return esc(r.from === 1 ? '预定义' : '自定义'); } },
          { t: '脱敏方式', w: 110, render: function (r) { return esc(MASK_TYPE_NAME[r.type]); } },
          { t: '置换字符/数据', w: 280, render: function (r) { return '<span class="ellipsis" style="display:block" title="' + esc(r.detail) + '">' + esc(r.detail) + '</span>'; } }
        ];
      }
      return [
        { t: '策略名称', w: 180, render: function (r) { return esc(r.name); } },
        { t: '策略描述', w: 260, render: function (r) { return '<span class="ellipsis" style="display:block" title="' + esc(r.detail) + '">' + esc(r.detail) + '</span>'; } },
        { t: '脱敏规则数', w: 110, render: function (r) { return esc((r.rule_ids || []).length); } },
        { t: '识别规则数', w: 110, render: function (r) { return esc((r.identify_ids || []).length); } },
        { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('desen', r.name)); } }
      ];
    }

    /* -------------------- 行操作（operationMap 逐行） --------------------
       LP.listPage 认 [data-lp-op]：edit / del 走 cfg.edit / cfg.remove，
       其余 kind 走 cfg.op(kind, row, host)。内置项（from === 1）编辑/删除 disabled。 */
    function opsHtml(r) {
      var h = '<button class="el-button is-text" data-lp-op="detail">详情</button>';
      var locked = (S.root === 'rule' || S.root === 'mask') ? r.from === 1 : false;
      h += '<button class="el-button is-text" data-lp-op="edit"' + (locked ? ' disabled title="内置项不可编辑"' : '') + '>编辑</button>';
      h += '<button class="el-button is-text is-danger-text" data-lp-op="del"' + (locked ? ' disabled title="内置项不可删除"' : '') + '>删除</button>';
      if (S.root === 'rule') {
        h += '<button class="el-button is-text" data-lp-op="toggle">' + (r.st === 1 ? '禁用' : '启用') + '</button>';
      }
      return h;
    }

    /* -------------------- 左树（BusinessI18nTree + TreeHeader） --------------------
       LP.listPage 的 cfg.tree = { title, head, nodes:[{k,t,count,caret,depth}] }；head 放树头的图标操作 */
    function treeCfg() {
      var nodes = [];
      TREE.forEach(function (n) {
        nodes.push({
          k: n.k, t: n.t, caret: n.k === 'rule',
          count: n.k === 'strategy' ? D().desen.length : n.k === 'rule' ? RULES.length : ALGOS.length
        });
        if (n.k === 'rule') {
          CLASSES.forEach(function (c) {
            nodes.push({
              k: 'cls:' + c.id, t: c.name, depth: 1,
              count: RULES.filter(function (r) { return r.cat === c.name; }).length
            });
          });
        }
      });
      return {
        title: '数据脱敏',
        head: S.root === 'rule'
          ? '<span class="tree-acts">'
          + '<span class="tree-ico" data-dm-group-add title="新增数据分类">' + sagIcon('plus', 16) + '</span>'
          + '<span class="tree-ico' + (S.cls ? '' : ' is-off') + '" data-dm-group-del title="删除数据分类">' + sagIcon('del', 14) + '</span>'
          + '</span>'
          : '',
        nodes: nodes
      };
    }

    /* -------------------- 搜索项（研发 searchOptionsMap 逐项，LP.searchHtml 口径） -------------------- */
    function searchFields() {
      var list = SEARCH_OPTS[S.root] || [];
      return list.map(function (f) {
        return f.opts
          ? { k: f.k, ph: f.ph, type: 'select', opts: f.opts }
          : { k: f.k, ph: f.ph, type: 'text' };
      });
    }

    /* -------------------- 树节点切换 --------------------
       LP 点节点只改 S.node 再重绘，本页三棵树的数据源/列/搜索项都不同，
       所以在这里把「选中节点」翻译成 root + cls，并在重绘前刷新 cfg.tree（head 随节点变）。
         strategy / mask          → 对应列表
         rule                     → 全部脱敏规则
         cls:<分类id>             → 该分类下的规则 */
    function onNode(k, host) {
      if (k.indexOf('cls:') === 0) { S.root = 'rule'; S.cls = k.slice(4); }
      else { S.root = k; S.cls = ''; }
      S.page = 1; S.F = {};
      render2(host);
    }

    /* -------------------- 搜索项（旧 simpleSearch 包装已删，统一走 LP.searchHtml + searchFields） -------------------- */

    /* -------------------- 表单控件（与 listPage/formDrawer 同一 wz 管系） -------------------- */
    function field(label, ctl, opts) {
      opts = opts || {};
      return '<div class="el-form-item' + (opts.required ? ' is-required' : '') + (opts.cls ? ' ' + opts.cls : '') + '">'
        + '<label class="el-form-item__label">' + esc(label) + '</label>'
        + '<div class="el-form-item__content">' + ctl + '</div></div>';
    }
    function inp(k, ph, d, extra) {
      return '<input class="wz-inp" data-f="' + k + '" placeholder="' + esc(ph) + '" value="'
        + esc(d[k] == null ? '' : d[k]) + '" ' + (extra || '') + '>';
    }
    function sel(k, options, ph, d, extra) {
      var cur = d[k] == null ? '' : String(d[k]);
      return '<select class="wz-sel" data-f="' + k + '" ' + (extra || '') + '>'
        + '<option value="">' + esc(ph) + '</option>'
        + options.map(function (o) {
          var v = o[0], t = o[1];
          return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
        }).join('') + '</select>';
    }
    function area(k, ph, d, extra) {
      return '<textarea class="wz-area" data-f="' + k + '" rows="3" placeholder="' + esc(ph) + '" ' + (extra || '') + '>'
        + esc(d[k] == null ? '' : d[k]) + '</textarea>';
    }
    function radio(k, options, d) {
      var cur = d[k] == null ? '' : String(d[k]);
      return '<span class="wz-radio-group">' + options.map(function (o) {
        var on = cur === String(o[0]);
        return '<label class="el-radio' + (on ? ' is-checked' : '') + '"><input type="radio" name="' + k + '" data-r="' + k
          + '" value="' + esc(o[0]) + '"' + (on ? ' checked' : '') + '><span class="el-radio__box' + (on ? ' is-checked' : '') + '"></span>'
          + '<span class="el-radio__label">' + esc(o[1]) + '</span></label>';
      }).join('') + '</span>';
    }
    function check(k, label, d, cls) {
      var on = String(d[k]) === '1';
      return '<label class="wz-check ' + (cls || '') + '"><input type="checkbox" data-c="' + k + '"' + (on ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
    }
    function multiChips(k, options, d) {
      var arr = d[k] || [];
      return '<div class="wz-multi" data-multi="' + k + '">'
        + options.map(function (o) {
          var on = arr.indexOf(o[0] > -1 ? o[0] : o[1]) > -1;
          return '<button type="button" class="wz-chip' + (on ? ' is-on' : '') + '" data-mv="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
        }).join('') + '</div>';
    }
    function card(title, body, tip) {
      return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
        + (tip ? '<span class="title-tip">' + esc(tip) + '</span>' : '')
        + '</div><div class="drawer-card-body">' + body + '</div></div>';
    }

    /* ======================================================================
       抽屉 A：脱敏策略（StrategyEdit.vue）
       基本信息 2 项 + 脱敏规则子表 + 识别规则子表；两表全空 → at_least_one_rule
       ====================================================================== */
    function strategyDrawer(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : { name: '', detail: '', rule_ids: [], identify_ids: [] };
      d.rule_ids = d.rule_ids || []; d.identify_ids = d.identify_ids || [];
      var pick = { rule: [], mask: [] };   /* 本次勾选待加入 */
      var tab = 'rule';

      function ruleTable(kind) {
        var ids = kind === 'rule' ? d.rule_ids : d.identify_ids;
        var pool = kind === 'rule' ? RULES : ALGOS;
        var rows = ids.map(function (id) { return pool.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
        var h = '<table class="wz-sub-table"><colgroup><col style="width:56px"><col><col style="width:96px"><col style="width:72px"></colgroup>'
          + '<thead><tr><th>序号</th><th>' + (kind === 'rule' ? '脱敏规则' : '识别规则') + '</th><th>敏感等级</th><th>操作</th></tr></thead><tbody>';
        if (!rows.length) {
          h += '<tr><td class="wz-sub-empty" colspan="4">' + (kind === 'rule' ? '尚未添加脱敏规则' : '尚未添加识别规则') + '</td></tr>';
        }
        rows.forEach(function (r, i) {
          h += '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td>'
            + '<td>' + (r.level ? tag(LV[r.level], LV_TONE[r.level]) : '<span class="st-ref is-none">—</span>') + '</td>'
            + '<td><button type="button" class="el-button is-text is-danger-text" data-dm-sub-del="' + kind + '|' + r.id + '">删除</button></td></tr>';
        });
        return h + '</tbody></table>';
      }
      function selectAll(kind) {
        var pool = (kind === 'rule' ? RULES : ALGOS)
          .filter(function (x) { return d.rule_ids.indexOf(x.id) < 0 && d.identify_ids.indexOf(x.id) < 0; })
          .map(function (x) { return [x.id, x.name + (x.level ? ' · ' + LV[x.level] : '')]; });
        return pool;
      }
      function body() {
        return card('基本信息',
          field('策略名称', inp('name', '请输入策略名称', d, 'maxlength="20"'), { required: true })
          + field('策略描述', area('detail', '请输入策略描述', d, 'maxlength="200"'), {}))
          + card('脱敏规则',
            '<div class="wz-pick">' + multiChips('pick_rule', selectAll('rule'), { pick_rule: pick.rule })
            + '<button type="button" class="el-button el-button--primary" data-dm-add="rule"' + (selectAll('rule').length ? '' : ' disabled') + '>添加</button></div>'
            + ruleTable('rule'),
            '与识别规则互斥，不可重复添加')
          + card('识别规则',
            '<div class="wz-pick">' + multiChips('pick_mask', selectAll('mask'), { pick_mask: pick.mask })
            + '<button type="button" class="el-button el-button--primary" data-dm-add="mask"' + (selectAll('mask').length ? '' : ' disabled') + '>添加</button></div>'
            + ruleTable('mask'));
      }

      UI.drawer({
        title: isEdit ? '编辑脱敏策略' : '新增脱敏策略',
        width: 640,
        bodyClass: 'has-cards',
        body: '<div id="dmStRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-dm-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#dmStRoot');
          function paint() {
            root.innerHTML = body();
            root.querySelectorAll('[data-f]').forEach(function (el) {
              el.oninput = el.onchange = function () { d[el.getAttribute('data-f')] = el.value; };
            });
            root.querySelectorAll('[data-mv]').forEach(function (btn) {
              btn.onclick = function () {
                var multi = btn.closest('[data-multi]'), k = multi.getAttribute('data-multi');
                var v = btn.getAttribute('data-mv');
                var arr = pick[k === 'pick_rule' ? 'rule' : 'mask'];
                var i = arr.indexOf(v);
                if (i > -1) arr.splice(i, 1); else arr.push(v);
                paint();
              };
            });
            root.querySelectorAll('[data-dm-add]').forEach(function (btn) {
              btn.onclick = function () {
                var kind = btn.getAttribute('data-dm-add');
                var arr = kind === 'rule' ? pick.rule : pick.mask;
                if (!arr.length) return UI.toast('请先选择' + (kind === 'rule' ? '脱敏规则' : '识别规则'), 'warning');
                var target = kind === 'rule' ? d.rule_ids : d.identify_ids;
                var dup = arr.filter(function (x) { return d.rule_ids.indexOf(x) > -1 || d.identify_ids.indexOf(x) > -1; });
                if (dup.length) return UI.toast(kind === 'rule' ? '脱敏规则重复，请重新选择！' : '识别规则重复，请重新选择！', 'error');
                arr.forEach(function (x) { target.push(x); });
                arr = [];
                if (kind === 'rule') pick.rule = []; else pick.mask = [];
                paint();
              };
            });
            root.querySelectorAll('[data-dm-sub-del]').forEach(function (btn) {
              btn.onclick = function () {
                var p = btn.getAttribute('data-dm-sub-del').split('|');
                var kind = p[0], id = isNaN(+p[1]) ? p[1] : +p[1];
                var target = kind === 'rule' ? d.rule_ids : d.identify_ids;
                var i = target.indexOf(id);
                if (i > -1) target.splice(i, 1);
                paint();
              };
            });
          }
          paint();
          box.querySelector('[data-dm-save]').onclick = function () {
            if (!d.name) return UI.toast('策略名称不能为空', 'error');
            if (!d.rule_ids.length && !d.identify_ids.length) return UI.toast('脱敏规则和识别规则至少选择一项！', 'error');
            if (d.id) {
              var i = D().desen.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) D().desen[i] = d;
            } else { d.id = 'de-' + Date.now(); D().desen.unshift(d); }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ======================================================================
       抽屉 B：脱敏规则（RuleEdit.vue）
       基本信息 5 项 + 规则定义三页签 + 处置方式；四检测项全关 → at_least_one_check
       ====================================================================== */
    function ruleDrawer(row, host, presetCls) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        name: '', class_id: presetCls || '', rule_tag: '', level: '', st: 1, mask_code: '',
        detect_kreg_enable: OFF, detect_kreg: '', detect_vreg_enable: OFF, detect_vreg: '',
        detect_kdict_enable: OFF, detect_kdict: '', detect_vdict_enable: OFF, detect_vdict: '',
        filter_balgo: OFF, filter_breg_enable: OFF, filter_breg: '', filter_bdict_enable: OFF, filter_bdict: '',
        verify_valgo_enable: OFF, verify_valgo: 0, verify_vreg_enable: OFF, verify_vreg: '',
        verify_vdict_enable: OFF, verify_vdict: ''
      };
      var locks = isEdit;   /* 研发：编辑时名称/标签 disabled */

      function pair(label, enableProp, prop, title, ph) {
        var enabled = String(d[enableProp]) === '1';
        return '<div class="el-form-item wz-pair">'
          + '<label class="el-form-item__label">' + esc(label || '') + '</label>'
          + '<div class="el-form-item__content">'
          + check(enableProp, title, d, 'wz-pair-check')
          + '<div class="wz-pair-area' + (enabled ? '' : ' is-off') + '">'
          + area(prop, ph, d, 'maxlength="1024"' + (enabled ? '' : ' disabled'))
          + '</div></div></div>';
      }
      function catOptions() {
        return CLASSES.map(function (c) { return [c.id, c.name]; });
      }
      function algoOptions() {
        return ALGOS.map(function (a) { return [a.code, a.name]; });
      }

      function tabCheck() {
        return CHECK_CONFIG.map(function (cf) { return pair(cf[0], cf[1], cf[2], cf[3], cf[4]); }).join('');
      }
      function tabException() {
        return '<div class="el-form-item' + '"><label class="el-form-item__label">掩码检查</label><div class="el-form-item__content">'
          + check('filter_balgo', '掩码校验，当检测到数据值中含有" * "时中止脱敏处理', d) + '</div></div>'
          + EXCEPTION_CONFIG.map(function (cf) { return pair(cf[0], cf[1], cf[2], cf[3], cf[4]); }).join('');
      }
      function tabVerify() {
        var enabled = String(d.verify_valgo_enable) === '1';
        return '<div class="el-form-item"><label class="el-form-item__label">数据值校验</label><div class="el-form-item__content">'
          + check('verify_valgo_enable', '特定值校验，符合时进行脱敏处理', d, 'wz-pair-check')
          + '<select class="wz-sel wz-mt6" data-f="verify_valgo"' + (enabled ? '' : ' disabled') + '>'
          + '<option value="0">请选择校验数据类型</option>'
          + DATA_TYPES.map(function (t) {
            return '<option value="' + t[0] + '"' + (String(d.verify_valgo) === String(t[0]) ? ' selected' : '') + '>' + esc(t[1]) + '</option>';
          }).join('') + '</select></div></div>'
          + VERIFY_CONFIG.map(function (cf) { return pair(cf[0], cf[1], cf[2], cf[3], cf[4]); }).join('');
      }

      var TABS = [['check', '检测规则'], ['exception', '例外规则'], ['verify', '验证规则']];
      var activeTab = 'check';

      function body() {
        return card('基本信息',
          field('规则名称', inp('name', '请输入规则名称', d, 'maxlength="20"' + (locks ? ' disabled' : '')), { required: !locks })
          + field('数据分类', sel('class_id', catOptions(), '请选择规则用于处理的数据分类', d), { required: true })
          + field('数据标签', inp('rule_tag', '请输入数据标签，用于"指定数值"脱敏算法引用置换', d, 'maxlength="20"' + (locks ? ' disabled' : '')), { required: !locks })
          + field('敏感等级', sel('level', SENSITIVE_LEVELS, '请选择数据敏感度', d), { required: true })
          + field('规则状态', radio('st', [[1, '启用'], [2, '禁用']], d))
        )
          + card('规则定义',
            '<div class="el-tabs wz-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
            + TABS.map(function (t) {
              return '<div class="el-tabs__item' + (activeTab === t[0] ? ' is-active' : '') + '" data-dm-tab="' + t[0] + '">'
                + (t[0] === 'check' ? '<span class="wz-req">*</span>' : '') + esc(t[1]) + '</div>';
            }).join('')
            + '</div></div><div class="el-tabs__content">'
            + (activeTab === 'check' ? tabCheck() : activeTab === 'exception' ? tabException() : tabVerify())
            + '</div></div>')
          + card('处置方式', field('脱敏算法', sel('mask_code', algoOptions(), '请选择数据敏感算法', d), { required: true }));
      }

      UI.drawer({
        title: isEdit ? '编辑脱敏规则' : '新增脱敏规则',
        width: 640,
        bodyClass: 'has-cards',
        body: '<div id="dmRlRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-dm-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#dmRlRoot');
          function paint() {
            root.innerHTML = body();
            root.querySelectorAll('[data-f]').forEach(function (el) {
              el.oninput = el.onchange = function () { d[el.getAttribute('data-f')] = el.value; };
            });
            root.querySelectorAll('[data-r]').forEach(function (el) {
              el.onchange = function () { d[el.getAttribute('data-r')] = el.getAttribute('value'); paint(); };
            });
            root.querySelectorAll('[data-c]').forEach(function (el) {
              el.onchange = function () {
                var k = el.getAttribute('data-c');
                d[k] = el.checked ? 1 : 2;
                /* 检测项开关联动：关掉时禁用并清空对应 textarea（研发 :disabled 绑定） */
                if (/^(detect_|filter_|verify_)/.test(k)) paint();
              };
            });
            root.querySelectorAll('[data-dm-tab]').forEach(function (el) {
              el.onclick = function () {
                /* 切页签前把当前页输入刷进 d，避免丢值 */
                root.querySelectorAll('[data-f],[data-c]').forEach(function (x) {
                  var k = x.getAttribute('data-f') || x.getAttribute('data-c');
                  if (!k) return;
                  if (x.type === 'checkbox') d[k] = x.checked ? 1 : 2; else d[k] = x.value;
                });
                activeTab = el.getAttribute('data-dm-tab');
                paint();
              };
            });
          }
          paint();
          box.querySelector('[data-dm-save]').onclick = function () {
            if (!d.name) return UI.toast('规则名称不能为空', 'error');
            if (!d.class_id) return UI.toast('请选择规则用于处理的数据分类', 'error');
            if (!d.rule_tag) return UI.toast('请输入数据标签', 'error');
            if (!d.level) return UI.toast('请选择数据敏感度', 'error');
            if (!d.mask_code) return UI.toast('请选择数据敏感算法', 'error');
            var on = ['detect_kreg_enable', 'detect_vreg_enable', 'detect_kdict_enable', 'detect_vdict_enable'];
            if (on.every(function (k) { return d[k] === 2; })) return UI.toast('至少选择一项检测规则进行匹配', 'error');
            if (d.id) {
              var i = RULES.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) RULES[i] = d;
            } else { d.id = Math.max.apply(null, RULES.map(function (x) { return +x.id; }).concat([0])) + 1; d.from = 2; RULES.unshift(d); }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ======================================================================
       抽屉 C：脱敏算法（MaskAdd.vue）
       基本信息 2 项 + 脱敏算法按 mask_type 三分支
       ====================================================================== */
    function algoDrawer(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        code: '', name: '', type: 1, is_reverse: 2, mask_value: '', ignore_char_set: '', ignore_kinds: [],
        replace_offset: 0, replace_length: 0, replace_padding: 0, displace_type: 1, displace_char: '',
        replace_type: 1, algo_type: 1
      };
      d.ignore_kinds = d.ignore_kinds || [];
      var locks = isEdit;

      function branch() {
        if (String(d.type) === '1') {
          return field('置换顺序', radio('is_reverse', [[2, '从前往后'], [1, '从后往前']], d), { required: true })
            + field('置换字符', inp('mask_value', '请输入置换字符', d, 'maxlength="20"'), { required: true })
            + field('忽略字符', inp('ignore_char_set', '请输入忽略字符', d, 'maxlength="20"'))
            + field('忽略字符集', multiChips('ignore_kinds', CHAR_KINDS, d))
            + field('置换偏移量', inp('replace_offset', '请输入置换偏移量', d, 'maxlength="5" inputmode="numeric"'), { required: true })
            + field('置换策略',
              '<div class="wz-policy">'
              + '<label class="el-radio' + (String(d.replace_type) === '1' ? ' is-checked' : '') + '">'
              + '<input type="radio" name="replace_type" data-r="replace_type" value="1"' + (String(d.replace_type) === '1' ? ' checked' : '') + '>'
              + '<span class="el-radio__box' + (String(d.replace_type) === '1' ? ' is-checked' : '') + '"></span>'
              + '<span class="el-radio__label">置换最长</span></label>'
              + '<input class="wz-inp wz-inp-sm" data-f="replace_length" value="' + esc(d.replace_length) + '"'
              + (String(d.replace_type) === '1' ? '' : ' disabled') + ' inputmode="numeric" maxlength="5"><span class="wz-unit">个字符</span>'
              + '</div>'
              + '<div class="wz-policy">'
              + '<label class="el-radio' + (String(d.replace_type) === '2' ? ' is-checked' : '') + '">'
              + '<input type="radio" name="replace_type" data-r="replace_type" value="2"' + (String(d.replace_type) === '2' ? ' checked' : '') + '>'
              + '<span class="el-radio__box' + (String(d.replace_type) === '2' ? ' is-checked' : '') + '"></span>'
              + '<span class="el-radio__label">保留尾部</span></label>'
              + '<input class="wz-inp wz-inp-sm" data-f="replace_padding" value="' + esc(d.replace_padding) + '"'
              + (String(d.replace_type) === '2' ? '' : ' disabled') + ' inputmode="numeric" maxlength="5"><span class="wz-unit">个字符</span>'
              + '</div>', { required: true });
        }
        if (String(d.type) === '2') {
          var tipText = String(d.displace_type) === '2'
            ? '该选项将敏感数据将被抹除，数值将设置为空。'
            : '该选项将敏感数据的数值设置为脱敏规则中定义的"数据标签"值。';
          return field('置换策略', radio('displace_type', DISPLACE_TYPES, d), { required: true })
            + (String(d.displace_type) === '1'
              ? field('置换数据', inp('displace_char', '请输入置换的固定数值/字符串', d), { required: true })
              : '<div class="sag-resource-tip is-info wz-tip-box"><b>提示</b><span>' + esc(tipText) + '</span></div>');
        }
        return field('置换算法', sel('algo_type', ALGO_TYPES, '请选择置换算法', d), { required: true });
      }

      function body() {
        return card('基本信息',
          field('算法编码', inp('code', '请输入算法编码', d, 'maxlength="20"'), { required: true })
          + field('算法名称', inp('name', '请输入算法名称', d, 'maxlength="20"' + (locks ? ' disabled' : '')), { required: !locks }))
          + card('脱敏算法',
            field('脱敏方式', sel('type', MASK_TYPES, '请选择脱敏方式', d), { required: true })
            + branch());
      }

      UI.drawer({
        title: isEdit ? '编辑脱敏算法' : '新增脱敏算法',
        width: 560,
        bodyClass: 'has-cards',
        body: '<div id="dmAlRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-dm-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#dmAlRoot');
          function paint() {
            root.innerHTML = body();
            root.querySelectorAll('[data-f]').forEach(function (el) {
              el.oninput = el.onchange = function () { d[el.getAttribute('data-f')] = el.value; };
            });
            /* 脱敏方式 / 置换策略切换：重绘分支（研发亦在切换后 clearValidate） */
            ['type', 'displace_type', 'replace_type'].forEach(function (k) {
              root.querySelectorAll('[data-r="' + k + '"], select[data-f="' + k + '"]').forEach(function (el) {
                el.onchange = function () {
                  d[k] = el.value;
                  if (k === 'type') { d.type = el.value; }
                  paint();
                };
              });
            });
            root.querySelectorAll('[data-mv]').forEach(function (btn) {
              btn.onclick = function () {
                var v = btn.getAttribute('data-mv'), i = d.ignore_kinds.indexOf(v);
                if (i > -1) d.ignore_kinds.splice(i, 1); else d.ignore_kinds.push(v);
                paint();
              };
            });
          }
          paint();
          box.querySelector('[data-dm-save]').onclick = function () {
            if (!d.code) return UI.toast('请输入算法编码', 'error');
            if (!d.name) return UI.toast('请输入算法名称', 'error');
            /* 回写列表展示用的中文摘要，与规则列表「置换字符/数据」列一致 */
            d.type = +d.type;
            d.from = isEdit ? d.from : 2;
            d.detail = d.type === 1
              ? (String(d.is_reverse) === '1' ? '从后往前' : '从前往后') + ' · 置换 ' + (d.mask_value || '*')
                + (String(d.replace_type) === '1' ? ' · 最长 ' + (d.replace_length || 0) : ' · 保留尾部 ' + (d.replace_padding || 0))
              : d.type === 2
                ? (String(d.displace_type) === '1' ? '固定数值 ' + (d.displace_char || '') : DISPLACE_NAME[d.displace_type])
                : (ALGO_TYPE_NAME[d.algo_type] || '');
            d.mask = d.name;
            if (d.id) {
              var i = ALGOS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) ALGOS[i] = d;
            } else { d.id = 'a' + Date.now(); ALGOS.push(d); }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ======================================================================
       抽屉 D：脱敏规则详情（RuleDetail.vue）—— 5 张卡全部只读
       ====================================================================== */
    function ruleDetail(row) {
      function desc(pairs) {
        return '<div class="wz-desc">' + pairs.map(function (p) {
          return '<div class="wz-desc-row"><span class="wz-desc-k">' + esc(p[0]) + '：</span>'
            + '<span class="wz-desc-v">' + (p[1] || '<span class="st-ref is-none">暂无数据</span>') + '</span></div>';
        }).join('') + '</div>';
      }
      function detectPair(kind) {
        var on = kind === 'regex'
          ? [['主键正则表达式', d01(row.detect_kreg_enable, row.detect_kreg)],
            ['数据值正则表达式', d01(row.detect_vreg_enable, row.detect_vreg)]]
          : [['主键关键字', d01(row.detect_kdict_enable, row.detect_kdict)],
            ['数据值关键字', d01(row.detect_vdict_enable, row.detect_vdict)]];
        var has = on.some(function (x) { return x[1]; });
        return has ? on.map(function (x) { return [x[0], x[1] ? esc(x[1]) : '']; }) : [['', '']];
      }
      function d01(enable, val) { return String(enable) === '1' ? (val || '') : ''; }

      var verifyType = { 1: '身份证号码(IDCARD)', 2: '银行账户代码(ABA_ROUTING)', 3: '信用卡卡号(CREDIT_CARD)', 4: '域名(DOMAIN)', 5: '比特币(BITCOIN)' };

      var h = card('基本信息', desc([
        ['规则名称', esc(row.name)],
        ['数据分类', esc(row.cat)],
        ['数据标签', esc(row.tag)],
        ['敏感等级', tag(LV[row.level], LV_TONE[row.level])],
        ['规则状态', tag(row.st === 1 ? '启用' : '禁用', row.st === 1 ? 'success' : 'danger')]
      ]))
        + card('检测规则', desc([
          ['正则匹配', detectPair('regex').map(function (x) { return x[0] ? (x[0] + '：' + x[1]) : ''; }).join('<br>')],
          ['关键字匹配', detectPair('keyword').map(function (x) { return x[0] ? (x[0] + '：' + x[1]) : ''; }).join('<br>')]
        ]))
        + card('例外规则', desc([
          ['掩码检查', tag(row.filter_balgo === 1 ? '启用' : '禁用', row.filter_balgo === 1 ? 'success' : 'danger')],
          ['正则匹配', esc(row.filter_breg)],
          ['关键字匹配', esc(row.filter_bdict)]
        ]))
        + card('验证规则', desc([
          ['数据值校验', esc(verifyType[row.verify_valgo] || '')],
          ['正则校验', esc(row.verify_vreg)],
          ['关键字校验', esc(row.verify_vdict)]
        ]))
        + card('处置方式', desc([['脱敏模式', esc(algoName(row.mask_code) || row.mask)]]));

      UI.drawer({
        title: '预览脱敏规则', width: 560, bodyClass: 'has-cards',
        body: '<div>' + h + '</div>',
        footer: '<button class="el-button" data-act="close">关闭</button>'
      });
    }

    /* ======================================================================
       抽屉 E：脱敏算法详情（MaskDetail.vue）—— 2 张卡
       ====================================================================== */
    function algoDetail(row) {
      function desc(pairs) {
        return '<div class="wz-desc">' + pairs.map(function (p) {
          return '<div class="wz-desc-row"><span class="wz-desc-k">' + esc(p[0]) + '：</span>'
            + '<span class="wz-desc-v">' + (p[1] || '<span class="st-ref is-none">暂无数据</span>') + '</span></div>';
        }).join('') + '</div>';
      }
      var basic = desc([
        ['算法编码', '<span class="mono">' + esc(row.code) + '</span>'],
        ['算法名称', esc(row.name)]
      ]);
      var lines;
      if (row.type === 1) {
        lines = [
          ['脱敏方式', '固定字符'],
          ['置换顺序', String(row.is_reverse) === '1' ? '从后往前' : '从前往后'],
          ['忽略字符', esc(row.ignore_char_set)],
          ['忽略字符集', esc((row.ignore_kind_names || []).join(','))],
          ['置换偏移量', esc(row.replace_offset)],
          ['置换策略', String(row.replace_type) === '1' ? '置换最长' + (row.replace_length || 0) + '个字符' : '保留尾部' + (row.replace_padding || 0) + '个字符']
        ];
      } else if (row.type === 2) {
        lines = [['脱敏方式', '指定数值'], ['置换策略', DISPLACE_NAME[row.displace_type] || '']];
        if (row.displace_type === 1) lines.push(['置换数据', esc(row.displace_char)]);
      } else {
        lines = [['脱敏方式', '运算数值'], ['置换算法', ALGO_TYPE_NAME[row.algo_type] || '']];
      }
      UI.drawer({
        title: '预览脱敏算法', width: 560, bodyClass: 'has-cards',
        body: '<div>' + card('基本信息', basic) + card('脱敏算法', desc(lines)) + '</div>',
        footer: '<button class="el-button el-button--primary" data-act="close">返回</button>'
      });
    }

    /* -------------------- 新增数据分类（sag-dialog 500px） -------------------- */
    function groupDialog(host) {
      var d = { name: '' };
      UI.drawer({
        title: '新增数据分类', width: 500, bodyClass: '',
        body: '<div style="padding:20px 0">' + field('分类名称', inp('name', '请输入数据分类名称', d, 'maxlength="20"'), { required: true }) + '</div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-dm-gsave>确定</button>',
        onMount: function (box, close) {
          var el = box.querySelector('[data-f="name"]');
          el.oninput = function () { d.name = el.value; };
          box.querySelector('[data-dm-gsave]').onclick = function () {
            if (!d.name) return UI.toast('请输入数据分类名称', 'error');
            CLASSES.push({ id: 'c' + Date.now(), name: d.name, from: 2 });
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* -------------------- 列表页装配（走公共框架 LP.listPage） --------------------
       本模块原先自带一份 listPage（无 search-table-divider、表头行高 44/行 48、无分页、无列设置），
       是全工程唯一没迁到 LP 的模块，样式问题都出在这。现全部交给 LP：
         tree    对象 {title, head, nodes}
         search  字段数组（LP.searchHtml 口径，select 要 type:'select'）
         colset  研发 Masking/index.vue 的 BusinessI18nTable 传了 column-setting，必须给齿轮
         rowOps  返回按钮 HTML（LP 默认编辑/删除，本页 4 个按钮且详情/启停走 cfg.op）
         noOps   WAF 防护策略列表无操作列时才为 true（本页恒有） */
    var cfg = {
      S: S,
      /* 必须用访问器：cfg 在模块加载时就建好了，写成 tree: treeCfg() 会把
         「脱敏策略」那一刻的 head（空）永久冻结，切到脱敏规则后树头也出不来图标。
         cols / search 同理，都要按当前 root 现取。 */
      get tree() { return treeCfg(); },
      get cols() { return cols(); },
      get search() { return searchFields(); },
      onNode: function (k, host) { return onNode(k, host); },
      addText: '新增',
      opsW: 160,
      opsMax: 3,
      rowOps: opsHtml,
      rows: function () {
        if (S.root === 'rule') return S.cls ? RULES.filter(function (r) { return r.cat === clsName(S.cls); }) : RULES;
        if (S.root === 'mask') return ALGOS;
        return D().desen;
      },
      match: function (r, F) {
        if (F.name && String(r.name).indexOf(F.name) < 0) return false;
        if (S.root === 'strategy') {
          if (F.detail && String(r.detail || '').indexOf(F.detail) < 0) return false;
          return true;
        }
        if (S.root === 'rule') {
          if (F.level && String(r.level) !== String({ '高敏': 1, '中敏': 2, '低敏': 3 }[F.level])) return false;
          if (F.rule_tag && String(r.tag).indexOf(F.rule_tag) < 0) return false;
          if (F.id && String(r.id).indexOf(F.id) < 0) return false;
          return true;
        }
        if (F.mask_type && String(r.type) !== String({ '固定字符': 1, '指定数值': 2, '运算数值': 3 }[F.mask_type])) return false;
        if (F.code && String(r.code).indexOf(F.code) < 0) return false;
        return true;
      },
      remove: function (ids) {
        var list = S.root === 'rule' ? RULES : S.root === 'mask' ? ALGOS : D().desen;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: function (row, host) {
        if (S.root === 'rule') return ruleDrawer(row, host, S.cls);
        if (S.root === 'mask') return algoDrawer(row, host);
        return strategyDrawer(row, host);
      },
      /* 行操作 kind：LP 已接管 edit / del（含内置项 disabled 判定在 opsHtml 里给 disabled 属性），
         这里只接「详情 / 启停」两个私有动作 */
      op: function (kind, r, host) {
        if (kind === 'detail') return S.root === 'rule' ? ruleDetail(r) : algoDetail(r);
        if (kind === 'toggle') {
          UI.confirm({
            title: r.st === 1 ? '确认禁用?' : '确认启用?',
            text: '将' + (r.st === 1 ? '禁用' : '启用') + '脱敏规则「' + r.name + '」。',
            okText: r.st === 1 ? '禁用' : '启用',
            onOk: function () {
              r.st = r.st === 1 ? 2 : 1;
              UI.toast('操作成功', 'success');
              listPage(host, cfg);
            }
          });
          return;
        }
        if (kind === 'del') {
          UI.confirm({
            title: '提示', text: '确认删除「' + (r.name || '') + '」?', tone: 'warn',
            onOk: function () { cfg.remove([r.id]); UI.toast('删除成功', 'success'); listPage(host, cfg); }
          });
        }
      },
      /* 树节点：'strategy'/'rule'/'mask' 与 'cls:<分类id>' 同一入口（见 decorate 的委托） */
    };
    /* 树节点切换本页不走 LP 的 S.node（三棵树的数据源与列完全不同），
       在 host 上补一层：点节点 → 改写 S.root/S.cls → 整页重绘。 */
    function decorate(host) {
      var ga = host.querySelector('[data-dm-group-add]');
      if (ga) ga.onclick = function (e) { e.stopPropagation(); groupDialog(host); };
      var gd = host.querySelector('[data-dm-group-del]');
      if (gd) gd.onclick = function (e) {
        e.stopPropagation();
        if (!S.cls) return UI.toast('请先选择要删除的数据分类', 'warning');
        var c = CLASSES.filter(function (x) { return x.id === S.cls; })[0];
        if (!c) return UI.toast('请先选择要删除的数据分类', 'warning');
        if (c.from === 1) return UI.toast('内置数据分类不可删除', 'warning');
        UI.confirm({
          title: '提示', text: '确认删除「' + c.name + '」?', tone: 'warn',
          onOk: function () {
            CLASSES = CLASSES.filter(function (x) { return x.id !== S.cls; });
            S.cls = ''; UI.toast('操作成功', 'success'); render2(host);
          }
        });
      };
    }
    function render2(host) {
      /* 左树当前节点：规则分类选中时挂 cls:id，否则挂 root 本身 */
      S.node = S.root === 'rule' && S.cls ? 'cls:' + S.cls : S.root;
      listPage(host, cfg);
      decorate(host);
    }

    window.PAGES[ROUTE] = {
      title: '数据脱敏',
      render: function (host) {
        /* 清掉上一页挂在 host 上的委托（LP 的绑定也会重新挂，靠 host.__lpHandler 兜底） */
        host.onclick = null;
        host.__lpHandler = null;
        render2(host);
      }
    };
  })();

  /* ==========================================================================
     7. WAF防护（/strategy/flow/waf）
     事实源：Strategy/Flow/Waf/index.vue + ProtectEdit.vue + RuleEdit.vue
             + RuleDetail.vue + GlobalWafEdit.vue
       · 左树：WAF防护策略 / WAF规则库（展开后挂全部规则分类）
       · 树头：非防护策略节点显示 新增/编辑/删除 分类图标（规则库根节点 edit/del 置灰）
       · 防护策略列：策略名称/策略描述/高危/中危/低危/规则级别（+原型「被应用引用」）
       · 规则库列（8 列）：规则ID/规则名称/规则描述/规则分类/攻击信息/规则级别/危险等级/状态
       · 规则库搜索（6 项）：规则ID/规则名称/规则描述/规则级别/危险等级/规则状态
       · 行操作：防护策略 编辑/删除；规则库 详情/编辑/删除/禁用|启用
         （内置规则 rule_from===1：编辑、删除 disabled）
       · 防护策略抽屉 650：基本信息/执行效力/检查范围/规则清单
       · 规则抽屉 550：基本信息/规则内容（动态检查点）/命中处置
       · 规则详情 3 卡只读，页脚「返回」；全局WAF 抽屉 500
       · 操作列宽：防护策略 110 / 规则库 160（研发 :operation-width）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/flow/waf';
    var S = { F: {}, page: 1, size: 10, node: 'protect' };

    var ACTION = { 0: ['阻断', 'danger'], 1: ['放行', 'success'] };
    var PLEVEL = { 1: ['一级', 'success'], 2: ['二级', 'info'], 3: ['三级', 'warning'], 4: ['四级', 'danger'] };
    var DANGER = { 1: ['高危', 'danger'], 2: ['中危', 'warning'], 3: ['低危', 'info'] };
    var LEVEL_OPTS = [
      [1, '一级，核心规则，几乎不会触发误报'],
      [2, '二级，附加规则，在RL1之外运行，可能产生误报'],
      [3, '三级，附加某些专门攻击检查，可能产生更多误报'],
      [4, '四级，检测几乎所有攻击，但也会产生大量误报']
    ];
    /* 检查点：规则数据里出现的 CP_01/02/04/05/09/11/13 + 研发 RuleEdit 数值型 CP_06/12/14 */
    var CP_LIST = [
      { code: 'CP_01', desc: '请求方法' },
      { code: 'CP_02', desc: '请求URI' },
      { code: 'CP_04', desc: '请求体' },
      { code: 'CP_05', desc: '请求参数' },
      { code: 'CP_06', desc: '请求体长度' },
      { code: 'CP_09', desc: '会话标识' },
      { code: 'CP_11', desc: 'HTTP请求头' },
      { code: 'CP_12', desc: '响应体长度' },
      { code: 'CP_13', desc: '响应体' },
      { code: 'CP_14', desc: '响应头长度' }
    ];
    var NUMERIC_CPS = ['CP_06', 'CP_12', 'CP_14'];
    var MATCH_TEXT = { 0: '正则匹配', 1: '整数大于', 2: '整数等于', 3: '忽略字母大小写匹配' };

    function rules() { return D().wafRules || []; }
    function cats() { return D().wafCats || []; }
    function isRules() { return S.node !== 'protect'; }
    function catOf() { return S.node.indexOf('cat:') === 0 ? S.node.slice(4) : ''; }
    function currentCat() {
      var id = catOf();
      if (!id) return null;
      return cats().filter(function (c) { return String(c.id) === String(id); })[0] || null;
    }
    function cpDesc(code) {
      var c = CP_LIST.filter(function (x) { return x.code === code; })[0];
      return c ? c.desc : '';
    }
    function isPosInt(v) { return /^\d+$/.test(String(v)) && Number(v) >= 1 && Number(v) <= 1024; }
    function closePops() {
      document.querySelectorAll('.waf-pop').forEach(function (n) { n.remove(); });
    }
    /* 规则分类 → ProtectEdit 规则清单行（class_type 分类 + 该分类下规则） */
    function catEntry(c) {
      var rs = rules().filter(function (r) { return r.class_id === c.id; });
      return {
        id: c.id, name: c.name, rule_num: rs.length,
        rule: rs.map(function (r) {
          return {
            id: r.id, name: r.name, paranoia_level: r.paranoia_level,
            level: r.level, state: r.state, enable: r.state === 1 ? 1 : 2
          };
        })
      };
    }

    /* ---------------------------- 左树 ---------------------------- */
    function headHtml() {
      if (S.node === 'protect') return '';
      var off = S.node === 'rules' ? ' is-off' : '';
      return '<span class="tree-acts">'
        + '<span class="tree-ico" data-lp-tree-act="add" title="新增规则分类">' + sagIcon('plus', 15) + '</span>'
        + '<span class="tree-ico' + off + '" data-lp-tree-act="edit" title="编辑规则分类">' + sagIcon('edit', 15) + '</span>'
        + '<span class="tree-ico' + off + '" data-lp-tree-act="del" title="删除规则分类">' + sagIcon('del', 15) + '</span>'
        + '</span>';
    }

    var cfg = {
      S: S, addText: '新增',
      keepNode: true,
      delText: '确认删除?',
      /* 研发 BusinessI18nTable 未传 column-setting */
      colset: false,
      /* 研发 :operation-width：防护策略 110 / 规则库 160 */
      get opsW() { return isRules() ? 160 : 110; },
      cols: function () {
        if (!isRules()) {
          return [
            { t: '策略名称', w: 180, render: function (r) { return esc(r.name); } },
            { t: '策略描述', w: 280, render: function (r) { return '<span class="ellipsis" style="display:block" title="' + esc(r.detail || '') + '">' + esc(r.detail || '') + '</span>'; } },
            { t: '高危', w: 80, render: function (r) { return tag(ACTION[r.high_action][0], ACTION[r.high_action][1]); } },
            { t: '中危', w: 80, render: function (r) { return tag(ACTION[r.mid_action][0], ACTION[r.mid_action][1]); } },
            { t: '低危', w: 80, render: function (r) { return tag(ACTION[r.low_action][0], ACTION[r.low_action][1]); } },
            { t: '规则级别', w: 100, render: function (r) { return tag(PLEVEL[r.paranoia_level][0], PLEVEL[r.paranoia_level][1]); } },
            { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('waf', r.name)); } }
          ];
        }
        return [
          { t: '规则ID', w: 100, render: function (r) { return '<span class="mono">' + esc(r.id == null ? '--' : r.id) + '</span>'; } },
          { t: '规则名称', w: 170, render: function (r) { return esc(r.name); } },
          { t: '规则描述', w: 220, render: function (r) { return r.detail ? '<span class="ellipsis" style="display:block" title="' + esc(r.detail) + '">' + esc(r.detail) + '</span>' : '<span class="st-ref is-none">--</span>'; } },
          { t: '规则分类', w: 150, render: function (r) { return esc(r.class_name || ''); } },
          { t: '攻击信息', w: 180, render: function (r) { return r.msg ? '<span class="ellipsis" style="display:block" title="' + esc(r.msg) + '">' + esc(r.msg) + '</span>' : '<span class="st-ref is-none">--</span>'; } },
          { t: '规则级别', w: 100, align: 'center', render: function (r) { return tag(PLEVEL[r.paranoia_level][0], PLEVEL[r.paranoia_level][1]); } },
          { t: '危险等级', w: 100, align: 'center', render: function (r) { return tag(DANGER[r.level][0], DANGER[r.level][1]); } },
          { t: '状态', w: 80, align: 'center', render: function (r) { return r.state === 1 ? tag('√', 'success') : tag('×', 'danger'); } }
        ];
      },
      rowOps: function (r) {
        if (!isRules()) {
          return '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
            + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>';
        }
        var builtin = r.rule_from === 1;
        return '<button class="el-button is-text" data-lp-op="detail">详情</button>'
          + '<button class="el-button is-text" data-lp-op="edit"' + (builtin ? ' disabled title="系统内置规则不可编辑"' : '') + '>编辑</button>'
          + '<button class="el-button is-text is-danger-text" data-lp-op="del"' + (builtin ? ' disabled title="系统内置规则不可删除"' : '') + '>删除</button>'
          + (r.state === 1
            ? '<button class="el-button is-text" data-lp-op="disable">禁用</button>'
            : '<button class="el-button is-text" data-lp-op="enable">启用</button>');
      },
      op: function (kind, r, host) {
        if (kind === 'detail') return wafRuleDetail(r);
        if (kind === 'disable' || kind === 'enable') {
          r.state = kind === 'enable' ? 1 : 2;
          UI.toast('操作成功', 'success');
          listPage(host, cfg);
        }
      },
      get extraRight() {
        return isRules() ? '' : '<button class="el-button" data-lp-extra>全局WAF</button>';
      },
      extra: function () { wafGlobalDrawer(); },
      /* 搜索：防护策略 2 项 / 规则库 6 项（Waf/index.vue protectSearch / rulesSearch） */
      get search() {
        if (!isRules()) {
          return [{ k: 'name', ph: '请输入策略名称' }, { k: 'detail', ph: '请输入策略描述' }];
        }
        return [
          { k: 'id', ph: '请输入规则ID' },
          { k: 'name', ph: '请输入规则名称' },
          { k: 'detail', ph: '请输入规则描述' },
          { k: 'paranoia_level', ph: '请选择规则级别', type: 'select', opts: ['一级', '二级', '三级', '四级'] },
          { k: 'level', ph: '请选择危险等级', type: 'select', opts: ['高危', '中危', '低危'] },
          { k: 'state', ph: '请选择规则状态', type: 'select', opts: ['启用', '禁用'] }
        ];
      },
      get tree() {
        var nodes = [
          { k: 'protect', t: 'WAF防护策略', count: (D().waf || []).length },
          { k: 'rules', t: 'WAF规则库', count: rules().length, caret: true }
        ];
        cats().forEach(function (c) {
          nodes.push({
            k: 'cat:' + c.id, t: c.name, depth: 1,
            count: rules().filter(function (r) { return r.class_id === c.id; }).length
          });
        });
        return { title: '防护策略', head: headHtml(), nodes: nodes };
      },
      treeAct: function (act, host) {
        if (S.node === 'protect') return;
        if (act === 'add') return openCatDialog(host);
        if (act === 'edit') {
          if (S.node === 'rules') return UI.toast('请选择规则分类后再进行编辑！', 'warning');
          var c = currentCat();
          if (c && c.class_type === 1) return UI.toast('系统默认规则分类不可编辑！', 'error');
          return openCatDialog(host, c);
        }
        if (act === 'del') {
          if (S.node === 'rules') return UI.toast('请选择规则分类后再删除！', 'warning');
          var c2 = currentCat();
          if (c2 && c2.class_type === 1) return UI.toast('系统默认规则分类不可删除！', 'error');
          return deleteCategory(host, c2);
        }
      },
      rows: function () {
        if (!isRules()) return D().waf || [];
        var cid = catOf();
        return cid ? rules().filter(function (r) { return String(r.class_id) === String(cid); }) : rules();
      },
      match: function (r, F) {
        if (!isRules()) {
          if (F.name && String(r.name).indexOf(F.name) < 0) return false;
          if (F.detail && String(r.detail || '').indexOf(F.detail) < 0) return false;
          return true;
        }
        if (F.id && String(r.id).indexOf(F.id) < 0) return false;
        if (F.name && String(r.name).indexOf(F.name) < 0) return false;
        if (F.detail && String(r.detail || '').indexOf(F.detail) < 0) return false;
        if (F.paranoia_level && (!PLEVEL[r.paranoia_level] || PLEVEL[r.paranoia_level][0] !== F.paranoia_level)) return false;
        if (F.level && (!DANGER[r.level] || DANGER[r.level][0] !== F.level)) return false;
        if (F.state && (r.state === 1 ? '启用' : '禁用') !== F.state) return false;
        return true;
      },
      remove: function (ids) {
        var list = isRules() ? rules() : (D().waf || []);
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: function (row, host) {
        if (isRules()) {
          if (row && row.id != null) return ruleDrawer(row, host);
          return ruleDrawer(null, host);
        }
        return protectDrawer(row, host);
      }
    };

    /* ---------------------------- 规则分类弹窗（500） ---------------------------- */
    function openCatDialog(host, cur) {
      var isEdit = !!cur;
      var title = isEdit ? '编辑规则分类' : '新增规则分类';
      UI.dialog({
        title: title, width: 500,
        body: '<div class="waf-cat-dialog">'
          + SF.field('分类名称',
            isEdit
              ? '<input class="wz-inp" data-cat-name disabled value="' + esc(cur.name) + '">'
              : '<span class="wz-inp-count"><input class="wz-inp" data-cat-name maxlength="20" placeholder="请输入WAF规则分类名称" value=""><i class="wz-count">0/20</i></span>',
            { required: !isEdit })
          + '</div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
        onMount: function (box) {
          var inp = box.querySelector('[data-cat-name]');
          if (inp && !isEdit) {
            inp.oninput = function () {
              var c = box.querySelector('.wz-count');
              if (c) c.textContent = inp.value.length + '/20';
            };
          }
        },
        onOk: function (box) {
          var inp = box.querySelector('[data-cat-name]');
          var v = inp ? inp.value.trim() : '';
          if (!isEdit && !v) { UI.toast('请输入WAF规则分类名称', 'error'); return false; }
          if (isEdit) {
            UI.toast('操作成功', 'success');
          } else {
            var mx = cats().reduce(function (m, c) { return Math.max(m, Number(c.id) || 0); }, 0);
            cats().push({ id: mx + 1, name: v, class_type: 2 });
            UI.toast('操作成功', 'success');
          }
          listPage(host, cfg);
          return true;
        }
      });
    }

    function deleteCategory(host, c) {
      if (!c) return UI.toast('请选择规则分类后再删除！', 'warning');
      UI.confirm({
        title: '提示', text: '确认删除已选中规则分类吗？', tone: 'warn',
        onOk: function () {
          var list = cats();
          var i = list.indexOf(c);
          if (i > -1) list.splice(i, 1);
          S.node = 'protect';
          UI.toast('操作成功', 'success');
          listPage(host, cfg);
        }
      });
    }

    /* ---------------------------- 防护策略抽屉（650） ---------------------------- */
    function protectDrawer(row, host) {
      var isEdit = !!(row && row.id);
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        name: '', detail: '', high_action: 0, mid_action: 0, low_action: 1,
        paranoia_level: '', request_body_enable: 1, response_body_enable: 1,
        request_len: '', request_len_nofile: '', response_len: '',
        req_check_level: 3, response_check_level: 3, rule_class: []
      };
      if (isEdit) {
        if (d.request_len === 0 || d.request_len == null) d.request_len = d.request_len == null ? 1024 : '';
        if (d.request_len_nofile === 0 || d.request_len_nofile == null) d.request_len_nofile = d.request_len_nofile == null ? 1024 : '';
        if (d.response_len === 0 || d.response_len == null) d.response_len = d.response_len == null ? 1024 : '';
        if (d.request_body_enable == null) d.request_body_enable = 1;
        if (d.response_body_enable == null) d.response_body_enable = 1;
        if (d.req_check_level == null) d.req_check_level = 3;
        if (d.response_check_level == null) d.response_check_level = 3;
      }
      d.rule_class = d.rule_class || [];
      d.rule_class.forEach(function (c) {
        c.rule = c.rule || [];
        if (c.rule_num == null) c.rule_num = c.rule.length;
      });
      var pick = [];
      var expanded = {};
      var root;

      function pickLabel() {
        if (!pick.length) return '请选择WAF规则添加到规则清单';
        return pick.map(function (id) {
          var c = cats().filter(function (x) { return x.id === id; })[0];
          return c ? c.name : '';
        }).filter(Boolean).join('、');
      }

      function ruleClassTable() {
        var h = '<table class="waf-rule-class-table"><colgroup><col style="width:36px"><col><col style="width:100px"><col style="width:90px"></colgroup>'
          + '<thead><tr><th></th><th>WAF规则类别</th><th style="text-align:right">规则数量</th><th>操作</th></tr></thead><tbody>';
        if (!d.rule_class.length) {
          h += '<tr><td colspan="4" class="waf-empty-cell">暂无数据</td></tr>';
        } else {
          d.rule_class.forEach(function (c, i) {
            var open = !!expanded[i];
            var num = c.rule_num != null ? c.rule_num : (c.rule || []).length;
            h += '<tr class="waf-cat-row">'
              + '<td class="waf-expand-cell"><span class="waf-expand' + (open ? '' : ' is-closed') + '" data-waf-expand="' + i + '">' + sagIcon('arrow_down', 12) + '</span></td>'
              + '<td>' + esc(c.name) + '</td>'
              + '<td class="waf-num">' + esc(num) + '</td>'
              + '<td><button type="button" class="el-button is-text is-danger-text" data-waf-cat-del="' + i + '">删除</button></td>'
              + '</tr>';
            if (open) {
              var rs = c.rule || [];
              var inner = '<table class="waf-mini-table"><thead><tr><th>规则ID</th><th>规则名称</th><th>规则级别</th><th>危险等级</th><th>操作</th></tr></thead><tbody>';
              if (!rs.length) inner += '<tr><td colspan="5" class="waf-empty-cell">暂无数据</td></tr>';
              rs.forEach(function (r, j) {
                var dis = r.state === 2;
                var label = r.enable === 1 ? '禁用' : '启用';
                inner += '<tr>'
                  + '<td class="mono">' + esc(r.id) + '</td>'
                  + '<td>' + esc(r.name) + '</td>'
                  + '<td>' + esc(PLEVEL[r.paranoia_level] ? PLEVEL[r.paranoia_level][0] : r.paranoia_level) + '</td>'
                  + '<td>' + esc(DANGER[r.level] ? DANGER[r.level][0] : r.level) + '</td>'
                  + '<td><button type="button" class="el-button is-text" data-waf-rule-toggle="' + i + '|' + j + '"'
                  + (dis ? ' disabled' : '') + '>' + label + '</button></td>'
                  + '</tr>';
              });
              inner += '</tbody></table>';
              h += '<tr class="waf-expand-row"><td colspan="4"><div class="waf-rule-expand">' + inner + '</div></td></tr>';
            }
          });
        }
        return h + '</tbody></table>';
      }

      function bodyHtml() {
        var nameCtl = isEdit
          ? '<input class="wz-inp" data-f="name" disabled value="' + esc(d.name) + '">'
          : SF.inpCount(d, 'name', '请输入策略名称', 20);
        var descCtl = isEdit
          ? '<textarea class="wz-area" data-f="detail" rows="3" disabled>' + esc(d.detail || '') + '</textarea>'
          : SF.areaCount(d, 'detail', '请输入策略描述', 200);
        var bodyOff = Number(d.request_body_enable) !== 1;
        var respOff = Number(d.response_body_enable) !== 1;

        var basic = SF.card('基本信息',
          SF.field('策略名称', nameCtl, { required: true })
          + SF.field('策略描述', descCtl));

        var effect = SF.card('执行效力',
          SF.field('高危', SF.sel(d, 'high_action', [[0, '阻断'], [1, '放行']], '请选择'), { required: true })
          + SF.field('中危', SF.sel(d, 'mid_action', [[0, '阻断'], [1, '放行']], '请选择'), { required: true })
          + SF.field('低危', SF.sel(d, 'low_action', [[0, '阻断'], [1, '放行']], '请选择'), { required: true }));

        var scope = SF.card('检查范围',
          SF.field('规则级别', SF.sel(d, 'paranoia_level', LEVEL_OPTS, '请选择规则级别'), { required: true })
          + '<div class="el-form-item waf-body-chk"><div class="el-form-item__content">'
          + '<label class="wz-check"><input type="checkbox" data-waf-cb="request_body_enable"'
          + (Number(d.request_body_enable) === 1 ? ' checked' : '') + '><i></i>开启请求BODY（RequestBody）检查</label></div></div>'
          + SF.field('含文件大小限制(MB)', '<input class="wz-inp" data-f="request_len" maxlength="4" placeholder="请输入含文件请求BODY最大长度" value="' + esc(d.request_len) + '"' + (bodyOff ? ' disabled' : '') + '>')
          + SF.field('不含文件大小限制(MB)', '<input class="wz-inp" data-f="request_len_nofile" maxlength="4" placeholder="请输入不含文件请求BODY最大长度" value="' + esc(d.request_len_nofile) + '"' + (bodyOff ? ' disabled' : '') + '>')
          + SF.field('危险等级', SF.sel(d, 'req_check_level', [[1, '高危'], [2, '中危'], [3, '低危']], '请选择危险等级'), { required: true })
          + '<div class="el-form-item waf-body-chk"><div class="el-form-item__content">'
          + '<label class="wz-check"><input type="checkbox" data-waf-cb="response_body_enable"'
          + (Number(d.response_body_enable) === 1 ? ' checked' : '') + '><i></i>开启响应BODY（ResponseBody）检查</label></div></div>'
          + SF.field('含文件大小限制(MB)', '<input class="wz-inp" data-f="response_len" maxlength="4" placeholder="请输入含文件响应BODY最大长度" value="' + esc(d.response_len) + '"' + (respOff ? ' disabled' : '') + '>')
          + SF.field('危险等级', SF.sel(d, 'response_check_level', [[1, '高危'], [2, '中危'], [3, '低危']], '请选择危险等级'), { required: true }));

        var ruleList = SF.card('规则清单',
          '<div class="waf-rule-select-row">'
          + '<div class="waf-rule-picker">'
          + '<span class="el-select waf-rule-picker-trigger" data-waf-rule-trigger><span class="el-select__wrapper">'
          + '<span class="el-select__placeholder' + (pick.length ? ' has-value' : '') + '">' + esc(pickLabel()) + '</span>'
          + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span>'
          + '</span></span></div>'
          + '<button type="button" class="el-button el-button--primary" data-waf-rule-add' + (pick.length ? '' : ' disabled') + '>添加</button>'
          + '</div>'
          + ruleClassTable());

        return '<div id="wafProtectRoot">' + basic + effect + scope + ruleList + '</div>';
      }

      function openRulePop() {
        closePops();
        var trigger = root.querySelector('[data-waf-rule-trigger]');
        if (!trigger) return;
        var pop = document.createElement('div');
        pop.className = 'el-select-dropdown waf-pop waf-rule-pop';
        pop.style.position = 'fixed';
        pop.style.zIndex = '3200';
        pop.style.maxHeight = '260px';
        pop.style.overflowY = 'auto';
        var existing = d.rule_class.map(function (c) { return c.id; });
        pop.innerHTML = cats().map(function (c) {
          var dis = existing.some(function (id) { return String(id) === String(c.id); });
          var on = pick.indexOf(c.id) > -1;
          var num = rules().filter(function (r) { return r.class_id === c.id; }).length;
          return '<label class="waf-rule-opt' + (dis ? ' is-disabled' : '') + '">'
            + '<input type="checkbox" data-waf-pick="' + c.id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><i></i>'
            + '<span class="waf-rule-opt-name">' + esc(c.name) + '</span>'
            + '<span class="waf-rule-opt-num">' + num + '</span></label>';
        }).join('');
        document.body.appendChild(pop);
        var rect = trigger.getBoundingClientRect();
        pop.style.left = rect.left + 'px';
        pop.style.width = Math.max(260, rect.width) + 'px';
        pop.style.top = (rect.bottom + 4) + 'px';
        pop.querySelectorAll('[data-waf-pick]').forEach(function (cb) {
          cb.onchange = function () {
            var id = +cb.getAttribute('data-waf-pick');
            if (cb.checked) { if (pick.indexOf(id) < 0) pick.push(id); }
            else pick = pick.filter(function (x) { return x !== id; });
            var ph = root.querySelector('[data-waf-rule-trigger] .el-select__placeholder');
            if (ph) { ph.textContent = pickLabel(); ph.classList.toggle('has-value', !!pick.length); }
            var addBtn = root.querySelector('[data-waf-rule-add]');
            if (addBtn) addBtn.disabled = !pick.length;
          };
        });
        setTimeout(function () {
          document.addEventListener('click', function off(ev) {
            if (!pop.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-waf-rule-trigger]'))) {
              pop.remove(); document.removeEventListener('click', off);
            }
          });
        }, 0);
      }

      var body = bodyHtml();

      UI.drawer({
        title: isEdit ? '编辑WAF策略' : '新增WAF策略',
        width: 650, bodyClass: 'has-cards', body: body,
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-waf-protect-save>保存</button>',
        onCancel: function () { closePops(); },
        onMount: function (box, close) {
          root = box.querySelector('#wafProtectRoot');

          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              var sync = function () {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              };
              el.oninput = sync;
              el.onchange = sync;
            });
            root.querySelectorAll('[data-waf-cb]').forEach(function (cb) {
              cb.onchange = function () {
                d[cb.getAttribute('data-waf-cb')] = cb.checked ? 1 : 2;
                closePops();
                paint();
              };
            });
            var trigger = root.querySelector('[data-waf-rule-trigger]');
            if (trigger) trigger.onclick = function (e) { e.stopPropagation(); openRulePop(); };
            var addBtn = root.querySelector('[data-waf-rule-add]');
            if (addBtn) addBtn.onclick = function () {
              var existing = d.rule_class.map(function (c) { return c.id; });
              var wanted = pick.slice();
              var newIds = wanted.filter(function (id) {
                return !existing.some(function (x) { return String(x) === String(id); });
              });
              if (newIds.length < wanted.length) UI.toast('部分WAF规则已在清单中，已自动过滤', 'warning');
              if (!newIds.length) return UI.toast('请勿重复添加WAF规则', 'warning');
              newIds.forEach(function (id) {
                var c = cats().filter(function (x) { return x.id === id; })[0];
                if (c) d.rule_class.push(catEntry(c));
              });
              pick = [];
              closePops();
              paint();
            };
            root.querySelectorAll('[data-waf-expand]').forEach(function (n) {
              n.onclick = function () {
                var i = +n.getAttribute('data-waf-expand');
                expanded[i] = !expanded[i];
                closePops();
                paint();
              };
            });
            root.querySelectorAll('[data-waf-cat-del]').forEach(function (btn) {
              btn.onclick = function () {
                var i = +btn.getAttribute('data-waf-cat-del');
                var c = d.rule_class[i];
                if (!c) return;
                UI.confirm({
                  title: '提示', text: '确认删除' + c.name + '?', tone: 'warn',
                  onOk: function () {
                    d.rule_class.splice(i, 1);
                    expanded = {};
                    closePops();
                    paint();
                  }
                });
              };
            });
            root.querySelectorAll('[data-waf-rule-toggle]').forEach(function (btn) {
              btn.onclick = function () {
                var p = btn.getAttribute('data-waf-rule-toggle').split('|');
                var c = d.rule_class[+p[0]];
                var r = c && c.rule && c.rule[+p[1]];
                if (!r || r.state === 2) return;
                r.enable = r.enable === 1 ? 2 : 1;
                closePops();
                paint();
              };
            });
          }

          function paint() {
            root.innerHTML = bodyHtml().replace(/^<div id="wafProtectRoot">/, '').replace(/<\/div>$/, '');
            bind();
          }

          bind();

          box.querySelector('[data-waf-protect-save]').onclick = function () {
            if (!d.name) return UI.toast('请输入策略名称', 'error');
            if (d.high_action === '' || d.high_action == null) return UI.toast('请选择', 'error');
            if (d.mid_action === '' || d.mid_action == null) return UI.toast('请选择', 'error');
            if (d.low_action === '' || d.low_action == null) return UI.toast('请选择', 'error');
            if (d.paranoia_level === '' || d.paranoia_level == null) return UI.toast('请选择规则级别', 'error');
            if (Number(d.request_body_enable) === 1) {
              if (d.request_len === '' || d.request_len == null) return UI.toast('请输入含文件请求BODY最大长度', 'error');
              if (!isPosInt(d.request_len)) return UI.toast('请输入1-1024MB之间的整数', 'error');
              if (d.request_len_nofile === '' || d.request_len_nofile == null) return UI.toast('请输入不含文件请求BODY最大长度', 'error');
              if (!isPosInt(d.request_len_nofile)) return UI.toast('请输入1-1024MB之间的整数', 'error');
            }
            if (d.req_check_level === '' || d.req_check_level == null) return UI.toast('请选择危险等级', 'error');
            if (Number(d.response_body_enable) === 1) {
              if (d.response_len === '' || d.response_len == null) return UI.toast('请输入含文件响应BODY最大长度', 'error');
              if (!isPosInt(d.response_len)) return UI.toast('请输入1-1024MB之间的整数', 'error');
            }
            if (d.response_check_level === '' || d.response_check_level == null) return UI.toast('请选择危险等级', 'error');
            if (!d.rule_class.length) return UI.toast('请至少添加一条规则', 'warning');

            var payload = JSON.parse(JSON.stringify(d));
            ['high_action', 'mid_action', 'low_action', 'paranoia_level', 'req_check_level', 'response_check_level'].forEach(function (k) {
              payload[k] = Number(payload[k] || 0);
            });
            payload.request_body_enable = Number(payload.request_body_enable || 1);
            payload.response_body_enable = Number(payload.response_body_enable || 1);
            payload.request_len = Number(payload.request_len || 0);
            payload.request_len_nofile = Number(payload.request_len_nofile || 0);
            payload.response_len = Number(payload.response_len || 0);
            payload.rule_class = (payload.rule_class || []).map(function (c) {
              return { id: c.id, name: c.name, rule_num: c.rule_num != null ? c.rule_num : (c.rule || []).length, rule: c.rule || [] };
            });

            var list = D().waf || [];
            if (payload.id) {
              var idx = -1;
              for (var i = 0; i < list.length; i++) if (list[i].id === payload.id) { idx = i; break; }
              if (idx > -1) list[idx] = payload; else list.unshift(payload);
            } else {
              payload.id = 'waf-' + Date.now();
              list.unshift(payload);
            }
            UI.toast('保存成功', 'success');
            closePops();
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ---------------------------- 规则抽屉（550） ---------------------------- */
    function ruleDrawer(row, host) {
      var isEdit = !!(row && row.id != null);
      var d = isEdit ? JSON.parse(JSON.stringify(row)) : {
        id: undefined, name: '', class_id: catOf() ? +catOf() : '', paranoia_level: '',
        state: 1, detail: '', level: 3, msg: '',
        waf_checks: [{ check_point_codes: '', expression: '', head_key: '', match_type: '', id: 0, rule_waf_id: 0 }]
      };
      if (!d.waf_checks || !d.waf_checks.length) {
        d.waf_checks = [{ check_point_codes: '', expression: '', head_key: '', match_type: '', id: 0, rule_waf_id: 0 }];
      }
      if (d.state == null) d.state = 1;
      if (d.level == null) d.level = 3;
      var isReadOnly = isEdit && d.edit_enable === 1;
      var openMap = {};
      d.waf_checks.forEach(function (_, i) { openMap[i] = true; });
      var root;

      function matchOpts(cp) {
        if (NUMERIC_CPS.indexOf(cp) > -1) {
          return [[0, '正则匹配'], [1, '整数大于'], [2, '整数等于']];
        }
        return [[0, '正则匹配'], [3, '忽略字母大小写匹配']];
      }
      function selWithPh(k, opts, ph, cur, attr) {
        var s = '<select class="wz-sel" ' + (attr || ('data-f="' + k + '"')) + '>';
        s += '<option value=""' + (cur === '' || cur == null ? ' selected' : '') + '>' + esc(ph) + '</option>';
        opts.forEach(function (o) {
          s += '<option value="' + esc(o[0]) + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
        });
        return s + '</select>';
      }

      function cpCard(c, i) {
        var cp = c.check_point_codes || '';
        var open = openMap[i] !== false;
        var cpOpts = CP_LIST.map(function (x) { return [x.code, x.code + ' ' + x.desc]; });
        var head = '<div class="waf-cp-head"><div class="waf-cp-head-row">'
          + '<label class="el-form-item__label waf-cp-label"><span class="waf-star">*</span>检查点</label>'
          + selWithPh('', cpOpts, '请选择检查点', cp, 'class="wz-sel waf-cp-sel" data-waf-cp="' + i + '"')
          + (d.waf_checks.length > 1 && !isReadOnly
            ? '<span class="waf-cp-del" data-waf-cp-del="' + i + '" title="删除检查点">' + sagIcon('del', 15) + '</span>' : '')
          + '<span class="waf-cp-arrow' + (open ? '' : ' is-closed') + '" data-waf-cp-toggle="' + i + '">' + sagIcon('arrow_down', 12) + '</span>'
          + '</div></div>';
        var body = '<div class="waf-cp-body"' + (open ? '' : ' style="display:none"') + '>'
          + SF.field('匹配方式', selWithPh('', matchOpts(cp), '请选择匹配方式', c.match_type == null ? '' : c.match_type,
            'class="wz-sel" data-waf-mt="' + i + '"'), { required: true })
          + (cp === 'CP_11'
            ? SF.field('HTTP头关键字', '<input class="wz-inp" data-waf-head="' + i + '" maxlength="50" placeholder="请输入http头关键字" value="' + esc(c.head_key || '') + '">', { required: true })
            : '')
          + SF.field('值或表达式', '<input class="wz-inp" data-waf-expr="' + i + '" maxlength="1024" placeholder="请输入值或表达式" value="' + esc(c.expression || '') + '">', { required: true })
          + '</div>';
        return '<div class="waf-cp-card">' + head + body + '</div>';
      }

      function bodyHtml() {
        var nameCtl = isEdit
          ? '<input class="wz-inp" data-f="name" disabled value="' + esc(d.name) + '">'
          : SF.inpCount(d, 'name', '请输入规则名称', 20);
        var descCtl = isEdit
          ? '<textarea class="wz-area" data-f="detail" rows="3" disabled>' + esc(d.detail || '') + '</textarea>'
          : SF.areaCount(d, 'detail', '请输入规则描述', 200);
        var msgCtl = isEdit
          ? '<textarea class="wz-area" data-f="msg" rows="3" disabled>' + esc(d.msg || '') + '</textarea>'
          : SF.areaCount(d, 'msg', '请输入命中规则后攻击信息格式', 200);

        var basic = SF.card('基本信息',
          SF.field('规则名称', nameCtl, { required: true })
          + SF.field('规则分类', SF.sel(d, 'class_id', cats().map(function (c) { return [c.id, c.name]; }), '请选择规则分类'), { required: true })
          + SF.field('规则级别', SF.sel(d, 'paranoia_level', LEVEL_OPTS, '请选择规则级别'), { required: true })
          + SF.field('规则状态',
            '<span class="wz-radio-group">'
            + '<label class="wz-radio"><input type="radio" name="wafRuleState" data-waf-radio="state" value="1"'
            + (Number(d.state) === 1 ? ' checked' : '') + '><i></i>启用</label>'
            + '<label class="wz-radio"><input type="radio" name="wafRuleState" data-waf-radio="state" value="2"'
            + (Number(d.state) === 2 ? ' checked' : '') + '><i></i>禁用</label>'
            + '</span>', { required: true })
          + SF.field('规则描述', descCtl));

        var content = '<div class="drawer-card"><div class="drawer-card-title">规则内容'
          + (isReadOnly ? '' : '<button type="button" class="el-button is-text waf-add-check" data-waf-add-check>' + sagIcon('plus', 14) + '添加检查点</button>')
          + '</div><div class="drawer-card-body waf-cp-wrap">'
          + '<div class="waf-cp-tip">通过添加检查点和条件设置触发条件，任一个检查点条件符合将命中规则</div>'
          + '<div class="waf-cp-list">' + d.waf_checks.map(cpCard).join('') + '</div>'
          + '</div></div>';

        var hit = SF.card('命中处置',
          SF.field('危险等级', SF.sel(d, 'level', [[1, '高危'], [2, '中危'], [3, '低危']], '请选择危险等级'), { required: true })
          + SF.field('攻击信息', msgCtl));

        return basic + content + hit;
      }

      UI.drawer({
        title: isEdit ? '编辑WAF规则' : '新增WAF规则',
        width: 550, bodyClass: 'has-cards', body: '<div id="wafRuleRoot">' + bodyHtml() + '</div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + (isReadOnly ? '' : '<button class="el-button el-button--primary" data-waf-rule-save>保存</button>'),
        onCancel: function () { closePops(); },
        onMount: function (box, close) {
          root = box.querySelector('#wafRuleRoot');

          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              var sync = function () {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              };
              el.oninput = sync;
              el.onchange = sync;
            });
            root.querySelectorAll('[data-waf-radio]').forEach(function (el) {
              el.onchange = function () { if (el.checked) d[el.getAttribute('data-waf-radio')] = Number(el.value); };
            });
            var addCheck = root.querySelector('[data-waf-add-check]');
            if (addCheck) addCheck.onclick = function () {
              d.waf_checks.push({ check_point_codes: '', expression: '', head_key: '', match_type: '', id: 0, rule_waf_id: 0 });
              openMap[d.waf_checks.length - 1] = true;
              paint();
            };
            root.querySelectorAll('[data-waf-cp]').forEach(function (el) {
              el.onchange = function () {
                var i = +el.getAttribute('data-waf-cp');
                var c = d.waf_checks[i];
                if (!c) return;
                c.check_point_codes = el.value;
                c.match_type = '';
                c.expression = '';
                paint();
              };
            });
            root.querySelectorAll('[data-waf-mt]').forEach(function (el) {
              el.onchange = function () {
                var i = +el.getAttribute('data-waf-mt');
                if (d.waf_checks[i]) d.waf_checks[i].match_type = el.value;
              };
            });
            root.querySelectorAll('[data-waf-head]').forEach(function (el) {
              el.oninput = function () {
                var i = +el.getAttribute('data-waf-head');
                if (d.waf_checks[i]) d.waf_checks[i].head_key = el.value;
              };
            });
            root.querySelectorAll('[data-waf-expr]').forEach(function (el) {
              el.oninput = function () {
                var i = +el.getAttribute('data-waf-expr');
                if (d.waf_checks[i]) d.waf_checks[i].expression = el.value;
              };
            });
            root.querySelectorAll('[data-waf-cp-toggle]').forEach(function (el) {
              el.onclick = function () {
                var i = +el.getAttribute('data-waf-cp-toggle');
                openMap[i] = openMap[i] === false;
                paint();
              };
            });
            root.querySelectorAll('[data-waf-cp-del]').forEach(function (el) {
              el.onclick = function () {
                var i = +el.getAttribute('data-waf-cp-del');
                if (d.waf_checks.length <= 1) return;
                UI.confirm({
                  title: '提示', text: '确定要删除此检查点吗？', tone: 'warn',
                  onOk: function () {
                    d.waf_checks.splice(i, 1);
                    openMap = {};
                    d.waf_checks.forEach(function (_, k) { openMap[k] = true; });
                    paint();
                  }
                });
              };
            });
          }

          function paint() {
            root.innerHTML = bodyHtml();
            bind();
          }

          bind();

          var saveBtn = box.querySelector('[data-waf-rule-save]');
          if (saveBtn) saveBtn.onclick = function () {
            if (!d.name) return UI.toast('请输入规则名称', 'error');
            if (d.class_id === '' || d.class_id == null) return UI.toast('请选择规则分类', 'error');
            if (d.paranoia_level === '' || d.paranoia_level == null) return UI.toast('请选择规则级别', 'error');
            if (d.state === '' || d.state == null) return UI.toast('请选择规则状态', 'error');
            if (d.level === '' || d.level == null) return UI.toast('请选择危险等级', 'error');
            for (var i = 0; i < d.waf_checks.length; i++) {
              var c = d.waf_checks[i];
              if (!c.check_point_codes) return UI.toast('请选择检查点', 'error');
              if (c.match_type === '' || c.match_type == null) return UI.toast('请选择匹配方式', 'error');
              if (c.check_point_codes === 'CP_11' && !String(c.head_key || '').trim()) return UI.toast('请输入http头关键字', 'error');
              if (!String(c.expression || '').trim()) return UI.toast('请输入值或表达式', 'error');
            }
            var cat = cats().filter(function (x) { return String(x.id) === String(d.class_id); })[0];
            var checks = d.waf_checks.map(function (c) {
              return {
                id: c.id || 0,
                check_point_codes: c.check_point_codes,
                head_key: c.head_key || '',
                expression: c.expression || '',
                match_type: Number(c.match_type),
                rule_waf_id: c.rule_waf_id || 0
              };
            });
            var content = checks.map(function (c) {
              var desc = cpDesc(c.check_point_codes);
              return c.check_point_codes + (desc ? '(' + desc + ')' : '') + '：' + (MATCH_TEXT[c.match_type] || '') + ' ' + c.expression;
            }).join('；');
            var payload = {
              id: d.id,
              name: d.name,
              detail: d.detail || '',
              class_id: Number(d.class_id),
              class_name: cat ? cat.name : (d.class_name || ''),
              msg: d.msg || '',
              paranoia_level: Number(d.paranoia_level),
              level: Number(d.level),
              state: Number(d.state),
              rule_from: isEdit ? (d.rule_from || 1) : 2,
              rule_content: content,
              waf_checks: checks
            };
            var list = rules();
            if (isEdit) {
              var idx = -1;
              for (var j = 0; j < list.length; j++) if (String(list[j].id) === String(payload.id)) { idx = j; break; }
              if (idx > -1) {
                var old = list[idx];
                payload.id = old.id;
                payload.rule_from = old.rule_from || payload.rule_from;
                list[idx] = payload;
              } else {
                list.unshift(payload);
              }
            } else {
              var mx = list.reduce(function (m, r) { var n = Number(r.id); return isFinite(n) && n > m ? n : m; }, 0);
              payload.id = mx + 1;
              list.unshift(payload);
            }
            UI.toast('提交成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    /* ---------------------------- 规则详情（3 卡） ---------------------------- */
    function wafRuleDetail(r) {
      var none = '无';
      var stateTag = r.state === 1 ? tag('开启', 'success') : r.state === 2 ? tag('禁用', 'danger') : none;
      var levelTag = r.level === 1 ? tag('高危', 'danger') : r.level === 2 ? tag('中危', 'warning')
        : r.level === 3 ? tag('低危', 'info') : none;
      UI.drawer({
        title: '预览WAF规则', width: 500, bodyClass: 'has-cards',
        body: '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body"><div class="lp-kv">'
          + '<div class="lp-kv-item"><span class="k">规则名称:</span><span class="v">' + esc(r.name || none) + '</span></div>'
          + '<div class="lp-kv-item"><span class="k">规则描述:</span><span class="v">' + esc(r.detail || none) + '</span></div>'
          + '<div class="lp-kv-item"><span class="k">规则状态:</span><span class="v">' + stateTag + '</span></div>'
          + '</div></div></div>'
          + '<div class="drawer-card"><div class="drawer-card-title">规则内容</div><div class="drawer-card-body"><div class="lp-kv">'
          + '<div class="lp-kv-item"><span class="k">规则信息:</span><span class="v">' + esc(r.rule_content || none) + '</span></div>'
          + '</div></div></div>'
          + '<div class="drawer-card"><div class="drawer-card-title">命中处置</div><div class="drawer-card-body"><div class="lp-kv">'
          + '<div class="lp-kv-item"><span class="k">危险等级:</span><span class="v">' + levelTag + '</span></div>'
          + '<div class="lp-kv-item"><span class="k">攻击信息:</span><span class="v">' + esc(r.msg || none) + '</span></div>'
          + '</div></div></div>',
        footer: '<button class="el-button el-button--primary" data-act="cancel">返回</button>'
      });
    }

    /* ---------------------------- 全局WAF抽屉（500） ---------------------------- */
    function wafGlobalDrawer() {
      var g = D().wafGlobal || { id: 1, state: 1, enable_waf: 2, enable_cc: 2, waf_id: '', cc_id: '' };
      var d = JSON.parse(JSON.stringify(g));
      if (d.state == null) d.state = 1;
      if (d.enable_waf == null) d.enable_waf = 2;
      if (d.enable_cc == null) d.enable_cc = 2;
      if (d.waf_id == null) d.waf_id = '';
      if (d.cc_id == null) d.cc_id = '';

      function globalHtml() {
        var locked = Number(d.state) === 2;
        var wafOff = locked || Number(d.enable_waf) !== 1;
        var ccOff = locked || Number(d.enable_cc) !== 1;
        var wafOpts = (D().waf || []).map(function (w) {
          return '<option value="' + esc(w.id) + '"' + (String(d.waf_id) === String(w.id) ? ' selected' : '') + '>' + esc(w.name) + '</option>';
        }).join('');
        var ccOpts = (D().cc || []).map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (String(d.cc_id) === String(c.id) ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('');
        return '<div class="drawer-card">'
          + '<div class="drawer-card-title waf-global-card-title"><span>全局策略</span>'
          + '<span class="wz-switch' + (Number(d.state) === 1 ? ' is-on' : '') + '" data-waf-global-state><i></i><em>'
          + (Number(d.state) === 1 ? '✓' : 'X') + '</em></span></div>'
          + '<div class="drawer-card-body">'
          + '<div class="sag-resource-tip is-warning" style="margin:0 0 16px"><span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
          + '<div class="sag-resource-tip-content"><div class="warning">重要提示:</div>开启后以零信任网关为单位执行全局 WAF 和 CC 防护，基于应用的 WAF/CC 策略不再执行。</div></div>'
          + '<div class="el-form-item">'
          + '<label class="el-form-item__label">WAF防护</label><div class="el-form-item__content">'
          + '<div class="waf-global-sub"><label class="wz-check"><input type="checkbox" data-waf-global-cb="enable_waf"'
          + (Number(d.enable_waf) === 1 ? ' checked' : '') + (locked ? ' disabled' : '') + '><i></i>开启</label></div>'
          + '<select class="wz-sel" data-waf-global-sel="waf_id"' + (wafOff ? ' disabled' : '') + '>'
          + '<option value="">请选择WAF防护策略</option>' + wafOpts + '</select>'
          + '</div></div>'
          + '<div class="el-form-item">'
          + '<label class="el-form-item__label">CC/DDos防护</label><div class="el-form-item__content">'
          + '<div class="waf-global-sub"><label class="wz-check"><input type="checkbox" data-waf-global-cb="enable_cc"'
          + (Number(d.enable_cc) === 1 ? ' checked' : '') + (locked ? ' disabled' : '') + '><i></i>开启</label></div>'
          + '<select class="wz-sel" data-waf-global-sel="cc_id"' + (ccOff ? ' disabled' : '') + '>'
          + '<option value="">请选择CC防护策略</option>' + ccOpts + '</select>'
          + '</div></div>'
          + '</div></div>';
      }

      UI.drawer({
        title: '全局WAF', width: 500, bodyClass: 'has-cards', body: globalHtml(),
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-waf-global-save>保存</button>',
        onMount: function (box, close) {
          function bind() {
            var sw = box.querySelector('[data-waf-global-state]');
            if (sw) sw.onclick = function () {
              d.state = Number(d.state) === 1 ? 2 : 1;
              paint();
            };
            box.querySelectorAll('[data-waf-global-cb]').forEach(function (cb) {
              cb.onchange = function () {
                d[cb.getAttribute('data-waf-global-cb')] = cb.checked ? 1 : 2;
                paint();
              };
            });
            box.querySelectorAll('[data-waf-global-sel]').forEach(function (el) {
              el.onchange = function () {
                d[el.getAttribute('data-waf-global-sel')] = el.value;
              };
            });
          }
          function paint() {
            var bodyEl = box.querySelector('.sag-drawer-body');
            bodyEl.innerHTML = globalHtml();
            bind();
          }
          bind();

          box.querySelector('[data-waf-global-save]').onclick = function () {
            if (Number(d.state) === 1 && Number(d.enable_waf) === 2 && Number(d.enable_cc) === 2) {
              return UI.toast('至少开启一种防护策略', 'warning');
            }
            if (Number(d.state) === 1 && Number(d.enable_waf) === 1 && !d.waf_id) {
              return UI.toast('请选择WAF防护策略', 'error');
            }
            if (Number(d.state) === 1 && Number(d.enable_cc) === 1 && !d.cc_id) {
              return UI.toast('请选择CC防护策略', 'error');
            }
            D().wafGlobal = {
              id: d.id || 1,
              state: Number(d.state),
              enable_waf: Number(d.enable_waf),
              enable_cc: Number(d.enable_cc),
              waf_id: Number(d.state) === 1 && Number(d.enable_waf) === 1 ? d.waf_id : '',
              cc_id: Number(d.state) === 1 && Number(d.enable_cc) === 1 ? d.cc_id : ''
            };
            UI.toast('保存成功', 'success');
            close();
          };
        }
      });
    }

    window.PAGES[ROUTE] = { title: 'WAF防护', render: function (host) { S.node = 'protect'; S.F = {}; listPage(host, cfg); } };
  })();

  /* ==========================================================================
     8. CC防护（/strategy/flow/cc）

     事实源：Strategy/Flow/CC/index.vue + CCEdit.vue
       列（index.vue tableColumns 7 列 + 原型附加「被应用引用」）：策略名称 120 / 策略描述 180 /
         时间窗(秒) 100 / 最大请求数 100 / 限流策略 80（居中，enum 0 阻断 danger·1 放行 success·2 立即放行 primary）/
         保护时长(秒) 100 / 危险等级 80（居中）；操作列宽 110
       座椅（CCEdit.vue）3 卡：
         基本信息  策略名称（编辑 disabled；新增 maxlength 20 + 字数）/ 危险等级 / 策略描述（textarea，新增 200 字）
         执行效力  限流策略（下拉仅有 放行1 · 阻断0 —— 「立即放行」只在列表枚举里）/ 保护时长(秒) + 提示
         触发条件  统计时间窗(秒) / 最大请求数
       rules：名称必填；level / action 必填；lock / interval / max 必填 + 正整数
         （positive_int = 请输入大于0的整数数字格式）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/flow/cc';
    var S = { F: {}, page: 1, size: 10 };

    function validate(d) {
      if (!d.name) return '请输入策略名称';
      if (d.level === '' || d.level == null) return '请选择危险等级';
      if (d.action === '' || d.action == null) return '请选择限流策略';
      if (d.lock === '' || d.lock == null) return '请输入保护时长';
      if (!posInt(d.lock)) return '请输入大于0的整数数字格式';
      if (d.interval === '' || d.interval == null) return '请输入统计时间窗';
      if (!posInt(d.interval)) return '请输入大于0的整数数字格式';
      if (d.max === '' || d.max == null) return '请输入最大请求数';
      if (!posInt(d.max)) return '请输入大于0的整数数字格式';
      return '';
    }

    function edit(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row))
        : { name: '', describe: '', level: '', action: '', interval: '', max: '', lock: '' };
      var root;
      function body() {
        return SF.card('基本信息',
            SF.field('策略名称', isEdit ? SF.inp(d, 'name', '请输入策略名称', 'disabled')
              : SF.inpCount(d, 'name', '请输入策略名称', 20), { required: !isEdit })
          + SF.field('危险等级', SF.sel(d, 'level', [[1, '高危'], [2, '中危'], [3, '低危']], '请选择危险等级'), { required: true })
          + SF.field('策略描述', isEdit ? SF.area(d, 'describe', '请输入策略描述', 'disabled')
              : SF.areaCount(d, 'describe', '请输入策略描述', 200), { required: !isEdit }))
          + SF.card('执行效力',
            SF.field('限流策略', SF.sel(d, 'action', [[1, '放行'], [0, '阻断']], '请选择限流策略'), { required: true })
          + SF.field('保护时长(秒)', SF.inp(d, 'lock', '请输入保护时长(秒)', 'maxlength="5"'),
              { required: true, help: '执行限流保护措施的时长，之后自动解除' }))
          + SF.card('触发条件',
            SF.field('统计时间窗(秒)', SF.inp(d, 'interval', '请输入统计时间窗(秒)', 'maxlength="5"'), { required: true })
          + SF.field('最大请求数', SF.inp(d, 'max', '请输入最大请求数', 'maxlength="5"'), { required: true }));
      }
      UI.drawer({
        title: isEdit ? '编辑CC策略' : '新增CC策略',
        width: 620, bodyClass: 'has-cards',
        body: '<div id="ccRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-cc-save>保存</button>',
        onMount: function (box, close) {
          root = box.querySelector('#ccRoot');
          root.innerHTML = body();
          bindFields(root, d);
          box.querySelector('[data-cc-save]').onclick = function () {
            var err = validate(d);
            if (err) return UI.toast(err, 'error');
            var list = D().cc;
            ['level', 'action', 'lock', 'interval', 'max'].forEach(function (k) { d[k] = Number(d[k]); });
            if (d.id) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else { d.id = 'cc-' + Date.now(); list.unshift(d); }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    var cfg = {
      S: S, addText: '新增', opsW: 110,
      cols: function () {
        return [
          { t: '策略名称', w: 120, render: function (r) { return esc(r.name); } },
          { t: '策略描述', w: 180, render: function (r) { return '<span class="ellipsis" style="display:block">' + esc(r.describe) + '</span>'; } },
          { t: '时间窗(秒)', w: 100, render: function (r) { return esc(r.interval); } },
          { t: '最大请求数', w: 100, render: function (r) { return esc(r.max); } },
          { t: '限流策略', w: 80, align: 'center', render: function (r) { return tag(ACTION[r.action][0], ACTION[r.action][1]); } },
          { t: '保护时长(秒)', w: 100, render: function (r) { return esc(r.lock); } },
          { t: '危险等级', w: 80, align: 'center', render: function (r) { return tag(LEVEL[r.level][0], LEVEL[r.level][1]); } },
          /* 原型附加列（研发 tableColumns 无）：应用发布 → 策略引用联动，check_cols_all ADDITIVE 白名单 */
          { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('cc', r.name)); } }
        ];
      },
      search: [{ k: 'name', ph: '策略名称' }, { k: 'describe', ph: '策略描述' }],
      rows: function () { return D().cc; },
      match: function (r, F) {
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.describe && (r.describe || '').indexOf(F.describe) < 0) return false;
        return true;
      },
      remove: function (ids) {
        var list = D().cc;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: edit
    };

    window.PAGES[ROUTE] = { title: 'CC防护', render: function (host) { listPage(host, cfg); } };
  })();

  /* ==========================================================================
     9. 熔断保护（/strategy/flow/fusing）

     事实源：Strategy/Flow/Fusing/index.vue + FushingEdit.vue
       列（index.vue tableColumns 8 列 + 原型附加「被应用引用」）：策略名称 120 / 策略描述 180 /
         统计时间窗(秒) 120 / 最小请求数 100 / 失败率阈值 100（原值，不拼 %）/
         熔断策略 80（居中，enum 0 熔断 danger·1 放行 success）/
         保护时长(秒) 100 / 危险等级 80（居中）；操作列宽 110
       抽屉（FushingEdit.vue，width 500）3 卡：
         基本信息  策略名称（编辑 disabled；新增 maxlength 20 + 字数）/ 危险等级 /
                   策略描述（textarea，编辑 disabled；新增 200 字）
         执行效力  熔断策略（熔断0 · 放行1）/ 保护时长(秒) + 提示
         触发条件  统计时间窗(秒) / 最小请求数 / 失败率阈值(%)（maxlength 3）
       校验：名称必填；level / action 必填；interval_time / min_num / lock_time 必填 + 正整数
         （positive_int = 请输入大于0的整数数字格式）；
         failure_rate 必填 + 1-100 整数（失败率阈值为1-100之间的整数）
     ========================================================================== */
  (function () {
    var ROUTE = '/strategy/flow/fusing';
    var S = { F: {}, page: 1, size: 10 };

    function validate(d) {
      if (!d.name) return '请输入策略名称';
      if (d.level === '' || d.level == null) return '请选择危险等级';
      if (d.action === '' || d.action == null) return '请选择熔断策略';
      if (d.lock === '' || d.lock == null) return '请输入保护时长';
      if (!posInt(d.lock)) return '请输入大于0的整数数字格式';
      if (d.interval === '' || d.interval == null) return '请输入统计时间窗';
      if (!posInt(d.interval)) return '请输入大于0的整数数字格式';
      if (d.min === '' || d.min == null) return '请输入最小请求数';
      if (!posInt(d.min)) return '请输入大于0的整数数字格式';
      if (d.rate === '' || d.rate == null) return '请输入失败率阈值(%)';
      var n = Number(String(d.rate));
      if (!/^\d+$/.test(String(d.rate)) || n < 1 || n > 100) return '失败率阈值为1-100之间的整数';
      return '';
    }

    function edit(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row))
        : { name: '', detail: '', level: '', action: '', lock: '', interval: '', min: '', rate: '' };
      var root;
      function body() {
        return SF.card('基本信息',
            SF.field('策略名称', isEdit ? SF.inp(d, 'name', '请输入策略名称', 'disabled')
              : SF.inpCount(d, 'name', '请输入策略名称', 20), { required: !isEdit })
          + SF.field('危险等级', SF.sel(d, 'level', [[1, '高危'], [2, '中危'], [3, '低危']], '请选择危险等级'), { required: true })
          + SF.field('策略描述', isEdit ? SF.area(d, 'detail', '请输入策略描述', 'disabled')
              : SF.areaCount(d, 'detail', '请输入策略描述', 200), { required: !isEdit }))
          + SF.card('执行效力',
            SF.field('熔断策略', SF.sel(d, 'action', [[0, '熔断'], [1, '放行']], '请选择熔断策略'), { required: true })
          + SF.field('保护时长(秒)', SF.inp(d, 'lock', '请输入保护时长(秒)', 'maxlength="5"'),
              { required: true, help: '执行限流保护措施的时长，之后自动解除' }))
          + SF.card('触发条件',
            SF.field('统计时间窗(秒)', SF.inp(d, 'interval', '请输入统计时间窗(秒)', 'maxlength="5"'), { required: true })
          + SF.field('最小请求数', SF.inp(d, 'min', '请输入最小请求数', 'maxlength="5"'), { required: true })
          + SF.field('失败率阈值(%)', SF.inp(d, 'rate', '请输入失败率阈值(%)', 'maxlength="3"'), { required: true }));
      }
      UI.drawer({
        title: isEdit ? '编辑熔断策略' : '新增熔断策略',
        width: 500, bodyClass: 'has-cards',
        body: '<div id="fuRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-fu-save>保存</button>',
        onMount: function (box, close) {
          root = box.querySelector('#fuRoot');
          root.innerHTML = body();
          bindFields(root, d);
          box.querySelector('[data-fu-save]').onclick = function () {
            var err = validate(d);
            if (err) return UI.toast(err, 'error');
            var list = D().fusing;
            ['interval', 'min', 'rate', 'action', 'lock', 'level'].forEach(function (k) { d[k] = Number(d[k]); });
            if (d.id) {
              var i = list.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) list[i] = d;
            } else { d.id = 'fu-' + Date.now(); list.unshift(d); }
            UI.toast('操作成功', 'success');
            close();
            listPage(host, cfg);
          };
        }
      });
    }

    var cfg = {
      S: S, addText: '新增', opsW: 110,
      cols: function () {
        return [
          { t: '策略名称', w: 120, render: function (r) { return esc(r.name); } },
          { t: '策略描述', w: 180, render: function (r) { return '<span class="ellipsis" style="display:block">' + esc(r.detail) + '</span>'; } },
          { t: '统计时间窗(秒)', w: 120, render: function (r) { return esc(r.interval); } },
          { t: '最小请求数', w: 100, render: function (r) { return esc(r.min); } },
          { t: '失败率阈值', w: 100, render: function (r) { return esc(r.rate); } },
          { t: '熔断策略', w: 80, align: 'center', render: function (r) { return tag(r.action === 0 ? '熔断' : '放行', r.action === 0 ? 'danger' : 'success'); } },
          { t: '保护时长(秒)', w: 100, render: function (r) { return esc(r.lock); } },
          { t: '危险等级', w: 80, align: 'center', render: function (r) { return tag(LEVEL[r.level][0], LEVEL[r.level][1]); } },
          /* 原型附加列（研发 tableColumns 无）：应用发布 → 策略引用联动，check_cols_all ADDITIVE 白名单 */
          { t: '被应用引用', w: 120, render: function (r) { return refCell(secRefApps('fusing', r.name)); } }
        ];
      },
      search: [{ k: 'name', ph: '策略名称' }, { k: 'detail', ph: '策略描述' }],
      rows: function () { return D().fusing; },
      match: function (r, F) {
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.detail && (r.detail || '').indexOf(F.detail) < 0) return false;
        return true;
      },
      remove: function (ids) {
        var list = D().fusing;
        for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
      },
      edit: edit
    };

    window.PAGES[ROUTE] = { title: '熔断保护', render: function (host) { listPage(host, cfg); } };
  })();
})();
