# Nite Deck

**Biến Google Home có màn hình thành bảng phím điều khiển máy Mac.** Chạm một ô trên Google Nest Hub, máy Mac mở app, mở web, chụp màn hình, chỉnh nhạc. Không có Google Home thì dùng iPhone, đời nào cũng được.

*Turn a Google Nest Hub into a touch control board for your Mac over local Wi-Fi. Any iPhone works too. The interface is in Vietnamese.*

![Nite Deck chạy trên Google Nest Hub](anh/google-home.jpg)

## Khác gì các app cùng loại
Bảng phím trên điện thoại hoặc iPad thì nhiều app đã có sẵn. Nite Deck chạy được **ngay trên Google Home có màn hình**, chiếc màn vốn chỉ để xem giờ và nghe nhạc trên bàn:

- Bật một lần, sau đó bảng phím tự hiện lên Google Home từ 7:30 tới 22:00, lỡ bị tắt thì tự mở lại.
- Chạm trực tiếp trên màn Google Home, không cần cầm điện thoại.
- Không cần đăng ký tài khoản, lệnh bấm đi thẳng trong Wi-Fi nhà bạn.

**Dùng miễn phí, sửa thoải mái, không được bán lại.** Màu nền, logo và các ô đều thay được, bạn không cần giữ logo hay màu của Nite.

![Trang Phím tắt](anh/phim-tat.png)

## Có gì
- **Phím tắt:** 10 ô mở web, app, thư mục, chụp vùng màn hình, khóa máy. Tự đổi được.
- **Thiết bị:** CPU, bộ nhớ, ổ cứng, tốc độ mạng.
- **Nhạc:** phát, dừng, chuyển bài Spotify và chỉnh âm lượng.
- **AI:** đồng hồ và phần trăm còn lại của Claude, ChatGPT, Gemini (số do bạn tự gửi vào, xem bên dưới).

