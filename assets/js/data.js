/* ==========================================================================
   演示数据
   口径：列表列名与筛选来自 1.8.4.0 现网实采（现网实采清单）；
   应用画像 / AI 平台为 1.8.5.0 新增，数据结构沿用需求侧定义。
   ========================================================================== */

/* ---------------- 资源 › Web应用 ---------------- */
var WEB_GROUPS = [
  { name: '全部应用', count: 8 },
  { name: 'web默认应用', count: 3 },
  { name: '零信任应用组', count: 3 },
  { name: 'B/S应用组', count: 2 },
  { name: '空分组', count: 0 }
];

var WEB_APPS = [
  { name: '零信任安全策略中心', id: 'spcconsole', addr: 'spc.example.com:443', addrC: 'spc.example.com:443', vip: '169.2.1.21', grp: '零信任应用组', proto: 'HTTPS', st: '已发布', api: 12, maintain: '正常', dc: 'dc-sz' },
  { name: 'GitLab', id: 'gitlab', addr: 'gitlab.example.com:443', addrC: 'gitlab.example.com:443', vip: '169.2.1.22', grp: 'B/S应用组', proto: 'HTTPS', st: '已发布', api: 8, maintain: '正常', dc: 'dc-sz' },
  { name: 'OA办公', id: 'oa', addr: 'oa.example.com:80', addrC: 'oa.example.com:80', vip: '169.2.1.23', grp: 'B/S应用组', proto: 'HTTP', st: '已发布', api: 24, maintain: '正常', dc: 'dc-sz' },
  { name: 'KMS', id: 'kms', addr: 'kms.example.com:443', addrC: 'kms.example.com:443', vip: '169.2.1.24', grp: '零信任应用组', proto: 'HTTPS', st: '已发布', api: 6, maintain: '维护中', dc: 'dc-bj' },
  { name: 'E登录管理后台', id: 'elogon', addr: 'elogon.example.com:443', addrC: 'elogon.example.com:443', vip: '169.2.1.26', grp: '零信任应用组', proto: 'HTTPS', st: '已发布', api: 15, maintain: '正常', dc: 'dc-sz' },
  { name: 'test', id: 'test', addr: 'www.bbb.com:80', addrC: 'www.bbb.com:80', vip: '169.2.1.25', grp: 'web默认应用', proto: 'HTTP', st: '未发布', api: 0, maintain: '正常', dc: 'dc-sz' },
  { name: '报表平台', id: 'report', addr: 'report.example.com:8080', addrC: 'report.example.com:8080', vip: '169.2.1.27', grp: 'web默认应用', proto: 'HTTP', st: '已发布', api: 4, maintain: '定时维护', dc: 'dc-bj' },
  { name: 'MCP 网关控制台', id: 'mcpgw', addr: 'mcp.example.com:443', addrC: 'mcp.example.com:443', vip: '169.2.1.28', grp: 'web默认应用', proto: 'HTTPS', st: '已发布', api: 3, maintain: '正常', dc: 'dc-sz' }
];

/* ---------------- 资源 › 应用画像（1.8.5.0 新增） ---------------- */
var PF_MODULES = {
  spcconsole: [
    { n: '用户登录', nEn: 'User Login', main: '/blim-api/api/auth/v1/auth', api: 3, cnt: 921, usr: 61, sens: '', apis: ['/blim-api/api/auth/v1/auth', '/blim-api/api/auth/v1/checkUser', '/blim-api/api/auth/v1/logout'] },
    { n: '认证方式查询', nEn: 'Authentication Methods', main: '/blim-api/api/auth/v1/queryAuthMethods', api: 1, cnt: 922, usr: 58, sens: '', apis: ['/blim-api/api/auth/v1/queryAuthMethods'] },
    { n: '公钥获取', nEn: 'Public Key Retrieval', main: '/blim-api/api/auth/v1/getPublicKey', api: 1, cnt: 870, usr: 54, sens: '', apis: ['/blim-api/api/auth/v1/getPublicKey'] },
    { n: '设备卸载校验', nEn: 'Device Uninstall Check', main: '/blim-api/api/elogonconfig/v1/uninstall/device/check', api: 4, cnt: 286, usr: 21, sens: '', apis: ['/blim-api/api/elogonconfig/v1/uninstall/device/check', '/blim-api/api/elogonconfig/v1/uninstall/device/count', '/blim-api/api/elogonconfig/v1/uninstall/device/confirm', '/blim-api/api/elogonconfig/v1/uninstall/device/status'] },
    { n: '品牌定制查询', nEn: 'Branding Config Query', main: '/blim-api/api/elogonconfig/v1/getBrandingChangeFlag', api: 2, cnt: 468, usr: 34, sens: '', apis: ['/blim-api/api/elogonconfig/v1/getBrandingChangeFlag', '/blim-api/api/elogonconfig/v1/getBranding'] },
    { n: '壁纸配置', nEn: 'Wallpaper Settings', main: '/blim-api/api/elogonwallpaper/v1/commonwallpaper', api: 2, cnt: 96, usr: 8, sens: '', apis: ['/blim-api/api/elogonwallpaper/v1/commonwallpaper', '/blim-api/api/elogonwallpaper/v1/isallowedsetting'] },
    { n: '可信设备校验', nEn: 'Trusted Device Check', main: '/blim-api/api/elogonconfig/v1/checkTrustedDevice', api: 1, cnt: 605, usr: 44, sens: '', apis: ['/blim-api/api/elogonconfig/v1/checkTrustedDevice'] }
  ],
  gitlab: [
    { n: '代码仓库浏览', nEn: 'Repository Browse', main: '/api/v4/projects', api: 4, cnt: 32410, usr: 96, sens: '', apis: ['/api/v4/projects', '/api/v4/projects/:id/repository/tree', '/api/v4/projects/:id/repository/files', '/api/v4/projects/:id'] },
    { n: '合并请求', nEn: 'Merge Request', main: '/api/v4/projects/:id/merge_requests', api: 3, cnt: 9120, usr: 43, sens: '', apis: ['/api/v4/projects/:id/merge_requests', '/api/v4/projects/:id/merge_requests/:n/discussions', '/api/v4/projects/:id/merge_requests/:n/approve'] },
    { n: '流水线', nEn: 'Pipeline', main: '/api/v4/projects/:id/pipelines', api: 2, cnt: 5820, usr: 51, sens: '', apis: ['/api/v4/projects/:id/pipelines', '/api/v4/projects/:id/jobs'] },
    { n: '成员与权限', nEn: 'Members', main: '/api/v4/projects/:id/members', api: 2, cnt: 640, usr: 12, sens: '', apis: ['/api/v4/projects/:id/members', '/api/v4/projects/:id/members/all'] }
  ],
  oa: [
    { n: '待办列表', nEn: 'Todo List', main: '/seeyon/rest/todo/list', api: 2, cnt: 18240, usr: 174, sens: '', apis: ['/seeyon/rest/todo/list', '/seeyon/rest/todo/count'] },
    { n: '公文流转', nEn: 'Document Flow', main: '/seeyon/rest/edoc/send', api: 3, cnt: 8610, usr: 132, sens: '', apis: ['/seeyon/rest/edoc/send', '/seeyon/rest/edoc/receive', '/seeyon/rest/edoc/detail'] },
    { n: '考勤打卡', nEn: 'Attendance', main: '/seeyon/rest/attendance/punch', api: 2, cnt: 4430, usr: 186, sens: '', apis: ['/seeyon/rest/attendance/punch', '/seeyon/rest/attendance/stat'] }
  ],
  kms: [
    { n: '密钥查询', nEn: 'Key Query', main: '/kms/v1/key/query', api: 2, cnt: 8120, usr: 88, sens: '', apis: ['/kms/v1/key/query', '/kms/v1/key/detail'] },
    { n: '加密运算', nEn: 'Crypto Operation', main: '/kms/v1/crypto/encrypt', api: 2, cnt: 4180, usr: 62, sens: '', apis: ['/kms/v1/crypto/encrypt', '/kms/v1/crypto/decrypt'] }
  ]
};

