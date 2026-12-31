// Nite Deck: Google Home hoặc iPhone trong cùng Wi-Fi bấm, máy Mac này làm. Chỉ chạy các ô có trong cấu hình, không nhận lệnh tự do.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFile, execFileSync, spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { tim, Hub, DASH, NEN } from './hub.mjs';
const GOC = path.dirname(fileURLToPath(import.meta.url)), CONG = +(process.env.BP_CONG || 7788), THU = process.env.BP_THU === '1';   // THU: chỉ ghi lại việc, không làm thật
const KHO = process.env.BP_KHO || path.join(os.homedir(), 'Library/Application Support/Nite Deck'), TEP = path.join(KHO, 'cau-hinh.json');
const MAU = [['youtube', 'YouTube', 'play', 'web', 'https://www.youtube.com'], ['claude', 'Claude', 'chat', 'web', 'https://claude.ai'], ['chatgpt', 'ChatGPT', 'dots', 'web', 'https://chatgpt.com'], ['gemini', 'Gemini', 'star', 'web', 'https://gemini.google.com'], ['canva', 'Canva', 'pen', 'web', 'https://www.canva.com'],
  ['gmail', 'Gmail', 'mail', 'web', 'https://mail.google.com'], ['drive', 'Google Drive', 'cloud', 'web', 'https://drive.google.com'], ['taive', 'Tải về', 'folder', 'thumuc', '~/Downloads'], ['chup', 'Chụp màn hình', 'cam', 'chup', ''], ['khoa', 'Khóa máy', 'lock', 'khoa', '']].map(([id, ten, icon, kieu, gia]) => ({ id, ten, icon, kieu, gia }));