## Cần có
- Máy Mac chạy macOS 14 trở lên
- [Node.js](https://nodejs.org) 20 trở lên
- Bộ biên dịch của Apple: `xcode-select --install`
- Một trong hai, cùng Wi-Fi với máy Mac:
  - **Google Nest Hub** (Google Home loại có màn hình, loại chỉ có loa thì không dùng được)
  - hoặc **iPhone nào cũng được**, kể cả máy cũ để không, từ iPhone 6s trở lên (iOS 14.5 trở lên)

Đã chạy thử trên máy Mac chip Apple, macOS 26, Node.js 26. Máy Intel, các bản cũ hơn và từng đời iPhone thì chưa thử hết.

## Cài
Bấm **Code → Download ZIP** rồi giải nén, hoặc dùng `git clone`. Mở Terminal trong thư mục đó và chạy:

```bash
./cai-dat.sh
```

App được dựng ngay trên máy bạn và đặt ở `~/Applications/Nite Deck.app`. Mở app, bấm biểu tượng ô vuông trên thanh menu, chọn **Ghép iPhone…** để mở trang ghép, rồi:

- **Google Home:** trong trang ghép, bấm **Bật trên Google Home**. Bảng phím hiện lên màn sau vài giây.
- **iPhone:** quét mã trong trang ghép bằng Camera, mở bằng Safari, chọn **Chia sẻ → Thêm vào MH chính**.

Dùng cả hai cùng lúc cũng được.

macOS sẽ hỏi quyền khi cần: mạng nội bộ (để Google Home và iPhone kết nối), ghi màn hình (ô Chụp màn hình), điều khiển Spotify (trang Nhạc), vào thư mục.

## Đổi các ô
Sửa mục `o` trong `~/Library/Application Support/Nite Deck/cau-hinh.json`, rồi tắt và mở lại app. Tối đa 10 ô.

| `kieu` | `gia` |
|---|---|
| `web` | địa chỉ bắt đầu bằng `http://` hoặc `https://` |
| `app` | tên app, ví dụ `Notes` |
| `thumuc` | đường dẫn, ví dụ `~/Downloads` |
| `chup` | để trống, chụp vùng màn hình |
| `khoa` | để trống, khóa máy |

`icon` chọn một trong: `play` `chat` `dots` `star` `pen` `mail` `cloud` `folder` `cam` `lock` `link`. Mỗi ô có một `id` riêng, chỉ gồm chữ không dấu, số và gạch ngang.

## Thay màu nền và logo
Không cần đụng mã. Bấm biểu tượng trên thanh menu, chọn **Đổi màu và logo…**, một thư mục sẽ mở ra:

![Giao diện gốc và một bản đã thay màu, logo](anh/doi-giao-dien.png)

| Muốn đổi | Làm |
|---|---|
| Màu nền, màu nhấn, màu chữ | sửa `mau.css`, mỗi dòng có ghi chú sẵn |
| Logo góc trên trái | thả tệp `logo.png` của bạn vào |
| Hình trang Nhạc | thả `nhac.png` |
| Biểu tượng trên iPhone | thả `icon.png` hình vuông, rồi thêm lại vào MH chính |
| Ảnh nền | thả `nen.jpg`, trong `mau.css` ghi `--anh-nen: url(/gd/nen.jpg);` |

Lưu xong, bảng phím tự đổi sau vài giây. Muốn về bản gốc thì xóa hình bạn đã thả vào; với màu thì xóa `mau.css` rồi tắt và mở lại app. Cài bản mới không làm mất những gì bạn đã đổi.

## Thêm về Google Home
Khi màn đang chiếu thứ khác (YouTube, nhạc, camera) thì Nite Deck để yên, không chen ngang. Phần này dùng ứng dụng DashCast của bên thứ ba. Mới thử trên một chiếc Nest Hub, nếu máy bạn gặp lỗi thì mở mục **Issues** báo giúp.

## Số AI
App không tự đăng nhập hay lấy số của bạn. Muốn hiện số thì tự gửi vào từ chính máy Mac:

```bash
curl -X POST http://localhost:7788/ghep/ai -H 'content-type: application/json' -H 'origin: http://localhost:7788' -d '{"ai":[{"name":"Claude","left":62}]}'
```

## An toàn
- Chỉ nhận kết nối trong mạng nội bộ và chỉ làm các ô có trong cấu hình, không nhận lệnh tự do.
- Mỗi lần bấm đều được ký bằng mã ghép, gửi lại lệnh cũ sẽ bị chặn.
- **Ai có mã QR và ở cùng Wi-Fi thì bấm được máy bạn.** Lỡ để lộ thì bấm **Đổi mã** trong trang ghép.
- Kết nối là HTTP trong Wi-Fi nhà, không mã hóa nội dung. Đừng dùng ở Wi-Fi công cộng và đừng mở cổng 7788 ra Internet.
- Đừng chép `cau-hinh.json` cho ai, trong đó có mã ghép.

## Gỡ
Tắt app từ thanh menu, xóa `~/Applications/Nite Deck.app` và thư mục `~/Library/Application Support/Nite Deck`.

## Cho người sửa mã
- `may-chu.mjs` máy chủ, `hub.mjs` nói chuyện với Nest Hub, `web/` giao diện, `mac/` app menu và phần đọc số của máy. Không dùng thư viện npm.
- Thử (chế độ giả, không mở gì trên máy): `swiftc -O mac/tay.swift -o tay && node thu.mjs`
- Giao diện phải thử bằng cả Safari lẫn Chrome vì iPhone và Nest Hub dùng hai trình duyệt khác nhau.

## Giấy phép
Theo [MIT kèm Commons Clause](LICENSE). Nói ngắn gọn:

- **Được:** dùng miễn phí cho cá nhân lẫn công việc, sửa mã, đổi màu, thay logo, chia sẻ lại miễn phí (nhớ giữ tệp `LICENSE`).
- **Không được:** bán lại, hoặc thu tiền cho sản phẩm hay dịch vụ mà giá trị chủ yếu đến từ phần mềm này.

Tên và logo Nite Team thuộc về Nite. Chia sẻ bản bạn đã sửa cho người khác thì thay bằng tên và logo của bạn: `web/nite-lockup.png`, `web/sao.png`, `web/icon.png`, `mac/icon.icns`.

`web/qrcode.js` của Kazuhiko Arase, giấy phép MIT riêng.

Nite Deck là dự án độc lập, không thuộc và không liên quan tới Stream Deck của Elgato/Corsair.

Spotify, Claude, ChatGPT, Gemini, Canva, Google và Apple là thương hiệu của chủ sở hữu tương ứng, không liên quan tới dự án này.
