/* ==========================================================================
   ZTNA 管控台原型 · 外壳
   菜单树：1.8.4.0 router/{home,terminal,network,resource,strategy,audit,system}.ts
   壳层结构：1.8.4.0 views/Main/index.vue + TopNavBar.vue + TagsNavBar.vue
   ========================================================================== */

var MODULES = [
  { key: 'home', name: '首页', icon: 'dashboard', menus: [
    { name: '系统监视', icon: 'dashboard', route: '/home/system/index' },
    { name: '运维监视', icon: 'monitor', route: '/home/devops/index' },
    { group: '资源监视', icon: 'icon-resource-monitor', items: [
      { name: '数据中心', route: '/home/resource/data_center' },
      { name: 'API监视', route: '/home/resource/api' } ] }
  ]},
  { key: 'terminal', name: '终端', icon: 'icon-terminal-manage', menus: [
    { name: '在线用户', icon: 'people', route: '/terminal/user/index' },
    { name: '在线设备', icon: 'online', route: '/terminal/online-device/index' },
    { group: '终端管理', icon: 'icon-terminal-manage', items: [
      { name: '终端设备', route: '/terminal/manage/device' },
      { name: '终端分组', route: '/terminal/manage/group' },
      { name: '终端注册', route: '/terminal/manage/register' } ] },
    { group: '终端安全', icon: 'safety', items: [
      { name: '认证策略', route: '/terminal/security/auth' },
      { name: '流量限速', route: '/terminal/security/rate_limit' },
      { name: '基线策略', route: '/terminal/security/check' },
      { name: '应用合规', route: '/terminal/security/app_check' },
      { name: 'SPA策略', route: '/terminal/security/agent_spa' } ] },
    { group: '客户端', icon: 'client', items: [
      { name: '客户端版本', route: '/terminal/client/version' } ] }
  ]},
  { key: 'network', name: '网络', icon: 'network', menus: [
    { group: '设备管理', icon: 'icon-device-manage', items: [
      { name: '控制器', route: '/network/device/control' },
      { name: '网关集群', route: '/network/device/colony' },
      { name: '策略引擎', route: '/network/device/strategy' },
      { name: '日志服务', route: '/network/device/log' },
      { name: '设备证书', route: '/network/device/cert' } ] },
    { group: '网络管理', icon: 'icon-network-manage', items: [
      { name: 'SDP服务', route: '/network/manage/sdp' },
      { name: '虚拟网络', route: '/network/manage/virtual' },
      { name: '终端网络', route: '/network/manage/agent_work' },
      { name: '防火墙', route: '/network/manage/firewall' },
      { name: 'SDP代理', route: '/network/manage/sdp_proxy' } ] }
  ]},
  { key: 'resource', name: '资源', icon: 'web', menus: [
    /* 数据中心放在资源菜单首位：它是四类应用（Web/邮件/网络资源/MCP）的列表上下文，
       这里只做「当前数据中心」下拉切换，切换后联动刷新各应用列表。
       数据中心管理页放在下方「基础配置」分组里进入。 */
    { bare: true, items: [
      { name: '数据中心', icon: 'icon-basic-settings', route: '/resource/datacenter/index', dcSwitch: true } ] },
    { bare: true, items: [
      { name: 'Web应用', icon: 'web', route: '/resource/application/system' },
      { name: '邮件系统', icon: 'email', route: '/resource/application/mail' },
      { name: '网络资源', icon: 'web-net', route: '/resource/application/net' },
      { name: 'MCP服务', icon: 'icon-resource-push', route: '/resource/application/mcp' },
      { name: 'API资源', icon: 'API_invocations', route: '/resource/application/api' } ] },
    { group: '资源发布', icon: 'icon-resource-push', items: [
      { name: '应用发布', route: '/resource/publish/index' },
      { name: '应用画像', route: '/resource/publish/profile' },
      { name: 'API授权', route: '/resource/resource/api' } ] },
    { group: '基础配置', icon: 'icon-basic-settings', items: [
      { name: '应用证书', route: '/resource/application/certificate' },
      { name: '数据中心', route: '/resource/datacenter/index' } ] }
  ]},
  { key: 'strategy', name: '安全', icon: 'safety', menus: [
    { group: '网络控制', icon: 'icon-network-control', items: [
      { name: 'IP策略', route: '/strategy/network/ip' },
      { name: '智能IP封禁', route: '/strategy/network/risk_ip' } ] },
    { group: '身份安全', icon: 'icon-identity-safety', items: [
      { name: '用户认证', route: '/strategy/identity/auth' },
      { name: '智能体认证', route: '/strategy/identity/agent' } ] },
    { group: '数据安全', icon: 'icon-data-security', items: [
      { name: '页面安全', route: '/strategy/data/watermark' },
      { name: '数据脱敏', route: '/strategy/data/masking' } ] },
    { group: '流量安全', icon: 'icon-traffic-security', items: [
      { name: 'WAF防护', route: '/strategy/flow/waf' },
      { name: 'CC防护', route: '/strategy/flow/cc' },
      { name: '熔断保护', route: '/strategy/flow/fusing' } ] }
  ]},
  { key: 'audit', name: '审计', icon: 'log', menus: [
    { name: '告警中心', icon: 'alarm', route: '/audit/alarm/index' },
    { group: '安全日志', icon: 'icon-security-log', items: [
      { name: '攻击防御', route: '/audit/safety/security' },
      { name: '数据脱敏', route: '/audit/safety/data_masking' } ] },
    { group: '鉴权记录', icon: 'user-login', items: [
      { name: '终端鉴权', route: '/audit/auth/terminal' },
      { name: '用户鉴权', route: '/audit/auth/user' },
      { name: '策略鉴权', route: '/audit/auth/strategy' } ] },
    { group: '会话记录', icon: 'list', items: [
      { name: '终端会话', route: '/audit/session/terminal' },
      { name: '用户会话', route: '/audit/session/user' } ] },
    { group: '日志审计', icon: 'log', items: [
      { name: '操作日志', route: '/audit/flow/operation' },
      { name: '应用访问记录', route: '/audit/flow/application' },
      { name: '邮件发送记录', route: '/audit/flow/mail_send' },
      { name: '邮件接收记录', route: '/audit/flow/mail_receive' },
      { name: 'API调用记录', route: '/audit/flow/api' },
      { name: 'MCP访问记录', route: '/audit/flow/mcp' } ] }
  ]},
  { key: 'system', name: '系统', icon: 'system', menus: [
    { group: '操作员', icon: 'operator', items: [
      { name: '操作员管理', route: '/system/operator/operator-manage' },
      { name: '角色管理', route: '/system/operator/role-manage' },
      { name: '分权管理', route: '/system/operator/manage_org' } ] },
    { group: '配置中心', icon: 'icon-basic-settings', items: [
      { name: '消息通知', route: '/system/setting/notify' },
      { name: '密钥管理', route: '/system/setting/secret' },
      { name: '系统参数', route: '/system/setting/integration' },
      { name: '快捷访问', route: '/system/quick-access/index' },
      { name: '页面定制', route: '/system/setting/page' },
      { name: '产品许可', route: '/system/license/index' } ] },
    { group: 'AI 平台', icon: 'skill', items: [
      { name: 'LLM 服务', route: '/system/ai/llm' },
      { name: '提示词', route: '/system/ai/prompt' } ] }
  ]}
];

