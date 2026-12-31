// Nói chuyện với Google Home (Nest Hub) trong cùng Wi-Fi: tìm máy, mở một trang web trên màn, xem màn đang chạy gì.
import tls from 'node:tls'; import dgram from 'node:dgram'; import os from 'node:os'; import { EventEmitter } from 'node:events';
export const NEN = 'E8C28D3C', DASH = '84912283';   // màn chờ của Google Home; ứng dụng mở trang web (DashCast)
const R = 'urn:x-cast:com.google.cast.receiver', N = 'urn:x-cast:com.google.cast.tp.', D = 'urn:x-cast:com.madmod.dashcast';
// Đọc gói trả lời mDNS, trả về { id, ten, loai } hoặc null nếu không phải thiết bị Cast
export const docGoi = (b) => { const t = {}; let i = 0; while ((i = b.indexOf('=', i + 1)) > 0) { let k = i; while (k > 0 && b[k - 1] > 96 && b[k - 1] < 123 && i - k < 3) k--; const n = b[k - 1], ten = b.toString('latin1', k, i); if (['id', 'fn', 'md'].includes(ten) && k - 1 + n < b.length) t[ten] ??= b.toString('utf8', i + 1, k + n); } return t.id && t.md ? { id: t.id, ten: t.fn || t.md, loai: t.md } : null; };
const cacCard = () => Object.values(os.networkInterfaces()).flat().filter((x) => x.family === 'IPv4' && !x.internal).map((x) => x.address);
// Hỏi mDNS, trả về [{ id, ten, loai, ip }]. Hỏi qua từng card: máy có WSL, VPN hay cắm cả dây lẫn Wi-Fi thì card mặc định có thể không phải card nhìn thấy Google Home
export const tim = (ms = 3000, { card = cacCard(), cong = 5353 } = {}) => new Promise((ok) => {
  const q = Buffer.concat([Buffer.from([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]), Buffer.from('\x0b_googlecast\x04_tcp\x05local\0\0\x0c\x80\x01', 'latin1')]), thay = new Map(), mo = new Set();
  for (const c of [null, ...card]) {   // null: card mặc định của hệ điều hành
    const s = dgram.createSocket('udp4'), dong = () => { if (mo.delete(s)) try { s.close(); } catch {} }, hoi = () => { if (mo.has(s)) s.send(q, cong, '224.0.0.251', () => {}); }; mo.add(s);
    s.on('error', dong); s.on('message', (b, r) => { const m = docGoi(b); if (m) thay.set(m.id, { ...m, ip: r.address }); });
    s.bind(0, () => { try { if (c) s.setMulticastInterface(c); } catch { return dong(); } hoi(); setTimeout(hoi, ms / 3); });
    setTimeout(dong, ms);
  }
  setTimeout(() => ok([...thay.values()]), ms);
});
const vi = (n) => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return Buffer.from(o); }, chu = (f, s) => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([f << 3 | 2]), vi(b.length), b]); };
export class Hub extends EventEmitter {
  so = 1; dem = Buffer.alloc(0); cho = new Map(); app = null;
  noi(ip) { return new Promise((ok, no) => { const s = this.s = tls.connect({ host: ip, port: 8009, rejectUnauthorized: false, timeout: 15000 }); // thiết bị tự ký chứng chỉ, Google làm vậy cho mạng trong nhà
    s.on('secureConnect', () => { this.gui('receiver-0', N + 'connection', { type: 'CONNECT' }); this.nhip = setInterval(() => this.gui('receiver-0', N + 'heartbeat', { type: 'PING' }), 5000); ok(this); });
    s.on('data', (b) => { this.dem = Buffer.concat([this.dem, b]); while (this.dem.length > 4) { const l = this.dem.readUInt32BE(0); if (l > 1e6) return this.dong(); if (this.dem.length < l + 4) break; this.nhan(this.dem.subarray(4, l + 4)); this.dem = this.dem.subarray(l + 4); } });
    s.on('timeout', () => this.dong()); s.on('error', (e) => { no(e); this.dong(); }); s.on('close', () => this.dong()); }); }
  dong() { if (this.het) return; this.het = true; clearInterval(this.nhip); this.s?.destroy(); for (const [, f] of this.cho) f(null); this.cho.clear(); this.emit('het'); }
  gui(den, ns, o) { if (this.het) return; const m = Buffer.concat([Buffer.from([8, 0]), chu(2, 'nite'), chu(3, den), chu(4, ns), Buffer.from([40, 0]), chu(6, JSON.stringify(o))]), l = Buffer.alloc(4); l.writeUInt32BE(m.length); this.s.write(Buffer.concat([l, m])); }
  nhan(b) { const f = {}; let i = 0; const so = () => { let n = 0, k = 0, c; do { c = b[i++]; n |= (c & 127) << k; k += 7; } while (c > 127 && k < 35); return n >>> 0; }; while (i < b.length) { const t = so(); if ((t & 7) === 0) f[t >> 3] = so(); else if ((t & 7) === 2) { const l = so(); f[t >> 3] = b.toString('utf8', i, i + l); i += l; } else return; }
    let d; try { d = JSON.parse(f[6]); } catch { return; } if (d.type === 'PING') this.gui(f[2], N + 'heartbeat', { type: 'PONG' }); if (d.type === 'RECEIVER_STATUS') { this.app = d.status?.applications?.[0] || null; this.emit('app', this.app); } if (d.requestId && this.cho.has(d.requestId)) { this.cho.get(d.requestId)(d); this.cho.delete(d.requestId); } }
  hoi(o, ms = 20000) { const id = this.so++; return new Promise((ok) => { const h = setTimeout(() => { this.cho.delete(id); ok(null); }, ms); this.cho.set(id, (d) => { clearTimeout(h); ok(d); }); this.gui('receiver-0', R, { ...o, requestId: id }); }); }
  async dang() { await this.hoi({ type: 'GET_STATUS' }, 8000); return this.app; }
  async mo(url) { await this.hoi({ type: 'LAUNCH', appId: DASH }); for (let i = 0; i < 30 && !(this.app?.appId === DASH && this.app.namespaces?.some((n) => n.name === D)); i++) { await new Promise((r) => setTimeout(r, 500)); if (i % 4 === 3) await this.dang(); }
    if (this.app?.appId !== DASH) throw new Error('Google Home không mở được'); const t = this.app.transportId; this.gui(t, N + 'connection', { type: 'CONNECT' }); await new Promise((r) => setTimeout(r, 1500)); this.gui(t, D, { url, force: true, reload: false, reload_time: 0 }); }
  async tat() { if (this.app?.appId === DASH) await this.hoi({ type: 'STOP', sessionId: this.app.sessionId }, 5000); }
}
