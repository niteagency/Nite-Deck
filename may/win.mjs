// Phần chạm vào máy Windows. Cùng một bộ hàm với mac.mjs, may-chu.mjs chọn tệp theo hệ điều hành.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const HE = process.env.SystemRoot || 'C:\\Windows', EXPLORER = path.win32.join(HE, 'explorer.exe'), RUNDLL = path.win32.join(HE, 'System32', 'rundll32.exe');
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

export function tao({ THU, viec, loi }) {   // THU: chỉ ghi lại việc, không làm thật
  // Không đi qua cmd hay PowerShell. Mã thoát bị bỏ qua vì explorer.exe hay trả 1 dù đã mở được
  const chay = (f, a) => { if (THU) { viec.push([path.win32.basename(f, '.exe'), ...a]); return Promise.resolve(); } return new Promise((ok, no) => { const c = spawn(f, a, { windowsVerbatimArguments: true, stdio: 'ignore' }), h = setTimeout(ok, 5000); c.on('error', (e) => { clearTimeout(h); no(e); }); c.on('exit', () => { clearTimeout(h); ok(); }); c.unref(); }); };
  const moTep = (d) => chay(EXPLORER, [`"${d}"`]);   // luôn bọc nháy: explorer coi dấu phẩy là ngăn cách. Dấu nháy đã bị chặn từ dungApp, dungThuMuc
  const co = (d, kieu) => THU || !!fs.statSync(d, { throwIfNoEntry: false })?.[kieu]();
  const chua = (viec) => async () => { throw loi(`${viec} chưa có trên bản Windows`, 501); };
  return {
    moWeb: async (g) => { const u = new URL(g); if (!/^https?:$/.test(u.protocol) || /["\s]/.test(u.href)) throw loi('Địa chỉ web không hợp lệ'); await chay(RUNDLL, ['url.dll,FileProtocolHandler', u.href]); },
    moApp: async (g) => { if (APPID.test(g)) return moTep(g); const d = DUONG.test(g) ? path.win32.normalize(g) : timApp(g) || (THU ? g : ''); if (!d || !co(d, 'isFile')) throw loi('Không tìm thấy app này trên máy'); await moTep(d); },
    moThuMuc: async (g) => { const d = path.win32.normalize(g.replace(/^~/, () => os.homedir())); if (!co(d, 'isDirectory')) throw loi('Không tìm thấy thư mục này trên máy'); await moTep(d); },
    khoa: () => chay(RUNDLL, ['user32.dll,LockWorkStation']),
    // Bước 4 trong BAN-GIAO.md
    chup: chua('Chụp màn hình'), chupTt: () => '', soMay: chua('Số của máy'), giamSat: chua('Mở Task Manager'),
    nhac: chua('Nhạc'), lenhNhac: chua('Nhạc'), datAm: chua('Chỉnh âm lượng'),
  };
}
