"use client";

import { useEffect, useState } from "react";
import styles from "./AdminDashboard.module.css";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "applicants", label: "Pendaftar", icon: "users" },
  { id: "selection", label: "Seleksi", icon: "check" },
  { id: "schedules", label: "Jadwal", icon: "calendar" },
  { id: "announcements", label: "Pengumuman", icon: "megaphone" },
  { id: "reports", label: "Laporan", icon: "chart" },
  { id: "payments", label: "Pembayaran", icon: "wallet" },
  { id: "settings", label: "Pengaturan", icon: "settings" },
];

const titles = {
  dashboard: ["Ringkasan Penerimaan Baru", "Pantau status pendaftaran dan seleksi calon siswa secara real-time."],
  applicants: ["Data Pendaftar", "Kelola dan verifikasi berkas pendaftaran calon siswa baru."],
  selection: ["Proses Seleksi", "Pantau tahap seleksi, nilai ujian, dan hasil seleksi siswa baru."],
  schedules: ["Jadwal Ujian & Kegiatan", "Kelola agenda tahapan seleksi dan kegiatan penerimaan."],
  announcements: ["Kelola Pengumuman", "Buat, edit, dan publikasikan pengumuman penting bagi calon siswa."],
  reports: ["Laporan & Statistik", "Analisis data performa pendaftaran, kelulusan, dan jalur masuk siswa."],
  payments: ["Pengelolaan Pembayaran", "Pantau pembayaran, verifikasi transaksi, dan kelola setoran calon siswa."],
  settings: ["Pengaturan Sistem", "Konfigurasi parameter pendaftaran, profil institusi, otoritas akun, dan notifikasi."],
};

const principalTitles = {
  dashboard: ["Dashboard Kepala Sekolah", "Pantau ringkasan penerimaan siswa baru dan pembayaran SPMB."],
  applicants: ["Data Pendaftar", "Pantau data calon siswa, jalur masuk, dan status berkas pendaftaran."],
  selection: ["Proses Seleksi", "Pantau tahap seleksi, nilai ujian, dan hasil seleksi siswa baru."],
  schedules: ["Jadwal Ujian & Kegiatan", "Pantau agenda tahapan seleksi dan kegiatan penerimaan."],
  announcements: ["Pengumuman", "Pantau informasi penerimaan dan status publikasi pengumuman."],
  reports: ["Laporan & Statistik", "Analisis pendaftaran, kelulusan, dan jalur masuk siswa."],
  payments: ["Pembayaran", "Pantau status pembayaran dan setoran calon siswa."],
  settings: ["Pengaturan", "Lihat informasi sekolah, periode, dan status konfigurasi SPMB."],
};

const statuses = {
  pending: { label: "Menunggu", tone: "amber" },
  verified: { label: "Terverifikasi", tone: "green" },
  exam: { label: "Mengikuti ujian", tone: "blue" },
  accepted: { label: "Lulus", tone: "green" },
  rejected: { label: "Ditolak", tone: "red" },
  failed: { label: "Gagal", tone: "red" },
  scheduled: { label: "Mendatang", tone: "blue" },
  preparation: { label: "Persiapan", tone: "amber" },
  completed: { label: "Selesai", tone: "green" },
  published: { label: "Aktif", tone: "green" },
  draft: { label: "Draf", tone: "amber" },
  archived: { label: "Arsip", tone: "muted" },
};

const tracks = [
  "Prestasi Akademik",
  "Rapor Unggulan",
  "Ujian Mandiri",
  "Kemitraan & Afirmasi",
];

const emptyStats = { total: 0, verified: 0, exam: 0, accepted: 0 };
const emptySettings = {
  schoolName: "",
  schoolEmail: "",
  schoolPhone: "",
  waveName: "Gelombang I",
  registrationStart: "",
  registrationEnd: "",
  registrationOpen: true,
  registrationFee: 2500000,
  notifyEmail: true,
  notifyWhatsapp: true,
  notifyAnnouncement: false,
};

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Respons server tidak dapat dibaca.");
  }

  if (!response.ok) throw new Error(data.error || "Permintaan tidak berhasil.");
  return data;
}

