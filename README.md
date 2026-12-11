# KuroStack Theme - Manga Themes

<p><img src="assets/icon.png" width="96" height="96" alt="Logo KuroStack Theme" /></p>

Ekstensi tema gelap bertema manga oleh Kuro Kage untuk Antigravity IDE dan VS Code. Seluruh tema, paket ikon SVG, overlay desktop Windows WPF, dan stylesheet CSS dikemas sebagai paket `.vsix` standar tanpa mengubah berkas instalasi IDE (`app.asar`) atau membuka port debug.

## Varian tema warna

![Tiga varian tema KuroStack](assets/media/themes-showcase.gif)

Ketiga tema memakai latar gelap dengan kontras teks dan sintaks minimal WCAG AA (`>= 4.5:1`), serta membedakan warna keyword, function, type atau class, string, number, variable, operator, dan komentar agar mudah dipindai:

- `KuroStack: Seinen Ink Dark` menggunakan latar tinta pekat (`#0F0F13`) dengan aksen crimson (`#FF3B5C`) dan emas (`#FFD166`).
- `KuroStack: Shonen Pop Dark` menggunakan latar indigo malam (`#0D1021`) dengan aksen kuning listrik dan cyan neon (`#00E5FF`).
- `KuroStack: Screentone Night` menggunakan latar hijau-arang (`#141A18`) dengan aksen matcha sage (`#7EE081`) dan persimmon (`#FF8C61`).

## Ikon file Manga Ink dan badge Explorer

![Ikon file Manga Ink dan badge Katakana Explorer](assets/media/manga-icons.gif)

Paket ikon `KuroStack: Manga Ink Icons` mengganti ikon folder dan tipe file (seperti JS, TS, Python, JSON, Markdown, CSS, HTML, dan konfigurasi Git) dengan siluet bergaris tinta tebal. Ketika Anda membuka file, menyimpan (`Ctrl+S`), melakukan paste blok kode, atau menghapus baris, badge Katakana dua huruf (`カチ`, `シュ`, `ドン`, `ズバ`) berkedip selama satu detik di sebelah nama file di Explorer.

## Duel samurai Aseprite (overlay Windows)

![Animasi duel samurai Kuro dan Kage](assets/media/samurai-duel-choreography.gif)

Dua petarung pixel-art `48x48` (`Kuro` dan `Kage`, masing-masing 14 frame dengan pose idle, crouch, lunge, slash, thrust, high-parry, recover, guard, recoil, dash, dan jump-slash, ditambah 12 frame sprite efek VFX) melayang lewat jendela WPF transparan *click-through* di atas IDE pada Windows 10 dan Windows 11. Jendela overlay melacak posisi Antigravity IDE atau VS Code yang aktif dan otomatis bersembunyi saat IDE diminimize atau saat Anda berpindah ke aplikasi lain.

Delapan koreografi pertarungan berputar tanpa mengulang jurus yang sama berturut-turut:

1. `kuro_rush_kage_parry`: Kuro melesat maju, Kage menangkis dengan percikan emas, lalu membalas hingga Kuro terpental mundur.
2. `kage_aerial_cleave`: Kage melompat tinggi dan menebas ke bawah ke arah pertahanan atas Kuro.
3. `iaijutsu_cross`: keduanya merendah lalu melintas bertukar sisi dengan kilatan horizontal, membeku sesaat membelakangi, memicu tebasan silang tertunda, lalu melompat balik ke sisi awal.
4. `flurry_exchange`: adu cepat tiga ketukan bergantian antara serangan dan tangkisan sebelum beradu di tengah.
5. `kage_blitz_kuro_counter`: Kage menerjang cepat sementara Kuro melompati serangan dan membalas tebasan menurun.
6. `heavy_clash`: bentrokan di tengah arena dengan jeda hentakan (hitstop `50-85 ms`), getar mikro, dan seluncuran mundur berdebu.
7. `twin_blade_cyclone`: keduanya melompat bersamaan dan beradu pedang di udara tepat di tengah layar.
8. `counter_parry_finisher`: Kuro menangkis serangan cepat Kage dengan shockwave cyan, lalu melesat melewatinya untuk tebasan penutup.

