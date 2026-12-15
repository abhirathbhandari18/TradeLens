package com.tradelens.dao;

import com.tradelens.model.Stock;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;

/**
 * TradeLens - Stock Data Access Object (Arnav's Module 2)
 *
 * Responsibilities:
 * 1. Retrieve all stocks from MySQL (`SELECT * FROM stocks;`).
 * 2. Convert database result rows into Stock model objects.
 * 3. Load the 20 NSE stocks seeded in the database.
 * 4. Return stocks inside an appropriate Java Collection (List<Stock>).
 * 5. Handle SQL errors and manage JDBC resources safely using try-with-resources.
 * 6. Integrate with DBConnectionManager without creating redundant connections.
 */
public class StockDAO {

    /**
     * Executes 'SELECT * FROM stocks;' and maps all rows into Stock objects.
     *
     * @return List of Stock objects sorted alphabetically by symbol
     * @throws SQLException if a database access error occurs
     */
    public List<Stock> getAllStocks() throws SQLException {
        List<Stock> stockList = new ArrayList<>();
        String sql = "SELECT symbol, company_name, sector, current_price, previous_close, day_high, day_low " +
                     "FROM stocks ORDER BY symbol ASC;";

        // try-with-resources guarantees automatic closure of Connection, PreparedStatement, and ResultSet
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                Stock stock = mapResultSetToStock(rs);
                stockList.add(stock);
            }
        } catch (SQLException e) {
            System.err.println("[StockDAO.getAllStocks] SQL Exception occurred: " + e.getMessage());
            throw e;
        }

        return stockList;
    }

    /**
     * Retrieves a single stock by its ticker symbol.
     *
     * @param symbol Stock ticker (e.g., "RELIANCE")
     * @return Stock object if found, or null if nonexistent
     * @throws SQLException on database error
     */
    public Stock getStockBySymbol(String symbol) throws SQLException {
        if (symbol == null || symbol.trim().isEmpty()) {
            return null;
        }

        String sql = "SELECT symbol, company_name, sector, current_price, previous_close, day_high, day_low " +
                     "FROM stocks WHERE symbol = ? LIMIT 1;";

        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, symbol.trim().toUpperCase());

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapResultSetToStock(rs);
                }
            }
        } catch (SQLException e) {
            System.err.println("[StockDAO.getStockBySymbol] SQL Exception for symbol " + symbol + ": " + e.getMessage());
            throw e;
        }

        return null;
    }

    /**
     * Verifies whether a stock symbol exists in the database.
     */
    public boolean exists(String symbol) throws SQLException {
        if (symbol == null || symbol.trim().isEmpty()) return false;
        String sql = "SELECT 1 FROM stocks WHERE symbol = ? LIMIT 1;";

        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, symbol.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    /**
     * Persists live market prices (current_price, day_high, day_low) back into Aiven MySQL stocks table.
     */
    public void updateStockPricesBatch(Collection<Stock> stocks) throws SQLException {
        if (stocks == null || stocks.isEmpty()) return;
        String sql = "UPDATE stocks SET current_price = ?, previous_close = ?, day_high = ?, day_low = ? WHERE symbol = ?";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            for (Stock s : stocks) {
                ps.setBigDecimal(1, s.getCurrentPrice());
                ps.setBigDecimal(2, s.getPreviousClose());
                ps.setBigDecimal(3, s.getDayHigh());
                ps.setBigDecimal(4, s.getDayLow());
                ps.setString(5, s.getSymbol());
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    /**
     * Loads all 20 US stocks from the us_stocks table.
     */
    public List<Stock> getAllUsStocks() throws SQLException {
        List<Stock> list = new ArrayList<>();
        String sql = "SELECT symbol, company_name, exchange, sector, current_price, previous_close, day_high, day_low, volume " +
                "FROM us_stocks ORDER BY symbol ASC";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Stock s = new Stock(
                        rs.getString("symbol"),
                        rs.getString("company_name"),
                        rs.getString("sector"),
                        rs.getBigDecimal("current_price"),
                        rs.getBigDecimal("previous_close"),
                        rs.getBigDecimal("day_high"),
                        rs.getBigDecimal("day_low")
                );
                s.setExchange(rs.getString("exchange"));
                s.setVolume(rs.getLong("volume"));
                list.add(s);
            }
        }
        return list;
    }

    /**
     * Persists live Alpaca US stock quotes into the us_stocks table.
     */
    public void updateUsStockPricesBatch(Collection<Stock> usStocks) throws SQLException {
        if (usStocks == null || usStocks.isEmpty()) return;
        String sql = "UPDATE us_stocks SET current_price = ?, previous_close = ?, day_high = ?, day_low = ?, volume = ? WHERE symbol = ?";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            for (Stock s : usStocks) {
                ps.setBigDecimal(1, s.getCurrentPrice());
                ps.setBigDecimal(2, s.getPreviousClose());
                ps.setBigDecimal(3, s.getDayHigh());
                ps.setBigDecimal(4, s.getDayLow());
                ps.setLong(5, s.getVolume());
                ps.setString(6, s.getSymbol());
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    /**
     * Loads Sensex, Nifty, and BankNifty rows from the indices table.
     */
    public List<Map<String, Object>> getAllIndices() throws SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT symbol, name, exchange, current_price, previous_close FROM indices";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                double price = rs.getDouble("current_price");
                double prev = rs.getDouble("previous_close");
                double change = Math.round((price - prev) * 100.0) / 100.0;
                double pct = prev > 0 ? Math.round((change / prev) * 10000.0) / 100.0 : 0.0;
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("symbol", rs.getString("symbol"));
                m.put("name", rs.getString("name"));
                m.put("exchange", rs.getString("exchange"));
                m.put("price", price);
                m.put("previousClose", prev);
                m.put("change", change);
                m.put("changePercent", pct);
                list.add(m);
            }
        }
        return list;
    }

    /**
     * Persists live Sensex, Nifty, and BankNifty values into the indices table.
     */
    public void updateIndicesBatch(List<Map<String, Object>> indices) throws SQLException {
        if (indices == null || indices.isEmpty()) return;
        String sql = "UPDATE indices SET current_price = ?, previous_close = ? WHERE symbol = ?";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            for (Map<String, Object> idx : indices) {
                ps.setDouble(1, ((Number) idx.get("price")).doubleValue());
                ps.setDouble(2, ((Number) idx.get("previousClose")).doubleValue());
                ps.setString(3, (String) idx.get("symbol"));
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    /**
     * Loads all 20 mutual funds from the mutual_funds table.
     */
    public List<Map<String, Object>> getAllMutualFunds() throws SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT scheme_code, scheme_name, fund_house, category, nav, prev_nav, nav_date " +
                "FROM mutual_funds ORDER BY scheme_name ASC";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                double nav = rs.getDouble("nav");
                double prevNav = rs.getDouble("prev_nav");
                double change = Math.round((nav - prevNav) * 10000.0) / 10000.0;
                double pct = prevNav > 0 ? Math.round(((nav - prevNav) / prevNav) * 10000.0) / 100.0 : 0.0;
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("schemeCode", rs.getString("scheme_code"));
                m.put("schemeName", rs.getString("scheme_name"));
                m.put("fundHouse", rs.getString("fund_house"));
                m.put("category", rs.getString("category"));
                m.put("nav", nav);
                m.put("prevNav", prevNav);
                m.put("change", change);
                m.put("changePercent", pct);
                m.put("navDate", rs.getString("nav_date"));
                list.add(m);
            }
        }
        return list;
    }

    /**
     * Persists updated daily mutual fund NAVs into the mutual_funds table.
     */
    public void updateMutualFundsBatch(List<Map<String, Object>> funds) throws SQLException {
        if (funds == null || funds.isEmpty()) return;
        String sql = "UPDATE mutual_funds SET nav = ?, prev_nav = ?, nav_date = ? WHERE scheme_code = ?";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            for (Map<String, Object> f : funds) {
                ps.setDouble(1, ((Number) f.get("nav")).doubleValue());
                ps.setDouble(2, ((Number) f.get("prevNav")).doubleValue());
                ps.setString(3, (String) f.get("navDate"));
                ps.setString(4, (String) f.get("schemeCode"));
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    /**
     * Loads all 6 commodities from the commodities table.
     */
    public List<Map<String, Object>> getAllCommodities() throws SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql = "SELECT symbol, name, category, unit, price_usd, prev_close_usd, fx_rate_inr FROM commodities ORDER BY name ASC";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                double usd = rs.getDouble("price_usd");
                double prevUsd = rs.getDouble("prev_close_usd");
                double fx = rs.getDouble("fx_rate_inr");
                double inr = Math.round(usd * fx * 100.0) / 100.0;
                double prevInr = Math.round(prevUsd * fx * 100.0) / 100.0;
                double chgUsd = Math.round((usd - prevUsd) * 10000.0) / 10000.0;
                double chgInr = Math.round((inr - prevInr) * 100.0) / 100.0;
                double pct = prevUsd > 0 ? Math.round(((usd - prevUsd) / prevUsd) * 10000.0) / 100.0 : 0.0;
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("symbol", rs.getString("symbol"));
                m.put("name", rs.getString("name"));
                m.put("category", rs.getString("category"));
                m.put("unit", rs.getString("unit"));
                m.put("priceUsd", usd);
                m.put("prevCloseUsd", prevUsd);
                m.put("fxRateInr", fx);
                m.put("priceInr", inr);
                m.put("prevCloseInr", prevInr);
                m.put("changeUsd", chgUsd);
                m.put("changeInr", chgInr);
                m.put("changePercent", pct);
                list.add(m);
            }
        }
        return list;
    }

    /**
     * Persists live commodity USD prices and USD/INR exchange rate into the commodities table.
     */
    public void updateCommoditiesBatch(List<Map<String, Object>> items) throws SQLException {
        if (items == null || items.isEmpty()) return;
        String sql = "UPDATE commodities SET price_usd = ?, prev_close_usd = ?, fx_rate_inr = ? WHERE symbol = ?";
        try (Connection con = DBConnectionManager.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            for (Map<String, Object> c : items) {
                ps.setDouble(1, ((Number) c.get("priceUsd")).doubleValue());
                ps.setDouble(2, ((Number) c.get("prevCloseUsd")).doubleValue());
                ps.setDouble(3, ((Number) c.get("fxRateInr")).doubleValue());
                ps.setString(4, (String) c.get("symbol"));
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    /**
     * Helper method to convert a ResultSet cursor row into a clean Stock model instance.
     */
    private Stock mapResultSetToStock(ResultSet rs) throws SQLException {
        return new Stock(
                rs.getString("symbol"),
                rs.getString("company_name"),
                rs.getString("sector"),
                rs.getBigDecimal("current_price"),
                rs.getBigDecimal("previous_close"),
                rs.getBigDecimal("day_high"),
                rs.getBigDecimal("day_low")
        );
    }
}
