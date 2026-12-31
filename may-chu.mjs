// Nite Deck: Google Home hoặc điện thoại trong cùng Wi-Fi bấm, máy tính này làm. Chỉ chạy các ô có trong cấu hình, không nhận lệnh tự do.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { tim, Hub, DASH, NEN } from './hub.mjs'; import { xepCard, duongRa } from './mang.mjs';
const GOC = path.dirname(fileURLToPath(import.meta.url)), CONG = +(process.env.BP_CONG || 7788), THU = process.env.BP_THU === '1';   // THU: chỉ ghi lại việc, không làm thật
const HE = await import(process.platform === 'win32' ? './may/win.mjs' : './may/mac.mjs');   // phần riêng của từng hệ điều hành
const KHO = process.env.BP_KHO || HE.KHO, TEP = path.join(KHO, 'cau-hinh.json');
const MAU = [['youtube', 'YouTube', 'play', 'web', 'https://www.youtube.com'], ['claude', 'Claude', 'chat', 'web', 'https://claude.ai'], ['chatgpt', 'ChatGPT', 'dots', 'web', 'https://chatgpt.com'], ['gemini', 'Gemini', 'star', 'web', 'https://gemini.google.com'], ['canva', 'Canva', 'pen', 'web', 'https://www.canva.com'],
  ['gmail', 'Gmail', 'mail', 'web', 'https://mail.google.com'], ['drive', 'Google Drive', 'cloud', 'web', 'https://drive.google.com'], ['taive', 'Tải về', 'folder', 'thumuc', '~/Downloads'], ['chup', 'Chụp màn hình', 'cam', 'chup', ''], ['khoa', 'Khóa máy', 'lock', 'khoa', '']].map(([id, ten, icon, kieu, gia]) => ({ id, ten, icon, kieu, gia }));
