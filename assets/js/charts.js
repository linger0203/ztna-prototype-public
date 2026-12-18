/* ==========================================================================
   ZTNA 管控台原型 · 首页图表底座（纯 SVG，无三方库）
   说明：研发用 echarts（src/layout/Echart/*.vue、Home/System/Resource/Charts/*.vue），
        原型里用一个等价的小实现，配色/网格/轴标签/图例按 echarts 配置逐项对齐：
        - Line/AreaLine：color #0095E5，grid(top20,left3%,right5%,bottom20)，
          面积渐变 rgba(0,149,229,.5) → rgba(0,149,229,.1)，坐标轴线 #e2e3e9，标签 #8F9195
        - Bar：color #0CA2F2，barMaxWidth 60
        - BarStark：堆叠 ['#F27C57','#FEBA2D','#0CA2F2']，图例左上，grid top 50
        - Pie：radius ['35%','55%']，center ['50%','40%']，itemStyle 白边 2px，标签外置
        - PieChartDataCenter：radius ['40%','60%']，legend 右侧竖排，中心总计
        所有函数签名统一 (opts) => svgString，由调用方先量好 w/h 再调用，
        这样图表宽高与卡片内容区严格相等（沁 2026-12-12：图表要跟横向卡片对齐）。
   ========================================================================== */