Setiap benturan kuat memicu cincin shockwave mengembang, percikan logam bergravitasi, kepulan debu pijakan, bayangan kecepatan (afterimage), garis tebasan inti putih, dan bara api kecil yang mengapung di sekitar lantai duel. Lokasi arena bisa dipindah ke `explorer-bottom` (bawah Explorer), `bottom-right` (kanan bawah di atas Status Bar), `bottom-center` (tengah bawah), atau `top-bar` (toolbar atas).

## Efek Katakana dan animasi bingkai IDE (Layer 1)

![Burst Katakana, sapuan tab bar, dan speedlines sudut IDE](assets/media/katakana-sfx-and-motion.gif)

Seluruh efek berikut berjalan langsung sejak ekstensi dipasang tanpa ekstensi tambahan dan tanpa menghalangi area penulisan kode:

- Burst Katakana (`カチッ!`, `ゴゴゴ!`, `ドン!!`, `ズバッ!`) muncul di sekitar kursor saat Anda mengklik file Explorer, tab Chrome luar, atau Terminal, serta di atas arena duel ketika dipicu dari keyboard.
- Pita tinta horizontal menyapu di baris Tab Bar atas (`Spawn-TabSweep`) saat membuka atau berpindah file.
- Speedlines manga dan kilatan bingkai tipis `2px` di pinggir luar jendela IDE (`Spawn-CornerSpeedlines` dan `Spawn-BorderPulse`) menyala singkat ketika Anda menyimpan, menghapus blok besar, membuka Terminal, atau memicu `Clash`.
- Ticker Status Bar di bagian bawah ikut menampilkan Katakana dan tag tipe file sementara.
- Perintah `KuroStack Manga: Apply Manga Preset` mengaktifkan gerak kursor mulus (`editor.cursorSmoothCaretAnimation: "on"`, `editor.cursorBlinking: "smooth"`) serta `smoothScrolling` di editor, daftar Explorer, dan Terminal.

## Animasi UI workbench lewat CSS (Layer 2 opsional)

Ekstensi ini menulis berkas `kurostack-manga-ui.css` di folder `globalStorageUri` sesuai palet tema yang sedang dipakai agar elemen DOM workbench IDE ikut beranimasi tanpa memodifikasi `app.asar` secara langsung. Seluruh aturan otomatis berhenti ketika OS memakai `prefers-reduced-motion: reduce`.

### Command Palette

![Animasi Command Palette KuroStack](assets/media/css-command-palette.gif)

Saat `Ctrl+Shift+P` dibuka, kotak `.quick-input-widget` turun sambil membesar ringan dengan garis atas aksen tema `2px` dan bayangan tinta pekat.

### Tab editor

![Animasi Tab Editor KuroStack](assets/media/css-tabs.gif)

Tab baru masuk lewat `.tabs-container > .tab`, garis bawah tab aktif mengalirkan kilau gradien tiga warna (`kurostackSheen`), dan tombol tutup `x` membesar dengan warna aksen saat disorot kursor.

### Daftar aktif Explorer

![Animasi daftar aktif Explorer KuroStack](assets/media/css-active-explorer.gif)

Baris Explorer dan daftar sidebar bergeser `4px` ke kanan saat disorot atau dipilih dengan garis tepi aksen di sisi kiri, sementara panah folder berputar halus dan berubah warna saat hover.

### Kursor editor

![Animasi kursor editor KuroStack](assets/media/css-cursor.gif)

Kursor `.monaco-editor .cursor` meluncur `65ms` antar karakter maupun antar baris dengan pendar warna aksen tema.

### Smooth Mode (sidebar, panel, dan scrollbar)

![Animasi Smooth Mode KuroStack](assets/media/css-smooth-mode.gif)

Perubahan lebar sidebar, kemunculan panel bawah (Output atau Terminal), pembagian split view, serta tampilan scrollbar slider bergerak dengan kurva transisi yang selaras.

### Find bar dan popup

![Animasi Find bar, hover, dan autocomplete KuroStack](assets/media/css-find-and-popups.gif)

Panel pencarian `Ctrl+F` (`.find-widget.visible`) meluncur dari atas bersama kotak input aktif yang menyala, sementara hover dokumentasi, daftar autocomplete, dan menu konteks terbuka dengan gaya popup manga.

### Activity Bar, Command Center, Status Bar, dan notifikasi

![Animasi Activity Bar, Command Center, Status Bar, dan toast KuroStack](assets/media/css-activitybar-and-toasts.gif)

