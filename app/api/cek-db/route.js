import mysql from "mysql2/promise";

export const dynamic = "force-dynamic";

export async function GET() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });
    const [rows] = await conn.query("SHOW TABLES");
    return Response.json({ terhubung: true, jumlahTabel: rows.length });
  } catch (error) {
    console.error(error);
    return Response.json({ terhubung: false, kode: error.code }, { status: 500 });
  } finally {
    await conn?.end();
  }
}