/* 页面注册表：键为路由，值为 { title, render(el) } */
window.PAGES = window.PAGES || {};

/* 当前登录用户：登录页写入 sessionStorage；顶栏显示名与角色按演示用户表同步的用户数据 */
var DEMO_CURRENT = (function () {
  try { return JSON.parse(sessionStorage.getItem('sag-demo-user') || 'null'); } catch (e) { return null; }
})();
function demoUserByName(n) {
  var list = window.DEMO_USERS || [];
  var k = String(n || '').trim().toLowerCase();
  for (var i = 0; i < list.length; i++) {
    if (String(list[i].username || '').trim().toLowerCase() === k) return list[i];
  }
  return null;
}
var APP_USER = (function () {
  var u = (DEMO_CURRENT && DEMO_CURRENT.username) ? DEMO_CURRENT : (demoUserByName('demo55') || {});
  return {
    username: u.username || 'demo55',
    name: u.name || '演示用户55',
    role: u.role || '安全管理员'
  };
})();
var APP = {
  module: 'home',
  route: '',
  openSub: {},          /* 展开的菜单组 */
  tabs: [],             /* 已打开标签 [{route,title}] */
  collapse: false,
  /* 顶栏用户与语言状态：TopNavBar.vue userStore.user_name / LangSwitch */
  user: { name: APP_USER.name, role: APP_USER.role },
  lang: (function () {
    try { return localStorage.getItem('sag-locale') || 'zh-CN'; } catch (e) { return 'zh-CN'; }
  })()
};
var LANG_OPTIONS = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' }
];

