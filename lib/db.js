import mysql from "mysql2/promise";

const pool =
  globalThis.mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "127.0.switchback.proxy.rlwy.net.1",
    port: Number(process.env.DB_PORT || 32212),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "OuNvmxZVtIEOIMHkngVYsBfRjMNOGaQs",
    database: process.env.DB_NAME || "railway",
    waitForConnections: true,
    connectionLimit: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.mysqlPool = pool;
}

export default pool;
