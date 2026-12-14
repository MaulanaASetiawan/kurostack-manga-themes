# KuroStack Theme - Manga Themes

<p><img src="assets/icon.png" width="96" height="96" alt="Logo KuroStack Theme" /></p>

Ekstensi tema gelap bertema manga oleh Kuro Kage untuk Antigravity IDE dan VS Code. Secara bawaan, tiga varian tema warna, 92 ikon Manga Ink SVG, badge Explorer, ticker Status Bar, smooth scrolling, dan overlay duel samurai Windows WPF berjalan langsung tanpa mengubah berkas instalasi IDE (`app.asar` atau `product.json`) dan tanpa izin Administrator. Animasi UI workbench lewat CSS (Layer 2) bersifat opsional dan dapat diaktifkan atau dibersihkan kembali kapan saja.

## Varian tema warna

![Tiga varian tema KuroStack](assets/media/themes-showcase.gif)

Ketiga tema memakai latar gelap dengan kontras teks dan sintaks minimal WCAG AA (`>= 4.5:1`), serta membedakan warna keyword, function, type atau class, string, number, variable, operator, dan komentar agar mudah dipindai:

- `KuroStack: Seinen Ink Dark` menggunakan latar tinta pekat (`#0F0F13`) dengan aksen crimson (`#FF3B5C`) dan emas (`#FFD166`).
- `KuroStack: Shonen Pop Dark` menggunakan latar indigo malam (`#0D1021`) dengan aksen kuning listrik dan cyan neon (`#00E5FF`).
- `KuroStack: Screentone Night` menggunakan latar hijau-arang (`#141A18`) dengan aksen matcha sage (`#7EE081`) dan persimmon (`#FF8C61`).

## Ikon file Manga Ink dan badge Explorer

![Ikon file Manga Ink dan badge Katakana Explorer](assets/media/manga-icons.gif)

Paket ikon `KuroStack: Manga Ink Icons` memuat 92 ikon SVG yang terdiri dari 20 jenis folder (40 ikon tertutup dan terbuka) dengan stempel Kanji Hanko, seperti `src`, `components`, `tests`, `assets`, `api`, `docs`, `config`, `scripts`, `hooks`, `utils`, `styles`, `public`, `types`, `dist`, `github`, `vscode`, dan `node_modules`. Terdapat juga 52 logo file tanpa kotak pembungkus (*borderless full-bleed*) agar terbaca tajam pada ukuran kecil: membedakan `.tsx` dan `.jsx`, serta mencakup JavaScript, TypeScript, Python, Rust, Go, Java, C/C++, C#, Vue, Svelte, Astro, Angular, Next.js, Vite, Tailwind, Sass, PHP, Ruby, Kotlin, Swift, Dart, Lua, GraphQL, Prisma, Docker, SQL, JSON, YAML, XML, SVG, Markdown, HTML, CSS, konfigurasi Git, lockfile, test/spec, `.vsix`, dan berkas media. Ketika Anda membuka file, menyimpan (`Ctrl+S`), melakukan paste blok kode, atau menghapus baris, badge Katakana dua huruf (`カチ`, `シュ`, `ドン`, `ズバ`) berkedip selama satu detik di sebelah nama file di Explorer.

## Duel samurai Aseprite (overlay Windows)

![Animasi duel samurai Kuro dan Kage](assets/media/samurai-duel-choreography.gif)

Dua petarung pixel-art `48x48` (`Kuro` dan `Kage`, masing-masing 14 frame per tahap evolusi untuk pose idle, crouch, lunge, slash, thrust, high-parry, recover, guard, recoil, dash, dan jump-slash, ditambah sprite efek VFX) melayang lewat jendela WPF transparan *click-through* di atas IDE pada Windows 10 dan Windows 11. Jendela overlay melacak posisi Antigravity IDE atau VS Code yang aktif dan otomatis bersembunyi saat IDE diminimize atau saat Anda berpindah ke aplikasi lain.

Tersedia 16 koreografi dan jurus dalam 3 tahap evolusi yang berputar tanpa mengulang jurus yang sama berturut-turut:

