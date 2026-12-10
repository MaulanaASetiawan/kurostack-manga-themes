# KuroStack Theme - Manga Themes

Paket tema dark mode bertema manga oleh **Kuro Kage** untuk **Antigravity IDE** dan **VS Code**. Dibangun menggunakan API ekstensi resmi (`.vsix`) tanpa memodifikasi berkas instalasi IDE (`app.asar`) dan tanpa membuka port CDP.

## Fitur Utama

1. **3 Varian Color Theme Dark Mode Manga**
   - **KuroStack: Seinen Ink Dark**: latar tinta gelap pekat (`#0F0F13`) dengan aksen crimson dan emas.
   - **KuroStack: Shonen Pop Dark**: latar indigo malam (`#0D1021`) dengan aksen kuning listrik dan cyan neon bergaya komik aksi.
   - **KuroStack: Screentone Night**: latar hijau-arang malam (`#141A18`) dengan aksen matcha sage dan persimmon hangat untuk sesi coding panjang.
   - Setiap varian membedakan warna keyword, function, type/class, string, number, variable, property/parameter, operator, dan komentar secara tegas dengan rasio kontras WCAG AA (>= 4.5:1).
2. **KuroStack: Manga Ink Icons**
   - Paket ikon SVG kustom untuk file dan folder di Explorer dengan garis tinta tebal dan kode warna per bahasa.
3. **Comic VFX di Editor (API Resmi)**
   - Menampilkan animasi SVG tulisan onomatope Katakana Jepang di posisi kursor tanpa menggeser teks kode:
     - **Klik kursor**: `カチッ!`, `パチッ!`, `シュッ!`, `ポン!`
     - **Save (`Ctrl+S`)**: `ドン!!`, `バシッ!!`, `キラーン!`
     - **Paste / insert multi-baris**: `ドドド!`, `バーン!`, `ゴゴゴ!`
     - **Delete baris / blok**: `ズバッ!`, `ザクッ!`, `シュバッ!`
   - Warna VFX otomatis mengikuti tema KuroStack yang sedang aktif dan mendukung pengaturan `prefers-reduced-motion`.
   - Pengetikan karakter biasa dan navigasi keyboard tidak memicu VFX.

## Instalasi di Antigravity IDE

1. Buka panel **Extensions** (`Ctrl+Shift+X`).
2. Klik menu titik tiga (`...`) di kanan atas panel Extensions, lalu pilih **Install from VSIX...**.
3. Pilih berkas `kurostack-manga-theme-0.1.0.vsix`.
4. Buka Command Palette (`Ctrl+Shift+P`), jalankan **`KuroStack Manga: Apply Manga Preset`**, lalu pilih salah satu dari 3 tema.

## Perintah (Command Palette)

| Perintah | Fungsi |
| :--- | :--- |
| `KuroStack Manga: Apply Manga Preset (Theme + Icons + Font)` | Mengaktifkan tema KuroStack pilihan, Manga Ink Icons, stack font coding, ligatures, dan bracket colorization |
| `KuroStack Manga: Toggle Comic VFX` | Menyalakan atau mematikan animasi VFX editor secara instan |
| `KuroStack Manga: Preview Comic VFX` | Memutar contoh efek klik dan impact save di editor aktif |

## Pengaturan

| Setting | Default | Keterangan |
| :--- | :--- | :--- |
| `kurostackManga.vfx.enabled` | `true` | Aktifkan atau matikan seluruh Comic VFX |
| `kurostackManga.vfx.onClick` | `true` | VFX saat mengklik baris di editor |
| `kurostackManga.vfx.onSave` | `true` | VFX saat menyimpan file |
| `kurostackManga.vfx.onPaste` | `true` | VFX saat paste atau insert multi-baris |
| `kurostackManga.vfx.onDelete` | `true` | VFX saat menghapus baris atau blok teks |
| `kurostackManga.vfx.cooldownMs` | `180` | Jeda minimum antar-pemicu (50 sampai 2000 ms) |
| `kurostackManga.vfx.durationMs` | `550` | Durasi animasi VFX (250 sampai 1500 ms) |
| `kurostackManga.vfx.scale` | `1.0` | Skala ukuran VFX (0.6 sampai 1.8) |

## Catatan Ruang Lingkup & Font

- **Cakupan VFX**: Sesuai batasan API ekstensi VS Code resmi, VFX muncul di dalam area text editor saja (tidak pada klik sidebar, tab, atau menu luar editor).
- **Font Coding**: Perintah preset mengatur `editor.fontFamily` ke `'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace`. Pastikan salah satu font tersebut terpasang di sistem operasi Anda jika ingin menggunakannya; jika belum, editor memakai fallback yang tersedia.
