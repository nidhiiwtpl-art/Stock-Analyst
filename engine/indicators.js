//Indicator	Purpose
// SMA	Average price over a period
// EMA	More weight to recent prices
// RSI	Momentum and overbought/oversold conditions
// MACD	Trend and momentum
// Volatility	How much the stock price fluctuates
// Returns	Price performance over different periods

const URL = process.env.APP_URL || "http://localhost:3000"

export async function calculateIndicators(){
    const prices = await fetch(`URL/`)
}