1. `kuro_rush_kage_parry`: Kuro melesat maju, Kage menangkis dengan percikan emas, lalu membalas hingga Kuro terpental mundur.
2. `kage_aerial_cleave`: Kage melompat tinggi dan menebas ke bawah ke arah pertahanan atas Kuro.
3. `iaijutsu_cross`: keduanya merendah lalu melintas bertukar sisi dengan kilatan horizontal, membeku sesaat membelakangi, memicu tebasan silang tertunda, lalu melompat balik ke sisi awal.
4. `flurry_exchange`: adu cepat tiga ketukan bergantian antara serangan dan tangkisan sebelum beradu di tengah.
5. `kage_blitz_kuro_counter`: Kage menerjang cepat sementara Kuro melompati serangan dan membalas tebasan menurun.
6. `heavy_clash`: bentrokan di tengah arena dengan jeda hentakan (hitstop `50-85 ms`), getar mikro, dan seluncuran mundur berdebu.
7. `twin_blade_cyclone`: keduanya melompat bersamaan dan beradu pedang di udara tepat di tengah layar.
8. `counter_parry_finisher`: Kuro menangkis serangan cepat Kage dengan shockwave cyan, lalu melesat melewatinya untuk tebasan penutup.
9. `crimson_getsuga_barrage`: adu gelombang tebasan sabit merah dan cyan dari jarak jauh.
10. `raijin_thunder_drop`: Kage melompat lalu menjatuhkan sambaran petir vertikal dari langit ke pertahanan Kuro.
11. Stage 2 Dual Awakening (`bankai_beam_clash` dan `asura_raijin_judgement`): saat combo mencapai `Combo >= 8` atau dipicu lewat `Trigger Dual Awakening`, Kuro berubah menjadi **Crimson Asura** dan Kage menjadi **Thunder Raijin** dengan adu beam energi serta tebasan dimensi beruntun.
12. Stage 3 Final Form (`susanoo_raijin_domain`, `oni_odachi_cataclysm`, `raijin_taiko_barrage`, dan `celestial_eclipse_finisher`): saat combo terus terisi di Stage 2 atau dipicu lewat `Trigger Final Form`, keduanya bertransformasi menjadi **Oni Warlord Kuro** (armor zirah, jubah api, topeng Oni, Odachi raksasa) melawan **Celestial Raijin Kage** (rambut petir putih-cyan, lingkaran drum Taiko melayang, jubah melayang, pedang petir ganda) dengan serangan pilar energi, rentetan bola petir, dan overdrive beam clash.

Saat Anda fokus mengetik di satu file saja, setiap sekitar 12 edit akan mengisi combo duel secara senyap di latar belakang tanpa memunculkan teks Katakana di atas baris kode, sehingga transformasi Stage 2 dan Stage 3 tetap bisa tercapai meski Anda tidak berpindah file. Jika aktivitas berhenti, Stage 2 otomatis kembali ke Stage 1 setelah idle 10 detik dan Stage 3 kembali ke normal setelah idle 12 detik, dengan batas perpanjangan aktif maksimal 15 detik.

Setiap benturan kuat memicu cincin shockwave mengembang, percikan logam bergravitasi, kepulan debu pijakan, bayangan kecepatan (afterimage), garis tebasan inti putih, dan bara api kecil di sekitar lantai duel. Lokasi arena bawaan berada di `top-bar` (toolbar atas) dan bisa dipindah ke `explorer-bottom` (bawah Explorer, otomatis mengikuti lokasi Primary Side Bar kiri atau kanan sesuai pengaturan `workbench.sideBar.location`), `bottom-right` (kanan bawah di atas Status Bar), atau `bottom-center` (tengah bawah).

## Efek Katakana dan animasi bingkai IDE (Layer 1)

![Burst Katakana, sapuan tab bar, dan speedlines sudut IDE](assets/media/katakana-sfx-and-motion.gif)

Seluruh efek berikut berjalan langsung sejak ekstensi dipasang tanpa ekstensi tambahan dan tanpa menghalangi area penulisan kode:

- Burst Katakana (`カチッ!`, `ゴゴゴ!`, `ドン!!`, `ズバッ!`) muncul di sekitar kursor saat Anda mengklik file Explorer (baik ketika sidebar berada di kiri maupun kanan), tab Chrome luar, atau Terminal, serta tepat di bawah arena duel `top-bar` atau di atas arena bawah ketika dipicu dari keyboard, sehingga tidak menutupi area penulisan kode.
- Pita tinta horizontal menyapu di baris Tab Bar atas (`Spawn-TabSweep`) saat membuka atau berpindah file.
- Speedlines manga dan kilatan bingkai tipis `2px` di pinggir luar jendela IDE (`Spawn-CornerSpeedlines` dan `Spawn-BorderPulse`) menyala singkat ketika Anda menyimpan, menghapus blok besar, membuka Terminal, atau memicu `Clash`.
- Ticker Status Bar di bagian bawah ikut menampilkan Katakana dan tag tipe file sementara.
- Perintah `KuroStack Manga: Apply Manga Preset` mengaktifkan gerak kursor mulus (`editor.cursorSmoothCaretAnimation: "on"`, `editor.cursorBlinking: "smooth"`) serta `smoothScrolling` di editor, daftar Explorer, dan Terminal.