function DocumentReviewModal({ modal, onClose, readOnly }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    requestJson(`/api/admin/applicants/${modal.data.id}/documents`)
      .then((result) => { if (active) setDocuments(result.documents); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [modal.data.id]);

  async function setStatus(document, status) {
    setWorkingId(document.id);
    setError("");
    try {
      await requestJson(`/api/admin/documents/${document.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setDocuments((current) => current.map((item) => item.id === document.id ? { ...item, status } : item));
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="document-modal-title">
        <div className={styles.modalHeader}><div><h2 id="document-modal-title">Berkas Pendaftar</h2><p>{modal.data.name} · NISN {modal.data.nisn}</p></div><button className={styles.iconButton} type="button" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button></div>
        <div className={styles.modalForm}>
          {error && <div className={styles.toastError} role="alert">{error}</div>}
          {loading ? <div className={styles.loading}>Memuat berkas...</div> : documents.length
            ? <div className={styles.adminList}>{documents.map((document) => (
              <div className={styles.adminItem} key={document.id}>
                <span className={styles.avatar}><Icon name="folder" size={14} /></span>
                <div><strong>{document.originalName}</strong><small>{document.type} · {(document.fileSize / 1024).toFixed(0)} KB</small></div>
                <StatusBadge status={document.status} />
                <a className={styles.textAction} href={`/api/admin/documents/${document.id}`}>Unduh</a>
                {!readOnly && <>
                  <button className={styles.textAction} disabled={workingId === document.id} onClick={() => setStatus(document, "verified")}>Verifikasi</button>
                  <button className={styles.textAction} disabled={workingId === document.id} onClick={() => setStatus(document, "rejected")}>Tolak</button>
                </>}
              </div>
            ))}</div>
            : <EmptyState title="Belum ada berkas" description="Berkas yang diunggah Siswa akan muncul di sini." />}
          <div className={styles.modalActions}><button className={styles.buttonSecondary} type="button" onClick={onClose}>Tutup</button></div>
        </div>
      </section>
    </div>
  );
}

function Icon({ name, size = 18 }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    check: <><path d="M9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    megaphone: <><path d="m3 11 18-5v12L3 13v-2Z" /><path d="M11.6 15.4 13 21l-4-1-2-5" /><path d="M21 10v4" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /><path d="M19 9h-5V4" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h.01" /><path d="M5 5V3h13" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    chevron: <><path d="m9 18 6-6-6-6" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path d="M3 10h18" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.dashboard}
    </svg>
  );
}

function StatusBadge({ status }) {
  const entry = statuses[status] || { label: status || "Belum ada", tone: "muted" };
  return <span className={`${styles.badge} ${styles[entry.tone]}`}>{entry.label}</span>;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

function toInputDate(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function toBoolean(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function academicYear() {
  const now = new Date();
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
}

function lastMonths(rows = []) {
  const values = new Map(rows.map((row) => [row.period, Number(row.total)]));
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      period,
      label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date),
      total: values.get(period) || 0,
    };
  });
}

function EmptyState({ title, description }) {
  return <div className={styles.emptyState}><span className={styles.emptyIcon}><Icon name="users" size={22} /></span><strong>{title}</strong><p>{description}</p></div>;
}

function ModalField({ label, name, defaultValue = "", type = "text", required = true, placeholder, children, min, max }) {
  return (
    <label className={styles.modalField}>
      <span>{label}</span>
      {children || (
        <input
          name={name}
          type={type}
          defaultValue={defaultValue ?? ""}
          required={required}
          placeholder={placeholder}
          min={min}
          max={max}
          minLength={type === "password" ? 8 : undefined}
        />
      )}
    </label>
  );
}

export default function AdminDashboard({ user, onLogout }) {
  const isSchoolPrincipal = user.role === "kepala_sekolah";
  const [section, setSection] = useState("dashboard");
  const [dashboard, setDashboard] = useState({
    stats: emptyStats,
    monthly: [],
    tracks: [],
    recent: [],
    paymentSummary: { totalAmount: 0, verified: 0, pending: 0, failed: 0 },
  });
  const [applicants, setApplicants] = useState({ applicants: [], page: 1, pages: 1, total: 0 });
  const [schedules, setSchedules] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [payments, setPayments] = useState({ summary: { totalAmount: 0, verified: 0, pending: 0, failed: 0 }, payments: [] });
  const [settings, setSettings] = useState(emptySettings);
  const [admins, setAdmins] = useState([]);
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [applicantSearch, setApplicantSearch] = useState("");
  const [applicantSearchDraft, setApplicantSearchDraft] = useState("");
  const [applicantStatus, setApplicantStatus] = useState("all");
  const [applicantPage, setApplicantPage] = useState(1);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentSearchDraft, setPaymentSearchDraft] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [announcementSearch, setAnnouncementSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        if (section === "dashboard" || section === "reports") {
          const [dashboardData, settingsData] = await Promise.all([
            requestJson("/api/admin/dashboard", { signal: controller.signal }),
            requestJson("/api/admin/settings", { signal: controller.signal }),
          ]);
          setDashboard(dashboardData);
          setSettings((current) => ({ ...current, waveName: settingsData.settings.waveName }));
        } else if (section === "applicants" || section === "selection") {
          const query = new URLSearchParams({
            page: String(applicantPage),
            search: applicantSearch,
            status: section === "selection" ? "all" : applicantStatus,
          });
          setApplicants(await requestJson(`/api/admin/applicants?${query}`, { signal: controller.signal }));
        } else if (section === "schedules") {
          const data = await requestJson("/api/admin/schedules", { signal: controller.signal });
          setSchedules(data.schedules);
        } else if (section === "announcements") {
          const data = await requestJson("/api/admin/announcements", { signal: controller.signal });
          setAnnouncements(data.announcements);
        } else if (section === "payments") {
          const query = new URLSearchParams({ status: paymentStatus, search: paymentSearch });
          setPayments(await requestJson(`/api/admin/payments?${query}`, { signal: controller.signal }));
        } else if (section === "settings") {
          const settingsData = await requestJson("/api/admin/settings", { signal: controller.signal });
          const current = settingsData.settings;
          setSettings({
            ...emptySettings,
            ...current,
            registrationStart: toInputDate(current.registrationStart),
            registrationEnd: toInputDate(current.registrationEnd),
            registrationOpen: toBoolean(current.registrationOpen),
            registrationFee: Number(current.registrationFee),
            notifyEmail: toBoolean(current.notifyEmail),
            notifyWhatsapp: toBoolean(current.notifyWhatsapp),
            notifyAnnouncement: toBoolean(current.notifyAnnouncement),
          });
          if (!isSchoolPrincipal) {
            const userData = await requestJson("/api/admin/users", { signal: controller.signal });
            setAdmins(userData.users);
          }
        }
      } catch (loadError) {
        if (loadError.name !== "AbortError") setError(loadError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [
    section,
    refresh,
    applicantPage,
    applicantSearch,
    applicantStatus,
    paymentSearch,
    paymentStatus,
    isSchoolPrincipal,
  ]);

  async function mutate(url, method, body, successMessage) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestJson(url, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setMessage(successMessage);
      setModal(null);
      setRefresh((value) => value + 1);
      return true;
    } catch (actionError) {
      setError(actionError.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function openModal(type, data = null) {
    setError("");
    setModal({ type, data });
  }

  function submitModal(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    if (modal.type === "applicant") {
      const url = modal.data ? `/api/admin/applicants/${modal.data.id}` : "/api/admin/applicants";
      const method = modal.data ? "PATCH" : "POST";
      mutate(url, method, values, modal.data ? "Data pendaftar berhasil diperbarui." : "Pendaftar berhasil ditambahkan.");
    } else if (modal.type === "schedule") {
      const url = modal.data ? `/api/admin/schedules/${modal.data.id}` : "/api/admin/schedules";
      const method = modal.data ? "PATCH" : "POST";
      mutate(url, method, values, modal.data ? "Jadwal berhasil diperbarui." : "Jadwal berhasil ditambahkan.");
    } else if (modal.type === "announcement") {
      const url = modal.data ? `/api/admin/announcements/${modal.data.id}` : "/api/admin/announcements";
      const method = modal.data ? "PATCH" : "POST";
      mutate(url, method, values, modal.data ? "Pengumuman berhasil diperbarui." : "Pengumuman berhasil dibuat.");
    } else if (modal.type === "admin") {
      mutate("/api/admin/users", "POST", values, "Akun berhasil ditambahkan.");
    }
  }

  async function deleteRecord(url, itemName) {
    if (!window.confirm(`Hapus ${itemName}? Tindakan ini tidak dapat dibatalkan.`)) return;
    await mutate(url, "DELETE", null, `${itemName} berhasil dihapus.`);
  }

  function applyApplicantSearch(event) {
    event.preventDefault();
    setApplicantPage(1);
    setApplicantSearch(applicantSearchDraft.trim());
  }

  function applyPaymentSearch(event) {
    event.preventDefault();
    setPaymentSearch(paymentSearchDraft.trim());
  }

  function exportReport() {
    const rows = [
      ["Periode", "Pendaftar", "Terverifikasi", "Mengikuti Ujian", "Diterima"],
      [
        new Date().toLocaleDateString("id-ID"),
        dashboard.stats.total,
        dashboard.stats.verified,
        dashboard.stats.exam,
        dashboard.stats.accepted,
      ],
      [],
      ["Jalur Masuk", "Jumlah Pendaftar"],
      ...dashboard.tracks.map((track) => [track.name, track.total]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-spmb.csv";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Laporan CSV berhasil diunduh.");
  }

  const currentPage = (isSchoolPrincipal ? principalTitles : titles)[section];
  const brandName = isSchoolPrincipal ? "SPMB Sekolah" : "SPMB Admin";
  const brandRole = isSchoolPrincipal ? "KEPALA SEKOLAH" : "ADMIN SPMB";

  return (
    <div className={styles.shell}>
      {mobileNavOpen && <button className={styles.mobileBackdrop} onClick={() => setMobileNavOpen(false)} aria-label="Tutup menu" />}
      <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ""}`}>
        <a className={styles.brand} href="/" aria-label={`${brandName} beranda`}>
          <span className={styles.brandMark}><Icon name="dashboard" size={19} /></span>
          <span><strong>{brandName}</strong><small>{brandRole}</small></span>
        </a>
        <nav className={styles.nav} aria-label="Navigasi dashboard">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`${styles.navItem} ${section === item.id ? styles.navActive : ""}`}
              onClick={() => { setSection(item.id); setMobileNavOpen(false); setMessage(""); setError(""); }}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.userCard}>
            <span className={styles.avatar}>{user.name?.slice(0, 1).toUpperCase() || "A"}</span>
            <span className={styles.userDetails}><strong>{user.name}</strong><small>{isSchoolPrincipal ? "Akses pemantauan" : "Akses pengelolaan"}</small></span>
          </div>
          <button className={styles.logoutButton} onClick={onLogout} disabled={busy}>
            <span>Keluar Aplikasi</span><Icon name="logout" size={16} />
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.mobileHeader}>
          <button className={styles.iconButton} onClick={() => setMobileNavOpen(true)} aria-label="Buka menu"><Icon name="menu" /></button>
          <strong>{brandName}</strong>
          <span className={styles.avatar}>{user.name?.slice(0, 1).toUpperCase() || "A"}</span>
        </header>
        <div className={styles.content}>
          <div className={styles.pageHeading}>
            <div>
              <h1>{currentPage[0]}</h1>
              <p>{currentPage[1]}</p>
            </div>
            <div className={styles.headingActions}>
              <span className={styles.wavePill}>{settings.waveName || "Gelombang I"} <span>({academicYear()})</span></span>
              <button className={styles.iconButton} aria-label="Buka notifikasi" onClick={() => setSection("announcements")}><Icon name="bell" size={17} /></button>
            </div>
          </div>

          {(error || message) && (
            <div className={`${styles.toast} ${error ? styles.toastError : styles.toastSuccess}`} role={error ? "alert" : "status"}>
              <span>{error || message}</span>
              <button onClick={() => { setError(""); setMessage(""); }} aria-label="Tutup pesan"><Icon name="close" size={15} /></button>
            </div>
          )}

          {loading && <div className={styles.loading}>Memuat data dari database...</div>}
          {!loading && section === "dashboard" && (
            <DashboardView data={dashboard} onNavigate={setSection} readOnly={isSchoolPrincipal} />
          )}
          {!loading && section === "applicants" && (
            <ApplicantsView
              data={applicants}
              search={applicantSearchDraft}
              setSearch={setApplicantSearchDraft}
              status={applicantStatus}
              setStatus={(value) => { setApplicantStatus(value); setApplicantPage(1); }}
              page={applicantPage}
              setPage={setApplicantPage}
              onSearch={applyApplicantSearch}
              readOnly={isSchoolPrincipal}
              onView={(row) => openModal("applicantDetails", row)}
              onDocuments={(row) => openModal("documents", row)}
              onAdd={() => openModal("applicant")}
              onEdit={(row) => openModal("applicant", row)}
              onDelete={(row) => deleteRecord(`/api/admin/applicants/${row.id}`, `pendaftar ${row.name}`)}
            />
          )}
          {!loading && section === "selection" && (
            <SelectionView
              applicants={applicants.applicants}
              stats={dashboard.stats}
              readOnly={isSchoolPrincipal}
              onUpdate={(id, patch) => mutate(`/api/admin/applicants/${id}`, "PATCH", patch, "Data seleksi berhasil diperbarui.")}
            />
          )}
          {!loading && section === "schedules" && (
            <SchedulesView
              schedules={schedules}
              readOnly={isSchoolPrincipal}
              onAdd={() => openModal("schedule")}
              onEdit={(row) => openModal("schedule", row)}
              onDelete={(row) => deleteRecord(`/api/admin/schedules/${row.id}`, `jadwal ${row.title}`)}
            />
          )}
          {!loading && section === "announcements" && (
            <AnnouncementsView
              announcements={announcements}
              readOnly={isSchoolPrincipal}
              search={announcementSearch}
              setSearch={setAnnouncementSearch}
              onAdd={() => openModal("announcement")}
              onEdit={(row) => openModal("announcement", row)}
              onDelete={(row) => deleteRecord(`/api/admin/announcements/${row.id}`, `pengumuman ${row.title}`)}
              onPublish={(row) => mutate(`/api/admin/announcements/${row.id}`, "PATCH", {
                ...row,
                status: row.status === "published" ? "draft" : "published",
              }, row.status === "published" ? "Pengumuman dipindahkan ke draf." : "Pengumuman berhasil dipublikasikan.")}
            />
          )}
          {!loading && section === "reports" && <ReportsView data={dashboard} onExport={exportReport} />}
          {!loading && section === "payments" && (
            <PaymentsView
              data={payments}
              search={paymentSearchDraft}
              setSearch={setPaymentSearchDraft}
              status={paymentStatus}
              setStatus={setPaymentStatus}
              onSearch={applyPaymentSearch}
              readOnly={isSchoolPrincipal}
              onVerify={(payment) => mutate(`/api/admin/payments/${payment.id}`, "PATCH", {
                status: "verified",
                method: payment.method || "Verifikasi Admin",
              }, "Pembayaran berhasil diverifikasi.")}
            />
          )}
          {!loading && section === "settings" && (
            <SettingsView
              settings={settings}
              setSettings={setSettings}
              admins={admins}
              readOnly={isSchoolPrincipal}
              canEdit={isSchoolPrincipal}
              onSave={(event) => {
                event.preventDefault();
                mutate("/api/admin/settings", "PUT", settings, "Pengaturan berhasil disimpan.");
              }}
              onAddAdmin={() => openModal("admin")}
            />
          )}
        </div>
      </main>

      {modal && (
        modal.type === "documents"
          ? <DocumentReviewModal modal={modal} onClose={() => setModal(null)} readOnly={isSchoolPrincipal} />
          : <Modal
            modal={modal}
            busy={busy}
            onClose={() => setModal(null)}
            onSubmit={submitModal}
          />
      )}
    </div>
  );
}