window.CH = (function () {

  var SEQ = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* 12px 字号下的近似文本宽度：中文 12px，ASCII 约 6.4px */
  function tw(str, size) {
    var n = 0;
    String(str == null ? '' : str).split('').forEach(function (ch) {
      n += /[\u4e00-\u9fa5\uff00-\uffef]/.test(ch) ? size : size * 0.55;
    });
    return n;
  }

  function fmt(v) {
    if (v == null || isNaN(v)) return '0';
    var n = Number(v);
    if (Math.abs(n) >= 10000) return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (Math.round(n * 100) / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* 取「好看的」纵轴上限与步长，minInterval=1 时不出现小数刻度 */
  function ticks(max, minInterval, count) {
    count = count || 5;
    max = Number(max) || 0;
    if (max <= 0) max = minInterval ? 4 : 1;
    var raw = max / count;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
    if (minInterval) step = Math.max(minInterval, Math.round(step));
    var top = Math.ceil(max / step) * step;
    var out = [];
    for (var v = 0; v <= top + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000);
    return { top: top, list: out, step: step };
  }

  /* 平滑曲线：Catmull-Rom → 三次贝塞尔 */
  function smooth(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return 'M' + pts[0].x + ',' + pts[0].y;
    var d = 'M' + pts[0].x + ',' + pts[0].y;
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[i + 2] || p2;
      var c1x = p1.x + (p2.x - p0.x) / 6;
      var c1y = p1.y + (p2.y - p0.y) / 6;
      var c2x = p2.x - (p3.x - p1.x) / 6;
      var c2y = p2.y - (p3.y - p1.y) / 6;
      d += 'C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + p2.x + ',' + p2.y;
    }
    return d;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function axisX(o) {
    /* x 轴：轴线 + 标签（标签按最小间距抽稀，末尾始终保留） */
    var s = '';
    s += '<line x1="' + o.x0 + '" y1="' + o.y1 + '" x2="' + o.x1 + '" y2="' + o.y1 + '" stroke="' + o.line + '" stroke-width="1"/>';
    var n = o.labels.length;
    if (!n) return s;
    var gap = o.gap || 46;
    var stepIdx = Math.max(1, Math.ceil((gap / Math.max(1, (o.x1 - o.x0))) * n));
    var last = -99;
    o.labels.forEach(function (lb, i) {
      var x = o.x0 + (n === 1 ? (o.x1 - o.x0) / 2 : (o.x1 - o.x0) * i / (n - 1));
      var show = i === n - 1 || (i - last >= stepIdx);
      if (!show) return;
      last = i;
      s += '<text x="' + x + '" y="' + (o.y1 + 16) + '" fill="#8F9195" font-size="12" text-anchor="middle">'
        + esc(lb) + '</text>';
    });
    return s;
  }

  function axisY(o) {
    /* y 轴：虚线网格 + 左侧标签（grid containLabel 效果） */
    var s = '';
    o.t.list.forEach(function (v) {
      var y = o.y1 - (o.y1 - o.y0) * (v / o.t.top);
      s += '<line x1="' + o.x0 + '" y1="' + y + '" x2="' + o.x1 + '" y2="' + y + '" stroke="#F0F0F0" stroke-width="1"'
        + (o.dash ? ' stroke-dasharray="4 4"' : '') + '/>';
      s += '<text x="' + (o.x0 - 8) + '" y="' + (y + 4) + '" fill="#8F9195" font-size="12" text-anchor="end">'
        + esc(o.fmtY ? o.fmtY(v) : fmt(v)) + '</text>';
    });
    return s;
  }

  function wrap(w, h, inner) {
    return '<svg class="ch-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"'
      + ' preserveAspectRatio="none" role="img">' + inner + '</svg>';
  }

  /* ---------------------------- 折线 / 面积 ---------------------------- */
  function line(o) {
    var w = Math.max(40, Math.round(o.w)), h = Math.max(40, Math.round(o.h));
    var labels = o.labels || [];
    var series = o.series || [];
    var all = [], all2 = [];
    series.forEach(function (s) {
      (s.axis === 2 ? all2 : all).push.apply(s.axis === 2 ? all2 : all, s.data.map(function (v) { return Number(v) || 0; }));
    });
    var maxV = o.max != null ? o.max : Math.max.apply(null, all.concat([0]));
    var t = ticks(maxV, o.minInterval);
    var t2 = all2.length ? ticks(Math.max.apply(null, all2.concat([0])), 0) : null;
    var labelW = 0, labelW2 = 0;
    t.list.forEach(function (v) { labelW = Math.max(labelW, tw(fmt(v), 12)); });
    if (t2) t2.list.forEach(function (v) { labelW2 = Math.max(labelW2, tw(fmt(v), 12)); });
    var padL = Math.ceil(labelW) + 16;
    var padR = t2 ? Math.ceil(labelW2) + 22 : (o.grid && o.grid.right != null ? o.grid.right : 16);
    var legendH = o.legend && o.legend.length ? 28 : 0;
    var axisNameH = (o.yName || o.y2Name) ? 18 : 0;
    var padT = 14 + axisNameH + legendH;
    var padB = o.rotate ? 26 : 24;
    var x0 = padL, x1 = w - padR, y0 = padT, y1 = h - padB;
    /* 容器被压到很矮时兜底，避免出现负高度的 rect（浏览器会报 SVG 属性错误） */
    if (y1 - y0 < 10) y1 = y0 + 10;
    var ax = { x0: x0, x1: x1, y0: y0, y1: y1, labels: labels, t: t, gap: 60, fmtY: o.fmtY };
    var s = '';
    /* 双 Y 轴轴名（ECharts yAxis.name），置于图例上方左右两端 */
    if (o.yName) s += '<text x="' + x0 + '" y="11" fill="#8F9195" font-size="12" text-anchor="end">' + esc(o.yName) + '</text>';
    if (o.y2Name) s += '<text x="' + (x1 + padR - 2) + '" y="11" fill="#8F9195" font-size="12" text-anchor="end">' + esc(o.y2Name) + '</text>';
    if (legendH) {
      var lx = padL - 6;
      var ly = 14 + axisNameH;
      o.legend.forEach(function (lg) {
        s += '<circle cx="' + (lx + 5) + '" cy="' + ly + '" r="5" fill="' + lg.color + '"/>';
        s += '<text x="' + (lx + 15) + '" y="' + (ly + 4) + '" fill="#8F9195" font-size="12">' + esc(lg.name) + '</text>';
        lx += 25 + tw(lg.name, 12) + 14;
      });
    }
    s += axisY(ax) + axisX(ax);
    if (t2) {
      t2.list.forEach(function (v) {
        var y = y1 - (y1 - y0) * (v / t2.top);
        s += '<text x="' + (x1 + 8) + '" y="' + (y + 4) + '" fill="#8F9195" font-size="12" text-anchor="start">' + esc(fmt(v)) + '</text>';
      });
    }
    var uid = 'cg' + (++SEQ);
    series.forEach(function (se) {
      var color = se.color || '#0095E5';
      var top = se.axis === 2 && t2 ? t2.top : t.top;
      var pts = se.data.map(function (v, i) {
        var x = labels.length === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / Math.max(1, labels.length - 1);
        var y = y1 - (y1 - y0) * (Math.max(0, Number(v) || 0) / top);
        return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
      });
      var path = smooth(pts);
      if (se.area !== false) {
        s = '<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1">'
          + '<stop offset="0" stop-color="' + color + '" stop-opacity=".5"/>'
          + '<stop offset="1" stop-color="' + color + '" stop-opacity=".1"/></linearGradient></defs>' + s;
        s += '<path d="' + path + 'L' + pts[pts.length - 1].x + ',' + y1 + 'L' + pts[0].x + ',' + y1 + 'Z" fill="url(#' + uid + ')"/>';
      }
      s += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      if (o.dots !== false) {
        pts.forEach(function (p) {
          s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="3" fill="#fff" stroke="' + color + '" stroke-width="2"/>';
        });
      }
    });
    return wrap(w, h, s);
  }

  /* ---------------------------- 柱状 ---------------------------- */
  function bar(o) {
    var w = Math.max(40, Math.round(o.w)), h = Math.max(40, Math.round(o.h));
    var labels = o.labels || [];
    var data = (o.data || []).map(function (v) { return Number(v) || 0; });
    var t = ticks(Math.max.apply(null, data.concat([0])), o.minInterval);
    var labelW = 0;
    t.list.forEach(function (v) { labelW = Math.max(labelW, tw(fmt(v), 12)); });
    var padL = Math.ceil(labelW) + 16;
    var padR = 16;
    var padT = 14;
    var rot = o.rotate || 0;
    var maxLabel = 0;
    labels.forEach(function (l) { maxLabel = Math.max(maxLabel, tw(l, 12)); });
    var padB = rot ? Math.min(70, 18 + maxLabel * Math.sin(rot * Math.PI / 180)) : 26;
    var x0 = padL, x1 = w - padR, y0 = padT, y1 = h - padB;
    /* 容器被压到很矮时兜底，避免出现负高度的 rect（浏览器会报 SVG 属性错误） */
    if (y1 - y0 < 10) y1 = y0 + 10;
    var s = axisY({ x0: x0, x1: x1, y0: y0, y1: y1, t: t, fmtY: o.fmtY }) + '<line x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '" stroke="#e2e3e9"/>';
    var n = Math.max(1, labels.length);
    var band = (x1 - x0) / n;
    var bw = Math.min(o.maxBarWidth || 60, band * 0.55);
    var lbW = 0;
    labels.forEach(function (l) { lbW = Math.max(lbW, tw(l, 12)); });
    var lbStep = Math.max(1, Math.ceil((o.rotate ? Math.max(52, lbW * 0.62) : lbW + 14) / band));
    data.forEach(function (v, i) {
      var cx = x0 + band * i + band / 2;
      var bh = (y1 - y0) * (v / t.top);
      s += '<rect x="' + (cx - bw / 2) + '" y="' + (y1 - bh) + '" width="' + bw + '" height="' + Math.max(0, bh) + '" fill="' + (o.color || '#0CA2F2') + '"/>';
      var lb = (i % lbStep === 0) ? (labels[i] || '') : '';
      if (!lb) return;
      if (rot) {
        s += '<text x="' + cx + '" y="' + (y1 + 12) + '" fill="#8F9195" font-size="12" text-anchor="end"'
          + ' transform="rotate(-' + rot + ' ' + cx + ' ' + (y1 + 12) + ')">' + esc(lb) + '</text>';
      } else {
        s += '<text x="' + cx + '" y="' + (y1 + 16) + '" fill="#8F9195" font-size="12" text-anchor="middle">' + esc(lb) + '</text>';
      }
    });
    return wrap(w, h, s);
  }

  /* ---------------------------- 堆叠柱状 ---------------------------- */
  function stack(o) {
    var w = Math.max(40, Math.round(o.w)), h = Math.max(40, Math.round(o.h));
    var labels = o.labels || [];
    var series = o.series || [];
    var sums = labels.map(function (_, i) {
      return series.reduce(function (a, se) { return a + (Number(se.data[i]) || 0); }, 0);
    });
    var t = ticks(Math.max.apply(null, sums.concat([0])), o.minInterval);
    var labelW = 0;
    t.list.forEach(function (v) { labelW = Math.max(labelW, tw(fmt(v), 12)); });
    var padL = Math.ceil(labelW) + 16;
    var padR = 16;
    var legendH = o.legend === false ? 0 : 28;
    var padT = 14 + legendH;
    var rot = o.rotate || 0;
    var maxLabel = 0;
    labels.forEach(function (l) { maxLabel = Math.max(maxLabel, tw(l, 12)); });
    var padB = rot ? Math.min(66, 18 + maxLabel * Math.sin(rot * Math.PI / 180)) : 26;
    var x0 = padL, x1 = w - padR, y0 = padT, y1 = h - padB;
    /* 容器被压到很矮时兜底，避免出现负高度的 rect（浏览器会报 SVG 属性错误） */
    if (y1 - y0 < 10) y1 = y0 + 10;
    var s = '';
    /* 图例（legend: left / top 0） */
    if (o.legend !== false) {
      var lx = padL - 6, ly = 14;
      series.forEach(function (se) {
        var need = 25 + tw(se.name, 12) + 14;
        if (lx + need > w - 6) { lx = padL - 6; ly += 18; }
        s += '<circle cx="' + (lx + 5) + '" cy="' + ly + '" r="5" fill="' + se.color + '"/>';
        s += '<text x="' + (lx + 15) + '" y="' + (ly + 4) + '" fill="#8F9195" font-size="12">' + esc(se.name) + '</text>';
        lx += need;
      });
    }
    s += axisY({ x0: x0, x1: x1, y0: y0, y1: y1, t: t, fmtY: o.fmtY, dash: true })
      + '<line x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '" stroke="#e2e3e9"/>';
    var n = Math.max(1, labels.length);
    var band = (x1 - x0) / n;
    var bw = Math.min(o.maxBarWidth || 46, band * 0.5);
    var lbW = 0;
    labels.forEach(function (l) { lbW = Math.max(lbW, tw(l, 12)); });
    var lbStep = Math.max(1, Math.ceil((rot ? Math.max(52, lbW * 0.62) : lbW + 14) / band));
    labels.forEach(function (lb, i) {
      var cx = x0 + band * i + band / 2;
      var acc = 0;
      var showLb = (i % lbStep === 0);
      series.forEach(function (se) {
        var v = Number(se.data[i]) || 0;
        if (!v) return;
        var hh = (y1 - y0) * (v / t.top);
        var yTop = y1 - (y1 - y0) * ((acc + v) / t.top);
        s += '<rect x="' + (cx - bw / 2) + '" y="' + yTop + '" width="' + bw + '" height="' + hh + '" fill="' + se.color + '"/>';
        acc += v;
      });
      if (!showLb) return;
      if (rot) {
        s += '<text x="' + cx + '" y="' + (y1 + 12) + '" fill="#8F9195" font-size="12" text-anchor="end"'
          + ' transform="rotate(-' + rot + ' ' + cx + ' ' + (y1 + 12) + ')">' + esc(lb) + '</text>';
      } else {
        s += '<text x="' + cx + '" y="' + (y1 + 16) + '" fill="#8F9195" font-size="12" text-anchor="middle">' + esc(lb) + '</text>';
      }
    });
    return wrap(w, h, s);
  }

  /* ---------------------------- 环形 ---------------------------- */
  var PIE_COLORS = ['#29B6F6', '#36C992', '#F07852', '#FEBA2D', '#9083F6', '#A783E5', '#5CA3FB', '#45CBC3', '#97C55C', '#EDDF80'];
  var DC_COLORS = ['#29B6F6', '#97C55C', '#FBBC3A', '#D787E6', '#5CA3FB', '#45CBC3', '#EDDF80', '#36C987', '#F27C57', '#A783E5'];

  function arcPath(cx, cy, r1, r2, a1, a2) {
    var p = function (r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    var large = (a2 - a1) > Math.PI ? 1 : 0;
    var o1 = p(r2, a1), o2 = p(r2, a2), i2 = p(r1, a2), i1 = p(r1, a1);
    return 'M' + o1[0].toFixed(2) + ',' + o1[1].toFixed(2)
      + 'A' + r2 + ',' + r2 + ' 0 ' + large + ' 1 ' + o2[0].toFixed(2) + ',' + o2[1].toFixed(2)
      + 'L' + i2[0].toFixed(2) + ',' + i2[1].toFixed(2)
      + 'A' + r1 + ',' + r1 + ' 0 ' + large + ' 0 ' + i1[0].toFixed(2) + ',' + i1[1].toFixed(2) + 'Z';
  }

  function donut(o) {
    var w = Math.max(60, Math.round(o.w)), h = Math.max(60, Math.round(o.h));
    var items = (o.items || []).filter(function (it) { return it && (it.name || Number(it.value)); });
    var s = '';
    var legendRight = !!o.legendRight;
    var legendW = 0;
    if (legendRight && items.length) {
      var mw = 0;
      items.forEach(function (it) { mw = Math.max(mw, tw(it.name, 12)); });
      legendW = Math.ceil(mw) + 28;
    }
    var boxW = w - legendW;
    var cx = legendRight ? boxW / 2 : w / 2;
    var cy = h * (o.cy || (legendRight ? 0.5 : 0.42));
    var minSide = Math.min(boxW, h);
    var rOut = minSide / 2 * (o.outer || (legendRight ? 0.78 : 0.55));
    var rIn = rOut * (o.inner || 0.636);
    var labelShow = o.labels !== false && !legendRight;
    var total = items.reduce(function (a, it) { return a + (Number(it.value) || 0); }, 0);
    if (!items.length || total <= 0) {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rOut + '" fill="none" stroke="#F2F3F5" stroke-width="' + (rOut - rIn) + '"/>';
      if (o.center) {
        s += '<text x="' + cx + '" y="' + (cy - 2) + '" fill="#2E3239" font-size="24" font-weight="500" text-anchor="middle">' + esc(o.center.value || 0) + '</text>';
        if (o.center.label) s += '<text x="' + cx + '" y="' + (cy + 18) + '" fill="#54575D" font-size="12" text-anchor="middle">' + esc(o.center.label) + '</text>';
      }
    } else {
      var acc = -Math.PI / 2;
      items.forEach(function (it, i) {
        var a2 = acc + Math.PI * 2 * ((Number(it.value) || 0) / total);
        var color = it.color || (o.dcPalette ? DC_COLORS : PIE_COLORS)[i % 10];
        if (it.color === '#F2F3F5') { acc = a2; return; }
        s += '<path d="' + arcPath(cx, cy, rIn, rOut, acc + 0.008, Math.max(acc + 0.008, a2 - 0.008)) + '" fill="' + color + '" stroke="#fff" stroke-width="2"/>';
        if (labelShow && (Number(it.value) / total) > 0.04) {
          var mid = (acc + a2) / 2;
          var lx = cx + Math.cos(mid) * (rOut + 10);
          var ly = cy + Math.sin(mid) * (rOut + 10);
          var right = Math.cos(mid) >= 0;
          var tx = lx + (right ? 6 : -6);
          s += '<polyline points="' + (cx + Math.cos(mid) * rOut) + ',' + (cy + Math.sin(mid) * rOut) + ' ' + lx + ',' + ly + ' ' + (tx + (right ? 4 : -4)) + ',' + ly
            + '" fill="none" stroke="' + color + '" stroke-width="1"/>';
          s += '<text x="' + tx + '" y="' + (ly + 4) + '" fill="#8F9195" font-size="12" text-anchor="' + (right ? 'start' : 'end') + '">'
            + esc(it.name) + ' <tspan fill="#2E3239">' + Math.round(Number(it.value) / total * 100) + '%</tspan></text>';
        }
        acc = a2;
      });
      if (o.center) {
        s += '<text x="' + cx + '" y="' + (cy - 2) + '" fill="#2E3239" font-size="24" font-weight="500" text-anchor="middle">' + esc(o.center.value || 0) + '</text>';
        if (o.center.label) s += '<text x="' + cx + '" y="' + (cy + 18) + '" fill="#54575D" font-size="12" text-anchor="middle">' + esc(o.center.label) + '</text>';
      }
    }
    if (legendRight && items.length) {
      var lh = items.length * 20;
      var ly0 = cy - lh / 2 + 10;
      var lx0 = w - legendW + 6;
      items.forEach(function (it, i) {
        var color = it.color || DC_COLORS[i % 10];
        s += '<circle cx="' + (lx0 + 5) + '" cy="' + (ly0 + i * 20) + '" r="5" fill="' + color + '"/>';
        s += '<text x="' + (lx0 + 16) + '" y="' + (ly0 + i * 20 + 4) + '" fill="#8F9195" font-size="12">' + esc(it.name) + '</text>';
      });
    }
    return wrap(w, h, s);
  }

  /* ---------------------------- 词云 ---------------------------- */
  /* 3 列 × 4 行网格（大词居中），字号 13–30，行距 25% 高，保证任意窗口下不重叠 */
  var CLOUD_SLOT = [
    [50, 22, 1.0], [22, 40, 0.82], [78, 40, 0.78], [50, 50, 0.9],
    [22, 62, 0.72], [78, 62, 0.68], [50, 78, 0.74], [22, 20, 0.55],
    [78, 20, 0.52], [22, 80, 0.5], [78, 80, 0.48], [50, 90, 0.44]
  ];
  function wordCloud(o) {
    var w = Math.max(60, Math.round(o.w)), h = Math.max(60, Math.round(o.h));
    var items = (o.items || []).slice(0, CLOUD_SLOT.length);
    var maxV = Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
    var s = '';
    if (!items.length) return wrap(w, h, '<text x="' + (w / 2) + '" y="' + (h / 2) + '" fill="#8F9195" font-size="12" text-anchor="middle">暂无数据</text>');
    var sorted = items.slice().sort(function (a, b) { return b.value - a.value; });
    sorted.forEach(function (it, i) {
      var slot = CLOUD_SLOT[i] || CLOUD_SLOT[CLOUD_SLOT.length - 1];
      var fs = Math.max(13, Math.min(30, Math.round(13 + 16 * Math.pow(it.value / maxV, 0.7))));
      var cx = w * slot[0] / 100, cy = h * slot[1] / 100;
      var color = ['#29B6F6', '#F07852', '#36C992', '#9083F6', '#FEBA2D'][i % 5];
      s += '<text x="' + cx + '" y="' + cy + '" fill="' + color + '" fill-opacity="' + (0.65 + 0.35 * (it.value / maxV)) + '"'
        + ' font-size="' + fs + '" text-anchor="middle">' + esc(it.name) + '</text>';
    });
    return wrap(w, h, s);
  }

  return {
    line: line,
    bar: bar,
    stack: stack,
    donut: donut,
    wordCloud: wordCloud,
    fmt: fmt,
    tw: tw,
    PIE_COLORS: PIE_COLORS,
    DC_COLORS: DC_COLORS,
    SEV_COLORS: ['#F27C57', '#FEBA2D', '#0CA2F2']
  };
})();
