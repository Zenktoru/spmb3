import db from "@/lib/db";
import { connection } from "next/server";

export async function GET() {
  await connection();

  try {
    await db.query("SELECT 1");
    const requiredColumns = {
      spmb_users: ["id", "name", "email", "password_hash", "role", "phone", "identifier", "school_name", "school_npsn"],
      spmb_sessions: ["user_id", "token_hash", "expires_at"],
      spmb_applicants: ["id", "user_id", "name", "nisn", "email", "school_name", "admission_track", "status", "admin_score", "exam_score", "interview_score", "created_at", "updated_at"],
      spmb_student_profiles: ["applicant_id", "birth_place", "birth_date", "gender", "address", "father_name", "mother_name", "parent_occupation", "school_average", "notify_email", "notify_whatsapp", "updated_at"],
      spmb_applicant_documents: ["id", "applicant_id", "document_type", "original_name", "stored_name", "mime_type", "file_size", "status", "created_at", "updated_at"],
      spmb_payments: ["id", "applicant_id", "amount", "method", "status", "paid_at", "verified_by", "created_at", "updated_at"],
      spmb_schedules: ["id", "title", "schedule_date", "start_time", "end_time", "location", "participants", "status", "description"],
      spmb_announcements: ["id", "title", "category", "content", "status", "author_id", "published_at", "created_at"],
      spmb_settings: ["setting_id", "school_name", "school_email", "school_phone", "wave_name", "registration_start", "registration_end", "registration_open", "registration_fee", "notify_email", "notify_whatsapp", "notify_announcement"],
    };
    const requiredTables = Object.keys(requiredColumns);
    const [tables] = await db.execute(
      `SELECT TABLE_NAME
       FROM information_schema.tables
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (${requiredTables.map(() => "?").join(", ")})`,
      requiredTables,
    );
    const availableTables = new Set(tables.map((table) => table.TABLE_NAME));
    const missingTables = requiredTables.filter((table) => !availableTables.has(table));
    const [columns] = await db.execute(
      `SELECT TABLE_NAME, COLUMN_NAME
       FROM information_schema.columns
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (${requiredTables.map(() => "?").join(", ")})`,
      requiredTables,
    );
    const availableColumns = new Set(columns.map((column) => `${column.TABLE_NAME}.${column.COLUMN_NAME}`));
    const missingColumns = requiredTables.flatMap((table) =>
      (requiredColumns[table] || [])
        .filter((column) => availableTables.has(table) && !availableColumns.has(`${table}.${column}`))
        .map((column) => `${table}.${column}`),
    );
    let settingsSeeded = false;
    if (availableTables.has("spmb_settings")) {
      const [[settingsRow]] = await db.execute(
        "SELECT setting_id FROM spmb_settings WHERE setting_id = 1",
      );
      settingsSeeded = Boolean(settingsRow);
    }
    const database = process.env.DB_NAME || "spmb3";

    if (missingTables.length > 0 || missingColumns.length > 0 || !settingsSeeded) {
      return Response.json(
        { connected: true, database, schemaReady: false, missingTables, missingColumns, settingsSeeded },
        { status: 503 },
      );
    }

    return Response.json({ connected: true, database, schemaReady: true });
  } catch (error) {
    console.error("MySQL connection check failed:", error);
    return Response.json(
      {
        connected: false,
        error: "Database tidak tersedia. Periksa MySQL Laragon dan konfigurasi .env.local.",
      },
      { status: 503 },
    );
  }
}