/* ---------------------------- 工具 ---------------------------- */
function routeTitle(route) {
  for (var i = 0; i < MODULES.length; i++) {
    var ms = MODULES[i].menus;
    for (var j = 0; j < ms.length; j++) {
      var m = ms[j];
      if (m.route === route) return m.name;
      if (m.items) for (var k = 0; k < m.items.length; k++) {
        if (m.items[k].route === route && !m.items[k].dcSwitch) return m.items[k].name;
      }
    }
  }
  return '未命名页面';
}
function hashPath() {
  /* hash 里可能带查询串（如 ?app=spcconsole），路由只认路径部分 */
  return location.hash.replace(/^#/, '').split('?')[0];
}
function moduleOf(route) {
  for (var i = 0; i < MODULES.length; i++) {
    var ms = MODULES[i].menus;
    for (var j = 0; j < ms.length; j++) {
      var m = ms[j];
      if (m.route === route) return MODULES[i].key;
      if (m.items) for (var k = 0; k < m.items.length; k++) if (m.items[k].route === route) return MODULES[i].key;
    }
  }
  return 'home';
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}

/* ---------------------------- 顶栏 ---------------------------- */
function renderTopNav() {
  var h = '<div class="top-nav"><div class="top-nav-left">'
    + '<div class="top-nav-brand" title="SAG 零信任安全服务平台 V1.8.5.0">'
    + '<img class="logo" src="assets/img/logo.svg" alt="SAG">'
    + '<span class="title">零信任安全服务平台</span></div>'
    + '<div class="top-nav-menus">';
  MODULES.forEach(function (m) {
    h += '<div class="top-nav-item' + (m.key === APP.module ? ' is-active' : '') + '" data-mod="' + m.key + '">' + esc(m.name) + '</div>';
  });
  h += '</div></div><div class="top-nav-right">'
    /* 顺序对齐 TopNavBar.vue：LangSwitch → 快捷访问 → 用户 */
    + '<span class="top-nav-lang" data-top-lang title="切换语言"><span class="lang-label">' + esc(langLabel(APP.lang)) + '</span>' + sagIcon('arrow_down', 12) + '</span>'
    + '<span class="top-nav-icon" data-top-quick title="快捷访问">' + sagIcon('icon-quick-access', 20) + '</span>'
    + '<span class="top-nav-user" data-top-user>' + sagIcon('user', 26) + '<span>' + esc(APP.user.name) + '</span>' + sagIcon('arrow_down', 12) + '</span>'
    + '</div></div>';
  return h;
}

/* ---------------------------- 顶栏浮层（对齐 TopNavBar.vue） ---------------------------- */
function langLabel(v) {
  for (var i = 0; i < LANG_OPTIONS.length; i++) if (LANG_OPTIONS[i].value === v) return LANG_OPTIONS[i].label;
  return v;
}
function closeTopPop() {
  var old = document.querySelector('.top-pop');
  if (old) old.remove();
}
function openTopPop(kind, anchor, html) {
  closeTopPop();
  var pop = document.createElement('div');
  pop.className = 'top-pop ' + kind + '-pop';
  pop.setAttribute('data-top-pop', kind);
  pop.innerHTML = html;
  document.body.appendChild(pop);
  var r = anchor.getBoundingClientRect();
  var w = pop.offsetWidth;
  pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
  pop.style.top = (r.bottom + 8) + 'px';
  return pop;
}
/* 快捷访问：quickAccessStore.enabledList（原型取 SYS_QUICK 中 on=1 的项） */
function quickAccessHtml() {
  var list = (window.SYS_QUICK || []).filter(function (q) { return q.on; });
  var items = list.map(function (q) {
    var img = q.img_content
      ? '<img class="icon" src="' + esc(q.img_content) + '" alt="">'
      : '<span class="icon icon-letter">' + esc(String(q.name || '').charAt(0)) + '</span>';
    return '<div class="icon-box" data-quick-url="' + esc(q.url) + '" title="' + esc(q.name) + '">'
      + img + '<p>' + esc(q.name) + '</p></div>';
  }).join('');
  return '<div class="quick-access"><div class="top"><p>零信任安全中心</p><p>点击进入其他安全管控台</p></div>'
    + '<div class="content">' + items + '</div></div>';
}
function openQuickPop(anchor) {
  /* v-if="quickAccessStore.enabledList.length"：没有启用项不出浮层 */
  if (!(window.SYS_QUICK || []).some(function (q) { return q.on; })) return;
  openTopPop('quick', anchor, quickAccessHtml());
}
function openLangPop(anchor) {
  var html = '<div class="lang-menu">' + LANG_OPTIONS.map(function (o) {
    return '<div class="lang-item' + (o.value === APP.lang ? ' is-disabled' : '') + '" data-lang="' + o.value + '">'
      + esc(o.label) + '</div>';
  }).join('') + '</div>';
  openTopPop('lang', anchor, html);
}
function openUserPop(anchor) {
  var html = '<div class="sag-user-menu-manage">'
    + '<div class="title-menu-name-board">'
    + '<span class="u-avatar">' + sagIcon('user', 52) + '</span>'
    + '<div class="u-info"><div class="u-name">' + esc(APP.user.name) + '</div>'
    + '<div class="u-role">' + esc(APP.user.role) + '</div></div></div>'
    + '<div class="menu-item" data-user-act="reset">' + sagIcon('icon-modify-pass', 16) + '<span>修改密码</span></div>'
    + '<div class="menu-item" data-user-act="logout">' + sagIcon('icon-logout', 16) + '<span>退出系统</span></div>'
    + '</div>';
  openTopPop('user', anchor, html);
}

/* 修改密码弹窗（ResetPwd.vue：用户名 / 旧密码 / 新密码 / 确认密码） */
function openResetPwd() {
  closeTopPop();
  function field(label, key, ph, required, disabled) {
    return '<div class="el-form-item' + (required ? ' is-required' : '') + '" data-rp-row="' + key + '">'
      + '<label class="el-form-item__label">' + esc(label) + '</label>'
      + '<div class="el-form-item__content"><span class="el-input rp-input' + (disabled ? ' is-disabled' : '') + '">'
      + '<span class="el-input__wrapper"><input class="el-input__inner" type="' + (key === 'name' ? 'text' : 'password') + '" data-rp="' + key + '"'
      + ' placeholder="' + esc(ph) + '" value="' + esc(key === 'name' ? APP.user.name : '') + '"' + (disabled ? ' disabled' : '') + '>'
      + (key === 'name' ? '' : '<span class="rp-eye" data-rp-eye="' + key + '" title="显示密码">' + sagIcon('eye', 14) + '</span>')
      + '</span></span><div class="el-form-item__error"></div></div></div>';
  }
  var body = '<div class="rp-dialog">'
    + field('用户名', 'name', '', false, true)
    + field('旧密码', 'old_pwd', '请输入旧密码', true, false)
    + field('新密码', 'user_pwd', '请输入新密码', true, false)
    + field('确认密码', 'user_pwd1', '请再次输入新密码', true, false)
    + '</div>';
  UI.dialog({
    title: '修改密码', width: 500, body: body,
    footer: '<button class="el-button" data-act="cancel">取消</button>'
      + '<button class="el-button el-button--primary" data-act="ok">确定</button>',
    onMount: function (box) {
      /* 研发 @input：去掉中文与首尾空白 */
      box.querySelectorAll('[data-rp]').forEach(function (el) {
        if (el.disabled) return;
        el.addEventListener('input', function () {
          var clean = el.value.replace(/[\u4e00-\u9fa5]|(^\s+)|(\s+$)/gi, '');
          if (clean !== el.value) el.value = clean;
          el.closest('.el-form-item').classList.remove('is-error');
          var err = el.closest('.el-form-item').querySelector('.el-form-item__error');
          if (err) err.textContent = '';
        });
      });
      /* show-password：眼睛图标切换明文/密文 */
      box.querySelectorAll('[data-rp-eye]').forEach(function (b) {
        b.onclick = function () {
          var inp = box.querySelector('[data-rp="' + b.getAttribute('data-rp-eye') + '"]');
          inp.type = inp.type === 'password' ? 'text' : 'password';
        };
      });
    },
    onOk: function (box, close) {
      var v = {};
      box.querySelectorAll('[data-rp]').forEach(function (el) { v[el.getAttribute('data-rp')] = el.value; });
      function err(key, msg) {
        var row = box.querySelector('[data-rp-row="' + key + '"]');
        if (!row) return;
        row.classList.add('is-error');
        row.querySelector('.el-form-item__error').textContent = msg;
      }
      box.querySelectorAll('.el-form-item').forEach(function (r) { r.classList.remove('is-error'); r.querySelector('.el-form-item__error').textContent = ''; });
      var bad = false;
      if (!v.old_pwd) { err('old_pwd', '请输入旧密码'); bad = true; }
      var regs = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^a-zA-Z\d])[\u0021-\u007E]{8,20}$/;
      if (!v.user_pwd) { err('user_pwd', '请输入新密码'); bad = true; }
      else if (!regs.test(v.user_pwd)) { err('user_pwd', '请输入8-20位字符且必须由字母、数字和特殊字符组成'); bad = true; }
      else if (v.user_pwd === v.old_pwd) { err('user_pwd', '新密码不能与旧密码相同'); bad = true; }
      if (!v.user_pwd1) { err('user_pwd1', '请再次输入新密码'); bad = true; }
      else if (v.user_pwd1 !== v.user_pwd) { err('user_pwd1', '两次输入的密码不一致'); bad = true; }
      if (bad) return false;
      UI.toast('密码修改成功，3秒后跳转到登录页！', 'success');
      close();
      setTimeout(function () { location.href = 'login.html'; }, 3000);
      return false;
    }
  });
}
function doLogout() {
  closeTopPop();
  UI.confirm({
    title: '提示', text: '确定退出吗？', okText: '确定',
    onOk: function () { location.href = 'login.html'; }
  });
}

