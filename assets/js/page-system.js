/* ==========================================================================
   系统模块（1.8.4.0 复刻）
   路由与事实源：
     /system/operator/operator-manage  System/Operator/OperatorManage/index.vue
     /system/operator/role-manage      System/Operator/RoleManage/index.vue
     /system/operator/manage_org       System/Operator/ManageOrg/index.vue + DataPermission
     /system/setting/notify            System/Setting/Notify/index.vue
     /system/setting/secret            System/Setting/Secret/index.vue
     /system/setting/integration       System/Setting/Integration/index.vue
     /system/quick-access/index        System/QuickAccess/index.vue
     /system/setting/page              System/Setting/Page/index.vue
     /system/license/index             System/License/index.vue
   （/system/ai/llm、/system/ai/prompt 在 page-ai.js）
   文案：public/locales/zh-CN/{operator,setting,system,license,quickAccess}.json
   ========================================================================== */
(function () {
  var esc = LP.esc;

  function card(title, body, extra) {
    return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
      + (extra ? '<span class="lp-card-extra">' + extra + '</span>' : '') + '</div>'
      + '<div class="drawer-card-body">' + body + '</div></div>';
  }
  function kvRows(pairs) {
    return '<div class="lp-kv">' + pairs.map(function (p) {
      return '<div class="lp-kv-item"><span class="k">' + esc(p[0]) + '</span><span class="v">'
        + (p[2] ? p[1] : esc(p[1])) + '</span></div>';
    }).join('') + '</div>';
  }
  function orgTree(activeKey, host, onPick) {
    function walk(parent, depth) {
      return SYS_ORGS.filter(function (o) { return o.parent === parent; }).map(function (o) {
        var hasChild = SYS_ORGS.some(function (x) { return x.parent === o.id; });
        var h = '<div class="sag-tree-node' + (activeKey === o.id ? ' is-current' : '') + '" data-org="' + o.id
          + '" style="padding-left:' + (14 + depth * 16) + 'px">'
          + '<span class="node-label">' + esc(o.name) + '</span></div>';
        if (hasChild) h += walk(o.id, depth + 1);
        return h;
      }).join('');
    }
    var h = '<div class="sag-tree-panel"><div class="sag-tree-head"><span class="title">组织机构</span></div>'
      + '<div class="sag-tree-body"><div class="sag-tree-node' + (!activeKey ? ' is-current' : '') + '" data-org="">'
      + '<span class="node-label">全部组织机构</span></div>' + walk('', 0) + '</div></div>';
    return h;
  }
  function orgName(id) {
    var o = SYS_ORGS.filter(function (x) { return x.id === id; })[0];
    return o ? o.name : '—';
  }

  /* ============================ 操作员管理 ============================ */
  (function () {
    var ROUTE = '/system/operator/operator-manage';
    var S = { F: {}, page: 1, size: 10, node: '' };
    var cols = [
      { t: '登录ID', w: 140, render: function (r) { return esc(r.login); } },
      { t: '姓名', w: 120, render: function (r) { return esc(r.name); } },
      { t: '角色', w: 150, render: function (r) { return LP.tag(r.role, 'info'); }, raw: function (r) { return r.role; } },
      { t: '状态', w: 96, render: function (r) { return LP.tag(r.st, r.st === '正常' ? 'success' : 'info'); }, raw: function (r) { return r.st; } },
      { t: '联系方式', w: 140, render: function (r) { return esc(r.phone); } },
      { t: '邮箱', w: 230, render: function (r) { return LP.ell(r.email); }, raw: function (r) { return r.email; } },
      { t: '创建者', w: 120, render: function (r) { return esc(r.creator); } },
      { t: '创建时间', w: 156, render: function (r) { return esc(r.ctime); } }
    ];
    var P = {
      S: S,
      search: [
        { k: 'role', type: 'select', ph: '角色', opts: SYS_ROLES.map(function (r) { return r.name; }) },
        { k: 'st', type: 'select', ph: '状态', opts: ['正常', '禁用'] },
        { k: 'login', ph: '登录ID' },
        { k: 'name', ph: '姓名' },
        { k: 'phone', ph: '联系方式' }
      ],
      cols: cols,
      rows: function () { return SYS_OPERATORS; },
      match: function (r, F) {
        if (F.role && r.role !== F.role) return false;
        if (F.st && r.st !== F.st) return false;
        if (F.login && r.login.indexOf(F.login) < 0) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.phone && r.phone.indexOf(F.phone) < 0) return false;
        return true;
      },
      addText: '新增',
      rowOps: '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text" data-lp-op="pwd">重置密码</button>'
        + '<button class="el-button is-text" data-lp-op="state">启用/禁用</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑操作员' : '新增操作员', cardTitle: '登录信息', width: 700,
          row: row, blank: { login: '', name: '', phone: '', email: '', role: '', st: '正常' },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('登录ID', input('login', '请输入操作员登录ID', row ? 'readonly' : ''), { required: true })
              + (row ? '' : frow('密码', input('pwd', '请输入密码'), { required: true })
                + frow('确认密码', input('pwd2', '请输入确认密码'), { required: true }))
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">用户信息</div><div class="drawer-card-body">'
              + frow('姓名', input('name', '请输入操作员姓名'), { required: true })
              + frow('联系方式', input('phone', '请输入联系方式'), { required: true })
              + frow('邮箱', input('email', '请输入邮箱'))
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">授权信息</div><div class="drawer-card-body">'
              + frow('授权角色', select('role', SYS_ROLES.map(function (r) { return r.name; }), '请选择操作员角色'), { required: true })
              + frow('组织机构', select('org', SYS_ORGS.map(function (o) { return o.name; }), '请选择当前管理实体所属组织机构'),
                { help: '<span style="color:var(--sag-helper-color)">为操作员授权角色，并指定可管理的组织机构</span>' })
              + frow('立即启用', sw('st_on', '开启'));
          },
          validate: function (d) {
            if (!d.login) return '请输入操作员登录ID';
            if (!d.name) return '请输入操作员姓名';
            if (!d.phone) return '请输入联系方式';
            if (!d.role) return '请选择操作员角色';
            if (!row) {
              if (!d.pwd) return '请输入密码';
              if (!d.pwd2) return '请输入确认密码';
              if (d.pwd !== d.pwd2) return '两次输入密码不一致';
            }
            return '';
          },
          save: function (d) {
            if (d.id) {
              var i = SYS_OPERATORS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) SYS_OPERATORS[i] = d;
            } else {
              d.id = 'so-' + Date.now(); d.creator = 'admin'; d.ctime = '2026-12-12 17:05';
              SYS_OPERATORS.push(d);
            }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = SYS_OPERATORS.length - 1; i >= 0; i--) {
          if (ids.indexOf(SYS_OPERATORS[i].id) > -1) SYS_OPERATORS.splice(i, 1);
        }
      }
    };

    window.PAGES[ROUTE] = {
      title: '操作员管理',
      render: function (host) {
        host.innerHTML = '<div class="md-layout" id="soWrap"><div id="soTree"></div>'
          + '<div class="md-right" id="soMain"></div></div>';
        host.querySelector('#soTree').innerHTML = orgTree(S.node);
        LP.listPage(host.querySelector('#soMain'), P);
        host.querySelectorAll('[data-org]').forEach(function (n) {
          n.onclick = function () { S.node = n.getAttribute('data-org'); window.PAGES[ROUTE].render(host); };
        });
        host.querySelector('#soMain').onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op]');
            if (!v) return prev(e);
            var r = LP.row(v);
            var kind = v.getAttribute('data-lp-op');
            if (kind === 'pwd') {
              LP.formDrawer({
                title: '重置密码', cardTitle: '重置密码',
                blank: { pwd: '', pwd2: '' },
                fields: function (d, frow, input) {
                  return frow('新密码', input('pwd', '请输入新密码'), { required: true })
                    + frow('确认密码', input('pwd2', '请输入确认密码'), { required: true });
                },
                validate: function (d) {
                  if (!d.pwd) return '请输入新密码';
                  if (d.pwd !== d.pwd2) return '两次输入密码不一致';
                  return '';
                },
                save: function () { },
                okText: '修改成功'
              });
              return;
            }
            if (kind === 'state') {
              var next = r.st === '正常' ? '禁用' : '正常';
              UI.confirm({
                title: '确认变更', text: '确定要' + (next === '禁用' ? '禁用' : '启用') + ' ：' + esc(r.name) + ' 吗？',
                okText: '确定',
                onOk: function () {
                  r.st = next;
                  UI.toast('变更成功', 'success');
                  window.PAGES[ROUTE].render(host);
                }
              });
              return;
            }
            prev(e);
          };
        })(host.querySelector('#soMain').onclick);
      }
    };
  })();

  /* ============================ 角色管理 ============================ */
  (function () {
    var ROUTE = '/system/operator/role-manage';
    var FUNCS = {
      '首页': ['系统监视', '运维监视', '数据中心', 'API监视'],
      '终端': ['在线用户', '在线设备', '终端设备', '终端分组', '终端注册', '认证策略', '流量限速', '基线策略', '应用合规', 'SPA策略', '客户端版本'],
      '网络': ['控制器', '网关集群', '策略引擎', '日志服务', '设备证书', 'SDP服务', '虚拟网络', '终端网络', '防火墙', 'SDP代理'],
      '资源': ['Web应用', '邮件系统', '网络资源', 'MCP服务', 'API资源', '应用发布', '应用画像', 'API授权', '数据中心', '应用证书'],
      '安全': ['IP策略', '智能IP封禁', '用户认证', '智能体认证', '页面安全', '数据脱敏', 'WAF防护', 'CC防护', '熔断保护'],
      '审计': ['告警中心', '攻击防御', '数据脱敏', '终端鉴权', '用户鉴权', '策略鉴权', '终端会话', '用户会话', '操作日志', '应用访问记录', '邮件发送记录', '邮件接收记录', 'API调用记录', 'MCP访问记录'],
      '系统': ['操作员管理', '角色管理', '分权管理', '消息通知', '密钥管理', '系统参数', '快捷访问', '页面定制', '产品许可', 'LLM 服务', '提示词']
    };
    var cols = [
      { t: '编码', w: 160, render: function (r) { return LP.mono(r.code); }, raw: function (r) { return r.code; } },
      { t: '角色', w: 160, render: function (r) { return esc(r.name); } },
      { t: '描述', w: 340, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } },
      { t: '成员数', w: 100, align: 'right', render: function (r) { return r.members; }, raw: function (r) { return r.members; } },
      { t: '创建者', w: 120, render: function (r) { return esc(r.creator); } },
      { t: '创建时间', w: 156, render: function (r) { return esc(r.ctime); } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [{ k: 'code', ph: '角色编码' }, { k: 'name', ph: '角色名称' }],
      cols: cols,
      rows: function () { return SYS_ROLES; },
      match: function (r, F) {
        if (F.code && r.code.indexOf(F.code) < 0) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        return true;
      },
      addText: '新增',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑角色' : '新增角色', cardTitle: '基本信息', width: 700,
          row: row, blank: { code: '', name: '', desc: '', funcs: [] },
          fields: function (d, frow, input, checks) {
            var body = Object.keys(FUNCS).map(function (g) {
              return '<div class="lp-perm"><div class="lp-perm-g">' + esc(g) + '</div><div class="lp-perm-b">'
                + checks('funcs', FUNCS[g]) + '</div></div>';
            }).join('');
            return frow('角色编码', input('code', '请输入角色编码', row ? 'readonly' : ''), { required: true })
              + frow('角色名称', input('name', '请输入角色名称'), { required: true })
              + frow('角色描述', input('desc', '请输入角色描述'))
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">功能权限</div><div class="drawer-card-body">'
              + body + '</div></div>';
          },
          validate: function (d) {
            if (!d.code) return '请输入角色编码';
            if (!d.name) return '请输入角色名称';
            return '';
          },
          save: function (d) {
            if (d.id) {
              var i = SYS_ROLES.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) SYS_ROLES[i] = d;
            } else { d.id = 'sr-' + Date.now(); d.members = 0; d.creator = 'admin'; d.ctime = '2026-12-12 17:05'; SYS_ROLES.push(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = SYS_ROLES.length - 1; i >= 0; i--) if (ids.indexOf(SYS_ROLES[i].id) > -1) SYS_ROLES.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = { title: '角色管理', render: function (host) { LP.listPage(host, P); } };
  })();

  /* ============================ 分权管理 ============================ */
  (function () {
    var ROUTE = '/system/operator/manage_org';
    var S = { F: {}, page: 1, size: 10, node: 'org-2' };
    /* 研发 roleTableColumns 只有三列：序号 / 角色名称 / 角色描述（没有「授予方式」） */
    var cols = [
      { t: '序号', w: 80, align: 'center', render: function (r, i) { return i + 1; }, raw: function (r, i) { return i + 1; } },
      { t: '角色名称', w: 180, render: function (r) { return esc(r.role); } },
      { t: '角色描述', w: 380, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } }
    ];

    window.PAGES[ROUTE] = {
      title: '分权管理',
      render: function (host) {
        host.innerHTML = '<div class="md-layout" id="moWrap"><div id="moTree"></div>'
          + '<div class="md-right" id="moMain"></div></div>';
        host.querySelector('#moTree').innerHTML = orgTree(S.node);
        host.querySelectorAll('[data-org]').forEach(function (n) {
          n.onclick = function () { S.node = n.getAttribute('data-org'); window.PAGES[ROUTE].render(host); };
        });
        var rows = SYS_ORG_ROLES.filter(function (r) { return !S.node || r.org === S.node; });
        var main = host.querySelector('#moMain');
        LP.listPage(main, {
          S: S, cols: cols,
          search: [{ k: 'role', ph: '角色名称' }, { k: 'desc', ph: '角色描述' }],
          rows: function () { return rows; },
          match: function (r, F) {
            if (F.role && r.role.indexOf(F.role) < 0) return false;
            if (F.desc && r.desc.indexOf(F.desc) < 0) return false;
            return true;
          },
          addText: '新增授权',
          rowOps: '<button class="el-button is-text" data-lp-op="data">数据权限</button>'
            + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
          edit: function (row, sub) {
            if (!S.node) return UI.toast('请先在左侧选择组织机构', 'warning');
            LP.formDrawer({
              title: '新增授权', cardTitle: '授权角色',
              blank: { role: '', inherit: 0 },
              fields: function (d, frow, input, select, checks, ta, sw) {
                return frow('组织机构', '<span class="st-scope">' + esc(orgName(S.node)) + '</span>')
                  + frow('授权角色', select('role', SYS_ROLES.map(function (r) { return r.name; }), '请选择角色'), { required: true })
                  + frow('继承上级组织授权角色', sw('inherit', '继承'));
              },
              validate: function (d) { return d.role ? '' : '请选择角色'; },
              save: function (d) {
                var ro = SYS_ROLES.filter(function (x) { return x.name === d.role; })[0] || {};
                SYS_ORG_ROLES.push({
                  id: 'sor-' + Date.now(), org: S.node, role: d.role,
                  desc: ro.desc || '', inherit: d.inherit ? 1 : 0
                });
              },
              after: function () { window.PAGES[ROUTE].render(host); }
            });
          },
          remove: function (ids) {
            for (var i = SYS_ORG_ROLES.length - 1; i >= 0; i--) {
              if (ids.indexOf(SYS_ORG_ROLES[i].id) > -1) SYS_ORG_ROLES.splice(i, 1);
            }
          }
        });
        main.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="data"]');
            if (v) {
              var r = LP.row(v);
              var perm = SYS_DATA_PERM[S.node] || { termGroups: [], dcs: [] };
              UI.dialog({
                title: '数据权限', width: 640,
                body: '<div class="lp-kv" style="margin:0">'
                  + '<div class="lp-kv-item"><span class="k">组织机构</span><span class="v">' + esc(orgName(S.node)) + '</span></div>'
                  + '<div class="lp-kv-item"><span class="k">角色</span><span class="v">' + esc(r.role) + '</span></div>'
                  + '</div>'
                  + '<div class="lp-perm" style="margin-top:12px"><div class="lp-perm-g">终端分组</div><div class="lp-perm-b">'
                  + TERM_GROUPS.map(function (g) {
                    return '<label class="wz-check" style="margin-right:18px"><input type="checkbox"'
                      + (perm.termGroups.indexOf(g.name) > -1 ? ' checked' : '') + '><i></i>' + esc(g.name) + '</label>';
                  }).join('') + '</div></div>'
                  + '<div class="lp-perm"><div class="lp-perm-g">数据中心</div><div class="lp-perm-b">'
                  + DATA_CENTERS.map(function (d) {
                    return '<label class="wz-check" style="margin-right:18px"><input type="checkbox"'
                      + (perm.dcs.indexOf(d.n) > -1 ? ' checked' : '') + '><i></i>' + esc(d.n) + '</label>';
                  }).join('') + '</div></div>',
                footer: '<button class="el-button" data-act="cancel">取消</button>'
                  + '<button class="el-button el-button--primary" data-act="ok">保存</button>',
                onOk: function (box) {
                  var tg = [], dcs = [];
                  box.querySelectorAll('.lp-perm')[0].querySelectorAll('input').forEach(function (cb, i) {
                    if (cb.checked) tg.push(TERM_GROUPS[i].name);
                  });
                  box.querySelectorAll('.lp-perm')[1].querySelectorAll('input').forEach(function (cb, i) {
                    if (cb.checked) dcs.push(DATA_CENTERS[i].n);
                  });
                  SYS_DATA_PERM[S.node] = { termGroups: tg, dcs: dcs };
                  UI.toast('保存成功', 'success');
                }
              });
              return;
            }
            prev(e);
          };
        })(main.onclick);
      }
    };
  })();

  /* ============================ 消息通知 ============================ */
  (function () {
    var ROUTE = '/system/setting/notify';
    var cats = ['告警事件通知', '终端信息通知', '可信APP通知', '应用服务通知', '页面安全通知'];
    var CUR = [];
    var cols = [
      { t: '序号', w: 70, render: function (r) { return CUR.indexOf(r) + 1; } },
      { t: '名称', w: 240, render: function (r) { return esc(r.name); } },
      { t: '编码', w: 160, render: function (r) { return LP.mono(r.code); }, raw: function (r) { return r.code; } },
      { t: '模板', w: 420, render: function (r) { return LP.ell(r.tpl); }, raw: function (r) { return r.tpl; } },
      /* 研发 tableColumns 只有 5 列（序号/名称/编码/模板/是否开启补充详情），没有「状态」列；
         是否开启补充详情走 enums：关闭(info) / 开启(success) */
      { t: '是否开启补充详情', w: 160, align: 'center', render: function (r) { return LP.tag(r.detail ? '开启' : '关闭', r.detail ? 'success' : 'info'); }, raw: function (r) { return r.detail ? '开启' : '关闭'; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10, tab: cats[0] },
      tabs: cats.map(function (c, i) { return { k: 'c' + i, t: c }; }),
      search: [
        { k: 'name', ph: '名称' },
        { k: 'code', ph: '编码' }
      ],
      cols: cols,
      rows: function () {
        var idx = +(String(P.S.tab || 'c0').replace('c', '')) || 0;
        CUR = SYS_NOTIFY.filter(function (r) { return r.cat === cats[idx]; });
        return CUR;
      },
      match: function (r, F) {
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.code && r.code.indexOf(F.code) < 0) return false;
        return true;
      },
      addText: '',
      noSelect: true,
      extraBtn: '<button class="el-button" data-lp-extra>通知服务设置</button>',
      rowOps: '<button class="el-button is-text" data-lp-op="edit">编辑</button>',
      extra: function () {
        var d = SYS_NOTIFY_SET;
        LP.formDrawer({
          title: '通知服务设置', cardTitle: '通知设置', width: 700,
          blank: JSON.parse(JSON.stringify(d)),
          fields: function (dd, frow, input, select, checks, ta, sw) {
            return frow('开启邮件通知', sw('mailOn', '开启'))
              + (dd.mailOn ? frow('邮件服务地址', input('mailSvc', '请输入身份管理服务API访问地址'))
                + frow('端口', input('mailPort', '请输入端口'))
                + frow('发信账号', input('mailUser', '请输入发信账号')) : '')
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">短信通知</div><div class="drawer-card-body">'
              + frow('开启短信通知', sw('smsOn', '开启'))
              + (dd.smsOn ? frow('短信模板', ta('smsTpl', '请输入短信模板', 3)) : '')
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">钉钉群通知</div><div class="drawer-card-body">'
              + frow('开启钉钉群通知', sw('dingOn', '开启'))
              + (dd.dingOn ? frow('Webhook地址', input('webhook', '请输入 Webhook 地址')) + frow('钉钉密钥', input('dingSecret', '请输入钉钉密钥')) : '');
          },
          validate: function (dd) {
            if (dd.dingOn && dd.webhook && !/^https:\/\//.test(dd.webhook)) return '请输入正确的访问地址';
            return '';
          },
          save: function (dd) { Object.keys(dd).forEach(function (k) { d[k] = dd[k]; }); },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      }
    };
    window.PAGES[ROUTE] = {
      title: '消息通知',
      render: function (host) {
        LP.listPage(host, P);
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="edit"]');
            if (v) {
              var r = LP.row(v);
              LP.formDrawer({
                title: '编辑通知模板', cardTitle: '通知设置', width: 700,
                row: r,
                fields: function (d, frow, input, select, checks, ta, sw) {
                  return frow('名称', '<span class="st-scope">' + esc(d.name) + '</span>')
                    + frow('编码', '<span class="st-scope">' + esc(d.code) + '</span>')
                    + frow('模板', ta('tpl', '请输入模板', 4), { required: true })
                    + frow('是否开启补充详情', sw('detail', '开启'))
                    + frow('通知开关', sw('on', '开启'));
                },
                validate: function (d) { return d.tpl ? '' : '请输入模板'; },
                save: function (d) {
                  Object.keys(d).forEach(function (k) { r[k] = d[k]; });
                  r.detail = d.detail ? 1 : 0;
                  r.on = d.on ? 1 : 0;
                },
                after: function () { window.PAGES[ROUTE].render(host); }
              });
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ============================ 密钥管理 ============================ */
  (function () {
    var ROUTE = '/system/setting/secret';
    var cols = [
      { t: '密钥标识', w: 180, render: function (r) { return LP.mono(r.key); }, raw: function (r) { return r.key; } },
      { t: '密钥描述', w: 280, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } },
      { t: '服务提供者', w: 160, render: function (r) { return esc(r.provider); } },
      { t: 'AccessKeyID', w: 180, render: function (r) { return LP.mono(r.akid); }, raw: function (r) { return r.akid; } },
      /* 研发 #access_key_secret 插槽：eye / hide-password 切换明文与 ******** */
      { t: 'AccessKeySecret', w: 220, render: function (r) {
          return '<span class="sec-secret"><i class="sec-eye" data-sec-eye="' + r.id + '">'
            + sagIcon(r.show ? 'hide-password' : 'eye', 14) + '</i><span class="mono">'
            + (r.show ? esc(r.secret) : '********') + '</span></span>';
        }, raw: function (r) { return r.show ? r.secret : '********'; } },
      { t: '密钥状态', w: 110, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 'key', ph: '密钥标识' },
        { k: 'st', type: 'select', ph: '密钥状态', opts: ['启用', '禁用'] }
      ],
      cols: cols,
      rows: function () { return SYS_SECRETS; },
      match: function (r, F) {
        if (F.key && r.key.indexOf(F.key) < 0) return false;
        if (F.st && r.st !== F.st) return false;
        return true;
      },
      addText: '新增',
      /* 研发 operation-list：编辑 / 删除 / 禁用(status=1) / 启用(status≠1)，内置密钥一律置灰 */
      rowOps: function (r) {
        var dis = r.builtin ? ' disabled' : '';
        return '<button class="el-button is-text"' + dis + ' data-lp-op="edit">编辑</button>'
          + '<button class="el-button is-text is-danger-text"' + dis + ' data-lp-op="del">删除</button>'
          + (r.st === '启用'
            ? '<button class="el-button is-text"' + dis + ' data-lp-op="dis">禁用</button>'
            : '<button class="el-button is-text"' + dis + ' data-lp-op="en">启用</button>');
      },
      opsW: 200,
      op: function (kind, r, host) {
        var i = SYS_SECRETS.findIndex(function (x) { return x.id === r.id; });
        if (i < 0) return;
        if (kind === 'dis') {
          UI.confirm({
            title: '提示', text: '确定要禁用已选 “密钥” 记录吗？', tone: 'warn',
            onOk: function () { SYS_SECRETS[i].st = '禁用'; UI.toast('禁用成功', 'success'); window.PAGES[ROUTE].render(host); }
          });
          return;
        }
        if (kind === 'en') {
          SYS_SECRETS[i].st = '启用';
          UI.toast('启用成功', 'success');
          window.PAGES[ROUTE].render(host);
        }
      },
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑密钥' : '新增密钥', cardTitle: '密钥信息', width: 660,
          row: row, blank: { key: '', desc: '', provider: '', akid: '', aksecret: '', st: '启用' },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('密钥标识', input('key', '请输入密钥标识'), { required: true })
              + frow('密钥描述', input('desc', '请输入密钥描述'))
              + frow('服务提供者', select('provider', ['SAG 控制器', 'SAG 网关', 'AIAM'], '请选择服务提供者'), { required: true })
              + frow('AccessKeyID', input('akid', '请输入 AccessKeyID'), { required: true })
              + frow('AccessKeySecret', input('aksecret', '请输入 AccessKeySecret'), { required: true })
              + frow('立即启用', sw('st_on', '开启'));
          },
          validate: function (d) {
            if (!d.key) return '请输入密钥标识';
            if (!d.provider) return '请选择服务提供者';
            if (!d.akid) return '请输入 AccessKeyID';
            if (!d.aksecret) return '请输入 AccessKeySecret';
            return '';
          },
          save: function (d) {
            if (d.id) {
              var i = SYS_SECRETS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) SYS_SECRETS[i] = d;
            } else { d.id = 'ss-' + Date.now(); SYS_SECRETS.unshift(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = SYS_SECRETS.length - 1; i >= 0; i--) if (ids.indexOf(SYS_SECRETS[i].id) > -1) SYS_SECRETS.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = {
      title: '密钥管理',
      render: function (host) {
        LP.listPage(host, P);
        var prev = host.onclick;
        host.onclick = function (e) {
          var eye = e.target.closest ? e.target.closest('[data-sec-eye]') : null;
          if (eye) {
            var id = eye.getAttribute('data-sec-eye');
            var r = SYS_SECRETS.filter(function (x) { return x.id === id; })[0];
            if (r) { r.show = !r.show; window.PAGES[ROUTE].render(host); }
            return;
          }
          if (prev) prev(e);
        };
      }
    };
  })();

  /* ============================ 集成配置（七页签） ============================
     事实源：System/Setting/Integration/index.vue
     页签：IAM系统 / Web应用 / 文件服务 / 安全与调试 / 运行参数 / 业务参数 / 语言设置
     ========================================================================== */
  (function () {
    var ROUTE = '/system/setting/integration';
    var TABS = [
      { k: 'iam', t: 'IAM系统' },
      { k: 'web', t: 'Web应用' },
      { k: 'file', t: '文件服务' },
      { k: 'debug', t: '安全与调试' },
      { k: 'operate', t: '运行参数' },
      { k: 'biz', t: '业务参数' },
      { k: 'lang', t: '语言设置' }
    ];
    var S = { tab: 'iam', svc: '控制器' };

    var D = {
      iam: {
        sys: '身份管理系统', url: 'https://iam.example.com', id: 'sag-console',
        secret: '', appUrl: 'https://iam.example.com/api/app', appId: 'sag', appSecret: ''
      },
      web: {
        tlsMin: 'TLSv1.2', tlcpMin: '不启用', tlsAlg: '默认加密算法套件',
        staticTypes: '.js,.css,.png,.jpg,.woff2', staticCache: 1, cacheTtl: '3600',
        prefix: '/portal,/console', tags: 'body', exceptTags: 'login', globalExcept: ''
      },
      file: { name: 'SAG 文件服务器', url: 'https://file.example.com' },
      debug: { fwCtrl: 1, fwGw: 1, dbgCtrl: 0, dbgGw: 0, dbgConsole: 0, dbgDur: '1800', flameCtrl: 0, flameGw: 0, flameConsole: 0 }
    };

    var OPERATE_PARAMS = {
      '控制器': [
        { type: '整型', name: 'controller.heartbeat.interval', val: '30', desc: '控制器与网关心跳间隔（秒）' },
        { type: '字符串', name: 'controller.log.level', val: 'INFO', desc: '控制器日志级别' },
        { type: '整型', name: 'controller.session.timeout', val: '7200', desc: '会话超时时间（秒）' }
      ],
      '网关': [
        { type: '整型', name: 'gateway.conn.max', val: '20000', desc: '单网关最大并发连接数' },
        { type: '字符串', name: 'gateway.cipher.suite', val: 'GM', desc: '网关加密套件' }
      ],
      '管控台': [
        { type: '整型', name: 'console.session.timeout', val: '1800', desc: '管控台会话超时（秒）' },
        { type: '字符串', name: 'console.audit.keep', val: '180', desc: '审计日志保留天数' }
      ]
    };
    var BIZ_PARAMS = [
      { id: 1, name: 'app.publish.auto_audit', builtin: '是', desc: '应用发布是否需要审批', _tree: [] },
      { id: 2, name: 'terminal.register.need_approve', builtin: '是', desc: '终端自注册是否需要审批', _tree: [] },
      { id: 3, name: 'auth.sms.code.length', builtin: '否', desc: '短信验证码长度', _tree: [] }
    ];
    var LANGS = [
      { name: '简体中文', code: 'zh-CN', def: '是' },
      { name: 'English', code: 'en-US', def: '否' }
    ];

    function row(label, ctl, help, required) {
      return '<div class="el-form-item' + (required ? ' is-required' : '') + '"><label class="el-form-item__label">'
        + esc(label) + '</label><div class="el-form-item__content">' + ctl
        + (help ? '<div class="el-form-item__tip"><span style="color:var(--sag-helper-color)">' + help + '</span></div>' : '')
        + '</div></div>';
    }
    function inp(d, k, ph, attrs) {
      return '<input class="wz-inp" data-ig="' + k + '" value="' + esc(d[k] == null ? '' : d[k])
        + '" placeholder="' + esc(ph || '') + '" ' + (attrs || '') + '>';
    }
    function sel(d, k, opts, ph) {
      return '<select class="wz-sel" data-ig="' + k + '"><option value="">' + esc(ph) + '</option>'
        + opts.map(function (o) {
          return '<option' + (String(d[k]) === String(o) ? ' selected' : '') + '>' + esc(o) + '</option>';
        }).join('') + '</select>';
    }
    function sw(d, k, label) {
      return '<label class="wz-check"><input type="checkbox" data-ig-sw="' + k + '"'
        + (d[k] ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
    }
    function simpleTable(cols, rows, ops) {
      return '<table class="el-table is-fixed-layout"><colgroup>'
        + cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('')
        + (ops ? '<col style="width:90px">' : '') + '</colgroup><thead><tr>'
        + cols.map(function (c) { return '<th class="el-table__cell">' + esc(c.t) + '</th>'; }).join('')
        + (ops ? '<th class="el-table__cell">操作</th>' : '') + '</tr></thead><tbody>'
        + rows.map(function (r, i) {
          return '<tr data-srow="' + i + '">' + cols.map(function (c) {
            return '<td class="el-table__cell">' + esc(r[c.k] == null ? '' : r[c.k]) + '</td>';
          }).join('') + (ops ? '<td class="el-table__cell">' + ops(r, i) + '</td>' : '') + '</tr>';
        }).join('')
        + '</tbody></table>';
    }

    function tabIam() {
      var d = D.iam;
      return '<div class="lp-cfg">'
        + card('集成参数', row('集成系统', sel(d, 'sys', ['身份管理系统', '竹云IAM6.9', '竹云IAM6.10', '竹云IAM7.0', '竹云零信任认证中心'], '请选择集成系统'), '', true)
          + row('服务访问地址', inp(d, 'url', '请输入身份管理服务API访问地址'), '', true)
          + row('身份ID', inp(d, 'id', '请输入身份ID/AppKey'), '', true)
          + row('身份密钥', inp(d, 'secret', '请输入身份密钥/AppSecret'), '', true)
          + row('应用管理服务', inp(d, 'appUrl', '请输入应用管理服务API访问地址'))
          + row('应用ID(ClientID)', inp(d, 'appId', '请输入应用ID（ClientID）'))
          + row('密钥(ClientSecret)', inp(d, 'appSecret', '请输入密钥(ClientSecret)'))
          + '<div class="lp-cfg-foot"><button class="el-button el-button--primary" data-ig-save>保存</button></div>')
        + '</div>';
    }

    function tabWeb() {
      var d = D.web;
      return '<div class="lp-cfg">'
        + card('TLS/TLCP协议栈', row('TLS 最低版本', sel(d, 'tlsMin', ['TLSv1.2', 'TLSv1.3'], '请选择TLS最低版本'))
          + row('TLCP 最低版本', sel(d, 'tlcpMin', ['不启用', 'TLCPv1.1'], '请选择TLCP最低版本'))
          + row('TLS加密算法', sel(d, 'tlsAlg', ['默认加密算法套件', '国密算法套件', '国际强加密套件'], '请选择TLS加密算法'),
            '修改协议栈后需要手动重启网关服务'))
        + card('静态资源', row('静态资源类型', inp(d, 'staticTypes', '静态资源类型，以英文逗号分隔'))
          + row('静态资源缓存', sw(d, 'staticCache', '开启，网关缓存静态资源'))
          + row('缓存更新间隔', inp(d, 'cacheTtl', '请输入静态资源缓存更新间隔', 'style="width:200px"') + ' 秒'))
        + card('页面水印', row('页面前缀', inp(d, 'prefix', '页面前缀，以英文逗号分隔'))
          + row('页面标签', inp(d, 'tags', '页面必须包含的标签，多个以英文逗号分隔'))
          + row('例外标签', inp(d, 'exceptTags', '页面中包含任一个例外标签，将不设置页面水印'))
          + row('全局例外标签', inp(d, 'globalExcept', '可针对页面水印、数据脱敏等设置全局例外标签')))
        + card('代理转发参数', row('转发Buffer大小（Byte）', inp(d, 'buf', '请输入代理转发Buffer大小', 'style="width:200px"'))
          + row('缓存最大客户端数量', inp(d, 'maxClient', '请输入缓存最大客户端数量,0代表不限数量', 'style="width:200px"'))
          + row('每台目标主机客户端数量', inp(d, 'perHost', '请输入每台目标主机缓存最大客户端数量', 'style="width:200px"'))
          + '<div class="lp-cfg-foot"><button class="el-button el-button--primary" data-ig-save>保存</button></div>')
        + '</div>';
    }

    function tabFile() {
      var d = D.file;
      return '<div class="lp-cfg">'
        + card('文件服务器', row('文件服务名称', inp(d, 'name', '请输入文件服务名称'), '', true)
          + row('服务器地址', inp(d, 'url', '请输入文件服务器访问地址'), '', true)
          + '<div class="lp-cfg-foot"><button class="el-button el-button--primary" data-ig-save>保存</button></div>')
        + '</div>';
    }

    function tabDebug() {
      var d = D.debug;
      return '<div class="lp-cfg">'
        + card('防火墙', row('控制器设备', sw(d, 'fwCtrl', '开启，启用所有控制器主机防火墙规则'))
          + row('网关设备', sw(d, 'fwGw', '开启，启用所有网关主机防火墙规则')))
        + card('DEBUG模式', row('服务类型', '<div class="lp-inline">' + sw(d, 'dbgCtrl', '控制器')
          + sw(d, 'dbgGw', '网关') + sw(d, 'dbgConsole', '管控台') + '</div>')
          + row('调试时长（秒）', inp(d, 'dbgDur', '请输入调试时长', 'style="width:200px"'),
            '到达调试时长后，系统会自动关闭调试模式，请注意!'))
        + card('火焰图分析', row('服务类型', '<div class="lp-inline">' + sw(d, 'flameCtrl', '控制器')
          + sw(d, 'flameGw', '网关') + sw(d, 'flameConsole', '管控台') + '</div>')
          + '<div class="lp-cfg-foot"><button class="el-button el-button--primary" data-ig-save>保存</button></div>')
        + '</div>';
    }

    function tabOperate() {
      var list = OPERATE_PARAMS[S.svc] || [];
      var cols = [
        { t: '序号', k: 'no', w: 70 }, { t: '参数类型', k: 'type', w: 110 },
        { t: '参数名称', k: 'name', w: 300 }, { t: '值', k: 'val', w: 140 },
        { t: '参数说明', k: 'desc', w: 320 }
      ];
      var rows = list.map(function (r, i) { return { no: i + 1, type: r.type, name: r.name, val: r.val, desc: r.desc }; });
      return '<div class="st-single">'
        + '<div class="el-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + ['控制器', '网关', '管控台'].map(function (s) {
          return '<div class="el-tabs__item' + (S.svc === s ? ' is-active' : '') + '" data-ig-svc="' + s + '">' + s + '</div>';
        }).join('') + '</div></div></div>'
        + '<div class="ig-table">' + simpleTable(cols, rows, function () {
          return '<button class="el-button is-text is-danger-text" data-ig-resetp>重置</button>';
        }) + '</div>'
        + '<div class="lp-cfg-foot"><button class="el-button" data-ig-reset>重置</button>'
        + '<button class="el-button el-button--primary" data-ig-save>保存</button></div></div>';
    }

    function tabBiz() {
      var rows = BIZ_PARAMS.map(function (r) { return { name: r.name, builtin: r.builtin, desc: r.desc }; });
      var cols = [{ t: '参数名称', k: 'name', w: 300 }, { t: '系统内置', k: 'builtin', w: 120 }, { t: '参数说明', k: 'desc', w: 420 }];
      return '<div class="st-single"><div class="ig-table">' + simpleTable(cols, rows, function (r, i) {
        return '<button class="el-button is-text" data-bp-row="' + i + '">编辑</button>';
      }) + '</div></div>';
    }

    /* LanguageSetting.vue：语言列表为只读表格（名称 / Locale / 状态 / 默认），无新增删除 */
    function tabLang() {
      var rows = LANGS.map(function (r) { return { name: r.name, code: r.code, st: '启用', def: r.def === '是' ? '✓' : '-' }; });
      var cols = [{ t: '语言名称', k: 'name', w: 220 }, { t: 'Locale代码', k: 'code', w: 200 }, { t: '状态', k: 'st', w: 120 }, { t: '默认', k: 'def', w: 100 }];
      return '<div class="st-single"><div class="ig-table">' + simpleTable(cols, rows) + '</div></div>';
    }

    /* 编辑业务参数（BusinessParamsDrawer.vue）
       750 抽屉（白底）：工具条 新增 / 删除 + 树形可信访问参数表（参数名称 / 值 / 操作 200）；
       父级节点（trusted_access_type=0）可「新建」子级；系统内置行禁止编辑和删除；
       新增/编辑弹窗 500 宽：来源名称(64) / 程序关键字(255) / 关键字(255)，三项必填，后两项仅允许非中文 ASCII。 */
    function openBizParams(row, host) {
      if (!row._tree) row._tree = [];
      var sel = {};
      var uid = -1;
      function walk(fn) {
        (function rec(list, parent) {
          (list || []).forEach(function (n) { fn(n, parent); rec(n.child, n); });
        })(row._tree, null);
      }
      function isBuiltin(n) { return Number(n.is_builtin) === 1; }
      function canDelete(n) { return !isBuiltin(n) && !(n.child || []).some(function (c) { return !canDelete(c); }); }
      function find(id) { var r = null; walk(function (n) { if (n.id === id) r = n; }); return r; }
      function remove(list, id) {
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === id) { list.splice(i, 1); return true; }
          if (list[i].child && remove(list[i].child, id)) return true;
        }
        return false;
      }
      function openDialog(node, parent, after) {
        var isEdit = !!node;
        var d = node ? { origin_name: node.origin_name || '', program_keyword: node.program_keyword || '', keyword: node.keyword || '' }
          : { origin_name: '', program_keyword: '', keyword: '' };
        UI.dialog({
          title: isEdit ? '编辑' : '新增', width: 500,
          body: '<div class="bp-dialog">'
            + '<div class="el-form-item is-required"><label class="el-form-item__label">来源名称</label><div class="el-form-item__content">'
            + '<input class="wz-inp" data-bp-f="origin_name" maxlength="64" placeholder="请输入来源名称，eg：钉钉或360安全浏览器" value="' + esc(d.origin_name) + '"></div></div>'
            + '<div class="el-form-item is-required"><label class="el-form-item__label">程序关键字</label><div class="el-form-item__content">'
            + '<input class="wz-inp" data-bp-f="program_keyword" maxlength="255" placeholder="请输入程序关键字，eg：msedge|Microsoft Edge" value="' + esc(d.program_keyword) + '"></div></div>'
            + '<div class="el-form-item is-required"><label class="el-form-item__label">关键字</label><div class="el-form-item__content">'
            + '<input class="wz-inp" data-bp-f="keyword" maxlength="255" placeholder="请输入关键字，eg：EdgiOS|Edge|Edg|EdgA" value="' + esc(d.keyword) + '"></div></div>'
            + '</div>',
          footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary is-plain" data-act="ok">确定</button>',
          onMount: function (box) {
            /* 研发 @input：去掉中文与全角字符（/^[\x00-\xff]/? 实际用 [^\x00-\xff]） */
            ['program_keyword', 'keyword'].forEach(function (k) {
              var el = box.querySelector('[data-bp-f="' + k + '"]');
              el.addEventListener('input', function () { el.value = el.value.replace(/[^\x00-\xff]/g, ''); });
            });
          },
          onOk: function (box, close) {
            var v = {};
            box.querySelectorAll('[data-bp-f]').forEach(function (el) { v[el.getAttribute('data-bp-f')] = el.value.replace(/^\s+|\s+$/g, ''); });
            if (!v.origin_name) { UI.toast('请输入来源名称', 'error'); return false; }
            if (!v.program_keyword) { UI.toast('请输入程序关键字', 'error'); return false; }
            if (!v.keyword) { UI.toast('请输入关键字', 'error'); return false; }
            if (isEdit) {
              node.origin_name = v.origin_name;
              node.program_keyword = v.program_keyword;
              node.keyword = v.keyword;
            } else {
              var payload = {
                id: uid--, origin_name: v.origin_name, program_keyword: v.program_keyword, keyword: v.keyword,
                trusted_access_type: parent ? 1 : 0, parent_id: parent ? parent.id : 0, is_builtin: 2, child: []
              };
              if (parent) { parent.child = parent.child || []; parent.child.push(payload); }
              else row._tree.push(payload);
            }
            UI.toast(isEdit ? '编辑成功' : '新增成功', 'success');
            close();
            after();
          }
        });
      }
      function paintBody(root) {
        var body = '';
        (function rec(list, depth) {
          (list || []).forEach(function (n) {
            body += '<tr data-bp-id="' + n.id + '">'
              + '<td class="el-table__cell"><label class="wz-check"><input type="checkbox" data-bp-sel="' + n.id + '"'
              + (sel[n.id] ? ' checked' : '') + (canDelete(n) ? '' : ' disabled') + '><i></i></label></td>'
              + '<td class="el-table__cell"><span style="padding-left:' + (depth * 18) + 'px">' + esc(n.origin_name) + '</span></td>'
              + '<td class="el-table__cell">' + esc(n.program_keyword) + '</td>'
              + '<td class="el-table__cell">'
              + (Number(n.trusted_access_type) === 0 ? '<button class="el-button is-text" data-bp-new="' + n.id + '">新建</button>' : '')
              + '<button class="el-button is-text" data-bp-edit="' + n.id + '"' + (isBuiltin(n) ? ' disabled' : '') + '>编辑</button>'
              + '<button class="el-button is-text" data-bp-del-row="' + n.id + '"' + (canDelete(n) ? '' : ' disabled') + '>删除</button>'
              + '</td></tr>';
            rec(n.child, depth + 1);
          });
        })(row._tree, 0);
        root.innerHTML = '<div class="ig-bp-toolbar">'
          + '<button class="el-button el-button--primary is-plain" data-bp-add>新增</button>'
          + '<button class="el-button" data-bp-del' + (Object.keys(sel).length ? '' : ' disabled') + '>删除</button></div>'
          + '<div class="ig-table"><table class="el-table is-fixed-layout"><colgroup><col style="width:55px"><col><col><col style="width:200px"></colgroup>'
          + '<thead><tr><th class="el-table__cell"></th><th class="el-table__cell">参数名称</th><th class="el-table__cell">值</th><th class="el-table__cell">操作</th></tr></thead>'
          + '<tbody>' + (body || '<tr><td class="el-table__cell el-table__empty" colspan="4">暂无数据</td></tr>') + '</tbody></table></div>';
      }
      UI.drawer({
        title: '编辑业务参数', width: 750, bodyClass: 'ig-bp-body',
        body: '<div data-bp-root></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary is-plain" data-bp-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('[data-bp-root]');
          function bind() {
            root.querySelectorAll('[data-bp-sel]').forEach(function (cb) {
              cb.onchange = function () {
                var id = +cb.getAttribute('data-bp-sel');
                if (cb.checked) sel[id] = 1; else delete sel[id];
                paint();
              };
            });
            root.querySelectorAll('[data-bp-add]').forEach(function (b) {
              b.onclick = function () { openDialog(null, null, paint); };
            });
            root.querySelectorAll('[data-bp-new]').forEach(function (b) {
              b.onclick = function () { openDialog(null, find(+b.getAttribute('data-bp-new')), paint); };
            });
            root.querySelectorAll('[data-bp-edit]').forEach(function (b) {
              b.onclick = function () { if (b.disabled) return; openDialog(find(+b.getAttribute('data-bp-edit')), null, paint); };
            });
            root.querySelectorAll('[data-bp-del-row]').forEach(function (b) {
              b.onclick = function () {
                if (b.disabled) return;
                var id = +b.getAttribute('data-bp-del-row');
                UI.confirm({ title: '提示', text: '确认删除该条记录？', onOk: function () {
                  remove(row._tree, id); delete sel[id]; paint();
                } });
              };
            });
            var bd = root.querySelector('[data-bp-del]');
            if (bd) bd.onclick = function () {
              var ids = Object.keys(sel).map(Number);
              if (!ids.length) return;
              UI.confirm({ title: '提示', text: '确认删除选中的 ' + ids.length + ' 条记录', onOk: function () {
                ids.forEach(function (id) { remove(row._tree, id); delete sel[id]; });
                paint();
              } });
            };
          }
          function paint() { paintBody(root); bind(); }
          box.querySelector('[data-bp-save]').onclick = function () { UI.toast('保存成功', 'success'); close(); };
          paint();
        }
      });
    }

    function render(host) {
      var body = S.tab === 'iam' ? tabIam() : S.tab === 'web' ? tabWeb() : S.tab === 'file' ? tabFile()
        : S.tab === 'debug' ? tabDebug() : S.tab === 'operate' ? tabOperate()
          : S.tab === 'biz' ? tabBiz() : tabLang();
      host.innerHTML = '<div class="st-single">'
        + '<div class="el-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + TABS.map(function (t) {
          return '<div class="el-tabs__item' + (S.tab === t.k ? ' is-active' : '') + '" data-ig-tab="' + t.k + '">' + t.t + '</div>';
        }).join('') + '</div></div></div><div id="igBody">' + body + '</div></div>';

      host.querySelectorAll('[data-ig-tab]').forEach(function (t) {
        t.onclick = function () { S.tab = t.getAttribute('data-ig-tab'); render(host); };
      });
      host.querySelectorAll('[data-ig-svc]').forEach(function (t) {
        t.onclick = function () { S.svc = t.getAttribute('data-ig-svc'); render(host); };
      });
      var d = D[S.tab];
      if (d) {
        host.querySelectorAll('[data-ig]').forEach(function (el) {
          el.oninput = el.onchange = function () { d[el.getAttribute('data-ig')] = el.value; };
        });
        host.querySelectorAll('[data-ig-sw]').forEach(function (cb) {
          cb.onchange = function () { d[cb.getAttribute('data-ig-sw')] = cb.checked ? 1 : 0; };
        });
      }
      var save = host.querySelector('[data-ig-save]');
      if (save) save.onclick = function () {
        if (S.tab === 'iam') {
          if (!/^https?:\/\//.test(D.iam.url)) return UI.toast('请输入身份管理服务API访问地址', 'error');
          if (!D.iam.secret) return UI.toast('请输入身份密钥/AppSecret', 'error');
        }
        if (S.tab === 'file') {
          if (!D.file.name) return UI.toast('请输入文件服务名称', 'error');
          if (!/^https?:\/\//.test(D.file.url)) return UI.toast('请输入文件服务器访问地址', 'error');
        }
        if (S.tab === 'debug' && !/^\d+$/.test(String(D.debug.dbgDur))) return UI.toast('请输入数字值', 'error');
        UI.toast('保存成功', 'success');
      };
      var rs = host.querySelector('[data-ig-reset]');
      if (rs) rs.onclick = function () { render(host); UI.toast('已重置', 'info'); };
      var rp = host.querySelector('[data-ig-resetp]');
      if (rp) rp.onclick = function () { UI.toast('该参数会还原为系统默认值，确认要重置?', 'info'); };
      host.querySelectorAll('[data-bp-row]').forEach(function (b) {
        b.onclick = function () { openBizParams(BIZ_PARAMS[+b.getAttribute('data-bp-row')], host); };
      });
    }
    window.PAGES[ROUTE] = { title: '系统参数', render: render };
  })();

  /* ============================ 快捷访问 ============================ */
  (function () {
    var ROUTE = '/system/quick-access/index';
    var cols = [
      { t: '应用名称', w: 260, render: function (r) { return esc(r.name); } },
      { t: '应用地址', w: 420, render: function (r) { return LP.ell(r.url); }, raw: function (r) { return r.url; } },
      { t: '启用', w: 110, align: 'center', render: function (r) { return LP.tag(r.on ? '是' : '否', r.on ? 'success' : 'info'); }, raw: function (r) { return r.on ? '是' : '否'; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      /* 研发 System/QuickAccess/index.vue 未传 column-setting */
      colset: false,
      cols: cols,
      rows: function () { return SYS_QUICK; },
      addText: '新增',
      rowOps: '<button class="el-button is-text" data-lp-op="toggle">启用/禁用</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑快捷访问' : '新增快捷访问', cardTitle: '快捷访问',
          row: row, blank: { name: '', url: '', on: 1 },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('应用名称', input('name', '请输入应用名称'), { required: true })
              + frow('应用地址', input('url', '请输入应用地址'), { required: true })
              + frow('启用', sw('on', '开启'));
          },
          validate: function (d) {
            if (!d.name) return '请输入应用名称';
            if (!/^https?:\/\//.test(d.url)) return '请输入正确的应用地址';
            return '';
          },
          save: function (d) {
            if (d.id) {
              var i = SYS_QUICK.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) SYS_QUICK[i] = d;
            } else { d.id = 'sq-' + Date.now(); SYS_QUICK.push(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = SYS_QUICK.length - 1; i >= 0; i--) if (ids.indexOf(SYS_QUICK[i].id) > -1) SYS_QUICK.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = {
      title: '快捷访问',
      render: function (host) {
        LP.listPage(host, P);
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="toggle"]');
            if (v) {
              var r = LP.row(v);
              r.on = r.on ? 0 : 1;
              UI.toast('状态更新成功', 'success');
              window.PAGES[ROUTE].render(host);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ============================ 页面定制 ============================ */
  (function () {
    var ROUTE = '/system/setting/page';
    function render(host) {
      var d = SYS_PAGE;
      function row(label, ctl, help) {
        return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
          + '<div class="el-form-item__content">' + ctl
          + (help ? '<div class="el-form-item__tip">' + help + '</div>' : '') + '</div></div>';
      }
      function inp(k, ph) {
        return '<input class="wz-inp" data-pg="' + k + '" value="' + esc(d[k]) + '" placeholder="' + esc(ph) + '">';
      }
      function sw(k, label) {
        return '<label class="wz-check"><input type="checkbox" data-pg-sw="' + k + '"' + (d[k] ? ' checked' : '') + '><i></i>' + esc(label) + '</label>';
      }
      host.innerHTML = '<div class="st-single"><div class="lp-cfg">'
        + card('品牌信息', row('平台名称', inp('title', '请输入平台名称'))
          + row('平台 Logo', '<span class="st-scope" data-pg-view="logo">' + esc(d.logo) + '</span>'
            + '<button class="el-button el-button--small" style="margin-left:8px" data-pg-upload="logo">上传 Logo</button>'
            + '<input type="file" class="hide" data-pg-file="logo" accept=".png,.svg">')
          + row('浏览器图标', '<span class="st-scope" data-pg-view="favicon">' + esc(d.favicon) + '</span>'
            + '<button class="el-button el-button--small" style="margin-left:8px" data-pg-upload="favicon">上传图标</button>'
            + '<input type="file" class="hide" data-pg-file="favicon" accept=".png">')
          + row('版权信息', inp('copyright', '请输入版权信息')))
        + card('界面配置', row('主题色', '<select class="wz-sel" data-pg="theme">'
          + ['标准蓝', '深海蓝', '科技青'].map(function (t) {
            return '<option' + (d.theme === t ? ' selected' : '') + '>' + t + '</option>';
          }).join('') + '</select>')
          + row('登录背景', '<select class="wz-sel" data-pg="loginBg">'
            + ['默认背景', '自定义图片'].map(function (t) {
              return '<option' + (d.loginBg === t ? ' selected' : '') + '>' + t + '</option>';
            }).join('') + '</select>')
          + row('显示快捷访问', sw('showQuick', '开启'))
          + row('显示数据中心切换', sw('showDcSwitch', '开启')))
        + '<div class="lp-cfg-foot"><button class="el-button" data-pg-preview>预览</button>'
        + '<button class="el-button el-button--primary" data-pg-save>保存</button></div></div></div>';
      host.querySelectorAll('[data-pg]').forEach(function (el) {
        el.oninput = el.onchange = function () { d[el.getAttribute('data-pg')] = el.value; };
      });
      host.querySelectorAll('[data-pg-sw]').forEach(function (cb) {
        cb.onchange = function () { d[cb.getAttribute('data-pg-sw')] = cb.checked ? 1 : 0; };
      });
      host.querySelectorAll('[data-pg-upload]').forEach(function (b) {
        b.onclick = function () { host.querySelector('[data-pg-file="' + b.getAttribute('data-pg-upload') + '"]').click(); };
      });
      host.querySelectorAll('[data-pg-file]').forEach(function (f) {
        f.onchange = function () {
          if (!f.files || !f.files[0]) return;
          var k = f.getAttribute('data-pg-file');
          var file = f.files[0];
          d[k] = file.name;
          var v = host.querySelector('[data-pg-view="' + k + '"]');
          if (v) v.textContent = file.name;
          UI.toast('上传成功', 'success');
          f.value = '';
        };
      });
      host.querySelector('[data-pg-save]').onclick = function () {
        if (!d.title) return UI.toast('请输入平台名称', 'error');
        UI.toast('保存成功', 'success');
      };
      host.querySelector('[data-pg-preview]').onclick = function () {
        UI.dialog({
          title: '页面预览', width: 620,
          body: '<div class="lp-preview"><div class="lp-preview-top"><b>' + esc(d.title) + '</b></div>'
            + '<div class="lp-preview-body"><span>' + esc(d.logo) + '</span>'
            + '<div class="lp-preview-line"></div><div class="lp-preview-line short"></div></div>'
            + '<div class="lp-preview-foot">' + esc(d.copyright) + '</div></div>',
          footer: '<button class="el-button" data-act="ok">关闭</button>'
        });
      };
    }
    window.PAGES[ROUTE] = { title: '页面定制', render: render };
  })();

  /* ============================ 产品许可 ============================ */
  /* 研发：System/License/index.vue + components/LicenseTable / LicenseInfo / Authorize
     三张 DrawerCard：许可文件（表格）、License授权信息（网关 4 项 + 三张环形用量卡）、
     终端授权（PC桌面版 / Linux版 / 移动版三列 + 设置抽屉终端许可策略） */
  (function () {
    var ROUTE = '/system/license/index';
    var GATE_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3l7 3v5c0 4.4-2.9 8.2-7 9.5-4.1-1.3-7-5.1-7-9.5V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>';
    function pieSvg(pct, color) {
      var p = Math.max(0, Math.min(100, pct));
      return '<svg class="lic-pie-svg" viewBox="0 0 160 160" aria-hidden="true">'
        + '<circle cx="80" cy="80" r="58" fill="none" stroke="#eeeeee" stroke-width="20"/>'
        + (p > 0 ? '<circle cx="80" cy="80" r="58" fill="none" stroke="' + color + '" stroke-width="20" pathLength="100" stroke-dasharray="' + p + ' ' + (100 - p) + '" transform="rotate(-90 80 80)"/>' : '')
        + '</svg>';
    }
    function headIcon() {
      return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>';
    }
    function usageHtml(item, color) {
      var pct = item.total ? Math.round(item.used / item.total * 100) : 0;
      return '<div class="lic-info"><div class="lic-info-head">' + headIcon() + '<span>' + esc(item.title) + '</span></div>'
        + '<div class="lic-info-content">'
        + '<div class="lic-pie">' + pieSvg(pct, color) + '</div>'
        + '<div class="lic-counts">'
        + '<p><span class="num">' + LP.num(item.total) + '</span><span>授权量</span></p>'
        + '<p><span class="num">' + LP.num(item.used) + '</span><span>已使用</span></p>'
        + '</div></div></div>';
    }
    function renderLicense(host) {
      var L = SYS_LICENSE;
      var rows = L.licenseRows || [];
      var statusMap = { 0: '正常', 1: '正常', 2: '异常', 3: '异常', 4: '异常' };
      var tableHtml = '<table class="lic-table"><thead><tr>'
        + '<th style="width:40%">客户名称</th><th style="width:30%">许可有效期</th><th style="width:30%">许可状态</th></tr></thead><tbody>';
      if (!rows.length) tableHtml += '<tr><td colspan="3" class="lic-empty">暂无数据</td></tr>';
      else rows.forEach(function (r, i) {
        var st = statusMap[Number(r.node_status)] || '异常';
        tableHtml += '<tr>'
          + (i === 0 ? '<td rowspan="' + rows.length + '">' + esc(r.project_name) + '</td><td rowspan="' + rows.length + '">' + esc(r.dead_line) + '</td>' : '')
          + '<td class="lic-st-cell">' + LP.tag(st, st === '正常' ? 'success' : 'danger') + '</td></tr>';
      });
      tableHtml += '</tbody></table>';

      var ta = L.termAuth;
      var typeLabel = ta.mode === 1 ? '注册设备' : '在线设备';
      var colsHtml = ta.items.map(function (it) {
        var topLabel = it.explicit ? '授权数' : '最大许可数';
        var topVal = it.top === -1 ? '无上限' : LP.num(it.top);
        return '<span>' + topLabel + '：' + topVal + '</span>';
      }).join('');
      var usedHtml = ta.items.map(function (it) { return '<span>已使用数：' + LP.num(it.used) + '</span>'; }).join('');
      var headHtml = ta.items.map(function (it) { return '<span>' + esc(it.name) + '</span>'; }).join('');

      host.innerHTML = '<div class="lic-page">'
        + '<div class="drawer-card lic-card">'
        + '<div class="drawer-card-title lic-title"><span>许可文件<span class="lic-code">（许可编号：' + esc(L.code) + '）</span></span>'
        + '<span class="lic-upload"><button class="el-button el-button--primary" data-lic-upload>许可文件</button>'
        + '<input type="file" class="hide" data-lic-file accept=".lic"></span></div>'
        + '<div class="drawer-card-body">' + tableHtml + '</div></div>'
        + '<div class="drawer-card lic-card">'
        + '<div class="drawer-card-title lic-title"><span>License授权信息</span>'
        + '<button class="el-button" data-lic-refresh>刷新</button></div>'
        + '<div class="drawer-card-body">'
        + '<div class="lic-gateway-box"><div class="lic-gateway-head"><span class="lic-gw-ico">' + GATE_ICON + '</span><span>零信任网关授权</span></div>'
        + '<div class="lic-gateway-grid">' + L.gates.map(function (g) {
            return '<div class="lic-gateway-item' + (g.ok ? ' is-active' : '') + '">'
              + '<span class="lic-gw-name"><span class="lic-gw-ico">' + GATE_ICON + '</span><span>' + esc(g.t) + '</span></span>'
              + LP.tag(g.ok ? '已授权' : '未授权', g.ok ? 'success' : 'info') + '</div>';
          }).join('') + '</div></div>'
        + '<div class="lic-usage-grid">'
        + usageHtml({ title: 'SDP服务使用量', used: L.sdp.used, total: L.sdp.total }, '#9083F6')
        + usageHtml({ title: '应用系统使用量', used: L.app.used, total: L.app.total }, '#47C5C1')
        + usageHtml({ title: '终端设备使用量', used: L.term.used, total: L.term.total }, '#578EF1')
        + '</div></div></div>'
        + '<div class="drawer-card lic-card">'
        + '<div class="drawer-card-title lic-title"><span>终端授权<span class="lic-type">（授权类型：' + typeLabel + '）</span></span>'
        + '<button class="el-button el-button--primary" data-lic-setting>设置</button></div>'
        + '<div class="drawer-card-body"><div class="lic-auth-wrap">'
        + '<div class="lic-auth-row lic-auth-head">' + headHtml + '</div>'
        + '<div class="lic-auth-row">' + colsHtml + '</div>'
        + '<div class="lic-auth-row">' + usedHtml + '</div>'
        + '</div></div></div>'
        + '</div>';

      var up = host.querySelector('[data-lic-upload]');
      var fi = host.querySelector('[data-lic-file]');
      if (up && fi) {
        up.onclick = function () { fi.click(); };
        fi.onchange = function () {
          if (!fi.files || !fi.files[0]) return;
          var file = fi.files[0];
          /* 研发 beforeUpload：file.size/1024 > 500 → 超过 500kb；name.includes('.lic') 校验格式 */
          if ((file.size || 0) / 1024 > 500) { UI.toast('上传文件大小不能超过500kb', 'error'); fi.value = ''; return; }
          if (file.name.indexOf('.lic') < 0) { UI.toast('上传文件只能是.lic格式!', 'error'); fi.value = ''; return; }
          SYS_LICENSE.file.name = file.name;
          UI.toast('上传成功', 'success');
          fi.value = '';
        };
      }
      var rf = host.querySelector('[data-lic-refresh]');
      if (rf) rf.onclick = function () { renderLicense(host); };
      var st = host.querySelector('[data-lic-setting]');
      if (st) st.onclick = function () { openAuthorize(host); };
    }

    function openAuthorize(host) {
      var L = SYS_LICENSE, ta = L.termAuth;
      var total = L.term.total, used = L.term.used, maxTop = ta.maxTop || total;
      var items = JSON.parse(JSON.stringify(ta.items));
      var body = '<div class="lic-authz">'
        + '<div class="lic-authz-tip">'
        + '<div>license授权终端总量为' + LP.num(total) + '，已授权分配' + LP.num(used) + '，终端许可配置说明：</div>'
        + '<div>各类型终端使用数量最大不超过' + LP.num(maxTop) + '</div>'
        + '<div>若该类型终端未设置，表示无限使用，只要授权量还未满额即可注册使用</div>'
        + '</div><div class="lic-authz-form">'
        + items.map(function (it) {
            var dis = !!it.explicit;
            var noLimit = it.top === -1;
            var ph = it.key === 'mobile' ? '请输入最大的上限许可数量' : '请输入授权数量';
            return '<div class="lic-authz-item"><label class="lic-authz-label">' + esc(it.name) + '</label>'
              + '<div class="lic-authz-ctl"><div class="lic-authz-radios">'
              + '<label class="wz-radio"><input type="radio" name="lz_' + it.key + '" value="0" data-authz-type="' + it.key + '"'
              + (!noLimit ? ' checked' : '') + (dis && noLimit ? ' disabled' : '') + '><i></i>具体许可数</label>'
              + '<label class="wz-radio"><input type="radio" name="lz_' + it.key + '" value="1" data-authz-type="' + it.key + '"'
              + (noLimit ? ' checked' : '') + (dis && !noLimit ? ' disabled' : '') + '><i></i>无上限</label>'
              + '</div>'
              + '<input class="wz-inp lic-authz-inp" maxlength="10" data-authz-input="' + it.key + '" placeholder="' + ph + '" value="'
              + (noLimit ? '' : esc(it.top)) + '"' + (noLimit ? ' style="display:none"' : '') + (dis ? ' disabled' : '') + '>'
              + (dis ? '<div class="lic-authz-hint">当前终端license授权下发，无法修改</div>' : '')
              + '</div></div>';
          }).join('')
        + '</div></div>';

      UI.drawer({
        title: '终端许可策略', width: 600, bodyClass: 'sag-drawer--white-body lic-authz-drawer',
        body: body,
        footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">保存</button>',
        onMount: function (box) {
          box.querySelectorAll('[data-authz-type]').forEach(function (rd) {
            rd.onchange = function () {
              var key = rd.getAttribute('data-authz-type');
              var inp = box.querySelector('[data-authz-input="' + key + '"]');
              if (!inp) return;
              if (rd.value === '1') { inp.style.display = 'none'; inp.value = '-1'; }
              else {
                inp.style.display = '';
                if (inp.value === '' || inp.value === '-1') inp.value = '0';
              }
            };
          });
          box.querySelectorAll('[data-authz-input]').forEach(function (inp) {
            inp.oninput = function () {
              var v = inp.value.replace(/[^\d]/g, '');
              if (v !== inp.value) inp.value = v;
            };
          });
        },
        onOk: function () {
          for (var i = 0; i < items.length; i++) {
            var it = items[i];
            var rd = document.querySelector('.sag-drawer input[name="lz_' + it.key + '"]:checked');
            var val = rd ? rd.value : (it.top === -1 ? '1' : '0');
            if (val === '1') { it.top = -1; continue; }
            var inp = document.querySelector('.sag-drawer [data-authz-input="' + it.key + '"]');
            var raw = inp ? String(inp.value).trim() : String(it.top);
            if (raw === '' || !/^\d+$/.test(raw)) {
              UI.toast(it.key === 'mobile' ? '请输入最大的上限许可数量' : '请输入授权数量', 'error');
              return false;
            }
            var n = Number(raw);
            if (n > maxTop) { UI.toast('授权数量不能大于' + maxTop, 'error'); return false; }
            it.top = n;
          }
          ta.items = items;
          UI.toast('授权成功', 'success');
          setTimeout(function () { renderLicense(host); }, 0);
        }
      });
    }

    window.PAGES[ROUTE] = {
      title: '产品许可',
      render: function (host) { renderLicense(host); }
    };
  })();
})();
