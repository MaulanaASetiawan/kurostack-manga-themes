param(
  [string]$SpritesDir = "",
  [string]$Position = "top-bar",
  [string]$SidebarSide = "left",
  [string]$Fill = "#FF3B5C",
  [string]$Secondary = "#FFD166",
  [string]$Ink = "#0B0B0E",
  [string]$Paper = "#F2F2F7"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase
Add-Type -AssemblyName System.Web.Extensions

Add-Type -TypeDefinition @"
using System;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class KuroStackWin32 {
  public const int GWL_EXSTYLE = -20;
  public const int WS_EX_TRANSPARENT = 0x00000020;
  public const int WS_EX_TOOLWINDOW = 0x00000080;
  public const int WS_EX_NOACTIVATE = 0x08000000;
  public const int SW_HIDE = 0;
  public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
  public const uint SWP_NOSIZE = 0x0001;
  public const uint SWP_NOMOVE = 0x0002;
  public const uint SWP_NOACTIVATE = 0x0010;
  public const uint SWP_SHOWWINDOW = 0x0040;

  [StructLayout(LayoutKind.Sequential)]
  public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct POINT {
    public int X;
    public int Y;
  }

  [DllImport("user32.dll")]
  public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

  [DllImport("user32.dll")]
  public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

  [DllImport("user32.dll")]
  public static extern bool GetCursorPos(out POINT lpPoint);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

  [DllImport("user32.dll")]
  public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

  [DllImport("user32.dll")]
  public static extern bool IsIconic(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

  public static string GetProcessName(IntPtr hWnd) {
    if (hWnd == IntPtr.Zero) return "";
    uint pid = 0;
    GetWindowThreadProcessId(hWnd, out pid);
    if (pid == 0) return "";
    try {
      using (var p = Process.GetProcessById((int)pid)) {
        return p.ProcessName ?? "";
      }
    } catch {
      return "";
    }
  }

  public static string GetWindowTitle(IntPtr hWnd) {
    if (hWnd == IntPtr.Zero) return "";
    var sb = new StringBuilder(256);
    int len = GetWindowText(hWnd, sb, sb.Capacity);
    return len > 0 ? sb.ToString() : "";
  }
}

public static class KuroStackStdin {
  private static readonly ConcurrentQueue<string> _queue = new ConcurrentQueue<string>();
  private static volatile bool _eof = false;
  private static bool _started = false;

  public static bool IsEof {
    get { return _eof; }
  }

  public static void Start() {
    if (_started) return;
    _started = true;
    var t = new Thread(() => {
      try {
        using (var reader = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false))) {
          string line;
          while ((line = reader.ReadLine()) != null) {
            _queue.Enqueue(line);
          }
        }
      } catch {
      } finally {
        _eof = true;
      }
    });
    t.IsBackground = true;
    t.Start();
  }

  public static bool TryDequeue(out string line) {
    return _queue.TryDequeue(out line);
  }
}
"@

function Load-SpriteFrames([string]$path, [int]$frameW, [int]$frameH) {
  if (-not (Test-Path -LiteralPath $path)) { return @() }
  $bmp = New-Object System.Windows.Media.Imaging.BitmapImage
  $bmp.BeginInit()
  $bmp.UriSource = New-Object System.Uri($path, [System.UriKind]::Absolute)
  $bmp.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
  $bmp.EndInit()
  $bmp.Freeze()

  $count = [Math]::Max(1, [int]($bmp.PixelWidth / $frameW))
  $frames = New-Object System.Collections.Generic.List[System.Windows.Media.Imaging.CroppedBitmap]
  for ($i = 0; $i -lt $count; $i++) {
    $rect = New-Object System.Windows.Int32Rect(($i * $frameW), 0, $frameW, $frameH)
    $crop = New-Object System.Windows.Media.Imaging.CroppedBitmap($bmp, $rect)
    $crop.Freeze()
    $frames.Add($crop)
  }
  return ,$frames.ToArray()
}

