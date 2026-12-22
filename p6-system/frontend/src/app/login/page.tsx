import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata: Metadata = { title: "เข้าสู่ระบบ P6" };

// Login (Figma 16), outside the admin shell. It is a sample: the fields are locked and nothing is
// checked or kept. "เข้าสู่ระบบ" goes to the dashboard; the inputs have no name, so the URL stays clean.
export default function LoginPage() {
  return (
    <main className="public-page login-page">
      <section aria-labelledby="login-heading" className="login-card">
        <div className="public-brand">
          <Image alt="" height={34} src="/icons/logo.svg" width={34} />
          <ThemeToggle />
        </div>
        <h1 id="login-heading">เข้าสู่ระบบ P6</h1>
        <Form action="/dashboard" className="login-form">
          <div className="form-field">
            <label htmlFor="login-email">อีเมล</label>
            <input
              aria-describedby="login-note"
              autoComplete="off"
              className="input"
              id="login-email"
              readOnly
              type="email"
              value="demo@p6.example"
            />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">รหัสผ่าน</label>
            <input
              aria-describedby="login-note"
              autoComplete="off"
              className="input"
              id="login-password"
              readOnly
              type="password"
              value="p6-sample"
            />
          </div>
          <button className="btn btn-fill public-wide-btn" type="submit">
            เข้าสู่ระบบ
          </button>
        </Form>
        <p className="login-note" id="login-note">
          หน้าตัวอย่าง ช่องกรอกถูกล็อกไว้และไม่มีการตรวจหรือเก็บรหัสผ่าน ผู้ตอบแบบสำรวจไม่ต้องเข้าสู่ระบบ
        </p>
      </section>
    </main>
  );
}