/* ---------------------------- 侧栏 ---------------------------- */
function renderSider() {
  var mod = MODULES.filter(function (m) { return m.key === APP.module; })[0];
  var h = '<div class="sag-menu">';
  mod.menus.forEach(function (m, gi) {
    if (m.bare) {
      m.items.forEach(function (it) {
        h += menuItemHtml(it, true);
      });
      return;
    }
    if (m.group) {
      var open = APP.openSub[APP.module + ':' + gi] !== false;
      var inner = '';
      m.items.forEach(function (it) { inner += menuItemHtml(it, false); });
      var groupActive = m.items.some(function (it) { return it.route === APP.route; });
      h += '<div class="sag-sub' + (open ? ' is-open' : '') + '" data-sub="' + gi + '">'
        + '<div class="sag-sub-title' + (groupActive && !open ? ' is-active' : '') + '">'
        + sagIcon(m.icon, 18) + '<span class="label">' + esc(m.group) + '</span>'
        + '<span class="arrow">' + sagIcon('arrow_down', 12) + '</span></div>'
        + '<div class="sag-sub-body">' + inner + '</div></div>';
      return;
    }
    h += menuItemHtml(m, true);
  });
  h += '</div>';
  h += '<div class="menu-collapse"><div class="line"></div><div class="inner">'
    + sagIcon(APP.collapse ? 'icon-unfold' : 'icon-fold', 16)
    + '<span class="txt">收起菜单</span></div></div>';
  return h;
}
function menuItemHtml(it, withIcon) {
  var active = it.route === APP.route;
  /* 数据中心下拉项在研发里挂了 options（Main/index.vue），显示成「当前数据中心 + 下拉」，
     这里只负责切换当前数据中心并联动应用列表；管理入口在「基础配置 › 数据中心」 */
  if (it.dcSwitch) {
    return '<div class="sag-menu-item is-dc' + (active ? ' is-active' : '') + '" data-dc-menu="1" data-route="' + it.route + '" title="切换数据中心">'
      + (withIcon && it.icon ? sagIcon(it.icon, 18) : '')
      + '<span class="label">' + esc(curDc().n) + '</span>'
      + '<span class="dc-caret">' + sagIcon('arrow_down', 12) + '</span></div>';
  }
  return '<div class="sag-menu-item' + (active ? ' is-active' : '') + '" data-route="' + it.route + '" title="' + esc(it.name) + '">'
    + (withIcon && it.icon ? sagIcon(it.icon, 18) : '')
    + '<span class="label">' + esc(it.name) + '</span></div>';
}

