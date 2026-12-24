"use client";

import { useEffect, useState } from "react";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import StudentPortal from "@/components/student/StudentPortal";
import styles from "@/app/page.module.css";

const roles = {
  admin: {
    label: "Admin",
    description: "Kelola penerimaan dan administrasi sekolah.",
    basePath: "/admin",
  },
  kepala_sekolah: {
    label: "Kepala Sekolah",
    description: "Pantau penerimaan dan laporan sekolah.",
    basePath: "/kepala-sekolah",
  },
  siswa: {
    label: "Siswa",
    description: "Lanjutkan proses pendaftaran siswa baru.",
    basePath: "/siswa",
  },
};

function Icon({ name }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" /></>,
    phone: <><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z" /></>,
    school: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    id: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function Field({ icon, label, name, placeholder, type = "text", autoComplete }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.inputWrap}>
        <Icon name={icon} />
        <input
          name={name}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
        />
      </span>
    </label>
  );
}

export default function AuthPage({ role, mode }) {
  const activeRole = roles[role];
  const isRegister = mode === "register";
  const otherMode = isRegister ? "login" : "daftar";
  const alternatePath = `${activeRole.basePath}/${otherMode}`;
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Gagal memeriksa sesi.");
        setUser(data.user);
      })
      .catch((error) => {
        setMessage(error.message || "Tidak dapat menghubungi server.");
        setMessageType("error");
      });
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    if (isRegister && values.password !== values.confirmPassword) {
      setMessage("Konfirmasi kata sandi tidak sama.");
      setMessageType("error");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, role, remember: !isRegister && remember }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Permintaan tidak berhasil.");
      setUser(data.user);
      setMessage(isRegister ? "Akun berhasil dibuat. Selamat datang!" : "Berhasil masuk.");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Tidak dapat menghubungi server.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal keluar.");
      setUser(null);
      setMessage("Anda telah keluar dari akun.");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Tidak dapat menghubungi server.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  if (user?.role === "admin" || user?.role === "kepala_sekolah") {
    return <AdminDashboard user={user} onLogout={handleLogout} />;
  }

  if (user?.role === "siswa") {
    return <StudentPortal user={user} onLogout={handleLogout} />;
  }

  if (user) {
    return (
      <main className={styles.page}>
        <div className={styles.authCard}>
          <header className={styles.cardHeader}>
            <p className={styles.brand}>SPMB · PENERIMAAN MURID BARU</p>
            <h1>Selamat datang, {user.name}</h1>
            <p>Anda masuk sebagai {roles[user.role]?.label || user.role}.</p>
          </header>
          <div className={styles.cardBody}>
            <section className={styles.profile}>
              <div className={styles.profileAvatar}><Icon name="user" /></div>
              <div><strong>{user.name}</strong><span>{user.email}</span></div>
            </section>
            <p className={styles.roleHint}>Akun Anda sudah siap. Fitur portal dan dashboard dapat dilanjutkan dari halaman ini.</p>
            {message && <p className={`${styles.notice} ${messageType === "success" ? styles.success : ""}`} role="status">{message}</p>}
            <button className={styles.submitButton} type="button" onClick={handleLogout} disabled={busy}>
              {busy ? "Memproses..." : "Keluar"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.authCard}>
        <header className={styles.cardHeader}>
          <p className={styles.brand}>SPMB · PENERIMAAN MURID BARU</p>
          <h1>{isRegister ? `Daftar ${activeRole.label}` : `Login ${activeRole.label}`}</h1>
          <p>{isRegister ? "Buat akun untuk memulai proses pendaftaran." : "Selamat datang kembali di SPMB."}</p>
        </header>

        <div className={styles.cardBody}>
          <p className={styles.roleHint}>{activeRole.description}</p>

          <nav className={styles.roleSwitcher} aria-label="Pilih jenis akun">
            {Object.entries(roles).map(([roleKey, roleInfo]) => (
              <a
                key={roleKey}
                href={`${roleInfo.basePath}/${isRegister ? "daftar" : "login"}`}
                className={`${styles.roleLink} ${roleKey === role ? styles.roleLinkActive : ""}`}
                aria-current={roleKey === role ? "page" : undefined}
              >
                {roleInfo.label}
              </a>
            ))}
          </nav>

          <form method="post" className={styles.form} onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <Field icon="user" label="Nama lengkap" name="name" placeholder="Masukkan nama lengkap" autoComplete="name" />
                {role === "admin" && (
                  <>
                    <Field icon="phone" label="Nomor telepon" name="phone" placeholder="Masukkan nomor telepon" autoComplete="tel" />
                    <Field icon="id" label="Kode undangan admin" name="inviteCode" placeholder="Masukkan kode undangan" />
                  </>
                )}
                {role === "kepala_sekolah" && (
                  <>
                    <Field icon="id" label="NIP" name="identifier" placeholder="Masukkan NIP" />
                    <Field icon="school" label="NPSN sekolah" name="schoolNpsn" placeholder="Masukkan NPSN sekolah" />
                    <Field icon="id" label="Kode undangan Kepala Sekolah" name="inviteCode" placeholder="Masukkan kode undangan" />
                  </>
                )}
                {role === "siswa" && (
                  <>
                    <Field icon="id" label="NISN" name="identifier" placeholder="Masukkan NISN" />
                    <Field icon="school" label="Asal sekolah" name="schoolName" placeholder="Masukkan asal sekolah" />
                  </>
                )}
                <Field icon="mail" label="Email" name="email" placeholder="Masukkan email" type="email" autoComplete="email" />
              </>
            )}
            {!isRegister && (
              <Field icon="mail" label="Email" name="email" placeholder="Masukkan email terdaftar" type="email" autoComplete="email" />
            )}
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Kata sandi</span>
              <span className={styles.inputWrap}>
                <Icon name="lock" />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={isRegister ? "Buat kata sandi (min. 8 karakter)" : "Masukkan kata sandi"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={isRegister ? 8 : undefined}
                  required
                />
                <button className={styles.showPassword} type="button" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setShowPassword(!showPassword)}>
                  <Icon name="eye" />
                </button>
              </span>
            </label>
            {isRegister && (
              <Field icon="lock" label="Konfirmasi kata sandi" name="confirmPassword" placeholder="Ulangi kata sandi" type="password" autoComplete="new-password" />
            )}
            {!isRegister && (
              <label className={styles.remember}>
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <span>Ingat saya</span>
              </label>
            )}
            {message && <p className={`${styles.notice} ${messageType === "success" ? styles.success : ""}`} role="alert">{message}</p>}
            <button className={styles.submitButton} type="submit" disabled={busy}>
              {busy ? "Memproses..." : isRegister ? "Daftar" : "Masuk"}
            </button>
          </form>

          <div className={styles.divider}><span>Atau</span></div>
          <p className={styles.switchMode}>
            {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <a href={alternatePath}>
              {isRegister ? "Login di sini" : "Daftar di sini"}
            </a>
          </p>
          <p className={styles.helpText}>Butuh bantuan? Hubungi administrator sekolah.</p>
        </div>
      </div>
      <p className={styles.footer}>Sistem Penerimaan Murid Baru · SPMB</p>
    </main>
  );
}
