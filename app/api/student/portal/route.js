import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";

export async function GET() {
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;

    const [[applicants], [settingsRows]] = await Promise.all([
      db.execute(
        `SELECT a.id, a.name, a.nisn, a.email, a.school_name AS schoolName,
                a.admission_track AS track, a.status, a.admin_score AS adminScore,
                a.exam_score AS examScore, a.interview_score AS interviewScore,
                a.created_at AS registeredAt,
                u.phone,
                p.birth_place AS birthPlace, p.birth_date AS birthDate,
                p.gender, p.address, p.father_name AS fatherName,
                p.mother_name AS motherName, p.parent_occupation AS parentOccupation,
                p.school_average AS schoolAverage,
                COALESCE(p.notify_email, 1) AS notifyEmail,
                COALESCE(p.notify_whatsapp, 1) AS notifyWhatsapp,
                p.updated_at AS profileUpdatedAt,
                pay.id AS paymentId, pay.amount AS paymentAmount,
                pay.method AS paymentMethod, pay.status AS paymentStatus,
                pay.paid_at AS paymentPaidAt, pay.created_at AS paymentCreatedAt
         FROM spmb_applicants a
         INNER JOIN spmb_users u ON u.id = a.user_id
         LEFT JOIN spmb_student_profiles p ON p.applicant_id = a.id
         LEFT JOIN spmb_payments pay ON pay.applicant_id = a.id
         WHERE a.user_id = ? LIMIT 1`,
        [user.id],
      ),
      db.execute(
        `SELECT school_name AS schoolName, school_email AS schoolEmail,
                school_phone AS schoolPhone, wave_name AS waveName,
                registration_start AS registrationStart,
                registration_end AS registrationEnd
         FROM spmb_settings WHERE setting_id = 1`,
      ),
    ]);

    const applicant = applicants[0];
    if (!applicant) {
      return Response.json({ error: "Data pendaftaran Siswa belum ditemukan." }, { status: 404 });
    }

    const paymentVerified = applicant.paymentStatus === "verified";
    const [[documents], scheduleRows, announcementRows] = await Promise.all([
      db.execute(
        `SELECT id, document_type AS type, original_name AS originalName,
                file_size AS fileSize, status, created_at AS createdAt,
                updated_at AS updatedAt
         FROM spmb_applicant_documents WHERE applicant_id = ?
         ORDER BY created_at DESC`,
        [applicant.id],
      ),
      paymentVerified
        ? db.execute(
            `SELECT id, title, schedule_date AS date,
                    TIME_FORMAT(start_time, '%H:%i') AS startTime,
                    TIME_FORMAT(end_time, '%H:%i') AS endTime,
                    location, status, description
             FROM spmb_schedules
             WHERE schedule_date >= CURDATE()
             ORDER BY schedule_date, start_time
             LIMIT 12`,
          )
        : Promise.resolve([[]]),
      paymentVerified
        ? db.execute(
            `SELECT id, title, category, content,
                    published_at AS publishedAt, created_at AS createdAt
             FROM spmb_announcements
             WHERE status = 'published'
             ORDER BY COALESCE(published_at, created_at) DESC, id DESC
             LIMIT 10`,
          )
        : Promise.resolve([[]]),
    ]);
    const schedules = scheduleRows[0] || [];
    const announcements = announcementRows[0] || [];

    const registration = settingsRows[0] || {};
    return Response.json({
      applicant: {
        ...applicant,
        id: Number(applicant.id),
        schoolAverage: applicant.schoolAverage === null ? "" : Number(applicant.schoolAverage),
      },
      documents: documents.map((document) => ({
        ...document,
        id: Number(document.id),
        fileSize: Number(document.fileSize),
      })),
      payment: applicant.paymentId
        ? {
            id: Number(applicant.paymentId),
            amount: Number(applicant.paymentAmount),
            method: applicant.paymentMethod,
            status: applicant.paymentStatus,
            paidAt: applicant.paymentPaidAt,
            createdAt: applicant.paymentCreatedAt,
          }
        : null,
      schedules: schedules.map((schedule) => ({ ...schedule, id: Number(schedule.id) })),
      announcements: announcements.map((announcement) => ({ ...announcement, id: Number(announcement.id) })),
      settings: registration,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return studentDatabaseError(error, "Data portal Siswa tidak dapat dimuat.");
  }
}