/* ---------------------------- 数据中心切换 ----------------------------
   口径：views/Main/index.vue handleSidebarMenuChange / handleOptionChange
   切换后 userStore.select_data_center 变，所有资源类列表按新 data_center_id 重新取数。 */
function openDcMenu(anchor) {
  var old = document.querySelector('.dc-menu-pop');
  if (old) old.remove();
  var pop = document.createElement('div');
  pop.className = 'dc-menu-pop';
  /* 计数不再写死在 DATA_CENTERS 里：统一走 dcStat（四类应用按 dc 分组） */
  var cnt = function (id) { return dcStat(id).apps; };
  pop.innerHTML = '<div class="dc-pop-hd">切换数据中心</div>'
    + DATA_CENTERS.map(function (d) {
      return '<div class="dc-opt' + (d.id === window.APP_DC ? ' is-on' : '') + '" data-dc="' + d.id + '">'
        + '<span class="nm">' + esc(d.n) + '</span>'
        + (d.id === window.APP_DC ? '<span class="mk">当前</span>' : '')
        + '<span class="ct">' + cnt(d.id) + ' 应用</span></div>';
    }).join('');
  document.body.appendChild(pop);
  var r = anchor.getBoundingClientRect();
  var pw = pop.offsetWidth;
  pop.style.left = Math.min(window.innerWidth - pw - 12, r.right + 8) + 'px';
  pop.style.top = Math.min(window.innerHeight - pop.offsetHeight - 12, r.top) + 'px';
  pop.addEventListener('click', function (ev) {
    var o = ev.target.closest('[data-dc]');
    if (o) { setDc(o.getAttribute('data-dc')); pop.remove(); }
  });
  setTimeout(function () {
    document.addEventListener('click', function off(ev) {
      if (!pop.contains(ev.target) && !anchor.contains(ev.target)) {
        pop.remove(); document.removeEventListener('click', off);
      }
    });
  }, 0);
}
function setDc(id) {
  if (!id || window.APP_DC === id) return;
  window.APP_DC = id;
  window.dispatchEvent(new Event('dc-change'));
  paintShell();
}


