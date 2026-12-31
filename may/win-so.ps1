# Doc so cua may Windows cho win.mjs: moi dong nhan vao thi tra ve mot dong JSON. Het dau vao thi tu thoat.
# Tep nay chi dung chu khong dau vi PowerShell 5.1 doc sai tep UTF-8 khong BOM. Khong chay lenh nao nhan tu ngoai.
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$phien = (Get-Process -Id $PID).SessionId; $ten = @{}
$bo = 'dwm', 'csrss', 'winlogon', 'fontdrvhost', 'conhost', 'SearchApp', 'SearchHost', 'StartMenuExperienceHost', 'ShellExperienceHost', 'TextInputHost', 'sihost', 'RuntimeBroker'
$ao = 'vethernet|wsl|hyper-v|virtualbox|vbox|vmware|docker|vpn|wireguard|tailscale|zerotier|hamachi|bluetooth'
while ($null -ne [Console]::In.ReadLine()) {
  # Bo nho tung app, gop tien trinh con theo ten. Chi tinh app cua nguoi dang dung, bo dich vu cua Windows
  $gom = @{}; $mau = @{}
  foreach ($p in [Diagnostics.Process]::GetProcesses()) {
    if ($p.SessionId -eq $phien -and $p.Id -ne $PID -and $bo -notcontains $p.ProcessName) { $gom[$p.ProcessName] += $p.PrivateMemorySize64; $mau[$p.ProcessName] = $p }
  }
  $ung = @($gom.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 3 | ForEach-Object {
    $n = $_.Key
    if (-not $ten[$n]) { $d = $mau[$n].MainModule.FileVersionInfo.FileDescription; if ([string]::IsNullOrWhiteSpace($d)) { $d = $n }; $ten[$n] = $d.Trim() -replace '^Google Chrome$', 'Chrome' -replace '^Claude Code$', 'Claude' }
    @{ ten = $ten[$n]; byte = $_.Value }
  })
  # Mang: tong byte cua card that dang noi
  $vao = 0; $ra = 0
  foreach ($c in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
    if ($c.OperationalStatus -eq 'Up' -and $c.NetworkInterfaceType -notin 'Loopback', 'Tunnel' -and "$($c.Name) $($c.Description)" -notmatch $ao) { $t = $c.GetIPStatistics(); $vao += $t.BytesReceived; $ra += $t.BytesSent }
  }
  [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 3 @{ ung = $ung; vao = $vao; ra = $ra })); [Console]::Out.Flush()
}
