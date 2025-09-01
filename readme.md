Dokumentasi Nad.fun Trading Bot v2

Bot ini adalah alat trading yang dirancang untuk menjalankan operasi beli dan jual token secara manual serta strategi "jual semua" di berbagai dompet. Bot ini dibangun dengan arsitektur modular yang membuatnya mudah untuk dikonfigurasi dan diperluas.

1. Instalasi

Untuk memulai, pastikan Anda telah menginstal Node.js. Anda dapat menambahkan paket inti bot ke dalam proyek Anda dengan perintah berikut:
GitHub
```bash
npm install nad.fun-trade-v2
```


2. Konfigurasi

Semua operasi bot dikendalikan oleh objek konfigurasi. Anda dapat menentukannya di dalam file app.js seperti contoh yang telah Anda buat. Berikut adalah properti yang tersedia dalam objek konfigurasi:

rpcUrls: Wajib. Satu atau beberapa URL RPC yang dipisahkan koma. Bot akan memilih URL yang paling responsif.

privateKeys: Wajib. Satu atau beberapa private key yang dipisahkan koma. Bot akan menjalankan strategi pada semua dompet yang terdaftar.

tokenAddress: Alamat kontrak token yang akan ditrading. Diperlukan untuk strategi manual_buy dan manual_sell.

strategy: Wajib. Nama strategi yang akan dijalankan: manual_buy, manual_sell, atau sell_all.

amountMon: Jumlah koin utama jaringan (misalnya ETH, MON) yang akan digunakan untuk membeli token. Diperlukan untuk strategi manual_buy.

sellPercent: Persentase token yang akan dijual. Diperlukan untuk strategi manual_sell.

3. Strategi yang Tersedia

Bot ini mendukung tiga strategi utama, semuanya mendukung fungsionalitas multi-dompet (multi-wallet).

a. manual_buy

Strategi ini akan membeli sejumlah token yang ditentukan di semua dompet yang Anda sediakan. Bot akan secara otomatis mendeteksi apakah token berada di DEX atau Curve dan menjalankan transaksi yang sesuai.

b. manual_sell

Strategi ini akan menjual persentase token yang ditentukan di semua dompet. Sama seperti manual_buy, ia akan mendeteksi pasar yang tepat secara otomatis.

c. sell_all

Strategi ini akan menjual semua posisi token yang ada di semua dompet yang Anda daftarkan. Posisi token akan diambil secara otomatis dari API yang telah dikonfigurasi. Ini sangat berguna untuk membersihkan semua aset dalam satu eksekusi.

