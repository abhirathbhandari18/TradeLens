-- TradeLens MySQL Schema (Aiven / MySQL 8.0+)

USE defaultdb;

DROP VIEW IF EXISTS bse_stocks;
DROP VIEW IF EXISTS nse_stocks;
DROP TABLE IF EXISTS watchlist;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS holdings;
DROP TABLE IF EXISTS indices;
DROP TABLE IF EXISTS stocks;
DROP TABLE IF EXISTS users;

-- 1. Stocks table (20 NSE + 20 BSE shares)
CREATE TABLE stocks (
    symbol VARCHAR(20) PRIMARY KEY,
    company_name VARCHAR(100) NOT NULL,
    exchange VARCHAR(10) NOT NULL DEFAULT 'NSE',
    sector VARCHAR(50) NOT NULL,
    current_price DECIMAL(12, 2) NOT NULL,
    previous_close DECIMAL(12, 2) NOT NULL,
    day_high DECIMAL(12, 2) NOT NULL,
    day_low DECIMAL(12, 2) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 1b. Market Indices table (Sensex, Nifty 50, Bank Nifty)
CREATE TABLE indices (
    symbol VARCHAR(20) PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    exchange VARCHAR(10) NOT NULL,
    current_price DECIMAL(12, 2) NOT NULL,
    previous_close DECIMAL(12, 2) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 1c. US Stocks table (20 NASDAQ / NYSE shares)
CREATE TABLE us_stocks (
    symbol VARCHAR(20) PRIMARY KEY,
    company_name VARCHAR(100) NOT NULL,
    exchange VARCHAR(10) NOT NULL DEFAULT 'NASDAQ',
    sector VARCHAR(50) NOT NULL,
    current_price DECIMAL(12, 2) NOT NULL,
    previous_close DECIMAL(12, 2) NOT NULL,
    day_high DECIMAL(12, 2) NOT NULL,
    day_low DECIMAL(12, 2) NOT NULL,
    volume BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 1d. Mutual Funds table (20 top Indian schemes, NAV updated once daily at midnight)
CREATE TABLE mutual_funds (
    scheme_code VARCHAR(20) PRIMARY KEY,
    scheme_name VARCHAR(150) NOT NULL,
    fund_house VARCHAR(100) NOT NULL,
    category VARCHAR(60) NOT NULL,
    nav DECIMAL(12, 4) NOT NULL,
    prev_nav DECIMAL(12, 4) NOT NULL,
    nav_date VARCHAR(20) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 1e. Commodities table (Gold, Silver, Crude Oil, Brent Crude, Natural Gas, Copper)
CREATE TABLE commodities (
    symbol VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    price_usd DECIMAL(12, 4) NOT NULL,
    prev_close_usd DECIMAL(12, 4) NOT NULL,
    fx_rate_inr DECIMAL(10, 4) NOT NULL DEFAULT 91.9900,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE OR REPLACE VIEW nse_stocks AS
SELECT * FROM stocks WHERE exchange = 'NSE';

CREATE OR REPLACE VIEW bse_stocks AS
SELECT * FROM stocks WHERE exchange = 'BSE';

-- 2. Users table (profile, KYC, bank details, wallet)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trade_id VARCHAR(30) UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    pan_card VARCHAR(10),
    phone VARCHAR(20),
    dob DATE,
    kyc_status VARCHAR(20) DEFAULT 'Verified',
    trading_style VARCHAR(40) DEFAULT 'Swing Trader',
    bank_name VARCHAR(100) DEFAULT 'HDFC Bank',
    account_number VARCHAR(30) DEFAULT '50100482910482',
    ifsc_code VARCHAR(15) DEFAULT 'HDFC0001245',
    account_type VARCHAR(30) DEFAULT 'Savings',
    demat_id VARCHAR(30) DEFAULT '1208160048291042',
    wallet_balance DECIMAL(15, 2) NOT NULL DEFAULT 145000.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Holdings table
CREATE TABLE holdings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    quantity INT NOT NULL CHECK (quantity >= 0),
    avg_buy_price DECIMAL(12, 2) NOT NULL CHECK (avg_buy_price >= 0),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_holdings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_holdings_stock FOREIGN KEY (symbol) REFERENCES stocks(symbol) ON DELETE CASCADE,
    CONSTRAINT uq_user_stock UNIQUE (user_id, symbol)
);

-- 4. Orders table
CREATE TABLE orders (
    order_id VARCHAR(36) PRIMARY KEY,
    user_id INT NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    type VARCHAR(10) NOT NULL,
    order_mode VARCHAR(10) NOT NULL DEFAULT 'MARKET',
    quantity INT NOT NULL CHECK (quantity > 0),
    price DECIMAL(12, 2) NOT NULL CHECK (price > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_orders_stock FOREIGN KEY (symbol) REFERENCES stocks(symbol) ON DELETE CASCADE
);

-- 5. Watchlist table
CREATE TABLE watchlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    symbol VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_watchlist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_watchlist_stock FOREIGN KEY (symbol) REFERENCES stocks(symbol) ON DELETE CASCADE,
    CONSTRAINT uq_watchlist_user_symbol UNIQUE (user_id, symbol)
);

-- SEED 20 NSE + 20 BSE STOCKS
INSERT INTO stocks (symbol, company_name, exchange, sector, current_price, previous_close, day_high, day_low) VALUES
('RELIANCE', 'Reliance Industries Ltd.', 'NSE', 'Energy & Telecom', 1284.50, 1269.00, 1291.20, 1265.40),
('TCS', 'Tata Consultancy Services Ltd.', 'NSE', 'IT Services', 4142.80, 4110.00, 4158.90, 4102.15),
('HDFCBANK', 'HDFC Bank Ltd.', 'NSE', 'Banking', 1742.30, 1755.00, 1760.40, 1736.80),
('INFY', 'Infosys Ltd.', 'NSE', 'IT Services', 1865.75, 1844.00, 1872.00, 1839.50),
('ICICIBANK', 'ICICI Bank Ltd.', 'NSE', 'Banking', 1298.40, 1285.00, 1304.00, 1281.20),
('SBIN', 'State Bank of India', 'NSE', 'Banking', 814.60, 821.50, 824.00, 810.40),
('BHARTIARTL', 'Bharti Airtel Ltd.', 'NSE', 'Telecom', 1592.15, 1571.00, 1598.50, 1568.00),
('ITC', 'ITC Ltd.', 'NSE', 'FMCG', 478.25, 475.50, 480.10, 474.20),
('EICHERMOT', 'Eicher Motors Ltd.', 'NSE', 'Automotive', 4890.00, 4850.00, 4920.00, 4830.00),
('LT', 'Larsen & Toubro Ltd.', 'NSE', 'Infrastructure', 3588.40, 3550.00, 3599.00, 3542.50),
('AXISBANK', 'Axis Bank Ltd.', 'NSE', 'Banking', 1154.20, 1146.00, 1161.40, 1141.50),
('KOTAKBANK', 'Kotak Mahindra Bank Ltd.', 'NSE', 'Banking', 1768.90, 1778.00, 1784.00, 1762.10),
('WIPRO', 'Wipro Ltd.', 'NSE', 'IT Services', 564.35, 557.20, 567.80, 555.90),
('HINDUNILVR', 'Hindustan Unilever Ltd.', 'NSE', 'FMCG', 2418.60, 2435.00, 2441.00, 2411.25),
('SUNPHARMA', 'Sun Pharmaceutical Ind.', 'NSE', 'Pharma', 1812.45, 1789.00, 1819.90, 1785.40),
('MARUTI', 'Maruti Suzuki India Ltd.', 'NSE', 'Automotive', 11240.00, 11125.00, 11295.00, 11090.00),
('BAJFINANCE', 'Bajaj Finance Ltd.', 'NSE', 'Financials', 6785.50, 6842.00, 6860.00, 6755.00),
('TATASTEEL', 'Tata Steel Ltd.', 'NSE', 'Metals', 144.85, 142.80, 145.60, 142.10),
('ASIANPAINT', 'Asian Paints Ltd.', 'NSE', 'Consumer', 2496.15, 2518.00, 2524.50, 2489.00),
('ADANIENT', 'Adani Enterprises Ltd.', 'NSE', 'Conglomerate', 2842.70, 2801.00, 2864.00, 2792.50),
-- 20 BSE STOCKS
('TITAN.BO', 'Titan Company Ltd.', 'BSE', 'Consumer', 3395.40, 3362.00, 3412.00, 3350.00),
('HCLTECH.BO', 'HCL Technologies Ltd.', 'BSE', 'IT Services', 1894.20, 1872.50, 1905.00, 1865.00),
('BAJAJ-AUTO.BO', 'Bajaj Auto Ltd.', 'BSE', 'Automotive', 8940.50, 8865.00, 8995.00, 8820.00),
('ULTRACEMCO.BO', 'UltraTech Cement Ltd.', 'BSE', 'Infrastructure', 11420.00, 11310.00, 11485.00, 11260.00),
('M&M.BO', 'Mahindra & Mahindra Ltd.', 'BSE', 'Automotive', 3015.80, 2975.00, 3038.00, 2962.00),
('NTPC.BO', 'NTPC Ltd.', 'BSE', 'Energy', 356.40, 352.10, 359.80, 350.20),
('POWERGRID.BO', 'Power Grid Corp. of India', 'BSE', 'Energy', 318.75, 315.40, 321.20, 314.00),
('ONGC.BO', 'Oil & Natural Gas Corp.', 'BSE', 'Energy', 254.30, 251.80, 256.90, 250.40),
('COALINDIA.BO', 'Coal India Ltd.', 'BSE', 'Metals', 412.60, 408.00, 415.50, 406.10),
('JSWSTEEL.BO', 'JSW Steel Ltd.', 'BSE', 'Metals', 964.25, 952.00, 971.00, 948.50),
('TECHM.BO', 'Tech Mahindra Ltd.', 'BSE', 'IT Services', 1712.40, 1695.00, 1724.00, 1688.00),
('NESTLEIND.BO', 'Nestle India Ltd.', 'BSE', 'FMCG', 2248.90, 2265.00, 2272.00, 2240.00),
('TRENT.BO', 'Trent Ltd.', 'BSE', 'Consumer', 6845.00, 6750.00, 6890.00, 6725.00),
('BEL.BO', 'Bharat Electronics Ltd.', 'BSE', 'Defence', 298.45, 293.80, 301.00, 292.10),
('HAL.BO', 'Hindustan Aeronautics Ltd.', 'BSE', 'Defence', 4285.60, 4230.00, 4315.00, 4210.00),
('ETERNAL.BO', 'Eternal Ltd. (Zomato)', 'BSE', 'Consumer Tech', 274.80, 268.50, 277.90, 267.00),
('DMART.BO', 'Avenue Supermarts Ltd.', 'BSE', 'Consumer', 3712.00, 3745.00, 3758.00, 3695.00),
('CIPLA.BO', 'Cipla Ltd.', 'BSE', 'Pharma', 1488.30, 1472.00, 1496.00, 1468.00),
('DRREDDY.BO', 'Dr. Reddys Laboratories', 'BSE', 'Pharma', 1264.75, 1252.00, 1271.50, 1248.00),
('INDUSINDBK.BO', 'IndusInd Bank Ltd.', 'BSE', 'Banking', 982.40, 991.00, 996.00, 978.50);

-- SEED MARKET INDICES
INSERT INTO indices (symbol, name, exchange, current_price, previous_close) VALUES
('SENSEX', 'BSE SENSEX', 'BSE', 84489.31, 84605.20),
('NIFTY', 'NIFTY 50', 'NSE', 24615.80, 24508.35),
('BANKNIFTY', 'BANK NIFTY', 'NSE', 52980.25, 52745.10);

-- SEED 20 US STOCKS (USD)
INSERT INTO us_stocks (symbol, company_name, exchange, sector, current_price, previous_close, day_high, day_low, volume) VALUES
('AAPL', 'Apple Inc.', 'NASDAQ', 'Technology', 228.45, 225.80, 229.40, 225.10, 48200000),
('MSFT', 'Microsoft Corp.', 'NASDAQ', 'Technology', 417.90, 414.20, 419.50, 413.10, 21400000),
('NVDA', 'NVIDIA Corp.', 'NASDAQ', 'Semiconductors', 141.25, 143.90, 144.60, 140.15, 194600000),
('GOOGL', 'Alphabet Inc.', 'NASDAQ', 'Communication', 176.80, 175.10, 177.45, 174.60, 19800000),
('AMZN', 'Amazon.com Inc.', 'NASDAQ', 'Consumer', 205.60, 203.10, 206.40, 202.45, 33700000),
('META', 'Meta Platforms Inc.', 'NASDAQ', 'Communication', 584.30, 578.00, 586.50, 576.40, 12900000),
('TSLA', 'Tesla Inc.', 'NASDAQ', 'Automotive', 338.15, 345.00, 346.90, 335.80, 76500000),
('AVGO', 'Broadcom Inc.', 'NASDAQ', 'Semiconductors', 178.40, 176.20, 179.90, 175.10, 22400000),
('JPM', 'JPMorgan Chase & Co.', 'NYSE', 'Financials', 242.10, 241.00, 243.20, 240.30, 8400000),
('V', 'Visa Inc.', 'NYSE', 'Financials', 312.50, 310.20, 314.00, 309.40, 6100000),
('MA', 'Mastercard Inc.', 'NYSE', 'Financials', 524.80, 521.40, 527.10, 519.80, 2900000),
('WMT', 'Walmart Inc.', 'NYSE', 'Consumer', 91.45, 90.80, 92.10, 90.25, 14500000),
('COST', 'Costco Wholesale Corp.', 'NASDAQ', 'Consumer', 958.20, 951.00, 962.40, 948.90, 2100000),
('NFLX', 'Netflix Inc.', 'NASDAQ', 'Communication', 892.30, 885.50, 898.00, 881.20, 3800000),
('AMD', 'Advanced Micro Devices', 'NASDAQ', 'Semiconductors', 138.60, 140.10, 141.20, 137.40, 42100000),
('INTC', 'Intel Corp.', 'NASDAQ', 'Semiconductors', 24.15, 24.50, 24.75, 23.90, 58400000),
('ORCL', 'Oracle Corp.', 'NYSE', 'Technology', 184.70, 182.90, 186.10, 181.80, 9200000),
('CRM', 'Salesforce Inc.', 'NYSE', 'Technology', 342.90, 339.60, 345.20, 338.10, 5400000),
('DIS', 'Walt Disney Co.', 'NYSE', 'Communication', 114.20, 113.40, 115.05, 112.80, 11200000),
('KO', 'Coca-Cola Co.', 'NYSE', 'FMCG', 63.85, 63.40, 64.15, 63.10, 13800000);

-- SEED 20 TOP INDIAN MUTUAL FUNDS (Direct Plan - Growth, verified AMFI categories)
INSERT INTO mutual_funds (scheme_code, scheme_name, fund_house, category, nav, prev_nav, nav_date) VALUES
('122639', 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth', 'PPFAS Mutual Fund', 'Flexi Cap', 97.0123, 97.2656, '14-12-2026'),
('125497', 'SBI Small Cap Fund - Direct Plan - Growth', 'SBI Mutual Fund', 'Small Cap', 213.0909, 212.8198, '14-12-2026'),
('118989', 'HDFC Mid Cap Fund - Direct Plan - Growth', 'HDFC Mutual Fund', 'Mid Cap', 234.1910, 233.3510, '14-12-2026'),
('120503', 'Axis ELSS Tax Saver Fund - Direct Plan - Growth', 'Axis Mutual Fund', 'ELSS', 119.9309, 119.8303, '14-12-2026'),
('120716', 'UTI Nifty 50 Index Fund - Direct Plan - Growth', 'UTI Mutual Fund', 'Index', 182.6760, 182.6105, '14-12-2026'),
('119598', 'SBI Large Cap Fund - Direct Plan - Growth', 'SBI Mutual Fund', 'Large Cap', 110.9556, 110.7636, '14-12-2026'),
('118834', 'Mirae Asset Large & Midcap Fund - Direct Plan - Growth', 'Mirae Asset Mutual Fund', 'Large & Mid Cap', 186.8330, 186.4900, '14-12-2026'),
('119062', 'HDFC Aggressive Hybrid Fund - Direct Plan - Growth', 'HDFC Mutual Fund', 'Hybrid', 131.7440, 131.5570, '14-12-2026'),
('120828', 'Quant Small Cap Fund - Direct Plan - Growth', 'Quant Mutual Fund', 'Small Cap', 308.1734, 309.2762, '14-12-2026'),
('118778', 'Nippon India Small Cap Fund - Direct Plan - Growth', 'Nippon India Mutual Fund', 'Small Cap', 206.4083, 206.5713, '14-12-2026'),
('125354', 'Axis Small Cap Fund - Direct Plan - Growth', 'Axis Mutual Fund', 'Small Cap', 139.5200, 139.1400, '14-12-2026'),
('119551', 'Aditya Birla SL Banking & PSU Debt Fund - Direct Plan', 'Aditya Birla SL MF', 'Debt', 107.5716, 107.4929, '14-12-2026'),
('120586', 'ICICI Prudential Large Cap Fund - Direct Plan - Growth', 'ICICI Prudential MF', 'Large Cap', 126.9700, 126.8000, '14-12-2026'),
('118551', 'Franklin U.S. Opportunities Equity FoF - Direct Growth', 'Franklin Templeton MF', 'International', 90.7979, 91.8407, '14-12-2026'),
('120164', 'Kotak Small Cap Fund - Direct Plan - Growth', 'Kotak Mahindra MF', 'Small Cap', 326.7460, 324.0960, '14-12-2026'),
('118825', 'Mirae Asset Large Cap Fund - Direct Plan - Growth', 'Mirae Asset Mutual Fund', 'Large Cap', 136.8920, 136.9110, '14-12-2026'),
('119242', 'DSP ELSS Tax Saver Fund - Direct Plan - Growth', 'DSP Mutual Fund', 'ELSS', 166.7780, 166.5690, '14-12-2026'),
('120465', 'Axis Large Cap Fund - Direct Plan - Growth', 'Axis Mutual Fund', 'Large Cap', 76.3300, 76.2500, '14-12-2026'),
('118955', 'HDFC Flexi Cap Fund - Direct Plan - Growth', 'HDFC Mutual Fund', 'Flexi Cap', 2476.4490, 2472.9780, '14-12-2026'),
('119533', 'Aditya Birla SL Corporate Bond Fund - Direct Growth', 'Aditya Birla SL MF', 'Debt', 122.3514, 122.2531, '14-12-2026');

-- SEED 6 COMMODITIES (USD base + live USD/INR conversion)
INSERT INTO commodities (symbol, name, category, unit, price_usd, prev_close_usd, fx_rate_inr) VALUES
('GC=F', 'Gold', 'Precious Metals', 'troy oz', 3730.2000, 3712.5000, 91.9900),
('SI=F', 'Silver', 'Precious Metals', 'troy oz', 43.1800, 42.8500, 91.9900),
('CL=F', 'Crude Oil (WTI)', 'Energy', 'barrel', 77.3200, 76.9000, 91.9900),
('BZ=F', 'Brent Crude', 'Energy', 'barrel', 82.8900, 82.4000, 91.9900),
('NG=F', 'Natural Gas', 'Energy', 'MMBtu', 3.8790, 3.8200, 91.9900),
('HG=F', 'Copper', 'Industrial Metals', 'lb', 5.2980, 5.2400, 91.9900);

-- SEED DEMO USER (password: 'demo1234')
INSERT INTO users (id, trade_id, name, email, password_hash, pan_card, phone, dob, kyc_status, trading_style, bank_name, account_number, ifsc_code, account_type, demat_id, wallet_balance) VALUES
(1, 'TL-849201', 'Abhirath Bhandari', 'demo@tradelens.in', 'demo1234', 'ABCDE1234F', '+91 98765 43210', '2000-01-15', 'Verified', 'Swing Trader', 'HDFC Bank', '50100482910482', 'HDFC0001245', 'Savings', '1208160048291042', 145000.00);

INSERT INTO holdings (user_id, symbol, quantity, avg_buy_price) VALUES
(1, 'RELIANCE', 15, 1210.00),
(1, 'TCS', 5, 3980.00),
(1, 'HDFCBANK', 12, 1690.00),
(1, 'ITC', 40, 452.50);

INSERT INTO orders (order_id, user_id, symbol, type, order_mode, quantity, price, status, created_at) VALUES
('ORD-90412', 1, 'RELIANCE', 'BUY', 'MARKET', 5, 1280.40, 'COMPLETED', NOW() - INTERVAL 1 DAY),
('ORD-90388', 1, 'ITC', 'BUY', 'LIMIT', 20, 472.00, 'COMPLETED', NOW() - INTERVAL 2 DAY),
('ORD-90311', 1, 'EICHERMOT', 'SELL', 'MARKET', 10, 4850.00, 'COMPLETED', NOW() - INTERVAL 3 DAY);

INSERT INTO watchlist (user_id, symbol) VALUES
(1, 'RELIANCE'),
(1, 'TCS'),
(1, 'INFY');
