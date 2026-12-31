// Chọn địa chỉ mạng để điện thoại vào được: ưu tiên card đang nối ra router, đẩy card ảo (WSL, Hyper-V, VPN, Bluetooth) xuống cuối
import dgram from 'node:dgram';
const AO = /vethernet|\bwsl|hyper-v|virtualbox|vbox|vmware|docker|vpn|\btap|\btun|utun|wireguard|tailscale|zerotier|hamachi|bluetooth|\bbridge\d/i, NHA = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
export const xepCard = (card, ra) => Object.entries(card).flatMap(([ten, ds]) => ds.filter((i) => i.family === 'IPv4' && !i.internal).map(({ address: a }) => ({ a, d: (a === ra ? 0 : 1) + (NHA.test(a) ? 0 : 2) + (AO.test(ten) ? 4 : 0) + (a.startsWith('169.254.') ? 8 : 0) }))).sort((x, y) => x.d - y.d).map((x) => x.a);
// Hỏi hệ điều hành sẽ đi ra bằng card nào. connect của UDP chỉ tra bảng đường đi, không gửi gói nào
export const duongRa = () => new Promise((ok) => { const s = dgram.createSocket('udp4'), xong = (a) => { ok(a); try { s.close(); } catch {} }; s.on('error', () => xong(null)); s.connect(53, '8.8.8.8', () => xong(s.address().address)); });