var PF_APPS = [
  { id: 'spcconsole', name: '零信任安全策略中心', dc: '总部深圳数据中心', grp: '零信任应用组', at: '2026-10-20', batches: [
    { id: 'PF-20261211-01', days: 7, cnt: 9120, usr: 70, mod: 7, st: 'pd', pt: '', ct: '2026-12-04 09:00', et: '2026-12-11 09:00' },
    { id: 'PF-20261108-01', days: 7, cnt: 8241, usr: 247, mod: 6, st: 'pb', pt: '2026-11-08 14:22', ct: '2026-11-01 09:00', et: '2026-11-08 09:00' },
    { id: 'PF-20261028-02', days: 7, cnt: 7012, usr: 61, mod: 4, st: 'rp', pt: '2026-10-28 15:10', ct: '2026-10-21 10:00', et: '2026-10-28 10:00' } ] },
  { id: 'gitlab', name: 'GitLab', dc: '总部深圳数据中心', grp: 'B/S应用组', at: '2026-11-03', batches: [
    { id: 'PF-20261111-01', days: 7, cnt: 49162, usr: 123, mod: 4, st: 'pd', pt: '', ct: '2026-11-04 09:00', et: '2026-11-11 09:00' } ] },
  { id: 'oa', name: 'OA办公', dc: '总部深圳数据中心', grp: 'B/S应用组', at: '2026-10-22', batches: [
    { id: 'PF-20261113-01', days: 7, cnt: 31284, usr: 186, mod: 3, st: 'lr', pt: '', ct: '2026-12-11 10:00', et: '2026-12-18 10:00', left: '6 天 11 小时', pct: 7 },
    { id: 'PF-20261030-01', days: 7, cnt: 26810, usr: 174, mod: 3, st: 'pb', pt: '2026-10-30 16:05', ct: '2026-10-23 09:00', et: '2026-10-30 09:00' } ] },
  { id: 'kms', name: 'KMS', dc: '北京灾备数据中心', grp: 'api应用', at: '2026-09-26', batches: [
    { id: 'PF-20261110-01', days: 14, cnt: 12301, usr: 88, mod: 2, st: 'pb', pt: '2026-11-10 16:40', ct: '2026-10-27 09:00', et: '2026-11-10 09:00' } ] }
];

/* 初始化口径（对齐旧原型 lists_profile.js 的 PF_DEMO）：
   一进「应用画像」就是初始化空态（还没有应用画像），所有用例从「＋ 新建学习」开始走。
   要直接看已学习 / 待发布 / 已发布的完整画面（评审、截图），地址后加 ?demo=1 把样例批次放回来。 */
var PF_DEMO = /(^|[?&])demo=1(&|$)/.test((location.search || '') + '&' + (location.hash.split('?')[1] || ''))
  || (typeof window !== 'undefined' && window.PF_DEMO_FORCE === true);
if (!PF_DEMO) PF_APPS.forEach(function (a) { a.batches = []; });

/* 历史批次的模块差异（仅演示用，让「版本对比」有真实可比内容）：
   按批次 id 覆盖同名模块 —— 改名 / 换主 API / 砍 API。
   事实口径：版本对比靠「同名 → 主 API 相同 → API 重合度过半」配对，所以改名且换主 API 的
   模块会被判成「消失 + 新增」，这正好演示最坏情况。 */
var PF_MOD_VARIANT = {
  'PF-20261108-01': [
    { from: '用户登录', n: '登录认证' },
    { from: '设备卸载校验', apis: ['/blim-api/api/elogonconfig/v1/uninstall/device/check'] }
  ],
  'PF-20261028-02': [
    { from: '用户登录', n: '统一登录' },
    { from: '公钥获取', main: '/blim-api/api/auth/v1/getPublicKeyV2' }
  ]
};

/* 请求采集口径（沿用旧原型 10_原型/_build/lists_profile.js 的 PF_API_META）：
   pk = 该 API 归属的页面标识；gap = 与上一请求的典型间隔区间（秒）；
   flag = 行标记：bg 后台轮询 / timed 定时刷新 / chan Channel。 */
var PF_API_META = {
  '/blim-api/api/auth/v1/auth': { pk: '/#/login', gap: [2, 9] },
  '/blim-api/api/auth/v1/queryAuthMethods': { pk: '/#/login', gap: [0, 1] },
  '/blim-api/api/auth/v1/getPublicKey': { pk: '/#/login', gap: [0, 1] },
  '/blim-api/api/auth/v1/checkUser': { pk: '/#/login', gap: [0, 1] },
  '/blim-api/api/auth/v1/logout': { pk: '/#/home', gap: [240, 900] },
  '/blim-api/api/elogonconfig/v1/checkTrustedDevice': { pk: '/#/home', gap: [1, 4] },
  '/blim-api/api/elogonconfig/v1/getBrandingChangeFlag': { pk: '/#/home', gap: [60, 60], flag: 'timed' },
  '/blim-api/api/elogonconfig/v1/getBranding': { pk: '/#/home', gap: [0, 1] },
  '/blim-api/api/elogonwallpaper/v1/commonwallpaper': { pk: '/#/home', gap: [0, 2], flag: 'bg' },
  '/blim-api/api/elogonwallpaper/v1/isallowedsetting': { pk: '/#/setting', gap: [3, 15], flag: 'chan' },
  '/blim-api/api/elogonconfig/v1/uninstall/device/check': { pk: '/#/uninstall', gap: [4, 20] },
  '/blim-api/api/elogonconfig/v1/uninstall/device/count': { pk: '/#/uninstall', gap: [0, 2] },
  '/blim-api/api/elogonconfig/v1/uninstall/device/status': { pk: '/#/uninstall', gap: [1, 3], flag: 'bg' },
  '/blim-api/api/elogonconfig/v1/uninstall/device/confirm': { pk: '/#/uninstall', gap: [6, 35] }
};
var PF_REQ_USERS = ['demo55', 'demo57', 'demo01', 'demo58', 'demo02', 'demo36', 'demo30', 'demo59', 'demo60', 'demo61'];
var PF_REQ_IPS = ['10.20.21.118', '10.20.21.121', '10.20.21.135', '10.20.22.44', '10.20.22.67', '10.20.23.9'];
var PF_SR = ['页面切换', '来源变化', '超时'];
var PF_SR_RAW = { '会话开始': '', '页面切换': 'page_view_id', '来源变化': 'referer_change', '超时': 'end' };

/* ---------------- 审计 › 操作日志 ---------------- */
var FUNC_TREE = {
  '首页': ['系统监视', '运维监视', '数据中心', 'API监视'],
  '终端': ['在线用户', '在线设备', '终端设备', '终端分组', '终端注册', '认证策略', '流量限速', '基线策略', '应用合规', 'SPA策略', '客户端版本'],
  '网络': ['控制器', '网关集群', '策略引擎', '日志服务', '设备证书', 'SDP服务', '虚拟网络', '终端网络', '防火墙', 'SDP代理'],
  '资源': ['Web应用', '邮件系统', '网络资源', 'MCP服务', 'API资源', '应用发布', '应用画像', 'API授权', '数据中心', '应用证书'],
  '安全': ['IP策略', '智能IP封禁', '用户认证', '智能体认证', '页面安全', '数据脱敏', 'WAF防护', 'CC防护', '熔断保护'],
  '审计': ['告警中心', '攻击防御', '数据脱敏', '终端鉴权', '用户鉴权', '策略鉴权', '终端会话', '用户会话', '操作日志', '应用访问记录', '邮件发送记录', '邮件接收记录', 'API调用记录', 'MCP访问记录'],
  '系统': ['操作员管理', '角色管理', '分权管理', '消息通知', '密钥管理', '系统参数', '快捷访问', '页面定制', '产品许可', 'LLM 服务', '提示词']
};

