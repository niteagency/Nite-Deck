// Phần chạm vào máy Mac: đọc số, khóa máy, xem quyền ghi màn hình. Không nhận lệnh tự do.
import Foundation
import CoreGraphics
func out(_ o: Any) { print(String(data: try! JSONSerialization.data(withJSONObject: o), encoding: .utf8)!) }
func khoa() -> (@convention(c) () -> Int32)? {
  guard let h = dlopen("/System/Library/PrivateFrameworks/login.framework/Versions/Current/login", RTLD_LAZY), let s = dlsym(h, "SACLockScreenImmediate") else { return nil }
  return unsafeBitCast(s, to: (@convention(c) () -> Int32).self)
}
func so() {
  var v = vm_statistics64(), n = mach_msg_type_number_t(MemoryLayout<vm_statistics64>.size / MemoryLayout<integer_t>.size)
  _ = withUnsafeMutablePointer(to: &v) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &n) } }
  let trang = Double(getpagesize()), dung = (Double(v.internal_page_count) - Double(v.purgeable_count) + Double(v.wire_count) + Double(v.compressor_page_count)) * trang
  var muc: Int32 = 1, l = MemoryLayout<Int32>.size; sysctlbyname("kern.memorystatus_vm_pressure_level", &muc, &l, nil, 0)
  // Bộ nhớ từng ứng dụng, gộp tiến trình con theo gói .app ngoài cùng
  var ids = [pid_t](repeating: 0, count: 4096); let c = Int(proc_listallpids(&ids, Int32(ids.count * 4))); var gom: [String: Double] = [:]
  for p in ids.prefix(max(0, c)) where p > 0 {
    var r = rusage_info_v4(); let ok = withUnsafeMutablePointer(to: &r) { $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(p, RUSAGE_INFO_V4, $0) } }
    guard ok == 0 else { continue }; var b = [CChar](repeating: 0, count: 4096); guard proc_pidpath(p, &b, 4096) > 0 else { continue }
    let d = String(cString: b); guard let k = d.range(of: ".app/") else { continue }
    let ten = String(d[..<k.lowerBound]).components(separatedBy: "/").last ?? ""; gom[ten, default: 0] += Double(r.ri_phys_footprint)
  }
  let ung = gom.sorted { $0.value > $1.value }.prefix(3).map { ["ten": $0.key.replacingOccurrences(of: "Google Chrome", with: "Chrome"), "byte": $0.value] as [String: Any] }
  // Mạng: tổng byte của các cổng en*
  var mib: [Int32] = [CTL_NET, PF_ROUTE, 0, 0, NET_RT_IFLIST2, 0], len = 0, vao = 0.0, ra = 0.0; sysctl(&mib, 6, nil, &len, nil, 0)
  var buf = [UInt8](repeating: 0, count: len); sysctl(&mib, 6, &buf, &len, nil, 0)
  buf.withUnsafeBytes { q in var i = 0
    while i + MemoryLayout<if_msghdr>.size <= len { let h = q.loadUnaligned(fromByteOffset: i, as: if_msghdr.self); if h.ifm_msglen == 0 { break }
      if Int32(h.ifm_type) == RTM_IFINFO2 { let m = q.loadUnaligned(fromByteOffset: i, as: if_msghdr2.self); var t = [CChar](repeating: 0, count: 32); if_indextoname(UInt32(m.ifm_index), &t)
        if String(cString: t).hasPrefix("en") { vao += Double(m.ifm_data.ifi_ibytes); ra += Double(m.ifm_data.ifi_obytes) } }
      i += Int(h.ifm_msglen) } }
  out(["dung": dung, "tong": Double(ProcessInfo.processInfo.physicalMemory), "muc": Int(muc), "ung": Array(ung), "vao": vao, "ra": ra])
}
switch CommandLine.arguments.dropFirst().first ?? "" {
case "so": so()
case "khoa": guard let f = khoa() else { exit(3) }; exit(f() == 0 ? 0 : 4)
case "khoa-thu": exit(khoa() == nil ? 3 : 0)
case "quyen": exit(CGPreflightScreenCaptureAccess() ? 0 : 5)
case "xin": exit(CGRequestScreenCaptureAccess() ? 0 : 5)
default: exit(2) }
