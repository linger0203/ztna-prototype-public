/* ==========================================================================
   演示数据 · 终端 / 网络 / 审计 / 系统 / 资源补充
   口径：列名与筛选取自 1.8.4.0 public/locales/zh-CN/{terminal,network,audit,system,operator,setting}.json
   约定：每条记录必须有唯一 id；状态字段用中文字面值，页面用 autoSt 上色。
   ========================================================================== */

/* ============================== 终端 ============================== */

/* 在线用户：views/Terminal/User/index.vue（LABEL 用户ID/终端状态/终端标识/接入位置/用户IP/连接时间/在线时长/应用访问） */
var TERM_ONLINE_USERS = [
  { id: 'tu-1', uid: 'demo55', uidName: '演示用户55', trust: '可信', agent: 'ZT-8F3A21C4', loc: '广东省深圳市 · 科技园', ip: '10.20.21.118', ct: '2026-12-12 08:42:11', dur: '8 小时 21 分', app: 6 },
  { id: 'tu-2', uid: 'demo57', uidName: '演示用户57', trust: '可信', agent: 'ZT-8F3A22D9', loc: '广东省深圳市 · 科技园', ip: '10.20.21.121', ct: '2026-12-12 09:05:47', dur: '7 小时 58 分', app: 4 },
  { id: 'tu-3', uid: 'demo01', uidName: '演示用户01', trust: '未知', agent: 'ZT-8F3A230B', loc: '北京市海淀区 · 中关村', ip: '10.20.9.72', ct: '2026-12-12 09:31:20', dur: '7 小时 32 分', app: 2 },
  { id: 'tu-4', uid: 'demo58', uidName: '演示用户58', trust: '可信', agent: 'ZT-8F3A244E', loc: '上海市浦东新区 · 张江', ip: '10.21.3.44', ct: '2026-12-12 10:12:05', dur: '6 小时 51 分', app: 5 },
  { id: 'tu-5', uid: 'demo02', uidName: '演示用户02', trust: '可信', agent: 'ZT-8F3A2517', loc: '广东省深圳市 · 科技园', ip: '10.20.22.44', ct: '2026-12-12 10:48:33', dur: '6 小时 15 分', app: 3 },
  { id: 'tu-6', uid: 'demo36', uidName: '演示用户36', trust: '未知', agent: 'ZT-8F3A268A', loc: '中国香港 · 九龙', ip: '203.0.113.66', ct: '2026-12-12 11:02:58', dur: '6 小时 01 分', app: 1 },
  { id: 'tu-7', uid: 'demo30', uidName: '演示用户30', trust: '可信', agent: 'ZT-8F3A27C1', loc: '广东省深圳市 · 科技园', ip: '10.20.22.67', ct: '2026-12-12 11:40:19', dur: '5 小时 23 分', app: 4 },
  { id: 'tu-8', uid: 'demo59', uidName: '演示用户59', trust: '可信', agent: 'ZT-8F3A28F5', loc: '北京市海淀区 · 中关村', ip: '10.20.9.88', ct: '2026-12-12 13:15:42', dur: '3 小时 48 分', app: 2 },
  { id: 'tu-9', uid: 'demo60', uidName: '演示用户60', trust: '未知', agent: 'ZT-8F3A2937', loc: '广东省广州市 · 天河', ip: '10.22.7.19', ct: '2026-12-12 14:02:07', dur: '3 小时 01 分', app: 3 },
  { id: 'tu-10', uid: 'demo61', uidName: '演示用户61', trust: '可信', agent: 'ZT-8F3A2A4B', loc: '广东省深圳市 · 科技园', ip: '10.20.23.9', ct: '2026-12-12 14:36:55', dur: '2 小时 27 分', app: 5 }
];

/* 在线设备：views/Terminal/OnlineDevice/index.vue（14 列） */
var TERM_ONLINE_DEVICES = [
  { id: 'td-1', agent: 'ZT-8F3A21C4', fp: 'D8:9E:F3:21:C4:0A', host: 'L-DEMO55', os: 'Windows 11 23H2', user: '演示用户55', uid: 'demo55', grp: '总部办公组', loc: '广东省深圳市 · 科技园', ctrl: '控制器-深圳-01', ip: '10.20.21.118', sip: '10.20.21.118', eip: '203.0.113.21', vip: '169.254.11.8', ct: '2026-12-12 08:42:11', dur: '8 小时 21 分', spa: 126 },
  { id: 'td-2', agent: 'ZT-8F3A22D9', fp: 'D8:9E:F3:22:D9:11', host: 'M-DEMO57', os: 'macOS 15.2', user: '演示用户57', uid: 'demo57', grp: '研发组', loc: '广东省深圳市 · 科技园', ctrl: '控制器-深圳-01', ip: '10.20.21.121', sip: '10.20.21.121', eip: '203.0.113.22', vip: '169.254.11.9', ct: '2026-12-12 09:05:47', dur: '7 小时 58 分', spa: 88 },
  { id: 'td-3', agent: 'ZT-8F3A230B', fp: 'D8:9E:F3:23:0B:22', host: 'PC-DEMO01', os: 'Windows 10 22H2', user: '演示用户01', uid: 'demo01', grp: '北京分公司', loc: '北京市海淀区 · 中关村', ctrl: '控制器-北京-01', ip: '10.20.9.72', sip: '10.20.9.72', eip: '198.51.100.31', vip: '169.254.12.3', ct: '2026-12-12 09:31:20', dur: '7 小时 32 分', spa: 42 },
  { id: 'td-4', agent: 'ZT-8F3A244E', fp: 'D8:9E:F3:24:4E:33', host: 'U-DEMO58', os: 'Ubuntu 24.04', user: '演示用户58', uid: 'demo58', grp: '研发组', loc: '上海市浦东新区 · 张江', ctrl: '控制器-上海-01', ip: '10.21.3.44', sip: '10.21.3.44', eip: '192.0.2.44', vip: '169.254.13.7', ct: '2026-12-12 10:12:05', dur: '6 小时 51 分', spa: 64 },
  { id: 'td-5', agent: 'ZT-8F3A2517', fp: 'D8:9E:F3:25:17:44', host: 'L-DEMO02', os: 'Windows 11 24H2', user: '演示用户02', uid: 'demo02', grp: '总部办公组', loc: '广东省深圳市 · 科技园', ctrl: '控制器-深圳-02', ip: '10.20.22.44', sip: '10.20.22.44', eip: '203.0.113.25', vip: '169.254.11.15', ct: '2026-12-12 10:48:33', dur: '6 小时 15 分', spa: 71 },
  { id: 'td-6', agent: 'ZT-8F3A268A', fp: 'D8:9E:F3:26:8A:55', host: 'MAC-DEMO36', os: 'macOS 14.7', user: '演示用户36', uid: 'demo36', grp: '移动办公组', loc: '中国香港 · 九龙', ctrl: '控制器-深圳-02', ip: '203.0.113.66', sip: '203.0.113.66', eip: '203.0.113.66', vip: '169.254.11.21', ct: '2026-12-12 11:02:58', dur: '6 小时 01 分', spa: 18 },
  { id: 'td-7', agent: 'ZT-8F3A27C1', fp: 'D8:9E:F3:27:C1:66', host: 'L-DEMO30', os: 'Kylin V10 SP3', user: '演示用户30', uid: 'demo30', grp: '信创终端组', loc: '广东省深圳市 · 科技园', ctrl: '控制器-深圳-01', ip: '10.20.22.67', sip: '10.20.22.67', eip: '203.0.113.27', vip: '169.254.11.33', ct: '2026-12-12 11:40:19', dur: '5 小时 23 分', spa: 55 },
  { id: 'td-8', agent: 'ZT-8F3A28F5', fp: 'D8:9E:F3:28:F5:77', host: 'PC-DEMO59', os: 'Windows 11 23H2', user: '演示用户59', uid: 'demo59', grp: '北京分公司', loc: '北京市海淀区 · 中关村', ctrl: '控制器-北京-01', ip: '10.20.9.88', sip: '10.20.9.88', eip: '198.51.100.35', vip: '169.254.12.8', ct: '2026-12-12 13:15:42', dur: '3 小时 48 分', spa: 33 },
  { id: 'td-9', agent: 'ZT-8F3A2937', fp: 'D8:9E:F3:29:37:88', host: 'L-DEMO60', os: 'Windows 11 23H2', user: '演示用户60', uid: 'demo60', grp: '总部办公组', loc: '广东省广州市 · 天河', ctrl: '控制器-深圳-02', ip: '10.22.7.19', sip: '10.22.7.19', eip: '203.0.113.41', vip: '169.254.11.44', ct: '2026-12-12 14:02:07', dur: '3 小时 01 分', spa: 27 },
  { id: 'td-10', agent: 'ZT-8F3A2A4B', fp: 'D8:9E:F3:2A:4B:99', host: 'L-DEMO61', os: 'Windows 10 22H2', user: '演示用户61', uid: 'demo61', grp: '总部办公组', loc: '广东省深圳市 · 科技园', ctrl: '控制器-深圳-01', ip: '10.20.23.9', sip: '10.20.23.9', eip: '203.0.113.28', vip: '169.254.11.51', ct: '2026-12-12 14:36:55', dur: '2 小时 27 分', spa: 19 }
];

/* 终端分组：views/Terminal/Manage/Group/index.vue */
var TERM_GROUPS = [
  { id: 'tg-1', name: '总部办公组', plat: 'pc桌面版', portalTitle: '总部统一门户', total: 168, online: 121, portal: 1, login: 1, auth: 1, sdpLimit: 0, limit: 1, wl: 0, desen: 1, wm: 1, oversea: 0, trusted: 1 },
  { id: 'tg-2', name: '研发组', plat: 'pc桌面版', portalTitle: '研发应用门户', total: 92, online: 74, portal: 1, login: 1, auth: 1, sdpLimit: 0, limit: 0, wl: 1, desen: 1, wm: 0, oversea: 0, trusted: 0 },
  { id: 'tg-3', name: '北京分公司', plat: 'pc桌面版', portalTitle: '北京分公司门户', total: 46, online: 28, portal: 1, login: 1, auth: 1, sdpLimit: 0, limit: 1, wl: 0, desen: 1, wm: 1, oversea: 0, trusted: 1 },
  { id: 'tg-4', name: '移动办公组', plat: '移动端', portalTitle: '移动接入门户', total: 213, online: 96, portal: 1, login: 1, auth: 0, sdpLimit: 1, limit: 1, wl: 0, desen: 0, wm: 0, oversea: 1, trusted: 0 },
  { id: 'tg-5', name: '信创终端组', plat: '信创桌面版', portalTitle: '信创终端门户', total: 57, online: 41, portal: 1, login: 1, auth: 1, sdpLimit: 0, limit: 0, wl: 1, desen: 1, wm: 1, oversea: 0, trusted: 1 }
];