/* ---------------------------- 标签 ---------------------------- */
function renderTags() {
  var h = '<div class="tags-view">';
  APP.tabs.forEach(function (t, i) {
    h += '<span class="route-tag' + (t.route === APP.route ? ' is-active' : '') + '" data-tab="' + t.route + '">'
      + esc(t.title)
      + (i === 0 ? '' : '<i class="close" data-close="' + t.route + '">×</i>')
      + '</span>';
  });
  return h + '</div>';
}

/* ---------------------------- 渲染 ---------------------------- */
function paintShell() {
  document.getElementById('app').innerHTML =
    '<div class="home-app">'
    + '<div class="home-header" id="topNav">' + renderTopNav() + '</div>'
    + '<div class="app-body">'
    + '<div class="navbar-right' + (APP.collapse ? ' is-collapse' : '') + '" id="sider">' + renderSider() + '</div>'
    + '<div class="app-main">'
    + '<div class="tags-view-container" id="tagsBar">' + renderTags() + '</div>'
    + '<div class="app-container" id="pageHost"></div>'
    + '</div></div></div>';
  renderPage();
}

function renderPage() {
  var host = document.getElementById('pageHost');
  var page = window.PAGES[APP.route];
  host.scrollTop = 0;
  if (!page) {
    host.innerHTML = placeholderHtml(APP.route);
    return;
  }
  host.classList.toggle('no-pad', !!page.noPad);
  host.innerHTML = '';
  page.render(host);
}

