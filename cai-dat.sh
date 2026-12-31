#!/bin/bash
# Cài Nite Deck vào ~/Applications. Chạy: ./cai-dat.sh
set -euo pipefail
cd "$(dirname "$0")"
DICH="${BP_DICH:-$HOME/Applications}"; APP="$DICH/Nite Deck.app"
loi() { echo "✗ $1" >&2; exit 1; }

[ "$(uname)" = Darwin ] || loi "Chỉ cài được trên máy Mac."
[ "$(sw_vers -productVersion | cut -d. -f1)" -ge 14 ] || loi "Cần macOS 14 trở lên."
xcode-select -p >/dev/null 2>&1 || loi "Thiếu bộ biên dịch của Apple. Chạy: xcode-select --install, xong chạy lại tệp này."
NODE="$(command -v node || true)"; [ -n "$NODE" ] || loi "Thiếu Node.js. Tải ở https://nodejs.org hoặc chạy: brew install node"
[ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -ge 20 ] || loi "Node.js cũ quá, cần bản 20 trở lên."

if [ -e "$APP" ]; then
  read -r -p "Đã có Nite Deck ở $DICH. Cài đè bản mới? Mã ghép và các ô được giữ nguyên. [c/K] " TL
  [[ "$TL" =~ ^[cCyY]$ ]] || { echo "Không đổi gì."; exit 0; }
  pgrep -qf "$APP/Contents/MacOS/NiteDeck" && loi "Nite Deck đang chạy. Bấm biểu tượng trên thanh menu, chọn Tắt Nite Deck, rồi chạy lại."
fi

TAM="$(mktemp -d)"; trap 'rm -rf "$TAM"' EXIT
C="$TAM/Nite Deck.app/Contents"; mkdir -p "$C/MacOS" "$C/Resources/may-chu"
echo "Đang dựng app, khoảng nửa phút…"
swiftc -O mac/app.swift -o "$C/MacOS/NiteDeck"
swiftc -O mac/tay.swift -o "$C/Resources/may-chu/tay"
cp -R may-chu.mjs hub.mjs mang.mjs may mau-giao-dien.css web "$C/Resources/may-chu/"
cp mac/icon.icns "$C/Resources/icon.icns"; cp mac/Info.plist "$C/Info.plist"
/usr/libexec/PlistBuddy -c "Add :DuongNode string $NODE" "$C/Info.plist"
codesign --force -s - "$C/Resources/may-chu/tay"
codesign --force -s - "$TAM/Nite Deck.app"
codesign --verify --strict "$TAM/Nite Deck.app"

mkdir -p "$DICH"; [ -e "$APP" ] && rm -rf "$APP"
mv "$TAM/Nite Deck.app" "$APP"
echo "✓ Đã cài vào $APP"
echo "Mở bằng lệnh: open \"$APP\""
echo "Rồi bấm biểu tượng ô vuông trên thanh menu, chọn Ghép điện thoại…"
