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
export const maxStudentDocumentBytes = 4 * 1024 * 1024;

export function safeStoredBlobPathname(storedName) {
  const uuid = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
  const pathnamePattern = new RegExp(`^${uuid}(?:-[a-zA-Z0-9]{1,32})?\\.(pdf|jpg|png)$`);
  if (typeof storedName !== "string" || storedName.length > 80 || !pathnamePattern.test(storedName)) {
    throw new Error("Pathname dokumen tersimpan tidak valid.");
  }
  return storedName;
}
