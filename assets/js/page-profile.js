/* ==========================================================================
   资源 › 应用画像（/resource/publish/profile）— 1.8.5.0 新增
   交互口径承自旧原型 10_原型/_build/lists_profile.js（2026-12-11 沁指正后对齐）：
     · 一个应用都没学过 → 整页引导（还没有应用画像），不出现左列表
     · 有应用但没选中 → 左列表 + 「选一个应用看画像」缺省页，不自动选中
     · 新建学习：跨数据中心/分组多选，逐个可改时长，默认 7 天，可批量应用
     · 设置（2026-12-17 研发《应用画像设置合并方案》，同日两轮按沁反馈改）：两个独立数据块
       （白块 + 块间 8px 浅灰分隔带 + 贴抽屉左边的蓝竖条标题）——
       数据分析引擎（启用开关 / 管控引擎地址 / 身份 ID / 身份密钥 / 测试连接 / 网关上报地址 / UDP 端口 / 缓存条数 / 请求内容 / 返回内容）
       + 语义分析（当前提示词）；两个地址都是引擎地址，只是使用方不同；不折叠、正文不堆说明，`?` 气泡一句话到底
   每次变更都写一条操作日志，落到 审计 › 操作日志（资源 / 应用画像）。
   ========================================================================== */
(function () {
  var S = {
    app: null, batch: null, tab: 0, open: {}, kw: '',
    modKw: '', modPage: 1, expAll: false,          /* 模块清单：搜索 / 分页 / 展开全部 */
    modSel: {}, modSelKey: '',                     /* 模块清单批量删除：勾选的模块索引（key=应用|批次，换应用/批次/搜索/重排即清空） */
    anSort: 'ord', ringSel: 0,                     /* 模块分析：排序口径（ord 模块顺序 / cnt 调用量）/ 环形图选档 */
    reqU: '', reqIp: '', reqKw: '', reqS: '', reqE: '', reqPage: 1,   /* 请求列表：用户 / IP / API 关键字 / 时间区间 / 分页 */
    reqHide: { bg: true, timed: true, chan: true },                    /* 隐藏后台请求 / 定时刷新 / Channel */
    flash: '',                                     /* 新建学习后高亮新批次 */
    /* 版本对比（旧原型 pfCmp* 口径）：接管整个内容区，基线可任意切换，
       采纳先落草稿，点「保存修改」才写进当前画像 */
    cmp: { on: false, base: '', sel: '', only: '', draft: {}, chk: {} }
  };
  var SEL = {};                 /* 新建学习：{ appId: 天数 } */
  /* 评审直达：?drawer=setting / ?drawer=learn 直接拉起对应抽屉，只生效一次 */
  var AUTO_DRAWER = (/drawer=(setting|learn)/.exec(location.hash.split('?')[1] || '') || [])[1] || '';
  var autoDone = false;

  function appById(id) { return PF_APPS.filter(function (a) { return a.id === id; })[0]; }
  /* 每个批次有自己的模块副本：不然「采纳基线」改的是 PF_MODULES 共享引用，
     会把基线版本一起改掉（版本对比就永远看不出差异） */
  function modsOf(app, batch) {
    var list = PF_MODULES[app.id] || [];
    if (!batch) return list;
    if (batch.st === 'lr') return [];      /* 学习中只采请求，还没聚类出模块 */
    if (!batch._mods) {
      var n = batch.mod == null ? list.length : batch.mod;
      batch._mods = list.slice(0, n).map(function (m) {
        return {
          n: m.n, nEn: m.nEn, main: m.main, api: m.api, cnt: m.cnt, usr: m.usr,
          sens: m.sens, apis: (m.apis || []).slice()
        };
      });
      /* 历史批次按 PF_MOD_VARIANT 覆盖，让版本对比有真实差异可看 */
      var variant = (window.PF_MOD_VARIANT || {})[batch.id] || [];
      variant.forEach(function (v) {
        batch._mods.forEach(function (m) {
          if (m.n !== v.from) return;
          if (v.n) m.n = v.n;
          if (v.main) m.main = v.main;
          if (v.apis) { m.apis = v.apis.slice(); m.api = m.apis.length; }
          if (v.sens != null) m.sens = v.sens;
        });
      });
    }
    return batch._mods;
  }
  function batchOf(app) {
    if (!app) return null;
    return app.batches.filter(function (b) { return b.id === S.batch; })[0] || app.batches[0];
  }
  function stBadge(st) {
    var map = {
      pd: ['待发布', 'blue'], pb: ['已发布', 'green'], rp: ['已取消', 'gray'], lr: ['学习中', 'orange'], an: ['分析中', 'blue']
    };
    var m = map[st] || ['—', 'gray'];
    return UI.stCell(m[0], m[1]);
  }
  function num(n) { return n == null ? '—' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function nowStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' '
      + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  /* 应用画像的变更统一记到 审计 › 操作日志（资源 / 应用画像），画像页内不另存一份 */
  function audit(act, detail, appName) {
    OP_LOGS.unshift({
      t: nowStr(), u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像',
      act: act, ok: '成功', detail: detail || '—', app: appName || '—'
    });
  }

  /* ---------------------------- 插画 ---------------------------- */
  /* 空态插图（UI 2026-12-18 新出「还没有应用画像」，640×360 @2x） */
  var ILL_INIT = '<img class="pf-ill" src="assets/img/pf-empty.png" width="280" height="158" alt="" aria-hidden="true">';

  var ILL_PICK = '<svg viewBox="0 0 220 132" width="220" height="132" fill="none" aria-hidden="true">'
    + '<rect x="34" y="22" width="150" height="92" rx="6" fill="#F7FAFD" stroke="#DCE7F2" stroke-width="1.4"/>'
    + '<rect x="44" y="34" width="86" height="10" rx="3" fill="#E4EEF7"/>'
    + '<rect x="44" y="52" width="120" height="8" rx="3" fill="#EDF4FA"/>'
    + '<rect x="44" y="68" width="120" height="8" rx="3" fill="#EDF4FA"/>'
    + '<rect x="44" y="84" width="96" height="8" rx="3" fill="#EDF4FA"/>'
    + '<path d="M158 74h22m0 0l-7-7m7 7l-7 7" stroke="#8FC3EA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<rect x="186" y="52" width="26" height="44" rx="4" fill="#fff" stroke="#8FC3EA" stroke-width="1.5"/>'
    + '<rect x="192" y="60" width="14" height="4" rx="2" fill="#BFDCF2"/>'
    + '<rect x="192" y="70" width="14" height="4" rx="2" fill="#E4EFF8"/>'
    + '<rect x="192" y="80" width="10" height="4" rx="2" fill="#E4EFF8"/>'
    + '</svg>';

  /* 分析中插图（UI 2026-12-18 新出「正在分析模块结构」，642×360 @2x） */
  var ILL_ANALYZE = '<img class="pf-ill" src="assets/img/pf-analyzing.png" width="280" height="157" alt="" aria-hidden="true">';

  /* ---------------------------- 主渲染 ---------------------------- */
  /* 查询串只在「变了」的时候解析一次：否则每点一次批次 / 切一次页签重渲染，
     hash 里的 app / tab 又把人打回原位，看起来就是「点了没反应」 */
  var lastQuery = null;
  function render(host) {
    dtpClose();          /* 重绘前先收掉时间区间面板，别留一个悬在 body 上 */
    var qs = location.hash.split('?')[1] || '';
    if (qs !== lastQuery) {
      lastQuery = qs;
      qs.split('&').forEach(function (kv) {
        var k = kv.split('=')[0], v = decodeURIComponent(kv.split('=')[1] || '');
        if (k === 'app' && v) { S.app = v; S.batch = null; }
        if (k === 'tab' && v !== '') S.tab = +v;
      });
    }
    if (S.app && !appById(S.app)) S.app = null;
    /* 应用画像跟着数据中心走：切到别的研究中心，当前应用若不属于它就取消选中，
       回到「选一个应用看画像」缺省页，而不是继续显示上一个中心的画像 */
    if (S.app) {
      var curApp = appById(S.app);
      if (curApp && curApp.dc !== curDc().n) { S.app = null; S.batch = null; }
    }
    /* 默认进页面不自动选中任何应用，右侧给缺省页（对齐旧原型 pfMainHtml 2026-11-17）：
       自动选中第一个会让人以为「这就是这个应用的画像」，而他可能想看的是另一个 */

    /* 一个应用都还没学过：左列表没有信息价值，整页给引导（对齐旧原型 pfMainHtml） */
    var anyBatch = dcAppList().some(function (a) { return (a.batches || []).length > 0; });
    if (!anyBatch) {
      host.innerHTML = '<div class="pf-master"><div class="pf-right pf-full">' + initHtml() + '</div></div>';
      bind(host);
      openAutoDrawer();
      return;
    }

    host.innerHTML = '<div class="pf-wrap">' + leftHtml() + rightHtml(appById(S.app)) + '</div>';
    bind(host);
    openAutoDrawer();
  }

  function openAutoDrawer() {
    if (autoDone || !AUTO_DRAWER) return;
    autoDone = true;
    setTimeout(function () { AUTO_DRAWER === 'learn' ? learnDrawer(S.app || null) : settingDrawer(); }, 60);
  }

  function initHtml() {
    return '<div class="pf-init pf-init-empty">' + ILL_INIT
      + '<div class="t1">还没有应用画像</div>'
      + '<div class="t2">首次使用需先完成应用画像设置，再新建应用学习。</div>'
      + '<button class="el-button el-button--primary pf-cta" data-act="setting">去设置</button>'
      + '</div>';
  }

  function pickHtml() {
    return '<div class="pf-init">' + ILL_PICK
      + '<div class="t1">选一个应用看画像</div>'
      + '<div class="t2">选择一个应用，查看它的学习批次与画像结果</div>'
      + '</div>';
  }

  /* 应用画像只列当前数据中心下的应用（研发各列表接口都带 data_center_id） */
  function dcAppList() {
    var dcn = curDc().n;
    return PF_APPS.filter(function (a) { return a.dc === dcn; });
  }

  function leftHtml() {
    var all = dcAppList();
    var list = all.filter(function (a) { return (a.batches || []).length > 0; })
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    if (S.kw) list = list.filter(function (a) { return a.name.indexOf(S.kw) > -1 || a.id.indexOf(S.kw) > -1; });
    var h = '<div class="pf-left"><div class="pf-left-head">'
      + '<div class="row1"><span class="t">应用<span class="cnt">' + all.filter(function (a) { return (a.batches || []).length > 0; }).length + '</span></span>'
      + '<span class="lk pf-newlearn" data-act="new-learn">' + uiIcon('newly_added', 12) + '新建学习</span></div>'
      + '<div class="sch">' + UI.input('搜索应用名称或标识', S.kw, 'data-kw="1"') + '</div>'
      + '</div><div class="pf-app-list">';
    if (!list.length) h += '<div class="empty-block" style="padding:40px 0;font-size:13px">无匹配应用</div>';
    list.forEach(function (a) {
      var st = stateOf(a);
      var badge = st === 'lr' ? '<span class="tag tag-orange">学习中</span>'
        : st === 'an' ? '<span class="tag tag-blue">分析中</span>'
        : st === 'pd' ? '<span class="tag tag-blue">待发布</span>'
        : st === 'pb' ? '<span class="tag tag-green">已发布</span>'
        : '<span class="tag tag-gray">已取消</span>';
      h += '<div class="pf-app' + (S.app === a.id ? ' on' : '') + '" data-app="' + a.id + '">'
        + '<div class="r1"><span class="nm" title="' + esc(a.name) + '">' + esc(a.name) + '</span>' + badge
        + '</div><div class="sub"><span>' + a.batches.length + ' 个版本</span><span>添加于 ' + a.at + '</span></div></div>';
    });
    return h + '</div></div>';
  }

  function dcOfGroup(grp) {
    var hit = PF_DC.filter(function (d) { return d.grps.indexOf(grp) > -1; })[0];
    return hit ? hit.n : '—';
  }
  /* 应用所属数据中心的权威口径：WEB_APPS.dc（dc-sz / dc-bj…）→ DATA_CENTERS 名称。
     分组名在不同中心会重名（如「零信任应用组」既有深圳应用也有北京 KMS），不能拿分组反推中心。 */
  function dcNameOfMeta(meta) {
    if (!meta) return '—';
    if (meta.dc && meta.dc.indexOf('dc-') === 0) {
      var hit = DATA_CENTERS.filter(function (d) { return d.id === meta.dc; })[0];
      if (hit) return hit.n;
    }
    if (meta.dc && meta.dc !== '—' && meta.dc.indexOf('dc-') !== 0) return meta.dc;
    return dcOfGroup(meta.grp);
  }
  function appDcLabel(a) {
    if (!a) return '—';
    if (a.dc && a.dc.indexOf('dc-') === 0) return dcNameOfMeta(a);
    if (a.dc) return a.dc;
    return dcOfGroup(a.grp);
  }

  function onProfilePage() {
    return location.hash.replace(/^#/, '').split('?')[0] === '/resource/publish/profile';
  }

  function stateOf(a) {
    var b = a.batches || [];
    /* 应用级状态按「需要人动手」的优先级取：学习中 > 分析中 > 待发布 > 已发布 > 已取消 */
    var o = ['lr', 'an', 'pd', 'pb', 'rp'];
    for (var k = 0; k < o.length; k++) for (var i = 0; i < b.length; i++) if (b[i].st === o[k]) return o[k];
    return 'none';
  }

  function rightHtml(app) {
    if (!app) {
      return '<div class="pf-right"><div class="pf-head"><div class="tt">'
        + '<div class="t1">应用画像</div>'
        + '<div class="t2">左侧列出已学过或正在学的应用</div>'
        + '</div><div class="acts"><button class="el-button" data-act="setting">设置</button></div></div>'
        + '<div class="pf-body pf-body-full">' + pickHtml() + '</div></div>';
    }
    var batch = batchOf(app);
    var learning = batch && batch.st === 'lr';
    var h = '<div class="pf-right"><div class="pf-head"><div class="tt">'
      + '<div class="t1">' + esc(app.name) + '</div>'
      + '<div class="t2">' + esc(app.dc) + ' / ' + esc(app.grp) + ' · 标识 ' + esc(app.id)
      + (learning ? ' · <b style="color:var(--sag-primary-color)">学习中，暂不可再次发起</b>' : '') + '</div></div>'
      + '<div class="acts">'
      + '<button class="el-button" data-act="setting">设置</button>'
      + '<button class="el-button" data-act="del-app">删除应用</button>'
      + '<button class="el-button el-button--primary"' + (learning ? ' disabled title="该应用正在学习中"' : ' data-act="learn"') + '>开始学习</button>'
      + '</div></div><div class="pf-body' + (S.cmp.on ? ' pf-body-cmp' : '') + '">'
      + batchTableHtml(app, batch) + contentHtml(app, batch) + '</div></div>';
    return h;
  }

  /* 学习中的「剩余 / 进度」按批次时间实时算，不写死文案（否则页面放一天就对不上） */
  function leftOf(b) {
    var end = new Date(String(b.et).replace(/-/g, '/')).getTime();
    var ms = end - Date.now();
    if (ms <= 0) return '已到学习窗口';
    var hh = Math.round(ms / 3600000);
    var d = Math.floor(hh / 24), h = hh % 24;
    return (d ? d + ' 天 ' : '') + h + ' 小时';
  }
  function pctOf(b) {
    var a = new Date(String(b.ct).replace(/-/g, '/')).getTime();
    var z = new Date(String(b.et).replace(/-/g, '/')).getTime();
    if (!(z > a)) return 1;
    var p = Math.round((Date.now() - a) / (z - a) * 100);
    return Math.max(1, Math.min(100, p));
  }

  function batchTableHtml(app, cur) {
    var h = '<table class="pf-batch-table"><thead><tr>'
      + '<th style="width:36px"></th><th style="width:80px">版本信息</th><th style="width:172px">学习窗口</th>'
      + '<th style="width:60px">时长</th>'
      + '<th class="num" style="width:88px">采集条数</th><th class="num" style="width:60px">模块数</th>'
      + '<th style="width:140px">状态</th><th style="width:136px">最近发布时间</th><th style="width:132px">操作</th>'
      + '</tr></thead><tbody>';
    app.batches.forEach(function (b) {
      var on = cur && b.id === cur.id;
      var st = stBadge(b.st);
      if (b.st === 'lr') {
        /* 状态列只放状态 + 进度条；剩余时长不再挤在状态字段里（学习窗口列已有起止） */
        st += '<div class="pf-progress"><i style="width:' + pctOf(b) + '%"></i></div>';
      }
      var mainOp = b.st === 'pd' || b.st === 'rp'
        ? '<a class="el-button is-text" data-pub="' + b.id + '">' + (b.st === 'rp' ? '重新发布' : '发布') + '</a>'
        : b.st === 'pb' ? '<a class="el-button is-text" data-unpub="' + b.id + '">取消发布</a>'
        : b.st === 'lr' ? '<a class="el-button is-text" data-stop="' + b.id + '">结束学习</a>'
        : '';
      h += '<tr class="' + (on ? 'on' : '') + (S.flash === b.id ? ' is-flash' : '') + '" data-batch="' + b.id + '">'
        + '<td><span class="el-radio' + (on ? ' is-checked' : '') + '"><span class="el-radio__box' + (on ? ' is-checked' : '') + '"></span></span></td>'
        + '<td class="' + (on ? 'cur' : '') + '" title="批次 ' + esc(b.id) + '">' + verOf(app, b) + '</td>'
        + '<td title="' + b.ct + ' ~ ' + b.et + '">' + b.ct.slice(5, 16) + ' ~ ' + b.et.slice(5, 16) + '</td>'
        + '<td>' + b.days + ' 天</td><td class="num">' + num(b.cnt) + '</td>'
        + '<td class="num">' + (b.st === 'lr' ? '—' : num(b.mod)) + '</td>'
        + '<td>' + st + '</td><td style="color:var(--sag-helper-color)">' + (b.pt || '—') + '</td>'
        + '<td><div class="pf-ops">' + mainOp
        + '<a class="el-button is-text' + (b.st === 'pb' ? ' is-disabled" style="color:var(--sag-color-3);cursor:not-allowed"' : '" data-del-batch="' + b.id + '"') + '>删除</a>'
        + '</div></td></tr>';
    });
    return h + '</tbody></table>';
  }

  /* ============================ 内容区（三页签） ============================ */
  function verOf(app, batch) {
    var list = (app.batches || []).slice().sort(function (a, b) { return String(a.ct).localeCompare(String(b.ct)); });
    var idx = list.map(function (b) { return b.id; }).indexOf(batch.id);
    return 'V' + (idx < 0 ? list.length : idx + 1);
  }
  function pageOf(arr, page, size) {
    var st = (page - 1) * size;
    return arr.slice(st, st + size);
  }
  function pagerHtml(total, page, size, attr) {
    var pages = Math.max(1, Math.ceil(total / size));
    var from = Math.max(1, Math.min(page - 2, pages - 4));
    var to = Math.min(pages, from + 4);
    var h = '<div class="pf-pager"><span>共 ' + num(total) + ' 条</span><span class="pgs">'
      + '<i class="' + (page <= 1 ? 'is-dis' : '') + '" data-' + attr + '="' + (page - 1) + '">‹</i>';
    for (var i = from; i <= to; i++) h += '<i class="' + (i === page ? 'is-on' : '') + '" data-' + attr + '="' + i + '">' + i + '</i>';
    if (to < pages) h += '<i class="is-dis">…</i>';
    h += '<i class="' + (page >= pages ? 'is-dis' : '') + '" data-' + attr + '="' + (page + 1) + '">›</i></span>'
      + '<span>' + size + ' 条/页</span></div>';
    return h;
  }

  function contentHtml(app, batch) {
    if (!batch) return '';
    var editable = batch.st !== 'pb';   /* v2.10：只有已发布不可改 */
    if (batch.st === 'lr') {
      return '<div class="pf-content-head"><div class="pf-tabs"><span class="pf-tab on">请求列表</span></div></div>'
        + reqHtml(app, batch, true);
    }
    if (batch.st === 'an') {
      return '<div class="pf-analyzing">' + ILL_ANALYZE
        + '<div class="t1">正在分析…</div>'
        + '<div class="t2">本次采集 ' + num(batch.cnt) + ' 条请求 · ' + batch.usr + ' 个用户</div>'
        + '<div class="bar"><i></i></div>'
        + '<div class="hint">分析完成后批次转为「待发布」</div></div>';
    }
    /* 对比模式接管整个内容区（旧原型 pfCmpView）：差异清单比挤在页签里看得清 */
    if (S.cmp.on) return cmpView(app, batch);

    var tabs = ['模块清单', '模块分析', '请求列表'];
    var mods = modsOf(app, batch);
    /* 「版本对比 / 发布画像」在页签行最右侧，不在内容区再起一条动作栏
       （旧原型 pf-ttabs 的 .act；只有待发布 / 已取消才出这两个按钮）
       沁 2026-12-12：右上角不再放「V? · 批次 … · 采集 … · 用户 …」这类辅助说明，
       版本与批次信息在批次表里已有，动作区只留按钮。 */
    var canPub = batch.st === 'pd' || batch.st === 'rp';
    var h = '<div class="pf-content-head"><div class="pf-tabs">'
      + tabs.map(function (t, i) { return '<span class="pf-tab' + (i === S.tab ? ' on' : '') + '" data-tab="' + i + '">' + t + '</span>'; }).join('')
      + '</div>'
      + (canPub
        ? '<div class="pf-head-act">'
          + (cmpBaseList(app, batch).length ? '<button class="el-button" data-act="cmp">版本对比</button>' : '')
          + '<button class="el-button el-button--primary" data-pub="' + batch.id + '">'
          + (batch.st === 'rp' ? '重新发布画像' : '发布画像') + '</button>'
          + '</div>'
        : (batch.st === 'pb' ? '<div class="pf-head-act"><button class="el-button" data-unpub="' + batch.id + '">取消发布</button></div>' : ''))
      + '</div>';
    if (S.tab === 0) h += modTableHtml(app, batch, mods, editable);
    if (S.tab === 1) h += analysisHtml(app, batch, mods);
    if (S.tab === 2) h += reqHtml(app, batch, false);
    return h;
  }

  function leftUser(app, batch) {
    return batch.usr || 0;
  }

  /* ---------------------------- 模块清单 ---------------------------- */
  /* 批量删除的勾选集按「应用|批次」归属：换应用 / 换批次 / 换了模块数组即作废，不会把旧索引错删到新列表 */
  function modSelOf(app, batch) {
    var key = app.id + '|' + batch.id;
    if (S.modSelKey !== key) { S.modSelKey = key; S.modSel = {}; }
    return S.modSel;
  }
  /* 模块搜索：模块名 / 英文名 / 任一 API 命中 */
  function modHit(mods, kw) {
    if (!kw) return mods.slice();
    return mods.filter(function (m) {
      if (m.n.indexOf(kw) > -1 || (m.nEn || '').toLowerCase().indexOf(kw.toLowerCase()) > -1) return true;
      return (m.apis || []).some(function (u) { return u.indexOf(kw) > -1; });
    });
  }
  function modTableHtml(app, batch, mods, editable) {
    if (!mods.length) {
      return '<div class="empty-block" style="padding:72px 0">'
        + '<div>该批次没有识别出模块</div>'
        + '<div style="font-size:12px;max-width:420px;line-height:20px;text-align:center">'
        + '请检查数据分析引擎配置后重新发起学习。</div></div>';
    }
    var kw = S.modKw || '';
    var hit = modHit(mods, kw);
    var page = S.modPage || 1;
    var size = 10;
    var rows = pageOf(hit, page, size);
    /* 勾选（仅未发布可编辑时）：sel 的 key 是 mods 里的真实下标 */
    var sel = modSelOf(app, batch);
    var selIdx = Object.keys(sel).map(Number).filter(function (i) { return mods[i]; });
    var selCnt = selIdx.length;
    var hitAllOn = hit.length > 0 && hit.every(function (m) { return !!sel[mods.indexOf(m)]; });

    var h = '<div class="pf-tipbar' + (editable ? '' : ' is-lock') + '">'
      + (editable
        ? '<b>每个模块需设置一条主 API</b>　命中该 API 的请求计入模块调用；发布后模块与敏感等级写入 TA 行为基线。'
        : '已发布，模块清单只读；修改前请先取消发布。')
      + '</div>';

    h += '<div class="pf-modbar"><div class="l">'
      + '<a class="lnk pf-expall" data-exp-all="1">' + uiIcon(S.expAll ? 'details_retract' : 'details_expand', 12) + (S.expAll ? '收起全部' : '展开全部') + '</a>'
      + '<span class="sep">共 ' + hit.length + ' 个模块</span>'
      + (editable
        ? '<button class="el-button pf-mod-delbatch" data-mod-delbatch="1"' + (selCnt ? '' : ' disabled') + '>'
        + (selCnt ? '批量删除（' + selCnt + '）' : '批量删除') + '</button>'
        : '')
      + '</div>'
      + '<div class="r"><span class="el-input" style="width:220px"><span class="el-input__wrapper">'
      + '<input class="el-input__inner" placeholder="搜索模块名或 API" data-mod-kw value="' + esc(kw) + '">'
      + '<span class="el-input__suffix">' + uiIcon('search', 14) + '</span></span></span></div></div>';

    h += '<table class="el-table is-fixed-layout pf-mod-table"><colgroup>'
      + (editable ? '<col style="width:32px">' : '')
      + '<col style="width:32px"><col style="width:64px"><col style="width:160px"><col style="width:74px">'
      + '<col><col style="width:80px"><col style="width:66px"><col style="width:70px"><col style="width:164px">'
      + '</colgroup><thead><tr>'
      + (editable ? '<th class="el-table__cell col-check" data-mod-all="1">' + UI.checkboxHtml(hitAllOn) + '</th>' : '')
      + '<th class="el-table__cell"></th><th class="el-table__cell">序号</th><th class="el-table__cell">模块名称</th>'
      + '<th class="el-table__cell">敏感度</th><th class="el-table__cell">主 API</th>'
      + '<th class="el-table__cell" style="text-align:right">调用次数</th>'
      + '<th class="el-table__cell" style="text-align:right">用户数</th>'
      + '<th class="el-table__cell" style="text-align:right">API 数</th>'
      + '<th class="el-table__cell">操作</th></tr></thead><tbody>';

    rows.forEach(function (m, ri) {
      var i = mods.indexOf(m);
      var kwHit = !!kw && (m.n.indexOf(kw) > -1 || (m.apis || []).some(function (u) { return u.indexOf(kw) > -1; }));
      /* 搜索命中即展开，省得人还要一条条点开找命中的 API（旧原型同口径） */
      var open = S.expAll || !!S.open[i] || kwHit;
      h += '<tr data-mod="' + i + '"' + (open ? ' class="is-open"' : '')
        + (editable ? ' draggable="true"' : '') + '>'
        + (editable ? '<td class="el-table__cell col-check" data-mod-check="' + i + '">' + UI.checkboxHtml(!!sel[i]) + '</td>' : '')
        + '<td class="el-table__cell exp" data-exp="' + i + '"><span class="pm-arw' + (open ? ' is-open' : '') + '">'
        + sagIcon('arrow_down', 12) + '</span></td>'
        + '<td class="el-table__cell num-idx">'
        + (editable ? '<span class="pf-grip" title="拖动调整顺序"><i></i></span>' : '')
        + ((page - 1) * size + ri + 1) + '</td>'
        + '<td class="el-table__cell"><b' + (kwHit ? ' class="kw-hit"' : '') + '>' + esc(m.n) + '</b></td>'
        + '<td class="el-table__cell">' + (editable
          ? (m.sens
            ? '<span class="pm-sens is-editable s-' + (m.sens === '高敏' ? 'high' : m.sens === '中敏' ? 'mid' : 'low') + '" data-sens="' + i + '" title="点击设置敏感等级">' + m.sens + '</span>'
            : '<span class="pm-sens is-editable s-none" data-sens="' + i + '" title="点击设置敏感等级">未设置</span>')
          : (m.sens
            ? '<span class="pm-sens s-' + (m.sens === '高敏' ? 'high' : m.sens === '中敏' ? 'mid' : 'low') + '">' + m.sens + '</span>'
            : '<span class="pm-sens s-none">未设置</span>')) + '</td>'
        + '<td class="el-table__cell"><span class="mono ellipsis" style="display:block" title="' + esc(m.main) + '">' + esc(m.main) + '</span></td>'
        + '<td class="el-table__cell" style="text-align:right">' + num(m.cnt) + '</td>'
        + '<td class="el-table__cell" style="text-align:right">' + m.usr + '</td>'
        + '<td class="el-table__cell" style="text-align:right">' + m.api + '</td>'
        + '<td class="el-table__cell"><div class="pf-ops">'
        + (editable
          ? '<a class="el-button is-text" data-rename="' + i + '">改名</a>'
          + '<a class="el-button is-text" data-sens="' + i + '">' + (m.sens ? '敏感度' : '设敏感度') + '</a>'
          + '<a class="el-button is-text is-danger-text" data-delmod="' + i + '">删除</a>'
          : '<span style="color:var(--sag-color-3)">只读</span>')
        + '</div></td></tr>';
      if (open) {
        h += '<tr class="pf-exp-row"><td colspan="' + (editable ? 10 : 9) + '"><div class="pf-exp-inner">'
          + '<table class="pf-api-table"><colgroup><col><col style="width:100px"><col style="width:80px"><col style="width:110px"><col style="width:110px"></colgroup>'
          + '<thead><tr><th>API 接口</th><th style="text-align:right">调用量</th><th style="text-align:right">用户数</th>'
          + '<th style="text-align:right">占本模块</th><th></th></tr></thead><tbody>';
        var apis = (m.apis || []).slice().sort(function (a, b) { return a === m.main ? -1 : b === m.main ? 1 : 0; });
        apis.forEach(function (u) {
          var isMain = u === m.main;
          var cnt = isMain ? Math.round(m.cnt * 0.56) : Math.round(m.cnt / Math.max(apis.length, 1));
          h += '<tr' + (isMain ? ' class="is-main"' : '') + '>'
            + '<td class="mono">' + esc(u) + (isMain ? ' <span class="pm-main">主 API</span>' : '') + '</td>'
            + '<td style="text-align:right">' + num(cnt) + '</td>'
            + '<td style="text-align:right">' + (isMain ? m.usr : Math.max(3, Math.round(m.usr * 0.6))) + '</td>'
            + '<td style="text-align:right">' + Math.round(cnt / m.cnt * 100) + '%</td>'
            + '<td>' + (isMain || !editable ? '' : '<a class="el-button is-text" data-setmain="' + i + '|' + esc(u) + '">设为主 API</a>') + '</td></tr>';
        });
        h += '</tbody></table></div></td></tr>';
      }
    });
    h += '</tbody></table>';
    h += pagerHtml(hit.length, page, size, 'mod-page');
    return h;
  }

  /* ---------------------------- 模块分析 ----------------------------
     逐块对齐旧原型 pfAnalysis：四卡色序 b1 蓝 / b2 红 / b3 绿 / b4 橙
     → 第一行（调用量 + 规模分布）→ 第二行（覆盖度散点 + 常用用户）→ 敏感模块访问列表。 */
  /* 指标卡图标（UI 2026-12-18 新图标库：模块数 / 人均访问模块 / 常用模块 / 冷门模块） */
  var AN_ICON = {
    grid: 'mukuaishu',
    bars: 'renyunfangwenmukuai',
    up: 'changyongmukuai',
    down: 'lingmenmukuai'
  };

  /* 用户 × 模块矩阵（旧原型 pfUserMatrix）：模块热度 × 用户偏好，冷门模块给部分用户置 0 */
  function userMatrix(mods) {
    var pool = (window.PF_REQ_USERS || []).slice(0, 10);
    var mx = 0, mat = [];
    pool.forEach(function (u, i) {
      var row = [];
      mods.forEach(function (m, j) {
        var hot = Math.min(1, m.cnt / 2300);
        var w = 0.35 + ((i * 7 + j * 13) % 11) / 10;
        var v = Math.round(hot * 90 * w);
        if (m.cnt < 200 && (i + j) % 3 === 0) v = 0;
        if (v > mx) mx = v;
        row.push(v);
      });
      mat.push({ u: u, row: row, total: row.reduce(function (a, c) { return a + c; }, 0) });
    });
    return { users: pool, mat: mat, mx: mx };
  }

  function analysisHtml(app, batch, mods) {
    if (!mods.length) {
      return '<div class="empty-block" style="padding:72px 0">'
        + '<div>该批次没有识别出模块，暂无分析数据</div>'
        + '<div style="font-size:12px;max-width:420px;line-height:20px;text-align:center">'
        + '请检查数据分析引擎配置后重新发起学习。</div></div>';
    }
    var total = mods.length;
    var totalUsr = batch.usr || 1;
    mods.forEach(function (m) { if (m.usr > totalUsr) totalUsr = m.usr; });
    var single = mods.filter(function (m) { return m.api === 1; }).length;
    var common = mods.filter(function (m) { return m.usr / totalUsr >= 0.5; }).length;
    var cold = mods.filter(function (m) { return m.usr / totalUsr < 0.2; }).length;
    var M = userMatrix(mods);
    var perCapSum = 0;
    M.mat.forEach(function (r) { perCapSum += r.row.filter(function (v) { return v > 0; }).length; });
    var perCap = M.mat.length ? (perCapSum / M.mat.length).toFixed(1) : '0.0';
    var sp = total ? Math.round(single / total * 100) : 0;

    var h = '<div class="pf-viz">';

    /* 四张指标卡：卡面只有名称 + 数字，口径收进标题右侧的 ? */
    h += '<div class="pf-met">'
      + metCard('b1', AN_ICON.grid, '模块数',
        '本批共聚合出 ' + total + ' 个模块，其中只抓到 1 个 API 的有 ' + single + ' 个（占 ' + sp + '%），偏多说明聚类偏碎', total)
      + metCard('b2', AN_ICON.bars, '人均访问模块',
        '每位用户平均用到几个模块，本批约 ' + perCap + ' 个（共 ' + total + ' 个模块）。数字越小说明用户只用得到少数功能', perCap)
      + metCard('b3', AN_ICON.up, '常用模块',
        '被 ' + Math.round(totalUsr * 0.5) + ' 人及以上访问过的模块（覆盖 ≥50% 用户），属核心链路，主 API 不能选错', common)
      + metCard('b4', AN_ICON.down, '冷门模块',
        '少于 ' + Math.round(totalUsr * 0.2) + ' 人访问的模块（覆盖 <20% 用户），多为岗位专用或聚类碎片，可优先复核', cold)
      + '</div>';

    /* 第一行：模块调用量（横条，含覆盖用户占比）+ 模块规模分布（5 档环形，点色块切换） */
    var sortBy = S.anSort || 'ord';
    var ordList = sortBy === 'ord' ? mods : mods.slice().sort(function (x, y) { return y.cnt - x.cnt; });
    var bars = ordList.slice(0, 8);
    var bmax = 1;
    bars.forEach(function (m) { if (m.cnt > bmax) bmax = m.cnt; });

    h += '<div class="pf-anrow">';
    h += '<div class="pf-chart-box l"><div class="ch"><span class="ct">模块调用量</span>'
      + '<span class="cd">条长＝调用次数</span>'
      + '<select class="pf-mini-sel" data-an-sort>'
      + '<option value="ord"' + (sortBy === 'ord' ? ' selected' : '') + '>按模块顺序</option>'
      + '<option value="cnt"' + (sortBy === 'cnt' ? ' selected' : '') + '>按调用量</option>'
      + '</select></div><div class="pf-hbars">';
    bars.forEach(function (m, i) {
      var cover = Math.round(m.usr / totalUsr * 100);
      h += '<div class="pf-hrow2"><span class="lb" title="' + esc(m.n) + '">' + esc(m.n) + '</span>'
        + '<span class="tr"><i style="width:' + (m.cnt / bmax * 100).toFixed(1) + '%"></i></span>'
        + '<span class="vv">' + num(m.cnt) + '</span>'
        + '<span class="cv" title="覆盖用户占比">' + cover + '% 用户</span></div>';
    });
    h += '</div></div>';

    var bk = [{ l: '1 个 API', v: 0 }, { l: '2 个 API', v: 0 }, { l: '3 个 API', v: 0 },
      { l: '4 个 API', v: 0 }, { l: '5 个及以上', v: 0 }];
    mods.forEach(function (m) { var i = m.api >= 5 ? 4 : m.api - 1; if (i < 0) i = 0; bk[i].v++; });
    var sel = Math.max(0, Math.min(4, S.ringSel || 0));
    h += '<div class="pf-chart-box r"><div class="ch"><span class="ct">模块规模分布</span>'
      + '<span class="cd">按 API 数 · 点色块切换</span></div>'
      + donutSvg(bk, sel, mods.length)
      + (sp >= 50 ? '<div class="pf-hint">单 API 模块占 ' + sp + '%，建议合并或重新学习。</div>' : '')
      + '</div>';
    h += '</div>';

    /* 第二行：模块覆盖度气泡图 + 常用用户 */
    h += '<div class="pf-anrow">';
    h += scatterBox(mods, totalUsr);
    h += rankBox(mods, M, perCap);
    h += '</div>';

    /* 第三行：敏感模块访问列表 */
    h += sensPanel(mods, M);

    h += '</div>';
    return h;
  }

  /* 规模分布环形图：逐行复刻旧原型 pfDonut
     左＝环（外径 76 / 内径 52，选中档外扩 5 + 白描边），中心是模块总数；
     右＝选中档的数据卡（模块数 / 占比）；下面两列图例可点切换。 */
  function donutArc(cx, cy, r1, r2, a1, a2) {
    var pt = function (a, r) { return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
    var s1 = pt(a1, r2), e1 = pt(a2, r2), s2 = pt(a2, r1), e2 = pt(a1, r1);
    var big = (a2 - a1) > Math.PI ? 1 : 0;
    return 'M' + s1[0].toFixed(2) + ' ' + s1[1].toFixed(2)
      + 'A' + r2 + ' ' + r2 + ' 0 ' + big + ' 1 ' + e1[0].toFixed(2) + ' ' + e1[1].toFixed(2)
      + 'L' + s2[0].toFixed(2) + ' ' + s2[1].toFixed(2)
      + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 0 ' + e2[0].toFixed(2) + ' ' + e2[1].toFixed(2) + 'Z';
  }
  function donutSvg(items, sel, totalN) {
    var colors = ['#D5DBE5', '#BCD3F7', '#7FA9F0', '#5B85EC', '#2B5CE6'];
    var W = 168, H = 168, cx = 84, cy = 84, r2 = 76, r1 = 52;
    var sum = 0;
    items.forEach(function (b) { sum += b.v; });
    var s = '<svg class="pf-donut" viewBox="0 0 ' + W + ' ' + H + '" width="168" height="168">';
    if (!sum) {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((r1 + r2) / 2) + '" fill="none" '
        + 'stroke="#EDEFF3" stroke-width="' + (r2 - r1) + '"/>';
    } else {
      var ang = [], acc = 0;
      items.forEach(function (b) { var a1 = acc / sum * Math.PI * 2; acc += b.v; ang.push([a1, acc / sum * Math.PI * 2]); });
      /* 先画未选中的，再把选中那段外扩叠上去（外凸 + 白描边） */
      items.forEach(function (b, i) {
        if (!b.v || i === sel) return;
        s += '<path d="' + donutArc(cx, cy, r1, r2, ang[i][0], ang[i][1]) + '" fill="' + colors[i] + '"'
          + ' data-ring="' + i + '" style="cursor:pointer">'
          + '<title>' + esc(b.l) + '：' + b.v + ' 个模块（占 ' + Math.round(b.v / sum * 100) + '%），点击看这一档</title></path>';
      });
      if (items[sel] && items[sel].v) {
        s += '<path d="' + donutArc(cx, cy, r1, r2 + 5, ang[sel][0], ang[sel][1]) + '" fill="' + colors[sel] + '"'
          + ' stroke="#fff" stroke-width="1.5" data-ring="' + sel + '" style="cursor:pointer">'
          + '<title>' + esc(items[sel].l) + '：' + items[sel].v + ' 个模块（占 '
          + Math.round(items[sel].v / sum * 100) + '%）</title></path>';
      }
    }
    s += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="dn">' + (totalN || 0) + '</text>';
    s += '<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" class="dl">个模块</text>';
    s += '</svg>';

    var cur = items[sel] || { l: '—', v: 0 };
    var cp = sum ? Math.round(cur.v / sum * 100) : 0;
    var h = '<div class="pf-donutwrap">' + s
      + '<div class="pf-callout"><div class="ct"><i class="cd" style="background:' + colors[sel] + '"></i>'
      + esc(cur.l) + '</div>'
      + '<div class="cl"><span>模块数</span><b>' + cur.v + ' 个</b></div>'
      + '<div class="cl"><span>占比</span><b>' + cp + '%</b></div></div></div>';
    h += '<div class="pf-legend2">';
    items.forEach(function (b, i) {
      h += '<span' + (i === sel ? ' class="on"' : '') + ' data-ring="' + i + '">'
        + '<i style="background:' + colors[i] + '"></i>' + esc(b.l) + '<em>' + b.v + '</em></span>';
    });
    h += '</div>';
    return h;
  }

  /* 常用用户：从矩阵算，不写死账号名 */
  function rankBox(mods, M, perCap) {
    var rank = M.mat.slice().sort(function (x, y) { return y.total - x.total; });
    var show = Math.min(10, rank.length);
    var sumAll = 0;
    rank.forEach(function (r) { sumAll += r.total; });
    var top3 = 0;
    rank.slice(0, 3).forEach(function (r) { top3 += r.total; });
    var top3Pct = sumAll ? Math.round(top3 / sumAll * 100) : 0;

    var h = '<div class="pf-chart-box r"><div class="ch"><span class="ct">常用用户</span>'
      + '<span class="cd">按请求数排序 · Top 10</span></div>'
      + '<div class="pf-rank-scroll">'
      + '<table class="el-table is-fixed-layout pf-rank2"><colgroup><col style="width:40px"><col>'
      + '<col style="width:84px"><col style="width:70px"></colgroup>'
      + '<thead><tr><th>#</th><th>用户</th><th style="text-align:right">请求数</th>'
      + '<th style="text-align:right">模块</th></tr></thead><tbody>';
    rank.slice(0, show).forEach(function (r, i) {
      var used = r.row.filter(function (v) { return v > 0; }).length;
      h += '<tr><td class="rk' + (i < 3 ? ' top' : '') + '">' + (i + 1) + '</td>'
        + '<td class="un" title="' + esc(r.u) + '">' + esc(r.u) + '</td>'
        + '<td style="text-align:right">' + num(r.total) + '</td>'
        + '<td style="text-align:right;color:var(--sag-helper-color)">' + used + '/' + mods.length + '</td></tr>';
    });
    h += '</tbody></table></div>'
      + '<div class="pf-hint">前 3 名占 ' + top3Pct + '% 请求，人均访问 ' + perCap + ' 个模块。</div></div>';
    return h;
  }

  /* 敏感模块访问列表：只有高敏 / 中敏进表；未标注时给引导空态 */
  function sensPanel(mods, M) {
    var cnt = { high: 0, mid: 0, low: 0, none: 0 };
    mods.forEach(function (m) { var k = (m.sens || 'none'); if (!(k in cnt)) k = 'none'; cnt[k]++; });

    var rows = mods.filter(function (m) { return m.sens === '高敏' || m.sens === '中敏'; })
      .sort(function (a, b) {
        var rk = function (s) { return s === '高敏' ? 0 : 1; };
        if (rk(a.sens) !== rk(b.sens)) return rk(a.sens) - rk(b.sens);
        return b.cnt - a.cnt;
      });

    var h = '<div class="pf-chart-box"><div class="ch"><span class="ct">敏感模块访问列表</span>'
      + '<span class="cd">标了高敏 / 中敏的模块，分别被哪些账号访问过</span>'
      + '<span class="senscnt">'
      + '<i class="s-high">高敏 ' + cnt.high + '</i>'
      + '<i class="s-mid">中敏 ' + cnt.mid + '</i>'
      + '<i class="s-low">低敏 ' + cnt.low + '</i>'
      + '<i class="s-none">未设置 ' + cnt.none + '</i>'
      + '</span></div>';

    if (!rows.length) {
      h += '<div class="pf-sens-empty"><b>敏感度还没有标记</b>'
        + '<span>敏感度不会自动识别，请先在「模块清单」标记高敏 / 中敏模块。</span>'
        + '<a class="el-button is-text" data-tab-link="0">去「模块清单」标记</a></div></div>';
      return h;
    }

    h += '<table class="el-table is-fixed-layout pf-sens-tbl"><colgroup><col style="width:200px">'
      + '<col style="width:86px"><col style="width:88px"><col style="width:96px"><col></colgroup>'
      + '<thead><tr><th>模块</th><th>敏感度</th><th style="text-align:right">访问人数</th>'
      + '<th style="text-align:right">请求数</th><th>访问次数最多的 10 个用户</th></tr></thead><tbody>';
    rows.forEach(function (m) {
      var mi = mods.indexOf(m);
      var us = M.mat.filter(function (r) { return r.row[mi] > 0; })
        .sort(function (a, b) { return b.row[mi] - a.row[mi]; });
      var top = us.slice(0, 10);
      var chips = top.map(function (r) { return '<span class="uc">' + esc(r.u) + '</span>'; }).join('') || '—';
      /* 默认一行放得下就一行、放不下省略号；完整 10 个人在悬停气泡里看 */
      var tip = '<b>访问次数前 ' + top.length + ' 的用户</b><div class="chips">' + chips + '</div>'
        + (us.length > top.length
          ? '<div class="more">共 ' + us.length + ' 人访问过，这里按次数取前 ' + top.length + ' 位</div>' : '');
      h += '<tr><td class="mn" title="' + esc(m.n) + '">' + esc(m.n) + '</td>'
        + '<td><span class="pm-sens s-' + (m.sens === '高敏' ? 'high' : 'mid') + '">' + m.sens + '</span></td>'
        + '<td style="text-align:right">' + m.usr + '</td>'
        + '<td style="text-align:right">' + num(m.cnt) + '</td>'
        + '<td class="uc-cell"><span class="uline" data-tip-html="' + encodeURIComponent(tip) + '">'
        + chips + '</span></td></tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }

  /* 模块覆盖度气泡图（逐行对齐旧原型 pfScatter 2026-11-17）：
     横轴＝覆盖用户占比、纵轴＝调用次数、气泡大小＝API 数。
     每个点都带名字：放法按「下 → 上 → 右 → 左 → 更下 → 更上」依次试，
     挑第一个既不压别的气泡、也不压已放好的标签、又不出画布的位置。 */
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log(raw || 1) / Math.LN10));
    var n = (raw || 1) / p;
    var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function scatterBox(mods, totalUsr) {
    var W = 520, H = 272, ml = 36, mr = 14, mt = 22, mb = 34;
    var pw = W - ml - mr, ph = H - mt - mb;
    var mx = 0, maxU = 1;
    mods.forEach(function (m) {
      if (m.cnt > mx) mx = m.cnt;
      if (m.usr > maxU) maxU = m.usr;
    });
    /* 分母取「批次用户数」和「最大模块用户数」的较大者：模块用户是按模块分别去重的，
       直接除以批次用户数会算出 >100% 的覆盖率，点被夹到右边缘挤成一条线 */
    var base = Math.max(totalUsr || 1, maxU);
    var step = niceStep((mx || 10) / 4);
    var yMax = step * Math.max(1, Math.ceil((mx || 10) * 1.04 / step));
    var fx = function (v) { return v >= 1000 ? ((v / 1000) + 'k') : v; };
    var px = function (v) { return ml + Math.max(0, Math.min(1, v)) * pw; };
    var py = function (v) { return mt + ph - Math.max(0, Math.min(1, v / yMax)) * ph; };

    var s = '<svg class="pf-scatter" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">';
    for (var gv = 0; gv <= yMax + 1; gv += step) {
      if (gv > yMax) break;
      var gy = py(gv);
      s += '<line x1="' + ml + '" y1="' + gy.toFixed(1) + '" x2="' + (ml + pw) + '" y2="' + gy.toFixed(1) + '" stroke="#F0F2F5"/>';
      s += '<text x="' + (ml - 8) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="#8F9195">' + fx(gv) + '</text>';
    }
    for (var g2 = 0; g2 <= 4; g2++) {
      var gx = ml + pw * g2 / 4;
      s += '<line x1="' + gx.toFixed(1) + '" y1="' + mt + '" x2="' + gx.toFixed(1) + '" y2="' + (mt + ph) + '" stroke="#F7F8FA"/>';
    }
    s += '<text x="' + ml + '" y="' + (mt + ph + 20) + '" font-size="10" fill="#8F9195">0</text>';
    s += '<text x="' + (ml + pw) + '" y="' + (mt + ph + 20) + '" text-anchor="end" font-size="10" fill="#8F9195">100% 用户覆盖</text>';
    /* 50% 覆盖处一条极淡虚线，把「人人用」和「少数人用」分开 */
    s += '<line x1="' + px(0.5).toFixed(1) + '" y1="' + mt + '" x2="' + px(0.5).toFixed(1) + '" y2="' + (mt + ph) + '" stroke="#EDF0F4" stroke-dasharray="4 4"/>';

    var pts = mods.slice().sort(function (a, b) { return b.cnt - a.cnt; });
    var circles = [], labs = [];
    var twOf = function (t) {
      var w = 0;
      for (var i = 0; i < t.length; i++) w += (/[\u4e00-\u9fa5]/.test(t.charAt(i)) ? 10 : 5.8);
      return w;
    };
    var over = function (a, b) { return !(a.x2 <= b.x1 || a.x1 >= b.x2 || a.y2 <= b.y1 || a.y1 >= b.y2); };
    pts.forEach(function (m) {
      var cover = base ? m.usr / base : 0;
      var cx = px(cover), cy = py(m.cnt);
      var r = 5 + Math.min(6, m.api || 1) * 1.7;
      var fill = cover >= 0.5 ? '#2B5CE6' : (cover >= 0.2 ? '#7FA9F0' : '#C9CFDA');
      s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + fill + '" fill-opacity="0.9">'
        + '<title>' + esc(m.n) + '：调用 ' + num(m.cnt) + ' 次 · 覆盖 ' + Math.round(cover * 100) + '% 用户 · ' + (m.api || 0) + ' 个 API</title></circle>';
      circles.push({ x1: cx - r - 2, y1: cy - r - 2, x2: cx + r + 2, y2: cy + r + 2 });
      labs.push({ cx: cx, cy: cy, r: r, t: (m.n.length > 10 ? m.n.slice(0, 9) + '…' : m.n) });
    });
    var used = [];
    labs.forEach(function (l) {
      var tw = twOf(l.t), th = 10;
      var cand = [], lvs = [-(l.r + 6), (l.r + 13), -(l.r + 19), (l.r + 26), -(l.r + 32), (l.r + 39)];
      var dxs = [0, -16, 16, -32, 32];
      for (var li = 0; li < lvs.length; li++) {
        for (var di = 0; di < dxs.length; di++) cand.push({ a: 'middle', x: l.cx + dxs[di], y: l.cy + lvs[li] });
      }
      cand.push({ a: 'start', x: l.cx + l.r + 5, y: l.cy + 3.5 });
      cand.push({ a: 'end', x: l.cx - l.r - 5, y: l.cy + 3.5 });
      cand.sort(function (p, q) {
        var wp = Math.abs(p.x - l.cx) / 10 + Math.abs(p.y - l.cy) / 6;
        var wq = Math.abs(q.x - l.cx) / 10 + Math.abs(q.y - l.cy) / 6;
        return wp - wq;
      });
      var pick = null;
      for (var i = 0; i < cand.length; i++) {
        var c = cand[i];
        var x1 = c.a === 'middle' ? (c.x - tw / 2) : (c.a === 'start' ? c.x : c.x - tw);
        var box = { x1: x1, x2: x1 + tw, y1: c.y - th, y2: c.y + 2 };
        if (box.x1 < ml + 2 || box.x2 > ml + pw - 2 || box.y1 < 3 || box.y2 > mt + ph + 4) continue;
        var bad = false;
        for (var k = 0; k < circles.length; k++) { if (over(box, circles[k])) { bad = true; break; } }
        if (!bad) { for (var k2 = 0; k2 < used.length; k2++) { if (over(box, used[k2])) { bad = true; break; } } }
        if (!bad) { pick = { c: c, box: box }; break; }
      }
      if (!pick) {
        var cx2 = Math.min(Math.max(l.cx, ml + 2 + tw / 2), ml + pw - 2 - tw / 2);
        pick = { c: { a: 'middle', x: cx2, y: l.cy + l.r + 13 }, box: { x1: cx2 - tw / 2, x2: cx2 + tw / 2, y1: l.cy + l.r + 3, y2: l.cy + l.r + 15 } };
      }
      used.push(pick.box);
      s += '<text x="' + pick.c.x.toFixed(1) + '" y="' + pick.c.y.toFixed(1) + '" text-anchor="' + pick.c.a + '" font-size="10.5" fill="#54575d">' + esc(l.t) + '</text>';
    });
    s += '</svg>';

    /* 标题里点明「气泡图」，副标把三个轴讲清楚，避免看着不知道是什么图 */
    return '<div class="pf-chart-box l"><div class="ch"><span class="ct">模块覆盖度气泡图</span>'
      + '<span class="cd">横轴＝覆盖用户占比，纵轴＝调用次数，气泡大小＝API 数</span></div>'
      + s
      + '<div class="pf-legend">'
      + '<span><i style="background:#2B5CE6"></i>半数以上用户常用</span>'
      + '<span><i style="background:#7FA9F0"></i>两成到半数用户</span>'
      + '<span><i style="background:#C9CFDA"></i>不足两成，优先核是否误聚</span>'
      + '</div></div>';
  }


  /* ---------------------------- 请求列表 ---------------------------- */
  /* 一次学习批次 = 一批采集请求，按真实会话顺序生成（口径承自旧原型 pfReqData）：
     同一页面内的连续请求间隔小；换会话 / 超时处补一段大间隔，并记为会话片段起点。
     列与筛选按需求「页签三：请求列表」：九列明细 + 两行筛选（定位 / 去噪）。 */
  function fmtTs(sec) {
    var d = new Date(sec * 1000);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' '
      + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function reqData(app, batch) {
    var lr = batch.st === 'lr';
    var key = app.id + '|' + batch.id + '|' + (batch.mod || 0) + '|' + (lr ? batch.cnt : '');
    if (batch._req && batch._reqKey === key) return batch._req;

    var mods = modsOf(app, batch), apiMod = {}, apiPk = {};
    /* 学习中还没聚类出模块，但采集的是这个应用的真实流量：用它的完整模块 API 池生成明细 */
    var pool = mods.length ? mods : (PF_MODULES[app.id] || []);
    pool.forEach(function (m, mi) {
      (m.apis || []).forEach(function (u) {
        apiMod[u] = m.n;
        if (!apiPk[u]) apiPk[u] = '/#/p' + (mi + 1);
      });
      if (m.main) {
        apiMod[m.main] = m.n;
        if (!apiPk[m.main]) apiPk[m.main] = '/#/p' + (mi + 1);
      }
    });

    /* 有采集元数据的 API 优先；其它应用（GitLab / OA / KMS）按模块自带 API 生成 */
    var seq = Object.keys(PF_API_META).filter(function (u) { return apiMod[u]; });
    if (!seq.length) seq = Object.keys(apiMod);
    if (!seq.length) seq = Object.keys(PF_API_META).slice(0, 6);

    /* 学习中的样本条数随采集量增长（24–60 行），看起来是活的流；学完固定 56 行 */
    var N = lr ? Math.max(24, Math.min(60, Math.round((batch.cnt || 0) / 600))) : 56;
    var rows = [], sess = 0, prevPk = '', t = 0;
    for (var k = 0; k < N; k++) {
      var u = seq[k % seq.length];
      var meta = PF_API_META[u] || { pk: apiPk[u] || '/#/home', gap: [1, 5] };
      var isStart = (k % seq.length === 0);
      var gap = 0;
      if (k > 0) {
        if (isStart) { gap = 600 + ((k * 137) % 2100); sess++; }
        else gap = meta.gap[0] + ((k * 7) % Math.max(1, meta.gap[1] - meta.gap[0] + 1));
        t += gap;
      }
      var sr = isStart ? (k === 0 ? '会话开始' : PF_SR[sess % 3]) : '';
      rows.push({
        t: t,
        user: PF_REQ_USERS[(Math.floor(k / seq.length) + k) % PF_REQ_USERS.length],
        ip: PF_REQ_IPS[(Math.floor(k / seq.length) * 2 + k) % PF_REQ_IPS.length],
        api: u, mod: apiMod[u] || '未归属', gap: gap,
        ref: prevPk || '—', pk: meta.pk,
        sr: sr, raw: PF_SR_RAW[sr] || '',
        flag: meta.flag || '', start: isStart
      });
      prevPk = meta.pk;
    }

    /* 时间锚：学习中最后一条落在"刚刚"，学完的落在采集结束时刻 */
    var anchor = lr ? (Date.now() / 1000 - 20)
      : new Date(String(batch.et || batch.ct).replace(/-/g, '/')).getTime() / 1000;
    var last = rows.length ? rows[rows.length - 1].t : 0;
    var shift = anchor - last;
    rows.forEach(function (r) { r.ts = fmtTs(r.t + shift); delete r.t; });

    batch._req = rows; batch._reqKey = key;
    return rows;
  }

  function reqFiltered(app, batch) {
    var all = reqData(app, batch);
    var fs = String(S.reqS || '').replace(/-/g, '/');
    var fe = String(S.reqE || '').replace(/-/g, '/');
    var kw = String(S.reqKw || '').trim().toLowerCase();
    return all.filter(function (r) {
      if (S.reqU && r.user !== S.reqU) return false;
      if (S.reqIp && r.ip !== S.reqIp) return false;
      if (kw && r.api.toLowerCase().indexOf(kw) < 0) return false;
      var ts = r.ts.replace(/-/g, '/');
      if (fs && ts < fs) return false;
      if (fe && ts > fe) return false;
      if (S.reqHide.bg && r.flag === 'bg') return false;
      if (S.reqHide.timed && r.flag === 'timed') return false;
      if (S.reqHide.chan && r.flag === 'chan') return false;
      return true;
    });
  }

  /* 时间跨度按批次算：学习中到当前时刻，学完到采集结束。
     不能拿明细首尾两条算——明细只是抽样，跨度会比真实学习期短一大截 */
  function spanOf(b) {
    if (!b || !b.ct) return '—';
    var a = new Date(String(b.ct).replace(/-/g, '/')).getTime();
    var z = b.st === 'lr' ? Date.now() : new Date(String(b.et || b.ct).replace(/-/g, '/')).getTime();
    var m = Math.round((z - a) / 60000);
    if (m < 1) return '不足 1 分钟';
    if (m < 60) return m + ' 分钟';
    if (m < 1440) return (m / 60).toFixed(1) + ' 小时';
    var d = m / 1440;
    return (d < 10 ? d.toFixed(1) : Math.round(d)) + ' 天';
  }

  /* 四张卡口径：一律取批次采集总量，不拿当前页抽样反推（否则量级差两个数量级） */
  function reqStat(b, all) {
    var sample = all.length || 1;
    var total = b.cnt || sample;
    var k = total / sample;
    var seg = 0;
    all.forEach(function (r) { if (r.start) seg++; });
    seg = Math.max(1, Math.round(seg * (k > 1 ? k : 1)));
    var usr = b.usr || 0;
    if (!usr) {
      var u = {};
      all.forEach(function (r) { u[r.user] = 1; });
      usr = Object.keys(u).length;
    }
    return { total: total, seg: seg, usr: usr, span: spanOf(b) };
  }

  /* 数字卡：圆形浅底图标 + 灰标题（口径收进问号）+ 大数字。全站数字卡统一这个骨架 */
  function metCard(cls, icon, title, tip, value, unit) {
    return '<div class="pf-mcard"><span class="ic ' + cls + '">' + uiIcon(icon, 20) + '</span>'
      + '<div class="kh"><span class="t">' + esc(title) + (tip ? UI.tipHtml(tip) : '') + '</span>'
      + '<span class="n">' + value + (unit ? '<em>' + unit + '</em>' : '') + '</span></div></div>';
  }

  /* ---------------------------- 时间区间控件 ----------------------------
     一个控件装一个范围：「开始 至 结束」。点开是双月日历（需求 2026-11-19 定版）：
     顶部两组日期/时间输入框 → 左右两个月 → 清空 / 确定。
     面板挂 body + fixed，避免被内容区的 overflow 裁掉。 */
  var DTP = { s: null, e: null, vy: 0, vm: 0, el: null, anchor: null };

  function dtParse(v) {
    var m = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})[\sT](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/.exec(String(v || ''));
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3], hh: +m[4], mm: +m[5], ss: +(m[6] || 0) };
  }
  function dtText(st) {
    return st.y + '-' + pad2(st.m) + '-' + pad2(st.d) + ' ' + pad2(st.hh) + ':' + pad2(st.mm) + ':' + pad2(st.ss || 0);
  }
  function dtDate(st) { return st.y + '-' + pad2(st.m) + '-' + pad2(st.d); }
  function dtTime(st) { return pad2(st.hh) + ':' + pad2(st.mm) + ':' + pad2(st.ss || 0); }
  function dtBefore(a, b) {
    var ka = a.y * 1e8 + a.m * 1e6 + a.d * 1e4 + a.hh * 100 + a.mm;
    var kb = b.y * 1e8 + b.m * 1e6 + b.d * 1e4 + b.hh * 100 + b.mm;
    return ka < kb;
  }

  var ICO_CLOCK = uiIcon('date_selection', 14);   /* 新图标库：日期选择 */
  var ICO_CLR = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.3">'
    + '<path d="M3 3l6 6M9 3l-6 6" stroke-linecap="round"/></svg>';

  function dtrHtml() {
    var s = dtParse(S.reqS), e = dtParse(S.reqE), has = !!(s || e);
    var txt = has
      ? '<b>' + dtText(s || e) + '</b><i class="to">至</i><b>' + dtText(e || s) + '</b>'
      : '<em>请选择时间范围</em>';
    return '<span class="pf-dtr' + (has ? ' has' : '') + '" data-dtr>'
      + '<i class="ico">' + ICO_CLOCK + '</i><span class="val">' + txt + '</span>'
      + (has ? '<i class="clr" title="清空" data-dtr-clear>' + ICO_CLR + '</i>' : '')
      + '</span>';
  }

  function dtMonthHtml(mm, side, rowN) {
    var first = new Date(mm.y, mm.m - 1, 1).getDay(), dn = new Date(mm.y, mm.m, 0).getDate();
    var pd = new Date(mm.y, mm.m - 1, 0).getDate();
    var py = mm.m === 1 ? mm.y - 1 : mm.y, pm = mm.m === 1 ? 12 : mm.m - 1;
    var ny = mm.m === 12 ? mm.y + 1 : mm.y, nm = mm.m === 12 ? 1 : mm.m + 1;
    var cells = [], i;
    for (i = first - 1; i >= 0; i--) cells.push({ y: py, m: pm, d: pd - i, ou: 1 });
    for (i = 1; i <= dn; i++) cells.push({ y: mm.y, m: mm.m, d: i });
    var nx = 0;
    while (cells.length < rowN * 7) { nx++; cells.push({ y: ny, m: nm, d: nx, ou: 1 }); }
    var now = new Date();
    var h = '<div class="pfd-cal ' + (side === 'l' ? 'pfd-l' : 'pfd-r') + '"><div class="pfd-mh">'
      + (side === 'l' ? '<i class="pfd-pv pfd-yr" data-nav="-12"></i><i class="pfd-pv pfd-mo" data-nav="-1"></i>' : '')
      + '<span class="pfd-tt">' + mm.y + ' 年 ' + mm.m + ' 月</span>'
      + (side === 'r' ? '<i class="pfd-nx pfd-mo" data-nav="1"></i><i class="pfd-nx pfd-yr" data-nav="12"></i>' : '')
      + '</div><div class="pfd-wk"><i>日</i><i>一</i><i>二</i><i>三</i><i>四</i><i>五</i><i>六</i></div><div class="pfd-dg">';
    cells.forEach(function (c) {
      var onS = !!(DTP.s && DTP.s.y === c.y && DTP.s.m === c.m && DTP.s.d === c.d);
      var onE = !!(DTP.e && DTP.e.y === c.y && DTP.e.m === c.m && DTP.e.d === c.d);
      var tod = (now.getFullYear() === c.y && now.getMonth() + 1 === c.m && now.getDate() === c.d);
      h += '<i class="pfd-d' + (c.ou ? ' pfd-ou' : '') + (tod ? ' pfd-tod' : '') + (onS || onE ? ' pfd-on' : '') + '"'
        + ' data-day="' + c.y + '|' + c.m + '|' + c.d + '">' + c.d + '</i>';
    });
    return h + '</div></div>';
  }

  function dtpPaint() {
    if (!DTP.el) return;
    var m2 = DTP.vm + 1, y2 = DTP.vy;
    if (m2 > 12) { m2 = 1; y2++; }
    var need = function (y, m) {
      return new Date(y, m - 1, 1).getDay() + new Date(y, m, 0).getDate() > 35 ? 6 : 5;
    };
    var rowN = Math.max(need(DTP.vy, DTP.vm), need(y2, m2));
    DTP.el.querySelector('[data-cal]').innerHTML =
      dtMonthHtml({ y: DTP.vy, m: DTP.vm }, 'l', rowN) + dtMonthHtml({ y: y2, m: m2 }, 'r', rowN);
    var set = function (k, v) {
      var el = DTP.el.querySelector('[data-dt="' + k + '"]');
      if (el) el.value = v;
    };
    set('sd', DTP.s ? dtDate(DTP.s) : '');
    set('st', DTP.s ? dtTime(DTP.s) : '');
    set('ed', DTP.e ? dtDate(DTP.e) : '');
    set('et', DTP.e ? dtTime(DTP.e) : '');
  }

  function dtpClose() {
    if (DTP.anchor) DTP.anchor.classList.remove('on');
    if (DTP.el) DTP.el.remove();
    DTP.el = null; DTP.anchor = null;
    document.removeEventListener('click', dtpOutside);
    document.removeEventListener('keydown', dtpEsc);
  }
  function dtpOutside(e) {
    if (DTP.el && !DTP.el.contains(e.target) && !e.target.closest('[data-dtr]')) dtpClose();
  }
  function dtpEsc(e) { if (e.key === 'Escape') dtpClose(); }

  function dtpToggle(anchor) {
    if (DTP.el) { dtpClose(); return; }
    var now = new Date();
    DTP.s = dtParse(S.reqS); DTP.e = dtParse(S.reqE);
    var base = DTP.s || { y: now.getFullYear(), m: now.getMonth() + 1 };
    DTP.vy = base.y; DTP.vm = base.m;

    var el = document.createElement('div');
    el.className = 'pf-dtp';
    el.innerHTML = '<div class="pfd-top">'
      + '<div class="pfd-pair"><input class="pfd-date" data-dt="sd" placeholder="开始日期">'
      + '<input class="pfd-time" data-dt="st" placeholder="开始时间"></div>'
      + '<i class="pfd-to">›</i>'
      + '<div class="pfd-pair"><input class="pfd-date" data-dt="ed" placeholder="结束日期">'
      + '<input class="pfd-time" data-dt="et" placeholder="结束时间"></div></div>'
      + '<div class="pfd-body" data-cal></div>'
      + '<div class="pfd-ft"><a class="pfd-lk" data-dt-clear>清空</a>'
      + '<button class="el-button el-button--primary el-button--small" data-dt-ok>确定</button></div>';
    document.body.appendChild(el);
    DTP.el = el; DTP.anchor = anchor;

    el.addEventListener('click', function (e) {
      /* 日历重绘会把被点的格子从 DOM 摘掉，冒泡到 document 时 contains 判定会误判成"点外面" */
      e.stopPropagation();
      var nav = e.target.closest('[data-nav]');
      if (nav) {
        var m = DTP.vm + (+nav.getAttribute('data-nav')), y = DTP.vy;
        while (m < 1) { m += 12; y--; }
        while (m > 12) { m -= 12; y++; }
        DTP.vm = m; DTP.vy = y; dtpPaint(); return;
      }
      var day = e.target.closest('[data-day]');
      if (day) {
        var p = day.getAttribute('data-day').split('|');
        var st = function (hh, mm, ss) { return { y: +p[0], m: +p[1], d: +p[2], hh: hh, mm: mm, ss: ss }; };
        /* 第一击定开始（00:00:00），第二击定结束（23:59:59）；点早了自动换位 */
        if (!DTP.s || (DTP.s && DTP.e)) { DTP.s = st(0, 0, 0); DTP.e = null; }
        else {
          var q = st(23, 59, 59);
          if (dtBefore(q, DTP.s)) { DTP.e = DTP.s; DTP.s = q; } else DTP.e = q;
        }
        dtpPaint(); return;
      }
      if (e.target.closest('[data-dt-ok]')) {
        if (!DTP.s || !DTP.e) { UI.toast('请选择完整的开始和结束时间', 'warning'); return; }
        if (dtBefore(DTP.e, DTP.s)) { UI.toast('开始时间不能晚于结束时间', 'warning'); return; }
        S.reqS = dtText(DTP.s); S.reqE = dtText(DTP.e); S.reqPage = 1;
        dtpClose(); render(document.getElementById('pageHost')); return;
      }
      if (e.target.closest('[data-dt-clear]')) {
        S.reqS = ''; S.reqE = ''; S.reqPage = 1;
        dtpClose(); render(document.getElementById('pageHost')); return;
      }
    });

    /* 顶部四个输入框可手填：日期 YYYY-MM-DD、时间 HH:mm:ss */
    el.addEventListener('change', function (e) {
      var inp = e.target.closest('[data-dt]');
      if (!inp) return;
      var k = inp.getAttribute('data-dt'), which = k.charAt(0) === 's' ? 's' : 'e';
      var cur = DTP[which] || (which === 's'
        ? { y: DTP.vy, m: DTP.vm, d: 1, hh: 0, mm: 0, ss: 0 }
        : { y: DTP.vy, m: DTP.vm, d: 1, hh: 23, mm: 59, ss: 59 });
      var v = String(inp.value || '').trim();
      if (k === 'sd' || k === 'ed') {
        var md = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(v);
        if (!md) return dtpPaint();
        cur.y = +md[1]; cur.m = +md[2]; cur.d = +md[3];
      } else {
        var mt = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(v);
        if (!mt) return dtpPaint();
        cur.hh = Math.min(23, +mt[1]); cur.mm = Math.min(59, +mt[2]); cur.ss = Math.min(59, +(mt[3] || 0));
      }
      DTP[which] = cur; dtpPaint();
    });

    dtpPaint();
    var r = anchor.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight;
    el.style.left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - w - 8)) + 'px';
    var top = r.bottom + 4;
    if (top + hh > window.innerHeight - 8) top = Math.max(8, r.top - hh - 4);
    el.style.top = top + 'px';
    anchor.classList.add('on');
    setTimeout(function () {
      document.addEventListener('click', dtpOutside);
      document.addEventListener('keydown', dtpEsc);
    }, 0);
  }

  function liveHtml(b) {
    return '<div class="pf-live"><span class="dot"></span>'
      + '<span class="i">实时采集中，已采集 <b>' + num(b.cnt) + '</b> 条请求，学习结束后统一做模块聚合与大模型语义分析</span>'
      + '<span class="sep"></span>'
      + '<span class="i">数据更新于 <b>' + (b.liveAt || nowStr().slice(11, 19)) + '</b></span>'
      + '</div>';
  }

  function reqHtml(app, batch, learning) {
    var size = 20;
    var all = reqData(app, batch);
    var list = reqFiltered(app, batch);
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / size));
    var page = Math.min(Math.max(1, S.reqPage || 1), pages);
    var stat = reqStat(batch, all);

    /* 用户 / IP 下拉取本批实际出现的值 */
    var us = {}, ips = {};
    all.forEach(function (r) { us[r.user] = 1; ips[r.ip] = 1; });

    var h = learning ? liveHtml(batch) : '';
    h += '<div class="pf-met">'
      + metCard('b1', 'application_visits', '总请求数',
        '本批累计采集到的请求条数，按采集总量计，不随下方筛选变化；表格里只展示抽样明细', num(stat.total))
      + metCard('b2', 'session_record', '会话片段',
        '同一用户连续访问同一页面的一段操作切成一个片段，用来还原操作路径；按采集总量折算', num(stat.seg))
      + metCard('b3', 'users_online', '用户数',
        '本批出现过的独立账号数，同一账号多次访问只算一次', num(stat.usr))
      + metCard('b4', 'response_time', '时间跨度',
        '学习窗口起止折算（学习中算到当前时刻），用来判断数据是否覆盖完整工作周期', stat.span)
      + '</div>';

    /* 第一行：定位（用户 / IP / API 关键字 / 时间区间 / 重置） */
    h += '<div class="pf-fbar">'
      + '<select class="pf-fsel" data-req-u><option value="">全部用户</option>'
      + Object.keys(us).sort().map(function (u) {
        return '<option value="' + esc(u) + '"' + (S.reqU === u ? ' selected' : '') + '>' + esc(u) + '</option>';
      }).join('') + '</select>'
      + '<select class="pf-fsel" data-req-ip><option value="">全部 IP</option>'
      + Object.keys(ips).sort().map(function (p) {
        return '<option value="' + esc(p) + '"' + (S.reqIp === p ? ' selected' : '') + '>' + esc(p) + '</option>';
      }).join('') + '</select>'
      + '<input class="pf-fin" data-req-kw placeholder="API 关键字" value="' + esc(S.reqKw) + '">'
      + dtrHtml()
      + '<button class="el-button el-button--small pf-freset" data-req-reset>重置</button>'
      + '</div>';

    /* 第二行：去噪 + 计数 */
    h += '<div class="pf-fbar sub">'
      + '<label class="pf-cb"><input type="checkbox" data-hide="bg"' + (S.reqHide.bg ? ' checked' : '') + '>隐藏后台请求</label>'
      + '<label class="pf-cb"><input type="checkbox" data-hide="timed"' + (S.reqHide.timed ? ' checked' : '') + '>隐藏定时刷新</label>'
      + '<label class="pf-cb"><input type="checkbox" data-hide="chan"' + (S.reqHide.chan ? ' checked' : '') + '>隐藏 Channel 请求</label>'
      + '</div>';

    h += '<table class="el-table is-fixed-layout pf-req-table"><colgroup>'
      + '<col style="width:44px"><col style="width:150px"><col style="width:96px"><col style="width:104px">'
      + '<col><col style="width:112px"><col style="width:96px"><col style="width:70px"><col style="width:96px">'
      + '</colgroup><thead><tr>'
      + '<th class="el-table__cell">#</th><th class="el-table__cell">访问时间</th>'
      + '<th class="el-table__cell">用户</th><th class="el-table__cell">IP</th>'
      + '<th class="el-table__cell">API URL</th><th class="el-table__cell">Referer</th>'
      + '<th class="el-table__cell">Page Key</th><th class="el-table__cell">间隔</th>'
      + '<th class="el-table__cell">切分原因</th></tr></thead><tbody>';

    if (!total) {
      h += '<tr><td class="el-table__cell" colspan="9"><div class="pf-req-empty">'
        + '没有匹配的采集数据</div></td></tr>';
    } else {
      var start = (page - 1) * size;
      var n = Math.min(size, total - start);
      for (var i = 0; i < n; i++) {
        var gi = start + i, r = list[gi];
        var gc = r.gap < 60 ? 'g-s' : (r.gap < 300 ? 'g-m' : 'g-l');
        var tags = '';
        if (r.start && gi > 0) tags += '<span class="pf-tag split">切分点</span>';
        if (r.flag === 'bg') tags += '<span class="pf-tag bg">后台</span>';
        if (r.flag === 'timed') tags += '<span class="pf-tag timed">定时刷新</span>';
        if (r.flag === 'chan') tags += '<span class="pf-tag chan">Channel</span>';
        h += '<tr class="' + (r.start ? 'is-start' : '') + '">'
          + '<td class="el-table__cell pf-seq">' + (gi + 1) + '</td>'
          + '<td class="el-table__cell c-ts">' + r.ts + '</td>'
          + '<td class="el-table__cell">' + esc(r.user) + '</td>'
          + '<td class="el-table__cell c-ip">' + esc(r.ip) + '</td>'
          + '<td class="el-table__cell c-api" title="' + esc(r.api) + '"><span class="u">' + esc(r.api) + '</span>' + tags + '</td>'
          + '<td class="el-table__cell c-ref" title="' + esc(r.ref) + '">' + esc(r.ref) + '</td>'
          + '<td class="el-table__cell c-pk">' + esc(r.pk) + '</td>'
          + '<td class="el-table__cell pf-gap ' + gc + '">' + r.gap + 's</td>'
          + '<td class="el-table__cell c-sr" title="' + esc(r.raw || '') + '">' + (r.sr ? esc(r.sr) : '—') + '</td></tr>';
      }
    }
    h += '</tbody></table>';
    if (total > 0) h += pagerHtml(total, page, size, 'req-page');
    return h;
  }

  /* ---------------------------- 交互 ---------------------------- */
  /* 表格里的悬停气泡（旧原型 pfTipShow / pfTipHide）：
     用户列默认只占一行，完整名单挂在 body 上，避免被卡片 overflow 裁掉 */
  function tipShow(el) {
    var html = '';
    try { html = decodeURIComponent(el.getAttribute('data-tip-html') || ''); } catch (e) { html = ''; }
    if (!html) return;
    var t = document.getElementById('pfHoverTip');
    if (!t) {
      t = document.createElement('div');
      t.id = 'pfHoverTip'; t.className = 'pf-htip';
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.style.display = 'block';
    var r = el.getBoundingClientRect(), vw = window.innerWidth || 1200, vh = window.innerHeight || 800;
    var left = r.left;
    if (left + t.offsetWidth > vw - 12) left = vw - 12 - t.offsetWidth;
    if (left < 12) left = 12;
    var h = t.offsetHeight;
    var top = (r.bottom + 8 + h > vh - 8 && r.top - 8 - h > 0) ? (r.top - 8 - h) : (r.bottom + 8);
    t.style.left = left + 'px';
    t.style.top = top + 'px';
  }
  function tipHide() {
    var t = document.getElementById('pfHoverTip');
    if (t) t.style.display = 'none';
  }

  function resetReq() {
    S.reqU = ''; S.reqIp = ''; S.reqKw = ''; S.reqS = ''; S.reqE = ''; S.reqPage = 1;
    S.reqHide = { bg: true, timed: true, chan: true };
  }

  function bind(host) {
    host.querySelectorAll('[data-tip-html]').forEach(function (el) {
      el.onmouseenter = function () { tipShow(el); };
      el.onmouseleave = tipHide;
    });

    var kw = host.querySelector('[data-kw]');
    if (kw) kw.onchange = function () { S.kw = kw.value.trim(); render(host); };

    var modKw = host.querySelector('[data-mod-kw]');
    if (modKw) {
      /* 边输边筛（旧原型是 oninput 实时过滤）：重绘后把焦点和光标放回输入框，
         否则每敲一个字就掉焦点，等于变相不能输入 */
      var applyKw = function (live) {
        S.modKw = modKw.value.trim(); S.modPage = 1; S.modSel = {}; render(host);   /* 搜索词变了，旧勾选作废 */
        var again = document.querySelector('[data-mod-kw]');
        if (!again) return;
        again.focus();
        if (live) { var v = again.value; again.setSelectionRange(v.length, v.length); }
      };
      modKw.oninput = function () { applyKw(true); };
      modKw.onchange = function () { applyKw(false); };
    }

    var reqKw = host.querySelector('[data-req-kw]');
    if (reqKw) reqKw.onchange = function () {
      S.reqKw = reqKw.value.trim(); S.reqPage = 1; render(host);
      var again = document.querySelector('[data-req-kw]');
      if (again) again.focus();
    };

    var reqU = host.querySelector('[data-req-u]');
    if (reqU) reqU.onchange = function () { S.reqU = reqU.value; S.reqPage = 1; render(host); };

    var reqIp = host.querySelector('[data-req-ip]');
    if (reqIp) reqIp.onchange = function () { S.reqIp = reqIp.value; S.reqPage = 1; render(host); };

    host.querySelectorAll('[data-hide]').forEach(function (cb) {
      cb.onchange = function () {
        S.reqHide[cb.getAttribute('data-hide')] = cb.checked;
        S.reqPage = 1; render(host);
      };
    });

    var anSort = host.querySelector('[data-an-sort]');
    if (anSort) anSort.onchange = function () { S.anSort = anSort.value; render(host); };

    /* 版本对比：基线可任意切换，切换后清掉选中与草稿（旧原型 pfCmpSetBase 口径） */
    var cmpBaseSel = host.querySelector('[data-cmp-base]');
    if (cmpBaseSel) cmpBaseSel.onchange = function () {
      S.cmp.base = cmpBaseSel.value; S.cmp.sel = ''; S.cmp.only = '';
      S.cmp.draft = {}; S.cmp.chk = {};
      render(host);
    };

    /* 用 onclick 覆盖而非 addEventListener：render 后重复 bind 时不会叠加监听器（否则一次点击会触发多次、开关互相抵消） */
    host.onclick = function (e) {
      /* ---------- 模块清单：批量删除（勾选 / 表头全选 / 批量删除按钮） ---------- */
      var modCheck = e.target.closest('[data-mod-check]');
      if (modCheck) {
        var appM = appById(S.app), batchM = batchOf(appM);
        if (batchM && batchM.st !== 'pb') {
          var selM = modSelOf(appM, batchM);
          var mi = modCheck.getAttribute('data-mod-check');
          if (selM[mi]) delete selM[mi]; else selM[mi] = 1;
          render(host);
        }
        return;
      }
      var modAll = e.target.closest('th[data-mod-all]');
      if (modAll) {
        var appA = appById(S.app), batchA = batchOf(appA);
        if (batchA && batchA.st !== 'pb') {
          var modsA = modsOf(appA, batchA);
          var hitA = modHit(modsA, S.modKw || '');
          if (hitA.length) {
            var selA = modSelOf(appA, batchA);
            var allOn = hitA.every(function (m) { return !!selA[modsA.indexOf(m)]; });
            hitA.forEach(function (m) {
              var k = modsA.indexOf(m);
              if (allOn) delete selA[k]; else selA[k] = 1;
            });
            render(host);
          }
        }
        return;
      }
      var modDelb = e.target.closest('[data-mod-delbatch]');
      if (modDelb) { if (!modDelb.disabled) delMods(); return; }

      var appEl = e.target.closest('[data-app]');
      if (appEl) {
        selectApp(appEl.getAttribute('data-app'));
        render(host); return;
      }

      /* 总开关关闭（未启用数据分析引擎）时拦住学习入口，直接把人送到设置抽屉 */
      if (e.target.closest('[data-act="new-learn"]')) {
        if (!PF_SETTING.enabled) { UI.toast('数据分析引擎未启用，请先在设置中启用', 'error'); settingDrawer(); return; }
        learnDrawer(null); return;
      }
      if (e.target.closest('[data-act="setting"]')) { settingDrawer(); return; }
      if (e.target.closest('[data-act="learn"]')) {
        if (!PF_SETTING.enabled) { UI.toast('数据分析引擎未启用，请先在设置中启用', 'error'); settingDrawer(); return; }
        learnDrawer(S.app); return;
      }
      if (e.target.closest('[data-act="del-app"]')) { delApp(); return; }
      if (e.target.closest('[data-act="cmp"]')) { cmpOpen(); return; }

      /* ---------- 版本对比 ---------- */
      if (e.target.closest('[data-cmp-close]')) { cmpClose(); return; }
      var cmpOnly = e.target.closest('[data-cmp-only]');
      if (cmpOnly) { var ok = cmpOnly.getAttribute('data-cmp-only'); S.cmp.only = (S.cmp.only === ok ? '' : ok); render(host); return; }
      var cmpToggle = e.target.closest('[data-cmp-toggle]');
      if (cmpToggle) { cmpToggleKey(decodeURIComponent(cmpToggle.getAttribute('data-cmp-toggle'))); return; }
      var cmpChk = e.target.closest('[data-cmp-chk]');
      if (cmpChk) {
        var ck = decodeURIComponent(cmpChk.getAttribute('data-cmp-chk'));
        if (S.cmp.chk[ck]) delete S.cmp.chk[ck]; else S.cmp.chk[ck] = 1;
        render(host); return;
      }
      if (e.target.closest('[data-cmp-all]')) { cmpCheckAll(); return; }
      var cmpBatch = e.target.closest('[data-cmp-batch]');
      if (cmpBatch) { cmpBatchApply(cmpBatch.getAttribute('data-cmp-batch') === '1'); return; }
      if (e.target.closest('[data-cmp-allin]')) { cmpAllIn(); return; }
      if (e.target.closest('[data-cmp-discard]')) { cmpDiscard(); return; }
      if (e.target.closest('[data-cmp-prev]')) { cmpPrev(); return; }
      if (e.target.closest('[data-cmp-save]')) { cmpSave(); return; }
      var cmpRow = e.target.closest('[data-cmp-row]');
      if (cmpRow && !e.target.closest('input') && !e.target.closest('button')) {
        var rk = decodeURIComponent(cmpRow.getAttribute('data-cmp-row'));
        S.cmp.sel = (S.cmp.sel === rk ? '' : rk);
        render(host); return;
      }

      var bRow = e.target.closest('[data-batch]');
      if (bRow && !e.target.closest('a')) {
        S.batch = bRow.getAttribute('data-batch'); S.tab = 0; S.open = {};
        S.cmp = { on: false, base: '', sel: '', only: '', draft: {}, chk: {} };
        resetReq(); S.modKw = ''; S.modPage = 1; S.expAll = false;
        render(host); return;
      }
      var pub = e.target.closest('[data-pub]');
      if (pub) { publish(pub.getAttribute('data-pub')); return; }
      var unpub = e.target.closest('[data-unpub]');
      if (unpub) { unpublish(unpub.getAttribute('data-unpub')); return; }
      var stop = e.target.closest('[data-stop]');
      if (stop) { stopLearn(stop.getAttribute('data-stop')); return; }
      var delb = e.target.closest('[data-del-batch]');
      if (delb) { delBatch(delb.getAttribute('data-del-batch')); return; }

      var tab = e.target.closest('[data-tab]');
      if (tab && tab.classList.contains('pf-tab')) { S.tab = +tab.getAttribute('data-tab'); render(host); return; }
      var tabLink = e.target.closest('[data-tab-link]');
      if (tabLink) { S.tab = +tabLink.getAttribute('data-tab-link'); render(host); return; }

      /* 请求列表筛选：时间区间（清空要先于触发器判断）/ 重置 */
      if (e.target.closest('[data-dtr-clear]')) {
        S.reqS = ''; S.reqE = ''; S.reqPage = 1; dtpClose(); render(host); return;
      }
      var dtr = e.target.closest('[data-dtr]');
      if (dtr) { dtpToggle(dtr); return; }
      if (e.target.closest('[data-req-reset]')) { resetReq(); render(host); return; }

      var expAll = e.target.closest('[data-exp-all]');
      if (expAll) { S.expAll = !S.expAll; S.open = {}; render(host); return; }
      var modPage = e.target.closest('[data-mod-page]');
      if (modPage && !modPage.classList.contains('is-dis')) {
        S.modPage = Math.max(1, +modPage.getAttribute('data-mod-page')); render(host); return;
      }
      var reqPage = e.target.closest('[data-req-page]');
      if (reqPage && !reqPage.classList.contains('is-dis')) {
        S.reqPage = Math.max(1, +reqPage.getAttribute('data-req-page')); render(host); return;
      }
      var ring = e.target.closest('[data-ring]');
      if (ring) { S.ringSel = +ring.getAttribute('data-ring'); render(host); return; }

      var exp = e.target.closest('[data-exp]');
      if (exp) {
        var k = exp.getAttribute('data-exp');
        /* 展开全部状态下点单行：退出全展开，只留这一行 */
        if (S.expAll) { S.expAll = false; S.open = {}; S.open[k] = true; }
        else S.open[k] = !S.open[k];
        render(host); return;
      }
      var rn = e.target.closest('[data-rename]');
      if (rn) { renameMod(+rn.getAttribute('data-rename')); return; }
      var sn = e.target.closest('[data-sens]');
      if (sn) { sensDialog(+sn.getAttribute('data-sens')); return; }
      var dm = e.target.closest('[data-delmod]');
      if (dm) { delMod(+dm.getAttribute('data-delmod')); return; }
      var sm = e.target.closest('[data-setmain]');
      if (sm) {
        var parts = sm.getAttribute('data-setmain').split('|');
        var app = appById(S.app);
        var m = modsOf(app, batchOf(app))[+parts[0]];
        var old = m.main;
        m.main = parts[1];
        audit('将模块「' + m.n + '」的主 API 改为 ' + parts[1],
          '应用：' + app.name + '（' + app.id + '）；批次：' + batchOf(app).id + '；原主 API：' + old, app.name);
        UI.toast('主 API 已更新', 'success'); render(host); return;
      }

      /* 整行点击展开 / 收起（对齐旧原型 pfModList 的 onclick="pfToggleExp"）：
         点操作链接、主 API 表格、勾选框时不触发 */
      var mrow = e.target.closest('tr[data-mod]');
      if (mrow && !e.target.closest('a,button,input,select,.pf-api-table,.pm-sens')) {
        var mk = mrow.getAttribute('data-mod');
        if (S.expAll) { S.expAll = false; S.open = {}; S.open[mk] = true; }
        else S.open[mk] = !S.open[mk];
        render(host); return;
      }
    };

    /* 拖拽调整模块顺序（对齐旧原型 pfDragStart / pfDrop）：顺序会进模块分析的「按模块顺序」 */
    var dragFrom = -1;
    host.ondragstart = function (e) {
      var tr = e.target.closest && e.target.closest('tr[data-mod]');
      if (!tr || tr.getAttribute('draggable') !== 'true') return;
      dragFrom = +tr.getAttribute('data-mod');
      tr.classList.add('is-dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (err) { }
    };
    host.ondragover = function (e) {
      if (dragFrom < 0) return;
      var tr = e.target.closest && e.target.closest('tr[data-mod]');
      if (!tr) return;
      e.preventDefault();
      tr.classList.add('drop-t');
    };
    host.ondragleave = function (e) {
      var tr = e.target.closest && e.target.closest('tr[data-mod]');
      if (tr) tr.classList.remove('drop-t');
    };
    host.ondrop = function (e) {
      if (dragFrom < 0) return;
      var tr = e.target.closest && e.target.closest('tr[data-mod]');
      if (!tr) return;
      e.preventDefault();
      var to = +tr.getAttribute('data-mod');
      if (to !== dragFrom) {
        var app = appById(S.app), batch = batchOf(app), mods = modsOf(app, batch);
        var moved = mods.splice(dragFrom, 1)[0];
        mods.splice(to, 0, moved);
        S.modSel = {};                       /* 顺序变了，勾选的下标含义也变了 */
        if (batch.st !== 'pb') {
          audit('调整模块顺序', '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id
            + '；「' + moved.n + '」移到第 ' + (to + 1) + ' 位', app.name);
        }
        UI.toast('模块顺序已调整', 'success');
      }
      dragFrom = -1;
      render(host);
    };
    host.ondragend = function () {
      dragFrom = -1;
      host.querySelectorAll('.is-dragging, .drop-t').forEach(function (x) { x.classList.remove('is-dragging', 'drop-t'); });
    };
  }

  function renameMod(i) {
    var app = appById(S.app), batch = batchOf(app), m = modsOf(app, batch)[i];
    UI.drawer({
      title: '重命名模块', width: 460,
      body: UI.formRow('中文名称', UI.input('请输入模块中文名', m.n), { required: true })
        + UI.formRow('英文名称', UI.input('英文界面显示用，可留空', m.nEn))
        + '<div class="ai-tip-bar" style="margin:0"><span class="ico">' + sagIcon('info', 14) + '</span>'
        + '<span>改名只影响展示与后续打标签口径，不改变该模块下的 API 集合。</span></div>',
      onOk: function (box) {
        var ins = box.querySelectorAll('input.el-input__inner');
        if (!ins[0].value.trim()) { UI.toast('模块中文名不能为空', 'error'); return false; }
        var old = m.n;
        m.n = ins[0].value.trim(); m.nEn = ins[1].value.trim();
        audit('重命名模块「' + old + '」为「' + m.n + '」',
          '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id + '；英文名：' + (m.nEn || '—'), app.name);
        UI.toast('已重命名', 'success'); render(document.getElementById('pageHost'));
      }
    });
  }

  function sensDialog(i) {
    var app = appById(S.app), batch = batchOf(app), m = modsOf(app, batch)[i];
    var opts = ['未设置', '低敏', '中敏', '高敏'];
    UI.dialog({
      title: '数据敏感等级', width: 460,
      body: '<div style="margin-bottom:12px;color:var(--sag-helper-color)">模块「' + esc(m.n) + '」的数据敏感等级，供数据脱敏与审计打标使用。</div>'
        + UI.radios('sens', opts, m.sens || '未设置'),
      onOk: function (box) {
        var on = box.querySelector('.el-radio.is-checked .el-radio__label');
        var v = on && on.textContent !== '未设置' ? on.textContent : '未设置';
        var old = m.sens || '未设置';
        m.sens = v === '未设置' ? '' : v;
        audit('调整模块「' + m.n + '」的敏感等级为 ' + v,
          '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id + '；原等级：' + old, app.name);
        UI.toast('已更新敏感等级', 'success'); render(document.getElementById('pageHost'));
      },
      onMount: function (box) {
        box.querySelectorAll('.el-radio').forEach(function (r) {
          r.onclick = function () {
            box.querySelectorAll('.el-radio').forEach(function (x) { x.classList.remove('is-checked'); x.querySelector('.el-radio__box').classList.remove('is-checked'); });
            r.classList.add('is-checked'); r.querySelector('.el-radio__box').classList.add('is-checked');
          };
        });
      }
    });
  }

  function delMod(i) {
    var app = appById(S.app), batch = batchOf(app), mods = modsOf(app, batch);
    var m = mods[i];
    if (!m) return;
    UI.confirm({
      title: '删除模块', tone: 'danger', okText: '删除',
      text: '确定删除模块「<b>' + esc(m.n) + '</b>」？<br>'
        + '删除后该模块下的 <b>' + ((m.apis || []).length) + '</b> 个 API 不再计入画像，'
        + '发布后 TA 的行为基线也不再按该模块打标签。',
      onOk: function () {
        mods.splice(i, 1);
        batch.mod = mods.length;
        S.open = {}; S.modSel = {};          /* 索引移位，旧勾选作废 */
        var maxPage = Math.max(1, Math.ceil(mods.length / 10));
        if (S.modPage > maxPage) S.modPage = maxPage;
        audit('删除模块「' + m.n + '」',
          '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id + '；剩余模块数：' + mods.length, app.name);
        UI.toast('模块已删除', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  /* 模块清单 · 批量删除：删掉勾选的全部模块，口径与单条删除一致（一并写操作日志） */
  function delMods() {
    var app = appById(S.app), batch = batchOf(app), mods = modsOf(app, batch);
    if (!batch || batch.st === 'pb') return;
    var sel = modSelOf(app, batch);
    var idx = Object.keys(sel).map(Number).filter(function (i) { return mods[i]; }).sort(function (a, b) { return a - b; });
    if (!idx.length) { UI.toast('请先勾选要删除的模块', 'warning'); return; }
    var names = idx.map(function (i) { return mods[i].n; });
    var apiN = idx.reduce(function (s, i) { return s + ((mods[i].apis || []).length); }, 0);
    UI.confirm({
      title: '删除模块', tone: 'danger', okText: '删除',
      text: idx.length === 1
        ? '确定删除模块「<b>' + esc(names[0]) + '</b>」？<br>删除后该模块下的 <b>' + apiN + '</b> 个 API 不再计入画像，发布后 TA 的行为基线也不再按该模块打标签。'
        : '确定删除选中的 <b>' + idx.length + '</b> 个模块？<br>删除后这些模块下的 <b>' + apiN + '</b> 个 API 不再计入画像，发布后 TA 的行为基线也不再按这些模块打标签。',
      onOk: function () {
        idx.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { mods.splice(i, 1); });
        batch.mod = mods.length;
        S.open = {}; S.modSel = {};
        var maxPage = Math.max(1, Math.ceil(mods.length / 10));
        if (S.modPage > maxPage) S.modPage = maxPage;
        if (idx.length === 1) {
          audit('删除模块「' + names[0] + '」',
            '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id + '；剩余模块数：' + mods.length, app.name);
          UI.toast('模块已删除', 'success');
        } else {
          audit('批量删除 ' + idx.length + ' 个模块（' + names.join('、') + '）',
            '应用：' + app.name + '（' + app.id + '）；批次：' + batch.id + '；剩余模块数：' + mods.length, app.name);
          UI.toast('已删除 ' + idx.length + ' 个模块', 'success');
        }
        render(document.getElementById('pageHost'));
      }
    });
  }

  function publish(batchId) {
    var app = appById(S.app);
    var b = app.batches.filter(function (x) { return x.id === batchId; })[0];
    var back = b.st === 'rp';
    var prev = app.batches.filter(function (x) { return x.st === 'pb'; })[0];
    UI.confirm({
      title: back ? '重新发布' : '发布画像',
      text: '发布批次 <b>' + batchId + '</b> 后，该版本成为「当前生效」画像，上一生效版本转为已取消。<br>'
        + '生效后 TA 会按新模块口径打标签，是否继续？',
      okText: back ? '重新发布' : '发布',
      onOk: function () {
        app.batches.forEach(function (x) { if (x.st === 'pb') x.st = 'rp'; });
        b.st = 'pb'; b.pt = nowStr().slice(0, 16);
        audit((back ? '重新发布批次 ' : '发布批次 ') + batchId + '（' + b.mod + ' 个模块）',
          '应用：' + app.name + '（' + app.id + '）；' + (prev ? '上一生效版本 ' + prev.id + ' 转为已取消' : '该应用此前无生效画像'), app.name);
        UI.toast('已发布，当前生效版本 ' + batchId, 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }

  function unpublish(batchId) {
    var app = appById(S.app);
    var b = app.batches.filter(function (x) { return x.id === batchId; })[0];
    UI.confirm({
      title: '取消发布', tone: 'warn', okText: '取消发布',
      text: '取消发布后该画像不再生效，TA 将停止按该画像打标签，相关模块口径回退到上一生效版本。',
      onOk: function () {
        b.st = 'rp';
        audit('取消发布批次 ' + batchId, '应用：' + app.name + '（' + app.id + '）；该应用暂无生效画像', app.name);
        UI.toast('已取消发布', 'success'); render(document.getElementById('pageHost'));
      }
    });
  }

  /* 已学习时长 = 当前时间 - 采集开始时间（口径同 leftOf，方向相反） */
  function elapsedOf(b) {
    var a = new Date(String(b.ct).replace(/-/g, '/')).getTime();
    var ms = Math.max(0, Date.now() - a);
    var hh = Math.floor(ms / 3600000);
    var d = Math.floor(hh / 24), h = hh % 24;
    return (d ? d + ' 天 ' : '') + h + ' 小时';
  }

  /* 结束学习：必须是两个分支，不能一句话直接进分析（旧原型 lists_profile.js 2390 行口径） */
  function stopLearn(batchId) {
    var app = appById(S.app);
    var b = app.batches.filter(function (x) { return x.id === batchId; })[0];
    if (!b) return;
    var html = '<div class="pf-stop">'
      + '<div class="pf-stop-sum">应用「' + esc(app.name) + '」已学习 <b>' + elapsedOf(b)
      + '</b>，采集 <b>' + num(b.cnt) + '</b> 条请求、涉及 <b>' + (b.usr || 0) + '</b> 个用户。</div>'
      + '<label class="pf-stop-opt">'
      + '<input type="radio" name="pfStop" value="keep" checked>'
      + '<span class="pf-stop-txt"><span class="t">基于已采集数据生成画像<i>（推荐）</i></span>'
      + '<span class="d">— 进入分析中，请求列表保留</span></span></label>'
      + '<label class="pf-stop-opt">'
      + '<input type="radio" name="pfStop" value="clear">'
      + '<span class="pf-stop-txt"><span class="t">结束并清除本次采集数据</span>'
      + '<span class="d">— 不生成画像，数据与画像一并删除，不可恢复</span></span></label>'
      + '</div>';
    UI.dialog({
      title: '确认结束学习?',
      width: 580,
      body: html,
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-act="ok">确认结束</button>',
      onOk: function (box) {
        var picked = box.querySelector('input[name="pfStop"]:checked');
        var mode = picked ? picked.value : 'keep';

        if (mode === 'clear') {
          /* 分支二：删除本次采集数据，不生成画像 */
          var next = nextAppId(app.id);
          app.batches = app.batches.filter(function (x) { return x.id !== batchId; });
          audit('删除学习批次 ' + batchId,
            '应用：' + app.name + '（' + app.id + '）；结束并清除采集数据 ' + num(b.cnt) + ' 条，未生成画像', app.name);
          UI.toast('已删除本次学习与采集数据', 'success');
          if (!app.batches.length) {
            /* 清掉的是这个应用的最后一个批次 → 自动跳到左侧相邻应用，没有就回初始引导页 */
            selectApp(next);
          } else {
            S.batch = null; S.tab = 0;
            var left = app.batches.filter(function (x) { return x.st === 'lr'; })[0] || app.batches[0];
            S.batch = left ? left.id : null;
          }
          render(document.getElementById('pageHost'));
          return;
        }

        /* 分支一：基于已采集数据生成画像，进入分析中 */
        b.st = 'an';
        audit('结束学习批次 ' + batchId,
          '应用：' + app.name + '（' + app.id + '）；基于已采集 ' + num(b.cnt) + ' 条数据生成画像，进入分析中', app.name);
        UI.toast('已结束学习，分析中', 'success');
        render(document.getElementById('pageHost'));
        setTimeout(function () {
          b.st = 'pd'; b.mod = (PF_MODULES[app.id] || []).length;
          audit('生成画像 ' + batchId + '（' + b.mod + ' 个模块）',
            '应用：' + app.name + '（' + app.id + '）；分析完成，批次转为待发布', app.name);
          /* 2 秒内用户可能已经切走页面：只在仍停在该应用的画像页时刷新 */
          if (!onProfilePage() || S.app !== app.id) return;
          UI.toast('分析完成，生成待发布画像', 'success');
          render(document.getElementById('pageHost'));
        }, 2000);
      }
    });
  }

  /* 删除应用 / 删掉应用的最后一个批次后：自动落到左侧列表相邻的下一个应用（下面那个；没有下面取上面）；
     左侧已没有其他应用 → 返回 null，S.app 置空后 render 走初始引导页 */
  function leftOrderForRemove() {
    var list = dcAppList().filter(function (a) { return (a.batches || []).length > 0; })
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    if (S.kw) {
      var hit = list.filter(function (a) { return a.name.indexOf(S.kw) > -1 || a.id.indexOf(S.kw) > -1; });
      if (hit.length) list = hit;
    }
    return list;
  }
  function nextAppId(removedId) {
    var old = leftOrderForRemove();
    var idx = 0, rest = [];
    old.forEach(function (a, i) {
      if (a.id === removedId) idx = i;
      else rest.push(a);
    });
    if (!rest.length) {
      /* 搜索词把其他应用挡住了：清掉搜索再看一眼；真一个都不剩就返回 null（初始引导页） */
      if (S.kw) { S.kw = ''; return nextAppId(removedId); }
      return null;
    }
    return rest[Math.min(idx, rest.length - 1)].id;
  }
  /* 与点击左侧应用同一套重置口径（切应用 / 删后跳转共用） */
  function selectApp(id) {
    S.app = id; S.batch = null; S.tab = 0; S.open = {}; S.flash = '';
    S.cmp = { on: false, base: '', sel: '', only: '', draft: {}, chk: {} };
    resetReq(); S.modKw = ''; S.modPage = 1; S.expAll = false;
  }

  function delBatch(batchId) {
    var app = appById(S.app);
    var b = app.batches.filter(function (x) { return x.id === batchId; })[0];
    UI.confirm({
      title: '删除批次', tone: 'danger', okText: '删除',
      text: '确定删除批次 <b>' + batchId + '</b> 及其画像数据吗？删除后不可恢复。',
      onOk: function () {
        var next = nextAppId(app.id);
        app.batches = app.batches.filter(function (x) { return x.id !== batchId; });
        S.batch = null;
        audit('删除批次 ' + batchId + '（' + num(b.cnt) + ' 条采集数据）',
          '应用：' + app.name + '（' + app.id + '）；同时删除该批次的模块清单与采集数据', app.name);
        /* 删掉的是这个应用的最后一个批次 → 该应用从左侧列表消失，自动跳到相邻应用 */
        if (!app.batches.length) selectApp(next);
        UI.toast('已删除', 'success'); render(document.getElementById('pageHost'));
      }
    });
  }

  function delApp() {
    var app = appById(S.app);
    UI.confirm({
      title: '删除应用', tone: 'danger', okText: '删除',
      text: '删除「' + esc(app.name) + '」的全部学习记录与画像？存在已发布画像时需先取消发布。',
      onOk: function () {
        var next = nextAppId(app.id);
        var i = PF_APPS.indexOf(app);
        var n = app.batches.length;
        PF_APPS.splice(i, 1);
        selectApp(next);
        audit('删除应用「' + app.name + '」（' + n + ' 个批次）',
          '应用：' + app.name + '（' + app.id + '）；应用仍在纳管范围，可重新发起学习', app.name);
        UI.toast('已删除', 'success'); render(document.getElementById('pageHost'));
      }
    });
  }

  /* ---------------------------- 新建学习 ---------------------------- */
  function numHtml(id, val, min) {
    return '<div class="pf-num"><button type="button" tabindex="-1" data-step="-1" data-for="' + id + '">−</button>'
      + '<input id="' + id + '" type="number" min="' + (min || 1) + '" value="' + val + '">'
      + '<button type="button" tabindex="-1" data-step="1" data-for="' + id + '">+</button></div>';
  }

  function selApps() { return Object.keys(SEL); }

  function panelHtml(kw) {
    kw = (kw || '').trim().toLowerCase();
    var h = '';
    PF_DC.forEach(function (dc) {
      var hit = WEB_APPS.filter(function (a) {
        return dcNameOfMeta(a) === dc.n
          && (!kw || a.name.toLowerCase().indexOf(kw) > -1 || a.id.toLowerCase().indexOf(kw) > -1);
      });
      if (!hit.length) return;
      h += '<div class="pf-pn lv0">' + esc(dc.n) + '</div>';
      var grps = [];
      hit.forEach(function (a) { if (grps.indexOf(a.grp) < 0) grps.push(a.grp); });
      grps.forEach(function (g) {
        var ga = hit.filter(function (a) { return a.grp === g; });
        if (!ga.length) return;
        h += '<div class="pf-pn lv1">' + esc(g) + '</div>';
        ga.forEach(function (a) {
          var ex = appById(a.id);
          var learning = ex && stateOf(ex) === 'lr';
          var done = !!ex;
          var on = SEL[a.id] !== undefined;
          h += '<div class="pf-pn lv2' + (learning ? ' dis' : '') + (on ? ' on' : '') + '"'
            + (learning ? ' title="该应用正在学习中"' : ' data-pick="' + a.id + '"') + '>'
            + '<span class="cbx' + (on ? ' is-on' : '') + '"></span>'
            + '<span class="nm">' + esc(a.name) + '</span>'
            + '<span class="ft">' + (learning ? '学习中' : (done ? a.id : a.id + ' · 未学习')) + '</span>'
            + '</div>';
        });
      });
    });
    return h || '<div class="pf-pn lv1" style="color:var(--sag-color-3)">无匹配应用</div>';
  }

  function pickedHtml() {
    var ids = selApps();
    if (!ids.length) {
      return '<div class="pf-hint" style="margin:-10px 0 0 104px">尚未选择应用，建议 7–30 天覆盖一个完整业务周期</div>';
    }
    var h = '<table class="pf-picked"><thead><tr><th>应用名称</th><th>数据中心 / 分组</th>'
      + '<th style="width:150px">学习时长</th><th style="width:56px">操作</th></tr></thead><tbody>';
    ids.forEach(function (id) {
      var a = appById(id) || WEB_APPS.filter(function (x) { return x.id === id; })[0] || { name: id, dc: '—', grp: '—' };
      h += '<tr><td>' + esc(a.name) + '</td><td style="color:var(--sag-helper-color)">' + esc(appDcLabel(a) + ' / ' + (a.grp || '—')) + '</td>'
        + '<td>' + numHtml('pfDay_' + id, SEL[id], 1) + ' <span class="u">天</span></td>'
        + '<td><a class="el-button is-text" data-rm="' + id + '">移除</a></td></tr>';
    });
    h += '</tbody></table>';
    var bad = ids.filter(function (id) { return SEL[id] < 7 || SEL[id] > 30; });
    if (bad.length) h += '<div class="pf-hint warn" style="margin-top:8px">' + bad.length + ' 个应用的学习时长不在 7–30 天建议区间，可能影响画像完整或增大采集量。</div>';
    return h;
  }

  function learnDrawer(presetApp) {
    SEL = {};
    if (presetApp) SEL[presetApp] = 7;

    var body = '<div class="drawer-card">'
      + '<div class="drawer-card-title">选择应用<span class="title-tip">可跨数据中心、分组多选</span></div>'
      + '<div class="drawer-card-body">'
      + UI.formRow('应用', '<div class="pf-sel">'
        + '<div class="pf-selbox" id="pfSelBox"><span class="ph">请选择应用（支持按数据中心、分组选择）</span><i class="arw"></i></div>'
        + '<div class="pf-panel" id="pfPanel">'
        + '<div class="phead"><span id="pfPanelCnt">已选 0 个</span><span class="lk" id="pfClear">清空</span></div>'
        + '<div class="sbox"><input id="pfKw" placeholder="搜索应用名称或标识"></div>'
        + '<div class="list" id="pfList"></div></div>'
        + '</div>', { required: true })
      + '<div id="pfPicked"></div>'
      + '</div></div>'
      + '<div class="drawer-card">'
      + '<div class="drawer-card-title">学习时长</div>'
      + '<div class="drawer-card-body">'
      + UI.formRow('批量设置', '<div class="pf-dayset">' + numHtml('pfBatch', 7, 1)
        + '<span class="u">天</span><button class="el-button" id="pfApplyBatch">应用到已选应用</button></div>',
        { help: '按天设置，最少 1 天，建议 7–30 天覆盖一个完整业务周期。' })
      + '</div></div>';

    var dr = UI.drawer({
      title: '新建应用学习', width: 476, bodyClass: 'has-cards',
      body: body,
      footer: '<span class="pf-foot-cnt" id="pfCount">共选 0 个应用</span>'
        + '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" id="pfStartBtn" disabled>开始学习</button>',
      onMount: function (box, close) {
        var selBox = box.querySelector('#pfSelBox');
        var panel = box.querySelector('#pfPanel');
        var list = box.querySelector('#pfList');
        var kwInput = box.querySelector('#pfKw');
        var startBtn = box.querySelector('#pfStartBtn');
        var countEl = box.querySelector('#pfCount');
        var picked = box.querySelector('#pfPicked');

        function sync() {
          var ids = selApps();
          /* 触发器：最多两个 chip，其余折 +N */
          var showN = ids.slice(0, 2), rest = ids.length - showN.length;
          var chips = showN.map(function (id) {
            var a = appById(id) || WEB_APPS.filter(function (x) { return x.id === id; })[0];
            return '<span class="pf-chip">' + esc(a ? a.name : id) + '<b data-rm="' + id + '">×</b></span>';
          }).join('');
          if (rest > 0) chips += '<span class="pf-chip more">+' + rest + '</span>';
          selBox.innerHTML = (chips || '<span class="ph">请选择应用（支持按数据中心、分组选择）</span>') + '<i class="arw"></i>';
          selBox.classList.toggle('has', ids.length > 0);

          box.querySelector('#pfPanelCnt').textContent = '已选 ' + ids.length + ' 个';
          list.innerHTML = panelHtml(kwInput.value);
          picked.innerHTML = pickedHtml();
          countEl.textContent = '共选 ' + ids.length + ' 个应用';
          startBtn.disabled = !ids.length;
        }

        function togglePanel(on) {
          panel.classList.toggle('on', on);
          selBox.classList.toggle('on', on);
        }

        selBox.onclick = function (e) {
          if (e.target.closest('[data-rm]')) return;
          togglePanel(!panel.classList.contains('on'));
          if (panel.classList.contains('on')) { list.scrollTop = 0; }
        };
        kwInput.oninput = function () { list.innerHTML = panelHtml(kwInput.value); };
        box.querySelector('#pfClear').onclick = function (e) { e.stopPropagation(); SEL = {}; sync(); };

        box.addEventListener('click', function (e) {
          var pick = e.target.closest('[data-pick]');
          if (pick) {
            var id = pick.getAttribute('data-pick');
            if (SEL[id] !== undefined) delete SEL[id]; else SEL[id] = 7;
            sync(); return;
          }
          var rm = e.target.closest('[data-rm]');
          if (rm) { e.stopPropagation(); delete SEL[rm.getAttribute('data-rm')]; sync(); return; }

          var step = e.target.closest('[data-step]');
          if (step) {
            var inp = box.querySelector('#' + step.getAttribute('data-for'));
            var v = parseInt(inp.value, 10); if (isNaN(v)) v = 1;
            v += +step.getAttribute('data-step');
            if (v < 1) v = 1;
            inp.value = v;
            if (inp.id === 'pfBatch') { /* 批量框只做输入，需点应用才生效 */ }
            else { var aid = inp.id.replace('pfDay_', ''); if (SEL[aid] !== undefined) SEL[aid] = v; }
            return;
          }

          if (e.target.closest('#pfApplyBatch')) {
            var bv = parseInt(box.querySelector('#pfBatch').value, 10);
            if (isNaN(bv) || bv < 1) { UI.toast('学习时长至少 1 天', 'error'); return; }
            var keys = selApps();
            if (!keys.length) { UI.toast('请先选择应用', 'error'); return; }
            keys.forEach(function (k) { SEL[k] = bv; });
            sync(); UI.toast('已统一设为 ' + bv + ' 天', 'success'); return;
          }

          /* 点面板外面收起 */
          if (panel.classList.contains('on') && !e.target.closest('.pf-sel')) togglePanel(false);
        });

        box.addEventListener('change', function (e) {
          var t = e.target;
          if (t.id && t.id.indexOf('pfDay_') === 0) {
            var id = t.id.replace('pfDay_', '');
            var v = parseInt(t.value, 10); if (isNaN(v) || v < 1) v = 1;
            if (SEL[id] !== undefined) SEL[id] = v;
            t.value = v;
          }
        });

        startBtn.onclick = function () {
          var ids = selApps();
          if (!ids.length) return;
          var now = nowStr().slice(0, 16);
          var first = null, otherDc = 0;
          ids.forEach(function (id) {
            var a = appById(id);
            if (!a) {
              var meta = WEB_APPS.filter(function (x) { return x.id === id; })[0] || { name: id, grp: '—' };
              a = { id: id, name: meta.name, dc: dcNameOfMeta(meta), grp: meta.grp, at: now.slice(0, 10), batches: [] };
              PF_APPS.push(a);
            }
            if (a.dc !== curDc().n) otherDc++;
            var d = SEL[id];
            var bid = 'PF-' + now.slice(0, 10).replace(/-/g, '') + '-0' + (a.batches.length + 1);
            /* 结束时间按天推 */
            var end = new Date(Date.now() + d * 86400000);
            /* 刚开启也会有流量进来：给一个起步采集量，请求列表与四张卡才对得上 */
            a.batches.unshift({
              id: bid, days: d, cnt: 168 + Math.floor(Math.random() * 80), usr: 9, mod: 0, st: 'lr', pt: '',
              ct: now, et: end.getFullYear() + '-' + pad2(end.getMonth() + 1) + '-' + pad2(end.getDate()) + ' 00:00',
              left: d + ' 天', pct: 1, liveAt: nowStr().slice(11, 19)
            });
            audit('发起学习「' + a.name + '」，学习时长 ' + d + ' 天',
              '应用：' + a.name + '（' + a.id + '）；批次：' + bid + '；采集窗口 ' + now + ' 起 ' + d + ' 天', a.name);
            if (!first && a.dc === curDc().n) first = a;   /* 优先落在当前数据中心的已选应用 */
          });
          SEL = {};
          close();
          if (first) {
            S.app = first.id; S.batch = first.batches[0].id; S.tab = 0;
            S.flash = first.batches[0].id;
            resetReq();
          }
          UI.toast('已发起 ' + ids.length + ' 个应用的学习，进入学习中'
            + (otherDc ? '（' + otherDc + ' 个在其他数据中心，切换数据中心查看）' : ''), 'success');
          render(document.getElementById('pageHost'));
          var host = document.getElementById('pageHost');
          if (host) host.scrollTop = 0;
          window.scrollTo(0, 0);
          setTimeout(function () { S.flash = ''; }, 1600);
        };

        sync();
      }
    });
    return dr;
  }

  /* ---------------------------- 设置 ----------------------------
     2026-12-17 研发《应用画像设置合并方案》：一台数据分析引擎，两侧对接
       · 两个独立数据块（白块 + 块间浅灰分隔带，竹云规范 4.2.5 表单抽屉）：
         数据分析引擎（开关 / 管控引擎地址 / 身份 / 密钥 / 测试连接 / 网关上报地址 / UDP 端口 / 采集量）
         + 语义分析（当前提示词）
       · 两个地址都是这台数据分析引擎的地址，只是使用方不同（12-18 定名「管控引擎地址」）：
         管控引擎地址 = 管控台通信的引擎地址（HTTP/HTTPS）；网关上报地址 = 网关发送请求数据的引擎地址（UDP 上报）。
         地址框独占一行给足宽度，UDP 端口单独一行。
       · 提示说明只留一句到底，其余不进正文；总机关闭时网关相关字段整组置灰禁用（规范 §5.4）
       · 身份密钥：已配置密钥以密文回显（type=password），眼睛图标切换明/密文 */
  var PF_ENGINE_TIP = '管控台与网关各用一个引擎地址，网络部署不同时可以不一样。请求采集、会话切分、模块聚类都在引擎完成。';
  var PF_SW_TIP = '全局生效。关闭后停止采集、无法发起学习；已发布画像和业务转发不受影响。';
  var PF_URL_TIP = '管控台通信的引擎地址，用于开启学习、发布画像';
  var PF_ADDR_TIP = '网关发送请求数据的引擎地址。\n'
    + '同管控引擎地址：跟随管控引擎地址；\n'
    + '另行填写：网关与引擎隔着 NAT 或外网时使用。';
  var PF_PORT_TIP = '网关通过 UDP 上报访问记录的端口，默认 9500。';
  var PF_QUEUE_TIP = '网关最多暂存的访问记录条数（1024–32768），满则丢弃新记录。';
  var PF_REQ_TIP = '单条请求最多记录的字节数（0–16384），0 表示不记录。';
  var PF_RES_TIP = '单条返回最多记录的字节数（0–32768），0 表示不记录。';
  var PF_PROMPT_TIP = '引擎按提示词把请求分析成应用模型；未选时模块名取 URL。';

  function pfHostOf(u) { try { return new URL(u).hostname; } catch (e) { return ''; } }
  function pfInt(v) { v = String(v).trim(); return /^\d+$/.test(v) ? parseInt(v, 10) : NaN; }
  function pfUrlOk(u) {
    try {
      var a = new URL(u);
      return (a.protocol === 'https:' || a.protocol === 'http:') && !!a.hostname
        && a.pathname === '/' && !a.search && !a.hash && !a.username && !a.password;
    } catch (e) { return false; }
  }
  function pfHostOk(h) { return /^(\[[0-9a-fA-F:]+\]|[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?)$/.test(h); }

  function settingDrawer() {
    /* 初始引导页进来的设置流程：当前数据中心还没有任何学习批次 → 保存后自动进入第二步「新建应用学习」 */
    var initFlow = !dcAppList().some(function (a) { return (a.batches || []).length > 0; });
    var promptOpts = (window.PROMPTS || []).filter(function (p) { return p.type === '应用画像'; })
      .map(function (p) { return p.name + (p.builtin ? '（内置）' : ''); });
    if (!promptOpts.length) promptOpts = ['应用画像（内置）'];
    var st = PF_SETTING;
    /* 抽屉内的当前编辑态（onMount 改它，onOk 读它） */
    var cur = { enabled: !!st.enabled, same: !!st.collectSame, ownHost: st.collectHost || '' };
    var api = { validate: function () { return true; } };

    /* 数字输入框（竹云规范 4.4.2：框内左右 +/- 步进按钮，可点可录；单位放框外右侧） */
    function numField(id, value, min, max, unit) {
      return '<span class="pf-set-num"><span class="pf-num">'
        + '<button type="button" tabindex="-1" data-step="-1" data-for="' + id + '">−</button>'
        + '<input id="' + id + '" type="number" min="' + min + '" max="' + max + '" value="' + esc(value) + '">'
        + '<button type="button" tabindex="-1" data-step="1" data-for="' + id + '">+</button></span>'
        + '<em class="pf-set-unit">' + unit + '</em></span>';
    }
    function err(id) { return '<div class="pf-set-err" id="' + id + '" style="display:none"></div>'; }
    /* 单选按钮（竹云规范 4.4.3：设置场景表单中互斥选项用单选） */
    function radio(m, label, on) {
      return '<span class="el-radio' + (on ? ' is-checked' : '') + '" data-m="' + m + '">'
        + '<span class="el-radio__box' + (on ? ' is-checked' : '') + '"></span>'
        + '<span class="el-radio__label">' + label + '</span></span>';
    }
    /* 无标签行：动作按钮 / 实时回显，跟输入控件同列对齐，不占一层标签 */
    function bare(ctrl) {
      return '<div class="el-form-item"><label class="el-form-item__label"></label>'
        + '<div class="el-form-item__content">' + ctrl + '</div></div>';
    }
    function sec(name, tip) {
      return '<div class="pf-set-sec">' + name + (tip ? UI.tipHtml(tip) : '') + '</div>';
    }
    var initHost = st.collectSame ? pfHostOf(st.engineUrl) : (st.collectHost || '');

    var body = '<div class="pf-set">'
      /* 块一：数据分析引擎（管控台侧 + 网关侧地址 + 采集量） */
      + '<section class="pf-set-group">'
        + sec('数据分析引擎', PF_ENGINE_TIP)
        + UI.formRow('启用数据分析引擎',
          '<span class="pf-set-sw"><span class="el-switch' + (st.enabled ? ' is-on' : '') + '" id="pfEnabled" role="switch" aria-checked="' + (st.enabled ? 'true' : 'false') + '"></span></span>',
          { tip: PF_SW_TIP })
        + UI.formRow('管控引擎地址', UI.input('请输入地址，如 https://10.20.9.28:8443', st.engineUrl, 'id="pfEngineUrl" autocomplete="off"') + err('pfErrUrl'), { required: true, tip: PF_URL_TIP })
        + UI.formRow('身份 ID', UI.input('请输入引擎分配的接入身份 ID', st.engineId, 'id="pfEngineId" autocomplete="off"') + err('pfErrId'), { required: true })
        + UI.formRow('身份密钥', '<span class="el-input"><span class="el-input__wrapper">'
          + '<input class="el-input__inner" type="password" id="pfEngineKey" placeholder="请输入身份密钥" autocomplete="new-password" value="' + esc(st.engineKey || '') + '">'
          + '<span class="el-input__suffix pf-key-eye" id="pfKeyEye" title="显示或隐藏身份密钥">' + uiIcon('password_unseen', 14) + '</span></span></span>'
          + err('pfErrKey'))
        + bare('<div class="pf-dayset"><button class="el-button" id="pfTestConn" type="button">测试连接</button>'
          + '<span id="pfConn" class="pf-conn"></span></div>')
        /* 网关侧：地址与端口、采集量随总开关置灰禁用 */
        + '<div class="pf-set-sub' + (st.enabled ? '' : ' pf-set-off') + '" id="pfGwBody">'
          + UI.formRow('网关上报地址',
            '<div class="pf-set-radio" id="pfAddrMode">'
              + radio('same', '同管控引擎地址', st.collectSame)
              + radio('own', '另行填写', !st.collectSame)
            + '</div>'
            + '<span class="el-input' + (st.collectSame ? ' is-readonly' : '') + '"><span class="el-input__wrapper">'
            + '<input class="el-input__inner" id="pfCollectHost" placeholder="请输入网关能访问到的 IP 或域名" autocomplete="off" value="' + esc(initHost) + '"' + (st.collectSame ? ' readonly' : '') + '></span></span>'
            + err('pfErrAddr'), { required: true, tip: PF_ADDR_TIP })
          + UI.formRow('UDP 端口',
            '<span class="pf-set-pw">' + UI.input('9500', st.collectPort, 'id="pfCollectPort" inputmode="numeric" autocomplete="off"') + '</span>'
            + err('pfErrPort'), { required: true, tip: PF_PORT_TIP })
          + UI.formRow('缓存条数', numField('pfQueue', st.queueSize, 1024, 32768, '条') + err('pfErrQueue'), { tip: PF_QUEUE_TIP })
          + UI.formRow('请求内容', numField('pfReq', st.reqBytes, 0, 16384, '字节') + err('pfErrReq'), { tip: PF_REQ_TIP })
          + UI.formRow('返回内容', numField('pfRes', st.resBytes, 0, 32768, '字节') + err('pfErrRes'), { tip: PF_RES_TIP })
          + bare('<div class="pf-set-est" id="pfEst"></div>')
        + '</div>'
      + '</section>'
      /* 块二：语义分析（独立数据块） */
      + '<section class="pf-set-group">'
        + sec('语义分析', PF_PROMPT_TIP)
        + UI.formRow('当前提示词', '<span class="pf-set-prompt"><span class="el-select" data-opts=\'' + JSON.stringify(promptOpts)
          + '\' data-value="' + esc(st.prompt) + '" id="pfPromptSel">'
          + '<span class="el-select__wrapper"><span class="el-select__placeholder has-value">' + esc(st.prompt) + '</span>'
          + '<span class="el-select__suffix">' + uiIcon('drop_down', 12) + '</span></span></span>'
          + '<a class="lk pf-set-go" data-go="/system/ai/prompt">去配置</a></span>')
      + '</section>'
      + '</div>';

    UI.drawer({
      title: '应用画像设置', width: 476, bodyClass: 'pf-set-body',
      body: body,
      footer: '<button class="el-button" data-act="cancel">取消</button><button class="el-button el-button--primary" data-act="ok">' + (initFlow ? '保存并新建学习' : '保存') + '</button>',
      onOk: function (box, close) {
        var q = function (id) { return box.querySelector('#' + id); };
        if (!api.validate()) {
          var fe = null;
          ['pfErrUrl', 'pfErrId', 'pfErrKey', 'pfErrAddr', 'pfErrPort', 'pfErrQueue', 'pfErrReq', 'pfErrRes'].some(function (id) {
            var n = q(id); if (n && n.textContent) { fe = n; return true; } return false;
          });
          if (fe && fe.scrollIntoView) fe.scrollIntoView({ block: 'center' });
          return false;
        }
        var url = q('pfEngineUrl').value.trim();
        var eid = q('pfEngineId').value.trim();
        var key = q('pfEngineKey').value;
        var port = pfInt(q('pfCollectPort').value);
        var host = cur.same ? pfHostOf(url) : cur.ownHost.trim();
        var queueSize = pfInt(q('pfQueue').value), reqBytes = pfInt(q('pfReq').value), resBytes = pfInt(q('pfRes').value);
        var psel = q('pfPromptSel');
        var prompt = psel.dataset.value || st.prompt;
        var addrText = (cur.same ? '同管控引擎地址 ' : '独立 ') + host + ':' + port + '/UDP';

        var changed = [];
        if (cur.enabled !== !!st.enabled) changed.push('启用数据分析引擎 → ' + (cur.enabled ? '启用' : '关闭'));
        if (url !== st.engineUrl) changed.push('管控引擎地址 → ' + url);
        if (eid !== st.engineId) changed.push('身份 ID → ' + eid);
        if (key) changed.push('身份密钥已更新');
        if (cur.same !== !!st.collectSame || host !== (st.collectSame ? pfHostOf(st.engineUrl) : st.collectHost) || port !== st.collectPort) {
          changed.push('网关上报地址 → ' + addrText);
        }
        if (queueSize !== st.queueSize || reqBytes !== st.reqBytes || resBytes !== st.resBytes) {
          changed.push('采集量 → ' + queueSize + ' 条 / ' + reqBytes + ' / ' + resBytes + ' 字节');
        }
        if (prompt !== st.prompt) changed.push('当前提示词 → ' + prompt);

        function doSave() {
          st.enabled = cur.enabled; st.engineUrl = url; st.engineId = eid;
          if (key) st.engineKey = key;
          st.collectSame = cur.same; st.collectHost = cur.ownHost; st.collectPort = port;
          st.queueSize = queueSize; st.reqBytes = reqBytes; st.resBytes = resBytes;
          st.prompt = prompt;
          audit('更新「数据分析引擎与语义分析」配置',
            '启用：' + (cur.enabled ? '是' : '否') + '；管控引擎地址：' + url + '；身份 ID：' + eid
            + '；网关上报地址：' + addrText + '；采集量：' + queueSize + ' 条 / ' + reqBytes + ' / ' + resBytes + ' 字节'
            + (changed.length ? '；变动：' + changed.join('、') : '；未变更任何项'), '—');
          UI.toast('配置已保存，将异步下发', 'success');
          render(document.getElementById('pageHost'));
          /* 初始引导：设置保存完自动接第二步「新建应用学习」，用户不用再点一次按钮 */
          if (initFlow && st.enabled) {
            setTimeout(function () { if (!document.querySelector('.sag-drawer')) learnDrawer(null); }, 30);
          }
        }

        if (st.enabled && !cur.enabled) {
          UI.confirm({
            title: '关闭数据分析引擎', tone: 'warn', width: 460, okText: '确认关闭',
            text: '关闭后所有应用将停止采集，学习无法开启，学习及发布访问统计不再更新。<br>已发布画像与业务转发不受影响，历史记录保留。',
            onOk: function () { doSave(); close(); }
          });
          return false;
        }
        doSave();
        return true;
      },
      onMount: function (box) {
        var q = function (id) { return box.querySelector('#' + id); };
        var savedUrl = st.engineUrl, savedId = st.engineId, savedKey = st.engineKey || '';
        var urlInput = q('pfEngineUrl'), idInput = q('pfEngineId'), keyInput = q('pfEngineKey');
        var hostInput = q('pfCollectHost'), portInput = q('pfCollectPort');
        var queueInput = q('pfQueue'), reqInput = q('pfReq'), resInput = q('pfRes');
        var E = { url: q('pfErrUrl'), id: q('pfErrId'), key: q('pfErrKey'), addr: q('pfErrAddr'), port: q('pfErrPort'),
          queue: q('pfErrQueue'), req: q('pfErrReq'), res: q('pfErrRes') };
        /* 错误态同时给控件描红边（规范 4.4.1 输入框「反馈」状态：红边 + 框下红字） */
        var CTRL = { url: [urlInput], id: [idInput], key: [keyInput], addr: [hostInput], port: [portInput],
          queue: [queueInput], req: [reqInput], res: [resInput] };

        function setErr(k, msg) {
          E[k].textContent = msg || '';
          E[k].style.display = msg ? 'block' : 'none';
          (CTRL[k] || []).forEach(function (inp) {
            var w = inp.closest('.el-input') || inp.closest('.pf-num');
            if (w) w.classList.toggle('is-error', !!msg);
          });
        }
        function keyNeeded() { return urlInput.value.trim() !== savedUrl || idInput.value.trim() !== savedId; }
        /* 地址或身份 ID 变更后必须重填密钥（回显的旧密钥不算重填） */
        function keyReentered() { return !!keyInput.value && keyInput.value !== savedKey; }

        function validate() {
          var ok = true, u = urlInput.value.trim();
          if (!u) { setErr('url', '请填写管控引擎地址'); ok = false; }
          else if (!pfUrlOk(u)) { setErr('url', '请填写 HTTP 或 HTTPS 根地址，如 https://10.20.9.28:8443'); ok = false; }
          else setErr('url', '');
          if (!idInput.value.trim()) { setErr('id', '请填写身份 ID'); ok = false; } else setErr('id', '');
          if (!keyInput.value) { setErr('key', '请填写身份密钥'); ok = false; }
          else if (keyNeeded() && !keyReentered()) { setErr('key', '管控引擎地址或身份 ID 已变更，请重新输入身份密钥'); ok = false; }
          else setErr('key', '');
          if (cur.enabled) {
            var h = cur.same ? pfHostOf(u) : cur.ownHost.trim();
            var pv = pfInt(portInput.value);
            if (cur.same && !pfUrlOk(u)) { setErr('addr', ''); }   /* 管控引擎地址本身就不合法时，地址报错不重复提示 */
            else if (!h || !pfHostOk(h)) { setErr('addr', '请填写网关能访问到的单个 IP 或域名'); ok = false; }
            else setErr('addr', '');
            if (!(pv >= 1 && pv <= 65535)) { setErr('port', '端口为 1–65535 的整数'); ok = false; } else setErr('port', '');
            var qv = pfInt(queueInput.value), rv = pfInt(reqInput.value), sv = pfInt(resInput.value);
            if (!(qv >= 1024 && qv <= 32768)) { setErr('queue', '缓存条数为 1024–32768 的整数'); ok = false; } else setErr('queue', '');
            if (!(rv >= 0 && rv <= 16384)) { setErr('req', '请求内容为 0–16384 的整数，0 表示不记录'); ok = false; } else setErr('req', '');
            if (!(sv >= 0 && sv <= 32768)) { setErr('res', '返回内容为 0–32768 的整数，0 表示不记录'); ok = false; } else setErr('res', '');
          } else {
            setErr('addr', ''); setErr('port', ''); setErr('queue', ''); setErr('req', ''); setErr('res', '');
          }
          return ok;
        }
        api.validate = validate;

        function refresh() {
          var sw = q('pfEnabled');
          sw.classList.toggle('is-on', cur.enabled);
          sw.setAttribute('aria-checked', cur.enabled ? 'true' : 'false');
          q('pfGwBody').classList.toggle('pf-set-off', !cur.enabled);

          if (cur.same) hostInput.value = pfHostOf(urlInput.value.trim());
          hostInput.readOnly = cur.same;
          hostInput.disabled = !cur.enabled;
          portInput.disabled = !cur.enabled;
          queueInput.disabled = reqInput.disabled = resInput.disabled = !cur.enabled;
          [hostInput, portInput].forEach(function (inp) {
            var w = inp.closest('.el-input');
            if (!w) return;
            w.classList.toggle('is-disabled', inp.disabled);
            w.classList.toggle('is-readonly', inp.readOnly && !inp.disabled);
          });
          [queueInput, reqInput, resInput].forEach(function (inp) {
            var w = inp.closest('.pf-num');
            if (w) w.classList.toggle('is-disabled', inp.disabled);
          });
          box.querySelectorAll('#pfAddrMode .el-radio').forEach(function (r) {
            var on = (r.getAttribute('data-m') === 'own') === !cur.same;
            r.classList.toggle('is-checked', on);
            r.querySelector('.el-radio__box').classList.toggle('is-checked', on);
          });
          keyInput.closest('.el-form-item').classList.toggle('is-required', keyNeeded());

          var qv = pfInt(queueInput.value), rv = pfInt(reqInput.value), sv = pfInt(resInput.value);
          var okNums = qv >= 1024 && qv <= 32768 && rv >= 0 && rv <= 16384 && sv >= 0 && sv <= 32768;
          q('pfEst').textContent = okNums
            ? '队列满时最多暂存约 ' + (qv * (rv + sv) / 1048576).toFixed(1) + ' MiB' : '';
        }

        q('pfEnabled').onclick = function () { cur.enabled = !cur.enabled; refresh(); };
        box.querySelectorAll('#pfAddrMode .el-radio').forEach(function (r) {
          r.onclick = function () {
            if (!cur.enabled) return;
            var nextSame = r.getAttribute('data-m') === 'same';
            if (nextSame === cur.same) return;
            if (cur.same && !nextSame) hostInput.value = cur.ownHost;   /* 切到另行填写：恢复上次独立值 */
            cur.same = nextSame;
            refresh();
          };
        });
        hostInput.oninput = function () { if (!cur.same) cur.ownHost = hostInput.value; };
        [urlInput, idInput, keyInput, portInput, queueInput, reqInput, resInput].forEach(function (inp) {
          inp.addEventListener('input', function () { refresh(); });
          inp.addEventListener('blur', function () { validate(); });
        });
        /* 数字步进：到边界停住，值变了走同一套 refresh/校验 */
        box.querySelectorAll('.pf-set-num [data-step]').forEach(function (b) {
          b.onclick = function () {
            var inp = q(b.getAttribute('data-for'));
            if (!inp || inp.disabled) return;
            var min = Number(inp.getAttribute('min')), max = Number(inp.getAttribute('max'));
            var v = pfInt(inp.value);
            if (isNaN(v)) v = min;
            v += Number(b.getAttribute('data-step'));
            if (v < min) v = min;
            if (v > max) v = max;
            inp.value = v;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          };
        });
        q('pfTestConn').onclick = function () {
          var el = q('pfConn');
          var ok = pfUrlOk(urlInput.value.trim()) && !!idInput.value.trim()
            && !!keyInput.value && !(keyNeeded() && !keyReentered());
          if (!ok) { validate(); el.className = 'pf-conn'; el.textContent = ''; return; }
          el.className = 'pf-conn';
          el.textContent = '连接中…';
          setTimeout(function () { el.className = 'pf-conn ok'; el.textContent = '管控台连接正常'; }, 700);
        };
        /* 身份密钥：默认密文展示，点眼睛切换明文/密文 */
        var keyEye = q('pfKeyEye');
        if (keyEye) keyEye.onclick = function () {
          keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
          var on = keyInput.type === 'text';
          keyEye.classList.toggle('is-on', on);
          keyEye.innerHTML = uiIcon(on ? 'password_visible' : 'password_unseen', 14);
        };
        box.querySelectorAll('[data-go]').forEach(function (a) {
          a.onclick = function () {
            var r = a.getAttribute('data-go');
            document.querySelectorAll('.el-overlay, .sag-drawer').forEach(function (n) { n.remove(); });
            goRoute(r);
          };
        });
        refresh();
      }
    });
  }

  /* ============================ 版本对比 ============================
     口径承自旧原型 lists_profile.js 的 pfCmp*：
       · 入口在页签行最右，只有「待发布 / 已取消」出，且有历史画像才出
       · 进入后接管整个内容区：基线选择 + 四态摘要 + 差异清单 + 底部操作条
       · 基线可任意切换（除学习中 / 分析中）
       · 「采纳基线」只改草稿，点「保存修改」才写进当前画像；改动要再点「发布」才生效
       · 只比 名称 / 主 API / API 列表 / 敏感度，不比调用量 */
  function cmpBaseList(app, cb) {
    return (app.batches || []).filter(function (b) {
      return b.id !== cb.id && b.st !== 'lr' && b.st !== 'an';
    });
  }
  function cmpBase(app, cb) {
    var list = cmpBaseList(app, cb), hit = null;
    list.forEach(function (b) { if (b.id === S.cmp.base) hit = b; });
    if (!hit) list.forEach(function (b) { if (!hit && b.st === 'pb') hit = b; });
    return hit || list[0] || null;
  }
  function cmpLab(app, cb, bb) { return { b: verOf(app, bb), c: verOf(app, cb) }; }
  function cmpApiSet(m) {
    var s = {};
    ((m && m.apis) || []).forEach(function (u) { s[u] = 1; });
    return s;
  }
  /* 配对的三种依据，按可信度从高到低用，配过的不再参与下一轮 */
  function cmpRows(cb, bb) {
    var cm = modsOf(appById(S.app), cb), bm = modsOf(appById(S.app), bb);
    var usedB = {}, usedC = {}, rows = [];
    function pair(bi, ci, how) {
      usedB[bi] = 1; usedC[ci] = 1;
      var b = bm[bi], c = cm[ci], ch = [];
      if (b.n !== c.n) ch.push({ k: '名称', from: b.n, to: c.n });
      if ((b.main || '') !== (c.main || '')) ch.push({ k: '主 API', from: b.main, to: c.main });
      var bs = cmpApiSet(b), cs = cmpApiSet(c), addOnly = [], delOnly = [];
      Object.keys(cs).forEach(function (u) { if (!bs[u]) addOnly.push(u); });
      Object.keys(bs).forEach(function (u) { if (!cs[u]) delOnly.push(u); });
      if (addOnly.length || delOnly.length) ch.push({ k: 'API 列表', add: addOnly, del: delOnly });
      if ((b.sens || '') !== (c.sens || '')) ch.push({ k: '敏感度', from: b.sens || '未设置', to: c.sens || '未设置' });
      rows.push({ key: b.n, type: ch.length ? 'chg' : 'same', how: how, ch: ch, add: addOnly, del: delOnly, base: b, now: c, bi: bi, ci: ci });
    }
    cm.forEach(function (m, ci) {
      if (usedC[ci]) return;
      for (var bi = 0; bi < bm.length; bi++) { if (usedB[bi]) continue; if (bm[bi].n === m.n) { pair(bi, ci, 'same'); return; } }
    });
    cm.forEach(function (m, ci) {
      if (usedC[ci]) return;
      for (var bi = 0; bi < bm.length; bi++) {
        if (usedB[bi]) continue;
        if (m.main && bm[bi].main && bm[bi].main === m.main) { pair(bi, ci, 'rename'); return; }
      }
    });
    cm.forEach(function (m, ci) {
      if (usedC[ci]) return;
      var cs = cmpApiSet(m), best = -1, bestN = 0;
      for (var bi = 0; bi < bm.length; bi++) {
        if (usedB[bi]) continue;
        var bs = cmpApiSet(bm[bi]), hit = 0;
        Object.keys(bs).forEach(function (u) { if (cs[u]) hit++; });
        var denom = Math.max(Object.keys(bs).length, Object.keys(cs).length) || 1;
        if (hit / denom > 0.5 && hit > bestN) { bestN = hit; best = bi; }
      }
      if (best >= 0) pair(best, ci, 'overlap');
    });
    cm.forEach(function (m, ci) {
      if (!usedC[ci]) rows.push({ key: 'new:' + m.n, type: 'add', how: '', ch: [], add: [], del: [], base: null, now: m, bi: -1, ci: ci });
    });
    bm.forEach(function (m, bi) {
      if (!usedB[bi]) rows.push({ key: m.n, type: 'del', how: '', ch: [], add: [], del: [], base: m, now: null, bi: bi, ci: -1 });
    });
    return rows;
  }
  function cmpRowByKey(key) {
    var app = appById(S.app), cb = batchOf(app), bb = cmpBase(app, cb);
    if (!cb || !bb) return null;
    var hit = null;
    cmpRows(cb, bb).forEach(function (x) { if (x.key === key) hit = x; });
    return hit;
  }
  function cmpSaved(r) { return !!(r && r.now && r.now.__cal === 'base'); }
  function cmpRowOn(r) {
    if (!r) return false;
    if (Object.prototype.hasOwnProperty.call(S.cmp.draft, r.key)) return !!S.cmp.draft[r.key];
    return cmpSaved(r);
  }
  /* 能采纳的只有「有差异的修改行」和「基线独有的消失行」；一致行和新增行不可操作 */
  function cmpSwitchable(r) {
    if (!r) return false;
    if (r.type === 'add' || r.type === 'same') return false;
    return true;
  }
  function cmpDraftN() {
    return Object.keys(S.cmp.draft || {}).filter(function (k) {
      var r = cmpRowByKey(k);
      return r ? (!!S.cmp.draft[k] !== cmpSaved(r)) : false;
    }).length;
  }
  /* 真正写进画像：供保存 / 批量采纳调用 */
  function applyAdopt(key, cb, bb) {
    var app = appById(S.app);
    var r = null;
    cmpRows(cb, bb).forEach(function (x) { if (x.key === key) r = x; });
    if (!r || !r.base) return false;
    var cm = modsOf(app, cb);
    var bak = JSON.parse(JSON.stringify(r.base));
    if (r.now) {
      var i = cm.indexOf(r.now);
      if (i < 0) return false;
      r.now.__bak = JSON.parse(JSON.stringify(r.now));
      r.now.__cal = 'base';
      cm[i] = Object.assign(r.now, {
        n: bak.n, main: bak.main, apis: bak.apis, api: bak.api,
        cnt: bak.cnt, usr: bak.usr, sens: bak.sens, __cal: 'base', __bak: r.now.__bak
      });
      audit('沿用旧版模块', '应用：' + app.name + '（' + app.id + '）；用批次「' + bb.id + '」的「' + bak.n + '」覆盖当前画像同名模块', app.name);
    } else {
      bak.__cal = 'base';
      cm.push(bak);
      audit('补回旧版模块', '应用：' + app.name + '（' + app.id + '）；把批次「' + bb.id + '」独有模块「' + bak.n + '」补进当前画像', app.name);
    }
    return true;
  }
  function applyUndo(key, cb) {
    var cm = modsOf(appById(S.app), cb), hit = null;
    cm.forEach(function (x) { if (x.__cal === 'base' && x.n === key) hit = x; });
    if (!hit) cm.forEach(function (x) { if (x.__cal === 'base' && x.__bak && x.__bak.n === key) hit = x; });
    if (!hit) return false;
    var name = hit.n;
    if (hit.__bak) { Object.assign(hit, hit.__bak); delete hit.__cal; delete hit.__bak; }
    else { var i = cm.indexOf(hit); if (i >= 0) cm.splice(i, 1); }
    audit('撤销沿用旧版', '应用：' + appById(S.app).name + '（' + S.app + '）；「' + name + '」恢复为本次学习原始识别结果', appById(S.app).name);
    return true;
  }
  function cmpSave(box, close) {
    var app = appById(S.app), cb = batchOf(app), bb = cmpBase(app, cb);
    if (!cb || !bb) return;
    var keys = Object.keys(S.cmp.draft || {}), n = 0;
    keys.forEach(function (k) {
      if (S.cmp.draft[k]) { if (applyAdopt(k, cb, bb)) n++; }
      else if (applyUndo(k, cb)) n++;
    });
    S.cmp.draft = {}; S.cmp.chk = {};
    if (!n) { UI.toast('没有需要保存的改动', 'info'); render(document.getElementById('pageHost')); return; }
    UI.toast('已保存 ' + n + ' 项改动，仍需点「发布」才对 TA 生效', 'success');
    render(document.getElementById('pageHost'));
  }
  /* 进入 / 退出对比模式 */
  function cmpOpen() {
    var app = appById(S.app), cb = batchOf(app);
    var list = cmpBaseList(app, cb);
    if (!list.length) {
      UI.toast('没有可对比的历史画像：先发布一版，或结束一次学习', 'info');
      return;
    }
    var hit = list.filter(function (b) { return b.st === 'pb'; })[0] || list[0];
    S.cmp.on = true; S.cmp.base = hit.id; S.cmp.sel = ''; S.cmp.only = '';
    S.cmp.draft = {}; S.cmp.chk = {};
    render(document.getElementById('pageHost'));
  }
  function cmpClose() {
    var n = cmpDraftN();
    if (n) {
      UI.confirm({
        title: '放弃未保存的改动？',
        text: '有 ' + n + ' 项「采纳」改动还没保存，离开对比视图后会丢失。',
        okText: '放弃并离开', tone: 'warn',
        onOk: function () {
          S.cmp.draft = {}; S.cmp.chk = {}; S.cmp.on = false; S.cmp.sel = ''; S.cmp.only = '';
          render(document.getElementById('pageHost'));
        }
      });
      return;
    }
    S.cmp.on = false; S.cmp.sel = ''; S.cmp.only = '';
    render(document.getElementById('pageHost'));
  }
  function cmpToggleKey(key) {
    var r = cmpRowByKey(key);
    if (!r || !cmpSwitchable(r)) return;
    var want = !cmpRowOn(r), saved = cmpSaved(r);
    if (want === saved) delete S.cmp.draft[key];
    else S.cmp.draft[key] = want ? 1 : 0;
    render(document.getElementById('pageHost'));
  }
  function cmpCheckAll() {
    var app = appById(S.app), cb = batchOf(app), bb = cmpBase(app, cb);
    var sw = cmpRows(cb, bb).filter(cmpSwitchable);
    var all = sw.length && sw.every(function (r) { return S.cmp.chk[r.key]; });
    S.cmp.chk = {};
    if (!all) sw.forEach(function (r) { S.cmp.chk[r.key] = 1; });
    render(document.getElementById('pageHost'));
  }
  /* 批量采纳 / 批量撤销：只改草稿，不落数据 */
  function cmpBatchApply(on) {
    Object.keys(S.cmp.chk).forEach(function (k) {
      var r = cmpRowByKey(k);
      if (!r || !cmpSwitchable(r)) return;
      var saved = cmpSaved(r);
      if (on === saved) delete S.cmp.draft[k];
      else S.cmp.draft[k] = on ? 1 : 0;
    });
    render(document.getElementById('pageHost'));
  }
  /* 全部采纳：不可逆，二次确认后直接写入画像（等同点一次保存） */
  function cmpAllIn() {
    var app = appById(S.app), cb = batchOf(app), bb = cmpBase(app, cb);
    var L = cmpLab(app, cb, bb);
    var sw = cmpRows(cb, bb).filter(cmpSwitchable);
    var n = sw.filter(function (r) { return !cmpSaved(r); }).length;
    if (!n) { UI.toast('当前没有可采纳的差异', 'info'); return; }
    UI.confirm({
      title: '全部采纳 ' + L.b + '？',
      text: '会把 ' + L.c + ' 里 ' + n + ' 处差异改成 ' + L.b + '，操作不可逆。',
      okText: '全部采纳', tone: 'warn',
      onOk: function () {
        var ok = 0;
        sw.forEach(function (r) { if (!cmpSaved(r) && applyAdopt(r.key, cb, bb)) ok++; });
        S.cmp.draft = {}; S.cmp.chk = {};
        UI.toast('已采纳 ' + ok + ' 项并保存，点「发布」才对 TA 生效', 'success');
        render(document.getElementById('pageHost'));
      }
    });
  }
  function cmpDiscard() {
    var n = cmpDraftN();
    if (!n) return;
    S.cmp.draft = {}; S.cmp.chk = {};
    UI.toast('已放弃 ' + n + ' 项未保存的改动', 'info');
    render(document.getElementById('pageHost'));
  }

  /* 长 API 路径中间省略、保住尾巴：两个接口常常只有最后一段不同 */
  function shortPath(u) {
    u = String(u || '');
    if (u.length <= 34) return u;
    return u.slice(0, 12) + '\u2026' + u.slice(-18);
  }
  function sensTag(s) {
    if (!s) return '<span class="nil">未设置</span>';
    return '<span class="pm-sens s-' + (s === '高敏' ? 'high' : s === '中敏' ? 'mid' : 'low') + '">' + esc(s) + '</span>';
  }

  /* 变更内容：只写变化项，全表统一「当前在上 / 基线在下」，与模块名称列同一顺序 */
  function cmpChgCell(r, L) {
    var b = r.base || {}, c = r.now || {};
    if (r.type === 'add') return '<div class="cl"><i class="k">来源</i><span class="dg">' + L.c + ' 新识别，' + L.b + ' 无此模块</span></div>';
    if (r.type === 'del') return '<div class="cl"><i class="k">来源</i><span class="dg">' + L.c + ' 未识别到，' + L.b + ' 原有</span></div>';
    if (r.type === 'same') return '<div class="cl"><i class="k"></i><span class="nil">—</span></div>';

    function two(k, t2, t1, mono, m2, m1) {
      return '<div class="cl"><i class="k">' + k + '</i><div class="cvs col">'
        + '<span class="vv' + (mono ? ' mono' : '') + '"' + (m2 ? ' title="' + esc(L.c + ' ' + m2) + '"' : '') + '>'
        + '<i class="vbadge">' + L.c + '</i><span class="tx">' + esc(t2) + '</span></span>'
        + '<span class="vv old' + (mono ? ' mono' : '') + '"' + (m1 ? ' title="' + esc(L.b + ' ' + m1) + '"' : '') + '>'
        + '<i class="vbadge old">' + L.b + '</i><span class="tx">' + esc(t1) + '</span></span>'
        + '</div></div>';
    }

    var out = [];
    if (b.n !== c.n) out.push(two('模块名称', c.n, b.n));
    if ((b.main || '') !== (c.main || '')) out.push(two('主 API', shortPath(c.main), shortPath(b.main), 1, c.main, b.main));

    var bs = cmpApiSet(b), cs = cmpApiSet(c), add = [], del = [];
    Object.keys(cs).forEach(function (u) { if (!bs[u]) add.push(u); });
    Object.keys(bs).forEach(function (u) { if (!cs[u]) del.push(u); });
    if (add.length || del.length) {
      var nb = (c.apis || []).length || c.api || 0, ob = (b.apis || []).length || b.api || 0;
      out.push('<div class="cl"><i class="k">API 数</i><span class="dg">' + L.c + ' <b>' + nb + '</b> 个'
        + '<i class="dv2">·</i>' + L.b + ' ' + ob + ' 个</span></div>');
      add.slice(0, 2).forEach(function (u) {
        out.push('<div class="cl"><i class="k">新增 API</i><span class="dg apx" title="' + esc(u) + '">+ ' + esc(shortPath(u)) + '</span></div>');
      });
      del.slice(0, 2).forEach(function (u) {
        out.push('<div class="cl"><i class="k">移除 API</i><span class="dg old apx" title="' + esc(u) + '">\u2212 ' + esc(shortPath(u)) + '</span></div>');
      });
      var rest = Math.max(0, add.length - 2) + Math.max(0, del.length - 2);
      if (rest) out.push('<div class="cl"><i class="k"></i><span class="nil">还有 ' + rest + ' 个接口变化</span></div>');
    }

    if ((b.sens || '') !== (c.sens || '')) {
      out.push('<div class="cl"><i class="k">敏感度</i><div class="cvs col">'
        + '<span class="vv"><i class="vbadge">' + L.c + '</i>' + sensTag(c.sens) + '</span>'
        + '<span class="vv old"><i class="vbadge old">' + L.b + '</i>' + sensTag(b.sens) + '</span>'
        + '</div></div>');
    }
    return out.join('') || '<div class="cl"><i class="k"></i><span class="nil">—</span></div>';
  }

  /* 「采纳基线」按钮：点一下换成基线内容（进草稿），再点一次撤销；文案跟版本走 */
  function cmpOpsCell(r, L) {
    if (!cmpSwitchable(r)) {
      return '<span class="nil" title="' + esc(L.c + ' 本次新增的模块，没有可采纳的 ' + L.b + ' 内容') + '">—</span>';
    }
    var k = encodeURIComponent(r.key), on = cmpRowOn(r), saved = cmpSaved(r);
    var tip = on
      ? '点击取消：这一项改回 ' + L.c + ' 本次识别的结果（点【保存修改】后才写入画像）'
      : '点击采纳：这一项用 ' + L.b + ' 的名称 / 主 API / API 列表 / 敏感度（点【保存修改】后才写入画像）';
    return '<button class="pf-adopt' + (on ? ' on' : '') + (saved ? ' done' : '') + '" title="' + esc(tip) + '"'
      + ' data-cmp-toggle="' + k + '">'
      + (on ? '<i class="ck">\u2713</i>' : '') + (on ? '取消采纳' : '采纳 ' + L.b) + '</button>';
  }

  /* 模块列：当前版在上、基线版在下；同名只写一行（写两遍一样的东西是噪音） */
  function cmpNameCell(r, L) {
    var b = r.base, c = r.now;
    function line(v, txt, mute) {
      return '<div class="nmline' + (mute ? ' mute' : '') + '"><i class="vbadge' + (v === L.b ? ' old' : '') + '">' + v + '</i>'
        + '<span title="' + esc(txt) + '">' + esc(txt) + '</span></div>';
    }
    if (r.type === 'add') return line(L.c, c.n, 0) + line(L.b, '无此模块', 1);
    if (r.type === 'del') return line(L.c, '已无此模块', 1) + line(L.b, b.n, 0);
    if (b.n === c.n) {
      return '<div class="nmline"><span title="' + esc(L.c + ' 与 ' + L.b + ' 同名：' + c.n) + '">' + esc(c.n) + '</span></div>';
    }
    return line(L.c, c.n, 0) + line(L.b, b.n, 1);
  }

  /* 选中模块的双栏明细：左当前画像、右对比基线，逐项对齐；API 列表按并集标「共有 / 仅某版」 */
  function cmpDetail(r, bb, cb, L) {
    var b = r.base, c = r.now, app = appById(S.app);
    function cell(v, diff, empty) {
      if (v === null || v === undefined || v === '') return '<span class="nil">' + (empty || '—') + '</span>';
      return '<span class="' + (diff ? 'dft' : '') + '">' + v + '</span>';
    }
    var h = '<div class="pf-cmpd">';
    h += '<div class="rhd"><span><i class="vbadge">' + L.c + '</i>当前画像 <b>' + verOf(app, cb) + '</b></span>'
      + '<span><i class="vbadge old">' + L.b + '</i>对比基线 <b>' + verOf(app, bb) + '</b></span></div>';

    var nDiff = !!(b && c && b.n !== c.n);
    h += '<div class="row"><label>模块名称</label>'
      + '<div class="c1">' + (c ? cell(esc(c.n), nDiff) : '<span class="nil">' + L.c + ' 无此模块</span>') + '</div>'
      + '<div class="c2">' + (b ? cell(esc(b.n), false) : '<span class="nil">' + L.b + ' 无此模块</span>') + '</div></div>';

    var mDiff = !!(b && c && (b.main || '') !== (c.main || ''));
    h += '<div class="row"><label>主 API</label>'
      + '<div class="c1">' + (c ? cell(esc(c.main || ''), mDiff) : '—') + '</div>'
      + '<div class="c2">' + (b ? cell(esc(b.main || ''), false) : '—') + '</div></div>';

    var sDiff = !!(b && c && (b.sens || '') !== (c.sens || ''));
    h += '<div class="row"><label>敏感度</label>'
      + '<div class="c1">' + (c ? (sDiff ? '<span class="dft">' + sensTag(c.sens) + '</span>' : sensTag(c.sens)) : '—') + '</div>'
      + '<div class="c2">' + (b ? sensTag(b.sens) : '—') + '</div></div>';

    var bset = cmpApiSet(b), cset = cmpApiSet(c), all = [];
    ((b && b.apis) || []).forEach(function (u) { all.push({ u: u, inB: 1, inC: cset[u] ? 1 : 0 }); });
    ((c && c.apis) || []).forEach(function (u) { if (!bset[u]) all.push({ u: u, inB: 0, inC: 1 }); });
    h += '<div class="row apis"><label>API 列表</label><div class="apis-box">';
    if (!all.length) h += '<div class="nil">两边都没有 API 记录</div>';
    all.forEach(function (x) {
      var flag = x.inB && x.inC ? '<span class="tg both">共有</span>'
        : x.inB ? '<span class="tg only-b">仅 ' + L.b + '</span>'
        : '<span class="tg only-c">仅 ' + L.c + '</span>';
      h += '<div class="apirow' + (x.inB && x.inC ? '' : ' diff') + '">' + flag
        + '<span class="u" title="' + esc(x.u) + '">' + esc(x.u) + '</span></div>';
    });
    h += '</div></div>';
    h += '</div>';
    return h;
  }

  /* 按当前草稿算出「保存后」的模块清单（对齐旧原型 pfCmpFinalMods）：
     未保存的采纳也要在预览里体现，否则预览看不出这次到底改成什么样 */
  function cmpFinalMods(cb, bb) {
    var cm = modsOf(appById(S.app), cb);
    var rows = cmpRows(cb, bb), byKey = {};
    rows.forEach(function (r) { byKey[r.key] = r; });
    var out = cm.map(function (m) { return { m: m, src: 'cur' }; });
    Object.keys(S.cmp.draft || {}).forEach(function (k) {
      if (!S.cmp.draft[k]) return;
      var r = byKey[k];
      if (!r || !r.base) return;
      if (r.now) {
        for (var i = 0; i < out.length; i++) {
          if (out[i].m === r.now) { out[i] = { m: r.base, src: 'base' }; break; }
        }
      } else {
        out.push({ m: r.base, src: 'base' });
      }
    });
    /* 草稿里改回当前的（取消沿用），预览要回到本次识别结果 */
    Object.keys(S.cmp.draft || {}).forEach(function (k) {
      if (S.cmp.draft[k]) return;
      var r = byKey[k];
      if (!r || !r.now || !r.now.__bak) return;
      for (var i = 0; i < out.length; i++) {
        if (out[i].m === r.now) { out[i] = { m: r.now.__bak, src: 'cur' }; break; }
      }
    });
    return out;
  }
  /* 预览抽屉：看「采纳后保存出来」的画像长什么样，不关闭对比视图、不改数据 */
  function cmpPrev() {
    var app = appById(S.app), cb = batchOf(app), bb = cmpBase(app, cb);
    if (!cb || !bb) return;
    var L = cmpLab(app, cb, bb), list = cmpFinalMods(cb, bb), dN = cmpDraftN();
    var h = '<div class="pf-cmp-prev"><div class="cap">共 <b>' + list.length + '</b> 个模块'
      + (dN ? ' · 含 <b>' + dN + '</b> 处未保存改动，下表按草稿渲染' : ' · 与当前画像一致') + '</div>'
      + '<table class="el-table is-fixed-layout"><colgroup><col style="width:180px"><col><col style="width:64px">'
      + '<col style="width:80px"><col style="width:104px"></colgroup>'
      + '<thead><tr><th>模块名称</th><th>主 API</th><th>API 数</th><th>敏感度</th><th>来源</th></tr></thead><tbody>';
    list.forEach(function (x) {
      var m = x.m;
      h += '<tr' + (x.src === 'base' ? ' class="from-base"' : '') + '><td>' + esc(m.n) + '</td>'
        + '<td class="mono" style="font-size:12px;word-break:break-all" title="' + esc(m.main || '') + '">' + esc(m.main || '—') + '</td>'
        + '<td>' + ((m.apis || []).length || m.api || 0) + '</td>'
        + '<td>' + sensTag(m.sens) + '</td>'
        + '<td>' + (x.src === 'base'
          ? '<span class="pf-ctag cal">采纳 ' + L.b + '</span>'
          : '<span class="c-gray">' + L.c + ' 识别</span>') + '</td></tr>';
      /* 每个模块下面把 API 列表铺开：只看主 API 判断不了这版到底抓到了哪些接口 */
      var ap = m.apis || [];
      if (ap.length) {
        h += '<tr class="aprow' + (x.src === 'base' ? ' from-base' : '') + '"><td></td><td colspan="4"><div class="aplist">'
          + ap.map(function (u) {
            return '<div class="apil"><span class="u" title="' + esc(u) + '">' + esc(u) + '</span>'
              + (u === m.main ? '<span class="mk">主</span>' : '') + '</div>';
          }).join('')
          + '</div></td></tr>';
      }
    });
    h += '</tbody></table></div>';

    UI.drawer({
      title: '保存后的 ' + L.c + ' 画像',
      width: 760,
      body: h,
      footer: '<button class="el-button" data-act="cancel">关闭</button>'
        + '<button class="el-button el-button--primary" data-act="ok">保存修改' + (dN ? '（' + dN + '）' : '') + '</button>',
      onOk: function () {
        if (!cmpDraftN()) { UI.toast('没有未保存的改动', 'info'); return false; }
        cmpSave();
      }
    });
  }

  function cmpView(app, cb) {
    var bb = cmpBase(app, cb);
    if (!bb) { S.cmp.on = false; return ''; }
    var rows = cmpRows(cb, bb);
    var cnt = { add: 0, chg: 0, del: 0, same: 0 };
    rows.forEach(function (r) { cnt[r.type]++; });
    var shown = S.cmp.only ? rows.filter(function (r) { return r.type === S.cmp.only; }) : rows;
    var L = cmpLab(app, cb, bb);
    var T = { add: '新增', chg: '修改', del: '消失', same: '一致' };
    var list = cmpBaseList(app, cb);

    /* 顶部：返回 + 基线选择（任意版本切换）+ 当前版本 */
    var h = '<div class="pf-cmpbar">'
      + '<span class="back" data-cmp-close>‹ 返回模块清单</span>'
      + '<b class="tt">版本对比</b>'
      + '<span class="vs">对比基线</span>'
      + '<select class="pf-mini-sel is-wide" data-cmp-base>'
      + list.map(function (b) {
        var tag = b.st === 'pb' ? '当前生效' : b.st === 'rp' ? '已取消' : '待发布';
        return '<option value="' + b.id + '"' + (b.id === bb.id ? ' selected' : '') + '>'
          + verOf(app, b) + '（' + tag + ' · ' + num(b.mod) + ' 模块）</option>';
      }).join('')
      + '</select>'
      + '<span class="arw">→</span>'
      + '<span class="cur">' + L.c + '（当前画像 · ' + modsOf(app, cb).length + ' 模块）</span>'
      + '</div>';

    /* 摘要：四态可点筛选 + 口径 */
    h += '<div class="pf-cmp-sum">'
      + ['add', 'chg', 'del', 'same'].map(function (k) {
        return '<span class="ct ' + k + (S.cmp.only === k ? ' on' : '') + '" data-cmp-only="' + k + '">' + T[k] + ' <b>' + cnt[k] + '</b></span>';
      }).join('')
      + '<span class="hint">' + L.b + ' = 对比基线，' + L.c + ' = 当前画像。只比名称 / 主 API / API 列表 / 敏感度，不比调用量；采纳后还要点「发布」才生效。</span></div>';

    /* 差异清单：勾选 + 全选都在表头 */
    var swRows = rows.filter(cmpSwitchable);
    var allChk = swRows.length && swRows.every(function (r) { return S.cmp.chk[r.key]; });
    var cN = Object.keys(S.cmp.chk).length, dN = cmpDraftN();
    var canAll = swRows.length;

    /* 批量采纳一组放右上角（沁：批量按钮别压在底部操作区） */
    h += '<div class="pf-cmptools"><span class="sel">已选 <b>' + cN + '</b> 项</span>'
      + '<button class="el-button el-button--small" data-cmp-batch="1"' + (cN ? '' : ' disabled') + '>批量采纳 ' + L.b + '</button>'
      + '<button class="el-button el-button--small" data-cmp-batch="0"' + (cN ? '' : ' disabled') + '>批量撤销采纳</button>'
      + '<button class="el-button el-button--small" data-cmp-allin' + (canAll ? '' : ' disabled') + '>全部采纳 ' + L.b + '</button>'
      + '</div>';

    h += '<div class="pf-cmp-tbl"><table class="el-table is-fixed-layout"><colgroup>'
      + '<col style="width:40px"><col style="width:40px"><col style="width:210px"><col style="width:80px"><col><col style="width:130px">'
      + '</colgroup><thead><tr>'
      + '<th><input type="checkbox" data-cmp-all' + (allChk ? ' checked' : '') + ' title="全选可采纳项"></th>'
      + '<th></th><th>模块名称</th><th>状态</th><th>变更内容</th><th>采纳 ' + L.b + '</th>'
      + '</tr></thead><tbody>';
    if (!shown.length) h += '<tr><td colspan="6" class="pf-cmp-empty">没有该类型的差异</td></tr>';
    shown.forEach(function (r) {
      var sel = S.cmp.sel === r.key, saved = cmpSaved(r);
      var dirty = Object.prototype.hasOwnProperty.call(S.cmp.draft, r.key) && (!!S.cmp.draft[r.key] !== saved);
      h += '<tr class="pf-crow' + (sel ? ' on' : '') + (dirty ? ' ado' : '') + '" data-cmp-row="' + encodeURIComponent(r.key) + '">'
        + '<td>' + (cmpSwitchable(r)
          ? '<input type="checkbox" data-cmp-chk="' + encodeURIComponent(r.key) + '"' + (S.cmp.chk[r.key] ? ' checked' : '') + '>'
          : '') + '</td>'
        + '<td class="c-exp"><span class="caret' + (sel ? ' on' : '') + '">' + (sel ? '−' : '+') + '</span></td>'
        + '<td class="nm">' + cmpNameCell(r, L) + '</td>'
        + '<td><span class="pf-ctag ' + r.type + '">' + T[r.type] + '</span></td>'
        + '<td class="ch">' + cmpChgCell(r, L) + '</td>'
        + '<td class="ops">' + cmpOpsCell(r, L) + '</td></tr>';
      if (sel) h += '<tr class="pf-crow-detail"><td></td><td colspan="5">' + cmpDetail(r, bb, cb, L) + '</td></tr>';
    });
    h += '</tbody></table></div>';

    /* 底部操作区：只留改动状态 + 放弃 / 预览 / 保存，随页面滚动固定 */
    h += '<div class="pf-cmpfoot"><div class="lf">'
      + '<span class="sel">共 <b>' + rows.length + '</b> 项差异</span>'
      + '</div><div class="rg">'
      + '<span class="dt' + (dN ? ' on' : '') + '">' + (dN ? dN + ' 项改动未保存' : '暂无改动') + '</span>'
      + '<button class="el-button" data-cmp-discard' + (dN ? '' : ' disabled') + '>放弃修改</button>'
      + '<button class="el-button" data-cmp-prev>预览 ' + L.c + ' 画像</button>'
      + '<button class="el-button el-button--primary" data-cmp-save' + (dN ? '' : ' disabled') + '>保存修改' + (dN ? '（' + dN + '）' : '') + '</button>'
      + '</div></div>';
    return h;
  }

  window.PAGES['/resource/publish/profile'] = { title: '应用画像', render: render, noPad: true };
})();
