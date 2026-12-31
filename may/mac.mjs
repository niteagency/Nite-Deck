// Phần chạm vào máy Mac. Cùng một bộ hàm với win.mjs, may-chu.mjs chọn tệp theo hệ điều hành.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFile, execFileSync, spawn } from 'node:child_process';
export const KHO = path.join(os.homedir(), 'Library/Application Support/Nite Deck'), O_DIA = '/System/Volumes/Data', GOI = 'Máy Mac';
export const tenMay = () => { try { return execFileSync('/usr/sbin/scutil', ['--get', 'LocalHostName']).toString().trim(); } catch { return os.hostname().split('.')[0]; } };
export const dungApp = (g) => /^[\p{L}\d .+-]+$/u.test(g) && !g.startsWith('-'), dungThuMuc = (g) => /^(~|\/)/.test(g);
const LENH = { phat: 'playpause', sau: 'next track', truoc: 'previous track' };

export function tao({ GOC, KHO, THU, viec, loi }) {   // THU: chỉ ghi lại việc, không làm thật
  const TAY = path.join(GOC, 'tay');
  const chay = (f, a, ms = 8000) => new Promise((ok, no) => { if (THU && f !== TAY) { viec.push([path.basename(f), ...a]); const x = a.join(' '); return ok(x.includes('volume settings') ? '44' : x.includes('is running') ? 'true' : x.includes('player state') ? 'playing\nTên bài hát mẫu dài để thử cắt chữ\nCa sĩ mẫu\n60\nhttps://i.scdn.co/image/ab67616d0000b273000000000000000000000000' : ''); } execFile(f, a, { timeout: ms }, (e, r) => e ? no(e) : ok(String(r).trim())); });
  const osa = (...d) => chay('/usr/bin/osascript', d.flatMap((x) => ['-e', x]), 60000);
  // Chụp như Shift+Cmd+4: hiện dấu cộng để kéo chọn vùng (Space để chọn cửa sổ, Esc để hủy). Bấm ô lần nữa khi đang chọn thì hủy
  let dangChup = null, tt = '';
  async function chupVung() {
    if (dangChup) { dangChup.kill('SIGINT'); dangChup = null; tt = 'hủy bằng nút'; return 'Đã hủy chụp'; }
    const d = new Date(), h = (n) => String(n).padStart(2, '0'), ten = `Ảnh chụp Màn hình ${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())} lúc ${h(d.getHours())}.${h(d.getMinutes())}.${h(d.getSeconds())}.png`, tam = path.join(KHO, `chup-${+d}.png`), lenh = ['-i', '-Jselection', tam];
    if (THU) { chay('/usr/sbin/screencapture', lenh.slice(0, 2)); return 'Kéo chuột chọn vùng cần chụp'; }
    const c = dangChup = spawn('/usr/sbin/screencapture', lenh, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '', het = false; c.stderr.on('data', (x) => { err += x; }); tt = 'đang chọn vùng';
    const xong = new Promise((ok) => { c.on('error', (e) => { err += e.message; ok(); }); c.on('close', ok); }).then(async () => { het = true; if (dangChup === c) dangChup = null; if (!fs.existsSync(tam)) { if (tt === 'đang chọn vùng') tt = 'không có ảnh ' + err.trim(); return; } await catAnh(tam, ten); });
    await Promise.race([xong, new Promise((x) => setTimeout(x, 500))]); if (het && err) throw loi('Lệnh chụp bị lỗi: ' + err.trim().slice(0, 80));
    return 'Kéo chuột chọn vùng cần chụp';
  }
  async function catAnh(tam, ten) {   // ra Desktop như phím tắt; máy không cho vào Desktop thì để trong Hình ảnh
    for (const [noi, thu] of [['Desktop', 'Desktop'], ['Hình ảnh', 'Pictures']]) try { await Promise.race([fs.promises.copyFile(tam, path.join(os.homedir(), thu, ten)), new Promise((_, no) => setTimeout(() => no(new Error('chờ quyền quá lâu')), 25000))]); fs.unlinkSync(tam); tt = 'đã lưu ở ' + noi; return; } catch (e) { tt = `${noi}: ${e.code || e.message}`; }
  }
  return {
    moWeb: (g) => chay('/usr/bin/open', [g]),
    moApp: (g) => chay('/usr/bin/open', ['-a', g]),
    moThuMuc: async (g) => { try { await chay('/usr/bin/open', ['--', g.replace(/^~/, os.homedir())]); } catch (e) { throw e.killed ? loi('Máy Mac đang hỏi quyền vào thư mục, bạn cho phép rồi bấm lại') : e; } },
    khoa: async () => { if (THU) viec.push(['khoa']); else await chay(TAY, ['khoa']); },
    chup: async () => { if (!THU) try { await chay(TAY, ['quyen']); } catch { chay(TAY, ['xin']).catch(() => {}); throw loi('Máy Mac đang hỏi quyền ghi màn hình, bạn cho phép rồi bấm lại'); } return chupVung(); },
    chupTt: () => tt,
    soMay: async () => JSON.parse(await chay(TAY, ['so'])),
    giamSat: async () => { await chay('/usr/bin/open', ['-a', 'Activity Monitor']); return 'Đã mở Giám sát hoạt động'; },
    // Nhạc: chỉ Spotify
    async nhac() {
      const v = await osa('output volume of (get volume settings)'), am = /^\d+$/.test(v) ? +v : null;
      if (await osa('application "Spotify" is running') !== 'true') return { am, mo: false };
      try { const [tt, ten, ca, sp, anh] = (await osa('with timeout of 5 seconds', 'tell application "Spotify" to return (player state as string) & linefeed & (name of current track) & linefeed & (artist of current track) & linefeed & (sound volume) & linefeed & (artwork url of current track)', 'end timeout')).split('\n'); return { am: am ?? +sp, loa: am === null ? 'Spotify' : 'may', mo: true, phat: tt === 'playing', ten, ca, anh: /^https:\/\/i\.scdn\.co\/image\/\w+$/.test(anh) ? anh : null }; }
      catch (e) { return { am, mo: true, quyen: /-1743/.test(e.message) }; }
    },
    anhNhac: () => null,   // ảnh bìa trên Mac là link của Spotify, web tự lấy
    async lenhNhac(l) { try { await osa(`tell application "Spotify" to ${LENH[l]}`); } catch (e) { throw loi(/-1743/.test(e.message) ? 'Máy Mac chưa cho phép điều khiển Spotify' : 'Spotify chưa nhận lệnh'); } },
    async datAm(v) {
      if (/^\d+$/.test(await osa('output volume of (get volume settings)'))) await osa(`set volume output volume ${v}`);
      else if (await osa('application "Spotify" is running') === 'true') await osa(`tell application "Spotify" to set sound volume to ${v}`); else throw loi('Loa này chỉ chỉnh được trên loa');
    },
  };
}