fs.mkdirSync(KHO, { recursive: true, mode: 0o700 });
const docJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));   // Notepad của Windows có thể thêm dấu BOM ở đầu tệp
let ch = {}; try { ch = docJson(TEP); } catch (e) { if (e.code !== 'ENOENT') { console.error('Cấu hình hỏng, không ghi đè:', e.message); process.exit(1); } }
const luu = () => { const t = TEP + '.moi'; fs.writeFileSync(t, JSON.stringify(ch, null, 2), { mode: 0o600 }); fs.renameSync(t, TEP); };
if (!ch.khoa || !ch.o) { ch.khoa ||= crypto.randomBytes(24).toString('base64url'); ch.o ||= MAU; luu(); }
// Giao diện của người dùng: màu, logo, ảnh nền đặt ở thư mục này. Thiếu tệp nào thì dùng hình gốc trong web/
const GD = path.join(KHO, 'giao-dien'), GDGOC = { 'logo.png': 'nite-lockup.png', 'nhac.png': 'sao.png', 'icon.png': 'icon.png' }, LOAI = { css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
fs.mkdirSync(GD, { recursive: true }); if (!fs.existsSync(path.join(GD, 'mau.css'))) fs.copyFileSync(path.join(GOC, 'mau-giao-dien.css'), path.join(GD, 'mau.css'));
const tepGd = (ten) => { const f = path.join(GD, ten); return fs.existsSync(f) ? f : GDGOC[ten] ? path.join(GOC, 'web', GDGOC[ten]) : null; };
const dungO = (o) => o && /^[\w-]+$/.test(o.id) && (o.kieu === 'web' ? /^https?:\/\//.test(o.gia) : o.kieu === 'app' ? HE.dungApp(o.gia) : o.kieu === 'thumuc' ? HE.dungThuMuc(o.gia) : ['chup', 'khoa'].includes(o.kieu));
const viec = [], loi = (m, s = 400) => Object.assign(new Error(m), { s }), he = HE.tao({ GOC, KHO, THU, viec, loi });

async function lam(id) {
  const o = ch.o.find((x) => x.id === id); if (!dungO(o)) throw loi('Không có ô này', 404);
  try {
    if (o.kieu === 'web') await he.moWeb(o.gia);
    else if (o.kieu === 'app') await he.moApp(o.gia);
    else if (o.kieu === 'thumuc') await he.moThuMuc(o.gia);
    else if (o.kieu === 'khoa') { await he.khoa(); return 'Đã khóa máy'; }
    else return await he.chup();
  } catch (e) { throw e.s ? e : loi(`${HE.GOI} chưa mở được ${o.ten}`); }
  return 'Đã mở ' + o.ten;
}
// ---- Số của máy, chỉ đo khi iPhone đang xem ----
let truoc = null, cu = null, dangDo = null;
const cpu = () => os.cpus().reduce((s, c) => { const t = c.times; s[0] += t.idle; s[1] += t.idle + t.user + t.sys + t.nice + t.irq; return s; }, [0, 0]);
const doMay = () => dangDo ||= (async () => {
  if (cu && Date.now() - cu.luc < 1500) return cu.d;
  if (!truoc || Date.now() - truoc.t > 20000) { truoc = { t: Date.now(), c: cpu(), s: await he.soMay() }; await new Promise((r) => setTimeout(r, 700)); }
  const s = await he.soMay(), c = cpu(), t = Date.now(), giay = (t - truoc.t) / 1000, k = fs.statfsSync(HE.O_DIA);
  const d = { cpu: Math.round(100 * (1 - (c[0] - truoc.c[0]) / Math.max(1, c[1] - truoc.c[1]))), nho: Math.min(100, Math.round(100 * s.dung / s.tong)), muc: s.muc, ung: s.ung, trong: k.bavail * k.bsize, dia: k.blocks * k.bsize, xuong: Math.max(0, (s.vao - truoc.s.vao) * 8 / giay), len: Math.max(0, (s.ra - truoc.s.ra) * 8 / giay) };
  truoc = { t, c, s }; cu = { luc: t, d }; return d;
})().finally(() => { dangDo = null; });
const NUT = ['phat', 'sau', 'truoc'];   // nút nhạc
// ---- Số AI: lịch đọc số trên máy này ghi vào ai.json. ----
const TEPAI = path.join(KHO, 'ai.json'), AIS = ['Claude', 'ChatGPT', 'Gemini'], aiMay = () => { try { return docJson(TEPAI); } catch { return null; } };
function ghiAi(ds) {
  if (!Array.isArray(ds) || !ds.length || ds.length > 3) throw loi('Thiếu số AI'); const cu = aiMay() || [];
  for (const { name, left, reset } of ds) { const t = reset ? Date.parse(reset) : null; if (!AIS.includes(name) || !Number.isInteger(left) || left < 0 || left > 100 || (reset && Number.isNaN(t))) throw loi('Số AI không hợp lệ'); const i = cu.findIndex((x) => x.name === name), m = { name, left, reset: t ? new Date(t).toISOString() : null, at: new Date().toISOString() }; i < 0 ? cu.push(m) : (cu[i] = m); }
  fs.writeFileSync(TEPAI + '.moi', JSON.stringify(cu), { mode: 0o600 }); fs.renameSync(TEPAI + '.moi', TEPAI);
}
const soAi = () => { const a = aiMay(); return a ? { noi: true, ai: a } : { noi: false }; };
// ---- Cửa vào ----
const TINH = { '/': ['index.html', 'text/html'], '/phim.js': ['phim.js', 'text/javascript'], '/phim.css': ['phim.css', 'text/css'], '/nite-lockup.png': ['nite-lockup.png', 'image/png'], '/sao.png': ['sao.png', 'image/png'], '/icon.png': ['icon.png', 'image/png'], '/qrcode.js': ['qrcode.js', 'text/javascript'], '/ghep.js': ['ghep.js', 'text/javascript'] };
let ra = null; const TEN = HE.tenMay(), ips = () => xepCard(os.networkInterfaces(), ra);   // địa chỉ đầu là card nối ra router
const trongNha = (a) => { a = a.replace(/^::ffff:/, ''); return /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) || a === '::1' || /^(fe80|f[cd])/i.test(a); }, laMay = (a) => /^(::ffff:)?127\.|^::1$/.test(a);
let vL = 0, vC = ''; const banWeb = () => { if (Date.now() - vL > 10000) { vL = Date.now(); vC = String(Math.max(...['index.html', 'phim.js', 'phim.css'].map((f) => path.join(GOC, 'web', f)).concat(GD, fs.readdirSync(GD).map((f) => path.join(GD, f))).map((f) => fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs || 0))); } return vC; };   // đổi thì iPhone tự tải lại
// ---- Google Home: mở Nite Deck trên màn, bị tắt thì mở lại. Ai đang chiếu thứ khác thì để yên ----
const hub = { ip: null, ipDung: null, goi: 0, tt: '', hong: 0, luc: 0, ban: false, nho: [] }, trongGio = () => { const d = new Date(), p = d.getHours() * 60 + d.getMinutes(); return p >= 450 && p < 1320; };   // 7:30 tới 22:00
async function giuHub() {
  if (!ch.hub?.bat || hub.ban || (hub.hong >= 3 && Date.now() - hub.luc < 600e3)) return; hub.ban = true; hub.luc = Date.now(); let h;
  try {
    const noi = async () => { if (!hub.ip) { const m = (await tim()).find((x) => x.id === ch.hub.id); if (!m) throw new Error('Không thấy Google Home trong Wi-Fi này'); hub.ip = hub.ipDung = m.ip; } return new Hub().noi(hub.ip); };
    try { h = await noi(); } catch { hub.ip = null; h = await noi(); }
    const a = await h.dang(), dash = a?.appId === DASH, trong = !a || a.appId === NEN || a.isIdleScreen;
    if (!trongGio()) { if (dash) await h.tat(); hub.tt = 'Ngoài giờ, Google Home về màn chờ'; }
    else if (dash && Date.now() - hub.goi < 90e3) hub.tt = 'Đang hiện'; else if (!trong && !dash) hub.tt = `Google Home đang chiếu ${a.displayName}, để yên`;
    else { const toi = h.s.localAddress.replace(/^::ffff:/, ''); if (dash) await h.tat(); await h.mo(`http://${toi}:${CONG}/man#k=${ch.hub.khoa}`); for (let i = 0; i < 20 && Date.now() - hub.goi > 15e3; i++) await new Promise((x) => setTimeout(x, 1000)); if (Date.now() - hub.goi > 15e3) throw new Error(`Google Home chưa vào được máy tính này, bạn cho phép Nite Deck (cổng ${CONG}) qua tường lửa`); hub.tt = 'Đang hiện'; }
    hub.hong = 0;
  } catch (e) { hub.hong++; hub.tt = e.message; } finally { h?.dong(); hub.ban = false; }
}
// Máy tính vừa thức dậy hoặc vừa đổi Wi-Fi (đem về công ty): tìm lại Google Home ngay, không chờ hết giờ nghỉ
let mangCu = '', nhipCu = Date.now(); const mang = () => Object.values(os.networkInterfaces()).flat().filter((x) => x.family === 'IPv4' && !x.internal).map((x) => x.address).sort().join();
if (!THU) { mangCu = mang(); setInterval(giuHub, 60e3).unref(); setTimeout(giuHub, 3000);
  setInterval(() => { const m = mang(), t = Date.now(), day = t - nhipCu > 30e3; nhipCu = t; if (m === mangCu && !day) return; mangCu = m; hub.ip = null; hub.hong = 0; if (m) for (const x of [4e3, 20e3]) setTimeout(giuHub, x); }, 5000).unref(); }
const so = new Map(), sai = new Map();
function kiem(q, than, duong) {
  const ip = q.socket.remoteAddress, t = Date.now(), s = (sai.get(ip) || []).filter((x) => t - x < 600e3);
  const g = q.headers['x-t'], n = q.headers['x-n'] || '', k = Buffer.from(q.headers['x-k'] || '', 'hex'), khop = (m) => k.length === 32 && crypto.timingSafeEqual(k, crypto.createHmac('sha256', m).update([q.method, duong, g, n, than].join('\n')).digest()), laHub = !!ch.hub && ip.replace(/^::ffff:/, '') === hub.ipDung && khop(ch.hub.khoa);
  if (laHub) hub.goi = Date.now(); if (!(laHub || khop(ch.khoa)) || !/^[\w-]{16,64}$/.test(n)) { s.push(t); if (sai.size > 500) sai.clear(); sai.set(ip, s); if (s.length > 40) throw loi('Thử sai quá nhiều, 10 phút nữa thử lại', 429); throw loi('Mã ghép không đúng, bạn quét lại mã trên máy tính', 401); }
  if (!(Math.abs(t - g) < 60e3)) throw Object.assign(loi('Lệch giờ', 409), { gio: t });
  for (const [x, h] of so) if (h < t) so.delete(x); if (so.has(n)) throw loi('Lệnh đã dùng rồi', 409); so.set(n, t + 180e3);
}
const doc = (q) => new Promise((ok, no) => { let b = ''; q.setEncoding('utf8'); q.on('data', (x) => { b += x; if (b.length > 4000) { no(loi('Quá dài', 413)); q.destroy(); } }); q.on('end', () => ok(b)); q.on('error', no); });
const mc = http.createServer(async (q, r) => {
  const gui = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-v': banWeb() }); r.end(JSON.stringify(o)); };
  r.setHeader('x-frame-options', 'DENY'); r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'no-referrer');
  r.setHeader('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://i.scdn.co; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  try {
    let ip = q.socket.remoteAddress || '';
    const host = (q.headers.host || '').replace(/:\d+$/, '').toLowerCase(), duong = new URL(q.url, 'http://x').pathname, may = laMay(ip) && ['localhost', '127.0.0.1'].includes(host);
    if (!trongNha(ip) || !(may || host === `${TEN}.local`.toLowerCase() || ips().includes(host))) throw loi('Không cho phép', 403);
    if (q.headers.origin && q.headers.origin !== `http://${q.headers.host}`) throw loi('Không cho phép', 403);
    if (q.method === 'GET' && TINH[duong]) { const [f, k] = TINH[duong]; r.writeHead(200, { 'content-type': k + (k.startsWith('text') ? '; charset=utf-8' : ''), 'cache-control': 'no-cache' }); return r.end(fs.readFileSync(path.join(GOC, 'web', f))); }
    const gd = q.method === 'GET' && /^\/gd\/([\w-]+\.(css|png|jpe?g|webp))$/.exec(duong); if (gd) { const f = tepGd(gd[1]); if (!f) throw loi('Không có', 404); const d = fs.readFileSync(f); r.writeHead(200, { 'content-type': LOAI[gd[2]], 'cache-control': 'no-cache' }); return r.end(d); }
    const am = q.method === 'GET' && /^\/anh\/([0-9a-f]{32})$/.exec(duong); if (am) { const a = he.anhNhac(am[1]); if (!a) throw loi('Không có', 404); r.writeHead(200, { 'content-type': a.kieu, 'cache-control': 'private, max-age=86400' }); return r.end(a.d); }   // ảnh bìa bài đang phát, phải biết mã
    if (q.method === 'GET' && duong === '/man') {   // bản cho Google Home: thêm thư viện Cast để màn không tự tắt
      r.setHeader('content-security-policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://i.scdn.co; connect-src 'self' ws://localhost:8008; media-src 'self' data: blob:; frame-ancestors 'none'");
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(path.join(GOC, 'web/index.html'), 'utf8').replace('<body>', '<body class="hub">').replace('</body>', '<script src="https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js" async onload="giuMan()"></script></body>'));
    }
    if (duong.startsWith('/ghep')) {   // chỉ mở được ngay trên máy tính này
      if (!may || q.headers['sec-fetch-site'] === 'cross-site') throw loi('Trang này chỉ mở được ngay trên máy tính chạy Nite Deck', 403);
      if (q.method === 'GET' && duong === '/ghep') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(path.join(GOC, 'web/ghep.html'))); }
      if (q.method !== 'POST' || q.headers['content-type'] !== 'application/json' || !q.headers.origin) throw loi('Không có', 404);
      const b = JSON.parse(await doc(q) || '{}');
      if (duong === '/ghep/link') { ra = await duongRa(); return gui({ link: `http://${TEN}.local:${CONG}/#k=${ch.khoa}`, phu: ips()[0] ? `http://${ips()[0]}:${CONG}/#k=${ch.khoa}` : null, xem: lanCuoi }); }
      if (duong === '/ghep/moi') { ch.khoa = crypto.randomBytes(24).toString('base64url'); luu(); return gui({ ok: 1 }); }
      if (duong === '/ghep/hub') {
        if (b.bat === true) { const m = (await tim()).find((x) => /nest hub|home hub/i.test(x.loai)); if (!m) throw loi('Chưa thấy Google Home có màn hình. Bạn cho nó vào cùng Wi-Fi với máy tính'); ch.hub = { id: m.id, ten: m.ten, khoa: ch.hub?.khoa || crypto.randomBytes(24).toString('base64url'), bat: true }; hub.ip = hub.ipDung = m.ip; hub.hong = 0; hub.tt = 'Đang mở…'; luu(); if (!THU) giuHub(); }
        else if (b.bat === false && ch.hub) { ch.hub.bat = false; luu(); hub.tt = 'Đã tắt'; (async () => { const h = await new Hub().noi(hub.ip || (await tim()).find((x) => x.id === ch.hub.id)?.ip); await h.dang(); await h.tat(); h.dong(); })().catch(() => {}); }
        return gui({ co: !!ch.hub, bat: !!ch.hub?.bat, ten: ch.hub?.ten, tt: hub.tt, goi: hub.goi && Date.now() - hub.goi, nho: hub.nho, chup: he.chupTt() });
      }
      if (duong === '/ghep/ai') { ghiAi(b.ai); return gui({ ok: 1 }); }
      throw loi('Không có', 404);
    }
    if (!duong.startsWith('/api/')) throw loi('Không có', 404);
    const than = q.method === 'POST' ? await doc(q) : ''; kiem(q, than, duong); { const a = ip.replace(/^::ffff:/, ''); if (!laMay(ip) && !ips().includes(a) && a !== hub.ipDung) lanCuoi = Date.now(); }   // chỉ tính điện thoại, để biết nó đã vào được chưa
    const b = than ? JSON.parse(than) : {};
    if (duong === '/api/ghi') { if (hub.nho.length > 60) hub.nho.shift(); hub.nho.push(`${new Date().toLocaleTimeString('vi')} ${String(b.m).slice(0, 200)}`); return gui({ ok: 1 }); }
    if (q.method === 'GET') { if (duong === '/api/o') return gui({ o: ch.o.filter(dungO).slice(0, 10).map(({ id, ten, icon }) => ({ id, ten, icon })) }); if (duong === '/api/may') return gui(await doMay()); if (duong === '/api/nhac') return gui(await he.nhac()); if (duong === '/api/ai') return gui(await soAi()); }
    else if (q.method === 'POST') {
      if (duong === '/api/bam') return gui({ bao: await lam(b.id) });
      if (duong === '/api/giamsat') return gui({ bao: await he.giamSat() });
      if (duong === '/api/am') { if (!Number.isInteger(b.v) || b.v < 0 || b.v > 100) throw loi('Âm lượng từ 0 đến 100'); await he.datAm(b.v); return gui({ am: b.v }); }
      if (duong === '/api/nhac') { if (!NUT.includes(b.l)) throw loi('Không có nút này'); await he.lenhNhac(b.l); return gui({ ok: 1 }); }
    }
    throw loi('Không có', 404);
  } catch (e) { if (!e.s) console.error(e); if (!r.headersSent) gui({ loi: e.s ? e.message : `${HE.GOI} gặp lỗi, bạn thử lại`, gio: e.gio }, e.s || 500); }
});
let lanCuoi = null;
mc.on('error', (e) => { console.error(e.message); process.exit(1); }); mc.listen(CONG, () => console.log('Nite Deck chạy ở cổng', CONG));
if (THU) process.on('message', () => process.send(viec.splice(0)));