fs.mkdirSync(KHO, { recursive: true, mode: 0o700 });
let ch = {}; try { ch = JSON.parse(fs.readFileSync(TEP, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('Cấu hình hỏng, không ghi đè:', e.message); process.exit(1); } }
const luu = () => { const t = TEP + '.moi'; fs.writeFileSync(t, JSON.stringify(ch, null, 2), { mode: 0o600 }); fs.renameSync(t, TEP); };
if (!ch.khoa || !ch.o) { ch.khoa ||= crypto.randomBytes(24).toString('base64url'); ch.o ||= MAU; luu(); }
// Giao diện của người dùng: màu, logo, ảnh nền đặt ở thư mục này. Thiếu tệp nào thì dùng hình gốc trong web/
const GD = path.join(KHO, 'giao-dien'), GDGOC = { 'logo.png': 'nite-lockup.png', 'nhac.png': 'sao.png', 'icon.png': 'icon.png' }, LOAI = { css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
fs.mkdirSync(GD, { recursive: true }); if (!fs.existsSync(path.join(GD, 'mau.css'))) fs.copyFileSync(path.join(GOC, 'mau-giao-dien.css'), path.join(GD, 'mau.css'));
const tepGd = (ten) => { const f = path.join(GD, ten); return fs.existsSync(f) ? f : GDGOC[ten] ? path.join(GOC, 'web', GDGOC[ten]) : null; };
// Chụp như Shift+Cmd+4: hiện dấu cộng để kéo chọn vùng (Space để chọn cửa sổ, Esc để hủy). Bấm ô lần nữa khi đang chọn thì hủy
let chup = null, chupTt = ''; async function chupVung() {
  if (chup) { chup.kill('SIGINT'); chup = null; chupTt = 'hủy bằng nút'; return 'Đã hủy chụp'; }
  const d = new Date(), h = (n) => String(n).padStart(2, '0'), ten = `Ảnh chụp Màn hình ${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())} lúc ${h(d.getHours())}.${h(d.getMinutes())}.${h(d.getSeconds())}.png`, tam = path.join(KHO, `chup-${+d}.png`), lenh = ['-i', '-Jselection', tam];
  if (THU) { chay('/usr/sbin/screencapture', lenh.slice(0, 2)); return 'Kéo chuột chọn vùng cần chụp'; }
  const c = chup = spawn('/usr/sbin/screencapture', lenh, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '', het = false; c.stderr.on('data', (x) => { err += x; }); chupTt = 'đang chọn vùng';
  const xong = new Promise((ok) => { c.on('error', (e) => { err += e.message; ok(); }); c.on('close', ok); }).then(async () => { het = true; if (chup === c) chup = null; if (!fs.existsSync(tam)) { if (chupTt === 'đang chọn vùng') chupTt = 'không có ảnh ' + err.trim(); return; } await catAnh(tam, ten); });
  await Promise.race([xong, new Promise((x) => setTimeout(x, 500))]); if (het && err) throw loi('Lệnh chụp bị lỗi: ' + err.trim().slice(0, 80));
  return 'Kéo chuột chọn vùng cần chụp';
}
async function catAnh(tam, ten) {   // ra Desktop như phím tắt; máy không cho vào Desktop thì để trong Hình ảnh
  for (const [noi, thu] of [['Desktop', 'Desktop'], ['Hình ảnh', 'Pictures']]) try { await Promise.race([fs.promises.copyFile(tam, path.join(os.homedir(), thu, ten)), new Promise((_, no) => setTimeout(() => no(new Error('chờ quyền quá lâu')), 25000))]); fs.unlinkSync(tam); chupTt = 'đã lưu ở ' + noi; return; } catch (e) { chupTt = `${noi}: ${e.code || e.message}`; }
}
const dungO = (o) => o && /^[\w-]+$/.test(o.id) && (o.kieu === 'web' ? /^https?:\/\//.test(o.gia) : o.kieu === 'app' ? /^[\p{L}\d .+-]+$/u.test(o.gia) && !o.gia.startsWith('-') : o.kieu === 'thumuc' ? /^(~|\/)/.test(o.gia) : ['chup', 'khoa'].includes(o.kieu));
const viec = [], chay = (f, a, ms = 8000) => new Promise((ok, no) => { if (THU && f !== TAY) { viec.push([path.basename(f), ...a]); const x = a.join(' '); return ok(x.includes('volume settings') ? '44' : x.includes('is running') ? 'true' : x.includes('player state') ? 'playing\nTên bài hát mẫu dài để thử cắt chữ\nCa sĩ mẫu\n60\nhttps://i.scdn.co/image/ab67616d0000b273000000000000000000000000' : ''); } execFile(f, a, { timeout: ms }, (e, r) => e ? no(e) : ok(String(r).trim())); });
const TAY = path.join(GOC, 'tay'), osa = (...d) => chay('/usr/bin/osascript', d.flatMap((x) => ['-e', x]), 60000), loi = (m, s = 400) => Object.assign(new Error(m), { s });

async function lam(id) {
  const o = ch.o.find((x) => x.id === id); if (!dungO(o)) throw loi('Không có ô này', 404);
  try {
    if (o.kieu === 'web') await chay('/usr/bin/open', [o.gia]);
    else if (o.kieu === 'app') await chay('/usr/bin/open', ['-a', o.gia]);
    else if (o.kieu === 'thumuc') await chay('/usr/bin/open', ['--', o.gia.replace(/^~/, os.homedir())]);
    else if (o.kieu === 'khoa') { if (THU) viec.push(['khoa']); else await chay(TAY, ['khoa']); return 'Đã khóa máy'; }
    else { if (!THU) try { await chay(TAY, ['quyen']); } catch { chay(TAY, ['xin']).catch(() => {}); throw loi('Máy Mac đang hỏi quyền ghi màn hình, bạn cho phép rồi bấm lại'); } return chupVung(); }
  } catch (e) { throw e.s ? e : loi(o.kieu === 'thumuc' && e.killed ? 'Máy Mac đang hỏi quyền vào thư mục, bạn cho phép rồi bấm lại' : `Máy Mac chưa mở được ${o.ten}`); }
  return 'Đã mở ' + o.ten;
}
// ---- Số của máy, chỉ đo khi iPhone đang xem ----
let truoc = null, cu = null, dangDo = null;
const cpu = () => os.cpus().reduce((s, c) => { const t = c.times; s[0] += t.idle; s[1] += t.idle + t.user + t.sys + t.nice + t.irq; return s; }, [0, 0]);
const doMay = () => dangDo ||= (async () => {
  if (cu && Date.now() - cu.luc < 1500) return cu.d;
  if (!truoc || Date.now() - truoc.t > 20000) { truoc = { t: Date.now(), c: cpu(), s: JSON.parse(await chay(TAY, ['so'])) }; await new Promise((r) => setTimeout(r, 700)); }
  const s = JSON.parse(await chay(TAY, ['so'])), c = cpu(), t = Date.now(), giay = (t - truoc.t) / 1000, k = fs.statfsSync('/System/Volumes/Data');
  const d = { cpu: Math.round(100 * (1 - (c[0] - truoc.c[0]) / Math.max(1, c[1] - truoc.c[1]))), nho: Math.min(100, Math.round(100 * s.dung / s.tong)), muc: s.muc, ung: s.ung, trong: k.bavail * k.bsize, dia: k.blocks * k.bsize, xuong: Math.max(0, (s.vao - truoc.s.vao) * 8 / giay), len: Math.max(0, (s.ra - truoc.s.ra) * 8 / giay) };
  truoc = { t, c, s }; cu = { luc: t, d }; return d;
})().finally(() => { dangDo = null; });
// ---- Nhạc: chỉ Spotify ----
async function nhac() {
  const v = await osa('output volume of (get volume settings)'), am = /^\d+$/.test(v) ? +v : null;
  if (await osa('application "Spotify" is running') !== 'true') return { am, mo: false };
  try { const [tt, ten, ca, sp, anh] = (await osa('with timeout of 5 seconds', 'tell application "Spotify" to return (player state as string) & linefeed & (name of current track) & linefeed & (artist of current track) & linefeed & (sound volume) & linefeed & (artwork url of current track)', 'end timeout')).split('\n'); return { am: am ?? +sp, loa: am === null ? 'Spotify' : 'may', mo: true, phat: tt === 'playing', ten, ca, anh: /^https:\/\/i\.scdn\.co\/image\/\w+$/.test(anh) ? anh : null }; }
  catch (e) { return { am, mo: true, quyen: /-1743/.test(e.message) }; }
}
const LENH = { phat: 'playpause', sau: 'next track', truoc: 'previous track' };
// ---- Số AI: lịch đọc số trên máy này ghi vào ai.json. ----
const TEPAI = path.join(KHO, 'ai.json'), AIS = ['Claude', 'ChatGPT', 'Gemini'], aiMay = () => { try { return JSON.parse(fs.readFileSync(TEPAI, 'utf8')); } catch { return null; } };
function ghiAi(ds) {
  if (!Array.isArray(ds) || !ds.length || ds.length > 3) throw loi('Thiếu số AI'); const cu = aiMay() || [];
  for (const { name, left, reset } of ds) { const t = reset ? Date.parse(reset) : null; if (!AIS.includes(name) || !Number.isInteger(left) || left < 0 || left > 100 || (reset && Number.isNaN(t))) throw loi('Số AI không hợp lệ'); const i = cu.findIndex((x) => x.name === name), m = { name, left, reset: t ? new Date(t).toISOString() : null, at: new Date().toISOString() }; i < 0 ? cu.push(m) : (cu[i] = m); }
  fs.writeFileSync(TEPAI + '.moi', JSON.stringify(cu), { mode: 0o600 }); fs.renameSync(TEPAI + '.moi', TEPAI);
}
const soAi = () => { const a = aiMay(); return a ? { noi: true, ai: a } : { noi: false }; };
// ---- Cửa vào ----
const TINH = { '/': ['index.html', 'text/html'], '/phim.js': ['phim.js', 'text/javascript'], '/phim.css': ['phim.css', 'text/css'], '/nite-lockup.png': ['nite-lockup.png', 'image/png'], '/sao.png': ['sao.png', 'image/png'], '/icon.png': ['icon.png', 'image/png'], '/qrcode.js': ['qrcode.js', 'text/javascript'], '/ghep.js': ['ghep.js', 'text/javascript'] };
const TEN = (() => { try { return execFileSync('/usr/sbin/scutil', ['--get', 'LocalHostName']).toString().trim(); } catch { return os.hostname().split('.')[0]; } })(), ips = () => Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address);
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
    else { const toi = h.s.localAddress.replace(/^::ffff:/, ''); if (dash) await h.tat(); await h.mo(`http://${toi}:${CONG}/man#k=${ch.hub.khoa}`); for (let i = 0; i < 20 && Date.now() - hub.goi > 15e3; i++) await new Promise((x) => setTimeout(x, 1000)); if (Date.now() - hub.goi > 15e3) throw new Error('Google Home mở rồi nhưng trang chưa lên'); hub.tt = 'Đang hiện'; }
    hub.hong = 0;
  } catch (e) { hub.hong++; hub.tt = e.message; } finally { h?.dong(); hub.ban = false; }
}
// Máy Mac vừa thức dậy hoặc vừa đổi Wi-Fi (đem về công ty): tìm lại Google Home ngay, không chờ hết giờ nghỉ
let mangCu = '', nhipCu = Date.now(); const mang = () => Object.values(os.networkInterfaces()).flat().filter((x) => x.family === 'IPv4' && !x.internal).map((x) => x.address).sort().join();
if (!THU) { mangCu = mang(); setInterval(giuHub, 60e3).unref(); setTimeout(giuHub, 3000);
  setInterval(() => { const m = mang(), t = Date.now(), day = t - nhipCu > 30e3; nhipCu = t; if (m === mangCu && !day) return; mangCu = m; hub.ip = null; hub.hong = 0; if (m) for (const x of [4e3, 20e3]) setTimeout(giuHub, x); }, 5000).unref(); }
const so = new Map(), sai = new Map();
function kiem(q, than, duong) {
  const ip = q.socket.remoteAddress, t = Date.now(), s = (sai.get(ip) || []).filter((x) => t - x < 600e3);
  const g = q.headers['x-t'], n = q.headers['x-n'] || '', k = Buffer.from(q.headers['x-k'] || '', 'hex'), khop = (m) => k.length === 32 && crypto.timingSafeEqual(k, crypto.createHmac('sha256', m).update([q.method, duong, g, n, than].join('\n')).digest()), laHub = !!ch.hub && ip.replace(/^::ffff:/, '') === hub.ipDung && khop(ch.hub.khoa);
  if (laHub) hub.goi = Date.now(); if (!(laHub || khop(ch.khoa)) || !/^[\w-]{16,64}$/.test(n)) { s.push(t); if (sai.size > 500) sai.clear(); sai.set(ip, s); if (s.length > 40) throw loi('Thử sai quá nhiều, 10 phút nữa thử lại', 429); throw loi('Mã ghép không đúng, bạn quét lại mã trên máy Mac', 401); }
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
    if (q.method === 'GET' && duong === '/man') {   // bản cho Google Home: thêm thư viện Cast để màn không tự tắt
      r.setHeader('content-security-policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://i.scdn.co; connect-src 'self' ws://localhost:8008; media-src 'self' data: blob:; frame-ancestors 'none'");
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(path.join(GOC, 'web/index.html'), 'utf8').replace('<body>', '<body class="hub">').replace('</body>', '<script src="https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js" async onload="giuMan()"></script></body>'));
    }
    if (duong.startsWith('/ghep')) {   // chỉ mở được ngay trên máy Mac này
      if (!may || q.headers['sec-fetch-site'] === 'cross-site') throw loi('Trang này chỉ mở được trên máy Mac', 403);
      if (q.method === 'GET' && duong === '/ghep') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(fs.readFileSync(path.join(GOC, 'web/ghep.html'))); }
      if (q.method !== 'POST' || q.headers['content-type'] !== 'application/json' || !q.headers.origin) throw loi('Không có', 404);
      const b = JSON.parse(await doc(q) || '{}');
      if (duong === '/ghep/link') return gui({ link: `http://${TEN}.local:${CONG}/#k=${ch.khoa}`, phu: ips()[0] ? `http://${ips()[0]}:${CONG}/#k=${ch.khoa}` : null, xem: lanCuoi });
      if (duong === '/ghep/moi') { ch.khoa = crypto.randomBytes(24).toString('base64url'); luu(); return gui({ ok: 1 }); }
      if (duong === '/ghep/hub') {
        if (b.bat === true) { const m = (await tim()).find((x) => /nest hub|home hub/i.test(x.loai)); if (!m) throw loi('Chưa thấy Google Home có màn hình. Bạn cho nó vào cùng Wi-Fi với máy Mac'); ch.hub = { id: m.id, ten: m.ten, khoa: ch.hub?.khoa || crypto.randomBytes(24).toString('base64url'), bat: true }; hub.ip = hub.ipDung = m.ip; hub.hong = 0; hub.tt = 'Đang mở…'; luu(); if (!THU) giuHub(); }
        else if (b.bat === false && ch.hub) { ch.hub.bat = false; luu(); hub.tt = 'Đã tắt'; (async () => { const h = await new Hub().noi(hub.ip || (await tim()).find((x) => x.id === ch.hub.id)?.ip); await h.dang(); await h.tat(); h.dong(); })().catch(() => {}); }
        return gui({ co: !!ch.hub, bat: !!ch.hub?.bat, ten: ch.hub?.ten, tt: hub.tt, goi: hub.goi && Date.now() - hub.goi, nho: hub.nho, chup: chupTt });
      }
      if (duong === '/ghep/ai') { ghiAi(b.ai); return gui({ ok: 1 }); }
      throw loi('Không có', 404);
    }
    if (!duong.startsWith('/api/')) throw loi('Không có', 404);
    const than = q.method === 'POST' ? await doc(q) : ''; kiem(q, than, duong); lanCuoi = Date.now(); const b = than ? JSON.parse(than) : {};
    if (duong === '/api/ghi') { if (hub.nho.length > 60) hub.nho.shift(); hub.nho.push(`${new Date().toLocaleTimeString('vi')} ${String(b.m).slice(0, 200)}`); return gui({ ok: 1 }); }
    if (q.method === 'GET') { if (duong === '/api/o') return gui({ o: ch.o.filter(dungO).slice(0, 10).map(({ id, ten, icon }) => ({ id, ten, icon })) }); if (duong === '/api/may') return gui(await doMay()); if (duong === '/api/nhac') return gui(await nhac()); if (duong === '/api/ai') return gui(await soAi()); }
    else if (q.method === 'POST') {
      if (duong === '/api/bam') return gui({ bao: await lam(b.id) });
      if (duong === '/api/giamsat') { await chay('/usr/bin/open', ['-a', 'Activity Monitor']); return gui({ bao: 'Đã mở Giám sát hoạt động' }); }
      if (duong === '/api/am') { if (!Number.isInteger(b.v) || b.v < 0 || b.v > 100) throw loi('Âm lượng từ 0 đến 100');
        if (/^\d+$/.test(await osa('output volume of (get volume settings)'))) await osa(`set volume output volume ${b.v}`);
        else if (await osa('application "Spotify" is running') === 'true') await osa(`tell application "Spotify" to set sound volume to ${b.v}`); else throw loi('Loa này chỉ chỉnh được trên loa'); return gui({ am: b.v }); }
      if (duong === '/api/nhac') { if (!Object.hasOwn(LENH, b.l)) throw loi('Không có nút này'); try { await osa(`tell application "Spotify" to ${LENH[b.l]}`); } catch (e) { throw loi(/-1743/.test(e.message) ? 'Máy Mac chưa cho phép điều khiển Spotify' : 'Spotify chưa nhận lệnh'); } return gui({ ok: 1 }); }
    }
    throw loi('Không có', 404);
  } catch (e) { if (!e.s) console.error(e); if (!r.headersSent) gui({ loi: e.s ? e.message : 'Máy Mac gặp lỗi, bạn thử lại', gio: e.gio }, e.s || 500); }
});
let lanCuoi = null;
mc.on('error', (e) => { console.error(e.message); process.exit(1); }); mc.listen(CONG, () => console.log('Nite Deck chạy ở cổng', CONG));
if (THU) process.on('message', () => process.send(viec.splice(0)));
