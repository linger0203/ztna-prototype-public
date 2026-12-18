/* ==========================================================================
   ZTNA 管控台原型 · 首页（系统监视 / 运维监视 / 资源监视-数据中心 / API监视）
   视觉口径：照抄 AI 网关原型（AI 网关原型）
             首页四页的版式、卡片、图表与配色（2026-12-16）
   数据口径：沿用 ZTNA 原型自身数据（数据中心 / dcStat / API_METRIC 等），
             交互（时间页签、节点切换、数据中心轮播、告警分页）保持真实可点。
     views/Home/System/index.vue                系统监视
     views/Home/System/Devops/index.vue         运维监视
     views/Home/System/Resource/DataCenter.vue  资源监视-数据中心
     views/Home/System/Resource/Api.vue         资源监视-API监视
   ========================================================================== */
(function () {

  var PAGES = window.PAGES = window.PAGES || {};
  var fmt = CH.fmt;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function rng(seed) {
    var s = (seed || 1) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function n0(v) { return Math.max(0, Math.round(v)); }
  function ic(name, size) { return sagIcon(name, size || 15); }

  var TABS4 = ['今日', '7日', '本周', '本月'];
  var TABS4H = ['1小时', '6小时', '12小时', '24小时'];

  /* 时间页签 → 数据档位（1 今日 / 2 7日 / 3 本周 / 4 本月） */
  function periodIdx(p) {
    if (p === '今日' || p === '1小时') return 1;
    return p === '7日' || p === '6小时' ? 2 : (p === '本周' || p === '12小时') ? 3 : 4;
  }
  function labelsOf(p) {
    if (p === '今日' || p === '1小时') return ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
    if (p === '7日' || p === '6小时') return ['12.06', '12.07', '12.08', '12.09', '12.10', '12.11', '12.12'];
    if (p === '本周' || p === '12小时') return ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    return ['12.01', '12.02', '12.03', '12.04', '12.05', '12.06', '12.07', '12.08', '12.09', '12.10', '12.11', '12.12'];
  }

  /* ---------------------------- 状态 ---------------------------- */
  var ST = {
    sys: { dev: '7日', user: '7日', dist: '7日', rank: '7日', alarm: '7日', alarmPage: 1, alarmSize: 10, alarmTotal: 2882 },
    dev: {
      ctrlLoad: '7日', gwLoad: '7日', ctrlHost: '7日', gwHost: '7日',
      node: { ctrl: 'CTRL_01', gw: 'SAG_01', ctrlHost: 'CTRL_01', gwHost: 'SAG_01' }
    },
    dc: { trend: '7日', trendKind: 'user', atkSource: '7日', atkType: '7日', hot: '7日', act: '7日', sens: '本周', access: 'user' },
    api: { trend: '6小时', abnorm: '7日', avg: '7日', mon: '7日', rank: 'provider' }
  };

  /* ---------------------------- 通用小件（对齐 AI 网关首页） ---------------------------- */
  function kpi(icon, tint, bg, title, val, rows, red) {
    return '<div class="stat"><div class="hd"><span class="ib" style="background:' + bg + ';color:' + tint + '">' + ic(icon, 15) + '</span>'
      + '<span class="tt">' + title + '</span><span class="v' + (red ? ' red' : '') + '">' + val + '</span></div>'
      + rows.map(function (r) {
        return '<div class="r"><span>' + r[0] + '</span>' + (r[1] ? '<span class="' + (r[2] || '') + '">' + r[1] + '</span>' : '<span></span>') + '</div>';
      }).join('')
      + '</div>';
  }
  function bigStat(o) {
    var h = '<div class="stat"><div class="hd"><span class="ib" style="background:' + o.bg + ';color:' + o.tint + '">' + ic(o.icon, 15) + '</span>'
      + '<span class="tt">' + o.tt + '</span></div>'
      + '<div class="r big"><span>' + o.bigK + '</span><b class="bv"' + (o.bigStyle ? ' style="' + o.bigStyle + '"' : '') + '>' + o.bigV + '</b></div>';
    (o.rows || []).forEach(function (r) {
      h += '<div class="r"><span>' + r[0] + '</span>' + r[1] + '</div>';
    });
    return h + '</div>';
  }
  function tbl(head, rows, cls) {
    var h = '<table class="tbl ' + (cls || '') + '"><thead><tr>'
      + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td class="el-table__empty" colspan="' + head.length + '">暂无数据</td></tr>';
    } else {
      rows.forEach(function (r) {
        h += '<tr>' + r.map(function (c) { return '<td>' + (c == null ? '' : c) + '</td>'; }).join('') + '</tr>';
      });
    }
    return h + '</tbody></table>';
  }
  function lgd(list) {
    return '<div class="lgd">' + list.map(function (l) {
      return '<span><i style="border-color:' + l[1] + '"></i>' + l[0] + '</span>';
    }).join('') + '</div>';
  }
  function mdl(i) {
    var c = i === 1 ? 'g' : i === 2 ? 's' : i === 3 ? 'b' : '';
    return '<span class="mdl ' + c + '">' + i + '</span>';
  }
  function inf() { return '<i class="inf">i</i>'; }
  function lv(icon, tint, bg, title, sub, n, red) {
    return '<div class="lv"><span class="ib" style="background:' + bg + ';color:' + tint + '">' + ic(icon, 16) + '</span>'
      + '<span class="tx"><b>' + title + '</b><i>' + sub + '</i></span>'
      + '<span class="n' + (red ? ' red' : '') + '">' + n + '</span></div>';
  }
  function dgl(data, withVal) {
    return '<div class="dgl">' + data.map(function (d) {
      return '<span><i style="background:' + d[2] + '"></i>' + d[0] + (withVal ? '<b>' + d[1] + '</b>' : '') + '</span>';
    }).join('') + '</div>';
  }
  function segHtml(list, cur, grp, k) {
    return '<div class="seg">' + list.map(function (p) {
      return '<span class="' + (p === cur ? 'on' : '') + '" data-grp="' + grp + '" data-k="' + k + '" data-v="' + p + '">' + p + '</span>';
    }).join('') + '</div>';
  }
  function phSeg(title, list, cur, grp, k) {
    return '<div class="ph bb"><h4>' + title + inf() + '</h4>' + segHtml(list, cur, grp, k) + '</div>';
  }
  function pillsHtml(list, cur, grp, nk) {
    return '<div class="pills">' + list.map(function (n) {
      return '<span class="' + (n === cur ? 'on' : '') + '" data-grp="' + grp + '" data-nk="' + nk + '" data-v="' + n + '">' + n + '</span>';
    }).join('') + '</div>';
  }
  function dcSw(n) {
    var i = DATA_CENTERS.map(function (d) { return d.id; }).indexOf(window.APP_DC);
    if (i < 0) i = 0;
    var h = '<div class="dcsw">'
      + '<div class="hd"><span class="ib">' + ic('icon-resource-monitor', 15) + '</span><span class="tt">数据中心</span></div>'
      + '<div class="r swrow"><span class="ar" data-dcstep="-1">&#10094;</span>'
      + '<span class="nm">' + esc(DATA_CENTERS[i].n) + '</span>'
      + '<span class="ar" data-dcstep="1">&#10095;</span></div>';
    if (n >= 2) h += '<div class="r"><span>可用数据中心</span><b>' + DATA_CENTERS.length + ' 个</b></div>';
    if (n >= 3) h += '<div class="r"><span>当前状态</span><b>主用</b></div>';
    return h + '</div>';
  }

  /* ---------------------------- 图表底座 ---------------------------- */
  var CHS = [];
  function disposeCharts() {
    CHS.forEach(function (c) { try { c.dispose(); } catch (e) { } });
    CHS = [];
  }
  function mk(id, opt) {
    var el = document.getElementById(id);
    if (!el || typeof echarts === 'undefined') return null;
    if (el.__ch) { try { el.__ch.dispose(); } catch (e) { } }
    var c = echarts.init(el);
    c.setOption(opt);
    el.__ch = c;
    CHS.push(c);
    return c;
  }
  window.addEventListener('resize', function () {
    CHS.forEach(function (c) { try { c.resize(); } catch (e) { } });
  });

  var AX = { axisLine: { lineStyle: { color: '#E6EBF5' } }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 11 }, splitLine: { lineStyle: { color: '#F0F2F5' } } };

  function optLine(x, series, ymax, axis2) {
    var axY = [{ type: 'value', min: 0, max: ymax, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 11 }, splitLine: { lineStyle: { color: '#F0F2F5' } } }];
    if (axis2) axY.push({
      type: 'value', name: axis2.name, max: axis2.max, position: 'right',
      nameTextStyle: { color: '#909399', fontSize: 11, align: 'right', padding: [0, 0, 4, 0] },
      axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 11 }, splitLine: { show: false }
    });
    return {
      grid: { left: 44, right: axis2 ? 52 : 20, top: axis2 ? 26 : 18, bottom: 28 },
      tooltip: { trigger: 'axis', textStyle: { fontSize: 12 } },
      xAxis: { type: 'category', boundaryGap: false, data: x, axisLine: { lineStyle: { color: '#E6EBF5' } }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 11 } },
      yAxis: axY,
      series: series.map(function (o) {
        return {
          name: o.n, type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, yAxisIndex: o.y2 ? 1 : 0, data: o.d,
          itemStyle: { color: o.c, borderColor: '#fff', borderWidth: 1.5 },
          lineStyle: { width: 2, color: o.c },
          areaStyle: o.area ? { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: o.c + '3D' }, { offset: 1, color: o.c + '05' }]) } : null
        };
      })
    };
  }
  function optBar(x, series, stacked, ymax, barW, rot) {
    return {
      grid: { left: 44, right: 18, top: 22, bottom: rot ? 58 : 38 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, textStyle: { fontSize: 12 } },
      xAxis: { type: 'category', data: x, axisLine: { lineStyle: { color: '#E6EBF5' } }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: x.length > 8 ? 9 : 10, interval: 0, rotate: rot || 0 } },
      yAxis: { type: 'value', max: ymax, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 11 }, splitLine: { lineStyle: { color: '#F0F2F5' } } },
      series: series.map(function (o) {
        return { name: o.n, type: 'bar', stack: stacked ? 'a' : null, barWidth: barW || 14, itemStyle: { color: o.c }, data: o.d };
      })
    };
  }
  function optBarH(cats, series, ymax, barW) {
    return {
      grid: { left: 70, right: 28, top: 8, bottom: 22 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, textStyle: { fontSize: 12 } },
      xAxis: { type: 'value', max: ymax, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#909399', fontSize: 10 }, splitLine: { lineStyle: { color: '#F0F2F5' } } },
      yAxis: { type: 'category', data: cats, inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#606266', fontSize: 11 }, splitLine: { show: false } },
      series: series.map(function (o) {
        return { name: o.n, type: 'bar', stack: 'a', barWidth: barW || 11, itemStyle: { color: o.c }, data: o.d };
      })
    };
  }
  function optDonut(data, center, ring, mid, o2) {
    o2 = o2 || {};
    var o = {
      tooltip: { trigger: 'item', textStyle: { fontSize: 12 } },
      series: [{
        type: 'pie', radius: ring || ['40%', '58%'], center: center || ['50%', '50%'],
        avoidLabelOverlap: true, labelLayout: { hideOverlap: true },
        label: {
          show: !o2.nolabel, fontSize: o2.fs || 9, color: o2.inside ? '#fff' : '#606266', lineHeight: o2.lh || 12,
          position: o2.inside ? 'inside' : 'outside', formatter: o2.fmt || '{b}\n{c}'
        },
        labelLine: { show: !o2.inside && !o2.nolabel, length: o2.line ? o2.line[0] : 4, length2: o2.line ? o2.line[1] : 6 },
        data: data.map(function (d) { return { name: d[0], value: d[1], itemStyle: { color: d[2] } }; })
      }]
    };
    if (mid) {
      o.title = {
        text: mid[0], subtext: mid[1], left: center ? center[0] : '50%', top: '50%', textAlign: 'center', textVerticalAlign: 'middle',
        textStyle: { fontSize: 20, color: '#2E3239', fontWeight: 500 }, subtextStyle: { fontSize: 11, color: '#909399' }
      };
    }
    return o;
  }
  function fit(arr, n) {
    if (arr.length === n) return arr;
    var out = [];
    for (var i = 0; i < n; i++) out.push(arr[Math.round(i * (arr.length - 1) / (n - 1))]);
    return out;
  }

  /* ==========================================================================
     一、系统监视 /home/system/index
     ========================================================================== */
  var RANK_APPS = ['零信任安全策略中心', 'GitLab', 'OA办公', 'KMS', 'E登录管理后台', '报表平台', 'MCP 网关控制台', '企业邮箱', '堡垒机', 'API 网关'];
  var RANK_VALS = [268, 241, 213, 187, 164, 142, 120, 96, 73, 51];
  var ALERT_CATS = ['用户', '终端', '控制器', '网关', 'ES', 'NSQ', 'ETCD', '数据库'];
  var ALARM_TPL = [
    ['服务不可用', '控制器【127.0.0.1】服务不可用', '控制器', '控制器127.0.0.1'],
    ['CPU使用率超阈值', '控制器【127.0.0.1】CPU 使用率 92%', '控制器', '控制器127.0.0.1'],
    ['内存使用率超阈值', '控制器【127.0.0.1】内存使用率 88%', '控制器', '控制器127.0.0.1']
  ];

  function sysTrend(kind, period) {
    var tab = periodIdx(period);
    var labels = labelsOf(period);
    var r = rng((kind === 'dev' ? 1103 : 2207) + tab * 37);
    var base = (kind === 'dev' ? 118 : 132) + tab * 6;
    var amp = kind === 'dev' ? 58 : 74;
    var data = labels.map(function (_, i) {
      return n0(base + amp * Math.sin(i / 2.1 + (kind === 'dev' ? 0 : 0.9)) + (r() - 0.5) * 22);
    });
    return { labels: labels, data: data };
  }

  function sysAlarmRows(page) {
    var size = ST.sys.alarmSize;
    var p = Math.max(1, Number(page) || 1);
    var rows = [];
    for (var i = 0; i < size; i++) {
      var idx = (p - 1) * size + i;
      var totalMin = 10 * 60 + 15 - idx;
      var day = Math.floor(totalMin / 1440);
      totalMin = ((totalMin % 1440) + 1440) % 1440;
      var hh = Math.floor(totalMin / 60), mm = totalMin % 60;
      var time = '2026-11-20 ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ':05';
      var t = (idx % 10 === 4) ? ALARM_TPL[1] : (idx % 10 === 5) ? ALARM_TPL[2] : ALARM_TPL[0];
      rows.push(['<i class="adot"></i>', time, t[0], t[1], t[2], t[3]]);
    }
    return rows;
  }
  function pgList(cur, pages) {
    if (pages <= 7) { var a = []; for (var i = 1; i <= pages; i++) a.push(i); return a; }
    if (cur <= 4) return [1, 2, 3, 4, 5, '...', pages];
    if (cur >= pages - 3) return [1, '...', pages - 4, pages - 3, pages - 2, pages - 1, pages];
    return [1, '...', cur - 1, cur, cur + 1, '...', pages];
  }
  function alarmPager() {
    var total = ST.sys.alarmTotal, size = ST.sys.alarmSize, page = ST.sys.alarmPage;
    var pages = Math.max(1, Math.ceil(total / size));
    return '<span>共 ' + fmt(total) + ' 条</span><div class="pg">'
      + pgList(page, pages).map(function (n) {
        if (n === '...') return '<span class="more">…</span>';
        return '<span class="' + (n === page ? 'on' : '') + '" data-pg="' + n + '">' + n + '</span>';
      }).join('')
      + '</div><span>' + size + ' 条/页</span>';
  }

  function sysRender(host) {
    disposeCharts();
    var s = ST.sys, tab = periodIdx(s.alarm);
    var dev = sysTrend('dev', s.dev), usr = sysTrend('user', s.user);
    var rd = rng(7001 + periodIdx(s.rank) * 13);
    var rankVals = RANK_VALS.map(function (v) { return Math.round(v * (0.6 + periodIdx(s.rank) * 0.18) + rd() * 8); });
    var ad = rng(9001 + tab * 17), scale = 0.6 + tab * 0.2;
    var serErr = [120, 95, 185, 96, 40, 26, 18, 22].map(function (v) { return Math.round(v * scale + ad() * 6); });
    var serWarn = [30, 20, 40, 28, 14, 8, 6, 10].map(function (v) { return Math.round(v * scale + ad() * 4); });
    var serInfo = [18, 12, 22, 16, 8, 5, 4, 6].map(function (v) { return Math.round(v * scale + ad() * 3); });

    var k = kpi('hb-trusted_devices', '#0CA2F2', '#EAF6FE', '在线设备', '23', [['在线终端设备', ''], ['较昨日', '5.20% &#8595;', 'down']])
      + kpi('hb-tunnel_connections', '#7D5EF7', '#F1EEFE', '隧道连接', '16', [['隧道连接数', ''], ['较昨日', '10.20% &#8593;', 'up']])
      + kpi('hb-online_users', '#14C9C9', '#E7F9F9', '在线用户', '2,460', [['在线终端用户', ''], ['较昨日', '52.00% &#8593;', 'up']])
      + kpi('hb-serious_events', '#F54141', '#FEECEC', '严重事件', '12', [['今日严重事件', ''], ['已通知', '10']], true)
      + kpi('hb-warning_events', '#FF7D00', '#FFF4E8', '警告事件', '0', [['今日警告事件', ''], ['已通知', '0']])
      + kpi('hb-reminder_events', '#0CA2F2', '#EAF6FE', '提醒事件', '24', [['今日提醒事件', ''], ['已通知', '20']]);

    var sHtml = '<div class="stats c6">' + k + '</div>';
    sHtml += '<div class="grid2 eq">'
      + '<div class="panel"><div class="ph"><h4>在线设备趋势</h4>' + segHtml(TABS4, s.dev, 'sys', 'dev') + '</div><div id="c1" class="chart" style="min-height:210px"></div></div>'
      + '<div class="panel"><div class="ph"><h4>在线用户趋势</h4>' + segHtml(TABS4, s.user, 'sys', 'user') + '</div><div id="c2" class="chart" style="min-height:210px"></div></div>'
      + '</div>';

    sHtml += '<div class="cols2">'
      + '<div class="cstack">'
      + '<div class="panel"><div class="ph"><h4>在线用户分布统计</h4>' + segHtml(TABS4, s.dist, 'sys', 'dist') + '</div><div id="c3" class="chart" style="min-height:214px"></div></div>'
      + '<div class="panel"><div class="ph"><h4>应用访问量排名(TOP10)</h4>' + segHtml(TABS4, s.rank, 'sys', 'rank') + '</div><div id="c5" class="chart" style="min-height:224px"></div></div>'
      + '</div>'
      + '<div class="panel" style="padding-bottom:0">'
      + '<div class="ph"><h4>告警事件</h4>' + segHtml(TABS4, s.alarm, 'sys', 'alarm') + '</div>'
      + '<div id="c4" class="chart" style="min-height:180px"></div>'
      + '<div class="cardtbl"><table class="tbl sm"><thead><tr><th style="width:34px"></th><th>发生时间</th><th>事件分类</th><th>事件描述</th><th>主体类型</th><th>事件主体</th></tr></thead>'
      + '<tbody>' + sysAlarmRows(s.alarmPage).map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>'
      + '<div class="pager">' + alarmPager() + '</div>'
      + '</div>'
      + '</div>';

    host.innerHTML = '<div class="hw">' + sHtml + '</div>';
    bindHost(host);

    function lineArea(id, x, data, color) {
      mk(id, {
        grid: { left: 38, right: 16, top: 16, bottom: 26 }, tooltip: { trigger: 'axis' },
        xAxis: Object.assign({ type: 'category', boundaryGap: false, data: x }, AX),
        yAxis: Object.assign({ type: 'value' }, AX),
        series: [{
          type: 'line', smooth: true, symbolSize: 5, data: data, itemStyle: { color: color }, lineStyle: { width: 2, color: color },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(12,162,242,.22)' }, { offset: 1, color: 'rgba(12,162,242,0)' }]) }
        }]
      });
    }
    lineArea('c1', dev.labels, dev.data, '#0CA2F2');
    lineArea('c2', usr.labels, usr.data, '#0CA2F2');

    mk('c3', {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11, color: '#606266' } },
      series: [
        {
          name: '接入网关分布', type: 'pie', radius: ['38%', '58%'], center: ['27%', '44%'],
          label: { fontSize: 10, color: '#606266', formatter: '{b}\n{d}%' }, labelLine: { length: 6, length2: 6 },
          data: [{ value: 24, name: 'SAG_1', itemStyle: { color: '#0CA2F2' } }, { value: 21, name: 'SAG_2', itemStyle: { color: '#36C992' } },
            { value: 18, name: 'SAG_3', itemStyle: { color: '#FE7D2D' } }, { value: 23, name: 'SAG_4', itemStyle: { color: '#7D5EF7' } },
            { value: 14, name: '其他', itemStyle: { color: '#5FD3FF' } }]
        },
        {
          name: '访问应用分布', type: 'pie', radius: ['38%', '58%'], center: ['75%', '44%'],
          label: { fontSize: 10, color: '#606266', formatter: '{b}\n{d}%' }, labelLine: { length: 6, length2: 6 },
          data: [{ value: 41, name: 'HR系统', itemStyle: { color: '#36C992' } }, { value: 27, name: 'OA系统', itemStyle: { color: '#0CA2F2' } },
            { value: 22, name: 'ROS', itemStyle: { color: '#FE7D2D' } }, { value: 10, name: '其他', itemStyle: { color: '#7D5EF7' } }]
        }
      ]
    });

    mk('c4', {
      grid: { left: 36, right: 16, top: 28, bottom: 26 }, tooltip: { trigger: 'axis' },
      legend: { top: 0, itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11, color: '#606266' }, data: ['提醒', '警告', '严重'] },
      xAxis: Object.assign({ type: 'category', data: ALERT_CATS }, AX),
      yAxis: Object.assign({ type: 'value' }, AX),
      series: [
        { name: '提醒', type: 'bar', stack: 'a', barWidth: 12, itemStyle: { color: '#0CA2F2' }, data: serInfo },
        { name: '警告', type: 'bar', stack: 'a', itemStyle: { color: '#FE7D2D' }, data: serWarn },
        { name: '严重', type: 'bar', stack: 'a', itemStyle: { color: '#F54141' }, data: serErr }
      ]
    });

    mk('c5', {
      grid: { left: 44, right: 16, top: 16, bottom: 62 }, tooltip: { trigger: 'axis' },
      xAxis: Object.assign({ type: 'category', data: RANK_APPS }, AX, { axisLabel: { color: '#909399', fontSize: 10, interval: 0, rotate: 35 } }),
      yAxis: Object.assign({ type: 'value' }, AX),
      series: [{ type: 'bar', barWidth: 18, itemStyle: { color: '#0CA2F2' }, data: rankVals }]
    });
  }

  /* ==========================================================================
     二、运维监视 /home/devops/index
     ========================================================================== */
  var CTRL_ROWS = [
    { name: 'CTRL_01', trust_device: 256, online_user: 23022, cpu: '82%', virtual: '56.91%' },
    { name: 'CTRL_02', trust_device: 221, online_user: 8543, cpu: '37%', virtual: '32.38%' },
    { name: 'CTRL_03', trust_device: 154, online_user: 16298, cpu: '65%', virtual: '76.14%' },
    { name: 'CTRL_04', trust_device: 179, online_user: 7940, cpu: '43%', virtual: '82.19%' },
    { name: 'CTRL_05', trust_device: 388, online_user: 29573, cpu: '29%', virtual: '27.36%' }
  ];
  var GW_ROWS = [
    { name: 'SAG_01', online_user: 256, tunnel_conn: 234, cpu: '82%', virtual: '56.91%', net_up: '32kps', net_down: '87kps', throughput: '960kps' },
    { name: 'SAG_02', online_user: 221, tunnel_conn: 165, cpu: '37%', virtual: '32.38%', net_up: '28kps', net_down: '35kps', throughput: '268kps' },
    { name: 'SAG_03', online_user: 154, tunnel_conn: 96, cpu: '65%', virtual: '76.14%', net_up: '78kps', net_down: '58kps', throughput: '683kps' },
    { name: 'SAG_04', online_user: 179, tunnel_conn: 79, cpu: '43%', virtual: '82.19%', net_up: '82kps', net_down: '65kps', throughput: '275kps' },
    { name: 'SAG_05', online_user: 388, tunnel_conn: 173, cpu: '29%', virtual: '27.36%', net_up: '27kps', net_down: '92kps', throughput: '143kps' }
  ];
  var HOURS = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '24:00'];
  var CTRL_NAMES = CTRL_ROWS.map(function (r) { return r.name; });
  var GW_NAMES = GW_ROWS.map(function (r) { return r.name; });

  function devRender(host) {
    disposeCharts();
    var d = ST.dev, t = d.tabs || d;
    var tl = periodIdx(d.ctrlLoad), tg = periodIdx(d.gwLoad), tch = periodIdx(d.ctrlHost), tgh = periodIdx(d.gwHost);

    function loadSeries(seed, base1, base2, amp, k) {
      var r = rng(seed + k * 11);
      var s1 = HOURS.map(function (_, i) { return n0(base1 + amp * Math.sin(i / 2.6) + (r() - 0.5) * 30); });
      var s2 = HOURS.map(function (_, i) { return n0(base2 + amp * 0.8 * Math.cos(i / 3.1) + (r() - 0.5) * 26); });
      return [s1, s2];
    }
    var cLoad = loadSeries(3101, 150, 130, 60, tl);
    var gl = loadSeries(4201, 180, 140, 50, tg);
    var gr = rng(5101 + tg * 7);
    var up = gl[0].map(function (v, i) { return n0(v + (gr() - 0.5) * 20); });
    var down = gl[1].map(function (v, i) { return n0(v + (gr() - 0.5) * 18); });
    var thr = HOURS.map(function (_, i) { return n0(3000 + 900 * Math.sin(i / 3.4) + (gr() - 0.5) * 260); });
    var hr = rng(6201 + tch * 5);
    var cCpu = HOURS.map(function (_, i) { return Math.round(80 + 22 * Math.sin(i / 3.6) + (hr() - 0.5) * 10); });
    var cMem = HOURS.map(function (_, i) { return Math.round(58 + 14 * Math.cos(i / 2.4) + (hr() - 0.5) * 8); });
    var hr2 = rng(7301 + tgh * 5);
    var gCpu = HOURS.map(function (_, i) { return Math.round(72 + 18 * Math.sin(i / 3.1) + (hr2() - 0.5) * 9); });
    var gMem = HOURS.map(function (_, i) { return Math.round(52 + 12 * Math.cos(i / 2.7) + (hr2() - 0.5) * 7); });

    var ctrlRows = CTRL_ROWS.map(function (r) { return [r.name, r.trust_device, r.online_user, r.cpu, r.virtual]; });
    var gwRows = GW_ROWS.map(function (r) { return [r.name, r.online_user, r.tunnel_conn, r.cpu, r.virtual, r.net_up, r.net_down, r.throughput]; });

    var a = '<div class="grid2c">'
      + '<div class="panel"><div class="ph"><h4>控制器实时监视</h4></div>'
      + '<div class="lrow">'
      + lv('hb-trusted_devices', '#0CA2F2', '#EAF6FE', '在线设备', '在线终端设备', '50')
      + lv('hb-online_users', '#14C9C9', '#E7F9F9', '在线用户', '在线终端用户', '23')
      + lv('hb-serious_events', '#F54141', '#FEECEC', '严重事件', '控制器严重事件', '10', 'red')
      + '</div>'
      + tbl(['控制器', '在线设备', '在线用户', 'CPU利用率', '内存利用率'], ctrlRows, 'sm')
      + '</div>'
      + '<div class="panel"><div class="ph"><h4>网关集群实时监视</h4></div>'
      + '<div class="lrow">'
      + lv('hb-online_users', '#14C9C9', '#E7F9F9', '在线用户', '在线终端用户', '148')
      + lv('hb-tunnel_connections', '#7D5EF7', '#F1EEFE', '隧道连接', '隧道连接数', '237')
      + lv('hb-serious_events', '#F54141', '#FEECEC', '严重事件', '网关严重事件', '20', 'red')
      + '</div>'
      + tbl(['网关节点', '在线用户', '隧道连接', 'CPU利用率', '内存利用率', '上行速率', '下行速率', '吞吐量'], gwRows, 'sm')
      + '</div>'
      + '</div>';

    var b = '<div class="grid2c">'
      + '<div class="panel">' + phSeg('控制器负载分析', TABS4, d.ctrlLoad, 'dev', 'ctrlLoad')
      + pillsHtml(CTRL_NAMES, d.node.ctrl, 'dev', 'ctrl')
      + lgd([['可信设备数', '#0095E5'], ['认证用户数', '#2BC48A']])
      + '<div id="dv1" style="height:200px"></div></div>'
      + '<div class="panel">' + phSeg('网关负载分析', TABS4, d.gwLoad, 'dev', 'gwLoad')
      + pillsHtml(GW_NAMES, d.node.gw, 'dev', 'gw')
      + lgd([['上行速率', '#0095E5'], ['下行速率', '#2BC48A'], ['吞吐量 (pps)', '#7D5EF7']])
      + '<div id="dv2" style="height:200px"></div></div>'
      + '</div>';

    var c = '<div class="grid2c">'
      + '<div class="panel">' + phSeg('控制器主机负载分析', TABS4, d.ctrlHost, 'dev', 'ctrlHost')
      + pillsHtml(CTRL_NAMES, d.node.ctrlHost, 'dev', 'ctrlHost')
      + lgd([['CPU利用率', '#0095E5'], ['内存利用率', '#2BC48A']])
      + '<div id="dv3" style="height:200px"></div></div>'
      + '<div class="panel">' + phSeg('网关主机资源分析', TABS4, d.gwHost, 'dev', 'gwHost')
      + pillsHtml(GW_NAMES, d.node.gwHost, 'dev', 'gwHost')
      + lgd([['CPU利用率', '#0095E5'], ['内存利用率', '#2BC48A']])
      + '<div id="dv4" style="height:200px"></div></div>'
      + '</div>';

    host.innerHTML = '<div class="hw">' + a + b + c + '</div>';
    bindHost(host);

    mk('dv1', optLine(HOURS, [
      { n: '可信设备数', c: '#0095E5', d: cLoad[0] },
      { n: '认证用户数', c: '#2BC48A', d: cLoad[1] }], 250));
    mk('dv2', optLine(HOURS, [
      { n: '上行速率', c: '#0095E5', d: up },
      { n: '下行速率', c: '#2BC48A', d: down },
      { n: '吞吐量', c: '#7D5EF7', y2: true, d: thr }], 250, { name: '', max: 5000 }));
    mk('dv3', optLine(HOURS, [
      { n: 'CPU利用率', c: '#0095E5', d: cCpu },
      { n: '内存利用率', c: '#2BC48A', d: cMem }], 100));
    mk('dv4', optLine(HOURS, [
      { n: 'CPU利用率', c: '#0095E5', d: gCpu },
      { n: '内存利用率', c: '#2BC48A', d: gMem }], 100));
  }

  /* ==========================================================================
     三、资源监视-数据中心 /home/resource/data_center
     ========================================================================== */
  var DC_METRIC = {
    'dc-sz': { va: 21560, vat: 4.3, vu: 3246, vut: 7.5, atk: 126, atkt: -3.5, def: '100%', deft: 0 },
    'dc-bj': { va: 3180, vat: -2.1, vu: 642, vut: 3.2, atk: 18, atkt: -12.5, def: '100%', deft: 0 },
    'dc-sh': { va: 0, vat: 0, vu: 0, vut: 0, atk: 0, atkt: 0, def: '0%', deft: 0 }
  };
  var DC_TOP_APP = ['特权系统', 'OA办公', 'HR人力资源', '财务共享', '邮件系统', '堡垒机', 'GitLab', 'Jenkins', '数据中台', 'API网关'];
  var DC_TOP_APP_V = [32857, 31427, 25814, 23679, 19073, 17276, 12984, 11396, 10343, 10296];
  var DC_TOP_USR = ['zhang.san', 'li.si', 'wang.wu', 'zhao.liu', 'sun.qi', 'zhou.ba', 'wu.jiu', 'zheng.shi', 'chen.mo', 'xu.ran'];
  var ATK_SRC = [
    { ip: '10.192.10.1', loc: '美国', n: 32857 },
    { ip: '10.192.10.2', loc: '杭州市', n: 31427 },
    { ip: '10.192.10.3', loc: '俄罗斯', n: 25814 },
    { ip: '10.192.10.4', loc: '美国', n: 23679 },
    { ip: '10.192.10.5', loc: '北京市', n: 19073 }
  ];
  var D_DEV = [['Windows', 46, '#0CA2F2'], ['Mac', 18, '#36C992'], ['iOS', 16, '#FE7D2D'], ['安卓', 12, '#7D5EF7'], ['其他', 8, '#5FD3FF']];
  var D_SRC = [['Chrome浏览器', 26, '#0CA2F2'], ['Microsoft Edge', 16, '#36C992'], ['IE浏览器', 12, '#FE7D2D'],
    ['360安全浏览器', 11, '#7D5EF7'], ['360极速浏览器', 9, '#5FD3FF'], ['微信', 7, '#2BC48A'], ['其他', 11, '#C8CDD4']];
  var D_TYPE = [['DDOS攻击', 32, '#0CA2F2'], ['XSS攻击', 20, '#36C992'], ['SQL类型', 16, '#FE7D2D'],
    ['信任欺骗', 12, '#7D5EF7'], ['恶意扫描', 9, '#5FD3FF'], ['CC攻击', 7, '#FFB020'], ['其他', 9, '#C8CDD4']];
  var D_DEF = [['拦截', 52, '#0CA2F2'], ['二次认证', 24, '#36C992'], ['黑名单', 14, '#FE7D2D'], ['放行', 10, '#7D5EF7']];

  function pctRow(v) {
    if (v == null) return '<b>0%</b>';
    if (v > 0) return '<span class="up">+' + v.toFixed(1) + '% &#8593;</span>';
    if (v < 0) return '<span class="down">' + v.toFixed(1) + '% &#8595;</span>';
    return '<b>0%</b>';
  }

  var DC_CLOUD = '<b style="width:98px;height:98px;left:45%;top:48%;background:rgba(150,132,244,.82);font-size:15px">手机号</b>'
    + '<b style="width:76px;height:76px;left:73%;top:26%;background:rgba(120,214,198,.82);font-size:13px">身份证</b>'
    + '<b style="width:66px;height:66px;left:25%;top:70%;background:rgba(250,206,120,.82);font-size:13px">用户名</b>'
    + '<b style="width:56px;height:56px;left:86%;top:48%;background:rgba(190,170,240,.82);font-size:12px">地址</b>'
    + '<b style="width:62px;height:62px;left:19%;top:30%;background:rgba(160,190,250,.82);font-size:12px">药专项</b>'
    + '<b style="width:46px;height:46px;left:11%;top:58%;background:rgba(255,178,178,.82);font-size:11px">籍贯</b>'
    + '<b style="width:48px;height:48px;left:64%;top:82%;background:rgba(140,205,240,.82);font-size:11px">年龄</b>'
    + '<b style="width:60px;height:60px;left:62%;top:16%;background:rgba(246,168,140,.82);font-size:12px">银行卡</b>'
    + '<b style="width:46px;height:46px;left:36%;top:14%;background:rgba(196,214,240,.82);font-size:10px">序列号</b>'
    + '<b style="width:42px;height:42px;left:44%;top:86%;background:rgba(208,200,246,.82);font-size:10px">税号</b>'
    + '<b style="width:44px;height:44px;left:60%;top:44%;background:rgba(160,220,200,.82);font-size:10px">邮箱</b>'
    + '<b style="width:40px;height:40px;left:31%;top:88%;background:rgba(255,214,150,.82);font-size:10px">其他</b>';

  function dcRender(host) {
    disposeCharts();
    var st = dcStat(window.APP_DC);
    var m = DC_METRIC[window.APP_DC] || DC_METRIC['dc-sz'];
    var s = ST.dc;
    var has = st.apps > 0;
    var ti = periodIdx(s.trend);

    var head = '<div class="stats cdc">' + dcSw(1)
      + bigStat({
        icon: 'hb-application_resources', tint: '#0CA2F2', bg: '#EAF6FE', tt: '应用系统',
        bigK: '总的应用系统数量', bigV: String(st.apps),
        rows: [['应用发布量', '<b>' + st.pub + '</b>']]
      })
      + bigStat({
        icon: 'hb-application_visits', tint: '#7D5EF7', bg: '#F1EEFE', tt: '应用访问',
        bigK: '今日访问应用数', bigV: fmt(m.va),
        rows: [['较昨日', pctRow(m.vat)]]
      })
      + bigStat({
        icon: 'hb-number_of_users', tint: '#14C9C9', bg: '#E7F9F9', tt: '访问用户',
        bigK: '今日累计访问用户数', bigV: fmt(m.vu),
        rows: [['较昨日', pctRow(m.vut)]]
      })
      + bigStat({
        icon: 'hb-number_of_attacks', tint: '#FF7D00', bg: '#FFF4E8', tt: '攻击检测',
        bigK: '今日累计攻击次数', bigV: fmt(m.atk),
        rows: [['较昨日', pctRow(m.atkt)]]
      })
      + bigStat({
        icon: 'hb-success_rate_of_active_defense', tint: '#F7B500', bg: '#FFF9E5', tt: '主动防御',
        bigK: '今日主动防御率', bigV: m.def,
        rows: [['较昨日', m.deft ? pctRow(m.deft) : '<b>0%</b>']]
      })
      + '</div>';

    var r = rng(8101 + ti * 19 + (window.APP_DC === 'dc-bj' ? 5 : window.APP_DC === 'dc-sh' ? 11 : 0));
    var labels = labelsOf(s.trend);
    var base = has ? (window.APP_DC === 'dc-bj' ? 60 : 300) : 0;
    var amp = has ? (window.APP_DC === 'dc-bj' ? 30 : 160) : 0;
    var trendVals = labels.map(function (_, i) { return n0(base + amp * Math.sin(i / 2.3 + 0.6) + (r() - 0.5) * amp * 0.25); });

    var topRows;
    if (s.trendKind === 'user') {
      topRows = DC_TOP_APP.map(function (a, i) { return [mdl(i + 1), a, fmt(DC_TOP_APP_V[i])]; });
    } else {
      topRows = DC_TOP_USR.map(function (u, i) { return [mdl(i + 1), u, fmt(Math.round(DC_TOP_APP_V[i] * 0.42))]; });
    }
    var trend = '<div class="panel" style="margin-bottom:12px"><div class="ph2"><div class="tabs2">'
      + '<span class="' + (s.trendKind === 'user' ? 'on' : '') + '" data-grp="dc" data-k="trendKind" data-v="user">用户访问趋势</span>'
      + '<span class="' + (s.trendKind === 'app' ? 'on' : '') + '" data-grp="dc" data-k="trendKind" data-v="app">应用访问趋势</span></div>'
      + segHtml(TABS4, s.trend, 'dc', 'trend')
      + '</div><div class="dcsplit">'
      + '<div id="dcTrend" style="flex:1;min-height:306px;min-width:0"></div>'
      + '<div class="dcside"><div class="sh">' + (s.trendKind === 'user' ? 'TOP10应用' : 'TOP10用户') + '</div>'
      + tbl(s.trendKind === 'user' ? ['排行', '应用系统', '访问用户数'] : ['排行', '用户ID', '访问应用数'], has ? topRows : [], 'sm cen')
      + '</div></div></div>';

    var atkRows = has ? ATK_SRC.map(function (a, i) { return [mdl(i + 1), a.ip, a.loc, fmt(a.n)]; }) : [];
    var rowC = '<div class="grid3c eq">'
      + '<div class="panel"><div class="ph"><h4>攻击源分析</h4>' + segHtml(TABS4, s.atkSource, 'dc', 'atkSource') + '</div>'
      + '<div class="fillrow" style="display:flex;align-items:center">'
      + '<div id="dcAtk" style="width:48%;height:224px"></div>'
      + '<div style="flex:1;min-width:0;padding-right:10px">'
      + '<div style="text-align:center;font-size:13px;color:#2E3239;padding:2px 0 8px">攻击源排名（TOP5）</div>'
      + tbl(['排名', '攻击源', '归属', '攻击次数'], atkRows, 'sm cen')
      + '</div></div></div>'

      + '<div class="panel"><div class="ph"><h4>终端设备统计（近一周）</h4></div>'
      + '<div class="fillrow" style="display:flex;align-items:center;padding:0 16px 14px">'
      + '<div id="dcDev" style="width:54%;height:216px"></div><div style="flex:1">' + dgl(D_DEV, true) + '</div></div></div>'

      + '<div class="panel"><div class="ph"><h4>可信访问来源统计（近一周）</h4></div>'
      + '<div class="fillrow" style="display:flex;align-items:center;padding:0 16px 14px">'
      + '<div id="dcSrc" style="width:54%;height:216px"></div><div style="flex:1">' + dgl(D_SRC, true) + '</div></div></div>'
      + '</div>';

    var rowD = '<div class="grid2c eq">'
      + '<div class="panel"><div class="ph"><h4>攻击类型分析</h4>' + segHtml(TABS4, s.atkType, 'dc', 'atkType') + '</div>'
      + '<div class="fillrow" style="display:flex;align-items:center">'
      + '<div style="width:104px;flex-shrink:0;padding-left:14px">' + dgl(D_TYPE, false) + '</div>'
      + '<div id="dcType" style="width:186px;height:224px"></div>'
      + '<div id="dcTypeBar" style="flex:1;height:224px;min-width:0"></div></div>'
      + '<div style="padding:0 16px">' + lgd([['低危拦截次数', '#0CA2F2'], ['中危拦截次数', '#FF7D00'], ['高危拦截次数', '#F54141']]) + '</div></div>'

      + '<div class="panel"><div class="ph"><h4>热门敏感数据</h4>' + segHtml(TABS4, s.hot, 'dc', 'hot') + '</div>'
      + '<div class="cloud" style="flex:1;min-height:198px">' + DC_CLOUD + '</div></div>'
      + '</div>';

    var rowE = '<div class="grid2c eq">'
      + '<div class="panel"><div class="ph"><h4>主动防御分析</h4>' + segHtml(TABS4, s.act, 'dc', 'act') + '</div>'
      + '<div class="fillrow" style="display:flex;align-items:center">'
      + '<div style="width:100px;flex-shrink:0;padding-left:14px">' + dgl(D_DEF, false) + '</div>'
      + '<div id="dcDef" style="width:186px;height:220px"></div>'
      + '<div id="dcDefBar" style="flex:1;height:220px;min-width:0"></div></div></div>'

      + '<div class="panel"><div class="ph2"><div class="tabs2">'
      + '<span class="' + (s.access === 'user' ? 'on' : '') + '" data-grp="dc" data-k="access" data-v="user">用户TOP10</span>'
      + '<span class="' + (s.access === 'app' ? 'on' : '') + '" data-grp="dc" data-k="access" data-v="app">应用TOP10</span></div>'
      + segHtml(TABS4, s.sens, 'dc', 'sens')
      + '</div><div id="dcSensBar" class="fillrow" style="min-height:238px"></div></div>'
      + '</div>';

    host.innerHTML = '<div class="hw">' + head + trend + rowC + rowD + rowE + '</div>';
    bindHost(host);

    /* ---- 图表 ---- */
    var kindLabel = s.trendKind === 'app' ? '访问应用数' : '访问用户数';
    var tBase = s.trendKind === 'app' ? trendVals.map(function (v) { return Math.round(v * 1.18); }) : trendVals;
    mk('dcTrend', optLine(labels, [{ n: kindLabel, c: '#0CA2F2', d: fit(tBase, labels.length), area: true }], null));

    mk('dcAtk', optDonut(has ? [['美国', 38, '#0CA2F2'], ['英国', 18, '#36C992'], ['澳大利亚', 14, '#FE7D2D'],
      ['波兰', 10, '#7D5EF7'], ['以色列', 8, '#5FD3FF'], ['中国台湾', 7, '#FFB020'], ['其他', 5, '#C8CDD4']] : [],
      ['50%', '50%'], ['44%', '64%'], [String(has ? 258 : 0), '攻击次数'], { nolabel: true }));
    mk('dcDev', optDonut(has ? D_DEV : [], ['50%', '50%'], ['42%', '70%'], null, { nolabel: true }));
    mk('dcSrc', optDonut(has ? D_SRC : [], ['50%', '50%'], ['40%', '68%'], null, { nolabel: true }));
    mk('dcType', optDonut(has ? D_TYPE : [], ['50%', '50%'], ['40%', '68%'], [String(has ? 258 : 0), '攻击次数'], { nolabel: true }));

    var at = rng(1101 + periodIdx(s.atkType) * 13);
    mk('dcTypeBar', optBarH(['SQL注入', '信任欺骗', '恶意扫描', 'DDOS攻击', 'CC攻击', 'WAF攻击', '其他'],
      [{ n: '低危拦截次数', c: '#0CA2F2', d: [620, 400, 520, 460, 300, 250, 180].map(function (v) { return Math.round(v * (0.8 + at() * 0.3)); }) },
        { n: '中危拦截次数', c: '#FF7D00', d: [180, 120, 150, 130, 90, 80, 50].map(function (v) { return Math.round(v * (0.8 + at() * 0.3)); }) },
        { n: '高危拦截次数', c: '#F54141', d: [60, 40, 50, 45, 30, 25, 15].map(function (v) { return Math.round(v * (0.8 + at() * 0.3)); }) }], 1000, 12));

    mk('dcDef', optDonut(has ? D_DEF : [], ['50%', '50%'], ['40%', '68%'], [String(has ? 258 : 0), '攻击次数'], { nolabel: true }));
    var ab = rng(1201 + periodIdx(s.act) * 17);
    mk('dcDefBar', optBarH(['OA系统', 'HR系统', '供应商系统', '财务系统', 'CRM系统', 'PLM系统', '法务系统'],
      [{ n: '拦截', c: '#0CA2F2', d: [70, 60, 55, 40, 35, 25, 20].map(function (v) { return Math.round(v * (0.8 + ab() * 0.3)); }) },
        { n: '二次认证', c: '#36C992', d: [30, 35, 25, 30, 20, 15, 12].map(function (v) { return Math.round(v * (0.8 + ab() * 0.3)); }) },
        { n: '黑名单', c: '#FE7D2D', d: [20, 15, 18, 12, 10, 8, 6].map(function (v) { return Math.round(v * (0.8 + ab() * 0.3)); }) },
        { n: '放行', c: '#7D5EF7', d: [10, 12, 8, 10, 8, 5, 4].map(function (v) { return Math.round(v * (0.8 + ab() * 0.3)); }) }], 160, 11));

    drawDcSens(has);
  }
  function drawDcSens(has) {
    var s = ST.dc;
    var x = s.access === 'app'
      ? ['OA系统', 'HR系统', '供应商系统', '财务系统', 'CRM系统', 'PLM系统', '法务系统', '销售系统', '客服系统']
      : ['user01', 'user02', 'user03', 'user04', 'user05', 'user06', 'user07', 'user08', 'user09'];
    var k = s.access === 'app' ? 1.15 : 1;
    var sr = rng(9301 + periodIdx(s.sens) * 11);
    mk('dcSensBar', optBar(x, [
      { n: '低敏感访问次数', c: '#0CA2F2', d: [800, 620, 520, 480, 420, 380, 300, 260, 200].map(function (v) { return Math.round(v * k * (0.85 + sr() * 0.3)); }) },
      { n: '中敏感访问次数', c: '#FFB020', d: [520, 480, 400, 360, 300, 280, 220, 180, 150].map(function (v) { return Math.round(v * k * (0.85 + sr() * 0.3)); }) },
      { n: '高敏感访问次数', c: '#F54141', d: [220, 200, 180, 160, 140, 120, 100, 80, 60].map(function (v) { return Math.round(v * k * (0.85 + sr() * 0.3)); }) }
    ], true, 1600, 8));
  }

  /* ==========================================================================
     四、资源监视-API监视 /home/resource/api
     ========================================================================== */
  var API_METRIC = {
    'dc-sz': { auth: 7, calls: 3824, ct: 4.3, high: 218, rate: '90%', abnorm: 224, avg: 300, min: 22, max: 524 },
    'dc-bj': { auth: 1, calls: 412, ct: -1.8, high: 36, rate: '96%', abnorm: 18, avg: 240, min: 18, max: 486 },
    'dc-sh': { auth: 0, calls: 0, ct: 0, high: 0, rate: '0%', abnorm: 0, avg: 0, min: 0, max: 0 }
  };
  var API_PROVIDERS = ['hrBuyerID', 'dubbo', 'weather', 'jule', 'Gloria', 'Carol', 'ssc', 'portal', 'bpm', 'ss0'];
  var API_CONSUMERS = ['零信任安全策略中心', 'OA办公', 'GitLab', '报表平台', 'KMS', 'E登录管理后台', 'MCP 网关控制台', '企业邮箱', '堡垒机', 'API 网关'];
  var API_PERIOD = {
    '1小时': ['17:30', '17:35', '17:40', '17:45', '17:50', '17:55', '18:00', '18:05', '18:10', '18:15'],
    '6小时': ['13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
    '12小时': ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00'],
    '24小时': ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00']
  };
  var API_ROWS = [
    ['1', '<span class="tag red">高敏</span>', 'FindByusers01', '国投天气服务', '100%', '110ms', '343094'],
    ['2', '<span class="tag red">高敏</span>', 'FindByusers02', '国投天气服务', '94% <i class="aw up">&#8593;</i>', '103ms', '321585'],
    ['3', '<span class="tag orange">中敏</span>', 'FindByusers03', '国投天气服务', '72% <i class="aw up">&#8593;</i>', '96ms', '291076'],
    ['4', '<span class="tag blue">低敏</span>', 'FindByusers04', '国投天气服务', '68% <i class="aw down">&#8595;</i>', '87ms', '210554'],
    ['5', '<span class="tag orange">中敏</span>', 'FindByusers05', '国投天气服务', '54% <i class="aw down">&#8595;</i>', '62ms', '197622']
  ];

  function apiRender(host) {
    disposeCharts();
    var st = dcStat(window.APP_DC);
    var m = API_METRIC[window.APP_DC] || API_METRIC['dc-sz'];
    var s = ST.api;
    var has = st.svc > 0;
    var ti = periodIdx(s.trend);

    var k = '<div class="stats capi">' + dcSw(2)
      + bigStat({
        icon: 'hb-API_quantity', tint: '#0CA2F2', bg: '#EAF6FE', tt: 'API数量',
        bigK: '总API数量', bigV: String(st.svc),
        rows: [['API授权量', '<b>' + m.auth + '</b>'], ['今日新增API', '<b>36</b>']]
      })
      + bigStat({
        icon: 'hb-API_invocations', tint: '#7D5EF7', bg: '#F1EEFE', tt: 'API调用量',
        bigK: '今日API调用量', bigV: fmt(m.calls),
        rows: [['较昨日', pctRow(m.ct)], ['高危API数量', '<b>' + m.high + '</b>']]
      })
      + bigStat({
        icon: 'hb-API_success_rate', tint: '#14C9C9', bg: '#E7F9F9', tt: 'API成功率',
        bigK: '今日调用成功率', bigV: has ? m.rate : '0%', bigStyle: 'color:#00B42A',
        rows: [['异常量', '<b>' + m.abnorm + '</b>'], ['较昨日', '<span class="up">+1.2% &#8593;</span>']]
      })
      + bigStat({
        icon: 'hb-response_time', tint: '#FF7D00', bg: '#FFF4E8', tt: '响应时间',
        bigK: '平均响应时间(ms)', bigV: String(m.avg),
        rows: [['最快响应', '<b>' + m.min + '</b>'], ['最慢响应', '<b>' + m.max + '</b>']]
      })
      + '</div>';

    var list = s.rank === 'provider' ? API_PROVIDERS : API_CONSUMERS;
    var rankRows = list.map(function (n, i) {
      return [mdl(i + 1), n, fmt(Math.round(32857 / (i + 1) * (0.6 + ti * 0.2)))];
    });
    var trend = '<div class="panel" style="margin-bottom:12px"><div class="ph2"><div class="tabs2"><span class="on" style="cursor:default">API调用趋势</span></div>'
      + segHtml(TABS4H, s.trend, 'api', 'trend')
      + '</div><div class="dcsplit">'
      + '<div id="apiTrend" style="flex:1;min-height:306px;min-width:0"></div>'
      + '<div class="dcside"><div class="sh2">'
      + '<span class="' + (s.rank === 'provider' ? 'on' : '') + '" data-grp="api" data-k="rank" data-v="provider">服务提供者排行</span>'
      + '<span class="' + (s.rank === 'consumer' ? 'on' : '') + '" data-grp="api" data-k="rank" data-v="consumer">服务消费者排行</span></div>'
      + tbl(['排行', s.rank === 'consumer' ? '应用名称' : '服务名称', '总调用量'], has ? rankRows : [], 'sm cen')
      + '</div></div></div>';

    var rowC = '<div class="cols2">'
      + '<div class="cstack">'
      + '<div class="panel"><div class="ph"><h4>API异常量情况分析</h4>' + segHtml(TABS4, s.abnorm, 'api', 'abnorm') + '</div>'
      + '<div class="fillrow" style="display:flex;align-items:stretch;padding:0 4px">'
      + '<div style="width:50%;display:flex;flex-direction:column;text-align:center">'
      + '<div id="apiType" style="flex:1;min-height:200px"></div>'
      + '<div style="font-size:12px;color:#606266;padding-bottom:4px">服务类型统计</div></div>'
      + '<div style="width:50%;display:flex;flex-direction:column;text-align:center">'
      + '<div id="apiCode" style="flex:1;min-height:200px"></div>'
      + '<div style="font-size:12px;color:#606266;padding-bottom:4px">响应状态码统计</div></div>'
      + '</div></div>'

      + '<div class="panel"><div class="ph"><h4>API平均响应时间</h4>' + segHtml(TABS4, s.avg, 'api', 'avg') + '</div>'
      + '<div style="padding:2px 16px 0">' + lgd([['&lt;100ms', '#0CA2F2'], ['100ms-1s', '#36C992'], ['1-10s', '#FE7D2D'], ['&gt;10s', '#FFC53D']]) + '</div>'
      + '<div id="apiRt" class="fillrow" style="min-height:172px"></div></div>'
      + '</div>'

      + '<div class="panel"><div class="ph"><h4>API监控分析</h4>' + segHtml(TABS4, s.mon, 'api', 'mon') + '</div>'
      + '<div style="padding:2px 16px 0">' + lgd([['调用成功', '#0CA2F2'], ['调用失败', '#F54141']]) + '</div>'
      + '<div id="apiMon" class="fillrow" style="min-height:248px"></div>'
      + '<div class="cardtbl">'
      + tbl(['排行', '敏感等级', 'API 名称', '应用服务',
        '日调用成功率<span class="sortic">&#8645;</span>', '平均响应时间<span class="sortic">&#8645;</span>', '累计调用次数<span class="sortic">&#8645;</span>'],
        API_ROWS, 'sm cen tblapi')
      + '</div></div>';

    host.innerHTML = '<div class="hw">' + k + trend + rowC + '</div>';
    bindHost(host);

    /* ---- 图表 ---- */
    var x = API_PERIOD[s.trend] || API_PERIOD['6小时'];
    var r = rng(1301 + ti * 23 + (window.APP_DC === 'dc-sz' ? 0 : 9));
    var base = has ? (window.APP_DC === 'dc-bj' ? 120 : 380) : 0;
    var amp = has ? (window.APP_DC === 'dc-bj' ? 60 : 180) : 0;
    var calls = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'].map(function (_, i) {
      return n0(base + amp * Math.sin(i / 2.7) + (r() - 0.5) * amp * 0.2);
    });
    if (s.rank === 'consumer') calls = calls.map(function (v) { return Math.round(v * 0.86); });
    mk('apiTrend', optLine(x, [{ n: 'API调用量', c: '#0CA2F2', d: fit(calls, x.length), area: true }], null));

    mk('apiType', optDonut(has ? [['SpringCloud类型', 45, '#FE7D2D'], ['http类型', 194, '#0CA2F2'], ['Dubbo类型', 18, '#36C992']] : [],
      ['50%', '50%'], ['30%', '48%'], [String(has ? 257 : 0), '异常量'], { fmt: '{c}\n{b}', fs: 10, line: [10, 14] }));
    mk('apiCode', optDonut(has ? [['404', 65.97, '#0CA2F2'], ['200', 21.05, '#36C992'], ['503', 13.18, '#FE7D2D']] : [],
      ['50%', '50%'], ['30%', '48%'], null, { fmt: '{d}%\n{b}', fs: 10, line: [10, 14] }));

    var ar = rng(2301 + periodIdx(s.avg) * 7);
    mk('apiRt', optBar(['01-30', '01-31', '02-01', '02-02', '02-03', '02-04', '02-05'],
      [{ n: '<100ms', c: '#0CA2F2', d: [300, 180, 220, 80, 260, 190, 110].map(function (v) { return Math.round(v * (0.8 + ar() * 0.35)); }) },
        { n: '100ms-1s', c: '#36C992', d: [60, 42, 50, 20, 60, 45, 30].map(function (v) { return Math.round(v * (0.8 + ar() * 0.35)); }) },
        { n: '1-10s', c: '#FE7D2D', d: [30, 22, 26, 10, 32, 24, 16].map(function (v) { return Math.round(v * (0.8 + ar() * 0.35)); }) },
        { n: '>10s', c: '#FFC53D', d: [12, 8, 10, 4, 14, 10, 6].map(function (v) { return Math.round(v * (0.8 + ar() * 0.35)); }) }], true, 500, 20));

    var mr = rng(3301 + periodIdx(s.mon) * 9);
    mk('apiMon', optBar(['01-30', '01-31', '02-01', '02-02', '02-03', '02-04', '02-05'],
      [{ n: '调用成功', c: '#0CA2F2', d: [180, 110, 140, 70, 150, 130, 80].map(function (v) { return Math.round(v * (0.8 + mr() * 0.35)); }) },
        { n: '调用失败', c: '#F54141', d: [40, 22, 28, 14, 30, 26, 16].map(function (v) { return Math.round(v * (0.8 + mr() * 0.35)); }) }], true, 350, 22));
  }

  /* ==========================================================================
     交互：统一委托
     ========================================================================== */
  function bindHost(host) {
    host.onclick = function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var el = t.closest('[data-dcstep]');
      if (el) {
        var ids = DATA_CENTERS.map(function (d) { return d.id; });
        var i = ids.indexOf(window.APP_DC) + Number(el.getAttribute('data-dcstep'));
        if (i < 0) i = ids.length - 1;
        if (i >= ids.length) i = 0;
        if (typeof setDc === 'function') setDc(ids[i]);
        return;
      }
      el = t.closest('[data-pg]');
      if (el) {
        var s = ST.sys;
        var pages = Math.max(1, Math.ceil(s.alarmTotal / s.alarmSize));
        var p = el.getAttribute('data-pg');
        p = p === 'prev' ? s.alarmPage - 1 : p === 'next' ? s.alarmPage + 1 : Number(p);
        p = Math.min(Math.max(1, p), pages);
        if (p !== s.alarmPage) { s.alarmPage = p; reRender(); }
        return;
      }
      el = t.closest('[data-nk]');
      if (el) {
        var g0 = el.getAttribute('data-grp'), nk = el.getAttribute('data-nk'), v0 = el.getAttribute('data-v');
        if (ST[g0] && ST[g0].node[nk] !== v0) { ST[g0].node[nk] = v0; reRender(); }
        return;
      }
      el = t.closest('[data-grp]');
      if (el) {
        var g = el.getAttribute('data-grp'), k = el.getAttribute('data-k'), v = el.getAttribute('data-v');
        if (ST[g] && ST[g][k] !== v) { ST[g][k] = v; reRender(); }
      }
    };
  }

  var current = { route: '', host: null };
  function reRender() {
    if (!current.host || !current.route) return;
    var hw = current.host.querySelector('.hw');
    var sc = hw ? hw.scrollTop : 0;
    PAGES[current.route].render(current.host);
    var hw2 = current.host.querySelector('.hw');
    if (hw2) hw2.scrollTop = sc;
  }
  function makePage(route, title, fn) {
    PAGES[route] = {
      title: title,
      noPad: true,
      render: function (host) {
        current = { route: route, host: host };
        fn(host);
      }
    };
  }

  makePage('/home/system/index', '系统监视', sysRender);
  makePage('/home/devops/index', '运维监视', devRender);
  makePage('/home/resource/data_center', '数据中心', dcRender);
  makePage('/home/resource/api', 'API监视', apiRender);

})();
