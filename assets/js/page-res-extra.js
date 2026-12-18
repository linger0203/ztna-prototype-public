/* ==========================================================================
   资源模块补充页（1.8.4.0 复刻）
     /resource/resource/api            Resource/Publish/Api/index.vue（API授权）
     /resource/application/certificate Resource/Application/Certificate/index.vue（应用证书）
   口径：
     API授权 —— 左树「消费者分组」，列：服务消费者 / 消费者分组 / 身份ID/Key / 授权API数 / 状态；
                行操作：详情 / 编辑 / 禁用 / 启用 / 检测（API授权检测按 publish.api_auth_check_tip 文案）。
     应用证书 —— 列：应用域名 / 证书类型 / CA机构 / 到期时间 / 绑定应用 / 状态；
                支持同一域名同时挂 RSA 标准证书与 SM2 国密证书（cert.cert_support_tip）。
   ========================================================================== */
(function () {
  var esc = LP.esc;

  /* ============================== API授权 ============================== */
  (function () {
    var ROUTE = '/resource/resource/api';
    var S = { F: {}, page: 1, size: 10, node: '' };
    var GROUPS = ['默认分组', '智能体调用', '业务系统'];

    var COLS = [
      { t: '服务消费者', w: 200, render: function (r) { return esc(r.consumer); } },
      { t: '消费者分组', w: 160, render: function (r) { return esc(r.grp); } },
      { t: '身份ID/Key', w: 180, render: function (r) { return LP.mono(r.key); }, raw: function (r) { return r.key; } },
      { t: '授权API数', w: 120, align: 'right', render: function (r) { return LP.num(r.apis); }, raw: function (r) { return r.apis; } },
      { t: '状态', w: 100, render: function (r) { return LP.tag(r.st, r.st === '启用' ? 'success' : 'danger'); }, raw: function (r) { return r.st; } }
    ];

    /* 消费者与其已授权的 API 明细 */
    var CONS = API_GRANTS.reduce(function (out, g) {
      var c = out.filter(function (x) { return x.consumer === g.consumer; })[0];
      if (!c) {
        c = { id: 'cons-' + out.length, consumer: g.consumer, grp: '默认分组', key: 'ak_' + (out.length + 1) + 'f2c1b7e', apis: 0, st: '启用', list: [] };
        out.push(c);
      }
      c.apis++;
      c.list.push(g);
      return out;
    }, []);
    CONS[0].grp = '智能体调用';
    if (CONS[1]) CONS[1].grp = '智能体调用';
    if (CONS[2]) CONS[2].grp = '业务系统';

    var P = {
      S: S,
      tree: { title: '消费者分组', nodes: [] },
      search: [
        { k: 'consumer', ph: '消费者名称' },
        { k: 'key', ph: '身份ID/Key' },
        { k: 'st', type: 'select', ph: '所有状态', opts: ['启用', '禁用'] }
      ],
      cols: COLS,
      rows: function () {
        return CONS.filter(function (c) { return !S.node || c.grp === S.node; });
      },
      match: function (r, F) {
        if (F.consumer && r.consumer.indexOf(F.consumer) < 0) return false;
        if (F.key && r.key.indexOf(F.key) < 0) return false;
        if (F.st && r.st !== F.st) return false;
        return true;
      },
      addText: '新增',
      rowOps: '<button class="el-button is-text" data-lp-op="view">详情</button>'
        + '<button class="el-button is-text" data-lp-op="edit">编辑</button>'
        + '<button class="el-button is-text" data-lp-op="check">检测</button>'
        + '<button class="el-button is-text is-danger-text" data-lp-op="toggle">启用/禁用</button>',
      edit: function (row, host) {
        LP.formDrawer({
          title: row ? '编辑服务消费者' : '新增服务消费者', cardTitle: '消费者信息', width: 660,
          row: row, blank: { consumer: '', grp: '默认分组', key: '', st: '启用', selApis: [] },
          fields: function (d, frow, input, select, checks, ta, sw) {
            return frow('服务消费者', input('consumer', '请输入消费者名称'), { required: true })
              + frow('消费者分组', select('grp', GROUPS, '请选择消费者分组'), { required: true })
              + frow('身份ID/Key', input('key', '请输入身份ID/Key'), { required: true,
                help: '<span style="color:var(--sag-helper-color)">该 Key 用于调用方在请求头中标识身份</span>' })
              + frow('授权API', checks('selApis', API_RES.map(function (a) { return a.name; })),
                { help: '<span style="color:var(--sag-helper-color)">勾选的 API 资源将授权给该消费者调用</span>' })
              + frow('状态', select('st', ['启用', '禁用'], '请选择状态'));
          },
          validate: function (d) {
            if (!d.consumer) return '请输入消费者名称';
            if (!d.grp) return '请选择消费者分组';
            if (!d.key) return '请输入身份ID/Key';
            return '';
          },
          save: function (d) {
            d.apis = (d.selApis || []).length;
            if (d.id) {
              var i = CONS.findIndex(function (x) { return x.id === d.id; });
              if (i > -1) { d.list = CONS[i].list; CONS[i] = d; }
            } else {
              d.id = 'cons-' + Date.now(); d.list = [];
              CONS.push(d);
            }
          },
          after: function () { window.PAGES[ROUTE].render(host); }
        });
      },
      remove: function (ids) {
        for (var i = CONS.length - 1; i >= 0; i--) if (ids.indexOf(CONS[i].id) > -1) CONS.splice(i, 1);
      }
    };

    /* API 授权检测（publish.api_auth_check_tip 原话） */
    function checkDlg(r) {
      UI.dialog({
        title: 'API授权检测', width: 560,
        body: '<div class="sag-resource-tip" style="margin:0 0 12px"><span class="sag-resource-tip-icon">'
          + sagIcon('info', 16) + '</span><div class="sag-resource-tip-content">请选择 API，点击【检测】验证该接口是否已授权给当前服务消费者：消费者 <b>'
          + esc(r.consumer) + '</b></div></div>'
          + '<div class="el-form-item" style="margin:0"><label class="el-form-item__label">API 资源</label>'
          + '<div class="el-form-item__content"><select class="wz-sel" id="lpCheckApi">'
          + (r.list.length ? r.list.map(function (g) { return '<option>' + esc(g.api) + '</option>'; }).join('')
            : '<option value="">该消费者暂未授权任何 API</option>')
          + '</select></div></div><div id="lpCheckOut" class="lp-check-out"></div>',
        footer: '<button class="el-button" data-act="cancel">关闭</button>'
          + '<button class="el-button el-button--primary" data-act="ok">检测</button>',
        onOk: function (box, close) {
          var sel = box.querySelector('#lpCheckApi');
          var out = box.querySelector('#lpCheckOut');
          var name = sel ? sel.value : '';
          out.innerHTML = '<span class="lp-check-wait">检测中。。。</span>';
          setTimeout(function () {
            var ok = r.list.some(function (g) { return g.api === name; });
            out.innerHTML = '<span class="lp-check-ok">' + (ok ? '检测成功，当前接口资源已授权给「' + esc(r.consumer) + '」'
              : '检测失败，当前接口资源未授权给「' + esc(r.consumer) + '」') + '</span>';
          }, 380);
          return false;
        }
      });
    }

    /* 详情：Resource/Publish/Api/ApiDetail.vue（消费者详情 750）——
       基本信息 / 行为分析（API 请求频次统计 TOP5 + 服务提供者统计）/ 行为审计（调用记录·消费者排名·授权记录） */
    function openConsDetail(r) {
      var idx = Math.max(0, CONS.indexOf(r));
      var TIMES = [[1, '今日'], [2, '7日'], [3, '本周'], [4, '本月']];
      var TABS = [
        { key: 'called_record', name: '调用记录', cols: ['调用时间', '调用API', '类型', '服务提供者', '响应时间', '结果'] },
        { key: 'apiranking', name: '消费者排名', cols: ['排名', '调用API', '类型', '服务提供者', '累计次数', '平均响应时间', '成功率'] },
        { key: 'auth_record', name: '授权记录', cols: ['序号', 'API/API分组', '类型', 'API数量', '授权时间', '授权人', '动作'] }
      ];
      var st = { chart: 1, audit: 1, tab: 'called_record', page: 1, size: 10 };
      var secret = r.secret || ('sk_' + (idx + 1) + 'a9f2c7d4e1b8');
      var creator = r.creator || '演示用户55';
      var createTime = r.createTime || ('2026-11-0' + ((idx % 8) + 1) + ' 10:2' + (idx % 6));
      var apis = (r.list || []).map(function (g) { return g.api; });
      API_RES.forEach(function (a) { if (apis.indexOf(a.name) < 0 && apis.length < 5) apis.push(a.name); });
      if (!apis.length) apis = [API_RES[0].name];

      function apiProvider(name) {
        var g = (r.list || []).filter(function (x) { return x.api === name; })[0];
        if (g && g.provider) return g.provider;
        var a = API_RES.filter(function (x) { return x.name === name; })[0];
        return a ? a.app : '--';
      }
      function chartOf(t) {
        var mult = t === 1 ? 1 : t === 2 ? 4.6 : t === 3 ? 2.8 : 11.2;
        var succ = [], fail = [], prov = {};
        apis.forEach(function (nm, k) {
          var base = Math.max(6, Math.round((120 - k * 18 + idx * 9) * mult));
          succ.push(base);
          fail.push(Math.max(0, Math.round(base * (0.04 + ((idx + k) % 4) * 0.02))));
          var p = apiProvider(nm);
          prov[p] = (prov[p] || 0) + 1;
        });
        var items = Object.keys(prov).map(function (p, k) {
          return { name: p, value: prov[p], color: CH.PIE_COLORS[k % CH.PIE_COLORS.length] };
        });
        return { names: apis, succ: succ, fail: fail, items: items };
      }
      function stampOf(t, k) {
        var day = t === 1 ? 15 : t === 2 ? 15 - (k % 7) : t === 3 ? 9 + (k % 7) : 1 + (k % 15);
        var hh = 8 + (k % 10), mm = (k * 13 + idx * 7) % 60;
        return '2026-12-' + ('0' + day).slice(-2) + ' ' + ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2) + ':' + ('0' + ((k * 7) % 60)).slice(-2);
      }
      function rowsOf(tab, t) {
        var rows = [], n, ap, k = idx + t * 3;
        for (n = 0; n < 12; n++) {
          ap = apis[n % apis.length];
          if (tab === 'called_record') {
            rows.push([stampOf(t, n), ap, 'API', apiProvider(ap), (18 + (k + n * 7) % 160) + ' ms', n % 7 === 6 ? '失败' : '成功']);
          } else if (tab === 'apiranking') {
            rows.push([String(n + 1), ap, 'API', apiProvider(ap),
              LP.num(Math.max(12, Math.round((860 - n * 58 + idx * 40) * (t === 1 ? 1 : t === 2 ? 5 : t === 3 ? 3 : 12)))),
              (22 + (k + n * 5) % 90) + ' ms', (95 + ((k + n) % 50) / 10).toFixed(1) + '%']);
          } else {
            rows.push([String(n + 1), ap, 'API', '1',
              r.list && r.list[0] && r.list[0].ctime ? r.list[0].ctime : '2026-11-10 14:05',
              '演示用户55', n % 5 === 4 ? '取消授权' : '授权']);
          }
        }
        return rows;
      }
      function seg(kind, cur) {
        return '<span class="sdp-tseg" data-cd-time="' + kind + '">' + TIMES.map(function (o) {
          return '<span class="sdp-tseg-item' + (o[0] === cur ? ' is-active' : '') + '" data-v="' + o[0] + '">' + o[1] + '</span>';
        }).join('') + '</span>';
      }
      function dRow(k, v) { return '<div class="wz-desc-i"><span>' + esc(k) + '</span><b>' + v + '</b></div>'; }

      var body = ''
        + '<div class="drawer-card cd-basic"><div class="drawer-card-title">基本信息</div><div class="drawer-card-body">'
        + '<div class="wz-desc">'
        + dRow('消费者', esc(r.consumer))
        + dRow('状态', '<span style="display:inline-block;width:8px;height:8px;min-width:0;border-radius:50%;margin-right:6px;background:' + (r.st === '启用' ? '#00B42A' : '#C9CDD4') + '"></span>' + esc(r.st))
        + dRow('身份ID', LP.mono(r.key))
        + dRow('身份秘钥', '••••••••')
        + dRow('创建者', esc(creator))
        + dRow('创建时间', esc(createTime))
        + '</div></div></div>'

        + '<div class="drawer-card"><div class="drawer-card-title sdp-card-title"><span>行为分析</span>' + seg('chart', 1) + '</div>'
        + '<div class="drawer-card-body">'
        + '<div class="cd-analysis">'
        + '<div class="cd-col"><div class="cd-chart-t">API 请求频次统计（TOP5）</div><div class="cd-chart-box" data-cd-bar></div></div>'
        + '<div class="cd-col"><div class="cd-chart-t">服务提供者统计</div><div class="cd-chart-box" data-cd-pie></div></div>'
        + '</div></div></div>'

        + '<div class="drawer-card"><div class="drawer-card-title sdp-card-title"><span>行为审计</span>' + seg('audit', 1) + '</div>'
        + '<div class="drawer-card-body">'
        + '<div class="sdp-btabs" data-cd-tabs>' + TABS.map(function (t, k) {
          return '<span class="sdp-btab' + (k === 0 ? ' is-active' : '') + '" data-cd-tab="' + t.key + '">' + t.name + '</span>';
        }).join('') + '</div>'
        + '<div class="sdp-btable" data-cd-table></div></div></div>';

      UI.drawer({
        titleHtml: '<span class="sdp-detail-title">' + sagIcon('platform', 18) + '<span>消费者详情</span></span>',
        width: 750, bodyClass: 'has-cards cd-detail-drawer', body: body,
        footer: '<button class="el-button" data-act="cancel">关闭</button>',
        onMount: function (root) {
          function q(sel) { return root.querySelector(sel); }
          function drawCharts() {
            var c = chartOf(st.chart);
            var bar = q('[data-cd-bar]');
            if (bar) {
              bar.innerHTML = CH.stack({
                w: Math.max(200, bar.clientWidth || 340), h: 280,
                labels: c.names, rotate: 30, minInterval: 1,
                series: [
                  { name: '成功', data: c.succ, color: '#409EFF' },
                  { name: '失败', data: c.fail, color: '#F56C6C' }
                ]
              });
            }
            var pie = q('[data-cd-pie]');
            if (pie) {
              pie.innerHTML = CH.donut({
                w: Math.max(200, pie.clientWidth || 320), h: 210, legendRight: false, labels: false, outer: 0.8, items: c.items
              }) + '<div class="sdp-pie-legend">' + c.items.map(function (it) {
                return '<span><i style="background:' + it.color + '"></i>' + esc(it.name) + '<b>' + LP.num(it.value) + '</b></span>';
              }).join('') + '</div>';
            }
          }
          function drawTable() {
            var box = q('[data-cd-table]');
            if (!box) return;
            var def = TABS.filter(function (t) { return t.key === st.tab; })[0] || TABS[0];
            var rows = rowsOf(st.tab, st.audit);
            var total = rows.length;
            var pages = Math.max(1, Math.ceil(total / st.size));
            if (st.page > pages) st.page = pages;
            var slice = rows.slice((st.page - 1) * st.size, st.page * st.size);
            var minW = Math.max(710, def.cols.length * 112);
            var h = '<div class="sdp-btable-wrap"><table class="el-table is-fixed-layout" style="width:100%;min-width:' + minW + 'px"><thead><tr>'
              + def.cols.map(function (c) { return '<th class="el-table__cell">' + c + '</th>'; }).join('')
              + '</tr></thead><tbody>';
            slice.forEach(function (row) {
              h += '<tr>' + row.map(function (v, k) {
                var cell;
                if (k === def.cols.length - 1 && st.tab === 'called_record') {
                  cell = '<span style="color:' + (v === '成功' ? '#36C992' : 'var(--sag-danger-color)') + '">' + esc(v) + '</span>';
                } else if (k === def.cols.length - 1 && st.tab === 'auth_record') {
                  cell = '<span style="color:' + (v === '授权' ? 'var(--sag-primary-color)' : 'var(--sag-danger-color)') + '">' + esc(v) + '</span>';
                } else {
                  cell = esc(String(v));
                }
                return '<td class="el-table__cell" title="' + esc(String(v)) + '">' + cell + '</td>';
              }).join('') + '</tr>';
            });
            if (!slice.length) h += '<tr><td class="el-table__cell sdp-empty" colspan="' + def.cols.length + '">暂无数据</td></tr>';
            h += '</tbody></table></div>' + LP.pager(total, st.page, st.size);
            box.innerHTML = h;
            box.querySelectorAll('[data-pg]').forEach(function (btn) {
              btn.onclick = function () {
                var v = btn.getAttribute('data-pg');
                if (v === 'prev') st.page = Math.max(1, st.page - 1);
                else if (v === 'next') st.page = Math.min(pages, st.page + 1);
                else st.page = +v || st.page;
                drawTable();
              };
            });
            var jp = box.querySelector('[data-pg-jump]');
            if (jp) jp.onkeydown = function (e) {
              if (e.key !== 'Enter') return;
              st.page = Math.min(pages, Math.max(1, parseInt(jp.value, 10) || 1));
              drawTable();
            };
          }

          root.addEventListener('click', function (e) {
            var s = e.target.closest('.sdp-tseg-item');
            if (s) {
              var wrap = s.closest('[data-cd-time]');
              if (!wrap) return;
              var kind = wrap.getAttribute('data-cd-time');
              wrap.querySelectorAll('.sdp-tseg-item').forEach(function (x) { x.classList.remove('is-active'); });
              s.classList.add('is-active');
              st[kind] = +s.getAttribute('data-v');
              if (kind === 'chart') drawCharts();
              else { st.page = 1; drawTable(); }
              return;
            }
            var tab = e.target.closest('.sdp-btab');
            if (tab) {
              root.querySelectorAll('.sdp-btab').forEach(function (x) { x.classList.remove('is-active'); });
              tab.classList.add('is-active');
              st.tab = tab.getAttribute('data-cd-tab');
              st.page = 1;
              drawTable();
            }
          });

          drawCharts();
          drawTable();
        }
      });
    }

    window.PAGES[ROUTE] = {
      title: 'API授权',
      render: function (host) {
        P.tree.nodes = [{ k: '', t: '所有分组', count: CONS.length }].concat(
          GROUPS.map(function (g) {
            return { k: g, t: g, count: CONS.filter(function (c) { return c.grp === g; }).length };
          }));
        LP.listPage(host, P);
        host.onclick = (function (prev) {
          return function (e) {
            var v = e.target.closest('[data-lp-op]');
            if (!v) return prev(e);
            var r = LP.row(v);
            var kind = v.getAttribute('data-lp-op');
            if (kind === 'view') {
              openConsDetail(r);
              return;
            }
            if (kind === 'edit') return P.edit(r, host);
            if (kind === 'check') return checkDlg(r);
            if (kind === 'toggle') {
              r.st = r.st === '启用' ? '禁用' : '启用';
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

  /* ============================== 应用证书 ============================== */
  /* 事实源：views/Resource/Application/Certificate/
       index.vue           顶部提示 + 左树（应用证书 / 客户端CA证书 / https双向认证）+ 右侧三套视图
       ApplicationCert.vue 新增按钮 + RSA 卡 + SM2 卡
       CertificateCardShell.vue 卡片外壳（左侧 RSA/SM2 标识、右侧标题/操作/内容/保存）
       ApplicationCertAdd.vue   新增抽屉（应用域名 / RSA标准证书 / SM2国密证书 三张卡）
       ClientCert.vue      https双向认证（搜索 2 项 / 3 列 / 操作列 100 / 新增·删除）
       ClientCacert.vue    客户端CA证书（新增 + 卡片列表，字段 证书文件 / CA机构） */
  (function () {
    var ROUTE = '/resource/application/certificate';

    /* ClientCert.vue authType：1..5，列 valueMap 与搜索下拉共用同一份文案 */
    var AUTH = {
      1: '关闭客户端认证-NoClientCert',
      2: '要求但非必须客户端证书-RequestClientCert',
      3: '需要客户端证书-RequierAnyClientCert',
      4: '要求并验证客户端证书-VerifyClientCertIfGiven',
      5: '需要并验证客户端证书-RequierAndVerifyClientCert'
    };
    var AUTH_TIP = {
      1: '提示：忽略任何客户端证书，即客户端可以不提供证书。',
      2: '提示：要求客户端提供证书，但是如果客户端没有提供证书，服务端还是会继续处理请求。',
      3: '提示：需要客户端提供证书，但不用ClientCA来验证证书的有效性。客户端不提供证书则提示ERR_BAD_SSL_CLIENT_AUTH _CERT 错误信息。',
      4: '提示：如果客户端提供了证书，则用ClientCA来验证证书的有效性。 客户端不提供证书，则会继续处理请求。',
      5: '提示：需要客户端提供证书，且会用ClientCA来验证证书的有效性。客户端不提供证书则提示ERR_BAD_SSL_CLIENT_AUTH _CERT错误信息。'
    };
    var AUTH_OPTS = Object.keys(AUTH).map(function (k) { return { v: k, t: AUTH[k] }; });

    /* 研发 utils/rules.ts REG.domain + domainValidate */
    var RE_DOMAIN = /^(?!:\/\/)(?=.{3,255}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

    var S = { node: '0', appId: (APP_CERT_DOMAINS[0] || {}).id || '', open: true, editField: '' };
    var HOST = null;

    function curApp() {
      if (S.node !== '0') return null;
      return APP_CERT_DOMAINS.filter(function (a) { return a.id === S.appId; })[0] || APP_CERT_DOMAINS[0] || null;
    }

    /* ---------------------------- 通用小件 ---------------------------- */
    function frow(label, ctl, o) {
      o = o || {};
      return '<div class="el-form-item' + (o.required ? ' is-required' : '') + '">'
        + '<label class="el-form-item__label">' + label + '</label>'
        + '<div class="el-form-item__content">' + ctl
        + (o.help ? '<div class="el-form-item__tip">' + o.help + '</div>' : '') + '</div></div>';
    }
    function card(title, body, headRight) {
      return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title)
        + (headRight ? '<span class="dc-head-r">' + headRight + '</span>' : '') + '</div>'
        + '<div class="drawer-card-body">' + body + '</div></div>';
    }
    function radios(k, opts, val) {
      return opts.map(function (o) {
        return '<label class="wz-radio"><input type="radio" data-f="' + k + '" name="cert_' + k + '" value="'
          + o.v + '"' + (String(val) === String(o.v) ? ' checked' : '') + '><i></i>' + esc(o.t) + '</label>';
      }).join('');
    }
    function warnTip(head, text) {
      return '<div class="sag-resource-tip is-warning" style="margin:8px 0 0">'
        + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
        + '<div class="sag-resource-tip-content"><div class="warning">' + esc(head) + '</div>'
        + '<div>' + esc(text) + '</div></div></div>';
    }

    /* ---------------------------- 顶部提示 ---------------------------- */
    function tipHtml() {
      return '<div class="sag-resource-tip is-info cert-tip">'
        + '<span class="sag-resource-tip-icon">' + sagIcon('info', 16) + '</span>'
        + '<div class="sag-resource-tip-content">'
        + '<div><strong>应用证书</strong>集中管理应用域名的标准和国密证书。在资源清单下运维应用系统基本信息时，平台可自动匹配域名证书。</div>'
        + '<div>匹配优先级规则如下：</div>'
        + '<div>1.精准域名（a.zero.ztna.com）&gt;通配符形式域名(*.ztna.com)</div>'
        + '<div>2.三级域名(*.zero.ztna.com）&gt;二级域名(*.ztna.com) 依次类推</div>'
        + '</div></div>';
    }

    /* ---------------------------- 左树 ---------------------------- */
    /* index.vue：treeData 三个根节点 0 应用证书 / -2 客户端CA证书 / -1 https双向认证；
       应用证书根下挂应用域名（label = app_domain）；default-expand-all，
       TreeHeader 的 del 图标只在当前应用存在时出现。 */
    function treeHtml() {
      var app = curApp();
      var h = '<div class="sag-tree-panel cert-tree"><div class="sag-tree-head">'
        + '<span class="title">应用证书</span>'
        + (app ? '<span class="tree-acts"><span class="tree-ico" data-cert-tree-del title="删除">'
          + sagIcon('del', 16) + '</span></span>' : '')
        + '</div><div class="sag-tree-body">';
      h += '<div class="sag-tree-node" data-cert-node="0">'
        + '<span class="sag-tree-caret" data-cert-caret>' + sagIcon('arrow_down', 12, S.open ? '' : 'ico-flip') + '</span>'
        + '<span class="node-label">应用证书</span></div>';
      if (S.open) {
        APP_CERT_DOMAINS.forEach(function (a) {
          h += '<div class="sag-tree-node is-child' + (S.node === '0' && a.id === S.appId ? ' is-current' : '')
            + '" data-cert-app="' + esc(a.id) + '">'
            + '<span class="sag-tree-caret is-empty"></span>'
            + '<span class="node-label">' + esc(a.app_domain) + '</span></div>';
        });
      }
      h += '<div class="sag-tree-node' + (S.node === '-2' ? ' is-current' : '') + '" data-cert-node="-2">'
        + '<span class="sag-tree-caret is-empty"></span><span class="node-label">客户端CA证书</span></div>';
      h += '<div class="sag-tree-node' + (S.node === '-1' ? ' is-current' : '') + '" data-cert-node="-1">'
        + '<span class="sag-tree-caret is-empty"></span><span class="node-label">https双向认证</span></div>';
      return h + '</div></div>';
    }

    /* ---------------------------- 证书卡 ---------------------------- */
    /* CertificateCardShell.vue + ApplicationCertCard(.GM).vue */
    function cardHtml(app, gm) {
      var info = (gm ? app.gm_info : app.rsa_info) || {};
      var sub = (gm ? app.gm_type : app.rsa_type) === 1 ? '应用签名证书' : '自签名证书';
      var files = gm
        ? [['证书文件', 'gm_crt_name', '.crt, .cer, .pem, .der'], ['私钥文件', 'gm_key_name', '.key,.pem'],
           ['加密证书', 'gm_encryption_crt_name', '.cer, .crt, .pem, .der'], ['加密私钥', 'gm_encryption_key_name', '.key,.pem']]
        : [['证书文件', 'crt_name', '.crt, .cer, .pem, .der'], ['私钥文件', 'key_name', '.key,.pem']];
      var editing = S.editField === (gm ? 'gm' : 'rsa');
      var title = editing
        ? '<input class="wz-inp cert-title-inp" data-cert-title maxlength="200" value="' + esc(app.app_domain) + '">'
        : '<div class="certificate-card__text">域名: ' + esc(app.app_domain) + '</div>';

      var h = '<div class="certificate-card' + (gm ? ' is-gm' : '') + '" data-cert-card="' + (gm ? 'gm' : 'rsa') + '">'
        + '<div class="certificate-card__left"><div class="certificate-card__type">' + (gm ? 'SM2' : 'RSA')
        + '<br><span class="certificate-card__name">' + esc(sub) + '</span></div></div>'
        + '<div class="certificate-card__right"><header class="certificate-card__header">'
        + '<div class="certificate-card__title">' + title + '</div>'
        + '<div class="certificate-card__actions">'
        + (app.app_infos && app.app_infos.length
          ? '<span class="cert-bind" data-cert-bind="' + esc(app.id) + '">绑定应用</span>' : '')
        + '<span class="cert-ico" data-cert-edit="' + (gm ? 'gm' : 'rsa') + '" title="编辑">' + sagIcon('edit', 16) + '</span>'
        + '</div></header><div class="certificate-card__content"><ul class="certificate-card__list">';

      h += '<li><div class="el-form-item"><label class="el-form-item__label">证书状态:</label>'
        + '<div class="el-form-item__content"><span>' + (info.status === 1 ? '有效' : '无效') + '</span></div></div></li>';
      h += '<li><div class="el-form-item"><label class="el-form-item__label">有效期:</label>'
        + '<div class="el-form-item__content"><span>' + esc(info.expiration_date || '') + '</span></div></div></li>';
      h += '<li><div class="el-form-item"><label class="el-form-item__label">序列号:</label>'
        + '<div class="el-form-item__content"><span>' + esc(info.serial_number || '') + '</span></div></div></li>';
      h += '<li><div class="el-form-item"><label class="el-form-item__label">主题:</label>'
        + '<div class="el-form-item__content"><span>' + esc(info.title || '') + '</span></div></div></li>';
      h += '<li><div class="el-form-item"><label class="el-form-item__label">发行者:</label>'
        + '<div class="el-form-item__content"><span>' + esc(info.publisher || '') + '</span></div></div></li>';

      files.forEach(function (f) {
        h += '<li><div class="el-form-item"><label class="el-form-item__label"><strong>' + esc(f[0])
          + ':</strong></label><div class="el-form-item__content cert-up-cell">'
          + '<span class="cert-file">' + esc(app[f[1]] || '') + '</span>'
          + '<span class="cert-upload" data-cert-upload="' + f[1] + '" title="上传文件">' + sagIcon('upload', 20) + '</span>'
          + '<input type="file" class="cert-file-inp" data-cert-file="' + f[1] + '" accept="' + f[2] + '">'
          + '</div></div></li>';
      });

      h += '</ul></div><div class="certificate-card__footer">'
        + '<button class="el-button el-button--primary el-button--small" data-cert-save="' + (gm ? 'gm' : 'rsa') + '">保存</button>'
        + '</div></div></div>';
      return h;
    }

    function appViewHtml() {
      var app = curApp();
      if (!app) {
        return '<div class="cert-app"><div class="cert-app-top">'
          + '<button class="el-button el-button--primary" data-cert-add>新增</button></div>'
          + '<div class="cert-empty">暂无数据</div></div>';
      }
      return '<div class="cert-app"><div class="cert-app-top">'
        + '<button class="el-button el-button--primary" data-cert-add>新增</button></div>'
        + cardHtml(app, false) + cardHtml(app, true) + '</div>';
    }

    /* ---------------------------- https双向认证 ---------------------------- */
    var CP = {
      S: { F: {}, page: 1, size: 10 },
      search: [
        { k: 'app_domain', ph: '域名地址' },
        { k: 'auth_type', type: 'select', ph: '客户端证书认证方式',
          opts: AUTH_OPTS.map(function (o) { return o.t; }) }
      ],
      cols: [
        { t: '应用域名', w: 220, render: function (r) { return LP.mono(r.app_domain); }, raw: function (r) { return r.app_domain; } },
        { t: '描述', w: 260, render: function (r) { return LP.ell(r.detail); }, raw: function (r) { return r.detail; } },
        { t: '认证方式', w: 320, render: function (r) { return LP.ell(AUTH[r.auth_type] || ''); }, raw: function (r) { return AUTH[r.auth_type] || ''; } }
      ],
      rows: function () { return CLIENT_AUTH_DOMAINS; },
      match: function (r, F) {
        if (F.app_domain && r.app_domain.indexOf(F.app_domain) < 0) return false;
        if (F.auth_type && AUTH[r.auth_type] !== F.auth_type) return false;
        return true;
      },
      addText: '新增',
      delText: '确认删除?',
      delEmptyText: '请选择要删除的行',
      opsW: 100,
      edit: function (row) { authDrawer(row); },
      remove: function (ids) {
        for (var i = CLIENT_AUTH_DOMAINS.length - 1; i >= 0; i--) {
          if (ids.indexOf(CLIENT_AUTH_DOMAINS[i].id) > -1) CLIENT_AUTH_DOMAINS.splice(i, 1);
        }
      }
    };

    function clientViewHtml() {
      return '<div class="cert-client" id="certClient"></div>';
    }

    /* ClientCertEdit.vue：新增 / 编辑客户端认证域名（宽 500，底部 取消/确定） */
    function authDrawer(row) {
      var isEdit = !!row;
      var d = isEdit ? JSON.parse(JSON.stringify(row))
        : { id: 0, app_domain: '', detail: '', auth_type: '' };
      UI.drawer({
        title: isEdit ? '编辑客户端认证域名' : '新增客户端认证域名',
        width: 500, bodyClass: 'has-cards',
        body: '<div id="certAuth" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-cert-auth-save>确定</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#certAuth');
          function ta(k, ph, max) {
            var v = d[k] == null ? '' : String(d[k]);
            return '<span class="wz-inp-count"><textarea class="wz-inp" data-f="' + k + '" maxlength="' + max
              + '" placeholder="' + esc(ph) + '" rows="3" style="padding-right:46px;resize:vertical">'
              + esc(v) + '</textarea><i class="wz-count">' + v.length + '/' + max + '</i></span>';
          }
          function paint() {
            var tip = d.auth_type ? (AUTH_TIP[d.auth_type] || '') : '';
            root.innerHTML = card('基本信息',
              frow('应用域名', '<input class="wz-inp" data-f="app_domain" maxlength="200" placeholder="请输入应用访问域名，无需包含http" value="'
                + esc(d.app_domain) + '">', { required: true })
              + frow('描述', ta('detail', '请输入客户端认证域名描述', 200))
              + frow('认证方式', '<select class="wz-sel" data-f="auth_type"><option value=""'
                + (d.auth_type ? ' disabled hidden' : '') + '>请选择客户端证书认证方式</option>'
                + AUTH_OPTS.map(function (o) {
                  return '<option value="' + o.v + '"' + (String(d.auth_type) === o.v ? ' selected' : '') + '>'
                    + esc(o.t) + '</option>';
                }).join('') + '</select>'
                + (tip ? '<div class="cert-auth-tip">' + esc(tip) + '</div>' : '')));
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              var sync = function () {
                d[k] = el.value;
                var cnt = el.parentNode ? el.parentNode.querySelector('.wz-count') : null;
                if (cnt && el.maxLength > 0) cnt.textContent = el.value.length + '/' + el.maxLength;
              };
              el.oninput = sync;
              el.onchange = function () { sync(); if (k === 'auth_type') paint(); };
            });
          }
          paint();
          box.querySelector('[data-cert-auth-save]').onclick = function () {
            var err = '';
            if (!d.app_domain) err = '请输入域名';
            else if (!RE_DOMAIN.test(d.app_domain)) err = '请输入正确的域名';
            else if (String(d.detail || '').length > 200) err = '长度在200字符以内';
            else if (!d.auth_type) err = '请选择客户端证书认证方式';
            if (err) return UI.toast(err, 'error');

            d.auth_type = +d.auth_type;
            if (isEdit) {
              Object.keys(d).forEach(function (k) { row[k] = d[k]; });
            } else {
              d.id = 'cc-' + Date.now();
              CLIENT_AUTH_DOMAINS.push(d);
            }
            UI.toast('保存成功', 'success');
            close();
            paintPage();
          };
        }
      });
    }

    /* ---------------------------- 客户端CA证书 ---------------------------- */
    function caCardHtml(ca) {
      var editing = S.editField === 'ca:' + ca.id;
      var title = editing
        ? '<input class="wz-inp cert-title-inp" data-cert-ca-title="' + esc(ca.id) + '" maxlength="20" value="' + esc(ca.name) + '">'
        : '<span>' + esc(ca.name) + '</span>';
      return '<div class="certificate-card" data-cert-ca="' + esc(ca.id) + '">'
        + '<div class="certificate-card__left"><div class="certificate-card__type">'
        + (ca.cert_type === 0 ? 'RSA' : 'SM2') + '<br><span class="certificate-card__name">'
        + (ca.cert_type === 0 ? '标准证书' : '国密证书') + '</span></div></div>'
        + '<div class="certificate-card__right"><header class="certificate-card__header">'
        + '<div class="certificate-card__title">' + title + '</div>'
        + '<div class="certificate-card__actions">'
        + '<span class="cert-ico" data-cert-ca-edit="' + esc(ca.id) + '" title="编辑">' + sagIcon('edit', 16) + '</span>'
        + '<span class="cert-ico" data-cert-ca-del="' + esc(ca.id) + '" title="删除">' + sagIcon('del', 16) + '</span>'
        + '</div></header><div class="certificate-card__content"><ul class="certificate-card__list">'
        + '<li><div class="el-form-item is-required"><label class="el-form-item__label"><strong>证书文件</strong></label>'
        + '<div class="el-form-item__content cert-up-cell"><span class="cert-file">' + esc(ca.cert_name || '') + '</span>'
        + '<span class="cert-upload" data-cert-ca-upload="' + esc(ca.id) + '" title="上传文件">' + sagIcon('upload', 20) + '</span>'
        + '<input type="file" class="cert-file-inp" data-cert-ca-file="' + esc(ca.id) + '" accept="'
        + (ca.cert_type === 0 ? '.crt' : '.cer') + '"></div></div></li>'
        + '<li><div class="el-form-item"><label class="el-form-item__label"><strong>CA机构</strong></label>'
        + '<div class="el-form-item__content"><div>' + esc(ca.inc_name || '') + '</div></div></div></li>'
        + '</ul></div><div class="certificate-card__footer">'
        + '<button class="el-button el-button--primary el-button--small" data-cert-ca-save="' + esc(ca.id) + '">保存</button>'
        + '</div></div></div>';
    }

    function caViewHtml() {
      var h = '<div class="cert-ca"><div class="cert-ca-top">'
        + '<button class="el-button el-button--primary" data-cert-ca-add>新增</button></div>';
      if (!CLIENT_CA_CERTS.length) h += '<div class="cert-empty">暂无数据</div>';
      else h += CLIENT_CA_CERTS.map(caCardHtml).join('');
      return h + '</div>';
    }

    /* ClientCacertAdd.vue：新增客户端CA根证书（宽 500，底部 取消/发布） */
    function caAddDrawer() {
      var d = { name: '', cert_type: 0, cert_name: '' };
      UI.drawer({
        title: '新增客户端CA根证书', width: 500, bodyClass: 'has-cards',
        body: '<div id="certCaAdd" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-cert-ca-publish>发布</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#certCaAdd');
          function paint() {
            var v = d.name || '';
            root.innerHTML = card('基本信息',
              frow('证书名称', '<span class="wz-inp-count"><input class="wz-inp" data-f="name" maxlength="20" placeholder="请输入证书名称" value="'
                + esc(v) + '"><i class="wz-count">' + v.length + '/20</i></span>', { required: true })
              + frow('证书类型', radios('cert_type', [{ v: 0, t: 'RSA标准证书' }, { v: 1, t: '国密证书' }], d.cert_type)))
              + card('证书文件',
                frow('证书文件', '<span class="cert-file">' + esc(d.cert_name || '') + '</span>'
                  + '<button class="el-button el-button--primary" data-cert-ca-up>上传文件</button>'
                  + '<input type="file" class="cert-file-inp" data-cert-ca-file="new" accept="'
                  + (d.cert_type === 0 ? '.crt' : '.cer') + '">', { required: true })
                + warnTip('提示:', '客户端CA根证书用于开启https 双向认证对客户端证书的合法性验证时使用。'));
            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              el.oninput = function () {
                d[k] = el.value;
                var cnt = el.parentNode ? el.parentNode.querySelector('.wz-count') : null;
                if (cnt && el.maxLength > 0) cnt.textContent = el.value.length + '/' + el.maxLength;
              };
              el.onchange = function () {
                d[k] = el.value;
                if (k === 'cert_type') paint();
              };
            });
            var upBtn = root.querySelector('[data-cert-ca-up]');
            var upInp = root.querySelector('[data-cert-ca-file]');
            if (upBtn && upInp) {
              upBtn.onclick = function () { upInp.click(); };
              upInp.onchange = function () {
                if (!upInp.files || !upInp.files.length) return;
                d.cert_name = upInp.files[0].name;
                paint();
              };
            }
          }
          paint();
          box.querySelector('[data-cert-ca-publish]').onclick = function () {
            if (!d.name) return UI.toast('请输入证书名称', 'error');
            if (!d.cert_name) return UI.toast('请上传证书文件', 'error');
            CLIENT_CA_CERTS.push({
              id: 'ca-' + Date.now(), name: d.name, cert_type: +d.cert_type,
              inc_name: 'BambooCloud Internal CA', cert_name: d.cert_name
            });
            UI.toast('保存成功', 'success');
            close();
            paintPage();
          };
        }
      });
    }

    /* ---------------------------- 绑定应用详情 ---------------------------- */
    /* ApplicationBindDetail.vue：每个应用一张卡 + descriptions(2 列、带边框) */
    function bindDrawer(appId) {
      var app = APP_CERT_DOMAINS.filter(function (a) { return a.id === appId; })[0];
      if (!app) return;
      var body = '<div class="application-bind-detail">' + (app.app_infos || []).map(function (it) {
        function cell(k, vHtml) {
          return '<div class="cert-desc-cell"><span class="k">' + esc(k) + '</span><span class="v">' + vHtml + '</span></div>';
        }
        return card(it.app_name,
          '<div class="cert-desc-grid">'
          + '<div class="cert-desc-row">' + cell('应用访问地址', esc(it.app_domain)) + '</div>'
          + '<div class="cert-desc-row">' + cell('数据中心', esc(it.data_center_name)) + cell('网关/分组', esc(it.group_name)) + '</div>'
          + '<div class="cert-desc-row">' + cell('应用标识', esc(it.app_alias))
          + cell('发布状态', it.published >= 1 ? LP.tag('已发布', 'success') : LP.tag('未发布', 'info')) + '</div>'
          + '</div>');
      }).join('') + '</div>';
      UI.drawer({
        title: '绑定应用详情', width: 500, bodyClass: 'has-cards',
        body: body, footer: false
      });
    }

    /* ---------------------------- 新增应用证书 ---------------------------- */
    /* ApplicationCertAdd.vue：三张卡 + 底部 取消/发布 */
    function addAppDrawer() {
      var d = {
        app_domain: '', rsa_type: 1, rsa_renewal: 0, gm_type: 1, gm_renewal: 0,
        crt_name: '', key_name: '', gm_crt_name: '', gm_key_name: '',
        gm_encryption_crt_name: '', gm_encryption_key_name: ''
      };
      UI.drawer({
        title: '新增应用证书', width: 500, bodyClass: 'has-cards',
        body: '<div id="certAdd" class="st-root"></div>',
        footer: '<button class="el-button" data-act="cancel">取消</button>'
          + '<button class="el-button el-button--primary" data-cert-publish>发布</button>',
        onMount: function (box, close) {
          var root = box.querySelector('#certAdd');
          function upRow(k, label, accept) {
            return '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
              + '<div class="el-form-item__content cert-up-cell"><span class="cert-file">' + esc(d[k] || '') + '</span>'
              + '<button class="el-button el-button--primary" data-cert-add-up="' + k + '">上传文件</button>'
              + '<input type="file" class="cert-file-inp" data-cert-add-file="' + k + '" accept="' + accept + '"></div></div>';
          }
          function paint() {
            var v = d.app_domain || '';
            root.innerHTML = card('应用域名',
              frow('应用域名', '<span class="wz-inp-count"><input class="wz-inp" data-f="app_domain" maxlength="128" placeholder="域名长度为1-128字符" value="'
                + esc(v) + '"><i class="wz-count">' + v.length + '/128</i></span>', { required: true })
              + warnTip('重要提示:', '系统支持RSA标准证书和SM2国密证书，您可以对当前域名同时设置两种证书，在新增应用系统时指定应用使用的证书类型，也可以仅设置一种证书。'))
            + card('RSA标准证书',
              frow('证书类型', radios('rsa_type', [{ v: 1, t: '应用签名证书' }, { v: 2, t: '自签名证书' }], d.rsa_type)
                + '<label class="wz-check" style="margin-left:16px"><input type="checkbox" data-ck="rsa_renewal"'
                + (d.rsa_renewal ? ' checked' : '') + (+d.rsa_type === 1 ? ' disabled' : '') + '><i></i>自动续签</label>')
              + (+d.rsa_type === 2
                ? warnTip('提示:', '使用该证书可能存在风险网站提示，应用本身为https协议，建议选择应用签名证书')
                : upRow('crt_name', '证书文件', '.crt, .cer, .pem, .der') + upRow('key_name', '私钥文件', '.key,.pem')))
            + card('SM2国密证书',
              frow('证书类型', radios('gm_type', [{ v: 1, t: '应用签名证书' }, { v: 2, t: '自签名证书' }], d.gm_type)
                + '<label class="wz-check" style="margin-left:16px"><input type="checkbox" data-ck="gm_renewal"'
                + (d.gm_renewal ? ' checked' : '') + (+d.gm_type === 1 ? ' disabled' : '') + '><i></i>自动续签</label>')
              + (+d.gm_type === 2
                ? warnTip('提示:', '使用该证书可能存在风险网站提示，应用本身为https协议，建议选择应用签名证书')
                : upRow('gm_crt_name', '证书文件', '.crt, .cer, .pem, .der')
                  + upRow('gm_key_name', '私钥文件', '.key,.pem')
                  + upRow('gm_encryption_crt_name', '加密证书', '.cer, .crt, .pem, .der')
                  + upRow('gm_encryption_key_name', '加密私钥', '.key,.pem')));

            root.querySelectorAll('[data-f]').forEach(function (el) {
              var k = el.getAttribute('data-f');
              el.oninput = function () {
                d[k] = el.value;
                var cnt = el.parentNode ? el.parentNode.querySelector('.wz-count') : null;
                if (cnt && el.maxLength > 0) cnt.textContent = el.value.length + '/' + el.maxLength;
              };
              el.onchange = function () {
                d[k] = el.value;
                if (k === 'rsa_type' || k === 'gm_type') paint();
              };
            });
            root.querySelectorAll('[data-ck]').forEach(function (cb) {
              cb.onchange = function () { d[cb.getAttribute('data-ck')] = cb.checked ? 1 : 0; };
            });
            root.querySelectorAll('[data-cert-add-up]').forEach(function (btn) {
              var k = btn.getAttribute('data-cert-add-up');
              var inp = root.querySelector('[data-cert-add-file="' + k + '"]');
              btn.onclick = function () { inp.click(); };
              inp.onchange = function () {
                if (!inp.files || !inp.files.length) return;
                d[k] = inp.files[0].name;
                paint();
              };
            });
          }
          paint();
          box.querySelector('[data-cert-publish]').onclick = function () {
            if (!d.app_domain) return UI.toast('请输入域名', 'error');
            if (!RE_DOMAIN.test(d.app_domain)) return UI.toast('请输入正确的域名', 'error');
            /* RSA 成对校验：选了应用签名证书且填了任一项，就必须证书 + 私钥齐全 */
            if (+d.rsa_type === 1 && (d.crt_name || d.key_name)) {
              if (!d.crt_name) return UI.toast('请上传RSA证书文件', 'error');
              if (!d.key_name) return UI.toast('请上传RSA私钥文件', 'error');
            }
            /* SM2 四项成对校验 */
            if (+d.gm_type === 1 && (d.gm_crt_name || d.gm_key_name || d.gm_encryption_crt_name || d.gm_encryption_key_name)) {
              if (!d.gm_crt_name) return UI.toast('请上传SM2证书文件', 'error');
              if (!d.gm_key_name) return UI.toast('请上传SM2私钥文件', 'error');
              if (!d.gm_encryption_crt_name) return UI.toast('请上传SM2加密证书', 'error');
              if (!d.gm_encryption_key_name) return UI.toast('请上传SM2加密私钥', 'error');
            }
            var hasRsa = !!(d.crt_name && d.key_name);
            var hasGm = !!(d.gm_crt_name && d.gm_key_name && d.gm_encryption_crt_name && d.gm_encryption_key_name);
            var id = 'ac-' + Date.now();
            APP_CERT_DOMAINS.push({
              id: id, app_domain: d.app_domain,
              rsa_type: +d.rsa_type, gm_type: +d.gm_type,
              rsa_info: { status: hasRsa ? 1 : 0, expiration_date: '—', serial_number: '—',
                title: 'CN=' + d.app_domain, publisher: '—' },
              gm_info: { status: hasGm ? 1 : 0, expiration_date: '—', serial_number: '—',
                title: 'CN=' + d.app_domain, publisher: '—' },
              crt_name: d.crt_name, key_name: d.key_name,
              gm_crt_name: d.gm_crt_name, gm_key_name: d.gm_key_name,
              gm_encryption_crt_name: d.gm_encryption_crt_name,
              gm_encryption_key_name: d.gm_encryption_key_name,
              app_infos: []
            });
            S.node = '0'; S.appId = id;
            UI.toast('发布成功', 'success');
            close();
            paintPage();
          };
        }
      });
    }

    /* ---------------------------- 渲染与事件 ---------------------------- */
    function rightHtml() {
      if (S.node === '-1') return clientViewHtml();
      if (S.node === '-2') return caViewHtml();
      return appViewHtml();
    }

    function paintPage() {
      if (!HOST) return;
      HOST.innerHTML = '<div class="cert-page">' + tipHtml()
        + '<div class="md-layout cert-layout">' + treeHtml()
        + '<div class="md-right cert-right' + (S.node === '-1' ? ' cert-right--table' : '') + '">'
        + rightHtml() + '</div></div></div>';
      bindTree();
      if (S.node === '-1') {
        var cc = HOST.querySelector('#certClient');
        if (cc) LP.listPage(cc, CP);
      } else if (S.node === '-2') {
        bindCa();
      } else {
        bindApp();
      }
      bindTitleInputs();
    }

    function bindTree() {
      HOST.querySelectorAll('[data-cert-node]').forEach(function (n) {
        n.onclick = function () {
          var k = n.getAttribute('data-cert-node');
          S.node = k;
          S.editField = '';
          if (k === '0' && !S.appId) S.appId = (APP_CERT_DOMAINS[0] || {}).id || '';
          paintPage();
        };
      });
      HOST.querySelectorAll('[data-cert-app]').forEach(function (n) {
        n.onclick = function (e) {
          e.stopPropagation();
          S.node = '0';
          S.appId = n.getAttribute('data-cert-app');
          S.editField = '';
          paintPage();
        };
      });
      var caret = HOST.querySelector('[data-cert-caret]');
      if (caret) caret.onclick = function (e) {
        e.stopPropagation();
        S.open = !S.open;
        paintPage();
      };
      var del = HOST.querySelector('[data-cert-tree-del]');
      if (del) del.onclick = function (e) {
        e.stopPropagation();
        UI.confirm({
          title: '提示', text: '确定要删除证书吗？', tone: 'warn',
          onOk: function () {
            for (var i = APP_CERT_DOMAINS.length - 1; i >= 0; i--) {
              if (APP_CERT_DOMAINS[i].id === S.appId) APP_CERT_DOMAINS.splice(i, 1);
            }
            S.appId = (APP_CERT_DOMAINS[0] || {}).id || '';
            UI.toast('删除成功', 'success');
            paintPage();
          }
        });
      };
    }

    function bindTitleInputs() {
      HOST.querySelectorAll('[data-cert-title]').forEach(function (inp) {
        inp.focus();
        inp.onblur = function () {
          var app = curApp();
          if (app && inp.value.trim()) app.app_domain = inp.value.trim();
          S.editField = '';
          paintPage();
        };
        inp.onkeydown = function (e) { if (e.key === 'Enter') inp.blur(); };
      });
      HOST.querySelectorAll('[data-cert-ca-title]').forEach(function (inp) {
        inp.focus();
        inp.onblur = function () {
          var id = inp.getAttribute('data-cert-ca-title');
          var ca = CLIENT_CA_CERTS.filter(function (x) { return x.id === id; })[0];
          if (ca && inp.value.trim()) ca.name = inp.value.trim();
          S.editField = '';
          paintPage();
        };
        inp.onkeydown = function (e) { if (e.key === 'Enter') inp.blur(); };
      });
    }

    function bindApp() {
      var add = HOST.querySelector('[data-cert-add]');
      if (add) add.onclick = addAppDrawer;

      HOST.querySelectorAll('[data-cert-edit]').forEach(function (n) {
        n.onclick = function () {
          S.editField = n.getAttribute('data-cert-edit');
          paintPage();
        };
      });
      HOST.querySelectorAll('[data-cert-bind]').forEach(function (n) {
        n.onclick = function () { bindDrawer(n.getAttribute('data-cert-bind')); };
      });
      HOST.querySelectorAll('[data-cert-save]').forEach(function (n) {
        n.onclick = function () { UI.toast('保存成功', 'success'); };
      });
      HOST.querySelectorAll('[data-cert-upload]').forEach(function (n) {
        var k = n.getAttribute('data-cert-upload');
        var inp = HOST.querySelector('[data-cert-file="' + k + '"]');
        n.onclick = function () { if (inp) inp.click(); };
        if (inp) inp.onchange = function () {
          if (!inp.files || !inp.files.length) return;
          var app = curApp();
          if (app) app[k] = inp.files[0].name;
          UI.toast('上传成功', 'success');
          paintPage();
        };
      });
    }

    function bindCa() {
      var add = HOST.querySelector('[data-cert-ca-add]');
      if (add) add.onclick = caAddDrawer;

      HOST.querySelectorAll('[data-cert-ca-edit]').forEach(function (n) {
        n.onclick = function () {
          S.editField = 'ca:' + n.getAttribute('data-cert-ca-edit');
          paintPage();
        };
      });
      HOST.querySelectorAll('[data-cert-ca-del]').forEach(function (n) {
        n.onclick = function () {
          var id = n.getAttribute('data-cert-ca-del');
          UI.confirm({
            title: '提示', text: '确认删除?', tone: 'warn',
            onOk: function () {
              for (var i = CLIENT_CA_CERTS.length - 1; i >= 0; i--) {
                if (CLIENT_CA_CERTS[i].id === id) CLIENT_CA_CERTS.splice(i, 1);
              }
              UI.toast('删除成功', 'success');
              paintPage();
            }
          });
        };
      });
      HOST.querySelectorAll('[data-cert-ca-save]').forEach(function (n) {
        n.onclick = function () {
          var id = n.getAttribute('data-cert-ca-save');
          var ca = CLIENT_CA_CERTS.filter(function (x) { return x.id === id; })[0];
          if (!ca.cert_name) return UI.toast('请上传证书文件', 'error');
          UI.toast('保存成功', 'success');
        };
      });
      HOST.querySelectorAll('[data-cert-ca-upload]').forEach(function (n) {
        var id = n.getAttribute('data-cert-ca-upload');
        var inp = HOST.querySelector('[data-cert-ca-file="' + id + '"]');
        n.onclick = function () { if (inp) inp.click(); };
        if (inp) inp.onchange = function () {
          if (!inp.files || !inp.files.length) return;
          var ca = CLIENT_CA_CERTS.filter(function (x) { return x.id === id; })[0];
          if (ca) ca.cert_name = inp.files[0].name;
          UI.toast('上传成功', 'success');
          paintPage();
        };
      });
    }

    window.PAGES[ROUTE] = {
      title: '应用证书',
      render: function (host) {
        HOST = host;
        /* 页面整体重绘型：先清掉上一页挂在 host 上的委托，避免跨页误触 */
        host.onclick = null;
        if (!APP_CERT_DOMAINS.length) { S.node = '0'; S.appId = ''; }
        if (S.node === '0') S.appId = curApp() ? S.appId : (APP_CERT_DOMAINS[0] || {}).id || '';
        paintPage();
      }
    };
  })();
})();
