import { isDate, isTime } from "@/lib/admin-api";

export function validateSchedule(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const date = body.date;
  const startTime = body.startTime;
  const endTime = body.endTime;
  const status = body.status || "scheduled";
  const participants = Number(body.participants || 0);

  if (!title || title.length > 180) return { error: "Nama kegiatan wajib diisi." };
  if (!isDate(date)) return { error: "Tanggal kegiatan tidak valid." };
  if (!isTime(startTime) || !isTime(endTime) || startTime >= endTime) {
    return { error: "Waktu mulai dan selesai tidak valid." };
  }
  if (!location || location.length > 180) return { error: "Lokasi kegiatan wajib diisi." };
  if (!["scheduled", "preparation", "completed"].includes(status)) {
    return { error: "Status kegiatan tidak valid." };
  }
  if (!Number.isInteger(participants) || participants < 0 || participants > 100000) {
    return { error: "Jumlah peserta tidak valid." };
  }
  return {
    values: [
      title,
      date,
      startTime.length === 5 ? `${startTime}:00` : startTime,
      endTime.length === 5 ? `${endTime}:00` : endTime,
      location,
      participants,
      status,
      typeof body.description === "string" ? body.description.trim().slice(0, 4000) : null,
    ],
  };
}

export function validateAnnouncement(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const status = body.status || "draft";
  if (!title || title.length > 180) return { error: "Judul pengumuman wajib diisi." };
  if (!category || category.length > 80) return { error: "Kategori pengumuman wajib diisi." };
  if (!content || content.length > 10000) {
    return { error: "Isi pengumuman wajib diisi (maksimal 10.000 karakter)." };
  }
  if (!["draft", "published", "archived"].includes(status)) {
    return { error: "Status pengumuman tidak valid." };
  }
  return { values: [title, category, content, status] };
}
