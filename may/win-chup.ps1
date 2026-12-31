# Chup vung man hinh cho win.mjs: mo cong cu keo vung cua Windows, chup xong thi luu them mot tep PNG ra Desktop.
# Tham so: ten tep. In ra mot chu: luu | huy | loi. Tep nay chi dung chu khong dau vi PowerShell 5.1 doc sai UTF-8 khong BOM.
param([Parameter(Mandatory)][string]$Ten)
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  Add-Type -Namespace May -Name Tam -MemberDefinition '[DllImport("user32.dll")] public static extern uint GetClipboardSequenceNumber();'
  $dau = [May.Tam]::GetClipboardSequenceNumber(); $dong = [Diagnostics.Stopwatch]::StartNew(); $thay = $false; $het = $null
  Start-Process "$env:SystemRoot\System32\rundll32.exe" -ArgumentList 'url.dll,FileProtocolHandler ms-screenclip:'
  while ($dong.Elapsed.TotalSeconds -lt 120) {
    Start-Sleep -Milliseconds 200
    if ([May.Tam]::GetClipboardSequenceNumber() -ne $dau) {
      $a = $null; for ($i = 0; $i -lt 10 -and -not $a; $i++) { try { $a = [Windows.Forms.Clipboard]::GetImage() } catch { }; if (-not $a) { Start-Sleep -Milliseconds 150 } }
      if (-not $a) { 'huy'; exit }
      $a.Save((Join-Path ([Environment]::GetFolderPath('Desktop')) ([IO.Path]::GetFileName($Ten))), [Drawing.Imaging.ImageFormat]::Png); 'luu'; exit
    }
    # Cong cu dong ma khong co anh moi: nguoi dung bam Esc
    if (Get-Process ScreenClippingHost -ErrorAction SilentlyContinue) { $thay = $true; $het = $null } elseif ($thay -or $dong.Elapsed.TotalSeconds -gt 8) { if (-not $het) { $het = $dong.Elapsed.TotalSeconds } elseif ($dong.Elapsed.TotalSeconds - $het -gt 1.5) { 'huy'; exit } }
  }
  'huy'
} catch { 'loi'; [Console]::Error.WriteLine("$_") }