function Convert-Brush([string]$hex, [byte]$alpha = 255) {
  try {
    $c = [System.Windows.Media.ColorConverter]::ConvertFromString($hex)
    if ($alpha -lt 255) {
      $c = [System.Windows.Media.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
    }
    $b = New-Object System.Windows.Media.SolidColorBrush($c)
    $b.Freeze()
    return $b
  } catch {
    return [System.Windows.Media.Brushes]::White
  }
}

$kuroFrames = Load-SpriteFrames (Join-Path $SpritesDir "kuro-samurai.png") 48 48
$kageFrames = Load-SpriteFrames (Join-Path $SpritesDir "kage-samurai.png") 48 48
$kuroAwakenedFrames = Load-SpriteFrames (Join-Path $SpritesDir "kuro-awakened.png") 48 48
$kageAwakenedFrames = Load-SpriteFrames (Join-Path $SpritesDir "kage-awakened.png") 48 48
if ($kuroAwakenedFrames.Count -eq 0) { $kuroAwakenedFrames = $kuroFrames }
if ($kageAwakenedFrames.Count -eq 0) { $kageAwakenedFrames = $kageFrames }
$kuroStage3Frames = Load-SpriteFrames (Join-Path $SpritesDir "kuro-stage3.png") 48 48
$kageStage3Frames = Load-SpriteFrames (Join-Path $SpritesDir "kage-stage3.png") 48 48
if ($kuroStage3Frames.Count -eq 0) { $kuroStage3Frames = $kuroAwakenedFrames }
if ($kageStage3Frames.Count -eq 0) { $kageStage3Frames = $kageAwakenedFrames }
$vfxFrames  = Load-SpriteFrames (Join-Path $SpritesDir "manga-vfx.png") 48 48

$state = [hashtable]::Synchronized(@{
  Position = $Position
  SidebarSide = $SidebarSide
  Fill = $Fill
  Secondary = $Secondary
  Ink = $Ink
  Paper = $Paper
  MoveActive = $false
  CurrentMove = ""
  LastMove = ""
  MoveStepIdx = 0
  StepTimer = 0.0
  Hitstop = 0.0
  Shake = 0.0
  IdleFrame = 0
  IdleTimer = 0.0
  IdlePhase = 0.0
  KuroXNorm = 0.27
  KageXNorm = 0.73
  KuroYOff = 0.0
  KageYOff = 0.0
  KuroFlip = 1.0
  KageFlip = 1.0
  AfterimageCooldown = 0.0
  DpiX = 1.0
  DpiY = 1.0
  WinW = 1280.0
  WinH = 800.0
  DuelX = 16.0
  DuelY = 660.0
  SpriteSize = 96.0
  ArenaW = 224.0
  ArenaH = 104.0
  HostFocused = $true
  UiMotion = $true
  Combo = 0
  Stage = 1
  StageTimer = 0.0
  AuraTimer = 0.0
  AmbientTimer = 0.0
  AmbientInterval = 4.2
  Bursts = New-Object System.Collections.ArrayList
  Particles = New-Object System.Collections.ArrayList
  Afterimages = New-Object System.Collections.ArrayList
  SlashLines = New-Object System.Collections.ArrayList
  EnergyWaves = New-Object System.Collections.ArrayList
  Beams = New-Object System.Collections.ArrayList
  Bolts = New-Object System.Collections.ArrayList
  Pillars = New-Object System.Collections.ArrayList
  Orbs = New-Object System.Collections.ArrayList
  TabSweeps = New-Object System.Collections.ArrayList
  CornerFlashes = New-Object System.Collections.ArrayList
  Shockwaves = New-Object System.Collections.ArrayList
  BorderPulses = New-Object System.Collections.ArrayList
  Embers = New-Object System.Collections.ArrayList
  EmberTimer = 0.0
  Rng = New-Object System.Random
  LastTick = [DateTime]::UtcNow
})

$script:stepStart = @{ kx = 0.27; ky = 0.0; gx = 0.73; gy = 0.0 }
$combatMoves = @{
  "kuro_rush_kage_parry" = @(
    @{ dur=0.14; kx=0.22; ky=0.0;  kf=4;  gx=0.73; gy=0.0;  gf=4;  vf=-1; dust="kuro" }
    @{ dur=0.12; kx=0.41; ky=0.0;  kf=12; gx=0.70; gy=0.0;  gf=10; vf=-1; ghost="kuro"; dust="kuro" }
    @{ dur=0.11; kx=0.44; ky=0.0;  kf=6;  gx=0.58; gy=0.0;  gf=10; vf=6;  vx=0.50; vy=-4.0; sparks="gold"; hitstop=0.06; shake=4.0 }
    @{ dur=0.10; kx=0.42; ky=0.0;  kf=6;  gx=0.58; gy=0.0;  gf=5;  vf=7;  vx=0.50; vy=-4.0 }
    @{ dur=0.12; kx=0.38; ky=0.0;  kf=11; gx=0.55; gy=0.0;  gf=6;  vf=8;  vx=0.46; vy=-4.0; sparks="cyan"; dust="kuro"; hitstop=0.05; shake=3.5 }
    @{ dur=0.14; kx=0.27; ky=0.0;  kf=9;  gx=0.73; gy=0.0;  gf=9;  vf=-1; dust="both" }
  )
  "kage_aerial_cleave" = @(
    @{ dur=0.13; kx=0.28; ky=0.0;   kf=10; gx=0.74; gy=0.0;   gf=4;  vf=-1; dust="kage" }
    @{ dur=0.16; kx=0.32; ky=0.0;   kf=10; gx=0.56; gy=-28.0; gf=13; vf=-1; ghost="kage" }
    @{ dur=0.11; kx=0.34; ky=0.0;   kf=8;  gx=0.50; gy=-6.0;  gf=13; vf=6;  vx=0.44; vy=-14.0; ring="gold"; sparks="gold"; dust="kuro"; hitstop=0.07; shake=5.0 }
    @{ dur=0.11; kx=0.31; ky=0.0;   kf=8;  gx=0.52; gy=0.0;   gf=9;  vf=7;  vx=0.44; vy=-8.0;  dust="kage" }
    @{ dur=0.14; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "iaijutsu_cross" = @(
    @{ dur=0.18; kx=0.25; ky=0.0;   kf=4;  gx=0.75; gy=0.0;   gf=4;  vf=-1; sparks="charge" }
    @{ dur=0.11; kx=0.74; ky=0.0;   kf=12; gx=0.26; gy=0.0;   gf=12; vf=9;  vx=0.50; vy=-4.0; slash="horiz"; ghost="both"; dust="both"; shake=3.0 }
    @{ dur=0.20; kx=0.74; ky=0.0;   kf=9;  gx=0.26; gy=0.0;   gf=9;  vf=10; vx=0.50; vy=-4.0; kflip=-1.0; gflip=-1.0 }
    @{ dur=0.15; kx=0.78; ky=0.0;   kf=11; gx=0.22; gy=0.0;   gf=11; vf=3;  vx=0.50; vy=-4.0; kflip=-1.0; gflip=-1.0; ring="crimson"; sparks="crimson"; hitstop=0.075; shake=5.5 }
    @{ dur=0.12; kx=0.76; ky=0.0;   kf=9;  gx=0.24; gy=0.0;   gf=9;  vf=5;  vx=0.50; vy=-4.0; kflip=-1.0; gflip=-1.0 }
    @{ dur=0.16; kx=0.27; ky=-16.0; kf=13; gx=0.73; gy=-16.0; gf=13; vf=-1; ghost="both"; dust="both" }
    @{ dur=0.10; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "flurry_exchange" = @(
    @{ dur=0.11; kx=0.41; ky=0.0; kf=6;  gx=0.58; gy=0.0; gf=10; vf=6;  vx=0.50; vy=-4.0; sparks="gold"; shake=2.5 }
    @{ dur=0.11; kx=0.40; ky=0.0; kf=10; gx=0.57; gy=0.0; gf=6;  vf=7;  vx=0.48; vy=-4.0; sparks="cyan"; shake=2.5 }
    @{ dur=0.10; kx=0.35; ky=0.0; kf=5;  gx=0.65; gy=0.0; gf=5;  vf=-1; dust="both" }
    @{ dur=0.12; kx=0.44; ky=0.0; kf=6;  gx=0.56; gy=0.0; gf=6;  vf=0;  vx=0.50; vy=-4.0; slash="diag"; sparks="gold"; hitstop=0.075; shake=5.0 }
    @{ dur=0.11; kx=0.42; ky=0.0; kf=11; gx=0.58; gy=0.0; gf=11; vf=2;  vx=0.50; vy=-4.0; dust="both" }
    @{ dur=0.14; kx=0.27; ky=0.0; kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1 }
  )
  "kage_blitz_kuro_counter" = @(
    @{ dur=0.13; kx=0.28; ky=0.0;   kf=4;  gx=0.73; gy=0.0; gf=4;  vf=-1; dust="kage" }
    @{ dur=0.12; kx=0.30; ky=-12.0; kf=13; gx=0.52; gy=0.0; gf=12; vf=-1; ghost="both" }
    @{ dur=0.13; kx=0.45; ky=-26.0; kf=13; gx=0.44; gy=0.0; gf=6;  vf=-1; ghost="kuro" }
    @{ dur=0.12; kx=0.39; ky=-4.0;  kf=6;  gx=0.57; gy=0.0; gf=11; vf=3;  vx=0.50; vy=-6.0; slash="diag2"; sparks="crimson"; hitstop=0.07; shake=5.0; dust="kuro" }
    @{ dur=0.14; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1; dust="both" }
  )
  "heavy_clash" = @(
    @{ dur=0.14; kx=0.24; ky=0.0; kf=4;  gx=0.76; gy=0.0; gf=4;  vf=-1; dust="both" }
    @{ dur=0.09; kx=0.38; ky=0.0; kf=5;  gx=0.62; gy=0.0; gf=5;  vf=-1; ghost="both" }
    @{ dur=0.11; kx=0.45; ky=0.0; kf=6;  gx=0.55; gy=0.0; gf=6;  vf=0;  vx=0.50; vy=-4.0; ring="gold"; slash="horiz"; sparks="gold"; hitstop=0.085; shake=6.0 }
    @{ dur=0.10; kx=0.45; ky=0.0; kf=7;  gx=0.55; gy=0.0; gf=7;  vf=1;  vx=0.50; vy=-4.0; sparks="cyan" }
    @{ dur=0.12; kx=0.34; ky=0.0; kf=11; gx=0.66; gy=0.0; gf=11; vf=2;  vx=0.50; vy=-4.0; dust="both" }
    @{ dur=0.14; kx=0.27; ky=0.0; kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1 }
  )
  "twin_blade_cyclone" = @(
    @{ dur=0.13; kx=0.24; ky=0.0;   kf=4;  gx=0.76; gy=0.0;   gf=4;  vf=-1; dust="both" }
    @{ dur=0.16; kx=0.38; ky=-28.0; kf=13; gx=0.62; gy=-28.0; gf=13; vf=-1; ghost="both" }
    @{ dur=0.12; kx=0.45; ky=-22.0; kf=6;  gx=0.55; gy=-22.0; gf=6;  vf=3;  vx=0.50; vy=-22.0; ring="gold"; slash="diag"; sparks="gold"; hitstop=0.08; shake=6.0 }
    @{ dur=0.13; kx=0.34; ky=0.0;   kf=5;  gx=0.66; gy=0.0;   gf=5;  vf=5;  vx=0.50; vy=-8.0;  dust="both" }
    @{ dur=0.13; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1 }
  )
  "counter_parry_finisher" = @(
    @{ dur=0.12; kx=0.28; ky=0.0;   kf=10; gx=0.55; gy=0.0; gf=12; vf=-1; ghost="kage"; dust="kage" }
    @{ dur=0.11; kx=0.32; ky=0.0;   kf=10; gx=0.47; gy=0.0; gf=6;  vf=6;  vx=0.40; vy=-4.0; ring="cyan"; sparks="gold"; hitstop=0.075; shake=4.5 }
    @{ dur=0.14; kx=0.30; ky=0.0;   kf=4;  gx=0.56; gy=0.0; gf=11; vf=7;  vx=0.50; vy=-4.0; dust="kage" }
    @{ dur=0.11; kx=0.72; ky=0.0;   kf=12; gx=0.54; gy=0.0; gf=11; vf=9;  vx=0.54; vy=-4.0; kflip=-1.0; slash="horiz"; ghost="kuro"; dust="kuro" }
    @{ dur=0.14; kx=0.74; ky=0.0;   kf=9;  gx=0.58; gy=0.0; gf=11; vf=10; vx=0.54; vy=-4.0; kflip=-1.0; ring="crimson"; sparks="crimson"; shake=5.0 }
    @{ dur=0.16; kx=0.27; ky=-14.0; kf=13; gx=0.73; gy=0.0; gf=9;  vf=-1; ghost="kuro" }
    @{ dur=0.10; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1; dust="both" }
  )
  "crimson_getsuga_barrage" = @(
    @{ dur=0.14; kx=0.20; ky=0.0; kf=4;  gx=0.78; gy=0.0; gf=4;  vf=-1; sparks="charge"; dust="kuro" }
    @{ dur=0.18; kx=0.26; ky=0.0; kf=6;  gx=0.76; gy=0.0; gf=10; vf=6;  vx=0.34; vy=-6.0; wave="crimson"; dust="kuro"; shake=3.5 }
    @{ dur=0.18; kx=0.26; ky=0.0; kf=7;  gx=0.72; gy=0.0; gf=6;  vf=7;  vx=0.66; vy=-6.0; wave="cyan"; sparks="cyan"; dust="kage"; shake=3.5 }
    @{ dur=0.16; kx=0.34; ky=0.0; kf=6;  gx=0.66; gy=0.0; gf=6;  vf=0;  vx=0.50; vy=-8.0; wave="both"; ring="gold"; sparks="gold"; hitstop=0.07; shake=5.5 }
    @{ dur=0.13; kx=0.27; ky=0.0; kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1; dust="both" }
  )
  "bankai_beam_clash" = @(
    @{ dur=0.16; kx=0.18; ky=0.0; kf=4;  gx=0.82; gy=0.0; gf=4;  vf=-1; sparks="charge"; dust="both" }
    @{ dur=0.36; kx=0.19; ky=0.0; kf=7;  gx=0.81; gy=0.0; gf=7;  vf=1;  vx=0.50; vy=-10.0; beam="clash"; sparks="gold"; hitstop=0.04; shake=4.8 }
    @{ dur=0.36; kx=0.21; ky=0.0; kf=8;  gx=0.79; gy=0.0; gf=8;  vf=2;  vx=0.50; vy=-10.0; ring="crimson"; sparks="cyan"; shake=5.8 }
    @{ dur=0.18; kx=0.16; ky=0.0; kf=11; gx=0.84; gy=0.0; gf=11; vf=3;  vx=0.50; vy=-10.0; ring="cyan"; slash="horiz"; sparks="gold"; hitstop=0.08; shake=6.5; dust="both" }
    @{ dur=0.14; kx=0.27; ky=0.0; kf=9;  gx=0.73; gy=0.0; gf=9;  vf=-1; dust="both" }
  )
  "raijin_thunder_drop" = @(
    @{ dur=0.14; kx=0.28; ky=0.0;   kf=4;  gx=0.72; gy=0.0;   gf=4;  vf=-1; dust="kage" }
    @{ dur=0.18; kx=0.30; ky=0.0;   kf=10; gx=0.54; gy=-30.0; gf=13; vf=-1; ghost="kage" }
    @{ dur=0.14; kx=0.32; ky=0.0;   kf=8;  gx=0.50; gy=-8.0;  gf=8;  vf=6;  vx=0.40; vy=-10.0; bolt="cyan"; ring="cyan"; sparks="cyan"; hitstop=0.07; shake=5.5 }
    @{ dur=0.14; kx=0.35; ky=0.0;   kf=6;  gx=0.60; gy=0.0;   gf=11; vf=3;  vx=0.48; vy=-6.0;  ring="crimson"; sparks="gold"; dust="kuro" }
    @{ dur=0.13; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "asura_raijin_judgement" = @(
    @{ dur=0.14; kx=0.22; ky=0.0;   kf=4;  gx=0.78; gy=0.0;   gf=4;  vf=-1; sparks="charge"; dust="both" }
    @{ dur=0.13; kx=0.68; ky=-10.0; kf=12; gx=0.32; gy=-10.0; gf=12; vf=9;  vx=0.50; vy=-10.0; kflip=-1.0; gflip=-1.0; ghost="both"; judgement=$true; shake=5.0 }
    @{ dur=0.18; kx=0.76; ky=0.0;   kf=9;  gx=0.24; gy=0.0;   gf=9;  vf=10; vx=0.50; vy=-8.0;  kflip=-1.0; gflip=-1.0; bolt="both"; ring="gold"; sparks="gold"; hitstop=0.08; shake=6.5 }
    @{ dur=0.16; kx=0.27; ky=-14.0; kf=13; gx=0.73; gy=-14.0; gf=13; vf=-1; ghost="both"; dust="both" }
    @{ dur=0.12; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "susanoo_raijin_domain" = @(
    @{ dur=0.15; kx=0.23; ky=-8.0;  kf=4;  gx=0.77; gy=-8.0;  gf=4;  vf=-1; sparks="charge" }
    @{ dur=0.20; kx=0.24; ky=-12.0; kf=9;  gx=0.76; gy=-12.0; gf=9;  vf=0;  vx=0.50; vy=-14.0; pillar="both"; ring="gold"; judgement=$true; hitstop=0.06; shake=6.5 }
    @{ dur=0.18; kx=0.42; ky=-10.0; kf=6;  gx=0.58; gy=-10.0; gf=6;  vf=3;  vx=0.50; vy=-12.0; slash="horiz"; sparks="crimson"; shake=6.0 }
    @{ dur=0.14; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "oni_odachi_cataclysm" = @(
    @{ dur=0.13; kx=0.22; ky=0.0;   kf=4;  gx=0.75; gy=-6.0;  gf=9;  vf=-1; dust="kuro" }
    @{ dur=0.16; kx=0.38; ky=-30.0; kf=13; gx=0.74; gy=-10.0; gf=10; vf=-1; ghost="kuro" }
    @{ dur=0.17; kx=0.40; ky=0.0;   kf=6;  gx=0.78; gy=-28.0; gf=13; vf=6;  vx=0.48; vy=-8.0; pillar="crimson"; wave="crimson"; ring="crimson"; sparks="gold"; hitstop=0.08; shake=7.0; dust="kuro" }
    @{ dur=0.17; kx=0.36; ky=0.0;   kf=8;  gx=0.68; gy=-22.0; gf=8;  vf=7;  vx=0.40; vy=-12.0; bolt="both"; ring="cyan"; sparks="cyan"; shake=6.0 }
    @{ dur=0.13; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
  "raijin_taiko_barrage" = @(
    @{ dur=0.14; kx=0.22; ky=0.0;   kf=4;  gx=0.78; gy=-14.0; gf=9;  vf=-1; sparks="charge" }
    @{ dur=0.22; kx=0.24; ky=0.0;   kf=8;  gx=0.76; gy=-16.0; gf=7;  vf=7;  vx=0.52; vy=-12.0; orb="cyan"; sparks="cyan"; shake=4.5 }
    @{ dur=0.14; kx=0.62; ky=-6.0;  kf=12; gx=0.78; gy=-12.0; gf=10; vf=9;  vx=0.58; vy=-10.0; ghost="kuro"; judgement=$true; sparks="gold"; hitstop=0.07; shake=6.5 }
    @{ dur=0.16; kx=0.66; ky=0.0;   kf=6;  gx=0.76; gy=0.0;   gf=11; vf=3;  vx=0.72; vy=-8.0;  pillar="crimson"; ring="crimson"; dust="both"; shake=6.0 }
    @{ dur=0.13; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1 }
  )
  "celestial_eclipse_finisher" = @(
    @{ dur=0.15; kx=0.18; ky=-10.0; kf=4;  gx=0.82; gy=-10.0; gf=4;  vf=-1; sparks="charge"; dust="both" }
    @{ dur=0.40; kx=0.18; ky=-14.0; kf=7;  gx=0.82; gy=-14.0; gf=7;  vf=1;  vx=0.50; vy=-14.0; beam="overdrive"; sparks="gold"; hitstop=0.05; shake=6.0 }
    @{ dur=0.34; kx=0.20; ky=-14.0; kf=7;  gx=0.80; gy=-14.0; gf=7;  vf=2;  vx=0.50; vy=-14.0; pillar="both"; ring="gold"; sparks="cyan"; shake=7.0 }
    @{ dur=0.18; kx=0.16; ky=0.0;   kf=11; gx=0.84; gy=0.0;   gf=11; vf=3;  vx=0.50; vy=-10.0; judgement=$true; ring="crimson"; sparks="gold"; hitstop=0.09; shake=7.5; dust="both" }
    @{ dur=0.14; kx=0.27; ky=0.0;   kf=9;  gx=0.73; gy=0.0;   gf=9;  vf=-1; dust="both" }
  )
}
$allMoveNames = @("kuro_rush_kage_parry", "kage_aerial_cleave", "iaijutsu_cross", "flurry_exchange", "kage_blitz_kuro_counter", "heavy_clash", "twin_blade_cyclone", "counter_parry_finisher", "crimson_getsuga_barrage", "raijin_thunder_drop")
$stage2MoveNames = @("bankai_beam_clash", "asura_raijin_judgement", "crimson_getsuga_barrage", "raijin_thunder_drop", "iaijutsu_cross", "twin_blade_cyclone")
$stage3MoveNames = @("susanoo_raijin_domain", "oni_odachi_cataclysm", "raijin_taiko_barrage", "celestial_eclipse_finisher")
$ideNames = @("antigravity", "agy", "code", "cursor", "vscodium", "windsurf")
$ideTitleHints = @("*antigravity*", "*visual studio code*", "*cursor*", "*vscodium*", "*windsurf*")
$script:hwnd = [IntPtr]::Zero
$script:lastAttachedHwnd = [IntPtr]::Zero
$script:topmostTick = 0

$window = New-Object System.Windows.Window
$window.WindowStyle = [System.Windows.WindowStyle]::None
$window.AllowsTransparency = $true
$window.Background = [System.Windows.Media.Brushes]::Transparent
$window.Topmost = $true
$window.ShowInTaskbar = $false
$window.ShowActivated = $false
$window.IsHitTestVisible = $false
$window.ResizeMode = [System.Windows.ResizeMode]::NoResize
$window.Left = 0
$window.Top = 0
$window.Width = 1280
$window.Height = 800

$rootCanvas = New-Object System.Windows.Controls.Canvas
$rootCanvas.IsHitTestVisible = $false
$window.Content = $rootCanvas

$uiFxCanvas = New-Object System.Windows.Controls.Canvas
$uiFxCanvas.Width = 1280
$uiFxCanvas.Height = 800
$uiFxCanvas.IsHitTestVisible = $false
[void]$rootCanvas.Children.Add($uiFxCanvas)

# Floating Samurai Duel Stage (no box border, only subtle tapered ink line)
$duelCanvas = New-Object System.Windows.Controls.Canvas
$duelCanvas.Width = 224
$duelCanvas.Height = 104
$duelCanvas.IsHitTestVisible = $false
$arenaShakeTf = New-Object System.Windows.Media.TranslateTransform(0, 0)
$duelCanvas.RenderTransform = $arenaShakeTf

$floorLine = New-Object System.Windows.Shapes.Rectangle
$floorLine.Height = 1.5
$floorLine.Width = 180
$floorLine.Opacity = 0.42
[System.Windows.Controls.Canvas]::SetLeft($floorLine, 22)
[System.Windows.Controls.Canvas]::SetTop($floorLine, 96)

$afterimageLayer = New-Object System.Windows.Controls.Canvas
$afterimageLayer.Width = 224
$afterimageLayer.Height = 104
$afterimageLayer.IsHitTestVisible = $false

$kuroFlipTf = New-Object System.Windows.Media.ScaleTransform(1, 1)
$kuroImg = New-Object System.Windows.Controls.Image
[System.Windows.Media.RenderOptions]::SetBitmapScalingMode($kuroImg, [System.Windows.Media.BitmapScalingMode]::NearestNeighbor)
$kuroImg.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
$kuroImg.RenderTransform = $kuroFlipTf

$kageFlipTf = New-Object System.Windows.Media.ScaleTransform(1, 1)
$kageImg = New-Object System.Windows.Controls.Image
[System.Windows.Media.RenderOptions]::SetBitmapScalingMode($kageImg, [System.Windows.Media.BitmapScalingMode]::NearestNeighbor)
$kageImg.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
$kageImg.RenderTransform = $kageFlipTf

$vfxImg = New-Object System.Windows.Controls.Image
[System.Windows.Media.RenderOptions]::SetBitmapScalingMode($vfxImg, [System.Windows.Media.BitmapScalingMode]::NearestNeighbor)
$vfxImg.Visibility = [System.Windows.Visibility]::Hidden

$fxLayer = New-Object System.Windows.Controls.Canvas
$fxLayer.Width = 224
$fxLayer.Height = 104
$fxLayer.IsHitTestVisible = $false

[void]$duelCanvas.Children.Add($floorLine)
[void]$duelCanvas.Children.Add($afterimageLayer)
[void]$duelCanvas.Children.Add($kuroImg)
[void]$duelCanvas.Children.Add($kageImg)
[void]$duelCanvas.Children.Add($vfxImg)
[void]$duelCanvas.Children.Add($fxLayer)
[void]$rootCanvas.Children.Add($duelCanvas)

function Update-FloorBrush {
  if ($state.Stage -ge 3) {
    $c1 = (Convert-Brush "#FF3B5C" 255).Color
    $c2 = (Convert-Brush "#FFFFFF" 255).Color
    $c3 = (Convert-Brush "#FFD166" 255).Color
    $c4 = (Convert-Brush "#00E5FF" 255).Color
    $grad = New-Object System.Windows.Media.LinearGradientBrush
    $grad.StartPoint = New-Object System.Windows.Point(0, 0.5)
    $grad.EndPoint = New-Object System.Windows.Point(1, 0.5)
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c1, 0.0)))
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c2, 0.35)))
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c3, 0.65)))
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c4, 1.0)))
    $grad.Freeze()
    $floorLine.Height = 2.4
    $floorLine.Fill = $grad
    $floorLine.Opacity = 0.95
    return
  }
  $floorLine.Height = 1.5
  if ($state.Stage -eq 2) {
    $c1 = (Convert-Brush $state.Fill 235).Color
    $c2 = (Convert-Brush $state.Secondary 245).Color
    $c3 = (Convert-Brush "#00E5FF" 235).Color
    $grad = New-Object System.Windows.Media.LinearGradientBrush
    $grad.StartPoint = New-Object System.Windows.Point(0, 0.5)
    $grad.EndPoint = New-Object System.Windows.Point(1, 0.5)
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c1, 0.0)))
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c2, 0.5)))
    $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c3, 1.0)))
    $grad.Freeze()
    $floorLine.Fill = $grad
    $floorLine.Opacity = 0.85
    return
  }
  $c1 = (Convert-Brush $state.Paper 0).Color
  $c2 = (Convert-Brush $state.Paper 180).Color
  $grad = New-Object System.Windows.Media.LinearGradientBrush
  $grad.StartPoint = New-Object System.Windows.Point(0, 0.5)
  $grad.EndPoint = New-Object System.Windows.Point(1, 0.5)
  $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c1, 0.0)))
  $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c2, 0.5)))
  $grad.GradientStops.Add((New-Object System.Windows.Media.GradientStop($c1, 1.0)))
  $grad.Freeze()
  $floorLine.Fill = $grad
  $floorLine.Opacity = [Math]::Min(0.75, 0.42 + ($state.Combo * 0.04))
}

