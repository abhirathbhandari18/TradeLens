/**
 * TradeLens — Indian Equity Market Seed Data & Formatters (NSE / BSE)
 * Used as immediate preview data when no live API key is configured,
 * and as fallback if an external API rate limit is reached.
 */

window.TradeLensData = (() => {
  const STOCKS = [
    {
      symbol: "RELIANCE",
      apiSymbol: "RELIANCE.NS",
      name: "Reliance Industries Ltd.",
      exchange: "NSE",
      sector: "Energy & Telecom",
      price: 1284.50,
      change: 18.40,
      changePercent: 1.45,
      open: 1269.00,
      high: 1291.20,
      low: 1265.40,
      volume: "8.42M",
      marketCap: "₹17.38L Cr",
      peRatio: "25.4",
    },
    {
      symbol: "TCS",
      apiSymbol: "TCS.NS",
      name: "Tata Consultancy Services Ltd.",
      exchange: "NSE",
      sector: "IT Services",
      price: 4142.80,
      change: 36.25,
      changePercent: 0.88,
      open: 4110.00,
      high: 4158.90,
      low: 4102.15,
      volume: "2.18M",
      marketCap: "₹14.98L Cr",
      peRatio: "31.2",
    },
    {
      symbol: "HDFCBANK",
      apiSymbol: "HDFCBANK.NS",
      name: "HDFC Bank Ltd.",
      exchange: "NSE",
      sector: "Banking",
      price: 1742.30,
      change: -11.60,
      changePercent: -0.66,
      open: 1755.00,
      high: 1760.40,
      low: 1736.80,
      volume: "11.65M",
      marketCap: "₹13.28L Cr",
      peRatio: "19.8",
    },
    {
      symbol: "INFY",
      apiSymbol: "INFY.NS",
      name: "Infosys Ltd.",
      exchange: "NSE",
      sector: "IT Services",
      price: 1865.75,
      change: 24.10,
      changePercent: 1.31,
      open: 1844.00,
      high: 1872.00,
      low: 1839.50,
      volume: "5.94M",
      marketCap: "₹7.74L Cr",
      peRatio: "28.1",
    },
    {
      symbol: "ICICIBANK",
      apiSymbol: "ICICIBANK.NS",
      name: "ICICI Bank Ltd.",
      exchange: "NSE",
      sector: "Banking",
      price: 1298.40,
      change: 14.85,
      changePercent: 1.16,
      open: 1285.00,
      high: 1304.00,
      low: 1281.20,
      volume: "9.31M",
      marketCap: "₹9.15L Cr",
      peRatio: "18.9",
    },
    {
      symbol: "SBIN",
      apiSymbol: "SBIN.NS",
      name: "State Bank of India",
      exchange: "NSE",
      sector: "Banking",
      price: 814.60,
      change: -6.30,
      changePercent: -0.77,
      open: 821.50,
      high: 824.00,
      low: 810.40,
      volume: "14.20M",
      marketCap: "₹7.27L Cr",
      peRatio: "10.6",
    },
    {
      symbol: "BHARTIARTL",
      apiSymbol: "BHARTIARTL.NS",
      name: "Bharti Airtel Ltd.",
      exchange: "NSE",
      sector: "Telecom",
      price: 1592.15,
      change: 22.90,
      changePercent: 1.46,
      open: 1571.00,
      high: 1598.50,
      low: 1568.00,
      volume: "4.75M",
      marketCap: "₹9.06L Cr",
      peRatio: "52.4",
    },
    {
      symbol: "ITC",
      apiSymbol: "ITC.NS",
      name: "ITC Ltd.",
      exchange: "NSE",
      sector: "FMCG",
      price: 478.25,
      change: 3.15,
      changePercent: 0.66,
      open: 475.50,
      high: 480.10,
      low: 474.20,
      volume: "12.80M",
      marketCap: "₹5.98L Cr",
      peRatio: "28.7",
    },
    {
      symbol: "EICHERMOT",
      apiSymbol: "EICHERMOT.NS",
      name: "Eicher Motors Ltd.",
      exchange: "NSE",
      sector: "Automotive",
      price: 4890.00,
      change: 40.00,
      changePercent: 0.82,
      open: 4850.00,
      high: 4920.00,
      low: 4830.00,
      volume: "1.10M",
      marketCap: "₹1.34L Cr",
      peRatio: "31.5",
    },
    {
      symbol: "LT",
      apiSymbol: "LT.NS",
      name: "Larsen & Toubro Ltd.",
      exchange: "NSE",
      sector: "Infrastructure",
      price: 3588.40,
      change: 41.20,
      changePercent: 1.16,
      open: 3550.00,
      high: 3599.00,
      low: 3542.50,
      volume: "1.95M",
      marketCap: "₹4.93L Cr",
      peRatio: "36.2",
    },
    {
      symbol: "AXISBANK",
      apiSymbol: "AXISBANK.NS",
      name: "Axis Bank Ltd.",
      exchange: "NSE",
      sector: "Banking",
      price: 1154.20,
      change: 9.80,
      changePercent: 0.86,
      open: 1146.00,
      high: 1161.40,
      low: 1141.50,
      volume: "7.85M",
      marketCap: "₹3.57L Cr",
      peRatio: "13.4",
    },
    {
      symbol: "KOTAKBANK",
      apiSymbol: "KOTAKBANK.NS",
      name: "Kotak Mahindra Bank Ltd.",
      exchange: "NSE",
      sector: "Banking",
      price: 1768.90,
      change: -8.45,
      changePercent: -0.48,
      open: 1778.00,
      high: 1784.00,
      low: 1762.10,
      volume: "4.12M",
      marketCap: "₹3.51L Cr",
      peRatio: "18.2",
    },
    {
      symbol: "WIPRO",
      apiSymbol: "WIPRO.NS",
      name: "Wipro Ltd.",
      exchange: "NSE",
      sector: "IT Services",
      price: 564.35,
      change: 7.90,
      changePercent: 1.42,
      open: 557.20,
      high: 567.80,
      low: 555.90,
      volume: "6.40M",
      marketCap: "₹2.95L Cr",
      peRatio: "24.8",
    },
    {
      symbol: "HINDUNILVR",
      apiSymbol: "HINDUNILVR.NS",
      name: "Hindustan Unilever Ltd.",
      exchange: "NSE",
      sector: "FMCG",
      price: 2418.60,
      change: -15.30,
      changePercent: -0.63,
      open: 2435.00,
      high: 2441.00,
      low: 2411.25,
      volume: "1.64M",
      marketCap: "₹5.68L Cr",
      peRatio: "55.1",
    },
    {
      symbol: "SUNPHARMA",
      apiSymbol: "SUNPHARMA.NS",
      name: "Sun Pharmaceutical Ind.",
      exchange: "NSE",
      sector: "Pharma",
      price: 1812.45,
      change: 26.70,
      changePercent: 1.50,
      open: 1789.00,
      high: 1819.90,
      low: 1785.40,
      volume: "2.31M",
      marketCap: "₹4.35L Cr",
      peRatio: "39.4",
    },
    {
      symbol: "MARUTI",
      apiSymbol: "MARUTI.NS",
      name: "Maruti Suzuki India Ltd.",
      exchange: "NSE",
      sector: "Automotive",
      price: 11240.00,
      change: 132.50,
      changePercent: 1.19,
      open: 11125.00,
      high: 11295.00,
      low: 11090.00,
      volume: "4.82L",
      marketCap: "₹3.53L Cr",
      peRatio: "25.9",
    },
    {
      symbol: "BAJFINANCE",
      apiSymbol: "BAJFINANCE.NS",
      name: "Bajaj Finance Ltd.",
      exchange: "NSE",
      sector: "Financials",
      price: 6785.50,
      change: -54.20,
      changePercent: -0.79,
      open: 6842.00,
      high: 6860.00,
      low: 6755.00,
      volume: "1.12M",
      marketCap: "₹4.20L Cr",
      peRatio: "27.6",
    },
    {
      symbol: "TATASTEEL",
      apiSymbol: "TATASTEEL.NS",
      name: "Tata Steel Ltd.",
      exchange: "NSE",
      sector: "Metals",
      price: 144.85,
      change: 2.35,
      changePercent: 1.65,
      open: 142.80,
      high: 145.60,
      low: 142.10,
      volume: "28.40M",
      marketCap: "₹1.81L Cr",
      peRatio: "38.2",
    },
    {
      symbol: "ASIANPAINT",
      apiSymbol: "ASIANPAINT.NS",
      name: "Asian Paints Ltd.",
      exchange: "NSE",
      sector: "Consumer",
      price: 2496.15,
      change: -21.85,
      changePercent: -0.87,
      open: 2518.00,
      high: 2524.50,
      low: 2489.00,
      volume: "1.38M",
      marketCap: "₹2.39L Cr",
      peRatio: "49.5",
    },
    {
      symbol: "ADANIENT",
      apiSymbol: "ADANIENT.NS",
      name: "Adani Enterprises Ltd.",
      exchange: "NSE",
      sector: "Conglomerate",
      price: 2842.70,
      change: 48.90,
      changePercent: 1.75,
      open: 2801.00,
      high: 2864.00,
      low: 2792.50,
      volume: "3.15M",
      marketCap: "₹3.28L Cr",
      peRatio: "64.2",
    },
    // 20 BSE Stocks
    { symbol: "TITAN.BO", apiSymbol: "TITAN.BO", name: "Titan Company Ltd.", exchange: "BSE", sector: "Consumer", price: 3395.40, change: 33.40, changePercent: 0.99, open: 3362.00, high: 3412.00, low: 3350.00, volume: "1.42M", marketCap: "₹3.01L Cr", peRatio: "82.4" },
    { symbol: "HCLTECH.BO", apiSymbol: "HCLTECH.BO", name: "HCL Technologies Ltd.", exchange: "BSE", sector: "IT Services", price: 1894.20, change: 21.70, changePercent: 1.16, open: 1872.50, high: 1905.00, low: 1865.00, volume: "2.65M", marketCap: "₹5.14L Cr", peRatio: "30.1" },
    { symbol: "BAJAJ-AUTO.BO", apiSymbol: "BAJAJ-AUTO.BO", name: "Bajaj Auto Ltd.", exchange: "BSE", sector: "Automotive", price: 8940.50, change: 75.50, changePercent: 0.85, open: 8865.00, high: 8995.00, low: 8820.00, volume: "0.58M", marketCap: "₹2.49L Cr", peRatio: "31.5" },
    { symbol: "ULTRACEMCO.BO", apiSymbol: "ULTRACEMCO.BO", name: "UltraTech Cement Ltd.", exchange: "BSE", sector: "Infrastructure", price: 11420.00, change: 110.00, changePercent: 0.97, open: 11310.00, high: 11485.00, low: 11260.00, volume: "0.34M", marketCap: "₹3.29L Cr", peRatio: "46.8" },
    { symbol: "M&M.BO", apiSymbol: "M&M.BO", name: "Mahindra & Mahindra Ltd.", exchange: "BSE", sector: "Automotive", price: 3015.80, change: 40.80, changePercent: 1.37, open: 2975.00, high: 3038.00, low: 2962.00, volume: "2.18M", marketCap: "₹3.75L Cr", peRatio: "31.2" },
    { symbol: "NTPC.BO", apiSymbol: "NTPC.BO", name: "NTPC Ltd.", exchange: "BSE", sector: "Energy", price: 356.40, change: 4.30, changePercent: 1.22, open: 352.10, high: 359.80, low: 350.20, volume: "9.85M", marketCap: "₹3.45L Cr", peRatio: "16.4" },
    { symbol: "POWERGRID.BO", apiSymbol: "POWERGRID.BO", name: "Power Grid Corp. of India", exchange: "BSE", sector: "Energy", price: 318.75, change: 3.35, changePercent: 1.06, open: 315.40, high: 321.20, low: 314.00, volume: "8.40M", marketCap: "₹2.96L Cr", peRatio: "18.7" },
    { symbol: "ONGC.BO", apiSymbol: "ONGC.BO", name: "Oil & Natural Gas Corp.", exchange: "BSE", sector: "Energy", price: 254.30, change: 2.50, changePercent: 0.99, open: 251.80, high: 256.90, low: 250.40, volume: "12.10M", marketCap: "₹3.20L Cr", peRatio: "7.8" },
    { symbol: "COALINDIA.BO", apiSymbol: "COALINDIA.BO", name: "Coal India Ltd.", exchange: "BSE", sector: "Metals", price: 412.60, change: 4.60, changePercent: 1.13, open: 408.00, high: 415.50, low: 406.10, volume: "6.72M", marketCap: "₹2.54L Cr", peRatio: "7.1" },
    { symbol: "JSWSTEEL.BO", apiSymbol: "JSWSTEEL.BO", name: "JSW Steel Ltd.", exchange: "BSE", sector: "Metals", price: 964.25, change: 12.25, changePercent: 1.29, open: 952.00, high: 971.00, low: 948.50, volume: "2.15M", marketCap: "₹2.35L Cr", peRatio: "34.6" },
    { symbol: "TECHM.BO", apiSymbol: "TECHM.BO", name: "Tech Mahindra Ltd.", exchange: "BSE", sector: "IT Services", price: 1712.40, change: 17.40, changePercent: 1.03, open: 1695.00, high: 1724.00, low: 1688.00, volume: "1.94M", marketCap: "₹1.67L Cr", peRatio: "42.3" },
    { symbol: "NESTLEIND.BO", apiSymbol: "NESTLEIND.BO", name: "Nestle India Ltd.", exchange: "BSE", sector: "FMCG", price: 2248.90, change: -16.10, changePercent: -0.71, open: 2265.00, high: 2272.00, low: 2240.00, volume: "0.84M", marketCap: "₹2.16L Cr", peRatio: "68.5" },
    { symbol: "TRENT.BO", apiSymbol: "TRENT.BO", name: "Trent Ltd.", exchange: "BSE", sector: "Consumer", price: 6845.00, change: 95.00, changePercent: 1.41, open: 6750.00, high: 6890.00, low: 6725.00, volume: "1.12M", marketCap: "₹2.43L Cr", peRatio: "145.0" },
    { symbol: "BEL.BO", apiSymbol: "BEL.BO", name: "Bharat Electronics Ltd.", exchange: "BSE", sector: "Defence", price: 298.45, change: 4.65, changePercent: 1.58, open: 293.80, high: 301.00, low: 292.10, volume: "15.40M", marketCap: "₹2.18L Cr", peRatio: "47.2" },
    { symbol: "HAL.BO", apiSymbol: "HAL.BO", name: "Hindustan Aeronautics Ltd.", exchange: "BSE", sector: "Defence", price: 4285.60, change: 55.60, changePercent: 1.31, open: 4230.00, high: 4315.00, low: 4210.00, volume: "1.35M", marketCap: "₹2.86L Cr", peRatio: "35.4" },
    { symbol: "ETERNAL.BO", apiSymbol: "ETERNAL.BO", name: "Eternal Ltd. (Zomato)", exchange: "BSE", sector: "Consumer Tech", price: 274.80, change: 6.30, changePercent: 2.35, open: 268.50, high: 277.90, low: 267.00, volume: "38.60M", marketCap: "₹2.65L Cr", peRatio: "180.2" },
    { symbol: "DMART.BO", apiSymbol: "DMART.BO", name: "Avenue Supermarts Ltd.", exchange: "BSE", sector: "Consumer", price: 3712.00, change: -33.00, changePercent: -0.88, open: 3745.00, high: 3758.00, low: 3695.00, volume: "0.62M", marketCap: "₹2.41L Cr", peRatio: "88.9" },
    { symbol: "CIPLA.BO", apiSymbol: "CIPLA.BO", name: "Cipla Ltd.", exchange: "BSE", sector: "Pharma", price: 1488.30, change: 16.30, changePercent: 1.11, open: 1472.00, high: 1496.00, low: 1468.00, volume: "1.48M", marketCap: "₹1.20L Cr", peRatio: "26.7" },
    { symbol: "DRREDDY.BO", apiSymbol: "DRREDDY.BO", name: "Dr. Reddys Laboratories", exchange: "BSE", sector: "Pharma", price: 1264.75, change: 12.75, changePercent: 1.02, open: 1252.00, high: 1271.50, low: 1248.00, volume: "1.05M", marketCap: "₹1.05L Cr", peRatio: "19.8" },
    { symbol: "INDUSINDBK.BO", apiSymbol: "INDUSINDBK.BO", name: "IndusInd Bank Ltd.", exchange: "BSE", sector: "Banking", price: 982.40, change: -8.60, changePercent: -0.87, open: 991.00, high: 996.00, low: 978.50, volume: "4.95M", marketCap: "₹0.76L Cr", peRatio: "11.2" },
  ];

  const INDICES = [
    { symbol: "SENSEX", name: "BSE SENSEX", price: 81520.40, previousClose: 81185.20, change: 335.20, changePercent: 0.41 },
    { symbol: "NIFTY", name: "NIFTY 50", price: 24615.80, previousClose: 24508.35, change: 107.45, changePercent: 0.44 },
    { symbol: "BANKNIFTY", name: "BANK NIFTY", price: 52980.25, previousClose: 52745.10, change: 235.15, changePercent: 0.45 },
  ];

  const US_STOCKS = [
    { symbol: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", sector: "Technology", price: 332.58, change: -5.92, changePercent: -1.75, open: 338.50, high: 340.45, low: 331.29, volume: "2.08M", marketCap: "$3.48T", peRatio: "36.4", isUs: true },
    { symbol: "AMD", name: "Advanced Micro Devices", exchange: "NASDAQ", sector: "Semiconductors", price: 410.14, change: -10.03, changePercent: -2.39, open: 420.17, high: 438.82, low: 407.82, volume: "625.9K", marketCap: "$224B", peRatio: "44.8", isUs: true },
    { symbol: "AMZN", name: "Amazon.com Inc.", exchange: "NASDAQ", sector: "Consumer", price: 253.33, change: 1.06, changePercent: 0.42, open: 252.27, high: 256.47, low: 250.73, volume: "1.28M", marketCap: "$2.16T", peRatio: "41.2", isUs: true },
    { symbol: "AVGO", name: "Broadcom Inc.", exchange: "NASDAQ", sector: "Semiconductors", price: 351.30, change: 0.79, changePercent: 0.23, open: 350.51, high: 366.15, low: 348.11, volume: "1.35M", marketCap: "$835B", peRatio: "38.9", isUs: true },
    { symbol: "COST", name: "Costco Wholesale Corp.", exchange: "NASDAQ", sector: "Consumer", price: 1037.00, change: -11.58, changePercent: -1.10, open: 1048.58, high: 1047.62, low: 1031.01, volume: "150.7K", marketCap: "$425B", peRatio: "54.1", isUs: true },
    { symbol: "CRM", name: "Salesforce Inc.", exchange: "NYSE", sector: "Technology", price: 164.49, change: -0.13, changePercent: -0.08, open: 164.62, high: 168.67, low: 164.14, volume: "259.5K", marketCap: "$328B", peRatio: "42.5", isUs: true },
    { symbol: "DIS", name: "Walt Disney Co.", exchange: "NYSE", sector: "Communication", price: 132.16, change: 0.50, changePercent: 0.38, open: 131.66, high: 133.05, low: 131.82, volume: "1.11M", marketCap: "$208B", peRatio: "23.4", isUs: true },
    { symbol: "GOOGL", name: "Alphabet Inc.", exchange: "NASDAQ", sector: "Communication", price: 266.60, change: -2.12, changePercent: -0.79, open: 268.72, high: 275.20, low: 266.59, volume: "1.03M", marketCap: "$2.18T", peRatio: "23.8", isUs: true },
    { symbol: "INTC", name: "Intel Corp.", exchange: "NASDAQ", sector: "Semiconductors", price: 51.83, change: -2.80, changePercent: -5.13, open: 54.63, high: 55.30, low: 51.79, volume: "4.34M", marketCap: "$104B", peRatio: "28.6", isUs: true },
    { symbol: "JPM", name: "JPMorgan Chase & Co.", exchange: "NYSE", sector: "Financials", price: 294.05, change: -8.89, changePercent: -2.93, open: 302.94, high: 304.13, low: 292.90, volume: "623.8K", marketCap: "$685B", peRatio: "13.2", isUs: true },
    { symbol: "KO", name: "Coca-Cola Co.", exchange: "NYSE", sector: "FMCG", price: 93.43, change: -0.73, changePercent: -0.78, open: 94.16, high: 94.45, low: 92.89, volume: "1.50M", marketCap: "$275B", peRatio: "25.4", isUs: true },
    { symbol: "MA", name: "Mastercard Inc.", exchange: "NYSE", sector: "Financials", price: 656.63, change: -4.77, changePercent: -0.72, open: 661.40, high: 663.16, low: 655.18, volume: "172.3K", marketCap: "$482B", peRatio: "37.8", isUs: true },
    { symbol: "META", name: "Meta Platforms Inc.", exchange: "NASDAQ", sector: "Communication", price: 659.07, change: -28.14, changePercent: -4.09, open: 687.21, high: 692.48, low: 657.20, volume: "622.0K", marketCap: "$1.48T", peRatio: "27.6", isUs: true },
    { symbol: "MSFT", name: "Microsoft Corp.", exchange: "NASDAQ", sector: "Technology", price: 428.23, change: -11.50, changePercent: -2.62, open: 439.73, high: 442.97, low: 427.96, volume: "882.6K", marketCap: "$3.11T", peRatio: "34.5", isUs: true },
    { symbol: "NFLX", name: "Netflix Inc.", exchange: "NASDAQ", sector: "Communication", price: 59.31, change: -2.58, changePercent: -4.17, open: 61.89, high: 62.19, low: 58.91, volume: "2.72M", marketCap: "$382B", peRatio: "45.2", isUs: true },
    { symbol: "NVDA", name: "NVIDIA Corp.", exchange: "NASDAQ", sector: "Semiconductors", price: 124.20, change: -3.19, changePercent: -2.50, open: 127.39, high: 129.67, low: 123.54, volume: "6.29M", marketCap: "$3.45T", peRatio: "52.8", isUs: true },
    { symbol: "ORCL", name: "Oracle Corp.", exchange: "NYSE", sector: "Technology", price: 100.29, change: 3.13, changePercent: 3.22, open: 97.16, high: 103.48, low: 97.47, volume: "2.02M", marketCap: "$512B", peRatio: "43.1", isUs: true },
    { symbol: "TSLA", name: "Tesla Inc.", exchange: "NASDAQ", sector: "Automotive", price: 361.67, change: 12.57, changePercent: 3.60, open: 349.10, high: 370.36, low: 356.23, volume: "1.33M", marketCap: "$1.08T", peRatio: "88.4", isUs: true },
    { symbol: "V", name: "Visa Inc.", exchange: "NYSE", sector: "Financials", price: 428.84, change: -0.48, changePercent: -0.11, open: 429.32, high: 431.91, low: 428.33, volume: "525.2K", marketCap: "$615B", peRatio: "31.9", isUs: true },
    { symbol: "WMT", name: "Walmart Inc.", exchange: "NYSE", sector: "Consumer", price: 122.62, change: -1.53, changePercent: -1.23, open: 124.15, high: 124.83, low: 122.02, volume: "1.08M", marketCap: "$735B", peRatio: "36.2", isUs: true },
  ];

  const MUTUAL_FUNDS = [
    { schemeCode: "122639", schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth", fundHouse: "PPFAS Mutual Fund", category: "Flexi Cap", nav: 97.0123, prevNav: 97.2656, change: -0.2533, changePercent: -0.26, navDate: "14-12-2026" },
    { schemeCode: "125497", schemeName: "SBI Small Cap Fund - Direct Plan - Growth", fundHouse: "SBI Mutual Fund", category: "Small Cap", nav: 213.0909, prevNav: 212.8198, change: 0.2711, changePercent: 0.13, navDate: "14-12-2026" },
    { schemeCode: "118989", schemeName: "HDFC Mid Cap Fund - Direct Plan - Growth", fundHouse: "HDFC Mutual Fund", category: "Mid Cap", nav: 234.1910, prevNav: 233.3510, change: 0.8400, changePercent: 0.36, navDate: "14-12-2026" },
    { schemeCode: "120503", schemeName: "Axis ELSS Tax Saver Fund - Direct Plan - Growth", fundHouse: "Axis Mutual Fund", category: "ELSS", nav: 119.9309, prevNav: 119.8303, change: 0.1006, changePercent: 0.08, navDate: "14-12-2026" },
    { schemeCode: "120716", schemeName: "UTI Nifty 50 Index Fund - Direct Plan - Growth", fundHouse: "UTI Mutual Fund", category: "Index", nav: 182.6760, prevNav: 182.6105, change: 0.0655, changePercent: 0.04, navDate: "14-12-2026" },
    { schemeCode: "119598", schemeName: "SBI Large Cap Fund - Direct Plan - Growth", fundHouse: "SBI Mutual Fund", category: "Large Cap", nav: 110.9556, prevNav: 110.7636, change: 0.1920, changePercent: 0.17, navDate: "14-12-2026" },
    { schemeCode: "118834", schemeName: "Mirae Asset Large & Midcap Fund - Direct Plan - Growth", fundHouse: "Mirae Asset Mutual Fund", category: "Large & Mid Cap", nav: 186.8330, prevNav: 186.4900, change: 0.3430, changePercent: 0.18, navDate: "14-12-2026" },
    { schemeCode: "119062", schemeName: "HDFC Aggressive Hybrid Fund - Direct Plan - Growth", fundHouse: "HDFC Mutual Fund", category: "Hybrid", nav: 131.7440, prevNav: 131.5570, change: 0.1870, changePercent: 0.14, navDate: "14-12-2026" },
    { schemeCode: "120828", schemeName: "Quant Small Cap Fund - Direct Plan - Growth", fundHouse: "Quant Mutual Fund", category: "Small Cap", nav: 308.1734, prevNav: 309.2762, change: -1.1028, changePercent: -0.36, navDate: "14-12-2026" },
    { schemeCode: "118778", schemeName: "Nippon India Small Cap Fund - Direct Plan - Growth", fundHouse: "Nippon India Mutual Fund", category: "Small Cap", nav: 206.4083, prevNav: 206.5713, change: -0.1630, changePercent: -0.08, navDate: "14-12-2026" },
    { schemeCode: "125354", schemeName: "Axis Small Cap Fund - Direct Plan - Growth", fundHouse: "Axis Mutual Fund", category: "Small Cap", nav: 139.5200, prevNav: 139.1400, change: 0.3800, changePercent: 0.27, navDate: "14-12-2026" },
    { schemeCode: "119551", schemeName: "Aditya Birla SL Banking & PSU Debt Fund - Direct Plan", fundHouse: "Aditya Birla SL MF", category: "Debt", nav: 107.5716, prevNav: 107.4929, change: 0.0787, changePercent: 0.07, navDate: "14-12-2026" },
    { schemeCode: "120586", schemeName: "ICICI Prudential Large Cap Fund - Direct Plan - Growth", fundHouse: "ICICI Prudential MF", category: "Large Cap", nav: 126.9700, prevNav: 126.8000, change: 0.1700, changePercent: 0.13, navDate: "14-12-2026" },
    { schemeCode: "118551", schemeName: "Franklin U.S. Opportunities Equity FoF - Direct Growth", fundHouse: "Franklin Templeton MF", category: "International", nav: 90.7979, prevNav: 91.8407, change: -1.0428, changePercent: -1.14, navDate: "14-12-2026" },
    { schemeCode: "120164", schemeName: "Kotak Small Cap Fund - Direct Plan - Growth", fundHouse: "Kotak Mahindra MF", category: "Small Cap", nav: 326.7460, prevNav: 324.0960, change: 2.6500, changePercent: 0.82, navDate: "14-12-2026" },
    { schemeCode: "118825", schemeName: "Mirae Asset Large Cap Fund - Direct Plan - Growth", fundHouse: "Mirae Asset Mutual Fund", category: "Large Cap", nav: 136.8920, prevNav: 136.9110, change: -0.0190, changePercent: -0.01, navDate: "14-12-2026" },
    { schemeCode: "119242", schemeName: "DSP ELSS Tax Saver Fund - Direct Plan - Growth", fundHouse: "DSP Mutual Fund", category: "ELSS", nav: 166.7780, prevNav: 166.5690, change: 0.2090, changePercent: 0.13, navDate: "14-12-2026" },
    { schemeCode: "120465", schemeName: "Axis Large Cap Fund - Direct Plan - Growth", fundHouse: "Axis Mutual Fund", category: "Large Cap", nav: 76.3300, prevNav: 76.2500, change: 0.0800, changePercent: 0.10, navDate: "14-12-2026" },
    { schemeCode: "118955", schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth", fundHouse: "HDFC Mutual Fund", category: "Flexi Cap", nav: 2476.4490, prevNav: 2472.9780, change: 3.4710, changePercent: 0.14, navDate: "14-12-2026" },
    { schemeCode: "119533", schemeName: "Aditya Birla SL Corporate Bond Fund - Direct Growth", fundHouse: "Aditya Birla SL MF", category: "Debt", nav: 122.3514, prevNav: 122.2531, change: 0.0983, changePercent: 0.08, navDate: "14-12-2026" },
  ];

  const COMMODITIES = [
    { symbol: "GC=F", name: "Gold", category: "Precious Metals", unit: "troy oz", priceUsd: 3730.20, prevCloseUsd: 3712.50, fxRateInr: 91.99, priceInr: 343141.10, prevCloseInr: 341512.88, changeUsd: 17.70, changeInr: 1628.22, changePercent: 0.48 },
    { symbol: "SI=F", name: "Silver", category: "Precious Metals", unit: "troy oz", priceUsd: 43.18, prevCloseUsd: 42.85, fxRateInr: 91.99, priceInr: 3972.13, prevCloseInr: 3941.77, changeUsd: 0.33, changeInr: 30.36, changePercent: 0.77 },
    { symbol: "CL=F", name: "Crude Oil (WTI)", category: "Energy", unit: "barrel", priceUsd: 77.32, prevCloseUsd: 76.90, fxRateInr: 91.99, priceInr: 7112.67, prevCloseInr: 7074.03, changeUsd: 0.42, changeInr: 38.64, changePercent: 0.55 },
    { symbol: "BZ=F", name: "Brent Crude", category: "Energy", unit: "barrel", priceUsd: 82.89, prevCloseUsd: 82.40, fxRateInr: 91.99, priceInr: 7625.05, prevCloseInr: 7579.98, changeUsd: 0.49, changeInr: 45.07, changePercent: 0.59 },
    { symbol: "NG=F", name: "Natural Gas", category: "Energy", unit: "MMBtu", priceUsd: 3.879, prevCloseUsd: 3.820, fxRateInr: 91.99, priceInr: 356.83, prevCloseInr: 351.40, changeUsd: 0.059, changeInr: 5.43, changePercent: 1.54 },
    { symbol: "HG=F", name: "Copper", category: "Industrial Metals", unit: "lb", priceUsd: 5.298, prevCloseUsd: 5.240, fxRateInr: 91.99, priceInr: 487.36, prevCloseInr: 482.03, changeUsd: 0.058, changeInr: 5.33, changePercent: 1.11 },
  ];

  // Deterministic pseudo-random generator so each symbol + timeframe renders consistently
  function seededRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getExchangeMarketStatus({ timeZone, openHour, openMin, closeHour, closeMin, tag }) {
    try {
      const nowLocal = new Date(
        new Date().toLocaleString("en-US", { timeZone })
      );
      const day = nowLocal.getDay(); // 0=Sun..6=Sat
      const secsNow =
        nowLocal.getHours() * 3600 + nowLocal.getMinutes() * 60 + nowLocal.getSeconds();
      const openSecs = openHour * 3600 + openMin * 60;
      const closeSecs = closeHour * 3600 + closeMin * 60;

      const formatDuration = (totalSecs) => {
        const s = Math.max(0, Math.floor(totalSecs));
        const d = Math.floor(s / 86400);
        const h = Math.floor((s % 86400) / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        if (d > 0) return `${d}d ${h}h ${m}m`;
        if (h > 0) return `${h}h ${m}m ${sec}s`;
        return `${m}m ${sec}s`;
      };

      const isWeekday = day >= 1 && day <= 5;
      if (isWeekday && secsNow >= openSecs && secsNow <= closeSecs) {
        const remaining = closeSecs - secsNow;
        const dur = formatDuration(remaining);
        return {
          isOpen: true,
          label: `${tag} Market Open · Closing in ${dur}`,
          shortLabel: `${tag} Open · Closes in ${dur}`,
        };
      }

      let daysUntilOpen = 0;
      if (isWeekday && secsNow < openSecs) {
        daysUntilOpen = 0;
      } else {
        daysUntilOpen = 1;
        let nextDay = (day + 1) % 7;
        while (nextDay === 0 || nextDay === 6) {
          daysUntilOpen++;
          nextDay = (nextDay + 1) % 7;
        }
      }
      const secsUntilOpen = daysUntilOpen * 86400 + (openSecs - secsNow);
      const dur = formatDuration(secsUntilOpen);
      return {
        isOpen: false,
        label: `${tag} Market Closed · Opens in ${dur}`,
        shortLabel: `${tag} Closed · Opens in ${dur}`,
      };
    } catch {
      return {
        isOpen: false,
        label: `${tag} Market Closed`,
        shortLabel: `${tag} Closed`,
      };
    }
  }

  function getNseMarketStatus() {
    return getExchangeMarketStatus({
      timeZone: "Asia/Kolkata",
      openHour: 9,
      openMin: 15,
      closeHour: 15,
      closeMin: 30,
      tag: "NSE",
    });
  }

  function getUsMarketStatus() {
    return getExchangeMarketStatus({
      timeZone: "America/New_York",
      openHour: 9,
      openMin: 30,
      closeHour: 16,
      closeMin: 0,
      tag: "US",
    });
  }

  function isNseMarketOpen() {
    return getNseMarketStatus().isOpen;
  }

  function isUsMarketOpen() {
    return getUsMarketStatus().isOpen;
  }

  // Returns the previous weekday (Mon-Fri) on or before the given Date
  function snapToWeekday(date) {
    const d = new Date(date);
    while (d.getDay() === 0 || d.getDay() === 6) {
      d.setDate(d.getDate() - 1);
    }
    return d;
  }

  // Steps back N trading days (skipping Saturdays and Sundays)
  function subtractTradingDays(fromDate, tradingDays) {
    const d = snapToWeekday(fromDate);
    let remaining = tradingDays;
    while (remaining > 0) {
      d.setDate(d.getDate() - 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) {
        remaining--;
      }
    }
    return d;
  }

  function generateSeries(symbol, basePrice, timeframe) {
    const config = {
      "1D": { points: 32, volatility: 0.004, labelStep: "intraday" },
      "1W": { points: 5, volatility: 0.009, labelStep: "tradingDay" },
      "1M": { points: 22, volatility: 0.015, labelStep: "tradingDay" },
      "3M": { points: 45, volatility: 0.022, labelStep: "tradingDay" },
      "6M": { points: 26, volatility: 0.027, labelStep: "week" },
      "1Y": { points: 52, volatility: 0.032, labelStep: "week" },
      "5Y": { points: 60, volatility: 0.048, labelStep: "month" },
    }[timeframe] || { points: 22, volatility: 0.015, labelStep: "tradingDay" };

    const rand = seededRandom(symbol + "_" + timeframe);
    const points = [];
    let current = basePrice * (0.94 + rand() * 0.08);
    const now = snapToWeekday(new Date());

    for (let i = config.points - 1; i >= 0; i--) {
      const drift = (basePrice - current) / (i + 3);
      const shock = (rand() - 0.49) * basePrice * config.volatility;
      const open = current;
      const close = Math.max(1, open + drift + shock);
      const spread = Math.abs(close - open) + basePrice * config.volatility * 0.45 * rand();
      const high = Math.max(open, close) + spread * rand();
      const low = Math.max(0.5, Math.min(open, close) - spread * rand());
      const volume = Math.round((0.8 + rand() * 8.5) * 1000000);

      let label = "";
      if (config.labelStep === "intraday") {
        // NSE market hours: 09:15 to 15:30 IST
        const minutesFromOpen = (config.points - 1 - i) * 12;
        const hr = 9 + Math.floor((15 + minutesFromOpen) / 60);
        const min = (15 + minutesFromOpen) % 60;
        label = `${String(hr).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
      } else if (config.labelStep === "month") {
        const d = new Date(now);
        d.setMonth(d.getMonth() - i);
        const wd = snapToWeekday(d);
        label = wd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      } else if (config.labelStep === "week") {
        const d = new Date(now);
        d.setDate(d.getDate() - i * 7);
        const wd = snapToWeekday(d);
        label = wd.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      } else {
        const wd = subtractTradingDays(now, i);
        label = wd.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
      }

      points.push({
        label,
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
        volume,
      });

      current = close;
    }

    const last = points[points.length - 1];
    last.close = Number(basePrice.toFixed(2));
    last.high = Math.max(last.high, last.close);
    last.low = Math.min(last.low, last.close);

    return points;
  }

  function formatCurrency(value, currency = "INR") {
    const num = Number(value) || 0;
    if (currency === "USD_NATIVE") {
      return `$${num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    if (currency === "USD") {
      const usdVal = num / 84.2;
      return `$${usdVal.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function formatStockPrice(value, exchange) {
    const num = Number(value) || 0;
    if (exchange === "NASDAQ" || exchange === "NYSE") {
      return `$${num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function formatCompactVolume(num) {
    if (typeof num === "string") return num;
    if (num >= 1e7) return (num / 1e7).toFixed(2) + " Cr";
    if (num >= 1e5) return (num / 1e5).toFixed(2) + " L";
    if (num >= 1e3) return (num / 1e3).toFixed(1) + "K";
    return String(num);
  }

  return {
    STOCKS,
    US_STOCKS,
    MUTUAL_FUNDS,
    COMMODITIES,
    INDICES,
    isNseMarketOpen,
    getNseMarketStatus,
    isUsMarketOpen,
    getUsMarketStatus,
    generateSeries,
    formatCurrency,
    formatStockPrice,
    formatCompactVolume,
  };
})();