function placeholderHtml(route) {
  var note = /^\/resource\//.test(route)
    ? '资源模块已按 1.8.4.0 源码还原：Web应用 / 邮件系统 / 网络资源 / MCP服务 / 应用画像 / 数据中心；其余资源页面与其它模块按批次继续还原。'
    : '本页尚未按 1.8.4.0 源码还原，按模块分批推进；覆盖度清单见 1.8.4_覆盖度清单.md。';
  return '<div class="empty-block">'
    + '<img src="assets/img/no-data.png" alt="">'
    + '<div style="font-size:15px;color:var(--sag-color-6)">该页面尚未按 1.8.4.0 源码还原</div>'
    + '<div>' + esc(route) + '</div>'
    + '<div style="font-size:12px;max-width:520px;text-align:center;line-height:20px">' + note + '</div>'
    + '</div>';
}

/* ---------------------------- 路由 ---------------------------- */
function goRoute(route, opts) {
  if (!route) return;
  opts = opts || {};
  closeTopPop();
  var mod = moduleOf(route);
  APP.module = mod;
  APP.route = route;
  /* 打开所在分组 */
  var m = MODULES.filter(function (x) { return x.key === mod; })[0];
  m.menus.forEach(function (mm, gi) {
    if (mm.items && mm.items.some(function (it) { return it.route === route; })) {
      APP.openSub[mod + ':' + gi] = true;
    }
  });
  if (!APP.tabs.some(function (t) { return t.route === route; })) {
    APP.tabs.push({ route: route, title: routeTitle(route) });
  }
  if (hashPath() !== route) history.replaceState(null, '', '#' + route);
  paintShell();
}

window.addEventListener('hashchange', function () {
  var r = hashPath();
  if (r && r !== APP.route) goRoute(r);
});

