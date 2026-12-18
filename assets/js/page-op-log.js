/* ==========================================================================
   审计 › 日志审计 › 操作日志（/audit/flow/operation）
   全部逻辑按 1.8.4.0 研发代码复刻：
     views/Audit/Flow/Operation/index.vue   6 项筛选 / 7 列 / 结果 el-tag / 查看
     views/Audit/Flow/Operation/Detail.vue  操作信息（2 列描述）+ 操作详情（三类形态）

   归属：研发 router/audit.ts → path 'flow/operation'，即「审计 › 日志审计 › 操作日志」。
   1.8.5.0 只是往这张表里多写「资源 › 应用画像」的记录，路径与展示逻辑不变。
   ========================================================================== */
(function () {
  var S = { mod: '', fn: '', kw: '', user: '', ip: '', t1: '', t2: '' };

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function dt(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())
      + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  /* 研发 generateDateRanger()：默认近 30 天 */
  function defaultRange() {
    var now = new Date();
    return [dt(new Date(now.getTime() - 29 * 86400000)).slice(0, 19), dt(now).slice(0, 19)];
  }

  function filtered() {
    return OP_LOGS.filter(function (r) {
      if (S.mod && r.mod !== S.mod) return false;
      if (S.fn && r.fn !== S.fn) return false;
      if (S.user && r.u.indexOf(S.user) < 0) return false;
      if (S.ip && r.ip.indexOf(S.ip) < 0) return false;
      if (S.kw && (r.act || '').indexOf(S.kw) < 0) return false;
      if (S.t1 && r.t < S.t1) return false;
      if (S.t2 && r.t > S.t2) return false;
      return true;
    });
  }

  function render(host) {
    if (!S.t1) { var r0 = defaultRange(); S.t1 = r0[0]; S.t2 = r0[1]; }
    window.CASCADE_DATA = FUNC_TREE;
    host.innerHTML = '<div class="page-list">' + searchHtml() + tableHtml(filtered()) + '</div>';
    bind(host);
    applyCols(host);
  }

  function searchHtml() {
    var h = '<div class="sag-search"><div class="sag-search-form">';
    h += item(420, '时间', '<span class="op-range">'
      + '<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" data-t="1" value="' + S.t1 + '" placeholder="开始时间"><span class="el-input__suffix">' + sagIcon('calendar', 14) + '</span></span></span>'
      + '<i>至</i>'
      + '<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" data-t="2" value="' + S.t2 + '" placeholder="结束时间"><span class="el-input__suffix">' + sagIcon('calendar', 14) + '</span></span></span>'
      + '</span>');
    h += item(190, '功能模块', selHtml('请选择功能模块', Object.keys(FUNC_TREE), 'selMod', 'selFn', S.mod));
    h += item(200, '菜单/功能项', selHtml('请选择全部菜单/功能项', FUNC_TREE[S.mod] || [], 'selFn', '', S.fn));
    h += item(190, '操作内容', inputHtml('请输入操作内容', 'data-kw', S.kw));
    h += item(170, '操作员', inputHtml('请输入操作员姓名', 'data-user', S.user));
    h += item(170, 'IP地址', inputHtml('请输入IP地址', 'data-ip', S.ip));
    h += '</div><div class="sag-search-actions">'
      + '<button class="el-button" data-reset>重置</button>'
      + '<button class="el-button el-button--primary" data-query>查询</button>'
      + '</div></div>';
    return h;
  }
  function item(w, label, ctl) {
    return '<div class="sag-search-item" style="width:' + w + 'px">'
      + '<div class="el-form-item"><label class="el-form-item__label">' + esc(label) + '</label>'
      + '<div class="el-form-item__content">' + ctl + '</div></div></div>';
  }
  function inputHtml(ph, attr, val) {
    return '<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" placeholder="' + ph + '" ' + attr + ' value="' + esc(val || '') + '"></span></span>';
  }
  function selHtml(ph, opts, id, cascade, val) {
    return '<span class="el-select" id="' + id + '" data-opts=\'' + JSON.stringify(opts) + '\' data-ph="' + ph + '"'
      + (cascade ? ' data-cascade="' + cascade + '"' : '') + ' data-value="' + esc(val || '') + '">'
      + '<span class="el-select__wrapper"><span class="el-select__placeholder' + (val ? ' has-value' : '') + '">'
      + esc(val || ph) + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
  }

  function tableHtml(rows) {
    /* 研发 SearchTableDivider 在筛选区之后、工具条之前；列设置齿轮压在表头最右（sag-table column-setting） */
    var h = '<div class="search-table-divider"></div>'
      + '<div class="sag-table-content"><div class="sag-table-scroll"><table class="el-table is-fixed-layout"><colgroup>'
      + '<col style="width:180px"><col style="width:120px"><col style="width:140px">'
      + '<col style="width:150px"><col style="width:140px"><col><col style="width:130px"><col style="width:96px">'
      + '</colgroup><thead><tr>'
      + '<th class="el-table__cell" data-col="0">时间</th><th class="el-table__cell" data-col="1">操作员</th><th class="el-table__cell" data-col="2">IP地址</th>'
      + '<th class="el-table__cell" data-col="3">功能模块</th><th class="el-table__cell" data-col="4">菜单/功能项</th><th class="el-table__cell" data-col="5">操作内容</th>'
      + '<th class="el-table__cell" data-col="6">操作结果</th><th class="el-table__cell" data-col="7">操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="8"><img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    rows.forEach(function (r, i) {
      var fail = r.ok !== '成功';
      h += '<tr data-log="' + OP_LOGS.indexOf(r) + '">'
        + '<td class="el-table__cell" data-col="0">' + r.t + '</td>'
        + '<td class="el-table__cell" data-col="1">' + esc(r.u) + '</td>'
        + '<td class="el-table__cell" data-col="2">' + r.ip + '</td>'
        + '<td class="el-table__cell" data-col="3">' + esc(r.mod) + '</td>'
        + '<td class="el-table__cell" data-col="4">' + esc(r.fn) + '</td>'
        + '<td class="el-table__cell" data-col="5" title="' + esc(r.act) + '"><span class="ellipsis" style="display:block">' + esc(r.act) + '</span></td>'
        + '<td class="el-table__cell" data-col="6"><span class="el-tag el-tag--small el-tag--' + (fail ? 'danger' : 'success') + '">' + esc(r.ok)
        + '</span>' + (fail && r.detail ? '<span class="tip-i" style="margin-left:6px" data-tip="' + esc(r.detail) + '">?</span>' : '') + '</td>'
        + '<td class="el-table__cell" data-col="7"><button class="el-button is-text" data-detail>'
        + sagIcon('eye', 14) + '<span>查看</span></button></td></tr>';
    });
    return h + '</tbody></table></div>'
      + '<button class="sag-table-column-setting-icon" title="列设置" data-oplog-colset>' + sagIcon('set-up', 15) + '</button>'
      + '</div>' + UI.paginationHtml(9213, 1, 20);
  }

  /* 列设置：sag-table column-setting —— 勾掉即隐藏该列，至少保留一列 */
  var COLS = ['时间', '操作员', 'IP地址', '功能模块', '菜单/功能项', '操作内容', '操作结果', '操作'];
  function openColSet(host) {
    var hidden = S.hidden || [];
    UI.dialog({
      title: '列设置', width: 460,
      body: '<div class="lp-colset">' + COLS.map(function (t, i) {
        return '<label class="wz-check"><input type="checkbox" data-cset="' + i + '"'
          + (hidden.indexOf(i) > -1 ? '' : ' checked') + '><i></i>' + esc(t) + '</label>';
      }).join('') + '</div>',
      footer: '<button class="el-button" data-act="cancel">取消</button>'
        + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
      onOk: function (box, close) {
        var next = [];
        box.querySelectorAll('[data-cset]').forEach(function (cb) {
          if (!cb.checked) next.push(+cb.getAttribute('data-cset'));
        });
        if (next.length === COLS.length) { UI.toast('至少保留一列', 'warning'); return false; }
        S.hidden = next;
        close();
        applyCols(host);
      }
    });
  }
  function applyCols(host) {
    var hidden = S.hidden || [];
    host.querySelectorAll('[data-col]').forEach(function (el) {
      el.style.display = hidden.indexOf(+el.getAttribute('data-col')) > -1 ? 'none' : '';
    });
  }

  function bind(host) {
    var colBtn = host.querySelector('[data-oplog-colset]');
    if (colBtn) colBtn.onclick = function () { openColSet(host); };
    host.querySelector('[data-query]').onclick = function () {
      S.kw = val('[data-kw]');
      S.user = val('[data-user]');
      S.ip = val('[data-ip]');
      S.t1 = val('[data-t]', 0) || S.t1;
      S.t2 = host.querySelector('[data-t="2"]').value || S.t2;
      var m = host.querySelector('#selMod');
      S.mod = m.dataset.value || '';
      S.fn = (host.querySelector('#selFn').dataset.value || '');
      render(host);
      UI.toast('已按当前条件查询', 'success');
    };
    host.querySelector('[data-reset]').onclick = function () {
      S = { mod: '', fn: '', kw: '', user: '', ip: '', t1: '', t2: '', hidden: S.hidden };
      render(host);
    };
    host.onclick = function (e) {
      var d = e.target.closest('[data-detail]');
      if (d) openDetail(OP_LOGS[+d.closest('tr').getAttribute('data-log')]);
    };
  }
  function val(sel, i) {
    var els = document.querySelectorAll(sel);
    return els.length ? els[i || 0].value.trim() : '';
  }

  /* 详情：Detail.vue —— 操作信息（2 列）+ 操作详情（对象属性 / 改前改后 / 删除清单） */
  function detailKind(r) {
    var a = r.act || '';
    if (/删除/.test(a)) return 3;
    if (/发布|发起学习|结束学习|生成画像/.test(a)) return 1;
    return 2;
  }
  function detailData(r) {
    var kind = detailKind(r);
    if (kind === 1) {
      return [
        { k: '对象', v: r.app || '—' },
        { k: '批次', v: (r.act.match(/PF-\d{8}-\d{2}/) || ['—'])[0] },
        { k: '操作类型', v: (r.act.match(/^[^\s（]+/) || ['—'])[0] },
        { k: '结果', v: r.ok }
      ];
    }
    if (kind === 2) {
      return [
        { k: '对象属性', old: '改前', val: '改后' },
        { k: '数据分析引擎地址', old: '10.20.9.45:9301', val: '10.20.9.45:9306' },
        { k: '语义分析提示词', old: '应用画像 v2.2', val: '应用画像 v2.3' }
      ];
    }
    return [
      { k: '类型', v: '采集数据' },
      { k: '对象', v: (r.act.match(/PF-\d{8}-\d{2}/) || ['—'])[0] },
      { k: '条数', v: (r.act.match(/(\d[\d,]*)\s*条/) || ['—', '—'])[1] }
    ];
  }

  function openDetail(r) {
    var kind = detailKind(r);
    var body = '<div class="drawer-card"><div class="drawer-card-title">操作信息</div><div class="drawer-card-body">'
      + '<div class="wz-desc">'
      + dc('操作用户', esc(r.u)) + dc('操作角色', '系统管理员')
      + dc('操作结果', '<span style="color:' + (r.ok === '成功' ? '#FF9D4D' : 'var(--sag-danger-color)') + '">' + esc(r.ok) + '</span>')
      + dc('操作时间', r.t)
      + '<div class="wz-desc-i" style="grid-column:1 / -1"><span>操作内容</span><b>' + esc(r.act) + '</b></div>'
      + '</div></div></div>';

    body += '<div class="drawer-card"><div class="drawer-card-title">操作详情</div><div class="drawer-card-body">';
    var data = detailData(r);
    if (kind === 1) {
      body += '<div class="wz-desc" style="grid-template-columns:120px 1fr">'
        + data.map(function (d) { return '<div class="wz-desc-i"><span>' + esc(d.k) + '</span><b>' + esc(d.v) + '</b></div>'; }).join('')
        + '</div>';
    } else if (kind === 2) {
      body += '<table class="wz-mini"><colgroup><col style="width:56px"><col style="width:150px"><col style="width:150px"><col style="width:150px"></colgroup>'
        + '<thead><tr><th>序号</th><th>对象/属性</th><th>更新前</th><th>更新后</th></tr></thead><tbody>';
      data.slice(1).forEach(function (d, i) {
        body += '<tr><td>' + (i + 1) + '</td><td>' + esc(d.k) + '</td><td>' + esc(d.old) + '</td><td>' + esc(d.val) + '</td></tr>';
      });
      body += '</tbody></table>';
    } else {
      body += '<table class="wz-mini"><colgroup><col style="width:60px"><col style="width:140px"><col></colgroup>'
        + '<thead><tr><th>序号</th><th>操作类型</th><th>操作对象</th></tr></thead><tbody>'
        + data.map(function (d, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(d.k) + '</td><td>' + esc(d.v) + '</td></tr>'; }).join('')
        + '</tbody></table>';
    }
    body += '</div></div>';

    UI.drawer({
      title: '查看操作内容', width: 560, bodyClass: 'has-cards', body: body,
      footer: '<button class="el-button el-button--primary" data-act="cancel">关闭</button>'
    });
  }
  function dc(k, v) { return '<div class="wz-desc-i"><span>' + esc(k) + '</span><b>' + v + '</b></div>'; }

  window.PAGES['/audit/flow/operation'] = { title: '操作日志', render: render };
})();
