// File: test.js

// Import modul inti yang telah kita buat
const { runStrategy } = require('./'); 

async function runCoreTests() {
    try {
        console.log("=== Memulai Pengujian Modul Inti Nad.fun ===");

        // --- 1. Persiapan Data Uji ---
        // Gunakan private key dan data uji coba.
        // Gunakan private key dari beberapa wallet untuk menguji fungsionalitas multi-wallet
        const testPrivateKeys = "0xprivatekey1,0xprivatekey2";
        const testTokenAddress = "0xYourTokenAddressHere";
        const rpcUrls = "https://testnet-rpc.monad.xyz";
        const chainId = "10143";

        const baseConfig = {
            rpcUrls,
            chainId,
            privateKeys: testPrivateKeys,
            tokenAddress: testTokenAddress,
        };

        console.log(`✅ Konfigurasi pengujian siap.`);

        // --- 2. Pengujian Fungsi Strategi ---

        // Catatan: Strategi 'bullish' dan 'bearish' telah dihapus dari kode.
        // Oleh karena itu, pengujian untuk strategi ini dihilangkan.

        console.log("\n--- Pengujian Fungsi Manual Buy ---");
        // Akan berjalan di kedua wallet dari 'testPrivateKeys'
        await runStrategy({ ...baseConfig, strategy: 'manual_buy', amountMon: '0.01' });

        console.log("\n--- Pengujian Fungsi Manual Sell ---");
        // Akan berjalan di kedua wallet dari 'testPrivateKeys'
        await runStrategy({ ...baseConfig, strategy: 'manual_sell', sellPercent: 100 });
        
        console.log("\n--- Pengujian Fungsi Sell All ---");
        // Akan berjalan di kedua wallet dari 'testPrivateKeys'
        await runStrategy({ ...baseConfig, tokenAddress: null, strategy: 'sell_all' });
        
        console.log("\n✅ Semua pengujian selesai. Modul inti berfungsi dengan baik.");

    } catch (error) {
        console.error("❌ Pengujian gagal:", error.message || error);
        console.error(error.stack);
    }
}

// Jalankan semua pengujian
runCoreTests();