Ikon Activity Bar membesar dan berpendar saat disentuh kursor sambil memantul ketika aktif. Tombol Command Center di bilah judul berpendar saat hover, item Status Bar terangkat `-1px`, dan toast notifikasi atau kotak dialog meluncur masuk dari sisi kanan.

### Focus Dimming

![Animasi Focus Dimming KuroStack](assets/media/css-focus-dimming.gif)

Jika `kurostackManga.uiAnimations.focusDimming` diaktifkan, grup editor split yang tidak sedang fokus otomatis meredup ke `opacity: 0.78` supaya fokus mata tertuju ke panel kerja yang aktif.

Cara mengaktifkan Layer 2:

1. Pasang ekstensi pendamping `Custom UI Style` (`subframe7536.custom-ui-style`) dari panel Extensions.
2. Buka Command Palette (`Ctrl+Shift+P`), jalankan `KuroStack Manga: Setup Manga UI Animations (CSS)`, lalu pilih `Hubungkan ke Custom UI Style (DOM Chrome CSS)`.
3. Jalankan `Custom UI Style: Reload` untuk memuat stylesheet ke workbench IDE.

Karena `Custom UI Style` menyisipkan stylesheet luar ke workbench Electron, IDE dapat memunculkan peringatan instalasi rusak sekali setelah reload; pilih ikon gear lalu klik `Don't Show Again`. Jalankan ulang `Custom UI Style: Reload` setiap kali Antigravity IDE memperbarui versi, atau jalankan `Custom UI Style: Disable` untuk mematikannya kembali.

## Instalasi

1. Buka panel Extensions (`Ctrl+Shift+X`).
2. Klik menu titik tiga (`...`) di kanan atas panel Extensions, lalu pilih `Install from VSIX...`.
3. Pilih berkas `kurostack-manga-theme-0.1.1.vsix`.
4. Buka Command Palette (`Ctrl+Shift+P`), jalankan `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)`, lalu pilih salah satu tema KuroStack.
5. Jika ingin mengaktifkan animasi DOM Layer 2, ikuti langkah di bagian Layer 2 di atas.

## Perintah

| Perintah | Fungsi |
| :--- | :--- |
| `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)` | Mengaktifkan varian tema pilihan, Manga Ink Icons, stack font coding, ligatures, smooth caret, dan smooth scrolling |
| `KuroStack Manga: Setup Manga UI Animations (CSS)` | Menyiapkan `kurostack-manga-ui.css` bertema KuroStack dan menyambungkannya ke `Custom UI Style` atau `Custom CSS and JS Loader` |
| `KuroStack Manga: Toggle Floating Overlay & SFX` | Menyalakan atau mematikan floating overlay dan efek Katakana |
| `KuroStack Manga: Move Floating Overlay Position` | Memindahkan posisi arena duel (`explorer-bottom`, `bottom-right`, `bottom-center`, `top-bar`) |
| `KuroStack Manga: Trigger Samurai Clash` | Memicu koreografi bentrokan katana secara langsung |

## Pengaturan

| Setting | Default | Keterangan |
| :--- | :--- | :--- |
| `kurostackManga.overlay.enabled` | `true` | Aktifkan atau matikan floating samurai overlay (Windows) dan efek Katakana |
| `kurostackManga.overlay.position` | `"explorer-bottom"` | Lokasi arena duel melayang di atas jendela IDE |
| `kurostackManga.overlay.statusBarSfx` | `true` | Tampilkan kilasan Katakana SFX di Status Bar bawah |
| `kurostackManga.overlay.explorerBadge` | `true` | Tampilkan badge Katakana 2 huruf sementara di samping file Explorer |
| `kurostackManga.overlay.uiMotion` | `true` | Aktifkan sapuan Tab Bar atas, speedlines 4 sudut, dan kilatan bingkai luar IDE |
| `kurostackManga.uiAnimations.focusDimming` | `false` | Redupkan split editor tidak aktif pada `kurostack-manga-ui.css` |

## Kompatibilitas OS dan font

Floating Desktop Overlay WPF berjalan di Windows 10 dan Windows 11. Di macOS dan Linux, tema warna, Manga Ink Icons, badge Explorer, ticker Status Bar, smooth scrolling bawaan, serta generator CSS Layer 2 tetap berfungsi tanpa overlay WPF desktop. Perintah preset juga mengatur `editor.fontFamily` ke `'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace`, sehingga editor otomatis memakai fallback font lokal jika salah satunya belum terpasang.
