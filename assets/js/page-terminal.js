/* ==========================================================================
   终端模块（1.8.4.0 复刻）
   路由与事实源：
     /terminal/user/index            Terminal/User/index.vue + UserDetail.vue
     /terminal/online-device/index   Terminal/OnlineDevice/index.vue + DeviceInfo.vue
     /terminal/manage/device         Terminal/Manage/Device/index.vue + AgentEdit.vue / RecycleSet.vue
     /terminal/manage/group          Terminal/Manage/Group/index.vue + GroupEdit.vue
     /terminal/manage/register       Terminal/Manage/Register/index.vue + RegisterSetting.vue
     /terminal/security/auth         Terminal/Security/Auth/index.vue + SecurityAuthEdit.vue
     /terminal/security/rate_limit   Terminal/Security/RateLimit/index.vue + RateLimitEdit.vue
     /terminal/security/check        Terminal/Security/Check/index.vue + BasicProtect.vue / ApplicationProtect.vue
     /terminal/security/app_check    Terminal/Security/AppCheck/index.vue + AppCheckEdit.vue
     /terminal/security/agent_spa    Terminal/Security/AgentSpa/index.vue
     /terminal/client/version        Terminal/Client/Version/index.vue + ClientVersion / DownLoad / Upgrade
   文案：public/locales/zh-CN/terminal.json
   ========================================================================== */
