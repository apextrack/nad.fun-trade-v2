// File: lib/trader.js

const { ethers } = require('ethers');
const { ADDR } = require('../utils/config.js');
const { applySlippage, sendTxWithRetry } = require('../utils/helpers.js');
const ABI = require('../abiv2/index.js');

async function detectMarketType(tokenAddr) {
    try {
        const r1 = await fetch(`https://testnet-bot-api-server.nad.fun/token/${tokenAddr}`);
        if (r1.ok) {
            const j1 = await r1.json();
            return j1.is_listing ? 'DEX' : 'CURVE';
        } else {
            throw new Error(`Bot API status ${r1.status}`);
        }
    } catch (e1) {
        console.log(`⚠️ Bot API gagal: ${e1.message || e1}`);
        try {
            const r2 = await fetch(`https://testnet-api-server.nad.fun/trade/market/${tokenAddr}`);
            if (r2.ok) {
                const j2 = await r2.json();
                const mt = (j2.market_type || '').toUpperCase();
                if (mt === 'DEX' || mt === 'CURVE') return mt;
                throw new Error('market_type tidak valid');
            } else {
                throw new Error(`Trade API status ${r2.status}`);
            }
        } catch (e2) {
            console.log(`⚠️ Trade API gagal: ${e2.message || e2}`);
            const promptSync = require('prompt-sync')({ sigint: true });
            const input = promptSync("Token di Curve atau DEX? (c/d): ").trim().toLowerCase();
            return input === 'd' ? 'DEX' : 'CURVE';
        }
    }
}

async function swapExactNativeForTokensCompat(router, wallet, args, provider) {
    const label = `[${wallet.address}] swapExactNativeForTokens`;
    return sendTxWithRetry(async (fees) => {
        const { minOut, path, to, deadline, value } = args;
        if (router.swapExactNativeForTokens) {
            return router.connect(wallet).swapExactNativeForTokens(minOut, path, to, deadline, { value, ...fees });
        }
        return router.connect(wallet).swapExactETHForTokens(minOut, path, to, deadline, { value, ...fees });
    }, provider, label, 2);
}

async function swapExactTokensForNativeCompat(router, wallet, args, provider) {
    const label = `[${wallet.address}] swapExactTokensForNative`;
    return sendTxWithRetry(async (fees) => {
        const { amountIn, minOut, path, to, deadline } = args;
        if (router.swapExactTokensForNative) {
            return router.connect(wallet).swapExactTokensForNative(amountIn, minOut, path, to, deadline, { ...fees });
        }
        return router.connect(wallet).swapExactTokensForETH(amountIn, minOut, path, to, deadline, { ...fees });
    }, provider, label, 2);
}

async function buyDex(wallet, provider, tokenAddr, amountMon, slippage = 0) {
    const router = new ethers.Contract(ADDR.UNISWAP_V2_ROUTER, ABI.IUniswapV2Router, provider);
    const amountInWei = ethers.parseEther(amountMon);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
    const path = [ADDR.WRAPPED_MON, tokenAddr];
    const amounts = await router.getAmountsOut(amountInWei, path);
    const minOut = applySlippage(amounts[1], slippage);

    await swapExactNativeForTokensCompat(
        router, wallet,
        { minOut, path, to: wallet.address, deadline, value: amountInWei },
        provider
    );
}

async function sellDexPercent(wallet, provider, tokenAddr, percent = 50, slippage = 0) {
    const token = new ethers.Contract(tokenAddr, ABI.IToken, provider).connect(wallet);
    const router = new ethers.Contract(ADDR.UNISWAP_V2_ROUTER, ABI.IUniswapV2Router, provider);

    const bal = await token.balanceOf(wallet.address);
    if (bal === 0n) { console.log(`[${wallet.address}] ℹ️ Balance 0`); return; }
    const amountIn = (bal * BigInt(percent)) / 100n;

    const allowance = await token.allowance(wallet.address, ADDR.UNISWAP_V2_ROUTER);
    if (allowance < amountIn) {
        await sendTxWithRetry(
            (fees) => token.approve(ADDR.UNISWAP_V2_ROUTER, amountIn, { ...fees }),
            provider, `[${wallet.address}] approve(router)`
        );
    }

    const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
    const path = [tokenAddr, ADDR.WRAPPED_MON];
    const amounts = await router.getAmountsOut(amountIn, path);
    const minOut = applySlippage(amounts[1], slippage);

    await swapExactTokensForNativeCompat(
        router, wallet,
        { amountIn, minOut, path, to: wallet.address, deadline },
        provider
    );
}

