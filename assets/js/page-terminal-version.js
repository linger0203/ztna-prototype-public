/* ==========================================================================
   终端 · 客户端版本
   事实源：views/Terminal/Client/Version（index.vue / ClientVersion.vue /
           AddVersion.vue / DownLoad.vue / PlatformDisplay.vue / Upgrade.vue）
   —— index.vue 是「左树 + 右详情」，不是页签：
      树：客户端版本（子节点=版本列表）/ 客户端下载 / 客户端升级
      版本详情：版本统计（版本分布环图 + 终端平台版本统计柱图）/ 版本信息 / 版本文件
      下载：左表单（下载页面 / 下载策略）+ 右平台展示（PlatformDisplay：bg2.png 背景）
      升级：升级进度（完成情况环图 + 按天升级柱图）+ 升级策略表单
   ========================================================================== */
(function () {
  var esc = LP.esc;
  var ROUTE = '/terminal/client/version';
  var S = { node: 'root' };

  var DOWNLOAD = {
    user_login: 0,            /* 研发口径：true-label 0 = 开启 */
    link_file_name: '',
    link_file_yaml: '',
    download_version_type: 0, /* 0 = 全局最新版本；9000001 = 全局禁用下载；其它 = 版本 id */
    win7_version_type: 0,
    windows_version_type: 0,
    mac_version_type: 0,
    deb_arm_version_type: 0,
    deb_x64_version_type: 0,
    android_version_type: 0
  };

  /* PlatformDisplay.vue platformMap（6 个平台，HarmonyOS 不在此展示列表） */
  var PLATFORMS = [
    { k: 'win7', field: 'win7_version_type', name: 'Windows 7', icon: 'windows' },
    { k: 'win', field: 'windows_version_type', name: 'Windows', icon: 'windows' },
    { k: 'mac', field: 'mac_version_type', name: 'macOS', icon: 'mac' },
    { k: 'arm', field: 'deb_arm_version_type', name: '信创 ARM', icon: 'linux' },
    { k: 'x86', field: 'deb_x64_version_type', name: '信创 X86', icon: 'linux' },
    { k: 'android', field: 'android_version_type', name: 'Android', icon: 'android' }
  ];

  /* AddVersion.vue osOptions：7 个平台上传框（label / prop / tips 逐字取自研发） */
  var OS_OPTIONS = [
    { key: 'win7', label: 'Win7', prop: 'win7_download_url', ext: 'exe', tip: '点击或将安装文件(*.exe)拖拽<br />到这里上传' },
    { key: 'win', label: 'Windows', prop: 'win_download_url', ext: 'exe', tip: '点击或将安装文件(*.exe)拖拽<br />到这里上传' },
    { key: 'mac', label: 'MacOs平台', prop: 'mac_download_url', ext: 'pkg', tip: '点击或将安装文件(*.pkg)拖拽<br />到这里上传' },
    { key: 'arm', label: '信创 ARM', prop: 'deb_arm_download_url', ext: 'deb', tip: '点击或将安装文件(*.deb)拖拽<br />到这里上传' },
    { key: 'x86', label: '信创 X86', prop: 'deb_x64_download_url', ext: 'deb', tip: '点击或将安装文件(*.deb)拖拽<br />到这里上传' },
    { key: 'android', label: 'Android', prop: 'android_download_url', ext: 'apk', tip: '点击或将安装文件(*.apk)拖拽<br />到这里上传' },
    { key: 'harmony', label: 'HarmonyOS', prop: 'harmony_os_download_url', ext: 'app', tip: '点击或将安装文件(*.app)拖拽<br />到这里上传' }
  ];

  var UPGRADE_DAYS = [
    { d: '12-06', v: 42 }, { d: '12-07', v: 61 }, { d: '12-08', v: 38 },
    { d: '12-09', v: 75 }, { d: '12-10', v: 52 }, { d: '12-11', v: 88 }, { d: '12-12', v: 64 }
  ];

  function card(title, body) {
    return '<div class="drawer-card"><div class="drawer-card-title">' + esc(title) + '</div>'
      + '<div class="drawer-card-body">' + body + '</div></div>';
  }
  function kv(pairs) {
    return '<div class="lp-kv" style="margin:0">' + pairs.map(function (p) {
      return '<div class="lp-kv-item"><span class="k">' + esc(p[0]) + '</span><span class="v">' + p[1] + '</span></div>';
    }).join('') + '</div>';
  }
  function chartW(el, fallback) {
    var w = el ? Math.round(el.clientWidth) : 0;
    return (w > 120 ? w : fallback);
  }
  function chartH(el, fallback) {
    var h = el ? Math.round(el.clientHeight) : 0;
    return (h > 80 ? h : fallback);
  }
  function baseName(path) {
    var s = String(path || '');
    var i = s.lastIndexOf('/');
    return i > -1 ? s.slice(i + 1) : s;
  }
  function fileServerAddress(address) {
    var f = (TERM_FILE_SERVERS || []).filter(function (s) { return s.address === address || s.id === address; })[0];
    return f ? f.address : (address || '');
  }

  /* ------------------------------ 左树 ------------------------------ */
  function treeHtml() {
    var h = '<div class="sag-tree-panel"><div class="sag-tree-head"><span class="title">客户端版本</span>'
      + '<span class="act" data-ver-add title="新增版本">' + sagIcon('plus', 14) + '</span></div>'
      + '<div class="sag-tree-body">';
    h += '<div class="sag-tree-node' + (S.node === 'root' ? ' is-current' : '') + '" data-ver-node="root">'
      + sagIcon('client-version', 15) + '<span class="node-label">客户端版本</span></div>';
    TERM_VERSIONS.forEach(function (v) {
      h += '<div class="sag-tree-node is-child' + (S.node === v.id ? ' is-current' : '') + '" data-ver-node="' + esc(v.id) + '">'
        + '<span class="node-label">' + esc(v.name) + '</span></div>';
    });
    h += '<div class="sag-tree-node' + (S.node === 'dl' ? ' is-current' : '') + '" data-ver-node="dl">'
      + sagIcon('client-download', 15) + '<span class="node-label">客户端下载</span></div>';
    h += '<div class="sag-tree-node' + (S.node === 'up' ? ' is-current' : '') + '" data-ver-node="up">'
      + sagIcon('client-upgrade', 15) + '<span class="node-label">客户端升级</span></div>';
    return h + '</div></div>';
  }

  function head(title, btn) {
    return '<div class="ver-head"><span class="ver-h-t">' + esc(title) + '</span>'
      + (btn || '') + '</div><div class="ver-div"></div>';
  }

  /* --------------------------- 版本详情 --------------------------- */
  var DL_FIELDS = [
    { label: 'MacOS：', prop: 'mac_download_url' },
    { label: 'Windows7：', prop: 'win7_download_url' },
    { label: 'Windows：', prop: 'win_download_url' },
    { label: '信创 ARM：', prop: 'deb_arm_download_url' },
    { label: '信创 X86：', prop: 'deb_x64_download_url', alt: 'deb_x_64_download_url' },
    { label: 'Android：', prop: 'android_download_url' },
    { label: 'HarmonyOS：', prop: 'harmony_os_download_url' }
  ];

  function versionDetail(main, v, host) {
    if (!v) {
      /* 研发此处是 ElEmpty（空状态插画 + 暂无数据），不是自造提示语 */
      main.innerHTML = head('客户端版本', '')
        + '<div class="ver-empty"><img src="assets/img/no-data.png" alt=""><div>暂无数据</div></div>';
      return;
    }
    var dist = TERM_VERSION_DIST.filter(function (d) { return d.n === v.name; })[0];
    var total = dist ? dist.v : 0;
    var plats = PLATFORMS.filter(function (p) {
      var k = p.k === 'win' ? 'win' : p.k;
      return v[k] || v[p.k];
    });
    var ratio = [0.42, 0.28, 0.12, 0.1, 0.05, 0.03];
    var sum = 0;
    plats.forEach(function (p, i) { sum += ratio[i] || 0.05; });
    var pdata = plats.map(function (p, i) { return Math.max(1, Math.round(total * (ratio[i] || 0.05) / (sum || 1))); });

    var address = fileServerAddress(v.address);
    var linkHtml = DL_FIELDS.map(function (f) {
      var url = v[f.prop] || (f.alt ? v[f.alt] : '');
      if (!url) return '';
      var full = /^https?:\/\//.test(url) ? url : address + url;
      return '<div class="ver-link"><span class="k">' + esc(f.label) + '</span>'
        + '<a class="v" href="' + esc(full) + '" target="_blank" rel="noopener">' + esc(full) + '</a></div>';
    }).filter(Boolean).join('');
    if (!linkHtml) linkHtml = '<div class="ver-link"><span class="v" style="color:var(--sag-color-4)">--</span></div>';

    main.innerHTML = head('客户端版本 : ' + (v.name || v.version || v.no),
        '<button class="el-button" data-ver-edit><span class="ver-btn-i">' + sagIcon('edit', 14) + '</span>编辑</button>')
      + card('版本统计',
        '<div class="ver-stats">'
        + '<div class="ver-stats-l"><div class="ver-chart-cap">客户端版本分布</div>'
        + '<div class="ver-chart" id="verPie"></div></div>'
        + '<div class="ver-stats-r"><div class="ver-chart-cap">终端平台版本统计</div>'
        + '<div class="ver-chart" id="verBar"></div></div></div>')
      + card('版本信息', kv([
        ['版本信息', esc(v.version_info || v.version || v.no)],
        ['发布时间', esc(v.create_time || v.rt || '—')]
      ]))
      + card('版本文件',
        '<div class="el-form-item"><label class="el-form-item__label">下载方式</label>'
        + '<div class="el-form-item__content ver-grey">从服务器下载</div></div>'
        + '<div class="el-form-item" style="margin-bottom:0"><label class="el-form-item__label">下载链接</label>'
        + '<div class="el-form-item__content"><div class="ver-links">' + linkHtml + '</div></div></div>');

    var pie = main.querySelector('#verPie');
    if (pie) {
      pie.innerHTML = CH.donut({
        w: chartW(pie, 420), h: chartH(pie, 260), legendRight: false, labels: false, outer: 0.72,
        items: [{ name: v.name, value: total || 1, color: CH.PIE_COLORS[0] },
          { name: '其它版本', value: Math.max(1, 521 - total), color: '#E9EBF0' }],
        center: { value: LP.num(total), label: '台' }
      });
    }
    var bar = main.querySelector('#verBar');
    if (bar) {
      bar.innerHTML = CH.bar({
        w: chartW(bar, 620), h: chartH(bar, 260),
        labels: plats.map(function (p) { return p.name; }), data: pdata,
        rotate: 40, color: '#29B6F6', maxBarWidth: 42
      });
    }

    main.querySelector('[data-ver-edit]').onclick = function () { openVersion(v, host); };
  }

  /* --------------------------- 版本新增 / 修改（AddVersion.vue） --------------------------- */
  function openVersion(row, host) {
    var form = row ? JSON.parse(JSON.stringify(row)) : {
      id: null, name: '', version: '', address: '',
      win_download_url: '', win7_download_url: '', mac_download_url: '',
      deb_arm_download_url: '', deb_x64_download_url: '', deb_x_64_download_url: '',
      android_download_url: '', harmony_os_download_url: '',
      download_method: 2, status: 1
    };
    if (!form.version) form.version = form.no || '';
    if (!form.name) form.name = form.version_name || '';

    var files = {};
    OS_OPTIONS.forEach(function (o) {
      var url = form[o.prop] || (o.key === 'x86' ? form.deb_x_64_download_url : '');
      if (url) files[o.key] = { name: baseName(url), url: url };
    });

    function field(label, ctl, required) {
      return '<div class="el-form-item' + (required ? ' is-required' : '') + '">'
        + '<label class="el-form-item__label">' + esc(label) + '</label>'
        + '<div class="el-form-item__content">' + ctl + '</div></div>';
    }
    function inputField(k, ph, maxLen, val, tip) {
      return '<div class="ver-field-flex"><div class="wz-inp-count"><input class="wz-inp" data-ver-f="' + k + '" maxlength="' + maxLen
        + '" autocomplete="off" placeholder="' + esc(ph) + '" value="' + esc(val || '') + '">'
        + '<span class="wz-count" data-ver-count="' + k + '">' + String(val || '').length + '/' + maxLen + '</span></div>'
        + (tip ? '<span class="ver-add-tip" data-tip="' + esc(tip) + '">' + sagIcon('info', 16) + '</span>' : '')
        + '</div>';
    }
    function serverOptions() {
      var list = TERM_FILE_SERVERS || [];
      var labels = '<option value=""' + (form.address ? ' disabled hidden' : '') + '>请选择文件服务器</option>';
      list.forEach(function (s) {
        labels += '<option value="' + esc(s.address) + '"' + (form.address === s.address ? ' selected' : '') + '>' + esc(s.name) + '</option>';
      });
      return labels;
    }
    function uploadRow(o) {
      return '<div class="el-form-item ver-upload-row">'
        + '<label class="el-form-item__label">' + esc(o.label) + '</label>'
        + '<div class="el-form-item__content">'
        + '<div class="ver-upload" data-ver-upload="' + o.key + '">'
        + '<input type="file" data-ver-file="' + o.key + '" accept=".' + o.ext + '">'
        + '<span class="ver-upload-ic">' + sagIcon('upload', 30, '', '#0095E5') + '</span>'
        + '<div class="ver-upload-txt">' + o.tip + '</div>'
        + '</div>'
        + '<div class="ver-upload-file" data-ver-file-info="' + o.key + '" style="display:none"></div>'
        + '<div class="ver-upload-progress" data-ver-progress="' + o.key + '" style="display:none"><i style="width:0%"></i></div>'
        + '</div></div>';
    }

    var body = '<div class="ver-add-form" id="verAddForm">'
      + card('版本信息',
        field('版本名称', inputField('name', '请输入版本名称', 20, form.name), true)
        + field('版本号', inputField('version', '请输入版本号,例如：1.7.0.0', 20, form.version,
          '新增版本的版本号需比历史上传版本号高，否则无法进行版本升级。\n版本号规则实例，1.8.0.1>V1.8.0.0>1.7.0.0'), true)
        + field('文件服务器',
          '<div class="ver-field-flex"><select class="wz-sel" data-ver-f="address" style="flex:1;min-width:0">'
          + serverOptions() + '</select>'
          + '<span class="ver-add-tip" data-tip="如果文件服务器不允许外网直接访问，请将文件服务器作为应用发布到相应的SDP服务，保证客户端升级时可以正常下载客户端版本。\n如果文件服务器允许外网直接访问，请确保网络连通及文件服务器域名在企业内外网DNS服务器中已完成设置。">'
          + sagIcon('info', 16) + '</span></div>', true))
      + card('升级文件', OS_OPTIONS.map(uploadRow).join(''))
      + '</div>';

    UI.drawer({
      title: row ? '修改版本' : '新增版本',
      width: 600,
      bodyClass: 'has-cards',
      body: body,
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-ver-save>保存</button>',
      onMount: function (box, close) {
        var root = box.querySelector('#verAddForm');

        function syncCount(k) {
          var inp = root.querySelector('[data-ver-f="' + k + '"]');
          var cnt = root.querySelector('[data-ver-count="' + k + '"]');
          if (inp && cnt) cnt.textContent = inp.value.length + '/' + (inp.maxLength > 0 ? inp.maxLength : 20);
        }
        root.querySelectorAll('[data-ver-f]').forEach(function (el) {
          var k = el.getAttribute('data-ver-f');
          if (el.tagName === 'SELECT') {
            el.onchange = function () { form[k] = el.value; };
          } else {
            el.oninput = function () { form[k] = el.value; syncCount(k); };
          }
        });

        function paintFiles() {
          OS_OPTIONS.forEach(function (o) {
            var key = o.key;
            var zone = root.querySelector('[data-ver-upload="' + key + '"]');
            var info = root.querySelector('[data-ver-file-info="' + key + '"]');
            var inp = root.querySelector('[data-ver-file="' + key + '"]');
            var f = files[key];
            if (zone) zone.classList.toggle('has-file', !!f);
            if (info) {
              if (f) {
                info.style.display = '';
                info.innerHTML = '<span class="nm" data-ver-file-name="' + key + '">' + esc(f.name) + '</span>'
                  + '<span class="rm" data-ver-file-rm="' + key + '">删除</span>';
                var rm = info.querySelector('[data-ver-file-rm]');
                if (rm) rm.onclick = function () {
                  delete files[key];
                  form[o.prop] = '';
                  if (o.key === 'x86') form.deb_x_64_download_url = '';
                  if (inp) inp.value = '';
                  paintFiles();
                };
              } else {
                info.style.display = 'none';
                info.innerHTML = '';
                if (inp) inp.value = '';
              }
            }
          });
        }
        paintFiles();

        function acceptFile(key, file) {
          if (!file) return;
          var ver = (root.querySelector('[data-ver-f="version"]').value || '').trim();
          if (!ver) {
            root.querySelector('[data-ver-file="' + key + '"]').value = '';
            return UI.toast('请输入版本号！', 'error');
          }
          form.version = ver;
          var o = OS_OPTIONS.filter(function (x) { return x.key === key; })[0];
          var path = '/download/' + ver + '/' + (file.name || (o.key + '.' + o.ext));
          files[key] = { name: file.name || baseName(path), url: path };
          form[o.prop] = path;
          if (key === 'x86') form.deb_x_64_download_url = path;
          paintFiles();
          var pr = root.querySelector('[data-ver-progress="' + key + '"]');
          if (pr) {
            pr.style.display = '';
            var bar = pr.querySelector('i');
            bar.style.width = '0%';
            setTimeout(function () { bar.style.width = '100%'; }, 30);
            setTimeout(function () { pr.style.display = 'none'; }, 320);
          }
        }

        root.querySelectorAll('[data-ver-upload]').forEach(function (zone) {
          var key = zone.getAttribute('data-ver-upload');
          var inp = zone.querySelector('input[type=file]');
          zone.onclick = function (e) {
            if (e.target.closest && e.target.closest('[data-ver-file-rm]')) return;
            inp.click();
          };
          inp.onchange = function () {
            acceptFile(key, inp.files && inp.files[0]);
          };
          zone.ondragover = function (e) { e.preventDefault(); zone.classList.add('is-dragover'); };
          zone.ondragleave = function () { zone.classList.remove('is-dragover'); };
          zone.ondrop = function (e) {
            e.preventDefault(); zone.classList.remove('is-dragover');
            var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            acceptFile(key, f);
          };
        });

        box.querySelector('[data-ver-save]').onclick = function () {
          var name = (root.querySelector('[data-ver-f="name"]').value || '').trim();
          var version = (root.querySelector('[data-ver-f="version"]').value || '').trim();
          var address = root.querySelector('[data-ver-f="address"]').value || '';
          if (!name) return UI.toast('请输入版本名称', 'error');
          if (!version) return UI.toast('请输入版本号', 'error');
          if (!/^[1-9]\d?(\.([1-9]?\d)){3}$/.test(version)) return UI.toast('请输入正确版本号格式', 'error');
          if (!address) return UI.toast('请选择文件服务器', 'error');
          var hasFile = OS_OPTIONS.some(function (o) { return !!files[o.key]; });
          if (!hasFile) return UI.toast('请上传文件！', 'error');

          var d = row ? JSON.parse(JSON.stringify(row)) : { id: null };
          d.name = name;
          d.version_name = name;
          d.version = version;
          d.no = version;
          d.address = address;
          d.version_info = name;
          d.download_method = 2;
          d.status = d.status || 1;
          OS_OPTIONS.forEach(function (o) {
            d[o.prop] = files[o.key] ? files[o.key].url : '';
            if (o.key === 'x86') d.deb_x_64_download_url = d[o.prop];
            d[o.key] = files[o.key] ? 1 : 0;
          });
          /* 兼容旧详情字段 */
          d.file = baseName((d.win_download_url || d.win7_download_url || d.mac_download_url || '')) || '';
          d.method = '从服务器下载';
          d.rt = d.create_time || '';
          d.st = d.status === 2 ? '灰度中' : '已发布';
          if (!d.create_time) {
            var now = new Date();
            var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
            d.create_time = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate())
              + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes());
            d.rt = d.create_time;
          }
          d.method = '从服务器下载';

          if (d.id) {
            var i = TERM_VERSIONS.findIndex(function (x) { return x.id === d.id; });
            if (i > -1) TERM_VERSIONS[i] = d;
          } else {
            d.id = 'tv-' + Date.now();
            TERM_VERSIONS.unshift(d);
            S.node = d.id;
          }
          UI.toast('保存成功', 'success');
          close();
          if (host) window.PAGES[ROUTE].render(host);
        };
      }
    });
  }

  /* --------------------------- 客户端下载（DownLoad.vue + VersionSelect.vue + PlatformDisplay.vue） --------------------------- */
  function platformIconList(form) {
    if (Number(form.download_version_type) === 9000001) return [];
    if (Number(form.download_version_type) === 0) return PLATFORMS.slice();
    return PLATFORMS.filter(function (p) { return Number(form[p.field]) !== 9000001; });
  }

  function downloadDetail(main) {
    var verOpts = [{ v: 0, n: '全局最新版本' }, { v: 9000001, n: '全局禁用下载' }]
      .concat(TERM_VERSIONS.map(function (x) { return { v: x.id, n: x.name }; }));
    var cur = verOpts.filter(function (o) { return String(o.v) === String(DOWNLOAD.download_version_type); })[0] || verOpts[0];
    var plats = platformIconList(DOWNLOAD);
    var specific = cur.v !== 0 && cur.v !== 9000001;

    var platformSelects = specific ? [
      { k: 'win7_version_type', label: 'Win7：' },
      { k: 'windows_version_type', label: 'Win7以上：' },
      { k: 'mac_version_type', label: 'MacOS：' },
      { k: 'deb_arm_version_type', label: '信创 ARM：' },
      { k: 'deb_x64_version_type', label: '信创 X86：' },
      { k: 'android_version_type', label: 'Android：' }
    ].map(function (cfg) {
      var opts = [{ v: 0, n: '全局最新版本' }, { v: 9000001, n: '全局禁用下载' }]
        .concat(TERM_VERSIONS.map(function (x) { return { v: x.id, n: x.name }; }));
      var curV = DOWNLOAD[cfg.k];
      return '<div class="el-form-item"><label class="el-form-item__label">' + esc(cfg.label) + '</label>'
        + '<div class="el-form-item__content"><select class="wz-sel" data-dl="' + cfg.k + '">'
        + opts.map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(curV) ? ' selected' : '') + '>' + esc(o.n) + '</option>';
        }).join('') + '</select></div></div>';
    }).join('') : '';

    main.innerHTML = head('客户端下载', '<button class="el-button el-button--primary" data-dl-save>保存</button>')
      + '<div class="ver-dl">'
      + '<div class="ver-dl-form">'
      + card('下载页面',
        '<div class="el-form-item"><label class="el-form-item__label">下载方式</label>'
        + '<div class="el-form-item__content ver-grey">从文件服务器页面下载</div></div>'
        + '<div class="el-form-item"><label class="el-form-item__label">用户登录</label>'
        + '<div class="el-form-item__content"><label class="wz-check"><input type="checkbox" data-dl="user_login"'
        + (Number(DOWNLOAD.user_login) === 0 ? ' checked' : '') + '><i></i>开启</label></div></div>'
        + '<div class="el-form-item" style="margin-bottom:0"><label class="el-form-item__label">友情链接</label>'
        + '<div class="el-form-item__content"><div class="ver-yaml">'
        + '<span class="f" title="' + esc(DOWNLOAD.link_file_name || '') + '">'
        + esc(DOWNLOAD.link_file_name || '请上传友情链接配置文件(.yaml)') + '</span>'
        + '<span class="act" data-dl-upload title="上传配置文件">' + sagIcon('upload-line', 20) + '</span>'
        + '<span class="act" data-dl-download title="下载配置文件">' + sagIcon('download', 16) + '</span>'
        + '<span class="act" data-tip="配置文件示例&#10;- title: &quot;支持与服务&quot;&#10;  title_en: &quot;Support &amp; Services&quot;&#10;  data:&#10;    - sub_title: &quot;零信任pc端使用手册&quot;&#10;      sub_title_en: &quot;Zero Trust PC User Manual&quot;&#10;      sub_link: &quot;https://127.0.0.1:9010/doc/零信任WindowsPC端用户手册V1.0.0.docx&quot;&#10;      sub_type: &quot;download&quot;&#10;- title: &quot;友情链接&quot;&#10;  title_en: &quot;Friendly Links&quot;&#10;  data:&#10;    - sub_title: &quot;竹云官网&quot;&#10;      sub_title_en: &quot;BambooCloud Official Website&quot;&#10;      sub_link: &quot;https://www.example.com&quot;&#10;      sub_type: &quot;link&quot;">'
        + sagIcon('info', 18) + '</span>'
        + '<input type="file" data-dl-yaml-input accept=".yaml,.yml" style="display:none">'
        + '</div></div></div>')
      + card('下载策略',
        '<div class="el-form-item' + (specific ? '' : ' is-last') + '"><label class="el-form-item__label">下载版本</label>'
        + '<div class="el-form-item__content"><select class="wz-sel" data-dl="download_version_type">'
        + verOpts.map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(DOWNLOAD.download_version_type) ? ' selected' : '') + '>' + esc(o.n) + '</option>';
        }).join('') + '</select></div></div>'
        + platformSelects)
      + '</div>'
      + '<div class="ver-platform">'
      + '<div class="ver-platform-t">零信任安全客户端</div>'
      + '<div class="ver-platform-s">同时支持版本</div>'
      + '<div class="ver-platform-list">' + plats.map(function (p) {
        return '<div class="ver-platform-i"><span class="ic" style="color:#606266">' + sagIcon(p.icon, 48) + '</span>'
          + '<em>' + esc(p.name) + '</em></div>';
      }).join('') + '</div></div></div>';

    main.querySelector('[data-dl="user_login"]').onchange = function () {
      DOWNLOAD.user_login = this.checked ? 0 : 1;
    };
    main.querySelector('[data-dl="download_version_type"]').onchange = function () {
      var val = this.value;
      DOWNLOAD.download_version_type = (val === '0' || val === '9000001') ? Number(val) : val;
      window.PAGES[ROUTE].render(main.closest('.app-container') || document.body);
    };
    main.querySelectorAll('[data-dl]').forEach(function (el) {
      if (el.getAttribute('data-dl') === 'download_version_type') return;
      if (el.tagName === 'SELECT') {
        el.onchange = function () {
          var k = el.getAttribute('data-dl');
          DOWNLOAD[k] = el.value;
          if (k.indexOf('version_type') > -1) window.PAGES[ROUTE].render(main.closest('.app-container') || document.body);
        };
      }
    });
    var up = main.querySelector('[data-dl-upload]');
    var yamlInp = main.querySelector('[data-dl-yaml-input]');
    if (up) up.onclick = function () { yamlInp.click(); };
    if (yamlInp) yamlInp.onchange = function () {
      var f = yamlInp.files && yamlInp.files[0];
      if (!f) return;
      DOWNLOAD.link_file_name = f.name;
      DOWNLOAD.link_file_yaml = '{}';
      UI.toast('上传成功', 'success');
      window.PAGES[ROUTE].render(main.closest('.app-container') || document.body);
    };
    var dl = main.querySelector('[data-dl-download]');
    if (dl) dl.onclick = function () {
      var text = '- title: "支持与服务"\n  title_en: "Support & Services"\n  data:\n    - sub_title: "零信任pc端使用手册"\n      sub_title_en: "Zero Trust PC User Manual"\n      sub_link: "https://127.0.0.1:9010/doc/零信任WindowsPC端用户手册V1.0.0.docx"\n      sub_type: "download"\n- title: "友情链接"\n  title_en: "Friendly Links"\n  data:\n    - sub_title: "竹云官网"\n      sub_title_en: "BambooCloud Official Website"\n      sub_link: "https://www.example.com"\n      sub_type: "link"\n';
      try {
        var blob = new Blob([text], { type: 'application/x-yaml' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'config.yaml';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
      } catch (e) { UI.toast('下载配置文件', 'info'); }
    };
    main.querySelector('[data-dl-save]').onclick = function () { UI.toast('更新成功', 'success'); };
  }

  /* --------------------------- 客户端升级 --------------------------- */
  function orgTable(U) {
    return '<div class="ver-orgs"><div class="ver-orgs-h"><span>组织机构升级顺序</span>'
      + '<button class="el-button el-button--small" data-org-add>添加组织机构</button></div>'
      + '<table class="el-table"><colgroup><col style="width:70px"><col><col style="width:110px">'
      + '<col style="width:110px"><col style="width:80px"></colgroup><thead><tr>'
      + '<th class="el-table__cell">顺序</th><th class="el-table__cell">组织机构</th>'
      + '<th class="el-table__cell">已升级</th><th class="el-table__cell">全部</th>'
      + '<th class="el-table__cell">操作</th></tr></thead><tbody>'
      + U.orgs.map(function (o, i) {
        return '<tr><td class="el-table__cell">' + (i + 1) + '</td>'
          + '<td class="el-table__cell">' + esc(o.org) + '</td>'
          + '<td class="el-table__cell">' + o.done + '</td>'
          + '<td class="el-table__cell">' + o.all + '</td>'
          + '<td class="el-table__cell"><button class="el-button is-text is-danger-text" data-org-del="' + esc(o.id) + '">删除</button></td></tr>';
      }).join('')
      + '</tbody></table></div>';
  }
  function addOrg(main) {
    LP.formDrawer({
      title: '添加组织机构', cardTitle: '组织机构',
      blank: { org: '', done: 0, all: 0 },
      fields: function (d, frow, input) {
        return frow('组织机构', input('org', '请输入组织机构名称'), { required: true })
          + frow('已升级终端数', input('done', '请输入已升级终端数'), { required: true })
          + frow('终端总数', input('all', '请输入终端总数'), { required: true });
      },
      validate: function (d) {
        if (!d.org) return '请输入组织机构名称';
        if (!/^\d+$/.test(String(d.done)) || !/^\d+$/.test(String(d.all))) return '请输入整数';
        if (+d.done > +d.all) return '已升级数不能大于终端总数';
        return '';
      },
      save: function (d) {
        TERM_UPGRADE.orgs.push({ id: 'uo-' + Date.now(), org: d.org, done: Number(d.done), all: Number(d.all) });
      },
      okText: '添加成功',
      after: function () { upgradeDetail(main); }
    });
  }

  function upgradeDetail(main) {
    var U = TERM_UPGRADE;
    if (U.prio == null) U.prio = 0;
    if (U.prioRate == null) U.prioRate = 20;
    var done = U.orgs.reduce(function (a, o) { return a + o.done; }, 0);
    var all = U.orgs.reduce(function (a, o) { return a + o.all; }, 0);
    var gray = U.mode === '灰度升级';

    main.innerHTML = head('客户端升级', '<button class="el-button el-button--primary" data-up-save>保存</button>')
      + card('升级进度',
        '<div class="ver-stats"><div class="ver-stats-l"><div class="ver-chart-cap">升级完成情况</div>'
        + '<div class="ver-chart" id="upPie"></div></div>'
        + '<div class="ver-stats-r"><div class="ver-chart-cap">按天升级数量统计</div>'
        + '<div class="ver-chart" id="upBar"></div></div></div>')
      + card('升级策略',
        '<div class="el-form-item"><label class="el-form-item__label">升级版本</label><div class="el-form-item__content">'
        + '<select class="wz-sel" style="width:420px" data-up="target">' + TERM_VERSIONS.map(function (x) {
          return '<option value="' + esc(x.id) + '"' + (x.name === U.target ? ' selected' : '') + '>' + esc(x.name) + '</option>';
        }).join('') + '</select></div></div>'
        + '<div class="el-form-item"><label class="el-form-item__label">升级方式</label><div class="el-form-item__content">'
        + '<label class="wz-radio"><input type="radio" name="upmode" data-up="mode" value="全量升级"' + (!gray ? ' checked' : '') + '><i></i>全量升级</label>'
        + '<label class="wz-radio"><input type="radio" name="upmode" data-up="mode" value="灰度升级"' + (gray ? ' checked' : '') + '><i></i>灰度升级</label>'
        + '</div></div>'
        + (gray ? '<div class="ver-gray">'
          + '<div class="el-form-item"><label class="el-form-item__label"></label><div class="el-form-item__content lp-inline">'
          + '每天随机提示 <input class="wz-inp" style="width:120px" data-up="daily" value="' + U.daily + '"> 个客户端升级（1-10000）</div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label"></label><div class="el-form-item__content lp-inline">'
          + '当升级完成率达到 <input class="wz-inp" style="width:120px" data-up="rate" value="' + U.rate + '"> % 时提示所有剩余客户端完成升级（1%-100%）</div></div>'
          + '<div class="el-form-item"><label class="el-form-item__label"></label><div class="el-form-item__content lp-inline">'
          + '<label class="wz-check"><input type="checkbox" data-up="prio"' + (U.prio ? ' checked' : '') + '><i></i></label>'
          + '按组织机构优先升级，优先升级 <input class="wz-inp" style="width:120px" data-up="prioRate" value="' + U.prioRate + '"> %</div></div>'
          + (U.prio ? orgTable(U) : '')
          + '</div>' : '')
        + '<div class="el-form-item" style="margin-bottom:0"><label class="el-form-item__label">升级时机</label><div class="el-form-item__content">'
        + '<label class="wz-radio"><input type="radio" name="uptiming" data-up="timing" value="立即"' + (U.timing.indexOf('立即') > -1 ? ' checked' : '') + '><i></i>完成客户端下载后要求立即升级</label>'
        + '<label class="wz-radio"><input type="radio" name="uptiming" data-up="timing" value="重新启动"' + (U.timing.indexOf('重新启动') > -1 ? ' checked' : '') + '><i></i>完成客户端下载后在下次重新启动时升级</label>'
        + '</div></div>');

    var pie = main.querySelector('#upPie');
    if (pie) {
      pie.innerHTML = CH.donut({
        w: chartW(pie, 420), h: chartH(pie, 260), labels: false, outer: 0.72,
        items: [{ name: '已升级', value: done, color: '#36C992' }, { name: '未升级', value: Math.max(0, all - done), color: '#FBBC3A' }],
        center: { value: Math.round(done / (all || 1) * 100) + '%', label: '已升级 ' + done + ' / ' + all }
      });
    }
    var bar = main.querySelector('#upBar');
    if (bar) {
      bar.innerHTML = CH.bar({
        w: chartW(bar, 620), h: chartH(bar, 260), labels: UPGRADE_DAYS.map(function (d) { return d.d; }),
        data: UPGRADE_DAYS.map(function (d) { return d.v; }), color: '#29B6F6', maxBarWidth: 46
      });
    }

    main.querySelectorAll('[data-up]').forEach(function (el) {
      el.onchange = function () {
        var k = el.getAttribute('data-up');
        if (k === 'target') U.target = (TERM_VERSIONS.filter(function (x) { return x.id === el.value; })[0] || U).name;
        else if (k === 'mode') U.mode = el.value;
        else if (k === 'timing') U.timing = el.value;
        else if (k === 'prio') U.prio = el.checked ? 1 : 0;
        else U[k] = el.value;
        if (k === 'mode' || k === 'prio') upgradeDetail(main);
      };
    });
    var oa = main.querySelector('[data-org-add]');
    if (oa) oa.onclick = function () { addOrg(main); };
    main.querySelectorAll('[data-org-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-org-del');
        TERM_UPGRADE.orgs = TERM_UPGRADE.orgs.filter(function (o) { return o.id !== id; });
        upgradeDetail(main);
      };
    });
    main.querySelector('[data-up-save]').onclick = function () {
      if (U.mode === '灰度升级') {
        if (!/^\d+$/.test(String(U.daily)) || +U.daily < 1 || +U.daily > 10000) return UI.toast('请输入1-10000之间的整数', 'error');
        if (!/^\d+$/.test(String(U.rate)) || +U.rate < 1 || +U.rate > 100) return UI.toast('请输入1-100之间的整数', 'error');
      }
      UI.toast('保存成功', 'success');
    };
  }

  window.PAGES[ROUTE] = {
    title: '客户端版本',
    render: function (host) {
      host.innerHTML = '<div class="md-layout">' + treeHtml() + '<div class="md-right" id="verBody"></div></div>';
      var main = host.querySelector('#verBody');

      host.querySelectorAll('[data-ver-node]').forEach(function (n) {
        n.onclick = function () {
          S.node = n.getAttribute('data-ver-node');
          window.PAGES[ROUTE].render(host);
        };
      });
      host.querySelector('[data-ver-add]').onclick = function () { openVersion(null, host); };

      if (S.node === 'dl') downloadDetail(main);
      else if (S.node === 'up') upgradeDetail(main);
      else versionDetail(main, TERM_VERSIONS.filter(function (v) { return v.id === S.node; })[0], host);
    }
  };
})();
