// File: index.js

const { doBuyAuto, doSellAutoPercent } = require('./lib/trader.js');
const { sellAllFromApi } = require('./lib/strategy.js');
const { parseWallets, withActiveProvider } = require('./lib/walletManager.js');

/**
 * Fungsi utama untuk menjalankan strategi trading manual dan sell all.
 * @param {object} config - Objek konfigurasi untuk strategi.
 * @param {string} config.rpcUrls - URL RPC, dipisahkan koma. (Wajib)
 * @param {string} [config.chainId] - Chain ID dari jaringan. (Opsional)
 * @param {string} config.privateKeys - Private key, dipisahkan koma. (Wajib)
 * @param {string} [config.tokenAddress] - Alamat token. Dapat tunggal atau beberapa yang dipisahkan koma.
 * @param {string} config.strategy - Nama strategi: 'manual_buy', 'manual_sell', atau 'sell_all'. (Wajib)
 * @param {string} [config.amountMon] - Jumlah token yang akan dibeli dalam strategi manual.
 * @param {number} [config.sellPercent] - Persentase token untuk dijual.
 */
async function runStrategy(config) {
    if (!config.rpcUrls || !config.privateKeys || !config.strategy) {
        throw new Error("Konfigurasi tidak lengkap. Pastikan rpcUrls, privateKeys, dan strategy terisi.");
    }

    const wallets = parseWallets(config.privateKeys);
    
    const withActiveProviderWithConfig = (fn) => withActiveProvider(fn, config.rpcUrls, config.chainId);
    const tokenAddresses = config.tokenAddress ? config.tokenAddress.split(',').map(s => s.trim()) : [];

    switch (config.strategy.toLowerCase()) {
        case 'manual_buy':
            if (tokenAddresses.length === 0 || !config.amountMon) {
                throw new Error("Untuk strategi 'manual_buy', tokenAddress dan amountMon diperlukan.");
            }
            // Menggunakan Promise.all untuk menjalankan transaksi di semua wallet secara paralel
            await Promise.all(wallets.map(wallet => 
                doBuyAuto(wallet, tokenAddresses[0], config.amountMon, withActiveProviderWithConfig)
            ));
            break;

        case 'manual_sell':
            if (tokenAddresses.length === 0 || !config.sellPercent) {
                throw new Error("Untuk strategi 'manual_sell', tokenAddress dan sellPercent diperlukan.");
            }
            // Menggunakan Promise.all untuk menjalankan transaksi di semua wallet secara paralel
            await Promise.all(wallets.map(wallet => 
                doSellAutoPercent(wallet, tokenAddresses[0], config.sellPercent, withActiveProviderWithConfig)
            ));
            break;

        case 'sell_all':
            await sellAllFromApi(wallets, 1, 10, withActiveProviderWithConfig);
            break;

        default:
            throw new Error(`Strategi '${config.strategy}' tidak dikenal. Pilih salah satu dari: 'manual_buy', 'manual_sell', atau 'sell_all'.`);
    }
}

module.exports = { runStrategy };
