// File: app.js
// Contoh skrip untuk menggunakan paket Nad.fun dengan strategi yang telah diperbarui.

const { runStrategy } = require('./');

const configUntukTrading = {
    // --- Konfigurasi RPC dan Chain ID ---
    // Gunakan satu atau beberapa URL RPC yang dipisahkan koma.
    // Chain ID opsional, akan dideteksi otomatis.
    rpcUrls: "https://testnet-rpc1.nad.fun",
    chainId: "791000", 

    // --- Konfigurasi Dompet ---
    // Gunakan satu atau beberapa private key yang dipisahkan koma.
    // Contoh: "0xprivatekey1,0xprivatekey2,0xprivatekey3"
    privateKeys: "0x",

    // --- Konfigurasi Token ---
    // Alamat token untuk trading
    // Diperlukan untuk strategi 'manual_buy' dan 'manual_sell'.
    tokenAddress: "0x",
};

(async () => {
    try {
        console.log("\n=== Menjalankan Operasi Manual Buy ===");
        await runStrategy({
            ...configUntukTrading,
            strategy: 'manual_buy',
            amountMon: '0.05',
        });
        
        console.log("\n=== Menjalankan Operasi Manual Sell ===");
        await runStrategy({
            ...configUntukTrading,
            strategy: 'manual_sell',
            sellPercent: 100,
        });
        
        console.log("\n=== Menjalankan Strategi Sell All ===");
        await runStrategy({
            ...configUntukTrading,
            // tokenAddress tidak diperlukan untuk strategi 'sell_all'
            tokenAddress: null, 
            strategy: 'sell_all',
        });

        console.log("\n✅ Semua strategi berhasil dijalankan.");

    } catch (error) {
        console.error("❌ Terjadi kesalahan:", error.message);
    }
})();
