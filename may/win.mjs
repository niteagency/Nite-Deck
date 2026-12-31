// Phần chạm vào máy Windows. Cùng một bộ hàm với mac.mjs, may-chu.mjs chọn tệp theo hệ điều hành.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process';
const HE = process.env.SystemRoot || 'C:\\Windows', EXPLORER = path.win32.join(HE, 'explorer.exe'), RUNDLL = path.win32.join(HE, 'System32', 'rundll32.exe'), PS = path.win32.join(HE, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
export const KHO = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Nite Deck'), O_DIA = (process.env.SystemDrive || 'C:') + '\\', GOI = 'Máy tính';
export const tenMay = () => os.hostname().split('.')[0];

// Đường dẫn: có ổ đĩa đứng trước, không có ký tự lạ. Không nhận \\máy-khác\... để khỏi gửi đăng nhập ra ngoài
const DUONG = /^[A-Za-z]:[\\/][^"<>|?*%:\x00-\x1f]*$/;
export const dungThuMuc = (g) => typeof g === 'string' && (/^~([\\/][^"<>|?*%:\x00-\x1f]*)?$/.test(g) || DUONG.test(g));
// App nhận 3 cách ghi: đường dẫn .exe hoặc .lnk; shell:AppsFolder\<AppID>; tên đúng như trong menu Start
const APPID = /^shell:AppsFolder\\[\p{L}\d .+_!{}()\\-]+$/iu, TENAPP = /^[\p{L}\d][\p{L}\d .+()-]*$/u;
export const dungApp = (g) => typeof g === 'string' && (DUONG.test(g) ? /\.(exe|lnk)$/i.test(g) : APPID.test(g) || TENAPP.test(g));

const START = [process.env.ProgramData || 'C:\\ProgramData', process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')].map((g) => path.join(g, 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
export function timApp(ten, noi = START) {   // tìm lối tắt trong menu Start, không phân biệt hoa thường
  const can = ten.normalize('NFC').toLowerCase() + '.lnk';
  for (const g of noi) { let ds = []; try { ds = fs.readdirSync(g, { recursive: true }); } catch {} const f = ds.find((x) => path.basename(x).normalize('NFC').toLowerCase() === can); if (f) return path.join(g, f); }
  return null;
}

// Chương trình phụ (số máy, nhạc): giữ một tiến trình PowerShell chạy sẵn vì mở mới mỗi lần thì chậm. Một phút không ai xem thì tự tắt
function phu(tep) {
  let c = null, cho = [], nghi;
  const bat = () => { const m = c = spawn(PS, ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', tep], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }); let d = '';
    const hong = () => { if (c !== m) return; c = null; for (const x of cho.splice(0)) x.no(new Error('Chương trình đọc số đã dừng')); };
    m.stdin.on('error', () => {}); m.on('error', hong); m.on('exit', hong); m.stdout.setEncoding('utf8'); m.stdout.on('data', (x) => { d += x; let i; while ((i = d.indexOf('\n')) >= 0) { const l = d.slice(0, i); d = d.slice(i + 1); const k = cho.shift(); if (k) try { k.ok(JSON.parse(l)); } catch (e) { k.no(e); } } }); };
  return (dong = '') => new Promise((ok, no) => {
    if (!c) bat(); const m = c, h = setTimeout(() => m.kill(), 12000); cho.push({ ok: (x) => { clearTimeout(h); ok(x); }, no: (e) => { clearTimeout(h); no(e); } }); m.stdin.write(dong + '\n');
    clearTimeout(nghi); nghi = setTimeout(() => { if (c === m) { c = null; m.stdin.end(); } }, 60e3); nghi.unref();
  });
}

export function tao({ GOC, THU, viec, loi }) {   // THU: chỉ ghi lại việc, không làm thật
  // Không đi qua cmd hay PowerShell. Mã thoát bị bỏ qua vì explorer.exe hay trả 1 dù đã mở được
  const chay = (f, a, cwd) => { if (THU) { viec.push([path.win32.basename(f, '.exe'), ...a, ...(cwd ? [cwd] : [])]); return Promise.resolve(); } return new Promise((ok, no) => { const c = spawn(f, a, { cwd, windowsVerbatimArguments: true, stdio: 'ignore' }), h = setTimeout(ok, 5000); c.on('error', (e) => { clearTimeout(h); no(e); }); c.on('exit', () => { clearTimeout(h); ok(); }); c.unref(); }); };
  // rundll32 đưa cửa sổ lên trước, còn explorer.exe hay để nó nằm khuất phía sau. Nhưng rundll32 không đọc được chữ có dấu, gặp thì dùng explorer
  const mo = (d) => chay(RUNDLL, ['url.dll,FileProtocolHandler', d]);
  const moTep = (d) => /^[\x20-\x7e]+$/.test(d) ? mo(d) : chay(EXPLORER, [`"${d}"`]);   // luôn bọc nháy: explorer coi dấu phẩy là ngăn cách. Dấu nháy đã bị chặn từ dungApp, dungThuMuc
  const co = (d, kieu) => THU || !!fs.statSync(d, { throwIfNoEntry: false })?.[kieu]();
  const so = phu(path.join(GOC, 'may', 'win-so.ps1')), hoiNhac = phu(path.join(GOC, 'may', 'win-nhac.ps1'));
  const hoi = async (l) => { const r = await hoiNhac(l); if (r.loi) throw new Error(r.loi); return r; };
  // Ảnh bìa: Windows đưa ra dữ liệu ảnh chứ không phải link. Giữ ảnh bài đang phát, web lấy ở /anh/<mã>
  let anh = null; const datAnh = (b64) => { const d = Buffer.from(b64, 'base64'), kieu = d.length > 12 ? (d[0] === 0xff && d[1] === 0xd8 ? 'image/jpeg' : d.toString('latin1', 1, 4) === 'PNG' ? 'image/png' : d.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null) : null; anh = kieu && { ma: crypto.createHash('sha256').update(d).digest('hex').slice(0, 32), kieu, d }; };
  if (THU) datAnh('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
  // Chụp: mở công cụ kéo vùng của Windows, ảnh vào bộ nhớ tạm và được lưu thêm ra Desktop như bản Mac. Bấm ô lần nữa khi đang chọn thì hủy
  let dangChup = null, tt = '';
  async function chup() {
    if (dangChup) { tt = 'hủy bằng nút'; await chay(path.win32.join(HE, 'System32', 'taskkill.exe'), ['/F', '/IM', 'ScreenClippingHost.exe']); return 'Đã hủy chụp'; }
    const d = new Date(), h = (n) => String(n).padStart(2, '0'), ten = `Ảnh chụp Màn hình ${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())} lúc ${h(d.getHours())}.${h(d.getMinutes())}.${h(d.getSeconds())}.png`;
    if (THU) { viec.push(['chup', ten]); return 'Kéo chuột chọn vùng cần chụp'; }
    const c = dangChup = spawn(PS, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Sta', '-ExecutionPolicy', 'Bypass', '-File', path.join(GOC, 'may', 'win-chup.ps1'), ten], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); let r = '', err = ''; tt = 'đang chọn vùng';
    c.stdout.on('data', (x) => { r += x; }); c.stderr.on('data', (x) => { err += x; });
    const xong = new Promise((ok) => { c.on('error', (e) => { err += e.message; ok(); }); c.on('close', ok); }).then(() => { dangChup = null; r = r.trim(); if (r === 'luu') tt = 'đã lưu ở Desktop'; else if (r !== 'huy') tt = 'lỗi ' + err.trim().slice(0, 80); else if (tt === 'đang chọn vùng') tt = 'không có ảnh'; });
    await Promise.race([xong, new Promise((x) => setTimeout(x, 700))]); if (tt.startsWith('lỗi')) throw loi('Chưa mở được công cụ chụp');
    return 'Kéo chuột chọn vùng cần chụp';
  }
  return {
    moWeb: async (g) => { const u = new URL(g); if (!/^https?:$/.test(u.protocol) || /["\s]/.test(u.href)) throw loi('Địa chỉ web không hợp lệ'); await mo(u.href); },
    moApp: async (g) => { if (APPID.test(g)) return moTep(g); const d = DUONG.test(g) ? path.win32.normalize(g) : timApp(g) || (THU ? g : ''); if (!d || !co(d, 'isFile')) throw loi('Không tìm thấy app này trên máy'); await moTep(d); },
    moThuMuc: async (g) => { const d = path.win32.normalize(g.replace(/^~/, () => os.homedir())); if (!co(d, 'isDirectory')) throw loi('Không tìm thấy thư mục này trên máy'); await chay(RUNDLL, ['url.dll,FileProtocolHandler', '.'], d); },   // đứng sẵn trong thư mục rồi mở ".": tên có dấu vẫn được, đang mở rồi thì dùng lại cửa sổ đó
    khoa: () => chay(RUNDLL, ['user32.dll,LockWorkStation']),
    soMay: async () => { const s = await so(), tong = os.totalmem(), dung = tong - os.freemem(); return { dung, tong, muc: dung / tong > .9 ? 2 : 1, ung: s.ung, vao: s.vao, ra: s.ra }; },
    giamSat: async () => { await moTep(path.win32.join(HE, 'System32', 'Taskmgr.exe')); return 'Đã mở Task Manager'; },
    chup, chupTt: () => tt,
    // Nhạc: app nào đang phát thì điều khiển app đó, ưu tiên Spotify
    async nhac() {
      const r = THU ? { am: 44, loa: 'may', mo: true, phat: true, ten: 'Tên bài hát mẫu dài để thử cắt chữ', ca: 'Ca sĩ mẫu' } : await hoi('nhac');
      if (r.anh !== undefined) datAnh(r.anh); return { ...r, anh: r.mo && anh ? '/anh/' + anh.ma : null };
    },
    anhNhac: (ma) => (anh?.ma === ma ? anh : null),
    async lenhNhac(l) {
      if (THU) return void viec.push(['nhac', l]); const r = await hoi(l);
      if (!r.mo) { if (l !== 'phat') throw loi('Chưa có nhạc nào đang mở'); return mo('spotify:'); }
      if (!r.duoc) throw loi('Trình phát nhạc chưa nhận lệnh');
    },
    async datAm(v) { if (THU) return void viec.push(['am', v]); if (!(await hoi('am ' + v)).duoc) throw loi('Không thấy loa nào trên máy'); },
  };
}