## Animasi UI workbench lewat CSS (Layer 2 opsional)

Ekstensi ini memiliki injector CSS bawaan bertema KuroStack untuk mengaktifkan animasi DOM workbench IDE langsung tanpa ekstensi tambahan. Seluruh aturan otomatis berhenti ketika OS memakai `prefers-reduced-motion: reduce`.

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

Cara mengaktifkan Layer 2 (opsional, tanpa ekstensi tambahan):

1. Buka Command Palette (`Ctrl+Shift+P`), lalu jalankan `KuroStack Manga: Manga UI Animations (Enable / Disable / Restore)`.
2. Pilih `Enable Manga UI Animations (Built-in)`, lalu klik `Reload Window`.
3. Untuk mematikan atau mengembalikan kondisi awal, jalankan perintah yang sama lalu pilih `Disable Manga UI Animations` atau `Restore Original Workbench Backup`.

Detail soal izin UAC Windows dan peringatan bawaan IDE setelah mengaktifkan Layer 2 dijelaskan pada bagian di bawah ini.

## Keamanan, izin UAC, dan peringatan IDE

Berikut hal yang perlu Anda ketahui supaya jelas apa yang berjalan di perangkat Anda:

1. **Mode bawaan tanpa menyentuh file instalasi IDE**: Tema warna, 92 ikon Manga Ink, smooth caret dan scrolling bawaan, badge Explorer, ticker Status Bar, serta overlay duel samurai WPF tidak memodifikasi berkas instalasi Antigravity IDE maupun VS Code dan tidak meminta izin Administrator.
2. **Apa yang diubah saat Layer 2 diaktifkan**: Jika Anda memilih menyalakan `Enable Manga UI Animations (Built-in)`, ekstensi hanya menyisipkan satu blok `<style id="kurostack-manga-ui">` di antara penanda `<!-- KUROSTACK-MANGA-UI-START -->` dan `<!-- KUROSTACK-MANGA-UI-END -->` ke dalam berkas `workbench.esm.html` (atau `workbench.html`), sambil menyimpan salinan bersih asli ke `workbench.esm.html.kurostack.bak`. Ekstensi ini tidak mengubah `app.asar`, tidak memodifikasi checksum `product.json`, dan tidak mengirim data apa pun ke luar perangkat.
3. **Kenapa muncul prompt `Run as Administrator (UAC)` di Windows**: Prompt `"Folder instalasi IDE dilindungi Windows (Program Files). Jalankan dengan izin Administrator (UAC) sekarang?"` hanya muncul jika Antigravity IDE atau VS Code terpasang di `C:\Program Files\` dan Anda menjalankan Enable, Disable, atau Restore untuk Layer 2. Pengguna User Installer (`%LOCALAPPDATA%`) tidak akan melihat prompt ini. Skrip elevasi hanya berjalan setelah Anda mengklik tombol `Run as Administrator (UAC)`, dan hanya menyalin atau memulihkan berkas HTML workbench serta backup `.kurostack.bak`.
4. **Kenapa muncul peringatan `"Your Code installation appears to be corrupt. Please reinstall."`**: Setelah Layer 2 diaktifkan, Electron/VS Code mencocokkan checksum `workbench.esm.html` dengan daftar checksum di `product.json`. Karena ada satu blok `<style>` tambahan, IDE memunculkan banner ini sebagai pemeriksaan standar. Instalasi IDE Anda tidak rusak, dan ekstensi sengaja tidak memanipulasi `product.json` demi keamanan. Klik ikon **gerigi (Settings)** di sebelah tombol tutup `X`, lalu pilih **`Don't Show Again`** agar banner tidak muncul lagi (jangan hanya menekan `X`).
5. **Cara kembali bersih 100% dan perilaku saat IDE update**: Kapan saja Anda ingin mengembalikan UI ke kondisi semula, jalankan `KuroStack Manga: Manga UI Animations (Enable / Disable / Restore)`, pilih `Disable Manga UI Animations` (menghapus blok penanda KuroStack saja tanpa mengganggu modifikasi lain) atau `Restore Original Workbench Backup` (mengembalikan berkas asli dari `.kurostack.bak`), lalu klik `Reload Window`. Ketika Antigravity IDE atau VS Code memperbarui versi secara otomatis, berkas workbench kembali ke bawaan IDE sehingga Anda cukup menjalankan `Enable Manga UI Animations (Built-in)` lagi jika ingin mengaktifkannya kembali.

