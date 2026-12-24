import path from "node:path";

export const studentDocumentTypes = [
  { type: "photo", label: "Pas Foto Berwarna 3×4", required: true },
  { type: "family_card", label: "Scan Kartu Keluarga (KK)", required: true },
  { type: "transcript", label: "Scan Rapor Semester 1–5", required: true },
  { type: "birth_certificate", label: "Scan Akta Kelahiran", required: true },
  { type: "health_certificate", label: "Surat Keterangan Sehat", required: true },
  { type: "achievement", label: "Sertifikat Prestasi", required: false },
];

export const paymentReceiptType = "payment_receipt";
export const studentProfilePhotoType = "profile_photo";
export const maxStudentDocumentBytes = 8 * 1024 * 1024;
export const privateDocumentDirectory = path.join(process.cwd(), ".private", "student-documents");

export function safeStoredDocumentPath(storedName) {
  if (typeof storedName !== "string" || !/^[a-f0-9-]{36}\.(pdf|jpg|png)$/.test(storedName)) {
    throw new Error("Nama berkas tersimpan tidak valid.");
  }
  return path.join(privateDocumentDirectory, storedName);
}
