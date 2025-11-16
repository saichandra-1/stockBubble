import { NextResponse } from 'next/server';
import { NIFTY_50_STOCKS } from '@/data/nifty50';

export const dynamic = 'force-dynamic';

interface YahooFinanceQuote {
  symbol: string;
  longName?: string;
  shortName?: string;
  regularMarketPrice?: number;
  regularMarketChange?: number;
  regularMarketChangePercent?: number;
  marketCap?: number;
  regularMarketPreviousClose?: number;
}

interface YahooFinanceResponse {
  quoteResponse: {
    result: YahooFinanceQuote[];
    error: null | object;
  };
}

// Fetch real-time stock data from Yahoo Finance
async function fetchRealStockData() {
  let usedFallback = false;
  
  try {
    // Try multiple endpoints for better reliability
    const endpoints = [
      'https://query2.finance.yahoo.com/v7/finance/quote',
      'https://query1.finance.yahoo.com/v7/finance/quote',
    ];
    
    // Fetch in batches to avoid URL length limits
    const batchSize = 10;
    const allStocks = [];
    
    for (let i = 0; i < NIFTY_50_STOCKS.length; i += batchSize) {
      const batch = NIFTY_50_STOCKS.slice(i, i + batchSize);
      const symbols = batch.map(s => s.symbol).join(',');
      
      let data: YahooFinanceResponse | null = null;
      let lastError: Error | null = null;
      
      // Try each endpoint
      for (const endpoint of endpoints) {
        try {
          const url = `${endpoint}?symbols=${symbols}`;
          
          const response = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'application/json',
              'Accept-Language': 'en-US,en;q=0.9',
              'Referer': 'https://finance.yahoo.com',
              'Origin': 'https://finance.yahoo.com',
            },
            cache: 'no-store',
          });
          
          if (response.ok) {
            data = await response.json();
            break; // Success, exit the endpoint loop
          } else {
            lastError = new Error(`HTTP ${response.status}`);
          }
        } catch (err) {
          lastError = err as Error;
          continue; // Try next endpoint
        }
      }
      
      if (!data) {
        console.warn(`Failed to fetch batch ${i / batchSize + 1}, trying fallback...`);
        // If all endpoints fail, use fallback realistic data for this batch
        usedFallback = true;
        const fallbackData = generateRealisticFallbackData(batch);
        allStocks.push(...fallbackData);
        continue;
      }
      
      if (data.quoteResponse.result) {
        const stockData = data.quoteResponse.result.map((quote) => {
          const stockInfo = NIFTY_50_STOCKS.find(s => s.symbol === quote.symbol);
          
          return {
            symbol: quote.symbol,
            name: stockInfo?.name || quote.shortName || quote.longName || quote.symbol,
            price: quote.regularMarketPrice || 0,
            change: quote.regularMarketChange || 0,
            changePercent: quote.regularMarketChangePercent || 0,
            marketCap: quote.marketCap || 0,
          };
        });
        
        allStocks.push(...stockData);
      }
      
      // Small delay between batches to avoid rate limiting
      if (i + batchSize < NIFTY_50_STOCKS.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    
    // Filter out stocks with no data
    const validStocks = allStocks.filter(stock => stock.price > 0);
    
    if (validStocks.length === 0) {
      console.warn('No valid stock data, using fallback');
      return {
        stocks: generateRealisticFallbackData(NIFTY_50_STOCKS),
        isLive: false,
      };
    }
    
    return {
      stocks: validStocks,
      isLive: !usedFallback,
    };
  } catch (error) {
    console.error('Error fetching stock data from Yahoo Finance:', error);
    // Return fallback data on error
    return {
      stocks: generateRealisticFallbackData(NIFTY_50_STOCKS),
      isLive: false,
    };
  }
}

// Generate realistic fallback data based on typical Indian market patterns
function generateRealisticFallbackData(stocks: typeof NIFTY_50_STOCKS) {
  // Realistic base prices for major Indian stocks
  const basePrices: Record<string, number> = {
    'RELIANCE.NS': 2450,
    'TCS.NS': 3850,
    'HDFCBANK.NS': 1650,
    'INFY.NS': 1520,
    'ICICIBANK.NS': 1150,
    'HINDUNILVR.NS': 2380,
    'ITC.NS': 445,
    'SBIN.NS': 625,
    'BHARTIARTL.NS': 1520,
    'KOTAKBANK.NS': 1720,
  };
  
  // Realistic market caps (in billions)
  const baseMarketCaps: Record<string, number> = {
    'RELIANCE.NS': 16600000000000,
    'TCS.NS': 14000000000000,
    'HDFCBANK.NS': 12500000000000,
    'INFY.NS': 6400000000000,
    'ICICIBANK.NS': 8100000000000,
    'HINDUNILVR.NS': 5600000000000,
    'ITC.NS': 5500000000000,
    'SBIN.NS': 5600000000000,
    'BHARTIARTL.NS': 9000000000000,
    'KOTAKBANK.NS': 3400000000000,
  };

  return stocks.map((stock) => {
    // Use realistic base price or generate one
    const basePrice = basePrices[stock.symbol] || (Math.random() * 3000 + 200);
    // More realistic change percentages (-5% to +5% typical for a day)
    const changePercent = (Math.random() - 0.5) * 10;
    const change = (basePrice * changePercent) / 100;
    const price = basePrice + change;
    // Use realistic market cap or generate one
    const marketCap = baseMarketCaps[stock.symbol] || (Math.random() * 3000000000000 + 100000000000);

    return {
      symbol: stock.symbol,
      name: stock.name,
      price: parseFloat(price.toFixed(2)),
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      marketCap: parseFloat(marketCap.toFixed(2)),
    };
  });
}

export async function GET() {
  try {
    const result = await fetchRealStockData();
    return NextResponse.json({ 
      stocks: result.stocks,
      timestamp: new Date().toISOString(),
      source: result.isLive ? 'Yahoo Finance (Live)' : 'Realistic Demo Data',
      isLive: result.isLive,
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch stock data. Please try again later.',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
