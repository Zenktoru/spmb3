"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./StudentPortal.module.css";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "home" },
  { id: "registration", label: "Pendaftaran", icon: "file" },
  { id: "documents", label: "Upload Berkas", icon: "upload" },
  { id: "payments", label: "Pembayaran", icon: "wallet" },
  { id: "schedules", label: "Jadwal Ujian", icon: "calendar" },
  { id: "announcements", label: "Pengumuman", icon: "bell" },
  { id: "profile", label: "Profil", icon: "user" },
];

const documentTypes = [
  { type: "photo", label: "Pas Foto Berwarna 3×4", required: true },
  { type: "family_card", label: "Scan Kartu Keluarga (KK)", required: true },
  { type: "transcript", label: "Scan Rapor Semester 1–5", required: true },
  { type: "birth_certificate", label: "Scan Akta Kelahiran", required: true },
  { type: "health_certificate", label: "Surat Keterangan Sehat", required: true },
  { type: "achievement", label: "Sertifikat Prestasi", required: false },
];
const maxStudentDocumentBytes = 4 * 1024 * 1024;

const tracks = ["Jalur Umum", "Prestasi Akademik", "Rapor Unggulan", "Ujian Mandiri", "Kemitraan & Afirmasi"];

const statusNames = {
  pending: "Menunggu",
  verified: "Terverifikasi",
  rejected: "Perlu Diperbaiki",
  exam: "Mengikuti Ujian",
  accepted: "Diterima",
  failed: "Gagal",
  scheduled: "Mendatang",
  preparation: "Persiapan",
  completed: "Selesai",
};

const emptyProfile = {
  name: "",
  email: "",
  phone: "",
  nisn: "",
  schoolName: "",
  birthPlace: "",
  birthDate: "",
  gender: "",
  address: "",
  fatherName: "",
  motherName: "",
  parentOccupation: "",
  schoolAverage: "",
  track: tracks[0],
  notifyEmail: true,
  notifyWhatsapp: true,
};

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Permintaan tidak berhasil.");
  return data;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "Belum ditentukan";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(date);
}

function inputDate(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function applicantProgress(applicant, documents, payment) {
  const profileComplete = Boolean(
    applicant.birthPlace && applicant.birthDate && applicant.gender && applicant.address &&
    applicant.fatherName && applicant.motherName && applicant.parentOccupation &&
    Number(applicant.schoolAverage) > 0,
  );
  const requiredDocuments = documentTypes.filter((item) => item.required);
  const documentsComplete = requiredDocuments.every((item) =>
    documents.some((document) => document.type === item.type && document.status !== "rejected"),
  );
  const paymentComplete = payment?.status === "verified";
  const stages = [
    { label: "Isi Formulir", done: profileComplete },
    { label: "Unggah Berkas", done: documentsComplete },
    { label: "Pembayaran", done: paymentComplete },
    { label: "Verifikasi", done: applicant.status !== "pending" },
    { label: "Ujian Seleksi", done: ["exam", "accepted", "rejected"].includes(applicant.status) },
    { label: "Pengumuman", done: ["accepted", "rejected"].includes(applicant.status) },
  ];
  return {
    stages,
    profileComplete,
    documentsComplete,
    paymentComplete,
    completed: stages.filter((stage) => stage.done).length,
    percent: Math.round((stages.filter((stage) => stage.done).length / stages.length) * 100),
  };
}

function Icon({ name, size = 17 }) {
  const paths = {
    home: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
    file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z" /><path d="M13 3v7h7M8 14h8m-8 4h8" /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h.01M6 5V3h12" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.file}
    </svg>
  );
}

function Badge({ children, tone = "neutral" }) {
  return <span className={`${styles.badge} ${styles[`badge_${tone}`]}`}>{children}</span>;
}

function Field({ label, children, className = "" }) {
  return <label className={`${styles.field} ${className}`}><span>{label}</span>{children}</label>;
}