function Hide-Overlay {
  if ($window.Visibility -ne [System.Windows.Visibility]::Hidden) {
    $window.Visibility = [System.Windows.Visibility]::Hidden
  }
  if ($script:hwnd -ne [IntPtr]::Zero) {
    [void][KuroStackWin32]::ShowWindow($script:hwnd, [KuroStackWin32]::SW_HIDE)
  }
}

function Update-ArenaLayout {
  $isTop = ($state.Position -eq "top-bar")
  $sz = if ($isTop) { 56.0 } else { 96.0 }
  $aw = if ($isTop) { 148.0 } else { 224.0 }
  $ah = if ($isTop) { 60.0 } else { 104.0 }
  $state.SpriteSize = $sz
  $state.ArenaW = $aw
  $state.ArenaH = $ah

  $duelCanvas.Width = $aw
  $duelCanvas.Height = $ah
  $uiFxCanvas.Width = [Math]::Max(320.0, $state.WinW)
  $uiFxCanvas.Height = [Math]::Max(240.0, $state.WinH)
  $afterimageLayer.Width = $aw; $afterimageLayer.Height = $ah
  $fxLayer.Width = $aw; $fxLayer.Height = $ah
  $kuroImg.Width = $sz; $kuroImg.Height = $sz
  $kageImg.Width = $sz; $kageImg.Height = $sz
  $vfxImg.Width = $sz; $vfxImg.Height = $sz

  $floorLine.Width = $aw * 0.8
  [System.Windows.Controls.Canvas]::SetLeft($floorLine, $aw * 0.1)
  [System.Windows.Controls.Canvas]::SetTop($floorLine, $ah - 6)

  $w = $state.WinW
  $h = $state.WinH
  switch ($state.Position) {
    "bottom-right" {
      $state.DuelX = [Math]::Max(12, $w - $aw - 24)
      $state.DuelY = [Math]::Max(12, $h - $ah - 32)
    }
    "bottom-center" {
      $state.DuelX = [Math]::Max(12, ($w - $aw) * 0.5)
      $state.DuelY = [Math]::Max(12, $h - $ah - 32)
    }
    "top-bar" {
      $state.DuelX = [Math]::Max(12, $w * 0.56 - $aw * 0.5)
      $state.DuelY = 2.0
    }
    default {
      if ($state.SidebarSide -eq "right") {
        $state.DuelX = [Math]::Max(12, $w - $aw - 54.0)
      } else {
        $state.DuelX = 54.0
      }
      $state.DuelY = [Math]::Max(12, $h - $ah - 36)
    }
  }
  [System.Windows.Controls.Canvas]::SetLeft($duelCanvas, $state.DuelX)
  [System.Windows.Controls.Canvas]::SetTop($duelCanvas, $state.DuelY)
  $baseY = $ah - $sz - 4
  [System.Windows.Controls.Canvas]::SetLeft($kuroImg, ($aw * 0.27) - ($sz * 0.5))
  [System.Windows.Controls.Canvas]::SetTop($kuroImg, $baseY)
  [System.Windows.Controls.Canvas]::SetLeft($kageImg, ($aw * 0.73) - ($sz * 0.5))
  [System.Windows.Controls.Canvas]::SetTop($kageImg, $baseY)
}

function Add-KatakanaBurst([string]$sfx, [string]$tag, [double]$x, [double]$y, [string]$kind) {
  while ($state.Bursts.Count -ge 4) {
    $oldest = $state.Bursts[0]
    [void]$rootCanvas.Children.Remove($oldest.Root)
    $state.Bursts.RemoveAt(0)
  }

  $grid = New-Object System.Windows.Controls.Grid
  $grid.Width = 132
  $grid.Height = 64
  $grid.IsHitTestVisible = $false

  $scaleTf = New-Object System.Windows.Media.ScaleTransform(0.45, 0.45)
  $rotTf = New-Object System.Windows.Media.RotateTransform(-7)
  $tg = New-Object System.Windows.Media.TransformGroup
  [void]$tg.Children.Add($scaleTf)
  [void]$tg.Children.Add($rotTf)
  $grid.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
  $grid.RenderTransform = $tg

  # Starburst polygon
  $poly = New-Object System.Windows.Shapes.Polygon
  $pts = New-Object System.Windows.Media.PointCollection
  $rays = 10
  for ($i = 0; $i -lt $rays * 2; $i++) {
    $ang = ($i / ($rays * 2.0)) * [Math]::PI * 2.0
    $rx = if ($i % 2 -eq 0) { 52.0 } else { 28.0 }
    $ry = if ($i % 2 -eq 0) { 26.0 } else { 15.0 }
    $pts.Add((New-Object System.Windows.Point((66 + [Math]::Cos($ang) * $rx), (34 + [Math]::Sin($ang) * $ry))))
  }
  $poly.Points = $pts
  $poly.Fill = Convert-Brush $state.Ink 185
  $poly.Stroke = if ($kind -eq "save") { Convert-Brush $state.Secondary 230 } else { Convert-Brush $state.Fill 230 }
  $poly.StrokeThickness = 1.6
  [void]$grid.Children.Add($poly)

  # Ink shadow Katakana
  $shadowTxt = New-Object System.Windows.Controls.TextBlock
  $shadowTxt.Text = $sfx
  $shadowTxt.FontFamily = New-Object System.Windows.Media.FontFamily("Yu Gothic UI, Meiryo, Segoe UI")
  $shadowTxt.FontSize = 21
  $shadowTxt.FontWeight = [System.Windows.FontWeights]::Black
  $shadowTxt.Foreground = Convert-Brush $state.Ink 255
  $shadowTxt.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
  $shadowTxt.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  $shadowTxt.Margin = New-Object System.Windows.Thickness(4, 4, 0, 0)
  [void]$grid.Children.Add($shadowTxt)

  # Bright main Katakana
  $mainTxt = New-Object System.Windows.Controls.TextBlock
  $mainTxt.Text = $sfx
  $mainTxt.FontFamily = New-Object System.Windows.Media.FontFamily("Yu Gothic UI, Meiryo, Segoe UI")
  $mainTxt.FontSize = 21
  $mainTxt.FontWeight = [System.Windows.FontWeights]::Black
  $mainTxt.Foreground = if ($kind -eq "save") { Convert-Brush $state.Secondary 255 } else { Convert-Brush $state.Paper 255 }
  $mainTxt.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center
  $mainTxt.VerticalAlignment = [System.Windows.VerticalAlignment]::Center
  [void]$grid.Children.Add($mainTxt)

  if ($tag) {
    $badge = New-Object System.Windows.Controls.Border
    $badge.Background = Convert-Brush $state.Fill 245
    $badge.BorderBrush = Convert-Brush $state.Ink 255
    $badge.BorderThickness = New-Object System.Windows.Thickness(1)
    $badge.CornerRadius = New-Object System.Windows.CornerRadius(2)
    $badge.Padding = New-Object System.Windows.Thickness(4, 0, 4, 0)
    $badge.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Right
    $badge.VerticalAlignment = [System.Windows.VerticalAlignment]::Top
    $badge.Margin = New-Object System.Windows.Thickness(0, 6, 8, 0)
    $tagTxt = New-Object System.Windows.Controls.TextBlock
    $tagTxt.Text = $tag
    $tagTxt.FontSize = 9
    $tagTxt.FontWeight = [System.Windows.FontWeights]::Black
    $tagTxt.Foreground = Convert-Brush $state.Ink 255
    $badge.Child = $tagTxt
    [void]$grid.Children.Add($badge)
  }

  $clampedX = [Math]::Max(4.0, [Math]::Min($state.WinW - 136.0, $x - 66.0))
  $clampedY = [Math]::Max(16.0, [Math]::Min($state.WinH - 68.0, $y - 32.0))
  [System.Windows.Controls.Canvas]::SetLeft($grid, $clampedX)
  [System.Windows.Controls.Canvas]::SetTop($grid, $clampedY)
  [void]$rootCanvas.Children.Add($grid)

  [void]$state.Bursts.Add(@{
    Root = $grid
    Scale = $scaleTf
    StartX = $clampedX
    StartY = $clampedY
    Age = 0.0
    MaxAge = 0.64
  })
}

function Get-StepVal($step, [string]$key, $default) {
  if ($null -ne $step -and $step.ContainsKey($key)) { return $step[$key] }
  return $default
}