function DashboardView({ data, onNavigate, readOnly }) {
  const stats = data.stats || emptyStats;
  const cards = [
    { title: "Total Pendaftar", value: stats.total, icon: "users", tone: "blue", status: "Seluruh pendaftar" },
    { title: "Lolos Verifikasi", value: stats.verified, icon: "check", tone: "teal", status: "Berkas terverifikasi" },
    { title: "Mengikuti Ujian", value: stats.exam, icon: "edit", tone: "purple", status: "Tahap seleksi" },
    { title: "Diterima", value: stats.accepted, icon: "users", tone: "green", status: "Hasil seleksi" },
  ];
  const months = lastMonths(data.monthly);
  const maxMonth = Math.max(1, ...months.map((month) => month.total));
  const trackTotal = data.tracks.reduce((total, track) => total + track.total, 0);
  let cursor = 0;
  const colors = ["#0589cf", "#29bf85", "#ffae32", "#7467ee", "#ea7087"];
  const gradient = trackTotal
    ? data.tracks.map((track, index) => {
      const start = cursor;
      cursor += (track.total / trackTotal) * 100;
      return `${colors[index % colors.length]} ${start}% ${cursor}%`;
    }).join(", ")
    : "#e3ebf2 0% 100%";

  return (
    <div className={styles.sectionStack}>
      <div className={styles.statGrid}>
        {cards.map((card) => (
          <article className={styles.statCard} key={card.title}>
            <div className={styles.statTop}><span>{card.title}</span><span className={`${styles.statIcon} ${styles[card.tone]}`}><Icon name={card.icon} size={17} /></span></div>
            <strong className={styles.statValue}>{Number(card.value).toLocaleString("id-ID")}</strong>
            <span className={styles.statCaption}>{card.status}</span>
          </article>
        ))}
      </div>

      <div className={styles.chartGrid}>
        <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Statistik Pendaftaran</h2><p>Jumlah pendaftar enam bulan terakhir</p></div><span className={styles.chartLegend}><i /> Siswa Baru</span></div>
          <div className={styles.barChart} role="img" aria-label="Grafik jumlah pendaftar enam bulan terakhir">
            {months.map((month) => (
              <div className={styles.barColumn} key={month.period}>
                <span className={styles.barValue}>{month.total}</span>
                <div className={styles.barTrack}><i style={{ height: `${Math.max(3, (month.total / maxMonth) * 100)}%` }} /></div>
                <span className={styles.barLabel}>{month.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Sebaran Jalur Masuk</h2><p>Rasio pendaftar berdasarkan jalur</p></div></div>
          <div className={styles.donutWrap}>
            <div className={styles.donut} style={{ background: `conic-gradient(${gradient})` }}>
              <div><strong>{trackTotal ? `${Math.round((trackTotal / Math.max(1, stats.total)) * 100)}%` : "0%"}</strong><span>Pendaftar</span></div>
            </div>
            <ul className={styles.legendList}>
              {data.tracks.length ? data.tracks.map((track, index) => (
                <li key={track.name}><i style={{ background: colors[index % colors.length] }} /><span>{track.name}</span><strong>{track.total}</strong></li>
              )) : <li className={styles.legendEmpty}>Belum ada data pendaftar.</li>}
            </ul>
          </div>
        </section>
      </div>

      {readOnly && <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div><h2>Ringkasan Pembayaran</h2><p>Pantau status transaksi dan penerimaan biaya pendaftaran.</p></div>
          <button className={styles.buttonSecondary} onClick={() => onNavigate("payments")}>Lihat Pembayaran <Icon name="chevron" size={14} /></button>
        </div>
        <div className={styles.paymentSummaryGrid}>
          <div><span>Total Pembayaran</span><strong>{formatCurrency(data.paymentSummary?.totalAmount)}</strong></div>
          <div><span>Sudah Diverifikasi</span><strong>{Number(data.paymentSummary?.verified || 0).toLocaleString("id-ID")}</strong></div>
          <div><span>Menunggu Verifikasi</span><strong>{Number(data.paymentSummary?.pending || 0).toLocaleString("id-ID")}</strong></div>
          <div><span>Gagal Verifikasi</span><strong>{Number(data.paymentSummary?.failed || 0).toLocaleString("id-ID")}</strong></div>
        </div>
      </section>}

      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Pendaftar Terbaru</h2><p>Daftar siswa terbaru yang mulai mengirimkan berkas pendaftaran</p></div><button className={styles.buttonSecondary} onClick={() => onNavigate("applicants")}>Lihat Semua <Icon name="chevron" size={14} /></button></div>
        {data.recent.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead><tr><th>Nama Calon Siswa</th><th>NISN</th><th>Jalur</th><th>Status</th><th>Tanggal Daftar</th><th>Aksi</th></tr></thead>
              <tbody>{data.recent.map((row) => (
                <tr key={row.id}><td className={styles.personCell}>{row.name}</td><td>{row.nisn}</td><td>{row.track}</td><td><StatusBadge status={row.status} /></td><td>{formatDate(row.registeredAt, { day: "numeric", month: "short" })}</td><td><button className={styles.textAction} onClick={() => onNavigate("applicants")}>Detail</button></td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState title="Belum ada pendaftar" description="Pendaftar yang membuat akun Siswa akan muncul di sini." />}
      </section>
    </div>
  );
}

function ApplicantsView({ data, search, setSearch, status, setStatus, page, setPage, onSearch, onAdd, onView, onDocuments, onEdit, onDelete, readOnly }) {
  return (
    <section className={styles.panel}>
      <div className={styles.toolbar}>
        <form className={styles.filterForm} onSubmit={onSearch}>
          <label className={styles.searchBox}><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau NISN..." /></label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status">
            <option value="all">Status: Semua</option><option value="pending">Menunggu</option><option value="verified">Terverifikasi</option><option value="exam">Mengikuti ujian</option><option value="accepted">Diterima</option><option value="rejected">Ditolak</option>
          </select>
          <button className={styles.buttonPrimary} type="submit"><Icon name="search" size={15} /> Cari</button>
        </form>
        {!readOnly && <button className={styles.buttonPrimary} onClick={onAdd}><Icon name="plus" size={16} /> Tambah Pendaftar</button>}
      </div>
      {data.applicants.length ? (
        <>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead><tr><th>No</th><th>Nama Lengkap</th><th>NISN</th><th>Asal Sekolah</th><th>Jalur Masuk</th><th>Tanggal Daftar</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>{data.applicants.map((row, index) => (
                <tr key={row.id}>
                  <td>{(page - 1) * 10 + index + 1}</td><td className={styles.personCell}>{row.name}</td><td>{row.nisn}</td><td>{row.schoolName}</td><td>{row.track}</td><td>{formatDate(row.registeredAt, { day: "numeric", month: "short", year: "numeric" })}</td><td><StatusBadge status={row.status} /></td>
                  <td>{readOnly
                    ? <div className={styles.rowActions}><button className={styles.textAction} onClick={() => onView(row)}>Detail</button><button className={styles.actionIcon} onClick={() => onDocuments(row)} title="Lihat berkas"><Icon name="folder" size={15} /></button></div>
                    : <div className={styles.rowActions}><button className={styles.actionIcon} onClick={() => onEdit(row)} title="Lihat atau edit"><Icon name="eye" size={15} /></button><button className={styles.actionIcon} onClick={() => onDocuments(row)} title="Periksa berkas"><Icon name="folder" size={15} /></button><button className={styles.actionIcon} onClick={() => onEdit(row)} title="Edit"><Icon name="edit" size={15} /></button><button className={`${styles.actionIcon} ${styles.dangerAction}`} onClick={() => onDelete(row)} title="Hapus"><Icon name="trash" size={15} /></button></div>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className={styles.pagination}><span>Menampilkan {(page - 1) * 10 + 1}–{Math.min(page * 10, data.total)} dari {data.total.toLocaleString("id-ID")} pendaftar</span><div><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button><span className={styles.pageNumber}>{page}</span><button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Berikutnya</button></div></div>
        </>
      ) : <EmptyState title="Pendaftar tidak ditemukan" description="Ubah kata kunci atau filter, atau tambahkan pendaftar baru." />}
    </section>
  );
}

function SelectionView({ applicants, stats, onUpdate, readOnly }) {
  return (
    <div className={styles.sectionStack}>
      <div className={styles.miniStatGrid}>
        <MiniStat label="Total Peserta" value={stats.total} tone="blue" />
        <MiniStat label="Lulus Administrasi" value={stats.verified} tone="green" />
        <MiniStat label="Lulus Ujian" value={stats.exam} tone="amber" />
        <MiniStat label="Diterima" value={stats.accepted} tone="purple" />
      </div>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Tahapan Seleksi Saat Ini</h2><p>{readOnly ? "Pantau perkembangan setiap tahapan seleksi siswa baru." : "Perbarui status dan nilai peserta untuk mengelola hasil seleksi."}</p></div></div>
        <div className={styles.stageFlow}><Stage label="Verifikasi Berkas" detail={`${stats.verified} peserta`} active /><Stage label="Ujian Tertulis" detail={`${stats.exam} peserta`} active /><Stage label="Wawancara" detail="Kelola nilai" /><Stage label="Pengumuman Hasil" detail={`${stats.accepted} diterima`} /></div>
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Hasil Seleksi</h2><p>{readOnly ? "Nilai dan status seleksi hanya dapat dilihat oleh Kepala Sekolah." : "Nilai dapat diubah langsung dan disimpan ke database."}</p></div></div>
        {applicants.length ? <div className={styles.tableScroll}><table className={styles.table}>
          <thead><tr><th>Nama Calon Siswa</th><th>NISN</th><th>Jalur</th><th>Administrasi</th><th>Ujian</th><th>Wawancara</th><th>Status</th></tr></thead>
          <tbody>{applicants.map((row) => <tr key={row.id}>
            <td className={styles.personCell}>{row.name}</td><td>{row.nisn}</td><td>{row.track}</td>
            {[
              ["adminScore", row.adminScore],
              ["examScore", row.examScore],
              ["interviewScore", row.interviewScore],
            ].map(([field, value]) => <td key={field}>{readOnly
              ? <span className={styles.scoreValue}>{value ?? "—"}</span>
              : <input className={styles.scoreInput} type="number" min="0" max="100" step="0.5" defaultValue={value ?? ""} placeholder="—" aria-label={`${field} ${row.name}`} onBlur={(event) => {
                const nextValue = event.target.value;
                if (nextValue === "" && value == null) return;
                if (nextValue !== "" && Number(nextValue) === Number(value)) return;
                onUpdate(row.id, { [field]: nextValue === "" ? null : Number(nextValue) });
              }} />}
            </td>)}
            <td>{readOnly
              ? <StatusBadge status={row.status} />
              : <select className={styles.statusSelect} value={row.status} onChange={(event) => onUpdate(row.id, { status: event.target.value })} aria-label={`Status ${row.name}`}><option value="pending">Menunggu</option><option value="verified">Terverifikasi</option><option value="exam">Mengikuti ujian</option><option value="accepted">Diterima</option><option value="rejected">Ditolak</option></select>}
            </td>
          </tr>)}</tbody>
        </table></div> : <EmptyState title="Belum ada peserta seleksi" description="Pendaftar baru akan tampil di tabel seleksi." />}
      </section>
    </div>
  );
}

function MiniStat({ label, value, tone, format }) {
  const numericValue = Number(value);
  const displayValue = format === "currency"
    ? formatCurrency(value)
    : Number.isFinite(numericValue) ? numericValue.toLocaleString("id-ID") : String(value ?? "0");
  return <article className={styles.miniStat}><span>{label}</span><strong className={styles[tone]}>{displayValue}</strong></article>;
}

function Stage({ label, detail, active }) {
  return <div className={`${styles.stage} ${active ? styles.stageActive : ""}`}><span className={styles.stageDot}>{active ? "✓" : "•"}</span><div><strong>{label}</strong><small>{detail}</small></div></div>;
}

function SchedulesView({ schedules, onAdd, onEdit, onDelete, readOnly }) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}><div><h2>Agenda Penerimaan</h2><p>{readOnly ? "Pantau jadwal setiap tahapan seleksi dan kegiatan sekolah." : "Atur jadwal setiap tahapan seleksi dan kegiatan sekolah."}</p></div>{!readOnly && <button className={styles.buttonPrimary} onClick={onAdd}><Icon name="plus" size={15} /> Tambah Jadwal</button>}</div>
      {schedules.length ? <div className={styles.scheduleList}>{schedules.map((row) => (
        <article className={styles.scheduleCard} key={row.id}>
          <div className={styles.dateTile}><strong>{formatDate(row.date, { day: "2-digit" })}</strong><span>{formatDate(row.date, { month: "short" })}</span></div>
          <div className={styles.scheduleInfo}><div className={styles.scheduleTitle}><h3>{row.title}</h3><StatusBadge status={row.status} /></div><div className={styles.scheduleMeta}><span>{row.startTime}–{row.endTime} WIB</span><span>{row.location}</span><span>{Number(row.participants).toLocaleString("id-ID")} peserta</span></div>{row.description && <p>{row.description}</p>}</div>
          {!readOnly && <div className={styles.rowActions}><button className={styles.actionIcon} onClick={() => onEdit(row)} aria-label="Edit jadwal"><Icon name="edit" size={15} /></button><button className={`${styles.actionIcon} ${styles.dangerAction}`} onClick={() => onDelete(row)} aria-label="Hapus jadwal"><Icon name="trash" size={15} /></button></div>}
        </article>
      ))}</div> : <EmptyState title="Belum ada jadwal" description="Tambahkan agenda ujian, wawancara, atau kegiatan penerimaan." />}
    </section>
  );
}

function AnnouncementsView({ announcements, search, setSearch, onAdd, onEdit, onDelete, onPublish, readOnly }) {
  const visible = announcements.filter((item) => `${item.title} ${item.category} ${item.content}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className={styles.panel}>
      <div className={styles.toolbar}>
        <label className={styles.searchBox}><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari judul pengumuman..." /></label>
        {!readOnly && <button className={styles.buttonPrimary} onClick={onAdd}><Icon name="plus" size={15} /> Buat Pengumuman Baru</button>}
      </div>
      {visible.length ? <div className={styles.announcementList}>{visible.map((row) => (
        <article className={styles.announcementCard} key={row.id}>
          <div className={styles.announcementTop}><span className={styles.categoryPill}>{row.category}</span><StatusBadge status={row.status} /></div>
          <h2>{row.title}</h2><p>{row.content}</p>
          <div className={styles.announcementBottom}><span>{formatDate(row.createdAt)} · Admin SPMB</span>{!readOnly && <div className={styles.rowActions}><button className={styles.textAction} onClick={() => onPublish(row)}>{row.status === "published" ? "Jadikan Draf" : "Publikasikan"}</button><button className={styles.actionIcon} onClick={() => onEdit(row)} aria-label="Edit pengumuman"><Icon name="edit" size={15} /></button><button className={`${styles.actionIcon} ${styles.dangerAction}`} onClick={() => onDelete(row)} aria-label="Hapus pengumuman"><Icon name="trash" size={15} /></button></div>}</div>
        </article>
      ))}</div> : <EmptyState title="Belum ada pengumuman" description="Buat pengumuman pertama untuk membagikan informasi kepada pendaftar." />}
    </section>
  );
}

function ReportsView({ data, onExport }) {
  const stats = data.stats || emptyStats;
  const maxMonth = Math.max(1, ...(data.monthly || []).map((item) => Number(item.total)));
  const months = lastMonths(data.monthly);
  const trackTotal = (data.tracks || []).reduce((total, item) => total + item.total, 0);
  return (
    <div className={styles.sectionStack}>
      <div className={styles.reportStats}><MiniStat label="Total Pendaftar" value={stats.total} tone="blue" /><MiniStat label="Diterima" value={stats.accepted} tone="green" /><MiniStat label="Rasio Penerimaan" value={`${stats.total ? ((stats.accepted / stats.total) * 100).toFixed(1) : 0}%`} tone="purple" /><MiniStat label="Asal Sekolah" value={stats.schools || 0} tone="amber" /></div>
      <div className={styles.chartGrid}>
        <section className={styles.panel}><div className={styles.panelHeading}><div><h2>Tren Pendaftaran</h2><p>Jumlah pendaftar per bulan</p></div></div><div className={styles.barChart} role="img" aria-label="Grafik tren pendaftaran per bulan">{months.map((month) => <div className={styles.barColumn} key={month.period}><span className={styles.barValue}>{month.total}</span><div className={styles.barTrack}><i style={{ height: `${Math.max(3, (month.total / maxMonth) * 100)}%` }} /></div><span className={styles.barLabel}>{month.label}</span></div>)}</div></section>
        <section className={styles.panel}><div className={styles.panelHeading}><div><h2>Kelulusan per Jalur Masuk</h2><p>Distribusi pendaftar menurut jalur</p></div></div>{data.tracks?.length ? <div className={styles.reportTrackList}>{data.tracks.map((track) => <div key={track.name}><span>{track.name}</span><strong>{track.total} <small>{trackTotal ? `${Math.round((track.total / trackTotal) * 100)}%` : "0%"}</small></strong><i><b style={{ width: `${trackTotal ? (track.total / trackTotal) * 100 : 0}%` }} /></i></div>)}</div> : <EmptyState title="Belum ada data jalur" description="Data akan muncul setelah calon siswa mendaftar." />}</section>
      </div>
      <section className={styles.panel}><div className={styles.panelHeading}><div><h2>Unduh Berkas Statistik</h2><p>Ekspor ringkasan penerimaan saat ini dalam format CSV.</p></div><button className={styles.buttonPrimary} onClick={onExport}><Icon name="download" size={16} /> Unduh Laporan CSV</button></div></section>
    </div>
  );
}

function PaymentsView({ data, search, setSearch, status, setStatus, onSearch, onVerify, readOnly }) {
  const summary = data.summary || { totalAmount: 0, verified: 0, pending: 0, failed: 0 };
  return (
    <div className={styles.sectionStack}>
      <div className={styles.miniStatGrid}><MiniStat label="Total Pembayaran" value={summary.totalAmount} tone="blue" format="currency" /><MiniStat label="Sudah Diverifikasi" value={summary.verified} tone="green" /><MiniStat label="Menunggu Verifikasi" value={summary.pending} tone="amber" /><MiniStat label="Gagal Verifikasi" value={summary.failed} tone="red" /></div>
      <section className={styles.panel}>
        <div className={styles.panelHeading}><div><h2>Transaksi Pembayaran</h2><p>{readOnly ? "Pantau status pembayaran calon siswa." : "Verifikasi transaksi calon siswa dan formulir pendaftaran."}</p></div></div>
        <form className={styles.filterForm} onSubmit={onSearch}>
          <label className={styles.searchBox}><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau NISN..." /></label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter pembayaran"><option value="all">Status: Semua</option><option value="pending">Menunggu</option><option value="verified">Terverifikasi</option><option value="failed">Gagal</option></select>
          <button className={styles.buttonSecondary} type="submit">Terapkan Filter</button>
        </form>
        {data.payments.length ? <div className={styles.tableScroll}><table className={styles.table}><thead><tr><th>Nama Calon Siswa</th><th>NISN</th><th>Status</th><th>Nominal</th><th>Metode</th><th>Tanggal</th>{!readOnly && <><th>Bukti</th><th>Aksi</th></>}</tr></thead><tbody>{data.payments.map((row) => <tr key={row.id}><td className={styles.personCell}>{row.name}</td><td>{row.nisn}</td><td><StatusBadge status={row.status} /></td><td className={styles.personCell}>{formatCurrency(row.amount)}</td><td>{row.method || "Belum dipilih"}</td><td>{formatDate(row.paidAt || row.createdAt, { day: "numeric", month: "short", year: "numeric" })}</td>{!readOnly && <><td>{row.receiptDocumentId ? <a className={styles.textAction} href={`/api/admin/documents/${row.receiptDocumentId}`}>Unduh Bukti</a> : "Belum ada"}</td><td>{row.status === "pending" ? <button className={styles.textAction} onClick={() => onVerify(row)}>Verifikasi</button> : <StatusBadge status={row.status} />}</td></>}</tr>)}</tbody></table></div> : <EmptyState title="Belum ada transaksi" description="Transaksi pendaftar akan tampil di sini." />}
      </section>
    </div>
  );
}

function SettingsView({ settings, setSettings, admins, onSave, onAddAdmin, readOnly, canEdit = false }) {
  function update(event) {
    const { name, value, type, checked } = event.target;
    setSettings((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }
  return (
    <form className={styles.settingsLayout} onSubmit={readOnly && !canEdit ? (event) => event.preventDefault() : onSave}>
      <div className={styles.settingsColumn}>
        <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Informasi Sekolah</h2><p>{readOnly ? "Informasi identitas sekolah yang ditampilkan pada portal SPMB." : "Identitas yang ditampilkan pada portal SPMB."}</p></div></div>
          <div className={styles.settingsFields}>
            {readOnly ? <>
              <div className={styles.readonlyField}><span>Nama Instansi Sekolah</span><strong>{settings.schoolName || "Belum diatur"}</strong></div>
              <div className={styles.twoFields}><div className={styles.readonlyField}><span>Email Kontak</span><strong>{settings.schoolEmail || "Belum diatur"}</strong></div><div className={styles.readonlyField}><span>Nomor Telepon</span><strong>{settings.schoolPhone || "Belum diatur"}</strong></div></div>
            </> : <>
              <ModalField label="Nama Instansi Sekolah" name="schoolName" defaultValue={settings.schoolName} placeholder="Nama sekolah"><input name="schoolName" value={settings.schoolName} onChange={update} required maxLength={180} /></ModalField>
              <div className={styles.twoFields}><ModalField label="Email Kontak" name="schoolEmail" type="email" required={false} defaultValue={settings.schoolEmail}><input name="schoolEmail" type="email" value={settings.schoolEmail} onChange={update} /></ModalField><ModalField label="Nomor Telepon" name="schoolPhone" required={false} defaultValue={settings.schoolPhone}><input name="schoolPhone" value={settings.schoolPhone} onChange={update} /></ModalField></div>
            </>}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Periode Pendaftaran</h2><p>{readOnly ? "Pantau gelombang, periode, dan biaya pendaftaran." : "Atur gelombang dan waktu pendaftaran calon siswa."}</p></div></div>
          <div className={styles.settingsFields}>
            {readOnly ? <>
              <div className={styles.readonlyField}><span>Nama Gelombang</span><strong>{settings.waveName || "Belum diatur"}</strong></div>
              <div className={styles.twoFields}><div className={styles.readonlyField}><span>Tanggal Mulai</span><strong>{settings.registrationStart ? formatDate(settings.registrationStart) : "Belum diatur"}</strong></div><div className={styles.readonlyField}><span>Tanggal Penutupan</span><strong>{settings.registrationEnd ? formatDate(settings.registrationEnd) : "Belum diatur"}</strong></div></div>
              <div className={styles.readonlyField}><span>Biaya Pendaftaran</span><strong>{formatCurrency(settings.registrationFee)}</strong></div>
              <Toggle name="registrationOpen" label="Pendaftaran Publik" checked={settings.registrationOpen} onChange={update} disabled={!canEdit} />
            </> : <>
              <ModalField label="Nama Gelombang" name="waveName" defaultValue={settings.waveName}><input name="waveName" value={settings.waveName} onChange={update} required maxLength={100} /></ModalField>
              <div className={styles.twoFields}><ModalField label="Tanggal Mulai" name="registrationStart" type="date" required={false} defaultValue={settings.registrationStart}><input name="registrationStart" type="date" value={settings.registrationStart} onChange={update} /></ModalField><ModalField label="Tanggal Penutupan" name="registrationEnd" type="date" required={false} defaultValue={settings.registrationEnd}><input name="registrationEnd" type="date" value={settings.registrationEnd} onChange={update} /></ModalField></div>
              <ModalField label="Biaya Pendaftaran (Rp)" name="registrationFee" type="number" min="0" defaultValue={settings.registrationFee}><input name="registrationFee" type="number" min="0" max="1000000000" step="1000" value={settings.registrationFee} onChange={update} required /></ModalField>
              <Toggle name="registrationOpen" label="Buka Pendaftaran Publik" checked={settings.registrationOpen} onChange={update} />
            </>}
          </div>
        </section>
      </div>
      <div className={styles.settingsColumn}>
        {!readOnly && <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Pengaturan Otoritas Akun</h2><p>Kelola akses admin dan kepala sekolah.</p></div><button className={styles.textAction} type="button" onClick={onAddAdmin}><Icon name="plus" size={14} /> Tambah Akun</button></div>
          <div className={styles.adminList}>{admins.map((admin) => <div className={styles.adminItem} key={admin.id}><span className={styles.avatar}>{admin.name.slice(0, 1).toUpperCase()}</span><div><strong>{admin.name}</strong><small>{admin.email}</small></div><StatusBadge status={admin.role === "admin" ? "published" : "verified"} /></div>)}</div>
        </section>}
        <section className={styles.panel}>
          <div className={styles.panelHeading}><div><h2>Notifikasi Sistem Otomatis</h2><p>{readOnly ? "Preferensi saluran informasi yang tersimpan." : "Pilih saluran informasi untuk aktivitas penting."}</p></div></div>
          <div className={styles.toggleList}><Toggle name="notifyEmail" label="Preferensi Email Verifikasi" description="Simpan preferensi email; pengiriman membutuhkan layanan email terkonfigurasi." checked={settings.notifyEmail} onChange={update} disabled={readOnly && !canEdit} /><Toggle name="notifyWhatsapp" label="Preferensi WhatsApp" description="Simpan preferensi WhatsApp; pengiriman membutuhkan integrasi WhatsApp." checked={settings.notifyWhatsapp} onChange={update} disabled={readOnly && !canEdit} /><Toggle name="notifyAnnouncement" label="Preferensi Notifikasi Pengumuman" description="Simpan preferensi pemberitahuan pengumuman di sistem." checked={settings.notifyAnnouncement} onChange={update} disabled={readOnly && !canEdit} /></div>
        </section>
      </div>
      {(!readOnly || canEdit) && <div className={styles.settingsFooter}><span>Perubahan hanya berlaku setelah disimpan.</span><button className={styles.buttonPrimary} type="submit"><Icon name="check" size={15} /> Simpan Pengaturan</button></div>}
    </form>
  );
}

function Toggle({ name, label, description, checked, onChange, disabled }) {
  return <label className={styles.toggleRow}><span><strong>{label}</strong>{description && <small>{description}</small>}</span><input name={name} type="checkbox" checked={checked} onChange={onChange} disabled={disabled} /><i /></label>;
}

function Modal({ modal, busy, onClose, onSubmit }) {
  const [accountRole, setAccountRole] = useState("admin");
  const title = {
    applicant: modal.data ? "Edit Data Pendaftar" : "Tambah Pendaftar",
    applicantDetails: "Detail Pendaftar",
    schedule: modal.data ? "Edit Jadwal" : "Tambah Jadwal",
    announcement: modal.data ? "Edit Pengumuman" : "Buat Pengumuman Baru",
    admin: "Tambah Akun Pengelola",
  }[modal.type];
  const data = modal.data || {};
  return (
    <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className={styles.modalHeader}><div><h2 id="modal-title">{title}</h2><p>{modal.type === "applicantDetails" ? "Informasi pendaftar hanya-baca." : "Lengkapi informasi lalu simpan ke sistem SPMB."}</p></div><button className={styles.iconButton} type="button" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button></div>
        <form className={styles.modalForm} onSubmit={modal.type === "applicantDetails" ? (event) => event.preventDefault() : onSubmit}>
          {modal.type === "applicantDetails" && <div className={styles.settingsFields}>
            <div className={styles.readonlyField}><span>Nama Lengkap</span><strong>{data.name || "—"}</strong></div>
            <div className={styles.twoFields}><div className={styles.readonlyField}><span>NISN</span><strong>{data.nisn || "—"}</strong></div><div className={styles.readonlyField}><span>Status</span><strong><StatusBadge status={data.status} /></strong></div></div>
            <div className={styles.twoFields}><div className={styles.readonlyField}><span>Email</span><strong>{data.email || "—"}</strong></div><div className={styles.readonlyField}><span>Asal Sekolah</span><strong>{data.schoolName || "—"}</strong></div></div>
            <div className={styles.twoFields}><div className={styles.readonlyField}><span>Jalur Masuk</span><strong>{data.track || "—"}</strong></div><div className={styles.readonlyField}><span>Tanggal Daftar</span><strong>{data.registeredAt ? formatDate(data.registeredAt) : "—"}</strong></div></div>
            <div className={styles.twoFields}><div className={styles.readonlyField}><span>Nilai Administrasi</span><strong>{data.adminScore ?? "—"}</strong></div><div className={styles.readonlyField}><span>Nilai Ujian</span><strong>{data.examScore ?? "—"}</strong></div></div>
            <div className={styles.readonlyField}><span>Nilai Wawancara</span><strong>{data.interviewScore ?? "—"}</strong></div>
          </div>}
          {modal.type === "applicant" && <>
            <ModalField label="Nama lengkap" name="name" defaultValue={data.name} placeholder="Nama calon siswa" />
            <ModalField label="Email" name="email" type="email" defaultValue={data.email} placeholder="email@contoh.id" />
            {modal.data ? <div className={styles.readonlyField}><span>Nomor identitas dan sekolah</span><strong>{data.nisn} · {data.schoolName}</strong></div> : <>
              <ModalField label="NISN" name="nisn" placeholder="Nomor induk siswa nasional" />
              <ModalField label="Asal sekolah" name="schoolName" placeholder="Nama sekolah" />
              <ModalField label="Jalur masuk" name="track"><select name="track" defaultValue="Prestasi Akademik">{tracks.map((track) => <option key={track}>{track}</option>)}</select></ModalField>
            </>}
          </>}
          {modal.type === "schedule" && <>
            <ModalField label="Nama kegiatan" name="title" defaultValue={data.title} placeholder="Contoh: Ujian tertulis gelombang I" />
            <div className={styles.twoFields}><ModalField label="Tanggal" name="date" type="date" defaultValue={toInputDate(data.date)} /><ModalField label="Lokasi" name="location" defaultValue={data.location} placeholder="Ruang ujian" /></div>
            <div className={styles.twoFields}><ModalField label="Waktu mulai" name="startTime" type="time" defaultValue={data.startTime} /><ModalField label="Waktu selesai" name="endTime" type="time" defaultValue={data.endTime} /></div>
            <div className={styles.twoFields}><ModalField label="Jumlah peserta" name="participants" type="number" min="0" defaultValue={data.participants || 0} /><ModalField label="Status"><select name="status" defaultValue={data.status || "scheduled"}><option value="scheduled">Mendatang</option><option value="preparation">Persiapan</option><option value="completed">Selesai</option></select></ModalField></div>
            <ModalField label="Keterangan" name="description" type="text" required={false} defaultValue={data.description} placeholder="Catatan tambahan" />
          </>}
          {modal.type === "announcement" && <>
            <ModalField label="Judul pengumuman" name="title" defaultValue={data.title} placeholder="Masukkan judul" />
            <div className={styles.twoFields}><ModalField label="Kategori"><select name="category" defaultValue={data.category || "Pendaftaran"}><option>Pendaftaran</option><option>Hasil Seleksi</option><option>Informasi Ujian</option><option>Jadwal</option><option>Informasi Umum</option></select></ModalField><ModalField label="Status"><select name="status" defaultValue={data.status || "draft"}><option value="draft">Draf</option><option value="published">Publikasikan</option><option value="archived">Arsip</option></select></ModalField></div>
            <ModalField label="Isi pengumuman" name="content"><textarea name="content" rows="5" defaultValue={data.content} required maxLength={10000} placeholder="Tulis informasi lengkap untuk calon siswa..." /></ModalField>
          </>}
          {modal.type === "admin" && <>
            <ModalField label="Nama lengkap" name="name" placeholder="Nama pengelola" />
            <ModalField label="Email" name="email" type="email" placeholder="email@sekolah.id" />
            <ModalField label="Jenis akun"><select name="role" value={accountRole} onChange={(event) => setAccountRole(event.target.value)}><option value="admin">Admin</option><option value="kepala_sekolah">Kepala Sekolah</option></select></ModalField>
            <ModalField label="Kata sandi sementara" name="password" type="password" min="8" placeholder="Minimal 8 karakter" />
            <ModalField label="Nomor telepon" name="phone" required={false} placeholder="Opsional" />
            {accountRole === "kepala_sekolah" && <>
              <ModalField label="NIP" name="identifier" placeholder="Nomor Induk Pegawai" />
              <ModalField label="NPSN sekolah" name="schoolNpsn" placeholder="Nomor Pokok Sekolah Nasional" />
            </>}
          </>}
          <div className={styles.modalActions}>{modal.type === "applicantDetails"
            ? <button className={styles.buttonSecondary} type="button" onClick={onClose}>Tutup</button>
            : <><button className={styles.buttonSecondary} type="button" onClick={onClose}>Batal</button><button className={styles.buttonPrimary} type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</button></>}
          </div>
        </form>
      </section>
    </div>
  );
}
