import db from "@/lib/db";
import { authorizeDashboardViewer, databaseError, isDate, isEmail, readJson } from "@/lib/admin-api";

export async function GET() {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;
    const [rows] = await db.execute(
      `SELECT school_name AS schoolName, school_email AS schoolEmail,
              school_phone AS schoolPhone, wave_name AS waveName,
              registration_start AS registrationStart, registration_end AS registrationEnd,
              registration_open AS registrationOpen, registration_fee AS registrationFee,
              notify_email AS notifyEmail, notify_whatsapp AS notifyWhatsapp,
              notify_announcement AS notifyAnnouncement
       FROM spmb_settings WHERE setting_id = 1`,
    );
    return Response.json({ settings: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseError(error, "Pengaturan sistem tidak dapat dimuat.");
  }
}

export async function PUT(request) {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const data = parsed.body;
    const schoolName = typeof data.schoolName === "string" ? data.schoolName.trim() : "";
    const schoolEmail = typeof data.schoolEmail === "string" ? data.schoolEmail.trim().toLowerCase() : "";
    const schoolPhone = typeof data.schoolPhone === "string" ? data.schoolPhone.trim() : "";
    const waveName = typeof data.waveName === "string" ? data.waveName.trim() : "";
    const start = data.registrationStart || null;
    const end = data.registrationEnd || null;
    const fee = Number(data.registrationFee);
    const toggles = ["registrationOpen", "notifyEmail", "notifyWhatsapp", "notifyAnnouncement"];

    if (!schoolName || schoolName.length > 180) return Response.json({ error: "Nama sekolah wajib diisi." }, { status: 400 });
    if (schoolEmail && !isEmail(schoolEmail)) return Response.json({ error: "Email sekolah tidak valid." }, { status: 400 });
    if (schoolPhone.length > 40) return Response.json({ error: "Nomor telepon terlalu panjang." }, { status: 400 });
    if (!waveName || waveName.length > 100) return Response.json({ error: "Nama gelombang wajib diisi." }, { status: 400 });
    if ((start && !isDate(start)) || (end && !isDate(end)) || (start && end && start > end)) {
      return Response.json({ error: "Rentang tanggal pendaftaran tidak valid." }, { status: 400 });
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 1000000000) {
      return Response.json({ error: "Biaya pendaftaran tidak valid." }, { status: 400 });
    }
    if (toggles.some((key) => typeof data[key] !== "boolean")) {
      return Response.json({ error: "Nilai pengaturan notifikasi tidak valid." }, { status: 400 });
    }

    await db.execute(
      `UPDATE spmb_settings SET school_name = ?, school_email = ?, school_phone = ?,
        wave_name = ?, registration_start = ?, registration_end = ?, registration_open = ?,
        registration_fee = ?, notify_email = ?, notify_whatsapp = ?, notify_announcement = ?
       WHERE setting_id = 1`,
      [
        schoolName,
        schoolEmail,
        schoolPhone,
        waveName,
        start,
        end,
        Number(data.registrationOpen),
        fee,
        Number(data.notifyEmail),
        Number(data.notifyWhatsapp),
        Number(data.notifyAnnouncement),
      ],
    );
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Pengaturan sistem tidak dapat disimpan.");
  }
}