function Spawn-Sparks([double]$x, [double]$y, [int]$count, [string]$colorHex, [double]$spread) {
  while (($state.Particles.Count + $count) -gt 32 -and $state.Particles.Count -gt 0) {
    $old = $state.Particles[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Particles.RemoveAt(0)
  }
  for ($i = 0; $i -lt $count; $i++) {
    $ang = ($state.Rng.NextDouble() * [Math]::PI * 2.0)
    $spd = $spread * (0.45 + $state.Rng.NextDouble() * 0.85)
    $vx = [Math]::Cos($ang) * $spd
    $vy = ([Math]::Sin($ang) * $spd) - 25.0
    $rect = New-Object System.Windows.Shapes.Rectangle
    $rect.Width = if ($i % 2 -eq 0) { 3.5 } else { 2.5 }
    $rect.Height = 2.0
    $rect.Fill = if ($i % 3 -eq 0) { [System.Windows.Media.Brushes]::White } else { Convert-Brush $colorHex 255 }
    $rect.IsHitTestVisible = $false
    [System.Windows.Controls.Canvas]::SetLeft($rect, $x)
    [System.Windows.Controls.Canvas]::SetTop($rect, $y)
    [void]$fxLayer.Children.Add($rect)
    [void]$state.Particles.Add(@{ Node=$rect; X=$x; Y=$y; VX=$vx; VY=$vy; Gravity=190.0; Age=0.0; MaxAge=0.30 })
  }
}

function Spawn-Dust([double]$x, [double]$y, [int]$dir, [int]$count) {
  while (($state.Particles.Count + $count) -gt 32 -and $state.Particles.Count -gt 0) {
    $old = $state.Particles[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Particles.RemoveAt(0)
  }
  for ($i = 0; $i -lt $count; $i++) {
    $rect = New-Object System.Windows.Shapes.Rectangle
    $szP = 3.0 + ($state.Rng.NextDouble() * 2.5)
    $rect.Width = $szP; $rect.Height = $szP
    $rect.Fill = Convert-Brush $state.Paper 170
    $rect.IsHitTestVisible = $false
    $px = $x + (($state.Rng.NextDouble() - 0.5) * 10.0)
    $py = $y - ($state.Rng.NextDouble() * 4.0)
    [System.Windows.Controls.Canvas]::SetLeft($rect, $px)
    [System.Windows.Controls.Canvas]::SetTop($rect, $py)
    [void]$fxLayer.Children.Add($rect)
    [void]$state.Particles.Add(@{
      Node=$rect; X=$px; Y=$py
      VX=($dir * (18.0 + $state.Rng.NextDouble() * 32.0))
      VY=-(14.0 + $state.Rng.NextDouble() * 22.0)
      Gravity=-12.0; Age=0.0; MaxAge=0.28
    })
  }
}

function Spawn-Afterimage($frameSource, [double]$x, [double]$y, [double]$scaleX) {
  if ($null -eq $frameSource) { return }
  while ($state.Afterimages.Count -ge 6) {
    $old = $state.Afterimages[0]
    [void]$afterimageLayer.Children.Remove($old.Node)
    $state.Afterimages.RemoveAt(0)
  }
  $ghost = New-Object System.Windows.Controls.Image
  $ghost.Source = $frameSource
  $ghost.Width = $state.SpriteSize; $ghost.Height = $state.SpriteSize
  $ghost.Opacity = 0.42
  $ghost.IsHitTestVisible = $false
  [System.Windows.Media.RenderOptions]::SetBitmapScalingMode($ghost, [System.Windows.Media.BitmapScalingMode]::NearestNeighbor)
  $ghost.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
  $ghost.RenderTransform = New-Object System.Windows.Media.ScaleTransform($scaleX, 1.0)
  [System.Windows.Controls.Canvas]::SetLeft($ghost, $x)
  [System.Windows.Controls.Canvas]::SetTop($ghost, $y)
  [void]$afterimageLayer.Children.Add($ghost)
  [void]$state.Afterimages.Add(@{ Node=$ghost; Age=0.0; MaxAge=0.18 })
}

function Spawn-SlashLine([double]$x1, [double]$y1, [double]$x2, [double]$y2, [string]$accentHex) {
  while ($state.SlashLines.Count -ge 8) {
    $old = $state.SlashLines[0]
    [void]$fxLayer.Children.Remove($old.Glow)
    [void]$fxLayer.Children.Remove($old.Core)
    $state.SlashLines.RemoveAt(0)
  }
  $glow = New-Object System.Windows.Shapes.Line
  $glow.X1 = $x1; $glow.Y1 = $y1; $glow.X2 = $x2; $glow.Y2 = $y2
  $glow.Stroke = Convert-Brush $accentHex 230
  $glow.StrokeThickness = 4.0
  $glow.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $glow.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
  $glow.IsHitTestVisible = $false

  $core = New-Object System.Windows.Shapes.Line
  $core.X1 = $x1; $core.Y1 = $y1; $core.X2 = $x2; $core.Y2 = $y2
  $core.Stroke = [System.Windows.Media.Brushes]::White
  $core.StrokeThickness = 1.6
  $core.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $core.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
  $core.IsHitTestVisible = $false

  [void]$fxLayer.Children.Add($glow)
  [void]$fxLayer.Children.Add($core)
  [void]$state.SlashLines.Add(@{ Glow=$glow; Core=$core; Age=0.0; MaxAge=0.22 })
}

function Trigger-Impact([double]$hitstopSec, [double]$shakePx) {
  $state.Hitstop = [Math]::Max($state.Hitstop, $hitstopSec)
  $state.Shake = [Math]::Max($state.Shake, $shakePx)
}

function Spawn-ShockwaveRing([double]$cx, [double]$cy, [string]$accentHex) {
  while ($state.Shockwaves.Count -ge 3) {
    $old = $state.Shockwaves[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Shockwaves.RemoveAt(0)
  }
  $el = New-Object System.Windows.Shapes.Ellipse
  $el.Width = 14.0; $el.Height = 14.0
  $el.Stroke = Convert-Brush $accentHex 245
  $el.StrokeThickness = 3.2
  $el.IsHitTestVisible = $false
  [System.Windows.Controls.Canvas]::SetLeft($el, $cx - 7.0)
  [System.Windows.Controls.Canvas]::SetTop($el, $cy - 7.0)
  [void]$fxLayer.Children.Add($el)
  [void]$state.Shockwaves.Add(@{ Node=$el; CX=$cx; CY=$cy; Age=0.0; MaxAge=0.30 })
}

function Spawn-BorderPulse([string]$accentHex) {
  while ($state.BorderPulses.Count -ge 1) {
    $old = $state.BorderPulses[0]
    [void]$uiFxCanvas.Children.Remove($old.Node)
    $state.BorderPulses.RemoveAt(0)
  }
  $w = [Math]::Max(320.0, $state.WinW)
  $h = [Math]::Max(240.0, $state.WinH)
  $rect = New-Object System.Windows.Shapes.Rectangle
  $rect.Width = [Math]::Max(20.0, $w - 4.0)
  $rect.Height = [Math]::Max(20.0, $h - 4.0)
  $rect.Stroke = Convert-Brush $accentHex 215
  $rect.StrokeThickness = 2.0
  $rect.RadiusX = 4.0; $rect.RadiusY = 4.0
  $rect.IsHitTestVisible = $false
  [System.Windows.Controls.Canvas]::SetLeft($rect, 2.0)
  [System.Windows.Controls.Canvas]::SetTop($rect, 2.0)
  [void]$uiFxCanvas.Children.Add($rect)
  [void]$state.BorderPulses.Add(@{ Node=$rect; Age=0.0; MaxAge=0.38 })
}

function Spawn-AmbientEmber {
  while ($state.Embers.Count -ge 5) {
    $old = $state.Embers[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Embers.RemoveAt(0)
  }
  $aw = $state.ArenaW
  $ah = $state.ArenaH
  $x = $aw * (0.14 + $state.Rng.NextDouble() * 0.72)
  $y = $ah - 8.0 - ($state.Rng.NextDouble() * 6.0)
  $pickCol = switch ($state.Rng.Next(0, 3)) {
    0 { $state.Fill }
    1 { $state.Secondary }
    default { "#00E5FF" }
  }
  $dot = New-Object System.Windows.Shapes.Rectangle
  $dot.Width = 2.5; $dot.Height = 2.5
  $dot.Fill = Convert-Brush $pickCol 210
  $dot.Opacity = 0.50
  $dot.IsHitTestVisible = $false
  [System.Windows.Controls.Canvas]::SetLeft($dot, $x)
  [System.Windows.Controls.Canvas]::SetTop($dot, $y)
  [void]$fxLayer.Children.Add($dot)
  $vx = ($state.Rng.NextDouble() - 0.5) * 18.0
  $vy = -(16.0 + $state.Rng.NextDouble() * 18.0)
  [void]$state.Embers.Add(@{ Node=$dot; X=$x; Y=$y; VX=$vx; VY=$vy; Age=0.0; MaxAge=1.4 })
}

function Spawn-EnergyWave([double]$startX, [double]$endX, [double]$y, [int]$dir, [string]$colorHex) {
  while ($state.EnergyWaves.Count -ge 4) {
    $old = $state.EnergyWaves[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.EnergyWaves.RemoveAt(0)
  }
  $grid = New-Object System.Windows.Controls.Grid
  $grid.Width = 18.0; $grid.Height = 30.0
  $grid.IsHitTestVisible = $false
  $grid.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
  $grid.RenderTransform = New-Object System.Windows.Media.ScaleTransform($dir, 1.0)

  $outer = New-Object System.Windows.Shapes.Path
  $outer.Data = [System.Windows.Media.Geometry]::Parse("M 3,2 Q 16,15 3,28")
  $outer.Stroke = Convert-Brush $colorHex 245
  $outer.StrokeThickness = 4.2
  $outer.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $outer.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round

  $inner = New-Object System.Windows.Shapes.Path
  $inner.Data = [System.Windows.Media.Geometry]::Parse("M 4,4 Q 14,15 4,26")
  $inner.Stroke = [System.Windows.Media.Brushes]::White
  $inner.StrokeThickness = 1.6
  $inner.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
  $inner.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round

  [void]$grid.Children.Add($outer)
  [void]$grid.Children.Add($inner)
  [System.Windows.Controls.Canvas]::SetLeft($grid, $startX - 9.0)
  [System.Windows.Controls.Canvas]::SetTop($grid, $y - 15.0)
  [void]$fxLayer.Children.Add($grid)
  [void]$state.EnergyWaves.Add(@{ Node=$grid; StartX=$startX; EndX=$endX; Y=$y; Age=0.0; MaxAge=0.28 })
}

function Spawn-BeamClash([double]$duration, [bool]$overdrive = $false) {
  while ($state.Beams.Count -ge 1) {
    $old = $state.Beams[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Beams.RemoveAt(0)
  }
  $aw = $state.ArenaW
  $ah = $state.ArenaH
  $midX = $aw * 0.5
  $beamY = $ah - ($state.SpriteSize * 0.44)
  $leftX = $aw * 0.22
  $halfW = [Math]::Max(18.0, $midX - $leftX)
  $glowH = if ($overdrive) { 14.0 } else { 9.0 }
  $coreH = if ($overdrive) { 5.0 } else { 3.2 }
  $orbBase = if ($overdrive) { 24.0 } else { 18.0 }

  $box = New-Object System.Windows.Controls.Canvas
  $box.Width = $aw; $box.Height = $ah
  $box.IsHitTestVisible = $false

  $lGlow = New-Object System.Windows.Shapes.Rectangle
  $lGlow.Width = $halfW; $lGlow.Height = $glowH; $lGlow.RadiusX = 3.0; $lGlow.RadiusY = 3.0
  $lGlow.Fill = Convert-Brush "#FF3B5C" 220
  [System.Windows.Controls.Canvas]::SetLeft($lGlow, $leftX)
  [System.Windows.Controls.Canvas]::SetTop($lGlow, $beamY - ($glowH * 0.5))

  $lCore = New-Object System.Windows.Shapes.Rectangle
  $lCore.Width = $halfW; $lCore.Height = $coreH; $lCore.RadiusX = 1.5; $lCore.RadiusY = 1.5
  $lCore.Fill = Convert-Brush "#FFD166" 255
  [System.Windows.Controls.Canvas]::SetLeft($lCore, $leftX)
  [System.Windows.Controls.Canvas]::SetTop($lCore, $beamY - ($coreH * 0.5))

  $rGlow = New-Object System.Windows.Shapes.Rectangle
  $rGlow.Width = $halfW; $rGlow.Height = $glowH; $rGlow.RadiusX = 3.0; $rGlow.RadiusY = 3.0
  $rGlow.Fill = Convert-Brush "#00E5FF" 220
  [System.Windows.Controls.Canvas]::SetLeft($rGlow, $midX)
  [System.Windows.Controls.Canvas]::SetTop($rGlow, $beamY - ($glowH * 0.5))

  $rCore = New-Object System.Windows.Shapes.Rectangle
  $rCore.Width = $halfW; $rCore.Height = $coreH; $rCore.RadiusX = 1.5; $rCore.RadiusY = 1.5
  $rCore.Fill = [System.Windows.Media.Brushes]::White
  [System.Windows.Controls.Canvas]::SetLeft($rCore, $midX)
  [System.Windows.Controls.Canvas]::SetTop($rCore, $beamY - ($coreH * 0.5))

  $orb = New-Object System.Windows.Shapes.Ellipse
  $orb.Width = $orbBase; $orb.Height = $orbBase
  $orb.Fill = [System.Windows.Media.Brushes]::White
  $orb.Stroke = Convert-Brush $state.Secondary 245
  $orb.StrokeThickness = if ($overdrive) { 3.2 } else { 2.6 }
  [System.Windows.Controls.Canvas]::SetLeft($orb, $midX - ($orbBase * 0.5))
  [System.Windows.Controls.Canvas]::SetTop($orb, $beamY - ($orbBase * 0.5))

  [void]$box.Children.Add($lGlow); [void]$box.Children.Add($rGlow)
  [void]$box.Children.Add($lCore); [void]$box.Children.Add($rCore)
  [void]$box.Children.Add($orb)
  [void]$fxLayer.Children.Add($box)
  [void]$state.Beams.Add(@{ Node=$box; Orb=$orb; MidX=$midX; BeamY=$beamY; OrbBase=$orbBase; Age=0.0; MaxAge=$duration })
}

function Spawn-LightningBolt([double]$x, [double]$topY, [double]$botY, [string]$colorHex) {
  while ($state.Bolts.Count -ge 4) {
    $old = $state.Bolts[0]
    [void]$fxLayer.Children.Remove($old.Glow)
    [void]$fxLayer.Children.Remove($old.Core)
    $state.Bolts.RemoveAt(0)
  }
  $pts = New-Object System.Windows.Media.PointCollection
  $segs = 5
  for ($i = 0; $i -le $segs; $i++) {
    $py = $topY + (($botY - $topY) * ($i / [double]$segs))
    $jit = if ($i -eq 0 -or $i -eq $segs) { 0.0 } else { (($state.Rng.NextDouble() - 0.5) * 14.0) }
    $pts.Add((New-Object System.Windows.Point(($x + $jit), $py)))
  }
  $glow = New-Object System.Windows.Shapes.Polyline
  $glow.Points = $pts
  $glow.Stroke = Convert-Brush $colorHex 240
  $glow.StrokeThickness = 4.2
  $glow.StrokeLineJoin = [System.Windows.Media.PenLineJoin]::Round
  $glow.IsHitTestVisible = $false

  $core = New-Object System.Windows.Shapes.Polyline
  $core.Points = $pts
  $core.Stroke = [System.Windows.Media.Brushes]::White
  $core.StrokeThickness = 1.6
  $core.StrokeLineJoin = [System.Windows.Media.PenLineJoin]::Round
  $core.IsHitTestVisible = $false

  [void]$fxLayer.Children.Add($glow)
  [void]$fxLayer.Children.Add($core)
  [void]$state.Bolts.Add(@{ Glow=$glow; Core=$core; Age=0.0; MaxAge=0.24 })
}

function Spawn-EnergyPillar([double]$x, [double]$width, [string]$colorHex) {
  while ($state.Pillars.Count -ge 4) {
    $old = $state.Pillars[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Pillars.RemoveAt(0)
  }
  $ah = $state.ArenaH
  $grid = New-Object System.Windows.Controls.Grid
  $grid.Width = $width; $grid.Height = $ah
  $grid.IsHitTestVisible = $false

  $glow = New-Object System.Windows.Shapes.Rectangle
  $glow.Width = $width; $glow.Height = $ah; $glow.RadiusX = 4.0; $glow.RadiusY = 4.0
  $glow.Fill = Convert-Brush $colorHex 175

  $core = New-Object System.Windows.Shapes.Rectangle
  $core.Width = [Math]::Max(4.0, $width * 0.36); $core.Height = $ah
  $core.Fill = [System.Windows.Media.Brushes]::White
  $core.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Center

  [void]$grid.Children.Add($glow)
  [void]$grid.Children.Add($core)
  [System.Windows.Controls.Canvas]::SetLeft($grid, $x - ($width * 0.5))
  [System.Windows.Controls.Canvas]::SetTop($grid, 0.0)
  [void]$fxLayer.Children.Add($grid)
  [void]$state.Pillars.Add(@{ Node=$grid; BaseW=$width; CenterX=$x; Age=0.0; MaxAge=0.36 })
}

function Spawn-OrbVolley([double]$startX, [double]$endX, [double]$baseY, [string]$colorHex) {
  while ($state.Orbs.Count -ge 6) {
    $old = $state.Orbs[0]
    [void]$fxLayer.Children.Remove($old.Node)
    $state.Orbs.RemoveAt(0)
  }
  $offsets = @(-12.0, 0.0, 10.0)
  for ($k = 0; $k -lt 3; $k++) {
    $el = New-Object System.Windows.Shapes.Ellipse
    $el.Width = 10.0; $el.Height = 10.0
    $el.Fill = [System.Windows.Media.Brushes]::White
    $el.Stroke = Convert-Brush $colorHex 245
    $el.StrokeThickness = 2.4
    $el.IsHitTestVisible = $false
    $sy = $baseY + $offsets[$k]
    $ey = $baseY + ($offsets[$k] * 0.3)
    [System.Windows.Controls.Canvas]::SetLeft($el, $startX - 5.0)
    [System.Windows.Controls.Canvas]::SetTop($el, $sy - 5.0)
    [void]$fxLayer.Children.Add($el)
    [void]$state.Orbs.Add(@{ Node=$el; StartX=$startX; EndX=$endX; StartY=$sy; EndY=$ey; Age=(-0.05 * $k); MaxAge=0.34 })
  }
}

function Spawn-JudgementSlashes {
  $aw = $state.ArenaW; $ah = $state.ArenaH
  Spawn-SlashLine ($aw * 0.08) ($ah * 0.20) ($aw * 0.92) ($ah * 0.72) "#FF3B5C"
  Spawn-SlashLine ($aw * 0.12) ($ah * 0.82) ($aw * 0.88) ($ah * 0.18) "#00E5FF"
  Spawn-SlashLine ($aw * 0.25) ($ah * 0.10) ($aw * 0.75) ($ah * 0.90) $state.Secondary
  Spawn-SlashLine ($aw * 0.06) ($ah * 0.54) ($aw * 0.94) ($ah * 0.44) "#00E5FF"
  Spawn-SlashLine ($aw * 0.22) ($ah * 0.88) ($aw * 0.80) ($ah * 0.26) "#FF3B5C"
}

function Spawn-AwakenedAura {
  $aw = $state.ArenaW; $ah = $state.ArenaH; $sz = $state.SpriteSize
  $footY = $ah - 8.0
  $kx = ($aw * $state.KuroXNorm) + (($state.Rng.NextDouble() - 0.5) * ($sz * 0.42))
  $gx = ($aw * $state.KageXNorm) + (($state.Rng.NextDouble() - 0.5) * ($sz * 0.42))
  $ky = $footY - ($state.Rng.NextDouble() * $sz * 0.65)
  $gy = $footY - ($state.Rng.NextDouble() * $sz * 0.65)
  foreach ($pair in @(@($kx, $ky, "#FF3B5C"), @($gx, $gy, "#00E5FF"))) {
    if ($state.Particles.Count -ge 34) { break }
    $r = New-Object System.Windows.Shapes.Rectangle
    $r.Width = 2.6; $r.Height = 3.2
    $r.Fill = Convert-Brush $pair[2] 235
    $r.IsHitTestVisible = $false
    [System.Windows.Controls.Canvas]::SetLeft($r, $pair[0])
    [System.Windows.Controls.Canvas]::SetTop($r, $pair[1])
    [void]$fxLayer.Children.Add($r)
    [void]$state.Particles.Add(@{ Node=$r; X=$pair[0]; Y=$pair[1]; VX=0.0; VY=-46.0; Gravity=-20.0; Age=0.0; MaxAge=0.28 })
  }
}

function Apply-StepEffects($step) {
  $aw = $state.ArenaW
  $ah = $state.ArenaH
  $sz = $state.SpriteSize
  $scale = $sz / 96.0
  $footY = $ah - 7.0
  $midX = $aw * (Get-StepVal $step "vx" 0.5)
  $midY = $ah - ($sz * 0.52) + ((Get-StepVal $step "vy" 0.0) * $scale)

  $hs = [double](Get-StepVal $step "hitstop" 0.0)
  $sh = [double](Get-StepVal $step "shake" 0.0)
  if ($hs -gt 0.0 -or $sh -gt 0.0) { Trigger-Impact $hs $sh }

  $sp = [string](Get-StepVal $step "sparks" "")
  if ($sp -eq "gold") {
    Spawn-Sparks $midX $midY 11 $state.Secondary 125.0
  } elseif ($sp -eq "cyan") {
    Spawn-Sparks $midX $midY 9 "#00E5FF" 115.0
  } elseif ($sp -eq "crimson") {
    Spawn-Sparks $midX $midY 11 $state.Fill 130.0
  } elseif ($sp -eq "charge") {
    Spawn-Sparks ($aw * 0.27) ($footY - $sz * 0.35) 3 $state.Secondary 45.0
    Spawn-Sparks ($aw * 0.73) ($footY - $sz * 0.35) 3 "#00E5FF" 45.0
  }

  $ring = [string](Get-StepVal $step "ring" "")
  if ($ring -eq "gold") {
    Spawn-ShockwaveRing $midX $midY $state.Secondary
  } elseif ($ring -eq "cyan") {
    Spawn-ShockwaveRing $midX $midY "#00E5FF"
  } elseif ($ring -eq "crimson") {
    Spawn-ShockwaveRing $midX $midY $state.Fill
  }

  $dst = [string](Get-StepVal $step "dust" "")
  if ($dst -eq "kuro" -or $dst -eq "both") {
    Spawn-Dust ($aw * $state.KuroXNorm) $footY -1 4
  }
  if ($dst -eq "kage" -or $dst -eq "both") {
    Spawn-Dust ($aw * $state.KageXNorm) $footY 1 4
  }

  $sl = [string](Get-StepVal $step "slash" "")
  if ($sl -eq "horiz") {
    Spawn-SlashLine ($aw * 0.06) ($ah * 0.50) ($aw * 0.94) ($ah * 0.48) $state.Fill
  } elseif ($sl -eq "diag") {
    Spawn-SlashLine ($aw * 0.22) ($ah * 0.14) ($aw * 0.78) ($ah * 0.84) $state.Secondary
  } elseif ($sl -eq "diag2") {
    Spawn-SlashLine ($aw * 0.25) ($ah * 0.82) ($aw * 0.75) ($ah * 0.16) $state.Fill
  }

  $gh = [string](Get-StepVal $step "ghost" "")
  $baseY = $ah - $sz - 4.0
  $curKuro = if ($state.Stage -ge 3) { $kuroStage3Frames } elseif ($state.Stage -eq 2) { $kuroAwakenedFrames } else { $kuroFrames }
  $curKage = if ($state.Stage -ge 3) { $kageStage3Frames } elseif ($state.Stage -eq 2) { $kageAwakenedFrames } else { $kageFrames }
  if ($gh -eq "kuro" -or $gh -eq "both") {
    $kf = [int](Get-StepVal $step "kf" 0)
    if ($curKuro.Count -gt $kf) {
      Spawn-Afterimage $curKuro[$kf] (($aw * $state.KuroXNorm) - ($sz * 0.5)) ($baseY + $state.KuroYOff) $state.KuroFlip
    }
  }
  if ($gh -eq "kage" -or $gh -eq "both") {
    $gf = [int](Get-StepVal $step "gf" 0)
    if ($curKage.Count -gt $gf) {
      Spawn-Afterimage $curKage[$gf] (($aw * $state.KageXNorm) - ($sz * 0.5)) ($baseY + $state.KageYOff) $state.KageFlip
    }
  }

  $wv = [string](Get-StepVal $step "wave" "")
  $waveY = $ah - ($sz * 0.44)
  if ($wv -eq "crimson" -or $wv -eq "both") {
    Spawn-EnergyWave ($aw * ($state.KuroXNorm + 0.08)) ($aw * 0.72) $waveY 1 "#FF3B5C"
  }
  if ($wv -eq "cyan" -or $wv -eq "both") {
    Spawn-EnergyWave ($aw * ($state.KageXNorm - 0.08)) ($aw * 0.28) $waveY -1 "#00E5FF"
  }

  $bm = [string](Get-StepVal $step "beam" "")
  if ($bm -eq "clash") {
    Spawn-BeamClash 0.72 $false
  } elseif ($bm -eq "overdrive") {
    Spawn-BeamClash 0.74 $true
  }

  $pl = [string](Get-StepVal $step "pillar" "")
  $pw = $sz * 0.28
  if ($pl -eq "crimson" -or $pl -eq "both") {
    Spawn-EnergyPillar ($aw * $state.KuroXNorm) $pw "#FF3B5C"
  }
  if ($pl -eq "cyan" -or $pl -eq "both") {
    Spawn-EnergyPillar ($aw * $state.KageXNorm) $pw "#00E5FF"
  }

  $ob = [string](Get-StepVal $step "orb" "")
  if ($ob -eq "cyan") {
    Spawn-OrbVolley ($aw * $state.KageXNorm) ($aw * 0.24) ($ah - ($sz * 0.48)) "#00E5FF"
  } elseif ($ob -eq "crimson") {
    Spawn-OrbVolley ($aw * $state.KuroXNorm) ($aw * 0.76) ($ah - ($sz * 0.48)) "#FF3B5C"
  }

  $blt = [string](Get-StepVal $step "bolt" "")
  if ($blt -eq "cyan" -or $blt -eq "both") {
    Spawn-LightningBolt ($aw * 0.36) 2.0 ($ah - 6.0) "#00E5FF"
  }
  if ($blt -eq "crimson" -or $blt -eq "both") {
    Spawn-LightningBolt ($aw * 0.66) 2.0 ($ah - 6.0) "#FF3B5C"
  }

  if ([bool](Get-StepVal $step "judgement" $false)) {
    Spawn-JudgementSlashes
  }
}

function Start-CombatMove([string]$kind, [bool]$isAmbient) {
  if ($kind -eq "awaken") {
    $picked = "bankai_beam_clash"
  } elseif ($kind -eq "finalForm") {
    $picked = "celestial_eclipse_finisher"
  } else {
    $pool = switch ($kind) {
      "save"     { @("heavy_clash", "twin_blade_cyclone", "counter_parry_finisher", "crimson_getsuga_barrage") }
      "clash"    { @("iaijutsu_cross", "twin_blade_cyclone", "counter_parry_finisher", "heavy_clash", "crimson_getsuga_barrage") }
      "delete"   { @("counter_parry_finisher", "iaijutsu_cross", "kage_blitz_kuro_counter", "raijin_thunder_drop") }
      "terminal" { @("kage_blitz_kuro_counter", "flurry_exchange", "kuro_rush_kage_parry", "raijin_thunder_drop") }
      default    { @("kuro_rush_kage_parry", "kage_aerial_cleave", "flurry_exchange", "twin_blade_cyclone", "crimson_getsuga_barrage") }
    }
    if ($state.Stage -ge 3) { $pool = $stage3MoveNames }
    elseif ($state.Stage -eq 2) { $pool = $stage2MoveNames }
    elseif ($isAmbient) { $pool = $allMoveNames }

    $filtered = @()
    foreach ($m in $pool) {
      if ($m -ne $state.LastMove) { $filtered += $m }
    }
    if ($filtered.Count -eq 0) { $filtered = $pool }
    $picked = $filtered[$state.Rng.Next(0, $filtered.Count)]
  }

  $state.LastMove = $picked
  $state.CurrentMove = $picked
  $state.MoveActive = $true
  $state.MoveStepIdx = 0
  $state.StepTimer = 0.0
  $state.AmbientTimer = 0.0
  $state.AmbientInterval = if ($state.Stage -ge 3) { 2.0 + ($state.Rng.NextDouble() * 1.1) } elseif ($state.Stage -eq 2) { 2.5 + ($state.Rng.NextDouble() * 1.3) } else { 3.4 + ($state.Rng.NextDouble() * 2.0) }
  $script:stepStart = @{ kx = $state.KuroXNorm; ky = $state.KuroYOff; gx = $state.KageXNorm; gy = $state.KageYOff }
  $steps = $combatMoves[$picked]
  if ($steps.Count -gt 0) {
    Apply-StepEffects $steps[0]
  }
}

function Start-Awakening {
  $state.Stage = 2
  $state.StageTimer = 10.0
  $state.Combo = 0
  Update-FloorBrush
  $aw = $state.ArenaW; $ah = $state.ArenaH; $cy = $ah - ($state.SpriteSize * 0.45)
  Spawn-ShockwaveRing ($aw * 0.27) $cy "#FF3B5C"
  Spawn-ShockwaveRing ($aw * 0.73) $cy "#00E5FF"
  Spawn-LightningBolt ($aw * 0.27) 2.0 ($ah - 6.0) "#FF3B5C"
  Spawn-LightningBolt ($aw * 0.73) 2.0 ($ah - 6.0) "#00E5FF"
  if ($state.UiMotion) {
    Spawn-CornerSpeedlines $state.Secondary
    Spawn-BorderPulse $state.Fill
  }
  Trigger-Impact 0.08 6.5
  Start-CombatMove "awaken" $false
}

function Start-Stage3 {
  $state.Stage = 3
  $state.StageTimer = 12.0
  $state.Combo = 0
  Update-FloorBrush
  $aw = $state.ArenaW; $ah = $state.ArenaH; $cy = $ah - ($state.SpriteSize * 0.48)
  $pw = $state.SpriteSize * 0.34
  Spawn-EnergyPillar ($aw * 0.24) $pw "#FF3B5C"
  Spawn-EnergyPillar ($aw * 0.76) $pw "#00E5FF"
  Spawn-ShockwaveRing ($aw * 0.24) $cy "#FFD166"
  Spawn-ShockwaveRing ($aw * 0.76) $cy "#00E5FF"
  Spawn-JudgementSlashes
  if ($state.UiMotion) {
    Spawn-CornerSpeedlines $state.Fill
    Spawn-TabSweep $state.Secondary
    Spawn-BorderPulse $state.Secondary
  }
  Trigger-Impact 0.09 7.5
  Start-CombatMove "finalForm" $false
}

function Spawn-TabSweep([string]$accentHex) {
  while ($state.TabSweeps.Count -ge 2) {
    $old = $state.TabSweeps[0]
    [void]$uiFxCanvas.Children.Remove($old.Node)
    $state.TabSweeps.RemoveAt(0)
  }
  if ($state.SidebarSide -eq "right") {
    $startX = 12.0
    $endX = [Math]::Max($startX + 40.0, $state.WinW - 360.0)
  } else {
    $startX = if ($state.WinW -gt 480.0) { 240.0 } else { 12.0 }
    $endX = [Math]::Max($startX + 40.0, $state.WinW - 140.0)
  }
  $grid = New-Object System.Windows.Controls.Grid
  $grid.Width = 120.0
  $grid.Height = 4.0
  $grid.IsHitTestVisible = $false

  $glow = New-Object System.Windows.Shapes.Rectangle
  $glow.Width = 120.0; $glow.Height = 3.0
  $glow.Fill = Convert-Brush $accentHex 215
  $glow.VerticalAlignment = [System.Windows.VerticalAlignment]::Center

  $core = New-Object System.Windows.Shapes.Rectangle
  $core.Width = 96.0; $core.Height = 1.2
  $core.Fill = [System.Windows.Media.Brushes]::White
  $core.HorizontalAlignment = [System.Windows.HorizontalAlignment]::Right
  $core.VerticalAlignment = [System.Windows.VerticalAlignment]::Center

  [void]$grid.Children.Add($glow)
  [void]$grid.Children.Add($core)
  [System.Windows.Controls.Canvas]::SetLeft($grid, $startX)
  [System.Windows.Controls.Canvas]::SetTop($grid, 40.0)
  [void]$uiFxCanvas.Children.Add($grid)
  [void]$state.TabSweeps.Add(@{ Node=$grid; StartX=$startX; EndX=$endX; Age=0.0; MaxAge=0.34 })
}

function Spawn-CornerSpeedlines([string]$accentHex) {
  while ($state.CornerFlashes.Count -ge 1) {
    $old = $state.CornerFlashes[0]
    [void]$uiFxCanvas.Children.Remove($old.Node)
    $state.CornerFlashes.RemoveAt(0)
  }
  $w = [Math]::Max(320.0, $state.WinW)
  $h = [Math]::Max(240.0, $state.WinH)
  $box = New-Object System.Windows.Controls.Canvas
  $box.Width = $w; $box.Height = $h
  $box.IsHitTestVisible = $false

  $corners = @(
    @(0.0, 0.0, 1.0, 1.0),
    @($w, 0.0, -1.0, 1.0),
    @(0.0, $h, 1.0, -1.0),
    @($w, $h, -1.0, -1.0)
  )
  $rays = @(
    @(10.0, 4.0, 56.0, 22.0),
    @(6.0, 14.0, 42.0, 44.0),
    @(4.0, 10.0, 20.0, 58.0)
  )
  foreach ($c in $corners) {
    for ($r = 0; $r -lt $rays.Count; $r++) {
      $ray = $rays[$r]
      $ln = New-Object System.Windows.Shapes.Line
      $ln.X1 = $c[0] + ($c[2] * $ray[0])
      $ln.Y1 = $c[1] + ($c[3] * $ray[1])
      $ln.X2 = $c[0] + ($c[2] * $ray[2])
      $ln.Y2 = $c[1] + ($c[3] * $ray[3])
      $ln.Stroke = if ($r -eq 1) { [System.Windows.Media.Brushes]::White } else { Convert-Brush $accentHex 225 }
      $ln.StrokeThickness = if ($r -eq 1) { 1.4 } else { 2.0 }
      $ln.StrokeStartLineCap = [System.Windows.Media.PenLineCap]::Round
      $ln.StrokeEndLineCap = [System.Windows.Media.PenLineCap]::Round
      $ln.IsHitTestVisible = $false
      [void]$box.Children.Add($ln)
    }
  }
  [void]$uiFxCanvas.Children.Add($box)
  [void]$state.CornerFlashes.Add(@{ Node=$box; Age=0.0; MaxAge=0.34 })
}

function Get-ArenaBurstAnchor {
  $bx = $state.DuelX + $state.ArenaW * 0.5
  $by = if ($state.Position -eq "top-bar") {
    $state.DuelY + $state.ArenaH + 22.0
  } else {
    [Math]::Max(34.0, $state.DuelY - 12.0)
  }
  return @($bx, $by)
}

function Add-CombatCharge([int]$gain, [bool]$fromSilentTyping = $false) {
  $autoStage = 0
  $state.Combo = $state.Combo + $gain
  if ($state.Stage -ge 3) {
    $state.StageTimer = [Math]::Min(15.0, $state.StageTimer + 1.5)
    if ($fromSilentTyping -and -not $state.MoveActive) {
      Start-CombatMove "ambient" $false
    }
  } elseif ($state.Stage -eq 2) {
    if ($state.Combo -ge 8) {
      $autoStage = 3
      Start-Stage3
    } else {
      $state.StageTimer = [Math]::Min(15.0, $state.StageTimer + 1.2)
      Update-FloorBrush
    }
  } else {
    if ($state.Combo -ge 8) {
      $autoStage = 2
      Start-Awakening
    } else {
      Update-FloorBrush
      if ($fromSilentTyping -and -not $state.MoveActive -and ($state.Combo % 2 -eq 0)) {
        Start-CombatMove "ambient" $false
      }
    }
  }

  if ($fromSilentTyping -and $autoStage -gt 0) {
    $pos = Get-ArenaBurstAnchor
    if ($autoStage -eq 3) {
      Add-KatakanaBurst "$([char]0x6975)$([char]0x9650)!!" "STAGE 3" $pos[0] $pos[1] "finalForm"
    } else {
      Add-KatakanaBurst "$([char]0x899A)$([char]0x9192)!!" "STAGE 2" $pos[0] $pos[1] "awaken"
    }
  }
  return $autoStage
}

function Invoke-MangaAction([string]$kind, [string]$sfx, [string]$tag) {
  $autoStage = 0
  if ($kind -eq "finalForm") {
    Start-Stage3
  } elseif ($kind -eq "awaken") {
    Start-Awakening
  } else {
    $gain = switch ($kind) {
      "clash"  { 4 }
      "save"   { 3 }
      "paste"  { 2 }
      "delete" { 2 }
      default  { 1 }
    }
    $autoStage = Add-CombatCharge $gain $false
    if ($autoStage -eq 0) {
      Start-CombatMove $kind $false
    }
  }

  if ($state.UiMotion) {
    if ($kind -eq "file") {
      Spawn-TabSweep $state.Fill
    } elseif ($kind -eq "save" -or $kind -eq "clash" -or $kind -eq "awaken" -or $kind -eq "finalForm") {
      Spawn-CornerSpeedlines $state.Secondary
      Spawn-TabSweep $state.Secondary
      $pulseColor = if ($kind -eq "save") { $state.Secondary } else { $state.Fill }
      Spawn-BorderPulse $pulseColor
    } elseif ($kind -eq "delete" -or $kind -eq "terminal") {
      Spawn-CornerSpeedlines $state.Fill
    }
  }

  if ($autoStage -eq 3) {
    $sfx = "$([char]0x6975)$([char]0x9650)!!"
    $tag = "STAGE 3"
  } elseif ($autoStage -eq 2) {
    $sfx = "$([char]0x899A)$([char]0x9192)!!"
    $tag = "STAGE 2"
  }

  # Default fallback anchor near the combat arena (below arena when at top-bar, above otherwise)
  $arenaPos = Get-ArenaBurstAnchor
  $bx = $arenaPos[0]
  $by = $arenaPos[1]

  # Place Katakana burst near real cursor when clicking outer IDE chrome (left/right sidebar, tabs, bottom panel; never mid-code)
  if ($kind -eq "file" -or $kind -eq "terminal") {
    $pt = New-Object KuroStackWin32+POINT
    if ([KuroStackWin32]::GetCursorPos([ref]$pt)) {
      $cx = ($pt.X / $state.DpiX) - $window.Left
      $cy = ($pt.Y / $state.DpiY) - $window.Top
      $inWindow = ($cx -ge 0 -and $cx -le $state.WinW -and $cy -ge 0 -and $cy -le $state.WinH)
      if ($inWindow) {
        $leftZone = if ($state.SidebarSide -eq "left") { [Math]::Min(440.0, $state.WinW * 0.36) } else { [Math]::Min(360.0, $state.WinW * 0.30) }
        $rightZone = if ($state.SidebarSide -eq "right") { [Math]::Min(440.0, $state.WinW * 0.36) } else { [Math]::Min(360.0, $state.WinW * 0.30) }
        $inLeftSidebar = ($cx -lt $leftZone)
        $inRightSidebar = ($cx -gt ($state.WinW - $rightZone))
        $inTopChrome = ($cy -lt 115.0)
        $inBottomChrome = ($cy -gt ($state.WinH - 280.0))
        if ($inLeftSidebar -or $inRightSidebar -or $inTopChrome -or $inBottomChrome) {
          if ($inRightSidebar -and -not $inLeftSidebar) {
            $bx = $cx - 48.0
            $by = $cy - 10.0
          } elseif ($inTopChrome -and -not $inLeftSidebar -and -not $inRightSidebar) {
            $bx = $cx + 24.0
            $by = [Math]::Max(48.0, $cy + 24.0)
          } else {
            $bx = $cx + 28.0
            $by = $cy - 10.0
          }
        }
      }
    }
  }

  Add-KatakanaBurst $sfx $tag $bx $by $kind
}

$window.Add_SourceInitialized({
  $script:hwnd = (New-Object System.Windows.Interop.WindowInteropHelper($window)).Handle
  $exStyle = [KuroStackWin32]::GetWindowLong($script:hwnd, [KuroStackWin32]::GWL_EXSTYLE)
  $newStyle = $exStyle -bor [KuroStackWin32]::WS_EX_TRANSPARENT -bor [KuroStackWin32]::WS_EX_TOOLWINDOW -bor [KuroStackWin32]::WS_EX_NOACTIVATE
  [void][KuroStackWin32]::SetWindowLong($script:hwnd, [KuroStackWin32]::GWL_EXSTYLE, $newStyle)
  $swpFlags = [KuroStackWin32]::SWP_NOMOVE -bor [KuroStackWin32]::SWP_NOSIZE -bor [KuroStackWin32]::SWP_NOACTIVATE -bor [KuroStackWin32]::SWP_SHOWWINDOW
  [void][KuroStackWin32]::SetWindowPos($script:hwnd, [KuroStackWin32]::HWND_TOPMOST, 0, 0, 0, 0, $swpFlags)

  $src = [System.Windows.PresentationSource]::FromVisual($window)
  if ($src -and $src.CompositionTarget) {
    $m = $src.CompositionTarget.TransformFromDevice
    $state.DpiX = 1.0 / $m.M11
    $state.DpiY = 1.0 / $m.M22
  }
  if ($kuroFrames.Count -gt 0) { $kuroImg.Source = $kuroFrames[0] }
  if ($kageFrames.Count -gt 0) { $kageImg.Source = $kageFrames[0] }
  Update-FloorBrush
  Update-ArenaLayout
  [Console]::Out.WriteLine("READY frames=$($kuroFrames.Count),$($kageFrames.Count),$($vfxFrames.Count)")
})

$jsonSer = New-Object System.Web.Script.Serialization.JavaScriptSerializer
[KuroStackStdin]::Start()

$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromMilliseconds(16)
$timer.Add_Tick({
  try {
    $line = $null
    while ([KuroStackStdin]::TryDequeue([ref]$line)) {
      $trimmed = $line.Trim()
      if ($trimmed) {
        try {
          $msg = $jsonSer.DeserializeObject($trimmed)
          if ($null -ne $msg) {
            $type = [string]$msg["type"]
            if ($type -eq "quit") {
              $timer.Stop()
              $window.Close()
              return
            } elseif ($type -eq "action") {
              $kind = if ($msg.ContainsKey("kind")) { [string]$msg["kind"] } else { "clash" }
              $sfx  = if ($msg.ContainsKey("sfx"))  { [string]$msg["sfx"] }  else { "$([char]0x30C9)$([char]0x30F3)!!" }
              $tag  = if ($msg.ContainsKey("tag"))  { [string]$msg["tag"] }  else { "" }
              Invoke-MangaAction $kind $sfx $tag
            } elseif ($type -eq "charge") {
              $amt = if ($msg.ContainsKey("amount")) { [int]$msg["amount"] } else { 1 }
              [void](Add-CombatCharge ([Math]::Max(1, $amt)) $true)
            } elseif ($type -eq "theme") {
              if ($msg.ContainsKey("fill")) { $state.Fill = [string]$msg["fill"] }
              if ($msg.ContainsKey("secondary")) { $state.Secondary = [string]$msg["secondary"] }
              if ($msg.ContainsKey("ink")) { $state.Ink = [string]$msg["ink"] }
              if ($msg.ContainsKey("paper")) { $state.Paper = [string]$msg["paper"] }
              Update-FloorBrush
            } elseif ($type -eq "position") {
              if ($msg.ContainsKey("position")) {
                $state.Position = [string]$msg["position"]
                Update-ArenaLayout
              }
            } elseif ($type -eq "sidebarSide") {
              if ($msg.ContainsKey("side")) {
                $side = [string]$msg["side"]
                $state.SidebarSide = if ($side -eq "right") { "right" } else { "left" }
                Update-ArenaLayout
              }
            } elseif ($type -eq "focus") {
              if ($msg.ContainsKey("focused")) {
                $state.HostFocused = [bool]$msg["focused"]
              }
            } elseif ($type -eq "uiMotion") {
              if ($msg.ContainsKey("enabled")) {
                $state.UiMotion = [bool]$msg["enabled"]
              }
            }
          }
        } catch {
          # Ignore malformed JSON lines on stdin
        }
      }
      $line = $null
    }

    if ([KuroStackStdin]::IsEof) {
      $timer.Stop()
      $window.Close()
      return
    }

    $now = [DateTime]::UtcNow
    $dt = [Math]::Min(0.05, [Math]::Max(0.001, ($now - $state.LastTick).TotalSeconds))
    $state.LastTick = $now

    if (-not $state.HostFocused) {
      Hide-Overlay
      return
    }

    # Track foreground IDE window
    $fg = [KuroStackWin32]::GetForegroundWindow()
    if ($fg -eq [IntPtr]::Zero -or [KuroStackWin32]::IsIconic($fg) -or -not [KuroStackWin32]::IsWindowVisible($fg)) {
      Hide-Overlay
      return
    }

    $proc = ([KuroStackWin32]::GetProcessName($fg)).ToLowerInvariant()
    $title = ([KuroStackWin32]::GetWindowTitle($fg)).ToLowerInvariant()
    $isIde = $false
    if ($script:hwnd -ne [IntPtr]::Zero -and $fg -eq $script:hwnd) {
      $isIde = $true
    }
    if (-not $isIde) {
      foreach ($name in $ideNames) {
        if ($proc -like "*$name*") { $isIde = $true; break }
      }
    }
    if (-not $isIde) {
      foreach ($hint in $ideTitleHints) {
        if ($title -like $hint) { $isIde = $true; break }
      }
    }

    if (-not $isIde) {
      Hide-Overlay
      return
    }

    if ($fg -ne [IntPtr]::Zero -and $fg -ne $script:hwnd -and $fg -ne $script:lastAttachedHwnd) {
      $script:lastAttachedHwnd = $fg
      [Console]::Out.WriteLine("ATTACHED proc=$proc title=$title")
    }

    $rect = New-Object KuroStackWin32+RECT
    if (-not [KuroStackWin32]::GetWindowRect($fg, [ref]$rect)) {
      Hide-Overlay
      return
    }
    $rawW = $rect.Right - $rect.Left
    $rawH = $rect.Bottom - $rect.Top
    if ($rawW -lt 200 -or $rawH -lt 150) {
      Hide-Overlay
      return
    }

    $newL = $rect.Left / $state.DpiX
    $newT = $rect.Top / $state.DpiY
    $newW = [Math]::Max(320.0, $rawW / $state.DpiX)
    $newH = [Math]::Max(240.0, $rawH / $state.DpiY)

    if ([Math]::Abs($window.Left - $newL) -gt 1 -or [Math]::Abs($window.Top - $newT) -gt 1 -or
        [Math]::Abs($state.WinW - $newW) -gt 1 -or [Math]::Abs($state.WinH - $newH) -gt 1) {
      $window.Left = $newL
      $window.Top = $newT
      $window.Width = $newW
      $window.Height = $newH
      $state.WinW = $newW
      $state.WinH = $newH
      Update-ArenaLayout
    }

    $becameVisible = $false
    if ($window.Visibility -ne [System.Windows.Visibility]::Visible) {
      $window.Visibility = [System.Windows.Visibility]::Visible
      $becameVisible = $true
    }
    $script:topmostTick++
    if ($script:hwnd -ne [IntPtr]::Zero -and ($becameVisible -or ($script:topmostTick % 60 -eq 0))) {
      $swpFlags = [KuroStackWin32]::SWP_NOMOVE -bor [KuroStackWin32]::SWP_NOSIZE -bor [KuroStackWin32]::SWP_NOACTIVATE
      if ($becameVisible) {
        $swpFlags = $swpFlags -bor [KuroStackWin32]::SWP_SHOWWINDOW
      }
      [void][KuroStackWin32]::SetWindowPos($script:hwnd, [KuroStackWin32]::HWND_TOPMOST, 0, 0, 0, 0, $swpFlags)
    }

    # Update screen shake transform
    if ($state.Shake -gt 0.1) {
      $arenaShakeTf.X = ($state.Rng.NextDouble() * 2.0 - 1.0) * $state.Shake
      $arenaShakeTf.Y = ($state.Rng.NextDouble() * 2.0 - 1.0) * ($state.Shake * 0.65)
      $state.Shake = $state.Shake * [Math]::Pow(0.02, $dt)
    } else {
      $state.Shake = 0.0
      $arenaShakeTf.X = 0.0
      $arenaShakeTf.Y = 0.0
    }

    # Update active VFX particles (sparks & dust)
    for ($i = $state.Particles.Count - 1; $i -ge 0; $i--) {
      $pt = $state.Particles[$i]
      $pt.Age += $dt
      if ($pt.Age -ge $pt.MaxAge) {
        [void]$fxLayer.Children.Remove($pt.Node)
        $state.Particles.RemoveAt($i)
        continue
      }
      $pt.VY += $pt.Gravity * $dt
      $pt.X += $pt.VX * $dt
      $pt.Y += $pt.VY * $dt
      $pt.Node.Opacity = [Math]::Max(0.0, 1.0 - ($pt.Age / $pt.MaxAge))
      [System.Windows.Controls.Canvas]::SetLeft($pt.Node, $pt.X)
      [System.Windows.Controls.Canvas]::SetTop($pt.Node, $pt.Y)
    }

    # Update motion afterimages
    for ($i = $state.Afterimages.Count - 1; $i -ge 0; $i--) {
      $gh = $state.Afterimages[$i]
      $gh.Age += $dt
      if ($gh.Age -ge $gh.MaxAge) {
        [void]$afterimageLayer.Children.Remove($gh.Node)
        $state.Afterimages.RemoveAt($i)
        continue
      }
      $gh.Node.Opacity = [Math]::Max(0.0, 0.42 * (1.0 - ($gh.Age / $gh.MaxAge)))
    }

    # Update anime slash flash lines
    for ($i = $state.SlashLines.Count - 1; $i -ge 0; $i--) {
      $sl = $state.SlashLines[$i]
      $sl.Age += $dt
      if ($sl.Age -ge $sl.MaxAge) {
        [void]$fxLayer.Children.Remove($sl.Glow)
        [void]$fxLayer.Children.Remove($sl.Core)
        $state.SlashLines.RemoveAt($i)
        continue
      }
      $op = [Math]::Max(0.0, 1.0 - ($sl.Age / $sl.MaxAge))
      $sl.Glow.Opacity = $op
      $sl.Core.Opacity = $op
    }

    # Animate sprites (hitstop freezes fighters momentarily on heavy impact)
    $sz = $state.SpriteSize
    $aw = $state.ArenaW
    $ah = $state.ArenaH
    $scale = $sz / 96.0
    $baseY = $ah - $sz - 4.0

    $curKuroFrames = if ($state.Stage -ge 3) { $kuroStage3Frames } elseif ($state.Stage -eq 2) { $kuroAwakenedFrames } else { $kuroFrames }
    $curKageFrames = if ($state.Stage -ge 3) { $kageStage3Frames } elseif ($state.Stage -eq 2) { $kageAwakenedFrames } else { $kageFrames }

    if ($state.Stage -ge 2) {
      $state.StageTimer -= $dt
      $state.AuraTimer += $dt
      $auraStep = if ($state.Stage -ge 3) { 0.12 } else { 0.18 }
      if ($state.AuraTimer -ge $auraStep) {
        $state.AuraTimer = 0.0
        Spawn-AwakenedAura
      }
      if ($state.StageTimer -le 0.0) {
        $state.Stage = 1
        $state.StageTimer = 0.0
        $state.Combo = 0
        Update-FloorBrush
        Spawn-Dust ($aw * $state.KuroXNorm) ($ah - 7.0) -1 4
        Spawn-Dust ($aw * $state.KageXNorm) ($ah - 7.0) 1 4
      }
    }

    if ($state.Hitstop -gt 0.0) {
      $state.Hitstop = [Math]::Max(0.0, $state.Hitstop - $dt)
    } else {
      $kf = $state.IdleFrame
      $gf = ($state.IdleFrame + 2) % 4
      $vf = -1
      $vxNorm = 0.5
      $vyOff = -4.0

      if ($state.MoveActive -and $combatMoves.ContainsKey($state.CurrentMove)) {
        $steps = $combatMoves[$state.CurrentMove]
        if ($state.MoveStepIdx -lt $steps.Count) {
          $step = $steps[$state.MoveStepIdx]
          $dur = [Math]::Max(0.02, [double]$step.dur)
          $state.StepTimer += $dt

          while ($state.StepTimer -ge $dur -and $state.MoveStepIdx -lt $steps.Count) {
            $state.StepTimer -= $dur
            $script:stepStart = @{
              kx = [double]$step.kx
              ky = [double]$step.ky
              gx = [double]$step.gx
              gy = [double]$step.gy
            }
            $state.MoveStepIdx += 1
            if ($state.MoveStepIdx -lt $steps.Count) {
              $step = $steps[$state.MoveStepIdx]
              $dur = [Math]::Max(0.02, [double]$step.dur)
              Apply-StepEffects $step
            }
          }

          if ($state.MoveStepIdx -ge $steps.Count) {
            $state.MoveActive = $false
            $state.KuroXNorm = 0.27; $state.KageXNorm = 0.73
            $state.KuroYOff = 0.0; $state.KageYOff = 0.0
            $state.KuroFlip = 1.0; $state.KageFlip = 1.0
            $kf = 0; $gf = 2; $vf = -1
          } else {
            $t = [Math]::Max(0.0, [Math]::Min(1.0, $state.StepTimer / $dur))
            $ease = 1.0 - [Math]::Pow(1.0 - $t, 2.0)
            $state.KuroXNorm = $script:stepStart.kx + (([double]$step.kx - $script:stepStart.kx) * $ease)
            $state.KuroYOff  = $script:stepStart.ky + (([double]$step.ky - $script:stepStart.ky) * $ease)
            $state.KageXNorm = $script:stepStart.gx + (([double]$step.gx - $script:stepStart.gx) * $ease)
            $state.KageYOff  = $script:stepStart.gy + (([double]$step.gy - $script:stepStart.gy) * $ease)
            $state.KuroFlip  = [double](Get-StepVal $step "kflip" 1.0)
            $state.KageFlip  = [double](Get-StepVal $step "gflip" 1.0)
            $kf = [int](Get-StepVal $step "kf" 0)
            $gf = [int](Get-StepVal $step "gf" 0)
            $vf = [int](Get-StepVal $step "vf" -1)
            $vxNorm = [double](Get-StepVal $step "vx" 0.5)
            $vyOff = [double](Get-StepVal $step "vy" -4.0)

            $state.AfterimageCooldown -= $dt
            if ($state.AfterimageCooldown -le 0.0 -and ($kf -eq 12 -or $kf -eq 13 -or $gf -eq 12 -or $gf -eq 13)) {
              $state.AfterimageCooldown = 0.045
              if (($kf -eq 12 -or $kf -eq 13) -and $curKuroFrames.Count -gt $kf) {
                Spawn-Afterimage $curKuroFrames[$kf] (($aw * $state.KuroXNorm) - ($sz * 0.5)) ($baseY + ($state.KuroYOff * $scale)) $state.KuroFlip
              }
              if (($gf -eq 12 -or $gf -eq 13) -and $curKageFrames.Count -gt $gf) {
                Spawn-Afterimage $curKageFrames[$gf] (($aw * $state.KageXNorm) - ($sz * 0.5)) ($baseY + ($state.KageYOff * $scale)) $state.KageFlip
              }
            }
          }
        } else {
          $state.MoveActive = $false
        }
      } else {
        $state.IdleTimer += $dt
        $state.IdlePhase += $dt * 2.2
        if ($state.IdleTimer -ge 0.16) {
          $state.IdleTimer = 0.0
          $state.IdleFrame = ($state.IdleFrame + 1) % 4
        }
        $sway = [Math]::Sin($state.IdlePhase) * 0.014
        $state.KuroXNorm = 0.27 + $sway
        $state.KageXNorm = 0.73 - $sway
        $state.KuroYOff = 0.0
        $state.KageYOff = 0.0
        $state.KuroFlip = 1.0
        $state.KageFlip = 1.0
        $kf = $state.IdleFrame
        $gf = ($state.IdleFrame + 2) % 4
        $vf = -1

        $state.AmbientTimer += $dt
        if ($state.AmbientTimer -ge $state.AmbientInterval) {
          Start-CombatMove "ambient" $true
        }
      }

      if ($curKuroFrames.Count -gt $kf) { $kuroImg.Source = $curKuroFrames[$kf] }
      if ($curKageFrames.Count -gt $gf) { $kageImg.Source = $curKageFrames[$gf] }

      $kuroFlipTf.ScaleX = $state.KuroFlip
      $kageFlipTf.ScaleX = $state.KageFlip
      $kuroX = ($aw * $state.KuroXNorm) - ($sz * 0.5)
      $kageX = ($aw * $state.KageXNorm) - ($sz * 0.5)
      [System.Windows.Controls.Canvas]::SetLeft($kuroImg, $kuroX)
      [System.Windows.Controls.Canvas]::SetTop($kuroImg, $baseY + ($state.KuroYOff * $scale))
      [System.Windows.Controls.Canvas]::SetLeft($kageImg, $kageX)
      [System.Windows.Controls.Canvas]::SetTop($kageImg, $baseY + ($state.KageYOff * $scale))

      if ($vf -ge 0 -and $vfxFrames.Count -gt $vf) {
        $vfxImg.Source = $vfxFrames[$vf]
        $vfxImg.Visibility = [System.Windows.Visibility]::Visible
        [System.Windows.Controls.Canvas]::SetLeft($vfxImg, ($aw * $vxNorm) - ($sz * 0.5))
        [System.Windows.Controls.Canvas]::SetTop($vfxImg, $baseY + ($vyOff * $scale))
      } else {
        $vfxImg.Visibility = [System.Windows.Visibility]::Hidden
      }
    }

    # Animate Katakana bursts
    for ($i = $state.Bursts.Count - 1; $i -ge 0; $i--) {
      $b = $state.Bursts[$i]
      $b.Age += $dt
      if ($b.Age -ge $b.MaxAge) {
        [void]$rootCanvas.Children.Remove($b.Root)
        $state.Bursts.RemoveAt($i)
        continue
      }
      $p = $b.Age / $b.MaxAge
      $sc = if ($p -lt 0.2) { 0.45 + ($p / 0.2) * 0.7 } elseif ($p -lt 0.4) { 1.15 - (($p - 0.2) / 0.2) * 0.15 } else { 1.0 }
      $op = if ($p -lt 0.15) { $p / 0.15 } elseif ($p -gt 0.7) { 1.0 - (($p - 0.7) / 0.3) } else { 1.0 }
      $b.Scale.ScaleX = $sc
      $b.Scale.ScaleY = $sc
      $b.Root.Opacity = [Math]::Max(0.0, [Math]::Min(1.0, $op))
      [System.Windows.Controls.Canvas]::SetTop($b.Root, $b.StartY - ($p * 14.0))
    }

    # Animate Tab-Bar Ink Sweeps
    for ($i = $state.TabSweeps.Count - 1; $i -ge 0; $i--) {
      $sw = $state.TabSweeps[$i]
      $sw.Age += $dt
      if ($sw.Age -ge $sw.MaxAge) {
        [void]$uiFxCanvas.Children.Remove($sw.Node)
        $state.TabSweeps.RemoveAt($i)
        continue
      }
      $p = $sw.Age / $sw.MaxAge
      $ease = 1.0 - [Math]::Pow(1.0 - $p, 2.0)
      $curX = $sw.StartX + (($sw.EndX - $sw.StartX) * $ease)
      $op = if ($p -lt 0.15) { $p / 0.15 } else { 1.0 - (($p - 0.15) / 0.85) }
      $sw.Node.Opacity = [Math]::Max(0.0, [Math]::Min(1.0, $op))
      [System.Windows.Controls.Canvas]::SetLeft($sw.Node, $curX)
    }

    # Animate 4-Corner Impact Speedlines
    for ($i = $state.CornerFlashes.Count - 1; $i -ge 0; $i--) {
      $cf = $state.CornerFlashes[$i]
      $cf.Age += $dt
      if ($cf.Age -ge $cf.MaxAge) {
        [void]$uiFxCanvas.Children.Remove($cf.Node)
        $state.CornerFlashes.RemoveAt($i)
        continue
      }
      $p = $cf.Age / $cf.MaxAge
      $op = if ($p -lt 0.2) { $p / 0.2 } else { 1.0 - (($p - 0.2) / 0.8) }
      $cf.Node.Opacity = [Math]::Max(0.0, [Math]::Min(1.0, $op))
    }

    # Animate Expanding Shockwave Rings
    for ($i = $state.Shockwaves.Count - 1; $i -ge 0; $i--) {
      $sw = $state.Shockwaves[$i]
      $sw.Age += $dt
      if ($sw.Age -ge $sw.MaxAge) {
        [void]$fxLayer.Children.Remove($sw.Node)
        $state.Shockwaves.RemoveAt($i)
        continue
      }
      $p = $sw.Age / $sw.MaxAge
      $ease = 1.0 - [Math]::Pow(1.0 - $p, 2.0)
      $d = 14.0 + (72.0 * $ease)
      $sw.Node.Width = $d
      $sw.Node.Height = $d
      $sw.Node.StrokeThickness = [Math]::Max(0.5, 3.2 - (2.7 * $p))
      $sw.Node.Opacity = [Math]::Max(0.0, 0.95 * (1.0 - $p))
      [System.Windows.Controls.Canvas]::SetLeft($sw.Node, $sw.CX - ($d * 0.5))
      [System.Windows.Controls.Canvas]::SetTop($sw.Node, $sw.CY - ($d * 0.5))
    }

    # Animate Energy Waves
    for ($i = $state.EnergyWaves.Count - 1; $i -ge 0; $i--) {
      $wv = $state.EnergyWaves[$i]
      $wv.Age += $dt
      if ($wv.Age -ge $wv.MaxAge) {
        [void]$fxLayer.Children.Remove($wv.Node)
        $state.EnergyWaves.RemoveAt($i)
        continue
      }
      $p = $wv.Age / $wv.MaxAge
      $ease = 1.0 - [Math]::Pow(1.0 - $p, 2.0)
      $curX = $wv.StartX + (($wv.EndX - $wv.StartX) * $ease)
      $wv.Node.Opacity = [Math]::Max(0.0, [Math]::Min(1.0, (1.0 - $p) * 1.25))
      [System.Windows.Controls.Canvas]::SetLeft($wv.Node, $curX - 9.0)
    }

    # Animate Beam Clash
    for ($i = $state.Beams.Count - 1; $i -ge 0; $i--) {
      $bm = $state.Beams[$i]
      $bm.Age += $dt
      if ($bm.Age -ge $bm.MaxAge) {
        [void]$fxLayer.Children.Remove($bm.Node)
        $state.Beams.RemoveAt($i)
        continue
      }
      $p = $bm.Age / $bm.MaxAge
      $wobble = [Math]::Sin($bm.Age * 45.0) * 3.0
      $baseOrb = if ($bm.ContainsKey("OrbBase")) { $bm.OrbBase } else { 16.0 }
      $orbSz = $baseOrb + ([Math]::Sin($bm.Age * 36.0) * 3.5)
      $bm.Orb.Width = $orbSz; $bm.Orb.Height = $orbSz
      [System.Windows.Controls.Canvas]::SetLeft($bm.Orb, $bm.MidX + $wobble - ($orbSz * 0.5))
      [System.Windows.Controls.Canvas]::SetTop($bm.Orb, $bm.BeamY - ($orbSz * 0.5))
      $bm.Node.Opacity = if ($p -lt 0.12) { $p / 0.12 } elseif ($p -gt 0.8) { (1.0 - $p) / 0.2 } else { 1.0 }
    }

    # Animate Stage 3 Vertical Energy Pillars
    for ($i = $state.Pillars.Count - 1; $i -ge 0; $i--) {
      $pl = $state.Pillars[$i]
      $pl.Age += $dt
      if ($pl.Age -ge $pl.MaxAge) {
        [void]$fxLayer.Children.Remove($pl.Node)
        $state.Pillars.RemoveAt($i)
        continue
      }
      $p = $pl.Age / $pl.MaxAge
      $curW = [Math]::Max(4.0, $pl.BaseW * (1.15 - $p * 0.65))
      $pl.Node.Width = $curW
      $pl.Node.Opacity = if ($p -lt 0.15) { $p / 0.15 } else { [Math]::Max(0.0, 1.0 - (($p - 0.15) / 0.85)) }
      [System.Windows.Controls.Canvas]::SetLeft($pl.Node, $pl.CenterX - ($curW * 0.5))
    }

    # Animate Stage 3 Thunder/Flame Orb Volley
    for ($i = $state.Orbs.Count - 1; $i -ge 0; $i--) {
      $ob = $state.Orbs[$i]
      $ob.Age += $dt
      if ($ob.Age -lt 0.0) {
        $ob.Node.Opacity = 0.0
        continue
      }
      if ($ob.Age -ge $ob.MaxAge) {
        [void]$fxLayer.Children.Remove($ob.Node)
        $state.Orbs.RemoveAt($i)
        continue
      }
      $p = $ob.Age / $ob.MaxAge
      $ease = 1.0 - [Math]::Pow(1.0 - $p, 2.0)
      $ox = $ob.StartX + (($ob.EndX - $ob.StartX) * $ease)
      $oy = $ob.StartY + (($ob.EndY - $ob.StartY) * $ease)
      $ob.Node.Opacity = if ($p -gt 0.78) { [Math]::Max(0.0, (1.0 - $p) / 0.22) } else { 1.0 }
      [System.Windows.Controls.Canvas]::SetLeft($ob.Node, $ox - 5.0)
      [System.Windows.Controls.Canvas]::SetTop($ob.Node, $oy - 5.0)
    }

    # Animate Sky Lightning Bolts
    for ($i = $state.Bolts.Count - 1; $i -ge 0; $i--) {
      $bl = $state.Bolts[$i]
      $bl.Age += $dt
      if ($bl.Age -ge $bl.MaxAge) {
        [void]$fxLayer.Children.Remove($bl.Glow)
        [void]$fxLayer.Children.Remove($bl.Core)
        $state.Bolts.RemoveAt($i)
        continue
      }
      $op = [Math]::Max(0.0, 1.0 - ($bl.Age / $bl.MaxAge))
      $bl.Glow.Opacity = $op
      $bl.Core.Opacity = $op
    }

    # Animate Outer IDE Border Pulse
    for ($i = $state.BorderPulses.Count - 1; $i -ge 0; $i--) {
      $bp = $state.BorderPulses[$i]
      $bp.Age += $dt
      if ($bp.Age -ge $bp.MaxAge) {
        [void]$uiFxCanvas.Children.Remove($bp.Node)
        $state.BorderPulses.RemoveAt($i)
        continue
      }
      $p = $bp.Age / $bp.MaxAge
      $op = if ($p -lt 0.15) { $p / 0.15 } else { 1.0 - (($p - 0.15) / 0.85) }
      $bp.Node.Opacity = [Math]::Max(0.0, [Math]::Min(1.0, $op * 0.85))
    }

    # Spawn & Animate Ambient Sparks/Embers
    $state.EmberTimer += $dt
    if ($state.EmberTimer -ge 0.65) {
      $state.EmberTimer = 0.0
      Spawn-AmbientEmber
    }
    for ($i = $state.Embers.Count - 1; $i -ge 0; $i--) {
      $em = $state.Embers[$i]
      $em.Age += $dt
      if ($em.Age -ge $em.MaxAge) {
        [void]$fxLayer.Children.Remove($em.Node)
        $state.Embers.RemoveAt($i)
        continue
      }
      $p = $em.Age / $em.MaxAge
      $em.X += $em.VX * $dt
      $em.Y += $em.VY * $dt
      $em.Node.Opacity = [Math]::Max(0.0, 0.50 * (1.0 - $p))
      [System.Windows.Controls.Canvas]::SetLeft($em.Node, $em.X)
      [System.Windows.Controls.Canvas]::SetTop($em.Node, $em.Y)
    }
  } catch {
    [Console]::Error.WriteLine("TICK_ERR: $($_.Exception.Message)")
  }
})
$timer.Start()

$app = New-Object System.Windows.Application
$app.Add_DispatcherUnhandledException({
  param($s, $e)
  [Console]::Error.WriteLine("WPF_ERR: $($e.Exception.Message)")
  $e.Handled = $true
})
[void]$app.Run($window)