/* ---------------------------- 事件 ---------------------------- */
document.addEventListener('click', function (e) {
  var t = e.target;
  var mod = t.closest ? t.closest('.top-nav-item') : null;
  if (mod) { switchModule(mod.getAttribute('data-mod')); return; }

  /* ---------- 顶栏：语言 / 快捷访问 / 用户 ---------- */
  var topLang = t.closest ? t.closest('[data-top-lang]') : null;
  if (topLang) {
    var oldL = document.querySelector('.top-pop.lang-pop');
    if (oldL) oldL.remove(); else openLangPop(topLang);
    return;
  }
  var langItem = t.closest ? t.closest('.lang-item') : null;
  if (langItem) {
    if (langItem.classList.contains('is-disabled')) return;
    var lang = langItem.getAttribute('data-lang');
    if (lang === APP.lang) return;
    APP.lang = lang;
    try { localStorage.setItem('sag-locale', lang); } catch (err) {}
    var lbl = document.querySelector('.top-nav-lang .lang-label');
    if (lbl) lbl.textContent = langLabel(lang);
    closeTopPop();
    UI.toast(lang === 'en-US' ? 'Language switched successfully' : '语言切换成功', 'success');
    return;
  }
  var topQuick = t.closest ? t.closest('[data-top-quick]') : null;
  if (topQuick) {
    var oldQ = document.querySelector('.top-pop.quick-pop');
    if (oldQ) oldQ.remove(); else openQuickPop(topQuick);
    return;
  }
  var quickItem = t.closest ? t.closest('[data-quick-url]') : null;
  if (quickItem) {
    var url = quickItem.getAttribute('data-quick-url');
    closeTopPop();
    if (url) window.open(url, '_blank');
    return;
  }
  var topUser = t.closest ? t.closest('[data-top-user]') : null;
  if (topUser) {
    var oldU = document.querySelector('.top-pop.user-pop');
    if (oldU) oldU.remove(); else openUserPop(topUser);
    return;
  }
  var userAct = t.closest ? t.closest('[data-user-act]') : null;
  if (userAct) {
    var act = userAct.getAttribute('data-user-act');
    if (act === 'reset') openResetPwd();
    else if (act === 'logout') doLogout();
    return;
  }
  /* 点浮层空白不关闭，点外面关闭 */
  if (!(t.closest && t.closest('.top-pop'))) closeTopPop();

  var dcMenu = t.closest ? t.closest('[data-dc-menu]') : null;
  if (dcMenu) { openDcMenu(dcMenu); return; }

  var item = t.closest ? t.closest('.sag-menu-item') : null;
  if (item) { goRoute(item.getAttribute('data-route')); return; }

  var sub = t.closest ? t.closest('.sag-sub-title') : null;
  if (sub) {
    var box = sub.parentNode;
    var gi = box.getAttribute('data-sub');
    var key = APP.module + ':' + gi;
    var willOpen = !box.classList.contains('is-open');
    APP.openSub[key] = willOpen;
    box.classList.toggle('is-open', willOpen);
    sub.classList.toggle('is-active', false);
    return;
  }

  var col = t.closest ? t.closest('.menu-collapse .inner') : null;
  if (col) { APP.collapse = !APP.collapse; paintShell(); return; }

  var close = t.closest ? t.closest('.route-tag .close') : null;
  if (close) {
    e.stopPropagation();
    var r = close.getAttribute('data-close');
    var idx = APP.tabs.findIndex(function (x) { return x.route === r; });
    APP.tabs.splice(idx, 1);
    if (APP.route === r) goRoute(APP.tabs[Math.max(0, idx - 1)].route);
    else paintShell();
    return;
  }

  var tab = t.closest ? t.closest('.route-tag') : null;
  if (tab) { goRoute(tab.getAttribute('data-tab')); return; }
});

function switchModule(key) {
  APP.module = key;
  var mod = MODULES.filter(function (m) { return m.key === key; })[0];
  var first = null;
  mod.menus.some(function (m) {
    if (m.route) { first = m.route; return true; }
    if (m.items && m.items.length) { first = m.items[0].route; return true; }
    return false;
  });
  goRoute(first);
}

/* ---------------------------- 启动 ---------------------------- */
window.addEventListener('DOMContentLoaded', function () {
  var r = hashPath() || '/resource/application/system';
  APP.route = r;
  APP.module = moduleOf(r);
  APP.tabs = [{ route: r, title: routeTitle(r) }];
  paintShell();
});
