import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";

const tracks = ["Jalur Umum", "Prestasi Akademik", "Rapor Unggulan", "Ujian Mandiri", "Kemitraan & Afirmasi"];

function text(value, maxLength) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length <= maxLength ? normalized : null;
}

function validDate(value) {
  if (!value) return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    date <= new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export async function PATCH(request) {
  let connection;
  let transactionStarted = false;
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;

    let data;
    try {
      data = await request.json();
    } catch {
      return Response.json({ error: "Format data profil tidak valid." }, { status: 400 });
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return Response.json({ error: "Data profil tidak valid." }, { status: 400 });
    }

    const name = text(data.name, 150);
    const email = text(data.email, 254)?.toLowerCase();
    const phone = text(data.phone || "", 40);
    const birthPlace = text(data.birthPlace || "", 120);
    const birthDate = data.birthDate || null;
    const gender = data.gender || null;
    const address = text(data.address || "", 255);
    const fatherName = text(data.fatherName || "", 150);
    const motherName = text(data.motherName || "", 150);
    const parentOccupation = text(data.parentOccupation || "", 120);
    const schoolName = text(data.schoolName, 180);
    const schoolAverage = data.schoolAverage === "" || data.schoolAverage === null
      ? null
      : Number(data.schoolAverage);
    const track = data.track;

    if (!name || !email || !schoolName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Nama, email yang valid, dan asal sekolah wajib diisi." }, { status: 400 });
    }
    if ([phone, birthPlace, address, fatherName, motherName, parentOccupation, schoolName].includes(null)) {
      return Response.json({ error: "Salah satu kolom melebihi batas karakter." }, { status: 400 });
    }
    if (!validDate(birthDate)) return Response.json({ error: "Tanggal lahir tidak valid." }, { status: 400 });
    if (gender && !["Laki-laki", "Perempuan"].includes(gender)) {
      return Response.json({ error: "Jenis kelamin tidak valid." }, { status: 400 });
    }
    if (!Number.isFinite(schoolAverage) && schoolAverage !== null) {
      return Response.json({ error: "Nilai rata-rata rapor tidak valid." }, { status: 400 });
    }
    if (schoolAverage !== null && (schoolAverage < 0 || schoolAverage > 100)) {
      return Response.json({ error: "Nilai rata-rata rapor harus antara 0 sampai 100." }, { status: 400 });
    }
    if (!tracks.includes(track)) return Response.json({ error: "Jalur masuk tidak valid." }, { status: 400 });
    if (typeof data.notifyEmail !== "boolean" || typeof data.notifyWhatsapp !== "boolean") {
      return Response.json({ error: "Preferensi notifikasi tidak valid." }, { status: 400 });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [applicantRows] = await connection.execute(
      "SELECT id FROM spmb_applicants WHERE user_id = ? LIMIT 1",
      [user.id],
    );
    if (!applicantRows.length) {
      await connection.rollback();
      transactionStarted = false;
      return Response.json({ error: "Data pendaftaran Siswa belum ditemukan." }, { status: 404 });
    }
    const applicantId = applicantRows[0].id;
    await connection.execute(
      "UPDATE spmb_users SET name = ?, email = ?, phone = ?, school_name = ? WHERE id = ?",
      [name, email, phone || null, schoolName, user.id],
    );
    await connection.execute(
      `UPDATE spmb_applicants
       SET name = ?, email = ?, school_name = ?, admission_track = ?
       WHERE user_id = ?`,
      [name, email, schoolName, track, user.id],
    );
    await connection.execute(
      `INSERT INTO spmb_student_profiles
        (applicant_id, birth_place, birth_date, gender, address, father_name,
         mother_name, parent_occupation, school_average, notify_email, notify_whatsapp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         birth_place = VALUES(birth_place), birth_date = VALUES(birth_date),
         gender = VALUES(gender), address = VALUES(address),
         father_name = VALUES(father_name), mother_name = VALUES(mother_name),
         parent_occupation = VALUES(parent_occupation), school_average = VALUES(school_average),
         notify_email = VALUES(notify_email), notify_whatsapp = VALUES(notify_whatsapp)`,
      [
        applicantId,
        birthPlace || null,
        birthDate,
        gender,
        address || null,
        fatherName || null,
        motherName || null,
        parentOccupation || null,
        schoolAverage,
        Number(data.notifyEmail),
        Number(data.notifyWhatsapp),
      ],
    );
    await connection.commit();
    transactionStarted = false;
    return Response.json({ success: true });
  } catch (error) {
    if (transactionStarted && connection) await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return Response.json({ error: "Alamat email tersebut sudah digunakan akun lain." }, { status: 409 });
    }
    return studentDatabaseError(error, "Profil Siswa tidak dapat disimpan.");
  } finally {
    if (connection) connection.release();
  }
}