## Instalasi

### Dari Marketplace (Open VSX atau Visual Studio Marketplace)

1. Buka panel Extensions (`Ctrl+Shift+X`).
2. Cari `KuroStack Theme - Manga Themes` atau masukkan ID `maulanaasetiawan.kurostack-manga-theme` (tersedia di Open VSX untuk Antigravity IDE, Cursor, dan VSCodium, serta di Visual Studio Marketplace untuk VS Code).
3. Klik **Install**, lalu buka Command Palette (`Ctrl+Shift+P`), jalankan `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)`, dan pilih salah satu tema KuroStack.
4. Jika ingin mengaktifkan animasi DOM Layer 2, ikuti langkah pada bagian Layer 2 di atas.

### Instalasi manual lewat file `.vsix`

1. Buka panel Extensions (`Ctrl+Shift+X`).
2. Klik menu titik tiga (`...`) di kanan atas panel Extensions, lalu pilih `Install from VSIX...`.
3. Pilih berkas `.vsix` rilis terbaru (misalnya `kurostack-manga-theme-0.2.1.vsix` atau versi terbaru dari halaman Releases).
4. Jalankan `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)` dari Command Palette (`Ctrl+Shift+P`).

## Perintah

| Perintah | Fungsi |
| :--- | :--- |
| `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)` | Mengaktifkan varian tema pilihan, Manga Ink Icons, stack font coding, ligatures, smooth caret, dan smooth scrolling |
| `KuroStack Manga: Manga UI Animations (Enable / Disable / Restore)` | Mengaktifkan, menonaktifkan, atau memulihkan backup animasi CSS UI workbench bawaan KuroStack |
| `KuroStack Manga: Toggle Floating Overlay & SFX` | Menyalakan atau mematikan floating overlay dan efek Katakana |
| `KuroStack Manga: Move Floating Overlay Position` | Memindahkan posisi arena duel (`explorer-bottom`, `bottom-right`, `bottom-center`, `top-bar`) |
| `KuroStack Manga: Trigger Samurai Clash` | Memicu koreografi bentrokan katana secara langsung |
| `KuroStack Manga: Trigger Dual Awakening (Stage 2 Bankai)` | Memicu transformasi Stage 2 Kuro vs Kage plus adu Beam Clash |
| `KuroStack Manga: Trigger Final Form (Stage 3 Transcendent)` | Memicu transformasi penuh Stage 3 Oni Warlord vs Celestial Raijin dan jurus eksklusif |

## Pengaturan

| Setting | Default | Keterangan |
| :--- | :--- | :--- |
| `kurostackManga.overlay.enabled` | `true` | Aktifkan atau matikan floating samurai overlay (Windows) dan efek Katakana |
| `kurostackManga.overlay.position` | `"top-bar"` | Lokasi arena duel melayang di atas jendela IDE |
| `kurostackManga.overlay.statusBarSfx` | `true` | Tampilkan kilasan Katakana SFX di Status Bar bawah |
| `kurostackManga.overlay.explorerBadge` | `true` | Tampilkan badge Katakana 2 huruf sementara di samping file Explorer |
| `kurostackManga.overlay.uiMotion` | `true` | Aktifkan sapuan Tab Bar atas, speedlines 4 sudut, dan kilatan bingkai luar IDE |
| `kurostackManga.uiAnimations.focusDimming` | `false` | Redupkan split editor tidak aktif saat animasi UI bawaan KuroStack aktif |

## Kompatibilitas OS dan font

Floating Desktop Overlay WPF berjalan di Windows 10 dan Windows 11. Di macOS dan Linux, tema warna, Manga Ink Icons, badge Explorer, ticker Status Bar, smooth scrolling bawaan, serta injector CSS Layer 2 bawaan tetap berfungsi tanpa overlay WPF desktop. Perintah preset juga mengatur `editor.fontFamily` ke `'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace`, sehingga editor otomatis memakai fallback font lokal jika salah satunya belum terpasang.
