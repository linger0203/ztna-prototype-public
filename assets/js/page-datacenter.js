/* ==========================================================================
   资源 › 数据中心（/resource/datacenter/index）
   按研发 views/Resource/DataCenter/index.vue 复刻：
     · 右上角搜索框（数据中心名称）
     · 表格四列：数据中心（名称 + 描述 + 详细地址）/ 应用系统 / 已发布 / 接入服务
       ——后三列是「大数字 + 灰标题」的统计块，列头为空，标签在单元格里
     · 工具条：新增 / 重置；行操作：编辑 / 删除（内置默认中心不可删，研发 disabled: flag == 0）
   ========================================================================== */
(function () {
  var Q = '';
  var sel = {};

  function render(host) {
    var rows = DATA_CENTERS.filter(function (d) {
      return !Q || d.n.indexOf(Q) > -1;
    });
    var h = '<div class="dc-page">'
      + '<div class="dc-search"><span class="el-input"><span class="el-input__wrapper">'
      + '<input class="el-input__inner" placeholder="请输入数据中心名称" data-dc-q value="' + esc(Q) + '">'
      + '<span class="el-input__suffix">' + sagIcon('search', 14) + '</span></span></span></div>'
      + '<div class="sag-table-toolbar"><div class="sag-table-actions-left">'
      + '<button class="el-button el-button--primary" data-add>新增</button>'
      + '<button class="el-button" data-reset>重置</button>'
      + '</div></div>'
      + '<div class="sag-table-content"><table class="el-table is-fixed-layout dc-table" style="width:100%"><colgroup>'
      + '<col><col style="width:180px"><col style="width:180px"><col style="width:180px"><col style="width:130px"></colgroup>'
      + '<thead><tr><th class="el-table__cell">数据中心</th><th class="el-table__cell"></th>'
      + '<th class="el-table__cell"></th><th class="el-table__cell"></th>'
      + '<th class="el-table__cell col-actions">操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td class="el-table__cell el-table__empty" colspan="5"><img src="assets/img/no-data.png" alt=""><div>暂无数据</div></td></tr>';
    }
    rows.forEach(function (d) {
      var isCur = d.id === window.APP_DC;
      var st = dcStat(d.id);
      h += '<tr data-dc="' + d.id + '">'
        + '<td class="el-table__cell"><div class="dc-name">' + esc(d.n)
        + (isCur ? '<span class="tag tag-blue" style="margin-left:8px">当前</span>' : '') + '</div>'
        + '<div class="dc-desc" title="' + esc(d.desc) + '">' + esc(d.desc) + '</div>'
        + '<div class="dc-addr"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">'
        + '<path d="M8 14s5-4.2 5-8A5 5 0 0 0 3 6c0 3.8 5 8 5 8z" stroke="currentColor" stroke-width="1.3"/>'
        + '<circle cx="8" cy="6" r="1.8" stroke="currentColor" stroke-width="1.3"/></svg>' + esc(d.addr) + '</div></td>'
        + statCell(st.apps, '应用系统', 'web')
        + statCell(st.pub, '已发布', 'icon-tick')
        + statCell(st.svc, '接入服务', 'network')
        + '<td class="el-table__cell col-actions">'
        + '<button class="el-button is-text" data-op="edit">编辑</button>'
        + (d.flag === 0
          ? '<button class="el-button is-text is-disabled" disabled style="color:var(--sag-color-3);cursor:not-allowed" title="内置数据中心不可删除">删除</button>'
          : '<button class="el-button is-text is-danger-text" data-op="del">删除</button>')
        + '</td></tr>';
    });
    h += '</tbody></table></div>' + UI.paginationHtml(rows.length, 1, 20) + '</div>';
    host.innerHTML = h;
    bind(host, rows);
  }

  function statCell(n, label, ic) {
    return '<td class="el-table__cell dc-stat"><div class="dc-stat-hd">'
      + '<span class="dc-stat-ic">' + sagIcon(ic, 15) + '</span>'
      + '<span class="n">' + (n || 0) + '</span></div>'
      + '<div class="t">' + label + '</div></td>';
  }

  function bind(host, rows) {
    var q = host.querySelector('[data-dc-q]');
    q.onkeydown = function (e) {
      if (e.key === 'Enter') { Q = q.value.trim(); render(host); }
    };
    host.querySelector('[data-reset]').onclick = function () { Q = ''; render(host); };
    host.querySelector('[data-add]').onclick = function () { edit(null); };

    host.onclick = function (e) {
      var op = e.target.closest('[data-op]');
      if (!op) return;
      var id = op.closest('tr').getAttribute('data-dc');
      var d = null;
      DATA_CENTERS.forEach(function (x) { if (x.id === id) d = x; });
      if (!d) return;
      if (op.getAttribute('data-op') === 'edit') { edit(d); return; }
      UI.confirm({
        title: '确认删除?', text: '删除数据中心「' + d.n + '」后，其下资源将不可见。', okText: '删除', tone: 'danger',
        onOk: function () {
          var i = DATA_CENTERS.indexOf(d);
          if (i > -1) DATA_CENTERS.splice(i, 1);
          if (window.APP_DC === d.id) { window.APP_DC = (DATA_CENTERS[0] || {}).id; notifyDc(); }
          UI.toast('删除成功', 'success');
          render(host);
        }
      });
    };
  }

  function edit(d) {
    var body = '<div class="res-form">'
      + UI.formRow('数据中心', UI.input('请输入数据中心', d ? d.n : '', 'data-f="n"'), { required: true })
      + UI.formRow('数据中心描述', UI.input('请输入数据中心描述', d ? d.desc : '', 'data-f="desc"'))
      + UI.formRow('详细地址', UI.input('请输入详细地址', d ? d.addr : '', 'data-f="addr"'))
      + '</div>';
    UI.drawer({
      title: d ? '编辑数据中心' : '新增数据中心', width: 520, body: body,
      onOk: function (box) {
        function val(k) { var i = box.querySelector('[data-f="' + k + '"] input'); return i ? i.value.trim() : ''; }
        var n = val('n');
        if (!n) { UI.toast('请输入数据中心', 'warning'); return false; }
        if (d) { d.n = n; d.desc = val('desc'); d.addr = val('addr'); }
        else DATA_CENTERS.push({ id: 'dc-' + Date.now(), n: n, desc: val('desc'), addr: val('addr'), apps: 0, pub: 0, svc: 0, flag: 1 });
        UI.toast(d ? '已保存' : '已新增', 'success');
        render(document.getElementById('pageHost'));
        notifyDc(true);
      }
    });
  }

  function notifyDc(silentRender) {
    window.dispatchEvent(new Event('dc-change'));
    if (silentRender) return;
  }

  window.PAGES['/resource/datacenter/index'] = { title: '数据中心', render: render };
  window.addEventListener('dc-change', function () {
    var r = location.hash.replace(/^#/, '').split('?')[0];
    if (r === '/resource/datacenter/index') render(document.getElementById('pageHost'));
  });
})();