var OP_LOGS = [
  /* ---- 应用画像（1.8.5.0）：操作内容一句话说清「对什么做了什么」，详情给关键参数 ---- */
  { t: '2026-12-11 15:42:07', u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '更新「数据分析引擎与语义分析」配置', ok: '成功', detail: '当前提示词：应用画像（内置）；引擎地址：https://sag-dataanalysis.example.com:8443；身份 ID：sag-appprofile；变动：当前提示词由「应用画像（内置）」保持、引擎地址未变更' },
  { t: '2026-12-11 14:18:33', u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '发布批次 PF-20261112-03（7 个模块）', ok: '成功', detail: '应用：零信任安全策略中心（spcconsole）；上一生效版本 PF-20261108-01 转为已取消；生效后 TA 按新模块口径打标签' },
  { t: '2026-12-11 11:26:41', u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '重命名模块「用户中心」为「账号中心」', ok: '成功', detail: '应用：零信任安全策略中心（spcconsole）；批次：PF-20261112-03；英文名：Account Center；模块下 API 集合不变' },
  { t: '2026-12-11 10:52:09', u: 'demo62', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '将模块「设备卸载校验」的主 API 改为 /uninstall/device/check', ok: '成功', detail: '应用：零信任安全策略中心（spcconsole）；批次：PF-20261112-03；原主 API：/uninstall/device/status' },
  { t: '2026-12-11 10:31:56', u: 'demo62', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '调整模块「可信设备校验」的敏感等级为 高敏', ok: '成功', detail: '应用：零信任安全策略中心（spcconsole）；批次：PF-20261112-03；原等级：未设置；供数据脱敏与审计打标使用' },
  { t: '2026-12-11 10:05:12', u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '结束学习批次 PF-20261113-01（未生成画像）', ok: '失败', detail: '应用：OA办公（oa）；采集 742 条，未达最小请求数 1000，批次判为失败，采集数据已清除' },
  { t: '2026-12-11 09:58:40', u: 'demo55', ip: '10.20.9.38', mod: '资源', fn: '应用画像', act: '发起学习「OA办公」，学习时长 7 天', ok: '成功', detail: '应用：OA办公（oa）；批次：PF-20261113-01；采集窗口 2026-12-11 10:00 起 7 天；学习期网关只旁路采集，不改访问策略' },
  { t: '2026-12-11 09:41:02', u: 'demo08', ip: '10.20.9.38', mod: '系统', fn: '提示词', act: '编辑提示词「应用画像」的模板', ok: '成功', detail: '内置提示词；改动字段：模板（第 3 条规则）' },
  { t: '2026-12-11 09:22:18', u: 'demo08', ip: '10.20.9.38', mod: '系统', fn: 'LLM 服务', act: '新增 LLM 服务「混元（hy-mt2-pro）」', ok: '成功', detail: 'BASE URL：https://tokenhub.tencentmaas.com/v1' },
  { t: '2026-11-30 21:20:47', u: 'demo62', ip: '192.168.8.218', mod: '审计', fn: '用户会话', act: '查看用户会话日志', ok: '成功', detail: '查询条件：时间 2026-11-30 00:00:00 ~ 23:59:59' },
  { t: '2026-11-30 21:20:39', u: 'demo62', ip: '192.168.8.218', mod: '审计', fn: '终端会话', act: '查看终端会话日志', ok: '成功', detail: '查询条件：时间 2026-11-30 00:00:00 ~ 23:59:59' },
  { t: '2026-11-30 21:19:37', u: 'demo62', ip: '192.168.8.218', mod: '安全', fn: '熔断保护', act: '查看熔断防护列表', ok: '成功', detail: '—' },
  { t: '2026-11-30 18:02:11', u: 'demo22', ip: '10.20.9.72', mod: '资源', fn: 'Web应用', act: '编辑应用「KMS」开启维护', ok: '成功', detail: '维护窗口：2026-12-01 00:00 ~ 2026-12-01 06:00' },
  { t: '2026-11-30 17:44:53', u: 'demo22', ip: '10.20.9.72', mod: '资源', fn: 'Web应用', act: '新增应用「报表平台」', ok: '成功', detail: '应用分组：web默认应用；协议：HTTP' }
];

/* ---------------- 系统 › AI 平台 › LLM 服务 ---------------- */
var LLM_SERVICES = [
  { name: '豆包-charcter-260628', id: 'doubao-seed-character-260628', type: 'doubao', ver: 'doubao-seed-character-260628', url: 'https://ark.cn-beijing.volces.com/api/v3', desc: 'tent', st: '启用', to: 10, retry: 1, times: 3 },
  { name: '混元', id: 'tencent', type: 'hunyuan', ver: 'hy-mt2-pro', url: 'https://tokenhub.tencentmaas.com/v1', desc: 'tengxun', st: '启用', to: 10, retry: 1, times: 3 },
  { name: 'Qwen3-8-27B', id: 'Qwen3-8-27B', type: 'qwen', ver: 'qwen3-8-27b', url: 'https://maas.qianwenaiapi.com/compatible-mode/v1', desc: 'Qwen3-8-27B', st: '启用', to: 10, retry: 1, times: 3 },
  { name: 'deepseek-v4', id: 'deepseek', type: 'deepseek', ver: 'deepseek-v4-flash', url: 'https://api.deepseek.com', desc: '', st: '启用', to: 10, retry: 1, times: 3 }
];

/* ---------------- 系统 › AI 平台 › 提示词 ---------------- */
var PROMPTS = [
  {
    name: '应用画像', entity: '应用', type: '应用画像', llm: 'deepseek-v4（deepseek-v4-flash）', on: '启用', builtin: true,
    desc: '从网关采集的请求聚类中分析出应用结构，产出模块业务名、主 API、数据敏感等级',
    tpl: '你是零信任平台的应用画像分析师。\n\n学习周期：${startTime} ~ ${endTime}\n应用：${appName}（标识 ${appId}）\n学习期请求总数：${reqCount}\n按 URL 聚类得到的候选模块：\n${clusters}\n\n请按以下规则产出该应用的结构化模型：\n1. 每个模块用业务可读的中文命名，禁止直接照搬 URL 路径；\n2. 每个模块选出 1 个主 API，代表该模块的核心业务动作；\n3. 结合接口语义与参数名判断数据敏感等级：未设置 / 低敏 / 中敏 / 高敏；\n4. 用一句话概括该应用的业务类型与用途。\n\n仅输出 JSON，不要输出任何解释文字：\n{"appName":"","business":"","summary":"","modules":[{"name":"","mainApi":"","sensitivity":"","apis":[""]}]}'
  },
  {
    name: '异常登录行为分析', entity: '用户', type: '异常行为分析', llm: 'Qwen3-8-27B（qwen3-8-27b）', on: '启用', builtin: false,
    desc: '按用户维度的登录时间、地点、设备变化判断是否存在异常登录',
    tpl: '用户：${userName}\n近 30 天登录记录：\n${records}\n\n判断是否存在：异地登录、非常用设备、非常用时段、失败后立即成功四类异常。\n仅输出 JSON：{"risk":"低|中|高","reasons":[""]}'
  }
];

/* ---------------- 应用画像 · 设置 ---------------- */
/* 口径：2026-12-17 研发《应用画像设置合并方案》——一台数据分析引擎，两侧对接：
   管控台用「管控引擎地址」通信，网关用「网关上报地址」以 UDP 上报（两者都是引擎地址、可不同）；enabled 为全局总开关 */
var PF_SETTING = {
  enabled: true,
  engineUrl: 'https://sag-dataanalysis.example.com:8443',
  engineId: 'sag-appprofile',
  engineKey: '1234567890abcdef',
  collectSame: true,          /* 网关上报地址：选择「同管控引擎地址」时跟随管控引擎地址主机（UDP 端口单独一行，默认 9500） */
  collectHost: '',            /* 另行填写的主机，切回时保留 */
  collectPort: 9500,
  queueSize: 4096,            /* 缓存条数 1024–32768 */
  reqBytes: 2048,             /* 请求内容 0–16384 */
  resBytes: 4096,             /* 返回内容 0–32768 */
  prompt: '应用画像（内置）'
};

/* ---------------- 应用画像 · 新建学习的选择口径 ---------------- */
/* 数据中心 → 分组 → 应用；应用全集取资源 › Web应用（纳管范围） */
var PF_DC = [
  { n: '总部深圳数据中心', grps: ['零信任应用组', 'B/S应用组'] },
  { n: '北京灾备数据中心', grps: ['web默认应用', 'api应用'] }
];

/* ==========================================================================
   资源 › 数据中心（1.8.4.0）
   研发口径：views/Resource/DataCenter/index.vue；docs resource.json datacenter.*
   数据中心是资源列表的上下文：切数据中心后，Web应用/邮件系统/网络资源/MCP服务 各自只列本中心的应用。
   flag=0 表示内置默认中心，不可删除（研发 index.vue 操作列 disabled: row.flag == 0）。
   ========================================================================== */
