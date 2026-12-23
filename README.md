# Harvest Haven

Game web farming & ranch simulation (HTML + JavaScript, tanpa framework).

- `index.html` : game siap main, cukup file ini untuk deploy.
- `src/`       : kode sumber (angka tanaman, harga, dan durasi ada di `src/data.js`).
- `python3 build.py` : gabungkan `src/` menjadi `index.html`.
- `node test.js`     : uji logika game.

Jangan edit `index.html` langsung, karena akan ditimpa saat build.
