/* ==========================================================================
   系统 › AI 平台（1.8.5.0 新增）
   /system/ai/llm     LLM 服务：接入大模型服务，供分析任务选用
   /system/ai/prompt  提示词：把「应用画像怎么分析」写进配置，不再写死在引擎里
   ========================================================================== */
(function () {

  /* ============================ LLM 服务 ============================ */
  function renderLlm(host) {
    UI.list(host, {
      search: [
        { label: '服务名称', ph: '请输入名称', k: 'name' },
        { label: '状态', type: 'select', ph: '请选择状态', k: 'st', opts: ['启用', '停用'] }
      ],
      buttons: [{ name: '新增', primary: true }, { name: '删除', needSelect: true }],
      quickSearch: '搜索服务名称',
      select: true,
      fixedLayout: true,
      columns: [
        { t: '服务名称', k: 'name', w: '210px' },
        { t: '服务ID', k: 'id', w: '210px' },
        { t: '模型类型', k: 'type', w: '120px' },
        { t: '模型版本', k: 'ver', w: '190px' },
        { t: 'BASE URL', render: function (r) { return '<span class="mono ellipsis" style="display:block;max-width:300px">' + esc(r.url) + '</span>'; } },
        { t: '描述', w: '120px', render: function (r) { return r.desc ? esc(r.desc) : '—'; } },
        { t: '状态', w: '110px', render: function (r) { return UI.stCell(r.st, r.st === '启用' ? 'green' : 'gray'); } }
      ],
      rows: LLM_SERVICES,
      ops: [
        { n: '编辑', fn: function (r) { llmForm(r); } },
        {
          n: '删除', tone: 'danger', fn: function (r) {
            UI.confirm({
              title: '删除 LLM 服务', tone: 'danger', okText: '删除',
              text: '删除「' + esc(r.name) + '」后，引用它的提示词需要重新选择 LLM 服务，是否继续？',
              onOk: function () {
                LLM_SERVICES.splice(LLM_SERVICES.indexOf(r), 1);
                UI.toast('已删除', 'success'); renderLlm(host);
              }
            });
          }
        }
      ],
      onMount: function (h) {
        h.querySelector('.sag-table-actions-left .el-button--primary').onclick = function () { llmForm(null); };
      }
    });
  }

  function llmForm(r) {
    var d = r || { name: '', id: '', desc: '', type: '', ver: '', url: '', to: 10, retry: 1, times: 3 };
    UI.drawer({
      title: r ? '编辑 LLM 服务' : '新增 LLM 服务',
      width: 560,
      body:
        '<div class="sag-drawer-group-title">基本信息</div>'
        + UI.formRow('服务名称', UI.input('如 豆包-charcter-260628', d.name), { required: true })
        + UI.formRow('服务ID', UI.input('如 doubao-seed-character-260628', d.id), { required: true })
        + UI.formRow('服务描述', UI.input('选填', d.desc))
        + '<div class="sag-drawer-group-title" style="margin-top:12px">模型与接入</div>'
        + UI.formRow('模型类型', UI.select('请选择模型类型', d.type))
        + UI.formRow('模型版本', UI.input('如 deepseek-v4-flash', d.ver), { required: true })
        + UI.formRow('BASE URL', UI.input('https://', d.url), { required: true })
        + UI.formRow('API KEY', UI.input(r ? '编辑时不回显明文，留空表示不修改' : '请输入 API KEY'), { required: !r })
        + UI.formRow('请求头', UI.input('可选，如 Authorization: Bearer xxx'))
        + '<div class="sag-drawer-group-title" style="margin-top:12px">调用控制</div>'
        + UI.formRow('超时时间', UI.input('', String(d.to)), { help: '单位：秒。超时后按重试次数重试。' })
        + UI.formRow('重试间隔', UI.input('', String(d.retry)), { help: '单位：秒。' })
        + UI.formRow('重试次数', UI.input('', String(d.times))),
      onOk: function (box) {
        var ins = box.querySelectorAll('input.el-input__inner');
        if (!ins[0].value.trim()) { UI.toast('请填写服务名称', 'error'); return false; }
        if (!ins[1].value.trim()) { UI.toast('请填写服务ID', 'error'); return false; }
        if (r) { r.name = ins[0].value; r.id = ins[1].value; UI.toast('已保存', 'success'); }
        else {
          LLM_SERVICES.unshift({
            name: ins[0].value, id: ins[1].value, desc: ins[2].value, type: 'deepseek', ver: ins[4].value || '—',
            url: ins[5].value || '—', st: '启用', to: 10, retry: 1, times: 3
          });
          UI.toast('已新增', 'success');
        }
        renderLlm(document.getElementById('pageHost'));
      }
    });
  }

  /* ============================ 提示词 ============================ */
  /* LLM 下拉不写死：选项直接取「LLM 服务」里已启用的模型（name（ver）），增删服务后这里跟着变 */
  function llmOpts(cur) {
    var arr = (window.LLM_SERVICES || [])
      .filter(function (s) { return s.st !== '停用'; })
      .map(function (s) { return s.name + '（' + s.ver + '）'; });
    if (cur && arr.indexOf(cur) < 0) arr.push(cur);
    return arr;
  }
  var ENTITIES = ['应用', '用户', '终端', 'API'];
  var TYPES = ['应用画像', '异常行为分析', '访问意图识别'];

  /* 可点下拉：data-opts 挂选项，选中值写回 dataset.value（与页面里的静态 select 同一套交互） */
  function optSelect(id, ph, val, opts) {
    var v = val || '';
    return '<span class="el-select" id="' + id + '" data-value="' + esc(v) + '"'
      + ' data-opts=\'' + JSON.stringify(opts).replace(/'/g, '&#39;') + '\'>'
      + '<span class="el-select__wrapper"><span class="el-select__placeholder' + (v ? ' has-value' : '') + '">'
      + esc(v || ph) + '</span><span class="el-select__suffix">' + sagIcon('arrow_down', 12) + '</span></span></span>';
  }
  var VAR_HINT = ['${appName}', '${appId}', '${startTime}', '${endTime}', '${reqCount}', '${clusters}'];

  function hl(tpl) {
    return esc(tpl).replace(/\$\{([^}]+)\}/g, '<em class="pm-var">${$1}</em>');
  }

  function renderPrompt(host) {
    UI.list(host, {
      search: [
        { label: '分析实体', type: 'select', ph: '请选择分析实体', k: 'entity', opts: ['应用', '用户'] },
        { label: '分析类型', type: 'select', ph: '请选择分析类型', k: 'type', opts: ['应用画像', '异常行为分析'] },
        { label: '名称', ph: '请输入提示词名称', k: 'name' }
      ],
      buttons: [{ name: '新增', primary: true }],
      select: true,
      fixedLayout: true,
      columns: [
        {
          t: '提示词名称', w: '300px', render: function (r) {
            return esc(r.name) + (r.builtin ? '<span class="badge-builtin">内置</span>' : '');
          }
        },
        { t: '分析实体', k: 'entity', w: '140px' },
        { t: '分析类型', k: 'type', w: '160px' },
        { t: 'LLM 服务', k: 'llm' },
        { t: '状态', w: '110px', render: function (r) { return UI.stCell(r.on, r.on === '启用' ? 'green' : 'gray'); } }
      ],
      rows: PROMPTS,
      ops: [
        { n: '编辑', fn: function (r) { promptForm(r); } },
        {
          n: '复制', fn: function (r) {
            PROMPTS.push({ name: r.name + ' - 副本', entity: r.entity, type: r.type, llm: r.llm, on: '停用', builtin: false, desc: r.desc, tpl: r.tpl });
            UI.toast('已复制，副本默认停用', 'success'); renderPrompt(host);
          }
        },
        {
          n: '删除', tone: 'danger', fn: function (r) {
            if (r.builtin) { UI.toast('内置提示词不可删除，可复制后修改', 'warning'); return; }
            UI.confirm({
              title: '确认删除', tone: 'danger', okText: '删除',
              text: '删除后使用该提示词的分析任务将无法执行，是否继续？',
              onOk: function () { PROMPTS.splice(PROMPTS.indexOf(r), 1); UI.toast('已删除', 'success'); renderPrompt(host); }
            });
          }
        }
      ],
      onMount: function (h) {
        h.querySelector('.sag-table-actions-left .el-button--primary').onclick = function () { promptForm(null); };
      }
    });
  }

  function promptForm(r) {
    var first = (llmOpts()[0] || '');
    var d = r || { name: '', entity: '应用', type: '应用画像', llm: first, desc: '', tpl: '', on: '启用' };
    UI.drawer({
      title: r ? '编辑提示词' : '新增提示词',
      width: 640,
      body:
        '<div class="sag-drawer-group-title">基本信息</div>'
        + UI.formRow('提示词名称', '<span class="el-input"><span class="el-input__wrapper"><input class="el-input__inner" maxlength="128" placeholder="请输入提示词名称" value="' + esc(d.name) + '"><span class="el-input__suffix"><span class="pm-count" data-cnt="name">' + d.name.length + '/128</span></span></span></span>', { required: true })
        + UI.formRow('分析实体', optSelect('pmEntity', '请选择分析实体', d.entity, ENTITIES), { required: true })
        + UI.formRow('分析类型', optSelect('pmType', '请选择分析类型', d.type, TYPES), { required: true, tip: '分析类型决定有哪些可用变量，也决定应用画像设置里能选到哪条提示词。' })
        + UI.formRow('描述', '<span class="el-textarea pm-textarea-wrap"><textarea class="el-textarea__inner" rows="3" maxlength="512" placeholder="请输入提示词描述" data-desc>' + esc(d.desc) + '</textarea><span class="pm-cnt" data-cnt="desc">' + d.desc.length + '/512</span></span>')
        + '<div class="sag-drawer-group-title" style="margin-top:12px">提示词配置</div>'
        + UI.formRow('LLM 服务', optSelect('pmLlm', '请选择 LLM 服务', d.llm, llmOpts(d.llm)), { required: true, tip: '选项来自「系统 → AI 平台 → LLM 服务」里已启用的模型。' })
        + UI.formRow('提示词模板',
          '<div class="pm-tabs"><span class="on" data-ptab="0">编辑源码</span><span data-ptab="1">预览</span></div>'
          + '<div data-pane="0"><span class="el-textarea"><textarea class="el-textarea__inner pm-code" rows="13" placeholder="可使用 ${变量名} 插入变量" data-tpl>' + esc(d.tpl) + '</textarea></span></div>'
          + '<div data-pane="1" style="display:none"><div class="pm-prev" data-prev>' + (d.tpl ? hl(d.tpl) : '<span style="color:var(--sag-color-4)">还没有内容</span>') + '</div></div>'
          + '<div class="pm-varhint">可用变量：' + VAR_HINT.map(function (v) { return '<code>' + v + '</code>'; }).join('') + '</div>',
          { required: true }),
      onOk: function (box) {
        var name = box.querySelector('input.el-input__inner').value.trim();
        var tpl = box.querySelector('[data-tpl]').value;
        var pick = function (id, dft) {
          var el = box.querySelector('#' + id);
          return (el && el.dataset.value) || dft || '';
        };
        var entity = pick('pmEntity', '应用');
        var type = pick('pmType', '应用画像');
        var llm = pick('pmLlm', llmOpts()[0]);
        if (!name) { UI.toast('请填写提示词名称', 'error'); return false; }
        if (!tpl.trim()) { UI.toast('提示词模板不能为空', 'error'); return false; }
        if (!llm) { UI.toast('请选择 LLM 服务', 'error'); return false; }
        var desc = box.querySelector('[data-desc]').value;
        if (r) {
          r.name = name; r.tpl = tpl; r.desc = desc;
          r.entity = entity; r.type = type; r.llm = llm;
          UI.toast('已保存', 'success');
        } else {
          PROMPTS.unshift({
            name: name, entity: entity, type: type, llm: llm, on: '启用', builtin: false,
            desc: desc, tpl: tpl
          });
          UI.toast('已新增', 'success');
        }
        renderPrompt(document.getElementById('pageHost'));
      },
      onMount: function (box) {
        var ta = box.querySelector('input.el-input__inner');
        ta.oninput = function () { box.querySelector('[data-cnt="name"]').textContent = ta.value.length + '/128'; };
        var ds = box.querySelector('[data-desc]');
        ds.oninput = function () { box.querySelector('[data-cnt="desc"]').textContent = ds.value.length + '/512'; };
        var tp = box.querySelector('[data-tpl]');
        box.querySelectorAll('[data-ptab]').forEach(function (tab) {
          tab.onclick = function () {
            var k = tab.getAttribute('data-ptab');
            box.querySelectorAll('[data-ptab]').forEach(function (t) { t.classList.toggle('on', t === tab); });
            box.querySelector('[data-pane="0"]').style.display = k === '0' ? '' : 'none';
            box.querySelector('[data-pane="1"]').style.display = k === '1' ? '' : 'none';
            if (k === '1') {
              var pv = box.querySelector('[data-prev]');
              pv.innerHTML = tp.value ? hl(tp.value) : '<span style="color:var(--sag-color-4)">还没有内容</span>';
            }
          };
        });
      }
    });
  }

  window.PAGES['/system/ai/llm'] = { title: 'LLM 服务', render: renderLlm };
  window.PAGES['/system/ai/prompt'] = { title: '提示词', render: renderPrompt };
})();