var DATA_CENTERS = [
  { id: 'dc-sz', n: '总部深圳数据中心', desc: '总部生产环境，承载办公、研发与安全类应用', addr: '广东省深圳市南山区科技园', get apps() { return dcStat(this.id).apps; }, get pub() { return dcStat(this.id).pub; }, get svc() { return dcStat(this.id).svc; }, flag: 0 },
  { id: 'dc-bj', n: '北京灾备数据中心', desc: '灾备环境，承载密钥与报表类应用', addr: '北京市海淀区科技园大街', get apps() { return dcStat(this.id).apps; }, get pub() { return dcStat(this.id).pub; }, get svc() { return dcStat(this.id).svc; }, flag: 1 },
  { id: 'dc-sh', n: '上海研发数据中心', desc: '研发测试环境，仅内网联调使用', addr: '上海市浦东新区张江高科技园区', get apps() { return dcStat(this.id).apps; }, get pub() { return dcStat(this.id).pub; }, get svc() { return dcStat(this.id).svc; }, flag: 1 }
];
/* 当前选中的数据中心（外壳与各资源列表共用；切换后列表按 dc 过滤） */
window.APP_DC = window.APP_DC || 'dc-sz';
function curDc() {
  return DATA_CENTERS.filter(function (d) { return d.id === window.APP_DC; })[0] || DATA_CENTERS[0];
}

/* ---------------- 资源 › 邮件系统 ---------------- */
/* 列口径：views/Resource/Application/Mail/index.vue tableColumns
   协议 6=SMTP 7=POP3 8=IMAP；连接方式 0=SSL/TLS 1=明文 2=StartTLS */
var MAIL_GROUPS = ['邮件默认分组', '业务邮件组', '空分组'];
var MAIL_APPS = [
  { name: '企业邮箱', id: 'mail-corp', grp: '邮件默认分组', proto: 'SMTP', url: 'smtp.example.com', port: 465, tls: 0, ftls: 0, fakeip: '169.2.2.11', published: 1, dc: 'dc-sz' },
  { name: '企业邮箱-收信', id: 'mail-corp-pop', grp: '邮件默认分组', proto: 'POP3', url: 'pop.example.com', port: 995, tls: 0, ftls: 0, fakeip: '169.2.2.12', published: 1, dc: 'dc-sz' },
  { name: '企业邮箱-同步', id: 'mail-corp-imap', grp: '邮件默认分组', proto: 'IMAP', url: 'imap.example.com', port: 993, tls: 0, ftls: 0, fakeip: '169.2.2.13', published: 1, dc: 'dc-sz' },
  { name: 'OA 通知邮箱', id: 'mail-oa', grp: '业务邮件组', proto: 'SMTP', url: 'mail.seeyon.local', port: 25, tls: 1, ftls: 1, fakeip: '169.2.2.21', published: 1, dc: 'dc-sz' },
  { name: '运维告警邮箱', id: 'mail-ops', grp: '业务邮件组', proto: 'SMTP', url: 'alert.example.com', port: 587, tls: 2, ftls: 0, fakeip: '169.2.2.22', published: 0, dc: 'dc-sz' },
  { name: '灾备邮件中继', id: 'mail-dr', grp: '业务邮件组', proto: 'SMTP', url: 'relay.bj.example.com', port: 465, tls: 0, ftls: 0, fakeip: '169.2.3.11', published: 1, dc: 'dc-bj' }
];

/* ---------------- 资源 › 网络资源 ---------------- */
/* 列口径：views/Resource/Application/Net/index.vue tableColumns
   matchType 1=主机资源 2=子网资源；protocol 3=TCP 4=UDP；
   accessType 0=域名 1=虚拟IP 2=真实IP 3=网段 4=泛域名 */
var NET_GROUPS = ['网络默认分组', '数据库组', '空分组'];
var NET_APPS = [
  { name: '核心数据库 3306', id: 'net-db-3306', grp: '数据库组', match: 2, proto: 'TCP', accessType: 3, url: '172.16.10.0/24', port: '3306', fakeip: '169.2.4.11', published: 1, dc: 'dc-sz' },
  { name: 'Redis 集群', id: 'net-redis', grp: '数据库组', match: 1, proto: 'TCP', accessType: 2, url: '172.16.10.31', port: '6379,6380', fakeip: '169.2.4.12', published: 1, dc: 'dc-sz' },
  { name: 'SSH 堡垒机', id: 'net-bastion', grp: '网络默认分组', match: 1, proto: 'TCP', accessType: 0, url: 'bastion.example.com', port: '22', fakeip: '169.2.4.21', published: 1, dc: 'dc-sz' },
  { name: '内部 DNS', id: 'net-dns', grp: '网络默认分组', match: 1, proto: 'UDP', accessType: 2, url: '172.16.8.53', port: '53', fakeip: '169.2.4.22', published: 1, dc: 'dc-sz' },
  { name: '大数据集群段', id: 'net-hadoop', grp: '网络默认分组', match: 2, proto: 'TCP', accessType: 3, url: '172.16.20.0/24', port: '9000-9010', fakeip: '169.2.4.23', published: 0, dc: 'dc-sz' },
  { name: '北京灾备数据库', id: 'net-db-dr', grp: '数据库组', match: 1, proto: 'TCP', accessType: 2, url: '10.20.10.31', port: '3306', fakeip: '169.2.5.11', published: 1, dc: 'dc-bj' }
];

/* ---------------- 资源 › MCP服务 ---------------- */
/* 列口径：views/Resource/Application/Mcp/index.vue columns
   outAuth 0=无认证 1=API Key 2=Basic Auth 3=Bearer Token
   access/domain/endpoint/hosts 取 EditMcp.vue 的访问地址 + 应用主机（appIp）口径 */
var MCP_GROUPS = ['MCP默认分组', '智能体工具组', '空分组'];
var MCP_APPS = [
  { name: '工单查询服务', id: 'mcp-ticket', grp: '智能体工具组', fakeip: '169.2.6.11', port: 8443, outAuth: 3, published: 1, dc: 'dc-sz',
    access: 'HTTPS', domain: 'mcp.example.com', endpoint: '/ticket/mcp',
    hosts: [{ ip: '172.16.11.21', port: '8443', path: '/ticket/mcp' }] },
  { name: '知识库检索服务', id: 'mcp-kb', grp: '智能体工具组', fakeip: '169.2.6.12', port: 8443, outAuth: 1, published: 1, dc: 'dc-sz',
    access: 'HTTPS', domain: 'mcp.example.com', endpoint: '/kb/mcp',
    hosts: [{ ip: '172.16.11.22', port: '8443', path: '/kb/mcp' }] },
  { name: 'HR 信息查询', id: 'mcp-hr', grp: 'MCP默认分组', fakeip: '169.2.6.13', port: 8443, outAuth: 2, published: 1, dc: 'dc-sz',
    access: 'HTTPS', domain: 'mcp.example.com', endpoint: '/hr/mcp',
    hosts: [{ ip: '172.16.11.31', port: '8443', path: '/hr/mcp' }] },
  { name: '报表导出服务', id: 'mcp-report', grp: 'MCP默认分组', fakeip: '169.2.6.14', port: 8443, outAuth: 0, published: 0, dc: 'dc-sz',
    access: 'HTTP', domain: 'mcp-inner.example.com', endpoint: '/report/mcp',
    hosts: [{ ip: '172.16.11.41', port: '8080', path: '/report/mcp' }] },
  { name: '灾备巡检服务', id: 'mcp-dr', grp: '智能体工具组', fakeip: '169.2.7.11', port: 8443, outAuth: 1, published: 1, dc: 'dc-bj',
    access: 'HTTPS', domain: 'mcp.bj.example.com', endpoint: '/inspect/mcp',
    hosts: [{ ip: '10.20.11.21', port: '8443', path: '/inspect/mcp' }] }
];