export default function StudentPortal({ user, onLogout }) {
  const [section, setSection] = useState("dashboard");
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(emptyProfile);
  const [method, setMethod] = useState("Virtual Account");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const fileInput = useRef(null);
  const [uploadingType, setUploadingType] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const result = await requestJson("/api/student/portal", { signal: controller.signal });
        setData(result);
        const applicant = result.applicant;
        const loadedProfile = { ...emptyProfile, ...applicant };
        [
          "name",
          "email",
          "phone",
          "nisn",
          "schoolName",
          "birthPlace",
          "gender",
          "address",
          "fatherName",
          "motherName",
          "parentOccupation",
          "track",
        ].forEach((key) => { loadedProfile[key] = loadedProfile[key] ?? ""; });
        setProfile({
          ...loadedProfile,
          birthDate: inputDate(applicant.birthDate),
          schoolAverage: applicant.schoolAverage ?? "",
          notifyEmail: Boolean(applicant.notifyEmail),
          notifyWhatsapp: Boolean(applicant.notifyWhatsapp),
        });
        setMethod(result.payment?.method || "Virtual Account");
      } catch (loadError) {
        if (loadError.name !== "AbortError") setError(loadError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [refresh]);

  const applicant = data?.applicant;
  const documents = data?.documents || [];
  const payment = data?.payment;
  const settings = data?.settings || {};
  const paymentVerified = payment?.status === "verified";
  const progress = applicant ? applicantProgress(applicant, documents, payment) : null;
  const uploadedRequired = documentTypes.filter((item) => item.required && documents.some((doc) => doc.type === item.type && doc.status !== "rejected")).length;

  function startReceiptUpload() {
    if (!payment?.method) {
      setError("Pilih dan simpan metode pembayaran sebelum mengunggah bukti.");
      return;
    }
    chooseUpload("payment_receipt");
  }

  function navigate(nextSection) {
    if (!paymentVerified && ["schedules", "announcements"].includes(nextSection)) {
      setError("Jadwal ujian dan pengumuman baru dapat diakses setelah pembayaran terverifikasi.");
      setMobileNavOpen(false);
      return;
    }
    setSection(nextSection);
    setMobileNavOpen(false);
    setMessage("");
    setError("");
  }

  function updateProfile(event) {
    const { name, value, type, checked } = event.target;
    setProfile((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    const continueToDocuments = event.nativeEvent?.submitter?.value === "continue";
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await requestJson("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (continueToDocuments) {
        setSection("documents");
        setMessage("Biodata berhasil disimpan. Silakan lanjutkan unggah berkas.");
      } else {
        setMessage("Biodata berhasil disimpan.");
      }
      setRefresh((value) => value + 1);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  function chooseUpload(type) {
    setUploadingType(type);
    fileInput.current?.click();
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !uploadingType) return;
    if (file.size > maxStudentDocumentBytes) {
      setError("Ukuran file maksimal 4 MB.");
      setUploadingType("");
      return;
    }
    const type = uploadingType;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const form = new FormData();
      form.append("type", type);
      form.append("file", file);
      await requestJson("/api/student/documents", { method: "POST", body: form });
      setMessage("Berkas berhasil diunggah dan menunggu verifikasi Admin.");
      setRefresh((value) => value + 1);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
      setUploadingType("");
    }
  }

  async function downloadFile(id, name) {
    setError("");
    try {
      const response = await fetch(`/api/student/documents/${id}`);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Dokumen tidak dapat diunduh.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name || "dokumen-spmb";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function savePaymentMethod(event) {
    event?.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await requestJson("/api/student/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      setMessage(result.message);
      setRefresh((value) => value + 1);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await requestJson("/api/student/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwords),
      });
      setMessage(result.success ? "Kata sandi berhasil diperbarui." : "");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  const titleMap = {
    dashboard: ["Dashboard Calon Siswa", "Selamat datang di Portal PMB, pantau status seleksi Anda di sini."],
    registration: ["Formulir Biodata Pendaftaran", "Isi dengan lengkap seluruh bagian data pribadi dan prasyarat pendaftaran."],
    documents: ["Unggah Berkas Pendukung", "Lengkapi berkas pendaftaran Anda. Format yang didukung: PDF, JPG, PNG (maks. 4 MB)."],
    payments: ["Pembayaran Pendaftaran", "Lengkapi pembayaran biaya pendaftaran SPMB untuk melanjutkan proses seleksi."],
    schedules: ["Jadwal Seleksi & Ujian", "Pantau agenda registrasi, seleksi, serta tanggal-tanggal penting ujian masuk."],
    announcements: ["Pengumuman Terbaru", "Ikuti informasi, pengumuman jadwal, kelulusan, dan siaran akademik di sini."],
    profile: ["Profil Akun Anda", "Atur informasi akun, perbarui kata sandi, dan kelola preferensi notifikasi."],
  };
  const pageTitle = titleMap[section] || titleMap.dashboard;
  const wave = settings.waveName || "Gelombang I";

  return (
    <div className={styles.shell}>
      {mobileNavOpen && <button className={styles.backdrop} onClick={() => setMobileNavOpen(false)} aria-label="Tutup menu" />}
      <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ""}`}>
        <a className={styles.brand} href="/" aria-label="Portal SPMB Siswa">
          <span className={styles.brandIcon}><Icon name="home" size={18} /></span>
          <span><strong>SPMB Siswa</strong><small>PORTAL PENDAFTAR</small></span>
        </a>
        <nav className={styles.navigation} aria-label="Navigasi portal siswa">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`${styles.navItem} ${section === item.id ? styles.navActive : ""}`}
              onClick={() => navigate(item.id)}
              disabled={!paymentVerified && ["schedules", "announcements"].includes(item.id)}
              title={!paymentVerified && ["schedules", "announcements"].includes(item.id) ? "Tersedia setelah pembayaran terverifikasi" : undefined}
            >
              <Icon name={item.icon} size={16} /><span>{item.label}</span>
              {item.id === "announcements" && data?.announcements?.length > 0 && <span className={styles.navCount}>{data.announcements.length}</span>}
            </button>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.userCard}>
            <span className={styles.avatar}>{(profile.name || user.name)?.slice(0, 1).toUpperCase() || "S"}</span>
            <span><strong>{profile.name || user.name}</strong><small>Pendaftar #{applicant?.id || "—"}</small></span>
          </div>
          <button className={styles.logoutButton} onClick={onLogout} disabled={busy}><span>Keluar Aplikasi</span><Icon name="logout" size={15} /></button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.mobileHeader}>
          <button className={styles.iconButton} onClick={() => setMobileNavOpen(true)} aria-label="Buka menu"><Icon name="menu" /></button>
          <strong>SPMB Siswa</strong>
          <button className={styles.iconButton} onClick={() => navigate("announcements")} aria-label="Lihat pengumuman" disabled={!paymentVerified} title={!paymentVerified ? "Tersedia setelah pembayaran terverifikasi" : undefined}><Icon name="bell" /></button>
        </header>
        <div className={styles.content}>
          <header className={styles.pageHeader}>
            <div><h1>{pageTitle[0]}</h1><p>{pageTitle[1]}</p></div>
            <div className={styles.headerActions}>
              <span className={styles.wavePill}>{wave} <span>({schoolYear()})</span></span>
              <button className={styles.iconButton} onClick={() => navigate("announcements")} aria-label="Buka pengumuman" disabled={!paymentVerified} title={!paymentVerified ? "Tersedia setelah pembayaran terverifikasi" : undefined}><Icon name="bell" size={16} /></button>
            </div>
          </header>

          {(error || message) && <div className={`${styles.notice} ${error ? styles.noticeError : styles.noticeSuccess}`} role={error ? "alert" : "status"}>
            <span>{error || message}</span>{error && <button className={styles.retryButton} onClick={() => setRefresh((value) => value + 1)}>Coba lagi</button>}<button onClick={() => { setError(""); setMessage(""); }} aria-label="Tutup pesan"><Icon name="close" size={15} /></button>
          </div>}
          {loading && <div className={styles.loading}>Memuat data pendaftaran...</div>}
          {!loading && applicant && (
            <>
              {section === "dashboard" && <DashboardPage
                applicant={applicant}
                documents={documents}
                payment={payment}
                progress={progress}
                announcements={data.announcements}
                onNavigate={navigate}
              />}
              {section === "registration" && <RegistrationPage
                profile={profile}
                update={updateProfile}
                onSubmit={saveProfile}
                busy={busy}
              />}
              {section === "documents" && <DocumentsPage
                documents={documents}
                uploadedRequired={uploadedRequired}
                onUpload={chooseUpload}
                onDownload={downloadFile}
                busy={busy}
              />}
              {section === "payments" && <PaymentsPage
                applicant={applicant}
                payment={payment}
                method={method}
                setMethod={setMethod}
                onSaveMethod={savePaymentMethod}
                onUploadReceipt={startReceiptUpload}
                onDownload={downloadFile}
                documents={documents}
                busy={busy}
                settings={settings}
              />}
              {section === "schedules" && <SchedulesPage schedules={paymentVerified ? data.schedules : []} paymentVerified={paymentVerified} />}
              {section === "announcements" && <AnnouncementsPage announcements={paymentVerified ? data.announcements : []} paymentVerified={paymentVerified} />}
              {section === "profile" && <ProfilePage
                user={user}
                profile={profile}
                profilePhoto={documents.find((document) => document.type === "profile_photo")}
                photoVersion={refresh}
                onChangePhoto={() => chooseUpload("profile_photo")}
                updateProfile={updateProfile}
                onSaveProfile={saveProfile}
                passwords={passwords}
                setPasswords={setPasswords}
                onSubmit={changePassword}
                busy={busy}
              />}
            </>
          )}
        </div>
      </main>
      <input ref={fileInput} className={styles.hiddenInput} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={uploadFile} />
    </div>
  );
}

function schoolYear() {
  const today = new Date();
  const year = today.getFullYear();
  return `${year}/${year + 1}`;
}

function Status({ status }) {
  const tone = status === "verified" || status === "accepted" ? "green"
    : status === "rejected" || status === "failed" ? "red"
      : status === "exam" || status === "scheduled" ? "blue" : "amber";
  return <Badge tone={tone}>{statusNames[status] || status || "Belum ada"}</Badge>;
}

function ProgressFlow({ stages }) {
  return <div className={styles.progressFlow}>
    {stages.map((stage, index) => <div className={`${styles.progressStep} ${stage.done ? styles.progressDone : index === stages.findIndex((item) => !item.done) ? styles.progressCurrent : ""}`} key={stage.label}>
      <span>{stage.done ? <Icon name="check" size={13} /> : index + 1}</span><small>{stage.label}</small>
    </div>)}
  </div>;
}

function DashboardPage({ applicant, documents, payment, progress, announcements, onNavigate }) {
  const requiredCount = documentTypes.filter((item) => item.required).length;
  const recentAnnouncements = announcements.slice(0, 2);
  return <div className={styles.stack}>
    <section className={`${styles.panel} ${styles.flowPanel}`}>
      <div className={styles.panelTitle}><div><h2>Alur Proses Pendaftaran</h2><p>{progress.completed} dari {progress.stages.length} tahapan selesai</p></div><strong>{progress.percent}%</strong></div>
      <div className={styles.progressTrack}><i style={{ width: `${progress.percent}%` }} /></div>
      <ProgressFlow stages={progress.stages} />
    </section>

    <div className={styles.summaryGrid}>
      <SummaryCard title="Status Pendaftaran" value={!progress.profileComplete ? "Belum Lengkap" : statusNames[applicant.status] || applicant.status} caption={!progress.profileComplete ? "Lengkapi biodata pendaftaran" : applicant.status === "pending" ? "Menunggu verifikasi berkas" : "Status terakhir pendaftaran"} tone={progress.profileComplete && applicant.status === "verified" ? "green" : "amber"} />
      <SummaryCard title="Jalur Masuk" value={applicant.track} caption="Jalur seleksi pilihan Anda" />
      <SummaryCard title="Nomor NISN" value={applicant.nisn} caption={applicant.schoolName || "Asal sekolah belum diisi"} />
      <SummaryCard title="Tanggal Daftar" value={formatDate(applicant.registeredAt, { day: "numeric", month: "short", year: "numeric" })} caption="Waktu pendaftaran tercatat" />
    </div>

    {(!progress.profileComplete || !progress.documentsComplete || !progress.paymentComplete) && (
      <section className={styles.callout}>
        <div><strong>Lengkapi proses pendaftaran</strong><p>{!progress.profileComplete ? "Lengkapi biodata terlebih dahulu." : !progress.documentsComplete ? `${requiredCount - documents.filter((doc) => documentTypes.some((item) => item.required && item.type === doc.type) && doc.status !== "rejected").length} berkas wajib belum lengkap. ` : "Selesaikan pembayaran setelah memilih metode."}</p></div>
        <button className={styles.primaryButton} onClick={() => onNavigate(!progress.profileComplete ? "registration" : !progress.documentsComplete ? "documents" : "payments")}>Lanjutkan <Icon name="chevron" size={14} /></button>
      </section>
    )}

    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>Linimasa & Riwayat Pendaftaran</h2><p>Perkembangan proses pendaftaran Anda</p></div></div>
      <div className={styles.timeline}>
        <TimelineItem title="Akun Terdaftar di Sistem" detail={`NISN ${applicant.nisn} · ${applicant.schoolName}`} date={formatDate(applicant.registeredAt)} tone="blue" />
        {progress.profileComplete && <TimelineItem title="Formulir Pendaftaran Dilengkapi" detail="Biodata calon siswa sudah tersimpan." date={formatDate(applicant.profileUpdatedAt)} tone="green" />}
        {documents.filter((document) => document.type !== "payment_receipt" && document.type !== "profile_photo").slice(0, 3).map((document) => (
          <TimelineItem key={document.id} title={document.originalName} detail={`Berkas ${documentTypes.find((item) => item.type === document.type)?.label || document.type} · ${statusNames[document.status] || "Menunggu"}`} date={formatDate(document.createdAt)} tone={document.status === "verified" ? "green" : "amber"} />
        ))}
        {payment?.status === "verified" && <TimelineItem title="Pembayaran Diverifikasi" detail="Pembayaran pendaftaran telah dikonfirmasi oleh Admin." date={formatDate(payment.paidAt)} tone="green" />}
        {recentAnnouncements.map((announcement) => <TimelineItem key={`announcement-${announcement.id}`} title={announcement.title} detail={announcement.category} date={formatDate(announcement.publishedAt || announcement.createdAt)} tone="blue" />)}
      </div>
    </section>
  </div>;
}

function SummaryCard({ title, value, caption, tone }) {
  return <article className={styles.summaryCard}><div><span>{title}</span>{tone ? <Badge tone={tone}>{value}</Badge> : <strong>{value || "Belum diisi"}</strong>}</div><small>{caption}</small></article>;
}

function TimelineItem({ title, detail, date, tone }) {
  return <div className={styles.timelineItem}><span className={`${styles.timelineDot} ${styles[`dot_${tone}`]}`} /><div><strong>{title}</strong><p>{detail}</p><small>{date}</small></div></div>;
}

function RegistrationPage({ profile, update, onSubmit, busy }) {
  return <form className={`${styles.panel} ${styles.formPanel}`} onSubmit={onSubmit}>
    <section className={styles.formSection}><h2>1. Data Pribadi Calon Siswa</h2><div className={styles.formGrid}>
      <Field label="Nama Lengkap (sesuai ijazah)"><input name="name" value={profile.name} onChange={update} required maxLength={150} /></Field>
      <Field label="NISN"><input value={profile.nisn} readOnly /></Field>
      <Field label="Tempat Lahir"><input name="birthPlace" value={profile.birthPlace} onChange={update} maxLength={120} /></Field>
      <Field label="Tanggal Lahir"><input name="birthDate" type="date" value={profile.birthDate} onChange={update} max={new Date().toISOString().slice(0, 10)} /></Field>
      <Field label="Jenis Kelamin"><select name="gender" value={profile.gender} onChange={update}><option value="">Pilih jenis kelamin</option><option>Laki-laki</option><option>Perempuan</option></select></Field>
      <Field label="Alamat Lengkap" className={styles.fullWidth}><textarea name="address" value={profile.address} onChange={update} rows="2" maxLength={255} /></Field>
    </div></section>
    <section className={styles.formSection}><h2>2. Data Orang Tua / Wali</h2><div className={styles.formGrid}>
      <Field label="Nama Ayah / Wali"><input name="fatherName" value={profile.fatherName} onChange={update} maxLength={150} /></Field>
      <Field label="Nama Ibu Kandung"><input name="motherName" value={profile.motherName} onChange={update} maxLength={150} /></Field>
      <Field label="Pekerjaan Orang Tua" className={styles.fullWidth}><input name="parentOccupation" value={profile.parentOccupation} onChange={update} maxLength={120} /></Field>
    </div></section>
    <section className={styles.formSection}><h2>3. Data Sekolah Asal</h2><div className={styles.formGrid}>
      <Field label="Nama Sekolah (SMP/MTs)"><input name="schoolName" value={profile.schoolName} onChange={update} required maxLength={180} /></Field>
      <Field label="Rata-Rata Rapor Semester 1–5"><input name="schoolAverage" type="number" min="0" max="100" step="0.01" value={profile.schoolAverage} onChange={update} /></Field>
    </div></section>
    <section className={styles.formSection}><h2>4. Jalur Seleksi yang Dipilih</h2><div className={styles.formGrid}>
      <Field label="Pilihan Jalur" className={styles.fullWidth}><select name="track" value={profile.track} onChange={update}>{tracks.map((track) => <option key={track}>{track}</option>)}</select></Field>
    </div></section>
    <div className={styles.formActions}><button type="submit" className={styles.secondaryButton} name="intent" value="draft" disabled={busy}>Simpan Draft</button><button type="submit" className={styles.primaryButton} name="intent" value="continue" disabled={busy}>{busy ? "Menyimpan..." : "Simpan & Lanjut ke Berkas"}</button></div>
  </form>;
}

function DocumentsPage({ documents, uploadedRequired, onUpload, onDownload, busy }) {
  const list = documentTypes;
  return <div className={styles.stack}>
    <div className={styles.infoBanner}><Icon name="bell" size={16} /><span>Pastikan seluruh hasil scan dokumen terlihat jelas, tidak terpotong, dan dapat terbaca sempurna oleh Panitia SPMB. Maksimal ukuran file 4 MB.</span></div>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>Daftar Berkas Persyaratan</h2><p>{uploadedRequired} dari {documentTypes.filter((item) => item.required).length} berkas wajib telah diunggah.</p></div></div>
      <div className={styles.documentList}>
        {list.map((item) => {
          const document = documents.find((entry) => entry.type === item.type);
          return <div className={styles.documentRow} key={item.type}>
            <span className={styles.documentIcon}><Icon name="file" size={17} /></span>
            <div className={styles.documentInfo}><strong>{item.label}{!item.required && <small>Opsional</small>}</strong><span>{document ? `${document.originalName} · ${formatSize(document.fileSize)}` : "Belum diunggah"}</span></div>
            <div className={styles.documentStatus}>{document ? <Status status={document.status} /> : <Badge tone={item.required ? "red" : "neutral"}>{item.required ? "Belum Diunggah" : "Opsional"}</Badge>}</div>
            <div className={styles.documentActions}>
              {document && <button className={styles.secondaryButton} onClick={() => onDownload(document.id, document.originalName)} title="Unduh berkas"><Icon name="download" size={14} /></button>}
              <button className={styles.uploadButton} onClick={() => onUpload(item.type)} disabled={busy}>{document ? "Ganti" : "Unggah"}</button>
            </div>
          </div>;
        })}
      </div>
      <p className={styles.smallNote}>Unggahan baru akan diperiksa oleh Admin. Jika status ditolak, silakan ganti berkas dengan versi yang jelas.</p>
    </section>
  </div>;
}

function PaymentsPage({ applicant, payment, method, setMethod, onSaveMethod, onUploadReceipt, onDownload, documents, busy, settings }) {
  const receipt = documents.find((item) => item.type === "payment_receipt");
  const amount = payment?.amount || settings.registrationFee || 0;
  return <div className={styles.stack}>
    <section className={styles.flowPanel}>
      <div className={styles.panelTitle}><div><h2>Alur Proses Pendaftaran</h2><p>Pembayaran adalah salah satu tahapan proses seleksi.</p></div></div>
      <ProgressFlow stages={applicantProgress(applicant, documents, payment).stages} />
    </section>
    <div className={styles.summaryGrid}>
      <SummaryCard title="Status Pembayaran" value={statusNames[payment?.status] || "Tagihan tersedia"} caption={payment?.status === "verified" ? "Pembayaran telah diverifikasi" : "Menunggu konfirmasi Admin"} tone={payment?.status === "verified" ? "green" : "amber"} />
      <SummaryCard title="Jalur Masuk" value={applicant.track} caption="Jalur seleksi pilihan Anda" />
      <SummaryCard title="Nomor NISN" value={applicant.nisn} caption={applicant.schoolName} />
      <SummaryCard title="Tanggal Daftar" value={formatDate(applicant.registeredAt, { day: "numeric", month: "short", year: "numeric" })} caption="Waktu pendaftaran tercatat" />
    </div>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>Pembayaran Pendaftaran</h2><p>Rincian tagihan pendaftaran Anda</p></div></div>
      <div className={styles.billingGrid}>
        <div className={styles.billingBox}>
          <h3>Ringkasan Tagihan</h3>
          <BillingLine label="Nomor Pendaftaran" value={applicant.nisn} />
          <BillingLine label="Jenis Pembayaran" value="Biaya Pendaftaran" />
          <BillingLine label="Gelombang" value={settings.waveName || "Gelombang I"} />
          <BillingLine label="Jalur Masuk" value={applicant.track} />
          <BillingLine label="Biaya Pendaftaran" value={formatCurrency(amount)} />
          <BillingLine label="Total Tagihan" value={formatCurrency(amount)} strong />
          {payment?.status !== "verified" && <div className={styles.dueNotice}><strong>Instruksi pembayaran</strong><p>Silakan lakukan pembayaran melalui kanal resmi sekolah yang diinformasikan panitia. Unggah bukti pembayaran di halaman ini agar Admin dapat memverifikasi.</p></div>}
        </div>
        <div className={styles.billingBox}>
          <h3>Status Transaksi</h3>
          <BillingLine label="Status Pembayaran" value={statusNames[payment?.status] || "Menunggu"} />
          <BillingLine label="Metode Pembayaran" value={payment?.method || "Belum dipilih"} />
          <BillingLine label="Tanggal Pembayaran" value={payment?.paidAt ? formatDate(payment.paidAt) : "Belum dibayar"} />
          <div className={styles.paymentNotice}><strong>Informasi Pembayaran</strong><p>Saat ini sistem tidak memproses transaksi otomatis. Pembayaran diverifikasi manual setelah bukti diterima panitia.</p></div>
        </div>
      </div>
      <div className={styles.feeDetails}><strong>Rincian Biaya</strong>      <BillingLine label="Biaya pendaftaran" value={formatCurrency(amount)} /><BillingLine label="Total tagihan" value={formatCurrency(amount)} strong /></div>
    </section>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>Pilih Metode Pembayaran</h2><p>Pilihan ini disimpan pada tagihan sebagai referensi pembayaran.</p></div></div>
      <div className={styles.methodGrid}>
        {["Virtual Account", "ATM / Mobile Banking", "QRIS"].map((item) => (
          <label key={item} className={`${styles.methodCard} ${method === item ? styles.methodSelected : ""}`}>
            <input type="radio" name="paymentMethod" value={item} checked={method === item} onChange={() => setMethod(item)} disabled={payment?.status === "verified"} />
            <span className={styles.methodMark}>{item === "QRIS" ? "QR" : item === "Virtual Account" ? "VA" : "ATM"}</span>
            <span><strong>{item}</strong><small>{item === "Virtual Account" ? "Pilih kanal resmi yang disampaikan panitia." : item === "QRIS" ? "Gunakan QR resmi yang diberikan sekolah." : "Bayar melalui rekening resmi sekolah."}</small></span>
          </label>
        ))}
      </div>
    </section>
    <div className={styles.splitActions}>
      <section className={styles.panel}><div className={styles.panelTitle}><div><h2>Aksi Pembayaran</h2><p>Simpan metode dan ikuti instruksi kanal resmi sekolah.</p></div></div><button className={styles.primaryButton} type="button" onClick={onSaveMethod} disabled={busy || payment?.status === "verified"}>{busy ? "Memproses..." : payment?.status === "verified" ? "Pembayaran Terverifikasi" : "Simpan Metode Pembayaran"}</button></section>
      <section className={styles.panel}><div className={styles.panelTitle}><div><h2>Aksi Unggah Bukti</h2><p>{receipt ? `Bukti: ${receipt.originalName} · ${statusNames[receipt.status] || "Menunggu"}` : payment?.method ? "Unggah bukti pembayaran agar Admin dapat memeriksanya." : "Simpan metode pembayaran terlebih dahulu."}</p></div></div><div className={styles.actionButtons}>{receipt && <button className={styles.secondaryButton} onClick={() => onDownload(receipt.id, receipt.originalName)}><Icon name="download" size={14} /> Unduh Bukti</button>}<button className={styles.uploadButton} onClick={onUploadReceipt} disabled={busy || payment?.status === "verified" || !payment?.method}>{receipt ? "Ganti Bukti" : "Unggah Bukti Pembayaran"}</button></div></section>
    </div>
    <section className={styles.panel}>
      <div className={styles.panelTitle}><div><h2>Riwayat Transaksi</h2><p>Riwayat tagihan pendaftaran Anda</p></div></div>
      {payment ? <div className={styles.transactionRow}><span className={styles.methodMark}>{payment.method === "QRIS" ? "QR" : payment.method === "Virtual Account" ? "VA" : "ATM"}</span><div><strong>Pembayaran {payment.method || "Pendaftaran"}</strong><small>{formatDate(payment.createdAt)} · Ref. {applicant.nisn}</small></div><strong>{formatCurrency(payment.amount)}</strong><Status status={payment.status} /></div> : <EmptyState title="Belum ada transaksi" description="Tagihan akan tersedia setelah pendaftaran dibuat." />}
    </section>
  </div>;
}

function BillingLine({ label, value, strong }) {
  return <div className={`${styles.billingLine} ${strong ? styles.billingStrong : ""}`}><span>{label}</span><strong>{value}</strong></div>;
}

function SchedulesPage({ schedules, paymentVerified }) {
  return <div className={styles.stack}>
    <div className={styles.infoBanner}><Icon name="clock" size={16} /><span>{paymentVerified ? "Kartu ujian tersedia setelah berkas lengkap dan pembayaran terverifikasi. Pantau halaman ini untuk agenda seleksi terbaru." : "Jadwal ujian hanya dapat diakses setelah pembayaran pendaftaran terverifikasi."}</span></div>
    {!paymentVerified ? (
      <EmptyState title="Akses jadwal belum tersedia" description="Selesaikan dan verifikasi pembayaran pendaftaran untuk melihat jadwal ujian." />
    ) : schedules.length ? (
      <div className={styles.scheduleList}>{schedules.map((schedule) => (
      <article className={styles.scheduleCard} key={schedule.id}>
        <div className={styles.dateTile}><strong>{formatDate(schedule.date, { day: "2-digit" })}</strong><span>{formatDate(schedule.date, { month: "short" })}</span></div>
        <div className={styles.scheduleBody}><div className={styles.scheduleHeading}><h2>{schedule.title}</h2><Status status={schedule.status} /></div><div className={styles.scheduleMeta}><span><Icon name="clock" size={13} /> {schedule.startTime}–{schedule.endTime} WIB</span><span>{schedule.location}</span></div>{schedule.description && <p>{schedule.description}</p>}</div>
        <Badge tone="blue">Kartu Belum Tersedia</Badge>
      </article>
    ))}</div>
    ) : (
      <EmptyState title="Belum ada jadwal seleksi" description="Jadwal ujian akan muncul di sini setelah panitia mempublikasikannya." />
    )}
    <section className={styles.panel}><div className={styles.panelTitle}><div><h2>Ketentuan & Tata Tertib Ujian Seleksi</h2><p>Periksa kembali arahan panitia sebelum hari ujian.</p></div></div><ol className={styles.rulesList}><li>Calon siswa wajib berseragam rapi sesuai ketentuan sekolah dan membawa identitas diri.</li><li>Pastikan kartu ujian telah dicetak dari sistem setelah seluruh persyaratan terverifikasi.</li><li>Hadir 30 menit sebelum ujian dan ikuti arahan petugas di lokasi.</li></ol></section>
  </div>;
}

function AnnouncementsPage({ announcements, paymentVerified }) {
  if (!paymentVerified) return <EmptyState title="Akses pengumuman belum tersedia" description="Selesaikan dan verifikasi pembayaran pendaftaran untuk melihat pengumuman." />;
  return <div className={styles.announcementList}>
    {announcements.length ? announcements.map((item) => <article className={styles.announcementCard} key={item.id}>
      <div className={styles.announcementMeta}><Badge tone="blue">{item.category}</Badge><span>{formatDate(item.publishedAt || item.createdAt)}</span> · Panitia SPMB</div>
      <h2>{item.title}</h2><p>{item.content}</p><small>Dipublikasikan secara resmi oleh Panitia SPMB</small>
    </article>) : <EmptyState title="Belum ada pengumuman" description="Pengumuman terbaru dari panitia akan muncul di sini." />}
  </div>;
}

function ProfilePage({ user, profile, profilePhoto, photoVersion, onChangePhoto, updateProfile, onSaveProfile, passwords, setPasswords, onSubmit, busy }) {
  function update(event) {
    const { name, value } = event.target;
    setPasswords((current) => ({ ...current, [name]: value }));
  }
  return <div className={styles.profileLayout}>
    <section className={`${styles.panel} ${styles.identityCard}`}>
      {profilePhoto
        ? <img className={styles.profilePhoto} src={`/api/student/profile/photo?v=${photoVersion}`} alt={`Foto profil ${profile.name || user.name}`} />
        : <div className={styles.bigAvatar}>{profile.name?.slice(0, 1).toUpperCase() || "S"}</div>}
      <button className={styles.secondaryButton} type="button" onClick={onChangePhoto} disabled={busy}>Ganti Foto Profil</button>
      <h2>{profile.name || user.name}</h2><p>{profile.email || user.email}</p><small>Profil akun SPMB calon siswa</small>
      <div className={styles.profileFacts}><span>Role</span><strong>Calon Siswa</strong><span>NISN</span><strong>{profile.nisn || user.identifier || "—"}</strong></div>
    </section>
    <div className={styles.profileForms}>
      <form className={`${styles.panel} ${styles.passwordForm}`} onSubmit={onSaveProfile}>
        <h2>Informasi Kontak & Login</h2><p>Perbarui nama dan kontak yang digunakan pada portal pendaftaran.</p>
        <div className={styles.formGrid}><Field label="Nama Lengkap"><input name="name" value={profile.name} onChange={updateProfile} maxLength={150} required /></Field><Field label="Email Terdaftar"><input name="email" type="email" value={profile.email} onChange={updateProfile} maxLength={254} required /></Field></div>
        <Field label="Nomor Telepon"><input name="phone" value={profile.phone || ""} onChange={updateProfile} maxLength={40} /></Field>
        <div className={styles.toggleList}><label className={styles.toggleRow}><span><strong>Notifikasi Email</strong><small>Pemberitahuan status pendaftaran melalui email.</small></span><input name="notifyEmail" type="checkbox" checked={profile.notifyEmail} onChange={updateProfile} /><i /></label><label className={styles.toggleRow}><span><strong>Notifikasi WhatsApp</strong><small>Preferensi pemberitahuan WhatsApp dari sekolah.</small></span><input name="notifyWhatsapp" type="checkbox" checked={profile.notifyWhatsapp} onChange={updateProfile} /><i /></label></div>
        <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Perubahan"}</button>
      </form>
      <form className={`${styles.panel} ${styles.passwordForm}`} onSubmit={onSubmit}>
        <h2>Ganti Kata Sandi</h2><p>Gunakan minimal 8 karakter. Sesi lain akan dikeluarkan setelah kata sandi diganti.</p>
        <Field label="Kata Sandi Saat Ini"><input name="currentPassword" type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={update} required /></Field>
        <div className={styles.formGrid}><Field label="Kata Sandi Baru"><input name="newPassword" type="password" autoComplete="new-password" minLength="8" maxLength="128" value={passwords.newPassword} onChange={update} required /></Field><Field label="Konfirmasi Kata Sandi Baru"><input name="confirmPassword" type="password" autoComplete="new-password" minLength="8" maxLength="128" value={passwords.confirmPassword} onChange={update} required /></Field></div>
        <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Perbarui Kata Sandi"}</button>
      </form>
    </div>
  </div>;
}

function EmptyState({ title, description }) {
  return <section className={styles.emptyState}><span><Icon name="file" size={20} /></span><strong>{title}</strong><p>{description}</p></section>;
}

function formatSize(bytes) {
  const size = Number(bytes) || 0;
  return size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`;
}