(function () {
  var esc = LP.esc;

  /* ============================ 在线用户 ============================ */
  (function () {
    var ROUTE = '/terminal/user/index';
    /* 列口径：views/Terminal/User/index.vue tableThead（8 列）
       接入位置用 #insert_location 插槽：上行 network_name，下行绿色定位图标 + network_address */
    var cols = [
      { t: '用户ID', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '终端状态', w: 100, align: 'center', tip: '用户的终端接入方式；未知代表无端接入，可信代表有端接入', render: function (r) { return LP.tag(r.trust, r.trust === '可信' ? 'success' : 'info'); }, raw: function (r) { return r.trust; } },
      { t: '终端标识', w: 150, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      {
        t: '接入位置', w: 190, render: function (r) {
          var p = String(r.loc || '').split(' · ');
          return '<div class="lp-loc"><div>' + esc(p[0] || '') + '</div>'
            + '<div class="lp-loc-sub">' + sagIcon('location', 14) + '<span>' + esc(p[1] || '') + '</span></div></div>';
        }, raw: function (r) { return r.loc; }
      },
      { t: '用户IP', w: 140, tip: '终端网络出口IP地址', render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '连接时间', w: 156, render: function (r) { return esc(r.ct); } },
      { t: '在线时长', w: 120, render: function (r) { return esc(r.dur); } },
      { t: '应用访问', w: 100, align: 'right', render: function (r) { return r.app + ' 个'; }, raw: function (r) { return r.app; } }
    ];
    window.PAGES[ROUTE] = {
      title: '在线用户',
      render: function (host) {
        LP.listPage(host, {
          /* 默认时间范围：近 3 天（研发 searchData.time = [now-3d, now]） */
          S: { F: { timeStart: '2026-12-10 00:00:00', timeEnd: '2026-12-13 09:00:00' }, page: 1, size: 10 },
          search: [
            { k: 'time', type: 'daterange', ph: ['起始时间', '结束时间'] },
            { k: 'uid', ph: '用户ID' },
            { k: 'agent', ph: '终端标识' },
            { k: 'ip', ph: '用户IP' },
            { k: 'trust', type: 'select', ph: '可信终端', opts: ['未知', '可信'] }
          ],
          cols: cols,
          rows: function () { return TERM_ONLINE_USERS; },
          match: function (r, F) {
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.trust && r.trust !== F.trust) return false;
            if (F.timeStart && r.ct < F.timeStart) return false;
            if (F.timeEnd && r.ct > F.timeEnd) return false;
            return true;
          },
          /* 研发此页是 sag-search + sag-table（column-setting），无导出、无批量操作；
             工具条只保留列设置按钮（column-setting 开着）；:operation-width="160" */
          noSelect: true,
          opsW: 160,
          rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              userDetail(r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };

    /* 用户详情抽屉：views/Terminal/User/UserDetail.vue
       三张 DrawerCard：基本信息（双列 descriptions）/ 行为分析（双图，312px）/ 用户行为（三页签表格） */
    var TIMES = ['今日', '7日', '本周', '本月'];

    function seg(name, cur) {
      return '<div class="hm-radio" data-seg="' + name + '">'
        + TIMES.map(function (t, i) {
          return '<span class="hm-rb' + (i === cur ? ' on' : '') + '" data-seg-v="' + i + '">' + t + '</span>';
        }).join('') + '</div>';
    }

    function userDetail(r) {
      var apps = ['零信任安全策略中心', 'OA办公', 'GitLab', 'E登录管理后台', 'KMS'];
      var visits = [1200, 1020, 840, 660, 420];

      var base = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div>'
        + '<div class="drawer-card-body"><div class="tp-desc">'
        + kv('用户ID', esc(r.uid))
        + kv('状态', '<span class="tp-dot"></span>在线')
        + kv('连接时间', esc(r.ct))
        + kv('终端标识', LP.mono(r.agent) + ' ' + LP.tag(r.trust, r.trust === '可信' ? 'success' : 'info'), true)
        + kv('用户IP', LP.mono(r.ip), true)
        + kv('在线时长', esc(r.dur))
        + '</div></div></div>';

      var analysis = '<div class="drawer-card"><div class="drawer-card-title">行为分析'
        + '<span class="dc-head-r">' + seg('an', 0) + '</span></div>'
        + '<div class="drawer-card-body"><div class="tp-charts">'
        + '<div class="tp-chart"><div class="tp-chart-t">应用访问排名（TOP5）</div>'
        + '<div class="tp-chart-box" data-chart="udBar"></div></div>'
        + '<div class="tp-chart"><div class="tp-chart-t">累计在线时长统计（小时）</div>'
        + '<div class="tp-chart-box" data-chart="udLine"></div></div>'
        + '</div></div></div>';

      var acts = '<div class="drawer-card"><div class="drawer-card-title">用户行为'
        + '<span class="dc-head-r">' + seg('act', 0) + '</span></div>'
        + '<div class="drawer-card-body">'
        + '<div class="el-tabs"><div class="el-tabs__nav">'
        + ['会话记录', '应用访问', '告警事件'].map(function (t, i) {
          return '<div class="el-tabs__item' + (i === 0 ? ' is-active' : '') + '" data-udtab="' + i + '">' + t + '</div>';
        }).join('') + '</div></div>'
        + '<div id="udTable"></div></div></div>';

      UI.drawer({
        titleHtml: '<span class="tp-title">' + sagIcon('user', 20) + '<span>用户 - ' + esc(r.uid) + '</span>'
          + '<span class="el-tag el-tag--success el-tag--dark">在线</span></span>',
        width: 750, bodyClass: 'has-cards', body: base + analysis + acts,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          var segVals = { an: 0, act: 0 }, tab = 0;

          function drawCharts() {
            var b = root.querySelector('[data-chart="udBar"]');
            var l = root.querySelector('[data-chart="udLine"]');
            if (b) {
              var n = Math.max(1, Math.min(5, r.app));
              b.innerHTML = CH.bar({
                w: b.clientWidth || 300, h: b.clientHeight || 260,
                labels: apps.slice(0, n), data: visits.slice(0, n),
                color: '#0CA2F2', rotate: 38
              });
            }
            if (l) {
              l.innerHTML = CH.line({
                w: l.clientWidth || 300, h: l.clientHeight || 260,
                labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
                series: [{ data: [0, 0, 1.2, 3.6, 5.1, 6.4, 8.4], area: false }],
                minInterval: 1
              });
            }
          }

          function drawTable() {
            var cols = [
              [{ t: '连接时间', f: function () { return r.ct; } }, { t: '下线时间', f: function () { return '—'; } },
              { t: '在线时长', f: function () { return r.dur; } }, { t: '用户IP', f: function () { return LP.mono(r.ip); }, raw: true },
              { t: '应用访问', f: function () { return r.app + ' 个'; } }],
              [{ t: '鉴权时间', f: function () { return r.ct; } }, { t: '应用系统', f: function (i) { return apps[i % apps.length]; } },
              { t: '接入位置', f: function () { return (r.loc || '').split(' · ')[1] || ''; } },
              { t: '连接网关', f: function () { return 'GW-SZ-01'; } },
              { t: '鉴权结果', f: function () { return LP.tag('成功', 'success'); }, raw: true },
              { t: '数据传输', f: function (i) { return LP.tag(i % 2 ? '隧道传输' : '透明代理', 'info'); }, raw: true }],
              [{ t: '', w: 30, f: function (i) { return i + 1; } }, { t: '发生时间', f: function () { return r.ct; } },
              { t: '事件分类', f: function () { return '登录异常'; } }, { t: '事件描述', f: function () { return '同一账号短时间内多地登录'; } }]
            ][tab];

            var rowsN = tab === 0 ? 1 : tab === 1 ? Math.max(1, r.app) : 2;
            var h = '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + cols.map(function (c) { return '<th class="el-table__cell">' + esc(c.t) + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            for (var i = 0; i < rowsN; i++) {
              h += '<tr>' + cols.map(function (c) {
                var v = c.f(i);
                return '<td class="el-table__cell">' + (c.raw ? v : esc(String(v))) + '</td>';
              }).join('') + '</tr>';
            }
            /* 研发此表是 sag-table height="auto" + show-pagination：分页恒显，口径同 sag-table */
            h += '</tbody></table></div>' + LP.pager(rowsN, 1, 10);
            var box = root.querySelector('#udTable');
            if (box) box.innerHTML = h;
          }

          root.querySelectorAll('[data-seg]').forEach(function (g) {
            g.onclick = function (e) {
              var o = e.target.closest('[data-seg-v]');
              if (!o) return;
              var name = g.getAttribute('data-seg');
              segVals[name] = +o.getAttribute('data-seg-v');
              g.querySelectorAll('[data-seg-v]').forEach(function (x) { x.classList.remove('on'); });
              o.classList.add('on');
              drawCharts();
            };
          });

          root.querySelectorAll('[data-udtab]').forEach(function (tb) {
            tb.onclick = function () {
              tab = +tb.getAttribute('data-udtab');
              root.querySelectorAll('[data-udtab]').forEach(function (x) { x.classList.remove('is-active'); });
              tb.classList.add('is-active');
              drawTable();
            };
          });

          drawCharts();
          drawTable();
        }
      });
    }

    /* 双列 descriptions 的一格 */
    function kv(k, v, raw) {
      return '<div class="tp-desc-item"><span class="k">' + esc(k) + '</span><span class="v">'
        + (raw ? v : v) + '</span></div>';
    }
  })();

  /* ============================ 在线设备 ============================ */
  (function () {
    var ROUTE = '/terminal/online-device/index';
    var cols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '设备指纹', w: 170, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '主机名', w: 150, render: function (r) { return esc(r.host); } },
      { t: '操作系统', w: 140, render: function (r) { return esc(r.os); } },
      { t: '使用人', w: 100, render: function (r) { return esc(r.user); } },
      { t: '用户ID', w: 120, render: function (r) { return esc(r.uid); } },
      /* 接入位置：#insert_location 插槽 —— 上行 network_name，下行绿色定位图标 + network_address */
      {
        t: '接入位置', w: 190, render: function (r) {
          var p = String(r.loc || '').split(' · ');
          return '<div class="lp-loc"><div>' + esc(p[0] || '') + '</div>'
            + '<div class="lp-loc-sub">' + sagIcon('location', 14) + '<span>' + esc(p[1] || '') + '</span></div></div>';
        }, raw: function (r) { return r.loc; }
      },
      { t: '控制器', w: 150, render: function (r) { return esc(r.ctrl); } },
      { t: '终端IP', w: 130, tip: '终端网卡IP地址；一般是局域网IP地址', render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '用户IP', w: 130, tip: '终端网络出口IP地址；一般是互联网IP地址', render: function (r) { return LP.mono(r.sip); }, raw: function (r) { return r.sip; } },
      { t: '终端出口IP', w: 130, render: function (r) { return LP.mono(r.eip); }, raw: function (r) { return r.eip; } },
      { t: '虚拟IP', w: 130, render: function (r) { return LP.mono(r.vip); }, raw: function (r) { return r.vip; } },
      { t: '连接时间', w: 156, render: function (r) { return esc(r.ct); } },
      { t: '在线时长', w: 120, render: function (r) { return esc(r.dur); } },
      { t: '单包鉴权', w: 96, align: 'right', tip: '终端本次在线成功访问应用的次数', render: function (r) { return LP.num(r.spa); }, raw: function (r) { return r.spa; } }
    ];
    window.PAGES[ROUTE] = {
      title: '在线设备',
      render: function (host) {
        /* 研发 searchData 初值：time = [now-3d, now]，其余为空 */
        var DEF_RANGE = { timeStart: '2026-12-10 00:00:00', timeEnd: '2026-12-13 09:00:00' };
        LP.listPage(host, {
          S: { F: { timeStart: DEF_RANGE.timeStart, timeEnd: DEF_RANGE.timeEnd }, page: 1, size: 10 },
          resetData: function () { return { timeStart: DEF_RANGE.timeStart, timeEnd: DEF_RANGE.timeEnd }; },
          /* 研发 searchOptions 顺序：连接时间 / 终端分组 / 控制器名称 / 终端标识 / 主机名 /
             用户姓名 / 用户ID / 设备指纹 / 操作系统 / 终端IP / 用户IP / 虚拟IP / 终端出口IP */
          search: [
            { k: 'time', type: 'daterange', ph: ['起始时间', '结束时间'] },
            { k: 'grp', type: 'select', ph: '终端分组', opts: TERM_GROUPS.map(function (g) { return g.name; }) },
            { k: 'ctrl', ph: '控制器名称' },
            { k: 'agent', ph: '终端标识' },
            { k: 'host', ph: '主机名' },
            { k: 'user', ph: '用户姓名' },
            { k: 'uid', ph: '用户ID' },
            { k: 'fp', ph: '设备指纹' },
            { k: 'os', ph: '操作系统' },
            { k: 'ip', ph: '终端IP' },
            { k: 'sip', ph: '用户IP' },
            { k: 'vip', ph: '虚拟IP' },
            { k: 'eip', ph: '终端出口IP' }
          ],
          /* handleSearchTable：time 不足两个值 → feedback.error(terminal.online_device.connect_time_required) */
          beforeQuery: function (next) {
            if (!next.timeStart || !next.timeEnd) { UI.toast('连接时间不能为空', 'error'); return false; }
            return true;
          },
          cols: cols,
          rows: function () { return TERM_ONLINE_DEVICES; },
          match: function (r, F) {
            if (F.timeStart && r.ct < F.timeStart) return false;
            if (F.timeEnd && r.ct > F.timeEnd) return false;
            var keys = ['ctrl', 'agent', 'host', 'user', 'uid', 'fp', 'os', 'ip', 'sip', 'vip', 'eip'];
            for (var i = 0; i < keys.length; i++) {
              var k = keys[i];
              if (F[k] && String(r[k] || '').indexOf(F[k]) < 0) return false;
            }
            if (F.grp && r.grp !== F.grp) return false;
            return true;
          },
          noSelect: true,
          /* 研发 :operation-width="100"；列宽内最多放 1 个按钮，其余进「···」
             （TableRowActions getVisibleOperationCount，gap 8 + 更多按钮占位） */
          opsW: 100, opsMax: 1,
          /* 研发 opreationBtns：详情 / 下载 / 强制下线 */
          rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
            + '<button class="el-button is-text" data-lp-op="download">下载</button>'
            + '<button class="el-button is-text is-danger-text" data-lp-op="offline">强制下线</button>'
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op]');
            if (v) {
              var r = LP.row(v);
              var kind = v.getAttribute('data-lp-op');
              if (kind === 'view') { onlineDeviceDetail(r); return; }
              if (kind === 'download') {
                UI.toast('正在下载中...', 'info');
                setTimeout(function () { UI.toast('下载成功', 'success'); }, 600);
                return;
              }
              if (kind === 'offline') {
                /* feedback.confirm(t('terminal.online_device.confirm_force_offline'))
                   → 标题 common.tip「提示」，正文本页确认语，warning 图标 */
                UI.confirm({
                  title: '提示', text: '确定要强制下线当前用户吗？', okText: '确定', tone: 'warn',
                  onOk: function () { UI.toast('强制下线成功', 'success'); }
                });
                return;
              }
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

    /* 在线设备详情：views/Terminal/OnlineDevice/DeviceInfo.vue
       三张 DrawerCard：基本信息（双列 8 项）/ 行为分析（柱 + 折线，312px）/ 终端行为（三页签表格）
       与「在线用户」同款骨架，差异：字段口径、三页签第二页是「单包鉴权」、表格列不同。 */
    var OD_TIMES = ['今日', '7日', '本周', '本月'];

    function odKv(k, v, raw) {
      return '<div class="tp-desc-item"><span class="k">' + esc(k) + '</span><span class="v">'
        + (raw ? v : esc(v)) + '</span></div>';
    }

    function odSeg(name, cur) {
      return '<div class="hm-radio" data-odseg="' + name + '">'
        + OD_TIMES.map(function (t, i) {
          return '<span class="hm-rb' + (i === cur ? ' on' : '') + '" data-odseg-v="' + i + '">' + t + '</span>';
        }).join('') + '</div>';
    }

    function onlineDeviceDetail(r) {
      var base = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div>'
        + '<div class="drawer-card-body"><div class="tp-desc">'
        + odKv('终端标识', LP.mono(r.agent), true)
        + odKv('状态', '<span class="tp-dot"></span>在线')
        + odKv('终端分组', esc(r.grp || '总部办公组'))
        + odKv('终端IP', LP.mono(r.ip), true)
        + odKv('所有者', esc(r.uid))
        + odKv('用户IP', LP.mono(r.sip), true)
        + odKv('设备指纹', LP.mono(r.fp), true)
        + odKv('操作系统', esc(r.os))
        + '</div></div></div>';

      var analysis = '<div class="drawer-card"><div class="drawer-card-title">行为分析'
        + '<span class="dc-head-r">' + odSeg('an', 0) + '</span></div>'
        + '<div class="drawer-card-body"><div class="tp-charts">'
        + '<div class="tp-chart"><div class="tp-chart-t">应用单包鉴权次数</div>'
        + '<div class="tp-chart-box" data-chart="odBar"></div></div>'
        + '<div class="tp-chart"><div class="tp-chart-t">累计在线时长统计（小时）</div>'
        + '<div class="tp-chart-box" data-chart="odLine"></div></div>'
        + '</div></div></div>';

      var acts = '<div class="drawer-card"><div class="drawer-card-title">终端行为'
        + '<span class="dc-head-r">' + odSeg('act', 0) + '</span></div>'
        + '<div class="drawer-card-body">'
        + '<div class="el-tabs"><div class="el-tabs__nav">'
        + ['会话记录', '单包鉴权', '告警事件'].map(function (t, i) {
          return '<div class="el-tabs__item' + (i === 0 ? ' is-active' : '') + '" data-odtab="' + i + '">' + t + '</div>';
        }).join('') + '</div></div>'
        + '<div id="odTable"></div></div></div>';

      UI.drawer({
        titleHtml: '<span class="tp-title">' + sagIcon('user', 20) + '<span>终端 - ' + esc(r.agent) + '</span>'
          + '<span class="el-tag el-tag--success el-tag--dark">在线</span></span>',
        width: 750, bodyClass: 'has-cards', body: base + analysis + acts,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          var tab = 0;

          function drawCharts() {
            var b = root.querySelector('[data-chart="odBar"]');
            var l = root.querySelector('[data-chart="odLine"]');
            if (b) {
              var labels = ['OA办公', 'GitLab', 'KMS', '报表平台', 'E登录'];
              var vals = [Math.round(r.spa * 0.4), Math.round(r.spa * 0.27), Math.round(r.spa * 0.18), Math.round(r.spa * 0.1), Math.round(r.spa * 0.05)];
              b.innerHTML = CH.bar({
                w: b.clientWidth || 300, h: b.clientHeight || 260,
                labels: labels, data: vals, color: '#0CA2F2', rotate: 38
              });
            }
            if (l) {
              l.innerHTML = CH.line({
                w: l.clientWidth || 300, h: l.clientHeight || 260,
                labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
                series: [{ data: [0, 0, 0.8, 2.4, 4.2, 5.6, 6.8], area: false }],
                minInterval: 1
              });
            }
          }

          function drawTable() {
            var cols = [
              [{ t: '连接时间', f: function () { return r.ct; } },
              { t: '断开时间', f: function () { return '—'; } },
              { t: '在线时长', f: function () { return r.dur; } },
              { t: '终端IP', f: function () { return LP.mono(r.ip); }, raw: true },
              { t: '单包鉴权数量', f: function () { return r.spa; } }],
              [{ t: '鉴权时间', f: function () { return r.ct; } },
              { t: '应用系统', f: function (i) { return ['OA办公', 'GitLab', 'KMS', '报表平台', 'E登录管理后台'][i % 5]; } },
              { t: '接入位置', f: function () { return (r.loc || '').split(' · ')[1] || ''; } },
              { t: '连接网关', f: function () { return 'GW-SZ-01'; } },
              { t: '鉴权结果', f: function () { return LP.tag('成功', 'success'); }, raw: true },
              { t: '数据传输', f: function (i) { return LP.tag(i % 2 ? '隧道传输' : '透明代理', 'info'); }, raw: true }],
              [{ t: '发生时间', f: function () { return r.ct; } },
              { t: '事件分类', f: function () { return '接入异常'; } },
              { t: '事件描述', f: function (i) { return i ? '同一终端 5 分钟内切换 3 个出口 IP' : '终端未安装指定安全基线补丁'; } }]
            ][tab];

            var rowsN = tab === 0 ? 1 : tab === 1 ? 5 : 2;
            var h = '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + cols.map(function (c) { return '<th class="el-table__cell">' + esc(c.t) + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            for (var i = 0; i < rowsN; i++) {
              h += '<tr>' + cols.map(function (c) {
                var v = c.f(i);
                return '<td class="el-table__cell">' + (c.raw ? v : esc(String(v))) + '</td>';
              }).join('') + '</tr>';
            }
            h += '</tbody></table></div>' + LP.pager(rowsN, 1, 10);
            var box = root.querySelector('#odTable');
            if (box) box.innerHTML = h;
          }

          root.querySelectorAll('[data-odseg]').forEach(function (g) {
            g.onclick = function (e) {
              var o = e.target.closest('[data-odseg-v]');
              if (!o) return;
              g.querySelectorAll('[data-odseg-v]').forEach(function (x) { x.classList.remove('on'); });
              o.classList.add('on');
              drawCharts();
            };
          });

          root.querySelectorAll('[data-odtab]').forEach(function (tb) {
            tb.onclick = function () {
              tab = +tb.getAttribute('data-odtab');
              root.querySelectorAll('[data-odtab]').forEach(function (x) { x.classList.remove('is-active'); });
              tb.classList.add('is-active');
              drawTable();
            };
          });

          drawCharts();
          drawTable();
        }
      });
    }

    /* ============================ 终端设备 ============================
     事实源：views/Terminal/Manage/Device/index.vue + AgentDetail.vue / AgentEdit.vue
             / AgentAddMore.vue / RecycleSet.vue
       两层页签：终端管理 / 回收终端（el-tabs）；终端分组 / 组织机构（el-tabs type=card）
       左树：sag-tree（所有分组）/ OrgTree（所有组织机构），宽 240、带边框
       右侧：sag-search → SearchTableDivider → sag-table（select / column-setting
             / show-pagination / :operation-width 管理 210、回收 190）
       ＊ 研发表格固定 height=450px（内部滚动），原型沿用列表吃满剩余高度的既有口径（见测试报告「待拍板」）
     ================================================================ */
  (function () {
    var ROUTE = '/terminal/manage/device';
    var PLATS = ['pc桌面版', '信创桌面版', '移动端'];
    var STATES = ['正常', '禁用', '未激活'];
    var ONLINE = ['在线', '离线'];
    var REASONS = ['闲置回收', '未激活回收', '手动删除'];
    /* OrgTree：所有组织机构（研发 OrgTree 的根节点 + 组织层级） */
    var ORG_NODES = [
      { k: 'org-all', t: '竹云科技', depth: 0, caret: true },
      { k: 'org-2', t: '总部（深圳）', depth: 1, caret: true },
      { k: 'org-3', t: '研发中心', depth: 2 },
      { k: 'org-4', t: '安全部', depth: 2 },
      { k: 'org-5', t: '北京分公司', depth: 1 },
      { k: 'org-6', t: '上海研发中心', depth: 1 }
    ];

    /* 表头字段顺序照 tableHeader（15 列），最后一列 label 是 online_col「在线」 */
    var baseCols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '主机名', w: 150, render: function (r) { return esc(r.host); } },
      { t: '责任人', w: 100, render: function (r) { return esc(r.owner); } },
      { t: '责任人ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '授信时间', w: 140, render: function (r) { return esc(r.trustAt); } },
      { t: '设备指纹', w: 180, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '终端分组', w: 130, render: function (r) { return esc(r.grp); } },
      { t: '终端平台', w: 110, render: function (r) { return LP.tag(r.plat, 'info'); }, raw: function (r) { return r.plat; } },
      { t: '操作系统', w: 140, render: function (r) { return esc(r.os); } },
      { t: '最近登录', w: 100, render: function (r) { return esc(r.loginUser || r.owner); }, raw: function (r) { return r.loginUser || r.owner; } },
      { t: '最近登录时间', w: 150, render: function (r) { return esc(r.last); } },
      { t: '闲置时长（天）', w: 120, align: 'right', render: function (r) { return r.idle; }, raw: function (r) { return r.idle; } },
      { t: '客户端版本', w: 110, render: function (r) { return LP.mono(r.ver); }, raw: function (r) { return r.ver; } },
      { t: '状态', w: 96, render: function (r) { return LP.autoSt(r.state); }, raw: function (r) { return r.state; } },
      { t: '在线', w: 96, align: 'center', render: function (r) { return LP.tag(r.online, r.online === '在线' ? 'success' : 'info'); }, raw: function (r) { return r.online; } }
    ];
    var recycleCols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '主机名', w: 150, render: function (r) { return esc(r.host); } },
      { t: '设备指纹', w: 180, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '责任人ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '责任人', w: 100, render: function (r) { return esc(r.owner); } },
      { t: '回收原因', w: 130, render: function (r) { return esc(r.recycle); }, raw: function (r) { return r.recycle; } },
      { t: '回收时间', w: 150, render: function (r) { return esc(r.recycleAt); }, raw: function (r) { return r.recycleAt; } }
    ];

    var S = { F: {}, page: 1, size: 10, tab: 'manage', sub: 'agent', node: 'all' };
    var HOST = null, RIGHT = null;

    function isRecycle() { return S.tab === 'recycle'; }
    function cols() { return isRecycle() ? recycleCols : baseCols; }

    function listRows() {
      return TERM_DEVICES.filter(function (d) {
        if (isRecycle()) return !!d.recycle;
        if (d.recycle) return false;
        if (S.sub === 'agent' && S.node && S.node !== 'all') return d.grp === S.node;
        return true;
      });
    }

    var SEARCH_MANAGE = [
      { k: 'state', type: 'select', ph: '终端状态', opts: STATES },
      { k: 'online', type: 'select', ph: '在线状态', opts: ONLINE },
      { k: 'plat', type: 'select', ph: '终端平台', opts: PLATS },
      { k: 'agent', ph: '终端标识' },
      { k: 'owner', ph: '用户名' },
      { k: 'uid', ph: '用户ID' },
      { k: 'host', ph: '主机名' },
      { k: 'fp', ph: '设备指纹' },
      { k: 'os', ph: '操作系统' },
      { k: 'ver', ph: '客户端版本' },
      { k: 'idle', ph: '闲置时长' },
      { k: 'login', type: 'daterange', ph: ['最近登录起始时间', '最近登录结束时间'] }
    ];
    var SEARCH_RECYCLE = [
      { k: 'host', ph: '主机名' },
      { k: 'uid', ph: '用户ID' },
      { k: 'rec', type: 'daterange', ph: ['回收起始时间', '回收结束时间'] },
      { k: 'recycle', type: 'select', ph: '锁定原因', opts: REASONS }
    ];

    var BTN_MANAGE = '<button class="el-button el-button--primary" data-tm="batch">批量新增</button>'
      + '<button class="el-button" data-tm="add">新增</button>'
      + '<button class="el-button" data-tm="group">更改分组</button>'
      + '<button class="el-button" data-tm="del">删除</button>';
    var BTN_RECYCLE = '<button class="el-button el-button--primary" data-tm="set">设置</button>'
      + '<button class="el-button el-button--primary" data-tm="restore">还原</button>'
      + '<button class="el-button" data-tm="rdel">删除</button>';

    function rowOps(r) {
      if (isRecycle()) {
        return '<button class="el-button is-text" data-lp-op="restore">还原</button>'
          + '<button class="el-button is-text is-danger-text" data-lp-op="rdel">彻底删除</button>';
      }
      return '<button class="el-button is-text" data-lp-op="view">详情</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text" data-lp-op="reset">重置授权码</button>'
        + '<button class="el-button is-text" data-lp-op="unbind">解绑</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="del">删除</button>'
        + (r.state === '禁用'
          ? '<button class="el-button is-text" data-lp-op="enable">启用</button>'
          : '<button class="el-button is-text" data-lp-op="disable">禁用</button>');
    }

    /* ---------------------------- 详情（AgentDetail.vue） ----------------------------
       750 宽抽屉，四张卡：基本信息（双列 8 项 + 更多设备参数折叠 + CPU 信息表）/ 证书信息（RSA、SM2）
       / 行为分析（柱 + 折线，312px）/ 终端行为（三页签 + 分页） */
    var TIMES = ['今日', '7日', '本周', '本月'];
    function segAttr(attr, cur) {
      return '<div class="hm-radio" data-' + attr + '="1">'
        + TIMES.map(function (t, i) {
          return '<span class="hm-rb' + (i === cur ? ' on' : '') + '" data-' + attr + '-v="' + i + '">' + t + '</span>';
        }).join('') + '</div>';
    }
    function kv(k, v, raw) {
      return '<div class="tp-desc-item"><span class="k">' + esc(k) + '</span><span class="v">'
        + (raw ? v : esc(v)) + '</span></div>';
    }
    var MORE_INFO = [
      ['用户内存', '16 GB'], ['可用内存', '6.2 GB'], ['已用内存', '9.8 GB'], ['内存使用率', '61%'],
      ['bios运行时间(天)', '12'], ['bios运行时间(时)', '4'], ['bios运行时间(分)', '31'], ['bios运行时间(秒)', '8'],
      ['1s内的CPU使用率', '23%'], ['系统架构', 'x86_64'], ['CPU逻辑核心数', '16'], ['CPU真实核心数', '8'],
      ['网卡mac地址', 'D8:9E:F3:21:C4:0A'], ['系统平台', 'Windows'], ['系统版本', '11 23H2'],
      ['磁盘总空间(MB)', '512000'], ['磁盘可用空间(MB)', '186400'], ['磁盘使用率', '63%']
    ];

    function deviceDetail(r) {
      var base = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div>'
        + '<div class="drawer-card-body"><div class="tp-desc">'
        + kv('终端标识', LP.mono(r.agent), true)
        + kv('状态', '<span class="tp-dot"></span>' + esc(r.online || '在线'))
        + kv('终端分组', r.grp)
        + kv('终端IP', LP.mono(r.ip || '10.20.31.' + (10 + (+r.idle || 0))), true)
        + kv('所有者', r.uid)
        + kv('网络IP', LP.mono(r.sip || '10.20.31.' + (10 + (+r.idle || 0))), true)
        + kv('设备指纹', LP.mono(r.fp), true)
        + kv('操作系统', r.os)
        + '</div>'
        + '<div class="tp-collapse" data-tm-more><span class="el-button is-text">更多设备参数</span></div>'
        + '<div class="tp-collapse-body hide" id="tmMore">'
        + '<div class="tp-desc tp-desc--one">'
        + MORE_INFO.map(function (m) { return kv(m[0], m[1]); }).join('')
        + '</div>'
        + '<div class="tp-sub-t">CPU信息列表</div>'
        + '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
        + '<th class="el-table__cell">名称</th><th class="el-table__cell">数量</th></tr></thead><tbody>'
        + '<tr><td class="el-table__cell">Intel(R) Core(TM) i7-12700</td><td class="el-table__cell">8</td></tr>'
        + '</tbody></table></div></div></div></div>';

      function certBlock(title, exp, status) {
        return '<div class="tp-cert-t">' + sagIcon('cert', 26) + '<span>' + esc(title) + '</span></div>'
          + '<div class="tp-desc tp-cert-desc">'
          + kv('证书有效期', exp)
          + kv('证书状态', '<span class="tp-cert-' + (status === '有效' ? 'ok' : 'bad') + '">' + status + '</span>', true)
          + kv('证书类型', '自签名证书')
          + '</div>';
      }
      var cert = '<div class="drawer-card"><div class="drawer-card-title">证书信息</div>'
        + '<div class="drawer-card-body">'
        + certBlock('国际密码标准证书(RSA)', '2027-06-12', '有效')
        + certBlock('中国商用密码标准(SM2)', '2027-06-12', '有效')
        + '</div></div>';

      var analysis = '<div class="drawer-card"><div class="drawer-card-title">行为分析'
        + '<span class="dc-head-r">' + segAttr('tmseg', 0) + '</span></div>'
        + '<div class="drawer-card-body"><div class="tp-charts">'
        + '<div class="tp-chart"><div class="tp-chart-t">应用访问排名（TOP5）</div>'
        + '<div class="tp-chart-box" data-chart="tmBar"></div></div>'
        + '<div class="tp-chart"><div class="tp-chart-t">累计在线时长统计（小时）</div>'
        + '<div class="tp-chart-box" data-chart="tmLine"></div></div>'
        + '</div></div></div>';

      var acts = '<div class="drawer-card"><div class="drawer-card-title">终端行为'
        + '<span class="dc-head-r">' + segAttr('tmact', 0) + '</span></div>'
        + '<div class="drawer-card-body">'
        + '<div class="el-tabs"><div class="el-tabs__nav">'
        + ['会话记录', '单包鉴权', '告警事件'].map(function (t, i) {
          return '<div class="el-tabs__item' + (i === 0 ? ' is-active' : '') + '" data-tmtab="' + i + '">' + t + '</div>';
        }).join('') + '</div></div>'
        + '<div id="tmTable"></div></div></div>';

      UI.drawer({
        width: 750, bodyClass: 'has-cards',
        titleHtml: '<span class="tp-title">' + sagIcon('user', 20) + '<span>用户 - ' + esc(r.uid) + '</span>'
          + '<span class="el-tag el-tag--' + (r.online === '离线' ? 'danger' : 'success') + ' el-tag--dark">'
          + esc(r.online || '在线') + '</span></span>',
        body: base + cert + analysis + acts,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          var tab = 0;

          var moreBtn = root.querySelector('[data-tm-more]');
          if (moreBtn) moreBtn.onclick = function () {
            var box = root.querySelector('#tmMore');
            var open = box.classList.contains('hide');
            box.classList.toggle('hide', !open);
            moreBtn.querySelector('.el-button').textContent = open ? '隐藏设备参数' : '更多设备参数';
          };

          function drawCharts() {
            var b = root.querySelector('[data-chart="tmBar"]');
            var l = root.querySelector('[data-chart="tmLine"]');
            if (b) {
              b.innerHTML = CH.bar({
                w: b.clientWidth || 300, h: b.clientHeight || 260,
                labels: ['OA办公', 'GitLab', 'KMS', '报表平台', 'E登录'],
                data: [420, 310, 190, 120, 60], color: '#0CA2F2', rotate: 38
              });
            }
            if (l) {
              l.innerHTML = CH.line({
                w: l.clientWidth || 300, h: l.clientHeight || 260,
                labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
                series: [{ data: [0, 0, 1.4, 3.8, 5.2, 6.1, 8.2], area: false }],
                minInterval: 1
              });
            }
          }

          function drawTable() {
            var colsT = [
              [{ t: '登录时间', f: function () { return r.last; } },
              { t: '下线时间', f: function () { return '—'; } },
              { t: '在线时长', f: function () { return r.idle ? '—' : '2 小时 18 分'; } },
              { t: 'IP地址', f: function () { return LP.mono(r.ip || '10.20.31.18'); }, raw: true },
              { t: '单包鉴权数量', f: function () { return 36; } }],
              [{ t: '鉴权时间', f: function () { return r.last; } },
              { t: '应用系统', f: function (i) { return ['OA办公', 'GitLab', 'KMS', '报表平台', 'E登录管理后台'][i % 5]; } },
              { t: '接入位置', f: function () { return (r.loc || '深圳总部 · 10.20.31.1').split(' · ')[1] || ''; } },
              { t: '连接网关', f: function () { return 'GW-SZ-01'; } },
              { t: '鉴权结果', f: function () { return LP.tag('成功', 'success'); }, raw: true },
              { t: '数据传输', f: function (i) { return LP.tag(i % 2 ? '隧道传输' : '透明代理', 'info'); }, raw: true }],
              [{ t: '发生时间', f: function () { return r.last; } },
              { t: '事件分类', f: function () { return '接入异常'; } },
              { t: '事件描述', f: function (i) { return i ? '同一终端 5 分钟内切换 3 个出口 IP' : '终端未安装指定安全基线补丁'; } }]
            ][tab];
            var rowsN = tab === 0 ? 1 : tab === 1 ? 5 : 2;
            var h = '<div class="sag-table-content"><table class="el-table is-fixed-layout" style="width:100%"><thead><tr>'
              + colsT.map(function (c) { return '<th class="el-table__cell">' + esc(c.t) + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            for (var i = 0; i < rowsN; i++) {
              h += '<tr>' + colsT.map(function (c) {
                var v = c.f(i);
                return '<td class="el-table__cell">' + (c.raw ? v : esc(String(v))) + '</td>';
              }).join('') + '</tr>';
            }
            h += '</tbody></table></div>' + LP.pager(rowsN, 1, 10);
            var box = root.querySelector('#tmTable');
            if (box) box.innerHTML = h;
          }

          root.querySelectorAll('[data-tmtab]').forEach(function (tb) {
            tb.onclick = function () {
              tab = +tb.getAttribute('data-tmtab');
              root.querySelectorAll('[data-tmtab]').forEach(function (x) { x.classList.remove('is-active'); });
              tb.classList.add('is-active');
              drawTable();
            };
          });

          drawCharts();
          drawTable();
        }
      });
    }

    /* ---------------------------- 编辑 / 新增（AgentEdit.vue） ----------------------------
       AgentEdit.vue 默认 500 宽、3 张 DrawerCard：
         基本信息（终端标识 / 终端分组 / 终端类型）
         资产责任人（责任人ID / 责任人，责任人只读）
         登录授权（授权给：指定用户 / 所有用户；授权用户 + 已授权用户表） */
    function edit(row) {
      var isEdit = !!row;
      LP.formDrawer({
        title: row ? '编辑终端' : '新增终端', width: 500,
        row: row, saveText: '完成',
        blank: {
          agent: '', grp: TERM_GROUPS[0] ? TERM_GROUPS[0].name : '', type: 'PC端',
          uid: '', owner: '', loginAuth: 0, accounts: []
        },
        fields: function (d, frow, input, select) {
          function accTable() {
            var rows = d.accounts || [];
            return '<table class="rs-mini-table" style="margin-top:8px"><thead><tr>'
              + '<th>用户ID</th><th>用户名</th><th style="width:70px">操作</th></tr></thead><tbody>'
              + (rows.length ? rows.map(function (u, i) {
                return '<tr><td>' + esc(u.uid) + '</td><td>' + esc(u.name) + '</td>'
                  + '<td><button class="el-button is-text is-danger-text" data-ae-del="' + i + '">删除</button></td></tr>';
              }).join('') : '<tr><td colspan="3" class="rs-empty">暂无数据</td></tr>')
              + '</tbody></table>';
          }
          return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
            + frow('终端标识', isEdit
              ? input('agent', '请输入终端标识', ' disabled')
              : '<div class="ae-prefix"><input class="wz-inp" data-f="prefixLen" maxlength="1" placeholder="长度为1-6字符" style="width:120px">'
                + input('agent', '请输入终端标识前缀') + '</div>', { required: true })
            + frow('终端分组', select('grp', TERM_GROUPS.map(function (g) { return g.name; }), '请选择终端分组'), { required: true })
            + frow('终端类型', select('type', ['PC端', '移动端', '信创端'], '请选择终端类型'), { required: true })
            + '</div></div>'
            + '<div class="drawer-card"><div class="drawer-card-title">资产责任人</div><div class="drawer-card-body">'
            + frow('责任人ID', select('uid', TERM_DEVICES.map(function (x) { return x.uid; })
              .filter(function (v, i, a) { return a.indexOf(v) === i; }), '请选择责任人ID'), { required: true })
            + frow('责任人', input('owner', '请输入责任人', ' disabled'))
            + '</div></div>'
            + '<div class="drawer-card"><div class="drawer-card-title">登录授权'
            + '<span class="ae-tip">(如允许其他用户可以通过此终端访问被保护业务，请设置)</span></div>'
            + '<div class="drawer-card-body">'
            + frow('授权给', '<div class="lp-ratio"><label class="wz-radio"><input type="radio" name="aeLogin" '
              + 'data-ae-rd value="0"' + (Number(d.loginAuth) === 0 ? ' checked' : '') + '><i></i>指定用户</label>'
              + '<label class="wz-radio"><input type="radio" name="aeLogin" data-ae-rd value="1"'
              + (Number(d.loginAuth) === 1 ? ' checked' : '') + '><i></i>所有用户</label></div>')
            + frow('授权用户', '<div class="ae-prefix">'
              + '<select class="wz-sel" data-ae-user><option value="">请选择用户ID</option>'
              + TERM_ONLINE_USERS.map(function (u) { return '<option value="' + esc(u.uid) + '">' + esc(u.uid) + '</option>'; }).join('')
              + '</select><button class="el-button el-button--primary" data-ae-add>新增</button></div>'
              + accTable())
            + '</div></div>';
        },
        mount: function (root, d, paint) {
          root.querySelectorAll('[data-ae-rd]').forEach(function (rd) {
            rd.onchange = function () { d.loginAuth = Number(rd.value); paint(); };
          });
          var add = root.querySelector('[data-ae-add]');
          if (add) add.onclick = function () {
            var sel = root.querySelector('[data-ae-user]');
            var uid = sel ? sel.value : '';
            if (!uid) return UI.toast('请选择用户ID', 'error');
            d.accounts = d.accounts || [];
            if (d.accounts.some(function (x) { return x.uid === uid; })) return UI.toast('该用户已添加', 'error');
            var u = TERM_ONLINE_USERS.filter(function (x) { return x.uid === uid; })[0] || {};
            d.accounts.push({ uid: uid, name: u.user || uid });
            paint();
          };
          root.querySelectorAll('[data-ae-del]').forEach(function (btn) {
            btn.onclick = function () { (d.accounts || []).splice(+btn.getAttribute('data-ae-del'), 1); paint(); };
          });
        },
        validate: function (d) {
          if (!d.agent) return '请输入终端标识';
          if (!d.uid) return '请选择责任人ID';
          if (!d.grp) return '请选择终端分组';
          return '';
        },
        save: function (d) {
          if (d.id) {
            var i = TERM_DEVICES.findIndex(function (x) { return x.id === d.id; });
            if (i > -1) TERM_DEVICES[i] = d;
          } else {
            d.id = 'tdev-' + Date.now(); d.fp = 'D8:9E:F3:' + Math.floor(Math.random() * 90 + 10) + ':00:00';
            d.trustAt = '2026-12-13 10:00'; d.last = '2026-12-13 10:00'; d.idle = 0;
            d.recycle = ''; d.recycleAt = '';
            TERM_DEVICES.unshift(d);
          }
        },
        after: function () { paint(); }
      });
    }

    /* ---------------------------- 批量新增（AgentAddMore.vue） ---------------------------- */
    function batchAdd() {
      var users = [{ uid: 'demo55', name: '演示用户55' }];
      function body() {
        return '<div class="drawer-card"><div class="drawer-card-title">批次信息</div><div class="drawer-card-body">'
          + '<div class="el-form-item"><label class="el-form-item__label">终端标识前缀</label>'
          + '<div class="el-form-item__content"><input class="wz-inp" id="tmBatchPrefix" placeholder="长度为1-6字符" maxlength="6"></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">终端分组</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" id="tmBatchGroup">'
          + TERM_GROUPS.map(function (g) { return '<option>' + esc(g.name) + '</option>'; }).join('')
          + '</select><div class="el-form-item__tip">终端分组是终端归属的组别，不同分组下的终端管控策略不同。</div></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">终端类型</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" id="tmBatchType">'
          + '<option>个人设备</option><option>公共设备</option><option>租赁设备</option></select></div></div>'
          + '</div></div>'
          + '<div class="drawer-card"><div class="drawer-card-title">资产责任人</div><div class="drawer-card-body">'
          + '<div class="el-form-item"><label class="el-form-item__label">责任人类型</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" id="tmBatchOwnerType">'
          + '<option value="1">用户ID</option><option value="2">组织机构</option></select></div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label">用户ID</label>'
          + '<div class="el-form-item__content" style="display:flex;gap:12px">'
          + '<input class="wz-inp" id="tmBatchUser" placeholder="请输入用户ID" style="flex:1">'
          + '<button class="el-button el-button--primary" data-tm-batch-add>新增</button></div></div>'
          + '<table class="rs-mini-table"><thead><tr><th style="width:16%">序号</th><th style="width:42%">用户ID</th>'
          + '<th style="width:28%">用户名</th><th style="width:14%">操作</th></tr></thead><tbody>'
          + (users.length ? users.map(function (u, i) {
            return '<tr><td>' + (i + 1) + '</td><td>' + esc(u.uid) + '</td><td>' + esc(u.name) + '</td>'
              + '<td><button class="el-button is-text is-danger-text" data-tm-batch-del="' + i + '">删除</button></td></tr>';
          }).join('') : '<tr><td colspan="4" class="rs-empty">暂无数据</td></tr>')
          + '</tbody></table>'
          + '</div></div>';
      }
      UI.drawer({
        titleHtml: '<span class="tp-title"><span>批量新增</span></span>',
        width: 500, bodyClass: 'has-cards', body: '<div id="tmBatchRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-tm-batch-ok>完成</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#tmBatchRoot');
          function paintBox() { root.innerHTML = body(); bindBox(); }
          function bindBox() {
            var add = root.querySelector('[data-tm-batch-add]');
            if (add) add.onclick = function () {
              var uid = (root.querySelector('#tmBatchUser') || {}).value || '';
              if (!uid) return UI.toast('请输入用户ID', 'error');
              if (users.some(function (u) { return u.uid === uid; })) return UI.toast('用户已存在', 'warning');
              users.push({ uid: uid, name: uid });
              paintBox();
            };
            root.querySelectorAll('[data-tm-batch-del]').forEach(function (b) {
              b.onclick = function () { users.splice(+b.getAttribute('data-tm-batch-del'), 1); paintBox(); };
            });
          }
          paintBox();
          box.querySelector('[data-tm-batch-ok]').onclick = function () {
            var prefix = (root.querySelector('#tmBatchPrefix') || {}).value || '';
            if (!prefix) return UI.toast('请输入终端标识前缀', 'error');
            if (!users.length) return UI.toast('请添加责任人', 'error');
            close();
            UI.toast('保存成功', 'success');
            paint();
          };
        }
      });
    }

    /* ---------------------------- 更改分组（SagDialog） ---------------------------- */
    function changeGroup() {
      var sel = pickSelected();
      if (!sel.length) return UI.toast('请先选择数据!', 'error');
      UI.dialog({
        title: '更改分组', width: 520,
        body: '<div class="sag-resource-tip" style="margin:0"><span class="sag-resource-tip-icon">' + sagIcon('info', 16)
          + '</span><div class="sag-resource-tip-content">终端更改分组后，新分组的策略管控将立即生效，'
          + '若终端处于连接状态将自动下线，需用户重新连接登录。</div></div>'
          + '<div class="el-form-item" style="margin:22px 0 0"><label class="el-form-item__label">终端分组</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" id="tmGroupSel">'
          + TERM_GROUPS.map(function (g) { return '<option>' + esc(g.name) + '</option>'; }).join('')
          + '</select></div></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
        onOk: function (box) {
          var name = (box.querySelector('#tmGroupSel') || {}).value;
          if (!name) { UI.toast('请选择终端分组', 'error'); return false; }
          sel.forEach(function (r) { r.grp = name; });
          UI.toast('设置成功!', 'success');
          paint();
        }
      });
    }

    /* ---------------------------- 回收设置（RecycleSet.vue） ---------------------------- */
    function recycleSet() {
      var d = { leave_enable: 1, leave_day: 30, active_enable: 1, active_day: 7, delete_enable: 1, delete_day: 90 };
      UI.drawer({
        width: 500, bodyClass: 'has-cards', titleHtml: '<span class="tp-title"><span>设置回收策略</span></span>',
        body: '<div id="tmRecRoot"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-tm-rec-save>完成</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#tmRecRoot');
          function ckb(k, label, extra) {
            return '<label class="wz-check"><input type="checkbox" data-rec="' + k + '"'
              + (d[k] === 1 ? ' checked' : '') + '><i></i>' + esc(label) + (extra || '') + '</label>';
          }
          function num(k, ph) {
            return '<input class="wz-inp" data-rec-num="' + k + '" maxlength="3" value="' + esc(d[k]) + '" placeholder="' + esc(ph) + '">';
          }
          function row(label, ctl) {
            return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
              + '<div class="el-form-item__content">' + ctl + '</div></div>';
          }
          function paintBox() {
            root.innerHTML = '<div class="drawer-card"><div class="drawer-card-title">自动回收策略</div>'
              + '<div class="drawer-card-body">'
              + row('闲置时长设置（天）', '<div class="rs-stack">' + ckb('leave_enable', '开启')
                + num('leave_day', '请输入已激活终端的最大闲置天数') + '</div>')
              + row('未激活时长设置（天）', '<div class="rs-stack">' + ckb('active_enable', '开启')
                + num('active_day', '请输入未激活状态终端的最大闲置天数') + '</div>')
              + row('执行效力：', '<span style="color:var(--sag-helper-color)">将自动回收闲置终端到回收列表，不计入终端授权数</span>')
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">永久删除策略</div>'
              + '<div class="drawer-card-body">'
              + row('保留时长设置（天）', '<div class="rs-stack">' + ckb('delete_enable', '开启')
                + num('delete_day', '请输入回收最大保留天数') + '</div>')
              + row('执行效力：', '<span style="color:var(--sag-helper-color)">将自动永久删除此终端</span>')
              + '</div></div>';
            root.querySelectorAll('[data-rec]').forEach(function (cb) {
              cb.onchange = function () { d[cb.getAttribute('data-rec')] = cb.checked ? 1 : 2; paintBox(); };
            });
            root.querySelectorAll('[data-rec-num]').forEach(function (el) {
              el.oninput = function () {
                el.value = el.value.replace(/[^\d]/g, '');
                d[el.getAttribute('data-rec-num')] = el.value;
              };
            });
          }
          paintBox();
          box.querySelector('[data-tm-rec-save]').onclick = function () {
            if (d.leave_enable === 1 && !/^\d+$/.test(String(d.leave_day))) return UI.toast('请输入已激活终端的最大闲置天数', 'error');
            if (d.active_enable === 1 && !/^\d+$/.test(String(d.active_day))) return UI.toast('请输入未激活状态终端的最大闲置天数', 'error');
            if (d.delete_enable === 1 && !/^\d+$/.test(String(d.delete_day))) return UI.toast('请输入回收最大保留天数', 'error');
            close();
            UI.toast('保存成功', 'success');
          };
        }
      });
    }

    /* ---------------------------- 选中行 / 删除 ---------------------------- */
    function pickSelected() {
      var out = [];
      if (!RIGHT) return out;
      RIGHT.querySelectorAll('tbody tr[data-row]').forEach(function (tr) {
        var cb = tr.querySelector('td.col-check .el-checkbox');
        if (cb && cb.classList.contains('is-checked') && tr.__lpRow) out.push(tr.__lpRow);
      });
      return out;
    }
    function removeRows(rows) {
      for (var i = TERM_DEVICES.length - 1; i >= 0; i--) {
        if (rows.indexOf(TERM_DEVICES[i]) > -1) TERM_DEVICES.splice(i, 1);
      }
    }

    var P = {
      S: S,
      search: function () { return isRecycle() ? SEARCH_RECYCLE : SEARCH_MANAGE; },
      tree: {
        title: '所有分组',
        nodes: [{ k: 'all', t: '所有分组', caret: true }]
      },
      cols: cols,
      rows: listRows,
      match: function (r, F) {
        var keys = ['state', 'online', 'plat', 'agent', 'owner', 'uid', 'host', 'fp', 'os', 'ver', 'idle', 'recycle'];
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (F[k] && String(r[k] || '') !== F[k] && String(r[k] || '').indexOf(F[k]) < 0) return false;
        }
        if (F.login && F.login[0] && (r.last || '') < F.login[0]) return false;
        if (F.login && F.login[1] && (r.last || '') > F.login[1]) return false;
        if (F.rec && F.rec[0] && (r.recycleAt || '') < F.rec[0]) return false;
        if (F.rec && F.rec[1] && (r.recycleAt || '') > F.rec[1]) return false;
        return true;
      },
      extraBtn: '',
      rowOps: rowOps,
      opsW: 210,
      opsMax: 3
    };

    function tabHtml() {
      return '<div class="el-tabs tm-dev-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + [['manage', '终端管理'], ['recycle', '回收终端']].map(function (t) {
          return '<div class="el-tabs__item' + (S.tab === t[0] ? ' is-active' : '') + '" data-tm-tab="' + t[0] + '">'
            + t[1] + '</div>';
        }).join('') + '</div></div></div>'
        + '<div class="el-tabs el-tabs--card tm-dev-sub"><div class="el-tabs__header"><div class="el-tabs__nav">'
        + [['agent', '终端分组'], ['org', '组织机构']].map(function (t) {
          return '<div class="el-tabs__item' + (S.sub === t[0] ? ' is-active' : '') + '" data-tm-sub="' + t[0] + '">'
            + t[1] + '</div>';
        }).join('') + '</div></div></div>';
    }

    function paint() {
      if (!HOST) return;
      HOST.innerHTML = '<div class="tm-dev">' + tabHtml() + '<div class="tm-dev-body" id="tmDevRight"></div></div>';
      RIGHT = HOST.querySelector('#tmDevRight');

      /* 树：终端分组走 sag-tree（所有分组 + 分组子节点），组织机构走 OrgTree */
      P.extraBtn = isRecycle() ? BTN_RECYCLE : BTN_MANAGE;
      P.opsW = isRecycle() ? 190 : 210;
      if (S.sub === 'agent') {
        P.tree.title = '所有分组';
        P.tree.nodes = [{ k: 'all', t: '所有分组', caret: true }].concat(TERM_GROUPS.map(function (g) {
          return { k: g.name, t: g.name, depth: 1 };
        }));
      } else {
        P.tree.title = '所有组织机构';
        P.tree.nodes = ORG_NODES;
      }
      P.tree.head = '';
      LP.listPage(RIGHT, P);

      HOST.querySelectorAll('[data-tm-tab]').forEach(function (n) {
        n.onclick = function () {
          var v = n.getAttribute('data-tm-tab');
          if (v === S.tab) return;
          S.tab = v; S.F = {}; S.page = 1; paint();
        };
      });
      HOST.querySelectorAll('[data-tm-sub]').forEach(function (n) {
        n.onclick = function () {
          var v = n.getAttribute('data-tm-sub');
          if (v === S.sub) return;
          S.sub = v; S.node = v === 'org' ? 'org-all' : 'all'; S.page = 1; paint();
        };
      });

      HOST.onclick = function (e) {
        var tb = e.target.closest('[data-tm]');
        if (tb) {
          var kind = tb.getAttribute('data-tm');
          if (kind === 'batch') return batchAdd();
          if (kind === 'add') return edit(null);
          if (kind === 'group') return changeGroup();
          if (kind === 'set') return recycleSet();
          if (kind === 'del' || kind === 'rdel') {
            var sel = pickSelected();
            if (!sel.length) {
              return UI.toast(kind === 'del' ? '请先选择数据!' : '请先选择要删除的设备', 'error');
            }
            return UI.confirm({
              title: kind === 'del' ? '确认删除' : '提示',
              text: kind === 'del' ? '确定要删除当前数据吗?' : '确认删除终端？',
              okText: '确定', tone: 'danger',
              onOk: function () {
                removeRows(sel);
                UI.toast('删除成功！', 'success');
                paint();
              }
            });
          }
          if (kind === 'restore') {
            var rs = pickSelected();
            if (!rs.length) return UI.toast('请先选择需要还原的终端!', 'warning');
            return UI.confirm({
              title: '提示', text: '确认还原终端？', okText: '确定', tone: 'warn',
              onOk: function () {
                rs.forEach(function (r) { r.recycle = ''; r.recycleAt = ''; r.state = '正常'; });
                UI.toast('还原成功', 'success');
                paint();
              }
            });
          }
        }

        var v = e.target.closest('[data-lp-op]');
        if (v) {
          var r = LP.row(v);
          if (!r) return;
          var op = v.getAttribute('data-lp-op');
          if (op === 'view') return deviceDetail(r);
          if (op === 'edit') return edit(r);
          if (op === 'reset') {
            return UI.confirm({
              title: '提示', text: '确定要重置终端设备' + r.agent + '的授权码吗?', okText: '确定', tone: 'warn',
              onOk: function () { UI.toast('重置成功！', 'success'); }
            });
          }
          if (op === 'unbind') {
            return UI.confirm({
              title: '提示', text: '确定要解绑终端设备' + r.agent + '吗?', okText: '确定', tone: 'warn',
              onOk: function () {
                r.state = '未激活'; r.online = '离线';
                UI.toast('解绑成功！', 'success');
                paint();
              }
            });
          }
          if (op === 'del') {
            return UI.confirm({
              title: '确认删除', text: '确定要删除当前数据吗?', okText: '确定', tone: 'danger',
              onOk: function () { removeRows([r]); UI.toast('删除成功！', 'success'); paint(); }
            });
          }
          if (op === 'disable' || op === 'enable') {
            var on = op === 'enable';
            return UI.confirm({
              title: '提示',
              text: (on ? '确定要启用终端设备' : '确定要禁用终端设备') + r.agent + '吗?',
              okText: '确定', tone: 'warn',
              onOk: function () {
                r.state = on ? '正常' : '禁用';
                UI.toast('终端设备' + r.agent + (on ? '已启用' : '已禁用'), 'success');
                paint();
              }
            });
          }
          if (op === 'restore') {
            return UI.confirm({
              title: '提示', text: '确认还原该终端吗？', okText: '确定', tone: 'warn',
              onOk: function () {
                r.recycle = ''; r.recycleAt = ''; r.state = '正常';
                UI.toast('还原成功', 'success');
                paint();
              }
            });
          }
          if (op === 'rdel') {
            return UI.confirm({
              title: '提示', text: '确认删除该终端吗？', okText: '确定', tone: 'danger',
              onOk: function () { removeRows([r]); UI.toast('删除成功！', 'success'); paint(); }
            });
          }
          return;
        }
      };
    }

    window.PAGES[ROUTE] = {
      title: '终端设备',
      render: function (host) {
        HOST = host;
        host.onclick = null;
        if (!S.F) S.F = {};
        paint();
      }
    };
  })();

  /* ============================ 终端分组 ============================ */
  (function () {
    var ROUTE = '/terminal/manage/group';
    function tri(v, on, off, tone) {
      var t = v ? on : off;
      return LP.tag(t, t === '—' ? 'info' : (tone || 'success'));
    }
    var cols = [
      { t: '终端分组', w: 180, render: function (r) { return esc(r.name); } },
      { t: '应用门户', w: 130, render: function (r) { return esc(r.portalTitle || '默认应用门户'); } },
      { t: '用户登录', w: 100, align: 'center', render: function (r) { return LP.tag(r.login ? '开启' : '关闭', r.login ? 'success' : 'danger'); }, raw: function (r) { return r.login ? '开启' : '关闭'; } },
      { t: '用户鉴权', w: 100, align: 'center', render: function (r) { return LP.tag(r.auth ? '开启' : '关闭', r.auth ? 'success' : 'danger'); }, raw: function (r) { return r.auth ? '开启' : '关闭'; } },
      { t: '接入服务', w: 100, align: 'center', render: function (r) { return r.sdpLimit ? LP.tag('限制', 'danger') : LP.tag('—', 'info'); }, raw: function (r) { return r.sdpLimit ? '限制' : '—'; } },
      { t: '终端限流', w: 100, align: 'center', render: function (r) { return tri(r.limit, '—', '白名单'); }, raw: function (r) { return r.limit ? '—' : '白名单'; } },
      { t: '数据脱敏', w: 100, align: 'center', render: function (r) { return tri(r.desen, '—', '白名单'); }, raw: function (r) { return r.desen ? '—' : '白名单'; } },
      { t: '页面水印', w: 100, align: 'center', render: function (r) { return tri(r.wm, '—', '白名单'); }, raw: function (r) { return r.wm ? '—' : '白名单'; } },
      { t: '境外IP接入', w: 110, align: 'center', render: function (r) { return tri(r.oversea, '白名单', '—'); }, raw: function (r) { return r.oversea ? '白名单' : '—'; } },
      { t: '可信访问', w: 100, align: 'center', render: function (r) { return tri(r.trusted, '白名单', '—'); }, raw: function (r) { return r.trusted ? '白名单' : '—'; } },
      { t: '终端总数', w: 100, align: 'right', render: function (r) { return LP.num(r.total); }, raw: function (r) { return r.total; } },
      { t: '在线数量', w: 100, align: 'right', render: function (r) { return LP.num(r.online); }, raw: function (r) { return r.online; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      /* 研发 searchOptions 只有 1 项：placeholder = terminal.manage.group.group_name「分组名称」，
         单条件形态不渲染「重置 / 查询」，输完（change）直接查；搜索与工具条同一行靠右 */
      searchInline: true,
      search: [{ k: 'name', ph: '分组名称' }],
      cols: cols,
      rows: function () { return TERM_GROUPS; },
      match: function (r, F) { return !F.name || r.name.indexOf(F.name) > -1; },
      addText: '新增',
      /* 研发 tableButton：新增 / 删除 / 重置；operation-width 110 */
      extraBtn: '<button class="el-button" data-grp-reset>重置</button>',
      opsW: 110,
      edit: function (row, host) {
        /* GroupEdit.vue：5 张 DrawerCard，size 600
             基本信息（终端分组 / 应用门户）
             终端策略（页签：用户登录 / 身份认证 / DNS解析 / 客户端策略）
             接入策略（页签：合规策略 / 接入服务）
             应用中心（功能授权 / 应用显示 / 安全工具）
             白名单（终端限流 / 数据脱敏 / 页面水印 / 境外IP接入 / 可信访问） */
        var SVC = ['竹云零信任认证中心', '竹云IAM7.0', '竹云IAM6.9'];
        var POL = TERM_AUTH.map(function (x) { return x.name; });
        var tabs = { agent: '1', access: '1' };
        var api = {};

        function tabBar(k, list) {
          /* GroupEdit 用的是默认下划线页签（el-tabs class="terminalTabs"），不是 card 样式 */
          return '<div class="el-tabs gp-tabs"><div class="el-tabs__header"><div class="el-tabs__nav">'
            + list.map(function (t) {
              return '<div class="el-tabs__item' + (tabs[k] === t[0] ? ' is-active' : '') + '" data-gp-tab="'
                + k + ':' + t[0] + '">' + esc(t[1]) + '</div>';
            }).join('') + '</div></div></div>';
        }
        function ckb(k, label, on) {
          return '<label class="wz-check"><input type="checkbox" data-gp-ck="' + k + '"' + (on ? ' checked' : '')
            + '><i></i>' + esc(label) + '</label>';
        }

        LP.formDrawer({
          title: row ? '编辑终端分组' : '新增终端分组', width: 600,
          row: row,
          blank: {
            name: '', plat: 'pc桌面版', portalTitle: '',
            isLogin: 0, authPolicy: '', authTimeout: 30,
            defPolicy: '密码认证', second: 0,
            dnsServer: 'Fake DNS', privateDns: 0, privateDnsAddr: '', extBlock: 0,
            selfUnbind: 1,
            baseline: 0, appCompliance: 0, admission: 0, appAuth: 0,
            accessSvc: 1,
            featureAuth: 1, appDisplay: 0, secTools: 0,
            wlLimit: 0, wlDesen: 0, wlWm: 0, wlOversea: 0, wlTrust: 0
          },
          fields: function (d, frow, input, select) {
            api.frow = frow; api.select = select; api.d = d;
            var h = '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('终端分组', input('name', '请输入终端分组', (d.id ? ' disabled' : '')), { required: !d.id })
              + frow('应用门户', input('portalTitle', "请输入应用门户快捷菜单名称，缺省为'应用门户'"))
              + '</div></div>';

            /* 终端策略：4 个页签 */
            h += '<div class="drawer-card"><div class="drawer-card-title">终端策略</div><div class="drawer-card-body">'
              + tabBar('agent', [['1', '用户登录'], ['2', '身份认证'], ['3', 'DNS解析'], ['4', '客户端策略']]);
            if (tabs.agent === '1') {
              h += frow('用户登录', ckb('isLogin', '开启(客户端需登录才可连接)', d.isLogin))
                + frow('认证策略', select('authPolicy', POL, '请选择认证策略', d.isLogin ? '' : ' disabled')
                  + UI.tipInfo('认证策略决定了客户端上用户身份的校验方式。若应用集成了认证服务，认证通过将直接单点登录。'
                    + '如您想了解认证策略配置，请前往【终端】-【终端安全】-【认证策略】查看。'), { required: true })
                + frow('认证时效(分)', input('authTimeout', '请输入认证时效', d.isLogin ? '' : ' disabled'));
            } else if (tabs.agent === '2') {
              h += frow('默认策略', select('defPolicy', ['密码认证', '短信验证码', '扫码认证', 'OTP'],
                '请选择默认认证策略，可用于激活、解绑时身份确认'))
                + frow('二次认证', ckb('second', '开启二次认证', d.second));
            } else if (tabs.agent === '3') {
              h += frow('DNS服务', '<div class="gp-radio">'
                + ['Fake DNS，域名解析由客户端本地完成（推荐）', 'Hosts解析，域名解析通过设置终端主机文件(Hosts）完成']
                  .map(function (t, i) {
                    return '<label class="wz-radio"><input type="radio" name="gpDns" data-gp-rd="dnsServer" value="'
                      + esc(t.split('，')[0]) + '"' + (d.dnsServer === t.split('，')[0] ? ' checked' : '') + '><i></i>'
                      + esc(t) + '</label>';
                  }).join('') + '</div>')
                + frow('DNS服务', ckb('privateDns', '开启内网DNS', d.privateDns)
                  + input('privateDnsAddr', '请输入内网DNS服务器地址', d.privateDns ? '' : ' disabled'))
                + frow('外网拦截', ckb('extBlock', '开启，非受保护应用域名将自动浏览拦截，适用于禁止访问外网资源场景', d.extBlock));
            } else {
              h += frow('自助解绑', ckb('selfUnbind', '开启，允许终端用户自助解绑设备', d.selfUnbind));
            }
            h += '</div></div>';

            /* 接入策略：2 个页签 */
            h += '<div class="drawer-card"><div class="drawer-card-title">接入策略</div><div class="drawer-card-body">'
              + tabBar('access', [['1', '合规策略'], ['2', '接入服务']]);
            if (tabs.access === '1') {
              h += frow('基线检查', ckb('baseline', '开启，根据基线检查不通过时将拒绝连接', d.baseline))
                + frow('应用合规', ckb('appCompliance', '开启，根据应用合规策略检查终端OS平台应用和进程是否合规', d.appCompliance))
                + frow('准入检查', ckb('admission', '开启，用户认证时检查用户是否满足准入条件', d.admission))
                + frow('应用鉴权', ckb('appAuth', '开启，用户访问应用时检查用户的应用访问权限', d.appAuth));
            } else {
              h += frow('接入服务', ckb('accessSvc', '开启，允许终端通过接入服务访问受保护应用', d.accessSvc));
            }
            h += '</div></div>';

            /* 应用中心 */
            h += '<div class="drawer-card"><div class="drawer-card-title">应用中心</div><div class="drawer-card-body">'
              + frow('功能授权', ckb('featureAuth', '允许用户登录客户端后通过应用中心访问应用系统', d.featureAuth))
              + frow('应用显示', ckb('appDisplay', '仅显示终端用户有权访问的应用系统(不显示权限策略限制访问的应用)', d.appDisplay))
              + frow('安全工具', ckb('secTools', '开启，客户端展示安全工具入口', d.secTools))
              + '</div></div>';

            /* 白名单 */
            h += '<div class="drawer-card"><div class="drawer-card-title">白名单</div><div class="drawer-card-body">'
              + frow('终端限流', ckb('wlLimit', '设置白名单（勾选后，终端访问均不受限流约束）', d.wlLimit))
              + frow('数据脱敏', ckb('wlDesen', '设置白名单（勾选后，终端查阅数据均不进行脱敏）', d.wlDesen))
              + frow('页面水印', ckb('wlWm', '设置白名单（勾选后，终端查阅数据均不添加水印）', d.wlWm))
              + frow('境外IP接入', ckb('wlOversea', '设置白名单（勾选后，终端接入均不受禁止境外IP限制）', d.wlOversea))
              + frow('可信访问', ckb('wlTrust', '设置白名单（勾选后，跳过应用可信访问）', d.wlTrust))
              + '</div></div>';
            return h;
          },
          mount: function (root, d, paint) {
            root.querySelectorAll('[data-gp-tab]').forEach(function (t) {
              t.onclick = function () {
                var p = t.getAttribute('data-gp-tab').split(':');
                tabs[p[0]] = p[1];
                paint();
              };
            });
            root.querySelectorAll('[data-gp-ck]').forEach(function (cb) {
              cb.onchange = function () {
                d[cb.getAttribute('data-gp-ck')] = cb.checked ? 1 : 0;
                paint();
              };
            });
            root.querySelectorAll('[data-gp-rd]').forEach(function (rd) {
              rd.onchange = function () { d[rd.getAttribute('data-gp-rd')] = rd.value; paint(); };
            });
          },
          validate: function (d) {
            if (!d.name) return '请输入终端分组';
            if (d.isLogin && !d.authPolicy) return '请选择认证策略';
            return '';
          },
          save: function (d) {
            /* 回写列表列：开启 / 白名单 / — 三态 */
            d.login = d.isLogin;
            d.auth = d.isLogin && !!d.authPolicy;
            d.limit = !d.wlLimit;          /* 终端限流列：未设白名单 → — */
            d.desen = !d.wlDesen;
            d.wm = !d.wlWm;
            d.oversea = d.wlOversea;
            d.trusted = d.wlTrust;
            d.sdpLimit = d.accessSvc ? 0 : 1;
            if (d.id) {
              var i = TERM_GROUPS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) TERM_GROUPS[i] = d;
            } else {
              d.id = 'tg-' + Date.now(); d.total = 0; d.online = 0; TERM_GROUPS.unshift(d);
            }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = TERM_GROUPS.length - 1; i >= 0; i--) if (ids.indexOf(TERM_GROUPS[i].id) > -1) TERM_GROUPS.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = {
      title: '终端分组',
      render: function (host) {
        LP.listPage(host, P);
        host.onclick = (function (prev) {
          return function (e) {
            var rb = e.target.closest('[data-grp-reset]');
            if (rb) {
              /* 研发 handleReset：重置筛选项（queryReset） */
              P.S.F = {}; P.S.page = 1;
              LP.listPage(host, P);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ============================ 终端注册 ============================ */
  (function () {
    var ROUTE = '/terminal/manage/register';
    /* 列口径：views/Terminal/Manage/Register/index.vue
         待审批（unApproval.columns，7 列）：状态 / 用户ID / 设备指纹 / 操作系统 / 终端标识 / 终端分组 / 注册时间
         已审批（approval.columns，9 列）：追加 审批时间 / 审批人 */
    var pendingCols = [
      { t: '状态', w: 100, render: function (r) { return LP.autoSt('待审批'); }, raw: function () { return '待审批'; } },
      { t: '用户ID', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '设备指纹', w: 170, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '操作系统', w: 150, render: function (r) { return esc(r.os); } },
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '终端分组', w: 130, render: function (r) { return esc(r.grp); } },
      { t: '注册时间', w: 150, render: function (r) { return esc(r.rt); } }
    ];
    var approvedCols = [
      { t: '状态', w: 100, render: function (r) { return LP.autoSt(r.st); }, raw: function (r) { return r.st; } },
      { t: '用户ID', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '设备指纹', w: 170, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '操作系统', w: 150, render: function (r) { return esc(r.os); } },
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '终端分组', w: 130, render: function (r) { return esc(r.grp); } },
      { t: '注册时间', w: 150, render: function (r) { return esc(r.rt); } },
      { t: '审批时间', w: 150, render: function (r) { return r.at || '—'; }, raw: function (r) { return r.at || '—'; } },
      { t: '审批人', w: 110, render: function (r) { return r.approver || '—'; }, raw: function (r) { return r.approver || '—'; } }
    ];
    /* ---------------------------- 注册设置（RegisterSetting.vue，600 宽抽屉） ----------------------------
       抽屉头是组织机构选择（研发把 el-tree-select 放在 #title 插槽里），按组织各存一套注册策略；
       卡片与字段口径：注册策略（开放自注册 / 绑定策略 / 注册密钥 / 认证策略 / 注册认证 / 二次认证）、
       注册审批（审批方式）、终端信息（终端分组 / 终端标识前缀 / 按组织机构设置终端信息）。 */
    var REG_CFG = {
      'org-2': {
        enable: 1, limitAll: 1, limitCount: 3, limitAppoint: 1,
        appoint: [{ uid: 'demo41', name: '张伟', count: 5 }, { uid: 'demo66', name: '演示用户66', count: 2 }],
        secret: 'ZT-REG-8F3A-21C4-9D07', authSrv: 'isrv-1', isAuth: 1, authMethods: ['账号+密码'],
        second: 1, secondMethod: '短信验证码', method: 1, group: '总部办公组', prefix: 'ZTHQ',
        orgAgent: 1, orgGroups: [{ org: '研发中心', group: '研发组', prefix: 'ZTRD' }]
      },
      'org-5': {
        enable: 1, limitAll: 1, limitCount: 2, limitAppoint: 0, appoint: [],
        secret: 'ZT-REG-5C1B-77E2-4A38', authSrv: 'isrv-2', isAuth: 0, authMethods: [],
        second: 1, secondMethod: 'OTP 动态口令', method: 0, group: '北京分公司', prefix: 'ZTBJ',
        orgAgent: 0, orgGroups: []
      }
    };
    function regCfg(orgId) {
      if (!REG_CFG[orgId]) {
        REG_CFG[orgId] = {
          enable: 0, limitAll: 0, limitCount: 1, limitAppoint: 0, appoint: [],
          secret: 'ZT-REG-' + String(Date.now()).slice(-4) + '-0000-0000', authSrv: '', isAuth: 1, authMethods: [],
          second: 2, secondMethod: '', method: 0, group: '', prefix: '', orgAgent: 0, orgGroups: []
        };
      }
      return REG_CFG[orgId];
    }

    function regSetting(host) {
      var ORGS = [['org-1', '竹云科技', 0], ['org-2', '总部（深圳）', 1], ['org-3', '研发中心', 2],
        ['org-4', '安全部', 2], ['org-5', '北京分公司', 1], ['org-6', '上海研发中心', 1]];
      var orgId = 'org-2';
      var d = regCfg(orgId);
      var SRV = (window.SEC_DATA && SEC_DATA.identityServers) || [];
      var WAY_NAMES = (window.SEC_WAYS || []).map(function (w) { return w.name; });
      var SECOND = ['短信验证码', 'OTP 动态口令', '人脸识别', '邮件验证码'];
      function orgName(id) { var o = ORGS.filter(function (x) { return x[0] === id; })[0]; return o ? o[1] : ''; }

      UI.drawer({
        width: 600, bodyClass: 'has-cards',
        titleHtml: '<span class="rs-org-sel">' + sagIcon('tree', 16)
          + '<select data-rs-org>' + ORGS.map(function (o) {
            return '<option value="' + o[0] + '"' + (o[0] === orgId ? ' selected' : '') + '>'
              + new Array(o[2] + 1).join('　') + esc(o[1]) + '</option>';
          }).join('') + '</select></span>',
        body: '<div id="rsRoot" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-rs-save>确定</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#rsRoot');
          function dz() { return d.enable ? '' : ' disabled'; }

          function frow(label, ctl, o) {
            o = o || {};
            return '<div class="el-form-item' + (o.required && d.enable ? ' is-required' : '') + '">'
              + '<label class="el-form-item__label">' + esc(label) + (o.tip ? UI.tipInfo(o.tip) : '') + '</label>'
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
          function select(k, opts, ph, attrs) {
            var cur = d[k] == null ? '' : String(d[k]);
            return '<select class="wz-sel" data-f="' + k + '" ' + (attrs || '') + '><option value="">' + esc(ph) + '</option>'
              + opts.map(function (o) {
                var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
                return '<option value="' + esc(v) + '"' + (cur === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
              }).join('') + '</select>';
          }
          function ckb(k, label, on, extra, dis) {
            return '<label class="wz-check"><input type="checkbox" data-ck="' + k + '"' + (on ? ' checked' : '')
              + (dis === undefined ? dz() : dis) + '><i></i>' + esc(label) + (extra || '') + '</label>';
          }
          function radio(k, v, label, tip) {
            return '<label class="wz-radio"><input type="radio" data-rd="' + k + '" name="rs-' + k + '" value="' + v + '"'
              + ((String(d[k]) === String(v)) ? ' checked' : '') + dz() + '><i></i>' + esc(label)
              + (tip ? UI.tipInfo(tip) : '') + '</label>';
          }

          function html() {
            var srvOpts = SRV.map(function (x) { return { v: x.id, t: x.name }; });
            var srvWays = (SRV.filter(function (x) { return x.id === d.authSrv; })[0] || {}).auth_way || [];
            var wayNames = (window.SEC_WAYS || []).filter(function (w) { return srvWays.indexOf(w.code) > -1; })
              .map(function (w) { return w.name; });
            /* 注册策略 */
            return '<div class="drawer-card"><div class="drawer-card-title">注册策略</div><div class="drawer-card-body">'
              + frow('开放自注册', ckb('enable', '开启', d.enable === 1, '', ''))
              + frow('绑定策略', '<div class="rs-stack">'
                + '<div class="rs-inline">' + ckb('limitAll', '限制同一用户最多注册', d.limitAll === 1)
                + '<input class="wz-inp rs-num" data-f="limitCount" maxlength="3" value="' + esc(d.limitCount) + '"'
                + (d.limitAll && d.enable ? '' : ' disabled') + '><span class="rs-txt">台设备</span>'
                + UI.tipInfo('用户设备包含PC设备和移动设备。') + '</div>'
                + ckb('limitAppoint', '限制指定用户绑定设备台数', d.limitAppoint === 1)
                + '<input class="wz-inp" data-f="appointUid" placeholder="请输入或选择例外用户ID"'
                + (d.limitAppoint && d.enable ? '' : ' disabled') + '>'
                + '<div class="rs-inline">'
                + '<input class="wz-inp" data-f="appointCount" maxlength="5" placeholder="请输入限制绑定设备台数（1~65535）" style="flex:1"'
                + (d.limitAppoint && d.enable ? '' : ' disabled') + '>'
                + '<button class="el-button el-button--primary"' + (d.limitAppoint && d.enable ? '' : ' disabled')
                + ' data-rs-add-user>新增</button></div>'
                + '<table class="rs-mini-table"><thead><tr><th style="width:34%">用户ID</th><th style="width:34%">用户名</th>'
                + '<th style="width:18%">设备数</th><th style="width:14%">操作</th></tr></thead><tbody>'
                + (d.appoint.length ? d.appoint.map(function (u, i) {
                  return '<tr><td>' + esc(u.uid) + '</td><td>' + esc(u.name) + '</td><td>' + u.count + '</td>'
                    + '<td><button class="el-button is-text is-danger-text"' + (d.enable ? '' : ' disabled')
                    + ' data-rs-del-user="' + i + '">删除</button></td></tr>';
                }).join('') : '<tr><td colspan="4" class="rs-empty">暂无限制用户</td></tr>')
                + '</tbody></table></div>')
              + frow('注册密钥', '<div class="rs-inline" style="width:100%">'
                + '<span class="rs-secret' + (d.enable ? '' : ' is-off') + '">' + esc(d.secret) + '</span>'
                + '<span class="rs-acts"><span class="ico' + (d.enable ? '' : ' is-off') + '" data-rs-refresh title="刷新">'
                + sagIcon('refresh', 18) + '</span><span class="ico' + (d.enable ? '' : ' is-off') + '" data-rs-copy title="复制">'
                + sagIcon('copy', 18) + '</span></span></div>')
              + frow('认证策略', select('authSrv', srvOpts, '请选择认证策略', dz()), { required: true })
              + frow('注册认证', '<div class="rs-stack">'
                + '<div class="rs-radios">' + radio('isAuth', 1, '单包用户认证') + radio('isAuth', 0, '敲门后用户认证') + '</div>'
                + (Number(d.isAuth) === 1
                  ? '<div class="id-way"><div class="id-way-grid" style="grid-template-columns:1fr 1fr 1fr">'
                    + (wayNames.length ? wayNames.map(function (w) {
                      return '<label class="wz-check"><input type="checkbox" data-ckm="' + esc(w) + '"'
                        + ((d.authMethods || []).indexOf(w) > -1 ? ' checked' : '') + dz() + '><i></i>' + esc(w) + '</label>';
                    }).join('') : '<div class="id-way-empty">请先选择认证策略</div>')
                    + '</div><div class="id-way-empty" style="margin-top:6px">请选择认证方式（仅支持用户名密码认证）</div></div>'
                  : '')
                + '</div>')
              + frow('二次认证', '<div class="rs-stack">'
                + (Number(d.isAuth) === 1 ? ckb('second', '开启二次认证', d.second === 1) : '')
                + select('secondMethod', SECOND, '请选择二次认证方式',
                  (d.enable && (Number(d.isAuth) === 0 || d.second === 1)) ? '' : ' disabled')
                + '</div>')
              + '</div></div>'

              /* 注册审批 */
              + '<div class="drawer-card"><div class="drawer-card-title">注册审批</div><div class="drawer-card-body">'
              + frow('审批方式', '<div class="rs-radios">'
                + radio('method', 0, '自动审批', '设备注册后，无需人工审批即可使用')
                + radio('method', 1, '人工审批', '设备注册后，需人工审批通过，才可使用，审核结果将会告知申请人。')
                + '</div>')
              + '</div></div>'

              /* 终端信息 */
              + '<div class="drawer-card"><div class="drawer-card-title">终端信息</div><div class="drawer-card-body">'
              + frow('终端分组', select('group', TERM_GROUPS.map(function (g) { return g.name; }), '请选择终端分组', dz()),
                { required: true, tip: '终端分组是终端归属的组别，不同分组下的终端管控策略不同。' })
              + frow('终端标识前缀', inpCount('prefix', '请输入终端标识前缀', 6, dz() + ' data-rs-prefix'), { required: true })
              + '<div class="rs-orgbar">' + ckb('orgAgent', '按组织机构设置终端信息', d.orgAgent === 1)
              + '<span class="rs-add' + (d.enable ? '' : ' is-off') + '" data-rs-add-org title="新增">'
              + sagIcon('plus', 18) + '</span></div>'
              + (d.orgGroups.length
                ? '<div class="rs-orglist">' + d.orgGroups.map(function (g, i) {
                  var dz2 = (d.enable && d.orgAgent) ? '' : ' disabled';
                  return '<div class="rs-org-item"><div class="h"><div class="rs-inline">'
                    + '<span class="rs-txt" style="width:100px">组织机构</span>'
                    + '<select class="wz-sel" style="width:180px" data-rs-ogg="' + i + '"' + dz2 + '>'
                    + ORGS.filter(function (o) { return o[0] !== 'org-1'; }).map(function (o) {
                      return '<option' + (o[1] === g.org ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
                    }).join('') + '</select></div>'
                    + '<span class="rs-ico' + ((d.enable && d.orgAgent) ? '' : ' is-off') + '" data-rs-del-org="' + i + '" title="删除">'
                    + sagIcon('del', 18) + '</span></div>'
                    + '<div class="b">'
                    + frow('终端分组', '<select class="wz-sel" data-rs-oggroup="' + i + '"' + dz2 + '>'
                      + '<option value="">请选择终端分组</option>'
                      + TERM_GROUPS.map(function (x) {
                        return '<option' + (x.name === g.group ? ' selected' : '') + '>' + esc(x.name) + '</option>';
                      }).join('') + '</select>')
                    + frow('终端标识前缀', '<span class="wz-inp-count"><input class="wz-inp" data-rs-ogpre="' + i
                      + '" maxlength="6" placeholder="请输入终端标识前缀" value="' + esc(g.prefix) + '"' + dz2 + '>'
                      + '<i class="wz-count">' + (g.prefix || '').length + '/6</i></span>')
                    + '</div></div>';
                }).join('') + '</div>'
                : '')
              + '</div></div>';
          }

          function bind() {
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              el.oninput = function () {
                var v = el.value;
                if (el.hasAttribute('data-rs-prefix')) v = v.replace(/[^a-zA-Z0-9]/g, '');
                if (v !== el.value) el.value = v;
                d[k] = v;
                var wrap = el.parentNode;
                if (wrap && wrap.classList && wrap.classList.contains('wz-inp-count')) {
                  var c = wrap.querySelector('.wz-count');
                  if (c) c.textContent = v.length + '/' + (el.getAttribute('maxlength') || '');
                }
              };
              el.onchange = function () { d[k] = el.value; };
              if (k === 'authSrv') {
                el.onchange = function () { d.authSrv = el.value; d.authMethods = []; d.secondMethod = ''; paint(); };
              }
            });
            root.querySelectorAll('[data-ck]').forEach(function (cb) {
              cb.onchange = function () {
                var k = cb.getAttribute('data-ck');
                if (k === 'enable') {
                  if (!cb.checked) {
                    cb.checked = true;
                    UI.confirm({
                      title: '关闭自注册', text: '关闭自注册将删除当前组织的注册策略，确认要关闭当前组织的自注册吗？',
                      okText: '确定', tone: 'danger',
                      onOk: function () { d.enable = 0; paint(); }
                    });
                    return;
                  }
                  d.enable = 1; paint(); return;
                }
                d[k] = cb.checked ? 1 : 0;
                paint();
              };
            });
            root.querySelectorAll('[data-rd]').forEach(function (rd) {
              rd.onchange = function () {
                var k = rd.getAttribute('data-rd');
                d[k] = Number(rd.value);
                if (k === 'isAuth') { d.authMethods = []; if (d.isAuth === 1) d.second = 1; }
                paint();
              };
            });
            root.querySelectorAll('[data-ckm]').forEach(function (cb) {
              cb.onchange = function () {
                var w = cb.getAttribute('data-ckm');
                d.authMethods = d.authMethods || [];
                if (cb.checked) { if (d.authMethods.indexOf(w) < 0) d.authMethods.push(w); }
                else d.authMethods = d.authMethods.filter(function (x) { return x !== w; });
              };
            });
            var addU = root.querySelector('[data-rs-add-user]');
            if (addU) addU.onclick = function () {
              var uid = (root.querySelector('[data-f="appointUid"]') || {}).value || '';
              var cnt = Number((root.querySelector('[data-f="appointCount"]') || {}).value || 0);
              if (!uid) return UI.toast('请选择用户', 'error');
              if (!(cnt >= 1 && cnt <= 65535)) return UI.toast('请输入1-65535之间的数字!', 'error');
              if (d.appoint.some(function (x) { return x.uid === uid; })) return UI.toast('该用户已存在', 'error');
              d.appoint.push({ uid: uid, name: uid === 'demo41' ? '张伟' : uid, count: cnt });
              paint();
            };
            root.querySelectorAll('[data-rs-del-user]').forEach(function (b) {
              b.onclick = function () {
                d.appoint.splice(+b.getAttribute('data-rs-del-user'), 1);
                paint();
              };
            });
            root.querySelectorAll('[data-rs-refresh]').forEach(function (b) {
              b.onclick = function () {
                if (!d.enable) return;
                UI.confirm({
                  title: '提示', text: '确认更新注册密钥吗？', okText: '确定',
                  onOk: function () {
                    d.secret = 'ZT-REG-' + String(Math.random()).slice(2, 6) + '-'
                      + String(Math.random()).slice(2, 6) + '-' + String(Date.now()).slice(-4);
                    UI.toast('注册密钥已更新', 'success');
                    paint();
                  }
                });
              };
            });
            root.querySelectorAll('[data-rs-copy]').forEach(function (b) {
              b.onclick = function () { if (d.enable) UI.toast('复制成功!', 'success'); };
            });
            root.querySelectorAll('[data-rs-add-org]').forEach(function (b) {
              b.onclick = function () {
                if (!d.enable) return;
                if (!d.orgAgent) return UI.toast('请先勾选「按组织机构设置终端信息」', 'warning');
                d.orgGroups.push({ org: '研发中心', group: '', prefix: '' });
                paint();
              };
            });
            root.querySelectorAll('[data-rs-del-org]').forEach(function (b) {
              b.onclick = function () {
                d.orgGroups.splice(+b.getAttribute('data-rs-del-org'), 1);
                if (!d.orgGroups.length) d.orgAgent = 0;
                paint();
              };
            });
            root.querySelectorAll('[data-rs-ogg]').forEach(function (sel) {
              sel.onchange = function () { d.orgGroups[+sel.getAttribute('data-rs-ogg')].org = sel.value; };
            });
            root.querySelectorAll('[data-rs-oggroup]').forEach(function (sel) {
              sel.onchange = function () { d.orgGroups[+sel.getAttribute('data-rs-oggroup')].group = sel.value; };
            });
            root.querySelectorAll('[data-rs-ogpre]').forEach(function (el) {
              el.oninput = function () {
                var i = +el.getAttribute('data-rs-ogpre');
                var v = el.value.replace(/[^a-zA-Z0-9]/g, '');
                if (v !== el.value) el.value = v;
                d.orgGroups[i].prefix = v;
                var c = el.parentNode.querySelector('.wz-count');
                if (c) c.textContent = v.length + '/6';
              };
            });
          }
          function paint() { root.innerHTML = html(); bind(); }
          paint();

          box.querySelector('[data-rs-org]').onchange = function () {
            orgId = this.value;
            d = regCfg(orgId);
            paint();
          };

          box.querySelector('[data-rs-save]').onclick = function () {
            if (d.enable) {
              if (!d.authSrv) return UI.toast('请选择认证策略', 'error');
              if (Number(d.isAuth) === 1 && !(d.authMethods || []).length) return UI.toast('请选择认证方式', 'error');
              if (d.second === 1 && !d.secondMethod) return UI.toast('请选择二次认证方式', 'error');
              if (!d.group) return UI.toast('请选择终端分组', 'error');
              if (!d.prefix) return UI.toast('请输入终端标识前缀', 'error');
              if (d.orgAgent === 1) {
                if (!d.orgGroups.length) return UI.toast('请添加组织机构信息', 'error');
                for (var i = 0; i < d.orgGroups.length; i++) {
                  if (!d.orgGroups[i].org) return UI.toast('组织机构信息不能为空', 'error');
                  if (!d.orgGroups[i].group || !d.orgGroups[i].prefix) {
                    return UI.toast('请补全组织机构下的终端分组与标识前缀', 'error');
                  }
                }
              }
            }
            delete d.appointUid;
            delete d.appointCount;
            UI.toast('保存成功', 'success');
            close();
            window.PAGES[ROUTE].render(host);
          };
        }
      });
    }

    var P = {
      S: { F: {}, page: 1, size: 10, tab: 'pending' },
      tabs: [{ k: 'pending', t: '待审批' }, { k: 'approved', t: '已审批' }],
      /* 筛选项按页签切换：待审批 3 项；已审批 6 项（多审批时间段 / 审批状态 / 审批人） */
      search: function () {
        var grp = { k: 'grp', type: 'select', ph: '终端分组', opts: TERM_GROUPS.map(function (g) { return g.name; }) };
        var reg = { k: 'time', type: 'daterange', ph: ['注册起始时间', '注册结束时间'] };
        if (P.S.tab !== 'approved') return [grp, reg, { k: 'uid', ph: '用户ID' }];
        return [grp, reg,
          { k: 'approval', type: 'daterange', ph: ['审批起始时间', '审批结束时间'] },
          { k: 'uid', ph: '用户ID' },
          { k: 'st', type: 'select', ph: '审批状态', opts: ['通过', '不通过'] },
          { k: 'approver', ph: '审批人' }];
      },
      cols: function () { return P.S.tab === 'approved' ? approvedCols : pendingCols; },
      rows: function () {
        return TERM_REGISTERS.filter(function (r) {
          return P.S.tab === 'approved' ? r.st !== '待审批' : r.st === '待审批';
        });
      },
      match: function (r, F) {
        if (F.grp && r.grp !== F.grp) return false;
        if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
        if (F.st && r.st !== F.st) return false;
        if (F.approver && (r.approver || '').indexOf(F.approver) < 0) return false;
        if (F.time && F.time[0] && (r.rt || '') < F.time[0]) return false;
        if (F.time && F.time[1] && (r.rt || '') > F.time[1]) return false;
        if (F.approval && F.approval[0] && (r.at || '') < F.approval[0]) return false;
        if (F.approval && F.approval[1] && (r.at || '') > F.approval[1]) return false;
        return true;
      },
      /* 研发 approvalTableButton：设置；待审批再加 同意 / 不同意（批量，按勾选） */
      extraBtn: function () {
        return '<button class="el-button el-button--primary" data-reg-set>设置</button>'
          + (P.S.tab === 'approved' ? ''
            : '<button class="el-button" data-reg-pass>同意</button>'
            + '<button class="el-button" data-reg-deny>不同意</button>');
      },
      /* 已审批无行操作（tableOperation 为空，sag-table 不渲染操作列） */
      noOps: function () { return P.S.tab === 'approved'; },
      rowOps: '<button class="el-button is-text" data-lp-op="pass">同意</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="deny">不同意</button>',
      opsW: 120, opsMax: 2
    };
    window.PAGES[ROUTE] = {
      title: '终端注册',
      render: function (host) {
        LP.listPage(host, P);

        function pickRows() {
          var out = [];
          host.querySelectorAll('tbody tr[data-row]').forEach(function (tr) {
            var cb = tr.querySelector('td.col-check .el-checkbox');
            if (cb && cb.classList.contains('is-checked') && tr.__lpRow) out.push(tr.__lpRow);
          });
          return out;
        }
        /* 研发 handleApproval：无勾选 → feedback.error(select_item_to_operate)
           → feedback.confirm(confirm_approve / confirm_reject) → 成功提示 */
        function approve(rows, pass) {
          if (!rows.length) return UI.toast('请选择要操作的项', 'error');
          UI.confirm({
            title: '提示',
            text: pass ? '【同意】当前终端记录自注册申请' : '【不同意】当前终端记录自注册申请',
            okText: '确定', tone: 'warn',
            onOk: function () {
              rows.forEach(function (r) {
                r.st = pass ? '通过' : '不通过';
                r.approver = 'demo55';
                r.at = '2026-12-13 10:20';
              });
              UI.toast(pass ? '已【同意】当前终端记录自注册申请' : '已【不同意】当前终端记录自注册申请', 'success');
              window.PAGES[ROUTE].render(host);
            }
          });
        }

        host.onclick = (function (prev) {
          return function (e) {
            var setB = e.target.closest('[data-reg-set]');
            if (setB) { regSetting(host); return; }
            var passB = e.target.closest('[data-reg-pass]');
            if (passB) { approve(pickRows(), true); return; }
            var denyB = e.target.closest('[data-reg-deny]');
            if (denyB) { approve(pickRows(), false); return; }

            var v = e.target.closest('[data-lp-op]');
            if (v && /pass|deny/.test(v.getAttribute('data-lp-op'))) {
              var r = LP.row(v);
              if (r) approve([r], v.getAttribute('data-lp-op') === 'pass');
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ============================ 认证策略 ============================ */
  (function () {
    var ROUTE = '/terminal/security/auth';
    var SVC = ['竹云零信任认证中心', '竹云IAM7.0', '竹云IAM6.9'];
    var cols = [
      { t: '策略名称', w: 180, render: function (r) { return esc(r.name); } },
      { t: '首序认证名称', w: 150, render: function (r) { return esc(r.c1 || '—'); }, raw: function (r) { return r.c1 || '—'; } },
      { t: '首序认证方式', w: 140, render: function (r) { return esc(r.w1 || '—'); }, raw: function (r) { return r.w1 || '—'; } },
      { t: '次序认证名称', w: 150, render: function (r) { return esc(r.c2 || '—'); }, raw: function (r) { return r.c2 || '—'; } },
      { t: '次序认证方式', w: 140, render: function (r) { return esc(r.w2 || '—'); }, raw: function (r) { return r.w2 || '—'; } },
      { t: '末序认证名称', w: 150, render: function (r) { return esc(r.c3 || '—'); }, raw: function (r) { return r.c3 || '—'; } },
      { t: '末序认证方式', w: 140, render: function (r) { return esc(r.w3 || '—'); }, raw: function (r) { return r.w3 || '—'; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      /* 研发此页无 sag-search（只有 column-setting 表格），不渲染筛选行 */
      cols: cols,
      rows: function () { return TERM_AUTH; },
      match: function (r, F) { return !F.name || r.name.indexOf(F.name) > -1; },
      addText: '新增',
      opsW: 110,
      edit: function (row, host) {
        /* SecurityAuthEdit.vue：4 张 DrawerCard
             基本信息（策略名称 / 认证服务）
             首序认证方式（认证方式 / 显示名称 / 登录有效期 / 显示条件 → 指定终端网络时出网络选择 + IP 表）
             次序认证方式（标题右侧开关；关闭时整组置灰）
             末序认证方式（同上）
           文案全部取 terminal.security.auth.* */
        /* 表格行只有 c1/w1… 三个次序，编辑时补齐表单字段（次序/末序开关、显示条件、免登录） */
        if (row) {
          row.en2 = row.c2 ? 1 : 0;
          row.en3 = row.c3 ? 1 : 0;
          row.cond1 = row.cond1 || '所有终端网络';
          row.cond2 = row.cond2 || '所有终端网络';
          row.cond3 = row.cond3 || '所有终端网络';
          row.nologin1 = row.nologin == null ? 1 : row.nologin;
          row.days1 = row.days1 || row.valid || '7天免登录';
          row.nologin2 = 1; row.nologin3 = 1;
          row.days2 = row.days2 || '7天免登录'; row.days3 = row.days3 || '7天免登录';
          row.ips1 = row.ips1 || []; row.ips2 = row.ips2 || []; row.ips3 = row.ips3 || [];
        }
        var WAYS = ['密码认证', '短信验证码', '扫码认证', 'OTP', '人脸识别', '数字证书'];
        var DAYS = ['1天免登录', '7天免登录', '30天免登录', '永久免登录'];
        var CONDS = ['所有终端网络', '指定终端网络'];
        /* 研发按接口返回的 type 判断 A_9002 / A_9013 才出「登录有效期」，原型按密码类方法名近似 */
        function needLogin(c) { return c === '密码认证' || c === '短信验证码'; }
        /* wayCard 在 fields 之外定义，frow / select 由 fields 注入 */
        var api = {};

        function ipTable(k) {
          var rows = api.d[k] || [];
          return '<table class="rs-mini-table" style="margin-top:12px"><thead><tr>'
            + '<th style="width:60px">序号</th><th>终端网络</th><th>网络分组</th><th style="width:80px">操作</th>'
            + '</tr></thead><tbody>'
            + (rows.length ? rows.map(function (x, i) {
              return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.net) + '</td><td>' + esc(x.grp) + '</td>'
                + '<td><button class="el-button is-text is-danger-text" data-auth-del="' + k + ':' + i + '">删除</button></td></tr>';
            }).join('') : '<tr><td colspan="4" class="rs-empty">暂无数据</td></tr>')
            + '</tbody></table>';
        }

        function wayCard(no, title, switchable) {
          var ck = 'c' + no, condK = 'cond' + no, nlK = 'nologin' + no, dayK = 'days' + no;
          var enK = 'en' + no;
          var off = switchable && !api.d[enK];
          var dis = off ? ' disabled' : '';
          var h = '<div class="drawer-card"><div class="drawer-card-title">' + esc(title);
          if (switchable) {
            /* 研发标题右侧 el-switch inline-prompt（中态对钩 / 关态叉） */
            h += '<span class="dc-head-r"><span class="el-switch' + (api.d[enK] ? ' is-on' : '')
              + '" data-auth-sw="' + enK + '"></span></span>';
          }
          h += '</div><div class="drawer-card-body">'
            + api.frow('认证方式', api.select(ck, WAYS, '请选择认证方式', dis), { required: no === 1 })
            + (api.d[ck] ? api.frow('显示名称', '<span class="auth-ro">'
              + esc(api.d['w' + no] || api.d[ck]) + '</span>') : '')
            + (needLogin(api.d[ck])
              ? api.frow('登录有效期', '<div class="auth-inline">'
                + '<label class="wz-check"><input type="checkbox" data-auth-nl="' + nlK + '"' + (api.d[nlK] ? ' checked' : '')
                + dis + '><i></i>开启，允许终端用户免登录</label>'
                + api.select(dayK, DAYS, '请选择用户免登录天数', (api.d[nlK] && !off) ? '' : ' disabled') + '</div>')
              : '')
            + api.frow('显示条件', api.select(condK, CONDS, '请选择显示条件', dis))
            + (api.d[condK] === '指定终端网络'
              ? '<div class="auth-ipsel"><select class="wz-sel" data-auth-net="' + no + '"' + dis + '>'
                + '<option value="">请选择终端网络</option>'
                + (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : [])
                  .map(function (n) { return '<option>' + esc(n.name) + '</option>'; }).join('')
                + '</select><button class="el-button el-button--primary" data-auth-add="' + no + '"' + dis + '>新增</button></div>'
                + ipTable('ips' + no)
              : '')
            + '</div></div>';
          return h;
        }

        LP.formDrawer({
          title: row ? '编辑策略' : '新增策略', width: 650,
          row: row,
          blank: {
            name: '', svc: '竹云零信任认证中心',
            c1: '', c2: '', c3: '', en2: 0, en3: 0,
            cond1: '所有终端网络', cond2: '所有终端网络', cond3: '所有终端网络',
            nologin1: 1, days1: '7天免登录', nologin2: 1, days2: '7天免登录', nologin3: 1, days3: '7天免登录',
            ips1: [], ips2: [], ips3: []
          },
          repaintOn: ['c1', 'c2', 'c3', 'cond1', 'cond2', 'cond3', 'en2', 'en3'],
          fields: function (dd, frow, input, select) {
            api.frow = frow; api.select = select; api.d = dd;
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('策略名称', input('name', '请输入策略名称', (dd.id ? ' disabled' : ' maxlength="20"')), { required: !dd.id })
              + frow('认证服务', select('svc', SVC, '请选择认证服务'), { required: true })
              + '</div></div>'
              + wayCard(1, '首序认证方式', false)
              + wayCard(2, '次序认证方式', true)
              + wayCard(3, '末序认证方式', true);
          },
          validate: function (dd) {
            if (!dd.name) return '请输入策略名称';
            if (!dd.svc) return '请选择认证服务';
            if (!dd.c1) return '请选择认证方式';
            var arr = [dd.c1, dd.en2 ? dd.c2 : '', dd.en3 ? dd.c3 : ''].filter(function (x) { return !!x; });
            if (arr.length !== new Set(arr).size) return '认证方式不能重复，请重新选择';
            return '';
          },
          mount: function (root, dd, paint) {
            /* 次序 / 末序认证方式：标题右侧开关 */
            root.querySelectorAll('[data-auth-sw]').forEach(function (sw) {
              sw.onclick = function () {
                var k = sw.getAttribute('data-auth-sw');
                dd[k] = dd[k] ? 0 : 1;
                paint();
              };
            });
            /* 登录有效期：勾选「开启，允许终端用户免登录」才可选天数 */
            root.querySelectorAll('[data-auth-nl]').forEach(function (cb) {
              cb.onchange = function () {
                dd[cb.getAttribute('data-auth-nl')] = cb.checked ? 1 : 0;
                paint();
              };
            });
            /* 指定终端网络：选网络 + 新增进 IP 表 */
            root.querySelectorAll('[data-auth-add]').forEach(function (btn) {
              btn.onclick = function () {
                var no = btn.getAttribute('data-auth-add');
                var sel = root.querySelector('[data-auth-net="' + no + '"]');
                var name = sel ? sel.value : '';
                if (!name) return UI.toast('请选择终端网络', 'error');
                var key = 'ips' + no;
                dd[key] = dd[key] || [];
                if (dd[key].some(function (x) { return x.net === name; })) return UI.toast('该终端网络已添加', 'error');
                var net = (typeof NET_NETWORKS !== 'undefined' ? NET_NETWORKS : []).filter(function (n) { return n.name === name; })[0] || {};
                dd[key].push({ net: name, grp: net.grp || '' });
                UI.toast('添加成功', 'success');
                paint();
              };
            });
            root.querySelectorAll('[data-auth-del]').forEach(function (btn) {
              btn.onclick = function () {
                var p = btn.getAttribute('data-auth-del').split(':');
                (dd[p[0]] || []).splice(+p[1], 1);
                paint();
              };
            });
          },
          save: function (dd) {
            /* 表格列：策略名称 / 首序认证名称 / 首序认证方式 / 次序… / 末序… */
            dd.w1 = dd.c1; dd.w2 = dd.en2 ? dd.c2 : ''; dd.w3 = dd.en3 ? dd.c3 : '';
            if (dd.id) {
              var i = TERM_AUTH.findIndex(function (x) { return x.id === dd.id; });
              if (i > -1) TERM_AUTH[i] = dd;
            } else { dd.id = 'ta-' + Date.now(); TERM_AUTH.unshift(dd); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = TERM_AUTH.length - 1; i >= 0; i--) if (ids.indexOf(TERM_AUTH[i].id) > -1) TERM_AUTH.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = { title: '认证策略', render: function (host) { LP.listPage(host, P); } };
  })();

  /* ============================ 流量限速 ============================ */
  (function () {
    var ROUTE = '/terminal/security/rate_limit';
    var cols = [
      { t: '策略名称', w: 180, render: function (r) { return esc(r.name); } },
      { t: '转发速率(KB/S)', w: 140, align: 'right', render: function (r) { return LP.num(r.fwd); }, raw: function (r) { return r.fwd; } },
      { t: '隧道速率(KB/S)', w: 140, align: 'right', render: function (r) { return LP.num(r.tun); }, raw: function (r) { return r.tun; } },
      { t: '触发动作', w: 110, render: function (r) { return LP.tag(r.action, r.action === '放行' ? 'success' : r.action === '丢弃' ? 'danger' : 'warning'); }, raw: function (r) { return r.action; } },
      { t: '是否提醒', w: 100, align: 'center', render: function (r) { return r.alert ? '是' : '否'; }, raw: function (r) { return r.alert ? '是' : '否'; } },
      { t: '策略描述', w: 260, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [{ k: 'name', ph: '策略名称' }, { k: 'desc', ph: '策略描述' }],
      cols: cols,
      rows: function () { return TERM_RATE; },
      match: function (r, F) {
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        if (F.desc && (r.desc || '').indexOf(F.desc) < 0) return false;
        return true;
      },
      addText: '新增',
      opsW: 110,
      edit: function (row, host) {
        if (row) {
          row.isLocal = row.fwd > 0 ? 1 : 0;
          row.localMax = row.fwd || '';
          row.isChannel = row.tun > 0 ? 1 : 0;
          row.channelMax = row.tun || '';
          row.alert = row.alert ? 1 : 0;
        }
        LP.formDrawer({
          title: row ? '编辑流量限速策略' : '新增流量限速策略', width: 650,
          row: row,
          blank: {
            name: '', desc: '', action: '阻塞', alert: 1,
            isLocal: 1, localMax: 2048, isChannel: 1, channelMax: 4096
          },
          /* RateLimitEdit.vue：4 张卡
               基本信息（策略名称 / 策略描述）
               执行效力（触发动作 + 动作说明气泡 + 触发动作时客户端提醒）
               透明代理限速（标题开关 → 最大限速(KB/S)）
               隧道传输限速（标题开关 → 最大速率(KB/S)） */
          fields: function (d, frow, input, select) {
            function speedCard(title, swKey, numKey, label, ph) {
              var off = !d[swKey];
              return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
                + '<span class="dc-head-r"><span class="el-switch' + (off ? '' : ' is-on') + '" data-rate-sw="'
                + swKey + '"></span></span></div><div class="drawer-card-body">'
                + frow(label, input(numKey, ph, ' maxlength="5"' + (off ? ' disabled' : '')), { required: true })
                + '</div></div>';
            }
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('策略名称', input('name', '请输入策略名称', (d.id ? ' disabled' : ' maxlength="20"')), { required: !d.id })
              + frow('策略描述', input('desc', '请输入策略描述', (d.id ? ' disabled' : ' maxlength="200"')))
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">执行效力</div><div class="drawer-card-body">'
              + frow('触发动作', select('action', ['阻塞', '丢弃', '放行'], '请选择触发动作')
                + UI.tipInfo('阻塞动作，客户端转发流量超过最大限速，流量请求将堆积等待，用户访问将出现卡顿现象。'
                  + '丢弃动作，客户端转发流量超多最大限速，客户端将丢弃超速请求，用户将无法访问应用。'
                  + '放行动作，客户端转发流量超多最大限速，客户端放行超速流量，但通知用户请求超过限速值，起到警示作用。'),
              { required: true })
              + frow('', '<label class="wz-check"><input type="checkbox" data-rate-alert' + (d.alert ? ' checked' : '')
                + '><i></i>触发动作时客户端提醒</label>')
              + '</div></div>'
              + speedCard('透明代理限速', 'isLocal', 'localMax', '最大限速(KB/S)', '请输入最大限速(KB/S)')
              + speedCard('隧道传输限速', 'isChannel', 'channelMax', '最大速率(KB/S)', '请输入最大速率(KB/S)');
          },
          mount: function (root, d, paint) {
            root.querySelectorAll('[data-rate-sw]').forEach(function (sw) {
              sw.onclick = function () {
                var k = sw.getAttribute('data-rate-sw');
                d[k] = d[k] ? 0 : 1;
                paint();
              };
            });
            var al = root.querySelector('[data-rate-alert]');
            if (al) al.onchange = function () { d.alert = al.checked ? 1 : 0; };
          },
          validate: function (d) {
            if (!d.name) return '请输入策略名称';
            if (!d.action) return '请选择触发动作';
            if (d.isLocal && (!/^\d+$/.test(String(d.localMax)) || +d.localMax <= 0)) {
              return '请输入最大限速';
            }
            if (d.isChannel && (!/^\d+$/.test(String(d.channelMax)) || +d.channelMax <= 0)) {
              return '请输入最大速率';
            }
            return '';
          },
          save: function (d) {
            d.fwd = d.isLocal ? Number(d.localMax) : '';
            d.tun = d.isChannel ? Number(d.channelMax) : '';
            if (d.id) {
              var i = TERM_RATE.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) TERM_RATE[i] = d;
            } else { d.id = 'trl-' + Date.now(); TERM_RATE.unshift(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = TERM_RATE.length - 1; i >= 0; i--) if (ids.indexOf(TERM_RATE[i].id) > -1) TERM_RATE.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = { title: '流量限速', render: function (host) { LP.listPage(host, P); } };
  })();

  /* ============================ 基线策略 ============================
     事实源：views/Terminal/Security/Check/index.vue
       左：基线策略分类（AS_1000 基础防护 / AS_2000 软件合规 / AS_3000 进程合规，带启用开关）
       右：基础防护 = 表单（BasicProtect.vue）；软件合规 / 进程合规 = 清单表格（ApplicationProtect.vue）
     ================================================================ */
  (function () {
    var ROUTE = '/terminal/security/check';
    var OS = ['Windows', 'MacOS', '信创桌面'];
    var S = { cls: 'AS_1000', os: 'Windows', soft: {}, proc: {} };

    function clsOf(code) {
      return TERM_CHECK_CLASS.filter(function (c) { return c.code === code; })[0] || TERM_CHECK_CLASS[0];
    }

    /* 基础防护表单（BasicProtect.vue）：三态单选 1 必须运行 / 2 禁止运行 / 0 不限制 */
    function basicHtml() {
      var d = TERM_CHECK_BASIC;
      function ratio(k, opts) {
        return '<span class="lp-ratio" data-ratio="' + k + '" data-value="' + d[k] + '">'
          + opts.map(function (o) {
            return '<span class="lp-ratio-item' + (+d[k] === o[1] ? ' is-active' : '') + '" data-v="' + o[1] + '">' + o[0] + '</span>';
          }).join('') + '</span>';
      }
      function sw(k, on, off) {
        return '<span class="lp-switch' + (+d[k] ? ' is-on' : '') + '" data-sw="' + k + '"><i></i><em>'
          + (+d[k] ? (on || '开启') : (off || '关闭')) + '</em></span>';
      }
      /* 两张卡各自带一个 primary plain「保存」（BasicProtect.vue：AS_1001 / AS_1002） */
      function saveFoot(code) {
        return '<div class="chk-card-foot"><button class="el-button el-button--primary is-plain" data-chk-save="'
          + code + '">保存</button></div>';
      }
      return '<div class="lp-cfg"><div class="drawer-card"><div class="drawer-card-title">防火墙和杀毒软件运行检查</div>'
        + '<div class="drawer-card-body">'
        + '<div class="lp-cfg-row"><label>防火墙软件</label><div>' + ratio('firewallRule', [['必须运行', 1], ['禁止运行', 2]]) + '</div></div>'
        + '<div class="lp-cfg-row"><label>网络防护</label><div>开启域网络防护 ' + sw('domain', '已开启', '已关闭')
        + ' &nbsp; 开启专用网络防护 ' + sw('privateNet', '已开启', '已关闭')
        + ' &nbsp; 开启公共网络防护 ' + sw('publicNet', '已开启', '已关闭') + '</div></div>'
        + '<div class="lp-cfg-row"><label>杀毒软件</label><div>' + ratio('antivirusRule', [['必须运行', 1], ['禁止运行', 2]])
        + ' &nbsp; 设置自动更新病毒库 ' + sw('autoUpdateDb', '已开启', '已关闭') + '</div></div>'
        + saveFoot('AS_1001')
        + '</div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">EDR基线合规</div><div class="drawer-card-body">'
        + '<div class="lp-cfg-row"><label>基线检查</label><div>' + sw('edrBaseline', '已开启', '已关闭') + '</div></div>'
        + '<div class="lp-cfg-row"><label>检查不通过</label><div>' + sw('edrForbid', '已开启', '已关闭')
        + ' <span class="lp-cfg-tip">竹云EDR检查不通过，禁止终端设备接入</span></div></div>'
        + saveFoot('AS_1002')
        + '</div></div></div>';
    }

    /* 软件清单 / 进程清单表格（ApplicationProtect.vue：序号 / 名称 / 描述 / 标识 / 检查 / 规则 / 创建时间） */
    function listTable(kind) {
      var isSoft = kind === 'soft';
      var all = isSoft ? TERM_SOFT_LIST : TERM_PROC_LIST;
      var st = isSoft ? S.soft : S.proc;
      var rows = all.filter(function (r) { return r.os === S.os; });
      var cols = isSoft
        ? [{ t: '软件名称', w: 160, k: 'name' }, { t: '软件描述', w: 200, k: 'desc' },
          { t: '应用标识', w: 190, k: 'appId', mono: true }, { t: '安装检查', w: 120, k: 'install', tag: true },
          { t: '安装检查规则', w: 220, k: 'rule' }, { t: '创建时间', w: 140, k: 'ctime' }]
        : [{ t: '进程名称', w: 160, k: 'name' }, { t: '进程描述', w: 200, k: 'desc' },
          { t: '进程标识', w: 190, k: 'pid', mono: true }, { t: '进程检查规则', w: 220, k: 'rule' },
          { t: '进程检查', w: 120, k: 'check', tag: true }, { t: '创建时间', w: 140, k: 'ctime' }];
      var totalW = 60 + cols.reduce(function (n, c) { return n + c.w; }, 0) + 110;
      var h = '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
        + '<button class="el-button el-button--primary" data-chk-add="' + kind + '">' + (isSoft ? '新增应用软件' : '新增进程') + '</button>'
        + '<button class="el-button" data-chk-del="' + kind + '">删除</button>'
        + '</div><div class="sag-table-actions-right">'
        + '<span class="lp-tb-hint">' + (isSoft ? '软件清单' : '进程清单') + '：' + rows.length + ' 项</span></div></div>';
      h += '<div class="sag-table-content"><table class="el-table is-fixed-layout is-wide" style="width:' + totalW + 'px"><colgroup>'
        + '<col style="width:60px">' + cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('')
        + '<col style="width:110px"></colgroup><thead><tr>'
        + '<th class="el-table__cell">序号</th>'
        + cols.map(function (c) { return '<th class="el-table__cell">' + c.t + '</th>'; }).join('')
        + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
      if (!rows.length) {
        h += '<tr><td class="el-table__cell el-table__empty" colspan="' + (cols.length + 2) + '">'
          + '<img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
      }
      rows.forEach(function (r, i) {
        h += '<tr data-chk-row="' + kind + ':' + r.id + '"><td class="el-table__cell">' + (i + 1) + '</td>'
          + cols.map(function (c) {
            var v = r[c.k];
            var inner = c.mono ? LP.mono(v) : c.tag
              ? LP.tag(v, /禁止/.test(v) ? 'danger' : /必须/.test(v) ? 'success' : 'info')
              : LP.ell(v || '');
            return '<td class="el-table__cell">' + inner + '</td>';
          }).join('')
          + '<td class="el-table__cell col-actions">'
          + '<button class="el-button is-text" data-chk-edit="' + kind + ':' + r.id + '">编辑</button>'
          + '<button class="el-button is-text is-danger-text" data-chk-rm="' + kind + ':' + r.id + '">删除</button>'
          + '</td></tr>';
      });
      return h + '</tbody></table></div>';
    }

    function bodyHtml() {
      if (S.cls === 'AS_1000') return basicHtml();
      return '<div class="lp-cfg-head"><span class="lp-cfg-label">操作系统</span>'
        + '<span class="el-select" data-chk-os data-value="' + S.os + '"><span class="el-select__wrapper">'
        + '<span class="el-select__placeholder has-value">' + S.os + '</span>'
        + '<span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span></div>'
        + listTable(S.cls === 'AS_2000' ? 'soft' : 'proc');
    }

    function render(host) {
      var c = clsOf(S.cls);
      var h = '<div class="md-layout"><div class="chk-left"><div class="chk-left-head">基线策略</div>'
        + '<div class="chk-left-body">';
      TERM_CHECK_CLASS.forEach(function (it) {
        h += '<div class="chk-item' + (S.cls === it.code ? ' is-active' : '') + '" data-chk-cls="' + it.code + '">'
          + '<div class="chk-item-ic' + (it.enable ? ' is-on' : '') + '">' + sagIcon(it.enable ? 'security-on' : 'security-off', 26) + '</div>'
          + '<div class="chk-item-main"><div class="chk-item-t">' + esc(it.name) + '</div>'
          + '<div class="chk-item-d">' + esc(it.desc) + '</div>'
          + '<div class="chk-item-sw"><span class="lp-switch' + (it.enable ? ' is-on' : '') + '" data-chk-en="' + it.code
          + '"><i></i><em>' + (it.enable ? '启用' : '禁用') + '</em></span></div></div></div>';
      });
      h += '</div></div><div class="md-right"><div class="chk-right-head">' + esc(c.name) + '</div>' + bodyHtml() + '</div></div>';
      host.innerHTML = h;

      host.querySelectorAll('[data-chk-cls]').forEach(function (n) {
        n.onclick = function () { S.cls = n.getAttribute('data-chk-cls'); render(host); };
      });
      host.querySelectorAll('[data-chk-en]').forEach(function (n) {
        n.onclick = function (e) {
          e.stopPropagation();
          var code = n.getAttribute('data-chk-en');
          var it = clsOf(code);
          it.enable = it.enable ? 0 : 1;
          UI.toast(it.name + (it.enable ? ' 已启用' : ' 已禁用'), 'success');
          render(host);
        };
      });
      /* 基础防护表单交互 */
      host.querySelectorAll('[data-ratio]').forEach(function (g) {
        g.querySelectorAll('[data-v]').forEach(function (b) {
          b.onclick = function () {
            TERM_CHECK_BASIC[g.getAttribute('data-ratio')] = +b.getAttribute('data-v');
            render(host);
          };
        });
      });
      host.querySelectorAll('[data-sw]').forEach(function (n) {
        n.onclick = function () {
          var k = n.getAttribute('data-sw');
          TERM_CHECK_BASIC[k] = TERM_CHECK_BASIC[k] ? 0 : 1;
          render(host);
        };
      });
      var saves = host.querySelectorAll('[data-chk-save]');
      saves.forEach(function (b) { b.onclick = function () { UI.toast('保存成功', 'success'); }; });

      /* 软件 / 进程清单 */
      var osSel = host.querySelector('[data-chk-os]');
      if (osSel) osSel.onclick = function () {
        var opts = OS.map(function (o) {
          return '<div class="lp-opt' + (o === S.os ? ' is-active' : '') + '" data-pick="' + o + '">' + o + '</div>';
        }).join('');
        UI.dialog({
          title: '选择操作系统', width: 360,
          body: '<div class="lp-optlist">' + opts + '</div>',
          footer: '<button class="el-button" data-act="cancel">取消</button>',
          onOk: function () { return false; },
          after: function (box, close) {
            box.querySelectorAll('[data-pick]').forEach(function (n) {
              n.onclick = function () { S.os = n.getAttribute('data-pick'); close(); render(host); };
            });
          }
        });
      };
      var kindNow = S.cls === 'AS_2000' ? 'soft' : 'proc';
      function rowOf(key) {
        var parts = key.split(':');
        var arr = parts[0] === 'soft' ? TERM_SOFT_LIST : TERM_PROC_LIST;
        return { arr: arr, row: arr.filter(function (x) { return x.id === parts[1]; })[0] };
      }
      var add = host.querySelector('[data-chk-add]');
      if (add) add.onclick = function () { editRow(kindNow, null); };
      host.querySelectorAll('[data-chk-edit]').forEach(function (b) {
        b.onclick = function () { editRow(kindNow, rowOf(b.getAttribute('data-chk-edit')).row); };
      });
      host.querySelectorAll('[data-chk-rm]').forEach(function (b) {
        b.onclick = function () {
          var it = rowOf(b.getAttribute('data-chk-rm'));
          UI.confirm({
            title: '删除确认', text: '确认删除「' + esc(it.row.name) + '」？', okText: '删除', tone: 'danger',
            onOk: function () {
              it.arr.splice(it.arr.indexOf(it.row), 1);
              UI.toast('删除成功', 'success');
              render(host);
            }
          });
        };
      });
      var dl = host.querySelector('[data-chk-del]');
      if (dl) dl.onclick = function () { UI.toast('请先勾选要删除的记录', 'warning'); };

      function editRow(kind, row) {
        var isSoft = kind === 'soft';
        var blank = isSoft
          ? { os: S.os, name: '', desc: '', appId: '', install: '必须安装', rule: '', ctime: '' }
          : { os: S.os, name: '', desc: '', pid: '', rule: '', check: '必须运行', ctime: '' };
        LP.formDrawer({
          title: (row ? '编辑' : '新增') + (isSoft ? '应用软件' : '进程'), cardTitle: isSoft ? '软件清单' : '进程清单',
          row: row, blank: blank,
          fields: function (d, frow, input, select) {
            return frow('操作系统', select('os', OS, '请选择操作系统'), { required: true })
              + frow(isSoft ? '软件名称' : '进程名', input('name', '请输入名称'), { required: true })
              + frow('描述', input('desc', '请输入描述'))
              + frow(isSoft ? '应用标识' : '进程标识', input(isSoft ? 'appId' : 'pid', '请输入标识'), { required: true })
              + (isSoft
                ? frow('安装检查', select('install', ['必须安装', '禁止安装', '不限制'], '请选择安装检查'))
                : frow('进程检查', select('check', ['必须运行', '禁止运行', '不限制'], '请选择进程检查')))
              + frow(isSoft ? '安装检查规则' : '进程检查规则', input('rule', '请输入检查规则'));
          },
          validate: function (d) {
            if (!d.name) return '请输入名称';
            if (!(isSoft ? d.appId : d.pid)) return '请输入标识';
            return '';
          },
          save: function (d) {
            var arr = isSoft ? TERM_SOFT_LIST : TERM_PROC_LIST;
            if (d.id) {
              var i = arr.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) arr[i] = d;
            } else {
              d.id = (isSoft ? 'tsf-' : 'tpr-') + Date.now();
              d.ctime = '2026-12-12 17:05';
              arr.unshift(d);
            }
          },
          after: function () { render(host); }
        });
      }
    }

    window.PAGES[ROUTE] = { title: '基线策略', render: render };
  })();

  /* ============================ 应用合规 ============================ */
  (function () {
    var ROUTE = '/terminal/security/app_check';
    var OS = ['Windows', 'MacOS', 'Linux', '信创桌面', 'Android', 'IOS'];
    var cols = [
      { t: '操作系统', w: 110, render: function (r) { return LP.tag(r.os, 'info'); }, raw: function (r) { return r.os; } },
      { t: '应用程序', w: 150, render: function (r) { return esc(r.name); } },
      { t: '应用描述', w: 220, render: function (r) { return LP.ell(r.desc); }, raw: function (r) { return r.desc; } },
      { t: '应用标识', w: 190, render: function (r) { return LP.mono(r.appId); }, raw: function (r) { return r.appId; } },
      { t: '安装检查规则', w: 200, render: function (r) { return LP.ell(r.installRule || '—'); }, raw: function (r) { return r.installRule || '—'; } },
      { t: '运行检查规则', w: 200, render: function (r) { return LP.ell(r.runRule || '—'); }, raw: function (r) { return r.runRule || '—'; } },
      { t: '安装检查', w: 110, render: function (r) { return LP.tag(r.install, r.install === '禁止安装' ? 'danger' : r.install === '必须安装' ? 'success' : 'info'); }, raw: function (r) { return r.install; } },
      { t: '进程检查', w: 110, render: function (r) { return LP.tag(r.run, r.run === '禁止运行' ? 'danger' : r.run === '必须运行' ? 'success' : 'info'); }, raw: function (r) { return r.run; } },
      { t: '策略效力', w: 110, render: function (r) { return LP.tag(r.effect, r.effect === '禁止接入' ? 'danger' : 'success'); }, raw: function (r) { return r.effect; } },
      { t: '事件预警', w: 100, align: 'center', render: function (r) { return '<span class="lp-alarm ' + (r.warn ? 'is-on' : '') + '">' + sagIcon('alarm', 18) + '</span>'; }, raw: function (r) { return r.warn ? '开启' : '关闭'; } }
    ];
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 'os', type: 'select', ph: 'OS平台', opts: ['Windows', 'MacOS', '信创桌面'] },
        { k: 'install', type: 'select', ph: '安装检查策略', opts: ['必须安装', '禁止安装', '不限制'] },
        { k: 'run', type: 'select', ph: '运行检查策略', opts: ['必须运行', '禁止运行', '不限制'] },
        { k: 'effect', type: 'select', ph: '策略效力', opts: ['允许接入', '禁止接入'] },
        { k: 'name', ph: '应用程序名称' }
      ],
      cols: cols,
      rows: function () { return TERM_APPCHECK; },
      match: function (r, F) {
        if (F.os && r.os !== F.os) return false;
        if (F.install && r.install !== F.install) return false;
        if (F.run && r.run !== F.run) return false;
        if (F.effect && r.effect !== F.effect) return false;
        if (F.name && r.name.indexOf(F.name) < 0) return false;
        return true;
      },
      addText: '新增',
      opsW: 110,
      edit: function (row, host) {
        /* 列表列是中文文案，表单里是 ratio 数值，编辑时反查 */
        if (row) {
          var IL = ['不限制', '必须安装', '禁止安装'];
          var RL = ['不限制', '必须运行', '禁止运行'];
          row.installLimit = Math.max(0, IL.indexOf(row.install));
          row.runLimit = Math.max(0, RL.indexOf(row.run));
          row.effect = row.effect === '禁止接入' ? 1 : 2;
        }
        LP.formDrawer({
          title: row ? '编辑合规应用' : '新增合规应用', width: 500,
          row: row,
          blank: {
            name: '', desc: '', appId: '', os: 'Windows',
            installLimit: 0, installRule: '', runLimit: 0, runRule: '', effect: 1
          },
          /* AppCheckEdit.vue：3 张卡（基本信息 / 可信检查 / 策略效力），抽屉默认 500 宽 */
          fields: function (d, frow, input, select) {
            function ratio(k, opts) {
              return '<div class="lp-ratio">' + opts.map(function (o) {
                return '<label class="wz-radio"><input type="radio" name="ac-' + k + '" data-ac-ratio="' + k
                  + '" value="' + o.v + '"' + (String(d[k]) === String(o.v) ? ' checked' : '') + '><i></i>'
                  + esc(o.t) + '</label>';
              }).join('') + '</div>';
            }
            return '<div class="drawer-card"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
              + frow('应用名称', input('name', '请输入应用名称', (d.id ? ' disabled' : '')), { required: !d.id })
              + frow('应用描述', input('desc', '请输入应用描述'))
              + frow('应用标识', input('appId', '请输入应用标识'), { required: true })
              + frow('操作系统', select('os', OS, '请选择终端OS平台'), { required: true })
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">可信检查</div><div class="drawer-card-body">'
              + frow('应用安装', ratio('installLimit', [{ v: 1, t: '必须安装' }, { v: 2, t: '禁止安装' }, { v: 0, t: '不限制' }])
                + input('installRule', '请设置安装检查规则'))
              + frow('应用运行', ratio('runLimit', [{ v: 1, t: '必须运行' }, { v: 2, t: '禁止运行' }, { v: 0, t: '不限制' }])
                + input('runRule', '请设置运行检查规则'))
              + '</div></div>'
              + '<div class="drawer-card"><div class="drawer-card-title">策略效力</div><div class="drawer-card-body">'
              + frow('可信检查', '<div class="ac-effect">'
                + '<div class="ac-effect-desc">客户端检查终端应用合规情况，不合规时执行以下策略/效力：</div>'
                + ratio('effect', [{ v: 1, t: '禁止接入，提示用户修复问题，断开当前连接' },
                  { v: 2, t: '允许接入，提示用户修复问题，生成染色标签' }])
                + '</div>')
              + '</div></div>';
          },
          mount: function (root, d, paint) {
            root.querySelectorAll('[data-ac-ratio]').forEach(function (rd) {
              rd.onchange = function () { d[rd.getAttribute('data-ac-ratio')] = Number(rd.value); paint(); };
            });
          },
          validate: function (d) {
            /* AppCheckEdit.vue rules：name / app_id / operation / description 必填；
               install_limit=1（必须安装）必须有安装检查规则，run_limit=1（必须运行）必须有运行检查规则 */
            if (!d.name) return '请输入应用名称';
            if (!d.desc) return '请输入应用描述';
            if (!d.appId) return '请输入应用标识';
            if (!d.os) return '请选择终端OS平台';
            if (+d.installLimit === 1 && !d.installRule) return '请设置安装检查规则';
            if (+d.runLimit === 1 && !d.runRule) return '请设置运行检查规则';
            return '';
          },
          save: function (d) {
            var IL = ['不限制', '必须安装', '禁止安装'];
            var RL = ['不限制', '必须运行', '禁止运行'];
            d.install = IL[+d.installLimit || 0];
            d.run = RL[+d.runLimit || 0];
            d.effect = +d.effect === 1 ? '禁止接入' : '允许接入';
            if (d.id) {
              var i = TERM_APPCHECK.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) TERM_APPCHECK[i] = d;
            } else { d.id = 'tac-' + Date.now(); TERM_APPCHECK.unshift(d); }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = TERM_APPCHECK.length - 1; i >= 0; i--) if (ids.indexOf(TERM_APPCHECK[i].id) > -1) TERM_APPCHECK.splice(i, 1);
      }
    };
    window.PAGES[ROUTE] = { title: '应用合规', render: function (host) { LP.listPage(host, P); } };
  })();

  /* ============================ SPA策略（单例配置页） ============================
     事实源：views/Terminal/Security/AgentSpa/index.vue
       顶部右侧一个 primary plain「保存」按钮；两张 DrawerCard：
         SPA防爆破设置：终端策略（勾选 + 2 个输入框 + 自动封禁提示 + 立即前往链接）
                       IP策略（同上 + sag-resource-tip 警示 + 安全通知设置提示）
         SPA连接安全设置：心跳连接 / 智能断开 / 单包响应
       句子文案逐字取 terminal.security.agent_spa.*
     ================================================================ */
  (function () {
    var ROUTE = '/terminal/security/agent_spa';
    var CFG_KEY = 'TERM_SPA_SAVED';

    function render(host) {
      var d = window.TERM_SPA;
      /* AgentSpa/index.vue：封禁信息 → /strategy/network/risk_ip；安全通知设置 → /system/setting/notify */
      function link(text, route) {
        return '<span class="spa-link" data-spa-link="' + esc(route) + '">' + esc(text) + '</span>';
      }
      function sw(k) {
        return '<label class="wz-check"><input type="checkbox" data-spa="' + k + '"'
          + (d[k] ? ' checked' : '') + '><i></i></label>';
      }
      function num(k, min) {
        return '<input class="wz-inp spa-num" type="number" min="' + (min || 1) + '" data-spa-f="' + k
          + '" value="' + esc(d[k]) + '"' + (d.spaTouched ? '' : '') + '>';
      }
      function tip(text, warn) {
        return '<div class="sag-resource-tip' + (warn ? ' is-warning' : '') + '"><span class="sag-resource-tip-icon">'
          + sagIcon(warn ? 'warning' : 'info', 16) + '</span><div class="sag-resource-tip-content">' + esc(text) + '</div></div>';
      }
      function row(label, body) {
        return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
          + '<div class="el-form-item__content">' + body + '</div></div>';
      }

      host.innerHTML = '<div class="st-single"><div class="lp-cfg spa-page">'
        + '<div class="spa-actions"><button class="el-button el-button--primary is-plain" data-spa-save>保存</button></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">SPA防爆破设置</div><div class="drawer-card-body">'
        /* 终端策略 */
        + row('终端策略', '<div class="spa-line">' + sw('agentOn') + '同一终端于' + num('agentWin')
          + '秒的时间窗口内，累计在统一IP下连续敲门' + num('agentTimes') + '次，触发安全预警阈值。</div>'
          + '<div class="spa-hint">系统将自动封禁，可前往智能封禁模块查看封禁信息，' + link('立即前往', '/strategy/network/risk_ip') + '</div>')
        /* IP策略 */
        + row('IP策略', '<div class="spa-line">' + sw('ipOn') + '同一IP于' + num('ipWin')
          + '秒的时间窗口内，累计连续敲门' + num('ipTimes') + '次，触发安全预警阈值。</div>'
          + '<div class="spa-hint">系统将自动封禁，可前往智能封禁模块查看封禁信息，' + link('立即前往', '/strategy/network/risk_ip') + '</div>'
          + tip('IP策略须谨慎开启，当多终端共用同一网络出口，对该IP的封禁操作将直接影响所有关联终端，存在大规模业务中断风险。', true)
          + '<div class="spa-hint spa-hint--24">安全通知设置，可前往消息通知设置通知用户、模板及通知方式，' + link('立即前往', '/system/setting/notify') + '</div>')
        + '</div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">SPA连接安全设置</div><div class="drawer-card-body">'
        + row('心跳连接', '<div class="spa-line">控制通道心跳连接安全，心跳间隔' + num('hbInterval', 10)
          + '（10-600）秒，最大丢包数' + num('hbLoss') + '（1-10）个范围内才可保持连接，否则将自动断开连接。</div>'
          + tip('控制通道连接检查周期 = 心跳间隔 × 最大丢包数。修改后需客户端重新连接生效。'))
        + row('智能断开', '<div class="spa-line">终端连接安全，终端在智能连接模式下，流量检查周期' + num('smartMin')
          + '（1-1440）分钟，在此周期时间内未检查到保护应用访问流量，将自动断开连接。</div>')
        + row('单包响应', '<label class="wz-check"><input type="checkbox" data-spa="singleResp"'
          + (d.singleResp ? ' checked' : '') + '><i></i>'
          + '启用后，SPA连接校验失败时将反馈具体错误类型（如密钥/账号/密码问题），提升用户排错体验。</label>')
        + '</div></div></div></div>';

      var page = host.querySelector('.spa-page');

      /* 开关联动：未勾选时两个输入框 disabled（研发 :disabled="!xxx_enable"） */
      function syncDisabled() {
        [['agentOn', 'agentWin'], ['agentOn', 'agentTimes'], ['ipOn', 'ipWin'], ['ipOn', 'ipTimes']].forEach(function (pair) {
          var on = !!d[pair[0]];
          var el = page.querySelector('[data-spa-f="' + pair[1] + '"]');
          if (el) el.disabled = !on;
        });
      }

      page.querySelectorAll('[data-spa]').forEach(function (cb) {
        cb.onchange = function () {
          d[cb.getAttribute('data-spa')] = cb.checked ? 1 : 0;
          syncDisabled();
        };
      });
      page.querySelectorAll('[data-spa-f]').forEach(function (el) {
        el.oninput = function () { d[el.getAttribute('data-spa-f')] = el.value; };
      });
      page.querySelectorAll('[data-spa-link]').forEach(function (l) {
        l.onclick = function () { goRoute(l.getAttribute('data-spa-link')); };
      });
      syncDisabled();

      page.querySelector('[data-spa-save]').onclick = function () {
        var nums = ['agentWin', 'agentTimes', 'ipWin', 'ipTimes', 'hbInterval', 'hbLoss', 'smartMin'];
        for (var i = 0; i < nums.length; i++) {
          if (!/^\d+$/.test(String(d[nums[i]]))) return UI.toast('请输入整数', 'error');
        }
        if (+d.hbInterval < 10 || +d.hbInterval > 600) return UI.toast('请输入大于0的整数数字格式', 'error');
        if (+d.hbLoss < 1 || +d.hbLoss > 10) return UI.toast('请输入大于0的整数数字格式', 'error');
        if (+d.smartMin < 1 || +d.smartMin > 1440) return UI.toast('请输入大于0的整数数字格式', 'error');
        nums.forEach(function (k) { d[k] = Number(d[k]); });
        window[CFG_KEY] = JSON.parse(JSON.stringify(d));
        UI.toast('保存成功', 'success');
      };
    }

    window.PAGES[ROUTE] = { title: 'SPA策略', render: render };
  })();
})();
