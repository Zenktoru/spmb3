import db from "@/lib/db";
import { authorizeAdmin, authorizeDashboardViewer, databaseError, readJson } from "@/lib/admin-api";
import { validateSchedule } from "@/lib/admin-validation";

export async function GET() {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;
    const [rows] = await db.execute(
      `SELECT id, title, schedule_date AS date, TIME_FORMAT(start_time, '%H:%i') AS startTime,
              TIME_FORMAT(end_time, '%H:%i') AS endTime, location, participants,
              status, description
       FROM spmb_schedules
       ORDER BY schedule_date, start_time`,
    );
    return Response.json({ schedules: rows.map((row) => ({ ...row, id: Number(row.id) })) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return databaseError(error, "Jadwal tidak dapat dimuat.");
  }
}

export async function POST(request) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const validation = validateSchedule(parsed.body);
    if (validation.error) return Response.json({ error: validation.error }, { status: 400 });
    const [result] = await db.execute(
      `INSERT INTO spmb_schedules
        (title, schedule_date, start_time, end_time, location, participants, status, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      validation.values,
    );
    return Response.json({ id: Number(result.insertId) }, { status: 201 });
  } catch (error) {
    return databaseError(error, "Jadwal tidak dapat disimpan.");
  }
}

