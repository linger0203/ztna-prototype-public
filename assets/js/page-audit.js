/* ==========================================================================
   审计模块（1.8.4.0 复刻）
   路由与事实源：
     /audit/alarm/index            Audit/Alarm/index.vue
     /audit/safety/security        Audit/Safety/Security/index.vue
     /audit/safety/data_masking    Audit/Safety/DataMasking/index.vue
     /audit/auth/terminal          Audit/Auth/Terminal/index.vue
     /audit/auth/user              Audit/Auth/User/index.vue
     /audit/auth/strategy          Audit/Auth/Strategy/index.vue
     /audit/session/terminal       Audit/Session/Terminal/index.vue
     /audit/session/user           Audit/Session/User/index.vue
     /audit/flow/application       Audit/Flow/Application/index.vue
     /audit/flow/mail_send         Audit/Flow/MailSend/index.vue
     /audit/flow/mail_receive      Audit/Flow/MailReceive/index.vue
     /audit/flow/api               Audit/Flow/Api/index.vue
     /audit/flow/mcp               Audit/Flow/Mcp/index.vue
   （/audit/flow/operation 在 page-op-log.js，路径与展示以 1.8.4 为准）
   文案：public/locales/zh-CN/audit.json
   ========================================================================== */
(function () {
  var esc = LP.esc;

  /* 日志页统一骨架：搜索 + 导出 + 表格 + 分页，无新增无勾选 */
  function logPage(route, cfg) {
    var S = { F: {}, page: 1, size: 10 };
    var P = {
      S: S,
      search: cfg.search,
      cols: cfg.cols,
      rows: function () { return cfg.rows; },
      match: cfg.match || function (r, F) {
        for (var k in F) {
          if (!F[k]) continue;
          var v = r[k];
          if (v == null) return false;
          if (String(v).indexOf(F[k]) < 0 && String(v) !== F[k]) return false;
        }
        return true;
      },
      noSelect: true,
      noOps: cfg.ops === false,
      rowOps: cfg.rowOps,
      exportBtn: true,
      empty: '暂无数据'
    };
    window.PAGES[route] = {
      title: cfg.title,
      render: function (host) { LP.listPage(host, P); }
    };
  }

  /* 统一详情抽屉：按列定义生成「列名 → 值」 */
  function detail(title, cols, row, extra) {
    LP.detailDrawer({
      title: title,
      width: 620,
      cardTitle: '记录详情',
      rows: cols.map(function (c) {
        return [c.t, c.raw ? c.raw(row) : (c.render(row) || '—'), true];
      }),
      extra: extra
    });
  }
  var viewBtn = '<button class="el-button is-text" data-lp-op="view">详情</button>';

  /* ------------------------------ 告警中心 ------------------------------ */
  (function () {
    var LV = { 严重: 'danger', 警告: 'warning', 提醒: 'info' };
    var cols = [
      { t: '级别', w: 84, render: function (r) { return LP.tag(r.level, LV[r.level]); } },
      { t: '发生时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '事件分类', w: 120, render: function (r) { return esc(r.cat); } },
      { t: '事件描述', w: 380, render: function (r) { return LP.ell(r.desc); } },
      { t: '主体类型', w: 110, render: function (r) { return esc(r.subType); } },
      { t: '事件主体', w: 190, render: function (r) { return esc(r.sub); } },
      { t: '状态', w: 100, render: function (r) { return LP.autoSt(r.st); } }
    ];
    var ROUTE = '/audit/alarm/index';
    var P = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
        { k: 'level', type: 'select', ph: '事件级别', opts: ['严重', '警告', '提醒'] },
        { k: 'cat', type: 'select', ph: '事件分类', opts: ['服务可用', '服务不可用', '主机负载', 'WAF防护', 'CC防护', '熔断保护', '终端不可信', '用户策略', '配置变更', '应用异常', '服务高可用'] },
        { k: 'subType', type: 'select', ph: '主体类型', opts: ['用户', '终端', '控制器', '网关', 'ES服务', 'REDIS服务', '数据库', '策略引擎', '应用', '监控服务'] },
        { k: 'st', type: 'select', ph: '状态', opts: ['已通知', '未通知'] },
        { k: 'sub', ph: '事件主体' },
        { k: 'desc', ph: '事件描述' }
      ],
      cols: cols,
      rows: function () { return AUD_ALARMS; },
      match: function (r, F) {
        if (F.level && r.level !== F.level) return false;
        if (F.cat && r.cat !== F.cat) return false;
        if (F.subType && r.subType !== F.subType) return false;
        if (F.st && r.st !== F.st) return false;
        if (F.sub && r.sub.indexOf(F.sub) < 0) return false;
        if (F.desc && r.desc.indexOf(F.desc) < 0) return false;
        return true;
      },
      noSelect: true,
      rowOps: viewBtn,
      exportBtn: true,
      extraBtn: '<button class="el-button" data-lp-extra>设置</button>',
      extra: function (host) { openSet(host); }
    };

    /* 设置：views/Audit/Alarm/AlarmEdit.vue —— 650 宽、六张 DrawerCard
       服务可用性告警 / 主机负载告警 / 网关服务告警 / 安全事件告警 / 应用异常检测 / 配置变更通知 */
    function openSet(host) {
      var A = AUD_ALARM_SET;
      var LV = ['提醒', '警告', '严重'];
      LP.formDrawer({
        title: '告警设置', width: 650,
        blank: JSON.parse(JSON.stringify(A)),
        fields: function (d, frow, input, select, checks, ta, sw) {
          var lv = function (k, on) { return select(k, LV, '请选择告警级别', on ? '' : ' disabled'); };
          var h = '';
          /* 卡 1 服务可用性告警 */
          h += '<div class="drawer-card"><div class="drawer-card-title">服务可用性告警</div><div class="drawer-card-body">'
            + frow('服务可用性告警', sw('svcStart', '服务启动或恢复时告警') + lv('svcStartLevel', d.svcStart)
              + sw('svcDown', '服务不可用或停机时告警') + lv('svcDownLevel', d.svcDown))
            + '</div></div>';
          /* 卡 2 主机负载告警：每行 = 无字 checkbox + 文案 + 阈值输入 + 后缀，内联一行（研发 alarm-threshold-row） */
          var th = function (k, before, after, ph) {
            return frow('', '<div class="alarm-threshold-row">'
              + '<label class="wz-check"><input type="checkbox" data-sw="' + k + 'On" value="1"'
              + (d[k + 'On'] ? ' checked' : '') + '><i></i></label>'
              + '<span class="alarm-th-des">' + before + input(k, ph) + after + '</span></div>');
          };
          h += '<div class="drawer-card"><div class="drawer-card-title">主机负载告警</div><div class="drawer-card-body">'
            + frow('告警阈值设置', sw('hostOn', '满足告警阈值条件时告警'))
            + th('cpu', '当CPU利用率超过', ' % 时产生告警事件', '请输入CPU利用率阈值')
            + th('mem', '当内存利用率超过', ' % 时产生告警事件', '请输入内存利用率阈值')
            + th('disk', '当磁盘可用空间不足', ' G 时产生告警事件', '请输入磁盘可用空间')
            + '</div></div>';
          /* 卡 3 网关服务告警 */
          h += '<div class="drawer-card"><div class="drawer-card-title">网关服务告警</div><div class="drawer-card-body">'
            + frow('服务运行告警', sw('gwDegrade', '满足阈值条件降级处理时告警') + lv('gwDegradeLevel', d.gwDegrade)
              + sw('gwRecover', '满足恢复条件时告警') + lv('gwRecoverLevel', d.gwRecover))
            + '</div></div>';
          /* 卡 4 安全事件告警 */
          h += '<div class="drawer-card"><div class="drawer-card-title">安全事件告警</div><div class="drawer-card-body">'
            + frow('安全防御告警', sw('wafHigh', '触发高危类型的WAF防护时告警') + lv('wafLevel', d.wafHigh)
              + sw('ccHigh', '触发高危类型的CC防护时告警') + lv('ccLevel', d.ccHigh))
            + frow('终端告警', sw('untrusted', '终端不可信时告警') + lv('untrustedLevel', d.untrusted))
            + '</div></div>';
          /* 卡 5 应用异常检测 */
          h += '<div class="drawer-card"><div class="drawer-card-title">应用异常检测</div><div class="drawer-card-body">'
            + frow('响应超时告警', sw('respTimeout', '应用主机响应超时时告警') + lv('respLevel', d.respTimeout))
            + frow('熔断保护告警', sw('fusing', '触发熔断保护时告警') + lv('fusingLevel', d.fusing))
            + '</div></div>';
          /* 卡 6 配置变更通知 */
          h += '<div class="drawer-card"><div class="drawer-card-title">配置变更通知</div><div class="drawer-card-body">'
            + frow('配置变更', sw('cfgOk', '通知成功') + lv('cfgOkLevel', d.cfgOk)
              + sw('cfgFail', '通知失败') + lv('cfgFailLevel', d.cfgFail))
            + '</div></div>';
          return h;
        },
        repaintOn: ['svcStart', 'svcDown', 'gwDegrade', 'gwRecover', 'wafHigh', 'ccHigh',
          'untrusted', 'respTimeout', 'fusing', 'cfgOk', 'cfgFail'],
        validate: function (d) {
          if (!/^\d+$/.test(String(d.cpu)) || +d.cpu < 1 || +d.cpu > 100) return '请输入1-100之间的整数';
          if (!/^\d+$/.test(String(d.mem)) || +d.mem < 1 || +d.mem > 100) return '请输入1-100之间的整数';
          if (!/^\d+$/.test(String(d.disk)) || +d.disk < 1 || +d.disk > 1024) return '请输入1-1024之间的整数';
          return '';
        },
        save: function (d) { Object.keys(d).forEach(function (k) { A[k] = d[k]; }); },
        okText: '设置成功',
        after: function () { window.PAGES[ROUTE].render(host); }
      });
    }

    window.PAGES[ROUTE] = {
      title: '告警中心',
      render: function (host) {
        LP.listPage(host, P);
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('告警详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 攻击防御 ------------------------------ */
  (function () {
    var LVL = { 1: ['高危', 'danger'], 2: ['中危', 'warning'], 3: ['低危', 'info'] };
    /* 防护动作标签与颜色按研发 Security/index.vue enums：0 阻断 danger / 1 放行 warning / 2 增强认证 success / 3 熔断 danger / 6 锁定 danger */
    var ACT = { 0: ['阻断', 'danger'], 1: ['放行', 'warning'], 2: ['增强认证', 'success'], 3: ['熔断', 'danger'], 6: ['锁定', 'danger'] };
    /* 防护来源：defenseTypeLabels（mergeUpdates），未知值统一显示「来源未知」 */
    var DSRC = {
      waf: 'WAF', cc: 'CC 防护', fusing: '应用熔断', spc: '远程策略',
      trusted_access: '可信访问', ip_white: 'IP 白名单', ip_black: 'IP 黑名单'
    };
    function dsrcName(r) { return DSRC[r.defense_type] || '来源未知'; }
    var cols = [
      { t: '时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '防护来源', w: 110, render: function (r) { return esc(dsrcName(r)); }, raw: function (r) { return dsrcName(r); } },
      { t: '用户ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '源IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '链路IP', w: 130, render: function (r) { return LP.mono(r.xff); }, raw: function (r) { return r.xff; } },
      { t: '应用系统', w: 170, render: function (r) { return esc(r.app); } },
      { t: 'URL地址', w: 240, render: function (r) { return LP.ell(r.url); }, raw: function (r) { return r.url; } },
      { t: '攻击信息', w: 280, render: function (r) { return LP.ell(r.info); }, raw: function (r) { return r.info; } },
      { t: '攻击类型', w: 110, render: function (r) { return esc(r.type); } },
      { t: '危险等级', w: 96, align: 'center', render: function (r) { return LP.tag(LVL[r.level][0], LVL[r.level][1]); }, raw: function (r) { return LVL[r.level][0]; } },
      { t: '策略/规则ID', w: 130, render: function (r) { return LP.mono(r.policy); }, raw: function (r) { return r.policy; } },
      { t: '防护动作', w: 100, align: 'center', render: function (r) { return LP.tag(ACT[r.action][0], ACT[r.action][1]); }, raw: function (r) { return ACT[r.action][0]; } }
    ];
    /* 详情：Audit/Safety/Security/Detail.vue（预览攻击防御详情，三页签：基本信息 / 攻击Header(n) / 攻击Body） */
    function openSecDetail(r) {
      var src = r.attack_source || {};
      var df = r.defensive || {};
      var ACTS = {
        0: ['阻断', 'danger'],
        1: ['放行', 'success'],
        2: ['增强认证', 'warning'],
        3: ['熔断', 'danger']
      };
      var hit = ACTS[df.action] || ['--', 'info'];
      function row(label, val) {
        return '<div class="sec-desc-row"><span class="k">' + esc(label) + '：</span><span class="v">' + val + '</span></div>';
      }
      function baseHtml() {
        return '<div class="drawer-card"><div class="drawer-card-title">攻击源</div><div class="drawer-card-body">'
          + '<div class="sec-desc">'
          + row('源IP', esc(src.src_ip || r.ip))
          + row('用户ID', esc(src.user_id || r.uid))
          + row('请求类型', esc(src.access_method || '--'))
          + row('攻击类型', esc(src.attack_type || r.type))
          + row('攻击目标', esc(src.attack_dst || r.app))
          + row('攻击地址', esc(src.attack_url || r.url))
          + '</div></div></div>'
          + '<div class="drawer-card"><div class="drawer-card-title">防御措施</div><div class="drawer-card-body">'
          + '<div class="sec-desc">'
          + row('防御动作', '<span class="el-tag el-tag--small el-tag--' + hit[1] + '">' + hit[0] + '</span>')
          + row('防御依据', esc(df.defensive_basis || '--'))
          + row('防御策略/ID', esc(df.policy_id || '--'))
          + row('命中内容', '<span class="sec-hit">' + esc(df.defensive_content || '--') + '</span>')
          + '</div></div></div>';
      }
      function headerHtml() {
        var list = r.attack_header || [];
        var rows = list.length ? list.map(function (h) {
          return '<tr><td class="el-table__cell">' + esc(h.key) + '</td><td class="el-table__cell">' + esc(h.value) + '</td></tr>';
        }).join('') : '<tr><td class="el-table__cell sec-empty" colspan="2">暂无数据</td></tr>';
        return '<div class="drawer-card"><div class="drawer-card-title">攻击Headers</div><div class="drawer-card-body">'
          + '<table class="el-table is-fixed-layout sec-hdr-table" style="width:100%"><thead><tr>'
          + '<th class="el-table__cell">Key</th><th class="el-table__cell">Value</th></tr></thead>'
          + '<tbody>' + rows + '</tbody></table></div></div>';
      }
      function bodyHtml() {
        return '<div class="drawer-card"><div class="drawer-card-title">攻击Body</div><div class="drawer-card-body">'
          + (r.body ? '<pre class="sec-body-pre">' + esc(r.body) + '</pre>' : '<div class="sec-empty">暂无数据</div>')
          + '</div></div>';
      }
      var panes = { base: baseHtml, header: headerHtml, body: bodyHtml };
      var html = '<div class="sec-tabs" data-sec-tabs>'
        + '<span class="sec-tab is-active" data-tab="base">基本信息</span>'
        + '<span class="sec-tab" data-tab="header">攻击Header(' + (r.header_count != null ? r.header_count : (r.attack_header || []).length) + ')</span>'
        + '<span class="sec-tab" data-tab="body">攻击Body</span></div>'
        + '<div class="sec-pane" data-sec-pane>' + baseHtml() + '</div>';
      UI.drawer({
        title: '预览攻击防御详情',
        width: 600,
        bodyClass: 'has-cards sec-detail-drawer',
        body: html,
        footer: '<button class="el-button el-button--primary" data-act="cancel">返回</button>',
        onMount: function (root) {
          var tabs = root.querySelector('[data-sec-tabs]');
          var pane = root.querySelector('[data-sec-pane]');
          if (tabs) tabs.onclick = function (e) {
            var t = e.target.closest('.sec-tab');
            if (!t) return;
            tabs.querySelectorAll('.sec-tab').forEach(function (x) { x.classList.remove('is-active'); });
            t.classList.add('is-active');
            pane.innerHTML = panes[t.getAttribute('data-tab')]();
          };
        }
      });
    }

    var P = window.PAGES['/audit/safety/security'] = {
      title: '攻击防御',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'app', ph: '应用系统名称' },
            { k: 'src', type: 'select', ph: '防护来源', opts: ['全部防护来源', 'WAF（含来源未知）'] },
            { k: 'type', type: 'select', ph: '攻击类型', opts: ['SQL注入', 'XSS', 'CC攻击', '路径穿越', '异常访问', '应用异常', 'IP封禁', '邮件滥用'] },
            { k: 'level', type: 'select', ph: '危险等级', opts: ['高危', '中危', '低危'] },
            { k: 'info', ph: '攻击信息' },
            { k: 'uid', ph: '用户ID' },
            { k: 'url', ph: 'URL地址' },
            { k: 'action', type: 'select', ph: '防护动作', opts: ['阻断', '放行', '增强认证', '熔断', '锁定'] },
            { k: 'ip', ph: '源IP' }
          ],
          cols: cols,
          rows: function () { return AUD_SECURITY; },
          match: function (r, F) {
            if (F.app && r.app.indexOf(F.app) < 0) return false;
            if (F.src && F.src !== '全部防护来源' && F.src !== 'WAF（含来源未知）') return false;
            if (F.src === 'WAF（含来源未知）' && !(r.defense_type === 'waf' || !r.defense_type)) return false;
            if (F.type && r.type !== F.type) return false;
            if (F.level && LVL[r.level][0] !== F.level) return false;
            if (F.info && r.info.indexOf(F.info) < 0) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.url && r.url.indexOf(F.url) < 0) return false;
            if (F.action && ACT[r.action][0] !== F.action) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true, exportText: '导出 WAF 日志',
          onExport: function (rows, S, cfg, btn) {
            /* 研发 handleExportWaf：按钮进入 loading「正在导出…」，固定按 defense_type=waf 导出 WAF命中日志.xlsx */
            var old = btn ? btn.textContent : '';
            if (btn) { btn.textContent = '正在导出…'; btn.disabled = true; }
            setTimeout(function () {
              if (btn) { btn.textContent = old; btn.disabled = false; }
              var blob = new Blob(['\ufeffWAF 命中日志'], { type: 'application/vnd.ms-excel' });
              var a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'WAF命中日志.xlsx';
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
              UI.toast('导出成功', 'success');
            }, 600);
          }
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              openSecDetail(LP.row(v));
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 数据脱敏记录 ------------------------------ */
  (function () {
    var LVL = { 1: ['低敏', 'info'], 2: ['中敏', 'warning'], 3: ['高敏', 'danger'] };
    var cols = [
      { t: '时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '用户ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '源IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '应用系统', w: 170, render: function (r) { return esc(r.app); } },
      { t: 'URL地址', w: 230, render: function (r) { return LP.ell(r.url); }, raw: function (r) { return r.url; } },
      { t: '脱敏规则ID', w: 130, render: function (r) { return LP.mono(r.rule); }, raw: function (r) { return r.rule; } },
      { t: '处置方式', w: 110, align: 'center', render: function (r) { return LP.tag(r.dealt === 1 ? '脱敏模式' : '识别模式', r.dealt === 1 ? 'success' : 'danger'); }, raw: function (r) { return r.dealt === 1 ? '脱敏模式' : '识别模式'; } },
      { t: '敏感等级', w: 96, align: 'center', render: function (r) { return LP.tag(LVL[r.level][0], LVL[r.level][1]); }, raw: function (r) { return LVL[r.level][0]; } },
      { t: '数据标签', w: 110, render: function (r) { return esc(r.label); } },
      { t: '脱敏前数据', w: 180, render: function (r) { return LP.ell(r.before || '-'); }, raw: function (r) { return r.before || '-'; } },
      { t: '脱敏后数据', w: 180, render: function (r) { return LP.ell(r.after || '-'); }, raw: function (r) { return r.after || '-'; } }
    ];
    var P = window.PAGES['/audit/safety/data_masking'] = {
      title: '数据脱敏',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'app', ph: '应用系统名称' },
            { k: 'rule', ph: '脱敏规则ID' },
            { k: 'level', type: 'select', ph: '敏感等级', opts: ['高敏', '中敏', '低敏'] },
            { k: 'before', ph: '脱敏前内容' },
            { k: 'url', ph: 'URL地址' },
            { k: 'label', ph: '数据标签' },
            { k: 'uid', ph: '用户ID' },
            { k: 'ip', ph: '源IP' }
          ],
          cols: cols,
          rows: function () { return AUD_MASKING; },
          match: function (r, F) {
            if (F.app && r.app.indexOf(F.app) < 0) return false;
            if (F.rule && r.rule.indexOf(F.rule) < 0) return false;
            if (F.level && LVL[r.level][0] !== F.level) return false;
            if (F.before && r.before.indexOf(F.before) < 0) return false;
            if (F.url && r.url.indexOf(F.url) < 0) return false;
            if (F.label && r.label.indexOf(F.label) < 0) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('脱敏记录详情', cols, r,
                '<div class="drawer-card"><div class="drawer-card-title">处理方式</div><div class="drawer-card-body">'
                + '<div class="lp-kv">'
                + '<div class="lp-kv-item"><span class="k">处置方式</span><span class="v">' + esc(r.dealt === 1 ? '脱敏模式' : '识别模式') + '</span></div>'
                + '<div class="lp-kv-item"><span class="k">脱敏方式</span><span class="v">' + esc(r.handle) + '</span></div>'
                + '<div class="lp-kv-item"><span class="k">执行模式</span><span class="v">' + esc(r.mode) + '</span></div>'
                + '<div class="lp-kv-item"><span class="k">识别方式</span><span class="v">' + esc(r.recog) + '</span></div>'
                + '</div></div></div>'
                + '<div class="drawer-card"><div class="drawer-card-title">脱敏前后对比</div><div class="drawer-card-body">'
                + '<div class="lp-mask"><div><div class="lp-mask-t">脱敏前数据</div><div class="lp-mask-v">' + esc(r.before) + '</div></div>'
                + '<div><div class="lp-mask-t">脱敏后数据</div><div class="lp-mask-v is-after">' + esc(r.after || '-') + '</div></div></div>'
                + '</div></div>');
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 终端鉴权 ------------------------------ */
  (function () {
    var CH = ['令牌接入', '隧道传输', '透明代理', 'TLS隧道', '微隧道传输'];
    var cols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '操作系统', w: 140, render: function (r) { return esc(r.os); } },
      { t: '终端IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '终端分组', w: 130, render: function (r) { return esc(r.grp); } },
      { t: '控制器', w: 150, render: function (r) { return esc(r.ctrl); } },
      { t: '应用系统', w: 170, render: function (r) { return esc(r.app); } },
      { t: '鉴权时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '数据通道', w: 120, render: function (r) { return LP.tag(r.ch, r.ch === '令牌接入' ? 'primary' : 'info'); }, raw: function (r) { return r.ch; } },
      { t: 'SDP服务', w: 150, render: function (r) { return esc(r.sdp); } },
      { t: '授权网关', w: 140, render: function (r) { return esc(r.gw); } },
      { t: '鉴权结果', w: 100, align: 'center', render: function (r) { return LP.tag(r.result, r.result === '成功' ? 'success' : 'danger'); }, raw: function (r) { return r.result; } }
    ];
    window.PAGES['/audit/auth/terminal'] = {
      title: '终端鉴权',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'result', type: 'select', ph: '鉴权结果', opts: ['成功', '失败'] },
            { k: 'ch', type: 'select', ph: '数据通道类型', opts: CH },
            { k: 'grp', type: 'select', ph: '终端分组', opts: TERM_GROUPS.map(function (g) { return g.name; }) },
            { k: 'agent', ph: '终端标识' },
            { k: 'gw', ph: '授权网关' },
            { k: 'sdp', ph: 'SDP服务' },
            { k: 'ip', ph: '终端IP' },
            { k: 'ctrl', ph: '控制器名称' },
            { k: 'os', ph: '操作系统名称' },
            { k: 'app', ph: '应用系统名称' }
          ],
          cols: cols,
          rows: function () { return AUD_AUTH_TERM; },
          match: function (r, F) {
            if (F.result && r.result !== F.result) return false;
            if (F.ch && r.ch !== F.ch) return false;
            if (F.grp && r.grp !== F.grp) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.gw && r.gw.indexOf(F.gw) < 0) return false;
            if (F.sdp && r.sdp.indexOf(F.sdp) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.ctrl && r.ctrl.indexOf(F.ctrl) < 0) return false;
            if (F.os && r.os.indexOf(F.os) < 0) return false;
            if (F.app && r.app.indexOf(F.app) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('终端鉴权详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 用户鉴权 ------------------------------ */
  /* 研发：Audit/Auth/User/index.vue + FailedDetail.vue + authResult.ts
     结果码：1 其他失败 / 2 成功 / 3 无认证票据 / 4 无效票据 / 5 IDP 用户认证失败 / 6 无权限访问
     3/4/5 失败结果可点开 600px 的「鉴权失败详情」抽屉（三张 DrawerCard + 底部返回） */
  (function () {
    var RES_NAME = {
      1: '其他失败', 2: '成功', 3: '失败：无认证票据', 4: '失败：无效票据',
      5: '失败：IDP用户认证失败', 6: '失败：无权限访问'
    };
    function resName(r) { return RES_NAME[Number(r.code)] || (r.result === '成功' ? '成功' : '失败'); }
    function canFailDetail(r) { var c = Number(r.code); return c === 3 || c === 4 || c === 5; }

    function failDetail(row) {
      var url = row.request_url || '-';
      var map = {
        3: {
          title: '请求数据未携带用户凭证，认证流程阻断',
          body: '应用已启用用户认证策略检测，在流量检查环节未检测到有效的用户信息（认证票据缺失），导致跳转至认证页面的过程中请求被中断，无法完成身份验证流程。',
          suggest: '如果该应用的请求地址（' + url + '）本身无需携带用户信息即可访问，建议您在应用操作区为该URL配置认证例外规则，绕过用户认证策略检测，',
          btn: '去设置', route: '/resource/application/system', steps: true
        },
        4: {
          title: '用户携带的认证票据校验失败',
          body: '可能由于票据超时过期、被篡改、不合法或与当前会话不匹配，导致身份验证未通过。',
          suggest: '用户携带的认证票据无效或已失效。建议提示用户尝试清除浏览器缓存、重新登录系统以获取新的有效凭证。如果问题持续，请检查认证服务配置。',
          btn: '去身份认证设置', route: '/strategy/identity/auth', steps: false
        },
        5: {
          title: '向第三方身份源（IDP）发起用户验证时发生错误',
          body: '可能是由于IDP服务不可用、用户凭证错误、账号被锁定或第三方策略限制，导致认证失败。',
          suggest: '第三方身份源（IDP）用户认证失败。建议检查身份源（IDP）服务状态是否正常，或者直接登录身份提供商确认账号状态。如果配置有误，请核对身份源对接配置。',
          btn: '去身份源设置', route: '/strategy/identity/auth', steps: false
        }
      };
      var d = map[Number(row.code)] || {
        title: '请求身份验证失败，请参考具体失败信息进行排查。', body: '',
        suggest: '请根据页面显示的失败详情进行排查，或联系管理员获取支持。', btn: '', route: '', steps: false
      };
      if (row.result_analysis) {
        var parts = String(row.result_analysis).split('。');
        d = Object.assign({}, d, { title: parts[0], body: parts.slice(1).join('。') });
      }
      if (row.suggestion) d = Object.assign({}, d, { suggest: row.suggestion });
      return d;
    }

    function copyUrl(txt) {
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return ok;
        } catch (e) { return false; }
      }
      var done = function (ok) { UI.toast(ok ? '复制成功' : '复制失败', ok ? 'success' : 'error'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }).catch(function () { done(fallback()); });
      } else done(fallback());
    }

    function openFailed(row) {
      var d = failDetail(row);
      var h = '<div class="auth-fail-form">'
        + '<div class="drawer-card"><div class="drawer-card-title">鉴权结果</div><div class="drawer-card-body">'
        + '<div class="af-item"><label>鉴权结果</label><div class="af-ctl"><span class="af-danger">' + esc(resName(row)) + '</span></div></div>'
        + '<div class="af-item"><label>结果分析</label><div class="af-ctl"><div class="af-an-title">' + esc(d.title) + '</div>'
        + (d.body ? '<div class="af-an-body">' + esc(d.body) + '</div>' : '') + '</div></div>'
        + '</div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">鉴权请求</div><div class="drawer-card-body">'
        + '<div class="af-item"><label>请求URL</label><div class="af-ctl"><div class="af-url-box">' + esc(row.request_url || '-') + '</div>'
        + '<div class="af-copy-row"><button class="el-button el-button--primary is-plain" data-af-copy' + (row.request_url ? '' : ' disabled') + '>复制</button></div></div></div>'
        + '<div class="af-item"><label>认证回调</label><div class="af-ctl"><div class="af-url-box">' + esc(row.redirect_url || '-') + '</div></div></div>'
        + '</div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">处理建议</div><div class="drawer-card-body">'
        + '<div class="af-tip">' + esc(d.suggest)
        + (d.btn ? ' <button class="el-button is-text af-go" data-af-go="' + esc(d.route || '') + '">' + esc(d.btn) + '</button>' : '')
        + '</div>'
        + (d.steps ? '<div class="af-step-guide"><span class="af-step-icon">☰</span>配置步骤指引</div>'
          + '<div class="af-steps">'
          + '<div class="af-step"><i></i><span>选择目标应用 -&gt; 点击【例外】按钮</span></div>'
          + '<div class="af-step"><i></i><span>添加 URL例外 并填入请求路径或完整URL（如 / 或 指定域名）；</span></div>'
          + '<div class="af-step"><i></i><span>保存策略后重新访问应用即可生效</span></div>'
          + '</div>' : '')
        + '</div></div></div>';
      UI.drawer({
        title: '鉴权失败详情', width: 600, bodyClass: 'has-cards auth-fail-drawer',
        body: h, footer: '<button class="el-button" data-act="cancel">返回</button>',
        onMount: function (box, close) {
          var cp = box.querySelector('[data-af-copy]');
          if (cp) cp.onclick = function () { if (row.request_url) copyUrl(row.request_url); };
          var go = box.querySelector('[data-af-go]');
          if (go) go.onclick = function () {
            var route = go.getAttribute('data-af-go');
            if (!route) return;
            close();
            location.hash = '#' + route;
          };
        }
      });
    }

    var cols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '用户ID', w: 130, render: function (r) { return esc(r.uid); } },
      { t: '用户IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: 'SDP服务', w: 150, render: function (r) { return esc(r.sdp); } },
      { t: '网关节点', w: 140, render: function (r) { return esc(r.gw); } },
      { t: '数据通道', w: 120, render: function (r) { return LP.tag(r.ch, 'info'); }, raw: function (r) { return r.ch; } },
      { t: '应用系统', w: 180, render: function (r) { return esc(r.app); } },
      { t: '鉴权时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '鉴权结果', w: 150, align: 'center', render: function (r) {
          var ok = Number(r.code) === 2 || (r.code == null && r.result === '成功');
          var name = esc(resName(r));
          var tip = r.msg ? ' title="' + esc(r.msg) + '"' : '';
          return '<span class="af-res"' + tip + '><i style="background:' + (ok ? '#00B42A' : '#F54141') + '"></i>'
            + (ok ? '<span>' + name + '</span>'
              : (canFailDetail(r)
                ? '<button class="el-button is-text af-res-link" data-auth-fail="' + esc(r.id) + '">' + name + '</button>'
                : '<span class="af-danger">' + name + '</span>'))
            + '</span>';
        }, raw: function (r) { return resName(r); } }
    ];
    window.PAGES['/audit/auth/user'] = {
      title: '用户鉴权',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'result', type: 'select', ph: '鉴权结果', opts: ['成功', '其他失败', '失败：无认证票据', '失败：无效票据', '失败：IDP用户认证失败', '失败：无权限访问'] },
            { k: 'ch', type: 'select', ph: '数据通道类型', opts: ['令牌接入', '隧道传输', '透明代理', 'TLS隧道', '微隧道传输'] },
            { k: 'agent', ph: '终端标识' },
            { k: 'uid', ph: '用户ID' },
            { k: 'ip', ph: '用户IP' },
            { k: 'sdp', ph: 'SDP服务' },
            { k: 'gw', ph: '网关节点' },
            { k: 'app', ph: '应用系统名称' }
          ],
          cols: cols,
          rows: function () { return AUD_AUTH_USER; },
          match: function (r, F) {
            if (F.result && resName(r) !== F.result) return false;
            if (F.ch && r.ch !== F.ch) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.sdp && r.sdp.indexOf(F.sdp) < 0) return false;
            if (F.gw && r.gw.indexOf(F.gw) < 0) return false;
            if (F.app && r.app.indexOf(F.app) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var fl = e.target.closest('[data-auth-fail]');
            if (fl) {
              var id = fl.getAttribute('data-auth-fail');
              var row = AUD_AUTH_USER.filter(function (x) { return x.id === id; })[0];
              if (row) openFailed(row);
              return;
            }
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('用户鉴权详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 策略鉴权 ------------------------------ */
  (function () {
    var TYPE = ['用户鉴权', '应用中心鉴权', '风险IP', '策略变更', '信任等级变更', '权限变更'];
    var cols = [
      { t: '鉴权时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '鉴权类型', w: 140, render: function (r) { return LP.tag(r.type, 'primary'); }, raw: function (r) { return r.type; } },
      { t: '控制器', w: 160, render: function (r) { return esc(r.ctrl); } },
      { t: '鉴权服务', w: 170, render: function (r) { return esc(r.svc); } },
      { t: '用户ID', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '鉴权资源', w: 220, render: function (r) { return esc(r.res); } },
      { t: '鉴权结果', w: 100, align: 'center', render: function (r) { return LP.tag(r.result, r.result === '成功' ? 'success' : 'danger'); }, raw: function (r) { return r.result; } }
    ];
    window.PAGES['/audit/auth/strategy'] = {
      title: '策略鉴权',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'result', type: 'select', ph: '鉴权结果', opts: ['成功', '失败'] },
            { k: 'type', type: 'select', ph: '鉴权类型', opts: TYPE },
            { k: 'svc', ph: '鉴权服务' },
            { k: 'ctrl', ph: '控制器' },
            { k: 'uid', ph: '用户ID' },
            { k: 'res', ph: '应用系统名称' }
          ],
          cols: cols,
          rows: function () { return AUD_AUTH_STRATEGY; },
          match: function (r, F) {
            if (F.result && r.result !== F.result) return false;
            if (F.type && r.type !== F.type) return false;
            if (F.svc && r.svc.indexOf(F.svc) < 0) return false;
            if (F.ctrl && r.ctrl.indexOf(F.ctrl) < 0) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.res && r.res.indexOf(F.res) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('策略鉴权详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 终端会话 ------------------------------ */
  (function () {
    var cols = [
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '控制器', w: 150, render: function (r) { return esc(r.ctrl); } },
      { t: '用户ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '设备指纹', w: 170, render: function (r) { return LP.mono(r.fp); }, raw: function (r) { return r.fp; } },
      { t: '操作系统', w: 140, render: function (r) { return esc(r.os); } },
      { t: '终端分组', w: 120, render: function (r) { return esc(r.grp); } },
      { t: '接入位置', w: 150, render: function (r) { return esc(r.loc); } },
      { t: '源IP', w: 130, render: function (r) { return LP.mono(r.sip); }, raw: function (r) { return r.sip; } },
      { t: '网络IP', w: 130, render: function (r) { return LP.mono(r.nip); }, raw: function (r) { return r.nip; } },
      { t: '虚拟IP', w: 130, render: function (r) { return LP.mono(r.vip); }, raw: function (r) { return r.vip; } },
      { t: '单包鉴权', w: 96, align: 'right', render: function (r) { return LP.num(r.spa); }, raw: function (r) { return r.spa; } },
      { t: '连接时间', w: 156, render: function (r) { return esc(r.ct); } },
      { t: '断开时间', w: 156, render: function (r) { return esc(r.dt); } },
      { t: '断开原因', w: 140, render: function (r) { return esc(r.reason); } },
      { t: '在线时长', w: 120, render: function (r) { return esc(r.dur); } }
    ];
    window.PAGES['/audit/session/terminal'] = {
      title: '终端会话',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'grp', type: 'select', ph: '终端分组', opts: TERM_GROUPS.map(function (g) { return g.name; }) },
            { k: 'ctrl', ph: '控制器名称' },
            { k: 'fp', ph: '设备指纹' },
            { k: 'os', ph: '操作系统' },
            { k: 'sip', ph: '源IP' },
            { k: 'nip', ph: '网络IP' },
            { k: 'vip', ph: '虚拟IP' },
            { k: 'agent', ph: '终端标识' },
            { k: 'uid', ph: '用户ID' }
          ],
          cols: cols,
          rows: function () { return AUD_SESS_TERM; },
          match: function (r, F) {
            if (F.grp && r.grp !== F.grp) return false;
            if (F.ctrl && r.ctrl.indexOf(F.ctrl) < 0) return false;
            if (F.fp && r.fp.indexOf(F.fp) < 0) return false;
            if (F.os && r.os.indexOf(F.os) < 0) return false;
            if (F.sip && r.sip.indexOf(F.sip) < 0) return false;
            if (F.nip && r.nip.indexOf(F.nip) < 0) return false;
            if (F.vip && r.vip.indexOf(F.vip) < 0) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('终端会话详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 用户会话 ------------------------------ */
  (function () {
    var cols = [
      { t: '用户ID', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '终端状态', w: 100, align: 'center', render: function (r) { return LP.tag(r.trust, r.trust === '可信' ? 'success' : 'info'); }, raw: function (r) { return r.trust; } },
      { t: '终端标识', w: 150, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '接入位置', w: 170, render: function (r) { return esc(r.loc); } },
      { t: '源IP', w: 140, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '应用访问', w: 100, align: 'right', render: function (r) { return LP.num(r.app) + ' 个'; }, raw: function (r) { return r.app; } },
      { t: '上线时间', w: 156, render: function (r) { return esc(r.ot); } },
      { t: '下线时间', w: 156, render: function (r) { return esc(r.oft); } },
      { t: '在线时长', w: 120, render: function (r) { return esc(r.dur); } }
    ];
    window.PAGES['/audit/session/user'] = {
      title: '用户会话',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'uid', ph: '用户ID' },
            { k: 'agent', ph: '终端标识' },
            { k: 'ip', ph: '源IP' },
            { k: 'trust', type: 'select', ph: '终端状态', opts: ['可信', '未知'] }
          ],
          cols: cols,
          rows: function () { return AUD_SESS_USER; },
          match: function (r, F) {
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.trust && r.trust !== F.trust) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('用户会话详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 应用访问记录 ------------------------------ */
  /* 研发：Audit/Flow/Application/index.vue
     - 「耗时分析」列是「查看」链接，打开 Detail.vue：4 张汇总卡 + 网关请求处理时间线
     - 「染色标签」列有 staining 时是标签图标按钮，打开「染色详情」抽屉（key-value 描述表）
     - 行操作列源码没有，故 noOps: true */
  (function () {
    function tsDiff(end, start) {
      var a = Date.parse(end), b = Date.parse(start);
      if (isNaN(a) || isNaN(b)) return 0;
      return Math.max(0, a - b);
    }
    var CARD_ICONS = {
      total: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      req: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h14M4 12h10M4 17h6"/><path d="M16 14l4 3-4 3z" fill="currentColor" stroke="none"/></svg>',
      app: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><path d="M8 7h.01M8 17h.01"/></svg>',
      resp: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 7H6M20 12H10M20 17h-6"/><path d="M8 14l-4 3 4 3z" fill="currentColor" stroke="none"/></svg>'
    };
    function cardHtml(icon, label, value, desc) {
      return '<div class="fd-card"><div class="fd-card-h"><span class="fd-ico">' + CARD_ICONS[icon] + '</span>'
        + '<span>' + esc(label) + '</span></div>'
        + '<div class="fd-val">' + value + 'ms</div>'
        + '<div class="fd-desc">' + esc(desc) + '</div></div>';
    }
    function openCostDetail(row) {
      var t0 = row.request_accept_request, t1 = row.request_exec_transmit,
        t2 = row.resp_accept_time, t3 = row.resp_exec_time;
      var totalTime = tsDiff(t3, t0) || row.cost || 0;
      var gwReq = tsDiff(t1, t0);
      var appResp = tsDiff(t2, t1);
      var gwResp = tsDiff(t3, t2);
      if (!gwReq && !appResp && !gwResp && totalTime) {
        gwReq = Math.round(totalTime * 0.18);
        appResp = Math.round(totalTime * 0.55);
        gwResp = totalTime - gwReq - appResp;
      }
      var acts = [
        { content: '请求到达网关', timestamp: t0 || row.t, use: null },
        { content: '请求转发', timestamp: t1 || row.t, use: gwReq, label: '网关耗时：' },
        { content: '网关接收应用响应', timestamp: t2 || row.t, use: appResp, label: '应用处理：' },
        { content: '响应返回终端', timestamp: t3 || row.t, use: gwResp, label: '网关耗时：' }
      ];
      var h = '<div class="drawer-card"><div class="drawer-card-title">耗时分析详情</div><div class="drawer-card-body">'
        + '<div class="fd-cards">'
        + cardHtml('total', '整包总时长', totalTime, '从网关接收请求开始到响应结束的总时间')
        + cardHtml('req', '网关请求处理', gwReq, '网关接收请求到转发应用服务的时间')
        + cardHtml('app', '应用响应时长', appResp, '应用服务处理请求到响应的时间')
        + cardHtml('resp', '网关响应处理', gwResp, '网关接收应用响应到转发到终端的时间')
        + '</div></div></div>'
        + '<div class="drawer-card"><div class="drawer-card-title">网关请求处理时间线</div><div class="drawer-card-body">'
        + '<div class="fd-tip">整包处理总时长 <b>' + totalTime + 'ms</b>，其中网关流量解析耗时 <b>' + appResp + 'ms</b></div>'
        + '<div class="fd-tl">' + acts.map(function (it, i) {
            return '<div class="fd-tl-item"><span class="fd-tl-dot"></span>'
              + '<div class="fd-tl-box"><div class="fd-tl-head">' + esc(it.content) + '</div>'
              + '<div class="fd-tl-body"><div class="fd-tl-time">' + esc(it.timestamp || '-') + '</div>'
              + (i !== 0 && it.use != null ? '<div class="fd-tl-cost">' + esc(it.label) + it.use + 'ms</div>' : '')
              + '</div></div></div>';
          }).join('') + '</div>'
        + '</div></div>';
      UI.drawer({
        title: '耗时分析', width: 600, bodyClass: 'has-cards flow-detail-drawer',
        body: h, footer: '<button class="el-button el-button--primary" data-act="cancel">关闭</button>'
      });
    }
    function openStaining(row) {
      var list = row.staining || [];
      var h = list.length ? list.map(function (item) {
        return '<table class="af-desc-table"><tbody>' + Object.keys(item).map(function (k) {
          return '<tr><th>' + esc(k) + '</th><td>' + esc(item[k]) + '</td></tr>';
        }).join('') + '</tbody></table>';
      }).join('') : '<div class="fd-empty">暂无数据</div>';
      UI.drawer({
        title: '染色详情', width: 500, bodyClass: 'sag-drawer--white-body flow-stain-drawer',
        body: '<div class="fd-stain-body">' + h + '</div>',
        footer: '<button class="el-button el-button--primary" data-act="cancel">确定</button>'
      });
    }

    var cols = [
      { t: '请求时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '用户ID', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '用户IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '链路IP', w: 130, render: function (r) { return LP.mono(r.xff); }, raw: function (r) { return r.xff; } },
      { t: '终端标识', w: 140, render: function (r) { return LP.mono(r.agent); }, raw: function (r) { return r.agent; } },
      { t: '终端平台', w: 110, render: function (r) { return esc(r.plat); } },
      { t: '应用域名', w: 200, render: function (r) { return esc(r.domain); } },
      { t: 'http方法', w: 100, render: function (r) { return LP.tag(r.method, 'primary'); }, raw: function (r) { return r.method; } },
      { t: 'URL', w: 180, render: function (r) { return LP.ell(r.url); }, raw: function (r) { return r.url; } },
      { t: '请求大小(B)', w: 110, align: 'right', render: function (r) { return LP.num(r.req); }, raw: function (r) { return r.req; } },
      { t: '响应大小(B)', w: 110, align: 'right', render: function (r) { return LP.num(r.resp); }, raw: function (r) { return r.resp; } },
      { t: '响应状态码', w: 110, align: 'center', render: function (r) { return LP.tag(r.code, r.code < 400 ? 'success' : 'danger'); }, raw: function (r) { return r.code; } },
      { t: '耗时分析', w: 100, align: 'center', render: function (r) {
          return '<button class="el-button is-text fd-view" data-flow-detail="' + esc(r.id) + '">查看</button>';
        } },
      { t: '染色标签', w: 100, align: 'center', render: function (r) {
          var n = (r.staining || []).length;
          return n ? '<button class="el-button is-text fd-stain-btn" data-flow-stain="' + esc(r.id) + '" title="染色详情">'
            + '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg></button>'
            : '<span>-</span>';
        }, raw: function (r) { return (r.staining || []).length ? (r.stain || '已染色') : '-'; } }
    ];
    window.PAGES['/audit/flow/application'] = {
      title: '应用访问记录',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'cluster', type: 'select', ph: '日志服务集群', opts: NET_LOGS.map(function (l) { return l.name; }) },
            { k: 'app', ph: '应用系统名称' },
            { k: 'plat', type: 'select', ph: '终端平台', opts: ['Windows', 'MacOS', 'Linux', 'Android', 'IOS', '浏览器'] },
            { k: 'uid', ph: '用户ID' },
            { k: 'agent', ph: '终端标识' },
            { k: 'method', type: 'select', ph: 'http方法', opts: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] },
            { k: 'code', ph: '响应状态码' },
            { k: 'domain', ph: '应用域名' },
            { k: 'ip', ph: '用户IP' }
          ],
          cols: cols,
          rows: function () { return AUD_FLOW_APP; },
          match: function (r, F) {
            if (F.app && r.app.indexOf(F.app) < 0) return false;
            if (F.plat && r.plat !== F.plat) return false;
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.agent && r.agent.indexOf(F.agent) < 0) return false;
            if (F.method && r.method !== F.method) return false;
            if (F.code && String(r.code).indexOf(F.code) < 0) return false;
            if (F.domain && r.domain.indexOf(F.domain) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            return true;
          },
          noSelect: true, noOps: true, exportBtn: true,
          /* Application/index.vue handleExport：先确认导出条数，确认后下载 应用访问日志.xlsx */
          onExport: function (rows) {
            UI.confirm({
              title: '提示',
              text: '已选择导出 ' + rows.length + ' 条数据，默认单次最多导出 10000 条数据，确认导出？',
              onOk: function () {
                try {
                  var blob = new Blob(['\ufeff应用访问日志'], { type: 'application/vnd.ms-excel' });
                  var a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = '应用访问日志.xlsx';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  setTimeout(function () { URL.revokeObjectURL(a.href); }, 0);
                } catch (e) {}
                UI.toast('导出成功', 'success');
              }
            });
          }
        });
        host.onclick = (function (prev) {
          return function (e) {
            var dv = e.target.closest('[data-flow-detail]');
            if (dv) {
              var id = dv.getAttribute('data-flow-detail');
              var row = AUD_FLOW_APP.filter(function (x) { return x.id === id; })[0];
              if (row) openCostDetail(row);
              return;
            }
            var ds = e.target.closest('[data-flow-stain]');
            if (ds) {
              var sid = ds.getAttribute('data-flow-stain');
              var sr = AUD_FLOW_APP.filter(function (x) { return x.id === sid; })[0];
              if (sr) openStaining(sr);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 邮件发送记录 ------------------------------ */
  (function () {
    function size(v) {
      if (v >= 1048576) return (v / 1048576).toFixed(1) + ' MB';
      if (v >= 1024) return (v / 1024).toFixed(0) + ' KB';
      return v + ' B';
    }
    var cols = [
      { t: '请求时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '用户', w: 120, render: function (r) { return esc(r.uid); } },
      { t: '请求IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '邮件服务', w: 150, render: function (r) { return esc(r.svc); } },
      { t: '发件地址', w: 230, render: function (r) { return LP.ell(r.from); }, raw: function (r) { return r.from; } },
      { t: '收件地址', w: 230, render: function (r) { return LP.ell(r.to); }, raw: function (r) { return r.to; } },
      { t: '抄送地址', w: 200, render: function (r) { return r.cc ? LP.ell(r.cc) : '—'; }, raw: function (r) { return r.cc || '—'; } },
      { t: '邮件标题', w: 220, render: function (r) { return LP.ell(r.title); }, raw: function (r) { return r.title; } },
      { t: '邮件大小', w: 110, align: 'right', render: function (r) { return size(r.size); }, raw: function (r) { return size(r.size); } },
      { t: '附件数量', w: 100, align: 'right', render: function (r) { return r.attach; }, raw: function (r) { return r.attach; } }
    ];
    window.PAGES['/audit/flow/mail_send'] = {
      title: '邮件发送记录',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'cluster', type: 'select', ph: '日志服务集群', opts: NET_LOGS.map(function (l) { return l.name; }) },
            { k: 'uid', ph: '用户ID' },
            { k: 'from', ph: '发件地址' },
            { k: 'ip', ph: '请求IP' },
            { k: 'title', ph: '邮件标题' }
          ],
          cols: cols,
          rows: function () { return AUD_MAIL_SEND; },
          match: function (r, F) {
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.from && r.from.indexOf(F.from) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.title && r.title.indexOf(F.title) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('邮件发送详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ 邮件接收记录 ------------------------------ */
  (function () {
    function size(v) {
      if (v >= 1048576) return (v / 1048576).toFixed(1) + ' MB';
      if (v >= 1024) return (v / 1024).toFixed(0) + ' KB';
      return v + ' B';
    }
    var cols = [
      { t: '请求时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '用户', w: 140, render: function (r) { return esc(r.uid); } },
      { t: '请求IP', w: 140, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '邮件服务', w: 170, render: function (r) { return LP.tag(r.svc, r.svc.indexOf('POP3') === 0 ? 'primary' : 'info'); }, raw: function (r) { return r.svc; } },
      { t: '邮件地址', w: 240, render: function (r) { return LP.ell(r.addr); }, raw: function (r) { return r.addr; } },
      { t: '邮箱大小', w: 120, align: 'right', render: function (r) { return size(r.size); }, raw: function (r) { return size(r.size); } },
      { t: '邮件数量', w: 110, align: 'right', render: function (r) { return r.cnt; }, raw: function (r) { return r.cnt; } }
    ];
    window.PAGES['/audit/flow/mail_receive'] = {
      title: '邮件接收记录',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'cluster', type: 'select', ph: '日志服务集群', opts: NET_LOGS.map(function (l) { return l.name; }) },
            { k: 'uid', ph: '用户ID' },
            { k: 'svc', type: 'select', ph: '邮件服务', opts: ['POP3收件服务', 'IMAP收件服务'] },
            { k: 'ip', ph: '请求IP' },
            { k: 'title', ph: '邮件标题' },
            { k: 'addr', ph: '请求邮箱地址' }
          ],
          cols: cols,
          rows: function () { return AUD_MAIL_RECV; },
          match: function (r, F) {
            if (F.uid && r.uid.indexOf(F.uid) < 0) return false;
            if (F.svc && r.svc !== F.svc) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.title && String(r.title || '').indexOf(F.title) < 0) return false;
            if (F.addr && r.addr.indexOf(F.addr) < 0) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('邮件接收详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ API 调用记录 ------------------------------ */
  (function () {
    var SEN = { 1: ['低敏', 'info'], 2: ['中敏', 'warning'], 3: ['高敏', 'danger'] };
    var cols = [
      { t: '时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '服务消费者', w: 190, render: function (r) { return esc(r.consumer); } },
      { t: '请求IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '请求方式', w: 110, render: function (r) { return LP.tag(r.method, 'primary'); }, raw: function (r) { return r.method; } },
      { t: 'API资源', w: 170, render: function (r) { return esc(r.api); } },
      { t: '服务提供者', w: 190, render: function (r) { return esc(r.provider); } },
      /* 研发 columns 里 URL 是裸的 'URL'（minWidth 180），不是 locale key */
      { t: 'URL', w: 180, render: function (r) { return LP.ell(r.url); }, raw: function (r) { return r.url; } },
      { t: '敏感等级', w: 96, align: 'center', render: function (r) { return LP.tag(SEN[r.sens][0], SEN[r.sens][1]); }, raw: function (r) { return SEN[r.sens][0]; } },
      { t: '响应状态码', w: 110, align: 'center', render: function (r) { return LP.tag(r.code, r.code < 400 ? 'success' : 'danger'); }, raw: function (r) { return r.code; } },
      { t: '响应时间', w: 110, align: 'right', render: function (r) { return esc(r.resp) + ' ms'; }, raw: function (r) { return r.resp; } },
      { t: '脱敏处理', w: 110, align: 'center', render: function (r) { return LP.tag(r.masked ? '已脱敏' : '未脱敏', r.masked ? 'success' : 'info'); }, raw: function (r) { return r.masked ? '已脱敏' : '未脱敏'; } },
      { t: '结果', w: 100, align: 'center', render: function (r) { return LP.tag(r.result, r.result === '成功' ? 'success' : 'danger'); }, raw: function (r) { return r.result; } }
    ];
    window.PAGES['/audit/flow/api'] = {
      title: 'API调用记录',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'cluster', type: 'select', ph: '日志服务集群', opts: NET_LOGS.map(function (l) { return l.name; }) },
            { k: 'consumer', ph: '服务消费者' },
            { k: 'provider', ph: '服务提供者' },
            { k: 'ip', ph: '请求IP' },
            { k: 'method', type: 'select', ph: '请求方式', opts: API_METHODS },
            { k: 'api', ph: 'API资源' },
            { k: 'url', ph: 'URL' },
            { k: 'code', ph: '响应状态码' },
            { k: 'result', type: 'select', ph: '调用结果', opts: ['成功', '失败'] },
            { k: 'sens', type: 'select', ph: '敏感等级', opts: ['高敏', '中敏', '低敏'] }
          ],
          cols: cols,
          rows: function () { return AUD_FLOW_API; },
          match: function (r, F) {
            if (F.consumer && r.consumer.indexOf(F.consumer) < 0) return false;
            if (F.provider && r.provider.indexOf(F.provider) < 0) return false;
            if (F.ip && r.ip.indexOf(F.ip) < 0) return false;
            if (F.method && r.method !== F.method) return false;
            if (F.api && r.api.indexOf(F.api) < 0) return false;
            if (F.url && String(r.url || '').toLowerCase().indexOf(String(F.url).toLowerCase()) < 0) return false;
            if (F.code && String(r.code).indexOf(F.code) < 0) return false;
            if (F.result && r.result !== F.result) return false;
            if (F.sens && SEN[r.sens][0] !== F.sens) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('API 调用详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();

  /* ------------------------------ MCP 访问记录 ------------------------------ */
  (function () {
    var cols = [
      { t: '时间', w: 156, render: function (r) { return esc(r.t); } },
      { t: '请求IP', w: 130, render: function (r) { return LP.mono(r.ip); }, raw: function (r) { return r.ip; } },
      { t: '会话ID', w: 180, render: function (r) { return LP.mono(r.sid); }, raw: function (r) { return r.sid; } },
      { t: '用户 (sub)', w: 130, render: function (r) { return esc(r.sub); } },
      { t: 'AgentID', w: 150, render: function (r) { return esc(r.agent); } },
      { t: 'MCP服务', w: 190, render: function (r) { return esc(r.svc); } },
      { t: 'Tool名称', w: 180, render: function (r) { return LP.mono(r.tool); }, raw: function (r) { return r.tool; } },
      { t: '决策方式', w: 130, render: function (r) { return LP.tag(r.mode, 'info'); }, raw: function (r) { return r.mode; } },
      { t: '决策结果', w: 120, align: 'center', render: function (r) { var bad = r.result === '直接拒绝' || r.result === '否决' || r.result === '取消'; return LP.tag(r.result, bad ? 'danger' : 'success'); }, raw: function (r) { return r.result; } },
      { t: '执行结果', w: 110, align: 'center', render: function (r) { return LP.tag(r.exec, r.exec === '成功' ? 'success' : 'danger'); }, raw: function (r) { return r.exec; } }
    ];
    window.PAGES['/audit/flow/mcp'] = {
      title: 'MCP访问记录',
      render: function (host) {
        LP.listPage(host, {
          S: { F: {}, page: 1, size: 10 },
          search: [
            { k: 't', type: 'daterange', ph: ['开始时间', '结束时间'] },
            { k: 'cluster', type: 'select', ph: '日志服务集群', opts: NET_LOGS.map(function (l) { return l.name; }) },
            { k: 'svc', ph: 'MCP服务' },
            { k: 'mode', type: 'select', ph: '决策方式', opts: ['网关策略', '用户确认', '管理员审批'] },
            { k: 'result', type: 'select', ph: '决策结果', opts: ['直接放行', '直接拒绝', '确认', '取消', '批准', '否决'] },
            { k: 'exec', type: 'select', ph: '执行结果', opts: ['成功', '失败'] }
          ],
          cols: cols,
          rows: function () { return AUD_FLOW_MCP; },
          match: function (r, F) {
            if (F.svc && r.svc.indexOf(F.svc) < 0) return false;
            if (F.mode && r.mode !== F.mode) return false;
            if (F.result && r.result !== F.result) return false;
            if (F.exec && r.exec !== F.exec) return false;
            return true;
          },
          noSelect: true, rowOps: viewBtn, exportBtn: true
        });
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op="view"]');
            if (v) {
              var r = LP.row(v);
              detail('MCP 访问详情', cols, r);
              return;
            }
            prev(e);
          };
        })(host.onclick);
      }
    };
  })();
})();
