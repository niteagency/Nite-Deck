// Biểu tượng trên thanh menu: bật máy chủ, mở trang ghép iPhone, tắt hẳn.
import AppKit
import ServiceManagement
final class D: NSObject, NSApplicationDelegate {
  var item: NSStatusItem!, con: Process?, dung = false, dem = 0, luc = Date.distantPast
  let goc = Bundle.main.resourcePath! + "/may-chu", node = Bundle.main.object(forInfoDictionaryKey: "DuongNode") as? String ?? "/opt/homebrew/bin/node", tuBat = NSMenuItem(title: "Tự bật khi mở máy", action: #selector(bat), keyEquivalent: "")
  func applicationDidFinishLaunching(_ n: Notification) {
    item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength); item.button?.image = NSImage(systemSymbolName: "square.grid.3x2.fill", accessibilityDescription: "Nite Deck")
    let m = NSMenu(); for (t, s) in [("Ghép điện thoại…", #selector(ghep)), ("Đổi màu và logo…", #selector(giaoDien))] { let i = NSMenuItem(title: t, action: s, keyEquivalent: ""); i.target = self; m.addItem(i) }
    tuBat.target = self; tuBat.state = SMAppService.mainApp.status == .enabled ? .on : .off; m.addItem(tuBat); m.addItem(.separator())
    let q = NSMenuItem(title: "Tắt Nite Deck", action: #selector(tat), keyEquivalent: "q"); q.target = self; m.addItem(q); item.menu = m; chay()
  }
  func chay() {
    let p = Process(); p.executableURL = URL(fileURLWithPath: node); p.arguments = ["--max-old-space-size=64", goc + "/may-chu.mjs"]; p.currentDirectoryURL = URL(fileURLWithPath: goc)
    p.terminationHandler = { [weak self] _ in DispatchQueue.main.async { guard let s = self, !s.dung else { return }
      if Date().timeIntervalSince(s.luc) > 300 { s.dem = 0 }; s.dem += 1; if s.dem <= 5 { DispatchQueue.main.asyncAfter(deadline: .now() + 3) { s.chay() } } else { s.item.button?.title = " Lỗi" } } }
    luc = Date(); try? p.run(); con = p
  }
  @objc func ghep() { NSWorkspace.shared.open(URL(string: "http://localhost:7788/ghep")!) }
  @objc func giaoDien() { NSWorkspace.shared.open(URL(fileURLWithPath: NSHomeDirectory() + "/Library/Application Support/Nite Deck/giao-dien")) }
  @objc func bat() { let s = SMAppService.mainApp; do { if s.status == .enabled { try s.unregister() } else { try s.register() } } catch { NSSound.beep() }; tuBat.state = s.status == .enabled ? .on : .off }
  @objc func tat() { NSApp.terminate(nil) }
  func applicationWillTerminate(_ n: Notification) { dung = true; con?.terminate() }
}
let a = NSApplication.shared, d = D(); a.delegate = d; a.setActivationPolicy(.accessory); a.run()