/* ---------------- 资源 › API资源 ---------------- */
/* 列口径：views/Resource/Application/Api/index.vue columns
   sens 1=低敏 2=中敏 3=高敏（data_sensitive_level，必填）；enable 1=启用 0=禁用；
   type http/https | WebSocket；左树两个页签：应用系统（按服务提供者）/ API分组 */
var API_GROUPS = ['订单域接口', '用户域接口', '空分组'];
var API_RES = [
  { name: '创建订单', path: '/api/order/create', method: 'POST', app: '零信任安全策略中心', appId: 'spcconsole', type: 'http/https', sens: 3, enable: 1, dest_method: 'POST', content_type: 'application/json', dest_path: '/srv/order/create', grp: '订单域接口', dc: 'dc-sz' },
  { name: '查询订单详情', path: '/api/order/detail', method: 'GET', app: '零信任安全策略中心', appId: 'spcconsole', type: 'http/https', sens: 2, enable: 1, dest_method: 'GET', content_type: '', dest_path: '/srv/order/detail', grp: '订单域接口', dc: 'dc-sz' },
  { name: '取消订单', path: '/api/order/cancel', method: 'PUT', app: '零信任安全策略中心', appId: 'spcconsole', type: 'http/https', sens: 3, enable: 1, dest_method: 'PUT', content_type: 'application/json', dest_path: '/srv/order/cancel', grp: '订单域接口', dc: 'dc-sz' },
  { name: '批量导出订单', path: '/api/order/export', method: 'POST', app: '报表平台', appId: 'report', type: 'http/https', sens: 3, enable: 0, dest_method: 'POST', content_type: 'application/json', dest_path: '/srv/report/order/export', grp: '订单域接口', dc: 'dc-sz' },
  { name: '用户信息查询', path: '/api/user/info', method: 'GET', app: '零信任安全策略中心', appId: 'spcconsole', type: 'http/https', sens: 2, enable: 1, dest_method: 'GET', content_type: '', dest_path: '/srv/user/info', grp: '用户域接口', dc: 'dc-sz' },
  { name: '用户列表分页', path: '/api/user/list', method: 'GET', app: 'KMS', appId: 'kms', type: 'http/https', sens: 2, enable: 1, dest_method: 'GET', content_type: '', dest_path: '/srv/user/list', grp: '用户域接口', dc: 'dc-sz' },
  { name: '更新用户标签', path: '/api/user/tag', method: 'PUT', app: 'KMS', appId: 'kms', type: 'http/https', sens: 1, enable: 1, dest_method: 'PUT', content_type: 'application/json', dest_path: '/srv/user/tag', grp: '用户域接口', dc: 'dc-sz' },
  { name: '删除用户', path: '/api/user/delete', method: 'DELETE', app: 'KMS', appId: 'kms', type: 'http/https', sens: 3, enable: 0, dest_method: 'DELETE', content_type: '', dest_path: '/srv/user/delete', grp: '用户域接口', dc: 'dc-sz' },
  { name: '实时消息推送', path: '/ws/notify', method: 'WebSocket', app: '零信任安全策略中心', appId: 'spcconsole', type: 'WebSocket', sens: 1, enable: 1, dest_method: '', content_type: '', dest_path: '', grp: '用户域接口', dc: 'dc-sz' },
  { name: '灾备订单同步', path: '/api/dr/order/sync', method: 'POST', app: '报表平台', appId: 'report', type: 'http/https', sens: 2, enable: 1, dest_method: 'POST', content_type: 'application/json', dest_path: '/srv/dr/order/sync', grp: '订单域接口', dc: 'dc-bj' }
];

/* 参数位置：研发由 fetchGetResourceCenterApiSourceAddGetRequestParam 返回（接口清单不在前端包里），
   原型按 HTTP 参数位置的四种取值给出，改接口后以接口为准。 */
var API_PARAM_LOC = ['PATH', 'QUERY', 'HEADER', 'BODY'];
/* 请求方法：取 Api/index.vue 搜索项里列出的 5 个（GET/POST/PUT/DELETE/WebSocket）；
   新增向导的 methods 同样来自接口 fetchGetResourceCenterApiSourceAddGetRequestMethod。 */
var API_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'WebSocket'];
var API_CONTENT_TYPES = ['application/json', 'multipart/form-data', 'application/x-www-form-urlencoded'];

/* ==========================================================================
   数据中心分组口径（2026-12-12 沁：所有的应用都按数据中心分组）
   四类应用都带 dc（数据中心 id），列表 / 下拉计数 / 数据中心管理页共用这一份统计，
   避免出现「下拉写 8 个应用、列表只出 6 行」这种自相矛盾。
   ========================================================================== */
function dcAppsOf(id) {
  var out = [];
  [window.WEB_APPS, window.MAIL_APPS, window.NET_APPS || window.NET_RES, window.MCP_APPS].forEach(function (arr) {
    (arr || []).forEach(function (a) { if ((a.dc || 'dc-sz') === id) out.push(a); });
  });
  return out;
}
function dcPublished(a) { return a.published === 1 || a.st === '已发布' || a.st === '当前生效'; }
function dcStat(id) {
  var list = dcAppsOf(id);
  return {
    apps: list.length,
    pub: list.filter(dcPublished).length,
    svc: (window.API_RES || []).filter(function (a) { return (a.dc || 'dc-sz') === id; }).length
  };
}

/* ==========================================================================
   安全 › 策略数据（2026-12-12 沁：安全里的策略就是应用发布时要选的数据）
   —— 单一数据源：应用发布抽屉的策略下拉从这里取名称，安全模块列表也从这里渲染；
      发布记录里存策略名，安全页据此统计「被 N 个应用引用」，两边永远对得上。
   ========================================================================== */