/* 终端设备：views/Terminal/Manage/Device/index.vue（含回收站字段） */
var TERM_DEVICES = [
  { id: 'tdev-1', agent: 'ZT-8F3A21C4', host: 'L-DEMO55', fp: 'D8:9E:F3:21:C4:0A', owner: '演示用户55', uid: 'demo55', trustAt: '2026-06-12 10:20', grp: '总部办公组', plat: 'pc桌面版', os: 'Windows 11 23H2', last: '2026-12-12 08:42', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-2', agent: 'ZT-8F3A22D9', host: 'M-DEMO57', fp: 'D8:9E:F3:22:D9:11', owner: '演示用户57', uid: 'demo57', trustAt: '2026-05-08 14:02', grp: '研发组', plat: 'pc桌面版', os: 'macOS 15.2', last: '2026-12-12 09:05', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-3', agent: 'ZT-8F3A230B', host: 'PC-DEMO01', fp: 'D8:9E:F3:23:0B:22', owner: '演示用户01', uid: 'demo01', trustAt: '2026-07-19 09:31', grp: '北京分公司', plat: 'pc桌面版', os: 'Windows 10 22H2', last: '2026-12-12 09:31', idle: 0, ver: '1.8.3.9', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-4', agent: 'ZT-8F3A244E', host: 'U-DEMO58', fp: 'D8:9E:F3:24:4E:33', owner: '演示用户58', uid: 'demo58', trustAt: '2026-08-02 16:44', grp: '研发组', plat: 'pc桌面版', os: 'Ubuntu 24.04', last: '2026-12-12 10:12', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-5', agent: 'ZT-8F3A2517', host: 'L-DEMO02', fp: 'D8:9E:F3:25:17:44', owner: '演示用户02', uid: 'demo02', trustAt: '2026-03-11 11:08', grp: '总部办公组', plat: 'pc桌面版', os: 'Windows 11 24H2', last: '2026-12-12 10:48', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-6', agent: 'ZT-8F3A268A', host: 'MAC-DEMO36', fp: 'D8:9E:F3:26:8A:55', owner: '演示用户36', uid: 'demo36', trustAt: '2026-09-15 08:12', grp: '移动办公组', plat: '移动端', os: 'macOS 14.7', last: '2026-12-12 11:02', idle: 0, ver: '1.8.4.0', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-7', agent: 'ZT-8F3A27C1', host: 'L-DEMO30', fp: 'D8:9E:F3:27:C1:66', owner: '演示用户30', uid: 'demo30', trustAt: '2026-02-20 13:26', grp: '信创终端组', plat: '信创桌面版', os: 'Kylin V10 SP3', last: '2026-12-12 11:40', idle: 0, ver: '1.8.4.1', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-8', agent: 'ZT-8F3A28F5', host: 'PC-DEMO59', fp: 'D8:9E:F3:28:F5:77', owner: '演示用户59', uid: 'demo59', trustAt: '2026-04-09 15:55', grp: '北京分公司', plat: 'pc桌面版', os: 'Windows 11 23H2', last: '2026-12-12 13:15', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-9', agent: 'ZT-8F3A2937', host: 'L-DEMO60', fp: 'D8:9E:F3:29:37:88', owner: '演示用户60', uid: 'demo60', trustAt: '2026-10-01 09:02', grp: '总部办公组', plat: 'pc桌面版', os: 'Windows 11 23H2', last: '2026-12-12 14:02', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-10', agent: 'ZT-8F3A2A4B', host: 'L-DEMO61', fp: 'D8:9E:F3:2A:4B:99', owner: '演示用户61', uid: 'demo61', trustAt: '2026-01-18 10:33', grp: '总部办公组', plat: 'pc桌面版', os: 'Windows 10 22H2', last: '2026-12-12 14:36', idle: 0, ver: '1.8.4.2', state: '正常', online: '在线', recycle: '', recycleAt: '' },
  { id: 'tdev-11', agent: 'ZT-8F3A2B31', host: 'PC-DEMO22', fp: 'D8:9E:F3:2B:31:AA', owner: '演示用户22', uid: 'demo22', trustAt: '2026-07-05 17:20', grp: '总部办公组', plat: 'pc桌面版', os: 'Windows 11 23H2', last: '2026-11-02 18:40', idle: 40, ver: '1.8.3.9', state: '禁用', online: '离线', recycle: '闲置回收', recycleAt: '2026-12-11 02:00' },
  { id: 'tdev-12', agent: 'ZT-8F3A2C52', host: 'PC-DEMO62', fp: 'D8:9E:F3:2C:52:BB', owner: '演示用户62', uid: 'demo62', trustAt: '2026-08-22 09:14', grp: '研发组', plat: 'pc桌面版', os: 'Windows 10 22H2', last: '2026-12-10 20:11', idle: 2, ver: '1.8.3.9', state: '未激活', online: '离线', recycle: '未激活回收', recycleAt: '2026-12-12 02:00' }
];

/* 终端注册：views/Terminal/Manage/Register/index.vue */
var TERM_REGISTERS = [
  { id: 'trg-1', uid: 'demo63', fp: 'D8:9E:F3:31:11:01', os: 'Windows 11 23H2', agent: 'ZT-8F3A3101', grp: '总部办公组', rt: '2026-12-12 09:12', at: '2026-12-12 09:20', approver: '演示用户55', st: '通过' },
  { id: 'trg-2', uid: 'demo67', fp: 'D8:9E:F3:31:12:02', os: 'macOS 15.2', agent: 'ZT-8F3A3102', grp: '研发组', rt: '2026-12-12 10:05', at: '2026-12-12 10:18', approver: '演示用户57', st: '通过' },
  { id: 'trg-3', uid: 'demo64', fp: 'D8:9E:F3:31:13:03', os: 'Windows 10 22H2', agent: 'ZT-8F3A3103', grp: '北京分公司', rt: '2026-12-12 11:31', at: '', approver: '', st: '待审批' },
  { id: 'trg-4', uid: 'demo66', fp: 'D8:9E:F3:31:14:04', os: 'Kylin V10 SP3', agent: 'ZT-8F3A3104', grp: '信创终端组', rt: '2026-12-12 13:47', at: '', approver: '', st: '待审批' },
  { id: 'trg-5', uid: 'demo65', fp: 'D8:9E:F3:31:15:05', os: 'Ubuntu 24.04', agent: 'ZT-8F3A3105', grp: '研发组', rt: '2026-12-11 16:22', at: '2026-12-11 16:40', approver: '演示用户57', st: '不通过' }
];

/* 终端认证策略：views/Terminal/Security/Auth/index.vue */
var TERM_AUTH = [
  { id: 'ta-1', name: '默认终端认证策略', svc: '竹云零信任认证中心', c1: '密码认证', w1: '账密+OTP', c2: '短信验证码', w2: '账号+短信', c3: '', w3: '', valid: '7天免登录', nologin: 1 },
  { id: 'ta-2', name: '研发高敏认证策略', svc: '竹云零信任认证中心', c1: '密码认证', w1: '账密+OTP', c2: '扫码认证', w2: 'E账通扫码', c3: '人脸识别', w3: '人脸', valid: '1天免登录', nologin: 1 },
  { id: 'ta-3', name: '移动端免登录策略', svc: '竹云IAM7.0', c1: '扫码认证', w1: 'E账通扫码', c2: '', w2: '', c3: '', w3: '', valid: '30天免登录', nologin: 1 },
  { id: 'ta-4', name: '访客终端认证策略', svc: '竹云零信任认证中心', c1: '短信验证码', w1: '账号+短信', c2: '', w2: '', c3: '', w3: '', valid: '1天免登录', nologin: 0 }
];

/* 流量限速：views/Terminal/Security/RateLimit/index.vue */
var TERM_RATE = [
  { id: 'trl-1', name: '默认限速策略', desc: '办公场景通用限速', action: '阻塞', fwd: 2048, tun: 4096, alert: 1 },
  { id: 'trl-2', name: '研发大流量策略', desc: '代码拉取、构建产物上传放行较高', action: '放行', fwd: 8192, tun: 16384, alert: 1 },
  { id: 'trl-3', name: '访客严格限速', desc: '访客终端只保证基础办公', action: '丢弃', fwd: 256, tun: 512, alert: 0 }
];

/* 基线策略：views/Terminal/Security/Check/index.vue（防火墙杀毒 + EDR 基线） */
/* 基线策略分类：views/Terminal/Security/Check/index.vue（AS_1000 基础防护 / AS_2000 软件合规 / AS_3000 进程合规） */
var TERM_CHECK_CLASS = [
  { id: 'tcc-1', code: 'AS_1000', name: '基础防护', desc: '防火墙与杀毒软件运行检查，不满足时限制终端接入', enable: 1 },
  { id: 'tcc-2', code: 'AS_2000', name: '软件合规', desc: '按终端平台维护允许 / 禁止安装的软件清单', enable: 1 },
  { id: 'tcc-3', code: 'AS_3000', name: '进程合规', desc: '按终端平台维护允许 / 禁止运行的进程清单', enable: 0 }
];
/* 基础防护表单：BasicProtect.vue（1 必须运行 / 2 禁止运行 / 0 不限制） */
var TERM_CHECK_BASIC = {
  assid: 'AS_1000', enable: 1,
  firewall: '必须运行', firewallRule: 1,
  domain: 2, privateNet: 1, publicNet: 1,
  antivirus: '必须运行', antivirusRule: 1, autoUpdateDb: 1,
  edrBaseline: 1, edrForbid: 1
};
/* 软件清单：ApplicationProtect.vue 应用软件表 */
var TERM_SOFT_LIST = [
  { id: 'tsf-1', os: 'Windows', name: '企业微信', desc: '企业办公即时通讯客户端', appId: 'com.tencent.wework', install: '必须安装', rule: 'C:/Program Files/WXWork/WXWork.exe', ctime: '2026-10-12 09:24' },
  { id: 'tsf-2', os: 'Windows', name: 'AnyDesk', desc: '第三方远程桌面工具', appId: 'com.anydesk.client', install: '禁止安装', rule: 'AnyDesk.exe', ctime: '2026-10-12 09:31' },
  { id: 'tsf-3', os: 'Windows', name: '竹云 EDR', desc: '终端检测与响应客户端', appId: 'com.example.edr', install: '必须安装', rule: 'C:/Program Files/BambooCloud/EDR/edr.exe', ctime: '2026-10-19 10:02' },
  { id: 'tsf-4', os: '信创桌面', name: '奇安信天擎', desc: '信创终端防病毒客户端', appId: 'com.qianxin.tianqing', install: '必须安装', rule: '/opt/qianxin/tianqing/tianqing', ctime: '2026-11-03 11:48' }
];
/* 进程清单：ApplicationProtect.vue 运行进程表 */
var TERM_PROC_LIST = [
  { id: 'tpr-1', os: 'Windows', name: 'WXWork.exe', desc: '企业微信主进程', pid: 'com.tencent.wework', rule: '进程路径包含 WXWork/WXWork.exe', check: '必须运行', ctime: '2026-10-12 09:26' },
  { id: 'tpr-2', os: 'Windows', name: 'AnyDesk.exe', desc: '远程桌面服务进程', pid: 'com.anydesk.service', rule: '进程名等于 AnyDesk.exe', check: '禁止运行', ctime: '2026-10-12 09:33' },
  { id: 'tpr-3', os: 'Windows', name: 'Thunder.exe', desc: '迅雷下载主进程', pid: 'com.xunlei.thunder', rule: '进程名等于 Thunder.exe', check: '禁止运行', ctime: '2026-10-20 14:10' },
  { id: 'tpr-4', os: '信创桌面', name: 'edr-agent', desc: '竹云 EDR 常驻进程', pid: 'com.example.edr', rule: '进程名等于 edr-agent', check: '必须运行', ctime: '2026-11-03 11:52' }
];

/* 应用合规：views/Terminal/Security/AppCheck/index.vue */
var TERM_APPCHECK = [
  { id: 'tac-1', name: '企业微信', os: 'Windows', desc: '企业办公即时通讯客户端', appId: 'com.tencent.wework', install: '必须安装', installRule: 'C:/Program Files/WXWork/WXWork.exe', run: '不限制', runRule: '', effect: '允许接入', warn: 1 },
  { id: 'tac-2', name: 'AnyDesk', os: 'Windows', desc: '第三方远程桌面工具', appId: 'com.anydesk.client', install: '禁止安装', installRule: 'AnyDesk.exe（注册表卸载项匹配）', run: '禁止运行', runRule: 'AnyDesk.exe', effect: '禁止接入', warn: 1 },
  { id: 'tac-3', name: '竹云 EDR', os: '信创桌面', desc: '终端检测与响应客户端', appId: 'com.example.edr', install: '必须安装', installRule: '/opt/bamboo/edr/edr-agent', run: '必须运行', runRule: 'edr-agent 进程常驻', effect: '允许接入', warn: 0 },
  { id: 'tac-4', name: '迅雷', os: 'Windows', desc: 'P2P 下载工具，占用带宽', appId: 'com.xunlei.thunder', install: '禁止安装', installRule: 'Thunder.exe', run: '不限制', runRule: '', effect: '允许接入', warn: 1 }
];

/* SPA 策略：views/Terminal/Security/AgentSpa/index.vue（单例配置） */
var TERM_SPA = {
  agentOn: 1, agentWin: 60, agentTimes: 20,
  ipOn: 0, ipWin: 60, ipTimes: 100,
  hbInterval: 60, hbLoss: 3,
  smartOn: 1, smartMin: 15,
  singleResp: 1
};

/* 客户端版本：views/Terminal/Client/Version/index.vue + AddVersion.vue + ClientVersion.vue
   字段对齐研发：name（版本名称）/ version（版本号）/ address（文件服务器）/ 各平台下载地址 /
   version_info / create_time / status / download_method；win7…legacy 字段留给统计图平台筛选。 */
var TERM_FILE_SERVERS = [
  { id: 'fs-1', name: '深圳文件服务器', address: 'https://files.sz.example.com' },
  { id: 'fs-2', name: '北京文件服务器', address: 'https://files.bj.example.com' }
];
var TERM_VERSIONS = [
  {
    id: 'tv-1', name: 'V1.8.4.2', no: '1.8.4.2', version: '1.8.4.2', status: 1, download_method: 2,
    address: 'https://files.sz.example.com', version_info: 'V1.8.4.2', create_time: '2026-11-28 10:00',
    win7: 1, win: 1, arm: 1, x86: 1, mac: 1, android: 1, harmony: 1,
    win7_download_url: '/download/1.8.4.2/SAGClient_1.8.4.2_win7.exe',
    win_download_url: '/download/1.8.4.2/SAGClient_1.8.4.2.exe',
    mac_download_url: '/download/1.8.4.2/SAGClient_1.8.4.2.pkg',
    deb_arm_download_url: '/download/1.8.4.2/sagclient_1.8.4.2_arm64.deb',
    deb_x64_download_url: '/download/1.8.4.2/sagclient_1.8.4.2_amd64.deb', deb_x_64_download_url: '/download/1.8.4.2/sagclient_1.8.4.2_amd64.deb',
    android_download_url: '/download/1.8.4.2/SAGClient_1.8.4.2.apk',
    harmony_os_download_url: '/download/1.8.4.2/SAGClient_1.8.4.2.hap',
    file: 'SAGClient_1.8.4.2.exe', rt: '2026-11-28 10:00', method: '从服务器下载', st: '已发布'
  },
  {
    id: 'tv-2', name: 'V1.8.4.1', no: '1.8.4.1', version: '1.8.4.1', status: 1, download_method: 2,
    address: 'https://files.sz.example.com', version_info: 'V1.8.4.1', create_time: '2026-10-16 14:30',
    win7: 1, win: 1, arm: 1, x86: 0, mac: 1, android: 1, harmony: 0,
    win7_download_url: '/download/1.8.4.1/SAGClient_1.8.4.1_win7.exe',
    win_download_url: '/download/1.8.4.1/SAGClient_1.8.4.1.exe',
    mac_download_url: '/download/1.8.4.1/SAGClient_1.8.4.1.pkg',
    deb_arm_download_url: '/download/1.8.4.1/sagclient_1.8.4.1_arm64.deb',
    android_download_url: '/download/1.8.4.1/SAGClient_1.8.4.1.apk',
    file: 'SAGClient_1.8.4.1.exe', rt: '2026-10-16 14:30', method: '从服务器下载', st: '已发布'
  },
  {
    id: 'tv-3', name: 'V1.8.4.0', no: '1.8.4.0', version: '1.8.4.0', status: 1, download_method: 1,
    address: 'https://files.bj.example.com', version_info: 'V1.8.4.0', create_time: '2026-09-08 09:15',
    win7: 0, win: 1, arm: 1, x86: 1, mac: 0, android: 0, harmony: 0,
    win_download_url: '/download/1.8.4.0/SAGClient_1.8.4.0.exe',
    deb_arm_download_url: '/download/1.8.4.0/sagclient_1.8.4.0_arm64.deb',
    deb_x64_download_url: '/download/1.8.4.0/sagclient_1.8.4.0_amd64.deb', deb_x_64_download_url: '/download/1.8.4.0/sagclient_1.8.4.0_amd64.deb',
    file: 'SAGClient_1.8.4.0.exe', rt: '2026-09-08 09:15', method: '下载链接', st: '已发布'
  },
  {
    id: 'tv-4', name: 'V1.8.3.9', no: '1.8.3.9', version: '1.8.3.9', status: 1, download_method: 2,
    address: 'https://files.sz.example.com', version_info: 'V1.8.3.9', create_time: '2026-07-22 16:40',
    win7: 1, win: 1, arm: 0, x86: 1, mac: 0, android: 0, harmony: 0,
    win7_download_url: '/download/1.8.3.9/SAGClient_1.8.3.9_win7.exe',
    win_download_url: '/download/1.8.3.9/SAGClient_1.8.3.9.exe',
    deb_x64_download_url: '/download/1.8.3.9/sagclient_1.8.3.9_amd64.deb', deb_x_64_download_url: '/download/1.8.3.9/sagclient_1.8.3.9_amd64.deb',
    file: 'SAGClient_1.8.3.9.exe', rt: '2026-07-22 16:40', method: '从服务器下载', st: '已发布'
  },
  {
    id: 'tv-5', name: 'V1.8.5.0', no: '1.8.5.0', version: '1.8.5.0', status: 2, download_method: 2,
    address: 'https://files.sz.example.com', version_info: 'V1.8.5.0', create_time: '2026-12-12 17:00',
    win7: 1, win: 1, arm: 1, x86: 1, mac: 1, android: 1, harmony: 1,
    win7_download_url: '/download/1.8.5.0/SAGClient_1.8.5.0_win7.exe',
    win_download_url: '/download/1.8.5.0/SAGClient_1.8.5.0.exe',
    mac_download_url: '/download/1.8.5.0/SAGClient_1.8.5.0.pkg',
    deb_arm_download_url: '/download/1.8.5.0/sagclient_1.8.5.0_arm64.deb',
    deb_x64_download_url: '/download/1.8.5.0/sagclient_1.8.5.0_amd64.deb', deb_x_64_download_url: '/download/1.8.5.0/sagclient_1.8.5.0_amd64.deb',
    android_download_url: '/download/1.8.5.0/SAGClient_1.8.5.0.apk',
    harmony_os_download_url: '/download/1.8.5.0/SAGClient_1.8.5.0.hap',
    file: 'SAGClient_1.8.5.0.exe', rt: '', method: '从服务器下载', st: '灰度中'
  }
];
/* 版本分布（环形图口径：已升级 / 未升级 / 未激活 / 禁用） */
var TERM_VERSION_DIST = [
  { n: 'V1.8.4.2', v: 318 },
  { n: 'V1.8.4.1', v: 96 },
  { n: 'V1.8.4.0', v: 54 },
  { n: 'V1.8.3.9', v: 41 },
  { n: 'V1.8.5.0', v: 12 }
];
/* 升级策略（客户端升级页） */
var TERM_UPGRADE = {
  target: 'V1.8.4.2', mode: '灰度升级', daily: 500, rate: 80,
  timing: '完成客户端下载后在下次重新启动时升级',
  orgs: [
    { org: '总部（深圳）', done: 168, all: 180 },
    { org: '北京分公司', done: 40, all: 46 },
    { org: '上海研发中心', done: 21, all: 57 },
    { org: '移动办公组', done: 96, all: 213 }
  ]
};

/* ============================== 网络 ============================== */

/* 控制器：views/Network/Device/Control/index.vue */
var NET_CONTROLLERS = [
  { id: 'nc-1', name: '控制器-深圳-01', describe: '总部主控，承载办公与研发应用的策略决策', svc: '深圳主服务集群', st: '在线', tip: '10.20.0.11', mip: '10.20.0.21', master: '策略引擎-深圳-A', reserve: '策略引擎-深圳-B', term: 121, user: 96 },
  { id: 'nc-2', name: '控制器-深圳-02', describe: '总部主控备用节点，与 01 组成主备', svc: '深圳主服务集群', st: '在线', tip: '10.20.0.12', mip: '10.20.0.22', master: '策略引擎-深圳-A', reserve: '策略引擎-深圳-B', term: 74, user: 58 },
  { id: 'nc-3', name: '控制器-北京-01', describe: '北京灾备主控，灾备切换后接管全部决策', svc: '北京灾备服务集群', st: '在线', tip: '10.20.0.11', mip: '10.20.0.21', master: '策略引擎-北京-A', reserve: '', term: 28, user: 21 },
  { id: 'nc-4', name: '控制器-上海-01', describe: '上海研发测试环境主控', svc: '上海研发服务集群', st: '离线', tip: '10.21.0.11', mip: '10.21.0.21', master: '策略引擎-上海-A', reserve: '', term: 0, user: 0 }
];

/* 网关集群：views/Network/Device/Colony/index.vue（节点 + 集群两级） */
/* 网关集群：字段口径取 views/Network/Device/Colony/GatewayCluster.vue
   （is_slb / group_ip / group_ipv6_ip / is_demotion / cpu_max·min / memory_max·min /
     log_cluster_switch / log_cluster_id），desc·type·ip 为旧别名，保留兼容其它页引用 */
var NET_CLUSTERS = [
  { id: 'cl-1', name: '深圳网关集群', description: '总部生产出口，承载办公与研发应用', group_type: '安全接入网关',
    is_slb: 1, group_ip: 'gw.sz.example.com', group_ipv6_ip: '',
    is_demotion: 1, cpu_max_value: 80, cpu_min_value: 60, memory_max_value: 85, memory_min_value: 65,
    log_cluster_switch: 1, log_cluster_id: 'nl-1',
    desc: '总部生产出口，承载办公与研发应用', type: '安全接入网关', ip: 'gw.sz.example.com' },
  { id: 'cl-2', name: '北京网关集群', description: '灾备出口，承载密钥与报表类应用', group_type: '数据中心网关',
    is_slb: 1, group_ip: 'gw.bj.example.com', group_ipv6_ip: '2408:8000::1',
    is_demotion: 1, cpu_max_value: 80, cpu_min_value: 60, memory_max_value: 85, memory_min_value: 65,
    log_cluster_switch: 1, log_cluster_id: 'nl-2',
    desc: '灾备出口，承载密钥与报表类应用', type: '数据中心网关', ip: 'gw.bj.example.com' },
  { id: 'cl-3', name: 'API 接入集群', description: '对外 API 与 MCP 服务统一接入', group_type: 'API接入网关',
    is_slb: 0, group_ip: '', group_ipv6_ip: '',
    is_demotion: 0, cpu_max_value: 75, cpu_min_value: 55, memory_max_value: 80, memory_min_value: 60,
    log_cluster_switch: 0, log_cluster_id: '',
    desc: '对外 API 与 MCP 服务统一接入', type: 'API接入网关', ip: 'api.example.com' },
  { id: 'cl-4', name: 'MCP 服务集群', description: '智能体工具调用接入', group_type: 'MCP服务网关',
    is_slb: 0, group_ip: '', group_ipv6_ip: '',
    is_demotion: 0, cpu_max_value: 75, cpu_min_value: 55, memory_max_value: 80, memory_min_value: 60,
    log_cluster_switch: 1, log_cluster_id: 'nl-1',
    desc: '智能体工具调用接入', type: 'MCP服务网关', ip: 'mcp-gw.example.com' }
];
var NET_NODES = [
  { id: 'nn-1', name: '网关-深圳-01', cl: '深圳网关集群', gtype: '安全接入网关', tip: '203.0.113.101', tip6: '', aip: '10.20.1.11', mip: '10.20.9.11', net: '深圳办公有线', user: 121, tun: 84, st: '在线' },
  { id: 'nn-2', name: '网关-深圳-02', cl: '深圳网关集群', gtype: '安全接入网关', tip: '203.0.113.102', tip6: '', aip: '10.20.1.12', mip: '10.20.9.12', net: '深圳办公无线', user: 74, tun: 51, st: '在线' },
  { id: 'nn-3', name: '网关-北京-01', cl: '北京网关集群', gtype: '数据中心网关', tip: '198.51.100.101', tip6: '', aip: '10.20.1.11', mip: '10.20.9.11', net: '北京办公网', user: 28, tun: 19, st: '在线' },
  { id: 'nn-4', name: '网关-北京-02', cl: '北京网关集群', gtype: '数据中心网关', tip: '198.51.100.102', tip6: '', aip: '10.20.1.12', mip: '10.20.9.12', net: '北京办公网', user: 0, tun: 0, st: '离线' },
  { id: 'nn-5', name: '网关-API-01', cl: 'API 接入集群', gtype: 'API接入网关', tip: '203.0.113.111', tip6: '', aip: '10.20.2.11', mip: '10.20.9.21', net: '深圳办公有线', user: 0, tun: 132, st: '在线' },
  { id: 'nn-6', name: '网关-MCP-01', cl: 'MCP 服务集群', gtype: 'MCP服务网关', tip: '203.0.113.121', tip6: '', aip: '10.20.3.11', mip: '10.20.9.31', net: '深圳办公有线', user: 0, tun: 46, st: '在线' }
];

/* 策略引擎：views/Network/Device/Strategy/index.vue */
var NET_ENGINES = [
  { id: 'ne-1', name: '策略引擎-深圳-A', desc: '深圳主用策略引擎', st: '正常', addr: '10.20.4.11', port: 8443, def: 1, keyId: 'pe_sz_a', log: 1 },
  { id: 'ne-2', name: '策略引擎-深圳-B', desc: '深圳备用策略引擎', st: '正常', addr: '10.20.4.12', port: 8443, def: 0, keyId: 'pe_sz_b', log: 1 },
  { id: 'ne-3', name: '策略引擎-北京-A', desc: '北京灾备策略引擎', st: '告警', addr: '10.20.4.11', port: 8443, def: 0, keyId: 'pe_bj_a', log: 1 },
  { id: 'ne-4', name: '策略引擎-上海-A', desc: '上海研发策略引擎', st: '离线', addr: '10.21.4.11', port: 8443, def: 0, keyId: 'pe_sh_a', log: 0 }
];

/* 日志服务：views/Network/Device/Log/index.vue */
var NET_LOGS = [
  { id: 'nl-1', name: '深圳日志集群', desc: '总部生产日志主集群', st: '正常', hosts: 3, def: 1, auth: 1, syslog: 1, kafka: 0, space: '62%' },
  { id: 'nl-2', name: '北京日志集群', desc: '灾备日志集群', st: '正常', hosts: 2, def: 0, auth: 1, syslog: 0, kafka: 1, space: '38%' },
  { id: 'nl-3', name: '上海日志集群', desc: '研发联调日志集群', st: '离线', hosts: 1, def: 0, auth: 0, syslog: 0, kafka: 0, space: '—' }
];
/* 日志存储策略（天） */
var NET_LOG_KEEP = {
  operation: 180, warn: 180, auth: 90, session: 90, secure: 90,
  monitor: 365, app: 90, api: 90, mail: 90
};
/* 日志转发配置：views/Network/Device/Log/StorageStrategy.vue */
var NET_LOG_FORWARD = {
  log_forward: 1,
  forward_content: {
    is_app_access: 1, is_api: 1, is_operation: 1,
    is_user_conversation: 0, is_agent_conversation: 0, is_dlp: 0,
    warn: { is_enable: 1, is_remind: 0, is_warn: 1, is_error: 1 },
    security: { is_enable: 1, is_high: 1, is_medium: 1, is_low: 0 }
  },
  enable_syslog: 1, enable_kafka: 0, syslog_mode: 0,
  syslog_host: [{ host: '10.20.0.31', port: 514 }],
  kafka_host: [{ host: '10.20.0.32', port: 9092 }]
};

/* 设备证书：views/Network/Device/Cert/index.vue
   左树子节点 = query/screen 返回的设备分组（研发过滤掉 group_id === 'console'，
   控制器组不进树、也不进右侧设备筛选，只在根节点"设备证书"的全量列表里出现）。 */
var NET_CERT_GROUPS = [
  { id: '1', name: '深圳网关组', devices: [{ id: 'cd-2', name: '网关-深圳-01' }, { id: 'cd-3', name: '网关-深圳-02' }] },
  { id: '2', name: '北京网关组', devices: [{ id: 'cd-4', name: '网关-北京-01' }] }
];
/* 字段口径照 CertDeviceItem.vue / DeviceCert.vue：
   cert_type 0=RSA标准证书 1=SM2国密证书；device_status 1=启用 0=停用；
   RSA 用 crt_name / key_name，SM2 用 gm_ 与 gm_encryption_ 四件套。 */
var NET_CERTS = [
  {
    id: 'nc-1', group_id: 'console', device_id: 'cd-1', device_name: '控制器-主用',
    cert_type: 0, device_status: 1,
    crt_name: 'console-server.crt', crt_id: 'f-101', key_name: 'console-server.key', key_id: 'f-102',
    gm_crt_name: '', gm_crt_id: '', gm_key_name: '', gm_key_id: '',
    gm_encryption_crt_name: '', gm_encryption_crt_id: '', gm_encryption_key_name: '', gm_encryption_key_id: ''
  },
  {
    id: 'nc-2', group_id: '1', device_id: 'cd-2', device_name: '网关-深圳-01',
    cert_type: 1, device_status: 1,
    crt_name: '', crt_id: '', key_name: '', key_id: '',
    gm_key_name: 'gm_sign.key', gm_key_id: 'f-201',
    gm_crt_name: 'gm_sign.cer', gm_crt_id: 'f-202',
    gm_encryption_key_name: 'gm_enc.key', gm_encryption_key_id: 'f-203',
    gm_encryption_crt_name: 'gm_enc.cer', gm_encryption_crt_id: 'f-204'
  },
  {
    id: 'nc-3', group_id: '1', device_id: 'cd-3', device_name: '网关-深圳-02',
    cert_type: 0, device_status: 0,
    crt_name: 'sz-gw02.crt', crt_id: 'f-301', key_name: 'sz-gw02.key', key_id: 'f-302',
    gm_crt_name: '', gm_crt_id: '', gm_key_name: '', gm_key_id: '',
    gm_encryption_crt_name: '', gm_encryption_crt_id: '', gm_encryption_key_name: '', gm_encryption_key_id: ''
  },
  {
    id: 'nc-4', group_id: '2', device_id: 'cd-4', device_name: '网关-北京-01',
    cert_type: 1, device_status: 1,
    crt_name: '', crt_id: '', key_name: '', key_id: '',
    gm_key_name: 'bj_gm_sign.key', gm_key_id: 'f-401',
    gm_crt_name: 'bj_gm_sign.cer', gm_crt_id: 'f-402',
    gm_encryption_key_name: 'bj_gm_enc.key', gm_encryption_key_id: 'f-403',
    gm_encryption_crt_name: 'bj_gm_enc.cer', gm_encryption_crt_id: 'f-404'
  }
];
/* 可信根证书卡片：name / cert_type / cert_name（证书文件）/ inc_name（CA机构） */
var NET_ROOT_CERTS = [
  { id: 'nr-1', name: '竹云企业 CA 根证书', cert_type: 0, cert_name: 'example-root-ca.crt', crt_id: 'f-501', inc_name: 'BambooCloud CA' },
  { id: 'nr-2', name: '中关村发展客户端 CA', cert_type: 0, cert_name: 'zgc-client-ca.crt', crt_id: 'f-502', inc_name: '中关村发展集团 CA' },
  { id: 'nr-3', name: '国密测试根证书', cert_type: 1, cert_name: 'gm-test-root.cer', crt_id: 'f-503', inc_name: '自签（SM2）' }
];

/* SDP 服务：views/Network/Manage/Sdp/index.vue（模板取 row.name/describe/detail_addr/
   is_limit/is_limit_speed/user_num/gateway_list/publish_num/app_access_num）
   表单：SdpEdit.vue（geo_position_id / gateway_list / channel_port / is_limit / access_ip /
   is_limit_speed / limit_speed_strategy）；推荐策略：SdpStrategyDialog.vue */
var NET_SDPS = [
  {
    id: 'ns-1', name: '办公应用 SDP', describe: '总部办公与移动办公统一接入', detail_addr: '广东省深圳市南山区科技园',
    geo_position_id: '广东省深圳市', city: '广东省深圳市', longitude: '113.943', latitude: '22.541',
    is_limit: 1, is_limit_speed: 1, limit_speed_strategy: 'rl-1', channel_port: 15813,
    user_num: 218, publish_num: 6, app_access_num: 42,
    gateway_list: [{ wg_group_id: 1, wg_group_name: '深圳网关集群', group_ip: 'gw.sz.example.com', user_num: 168 }],
    access_ip: [
      { network_id: 'nw-1', network_name: '深圳办公有线', group_name: '总部办公网' },
      { network_id: 'nw-2', network_name: '深圳办公无线', group_name: '总部办公网' }
    ]
  },
  {
    id: 'ns-2', name: '研发应用 SDP', describe: '研发与信创终端访问研发内网应用', detail_addr: '广东省深圳市南山区科技园',
    geo_position_id: '广东省深圳市', city: '广东省深圳市', longitude: '113.943', latitude: '22.541',
    is_limit: 0, is_limit_speed: 1, limit_speed_strategy: 'rl-2', channel_port: 15813,
    user_num: 96, publish_num: 4, app_access_num: 31,
    gateway_list: [{ wg_group_id: 1, wg_group_name: '深圳网关集群', group_ip: 'gw.sz.example.com', user_num: 96 }],
    access_ip: []
  },
  {
    id: 'ns-3', name: '灾备应用 SDP', describe: '北京灾备中心应用，密钥与报表类业务', detail_addr: '北京市海淀区中关村',
    geo_position_id: '北京市', city: '北京市', longitude: '116.316', latitude: '39.983',
    is_limit: 1, is_limit_speed: 1, limit_speed_strategy: 'rl-1', channel_port: 15813,
    user_num: 28, publish_num: 2, app_access_num: 8,
    gateway_list: [{ wg_group_id: 2, wg_group_name: '北京网关集群', group_ip: 'gw.bj.example.com', user_num: 28 }],
    access_ip: [{ network_id: 'nw-3', network_name: '北京办公网', group_name: '北京办公网' }]
  },
  {
    id: 'ns-4', name: 'API 网关 SDP', describe: '对外 API 与 MCP 服务统一接入', detail_addr: '广东省深圳市南山区科技园',
    geo_position_id: '广东省深圳市', city: '广东省深圳市', longitude: '113.943', latitude: '22.541',
    is_limit: 0, is_limit_speed: 0, limit_speed_strategy: '', channel_port: 15813,
    user_num: 0, publish_num: 9, app_access_num: 57,
    gateway_list: [{ wg_group_id: 3, wg_group_name: 'API 接入集群', group_ip: 'api.example.com', user_num: 0 }],
    access_ip: []
  },
  {
    id: 'ns-5', name: 'MCP 服务 SDP', describe: '智能体工具调用与 MCP 服务接入', detail_addr: '广东省深圳市南山区科技园',
    geo_position_id: '广东省深圳市', city: '广东省深圳市', longitude: '113.943', latitude: '22.541',
    is_limit: 0, is_limit_speed: 0, limit_speed_strategy: '', channel_port: 15813,
    user_num: 0, publish_num: 5, app_access_num: 18,
    gateway_list: [{ wg_group_id: 4, wg_group_name: 'MCP 服务集群', group_ip: 'mcp-gw.example.com', user_num: 0 }],
    access_ip: []
  }
];

/* SDP 服务详情（views/Network/Manage/Sdp/SdpServiceDetail.vue）：
   securityInfo：attack_info（攻击总数/高/中/低危）、defense_info（主动防御/阻断/黑名单/二次认证）、
     attack_type_info、attack_ranking（攻击源排名）、attack_app_ranking（被攻击应用排名）；
   userTrend：time_axis / user_axis（访问用户趋势）；
   appRank：app_name / frequency（应用访问排名 TOP10）；
   behavior：safety / single / user / data 四类行为审计页签。
   按 sdp_id 生成并按 time_type（1 今日 / 2 7日 / 3 本周 / 4 本月）缓存，字段与接口返回一致。 */
var NET_SDP_DETAIL = {};
function sdpDetailOf(id) {
  if (NET_SDP_DETAIL[id]) return NET_SDP_DETAIL[id];
  var idx = 0;
  NET_SDPS.forEach(function (x, i) { if (x.id === id) idx = i; });
  var sdp = NET_SDPS[idx] || {};
  var base = Math.max(10, Number(sdp.user_num) || 0);
  var MULT = { 1: 1, 2: 4.6, 3: 2.8, 4: 11.5 };

  function rngOf(seed) {
    var s = (seed * 7919 + 104729) % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 48271) % 2147483647; return s / 2147483647; };
  }
  function int(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function pad2(n) { return ('0' + n).slice(-2); }

  function axisOf(t) {
    var L = [], i;
    if (t === 1) { for (i = 0; i <= 23; i += 2) L.push(pad2(i) + ':00'); }
    else if (t === 2) { for (i = 6; i >= 0; i--) L.push('12/' + (15 - i)); }
    else if (t === 3) { L = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']; }
    else { for (i = 1; i <= 30; i += 2) L.push(i + '日'); }
    return L;
  }
  function stampOf(t, k, rng) {
    var day, hh, mm;
    if (t === 1) { day = 15; hh = 8 + (k % 10); }
    else if (t === 2) { day = 15 - (k % 7); hh = int(rng, 8, 18); }
    else if (t === 3) { day = 9 + (k % 7); hh = int(rng, 8, 18); }
    else { day = 1 + (k % 15); hh = int(rng, 8, 18); }
    mm = int(rng, 0, 59);
    return '2026-12-' + pad2(day) + ' ' + pad2(hh) + ':' + pad2(mm) + ':' + pad2(int(rng, 0, 59));
  }

  var RANK_IPS = ['203.0.113.24', '198.51.100.7', '192.0.2.55', '203.0.113.88', '198.51.100.31', '192.0.2.146', '203.0.113.162', '198.51.100.211'];
  var LOCS = ['中国 北京', '中国 广东 深圳', '中国 浙江 杭州', '中国 上海', '中国 江苏 南京', '美国 加利福尼亚', '新加坡', '中国 四川 成都'];
  var ATK_TYPES = ['SQL注入攻击', 'XSS脚本攻击', '命令执行攻击', '路径穿越攻击', '弱口令扫描'];
  var APPS = ['OA办公', '财务核算系统', '研发代码库', '人力招聘系统', '客户关系管理', '合同管理系统', '报表平台', '零信任安全策略中心'];
  var USERS = [
    { uid: 'demo55', agent: 'ZT-8F3A21C4', ip: '10.20.21.118' },
    { uid: 'demo57', agent: 'ZT-8F3A22D9', ip: '10.20.21.121' },
    { uid: 'demo01', agent: 'ZT-8F3A230B', ip: '10.20.9.72' },
    { uid: 'demo58', agent: 'ZT-8F3A244E', ip: '10.21.3.44' },
    { uid: 'demo02', agent: 'ZT-8F3A2517', ip: '10.20.22.44' },
    { uid: 'demo36', agent: 'ZT-8F3A268A', ip: '203.0.113.66' },
    { uid: 'demo30', agent: 'ZT-8F3A27C1', ip: '10.20.22.67' },
    { uid: 'demo59', agent: 'ZT-8F3A28F5', ip: '10.20.9.88' },
    { uid: 'demo60', agent: 'ZT-8F3A2937', ip: '10.22.7.19' },
    { uid: 'demo61', agent: 'ZT-8F3A2A4B', ip: '10.20.23.9' }
  ];
  var CHANNELS = ['微隧道', '隧道传输', '透明代理', '令牌接入'];
  var GATEWAYS = ['网关-深圳-01', '网关-深圳-02', '网关-北京-01', '网关-上海-01'];
  var MASK = [
    { label: '身份证号', level: '高敏感', before: '440301199001011234', after: '440301********1234', url: '/blim-api/api/user/info' },
    { label: '手机号', level: '中敏感', before: '13812345678', after: '138****5678', url: '/seeyon/rest/hr/employee' },
    { label: '银行卡号', level: '高敏感', before: '6222020200112233445', after: '**** **** **** 3445', url: '/report/finance/detail' },
    { label: '邮箱地址', level: '低敏感', before: 'demo68@example.com', after: 'zh***@example.com', url: '/api/contact/list' },
    { label: '密钥', level: '高敏感', before: 'sk-live-8f3a22d9c4e1', after: 'sk-live-****c4e1', url: '/api/mcp/token' }
  ];

  var out = { security: {}, userTrend: {}, appRank: {}, behavior: {} };

  [1, 2, 3, 4].forEach(function (t) {
    var rng = rngOf((idx + 1) * 101 + t * 7);
    var mult = MULT[t];

    /* 安全防护：攻击指标 + 主动防御指标 + 攻击类型分布 + 两张排名表 */
    var total = Math.max(4, Math.round(base * 1.15 * mult * (0.75 + rng() * 0.5)));
    var high = Math.max(0, Math.round(total * (0.12 + rng() * 0.05)));
    var medium = Math.max(0, Math.round(total * (0.32 + rng() * 0.1)));
    if (high + medium > total) { medium = Math.max(0, total - high); }
    var low = Math.max(0, total - high - medium);
    var defTotal = Math.max(0, total - Math.round(total * (0.05 + rng() * 0.05)));
    var block = Math.round(defTotal * (0.66 + rng() * 0.08));
    var black = Math.round((defTotal - block) * (0.45 + rng() * 0.2));
    var replenish = Math.max(0, defTotal - block - black);

    var typeWeights = ATK_TYPES.map(function () { return 0.5 + rng(); });
    var typeSum = typeWeights.reduce(function (a, b) { return a + b; }, 0);
    var typeInfo = [], usedType = 0;
    ATK_TYPES.forEach(function (nm, i) {
      var v = i === ATK_TYPES.length - 1 ? Math.max(0, total - usedType)
        : Math.max(1, Math.round(total * typeWeights[i] / typeSum));
      usedType += v;
      typeInfo.push({ name: nm, proportion: v });
    });

    var rankWeights = [0.31, 0.22, 0.16, 0.12, 0.1, 0.09];
    var attackRank = rankWeights.map(function (w, i) {
      return {
        ip: RANK_IPS[(idx + i) % RANK_IPS.length],
        location: LOCS[(idx + i) % LOCS.length],
        frequency: Math.max(1, Math.round(total * w * (0.85 + rng() * 0.3)))
      };
    }).sort(function (a, b) { return b.frequency - a.frequency; });

    var appWeights = [0.3, 0.24, 0.18, 0.14, 0.09, 0.05];
    var appRank = appWeights.map(function (w, i) {
      return {
        app_name: APPS[(idx + i) % APPS.length],
        frequency: Math.max(1, Math.round(total * w * (0.85 + rng() * 0.3)))
      };
    }).sort(function (a, b) { return b.frequency - a.frequency; });

    out.security[t] = {
      attack_info: { total: total, high_num: high, medium_num: medium, low_num: low },
      defense_info: { total: defTotal, block_num: block, black_list_num: black, replenish_num: replenish },
      attack_type_info: typeInfo,
      attack_ranking: attackRank,
      attack_app_ranking: appRank
    };

    /* 访问用户趋势（折线） */
    var axis = axisOf(t);
    out.userTrend[t] = {
      time_axis: axis.slice(),
      user_axis: axis.map(function () { return Math.max(1, Math.round(base * (0.65 + rng() * 0.55))); })
    };

    /* 应用访问排名 TOP10（柱状） */
    var rankN = 8;
    var appNames = [], appFreq = [];
    for (var a = 0; a < rankN; a++) appNames.push(APPS[(idx + a) % APPS.length]);
    for (var b = 0; b < rankN; b++) {
      appFreq.push(Math.max(1, Math.round(base * (1.5 - b * 0.14) * mult * (0.8 + rng() * 0.4))));
    }
    appFreq.sort(function (x, y) { return y - x; });
    out.appRank[t] = { app_name: appNames, frequency: appFreq };

    /* 行为审计：四个页签各自按 time_type 生成分页数据 */
    var gwName = (sdp.gateway_list && sdp.gateway_list[0] && sdp.gateway_list[0].wg_group_name) || '深圳网关集群';
    function rowsOf(n) { return Math.max(12, Math.round(n * (0.6 + mult * 0.25))); }
    var safety = [], single = [], userAuth = [], dataSec = [], i, u;

    for (i = 0; i < rowsOf(8); i++) {
      u = USERS[(idx + i) % USERS.length];
      safety.push({
        auth_time: stampOf(t, i, rng),
        user_id: u.uid,
        user_ip: u.ip,
        app_name: pick(rng, APPS),
        strategy: pick(rng, ['访问控制策略', '安全防护策略', '终端准入策略', '数据保护策略']),
        action: pick(rng, ['阻断', '黑名单', '二次认证']),
        reason: pick(rng, ['未授权访问应用', '终端环境不合规', '来源IP存在攻击行为', '访问敏感数据需二次确认', '非工作时间访问'])
      });
    }
    for (i = 0; i < rowsOf(8); i++) {
      u = USERS[(idx + i) % USERS.length];
      single.push({
        auth_time: stampOf(t, i, rng),
        agent_id: u.agent,
        agent_ip: u.ip,
        app_name: pick(rng, APPS),
        sag_name: gwName,
        channel: pick(rng, CHANNELS),
        result: rng() > 0.18 ? '成功' : '失败'
      });
    }
    for (i = 0; i < rowsOf(8); i++) {
      u = USERS[(idx + i) % USERS.length];
      userAuth.push({
        auth_time: stampOf(t, i, rng),
        user_id: u.uid,
        user_ip: u.ip,
        app_name: pick(rng, APPS),
        sag_name: pick(rng, GATEWAYS),
        channel: pick(rng, CHANNELS),
        result: rng() > 0.15 ? '成功' : '失败'
      });
    }
    for (i = 0; i < rowsOf(7); i++) {
      u = USERS[(idx + i) % USERS.length];
      var mk = MASK[(idx + i) % MASK.length];
      dataSec.push({
        date: stampOf(t, i, rng),
        user_id: u.uid,
        user_ip: u.ip,
        app_name: pick(rng, APPS),
        url: mk.url,
        rule_tag: mk.label,
        level: mk.level,
        before: mk.before,
        after: mk.after
      });
    }
    out.behavior[t] = { safety: safety, single: single, user: userAuth, data: dataSec };
  });

  NET_SDP_DETAIL[id] = out;
  return out;
}


/* 虚拟网络：views/Network/Manage/Virtual/index.vue */
var NET_VIRTUALS = [
  { id: 'nv-1', ip: '169.254.11.8', subnet: '169.254.11.0/24', ut: '可信终端', tid: 'ZT-8F3A21C4', at: '2026-12-12 08:42', st: '已使用', node: '网关-深圳-01', app: '办公应用 SDP', net: '网关网络' },
  { id: 'nv-2', ip: '169.254.11.9', subnet: '169.254.11.0/24', ut: '可信终端', tid: 'ZT-8F3A22D9', at: '2026-12-12 09:05', st: '已使用', node: '网关-深圳-01', app: '研发应用 SDP', net: '网关网络' },
  { id: 'nv-3', ip: '169.254.11.10', subnet: '169.254.11.0/24', ut: '', tid: '', at: '', st: '未使用', node: '', app: '', net: '网关网络' },
  { id: 'nv-4', ip: '169.254.12.3', subnet: '169.254.12.0/24', ut: '可信终端', tid: 'ZT-8F3A230B', at: '2026-12-12 09:31', st: '已使用', node: '网关-北京-01', app: '灾备应用 SDP', net: '网关网络' },
  { id: 'nv-5', ip: '169.254.12.4', subnet: '169.254.12.0/24', ut: '', tid: '', at: '', st: '未使用', node: '', app: '', net: '网关网络' },
  { id: 'nv-6', ip: '169.254.13.7', subnet: '169.254.13.0/24', ut: '可信网关', tid: 'GW-SH-01', at: '2026-11-20 14:02', st: '已使用', node: '网关-深圳-02', app: 'API 网关 SDP', net: '网关网络' },
  { id: 'nv-7', ip: '169.254.20.11', subnet: '169.254.20.0/24', ut: '可信终端', tid: 'ZT-8F3A2937', at: '2026-12-12 14:02', st: '已使用', node: '', app: 'OA办公', net: '终端网络' },
  { id: 'nv-8', ip: '169.254.20.12', subnet: '169.254.20.0/24', ut: '', tid: '', at: '', st: '未使用', node: '', app: '', net: '终端网络' },
  { id: 'nv-9', ip: '169.254.30.5', subnet: '169.254.30.0/24', ut: '应用系统', tid: 'APP-OA-01', at: '2026-11-28 10:16', st: '已使用', node: '网关-深圳-01', app: 'OA办公', net: '应用系统' },
  { id: 'nv-10', ip: '169.254.30.6', subnet: '169.254.30.0/24', ut: '', tid: '', at: '', st: '未使用', node: '网关-深圳-01', app: 'OA办公', net: '应用系统' }
];
var NET_VIRTUAL_SUBNETS = [
  { id: 'nvs-1', subnet: '169.254.11.0/24', cat: '终端虚拟子网', use: '终端接入', total: 254, used: 2 },
  { id: 'nvs-2', subnet: '169.254.12.0/24', cat: '灾备终端子网', use: '终端接入', total: 254, used: 1 },
  { id: 'nvs-3', subnet: '169.254.13.0/24', cat: '网关互联子网', use: '网关互联', total: 254, used: 1 },
  { id: 'nvs-4', subnet: '169.254.20.0/24', cat: '终端虚拟子网', use: '终端接入', total: 254, used: 1 },
  { id: 'nvs-5', subnet: '169.254.30.0/24', cat: '应用系统子网', use: '应用接入', total: 254, used: 1 }
];

/* 终端网络：views/Network/Manage/AgentWork/index.vue（网络分组 + 网络）
   树两根固定节点：-2 企业网络（network_type=1）/ -3 企业外网（network_type=2），下面是网络分组。
   网络字段照研发 types.d.ts：group_id / network_type / location_type(1指定 2实时) / address / coordinate
   + 三组规则 local|exit|remote 各 { _ip_judge(1包含于 3不限制), _ipv4_rule, _ipv6_rule }。
   group_id === -1 为内置分组：卡片不出编辑/删除。 */
var NET_NETGROUPS = [
  { id: 11, name: '总部办公网', network_type: 1, desc: '深圳科技园办公出口' },
  { id: 12, name: '北京办公网', network_type: 1, desc: '北京中关村办公出口' },
  { id: 21, name: '外部接入网', network_type: 2, desc: '员工家庭宽带与移动网络' }
];
var NET_NETWORKS = [
  {
    id: 'nw-1', name: '深圳办公有线', group_id: 11, group_name: '总部办公网', network_type: 1,
    desc: '科技园有线出口', location_type: 1, address: '广东省深圳市南山区科技园', coordinate: '113.943,22.541',
    local_ip_judge: 1, local_ipv4_rule: '10.20.0.0/16', local_ipv6_rule: '',
    exit_ip_judge: 3, exit_ipv4_rule: '', exit_ipv6_rule: '',
    remote_ip_judge: 3, remote_ipv4_rule: '', remote_ipv6_rule: ''
  },
  {
    id: 'nw-2', name: '深圳办公无线', group_id: 11, group_name: '总部办公网', network_type: 1,
    desc: '科技园 Wi-Fi 出口', location_type: 1, address: '广东省深圳市南山区科技园', coordinate: '',
    local_ip_judge: 1, local_ipv4_rule: '10.23.0.0/16', local_ipv6_rule: '',
    exit_ip_judge: 3, exit_ipv4_rule: '', exit_ipv6_rule: '',
    remote_ip_judge: 3, remote_ipv4_rule: '', remote_ipv6_rule: ''
  },
  {
    id: 'nw-3', name: '北京办公网', group_id: 12, group_name: '北京办公网', network_type: 1,
    desc: '中关村办公出口', location_type: 1, address: '北京市海淀区中关村', coordinate: '',
    local_ip_judge: 1, local_ipv4_rule: '10.20.0.0/16', local_ipv6_rule: '',
    exit_ip_judge: 3, exit_ipv4_rule: '', exit_ipv6_rule: '',
    remote_ip_judge: 3, remote_ipv4_rule: '', remote_ipv6_rule: ''
  },
  {
    id: 'nw-4', name: '家庭宽带', group_id: 21, group_name: '外部接入网', network_type: 2,
    desc: '不做网段限制，按出口 IP 定位', location_type: 2, address: '', coordinate: '',
    local_ip_judge: 3, local_ipv4_rule: '', local_ipv6_rule: '',
    exit_ip_judge: 3, exit_ipv4_rule: '', exit_ipv6_rule: '',
    remote_ip_judge: 3, remote_ipv4_rule: '', remote_ipv6_rule: ''
  },
  {
    id: 'nw-5', name: '移动网络', group_id: 21, group_name: '外部接入网', network_type: 2,
    desc: '4G/5G 接入', location_type: 2, address: '', coordinate: '',
    local_ip_judge: 3, local_ipv4_rule: '', local_ipv6_rule: '',
    exit_ip_judge: 1, exit_ipv4_rule: '10.0.0.0/8', exit_ipv6_rule: '',
    remote_ip_judge: 3, remote_ipv4_rule: '', remote_ipv6_rule: ''
  }
];

/* 防火墙：views/Network/Manage/Firewall/index.vue
   左树两根固定节点（初始化授权策略 / 动态授权策略），下面是「分组」子节点：
     init 根 ← init_console_group_policy（控制器组）+ init_gateway_group_policy（网关组）
     dynamic 根 ← dynamic_console_policy + dynamic_gateway_policy
   策略字段照研发接口：action(1允许/0拒绝) / priority / protocol_type(0不限 1TCP 2UDP)
   / ports / auth_object / detail / status(1启用/0禁用)；动态策略另有 agent_id / agent_ip / reason / date */
var NET_FW_GROUPS = [
  { id: '1', name: '默认控制器组', kind: 'init_console' },
  { id: '2', name: '深圳网关组', kind: 'init_gateway' },
  { id: '3', name: '北京网关组', kind: 'init_gateway' },
  { id: '11', name: '默认控制器组', kind: 'dynamic_console' },
  { id: '12', name: '深圳网关组', kind: 'dynamic_gateway' }
];
var NET_FW_INIT = [
  { id: 'nfw-1', grp: '1', priority: 10, action: 1, protocol_type: 1, ports: '8443', auth_object: '0.0.0.0/0', detail: '允许控制器与网关通信', status: 1 },
  { id: 'nfw-2', grp: '1', priority: 20, action: 1, protocol_type: 1, ports: '443', auth_object: '0.0.0.0/0', detail: '允许终端接入 HTTPS 业务', status: 1 },
  { id: 'nfw-3', grp: '1', priority: 30, action: 0, protocol_type: 0, ports: '', auth_object: '0.0.0.0/0', detail: '未匹配策略一律拒绝', status: 1 },
  { id: 'nfw-6', grp: '2', priority: 10, action: 1, protocol_type: 1, ports: '8443,9443', auth_object: '10.20.0.0/16', detail: '网关管控通信放行', status: 1 },
  { id: 'nfw-7', grp: '2', priority: 20, action: 0, protocol_type: 2, ports: '53', auth_object: '0.0.0.0/0', detail: '禁止 UDP 53 出网', status: 0 },
  { id: 'nfw-8', grp: '3', priority: 10, action: 1, protocol_type: 1, ports: '443', auth_object: '10.20.0.0/16', detail: '北京办公网 HTTPS 放行', status: 1 }
];
var NET_FW_DYN = [
  { id: 'nfw-4', grp: '11', priority: 5, action: 1, protocol_type: 1, dst_port: '3306', src_ip: '10.20.21.118', agent_id: 'ZT-8F3A21C4', agent_ip: '10.20.21.118', reason: '核心数据库临时授权', date: '2026-12-12 09:10' },
  { id: 'nfw-5', grp: '12', priority: 6, action: 1, protocol_type: 1, dst_port: '22', src_ip: '10.20.9.72', agent_id: 'ZT-8F3A230B', agent_ip: '10.20.9.72', reason: '堡垒机运维授权', date: '2026-12-12 10:22' }
];

/* SDP 代理：views/Network/Manage/SdpProxy/index.vue（代理设置 / 代理授权） */
var NET_PROXY = {
  id: 'ZTA-SZ', service: '深圳本级代理', desc: '代理北京灾备 SDP 服务',
  integration: 'https://ctrl.bj.example.com:8443/api/proxy/v1',
  targets: [
    { id: 'np-1', sdp: '灾备应用 SDP', name: '灾备应用组', addr: 'https://ctrl.bj.example.com:8443/api/proxy/v1' }
  ]
};
var NET_PROXY_AUTH = [
  { id: 'npa-1', pid: 'ZTA-BJ', psvc: '北京代理服务', grp: '北京分公司', integration: 'https://ctrl.bj.example.com:8443/api/proxy/v1', conn: 'https://ctrl.bj.example.com:8443/api/proxy/v1/auth', range: '指定SDP服务', sdps: ['办公应用 SDP', '灾备应用 SDP'], st: '启用' },
  { id: 'npa-2', pid: 'ZTA-SH', psvc: '上海代理服务', grp: '移动办公组', integration: 'https://ctrl.sh.example.com:8443/api/proxy/v1', conn: 'https://ctrl.sh.example.com:8443/api/proxy/v1/auth', range: '全部SDP服务', sdps: [], st: '禁用' }
];

/* ============================== 审计 ============================== */

/* 告警中心：views/Audit/Alarm/index.vue */
var AUD_ALARMS = [
  { id: 'al-1', level: '严重', cat: '服务不可用', desc: '控制器-上海-01 心跳中断超过 3 个周期', subType: '控制器', sub: '控制器-上海-01', st: '已通知', t: '2026-12-12 14:02:11' },
  { id: 'al-2', level: '严重', cat: 'WAF防护', desc: '检测到 SQL 注入攻击 12 次，已自动阻断', subType: '应用', sub: '零信任安全策略中心', st: '已通知', t: '2026-12-12 12:41:37' },
  { id: 'al-3', level: '警告', cat: '主机负载', desc: '网关-深圳-01 CPU 利用率 92%，触发降级保护', subType: '网关', sub: '网关-深圳-01', st: '已通知', t: '2026-12-12 11:28:05' },
  { id: 'al-4', level: '警告', cat: 'CC防护', desc: '单 IP 60 秒内请求 1,240 次，已触发 CC 限流', subType: '应用', sub: 'OA办公', st: '未通知', t: '2026-12-12 10:55:48' },
  { id: 'al-5', level: '提醒', cat: '终端不可信', desc: '终端 ZT-8F3A268A 在非可信网络接入', subType: '终端', sub: 'ZT-8F3A268A', st: '已通知', t: '2026-12-12 10:12:33' },
  { id: 'al-6', level: '提醒', cat: '配置变更', desc: '应用「KMS」的发布配置被修改', subType: '应用', sub: 'KMS', st: '未通知', t: '2026-12-12 09:48:20' },
  { id: 'al-7', level: '警告', cat: '熔断保护', desc: '报表平台 30 秒内失败率 68%，已熔断', subType: '应用', sub: '报表平台', st: '已通知', t: '2026-12-11 17:22:14' },
  { id: 'al-8', level: '提醒', cat: '用户策略', desc: '用户 demo66 触发 IP 黑名单策略', subType: '用户', sub: 'demo66', st: '已通知', t: '2026-12-11 16:05:02' },
  { id: 'al-9', level: '警告', cat: '服务高可用', desc: '主日志服务集群与备集群同步延迟 42 秒', subType: 'ES服务', sub: '深圳日志集群', st: '已通知', t: '2026-12-11 15:31:56' },
  { id: 'al-10', level: '提醒', cat: '应用异常', desc: 'E登录管理后台 响应超时 3 次', subType: '应用', sub: 'E登录管理后台', st: '未通知', t: '2026-12-11 14:18:40' }
];
/* 告警设置（AlarmSetting 抽屉口径） */
/* 字段照 views/Audit/Alarm/AlarmEdit.vue 六张 DrawerCard：
   服务可用性 / 主机负载 / 网关服务 / 安全事件 / 应用异常检测 / 配置变更通知 */
var AUD_ALARM_SET = {
  svcStart: 1, svcStartLevel: '提醒', svcDown: 1, svcDownLevel: '严重',
  hostOn: 1, cpuOn: 1, cpu: 85, memOn: 1, mem: 85, diskOn: 1, disk: 20,
  gwDegrade: 1, gwDegradeLevel: '警告', gwRecover: 1, gwRecoverLevel: '提醒',
  wafHigh: 1, wafLevel: '严重', ccHigh: 1, ccLevel: '警告', untrusted: 1, untrustedLevel: '警告',
  respTimeout: 1, respLevel: '警告', fusing: 1, fusingLevel: '严重',
  cfgOk: 1, cfgOkLevel: '提醒', cfgFail: 1, cfgFailLevel: '严重'
};

/* 攻击防御：views/Audit/Safety/Security/index.vue */
var AUD_SECURITY = [
  { defense_type: 'waf', id: 'as-1', t: '2026-12-12 12:41:37', uid: 'demo66', ip: '203.0.113.88', xff: '203.0.113.88', app: '零信任安全策略中心', url: '/blim-api/api/auth/v1/auth', info: '参数 username 命中 SQL 注入特征 union select', type: 'SQL注入', level: 1, policy: 'WAF-1001', action: 0 },
  { defense_type: 'waf', id: 'as-2', t: '2026-12-12 12:30:12', uid: '未知', ip: '198.51.100.31', xff: '198.51.100.31', app: 'OA办公', url: '/seeyon/rest/todo/list', info: '请求头 X-Forwarded-Host 含脚本片段', type: 'XSS', level: 2, policy: 'WAF-1002', action: 0 },
  { defense_type: 'cc', id: 'as-3', t: '2026-12-12 11:58:44', uid: 'demo01', ip: '10.20.9.72', xff: '10.20.9.72', app: '报表平台', url: '/report/export', info: '60 秒内请求 1,240 次，超阈值 6 倍', type: 'CC攻击', level: 2, policy: 'CC-2001', action: 3 },
  { defense_type: 'waf', id: 'as-4', t: '2026-12-12 11:22:09', uid: '未知', ip: '192.0.2.45', xff: '192.0.2.45', app: 'GitLab', url: '/api/v4/projects', info: '路径穿越特征 ../../etc/passwd', type: '路径穿越', level: 1, policy: 'WAF-1003', action: 0 },
  { defense_type: 'spc', id: 'as-5', t: '2026-12-12 10:40:51', uid: 'demo36', ip: '203.0.113.66', xff: '203.0.113.66', app: '零信任安全策略中心', url: '/blim-api/api/elogonconfig/v1/getBranding', info: '非可信终端首次访问敏感接口', type: '异常访问', level: 3, policy: 'RISK-3001', action: 2 },
  { defense_type: 'fusing', id: 'as-6', t: '2026-12-11 17:22:14', uid: 'unknown', ip: '203.0.113.201', xff: '203.0.113.201', app: '报表平台', url: '/report/query', info: '后端连续 5xx，触发熔断', type: '应用异常', level: 2, policy: 'FU-4001', action: 3 },
  { defense_type: 'ip_black', id: 'as-7', t: '2026-12-11 16:05:02', uid: 'demo66', ip: '192.0.2.45', xff: '192.0.2.45', app: 'KMS', url: '/kms/v1/key/query', info: '源 IP 命中黑名单 192.0.2.0/24', type: 'IP封禁', level: 3, policy: 'IP-5001', action: 0 },
  { id: 'as-8', t: '2026-12-11 15:12:33', uid: 'demo55', ip: '10.20.21.118', xff: '10.20.21.118', app: '企业邮箱', url: '/smtp/send', info: '单账号 1 小时发信 320 封，超阈值', type: '邮件滥用', level: 2, policy: 'MAIL-6001', action: 6 },
  { defense_type: 'ip_white', id: 'as-9', t: '2026-12-11 14:36:18', uid: 'demo55', ip: '10.20.21.118', xff: '10.20.21.118', app: 'OA办公', url: '/seeyon/rest/todo/list', info: '源 IP 命中白名单 10.20.21.0/24，放行', type: '异常访问', level: 3, policy: 'IP-5002', action: 1 },
  { defense_type: 'trusted_access', id: 'as-10', t: '2026-12-11 14:02:55', uid: 'demo57', ip: '10.20.21.121', xff: '10.20.21.121', app: 'GitLab', url: '/api/v4/projects', info: '可信访问策略命中，确认终端可信后放行', type: '异常访问', level: 3, policy: 'TA-7001', action: 1 },
];
/* 攻击防御详情（Audit/Safety/Security/Detail.vue）：攻击源 / 防御措施 / 攻击Headers / 攻击Body */
(function () {
  var BASIS = {
    'SQL注入': '请求参数命中 SQL 注入检测规则',
    'XSS': '请求头命中 XSS 跨站脚本检测规则',
    'CC攻击': '访问频率超过 CC 防护阈值',
    '路径穿越': '请求路径命中路径穿越检测规则',
    '异常访问': '终端环境不满足访问基线',
    '应用异常': '后端连续 5xx 触发熔断阈值',
    'IP封禁': '源 IP 命中 IP 黑名单策略',
    '邮件滥用': '发信频率超过邮件滥用防护阈值'
  };
  var METHOD = {
    'SQL注入': 'POST', 'XSS': 'POST', 'CC攻击': 'GET', '路径穿越': 'GET',
    '异常访问': 'POST', '应用异常': 'GET', 'IP封禁': 'POST', '邮件滥用': 'POST'
  };
  var BODY = {
    'SQL注入': "username=admin' union select 1,2,3--&password=***",
    'XSS': '{"title":"<script>alert(document.cookie)</script>","content":"test"}',
    'CC攻击': '{"page":1,"size":1000,"ts":1765459200}',
    '路径穿越': '{"file":"../../../../etc/passwd"}',
    '异常访问': '{"device_id":"ZT-8F3A268A","user_id":"demo36","action":"getBranding"}',
    '应用异常': '{"order_id":"ORD-20261211-0086","retry":3}',
    'IP封禁': '{"query":"select * from kms_key where id=1"}',
    '邮件滥用': '{"to":["external@example.com"],"subject":"批量通知","count":320}'
  };
  AUD_SECURITY.forEach(function (r) {
    r.attack_source = {
      src_ip: r.ip,
      user_id: r.uid,
      access_method: METHOD[r.type] || 'POST',
      attack_type: r.type,
      attack_dst: r.app,
      attack_url: r.url
    };
    r.defensive = {
      /* 列表 6=锁定，详情防御动作枚举为 0 阻断 / 1 放行 / 2 增强认证 / 3 熔断 */
      action: r.action === 6 ? 0 : r.action,
      defensive_basis: BASIS[r.type] || '命中安全防护策略',
      policy_id: r.policy,
      defensive_content: r.info
    };
    r.attack_header = [
      { key: 'Host', value: r.app === 'GitLab' ? 'gitlab.example.com' : r.app.toLowerCase() + '.example.com' },
      { key: 'User-Agent', value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      { key: 'X-Forwarded-For', value: r.xff },
      { key: 'Content-Type', value: r.type === 'CC攻击' ? 'application/json' : 'application/x-www-form-urlencoded' }
    ];
    r.header_count = r.attack_header.length;
    r.body = BODY[r.type] || '';
  });
})();


/* 数据脱敏：views/Audit/Safety/DataMasking/index.vue */
var AUD_MASKING = [
  { id: 'am-1', t: '2026-12-12 12:18:09', uid: 'demo55', ip: '10.20.21.118', app: '零信任安全策略中心', url: '/blim-api/api/user/info', rule: 'RULE-ID-001', handle: '掩码替换', mode: '自动脱敏', recog: '规则识别', dealt: 1, level: 3, label: '身份证号', before: '440301199001011234', after: '440301********1234' },
  { id: 'am-2', t: '2026-12-12 11:47:22', uid: 'demo57', ip: '10.20.21.121', app: 'OA办公', url: '/seeyon/rest/hr/employee', rule: 'RULE-ID-002', handle: '掩码替换', mode: '自动脱敏', recog: '规则识别', dealt: 1, level: 3, label: '手机号', before: '13812345678', after: '138****5678' },
  { id: 'am-3', t: '2026-12-12 11:02:41', uid: 'demo01', ip: '10.20.9.72', app: '报表平台', url: '/report/finance/detail', rule: 'RULE-ID-003', handle: '全量替换', mode: '自动脱敏', recog: '模型识别', dealt: 1, level: 3, label: '银行卡号', before: '6222020200112233445', after: '**** **** **** 3445' },
  { id: 'am-4', t: '2026-12-12 10:31:18', uid: 'demo58', ip: '10.21.3.44', app: '零信任安全策略中心', url: '/blim-api/api/user/list', rule: 'RULE-ID-002', handle: '掩码替换', mode: '自动脱敏', recog: '规则识别', dealt: 1, level: 2, label: '手机号', before: '13900001111', after: '139****1111' },
  { id: 'am-5', t: '2026-12-12 09:56:03', uid: 'demo30', ip: '10.20.22.67', app: 'KMS', url: '/kms/v1/key/query', rule: 'RULE-ID-004', handle: '告警放行', mode: '提示模式', recog: '规则识别', dealt: 2, level: 1, label: '密钥标识', before: 'ak_9f2c1b7e', after: '' }
];

/* 终端鉴权：views/Audit/Auth/Terminal/index.vue */
var AUD_AUTH_TERM = [
  { id: 'aat-1', agent: 'ZT-8F3A21C4', os: 'Windows 11 23H2', ip: '10.20.21.118', grp: '总部办公组', ctrl: '控制器-深圳-01', app: '零信任安全策略中心', t: '2026-12-12 08:42:11', sdp: '办公应用 SDP', gw: '网关-深圳-01', ch: '令牌接入', result: '成功' },
  { id: 'aat-2', agent: 'ZT-8F3A22D9', os: 'macOS 15.2', ip: '10.20.21.121', grp: '研发组', ctrl: '控制器-深圳-01', app: 'GitLab', t: '2026-12-12 09:05:47', sdp: '研发应用 SDP', gw: '网关-深圳-01', ch: '隧道传输', result: '成功' },
  { id: 'aat-3', agent: 'ZT-8F3A230B', os: 'Windows 10 22H2', ip: '10.20.9.72', grp: '北京分公司', ctrl: '控制器-北京-01', app: '报表平台', t: '2026-12-12 09:31:20', sdp: '灾备应用 SDP', gw: '网关-北京-01', ch: '透明代理', result: '成功' },
  { id: 'aat-4', agent: 'ZT-8F3A268A', os: 'macOS 14.7', ip: '203.0.113.66', grp: '移动办公组', ctrl: '控制器-深圳-02', app: 'OA办公', t: '2026-12-12 11:02:58', sdp: '办公应用 SDP', gw: '网关-深圳-01', ch: 'TLS隧道', result: '失败' },
  { id: 'aat-5', agent: 'ZT-8F3A2937', os: 'Windows 11 23H2', ip: '10.22.7.19', grp: '总部办公组', ctrl: '控制器-深圳-02', app: 'KMS', t: '2026-12-12 14:02:07', sdp: '研发应用 SDP', gw: '网关-深圳-02', ch: '隧道传输', result: '成功' },
  { id: 'aat-6', agent: 'ZT-8F3A2A4B', os: 'Windows 10 22H2', ip: '10.20.23.9', grp: '总部办公组', ctrl: '控制器-深圳-01', app: 'E登录管理后台', t: '2026-12-12 14:36:55', sdp: '办公应用 SDP', gw: '网关-深圳-01', ch: '透明代理', result: '成功' }
];

/* 用户鉴权：views/Audit/Auth/User/index.vue
   code 口径取 authResult.ts：1 其他失败 2 成功 3 请求数据未携带凭证 4 认证票据校验失败 5 身份源认证失败 6 无权限
   3/4/5 的失败行可点开 FailedDetail.vue 的「鉴权失败详情」抽屉 */
var AUD_AUTH_USER = [
  { id: 'aau-1', agent: 'ZT-8F3A21C4', uid: 'demo55', ip: '10.20.21.118', sdp: '办公应用 SDP', gw: '网关-深圳-01', app: '零信任安全策略中心', t: '2026-12-12 08:42:11', ch: '令牌接入', result: '成功', code: 2 },
  { id: 'aau-2', agent: 'ZT-8F3A22D9', uid: 'demo57', ip: '10.20.21.121', sdp: '研发应用 SDP', gw: '网关-深圳-01', app: 'GitLab', t: '2026-12-12 09:05:47', ch: '隧道传输', result: '成功', code: 2 },
  { id: 'aau-3', agent: 'ZT-8F3A230B', uid: 'demo01', ip: '10.20.9.72', sdp: '灾备应用 SDP', gw: '网关-北京-01', app: '报表平台', t: '2026-12-12 09:31:20', ch: '透明代理', result: '成功', code: 2 },
  { id: 'aau-4', agent: 'ZT-8F3A268A', uid: 'demo36', ip: '203.0.113.66', sdp: '办公应用 SDP', gw: '网关-深圳-01', app: 'OA办公', t: '2026-12-12 11:02:58', ch: 'TLS隧道', result: '失败', code: 3, msg: '请求数据未携带用户凭证，认证流程阻断',
    request_url: 'https://oa.example.com/api/session/list', redirect_url: 'https://oa.example.com/login?redirect=%2Fhome' },
  { id: 'aau-5', agent: 'ZT-8F3A2937', uid: 'demo60', ip: '10.22.7.19', sdp: '研发应用 SDP', gw: '网关-深圳-02', app: 'KMS', t: '2026-12-12 14:02:07', ch: '隧道传输', result: '成功', code: 2 },
  { id: 'aau-6', agent: 'ZT-8F3A2517', uid: 'demo02', ip: '10.20.22.44', sdp: '办公应用 SDP', gw: '网关-深圳-02', app: 'OA办公', t: '2026-12-12 12:18:40', ch: 'TLS隧道', result: '失败', code: 4, msg: '用户携带的认证票据校验失败',
    request_url: 'https://oa.example.com/api/user/info', redirect_url: 'https://oa.example.com/login?redirect=%2Fuser%2Finfo' },
  { id: 'aau-7', agent: 'ZT-8F3A244E', uid: 'demo58', ip: '10.21.3.44', sdp: '研发应用 SDP', gw: '网关-深圳-02', app: 'GitLab', t: '2026-12-12 13:02:16', ch: '令牌接入', result: '失败', code: 5, msg: '向第三方身份源（IDP）发起用户验证时发生错误',
    request_url: 'https://gitlab.example.com/users/sign_in', redirect_url: 'https://idp.example.com/auth/callback' }
];

/* 策略鉴权：views/Audit/Auth/Strategy/index.vue */
var AUD_AUTH_STRATEGY = [
  { id: 'aas-1', t: '2026-12-12 08:42:11', ctrl: '控制器-深圳-01', svc: '策略引擎-深圳-A', uid: 'demo55', res: '零信任安全策略中心', type: '应用中心鉴权', result: '成功' },
  { id: 'aas-2', t: '2026-12-12 09:12:40', ctrl: '控制器-深圳-01', svc: '策略引擎-深圳-A', uid: 'demo57', res: 'GitLab', type: '权限变更', result: '成功' },
  { id: 'aas-3', t: '2026-12-12 09:31:20', ctrl: '控制器-北京-01', svc: '策略引擎-北京-A', uid: 'demo01', res: '报表平台', type: '用户鉴权', result: '成功' },
  { id: 'aas-4', t: '2026-12-12 10:22:05', ctrl: '控制器-深圳-01', svc: '策略引擎-深圳-A', uid: 'demo36', res: 'OA办公', type: '风险IP', result: '失败' },
  { id: 'aas-5', t: '2026-12-12 11:47:33', ctrl: '控制器-深圳-02', svc: '策略引擎-深圳-A', uid: 'demo02', res: 'KMS', type: '信任等级变更', result: '成功' },
  { id: 'aas-6', t: '2026-12-12 14:02:07', ctrl: '控制器-深圳-02', svc: '策略引擎-深圳-A', uid: 'demo60', res: 'MCP 网关控制台', type: '策略变更', result: '成功' }
];

/* 终端会话：views/Audit/Session/Terminal/index.vue */
var AUD_SESS_TERM = [
  { id: 'ast-1', agent: 'ZT-8F3A21C4', ctrl: '控制器-深圳-01', uid: 'demo55', fp: 'D8:9E:F3:21:C4:0A', os: 'Windows 11 23H2', grp: '总部办公组', loc: '广东省深圳市', sip: '10.20.21.118', nip: '10.20.21.118', vip: '169.254.11.8', spa: 126, ct: '2026-12-12 08:42:11', dt: '—', reason: '—', dur: '8 小时 21 分' },
  { id: 'ast-2', agent: 'ZT-8F3A22D9', ctrl: '控制器-深圳-01', uid: 'demo57', fp: 'D8:9E:F3:22:D9:11', os: 'macOS 15.2', grp: '研发组', loc: '广东省深圳市', sip: '10.20.21.121', nip: '10.20.21.121', vip: '169.254.11.9', spa: 88, ct: '2026-12-12 09:05:47', dt: '—', reason: '—', dur: '7 小时 58 分' },
  { id: 'ast-3', agent: 'ZT-8F3A230B', ctrl: '控制器-北京-01', uid: 'demo01', fp: 'D8:9E:F3:23:0B:22', os: 'Windows 10 22H2', grp: '北京分公司', loc: '北京市', sip: '10.20.9.72', nip: '10.20.9.72', vip: '169.254.12.3', spa: 42, ct: '2026-12-12 09:31:20', dt: '—', reason: '—', dur: '7 小时 32 分' },
  { id: 'ast-4', agent: 'ZT-8F3A268A', ctrl: '控制器-深圳-02', uid: 'demo36', fp: 'D8:9E:F3:26:8A:55', os: 'macOS 14.7', grp: '移动办公组', loc: '中国香港', sip: '203.0.113.66', nip: '203.0.113.66', vip: '169.254.11.21', spa: 18, ct: '2026-12-12 11:02:58', dt: '2026-12-12 12:18:40', reason: '用户主动断开', dur: '1 小时 15 分' },
  { id: 'ast-5', agent: 'ZT-8F3A2937', ctrl: '控制器-深圳-02', uid: 'demo60', fp: 'D8:9E:F3:29:37:88', os: 'Windows 11 23H2', grp: '总部办公组', loc: '广东省广州市', sip: '10.22.7.19', nip: '10.22.7.19', vip: '169.254.11.44', spa: 27, ct: '2026-12-12 14:02:07', dt: '—', reason: '—', dur: '3 小时 01 分' },
  { id: 'ast-6', agent: 'ZT-8F3A2B31', ctrl: '控制器-深圳-01', uid: 'demo22', fp: 'D8:9E:F3:2B:31:AA', os: 'Windows 11 23H2', grp: '总部办公组', loc: '广东省深圳市', sip: '10.20.24.11', nip: '10.20.24.11', vip: '169.254.11.61', spa: 9, ct: '2026-12-11 09:02:11', dt: '2026-12-11 18:40:22', reason: '心跳超时', dur: '9 小时 38 分' }
];

/* 用户会话：views/Audit/Session/User/index.vue */
var AUD_SESS_USER = [
  { id: 'asu-1', uid: 'demo55', agent: 'ZT-8F3A21C4', trust: '可信', loc: '广东省深圳市', ip: '10.20.21.118', app: 6, ot: '2026-12-12 08:42:11', oft: '—', dur: '8 小时 21 分' },
  { id: 'asu-2', uid: 'demo57', agent: 'ZT-8F3A22D9', trust: '可信', loc: '广东省深圳市', ip: '10.20.21.121', app: 4, ot: '2026-12-12 09:05:47', oft: '—', dur: '7 小时 58 分' },
  { id: 'asu-3', uid: 'demo01', agent: 'ZT-8F3A230B', trust: '未知', loc: '北京市', ip: '10.20.9.72', app: 2, ot: '2026-12-12 09:31:20', oft: '—', dur: '7 小时 32 分' },
  { id: 'asu-4', uid: 'demo36', agent: 'ZT-8F3A268A', trust: '未知', loc: '中国香港', ip: '203.0.113.66', app: 1, ot: '2026-12-12 11:02:58', oft: '2026-12-12 12:18:40', dur: '1 小时 15 分' },
  { id: 'asu-5', uid: 'demo60', agent: 'ZT-8F3A2937', trust: '可信', loc: '广东省广州市', ip: '10.22.7.19', app: 3, ot: '2026-12-12 14:02:07', oft: '—', dur: '3 小时 01 分' }
];

/* 应用访问记录：views/Audit/Flow/Application/index.vue
   staining 与源码一致为对象数组（染色详情抽屉按 key/value 逐行展示）；
   四个时间戳对应 Detail.vue 的 request_accept_request / request_exec_transmit / resp_accept_time / resp_exec_time */
var AUD_FLOW_APP = [
  { id: 'afa-1', t: '2026-12-12 14:36:58', uid: 'demo61', ip: '10.20.23.9', xff: '10.20.23.9', agent: 'ZT-8F3A2A4B', plat: 'Windows', app: 'E登录管理后台', domain: 'elogon.example.com', url: 'https://elogon.example.com/portal/home', method: 'GET', req: 842, resp: 12480, code: 200, cost: 86, stain: '内部',
    staining: [{ '染色标签': '内部', '染色规则': '响应内容匹配', '匹配字段': '响应体', '生效应用': 'E登录管理后台' }],
    request_accept_request: '2026-12-12 14:36:58.012', request_exec_transmit: '2026-12-12 14:36:58.027', resp_accept_time: '2026-12-12 14:36:58.075', resp_exec_time: '2026-12-12 14:36:58.098' },
  { id: 'afa-2', t: '2026-12-12 14:02:11', uid: 'demo60', ip: '10.22.7.19', xff: '10.22.7.19', agent: 'ZT-8F3A2937', plat: 'Windows', app: 'KMS', domain: 'kms.example.com', url: 'https://kms.example.com/api/user/profile', method: 'POST', req: 1326, resp: 2240, code: 200, cost: 142, stain: '高敏',
    staining: [{ '染色标签': '高敏', '染色规则': '敏感数据识别', '匹配字段': '响应体 · 身份证号 / 手机号', '生效应用': 'KMS' }],
    request_accept_request: '2026-12-12 14:02:11.104', request_exec_transmit: '2026-12-12 14:02:11.129', resp_accept_time: '2026-12-12 14:02:11.211', resp_exec_time: '2026-12-12 14:02:11.246' },
  { id: 'afa-3', t: '2026-12-12 12:41:37', uid: 'demo66', ip: '203.0.113.88', xff: '203.0.113.88', agent: '—', plat: '浏览器', app: '零信任安全策略中心', domain: 'spc.example.com', url: 'https://spc.example.com/api/policy/apply', method: 'POST', req: 1180, resp: 420, code: 403, cost: 12, stain: '—', staining: [] },
  { id: 'afa-4', t: '2026-12-12 11:58:47', uid: 'demo01', ip: '10.20.9.72', xff: '10.20.9.72', agent: 'ZT-8F3A230B', plat: 'Windows', app: '报表平台', domain: 'report.example.com', url: 'https://report.example.com/report/daily', method: 'GET', req: 640, resp: 184320, code: 200, cost: 1240, stain: '内部',
    staining: [{ '染色标签': '内部', '染色规则': '响应内容匹配', '匹配字段': '响应体', '生效应用': '报表平台' }],
    request_accept_request: '2026-12-12 11:58:47.330', request_exec_transmit: '2026-12-12 11:58:47.480', resp_accept_time: '2026-12-12 11:59:48.540', resp_exec_time: '2026-12-12 11:59:48.570' },
  { id: 'afa-5', t: '2026-12-12 11:02:58', uid: 'demo36', ip: '203.0.113.66', xff: '203.0.113.66', agent: 'ZT-8F3A268A', plat: 'MacOS', app: 'OA办公', domain: 'oa.example.com', url: 'https://oa.example.com/api/session/list', method: 'GET', req: 512, resp: 6400, code: 302, cost: 48, stain: '—', staining: [] },
  { id: 'afa-6', t: '2026-12-12 09:05:52', uid: 'demo57', ip: '10.20.21.121', xff: '10.20.21.121', agent: 'ZT-8F3A22D9', plat: 'MacOS', app: 'GitLab', domain: 'gitlab.example.com', url: 'https://gitlab.example.com/console/index', method: 'GET', req: 720, resp: 9624, code: 200, cost: 96, stain: '内部',
    staining: [{ '染色标签': '内部', '染色规则': '响应内容匹配', '匹配字段': '响应体', '生效应用': 'GitLab' }],
    request_accept_request: '2026-12-12 09:05:52.080', request_exec_transmit: '2026-12-12 09:05:52.100', resp_accept_time: '2026-12-12 09:05:52.160', resp_exec_time: '2026-12-12 09:05:52.176' },
  { id: 'afa-7', t: '2026-12-12 08:42:15', uid: 'demo55', ip: '10.20.21.118', xff: '10.20.21.118', agent: 'ZT-8F3A21C4', plat: 'Windows', app: '零信任安全策略中心', domain: 'spc.example.com', url: 'https://spc.example.com/api/app/publish', method: 'GET', req: 890, resp: 15200, code: 200, cost: 132, stain: '高敏',
    staining: [{ '染色标签': '高敏', '染色规则': '敏感数据识别', '匹配字段': '响应体 · 密钥 / 手机号', '生效应用': '零信任安全策略中心' }],
    request_accept_request: '2026-12-12 08:42:15.042', request_exec_transmit: '2026-12-12 08:42:15.068', resp_accept_time: '2026-12-12 08:42:15.154', resp_exec_time: '2026-12-12 08:42:15.174' }
];

/* 邮件发送记录：views/Audit/Flow/MailSend/index.vue */
var AUD_MAIL_SEND = [
  { id: 'ams-1', t: '2026-12-12 13:22:41', uid: 'demo55', ip: '10.20.21.118', svc: '企业邮箱', from: 'demo55@example.com', to: 'team@example.com', cc: '', title: '12 月迭代评审材料', size: 2488320, attach: 2 },
  { id: 'ams-2', t: '2026-12-12 11:40:07', uid: 'demo57', ip: '10.20.21.121', svc: 'OA 通知邮箱', from: 'demo57@example.com', to: 'dev@example.com', cc: 'pm@example.com', title: '发布单审批通过通知', size: 86016, attach: 0 },
  { id: 'ams-3', t: '2026-12-12 10:12:33', uid: 'demo01', ip: '10.20.9.72', svc: '灾备邮件中继', from: 'demo01@example.com', to: 'ops@example.com', cc: '', title: '北京机房巡检报告', size: 1048576, attach: 1 },
  { id: 'ams-4', t: '2026-12-12 09:48:20', uid: 'demo58', ip: '10.21.3.44', svc: '企业邮箱', from: 'demo58@example.com', to: 'client@example.com', cc: '', title: '安全评估结论同步', size: 524288, attach: 1 },
  { id: 'ams-5', t: '2026-12-11 18:02:11', uid: 'demo22', ip: '10.20.9.72', svc: '企业邮箱', from: 'demo22@example.com', to: 'all@example.com', cc: '', title: '维护窗口通知', size: 20480, attach: 0 }
];

/* 邮件接收记录：views/Audit/Flow/MailReceive/index.vue */
var AUD_MAIL_RECV = [
  { id: 'amr-1', t: '2026-12-12 13:40:02', uid: 'demo55', ip: '10.20.21.118', svc: 'POP3收件服务', addr: 'demo55@example.com', title: '2026年第四季度产品规划评审通知', size: 3145728, cnt: 12 },
  { id: 'amr-2', t: '2026-12-12 11:52:18', uid: 'demo57', ip: '10.20.21.121', svc: 'IMAP收件服务', addr: 'demo57@example.com', title: '研发周报（第 50 周）', size: 5242880, cnt: 38 },
  { id: 'amr-3', t: '2026-12-12 10:20:44', uid: 'demo01', ip: '10.20.9.72', svc: 'POP3收件服务', addr: 'demo01@example.com', title: '财务报销制度更新说明', size: 1048576, cnt: 6 },
  { id: 'amr-4', t: '2026-12-12 09:55:31', uid: 'demo58', ip: '10.21.3.44', svc: 'IMAP收件服务', addr: 'demo58@example.com', title: '客户现场支持回执', size: 2097152, cnt: 21 },
  { id: 'amr-5', t: '2026-12-11 17:40:09', uid: 'demo30', ip: '10.20.22.67', svc: 'POP3收件服务', addr: 'demo30@example.com', title: '护网演练值守安排', size: 786432, cnt: 4 }
];

/* API 调用记录：views/Audit/Flow/Api/index.vue */
var AUD_FLOW_API = [
  { id: 'aai-1', t: '2026-12-12 14:38:02', consumer: 'MCP 网关控制台', ip: '10.20.21.118', method: 'POST', api: '创建订单', url: 'https://sag.example.com/api/v1/order/create', provider: '零信任安全策略中心', sens: 3, code: 200, resp: 128, masked: 1, result: '成功' },
  { id: 'aai-2', t: '2026-12-12 14:12:47', consumer: 'OA办公', ip: '10.20.22.67', method: 'GET', api: '查询订单详情', url: 'https://sag.example.com/api/v1/order/detail', provider: '零信任安全策略中心', sens: 2, code: 200, resp: 86, masked: 0, result: '成功' },
  { id: 'aai-3', t: '2026-12-12 13:56:11', consumer: '报表平台', ip: '203.0.113.88', method: 'POST', api: '批量导出订单', url: 'https://report.example.com/api/v1/order/export', provider: '报表平台', sens: 3, code: 403, resp: 12, masked: 0, result: '失败' },
  { id: 'aai-4', t: '2026-12-12 13:20:39', consumer: 'HR 系统', ip: '10.20.9.72', method: 'GET', api: '用户信息查询', url: 'https://hr.example.com/api/v1/employee/profile', provider: '零信任安全策略中心', sens: 2, code: 200, resp: 64, masked: 1, result: '成功' },
  { id: 'aai-5', t: '2026-12-12 12:05:24', consumer: 'KMS', ip: '10.22.7.19', method: 'GET', api: '用户列表分页', url: 'https://kms.example.com/api/v1/user/list', provider: 'KMS', sens: 2, code: 200, resp: 152, masked: 0, result: '成功' },
  { id: 'aai-6', t: '2026-12-12 11:31:58', consumer: 'MCP 网关控制台', ip: '10.20.23.9', method: 'DELETE', api: '删除用户', url: 'https://kms.example.com/api/v1/user/delete', provider: 'KMS', sens: 3, code: 401, resp: 8, masked: 0, result: '失败' },
  { id: 'aai-7', t: '2026-12-12 10:48:12', consumer: '零信任安全策略中心', ip: '10.21.3.44', method: 'WebSocket', api: '实时消息推送', url: 'wss://sag.example.com/ws/v1/message/push', provider: '零信任安全策略中心', sens: 1, code: 101, resp: 4, masked: 0, result: '成功' },
  { id: 'aai-8', t: '2026-12-11 17:22:41', consumer: '报表平台', ip: '10.20.9.88', method: 'POST', api: '灾备订单同步', url: 'https://report.example.com/api/v1/order/sync', provider: '报表平台', sens: 2, code: 502, resp: 3000, masked: 0, result: '失败' }
];

/* MCP 访问记录：views/Audit/Flow/Mcp/index.vue */
var AUD_FLOW_MCP = [
  { id: 'afl-1', t: '2026-12-12 14:40:12', ip: '10.20.21.118', sid: 'S-20261212-0001', sub: 'demo55', agent: 'Agent-OA-01', svc: '工单查询服务', tool: 'ticket.query', mode: '网关策略', result: '直接放行', exec: '成功' },
  { id: 'afl-2', t: '2026-12-12 14:22:38', ip: '10.20.21.121', sid: 'S-20261212-0002', sub: 'demo57', agent: 'Agent-KB-02', svc: '知识库检索服务', tool: 'kb.search', mode: '用户确认', result: '确认', exec: '成功' },
  { id: 'afl-3', t: '2026-12-12 13:48:05', ip: '10.20.9.72', sid: 'S-20261212-0003', sub: 'demo01', agent: 'Agent-HR-01', svc: 'HR 信息查询', tool: 'hr.employee.read', mode: '管理员审批', result: '批准', exec: '成功' },
  { id: 'afl-4', t: '2026-12-12 12:11:47', ip: '203.0.113.66', sid: 'S-20261212-0004', sub: 'demo36', agent: 'Agent-OA-01', svc: '报表导出服务', tool: 'report.export', mode: '网关策略', result: '直接拒绝', exec: '失败' },
  { id: 'afl-5', t: '2026-12-12 11:02:20', ip: '10.20.22.67', sid: 'S-20261212-0005', sub: 'demo30', agent: 'Agent-KB-02', svc: '知识库检索服务', tool: 'kb.upload', mode: '用户确认', result: '取消', exec: '失败' },
  { id: 'afl-6', t: '2026-12-11 16:44:33', ip: '10.20.9.88', sid: 'S-20261211-0021', sub: 'demo59', agent: 'Agent-HR-01', svc: '灾备巡检服务', tool: 'inspect.run', mode: '管理员审批', result: '否决', exec: '失败' }
];

/* ============================== 系统 ============================== */

/* 操作员管理：views/System/Operator/OperatorManage/index.vue */
var SYS_OPERATORS = [
  { id: 'so-1', login: 'admin', name: '系统管理员', role: '超级管理员', phone: '13800000001', email: 'admin@example.com', st: '正常', creator: 'system', ctime: '2026-01-01 00:00' },
  { id: 'so-2', login: 'demo55', name: '演示用户55', role: '安全管理员', phone: '13800001002', email: 'demo55@example.com', st: '正常', creator: 'admin', ctime: '2026-03-12 10:22' },
  { id: 'so-3', login: 'demo57', name: '演示用户57', role: '审计管理员', phone: '13800001003', email: 'demo57@example.com', st: '正常', creator: 'admin', ctime: '2026-04-08 14:40' },
  { id: 'so-4', login: 'demo01', name: '演示用户01', role: '运维操作员', phone: '13800001004', email: 'demo01@example.com', st: '正常', creator: 'admin', ctime: '2026-05-20 09:15' },
  { id: 'so-5', login: 'demo62', name: '演示用户62', role: '运维操作员', phone: '13800001005', email: 'demo62@example.com', st: '禁用', creator: 'admin', ctime: '2026-06-11 16:08' }
];

/* 角色管理：views/System/Operator/RoleManage/index.vue */
var SYS_ROLES = [
  { id: 'sr-1', code: 'ROLE_SUPER', name: '超级管理员', desc: '拥有全部功能权限与全部数据权限', members: 1, creator: 'system', ctime: '2026-01-01 00:00' },
  { id: 'sr-2', code: 'ROLE_SEC', name: '安全管理员', desc: '安全策略、资源发布与终端安全配置', members: 2, creator: 'admin', ctime: '2026-03-12 10:30' },
  { id: 'sr-3', code: 'ROLE_AUDIT', name: '审计管理员', desc: '仅查看审计日志与告警，不可修改配置', members: 1, creator: 'admin', ctime: '2026-04-08 14:52' },
  { id: 'sr-4', code: 'ROLE_OPS', name: '运维操作员', desc: '网络设备与终端设备的日常运维', members: 2, creator: 'admin', ctime: '2026-05-20 09:24' }
];

/* 分权管理：views/System/Operator/ManageOrg/index.vue（左组织树 + 角色分配） */
var SYS_ORGS = [
  { id: 'org-1', name: '竹云科技', parent: '' },
  { id: 'org-2', name: '总部（深圳）', parent: 'org-1' },
  { id: 'org-3', name: '研发中心', parent: 'org-2' },
  { id: 'org-4', name: '安全部', parent: 'org-2' },
  { id: 'org-5', name: '北京分公司', parent: 'org-1' },
  { id: 'org-6', name: '上海研发中心', parent: 'org-1' }
];
var SYS_ORG_ROLES = [
  { id: 'sor-1', org: 'org-2', role: '安全管理员', desc: '安全策略、资源发布与终端安全配置', inherit: 1 },
  { id: 'sor-2', org: 'org-3', role: '运维操作员', desc: '网络设备与终端设备的日常运维', inherit: 0 },
  { id: 'sor-3', org: 'org-4', role: '审计管理员', desc: '仅查看审计日志与告警，不可修改配置', inherit: 1 },
  { id: 'sor-4', org: 'org-5', role: '运维操作员', desc: '网络设备与终端设备的日常运维', inherit: 0 }
];
/* 数据权限：终端分组 / 数据中心 两类 */
var SYS_DATA_PERM = {
  'org-2': { termGroups: ['总部办公组', '研发组'], dcs: ['总部深圳数据中心'] },
  'org-3': { termGroups: ['研发组'], dcs: ['总部深圳数据中心'] },
  'org-4': { termGroups: ['总部办公组'], dcs: ['总部深圳数据中心', '北京灾备数据中心'] },
  'org-5': { termGroups: ['北京分公司'], dcs: ['北京灾备数据中心'] }
};

/* 消息通知：views/System/Setting/Notify/index.vue */
var SYS_NOTIFY = [
  { id: 'sn-1', cat: '告警事件通知', name: '主机负载告警', code: 'notice_10001', tpl: '【零信任】${OBJECT_TYPE} ${OBJECT} 负载告警：${MSG}', detail: 1, on: 1 },
  { id: 'sn-2', cat: '告警事件通知', name: '服务恢复告警', code: 'notice_10002', tpl: '【零信任】${OBJECT_TYPE} ${OBJECT} 已恢复：${MSG}', detail: 0, on: 1 },
  { id: 'sn-3', cat: '告警事件通知', name: '服务不可用告警', code: 'notice_10003', tpl: '【零信任】${OBJECT_TYPE} ${OBJECT} 不可用：${MSG}', detail: 1, on: 1 },
  { id: 'sn-4', cat: '终端信息通知', name: '自注册审批通过通知', code: 'notice_20001', tpl: '【零信任】您的终端 ${AGENT_ID} 注册申请已通过', detail: 0, on: 1 },
  { id: 'sn-5', cat: '终端信息通知', name: '终端身份标识下发通知', code: 'notice_20003', tpl: '【零信任】您的终端共享密钥为 ${PASSWORD}，请妥善保管', detail: 0, on: 1 },
  { id: 'sn-6', cat: '可信APP通知', name: '邮件登录认证/授权通知', code: 'notice_40001', tpl: '【零信任】请点击 ${LOGIN_AUTH_URL} 完成邮箱 ${MAIL_ACCOUNT} 认证', detail: 0, on: 1 },
  { id: 'sn-7', cat: '应用服务通知', name: '应用证书过期通知', code: 'notice_50001', tpl: '【零信任】以下证书即将过期：${CERT_LIST}', detail: 1, on: 1 }
];
/* 通知服务设置（NotifySetting） */
var SYS_NOTIFY_SET = {
  mailOn: 1, mailSvc: 'smtp.example.com', mailPort: 465, mailUser: 'notify@example.com',
  smsOn: 0, smsTpl: '【竹云】您的验证码为 ${code}，5 分钟内有效',
  dingOn: 1, webhook: 'https://oapi.dingtalk.com/robot/send?access_token=****', dingSecret: 'SEC****'
};

/* 密钥管理：views/System/Setting/Secret/index.vue */
var SYS_SECRETS = [
  { id: 'ss-1', key: 'AK-SAG-CTRL-01', desc: '控制器与管控台通信密钥', provider: 'SAG 控制器', akid: 'ak_9f2c1b7e', aksecret: 'sk_9f2c1b7e4d8a0c31e6f5a2b7', secret: 'sk_9f2c1b7e4d8a0c31e6f5a2b7', st: '启用', builtin: 1 },
  { id: 'ss-2', key: 'AK-SAG-GW-01', desc: '网关集群接入密钥', provider: 'SAG 网关', akid: 'ak_4d8a0c31', aksecret: 'sk_4d8a0c31b7e9f2a1c8d0e5f4', secret: 'sk_4d8a0c31b7e9f2a1c8d0e5f4', st: '启用' },
  { id: 'ss-3', key: 'AK-AIAM-01', desc: 'AIAM 智能体身份对接', provider: 'AIAM', akid: 'ak_7b1e92fa', aksecret: 'sk_7b1e92fa1c3d5e7f9a2b4c6d', secret: 'sk_7b1e92fa1c3d5e7f9a2b4c6d', st: '启用' },
  { id: 'ss-4', key: 'AK-LEGACY-01', desc: '旧版对接密钥（待下线）', provider: 'SAG 控制器', akid: 'ak_2c8f01dd', aksecret: 'sk_2c8f01dd3a5b7c9d1e2f4a6b', secret: 'sk_2c8f01dd3a5b7c9d1e2f4a6b', st: '禁用' }
];

/* 系统参数：views/System/Setting/Integration/index.vue（集成参数） */
var SYS_INTEGRATION = {
  iamUrl: 'https://iam.example.com',
  iamId: 'sag-console',
  iamSecret: '****************',
  ssoOn: 1,
  ssoUrl: 'https://iam.example.com/sso',
  mailUrl: 'https://mail.example.com',
  mailId: 'sag-mail',
  mailSecret: '****************'
};

/* 快捷访问：views/System/QuickAccess/index.vue */
var SYS_QUICK = [
  { id: 'sq-1', name: '零信任安全策略中心', url: 'https://spc.example.com', on: 1 },
  { id: 'sq-2', name: 'E登录管理后台', url: 'https://elogon.example.com', on: 1 },
  { id: 'sq-3', name: 'MCP 网关控制台', url: 'https://mcp.example.com', on: 1 },
  { id: 'sq-4', name: '企业邮箱', url: 'https://mail.example.com', on: 0 }
];

/* 页面定制：views/System/Setting/Page/index.vue */
var SYS_PAGE = {
  title: '竹云零信任安全服务平台',
  logo: '竹云',
  favicon: 'example.ico',
  theme: '标准蓝',
  copyright: '© 2026 竹云科技 版权所有',
  loginBg: '默认背景',
  showQuick: 1,
  showDcSwitch: 1
};

/* 产品许可：views/System/License/index.vue */
var SYS_LICENSE = {
  customer: '中关村发展集团股份有限公司',
  expire: '2027-12-31',
  st: '正常',
  code: 'ZGC-SAG-2027-0001',
  file: { name: 'sag-license-2027.lic', type: '正式许可', importAt: '2026-01-05 09:12', expireAt: '2027-12-31' },
  /* LicenseTable.vue：首两列跨行合并（客户名称 / 许可有效期），状态列展示节点状态 */
  licenseRows: [
    { project_name: '中关村发展集团股份有限公司', dead_line: '2027-12-31', node_status: 0 }
  ],
  gates: [
    { k: 'security', t: '零信任安全接入网关', ok: 1 },
    { k: 'data', t: '零信任数据安全网关', ok: 1 },
    { k: 'api', t: '零信任API网关', ok: 1 },
    { k: 'mail', t: '零信任安全邮件网关', ok: 0 }
  ],
  sdp: { used: 5, total: 10 },
  app: { used: 22, total: 50 },
  term: { used: 576, total: 1000 },
  /* 终端授权：mode 1 注册设备 / 2 在线设备；items 对应 PC桌面版 / Linux版 / 移动版 */
  termAuth: {
    mode: 1,
    maxTop: 1000,
    items: [
      { key: 'pc', name: 'PC桌面版', used: 412, top: 600, explicit: false },
      { key: 'xc', name: 'Linux版', used: 96, top: 300, explicit: true },
      { key: 'mobile', name: '移动版', used: 68, top: -1, explicit: false }
    ]
  }
};

/* ============================== 资源补充 ============================== */

/* API 授权：views/Resource/Resource/Api/index.vue（消费者 → API 资源 的授权关系） */
var API_GRANTS = [
  { id: 'agr-1', consumer: 'MCP 网关控制台', api: '创建订单', method: 'POST', path: '/api/order/create', provider: '零信任安全策略中心', sens: 3, st: '启用', ctime: '2026-11-02 10:20' },
  { id: 'agr-2', consumer: 'MCP 网关控制台', api: '查询订单详情', method: 'GET', path: '/api/order/detail', provider: '零信任安全策略中心', sens: 2, st: '启用', ctime: '2026-11-02 10:22' },
  { id: 'agr-3', consumer: 'OA办公', api: '用户信息查询', method: 'GET', path: '/api/user/info', provider: '零信任安全策略中心', sens: 2, st: '启用', ctime: '2026-11-10 14:05' },
  { id: 'agr-4', consumer: '报表平台', api: '批量导出订单', method: 'POST', path: '/api/order/export', provider: '报表平台', sens: 3, st: '禁用', ctime: '2026-11-18 09:40' },
  { id: 'agr-5', consumer: 'HR 系统', api: '用户列表分页', method: 'GET', path: '/api/user/list', provider: 'KMS', sens: 2, st: '启用', ctime: '2026-11-25 16:12' }
];

/* 应用证书：views/Resource/Application/Certificate/index.vue
   左树一级「应用证书」下挂应用域名，右侧固定渲染 RSA 与 SM2 两张证书卡
   （cert.cert_support_tip：同一域名可同时设置两种证书，也可只设一种）。
   rsa_type / gm_type：1 应用签名证书，2 自签名证书；
   rsa_info.status / gm_info.status：1 有效，0 无效。 */
var APP_CERT_DOMAINS = [
  {
    id: 'ac-1', app_domain: 'spc.example.com',
    rsa_type: 1, gm_type: 1,
    rsa_info: { status: 1, expiration_date: '2027-08-14', serial_number: '3A:7F:21:9C:5E:0B:44:D1:88',
      title: 'CN=spc.example.com,O=BambooCloud', publisher: 'DigiCert TLS RSA SHA256 2020 CA1' },
    gm_info: { status: 1, expiration_date: '2027-08-14', serial_number: '6D:12:88:C4:0A:91:3F:57:2B',
      title: 'CN=spc.example.com,O=BambooCloud', publisher: 'BJCA SM2 CA' },
    crt_name: 'spc.example.com.crt', key_name: 'spc.example.com.key',
    gm_crt_name: 'spc.example.com.sm2.crt', gm_key_name: 'spc.example.com.sm2.key',
    gm_encryption_crt_name: 'spc.example.com.enc.crt', gm_encryption_key_name: 'spc.example.com.enc.key',
    app_infos: [
      { app_name: '零信任安全策略中心', app_domain: 'spc.example.com', data_center_name: '深圳数据中心', group_name: '深圳网关集群', app_alias: 'SPC', published: 1 },
      { app_name: '策略运营后台', app_domain: 'spc-admin.example.com', data_center_name: '深圳数据中心', group_name: '深圳网关集群', app_alias: 'SPC-ADMIN', published: 0 }
    ]
  },
  {
    id: 'ac-2', app_domain: 'gitlab.example.com',
    rsa_type: 2, gm_type: 2,
    rsa_info: { status: 1, expiration_date: '2027-05-02', serial_number: 'A1:0C:33:76:B9:2E:50:14',
      title: 'CN=gitlab.example.com', publisher: 'gitlab.example.com（自签）' },
    gm_info: { status: 1, expiration_date: '2027-05-02', serial_number: 'B7:44:19:CE:83:0D:26:9A',
      title: 'CN=gitlab.example.com', publisher: 'gitlab.example.com（自签）' },
    crt_name: 'gitlab.example.com.crt', key_name: 'gitlab.example.com.key',
    gm_crt_name: 'gitlab.example.com.sm2.crt', gm_key_name: 'gitlab.example.com.sm2.key',
    gm_encryption_crt_name: '', gm_encryption_key_name: '',
    app_infos: [
      { app_name: 'GitLab', app_domain: 'gitlab.example.com', data_center_name: '深圳数据中心', group_name: '深圳网关集群', app_alias: 'GitLab', published: 1 }
    ]
  },
  {
    id: 'ac-3', app_domain: 'oa.example.com',
    rsa_type: 2, gm_type: 1,
    rsa_info: { status: 1, expiration_date: '2028-01-20', serial_number: '5F:9B:02:D7:66:31:AC:48',
      title: 'CN=oa.example.com', publisher: 'oa.example.com（自签）' },
    gm_info: { status: 1, expiration_date: '2028-01-20', serial_number: 'C2:71:5A:0E:99:B4:63:17',
      title: 'CN=oa.example.com,O=BambooCloud', publisher: 'BJCA SM2 CA' },
    crt_name: 'oa.example.com.crt', key_name: 'oa.example.com.key',
    gm_crt_name: 'oa.example.com.sm2.crt', gm_key_name: 'oa.example.com.sm2.key',
    gm_encryption_crt_name: 'oa.example.com.enc.crt', gm_encryption_key_name: 'oa.example.com.enc.key',
    app_infos: [
      { app_name: 'OA办公', app_domain: 'oa.example.com', data_center_name: '北京数据中心', group_name: '北京网关集群', app_alias: 'OA', published: 1 },
      { app_name: 'OA移动端', app_domain: 'm-oa.example.com', data_center_name: '北京数据中心', group_name: '北京网关集群', app_alias: 'OA-M', published: 1 }
    ]
  },
  {
    id: 'ac-4', app_domain: 'elogon.example.com',
    rsa_type: 1, gm_type: 2,
    rsa_info: { status: 1, expiration_date: '2026-12-28', serial_number: 'D8:2F:64:11:7C:3B:90:AE',
      title: 'CN=elogon.example.com', publisher: 'Let\'s Encrypt R3' },
    gm_info: { status: 0, expiration_date: '—', serial_number: '—', title: '—', publisher: '—' },
    crt_name: 'elogon.example.com.crt', key_name: 'elogon.example.com.key',
    gm_crt_name: '', gm_key_name: '', gm_encryption_crt_name: '', gm_encryption_key_name: '',
    app_infos: [
      { app_name: 'E登录管理后台', app_domain: 'elogon.example.com', data_center_name: '深圳数据中心', group_name: '深圳网关集群', app_alias: 'ELOGON', published: 1 }
    ]
  },
  {
    id: 'ac-5', app_domain: 'report.example.com',
    rsa_type: 1, gm_type: 1,
    rsa_info: { status: 0, expiration_date: '2026-06-30', serial_number: 'E4:88:1D:52:0B:7F:35:C9',
      title: 'CN=report.example.com', publisher: 'BambooCloud Internal CA' },
    gm_info: { status: 1, expiration_date: '2028-03-11', serial_number: 'F1:09:2C:74:8D:56:1B:03',
      title: 'CN=report.example.com,O=BambooCloud', publisher: 'BJCA SM2 CA' },
    crt_name: 'report.example.com.crt', key_name: 'report.example.com.key',
    gm_crt_name: 'report.example.com.sm2.crt', gm_key_name: 'report.example.com.sm2.key',
    gm_encryption_crt_name: 'report.example.com.enc.crt', gm_encryption_key_name: 'report.example.com.enc.key',
    app_infos: [
      { app_name: '报表平台', app_domain: 'report.example.com', data_center_name: '深圳数据中心', group_name: '深圳网关集群', app_alias: 'REPORT', published: 1 }
    ]
  }
];

/* https 双向认证：views/Resource/Application/Certificate/ClientCert.vue
   auth_type 取 1..5，对应 cert.auth_type_* 五条枚举（列与搜索下拉共用） */
var CLIENT_AUTH_DOMAINS = [
  { id: 'cc-1', app_domain: 'pay.example.com', detail: '支付前置，仅放行已安装客户端证书的终端', auth_type: 5 },
  { id: 'cc-2', app_domain: 'hr.example.com', detail: '人力系统，客户端证书可选', auth_type: 4 },
  { id: 'cc-3', app_domain: 'partner.example.com', detail: '合作方接入，未带证书也放行', auth_type: 2 }
];

/* 客户端CA证书：views/Resource/Application/Certificate/CientCacert.vue
   cert_type：0 RSA 标准证书，1 SM2 国密证书 */
var CLIENT_CA_CERTS = [
  { id: 'ca-1', name: '内部根CA', cert_type: 0, inc_name: 'BambooCloud Internal CA', cert_name: 'example-root.crt' },
  { id: 'ca-2', name: '合作方国密根CA', cert_type: 1, inc_name: 'BJCA SM2 Root CA', cert_name: 'partner-sm2-root.cer' }
];
