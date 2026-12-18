/* ==========================================================================
   网络模块（1.8.4.0 复刻）
   路由与事实源：
     /network/device/control    Network/Device/Control/index.vue
     /network/device/colony     Network/Device/Colony/index.vue
     /network/device/strategy   Network/Device/Strategy/index.vue
     /network/device/log        Network/Device/Log/index.vue
     /network/device/cert       Network/Device/Cert/index.vue
     /network/manage/sdp        Network/Manage/Sdp/index.vue
     /network/manage/virtual    Network/Manage/Virtual/index.vue
     /network/manage/agent_work Network/Manage/AgentWork/index.vue
     /network/manage/firewall   Network/Manage/Firewall/index.vue
     /network/manage/sdp_proxy  Network/Manage/SdpProxy/index.vue
   文案：public/locales/zh-CN/network.json
   ========================================================================== */
(function () {
  var esc = LP.esc;

  function card(title, body, extra) {
    return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
      + (extra ? '<span class="lp-card-extra">' + extra + '</span>' : '') + '</div>'
      + '<div class="drawer-card-body">' + body + '</div></div>';
  }
  function toggleText(v) { return v ? LP.tag('开启', 'success') : LP.tag('关闭', 'info'); }

  /* ============================== 控制器 ============================== */
  (function () {
    var ROUTE = '/network/device/control';
    var S = { F: {}, page: 1, size: 10, node: '' };
    var ENGINES = ['策略引擎-深圳-A', '策略引擎-深圳-B', '策略引擎-北京-A', '策略引擎-上海-A'];
    /* 控制器服务（研发 fetchGetNetworkDeviceConsoleGroup）：左树一级节点，可增删改 */
    var SRV = [];
    function services() {
      if (!SRV.length) {
        NET_CONTROLLERS.forEach(function (c) {
          if (!SRV.some(function (s) { return s.name === c.svc; })) SRV.push({ id: 'ns-' + SRV.length, name: c.svc, desc: '' });
        });
      }
      return SRV;
    }

    var cols = [
      { t: '控制器名称', w: 170, render: function (r) { return esc(r.name); } },
      { t: '所属服务', w: 180, render: function (r) { return esc(r.svc); } },
      { t: '设备状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } },
      { t: '终端通信IP', w: 140, render: function (r) { return LP.mono(r.tip); }, raw: function (r) { return r.tip; } },
      { t: '管控通信IP', w: 140, render: function (r) { return LP.mono(r.mip); }, raw: function (r) { return r.mip; } },
      { t: '主策略引擎', w: 160, render: function (r) { return esc(r.master || '—'); }, raw: function (r) { return r.master || '—'; } },
      { t: '备策略引擎', w: 160, render: function (r) { return esc(r.reserve || '—'); }, raw: function (r) { return r.reserve || '—'; } },
      { t: '在线终端', w: 110, align: 'right', render: function (r) { return LP.num(r.term); }, raw: function (r) { return r.term; } },
      { t: '在线用户', w: 110, align: 'right', render: function (r) { return LP.num(r.user); }, raw: function (r) { return r.user; } }
    ];

    var P = {
      S: S,
      tree: { title: '控制器服务', head: '', nodes: [] },
      search: [
        { k: 'st', type: 'select', ph: '在线状态', opts: ['在线', '离线'] },
        { k: 'name', ph: '控制器名称' },
        { k: 'tip', ph: '终端通信IP' },
        { k: 'mip', ph: '管控通信IP' }
      ],
      cols: cols,
      rows: function () {
        return NET_CONTROLLERS.filter(function (c) { return !S.node || c.svc === S.node; });
      },
      match: function (r, F) { return match(r, F); },
      addText: '新增',
      extraBtn: '<button class="el-button" data-nc-engine>更改策略引擎</button>',
      opsW: 200,
      rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text" data-lp-op="manage">管理</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) { edit(row, host); },
      remove: function (ids) { removeIds(ids); },
      treeAct: function (kind, host) {
        var cur = S.node ? services().filter(function (s) { return s.name === S.node; })[0] : null;
        if (kind === 'add') return serverEdit(null, host);
        if (!cur) return UI.toast('请先选择控制器服务', 'warning');
        if (kind === 'edit') return serverEdit(cur, host);
        UI.confirm({
          title: '确认删除?', text: '确定删除选定的控制器吗？', okText: '删除', tone: 'danger',
          onOk: function () {
            SRV = SRV.filter(function (s) { return s.id !== cur.id; });
            S.node = '';
            UI.toast('删除成功', 'success');
            window.PAGES[ROUTE].render(host);
          }
        });
      }
    };

    function match(r, F) {
      if (F.st && r.st !== F.st) return false;
      if (F.name && r.name.indexOf(F.name) < 0) return false;
      if (F.tip && r.tip.indexOf(F.tip) < 0) return false;
      if (F.mip && r.mip.indexOf(F.mip) < 0) return false;
      return true;
    }
    function removeIds(ids) {
      for (var i = NET_CONTROLLERS.length - 1; i >= 0; i--) {
        if (ids.indexOf(NET_CONTROLLERS[i].id) > -1) NET_CONTROLLERS.splice(i, 1);
      }
    }

    /* ---------------------------- 控制器新增/编辑（三段卡片） ---------------------------- */
    function edit(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row))
        : { id: '', name: '', describe: '', svc: services().length ? services()[0].name : '', tip: '', mip: '', master: '', reserve: '', st: '在线' };
      UI.drawer({
        title: isEdit ? '编辑控制器' : '新增控制器',
        width: 680, bodyClass: 'has-cards', body: '<div id="ncEdit" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-nc-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#ncEdit');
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
          function ta(k, ph, max) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><textarea class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" rows="3" style="padding-right:46px;resize:vertical">' + esc(v)
              + '</textarea><i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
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
                return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '')
                  + (typeof o === 'object' && o.disabled ? ' disabled' : '') + '>' + esc(t) + '</option>';
              }).join('') + '</select>';
          }
          function html() {
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('控制器名称', isEdit ? input('name', '', 'disabled') : inpCount('name', '请输入控制器名称', 20), { required: !isEdit })
              + frow('控制器描述', isEdit ? ta('describe', '', 200) : ta('describe', '请输入控制器描述', 200), { required: !isEdit })
              + frow('所属服务', select('svc', services().map(function (s) { return s.name; }), '请选择控制器所属服务'), { required: true })
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">网络连接</div><div class="drawer-card-body">'
              + frow('终端通信IP', input('tip', '请输入终端设备通信IP地址'), { required: true })
              + frow('管控通信IP', input('mip', '请输入控制器与网关集群通信的IP地址'), { required: true })
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">策略引擎</div><div class="drawer-card-body">'
              + frow('主服务集群', select('master', ENGINES.map(function (e) { return { v: e, t: e, disabled: e === d.reserve }; }),
                '请选择策略引擎主用服务集群'), { required: true })
              + frow('备服务集群', select('reserve', ENGINES.map(function (e) { return { v: e, t: e, disabled: e === d.master }; }),
                '请选择策略引擎备用服务集群'))
              + '</div></div>';
          }
          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              el.oninput = function () {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              };
              el.onchange = function () { d[k] = el.value; if (k === 'master' || k === 'reserve') paint(); };
            });
          }
          function paint() { root.innerHTML = html(); bind(); }
          paint();

          box.querySelector('[data-nc-save]').onclick = function () {
            if (!d.name) return UI.toast('请输入控制器名称', 'error');
            if (!d.svc) return UI.toast('请选择控制器所属服务', 'error');
            if (!d.tip) return UI.toast('请输入终端设备通信IP地址', 'error');
            if (!d.mip) return UI.toast('请输入控制器与网关集群通信的IP地址', 'error');
            if (!d.master) return UI.toast('请选择策略引擎主用服务集群', 'error');
            if (d.id) {
              var i = NET_CONTROLLERS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) NET_CONTROLLERS[i] = d;
            } else {
              d.id = 'nc-' + Date.now(); d.term = 0; d.user = 0;
              NET_CONTROLLERS.unshift(d);
            }
            UI.toast('保存成功', 'success');
            close();
            window.PAGES[ROUTE].render(host);
          };
        }
      });
    }

    /* ---------------------------- 控制器服务新增/编辑（左树 + 号） ---------------------------- */
    function serverEdit(row, host) {
      var isEdit = !!row;
      var d = row ? JSON.parse(JSON.stringify(row)) : { id: '', name: '', desc: '', sdpLimit: 0, sdp: [] };
      if (!d.sdp) d.sdp = [];
      UI.drawer({
        title: isEdit ? '编辑控制器服务' : '新增控制器服务',
        width: 560, bodyClass: 'has-cards', body: '<div id="ncSrv" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-nc-srv-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#ncSrv');
          function frow(label, ctl, o) {
            o = o || {};
            return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
              + '<label class="el-form-item__label">' + esc(label) + '</label>'
              + '<div class="el-form-item__content">' + ctl
              + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
          }
          function inpCount(k, ph, max, attrs) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><input class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '" ' + (attrs || '') + '>'
              + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
          function ta(k, ph, max) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><textarea class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" rows="3" style="resize:vertical">' + esc(v) + '</textarea>'
              + '<i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
          function html() {
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('服务名称', isEdit ? inpCount('name', '', 20, 'disabled') : inpCount('name', '请输入服务名称', 20), { required: !isEdit })
              + frow('服务描述', ta('desc', isEdit ? '' : '请输入服务描述', 200))
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">SDP服务</div><div class="drawer-card-body">'
              + frow('推荐权限', '<label class="wz-check"><input type="checkbox" data-ck="sdpLimit"'
                + (d.sdpLimit ? ' checked' : '') + '><i></i>开启，仅允许连接指定的SDP服务</label>')
              + (d.sdpLimit
                ? frow('SDP服务', '<div class="rs-stack"><div class="rs-inline">'
                  + '<input class="wz-inp" data-f="sdpName" placeholder="请选择允许连接的SDP服务" style="flex:1">'
                  + '<button class="el-button el-button--primary" data-nc-add-sdp>新增</button></div>'
                  + '<table class="rs-mini-table"><thead><tr><th>SDP服务</th><th style="width:80px">操作</th></tr></thead><tbody>'
                  + (d.sdp.length ? d.sdp.map(function (s, i) {
                    return '<tr><td>' + esc(s) + '</td><td><button class="el-button is-text is-danger-text" data-nc-del-sdp="'
                      + i + '">删除</button></td></tr>';
                  }).join('') : '<tr><td colspan="2" class="rs-empty">暂无SDP服务</td></tr>')
                  + '</tbody></table></div>')
                : '')
              + '</div></div>';
          }
          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              el.oninput = function () {
                d[k] = el.value;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = el.value.length + '/' + (el.getAttribute('maxlength') || '');
                }
              };
            });
            var ck = root.querySelector('[data-ck="sdpLimit"]');
            if (ck) ck.onchange = function () { d.sdpLimit = ck.checked ? 1 : 0; paint(); };
            var add = root.querySelector('[data-nc-add-sdp]');
            if (add) add.onclick = function () {
              var nm = (root.querySelector('[data-f="sdpName"]') || {}).value || '';
              if (!nm) return UI.toast('请选择允许连接的SDP服务', 'error');
              if (d.sdp.indexOf(nm) > -1) return UI.toast(nm + '已经添加了', 'error');
              d.sdp.push(nm); paint();
            };
            root.querySelectorAll('[data-nc-del-sdp]').forEach(function (btn) {
              btn.onclick = function () { d.sdp.splice(+btn.getAttribute('data-nc-del-sdp'), 1); paint(); };
            });
          }
          function paint() { root.innerHTML = html(); bind(); }
          paint();

          box.querySelector('[data-nc-srv-save]').onclick = function () {
            if (!d.name) return UI.toast('请输入服务名称', 'error');
            if (d.sdpLimit && !d.sdp.length) return UI.toast('请添加SDP服务', 'error');
            if (isEdit) {
              var i = services().findIndex(function (x) { return x.id === d.id; });
              if (i > -1) services()[i] = d;
              NET_CONTROLLERS.forEach(function (c) { if (c.svc === row.name) c.svc = d.name; });
            } else {
              d.id = 'ns-' + Date.now();
              services().push(d);
              S.node = d.name;
            }
            UI.toast('保存成功', 'success');
            close();
            window.PAGES[ROUTE].render(host);
          };
        }
      });
    }

    /* ---------------------------- 更改策略引擎（500 弹窗，批量） ---------------------------- */
    function engineDialog(rows, host) {
      var d = { master: '', reserve: '' };
      UI.dialog({
        title: '设置策略引擎服务', width: 500,
        body: '<div class="el-form-item is-required"><label class="el-form-item__label">主服务集群</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" data-f="master">'
          + '<option value="">请选择主服务集群</option>' + ENGINES.map(function (e) { return '<option>' + esc(e) + '</option>'; }).join('')
          + '</select></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">备服务集群</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" data-f="reserve">'
          + '<option value="">请选择备服务集群</option>' + ENGINES.map(function (e) { return '<option>' + esc(e) + '</option>'; }).join('')
          + '</select></div></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
        onMount: function (box) {
          box.querySelectorAll('[data-f]').forEach(function (el) { el.onchange = function () { d[el.getAttribute('data-f')] = el.value; }; });
        },
        onOk: function (box, close) {
          if (!d.master) { UI.toast('请选择主服务集群', 'error'); return false; }
          rows.forEach(function (r) { r.master = d.master; r.reserve = d.reserve; });
          UI.toast('更改策略引擎成功', 'success');
          close();
          window.PAGES[ROUTE].render(host);
        }
      });
    }

    /* ---------------------------- 控制器详情（750 三段） ----------------------------
       views/Network/Device/Control/ControllerDetail.vue：
       基本信息（sag-description label-width 110）/ 负载分析（卡头时间切换，在线设备趋势 + 主机负载趋势并排）/
       设备监控（卡头时间切换 + 会话记录/告警事件页签 + sag-table show-pagination） */
    function detail(r, host) {
      var online = r.st === '在线';
      var TIMES = ['今日', '7日', '本周', '本月'];
      function seg(name) {
        return '<div class="hm-radio" data-seg="' + name + '">'
          + TIMES.map(function (t, i) {
            return '<span class="hm-rb' + (i === 0 ? ' on' : '') + '" data-seg-v="' + i + '">' + t + '</span>';
          }).join('') + '</div>';
      }
      function chartBox(key, title) {
        return '<div class="nc-chart"><div class="nc-chart-t">' + esc(title) + '</div>'
          + '<div class="gw-chart-box" style="height:250px" data-chart="' + key + '"></div></div>';
      }

      var body = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
        + '<div class="gw-desc">'
        + [['控制器：', esc(r.name)],
          ['状态：', '<span class="tp-dot" style="background:' + (online ? '#00B42A' : '#C9CDD4') + '"></span>' + (online ? '在线' : '离线')],
          ['终端通信IP：', LP.mono(r.tip)],
          ['管控通信IP：', LP.mono(r.mip)],
          ['主策略引擎：', esc(r.master || '—')],
          ['备策略引擎：', esc(r.reserve || '—')],
          ['在线终端：', LP.num(r.term)]].map(function (x) {
            return '<div class="gw-desc-item"><span class="k">' + esc(x[0]) + '</span><span class="v">' + x[1] + '</span></div>';
          }).join('')
        + '</div></div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">负载分析'
        + '<span class="dc-head-r">' + seg('nc-chart') + '</span></div><div class="drawer-card-body">'
        + '<div class="nc-charts">' + chartBox('ncOnline', '在线设备趋势') + chartBox('ncLoad', '主机负载趋势') + '</div>'
        + '</div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">设备监控'
        + '<span class="dc-head-r">' + seg('nc-table') + '</span></div><div class="drawer-card-body">'
        + '<div class="el-tabs lp-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + '<div class="el-tabs__item is-active" data-nc-tab="session">会话记录</div>'
        + '<div class="el-tabs__item" data-nc-tab="warn">告警事件</div>'
        + '</div></div></div><div id="ncDtb"></div>'
        + '</div></div>';

      UI.drawer({
        width: 750, bodyClass: 'has-cards',
        titleHtml: esc(r.name) + '<span class="el-tag el-tag--small el-tag--dark el-tag--' + (online ? 'success' : 'info')
          + '" style="margin-left:12px">' + (online ? '在线' : '离线') + '</span>',
        body: body,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (box) {
          var tab = 'session', chartT = 0, tableT = 0, page = 1, size = 10;
          var POINTS = [12, 24, 28, 30];
          var SESSION_MAX = [12, 12, 12, 12];
          var WARN_MAX = [4, 8, 12, 16];

          /* 会话记录：取终端模块「在线设备」里归属本控制器的记录，终端标识/用户ID/IP/连接时间/在线时长/单包鉴权直接引用，
             保证与终端模块口径一致；离线控制器无会话 */
          var devs = (typeof TERM_ONLINE_DEVICES !== 'undefined' ? TERM_ONLINE_DEVICES : [])
            .filter(function (d) { return d.ctrl === r.name; });
          function sessionRows() {
            if (!online) return [];
            return devs.map(function (d) {
              return {
                agent: d.agent, uid: d.uid, ip: d.ip,
                n: d.spa,
                ct: d.ct, dur: d.dur
              };
            });
          }
          var WARN_TYPES = ['主机负载', '服务连通性', '证书', '策略引擎', '网络连接'];
          var WARN_DESC = [
            'CPU 利用率连续 5 分钟超过 85%',
            '策略引擎心跳延迟超过 3 秒',
            '管控通信证书剩余有效期不足 30 天',
            '策略引擎主备切换完成',
            '与网关集群的管控通道短时中断',
            '内存利用率连续 3 分钟超过 80%',
            '控制器与在线终端信令延迟升高',
            '与主策略引擎的连接超时已自动重连',
            '终端通信证书校验失败次数增多',
            '控制器服务磁盘使用率超过 85%',
            '备策略引擎同步延迟超过阈值',
            '防火墙策略加载耗时超过 2 秒'
          ];
          function warnRows() {
            var out = [];
            for (var i = 0; i < WARN_MAX[tableT]; i++) {
              out.push({
                rank: i + 1,
                t: '2026-12-12 ' + ('0' + (9 + Math.floor(i / 4))).slice(-2) + ':' + ('0' + (i * 11 % 60)).slice(-2),
                type: WARN_TYPES[i % WARN_TYPES.length],
                desc: WARN_DESC[i % WARN_DESC.length]
              });
            }
            return out;
          }

          function tableHtml() {
            var list = tab === 'session' ? sessionRows() : warnRows();
            var total = list.length;
            var pages = Math.max(1, Math.ceil(total / size));
            if (page > pages) page = pages;
            var slice = list.slice((page - 1) * size, page * size);
            var h = '';
            if (tab === 'session') {
              h += '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
                + '<th class="el-table__cell" style="width:120px">终端标识</th><th class="el-table__cell" style="width:82px">用户ID</th>'
                + '<th class="el-table__cell" style="width:106px">终端IP</th><th class="el-table__cell" style="width:92px">单包鉴权</th>'
                + '<th class="el-table__cell" style="width:138px">连接时间</th><th class="el-table__cell" style="width:106px">在线时长</th>'
                + '</tr></thead><tbody>';
              slice.forEach(function (s) {
                h += '<tr><td class="el-table__cell">' + esc(s.agent) + '</td><td class="el-table__cell">' + esc(s.uid) + '</td>'
                  + '<td class="el-table__cell">' + esc(s.ip) + '</td><td class="el-table__cell">' + s.n + '</td>'
                  + '<td class="el-table__cell">' + esc(s.ct) + '</td><td class="el-table__cell">' + esc(s.dur) + '</td></tr>';
              });
              if (!slice.length) h += '<tr><td class="el-table__cell" colspan="6">暂无数据</td></tr>';
              h += '</tbody></table></div>';
            } else {
              h += '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
                + '<th class="el-table__cell" style="width:50px"></th><th class="el-table__cell" style="width:145px">发生时间</th>'
                + '<th class="el-table__cell" style="width:96px">事件分类</th><th class="el-table__cell">事件描述</th>'
                + '</tr></thead><tbody>';
              slice.forEach(function (w) {
                var color = w.rank === 1 ? '#00B42A' : w.rank === 2 ? '#FBBC3A' : w.rank === 3 ? '#F54141' : 'transparent';
                var dot = (w.rank <= 3)
                  ? '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + color + '"></span>' : '';
                h += '<tr><td class="el-table__cell" style="text-align:center">' + dot + '</td>'
                  + '<td class="el-table__cell">' + esc(w.t) + '</td><td class="el-table__cell">' + esc(w.type) + '</td>'
                  + '<td class="el-table__cell">' + esc(w.desc) + '</td></tr>';
              });
              if (!slice.length) h += '<tr><td class="el-table__cell" colspan="4">暂无数据</td></tr>';
              h += '</tbody></table></div>';
            }
            return h + LP.pager(total, page, size);
          }
          function drawTable() {
            var box = box_root().querySelector('#ncDtb');
            if (!box) return;
            box.innerHTML = tableHtml();
            box.querySelectorAll('[data-pg]').forEach(function (b) {
              b.onclick = function () {
                var v = b.getAttribute('data-pg');
                if (v === 'prev') page = Math.max(1, page - 1);
                else if (v === 'next') page = Math.min(Math.max(1, Math.ceil(curTotal() / size)), page + 1);
                else page = +v || page;
                drawTable();
              };
            });
            var jp = box.querySelector('[data-pg-jump]');
            if (jp) jp.onkeydown = function (e) {
              if (e.key !== 'Enter') return;
              page = Math.min(Math.max(1, Math.ceil(curTotal() / size)), Math.max(1, parseInt(jp.value, 10) || 1));
              drawTable();
            };
          }
          function curTotal() {
            return tab === 'session' ? sessionTotal() : WARN_MAX[tableT];
          }
          function box_root() { return box; }

          function labels(n) {
            var L = [], step = 24 / n;
            for (var i = 0; i <= n; i++) {
              var hh = Math.floor(i * step);
              L.push(('0' + hh).slice(-2) + ':' + (i * step % 1 ? '30' : '00'));
            }
            return L;
          }
          function wave(n, base, ph) {
            var out = [];
            for (var i = 0; i < n; i++) {
              out.push(Math.max(0, Math.round((base * (1 + 0.18 * Math.sin(i / 1.7 + ph)) + (i % 3)) * 10) / 10));
            }
            return out;
          }
          function drawCharts() {
            var n = POINTS[chartT], lb = labels(n);
            var c1 = box.querySelector('[data-chart="ncOnline"]');
            var c2 = box.querySelector('[data-chart="ncLoad"]');
            var w = c1 ? (c1.clientWidth || 300) : 300;
            if (c1) c1.innerHTML = CH.line({
              w: w, h: 250, labels: lb, area: false, minInterval: 1,
              series: [{ data: wave(n, Math.max(1, r.term), 0), color: '#5B8FF9', name: '在线设备' }]
            });
            if (c2) c2.innerHTML = CH.line({
              w: c2.clientWidth || 300, h: 250, labels: lb, area: false, max: 100,
              fmtY: function (v) { return v + '%'; },
              legend: [{ name: 'CPU利用率', color: '#5B8FF9' }, { name: '内存利用率', color: '#5AD8A6' }],
              series: [{ data: wave(n, 46, 0.4), color: '#5B8FF9', name: 'CPU利用率', area: false },
                { data: wave(n, 58, 2.1), color: '#5AD8A6', name: '内存利用率', area: false }]
            });
          }

          box.querySelectorAll('[data-seg]').forEach(function (g) {
            g.onclick = function (e) {
              var o = e.target.closest('[data-seg-v]');
              if (!o) return;
              var name = g.getAttribute('data-seg');
              var v = +o.getAttribute('data-seg-v');
              g.querySelectorAll('[data-seg-v]').forEach(function (x) { x.classList.remove('on'); });
              o.classList.add('on');
              if (name === 'nc-chart') { chartT = v; drawCharts(); }
              else { tableT = v; page = 1; drawTable(); }
            };
          });
          box.querySelectorAll('[data-nc-tab]').forEach(function (t) {
            t.onclick = function () {
              tab = t.getAttribute('data-nc-tab');
              page = 1;
              box.querySelectorAll('[data-nc-tab]').forEach(function (x) { x.classList.toggle('is-active', x === t); });
              drawTable();
            };
          });

          drawCharts();
          drawTable();
        }
      });
    }

    function paintTree() {
      var nodes = [{ k: '', t: '所有控制器', count: NET_CONTROLLERS.length, caret: true }];
      services().forEach(function (s) {
        nodes.push({
          k: s.name, t: s.name, depth: 1,
          count: NET_CONTROLLERS.filter(function (c) { return c.svc === s.name; }).length
        });
      });
      P.tree.nodes = nodes;
      P.tree.head = '<span class="tree-acts">'
        + '<span class="tree-ico" data-lp-tree-act="add" title="新增控制器服务">' + sagIcon('plus', 15) + '</span>'
        + '<span class="tree-ico' + (S.node ? '' : ' is-off') + '" data-lp-tree-act="edit" title="编辑控制器服务">' + sagIcon('edit', 15) + '</span>'
        + '<span class="tree-ico' + (S.node ? '' : ' is-off') + '" data-lp-tree-act="del" title="删除控制器服务">' + sagIcon('del', 15) + '</span>'
        + '</span>';
    }

    window.PAGES[ROUTE] = {
      title: '控制器',
      render: function (host) {
        paintTree();
        /* 研发 Network/Device/Control/index.vue 只有「左树 + 搜索 + 表格 + 弹层」四块，
           没有趋势图卡；原来自造的「在线设备趋势」会把表格挤到首屏之外，已删除。 */
        host.innerHTML = '<div id="ncMain"></div>';
        var main = host.querySelector('#ncMain');
        LP.listPage(main, P);
        main.onclick = (function (prev) {
          return function (e) {
            var eng = e.target.closest('[data-nc-engine]');
            if (eng) {
              var st = host.querySelector('#ncMain').__lpState;
              var picked = Object.keys(st.sel).map(function (k) { return st.slice[+k]; });
              if (!picked.length) return UI.toast('至少选择一条数据', 'warning');
              return engineDialog(picked, host);
            }
            var v = e.target.closest('[data-lp-op]');
            if (!v) return prev(e);
            var r = LP.row(v);
            var kind = v.getAttribute('data-lp-op');
            if (kind === 'view') { detail(r, host); return; }
            if (kind === 'edit') return edit(r, host);
            if (kind === 'manage') {
              UI.toast('正在新窗口打开控制器管理页面…', 'info');
              return;
            }
            if (kind === 'del') {
              UI.confirm({
                title: '删除控制器', text: '确定删除选定的控制器吗？', okText: '删除', tone: 'danger',
                onOk: function () {
                  removeIds([r.id]);
                  UI.toast('删除成功', 'success');
                  window.PAGES[ROUTE].render(host);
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

  /* ============================== 网关集群 ============================== */
  (function () {
    var ROUTE = '/network/device/colony';
    var S = { F: {}, page: 1, size: 10, node: '' };

    /* 网关集群类型：研发走 fetchGetNetworkDeviceGatewayGroupType 接口，原型按接口可能的枚举列 */
    var GTYPES = ['安全接入网关', '数据中心网关', 'API接入网关', 'MCP服务网关'];

    var cols = [
      { t: '网关节点', w: 160, render: function (r) { return esc(r.name); } },
      { t: '所属集群', w: 170, render: function (r) { return esc(r.cl); } },
      { t: '终端接入IP', w: 150, render: function (r) { return LP.mono(r.tip); }, raw: function (r) { return r.tip; } },
      { t: '应用通信IP', w: 150, render: function (r) { return LP.mono(r.aip); }, raw: function (r) { return r.aip; } },
      { t: '在线用户数', w: 110, align: 'right', render: function (r) { return LP.num(r.user); }, raw: function (r) { return r.user; } },
      { t: '隧道连接数', w: 120, align: 'right', render: function (r) { return LP.num(r.tun); }, raw: function (r) { return r.tun; } },
      { t: '状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } }
    ];

    var P = {
      S: S,
      renderHost: null,
      search: [
        { k: 'st', type: 'select', ph: '在线状态', opts: ['在线', '离线'] },
        { k: 'name', ph: '网关节点' },
        { k: 'tip', ph: '终端接入IP' },
        { k: 'aip', ph: '应用通信IP' }
      ],
      cols: cols,
      /* 研发 Colony/index.vue：左树是网关集群树，树头 +/编辑/删除；
         根节点（所有集群）不可编辑不可删除（selectRoot 置灰） */
      tree: { title: '网关集群', head: '', nodes: [] },
      treeAct: function (kind) {
        if (kind === 'add') { clusterDrawer(null); return; }
        var c = curCluster();
        if (!c) return UI.toast('请先选择左侧网关集群', 'warning');
        if (kind === 'edit') { clusterDrawer(c); return; }
        if (kind === 'del') {
          /* 研发 handleDeleteServer：feedback.confirm(t('network.colony.delete_cluster_confirm'))
             → 标题「提示」、正文「确认删除该网关集群?」、按钮 确定/取消 */
          UI.confirm({
            title: '提示', text: '确认删除该网关集群?', tone: 'warn',
            onOk: function () {
              var i = NET_CLUSTERS.findIndex(function (x) { return x.id === c.id; });
              if (i > -1) NET_CLUSTERS.splice(i, 1);
              S.node = '';
              UI.toast('删除成功', 'success');
              window.PAGES[ROUTE].render(P.renderHost);
            }
          });
        }
      },
      rows: function () {
        return NET_NODES.filter(function (n) { return !S.node || n.cl === S.node; });
      },
      match: function (r, F) {
        if (F.st && r.st !== F.st) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.tip && r.tip.indexOf(F.tip) < 0) return false;
        if (F.aip && r.aip.indexOf(F.aip) < 0) return false;
        return true;
      },
      addText: '新增',
      opsW: 160,
      rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text" data-lp-op="manage">管理</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) { nodeEdit(row, host); },
      remove: function (ids) {
        for (var i = NET_NODES.length - 1; i >= 0; i--) if (ids.indexOf(NET_NODES[i].id) > -1) NET_NODES.splice(i, 1);
      }
    };

    /* 节点详情：views/Network/Device/Colony/GatewayDetail.vue
       三张 DrawerCard：基本信息（8 字段 sag-description，label-width 110）/ 负载分析（3 张折线，各 300px）/
       设备监控（发生时间 / 事件分类 / 事件描述，带分页）；卡头右侧为 sag-ratio-group（今日 / 7日 / 本周 / 本月） */
    var TIMES = ['今日', '7日', '本周', '本月'];

    function seg(name, cur) {
      return '<div class="hm-radio" data-seg="' + name + '">'
        + TIMES.map(function (t, i) {
          return '<span class="hm-rb' + (i === cur ? ' on' : '') + '" data-seg-v="' + i + '">' + t + '</span>';
        }).join('') + '</div>';
    }

    function gwChart(o) {
      return '<div class="gw-chart"><div class="gw-chart-t">' + esc(o.title) + '</div>'
        + '<div class="gw-chart-box" data-chart="' + o.key + '"></div></div>';
    }

    /* 不同节点给不同曲线，保证数值与列表 user/tun 对得上 */
    function series(n, base, wave) {
      var out = [];
      for (var i = 0; i < n; i++) {
        var v = base * (1 + 0.18 * Math.sin(i / 1.7 + wave)) + (i % 3);
        out.push(Math.max(0, Math.round(v * 10) / 10));
      }
      return out;
    }

    function nodeDetail(r) {
      var online = r.st === '在线';
      var base = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div>'
        + '<div class="drawer-card-body"><div class="gw-desc">'
        + gwKv('网关节点：', esc(r.name))
        + gwKv('状态：', '<span class="tp-dot" style="background:' + (online ? '#00B42A' : '#C9CDD4') + '"></span>' + esc(r.st))
        + gwKv('所属集群：', esc(r.cl))
        + gwKv('终端接入IP：', LP.mono(r.tip))
        + gwKv('所属网络：', esc(r.net || '—'))
        + gwKv('应用通信IP：', LP.mono(r.aip))
        + gwKv('在线用户：', LP.num(r.user))
        + gwKv('隧道连接：', LP.num(r.tun))
        + '</div></div></div>';

      var analysis = '<div class="drawer-card"><div class="drawer-card-title">负载分析'
        + '<span class="dc-head-r">' + seg('gw-chart', 0) + '</span></div>'
        + '<div class="drawer-card-body">'
        + gwChart({ key: 'gwUser', title: '在线用户趋势' })
        + gwChart({ key: 'gwHost', title: '主机负载趋势' })
        + gwChart({ key: 'gwLoad', title: '网关负载分析' })
        + '</div></div>';

      var monitor = '<div class="drawer-card"><div class="drawer-card-title">设备监控'
        + '<span class="dc-head-r">' + seg('gw-table', 0) + '</span></div>'
        + '<div class="drawer-card-body"><div id="gwTable"></div></div></div>';

      UI.drawer({
        titleHtml: '<span class="tp-title">' + sagIcon('network', 20) + '<span>' + esc(r.name) + '</span>'
          + '<span class="el-tag el-tag--' + (online ? 'success' : 'info') + ' el-tag--dark">' + esc(r.st) + '</span></span>',
        width: 750, bodyClass: 'has-cards', body: base + analysis + monitor,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          var chartT = 0, tableT = 0, page = 1, size = 10;
          var POINTS = [12, 24, 28, 30];

          function labels(n) {
            var L = [], step = 24 / n;
            for (var i = 0; i <= n; i++) {
              var hh = Math.floor(i * step);
              L.push(('0' + hh).slice(-2) + ':' + (i * step % 1 ? '30' : '00'));
            }
            return L;
          }

          function drawCharts() {
            var n = POINTS[chartT], lb = labels(n);
            var u = root.querySelector('[data-chart="gwUser"]');
            var h = root.querySelector('[data-chart="gwHost"]');
            var l = root.querySelector('[data-chart="gwLoad"]');
            if (u) u.innerHTML = CH.line({
              w: u.clientWidth || 660, h: u.clientHeight || 240, labels: lb,
              legend: [{ name: '在线用户', color: '#5B8FF9' }, { name: '隧道连接', color: '#5AD8A6' }],
              series: [{ data: series(n, Math.max(2, r.user), 0), color: '#5B8FF9', area: false },
                { data: series(n, Math.max(1, r.tun), 1.2), color: '#5AD8A6', area: false }],
              minInterval: 1
            });
            if (h) h.innerHTML = CH.line({
              w: h.clientWidth || 660, h: h.clientHeight || 240, labels: lb,
              legend: [{ name: 'CPU利用率', color: '#5B8FF9' }, { name: '内存利用率', color: '#5AD8A6' }],
              series: [{ data: series(n, 46, 0.4), color: '#5B8FF9', area: false },
                { data: series(n, 58, 2.1), color: '#5AD8A6', area: false }],
              max: 100, fmtY: function (v) { return v + '%'; }
            });
            if (l) l.innerHTML = CH.line({
              w: l.clientWidth || 660, h: l.clientHeight || 240, labels: lb,
              yName: '速率（kb/s）', y2Name: '吞吐率（pps）',
              legend: [{ name: '上行速率', color: '#5B8FF9' }, { name: '下行速率', color: '#5AD8A6' }, { name: '吞吐率', color: '#A544FF' }],
              series: [{ data: series(n, 320, 0), color: '#5B8FF9', area: false },
                { data: series(n, 420, 1.4), color: '#5AD8A6', area: false },
                { data: series(n, 1800, 2.6).map(function (v) { return v * 4; }), color: '#A544FF', axis: 2, area: false }],
              minInterval: 10
            });
          }

          var EVENTS = [
            ['同一账号短时间内多地登录', '登录异常'],
            ['网关隧道连接数接近上限', '资源告警'],
            ['CPU 利用率超过降级阈值', '性能告警'],
            ['终端设备证书过期', '证书异常'],
            ['非工作时间访问核心应用', '访问异常'],
            ['网关节点心跳超时', '可用性告警'],
            ['应用响应超时率升高', '性能告警'],
            ['境外 IP 尝试接入', '访问异常'],
            ['内存利用率持续高于 85%', '资源告警'],
            ['策略引擎连接中断', '可用性告警'],
            ['终端指纹与注册记录不一致', '终端异常'],
            ['单用户并发会话数异常', '访问异常']
          ];

          function drawTable() {
            var list = EVENTS.slice(0, tableT === 0 ? 4 : EVENTS.length);
            var total = list.length;
            var pages = Math.max(1, Math.ceil(total / size));
            if (page > pages) page = pages;
            var slice = list.slice((page - 1) * size, page * size);
            var h = '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + '<th class="el-table__cell">发生时间</th><th class="el-table__cell">事件分类</th><th class="el-table__cell">事件描述</th>'
              + '</tr></thead><tbody>';
            slice.forEach(function (e, i) {
              var idx = (page - 1) * size + i;
              var mm = ('0' + (9 + Math.floor(idx / 6))).slice(-2) + ':' + (('0' + (idx * 7 % 60))).slice(-2);
              h += '<tr><td class="el-table__cell">2026-12-12 ' + mm + ':00</td>'
                + '<td class="el-table__cell">' + esc(e[1]) + '</td>'
                + '<td class="el-table__cell">' + esc(e[0]) + '</td></tr>';
            });
            if (!slice.length) h += '<tr><td class="el-table__cell" colspan="3">暂无数据</td></tr>';
            h += '</tbody></table></div>' + LP.pager(total, page, size);
            var box = root.querySelector('#gwTable');
            if (box) box.innerHTML = h;
            /* 设备监控表也是研发 sag-table + show-pagination，翻页走同一套分页 DOM */
            box.querySelectorAll('[data-pg]').forEach(function (b) {
              b.onclick = function () {
                var v = b.getAttribute('data-pg');
                if (v === 'prev') page = Math.max(1, page - 1);
                else if (v === 'next') page = Math.min(pages, page + 1);
                else page = +v || page;
                drawTable();
              };
            });
            var jp = box.querySelector('[data-pg-jump]');
            if (jp) jp.onkeydown = function (e) {
              if (e.key !== 'Enter') return;
              page = Math.min(pages, Math.max(1, parseInt(jp.value, 10) || 1));
              drawTable();
            };
          }

          root.querySelectorAll('[data-seg]').forEach(function (g) {
            g.onclick = function (e) {
              var o = e.target.closest('[data-seg-v]');
              if (!o) return;
              var name = g.getAttribute('data-seg');
              var v = +o.getAttribute('data-seg-v');
              g.querySelectorAll('[data-seg-v]').forEach(function (x) { x.classList.remove('on'); });
              o.classList.add('on');
              if (name === 'gw-chart') { chartT = v; drawCharts(); }
              else { tableT = v; page = 1; drawTable(); }
            };
          });

          drawCharts();
          drawTable();
        }
      });
    }

    function gwKv(k, v) {
      return '<div class="gw-desc-item"><span class="k">' + esc(k) + '</span><span class="v">' + v + '</span></div>';
    }

    /* ---------- 树：研发 Colony/index.vue 的 BusinessI18nTree（网关集群树） ---------- */
    function curCluster() {
      return NET_CLUSTERS.filter(function (c) { return c.name === S.node; })[0] || null;
    }

    function paintTree() {
      /* 研发树 = el-tree：根节点「所有网关集群」可展开（default-expand-all），集群是它的子节点，
         所以子节点缩进一级；根节点 id 不是字符串，selectRoot 为 true → 编辑/删除置灰 */
      var nodes = [{ k: '', t: '所有网关集群', count: NET_NODES.length, caret: true }];
      NET_CLUSTERS.forEach(function (c) {
        nodes.push({
          k: c.name, t: c.name, depth: 1,
          count: NET_NODES.filter(function (n) { return n.cl === c.name; }).length
        });
      });
      P.tree.nodes = nodes;
      var off = S.node ? '' : ' is-off';
      P.tree.head = '<span class="tree-acts">'
        + '<span class="tree-ico" data-lp-tree-act="add" title="新增网关集群">' + sagIcon('plus', 15) + '</span>'
        + '<span class="tree-ico' + off + '" data-lp-tree-act="edit" title="编辑网关集群">' + sagIcon('edit', 15) + '</span>'
        + '<span class="tree-ico' + off + '" data-lp-tree-act="del" title="删除网关集群">' + sagIcon('del', 15) + '</span>'
        + '</span>';
    }

    /* ---------- 网关节点新增/编辑：研发 GatewayNodeEdit.vue ----------
       基本信息：节点名称 / 网关集群 / 网关类型(只读，set-up 图标 + primary 色)
       网络连接：终端接入IP(public_ip) / 终端接入IP(V6) / 管控通信IP(group_ip) / 应用通信IP(private_ip)
                 + sag-resource-tip(type=warning)，内容 =「重要提示」+ 规划说明
       MCP 类型（group_type=4）四个地址标签换成 Agent 接入IP / MCP服务通信IP，提示也换一套。 */
    function nodeEdit(row, host) {
      LP.formDrawer({
        title: row ? '编辑网关节点' : '新增网关节点', width: 500, saveText: '确定',
        row: row, repaintOn: ['cl'],
        blank: { name: '', cl: S.node || (NET_CLUSTERS[0] || {}).name || '', gtype: '', tip: '', tip6: '', mip: '', aip: '', st: '在线' },
        fields: function (d, frow, input, select) {
          var c = NET_CLUSTERS.filter(function (x) { return x.name === d.cl; })[0];
          var gt = c ? c.group_type : (d.gtype || '—');
          var mcp = gt === 'MCP服务网关';
          var labTip = mcp ? 'Agent接入IP' : '终端接入IP';
          var labApp = mcp ? 'MCP服务通信IP' : '应用通信IP';
          var phTip = mcp ? '请输入智能体（Agent）连接IP' : '请输入终端设备/用户接入IP地址';
          var phApp = mcp ? '请输入网关与MCP服务主机通信IP' : '请输入网关与应用主机或应用连接网关通信的IP地址';
          var planTip = mcp
            ? '为保证安全性，请规划不同网段，以区分数据中心入/出通信、数据中心内部通信，以及管理通信等不同用途，减少安全隐患，避免互相干扰。'
            : '为保证安全性，请规划不同网段，以区分用户接入访问、应用主机通信和管理通信等不同用途，减少安全隐患和互相干扰。';
          return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
            + frow('节点名称',
              row
                ? '<input class="wz-inp" data-f="name" value="' + esc(d.name) + '" disabled>'
                : '<span class="wz-inp-count"><input class="wz-inp" data-f="name" maxlength="20" placeholder="请输入节点名称" value="'
                + esc(d.name) + '"><i class="wz-count">' + String(d.name || '').length + '/20</i></span>',
              { required: !row })
            + frow('网关集群', select('cl', NET_CLUSTERS.map(function (x) { return x.name; }), '请选择节点所属网关集群'), { required: true })
            + frow('网关类型', '<span class="nc-ro">' + sagIcon('set-up', 14) + ' ' + esc(gt) + '</span>')
            + '</div></div>'
            + '<div class="drawer-card"><div class="drawer-card-title">网络连接</div><div class="drawer-card-body">'
            + frow(labTip, input('tip', phTip), { required: true })
            + frow('终端接入IP(V6)', input('tip6', '请输入终端设备/用户连接IPV6地址'))
            + frow('管控通信IP', input('mip', '请输入网关与控制器通信的IP地址'), { required: true })
            + frow(labApp, input('aip', phApp), { required: true })
            + '<div class="sag-resource-tip is-warning" style="margin:4px 0 0"><span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
            + '<div class="sag-resource-tip-content"><div class="warning">重要提示</div>'
            + '<div>' + planTip + '</div></div></div>'
            + '</div></div>';
        },
        validate: function (d) {
          if (!d.name) return '请输入节点名称';
          if (!d.cl) return '请选择节点所属网关集群';
          if (!d.tip) return '请输入终端接入IP';
          if (!d.mip) return '请输入管控通信IP';
          if (!d.aip) return '请输入应用通信IP';
          return '';
        },
        save: function (d) {
          var c = NET_CLUSTERS.filter(function (x) { return x.name === d.cl; })[0];
          if (c) d.gtype = c.group_type;
          if (d.id) {
            var i = NET_NODES.findIndex(function (x) { return x.id === d.id; });
            if (i > -1) NET_NODES[i] = d;
          } else {
            d.id = 'nn-' + Date.now(); d.user = 0; d.tun = 0; d.st = '在线';
            NET_NODES.push(d);
          }
        },
        after: function () { window.PAGES[ROUTE].render(host); }
      });
    }

    /* ---------- 网关集群新增/编辑：研发 GatewayCluster.vue 三段 ----------
       基础信息（集群名称 / 集群描述 / 集群类型 / 集群IP地址）
         · 编辑态：名称与描述都 disabled（研发 :disabled="props.isEdit"）
         · 名称/描述 placeholder 在研发里复用了服务的 i18n：请输入服务名称 / 请输入服务描述
       运行监控（卡头开关 is_demotion，默认关；CPU·内存各有降级上限与恢复下限，开关关时禁用）
       日志集群（卡头开关 log_cluster_switch，默认开；下拉未开启时禁用，值取日志集群 id）
       footer：取消 / (编辑→保存，新增→确定)；抽屉宽度走 sag-drawer 默认 500px */
    function clusterDrawer(row) {
      var isEdit = !!row;
      var d = isEdit ? JSON.parse(JSON.stringify(row)) : {
        id: '', name: '', description: '', group_type: GTYPES[0],
        is_slb: 0, group_ip: '', group_ipv6_ip: '',
        is_demotion: 0, cpu_max_value: 0, cpu_min_value: 0,
        memory_max_value: 0, memory_min_value: 0,
        log_cluster_switch: 1, log_cluster_id: ''
      };
      if (!d.description && d.desc) d.description = d.desc;
      if (!d.group_type && d.type) d.group_type = d.type;
      if (!d.group_ip && d.ip) d.group_ip = d.ip;

      UI.drawer({
        title: isEdit ? '编辑集群' : '新增集群',
        width: 500, bodyClass: 'has-cards', body: '<div id="clForm" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-cl-save>' + (isEdit ? '保存' : '确定') + '</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#clForm');

          function frow(label, ctl, o) {
            o = o || {};
            return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
              + '<label class="el-form-item__label">' + esc(label) + '</label>'
              + '<div class="el-form-item__content">' + ctl + '</div></div>';
          }
          function sw(k) {
            return '<span class="wz-switch' + (d[k] ? ' is-on' : '') + '" data-sw="' + k + '"><i></i><em>'
              + (d[k] ? '✓' : 'X') + '</em></span>';
          }
          function opts(list, cur, ph, attr) {
            return '<select class="wz-sel" data-f="' + attr + '"' + (cur.dis ? ' disabled' : '') + '>'
              + '<option value=""' + (cur.v ? ' disabled hidden' : '') + '>' + esc(ph) + '</option>'
              + list.map(function (o) {
                return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(cur.v) ? ' selected' : '') + '>'
                  + esc(o.t) + '</option>';
              }).join('') + '</select>';
          }

          function collect() {
            root.querySelectorAll('[data-f]').forEach(function (el) { d[el.getAttribute('data-f')] = el.value; });
          }

          function paint() {
            var dis = d.is_demotion ? '' : ' disabled';
            var disLog = d.log_cluster_switch ? '' : ' disabled';
            var disIp = d.is_slb ? '' : ' disabled';
            var nameLen = String(d.name || '').length;
            var descLen = String(d.description || '').length;

            root.innerHTML =
              '<div class="drawer-card"><div class="drawer-card-title">基础信息</div><div class="drawer-card-body">'
              + frow('集群名称',
                isEdit
                  ? '<input class="wz-inp" data-f="name" value="' + esc(d.name) + '" disabled>'
                  : '<span class="wz-inp-count"><input class="wz-inp" data-f="name" maxlength="20" placeholder="请输入服务名称" value="'
                  + esc(d.name) + '"><i class="wz-count">' + nameLen + '/20</i></span>',
                { required: !isEdit })
              + frow('集群描述',
                isEdit
                  ? '<textarea class="wz-inp" data-f="description" rows="3" disabled>' + esc(d.description) + '</textarea>'
                  : '<span class="wz-inp-count is-area"><textarea class="wz-inp" data-f="description" rows="3" maxlength="200" placeholder="请输入服务描述">'
                  + esc(d.description) + '</textarea><i class="wz-count">' + descLen + '/200</i></span>')
              + frow('集群类型',
                opts(GTYPES.map(function (g) { return { v: g, t: g }; }), { v: d.group_type }, '请选择集群类型', 'group_type'))
              + frow('集群IP地址',
                '<label class="wz-check"><input type="checkbox" data-ck="is_slb"' + (d.is_slb ? ' checked' : '') + '><i></i>提供统一的IP访问集群中的网关设备</label>'
                + '<input class="wz-inp" style="margin-top:10px" data-f="group_ip" placeholder="请输入访问集群的IPV4地址或域名(必填)" value="' + esc(d.group_ip) + '"' + disIp + '>'
                + '<input class="wz-inp" style="margin-top:10px" data-f="group_ipv6_ip" placeholder="请输入访问集群的IPV6地址(可选)" value="' + esc(d.group_ipv6_ip) + '"' + disIp + '>')
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">运行监控<span class="dc-head-r">' + sw('is_demotion') + '</span></div><div class="drawer-card-body">'
              + frow('CPU检测',
                '<div class="cl-inline">当CPU利用率超过<input class="wz-inp wz-inp-inline" data-f="cpu_max_value" value="' + esc(d.cpu_max_value) + '"' + dis + '>% 时自动降级处置</div>'
                + '<div class="cl-inline">当CPU利用率低于<input class="wz-inp wz-inp-inline" data-f="cpu_min_value" value="' + esc(d.cpu_min_value) + '"' + dis + '>% 时恢复策略执行处置</div>',
                { required: true })
              + frow('内存监测',
                '<div class="cl-inline">当内存利用率超过<input class="wz-inp wz-inp-inline" data-f="memory_max_value" value="' + esc(d.memory_max_value) + '"' + dis + '>% 时自动降级处置</div>'
                + '<div class="cl-inline">当内存利用率低于<input class="wz-inp wz-inp-inline" data-f="memory_min_value" value="' + esc(d.memory_min_value) + '"' + dis + '>% 时恢复策略执行处置</div>',
                { required: true })
              + '<div class="sag-resource-tip" style="margin:4px 0 0"><span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
              + '<div class="sag-resource-tip-content">当网关服务达到过载阈值，触发自动降级将暂停所有的认证、安全、访问策略等检查，请求直接转发给应用，从而保障业务应用使用连续性</div></div>'
              + '</div></div>'

              + '<div class="drawer-card"><div class="drawer-card-title">日志集群<span class="dc-head-r">' + sw('log_cluster_switch') + '</span></div><div class="drawer-card-body">'
              + frow('日志集群',
                '<select class="wz-sel" data-f="log_cluster_id"' + disLog + '>'
                + '<option value="">请选择ES集群</option>'
                + NET_LOGS.map(function (l) {
                  return '<option value="' + esc(l.id) + '"' + (String(l.id) === String(d.log_cluster_id) ? ' selected' : '') + '>'
                    + esc(l.name) + '</option>';
                }).join('') + '</select>')
              + '</div></div>';

            root.querySelectorAll('[data-f]').forEach(function (el) {
              el.oninput = el.onchange = function () {
                d[el.getAttribute('data-f')] = el.value;
                var cnt = el.parentNode ? el.parentNode.querySelector('.wz-count') : null;
                if (cnt && el.maxLength > 0) cnt.textContent = el.value.length + '/' + el.maxLength;
              };
            });
            root.querySelectorAll('[data-ck]').forEach(function (cb) {
              cb.onchange = function () {
                collect();
                d[cb.getAttribute('data-ck')] = cb.checked ? 1 : 0;
                paint();
              };
            });
            root.querySelectorAll('[data-sw]').forEach(function (n) {
              n.onclick = function () {
                collect();
                var k = n.getAttribute('data-sw');
                d[k] = d[k] ? 0 : 1;
                paint();
              };
            });
          }

          paint();

          box.querySelector('[data-cl-save]').onclick = function () {
            collect();
            /* 校验口径照 GatewayCluster.vue 的 rules：
               名称必填（消息 = 服务名称 placeholder）/ 描述 ≤200 / 集群IP 勾选统一IP时必填且为 IP 或域名 /
               CPU、内存阈值在「运行监控」开关打开时才校验，空值报「请输入CPU阈值」「请输入内存阈值」，
               超出 0-100 报「请输入0-100之间的数值」/ 日志开关打开时日志集群必选。 */
            var err = '';
            var isIp = function (v) { return /^(\d{1,3}\.){3}\d{1,3}$/.test(v) || /^[a-z0-9]([a-z0-9-]*\.)+[a-z]{2,}$/i.test(v); };
            var numBad = function (v) { return !/^\d+$/.test(String(v)) || +v > 100; };
            if (!isEdit && !d.name) err = '请输入服务名称';
            else if (String(d.description || '').length > 200) err = '长度在200字符以内';
            else if (d.is_slb && !d.group_ip) err = '请输入访问集群的IP地址';
            else if (d.is_slb && !isIp(d.group_ip)) err = '请输入正确的ipv4地址或域名';
            else if (d.is_slb && d.group_ipv6_ip && !isIp(d.group_ipv6_ip)) err = '请输入正确的IP或域名';
            else if (d.is_demotion && (d.cpu_max_value === '' || d.cpu_max_value == null)) err = '请输入CPU阈值';
            else if (d.is_demotion && numBad(d.cpu_max_value)) err = '请输入0-100之间的数值';
            else if (d.is_demotion && (d.cpu_min_value === '' || d.cpu_min_value == null)) err = '请输入CPU阈值';
            else if (d.is_demotion && numBad(d.cpu_min_value)) err = '请输入0-100之间的数值';
            else if (d.is_demotion && (d.memory_max_value === '' || d.memory_max_value == null)) err = '请输入内存阈值';
            else if (d.is_demotion && numBad(d.memory_max_value)) err = '请输入0-100之间的数值';
            else if (d.is_demotion && (d.memory_min_value === '' || d.memory_min_value == null)) err = '请输入内存阈值';
            else if (d.is_demotion && numBad(d.memory_min_value)) err = '请输入0-100之间的数值';
            else if (d.log_cluster_switch && !d.log_cluster_id) err = '请选择日志集群';
            if (err) return UI.toast(err, 'error');

            d.desc = d.description; d.type = d.group_type; d.ip = d.group_ip;
            if (isEdit) {
              Object.keys(d).forEach(function (k) { row[k] = d[k]; });
            } else {
              d.id = 'cl-' + Date.now();
              NET_CLUSTERS.push(d);
              S.node = d.name;
            }
            UI.toast(isEdit ? '保存成功' : '新增成功', 'success');
            close();
            window.PAGES[ROUTE].render(P.renderHost);
          };
        }
      });
    }

    window.PAGES[ROUTE] = {
      title: '网关集群',
      render: function (host) {
        P.renderHost = host;
        paintTree();
        host.innerHTML = '<div id="ncMain"></div>';
        var main = host.querySelector('#ncMain');
        LP.listPage(main, P);
        main.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op]');
            if (!v) return prev(e);
            var kind = v.getAttribute('data-lp-op');
            if (kind === 'view') { nodeDetail(LP.row(v)); return; }
            if (kind === 'manage') { UI.toast('正在新窗口打开网关管理页面…', 'info'); return; }
            prev(e);
          };
        })(main.onclick || function () {});
      }
    };
  })();

  /* ============================== 策略引擎 ============================== */
  (function () {
    var ROUTE = '/network/device/strategy';
    var cols = [
      { t: '策略引擎', w: 190, render: function (r) { return esc(r.name); } },
      { t: '描述', w: 220, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } },
      { t: '设备状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } },
      { t: '地址信息', w: 160, render: function (r) { return LP.mono(r.addr); }, raw: function (r) { return r.addr; } },
      { t: '端口号', w: 100, align: 'right', render: function (r) { return r.port; }, raw: function (r) { return r.port; } },
      { t: '默认服务', w: 100, align: 'center', render: function (r) { return r.def ? LP.tag('是', 'success') : LP.tag('否', 'info'); }, raw: function (r) { return r.def ? '是' : '否'; } },
      { t: '身份ID', w: 150, render: function (r) { return LP.mono(r.keyId); }, raw: function (r) { return r.keyId; } },
      { t: '鉴权日志', w: 100, align: 'center', render: function (r) { return toggleText(r.log); }, raw: function (r) { return r.log ? '开启' : '关闭'; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 'st', type: 'select', ph: '所有状态', opts: ['正常', '告警', '离线'] },
        { k: 'name', ph: '策略引擎名称' },
        { k: 'addr', ph: '访问地址' }
      ],
      cols: cols,
      rows: function () { return NET_ENGINES; },
      match: function (r, F) {
        if (F.st && r.st !== F.st) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.addr && r.addr.indexOf(F.addr) < 0) return false;
        return true;
      },
      addText: '新增',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑策略引擎' : '新增策略引擎', cardTitle: '策略引擎', width: 680,
          row: row, blank: { name: '', desc: '', addr: '', port: 8443, keyId: '', log: 1, def: 0 },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('策略引擎', input('name', '请输入策略引擎'), { required: true })
              + frow('策略描述', input('desc', '请输入策略描述'))
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">地址信息</div><div class="drawer-card-body">'
              + frow('访问地址', input('addr', '请输入主机的IP或域名，无需包含协议'), { required: true })
              + frow('端口号', input('port', '请输入端口号'), { required: true })
              + '</div></div><div class="drawer-card"><div class="drawer-card-title">身份鉴权</div><div class="drawer-card-body">'
              + frow('REDIS注册ID', input('keyId', '请输入策略引擎集群在REDIS服务中注册的ID/Key'), { required: true })
              + frow('记录鉴权日志', sw('log', '开启'))
              + frow('设置为默认策略引擎服务', sw('def', '开启'),
                { help: '<span style="color:var(--sag-helper-color)">系统只能设置一个默认策略引擎，新接入的控制器默认使用该引擎</span>' });
          },
          validate: function (d) {
            if (!d.name) return '请输入策略引擎';
            if (!d.addr) return '请输入访问地址';
            if (!/^\d+$/.test(String(d.port))) return '请输入正确的端口号';
            if (!d.keyId) return '请输入REDIS注册ID';
            return '';
          },
          save: function (d) {
            d.port = Number(d.port);
            if (d.def) NET_ENGINES.forEach(function (e) { e.def = 0; });
            if (d.id) {
              var i = NET_ENGINES.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) NET_ENGINES[i] = d;
            } else { d.id = 'ne-' + Date.now(); NET_ENGINES.unshift(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = NET_ENGINES.length - 1; i >= 0; i--) if (ids.indexOf(NET_ENGINES[i].id) > -1) NET_ENGINES.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = { title: '策略引擎', render: function (host) { LP.listPage(host, P); } };
  })();

  /* ============================== 日志服务 ============================== */
  (function () {
    var ROUTE = '/network/device/log';
    var cols = [
      { t: '日志集群', w: 180, render: function (r) { return esc(r.name); } },
      { t: '描述', w: 220, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } },
      { t: '设备状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } },
      { t: '访问主机数', w: 110, align: 'right', render: function (r) { return r.hosts; }, raw: function (r) { return r.hosts; } },
      { t: '默认服务', w: 100, align: 'center', render: function (r) { return r.def ? LP.tag('是', 'success') : LP.tag('否', 'info'); }, raw: function (r) { return r.def ? '是' : '否'; } },
      { t: '身份验证', w: 100, align: 'center', render: function (r) { return toggleText(r.auth); }, raw: function (r) { return r.auth ? '开启' : '关闭'; } },
      { t: 'SYSLOG转发', w: 110, align: 'center', render: function (r) { return toggleText(r.syslog); }, raw: function (r) { return r.syslog ? '开启' : '关闭'; } },
      { t: 'KAFKA转发', w: 110, align: 'center', render: function (r) { return toggleText(r.kafka); }, raw: function (r) { return r.kafka ? '开启' : '关闭'; } },
      { t: '剩余空间', w: 110, align: 'right', render: function (r) { return esc(r.space); }, raw: function (r) { return r.space; } }
    ];
    var KEYS = [
      ['operation', '操作日志(天)'], ['warn', '告警事件(天)'], ['auth', '鉴权记录(天)'],
      ['session', '会话记录(天)'], ['secure', '安全日志(天)'], ['monitor', '监视统计(天)'],
      ['app', '应用访问日志(天)'], ['api', 'API调用日志(天)'], ['mail', '邮件收发日志(天)']
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 'st', type: 'select', ph: '所有状态', opts: ['正常', '离线', '告警'] },
        { k: 'name', ph: '日志服务器集群名称' }
      ],
      cols: cols,
      rows: function () { return NET_LOGS; },
      match: function (r, F) {
        if (F.st && r.st !== F.st) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        return true;
      },
      addText: '新增',
      extraBtn: '<button class="el-button" data-lp-store>存储策略</button>',
      rowOps: '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑日志服务引擎' : '新增日志服务引擎', cardTitle: 'ES 集群', width: 700,
          row: row, blank: { name: '', desc: '', hosts: 1, auth: 0, user: '', pwd: '', def: 0 },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('ES集群名称', input('name', '请输入ES集群名称'), { required: true })
              + frow('ES集群描述', input('desc', '请输入ES集群描述信息'))
              + frow('访问主机', input('host', '请输入主机的IP或域名，需包含协议'), { required: true })
              + frow('身份验证', sw('auth', '开启'))
              + (d.auth ? frow('ES集群服务用户ID', input('user', '请输入ES集群服务用户ID'))
                + frow('ES集群身份密钥', input('pwd', '请输入ES集群身份密钥')) : '')
              + frow('设置为默认日志服务', sw('def', '开启'),
                { help: '<span style="color:var(--sag-helper-color)">系统只能设置一个主日志服务集群，控制器与管控台将使用主日志服务器记录日志</span>' });
          },
          validate: function (d) {
            if (!d.name) return '请输入ES集群名称';
            if (!d.host) return '请输入访问主机';
            if (d.auth && !d.user) return '请输入ES集群服务用户ID';
            return '';
          },
          save: function (d) {
            if (d.def) NET_LOGS.forEach(function (l) { l.def = 0; });
            if (d.id) {
              var i = NET_LOGS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) { NET_LOGS[i].name = d.name; NET_LOGS[i].desc = d.desc; NET_LOGS[i].auth = d.auth; NET_LOGS[i].def = d.def; }
            } else {
              NET_LOGS.unshift({ id: 'nl-' + Date.now(), name: d.name, desc: d.desc, st: '正常', hosts: 1, def: d.def, auth: d.auth, syslog: 0, kafka: 0, space: '—' });
            }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = NET_LOGS.length - 1; i >= 0; i--) if (ids.indexOf(NET_LOGS[i].id) > -1) NET_LOGS.splice(i, 1);
      }
    };
    /* 日志存储策略：Network/Device/Log/StorageStrategy.vue（600 抽屉，两张 DrawerCard）
       卡一「日志保存」9 个天数；卡二「日志转发」开关 + 转发内容多选 + Syslog/Kafka 服务 +
       主机列表（添加/修改/删除）+ Syslog 通信协议 TCP/UDP。 */
    var DAY_FIELDS = [
      { k: 'operation', label: '操作日志(天)', ph: '请输入操作日志', err: '请输入操作日志天数' },
      { k: 'warn', label: '告警事件(天)', ph: '请输入告警事件', err: '请输入告警事件天数' },
      { k: 'auth', label: '鉴权记录(天)', ph: '请输入鉴权记录', err: '请输入鉴权记录天数' },
      { k: 'session', label: '会话记录(天)', ph: '请输入会话记录', err: '请输入会话记录天数' },
      { k: 'secure', label: '安全日志(天)', ph: '请输入安全日志', err: '请输入安全日志天数' },
      { k: 'monitor', label: '监视统计(天)', ph: '请输入监视统计', err: '请输入监视统计天数' },
      { k: 'app', label: '应用访问日志(天)', ph: '请输入应用访问日志', err: '请输入应用访问日志天数' },
      { k: 'api', label: 'API调用日志(天)', ph: '请输入API调用日志', err: '请输入API调用日志天数' },
      { k: 'mail', label: '邮件收发日志(天)', ph: '请输入邮件收发日志', err: '请输入邮件收发日志天数' }
    ];
    function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
    function setPath(o, p, v) {
      var parts = p.split('.'), cur = o;
      for (var i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
      cur[parts[parts.length - 1]] = v;
    }
    function hostOk(h) {
      if (!h) return false;
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) return h.split('.').every(function (x) { return Number(x) >= 0 && Number(x) <= 255; });
      if (/^[0-9a-f:]+$/i.test(h) && h.indexOf(':') > -1) return true;
      return /^[a-z0-9]([a-z0-9-]*\.)+[a-z]{2,}$/i.test(h);
    }
    function openStorage() {
      var days = {};
      DAY_FIELDS.forEach(function (f) { days[f.k] = NET_LOG_KEEP[f.k]; });
      var F = JSON.parse(JSON.stringify(NET_LOG_FORWARD));
      var addr = { host: '', port: '' };
      function curService() { return F.enable_syslog ? 'syslog' : (F.enable_kafka ? 'kafka' : ''); }
      function curList() { return curService() === 'syslog' ? F.syslog_host : F.kafka_host; }

      function chk(path, label, disabled) {
        var on = !!getPath(F, path);
        return '<label class="wz-check lf-chk' + (disabled ? ' is-disabled' : '') + '">'
          + '<input type="checkbox" data-lf-c="' + path + '"' + (on ? ' checked' : '') + (disabled ? ' disabled' : '') + '><i></i>'
          + esc(label) + '</label>';
      }
      function switchHtml() {
        var on = !!F.log_forward;
        return '<span class="wz-switch' + (on ? ' is-on' : '') + '" data-lf-toggle="log_forward"><i></i><em>' + (on ? '✓' : 'X') + '</em></span>';
      }
      function hostRows() {
        var list = curList();
        if (!list.length) return '<tr><td colspan="4" class="lf-empty">暂无数据</td></tr>';
        return list.map(function (it, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.host) + '</td><td>' + esc(it.port) + '</td>'
            + '<td class="lf-host-ops"><a class="el-button is-text" data-lf-edit="' + i + '">修改</a>'
            + '<a class="el-button is-text is-danger-text" data-lf-del="' + i + '">删除</a></td></tr>';
        }).join('');
      }
      function html() {
        var off = !F.log_forward;
        var svc = curService();
        var h = '<div class="drawer-card"><div class="drawer-card-title">日志保存</div><div class="drawer-card-body lf-form">';
        DAY_FIELDS.forEach(function (f) {
          h += '<div class="lf-row"><label>' + esc(f.label) + '</label><div class="lf-ctl">'
            + '<input class="wz-inp" type="number" data-lf-day="' + f.k + '" placeholder="' + esc(f.ph) + '" value="' + esc(days[f.k] == null ? '' : days[f.k]) + '"></div></div>';
        });
        h += '</div></div>'
          + '<div class="drawer-card"><div class="drawer-card-title lf-title"><span>日志转发</span>' + switchHtml() + '</div>'
          + '<div class="drawer-card-body lf-form">'
          + '<div class="lf-row"><label>转发内容</label><div class="lf-ctl"><div class="lf-fc-box">'
          + chk('forward_content.is_app_access', '应用访问日志', off) + '<br>'
          + chk('forward_content.is_api', 'API调用日志', off) + '<br>'
          + chk('forward_content.is_operation', '操作日志', off) + '<br>'
          + chk('forward_content.is_user_conversation', '用户会话记录', off) + '<br>'
          + chk('forward_content.is_agent_conversation', '终端会话记录', off) + '<br>'
          + chk('forward_content.is_dlp', '数据脱敏记录', off) + '<br>'
          + chk('forward_content.warn.is_enable', '告警事件', off) + '<br>'
          + '<div class="lf-chk-indent">'
          + chk('forward_content.warn.is_remind', '提醒', off || !F.forward_content.warn.is_enable)
          + chk('forward_content.warn.is_warn', '警告', off || !F.forward_content.warn.is_enable)
          + chk('forward_content.warn.is_error', '严重', off || !F.forward_content.warn.is_enable)
          + '</div>'
          + chk('forward_content.security.is_enable', '安全防御事件', off) + '<br>'
          + '<div class="lf-chk-indent">'
          + chk('forward_content.security.is_low', '低危', off || !F.forward_content.security.is_enable)
          + chk('forward_content.security.is_medium', '中危', off || !F.forward_content.security.is_enable)
          + chk('forward_content.security.is_high', '高危', off || !F.forward_content.security.is_enable)
          + '</div>'
          + '</div></div></div>'
          + '<div class="lf-row"><label>转发服务</label><div class="lf-ctl"><select class="wz-sel" data-lf-service>'
          + '<option value="syslog"' + (svc === 'syslog' ? ' selected' : '') + '>Syslog服务</option>'
          + '<option value="kafka"' + (svc === 'kafka' ? ' selected' : '') + '>Kafka服务</option>'
          + '</select></div></div>'
          + '<div class="lf-row"><label>' + (svc === 'kafka' ? 'Kafka主机' : 'Syslog主机') + '</label><div class="lf-ctl lf-host-add">'
          + '<input class="wz-inp" data-lf-host placeholder="请输入' + (svc === 'kafka' ? 'Kafka' : 'Syslog') + '主机的IP或域名" value="' + esc(addr.host) + '">'
          + '<input class="wz-inp lf-port" type="number" data-lf-port placeholder="端口" value="' + esc(addr.port) + '">'
          + '<button class="el-button el-button--primary lf-add-btn" data-lf-add' + (addr.host && addr.port ? '' : ' disabled') + '>添加</button>'
          + '</div></div>'
          + '<div class="lf-row"><label></label><div class="lf-ctl"><table class="lf-host-table"><thead><tr>'
          + '<th style="width:55px">序号</th><th>主机IP或域名</th><th style="width:70px">端口</th><th style="width:110px">操作</th>'
          + '</tr></thead><tbody>' + hostRows() + '</tbody></table></div></div>'
          + (svc === 'syslog' ? '<div class="lf-row"><label>通信协议</label><div class="lf-ctl lf-radios">'
            + '<label class="wz-radio"><input type="radio" name="lfMode" data-lf-mode="0"' + (Number(F.syslog_mode) === 0 ? ' checked' : '') + '><i></i>TCP</label>'
            + '<label class="wz-radio"><input type="radio" name="lfMode" data-lf-mode="1"' + (Number(F.syslog_mode) === 1 ? ' checked' : '') + '><i></i>UDP</label>'
            + '</div></div>' : '')
          + '</div></div>';
        return h;
      }

      UI.drawer({
        title: '日志存储策略', width: 600, bodyClass: 'has-cards lf-strategy',
        body: '<div id="lfRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-lf-save>保存</button>',
        onMount: function (box, close) {
          var body = box.querySelector('.sag-drawer-body');
          var root = box.querySelector('#lfRoot');
          function paint() {
            var top = body.scrollTop;
            root.innerHTML = html();
            body.scrollTop = top;
          }
          paint();

          root.addEventListener('click', function (e) {
            var sw = e.target.closest('[data-lf-toggle]');
            if (sw) { F.log_forward = F.log_forward ? 0 : 1; paint(); return; }
            var add = e.target.closest('[data-lf-add]');
            if (add) {
              var host = String(addr.host || '').trim(), port = String(addr.port == null ? '' : addr.port).trim();
              if (curService() === 'syslog' && host.indexOf('https') > -1) return UI.toast('请输入正确的IP地址或域名', 'error');
              if (!hostOk(host)) return UI.toast('请输入正确的IP地址或域名', 'error');
              if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) return UI.toast('请输入正确的端口号', 'error');
              var list = curList();
              if (list.some(function (x) { return x.host === host && Number(x.port) === Number(port); })) return UI.toast('主机通信地址、端口号不能重复', 'error');
              list.push({ host: host, port: Number(port) });
              addr = { host: '', port: '' };
              paint();
              return;
            }
            var ed = e.target.closest('[data-lf-edit]');
            if (ed) { openEdit(Number(ed.getAttribute('data-lf-edit'))); return; }
            var dl = e.target.closest('[data-lf-del]');
            if (dl) { curList().splice(Number(dl.getAttribute('data-lf-del')), 1); paint(); return; }
          });
          root.addEventListener('input', function (e) {
            var day = e.target.closest('[data-lf-day]');
            if (day) { days[day.getAttribute('data-lf-day')] = day.value; return; }
            if (e.target.hasAttribute('data-lf-host')) {
              addr.host = e.target.value;
              var btn = root.querySelector('[data-lf-add]');
              if (btn) btn.disabled = !(String(addr.host).trim() && String(addr.port == null ? '' : addr.port).trim());
              return;
            }
            if (e.target.hasAttribute('data-lf-port')) {
              addr.port = e.target.value;
              var btn2 = root.querySelector('[data-lf-add]');
              if (btn2) btn2.disabled = !(String(addr.host).trim() && String(addr.port == null ? '' : addr.port).trim());
              return;
            }
          });
          root.addEventListener('change', function (e) {
            var cb = e.target.closest('input[data-lf-c]');
            if (cb) { setPath(F, cb.getAttribute('data-lf-c'), cb.checked ? 1 : 0); paint(); return; }
            var svc = e.target.closest('[data-lf-service]');
            if (svc) {
              F.enable_syslog = svc.value === 'syslog' ? 1 : 0;
              F.enable_kafka = svc.value === 'kafka' ? 1 : 0;
              paint();
              return;
            }
            var md = e.target.closest('[data-lf-mode]');
            if (md) { F.syslog_mode = Number(md.getAttribute('data-lf-mode')); }
          });

          function openEdit(idx) {
            var list = curList(), item = list[idx];
            if (!item) return;
            var svcName = curService() === 'kafka' ? 'Kafka' : 'syslog';
            UI.dialog({
              title: '编辑主机信息', width: 480,
              body: '<div class="lf-dlg-row"><label><span class="lf-req">*</span>' + svcName + '主机</label>'
                + '<div class="lf-dlg-ip"><input class="wz-inp" data-lf-eh value="' + esc(item.host) + '">'
                + '<input class="wz-inp lf-port" type="number" data-lf-ep value="' + esc(item.port) + '"></div></div>',
              footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">确定</button>',
              onOk: function (box) {
                var h = String(box.querySelector('[data-lf-eh]').value || '').trim();
                var p = String(box.querySelector('[data-lf-ep]').value || '').trim();
                if (curService() === 'syslog' && h.indexOf('https') > -1) { UI.toast('请输入正确的IP地址或域名', 'error'); return false; }
                if (!hostOk(h)) { UI.toast('请输入正确的IP地址或域名', 'error'); return false; }
                if (!/^\d+$/.test(p) || Number(p) < 1 || Number(p) > 65535) { UI.toast('请输入正确的端口号', 'error'); return false; }
                var dup = list.some(function (x, i) { return i !== idx && x.host === h && Number(x.port) === Number(p); });
                if (dup) { UI.toast('主机通信地址、端口号不能重复', 'error'); return false; }
                item.host = h; item.port = Number(p);
                paint();
              }
            });
          }

          box.querySelector('[data-lf-save]').onclick = function () {
            for (var i = 0; i < DAY_FIELDS.length; i++) {
              var f = DAY_FIELDS[i], v = String(days[f.k] == null ? '' : days[f.k]).trim();
              if (!v) return UI.toast(f.err, 'error');
              if (!/^[0-9]*[1-9][0-9]*$/.test(v)) return UI.toast('请输入大于0的整数', 'error');
              if (Number(v) > 1000 || Number(v) < 1) return UI.toast('请输入1-1000的整数值', 'error');
            }
            if (F.log_forward) {
              var fc = F.forward_content;
              var base = fc.is_app_access || fc.is_api || fc.is_operation || fc.is_user_conversation || fc.is_agent_conversation || fc.is_dlp || fc.warn.is_enable || fc.security.is_enable;
              if (!base) return UI.toast('转发内容至少勾选一项', 'error');
              if (fc.warn.is_enable && !(fc.warn.is_remind || fc.warn.is_warn || fc.warn.is_error)) return UI.toast('告警级别至少勾选一项', 'error');
              if (fc.security.is_enable && !(fc.security.is_high || fc.security.is_medium || fc.security.is_low)) return UI.toast('安全防御事件级别至少勾选一项', 'error');
            }
            DAY_FIELDS.forEach(function (f) { NET_LOG_KEEP[f.k] = Number(days[f.k]); });
            NET_LOG_FORWARD = F;
            UI.toast('保存成功', 'success');
            close();
          };
        }
      });
    }

    window.PAGES[ROUTE] = {
      title: '日志服务',
      render: function (host) {
        LP.listPage(host, P);
        var sb = host.querySelector('[data-lp-store]');
        if (sb) sb.onclick = function () { openStorage(); };
      }
    };
  })();

  /* ============================== 设备证书 ============================== */
  /* 研发：Network/Device/Cert/index.vue（左树两根 + 右区工具条 + 卡片列表）
     卡片：CertDeviceItem.vue；抽屉：DeviceCert.vue / RootCertAdd.vue；
     弹窗：GenerateSignCode.vue / CertExport.vue / CertImport.vue。
     文案全部取 network.json cert.*、common.*。 */
  (function () {
    var ROUTE = '/network/device/cert';
    var S = { node: 0, dev: '', open: { 0: true }, editName: '' };

    var T = {
      title: '设备证书', root: '可信根证书', reset: '重置', add: '新增', devPh: '请选择设备',
      rsa: 'RSA', sm2: 'SM2', standard: '标准证书', gm: '国密证书',
      certFile: '证书文件', keyFile: '私钥文件', caOrg: 'CA机构',
      signCert: '签名证书', signKey: '签名私钥', encCert: '加密证书', encKey: '加密私钥',
      csr: '下载CSR文件', save: '保存',
      selfTip: '提示：自签证书存在一定安全风险，请及时申请正式证书并更新',
      /* 抽屉 / 弹窗 */
      certName: '证书名称', certType: '证书类型', inputName: '请输入证书名称',
      rsaOpt: 'RSA标准证书', gmOpt: '国密证书', sm2Card: 'SM2国密证书', uploadFile: '上传文件',
      uploadOkSave: '上传成功，请点击保存以生效', deleteConfirm: '确定要删除证书吗？',
      certEmpty: '证书文件不能为空', gmEmpty: '国密证书相关文件不能为空', updateOk: '更新成功',
      exportTitle: '证书导出', exportBefore: '您正在导出设备', exportAfter: '的证书，导出后请妥善保管！',
      exportUkey: '请插入管理员UKey，并点击“确定”以开始导出。', exportOk: '证书导出成功！',
      importTitle: '证书导入', importing: '您正在导入设备', importAfter: '的证书，原有证书将被更新。',
      importUkey: '请插入管理员UKey，输入PIN码后点击“确定”。', pinPh: '请输入PIN码', importOk: '证书导入成功！',
      genTitle: '生成签名密钥', genWarn: '提醒：重新生成密钥后，原有证书将失效，确定要进行该操作：',
      genSelect: '请选择设备证书类型：', genKey: '生成密钥',
      addRoot: '新增可信根证书', rootTip: '客户端CA根证书用于开启https 双向认证对客户端证书的合法性验证时使用。',
      publish: '发布', publishOk: '发布成功'
    };

    function isRoot() { return Number(S.node) === -1; }
    function grpOf(id) {
      return NET_CERT_GROUPS.filter(function (g) { return String(g.id) === String(id); })[0] || null;
    }
    function devName() {
      if (!S.dev) return '';
      var n = '';
      NET_CERT_GROUPS.forEach(function (g) {
        g.devices.forEach(function (d) { if (d.id === S.dev) n = d.name; });
      });
      return n;
    }
    function list() {
      if (isRoot()) return NET_ROOT_CERTS;
      var arr = NET_CERTS.filter(function (r) {
        return Number(S.node) === 0 || String(r.group_id) === String(S.node);
      });
      if (S.dev) arr = arr.filter(function (r) { return r.device_id === S.dev; });
      return arr;
    }

    /* ---------------------------- 左树 ---------------------------- */
    /* 研发 sag-tree：树头只有标题（无操作图标），两根节点默认全展开 */
    function treeHtml() {
      var h = '<div class="sag-tree-panel cert-tree"><div class="sag-tree-head"><span class="title">'
        + esc(T.title) + '</span></div><div class="sag-tree-body">';
      h += '<div class="sag-tree-node' + (Number(S.node) === 0 ? ' is-current' : '') + '" data-cert-node="0">'
        + '<span class="sag-tree-caret" data-cert-caret="0">'
        + sagIcon('arrow_down', 12, S.open[0] ? '' : 'ico-flip') + '</span>'
        + '<span class="node-label">' + esc(T.title) + '</span></div>';
      if (S.open[0]) {
        NET_CERT_GROUPS.forEach(function (g) {
          h += '<div class="sag-tree-node is-child' + (String(S.node) === String(g.id) ? ' is-current' : '')
            + '" data-cert-node="' + esc(g.id) + '"><span class="sag-tree-caret is-empty"></span>'
            + '<span class="node-label">' + esc(g.name) + '</span></div>';
        });
      }
      h += '<div class="sag-tree-node' + (isRoot() ? ' is-current' : '') + '" data-cert-node="-1">'
        + '<span class="sag-tree-caret is-empty"></span><span class="node-label">' + esc(T.root) + '</span></div>';
      return h + '</div></div>';
    }

    /* ---------------------------- 工具条 ---------------------------- */
    /* 研发：当前节点 id >= 0 出「重置」，否则出「新增」；设备树下拉在 id !== -1 时显示 */
    function barHtml() {
      var h = '<div class="cert-bar"><div class="cert-bar-left">';
      h += isRoot()
        ? '<button class="el-button el-button--primary" data-cert-add>' + esc(T.add) + '</button>'
        : '<button class="el-button" data-cert-reset>' + esc(T.reset) + '</button>';
      h += '</div>';
      if (!isRoot()) {
        h += '<div class="cert-devsel"><div class="cert-devsel-btn' + (S.dev ? ' has-value' : '')
          + '" data-cert-devsel><span class="cert-devsel-txt">' + esc(S.dev ? devName() : T.devPh)
          + '</span>' + sagIcon('arrow_down', 12) + '</div></div>';
      }
      return h + '</div>';
    }

    /* 设备树下拉（研发 el-tree-select，分组 → 设备两级） */
    function openDevSel(anchor) {
      var old = document.querySelector('.cert-devsel-pop');
      if (old) old.remove();
      var r = anchor.getBoundingClientRect();
      var pop = document.createElement('div');
      pop.className = 'cert-devsel-pop';
      pop.style.left = r.left + 'px';
      pop.style.top = (r.bottom + 4) + 'px';
      pop.style.width = r.width + 'px';
      var h = '';
      NET_CERT_GROUPS.forEach(function (g) {
        h += '<div class="cert-devsel-group">' + esc(g.name) + '</div>';
        g.devices.forEach(function (d) {
          h += '<div class="cert-devsel-item' + (S.dev === d.id ? ' is-current' : '') + '" data-cert-dev="'
            + esc(d.id) + '">' + esc(d.name) + '</div>';
        });
      });
      pop.innerHTML = h;
      document.body.appendChild(pop);
      function close() {
        pop.remove();
        document.removeEventListener('click', onDoc, true);
      }
      function onDoc(e) {
        if (pop.contains(e.target) || anchor.contains(e.target)) return;
        close();
      }
      pop.onclick = function (e) {
        var it = e.target.closest('[data-cert-dev]');
        if (!it) return;
        S.dev = it.getAttribute('data-cert-dev');
        close();
        window.PAGES[ROUTE].render(document.getElementById('pageHost') || document.body);
        e.stopPropagation();
      };
      setTimeout(function () { document.addEventListener('click', onDoc, true); }, 0);
    }

    /* ---------------------------- 卡片 ---------------------------- */
    function infoLine(label, value, optional, extra) {
      return '<div class="cert-info-line"><span class="cert-label' + (optional ? ' is-optional' : '') + '">'
        + esc(label) + '</span><span class="cert-file" title="' + esc(value || '') + '">'
        + esc(value || '') + '</span>' + (extra || '') + '</div>';
    }
    function csrBtn() {
      return '<button class="el-button is-text cert-csr" data-cert-op="csr">' + esc(T.csr) + '</button>';
    }
    function opsHtml(r, root) {
      var h = '';
      if (!root) h += '<span class="cert-op" data-cert-op="refresh" title="' + esc(T.genTitle) + '">' + sagIcon('refresh', 14) + '</span>';
      h += '<span class="cert-op" data-cert-op="edit" title="' + esc(root ? T.certName : T.title) + '">' + sagIcon('edit', 14) + '</span>';
      if (!root) {
        h += '<span class="cert-op" data-cert-op="download" title="' + esc(T.exportTitle) + '">' + sagIcon('download', 14) + '</span>';
        h += '<span class="cert-op" data-cert-op="import" title="' + esc(T.importTitle) + '">' + sagIcon('upload', 14) + '</span>';
      } else {
        h += '<span class="cert-op" data-cert-op="del" title="删除">' + sagIcon('del', 14) + '</span>';
      }
      return h;
    }
    function bodyHtml(r, root, isGm) {
      if (root) {
        return '<div class="cert-info">'
          + infoLine(T.certFile, r.cert_name || r.crt_name, false,
            '<span class="cert-op cert-up-ico" data-cert-op="upload-root">' + sagIcon('upload', 16) + '</span>')
          + infoLine(T.caOrg, r.inc_name, true)
          + '</div><div class="cert-info"></div>';
      }
      if (!isGm) {
        return '<div class="cert-info">'
          + infoLine(T.certFile, r.crt_name || r.cert_name, false)
          + infoLine(T.keyFile, r.key_name, false, csrBtn())
          + '</div><div class="cert-info"></div>';
      }
      return '<div class="cert-info">'
        + infoLine(T.signCert, r.gm_crt_name, false)
        + infoLine(T.signKey, r.gm_key_name, false, csrBtn())
        + '</div><div class="cert-info">'
        + infoLine(T.encCert, r.gm_encryption_crt_name, false)
        + infoLine(T.encKey, r.gm_encryption_key_name, false)
        + '</div>';
    }
    function cardHtml(r) {
      var root = isRoot();
      var isGm = Number(r.cert_type) === 1;
      var editing = root && S.editName === r.id;
      var name = root
        ? (editing
          ? '<input class="wz-inp cert-name-inp" data-cert-name="' + esc(r.id) + '" value="' + esc(r.name) + '">'
          : esc(r.name))
        : esc(r.device_name);
      var h = '<div class="cert-item' + (root ? ' is-root' : '') + '" data-cert-id="' + esc(r.id) + '">'
        + '<div class="cert-item-left">'
        + '<div class="cert-item-type">' + (isGm ? T.sm2 : T.rsa) + '</div>'
        + '<div class="cert-item-kind">' + (isGm ? T.gm : T.standard) + '</div>';
      if (!root) {
        h += '<span class="lp-switch' + (Number(r.device_status) === 1 ? ' is-on' : '')
          + '" data-cert-sw="' + esc(r.id) + '"><i></i></span>';
      }
      h += '</div><div class="cert-item-main">'
        + '<div class="cert-item-head"><div class="cert-item-name">' + name + '</div>'
        + '<div class="cert-item-ops">' + opsHtml(r, root) + '</div></div>'
        + '<div class="cert-item-body">' + bodyHtml(r, root, isGm) + '</div>';
      if (!root && !isGm) h += '<div class="cert-self-tip">' + esc(T.selfTip) + '</div>';
      if (root) {
        h += '<div class="cert-item-foot"><button class="el-button el-button--primary" data-cert-op="save-root">'
          + esc(T.save) + '</button></div>';
      }
      return h + '</div></div>';
    }

    /* ---------------------------- 抽屉：设备证书 ---------------------------- */
    function upRow(label, key) {
      return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
        + '<div class="el-form-item__content"><div class="cert-up">'
        + '<button class="el-button el-button--primary" data-up="' + key + '">' + esc(T.uploadFile) + '</button>'
        + '<span class="cert-up-name" data-upname="' + key + '">' + esc(d0[key] || '') + '</span>'
        + '</div></div></div>';
    }
    var d0 = {};
    var SAMPLE = {
      uploadKey: 'device.key', upload: 'device.crt',
      uploadPrivateKey: 'gm_sign.key', uploadCrt: 'gm_sign.cer',
      uploadKeyGM: 'gm_enc.key', uploadCrtGM: 'gm_enc.cer'
    };
    function certDrawer(row, host) {
      var u = JSON.parse(JSON.stringify(row));
      d0 = u;
      function radios() {
        return [[0, T.rsaOpt], [1, T.gmOpt]].map(function (o) {
          var on = Number(u.cert_type) === o[0];
          return '<span class="el-radio' + (on ? ' is-checked' : '') + '" data-ct="' + o[0]
            + '" style="margin-right:24px"><span class="el-radio__box' + (on ? ' is-checked' : '')
            + '"></span><span class="el-radio__label">' + esc(o[1]) + '</span></span>';
        }).join('');
      }
      function paint(box) {
        var root = box.querySelector('#certForm');
        var h = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
          + '<div class="el-form-item"><label class="el-form-item__label">' + esc(T.certName) + '</label>'
          + '<div class="el-form-item__content"><span class="cert-ro">' + esc(u.device_name) + '</span></div></div>'
          + '<div class="el-form-item is-required"><label class="el-form-item__label">' + esc(T.certType) + '</label>'
          + '<div class="el-form-item__content">' + radios() + '</div></div>'
          + '</div></div>';
        if (Number(u.cert_type) === 0) {
          h += '<div class="drawer-card" style="margin-top:12px"><div class="drawer-card-title">' + esc(T.rsaOpt) + '</div>'
            + '<div class="drawer-card-body">' + upRow(T.keyFile, 'uploadKey') + upRow(T.certFile, 'upload') + '</div></div>';
        } else {
          h += '<div class="drawer-card" style="margin-top:12px"><div class="drawer-card-title">' + esc(T.sm2Card) + '</div>'
            + '<div class="drawer-card-body">' + upRow(T.signKey, 'uploadPrivateKey') + upRow(T.signCert, 'uploadCrt')
            + upRow(T.encKey, 'uploadKeyGM') + upRow(T.encCert, 'uploadCrtGM') + '</div></div>';
        }
        root.innerHTML = h;
        root.querySelectorAll('[data-ct]').forEach(function (el) {
          el.onclick = function () {
            u.cert_type = Number(el.getAttribute('data-ct'));
            paint(box);
          };
        });
        root.querySelectorAll('[data-up]').forEach(function (el) {
          el.onclick = function () {
            var k = el.getAttribute('data-up');
            u[k] = SAMPLE[k];
            /* 文件字段映射照 DeviceCert.vue handleFileUpload 的 map */
            var map = {
              uploadKey: 'key_name', upload: 'crt_name',
              uploadPrivateKey: 'gm_key_name', uploadCrt: 'gm_crt_name',
              uploadKeyGM: 'gm_encryption_key_name', uploadCrtGM: 'gm_encryption_crt_name'
            };
            u[map[k]] = SAMPLE[k];
            var s = root.querySelector('[data-upname="' + k + '"]');
            if (s) s.textContent = SAMPLE[k];
          };
        });
      }
      UI.drawer({
        /* 研发 DeviceCert.vue 带 sag-drawer--white-body：抽屉底白，卡片不再靠灰底分节 */
        title: T.title, width: 500, bodyClass: 'has-cards is-white',
        body: '<div id="certForm" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-act="ok">' + esc(T.save) + '</button>',
        onMount: function (box, close) { paint(box); },
        onOk: function () {
          if (Number(u.cert_type) === 0 && !u.crt_name) { UI.toast(T.certEmpty, 'error'); return false; }
          if (Number(u.cert_type) === 1
            && (!u.gm_key_name || !u.gm_crt_name || !u.gm_encryption_crt_name || !u.gm_encryption_key_name)) {
            UI.toast(T.gmEmpty, 'error');
            return false;
          }
          var i = NET_CERTS.findIndex(function (x) { return x.id === u.id; });
          if (i > -1) NET_CERTS[i] = JSON.parse(JSON.stringify(u));
          UI.toast(T.updateOk, 'success');
          window.PAGES[ROUTE].render(host);
        }
      });
    }

    /* ---------------------------- 抽屉：新增可信根证书 ---------------------------- */
    function rootAddDrawer(host) {
      var u = { name: '', cert_type: 0, cert_name: '', crt_id: '' };
      function paint(box) {
        var root = box.querySelector('#certForm');
        var radios = [[0, T.rsaOpt], [1, T.gmOpt]].map(function (o) {
          var on = Number(u.cert_type) === o[0];
          return '<span class="el-radio' + (on ? ' is-checked' : '') + '" data-rct="' + o[0]
            + '" style="margin-right:24px"><span class="el-radio__box' + (on ? ' is-checked' : '')
            + '"></span><span class="el-radio__label">' + esc(o[1]) + '</span></span>';
        }).join('');
        root.innerHTML = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
          + '<div class="el-form-item is-required"><label class="el-form-item__label">' + esc(T.certName) + '</label>'
          + '<div class="el-form-item__content"><span class="wz-inp-count"><input class="wz-inp" data-rname maxlength="20"'
          + ' placeholder="' + esc(T.inputName) + '" value="' + esc(u.name) + '">'
          + '<i class="wz-count">' + (u.name || '').length + '/20</i></span></div></div>'
          + '<div class="el-form-item is-required"><label class="el-form-item__label">' + esc(T.certType) + '</label>'
          + '<div class="el-form-item__content">' + radios + '</div></div>'
          + '</div></div>'
          + '<div class="drawer-card" style="margin-top:12px"><div class="drawer-card-title">' + esc(T.certFile) + '</div>'
          + '<div class="drawer-card-body">'
          + '<div class="el-form-item"><label class="el-form-item__label">' + esc(T.certFile) + '</label>'
          + '<div class="el-form-item__content"><div class="cert-up">'
          + '<button class="el-button el-button--primary" data-rup>' + esc(T.uploadFile) + '</button>'
          + '<span class="cert-up-name" data-rname-file>' + esc(u.cert_name) + '</span></div></div></div>'
          + '<div class="sag-resource-tip is-warning" style="margin:0">'
          + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
          + '<div class="sag-resource-tip-content"><div class="warning">提示</div>'
          + '<div>' + esc(T.rootTip) + '</div></div></div>'
          + '</div></div>';
        var nameEl = root.querySelector('[data-rname]');
        nameEl.oninput = function () {
          u.name = nameEl.value;
          var c = root.querySelector('.wz-count');
          if (c) c.textContent = nameEl.value.length + '/20';
        };
        root.querySelectorAll('[data-rct]').forEach(function (el) {
          el.onclick = function () { u.cert_type = Number(el.getAttribute('data-rct')); paint(box); };
        });
        root.querySelector('[data-rup]').onclick = function () {
          u.cert_name = u.cert_type === 0 ? 'client-ca.crt' : 'client-ca.cer';
          u.crt_id = 'f-' + Date.now();
          root.querySelector('[data-rname-file]').textContent = u.cert_name;
        };
      }
      UI.drawer({
        title: T.addRoot, width: 500, bodyClass: 'has-cards is-white',
        body: '<div id="certForm" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-act="ok">' + esc(T.publish) + '</button>',
        onMount: function (box) { paint(box); },
        onOk: function () {
          if (!u.name) { UI.toast('请输入证书名称', 'error'); return false; }
          if (!u.cert_name) { UI.toast(T.certEmpty, 'error'); return false; }
          NET_ROOT_CERTS.unshift({
            id: 'nr-' + Date.now(), name: u.name, cert_type: u.cert_type,
            cert_name: u.cert_name, crt_id: u.crt_id, inc_name: ''
          });
          UI.toast(T.publishOk, 'success');
          window.PAGES[ROUTE].render(host);
        }
      });
    }

    /* ---------------------------- 弹窗：生成签名密钥 ---------------------------- */
    function signDlg(r) {
      var ct = Number(r.cert_type);
      UI.dialog({
        title: T.genTitle, width: 500,
        body: '<div class="cert-warn">' + esc(T.genWarn) + '</div>'
          + '<div class="cert-gen-tip">' + esc(T.genSelect) + '</div>'
          + '<div class="el-form-item is-required"><label class="el-form-item__label">' + esc(T.certType) + '</label>'
          + '<div class="el-form-item__content" id="certGenRadios"></div></div>',
        footer: '<button class="el-button" data-act="cancel">关闭</button>'
          + '<button class="el-button el-button--primary" data-act="ok">' + esc(T.genKey) + '</button>',
        onMount: function (box) {
          var wrap = box.querySelector('#certGenRadios');
          function paint() {
            wrap.innerHTML = [[0, T.rsaOpt], [1, T.gmOpt]].map(function (o) {
              var on = ct === o[0];
              return '<span class="el-radio' + (on ? ' is-checked' : '') + '" data-gct="' + o[0]
                + '" style="margin-right:24px"><span class="el-radio__box' + (on ? ' is-checked' : '')
                + '"></span><span class="el-radio__label">' + esc(o[1]) + '</span></span>';
            }).join('');
            wrap.querySelectorAll('[data-gct]').forEach(function (el) {
              el.onclick = function () { ct = Number(el.getAttribute('data-gct')); paint(); };
            });
          }
          paint();
        },
        onOk: function () { UI.toast('操作成功', 'success'); }
      });
    }

    /* ---------------------------- 弹窗：证书导出 / 导入 ---------------------------- */
    function exportDlg(r) {
      UI.dialog({
        title: T.exportTitle, width: 500,
        body: '<div class="cert-dlg-tip">' + esc(T.exportBefore)
          + ' <span class="cert-hl">' + esc(r.device_name) + '</span> ' + esc(T.exportAfter) + '</div>'
          + '<div class="cert-dlg-sub">' + esc(T.exportUkey) + '</div>',
        footer: '<button class="el-button" data-act="cancel">关闭</button>'
          + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
        onOk: function () { UI.toast(T.exportOk, 'success'); }
      });
    }
    function importDlg(r) {
      UI.dialog({
        title: T.importTitle, width: 500,
        body: '<div class="cert-dlg-tip">' + esc(T.importing)
          + ' <span class="cert-hl">' + esc(r.device_name) + '</span> ' + esc(T.importAfter) + '</div>'
          + '<div class="cert-ukey-line">' + esc(T.importUkey) + '</div>'
          + '<div class="el-form-item">'
          + '<div class="el-form-item__content"><span class="wz-inp-count">'
          + '<input class="wz-inp" type="password" maxlength="20" data-pin placeholder="' + esc(T.pinPh) + '">'
          + '</span></div></div>',
        footer: '<button class="el-button" data-act="cancel">关闭</button>'
          + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
        onOk: function (box) {
          var el = box.querySelector('[data-pin]');
          if (!el.value.trim()) { UI.toast(T.pinPh, 'error'); return false; }
          UI.toast(T.importOk, 'success');
        }
      });
    }

    window.PAGES[ROUTE] = {
      title: '设备证书',
      render: function (host) {
        host.innerHTML = '<div class="md-layout cert-layout">' + treeHtml()
          + '<div class="md-right cert-right">' + barHtml()
          + '<div class="cert-list" id="certList">'
          + list().map(cardHtml).join('') + '</div></div></div>';

        /* 树节点点击 / 折叠 */
        host.querySelectorAll('[data-cert-caret]').forEach(function (c) {
          c.onclick = function (e) {
            e.stopPropagation();
            var k = c.getAttribute('data-cert-caret');
            S.open[k] = !S.open[k];
            window.PAGES[ROUTE].render(host);
          };
        });
        host.querySelectorAll('[data-cert-node]').forEach(function (n) {
          n.onclick = function () {
            var id = n.getAttribute('data-cert-node');
            S.node = id === '-1' ? -1 : id;
            S.dev = '';
            S.editName = '';
            window.PAGES[ROUTE].render(host);
          };
        });

        /* 工具条 */
        var add = host.querySelector('[data-cert-add]');
        if (add) add.onclick = function () { rootAddDrawer(host); };
        var reset = host.querySelector('[data-cert-reset]');
        if (reset) reset.onclick = function () { S.node = 0; S.dev = ''; S.editName = ''; window.PAGES[ROUTE].render(host); };
        var sel = host.querySelector('[data-cert-devsel]');
        if (sel) sel.onclick = function (e) { e.stopPropagation(); openDevSel(sel); };

        /* 卡片操作 */
        host.querySelectorAll('.cert-item').forEach(function (card) {
          var id = card.getAttribute('data-cert-id');
          var r = isRoot()
            ? NET_ROOT_CERTS.filter(function (x) { return x.id === id; })[0]
            : NET_CERTS.filter(function (x) { return x.id === id; })[0];
          if (!r) return;
          card.querySelectorAll('[data-cert-op]').forEach(function (b) {
            b.onclick = function (e) {
              e.stopPropagation();
              var op = b.getAttribute('data-cert-op');
              if (op === 'refresh') return signDlg(r);
              if (op === 'download') return exportDlg(r);
              if (op === 'import') return importDlg(r);
              if (op === 'csr') return UI.toast('下载成功', 'success');
              if (op === 'edit') {
                if (isRoot()) { S.editName = r.id; window.PAGES[ROUTE].render(host); }
                else certDrawer(r, host);
                return;
              }
              if (op === 'upload-root') {
                r.cert_name = Number(r.cert_type) === 0 ? 'upload-root.crt' : 'upload-root.cer';
                UI.toast(T.uploadOkSave, 'success');
                window.PAGES[ROUTE].render(host);
                return;
              }
              if (op === 'del') {
                UI.confirm({
                  title: '删除', text: T.deleteConfirm, tone: 'danger',
                  onOk: function () {
                    var i = NET_ROOT_CERTS.findIndex(function (x) { return x.id === r.id; });
                    if (i > -1) NET_ROOT_CERTS.splice(i, 1);
                    UI.toast('删除成功', 'success');
                    window.PAGES[ROUTE].render(host);
                  }
                });
                return;
              }
              if (op === 'save-root') { UI.toast('操作成功', 'success'); return; }
            };
          });
          /* 启停开关（研发 el-switch，静默调用 status 接口） */
          var sw = card.querySelector('[data-cert-sw]');
          if (sw) sw.onclick = function (e) {
            e.stopPropagation();
            r.device_status = Number(r.device_status) === 1 ? 0 : 1;
            sw.classList.toggle('is-on', Number(r.device_status) === 1);
          };
        });

        /* 根证书改名：行内输入框，失焦/回车提交 */
        var nm = host.querySelector('[data-cert-name]');
        if (nm) {
          var rid = nm.getAttribute('data-cert-name');
          var target = NET_ROOT_CERTS.filter(function (x) { return x.id === rid; })[0];
          var commit = function () {
            if (target && nm.value.trim()) target.name = nm.value.trim();
            S.editName = '';
            window.PAGES[ROUTE].render(host);
          };
          nm.onblur = commit;
          nm.onkeydown = function (e) { if (e.key === 'Enter') commit(); };
          nm.focus();
        }
      }
    };
  })();

  /* ============================== SDP服务 ============================== */
  (function () {
    var ROUTE = '/network/manage/sdp';
    var S = { F: {}, page: 1, size: 10, node: '' };
    var GEO_OPTIONS = ['广东省深圳市', '北京市', '上海市', '广东省广州市'];
    var WG_GROUPS = (typeof NET_CLUSTERS !== 'undefined' ? NET_CLUSTERS : []).map(function (c, i) {
      return { wg_group_id: i + 1, wg_group_name: c.name, group_ip: c.group_ip || c.ip || '' };
    });
    var STRATEGIES = (typeof TERM_RATE !== 'undefined' ? TERM_RATE : []).map(function (s) {
      return { value: s.id, label: s.name };
    });
    var RECOMMEND = { is_position: 0, is_gateway: 0, ip_strategy: 0, ip_list: [] };
    var GATEWAY_OPTS = WG_GROUPS.map(function (g) { return g.wg_group_name; });

    function findGroup(name) {
      return WG_GROUPS.filter(function (g) { return g.wg_group_name === name; })[0];
    }
    function tagHtml(on, text) {
      return '<span class="el-tag el-tag--small ' + (on ? 'el-tag--primary' : 'el-tag--info') + '">' + esc(text) + '</span>';
    }
    function gatewayList(r) {
      return (r.gateway_list && r.gateway_list.length) ? r.gateway_list : [{ wg_group_name: '无', user_num: 0 }];
    }
    function colsDef() {
      return [
        {
          t: 'SDP服务', w: 220,
          render: function (r) {
            return '<div class="sdp-cell-name"><div class="nm">' + esc(r.name) + '</div>'
              + '<div class="ds">' + esc(r.describe || '') + '</div>'
              + (r.detail_addr ? '<div class="addr">' + sagIcon('location', 14) + '<span>' + esc(r.detail_addr) + '</span></div>' : '')
              + '</div>';
          }
        },
        {
          t: '终端', w: 240,
          render: function (r) {
            return '<div class="sdp-cell-terminal"><div class="l"><div class="sdp-terminal-status">'
              + '<span class="truncate">终端网络</span>' + tagHtml(r.is_limit, r.is_limit ? '启用' : '关闭')
              + '<span class="truncate">流量限速</span>' + tagHtml(r.is_limit_speed, r.is_limit_speed ? '启用' : '关闭')
              + '</div></div><div class="r"><b>' + (r.user_num || 0) + '</b><span>在线用户</span></div></div>';
          }
        },
        {
          t: '服务边界', w: 280,
          render: function (r) {
            return '<div class="sdp-cell-service">' + gatewayList(r).map(function (g) {
              return '<div class="row"><span class="nm">' + esc(g.wg_group_name) + '</span>'
                + '<span class="u"><em>在线用户</em><b>' + (g.user_num || 0) + '</b></span></div>';
            }).join('') + '</div>';
          }
        },
        {
          t: '应用系统', w: 200,
          render: function (r) {
            return '<div class="sdp-cell-system"><div class="col"><b>' + (r.publish_num || 0) + '</b><span>发布应用</span></div>'
              + '<div class="col"><b>' + (r.app_access_num || 0) + '</b><span>正在访问</span></div></div>';
          }
        }
      ];
    }

    var P = {
      S: S,
      get search() {
        return [
          { k: 'ap_name', ph: '服务名称' },
          { k: 'gateway_group_id', ph: '服务边界', type: 'select', opts: GATEWAY_OPTS }
        ];
      },
      get cols() { return colsDef(); },
      rows: function () { return NET_SDPS; },
      match: function (r, F) {
        if (F.ap_name && r.name.indexOf(F.ap_name) < 0) return false;
        if (F.gateway_group_id) {
          var ok = gatewayList(r).some(function (g) { return g.wg_group_name === F.gateway_group_id; });
          if (!ok) return false;
        }
        return true;
      },
      addText: '新增',
      extraBtn: '<button class="el-button el-button--primary" data-lp-recommend>推荐策略</button>',
      /* 研发 Network/Manage/Sdp/index.vue 用 BusinessI18nTable，未传 column-setting → 无列设置齿轮 */
      colset: false,
      rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
      edit: function (row, host) { openSdpEdit(row, host); },
      op: function (kind, row) {
        if (kind === 'view') openSdpDetail(row);
      },
      remove: function (ids) {
        for (var i = NET_SDPS.length - 1; i >= 0; i--) if (ids.indexOf(NET_SDPS[i].id) > -1) NET_SDPS.splice(i, 1);
      }
    };

    /* ------------------------- 新增 / 编辑 SDP 服务（SdpEdit.vue） ------------------------- */
    function openSdpEdit(row, host) {
      var isEdit = !!(row && row.id);
      var d = row ? JSON.parse(JSON.stringify(row)) : {
        id: null, name: '', describe: '', geo_position_id: '', city: '', longitude: '', latitude: '',
        is_limit: 0, is_limit_speed: 0, limit_speed_strategy: '', channel_port: '15813',
        gateway_list: [], access_ip: []
      };
      if (d.channel_port == null) d.channel_port = '15813';
      if (!d.gateway_list) d.gateway_list = [];
      if (!d.access_ip) d.access_ip = [];
      if (!d.geo_position_id && d.city) d.geo_position_id = d.city;
      var activeTab = 'terminal';

      function field(label, ctl, required) {
        return '<div class="el-form-item' + (required ? ' is-required' : '') + '">'
          + '<label class="el-form-item__label">' + esc(label) + '</label>'
          + '<div class="el-form-item__content">' + ctl + '</div></div>';
      }
      function inputHtml(k, ph, maxLen, val, disabled, count) {
        return '<div class="wz-inp-count' + (count ? '' : ' no-count') + '">'
          + '<input class="wz-inp" data-sdp-f="' + k + '" maxlength="' + maxLen + '" autocomplete="off"'
          + (disabled ? ' disabled' : '') + ' placeholder="' + esc(ph) + '" value="' + esc(val == null ? '' : val) + '">'
          + (count ? '<span class="wz-count" data-sdp-count="' + k + '">' + String(val || '').length + '/' + maxLen + '</span>' : '')
          + '</div>';
      }
      function areaHtml(k, ph, maxLen, val, disabled, count) {
        return '<div class="wz-inp-count is-area' + (count ? '' : ' no-count') + '">'
          + '<textarea class="wz-inp" data-sdp-f="' + k + '" rows="2" maxlength="' + maxLen + '"'
          + (disabled ? ' disabled' : '') + ' placeholder="' + esc(ph) + '">' + esc(val || '') + '</textarea>'
          + (count ? '<span class="wz-count" data-sdp-count="' + k + '">' + String(val || '').length + '/' + maxLen + '</span>' : '')
          + '</div>';
      }
      function geoSelect() {
        return '<select class="wz-sel" data-sdp-f="geo_position_id"><option value=""'
          + (d.geo_position_id ? ' disabled hidden' : '') + '>请选择地理位置</option>'
          + GEO_OPTIONS.map(function (g) {
            return '<option value="' + esc(g) + '"' + (d.geo_position_id === g ? ' selected' : '') + '>' + esc(g) + '</option>';
          }).join('') + '</select>';
      }
      function gatewayRows() {
        if (!d.gateway_list.length) {
          return '<tr><td class="sdp-empty" colspan="4">暂无数据</td></tr>';
        }
        return d.gateway_list.map(function (g, i) {
          return '<tr><td class="el-table__cell">' + esc(g.wg_group_id) + '</td>'
            + '<td class="el-table__cell">' + esc(g.wg_group_name) + '</td>'
            + '<td class="el-table__cell">' + esc(g.group_ip || '--') + '</td>'
            + '<td class="el-table__cell"><button class="el-button is-text is-danger-text" data-sdp-gw-del="' + i + '">删除</button></td></tr>';
        }).join('');
      }
      function gatewaySelectHtml() {
        var used = d.gateway_list.map(function (g) { return String(g.wg_group_id); });
        return '<option value="">请选择网关集群并添加到列表中</option>' + WG_GROUPS.map(function (g) {
          return '<option value="' + g.wg_group_id + '"' + (used.indexOf(String(g.wg_group_id)) > -1 ? ' disabled' : '') + '>'
            + esc(g.wg_group_name) + '</option>';
        }).join('');
      }
      function accessRows() {
        if (!d.access_ip.length) return '<tr><td class="sdp-empty" colspan="4">暂无数据</td></tr>';
        return d.access_ip.map(function (a, i) {
          return '<tr><td class="el-table__cell">' + (i + 1) + '</td>'
            + '<td class="el-table__cell">' + esc(a.network_name) + '</td>'
            + '<td class="el-table__cell">' + esc(a.group_name || '') + '</td>'
            + '<td class="el-table__cell"><button class="el-button is-text is-danger-text" data-sdp-ip-del="' + i + '">删除</button></td></tr>';
        }).join('');
      }
      function networkSelectHtml() {
        return '<option value="">请选择终端网络</option>' + (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : []).map(function (n) {
          return '<option value="' + esc(n.id) + '">' + esc(n.name) + '（' + esc(n.group_name || '') + '）</option>';
        }).join('');
      }
      function speedOptions() {
        return '<option value=""' + (d.limit_speed_strategy ? ' disabled hidden' : '') + '>请选择限速策略</option>'
          + STRATEGIES.map(function (s) {
            return '<option value="' + esc(s.value) + '"' + (String(d.limit_speed_strategy) === String(s.value) ? ' selected' : '') + '>' + esc(s.label) + '</option>';
          }).join('');
      }

      var body = '<div class="sdp-form" id="sdpForm">'
        /* 1. 基本信息 */
        + '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
        + field('服务名称', inputHtml('name', '请输入服务名称', 20, d.name, isEdit, !isEdit), true)
        + field('服务描述', areaHtml('describe', '请输入服务描述', 200, d.describe, isEdit, !isEdit))
        + field('地理位置', geoSelect(), true)
        + '</div></div>'
        /* 2. 访问边界 */
        + '<div class="drawer-card"><div class="drawer-card-title">访问边界</div><div class="drawer-card-body">'
        + '<div class="el-form-item is-required"><label class="el-form-item__label">网关集群</label>'
        + '<div class="el-form-item__content"><div class="sdp-inline">'
        + '<select class="wz-sel" id="sdpGwSel" style="flex:1;min-width:0">' + gatewaySelectHtml() + '</select>'
        + '<button class="el-button el-button--primary" id="sdpGwAdd" disabled>添加</button>'
        + '</div>'
        + '<div class="sdp-mini-table"><table class="el-table"><colgroup><col style="width:80px"><col><col style="width:160px"><col style="width:70px"></colgroup>'
        + '<thead><tr><th class="el-table__cell">ID</th><th class="el-table__cell">网关集群</th><th class="el-table__cell">访问地址</th><th class="el-table__cell">操作</th></tr></thead>'
        + '<tbody id="sdpGwBody">' + gatewayRows() + '</tbody></table></div>'
        + '</div></div>'
        + field('隧道连接端口', inputHtml('channel_port', '请输入隧道连接端口', 5, d.channel_port, false, false), true)
        + '</div></div>'
        /* 3. 终端策略 */
        + '<div class="drawer-card"><div class="drawer-card-title">终端策略（仅安装零信任安全客户端的终端设备有效）</div><div class="drawer-card-body">'
        + '<div class="el-tabs sdp-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + '<div class="el-tabs__item is-active" data-sdp-tab="terminal">终端网络</div>'
        + '<div class="el-tabs__item" data-sdp-tab="traffic">流量限速</div></div></div>'
        + '<div class="el-tabs__content">'
        /* 终端网络 */
        + '<div class="sdp-pane" data-sdp-pane="terminal">'
        + field('网络限制',
          '<label class="wz-check"><input type="checkbox" data-sdp-f="is_limit"' + (d.is_limit ? ' checked' : '') + '><i></i>'
          + '启用，仅允许在指定的终端网络访问SDP服务</label>', true)
        + '<div id="sdpNetArea"' + (d.is_limit ? '' : ' style="display:none"') + '>'
        + field('授权网络',
          '<div class="sdp-inline"><select class="wz-sel" id="sdpNetSel" style="flex:1;min-width:0">' + networkSelectHtml() + '</select>'
          + '<button class="el-button el-button--primary" id="sdpNetAdd" disabled>添加</button></div>'
          + '<div class="sdp-mini-table"><table class="el-table"><colgroup><col style="width:55px"><col><col><col style="width:70px"></colgroup>'
          + '<thead><tr><th class="el-table__cell">序号</th><th class="el-table__cell">终端网络</th><th class="el-table__cell">网络分组</th><th class="el-table__cell">操作</th></tr></thead>'
          + '<tbody id="sdpNetBody">' + accessRows() + '</tbody></table></div>', true)
        + '</div></div>'
        /* 流量限速 */
        + '<div class="sdp-pane" data-sdp-pane="traffic" style="display:none">'
        + field('限速策略',
          '<label class="wz-check" style="display:block;margin-bottom:12px"><input type="checkbox" data-sdp-f="is_limit_speed"'
          + (d.is_limit_speed ? ' checked' : '') + '><i></i>启用</label>'
          + '<select class="wz-sel" data-sdp-f="limit_speed_strategy" id="sdpSpeedSel"'
          + (d.is_limit_speed ? '' : ' disabled') + ' style="width:100%">' + speedOptions() + '</select>', true)
        + '</div></div></div></div></div></div>';

      UI.drawer({
        title: isEdit ? '编辑SDP服务' : '新增SDP服务',
        width: 500,
        bodyClass: 'has-cards',
        body: body,
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-sdp-save>保存</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#sdpForm');

          function syncCount(k) {
            var inp = root.querySelector('[data-sdp-f="' + k + '"]');
            var cnt = root.querySelector('[data-sdp-count="' + k + '"]');
            if (inp && cnt) cnt.textContent = inp.value.length + '/' + inp.maxLength;
          }
          root.querySelectorAll('[data-sdp-f]').forEach(function (el) {
            var k = el.getAttribute('data-sdp-f');
            if (el.tagName === 'SELECT') {
              el.onchange = function () {
                d[k] = el.value;
                if (k === 'geo_position_id') {
                  d.city = el.value;
                  var g = GEO_OPTIONS.indexOf(el.value);
                  d.longitude = g === 0 ? '113.943' : g === 1 ? '116.316' : g === 2 ? '121.473' : '113.264';
                  d.latitude = g === 0 ? '22.541' : g === 1 ? '39.983' : g === 2 ? '31.230' : '23.129';
                }
              };
            } else if (el.type === 'checkbox') {
              el.onchange = function () {
                d[k] = el.checked ? 1 : 0;
                if (k === 'is_limit') {
                  var area = root.querySelector('#sdpNetArea');
                  if (area) area.style.display = d.is_limit ? '' : 'none';
                }
                if (k === 'is_limit_speed') {
                  var ssel = root.querySelector('#sdpSpeedSel');
                  if (ssel) ssel.disabled = !d.is_limit_speed;
                }
              };
            } else {
              el.oninput = function () { d[k] = el.value; syncCount(k); };
            }
          });

          function paintGateways() {
            var tbody = root.querySelector('#sdpGwBody');
            if (tbody) tbody.innerHTML = gatewayRows();
            var sel = root.querySelector('#sdpGwSel');
            if (sel) {
              sel.innerHTML = gatewaySelectHtml();
              sel.value = '';
              var add = root.querySelector('#sdpGwAdd');
              if (add) add.disabled = true;
            }
            bindGatewayRows();
          }
          function bindGatewayRows() {
            root.querySelectorAll('[data-sdp-gw-del]').forEach(function (b) {
              b.onclick = function () {
                d.gateway_list.splice(+b.getAttribute('data-sdp-gw-del'), 1);
                paintGateways();
              };
            });
          }
          function paintNetworks() {
            var tbody = root.querySelector('#sdpNetBody');
            if (tbody) tbody.innerHTML = accessRows();
            root.querySelectorAll('[data-sdp-ip-del]').forEach(function (b) {
              b.onclick = function () {
                d.access_ip.splice(+b.getAttribute('data-sdp-ip-del'), 1);
                paintNetworks();
              };
            });
          }
          function bindGatewaySelect() {
            var sel = root.querySelector('#sdpGwSel');
            var add = root.querySelector('#sdpGwAdd');
            if (!sel || !add) return;
            sel.onchange = function () { add.disabled = !sel.value; };
            add.onclick = function () {
              var id = Number(sel.value);
              var g = WG_GROUPS.filter(function (x) { return x.wg_group_id === id; })[0];
              if (!g) return;
              if (d.gateway_list.some(function (x) { return String(x.wg_group_id) === String(id); })) {
                return UI.toast(g.wg_group_name + '已经添加！', 'error');
              }
              d.gateway_list.push({ wg_group_id: g.wg_group_id, wg_group_name: g.wg_group_name, group_ip: g.group_ip, user_num: 0 });
              paintGateways();
            };
          }
          function bindNetworkAdd() {
            var sel = root.querySelector('#sdpNetSel');
            var add = root.querySelector('#sdpNetAdd');
            if (!sel || !add) return;
            sel.onchange = function () { add.disabled = !sel.value; };
            add.onclick = function () {
              var id = sel.value;
              if (!id) return UI.toast('请选择终端网络', 'warning');
              var n = (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : []).filter(function (x) { return x.id === id; })[0];
              if (!n) return;
              if (d.access_ip.some(function (x) { return x.network_id === n.id; })) {
                return UI.toast(n.name + '已经添加！', 'error');
              }
              d.access_ip.push({ network_id: n.id, network_name: n.name, group_name: n.group_name || '' });
              paintNetworks();
              sel.value = '';
              add.disabled = true;
            };
          }
          bindGatewaySelect();
          bindGatewayRows();
          bindNetworkAdd();
          paintNetworks();

          root.querySelectorAll('[data-sdp-tab]').forEach(function (tab) {
            tab.onclick = function () {
              activeTab = tab.getAttribute('data-sdp-tab');
              root.querySelectorAll('[data-sdp-tab]').forEach(function (t) {
                t.classList.toggle('is-active', t.getAttribute('data-sdp-tab') === activeTab);
              });
              root.querySelectorAll('[data-sdp-pane]').forEach(function (p) {
                p.style.display = p.getAttribute('data-sdp-pane') === activeTab ? '' : 'none';
              });
            };
          });

          box.querySelector('[data-sdp-save]').onclick = function () {
            if (!String(d.name || '').trim()) return UI.toast('请输入服务名称', 'error');
            if (String(d.describe || '').length > 200) return UI.toast('长度在200字符以内', 'error');
            if (!d.geo_position_id) return UI.toast('请选择地理位置', 'error');
            var port = String(d.channel_port == null ? '' : d.channel_port).trim();
            if (!port) return UI.toast('请输入端口', 'error');
            if (!/^([1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5])$/.test(port)) {
              return UI.toast('请输入正确的端口', 'error');
            }
            if (!d.gateway_list || !d.gateway_list.length) return UI.toast('请配置网关集群', 'warning');
            if (d.is_limit && (!d.access_ip || !d.access_ip.length)) return UI.toast('请配置授权网络', 'warning');
            if (d.is_limit_speed && !d.limit_speed_strategy) return UI.toast('请选择限速策略', 'warning');

            var params = JSON.parse(JSON.stringify(d));
            params.name = String(params.name || '').trim();
            params.describe = String(params.describe || '').trim();
            params.channel_port = Number(port);
            params.is_limit = Number(params.is_limit) || 0;
            params.is_limit_speed = Number(params.is_limit_speed) || 0;
            params.limit_speed_strategy = params.is_limit_speed ? (params.limit_speed_strategy || '') : '';
            if (!params.is_limit) params.access_ip = [];
            params.detail_addr = params.city || params.geo_position_id || '';
            params.strategy_id = params.limit_speed_strategy;

            if (params.id) {
              var i = NET_SDPS.findIndex(function (x) { return x.id === params.id; });
              if (i > -1) NET_SDPS[i] = params;
            } else {
              params.id = 'ns-' + Date.now();
              params.user_num = 0;
              params.publish_num = 0;
              params.app_access_num = 0;
              NET_SDPS.unshift(params);
            }
            UI.toast('操作成功', 'success');
            close();
            if (host) window.PAGES[ROUTE].render(host);
          };
        }
      });
    }

    /* ------------------------- 详情抽屉（SdpServiceDetail.vue） ------------------------- */
    var SDP_TIME_OPTS = [[1, '今日'], [2, '7日'], [3, '本周'], [4, '本月']];
    var SDP_TABS = [
      { key: 'safety', name: '安全防护' },
      { key: 'single', name: '单包鉴权' },
      { key: 'user', name: '用户鉴权' },
      { key: 'data', name: '数据安全' }
    ];
    var SDP_COLS = {
      safety: [['auth_time', '时间'], ['user_id', '用户ID'], ['user_ip', '用户IP'], ['app_name', '应用系统'], ['strategy', '策略类型'], ['action', '防护策略'], ['reason', '触发原因']],
      single: [['auth_time', '时间'], ['agent_id', '终端标识'], ['agent_ip', '终端IP'], ['app_name', '应用系统'], ['sag_name', '授权网关'], ['channel', '数据通道'], ['result', '结果']],
      user: [['auth_time', '时间'], ['user_id', '用户ID'], ['user_ip', '用户IP'], ['app_name', '应用系统'], ['sag_name', '网关节点'], ['channel', '数据通道'], ['result', '结果']],
      data: [['date', '时间'], ['user_id', '用户ID'], ['user_ip', '用户IP'], ['app_name', '应用系统'], ['url', 'URL地址'], ['rule_tag', '数据标签'], ['level', '敏感等级'], ['before', '脱敏前数据'], ['after', '脱敏后数据']]
    };

    function sdpTimeSeg(kind, cur) {
      return '<span class="sdp-tseg" data-sdp-time="' + kind + '">' + SDP_TIME_OPTS.map(function (o) {
        return '<span class="sdp-tseg-item' + (o[0] === cur ? ' is-active' : '') + '" data-v="' + o[0] + '">' + o[1] + '</span>';
      }).join('') + '</span>';
    }

    /* 复刻 business-components/CardInfo.vue：标题 + 主指标（主色大号），下方三项带颜色 */
    function sdpMetricCard(title, total, metrics) {
      var cls = ['is-red', 'is-orange', 'is-green'];
      return '<div class="sdp-cinfo"><div class="sdp-cinfo-head"><span>' + esc(title) + '</span>'
        + '<b>' + LP.num(total) + '</b></div>'
        + '<div class="sdp-cinfo-row">' + metrics.map(function (m, i) {
          return '<span>' + esc(m[0]) + ':<b class="' + cls[i] + '">' + LP.num(m[1]) + '</b></span>';
        }).join('') + '</div></div>';
    }

    function openSdpDetail(r) {
      var detail = sdpDetailOf(r.id);
      var ch = { sec: 1, visit: 1, app: 1, beh: 1, rank: 1, tab: 'safety', page: 1, size: 10 };

      function kv(k, v) {
        return '<div class="gw-desc-item"><span class="k">' + esc(k) + '</span><span class="v">' + esc(v) + '</span></div>';
      }

      var body = ''
        /* 基本信息：与 SdpServiceDetail.vue basicData 一致（服务名称 / 服务描述 / 地理位置） */
        + '<div class="drawer-card sdp-card-basic"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
        + '<div class="gw-desc">'
        + kv('服务名称：', r.name)
        + kv('服务描述：', r.describe || '--')
        + kv('地理位置：', r.detail_addr || r.city || '--')
        + '</div></div></div>'

        /* 安全防护：CardInfo ×2 + 攻击类型分布饼图 + 攻击排名统计(TOP10) */
        + '<div class="drawer-card sdp-security-panel"><div class="drawer-card-title sdp-card-title">'
        + '<span>安全防护</span>' + sdpTimeSeg('sec', 1) + '</div>'
        + '<div class="drawer-card-body">'
        + '<div class="sdp-sec-cards" data-sdp-metrics></div>'
        + '<div class="sdp-sec-analysis">'
        + '<div class="sdp-sec-col"><div class="sdp-chart-t">攻击类型分布</div><div class="sdp-chart-box" data-sdp-pie></div></div>'
        + '<div class="sdp-sec-col"><div class="sdp-chart-t">攻击排名统计(TOP10)</div>'
        + '<div class="sdp-rank-switch" data-sdp-rank>'
        + '<span class="sdp-rank-btn is-active" data-v="1">攻击源排名</span>'
        + '<span class="sdp-rank-btn" data-v="2">被攻击应用排名</span></div>'
        + '<div class="sdp-rank-table" data-sdp-ranktable></div></div>'
        + '</div></div></div>'

        /* 访问用户趋势 */
        + '<div class="drawer-card sdp-card-trend"><div class="drawer-card-title sdp-card-title">'
        + '<span>访问用户趋势</span>' + sdpTimeSeg('visit', 1) + '</div><div class="drawer-card-body">'
        + '<div class="sdp-trend-box"><div class="sdp-trend-t">访问用户趋势</div>'
        + '<div class="sdp-chart-host" data-sdp-trend></div></div></div></div>'

        /* 应用访问排名(TOP10) */
        + '<div class="drawer-card sdp-card-app"><div class="drawer-card-title sdp-card-title">'
        + '<span>应用访问排名(TOP10)</span>' + sdpTimeSeg('app', 1) + '</div><div class="drawer-card-body">'
        + '<div class="sdp-app-box"><div class="sdp-trend-t">应用访问排名(TOP10)</div>'
        + '<div class="sdp-chart-host" data-sdp-apprank></div></div></div></div>'

        /* 行为审计：安全防护 / 单包鉴权 / 用户鉴权 / 数据安全 四个页签 + 分页表格 */
        + '<div class="drawer-card sdp-card-behavior"><div class="drawer-card-title sdp-card-title">'
        + '<span>行为审计</span>' + sdpTimeSeg('beh', 1) + '</div><div class="drawer-card-body">'
        + '<div class="sdp-btabs" data-sdp-tabs>' + SDP_TABS.map(function (t, i) {
          return '<span class="sdp-btab' + (i === 0 ? ' is-active' : '') + '" data-tab="' + t.key + '">' + t.name + '</span>';
        }).join('') + '</div>'
        + '<div class="sdp-btable" data-sdp-btable></div></div></div>';

      UI.drawer({
        titleHtml: '<span class="sdp-detail-title">' + sagIcon('platform', 20) + '<span>' + esc(r.name) + '</span></span>',
        width: 750, bodyClass: 'has-cards sdp-detail-drawer',
        body: body,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          function q(sel) { return root.querySelector(sel); }

          function drawRank() {
            var box = q('[data-sdp-ranktable]');
            if (!box) return;
            var d = detail.security[ch.sec];
            var isSource = ch.rank === 1;
            var rows = isSource ? (d.attack_ranking || []) : (d.attack_app_ranking || []);
            var cols = isSource ? ['排名', '攻击源', 'IP归属地', '攻击次数'] : ['排名', '应用系统', '攻击次数'];
            var h = '<table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + cols.map(function (c) { return '<th class="el-table__cell">' + c + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            if (rows.length) {
              rows.forEach(function (row, i) {
                h += '<tr><td class="el-table__cell">' + (i + 1) + '</td>'
                  + (isSource
                    ? '<td class="el-table__cell">' + esc(row.ip) + '</td><td class="el-table__cell">' + esc(row.location) + '</td>'
                    : '<td class="el-table__cell">' + esc(row.app_name) + '</td>')
                  + '<td class="el-table__cell">' + LP.num(row.frequency) + '</td></tr>';
              });
            } else {
              h += '<tr><td class="el-table__cell sdp-empty" colspan="' + cols.length + '">暂无数据</td></tr>';
            }
            box.innerHTML = h + '</tbody></table>';
          }

          function drawSec() {
            var d = detail.security[ch.sec];
            var ai = d.attack_info, df = d.defense_info;
            var mb = q('[data-sdp-metrics]');
            if (mb) {
              mb.innerHTML = sdpMetricCard('攻击总数', ai.total, [['高危', ai.high_num], ['中危', ai.medium_num], ['低危', ai.low_num]])
                + sdpMetricCard('主动防御', df.total, [['阻断', df.block_num], ['黑名单', df.black_list_num], ['二次认证', df.replenish_num]]);
            }
            var pieBox = q('[data-sdp-pie]');
            if (pieBox) {
              var items = (d.attack_type_info || []).map(function (it, i) {
                return { name: it.name, value: it.proportion, color: CH.PIE_COLORS[i % CH.PIE_COLORS.length] };
              });
              var w = Math.max(200, pieBox.clientWidth || 270);
              pieBox.innerHTML = CH.donut({
                w: w, h: 210, legendRight: false, labels: false, outer: 0.8, items: items
              }) + '<div class="sdp-pie-legend">' + items.map(function (it) {
                return '<span><i style="background:' + it.color + '"></i>' + esc(it.name) + '<b>' + LP.num(it.value) + '</b></span>';
              }).join('') + '</div>';
            }
            drawRank();
          }

          function drawTrend() {
            var box = q('[data-sdp-trend]');
            if (!box) return;
            var t = detail.userTrend[ch.visit];
            box.innerHTML = CH.line({
              w: Math.max(200, box.clientWidth || 660), h: Math.max(120, box.clientHeight || 280),
              labels: t.time_axis,
              series: [{ data: t.user_axis, color: '#5B8FF9', area: false }],
              minInterval: 1
            });
          }

          function drawAppRank() {
            var box = q('[data-sdp-apprank]');
            if (!box) return;
            var t = detail.appRank[ch.app];
            box.innerHTML = CH.bar({
              w: Math.max(200, box.clientWidth || 660), h: Math.max(120, box.clientHeight || 300),
              labels: t.app_name, data: t.frequency, rotate: 35, color: '#409EFF', maxBarWidth: 30
            });
          }

          function drawBehavior() {
            var box = q('[data-sdp-btable]');
            if (!box) return;
            var rows = (detail.behavior[ch.beh] && detail.behavior[ch.beh][ch.tab]) || [];
            var cols = SDP_COLS[ch.tab] || [];
            var total = rows.length;
            var pages = Math.max(1, Math.ceil(total / ch.size));
            if (ch.page > pages) ch.page = pages;
            var slice = rows.slice((ch.page - 1) * ch.size, ch.page * ch.size);
            var minW = Math.max(710, cols.length * 112);
            var h = '<div class="sdp-btable-wrap"><table class="el-table is-fixed-layout" style="width:100%;min-width:' + minW + 'px"><thead><tr>'
              + cols.map(function (c) { return '<th class="el-table__cell">' + c[1] + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            if (slice.length) {
              slice.forEach(function (row) {
                h += '<tr>' + cols.map(function (c) {
                  var v = row[c[0]];
                  if (v == null || v === '') v = '--';
                  return '<td class="el-table__cell" title="' + esc(String(v)) + '">' + esc(String(v)) + '</td>';
                }).join('') + '</tr>';
              });
            } else {
              h += '<tr><td class="el-table__cell sdp-empty" colspan="' + cols.length + '">暂无数据</td></tr>';
            }
            h += '</tbody></table></div>' + LP.pager(total, ch.page, ch.size);
            box.innerHTML = h;
            box.querySelectorAll('[data-pg]').forEach(function (b) {
              b.onclick = function () {
                var v = b.getAttribute('data-pg');
                if (v === 'prev') ch.page = Math.max(1, ch.page - 1);
                else if (v === 'next') ch.page = Math.min(pages, ch.page + 1);
                else ch.page = +v || ch.page;
                drawBehavior();
              };
            });
            var jp = box.querySelector('[data-pg-jump]');
            if (jp) jp.onkeydown = function (e) {
              if (e.key !== 'Enter') return;
              ch.page = Math.min(pages, Math.max(1, parseInt(jp.value, 10) || 1));
              drawBehavior();
            };
          }

          root.addEventListener('click', function (e) {
            var seg = e.target.closest('.sdp-tseg-item');
            if (seg) {
              var wrap = seg.closest('[data-sdp-time]');
              if (!wrap) return;
              var kind = wrap.getAttribute('data-sdp-time');
              wrap.querySelectorAll('.sdp-tseg-item').forEach(function (x) { x.classList.remove('is-active'); });
              seg.classList.add('is-active');
              ch[kind] = +seg.getAttribute('data-v');
              if (kind === 'sec') drawSec();
              else if (kind === 'visit') drawTrend();
              else if (kind === 'app') drawAppRank();
              else { ch.page = 1; drawBehavior(); }
              return;
            }
            var rk = e.target.closest('.sdp-rank-btn');
            if (rk) {
              root.querySelectorAll('.sdp-rank-btn').forEach(function (x) { x.classList.remove('is-active'); });
              rk.classList.add('is-active');
              ch.rank = +rk.getAttribute('data-v');
              drawRank();
              return;
            }
            var tab = e.target.closest('.sdp-btab');
            if (tab) {
              root.querySelectorAll('.sdp-btab').forEach(function (x) { x.classList.remove('is-active'); });
              tab.classList.add('is-active');
              ch.tab = tab.getAttribute('data-tab');
              ch.page = 1;
              drawBehavior();
            }
          });

          drawSec();
          drawTrend();
          drawAppRank();
          drawBehavior();
        }
      });
    }

    /* ------------------------- 设置推荐策略（SdpStrategyDialog.vue） ------------------------- */
    function openRecommend(host) {
      function switchHtml(k, on) {
        return '<label class="sdp-switch"><input type="checkbox" data-rec-switch="' + k + '"' + (on ? ' checked' : '') + '>'
          + '<span class="track"><i class="knob"></i><em class="txt-on">✓</em><em class="txt-off">X</em></span></label>';
      }
      function recNetworkRows() {
        if (!RECOMMEND.ip_list.length) return '<tr><td class="sdp-empty" colspan="4">暂无数据</td></tr>';
        return RECOMMEND.ip_list.map(function (n, i) {
          return '<tr><td class="el-table__cell">' + (i + 1) + '</td>'
            + '<td class="el-table__cell">' + esc(n.network_name) + '</td>'
            + '<td class="el-table__cell">' + esc(n.group_name || '') + '</td>'
            + '<td class="el-table__cell"><button class="el-button is-text is-danger-text" data-rec-ip-del="' + i + '">删除</button></td></tr>';
        }).join('');
      }
      function networkOptions() {
        return '<option value="">请选择终端网络</option>' + (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : []).map(function (n) {
          return '<option value="' + esc(n.id) + '">' + esc(n.name) + '（' + esc(n.group_name || '') + '）</option>';
        }).join('');
      }

      function bodyHtml() {
        var step = function (n, title, content, right) {
          return '<div class="sdp-tl-item"><div class="sdp-tl-dot">' + n + '</div>'
            + '<div class="sdp-tl-card"><div class="sdp-tl-h"><span>' + esc(title) + '</span>' + (right || '') + '</div>'
            + '<div class="sdp-tl-b">' + content + '</div></div></div>';
        };
        var s1 = '<p>根据访问的应用系统进行访问权限检查，如果具备应用访问权限，则进一步匹配可提供服务的SDP服务。</p>'
          + '<p>匹配到SDP服务，继续下一步，否则<span class="sdp-red">推荐失败</span>。</p>';
        var s2 = '<p>根据SDP服务中定义的IP策略检查IP地址，排除不符合要求的SDP服务。</p>'
          + '<p>排除后仍有符合条件的SDP服务，继续下一步，否则<span class="sdp-red">推荐失败</span>。</p>';
        var s3 = '<p>如果存在多个符合条件的SDP服务，遵循就近推荐原则，根据终端用户所在位置与SDP服务部署位置计算地理距离，推荐最近SDP服务。</p>';
        var s4 = '<p>当网关集群前面有LB/SLB设备提供负载均衡和会话保持能力时，不需要控制器提供网关的负载均衡能力。控制器将向终端推荐连接的IP为此SDP服务下的网关集群的IP地址。</p>'
          + '<p class="sdp-tl-cond"><span>网关集群推荐的条件：</span><b>无条件推荐或在指定终端网络接入时推荐</b></p>'
          + '<div class="el-form-item sdp-tl-field"><label class="el-form-item__label">接入位置</label><div class="el-form-item__content">'
          + '<label class="wz-check"><input type="checkbox" data-rec-ip-strategy' + (RECOMMEND.ip_strategy ? ' checked' : '')
          + (RECOMMEND.is_gateway ? '' : ' disabled') + '><i></i>仅指定终端网络接入时推荐集群IP</label></div></div>'
          + (RECOMMEND.is_gateway === 1 && RECOMMEND.ip_strategy === 1
            ? '<div class="el-form-item sdp-tl-field"><label class="el-form-item__label">网络清单</label><div class="el-form-item__content">'
              + '<div class="sdp-inline"><select class="wz-sel" id="recNetSel" style="flex:1;min-width:0">' + networkOptions() + '</select>'
              + '<button class="el-button el-button--primary" id="recNetAdd" disabled>添加</button></div>'
              + '<div class="sdp-mini-table"><table class="el-table"><colgroup><col style="width:60px"><col><col><col style="width:70px"></colgroup>'
              + '<thead><tr><th class="el-table__cell">序号</th><th class="el-table__cell">终端网络</th><th class="el-table__cell">网络分组</th><th class="el-table__cell">操作</th></tr></thead>'
              + '<tbody id="recNetBody">' + recNetworkRows() + '</tbody></table></div></div></div>'
            : '<div class="sdp-mini-table" style="margin-bottom:12px"><table class="el-table"><colgroup><col style="width:55px"><col><col style="width:110px"><col style="width:64px"></colgroup>'
              + '<thead><tr><th class="el-table__cell">序号</th><th class="el-table__cell">终端网络</th><th class="el-table__cell">网络分组</th><th class="el-table__cell">操作</th></tr></thead>'
              + '<tbody id="recNetBody">' + recNetworkRows() + '</tbody></table></div>')
          + '<div class="sdp-rec-legend"><p><span class="ok">符合</span>推荐条件时，推荐应用的网关集群IP</p>'
          + '<p><span class="no">不符合</span>推荐条件时，继续下一步</p></div>';
        var s5 = '<p>根据网关集群中各网关设备的运行状态、主机负载情况分配最优节点，在主机负载相当的情况下，优先推荐当前终端设备已连接的网关设备。</p>';
        return '<div class="sdp-strategy-body" id="sdpRec">'
          + step(1, '应用鉴权', s1)
          + step(2, 'IP策略检查', s2)
          + step(3, '地理位置就近推荐', s3, switchHtml('is_position', RECOMMEND.is_position))
          + step(4, '网关集群推荐', s4, switchHtml('is_gateway', RECOMMEND.is_gateway))
          + step(5, '最优网关推荐', s5)
          + '</div>';
      }

      var dlg = UI.drawer({
        title: '设置推荐策略',
        width: 500,
        body: bodyHtml(),
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-rec-save>保存</button>',
        onMount: function (box, close) {
          function bind() {
            var root = box.querySelector('#sdpRec');
            if (!root) return;
            root.querySelectorAll('[data-rec-switch]').forEach(function (cb) {
              cb.onchange = function () {
                var k = cb.getAttribute('data-rec-switch');
                RECOMMEND[k] = cb.checked ? 1 : 0;
                                box.querySelector('.sag-drawer-body').innerHTML = bodyHtml();
                bind();
              };
            });
            var ips = root.querySelector('[data-rec-ip-strategy]');
            if (ips) ips.onchange = function () {
              RECOMMEND.ip_strategy = ips.checked ? 1 : 0;
              box.querySelector('.sag-drawer-body').innerHTML = bodyHtml();
              bind();
            };
            var sel = root.querySelector('#recNetSel');
            var add = root.querySelector('#recNetAdd');
            if (sel && add) {
              sel.onchange = function () { add.disabled = !sel.value; };
              add.onclick = function () {
                var id = sel.value;
                if (!id) return UI.toast('请选择终端网络', 'warning');
                var n = (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : []).filter(function (x) { return x.id === id; })[0];
                if (!n) return;
                if (RECOMMEND.ip_list.some(function (x) { return x.network_id === n.id; })) return UI.toast('该网络已添加', 'warning');
                RECOMMEND.ip_list.push({ network_id: n.id, network_name: n.name, group_name: n.group_name || '' });
                box.querySelector('.sag-drawer-body').innerHTML = bodyHtml();
                bind();
              };
            }
            root.querySelectorAll('[data-rec-ip-del]').forEach(function (b) {
              b.onclick = function () {
                RECOMMEND.ip_list.splice(+b.getAttribute('data-rec-ip-del'), 1);
                box.querySelector('.sag-drawer-body').innerHTML = bodyHtml();
                bind();
              };
            });
          }
          bind();
          box.querySelector('[data-rec-save]').onclick = function () {
            if (RECOMMEND.is_gateway === 1 && RECOMMEND.ip_strategy !== 0 && !RECOMMEND.ip_list.length) {
              return UI.toast('请选择网络', 'error');
            }
            UI.toast('设置成功！', 'success');
            close();
            if (host) window.PAGES[ROUTE].render(host);
          };
        }
      });
      return dlg;
    }

    window.PAGES[ROUTE] = {
      title: 'SDP服务',
      render: function (host) {
        LP.listPage(host, P);
        var rb = host.querySelector('[data-lp-recommend]');
        /* index.vue：tableButtons 两项均 primary，第二个按钮 margin-left:auto 推到工具条右侧 */
        var rightBox = host.querySelector('.sag-table-actions-right');
        if (rb && rightBox) rightBox.appendChild(rb);
        if (rb) rb.onclick = function () { openRecommend(host); };
      }
    };
  })();

  /* ============================== 虚拟网络 ============================== */
  (function () {
    var ROUTE = '/network/manage/virtual';
    /* 研发 selectTree：state.currentSelect = treeData[0].id（0=终端网络），
       currentBelong 随之取 ip_belong=0 → 默认表头是「终端ID」，不是「网关节点」 */
    var S = { F: {}, page: 1, size: 10, node: 'term', tab: 'all' };
    var NETS = [{ k: 'term', t: '终端网络' }, { k: 'gw', t: '网关网络' }, { k: 'app', t: '应用系统' }];
    function netName(k) { var n = NETS.filter(function (x) { return x.k === k; })[0]; return n ? n.t : '网关网络'; }
    function baseCols() {
      return [
        { t: '虚拟IP', w: 140, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
        { t: '虚拟子网', w: 170, render: function (r) { return LP.mono(r.subnet); }, raw: function (r) { return r.subnet; } },
        { t: '使用者类型', w: 130, render: function (r) { return r.ut ? LP.tag(r.ut, 'info') : '—'; }, raw: function (r) { return r.ut || '—'; } },
        { t: '终端ID', w: 160, render: function (r) { return r.tid ? LP.mono(r.tid) : '—'; }, raw: function (r) { return r.tid || '—'; } },
        { t: '分配时间', w: 156, render: function (r) { return r.at || '—'; }, raw: function (r) { return r.at || '—'; } },
        { t: '状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } }
      ];
    }
    /* 第 4 列随左树切换（研发 tableHeader：currentBelong=1 用 network.gateway_node，
       =2 用 network.app_system，替换的是 target 那一列，不是追加） */
    function cols() {
      var c = baseCols();
      var net = netName(S.node.indexOf('sub:') === 0 ? currentSubNet() : S.node);
      if (net === '网关网络') c[3] = { t: '网关节点', w: 170, render: function (r) { return r.node || '—'; }, raw: function (r) { return r.node || '—'; } };
      else if (net === '应用系统') c[3] = { t: '应用系统', w: 180, render: function (r) { return r.app || '—'; }, raw: function (r) { return r.app || '—'; } };
      return c;
    }
    function currentSubNet() {
      var sub = S.node.replace('sub:', '');
      var row = NET_VIRTUALS.filter(function (v) { return v.subnet === sub; })[0];
      return row ? row.net : '网关网络';
    }
    function rowsData() {
      return NET_VIRTUALS.filter(function (r) {
        if (S.tab === 'used' && r.st !== '已使用') return false;
        if (S.tab === 'free' && r.st !== '未使用') return false;
        if (S.node.indexOf('sub:') === 0) return r.subnet === S.node.replace('sub:', '');
        return r.net === netName(S.node);
      });
    }
    function paintTree() {
      var nodes = [];
      NETS.forEach(function (n) {
        nodes.push({ k: n.k, t: n.t, count: NET_VIRTUALS.filter(function (r) { return r.net === n.t; }).length });
        NET_VIRTUAL_SUBNETS.filter(function (sb) {
          return NET_VIRTUALS.some(function (r) { return r.net === n.t && r.subnet === sb.subnet; });
        }).forEach(function (sb) {
          nodes.push({ k: 'sub:' + sb.subnet, t: sb.subnet, depth: 1, count: NET_VIRTUALS.filter(function (r) { return r.subnet === sb.subnet; }).length });
        });
      });
      P.tree.nodes = nodes;
    }
    var P = {
      S: S,
      tree: { title: '虚拟网络', nodes: [] },
      tabs: [{ k: 'all', t: '全部' }, { k: 'used', t: '已使用' }, { k: 'free', t: '未使用' }],
      search: [
        { k: 'ip', ph: '虚拟IP' },
        { k: 'tid', ph: '终端ID' }
      ],
      cols: cols,
      rows: rowsData,
      match: function (r, F) {
        if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
        if (F.tid && (r.tid || '').indexOf(F.tid) < 0) return false;
        return true;
      },
      noOps: true, noSelect: true,
      extraBtn: '<button class="el-button" data-lp-subnet>新增虚拟子网</button>'
    };
    window.PAGES[ROUTE] = {
      title: '虚拟网络',
      render: function (host) {
        paintTree();
        LP.listPage(host, P);
        var sb = host.querySelector('[data-lp-subnet]');
        if (sb) sb.onclick = function () {
          LP.formDrawer({
            title: '新增虚拟子网', cardTitle: '虚拟子网',
            blank: { subnet: '', cat: '终端虚拟子网', use: '终端接入' },
            fields: function (d, frow, input, select) {
              return frow('虚拟子网', input('subnet', '请输入虚拟子网地址，如：169.254.11.0/24'), { required: true })
                + frow('子网分类', select('cat', ['终端虚拟子网', '灾备终端子网', '网关互联子网', '应用系统子网'], '请选择子网分类'), { required: true })
                + frow('子网用途', select('use', ['终端接入', '网关互联', '应用接入'], '请选择子网用途'));
            },
            validate: function (d) {
              if (!/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(d.subnet)) return '请输入虚拟子网地址';
              if (!d.cat) return '请选择子网分类';
              return '';
            },
            save: function (d) {
              NET_VIRTUAL_SUBNETS.push({ id: 'nvs-' + Date.now(), subnet: d.subnet, cat: d.cat, use: d.use, total: 254, used: 0 });
            },
            okText: '创建成功',
            after: function () { window.PAGES[ROUTE].render(host); }
          });
        };
      }
    };
  })();

  /* ============================== 终端网络 ==============================
     研发 Network/Manage/AgentWork：左树（-2 企业网络 / -3 企业外网 → 网络分组）+ 右区
     三条搜索（终端本地IP / 终端出口IP / 网络IP）+ 新增 + AgentItem 卡片列表。
     卡片：左绿边 4px、白底、圆角 4px、阴影 0 2px 12px；左栏 280px（名称 / 网络图标 60 / 分组·描述·位置），
     右栏 IP规则 + 编辑·删除图标 + 规则表（IP参数 / 判断规则 / IPv4地址子网 / IPv6地址子网），
     行高 48、表头底 #f2f3f5 加粗、左侧「并且」蓝标；group_id === -1 不出行内操作。
     抽屉 600 宽两张 DrawerCard（基本信息 / 网络定义，三组规则可折叠）；新增分组走对话框。 */
  (function () {
    var ROUTE = '/network/manage/agent_work';
    var S = { F: {}, node: '-2', groupId: null };
    var ROOTS = [{ id: '-2', t: '企业网络', type: 1 }, { id: '-3', t: '企业外网', type: 2 }];
    var PARAMS = [['local', '终端本地IP'], ['exit', '终端出口IP'], ['remote', '网络IP']];
    var LOC_TIP = '提示：系统优先基于终端网络出口IP地址或网络IP地址对终端用户所在位置进行定位计算,终端网络出口IP优先级高于网络IP地址';

    function curRoot() { return ROOTS.filter(function (r) { return r.id === S.node; })[0] || ROOTS[0]; }
    function grpOf(id) { return NET_NETGROUPS.filter(function (g) { return g.id === Number(id); })[0] || null; }
    function ruleText(v) { return v === 1 ? '包含于' : (v === 3 ? '不限制' : '--'); }
    function groupText(n) {
      return n.group_name ? (n.network_type === 2 ? '企业外网' : '企业网络') + '/' + n.group_name : '--';
    }
    function rows() {
      var type = curRoot().type;
      return NET_NETWORKS.filter(function (n) {
        if (n.network_type !== type) return false;
        if (S.groupId != null && n.group_id !== S.groupId) return false;
        for (var i = 0; i < PARAMS.length; i++) {
          var k = PARAMS[i][0], kw = S.F[k];
          if (!kw) continue;
          if (n[k + '_ip_judge'] === 3) return false;
          if (((n[k + '_ipv4_rule'] || '') + ' ' + (n[k + '_ipv6_rule'] || '')).indexOf(kw) < 0) return false;
        }
        return true;
      });
    }

    function treeHtml() {
      var h = '<div class="sag-tree-panel ag-tree"><div class="sag-tree-head"><span class="title">终端网络</span>'
        + '<span class="ag-tree-ops">'
        + '<button class="sag-icon-btn" data-ag-addgroup title="新增网络分组">' + sagIcon('plus', 16) + '</button>'
        + '<button class="sag-icon-btn" data-ag-delgroup title="删除网络分组">' + sagIcon('del', 16) + '</button>'
        + '</span></div><div class="sag-tree-body">';
      ROOTS.forEach(function (r) {
        h += '<div class="sag-tree-node' + (!S.groupId && S.node === r.id ? ' is-current' : '') + '" data-ag-node="' + r.id + '">'
          + '<span class="sag-tree-caret">' + sagIcon('arrow_down', 12) + '</span>'
          + '<span class="node-label">' + esc(r.t) + '</span></div>';
        NET_NETGROUPS.filter(function (g) { return g.network_type === r.type; }).forEach(function (g) {
          var cnt = NET_NETWORKS.filter(function (n) { return n.group_id === g.id; }).length;
          h += '<div class="sag-tree-node is-child' + (S.groupId === g.id ? ' is-current' : '') + '" data-ag-group="' + g.id + '">'
            + '<span class="sag-tree-caret is-empty"></span><span class="node-label">' + esc(g.name) + '</span>'
            + '<span class="node-count">' + cnt + '</span></div>';
        });
      });
      return h + '</div></div>';
    }

    function cardHtml(n) {
      var ops = n.group_id === -1 ? ''
        : '<span class="ac-ops">'
          + '<button class="ac-op" data-ag-edit="' + esc(n.id) + '" title="编辑">' + sagIcon('edit', 16) + '</button>'
          + '<button class="ac-op is-danger" data-ag-del="' + esc(n.id) + '" title="删除">' + sagIcon('del', 16) + '</button>'
          + '</span>';
      var head = '<li class="header"><span class="ml-10">IP参数</span><span>判断规则</span>'
        + '<span>IPv4地址/子网</span><span>IPv6地址/子网</span></li>';
      var body = PARAMS.map(function (p) {
        var k = p[0];
        return '<li><span class="ml-10">参数: ' + esc(p[1]) + '</span>'
          + '<span class="blue">' + ruleText(n[k + '_ip_judge']) + '</span>'
          + '<span class="col-item">' + esc(n[k + '_ipv4_rule'] || '--') + '</span>'
          + '<span class="col-item">' + esc(n[k + '_ipv6_rule'] || '--') + '</span></li>';
      }).join('');
      var pos = n.location_type === 2 ? '实时定位' : (n.address || '--');
      return '<div class="agent-card">'
        + '<div class="ac-left">'
        + '<div class="ac-name"><span class="ac-title">' + esc(n.name) + '</span></div>'
        + '<div class="ac-icon">'
        + sagIcon(n.group_id === -1 ? 'web' : (n.network_type === 2 ? 'out-network' : 'inner-network'), 60)
        + '</div>'
        + '<ul class="ac-meta">'
        + '<li><b>分组：</b><span>' + esc(groupText(n)) + '</span></li>'
        + '<li><b>描述：</b><span>' + esc(n.desc || '--') + '</span></li>'
        + '<li><b>位置：</b><span>' + esc(pos) + '</span>'
        + (n.location_type === 1 ? '<i class="ac-pin">' + sagIcon('location', 14) + '</i>' : '') + '</li>'
        + '</ul></div>'
        + '<div class="ac-right">'
        + '<div class="ac-head"><span>IP规则：</span>' + ops + '</div>'
        + '<ul class="ac-rules"><span class="ac-and">并且</span>' + head + body + '</ul>'
        + '</div></div>';
    }

    /* -------------------------- 新增网络分组（对话框） --------------------------
       研发 AgentAdd.vue：sag-dialog，网络类型 / 分组名称(30) / 分组描述(textarea 2, 200) */
    function addGroup(host) {
      UI.dialog({
        title: '新增网络分组', width: 500,
        body: '<div class="el-form"><div class="el-form-item"><label class="el-form-item__label">网络类型</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" data-df="network_type">'
          + '<option value="1">企业内网</option><option value="2">企业外部网</option></select></div></div>'
          + '<div class="el-form-item is-required"><label class="el-form-item__label">网络分组</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" data-df="name" maxlength="30" placeholder="请输入网络分组名称"></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">分组描述</label>'
          + '<div class="el-form-item__content"><textarea class="wz-inp" data-df="desc" rows="2" maxlength="200" placeholder="请输入网络分组描述"></textarea></div></div></div>',
        onOk: function (box) {
          var name = box.querySelector('[data-df="name"]').value.trim();
          if (!name) { UI.toast('请输入网络分组名称', 'error'); return false; }
          NET_NETGROUPS.push({
            id: Math.max.apply(null, NET_NETGROUPS.map(function (g) { return g.id; })) + 1,
            name: name, desc: box.querySelector('[data-df="desc"]').value.trim(),
            network_type: Number(box.querySelector('[data-df="network_type"]').value) || 1
          });
          UI.toast('保存成功', 'success');
          paint(host);
        }
      });
    }

    /* -------------------------- 新增 / 编辑网络（600 宽两卡抽屉） -------------------------- */
    function edit(row, host) {
      var blank = {
        id: undefined, name: '', desc: '', group_id: '', location_type: 2, address: '', coordinate: '',
        local_ip_judge: 1, local_ipv4_rule: '', local_ipv6_rule: '',
        exit_ip_judge: 1, exit_ipv4_rule: '', exit_ipv6_rule: '',
        remote_ip_judge: 1, remote_ipv4_rule: '', remote_ipv6_rule: ''
      };
      LP.formDrawer({
        title: row ? '编辑网络' : '新增网络', width: 600, row: row, blank: blank,
        repaintOn: ['location_type', 'local_ip_judge', 'exit_ip_judge', 'remote_ip_judge'],
        /* formDrawer 的 fields 实参顺序：(d, frow, input, select, checks, textarea, sw) */
        fields: function (d, frow, input, select, checks, textarea) {
          var lock = d.id ? ' disabled' : '';
          var h = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
            + frow('网络名称', input('name', '请输入网络名称', lock + ' maxlength="20"'), { required: !d.id })
            + frow('网络描述', textarea('desc', '请输入网络描述', 3, lock + ' maxlength="200"'))
            + frow('网络分组', select('group_id', NET_NETGROUPS.map(function (g) { return { v: g.id, t: g.name }; }), '请选择网络分组'), { required: true })
            + frow('地理位置', select('location_type', [{ v: 1, t: '指定位置' }, { v: 2, t: '实时定位' }], '请选择'))
            + (Number(d.location_type) === 1
              ? frow('详细地址', input('address', '请输入详细地址', lock + ' maxlength="100"'), { required: !d.id })
                + frow('地理坐标', textarea('coordinate', '经纬度,如116.39434,39.90923', 3, ' maxlength="200"'))
              : '')
            + '<div class="ag-tip">' + LOC_TIP + '</div>'
            + '</div></div>';
          h += '<div class="drawer-card"><div class="drawer-card-title">网络定义</div><div class="drawer-card-body">'
            + '<div class="ag-rule-req"><span class="req">*</span>参考规则</div>';
          PARAMS.forEach(function (p) {
            var k = p[0], off = Number(d[k + '_ip_judge']) === 3;
            h += '<div class="ag-rule-group"><div class="ag-rule-head">' + sagIcon('arrow_down', 12)
              + '<span>参数: ' + esc(p[1]) + '</span></div><div class="ag-rule-body">'
              + frow('判断规则', select(k + '_ip_judge', [{ v: 1, t: '包含于' }, { v: 3, t: '不限制' }], '请选择'))
              + frow('IPV4地址', textarea(k + '_ipv4_rule', '请输入IPV4地址/子网/IP地址段', 2, off ? ' disabled' : ''))
              + frow('IPV6地址', textarea(k + '_ipv6_rule', '请输入IPV6地址/子网/IP地址段', 2, off ? ' disabled' : ''))
              + '</div></div>';
          });
          return h + '</div></div>';
        },
        validate: function (d) {
          if (!d.name) return '请输入网络名称';
          if (!d.group_id) return '请选择网络分组';
          return '';
        },
        save: function (d) {
          var g = grpOf(d.group_id);
          d.group_id = g ? g.id : Number(d.group_id);
          d.network_type = g ? g.network_type : 1;
          d.group_name = g ? g.name : '';
          d.location_type = Number(d.location_type) || 2;
          ['local', 'exit', 'remote'].forEach(function (k) { d[k + '_ip_judge'] = Number(d[k + '_ip_judge']) || 1; });
          if (d.id) {
            var i = NET_NETWORKS.findIndex(function (n) { return n.id === d.id; });
            if (i > -1) NET_NETWORKS[i] = d;
          } else {
            d.id = 'nw-' + Date.now();
            NET_NETWORKS.push(d);
          }
        },
        after: function () { paint(host); }
      });
    }

    function paint(host) {
      host.onclick = null;
      var list = rows();
      host.innerHTML = '<div class="md-layout ag-layout">' + treeHtml()
        + '<div class="md-right ag-right">'
        + LP.searchHtml(PARAMS.map(function (p) { return { k: p[0], ph: p[1] }; }), S)
        + '<div class="search-table-divider"></div>'
        + '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
        + '<button class="el-button el-button--primary" data-ag-add>新增</button>'
        + '</div></div>'
        + '<div class="ag-list">'
        + (list.length ? list.map(cardHtml).join('') : '<div class="sag-empty">暂无数据</div>')
        + '</div></div></div>';

      var q = host.querySelector('[data-lp-query]');
      if (q) q.onclick = function () {
        var next = {};
        host.querySelectorAll('.sag-search input[data-f]').forEach(function (i) {
          next[i.getAttribute('data-f')] = i.value.trim();
        });
        S.F = next; paint(host);
        UI.toast('已按当前条件查询', 'success');
      };
      var rs = host.querySelector('[data-lp-reset]');
      if (rs) rs.onclick = function () { S.F = {}; paint(host); };

      host.querySelectorAll('[data-ag-node]').forEach(function (n) {
        n.onclick = function () { S.node = n.getAttribute('data-ag-node'); S.groupId = null; paint(host); };
      });
      host.querySelectorAll('[data-ag-group]').forEach(function (n) {
        n.onclick = function () {
          S.groupId = Number(n.getAttribute('data-ag-group'));
          var g = grpOf(S.groupId);
          S.node = g ? (g.network_type === 2 ? '-3' : '-2') : S.node;
          paint(host);
        };
      });

      var add = host.querySelector('[data-ag-add]');
      if (add) add.onclick = function () { edit(null, host); };
      var ag = host.querySelector('[data-ag-addgroup]');
      if (ag) ag.onclick = function () { addGroup(host); };
      var dg = host.querySelector('[data-ag-delgroup]');
      if (dg) dg.onclick = function () {
        if (S.groupId == null) return UI.toast('请选择要删除的节点', 'error');
        var g = grpOf(S.groupId);
        UI.confirm({
          title: '提示', text: '确定要删除吗？', tone: 'warn', onOk: function () {
            for (var i = NET_NETWORKS.length - 1; i >= 0; i--) {
              if (NET_NETWORKS[i].group_id === S.groupId) NET_NETWORKS.splice(i, 1);
            }
            NET_NETGROUPS = NET_NETGROUPS.filter(function (x) { return x.id !== S.groupId; });
            S.groupId = null;
            UI.toast('删除成功', 'success');
            paint(host);
          }
        });
      };
      host.querySelectorAll('[data-ag-edit]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-ag-edit');
          edit(NET_NETWORKS.filter(function (n) { return n.id === id; })[0], host);
        };
      });
      host.querySelectorAll('[data-ag-del]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-ag-del');
          UI.confirm({
            title: '提示', text: '确定要删除吗？', tone: 'warn', onOk: function () {
              var i = NET_NETWORKS.findIndex(function (n) { return n.id === id; });
              if (i > -1) NET_NETWORKS.splice(i, 1);
              UI.toast('删除成功', 'success');
              paint(host);
            }
          });
        };
      });
    }

    window.PAGES[ROUTE] = {
      title: '终端网络',
      render: function (host) { paint(host); }
    };
  })();

  /* ============================== 防火墙 ============================== */
  (function () {
    var ROUTE = '/network/manage/firewall';
    var S = { node: 'cshsqcl', page: 1, size: 10, F: {}, kw: '', open: { cshsqcl: true, dtsqcl: true } };

    /* 文案全部取 network.json firewall.* / common.* */
    var T = {
      title: '防火墙', searchPh: '请输入集群/设备名称',
      initTip: '提示：当前列表为控制器缺省开启的防火墙策略，一旦设定，控制器启动时自动加载',
      dynTip: '提示：当前列表为每台控制器或网关节点通过终端即时认证、授权开启的防火墙策略，终端设备断开时将自动清除',
      initRoot: '初始化授权策略', dynRoot: '动态授权策略',
      allow: '允许', deny: '拒绝', all: '不限'
    };
    var PROTO = { 0: '不限', 1: 'TCP', 2: 'UDP' };
    var ROOTS = [{ id: 'cshsqcl', label: T.initRoot, type: 'init' }, { id: 'dtsqcl', label: T.dynRoot, type: 'dynamic' }];

    function grp() { return NET_FW_GROUPS.filter(function (g) { return g.id === S.node; })[0] || null; }
    function isInit() {
      var g = grp();
      if (g) return g.kind.indexOf('init') === 0;
      return S.node === 'cshsqcl';
    }
    function baseList() { return isInit() ? NET_FW_INIT : NET_FW_DYN; }
    function rows() {
      var g = grp();
      var list = baseList();
      /* 树头搜索只过滤左树节点，不参与表格过滤（研发 handleLoadTreeData 只重拉树） */
      if (g) list = list.filter(function (r) { return r.grp === g.id; });
      return list;
    }

    /* ---------------------------- 左树 ---------------------------- */
    function treeHtml() {
      var h = '<div class="sag-tree-panel fw-tree"><div class="sag-tree-head"><span class="title">' + T.title + '</span></div>'
        + '<div class="fw-tree-search"><span class="el-input el-input--prefix"><span class="el-input__wrapper">'
        + '<span class="el-input__prefix">' + sagIcon('search', 14) + '</span>'
        + '<input class="el-input__inner" data-fw-kw placeholder="' + T.searchPh + '" value="' + esc(S.kw) + '">'
        + '</span></span></div><div class="sag-tree-body">';
      ROOTS.forEach(function (r) {
        var childs = NET_FW_GROUPS.filter(function (g) { return g.kind.indexOf(r.type) === 0 && (!S.kw || g.name.indexOf(S.kw) > -1); });
        var on = S.node === r.id;
        h += '<div class="sag-tree-node' + (on ? ' is-current' : '') + '" data-fw-node="' + r.id + '">'
          + '<span class="sag-tree-caret" data-fw-caret="' + r.id + '">'
          + sagIcon('arrow_down', 12, S.open[r.id] ? '' : 'ico-flip') + '</span>'
          + '<span class="node-label">' + esc(r.label) + '</span></div>';
        if (S.open[r.id]) {
          childs.forEach(function (g) {
            h += '<div class="sag-tree-node is-child' + (S.node === g.id ? ' is-current' : '') + '" data-fw-node="' + esc(g.id) + '">'
              + '<span class="sag-tree-caret is-empty"></span><span class="node-label">' + esc(g.name) + '</span></div>';
          });
        }
      });
      return h + '</div></div>';
    }

    /* ---------------------------- 表格列 ---------------------------- */
    function actionCell(r) {
      return LP.tag(r.action === 1 ? T.allow : T.deny, r.action === 1 ? 'success' : 'danger');
    }
    var COLS_INIT = [
      { t: '授权策略', w: 80, render: actionCell, raw: function (r) { return r.action === 1 ? T.allow : T.deny; } },
      { t: '优先级', w: 80, render: function (r) { return r.priority; }, raw: function (r) { return r.priority; } },
      { t: '协议类型', w: 80, render: function (r) { return esc(PROTO[r.protocol_type]); } },
      { t: '目标端口', w: 80, render: function (r) { return r.ports || '—'; }, raw: function (r) { return r.ports || '—'; } },
      { t: '授权对象', w: 120, render: function (r) { return LP.mono(r.auth_object); }, raw: function (r) { return r.auth_object; } },
      { t: '描述', w: 180, render: function (r) { return LP.ell(r.detail); }, raw: function (r) { return r.detail; } },
      { t: '状态', w: 80, render: function (r) { return LP.st(r.status === 1 ? '启用' : '禁用', r.status === 1 ? 'success' : 'danger'); }, raw: function (r) { return r.status === 1 ? '启用' : '禁用'; } }
    ];
    var COLS_DYN = [
      { t: '授权策略', w: 80, render: actionCell, raw: function (r) { return r.action === 1 ? T.allow : T.deny; } },
      { t: '优先级', w: 80, render: function (r) { return r.priority; }, raw: function (r) { return r.priority; } },
      { t: '协议类型', w: 80, render: function (r) { return esc(PROTO[r.protocol_type]); } },
      { t: '目标端口', w: 80, render: function (r) { return r.dst_port || '—'; }, raw: function (r) { return r.dst_port || '—'; } },
      { t: '授权对象', w: 120, render: function (r) { return LP.mono(r.src_ip); }, raw: function (r) { return r.src_ip; } },
      { t: '终端标识', w: 120, render: function (r) { return LP.mono(r.agent_id); }, raw: function (r) { return r.agent_id; } },
      { t: '终端IP', w: 120, render: function (r) { return LP.mono(r.agent_ip); }, raw: function (r) { return r.agent_ip; } },
      { t: '授权原因', w: 180, render: function (r) { return LP.ell(r.reason); }, raw: function (r) { return r.reason; } },
      { t: '授权时间', w: 120, render: function (r) { return esc(r.date); } }
    ];
    function cols() { return isInit() ? COLS_INIT : COLS_DYN; }

    /* ---------------------------- 搜索项（两套，研发按 isInit 切换） ---------------------------- */
    function searchFields() {
      if (isInit()) {
        return [
          { k: 'action', type: 'select', ph: '策略', opts: [T.allow, T.deny] },
          { k: 'proto', type: 'select', ph: '协议', opts: ['TCP', 'UDP'] },
          { k: 'status', type: 'select', ph: '状态', opts: ['启用', '禁用'] },
          { k: 'obj', ph: '授权对象' },
          { k: 'ports', ph: '目标端口' },
          { k: 'desc', ph: '描述' }
        ];
      }
      return [
        { k: 'action', type: 'select', ph: '策略', opts: [T.allow, T.deny] },
        { k: 'proto', type: 'select', ph: '协议', opts: ['TCP', 'UDP'] },
        { k: 'dst_port', ph: '目标端口' },
        { k: 'src_ip', ph: '授权对象' },
        { k: 'agent_id', ph: '终端标识' },
        { k: 'reason', ph: '授权原因' }
      ];
    }
    function match(r, F) {
      var act = r.action === 1 ? T.allow : T.deny;
      if (F.action && act !== F.action) return false;
      if (F.proto && PROTO[r.protocol_type] !== F.proto) return false;
      if (isInit()) {
        if (F.status && (r.status === 1 ? '启用' : '禁用') !== F.status) return false;
        if (F.obj && r.auth_object.indexOf(F.obj) < 0) return false;
        if (F.ports && (r.ports || '').indexOf(F.ports) < 0) return false;
        if (F.desc && (r.detail || '').indexOf(F.desc) < 0) return false;
      } else {
        if (F.dst_port && (r.dst_port || '').indexOf(F.dst_port) < 0) return false;
        if (F.src_ip && (r.src_ip || '').indexOf(F.src_ip) < 0) return false;
        if (F.agent_id && (r.agent_id || '').indexOf(F.agent_id) < 0) return false;
        if (F.reason && (r.reason || '').indexOf(F.reason) < 0) return false;
      }
      return true;
    }

    /* ---------------------------- 编辑抽屉（FirewallEdit.vue，size=550，两卡） ---------------------------- */
    function fwForm(row, host) {
      var initMode = isInit();
      var g = grp();
      var clusters = NET_FW_GROUPS.filter(function (x) { return x.kind.indexOf('init') === 0; });
      /* 表格行存的是 grp（所属分组），抽屉里叫 target_id，编辑态要带上，否则「目标集群」是空的 */
      var edit = row ? JSON.parse(JSON.stringify(row)) : null;
      if (edit) edit.target_id = edit.target_id || edit.grp || '';
      LP.formDrawer({
        title: row ? '编辑授权策略' : '新增授权策略', width: 550,
        row: edit,
        /* 协议类型改成「不限」时目标端口要立即变禁用（:disabled="protocol_type === 0"），需重绘 */
        repaintOn: ['protocol_type'],
        blank: {
          action: 1, priority: '', target_id: g ? g.id : '', target_type: g ? (g.kind === 'init_console' ? 1 : 2) : '',
          protocol_type: 0, ports: '', auth_object: '', description: '', status: 1
        },
        footerLeft: '<label class="wz-check"><input type="checkbox" data-df="status" value="1"'
          + ((row ? row.status !== 0 : true) ? ' checked' : '') + '><i></i>立即启用</label>',
        fields: function (d, frow, input, select, checks, ta) {
          if (!d.description && d.detail) d.description = d.detail;
          return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
            + frow('授权策略', select('action', [{ v: 1, t: T.allow }, { v: 0, t: T.deny }], '请选择授权策略'), { required: true })
            + frow('优先级', input('priority', '请输入优先级(1-9999)', 'maxlength="4"'), { required: true })
            + frow('目标集群', select('target_id', clusters.map(function (c) { return { v: c.id, t: c.name }; }), '请选择目标集群'), { required: true })
            + '</div></div><div class="drawer-card"><div class="drawer-card-title">授权信息</div><div class="drawer-card-body">'
            + frow('协议类型', select('protocol_type', [{ v: 0, t: T.all }, { v: 1, t: 'TCP' }, { v: 2, t: 'UDP' }], '请选择协议类型'), { required: true })
            + frow('目标端口', input('ports', '请输入端口，多个以英文逗号分隔',
              Number(d.protocol_type) === 0 ? 'disabled' : ''))
            + frow('授权对象', input('auth_object', '请输入CIDR，如0.0.0.0或0.0.0.0/0'), { required: true })
            + frow('策略描述', ta('description', '请输入策略描述', 3, row ? 'disabled' : 'maxlength="200"'),
              { required: !row })
            + '</div></div>';
        },
        validate: function (d) {
          if (!d.action && d.action !== 0) return '请选择授权策略';
          if (String(d.priority) === '') return '请输入优先级';
          if (isNaN(d.priority) || Number(d.priority) > 9999 || Number(d.priority) <= 0) return '优先级取值范围1-9999';
          if (!d.target_id) return '请选择目标集群';
          if (String(d.protocol_type) === '') return '请选择协议类型';
          if (d.ports) {
            var bad = String(d.ports).split(',').some(function (p) {
              return p === '' || isNaN(p) || Number(p) < 1 || Number(p) > 65535;
            });
            if (bad) return '端口号取值范围1-65535';
          }
          if (!d.auth_object) return '请输入CIDR，如0.0.0.0或0.0.0.0/0';
          if (!row && !d.description) return '请输入策略描述';
          return '';
        },
        save: function (d) {
          d.action = Number(d.action);
          d.priority = Number(d.priority);
          d.protocol_type = Number(d.protocol_type);
          d.target_type = d.target_type || (grp() && grp().kind === 'init_console' ? 1 : 2);
          d.grp = String(d.target_id || (g ? g.id : ''));
          d.detail = d.description;
          d.status = Number(d.status) === 0 ? 0 : 1;
          var list = NET_FW_INIT;
          if (!initMode) return;
          if (d.id) {
            var i = list.findIndex(function (x) { return x.id === d.id; });
            if (i > -1) list[i] = d;
          } else {
            d.id = 'nfw-' + Date.now();
            list.push(d);
          }
        },
        after: function () { window.PAGES[ROUTE].render(host); }
      });
    }

    window.PAGES[ROUTE] = {
      title: '防火墙',
      render: function (host) {
        /* 自定义左树：LP 的 cfg.tree 只支持 {title,head,nodes} 模型，
           而研发这棵树在树头下还有一条搜索框（#top 插槽），所以树自己画、右区单独交给 LP。 */
        host.innerHTML = '<div class="md-layout fw-layout">' + treeHtml() + '<div class="md-right fw-right" id="nfMain"></div></div>';
        var main = host.querySelector('#nfMain');
        LP.listPage(main, {
          S: S, cols: cols, search: searchFields(),
          rows: rows, match: match,
          addText: isInit() ? '新增' : '',
          /* 研发 Network/Manage/Firewall/index.vue 未传 column-setting → 无列设置齿轮 */
          colset: false,
          /* 删除确认用研发 network.firewall.delete_confirm（行删与批量删同一句） */
          delText: '确定要删除已选 “授权策略” 记录吗？',
          noOps: function () { return !isInit(); },
          opsW: 110,
          rowOps: '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
            + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
          edit: function (row, sub) { fwForm(row, host); },
          remove: function (ids) {
            var list = NET_FW_INIT;
            for (var i = list.length - 1; i >= 0; i--) if (ids.indexOf(list[i].id) > -1) list.splice(i, 1);
          }
        });

        /* 研发在 sag-search 与内容之间有一条 <el-divider class="!my-12px" />，原型补上 */
        var sArea = main.querySelector('.sag-search');
        if (sArea) sArea.insertAdjacentHTML('afterend', '<div class="el-divider fw-divider"></div>');

        /* 绿色提示条：研发放在右区 absolute right-0 top-90px（动态列表再加 mt-40px 让开） */
        main.insertAdjacentHTML('beforeend',
          '<div class="fw-tip">' + esc(isInit() ? T.initTip : T.dynTip) + '</div>');
        if (!isInit()) main.classList.add('is-dyn');

        /* 树交互 */
        host.querySelectorAll('[data-fw-node]').forEach(function (n) {
          n.onclick = function (e) {
            if (e.target.closest('[data-fw-caret]')) return;
            S.node = n.getAttribute('data-fw-node');
            S.page = 1;
            S.F = {};
            window.PAGES[ROUTE].render(host);
          };
        });
        host.querySelectorAll('[data-fw-caret]').forEach(function (n) {
          n.onclick = function (e) {
            e.stopPropagation();
            var id = n.getAttribute('data-fw-caret');
            S.open[id] = !S.open[id];
            window.PAGES[ROUTE].render(host);
          };
        });
        var kw = host.querySelector('[data-fw-kw]');
        if (kw) {
          kw.onkeydown = function (e) {
            if (e.key === 'Enter') { S.kw = kw.value.trim(); window.PAGES[ROUTE].render(host); }
          };
        }
      }
    };
  })();

  /* ============================== SDP代理 ============================== */
  (function () {
    var ROUTE = '/network/manage/sdp_proxy';
    var S = { tab: 'setting', page: 1, size: 10 };

    function settingTab(body, host) {
      var d = NET_PROXY;
      body.innerHTML = '<div class="lp-cfg">'
        + card('代理参数', '<div class="el-form-item"><label class="el-form-item__label">代理ID</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" data-px="id" value="' + esc(d.id) + '">'
          + '<div class="el-form-item__tip"><span style="color:var(--sag-helper-color)">此代理ID将用于目标SDP服务配置代理授权的身份标识，同时作为可信终端标识前缀（如ID为ZTA，目标SDP服务查看本级终端均为 ZTA_ 开头的标识）</span></div></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">代理服务</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" data-px="service" value="' + esc(d.service) + '">'
          + '<div class="el-form-item__tip"><span style="color:var(--sag-helper-color)">此名称将运用于终端应用中心展示的此服务授权应用的组名，用于区分本级和代理服务应用列表</span></div></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">描述</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" data-px="desc" value="' + esc(d.desc) + '"></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">服务集成地址</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" data-px="integration" value="' + esc(d.integration) + '"></div></div>'
          + '<div class="lp-cfg-foot"><button class="el-button el-button--primary" data-px-save>保存</button></div>')
        + card('目标SDP服务', d.targets.map(function (t, i) {
          return '<div class="lp-proxy-row"><div class="lp-proxy-h"><b>服务配置 ' + (i + 1) + '</b>'
            + '<button class="el-button el-button--small" data-px-del="' + t.id + '">删除</button></div>'
            + '<div class="lp-kv"><div class="lp-kv-item"><span class="k">目标SDP服务</span><span class="v">' + esc(t.sdp) + '</span></div>'
            + '<div class="lp-kv-item"><span class="k">服务名称</span><span class="v">' + esc(t.name) + '</span></div>'
            + '<div class="lp-kv-item"><span class="k">服务集成地址</span><span class="v mono">' + esc(t.addr) + '</span></div></div></div>';
        }).join(''), '')
        + '</div>';
      body.querySelectorAll('[data-px]').forEach(function (el) {
        el.oninput = el.onchange = function () { d[el.getAttribute('data-px')] = el.value; };
      });
      body.querySelector('[data-px-save]').onclick = function () {
        if (!/^[\w-]+$/.test(d.id)) return UI.toast('请输入代理ID', 'error');
        if (!d.service) return UI.toast('请输入代理服务名称', 'error');
        if (!/^https?:\/\/.+/.test(d.integration)) return UI.toast('请输入有效的 URL 地址 (例如: https://1.1.1.1:8080)', 'error');
        UI.toast('保存成功', 'success');
      };
      body.querySelectorAll('[data-px-del]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-px-del');
          UI.confirm({
            title: '删除确认', text: '此操作将永久删除该数据, 是否继续?', okText: '删除', tone: 'danger',
            onOk: function () {
              NET_PROXY.targets = NET_PROXY.targets.filter(function (t) { return t.id !== id; });
              window.PAGES[ROUTE].render(host);
            }
          });
        };
      });
    }

    function authTab(body, host) {
      LP.listPage(body, {
        S: S,
        search: [
          { k: 'grp', type: 'select', ph: '终端分组', opts: TERM_GROUPS.map(function (g) { return g.name; }) },
          { k: 'pid', ph: '代理ID' },
          { k: 'st', type: 'select', ph: '授权状态', opts: ['启用', '禁用'] }
        ],
        cols: [
          { t: '代理ID', w: 130, render: function (r) { return LP.mono(r.pid); }, raw: function (r) { return r.pid; } },
          { t: '代理服务', w: 160, render: function (r) { return esc(r.psvc); } },
          { t: '终端分组', w: 130, render: function (r) { return esc(r.grp); } },
          { t: '集成接口地址', w: 300, render: function (r) { return LP.ell(r.integration); }, raw: function (r) { return r.integration; } },
          { t: '授权连接地址', w: 300, render: function (r) { return LP.ell(r.conn); }, raw: function (r) { return r.conn; } },
          { t: '授权范围', w: 130, render: function (r) { return LP.tag(r.range, 'info'); }, raw: function (r) { return r.range; } },
          { t: '授权SDP服务', w: 220, render: function (r) { return esc(r.sdps.length ? r.sdps.join('、') : '全部'); }, raw: function (r) { return r.sdps.length ? r.sdps.join('、') : '全部'; } },
          { t: '授权状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } }
        ],
        rows: function () { return NET_PROXY_AUTH; },
        match: function (r, F) {
          if (F.grp && r.grp !== F.grp) return false;
          if (F.pid && r.pid.indexOf(F.pid) < 0) return false;
          if (F.st && r.st !== F.st) return false;
          return true;
        },
        addText: '新增代理授权',
        rowOps: '<button class="el-button is-text" data-lp-op="toggle">启用/禁用</button>'
          + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
          + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>',
        edit: function (row, sub) {
          LP.formDrawer({
            title: row ? '编辑授权策略' : '新增代理授权', cardTitle: '授权信息', width: 700,
            row: row, blank: { pid: '', psvc: '', grp: '', integration: '', conn: '', range: '全部SDP服务', sdps: [], st: '启用' },
            fields: function (d, frow, input, select, checks, ta, sw) {
              return frow('代理ID', input('pid', '请输入代理ID'), { required: true })
                + frow('代理服务', input('psvc', '请输入代理服务名称'), { required: true })
                + frow('终端分组', select('grp', TERM_GROUPS.map(function (g) { return g.name; }), '请选择终端分组'), { required: true })
                + frow('集成接口地址', input('integration', '请输入集成接口地址'), { required: true })
                + frow('授权连接地址', input('conn', '请输入授权连接地址'), { required: true })
                + frow('授权范围', select('range', ['全部SDP服务', '指定SDP服务'], '请选择授权范围'), { required: true })
                + (d.range === '指定SDP服务'
                  ? frow('SDP服务', checks('sdps', NET_SDPS.map(function (s) { return s.name; })), { required: true })
                  : '')
                + frow('授权状态', sw('st_on', '启用'));
            },
            validate: function (d) {
              if (!d.pid) return '请输入代理ID';
              if (!d.psvc) return '请输入代理服务名称';
              if (!d.grp) return '请选择终端分组';
              if (!/^https?:\/\/.+/.test(d.integration)) return '请输入正确的域名或IP地址格式（支持 http/https 及端口）';
              if (!d.conn) return '请输入授权连接地址';
              if (d.range === '指定SDP服务' && (!d.sdps || !d.sdps.length)) return '请选择至少一个SDP服务';
              return '';
            },
            save: function (d) {
              if (d.id) {
                var i = NET_PROXY_AUTH.findIndex(function (x) { return x.id === d.id; });
                if (i > -1) NET_PROXY_AUTH[i] = d;
              } else { d.id = 'npa-' + Date.now(); NET_PROXY_AUTH.unshift(d); }
            },
            after: function () { window.PAGES[ROUTE].render(host); }
          });
        },
        remove: function (ids) {
          for (var i = NET_PROXY_AUTH.length - 1; i >= 0; i--) {
            if (ids.indexOf(NET_PROXY_AUTH[i].id) > -1) NET_PROXY_AUTH.splice(i, 1);
          }
        }
      });
      body.onclick = (function (prev) {
        return function (e) {
          var v = e.target.closest('[data-lp-op="toggle"]');
          if (v) {
            var r = LP.row(v);
            r.st = r.st === '启用' ? '禁用' : '启用';
            UI.toast('状态更新成功', 'success');
            window.PAGES[ROUTE].render(host);
            return;
          }
          if (prev) prev(e);
        };
      })(body.onclick);
    }

    window.PAGES[ROUTE] = {
      title: 'SDP代理',
      render: function (host) {
        host.innerHTML = '<div class="st-single">'
          + '<div class="el-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
          + '<div class="el-tabs__item' + (S.tab === 'setting' ? ' is-active' : '') + '" data-px-tab="setting">代理设置</div>'
          + '<div class="el-tabs__item' + (S.tab === 'auth' ? ' is-active' : '') + '" data-px-tab="auth">代理授权</div>'
          + '</div></div></div><div id="npBody"></div></div>';
        var body = host.querySelector('#npBody');
        if (S.tab === 'setting') settingTab(body, host); else authTab(body, host);
        host.querySelectorAll('[data-px-tab]').forEach(function (t) {
          t.onclick = function () { S.tab = t.getAttribute('data-px-tab'); window.PAGES[ROUTE].render(host); };
        });
      }
    };
  })();
})();
