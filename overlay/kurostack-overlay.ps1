param(
  [string]$SpritesDir = "",
  [string]$Position = "explorer-bottom",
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
$vfxFrames  = Load-SpriteFrames (Join-Path $SpritesDir "manga-vfx.png") 48 48

$state = [hashtable]::Synchronized(@{
  Position = $Position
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
  AmbientTimer = 0.0
  AmbientInterval = 4.2
  Bursts = New-Object System.Collections.ArrayList
  Particles = New-Object System.Collections.ArrayList
  Afterimages = New-Object System.Collections.ArrayList
  SlashLines = New-Object System.Collections.ArrayList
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
}
$allMoveNames = @("kuro_rush_kage_parry", "kage_aerial_cleave", "iaijutsu_cross", "flurry_exchange", "kage_blitz_kuro_counter", "heavy_clash", "twin_blade_cyclone", "counter_parry_finisher")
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
      $state.DuelX = 54.0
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
  $clampedY = [Math]::Max(4.0, [Math]::Min($state.WinH - 68.0, $y - 32.0))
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
  while ($state.SlashLines.Count -ge 4) {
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
  if ($gh -eq "kuro" -or $gh -eq "both") {
    $kf = [int](Get-StepVal $step "kf" 0)
    if ($kuroFrames.Count -gt $kf) {
      Spawn-Afterimage $kuroFrames[$kf] (($aw * $state.KuroXNorm) - ($sz * 0.5)) ($baseY + $state.KuroYOff) $state.KuroFlip
    }
  }
  if ($gh -eq "kage" -or $gh -eq "both") {
    $gf = [int](Get-StepVal $step "gf" 0)
    if ($kageFrames.Count -gt $gf) {
      Spawn-Afterimage $kageFrames[$gf] (($aw * $state.KageXNorm) - ($sz * 0.5)) ($baseY + $state.KageYOff) $state.KageFlip
    }
  }
}

function Start-CombatMove([string]$kind, [bool]$isAmbient) {
  $pool = switch ($kind) {
    "save"     { @("heavy_clash", "twin_blade_cyclone", "counter_parry_finisher") }
    "clash"    { @("iaijutsu_cross", "twin_blade_cyclone", "counter_parry_finisher", "heavy_clash") }
    "delete"   { @("counter_parry_finisher", "iaijutsu_cross", "kage_blitz_kuro_counter") }
    "terminal" { @("kage_blitz_kuro_counter", "flurry_exchange", "kuro_rush_kage_parry") }
    default    { @("kuro_rush_kage_parry", "kage_aerial_cleave", "flurry_exchange", "twin_blade_cyclone") }
  }
  if ($isAmbient) { $pool = $allMoveNames }

  $filtered = @()
  foreach ($m in $pool) {
    if ($m -ne $state.LastMove) { $filtered += $m }
  }
  if ($filtered.Count -eq 0) { $filtered = $allMoveNames }
  $picked = $filtered[$state.Rng.Next(0, $filtered.Count)]

  $state.LastMove = $picked
  $state.CurrentMove = $picked
  $state.MoveActive = $true
  $state.MoveStepIdx = 0
  $state.StepTimer = 0.0
  $state.AmbientTimer = 0.0
  $state.AmbientInterval = 3.4 + ($state.Rng.NextDouble() * 2.0)
  $script:stepStart = @{ kx = $state.KuroXNorm; ky = $state.KuroYOff; gx = $state.KageXNorm; gy = $state.KageYOff }
  $steps = $combatMoves[$picked]
  if ($steps.Count -gt 0) {
    Apply-StepEffects $steps[0]
  }
}

function Spawn-TabSweep([string]$accentHex) {
  while ($state.TabSweeps.Count -ge 2) {
    $old = $state.TabSweeps[0]
    [void]$uiFxCanvas.Children.Remove($old.Node)
    $state.TabSweeps.RemoveAt(0)
  }
  $startX = if ($state.WinW -gt 480.0) { 240.0 } else { 12.0 }
  $endX = [Math]::Max($startX + 40.0, $state.WinW - 140.0)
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

function Invoke-MangaAction([string]$kind, [string]$sfx, [string]$tag) {
  Start-CombatMove $kind $false

  if ($state.UiMotion) {
    if ($kind -eq "file") {
      Spawn-TabSweep $state.Fill
    } elseif ($kind -eq "save" -or $kind -eq "clash") {
      Spawn-CornerSpeedlines $state.Secondary
      Spawn-TabSweep $state.Secondary
      $pulseColor = if ($kind -eq "save") { $state.Secondary } else { $state.Fill }
      Spawn-BorderPulse $pulseColor
    } elseif ($kind -eq "delete" -or $kind -eq "terminal") {
      Spawn-CornerSpeedlines $state.Fill
    }
  }

  # Place Katakana burst near real cursor ONLY when clicking outer IDE chrome (never mid-code)
  $bx = $state.DuelX + $state.ArenaW * 0.5
  $by = [Math]::Max(34.0, $state.DuelY - 12.0)

  if ($kind -eq "file" -or $kind -eq "terminal") {
    $pt = New-Object KuroStackWin32+POINT
    if ([KuroStackWin32]::GetCursorPos([ref]$pt)) {
      $cx = ($pt.X / $state.DpiX) - $window.Left
      $cy = ($pt.Y / $state.DpiY) - $window.Top
      $inSidebar = ($cx -ge 0 -and $cx -lt 340)
      $inTopChrome = ($cy -ge 0 -and $cy -lt 85)
      $inBottomChrome = ($cy -gt ($state.WinH - 260) -and $cy -le $state.WinH)
      if ($cx -ge 0 -and $cx -le $state.WinW -and ($inSidebar -or $inTopChrome -or $inBottomChrome)) {
        $bx = $cx + 28.0
        $by = $cy - 10.0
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
              if (($kf -eq 12 -or $kf -eq 13) -and $kuroFrames.Count -gt $kf) {
                Spawn-Afterimage $kuroFrames[$kf] (($aw * $state.KuroXNorm) - ($sz * 0.5)) ($baseY + ($state.KuroYOff * $scale)) $state.KuroFlip
              }
              if (($gf -eq 12 -or $gf -eq 13) -and $kageFrames.Count -gt $gf) {
                Spawn-Afterimage $kageFrames[$gf] (($aw * $state.KageXNorm) - ($sz * 0.5)) ($baseY + ($state.KageYOff * $scale)) $state.KageFlip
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

      if ($kuroFrames.Count -gt $kf) { $kuroImg.Source = $kuroFrames[$kf] }
      if ($kageFrames.Count -gt $gf) { $kageImg.Source = $kageFrames[$gf] }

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
