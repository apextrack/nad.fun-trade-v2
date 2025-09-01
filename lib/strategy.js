// File: lib/strategy.js

const { doSellAutoPercent } = require('./trader.js');
const { withActiveProvider } = require('./walletManager.js');
const { ethers } = require('ethers');

/**
 * Menjual semua posisi token non-ETH dari dompet yang tersedia dengan mengambil data dari API.
 * @param {Array<Object>} wallets - Daftar dompet (object { address, privateKey }).
 * @param {number} page - Halaman untuk pengambilan data API.
 * @param {number} limit - Batasan jumlah posisi per halaman.
 * @param {Function} withActiveProviderWithConfig - Fungsi untuk mendapatkan provider aktif.
 */
async function sellAllFromApi(wallets, page = 1, limit = 10, withActiveProviderWithConfig) {
    for (const w of wallets) {
        const addr = w.address;
        const url = `https://testnet-api-server.nad.fun/profile/position/${addr}?page=${page}&limit=${limit}&position_type=OPEN`;
        console.log(`🔎 Fetching positions for: ${addr}`);
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
            const data = await res.json();
            const positions = Array.isArray(data.positions) ? data.positions : [];
            if (!positions.length) {
                console.log(`ℹ️ ${addr} has no open positions.`);
                continue;
            }

            for (const p of positions) {
                const tokenAddr = p?.token?.token_id;
                if (!tokenAddr) continue;
                
                if (!w.privateKey) {
                    console.error(`❌ Private key hilang untuk ${addr}. Melewati.`);
                    continue;
                }

                await withActiveProviderWithConfig(async (provider) => {
                    const wallet = new ethers.Wallet(w.privateKey, provider);
                    console.log(`[SELL ALL] 🔴 Menjual 100% dari token ${tokenAddr} untuk ${addr.slice(0, 6)}...`);
                    await doSellAutoPercent({ privateKey: w.privateKey, address: wallet.address }, tokenAddr, 100, withActiveProviderWithConfig);
                });
            }
        } catch (e) {
            console.error(`❌ Gagal mengambil/menjual posisi untuk ${addr}:`, e.message || e);
        }
    }
}

module.exports = {
    sellAllFromApi,
};