async function buyCurve(wallet, provider, tokenAddr, amountMon) {
    const core = new ethers.Contract(ADDR.CORE, ABI.ICore, provider);
    const amountInWei = ethers.parseEther(amountMon);
    const fee = (amountInWei * 10n) / 1000n; // 1%
    const totalValue = amountInWei + fee;
    const deadline = Math.floor(Date.now() / 1000) + 20 * 60;

    await sendTxWithRetry(
        (fees) => core.connect(wallet).buy(amountInWei, fee, tokenAddr, wallet.address, deadline, { value: totalValue, ...fees }),
        provider, `[${wallet.address}] core.buy`
    );
}

async function sellCurvePercent(wallet, provider, tokenAddr, percent = 50) {
    const core = new ethers.Contract(ADDR.CORE, ABI.ICore, provider);
    const token = new ethers.Contract(tokenAddr, ABI.IToken, provider).connect(wallet);

    const bal = await token.balanceOf(wallet.address);
    if (bal === 0n) { console.log(`[${wallet.address}] ℹ️ Balance 0`); return; }
    const amountIn = (bal * BigInt(percent)) / 100n;

    const allowance = await token.allowance(wallet.address, ADDR.CORE);
    if (allowance < amountIn) {
        await sendTxWithRetry(
            (fees) => token.approve(ADDR.CORE, amountIn, { ...fees }),
            provider, `[${wallet.address}] approve(core)`
        );
    }

    const deadline = Math.floor(Date.now() / 1000) + 20 * 60;
    await sendTxWithRetry(
        (fees) => core.connect(wallet).sell(amountIn, tokenAddr, wallet.address, deadline, { ...fees }),
        provider, `[${wallet.address}] core.sell`
    );
}

async function doBuyAuto(walletObj, tokenAddr, amountMon, withActiveProvider) {
    const marketType = await detectMarketType(tokenAddr);
    return withActiveProvider(async (provider) => {
        const wallet = new ethers.Wallet(walletObj.privateKey, provider);
        console.log(`💳 [${wallet.address}] BUY ${amountMon} via ${marketType}`);
        if (marketType === 'DEX') {
            try {
                await buyDex(wallet, provider, tokenAddr, amountMon, 0);
            } catch (e) {
                const msg = (e?.error?.message || e?.message || '').toLowerCase();
                if (msg.includes('require(false)') || msg.includes('call exception')) {
                    console.log(`⚠️ DEX gagal, fallback ke CURVE...`);
                    await buyCurve(wallet, provider, tokenAddr, amountMon);
                } else {
                    throw e;
                }
            }
        } else {
            await buyCurve(wallet, provider, tokenAddr, amountMon);
        }
    });
}

async function doSellAutoPercent(walletObj, tokenAddr, percent, withActiveProvider) {
    const marketType = await detectMarketType(tokenAddr);
    return withActiveProvider(async (provider) => {
        const wallet = new ethers.Wallet(walletObj.privateKey, provider);
        console.log(`💳 [${wallet.address}] SELL ${percent}% via ${marketType}`);
        if (marketType === 'DEX') {
            try {
                await sellDexPercent(wallet, provider, tokenAddr, percent, 0);
            } catch (e) {
                const msg = (e?.error?.message || e?.message || '').toLowerCase();
                if (msg.includes('require(false)') || msg.includes('call exception')) {
                    console.log(`⚠️ DEX gagal, fallback ke CURVE...`);
                    await sellCurvePercent(wallet, provider, tokenAddr, percent);
                } else {
                    throw e;
                }
            }
        } else {
            await sellCurvePercent(wallet, provider, tokenAddr, percent);
        }
    });
}

module.exports = {
    detectMarketType,
    doBuyAuto,
    doSellAutoPercent,
};