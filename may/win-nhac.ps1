# Nhac va am luong cua may Windows cho win.mjs. Moi dong nhan vao tra ve dung mot dong JSON. Het dau vao thi tu thoat.
# Chi nhan: nhac | phat | sau | truoc | am 0..100. Tep nay chi dung chu khong dau vi PowerShell 5.1 doc sai UTF-8 khong BOM.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IVol { int a(); int b(); int c(); int d(); int SetScalar(float v, ref Guid g); int e(); int GetScalar(out float v); int f(); int g(); int h(); int i(); int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDev { int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEnum { int a(); int GetDefault(int flow, int role, out IDev d); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMEnum { }
public static class Loa {   // loa dang dung, hoi lai moi lan vi nguoi dung co the doi loa. Khong co loa: -1
  static IVol V() { IDev d; if (((IEnum)new MMEnum()).GetDefault(0, 1, out d) != 0) return null; var id = typeof(IVol).GUID; object o; return d.Activate(ref id, 23, IntPtr.Zero, out o) == 0 ? (IVol)o : null; }
  public static int Doc() { var v = V(); if (v == null) return -1; float x; bool m; if (v.GetScalar(out x) != 0 || v.GetMute(out m) != 0) return -1; return m ? 0 : (int)Math.Round(x * 100); }
  public static bool Dat(int n) { var v = V(); if (v == null) return false; var g = Guid.Empty; if (v.SetScalar(n / 100f, ref g) != 0) return false; if (n > 0) v.SetMute(false, ref g); return true; }
}
'@
$cho = [WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, [Type]$kieu) { $t = $cho.MakeGenericMethod($kieu).Invoke($null, @($op)); if (-not $t.Wait(3000)) { throw 'qua lau' }; $t.Result }
$QL = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$TT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$DD = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$VAO = [Windows.Storage.Streams.IInputStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$dong = [IO.WindowsRuntimeStreamExtensions].GetMethod('AsStreamForRead', [Type[]]@($VAO))
$noi = $null; $chon = ''; $anhCu = $null

# Dang phat thi uu tien Spotify. Khong cai nao phat thi giu cai vua dieu khien, de bam dung roi bam phat lai van la no
function Get-Phien {
  if (-not $script:noi) { $script:noi = Wait-Op ($QL::RequestAsync()) $QL }
  $ds = @(foreach ($x in $script:noi.GetSessions()) { $x }); if (-not $ds.Count) { return $null }
  $nay = $script:noi.GetCurrentSession(); $idNay = if ($nay) { $nay.SourceAppUserModelId }
  $phat = @($ds | Where-Object { $_.GetPlaybackInfo().PlaybackStatus -eq 'Playing' })
  $r = @($phat | Where-Object { $_.SourceAppUserModelId -match 'spotify' }) + @($phat | Where-Object { $_.SourceAppUserModelId -eq $idNay }) + $phat + @($ds | Where-Object { $_.SourceAppUserModelId -eq $script:chon }) + @($ds | Where-Object { $_.SourceAppUserModelId -match 'spotify' }) + @($ds | Where-Object { $_.SourceAppUserModelId -eq $idNay }) + $ds
  $script:chon = $r[0].SourceAppUserModelId; $r[0]
}
function Read-Nhac {
  $am = [Loa]::Doc(); $k = @{ am = $(if ($am -ge 0) { $am }); loa = 'may'; mo = $false }
  $p = Get-Phien; if (-not $p) { return $k }
  $t = Wait-Op ($p.TryGetMediaPropertiesAsync()) $TT; $k.mo = $true; $k.phat = $p.GetPlaybackInfo().PlaybackStatus -eq 'Playing'; $k.ten = $t.Title; $k.ca = $t.Artist
  # Anh bia: chi gui khi khac lan truoc. Doc hong thi giu anh cu, lan sau doc lai
  try {
    $b = ''; if ($t.Thumbnail) { $n = $dong.Invoke($null, @((Wait-Op ($t.Thumbnail.OpenReadAsync()) $DD))); $m = New-Object IO.MemoryStream; $n.CopyTo($m); $n.Dispose(); if ($m.Length -le 3MB) { $b = [Convert]::ToBase64String($m.ToArray()) } }
    if ($b -cne $script:anhCu) { $script:anhCu = $b; $k.anh = $b }
  } catch { }
  $k
}
while ($null -ne ($d = [Console]::In.ReadLine())) {
  try {
    if ($d -ceq 'nhac') { $k = Read-Nhac }
    elseif ($d -cmatch '^am (\d{1,3})$') { $k = @{ duoc = [Loa]::Dat([Math]::Min(100, [int]$Matches[1])) } }
    elseif ('phat', 'sau', 'truoc' -ccontains $d) {
      $p = Get-Phien
      if (-not $p) { $k = @{ mo = $false } } else { $k = @{ mo = $true; duoc = Wait-Op $(switch ($d) { 'phat' { $p.TryTogglePlayPauseAsync() } 'sau' { $p.TrySkipNextAsync() } 'truoc' { $p.TrySkipPreviousAsync() } }) ([bool]) } }
    } else { $k = @{ loi = 'lenh la' } }
  } catch { $script:noi = $null; $k = @{ loi = "$_" } }
  [Console]::Out.WriteLine((ConvertTo-Json -Compress $k)); [Console]::Out.Flush()
}