window.SEC_DATA = window.SEC_DATA || {
  /* WAF防护策略：views/Strategy/Flow/Waf/index.vue protectColumns（+ 原型保留的「被应用引用」） */
  waf: [
    { id: 'waf-1', name: '标准 WAF 防护策略', detail: 'OWASP 核心规则，高危阻断、中低危放行', high_action: 0, mid_action: 1, low_action: 1, paranoia_level: 1 },
    { id: 'waf-2', name: '严格 WAF 防护策略', detail: '全等级阻断，用于对外暴露的核心业务', high_action: 0, mid_action: 0, low_action: 0, paranoia_level: 2 },
    { id: 'waf-3', name: '宽松 WAF 防护策略', detail: '仅高危阻断，联调期临时使用', high_action: 0, mid_action: 1, low_action: 1, paranoia_level: 1 }
  ],
  /* WAF 规则分类：Waf/index.vue treeData › WAF规则库 children（class_type=1 系统默认不可编辑/删除，2 自定义） */
  wafCats: [
    { id: 1, name: "HTTP方法检测", class_type: 1 },
    { id: 2, name: "工具扫描检测", class_type: 1 },
    { id: 3, name: "HTTP协议检测", class_type: 1 },
    { id: 4, name: "HTTP协议攻击", class_type: 1 },
    { id: 5, name: "HTTP MULTIPART攻击", class_type: 1 },
    { id: 6, name: "本地文件攻击", class_type: 1 },
    { id: 7, name: "远程文件攻击", class_type: 1 },
    { id: 8, name: "命令执行攻击", class_type: 1 },
    { id: 9, name: "PHP注入攻击", class_type: 1 },
    { id: 10, name: "常见注入攻击", class_type: 1 },
    { id: 11, name: "XSS脚本攻击", class_type: 1 },
    { id: 12, name: "SQL注入攻击", class_type: 1 },
    { id: 13, name: "会话固定攻击", class_type: 1 },
    { id: 14, name: "JAVA注入攻击", class_type: 1 },
    { id: 15, name: "数据泄露", class_type: 1 },
    { id: 16, name: "IIS数据泄露", class_type: 1 },
    { id: 17, name: "WEB SHELL检测", class_type: 1 },
    { id: 18, name: "自定义WAF分类", class_type: 2 },
    { id: 19, name: "护网发现风险", class_type: 2 },
    { id: 20, name: "Ruby数据泄露", class_type: 1 },
    { id: 21, name: "琳琳规则分类", class_type: 2 }
  ],
  /* WAF 规则库：Waf/RuleEdit.vue（id/name/detail/class_id/class_name/msg/paranoia_level/level/state/rule_from/waf_checks） */
  wafRules: [
    { id: 942100, name: "SQL 注入检测", detail: "", class_id: 12, class_name: "SQL注入攻击", msg: "", paranoia_level: 1, level: 1, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配 (?i)(union\\s+select|select\\s+.*\\s+from)", waf_checks: [{ id: 1, check_point_codes: "CP_05", head_key: "", expression: "(?i)(union\\s+select|select\\s+.*\\s+from)", match_type: 0 }] },
    { id: 941100, name: "XSS 跨站脚本", detail: "", class_id: 11, class_name: "XSS脚本攻击", msg: "", paranoia_level: 1, level: 1, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配 (?i)<script", waf_checks: [{ id: 2, check_point_codes: "CP_05", head_key: "", expression: "(?i)<script", match_type: 0 }] },
    { id: 932100, name: "命令注入", detail: "", class_id: 8, class_name: "命令执行攻击", msg: "", paranoia_level: 2, level: 2, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配 (?i)(;|\\|)\\s*(cat|ls|whoami)", waf_checks: [{ id: 3, check_point_codes: "CP_05", head_key: "", expression: "(?i)(;|\\|)\\s*(cat|ls|whoami)", match_type: 0 }] },
    { id: 930110, name: "敏感文件访问", detail: "", class_id: 6, class_name: "本地文件攻击", msg: "", paranoia_level: 3, level: 2, state: 2, rule_from: 1, rule_content: "CP_02(请求URI)：正则匹配 (?i)/etc/passwd", waf_checks: [{ id: 4, check_point_codes: "CP_02", head_key: "", expression: "(?i)/etc/passwd", match_type: 0 }] },
    { id: 930001, name: "非法 HTTP 方法检测", detail: "检测非标准 HTTP 请求方法", class_id: 1, class_name: "HTTP方法检测", msg: "检测到非法HTTP请求方法", paranoia_level: 1, level: 2, state: 1, rule_from: 1, rule_content: "CP_01(请求方法)：正则匹配 (?i)^(TRACE|TRACK|DEBUG)$", waf_checks: [{ id: 5, check_point_codes: "CP_01", head_key: "", expression: "(?i)^(TRACE|TRACK|DEBUG)$", match_type: 0 }] },
    { id: 930002, name: "扫描器 User-Agent 检测", detail: "识别常见漏扫与探测工具", class_id: 2, class_name: "工具扫描检测", msg: "检测到扫描器访问", paranoia_level: 2, level: 2, state: 1, rule_from: 1, rule_content: "CP_11(HTTP请求头 User-Agent)：正则匹配 (?i)(sqlmap|nikto|nmap|nessus)", waf_checks: [{ id: 6, check_point_codes: "CP_11", head_key: "User-Agent", expression: "(?i)(sqlmap|nikto|nmap|nessus)", match_type: 0 }] },
    { id: 930003, name: "HTTP 协议版本异常", detail: "HTTP 协议版本不在合法范围", class_id: 3, class_name: "HTTP协议检测", msg: "HTTP协议版本异常", paranoia_level: 2, level: 2, state: 1, rule_from: 1, rule_content: "CP_01(请求方法)：正则匹配 协议版本异常", waf_checks: [{ id: 7, check_point_codes: "CP_01", head_key: "", expression: "(?i)^HTTP/(0\\.9|2\\.0)$", match_type: 0 }] },
    { id: 930004, name: "HTTP 请求走私检测", detail: "检测冲突的 Content-Length / Transfer-Encoding", class_id: 4, class_name: "HTTP协议攻击", msg: "检测到HTTP请求走私", paranoia_level: 2, level: 1, state: 1, rule_from: 1, rule_content: "CP_11(HTTP请求头 Transfer-Encoding)：正则匹配走私特征", waf_checks: [{ id: 8, check_point_codes: "CP_11", head_key: "Transfer-Encoding", expression: "(?i)(chunked.*content-length|content-length.*chunked)", match_type: 0 }] },
    { id: 930005, name: "MULTIPART 表单异常", detail: "多段表单边界与内容体异常", class_id: 5, class_name: "HTTP MULTIPART攻击", msg: "检测到MULTIPART攻击", paranoia_level: 2, level: 2, state: 1, rule_from: 1, rule_content: "CP_04(请求体)：正则匹配 MULTIPART 异常特征", waf_checks: [{ id: 9, check_point_codes: "CP_04", head_key: "", expression: "(?i)boundary\\s*=", match_type: 0 }] },
    { id: 930007, name: "远程文件包含检测", detail: "参数中包含远程文件协议地址", class_id: 7, class_name: "远程文件攻击", msg: "检测到远程文件包含攻击", paranoia_level: 2, level: 1, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配远程文件包含特征", waf_checks: [{ id: 10, check_point_codes: "CP_05", head_key: "", expression: "(?i)(https?|ftp)://.*\\.(php|jsp|asp)", match_type: 0 }] },
    { id: 931009, name: "PHP 代码注入检测", detail: "检测常见 PHP 危险函数调用", class_id: 9, class_name: "PHP注入攻击", msg: "检测到PHP代码注入", paranoia_level: 3, level: 2, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配 PHP 危险函数", waf_checks: [{ id: 11, check_point_codes: "CP_05", head_key: "", expression: "(?i)(eval|system|exec|shell_exec)\\s*\\(", match_type: 0 }] },
    { id: 931010, name: "通用命令注入特征", detail: "检测系统命令拼接特征", class_id: 10, class_name: "常见注入攻击", msg: "检测到命令注入攻击", paranoia_level: 2, level: 1, state: 1, rule_from: 1, rule_content: "CP_05(请求参数)：正则匹配命令拼接特征", waf_checks: [{ id: 12, check_point_codes: "CP_05", head_key: "", expression: "(?i)(&&|\\|\\||;)\\s*(id|whoami|uname)", match_type: 0 }] },
    { id: 931013, name: "会话固定特征检测", detail: "检测会话标识跨请求固定特征", class_id: 13, class_name: "会话固定攻击", msg: "检测到会话固定攻击", paranoia_level: 2, level: 3, state: 2, rule_from: 1, rule_content: "CP_09(会话标识)：正则匹配固定会话特征", waf_checks: [{ id: 13, check_point_codes: "CP_09", head_key: "", expression: "(?i)jsessionid=", match_type: 0 }] },
    { id: 931014, name: "Java 反序列化特征", detail: "检测 Java 反序列化利用链特征", class_id: 14, class_name: "JAVA注入攻击", msg: "检测到Java反序列化攻击", paranoia_level: 3, level: 1, state: 1, rule_from: 1, rule_content: "CP_04(请求体)：正则匹配 Java 序列化魔数", waf_checks: [{ id: 14, check_point_codes: "CP_04", head_key: "", expression: "(?i)rO0AB", match_type: 0 }] },
    { id: 931015, name: "响应敏感数据泄露", detail: "响应体包含身份证号等敏感信息", class_id: 15, class_name: "数据泄露", msg: "检测到响应敏感数据泄露", paranoia_level: 3, level: 2, state: 1, rule_from: 1, rule_content: "CP_13(响应体)：正则匹配身份证号", waf_checks: [{ id: 15, check_point_codes: "CP_13", head_key: "", expression: "\\d{17}[\\dXx]", match_type: 0 }] },
    { id: 931016, name: "IIS 路径泄露检测", detail: "IIS 错误页泄露物理路径", class_id: 16, class_name: "IIS数据泄露", msg: "检测到IIS路径泄露", paranoia_level: 2, level: 3, state: 1, rule_from: 1, rule_content: "CP_13(响应体)：正则匹配 IIS 物理路径", waf_checks: [{ id: 16, check_point_codes: "CP_13", head_key: "", expression: "(?i)[a-z]:\\inetpub\\\\", match_type: 0 }] },
    { id: 931017, name: "WebShell 特征检测", detail: "检测常见 WebShell 访问特征", class_id: 17, class_name: "WEB SHELL检测", msg: "检测到WebShell访问", paranoia_level: 3, level: 1, state: 1, rule_from: 1, rule_content: "CP_13(响应体)：正则匹配 WebShell 特征", waf_checks: [{ id: 17, check_point_codes: "CP_13", head_key: "", expression: "(?i)(eval\\(|cmd\\.exe|/bin/sh)", match_type: 0 }] },
    { id: 940018, name: "业务接口防刷规则", detail: "对高频业务接口做请求特征校验", class_id: 18, class_name: "自定义WAF分类", msg: "检测到业务接口异常刷取", paranoia_level: 2, level: 2, state: 1, rule_from: 2, rule_content: "CP_02(请求URI)：正则匹配业务接口路径", waf_checks: [{ id: 18, check_point_codes: "CP_02", head_key: "", expression: "(?i)^/api/v1/(order|pay)/", match_type: 0 }] },
    { id: 940019, name: "护网高风险攻击特征", detail: "护网期间补充的高风险攻击特征", class_id: 19, class_name: "护网发现风险", msg: "检测到护网高风险攻击", paranoia_level: 3, level: 1, state: 1, rule_from: 2, rule_content: "CP_11(HTTP请求头 X-Forwarded-For)：正则匹配伪造来源", waf_checks: [{ id: 19, check_point_codes: "CP_11", head_key: "X-Forwarded-For", expression: "(?i)127\\.0\\.0\\.1", match_type: 0 }] },
    { id: 931020, name: "Ruby 调试信息泄露", detail: "Rails 调试页面泄露环境信息", class_id: 20, class_name: "Ruby数据泄露", msg: "检测到Ruby调试信息泄露", paranoia_level: 2, level: 3, state: 2, rule_from: 1, rule_content: "CP_13(响应体)：正则匹配 Rails 调试信息", waf_checks: [{ id: 20, check_point_codes: "CP_13", head_key: "", expression: "(?i)rails\\.info", match_type: 0 }] },
    { id: 940021, name: "琳琳测试规则", detail: "自定义规则分类下的测试规则", class_id: 21, class_name: "琳琳规则分类", msg: "命中琳琳测试规则", paranoia_level: 1, level: 3, state: 1, rule_from: 2, rule_content: "CP_05(请求参数)：正则匹配 test_waf", waf_checks: [{ id: 21, check_point_codes: "CP_05", head_key: "", expression: "(?i)test_waf", match_type: 0 }] }
  ],
  /* 全局WAF（GlobalWafEdit.vue）：state 1 开启/2 关闭；enable_waf / enable_cc 1 开启/2 关闭 */
  wafGlobal: { id: 1, state: 1, enable_waf: 2, enable_cc: 2, waf_id: '', cc_id: '' },
  /* CC防护策略：flow_cc.* */
  cc: [
    { id: 'cc-1', name: 'CC 通用防护策略', describe: '单 IP 60 秒内超过 600 次即限流', interval: 60, max: 600, action: 0, lock: 300, level: 2 },
    { id: 'cc-2', name: 'CC 严格防护策略', describe: '大促期间收紧阈值', interval: 10, max: 50, action: 0, lock: 600, level: 1 }
  ],
  /* 熔断保护：flow_fusing.* */
  fusing: [
    { id: 'fu-1', name: '默认熔断策略', detail: '30 秒内失败率超 50% 触发熔断', interval: 30, min: 20, rate: 50, action: 0, lock: 120, level: 2 },
    { id: 'fu-2', name: '按响应时间熔断策略', detail: '慢请求占比过高时熔断，保护后端', interval: 60, min: 10, rate: 80, action: 0, lock: 60, level: 3 }
  ],
  /* 页面安全策略：data_watermark.*
     字段与默认值全部对着 Watermark/WaterConfig.vue 的 defaultConfig：
     勾选项统一 1=未选 / 2=已选（研发 :true-label="2" :false-label="1"），
     属性勾选分三组（用户属性 / 终端属性 / 环境属性），防泄漏分三组（权限 / 窗口 / 资源）。 */
  wm: [
    {
      id: 'wm-1', name: '默认水印策略',
      is_user_id: 2, is_user_ip: 2, is_time: 2,
      alpha: 30, angle: 30, content: '', font_color: '#e2e2e2',
      font_size: 14, row_interval: 5, width_interval: 5,
      detail_conf: {
        is_user_name: 2, is_user_org: 1, is_mail: 1, is_date: 2, is_user_mobile: 1,
        is_agent_host: 2, is_agent_mac: 1, is_agent_id: 1, is_agent_device_id: 1,
        is_agent_group: 1, is_ad: 1, is_computer_name: 1,
        functional_strategy: {
          is_copy: 1, is_print: 1, is_download: 1, is_right: 1, is_debug: 1, is_paste: 1,
          is_link_jump: 1, is_page_drag_drop: 1, is_camera: 1, is_page_scrolling: 1,
          is_page_zooming: 1, is_audio_playback: 1, is_video_playback: 1, is_location: 1
        }
      }
    },
    {
      id: 'wm-2', name: '内部文档水印策略',
      is_user_id: 1, is_user_ip: 1, is_time: 1,
      alpha: 45, angle: 45, content: '内部资料', font_color: '#c8c8c8',
      font_size: 18, row_interval: 8, width_interval: 6,
      detail_conf: {
        is_user_name: 2, is_user_org: 2, is_mail: 1, is_date: 2, is_user_mobile: 1,
        is_agent_host: 1, is_agent_mac: 1, is_agent_id: 1, is_agent_device_id: 1,
        is_agent_group: 1, is_ad: 1, is_computer_name: 1,
        functional_strategy: {
          is_copy: 2, is_print: 2, is_download: 2, is_right: 2, is_debug: 1, is_paste: 2,
          is_link_jump: 1, is_page_drag_drop: 1, is_camera: 1, is_page_scrolling: 1,
          is_page_zooming: 1, is_audio_playback: 1, is_video_playback: 1, is_location: 2
        }
      }
    }
  ],
  /* 数据脱敏策略：data_masking.* */
  /* 脱敏策略：Strategy/Data/Masking/StrategyEdit.vue
     研发表单是「脱敏规则 / 识别规则」两张远程子表（rule_ids / identify_ids），
     列表的「脱敏规则数 / 识别规则数」即两个数组长度；rules/recog 是 1.8.4 的旧计数字段，已废弃。
     规则取规则库 id（1 身份证号 / 2 手机号码 / 3 银行卡号 …），识别规则取算法 id（a1…）。 */
  desen: [
    { id: 'de-1', name: '通用数据脱敏策略', detail: '身份证、手机号、银行卡按规则掩码', rule_ids: [1, 2, 3], identify_ids: ['a1', 'a2'] },
    { id: 'de-2', name: '身份证手机号脱敏策略', detail: '仅处理身份证与手机号两类分类', rule_ids: [1, 2], identify_ids: ['a3'] },
    { id: 'de-3', name: '客户敏感信息脱敏策略', detail: '外部接口返回的客户信息统一打码，内置风险数据不出网', rule_ids: [3, 4, 5, 10], identify_ids: ['a1', 'a3', 'a5'] }
  ],
  /* 认证服务：Strategy/Identity/IdentityServerEdit.vue（左树 auth_server）
     右表「认证方式」从这里读取：认证服务 → 该服务支持的认证方式（auth_way: A_90xx，见 Identity/config.ts） */
  identityServers: [
    {
      id: 'isrv-1', name: '竹云IAM7.0 认证服务', auth_system: 'auth-server-idp7', api_key: 'sag-portal',
      api_secret: 'sk_iam7_portal', check_token_url: 'https://iam7.example.com/api/token/check',
      single_host: 'iam7.example.com', token_keyword: 'token', cookie_enable: 2,
      auth_page_url: 'https://iam7.example.com/sso/login', page_provider: 1, is_open_encrypt: 0,
      encrypt_secret: '', auth_way: ['A_9000', 'A_9001', 'A_9002', 'A_9003', 'A_9014']
    },
    {
      id: 'isrv-2', name: '竹云IAM6.9 认证服务', auth_system: 'auth-server-idp6', api_key: 'sag-portal-v69',
      api_secret: 'sk_iam69_portal', check_token_url: 'https://iam69.example.com/api/token/check',
      single_host: 'iam69.example.com', token_keyword: 'token', cookie_enable: 1,
      auth_page_url: 'https://iam69.example.com/sso/login', page_provider: 1, is_open_encrypt: 1,
      encrypt_secret: 'sk_iam69_encrypt', auth_way: ['A_9000', 'A_9001', 'A_9002', 'A_9003', 'A_9013']
    },
    {
      id: 'isrv-3', name: '竹云IAM6.10 认证服务', auth_system: 'auth-server-idp6-10', api_key: 'sag-portal-v610',
      api_secret: 'sk_iam610_portal', check_token_url: 'https://iam610.example.com/api/token/check',
      single_host: 'iam610.example.com', token_keyword: 'access_token', cookie_enable: 2,
      auth_page_url: 'https://iam610.example.com/sso/login', page_provider: 1, is_open_encrypt: 0,
      encrypt_secret: '', auth_way: ['A_9001', 'A_9011', 'A_9012', 'A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007']
    },
    {
      id: 'isrv-4', name: '零信任认证中心服务', auth_system: 'auth-server-siam', api_key: 'sag-siam',
      api_secret: 'sk_siam_portal', check_token_url: 'https://siam.example.com/api/token/check',
      single_host: 'siam.example.com', token_keyword: 'sag_token', cookie_enable: 2,
      auth_page_url: 'https://siam.example.com/auth/page', page_provider: 2, is_open_encrypt: 0,
      encrypt_secret: '', auth_way: ['A_9002', 'A_9003', 'A_9004', 'A_9005', 'A_9006', 'A_9007']
    }
  ],
  /* 认证方式字典：Strategy/Identity/config.ts getAuthWayMap（A_90xx 编码，顺序即字典顺序） */
  ways: [
    { code: 'A_9000', name: '票据验证' },
    { code: 'A_9001', name: 'IDP集成认证' },
    { code: 'A_9002', name: '账号+密码' },
    { code: 'A_9003', name: '账号+短信' },
    { code: 'A_9004', name: '账号+OTP' },
    { code: 'A_9005', name: '账密+短信' },
    { code: 'A_9006', name: '账密+OTP' },
    { code: 'A_9007', name: 'E账通扫码' },
    { code: 'A_9008', name: '无密认证' },
    { code: 'A_9009', name: '动态URL(随机码)' },
    { code: 'A_9010', name: '证书认证(UsbKey设备)' },
    { code: 'A_9011', name: '网证认证' },
    { code: 'A_9012', name: '人脸认证' },
    { code: 'A_9013', name: '先账密后短信' },
    { code: 'A_9014', name: '账密发送短信' }
  ],
  /* 用户认证方式：Strategy/Identity/index.vue 右表 auth_method
     列：认证方式 / 显示名称 / 认证服务 / 认证系统 / Web认证URL（+ 原型追加的「被应用引用」） */
  identity: [
    { id: 'id-1', auth_srv_id: 'isrv-1', auth_way_code: 'A_9002', name: '统一身份认证（IAM）', app_id: 'sag-portal', app_secret: 'sk_sag_portal', auth_page_url: 'https://iam7.example.com/sso/login' },
    { id: 'id-2', auth_srv_id: 'isrv-3', auth_way_code: 'A_9007', name: 'E账通扫码认证', app_id: 'sag-ezt', app_secret: 'sk_sag_ezt', auth_page_url: 'https://iam610.example.com/sso/qr' },
    { id: 'id-3', auth_srv_id: 'isrv-4', auth_way_code: 'A_9003', name: '短信验证码认证', app_id: 'sag-sms', app_secret: 'sk_sag_sms', auth_page_url: 'https://siam.example.com/auth/sms' },
    { id: 'id-4', auth_srv_id: 'isrv-2', auth_way_code: 'A_9013', name: '先账密后短信认证', app_id: 'sag-iam69', app_secret: 'sk_sag_iam69', auth_page_url: 'https://iam69.example.com/sso/sms' }
  ],
  /* 二次认证方式（AuthMethodSelect：服务 2 = 二次认证 / 4 = 邮件） */
  replenish: [
    { id: 'rp-1', name: '短信验证码' },
    { id: 'rp-2', name: 'OTP 动态口令' },
    { id: 'rp-3', name: '人脸识别' }
  ],
  /* 可信访问工具（TrustApplicationSelect） */
  trusted: [
    { id: 'tr-1', name: '竹云安全浏览器' },
    { id: 'tr-2', name: '零信任客户端' },
    { id: 'tr-3', name: '企业微信内置浏览器' }
  ],
  /* 智能体认证服务：agent_auth.* */
  agent: [
    { id: 'ag-1', name: 'MCP 身份认证服务', url: 'https://aiam.example.com', keyName: 'mcp-gateway', keyId: 'ak_9f2c1b7e', secret: 'sk_********************************' },
    { id: 'ag-2', name: '智能体身份服务（AIAM）', url: 'https://aiam.example.com/agent', keyName: 'ta-agent', keyId: 'ak_4d8a0c31', secret: 'sk_********************************' }
  ],
  /* IP策略：strategy.network_ip.* */
  ip: [
    { id: 'ip-1', type: 0, ip: '203.0.113.0-203.0.113.255', enable: 0, apps: ['零信任安全策略中心', 'OA办公'], detail: '情报库标记的扫描段' },
    { id: 'ip-2', type: 1, ip: '10.20.0.0-10.20.255.255', enable: 1, apps: [], detail: '北京办公网出口，跳过 IP 封禁' },
    { id: 'ip-3', type: 0, ip: '198.51.100.7', enable: 1, apps: [], detail: '历史攻击源' }
  ],
  /* 智能IP封禁：strategy.network_risk_ip.* */
  risk: [
    { id: 'rk-1', type: 1, state: 1, ip: '198.51.100.7', home: '荷兰 · 阿姆斯特丹', reason: '10 分钟内触发 WAF 高危规则 12 次', bt: '2026-12-12 09:12', ut: '2026-12-12 09:42' },
    { id: 'rk-2', type: 2, state: 1, ip: '203.0.113.88', home: '中国香港', reason: '单 IP 请求频次超阈值 6 倍', bt: '2026-12-12 10:05', ut: '2026-12-12 10:35' },
    { id: 'rk-3', type: 3, state: 2, ip: '192.0.2.45', home: '美国 · 加州', reason: 'SPA 端口探测', bt: '2026-12-11 22:40', ut: '2026-12-11 23:40' }
  ]
};
/* WAF 防护策略内置的规则清单（rule_class）：与 wafCats / wafRules 对齐，编辑抽屉回显 */
(function () {
  var d = window.SEC_DATA;
  if (!d || !d.waf || d.__wafRcInit) return;
  d.__wafRcInit = true;
  function rc(names) {
    return names.map(function (nm) {
      var c = (d.wafCats || []).filter(function (x) { return x.name === nm; })[0];
      if (!c) return null;
      var rs = (d.wafRules || []).filter(function (r) { return r.class_id === c.id; });
      return {
        id: c.id, name: c.name, rule_num: rs.length,
        rule: rs.map(function (r) {
          return { id: r.id, name: r.name, paranoia_level: r.paranoia_level, level: r.level, state: r.state, enable: r.state === 1 ? 1 : 2 };
        })
      };
    }).filter(Boolean);
  }
  var map = {
    'waf-1': ['SQL注入攻击', 'XSS脚本攻击'],
    'waf-2': ['SQL注入攻击', 'XSS脚本攻击', '命令执行攻击', '本地文件攻击', '工具扫描检测'],
    'waf-3': ['自定义WAF分类']
  };
  d.waf.forEach(function (w) { if (map[w.id]) w.rule_class = rc(map[w.id]); });
})();

/* 认证方式字典别名：其他页面（终端注册设置等）需要「A_90xx → 名称」时直接取这个 */
window.SEC_WAYS = window.SEC_DATA.ways;

/* 某个安全策略被哪些已发布应用引用（应用发布里选了该策略的才算） */
function secRefApps(kind, name) {
  var key = { waf: 'wafPolicy', cc: 'ccPolicy', fusing: 'fusePolicy', wm: 'wmPolicy',
    desen: 'desenPolicy', identity: 'authMethod', agent: 'mcpAuth' }[kind];
  if (!key) return [];
  var rows = (typeof PUB_ROWS_CACHE === 'function') ? PUB_ROWS_CACHE() : [];
  return rows.filter(function (r) { return r[key] === name; }).map(function (r) { return r.name; });
}
