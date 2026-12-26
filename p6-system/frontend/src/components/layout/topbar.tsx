import Link from "next/link";
import { Icon } from "@/components/ui/icon";

interface TopbarProps {
  dark: boolean;
  onToggleTheme: (from: HTMLElement) => void;
  pendingTaskCount: number | null;
  role: string;
}

export function Topbar({ dark, onToggleTheme, pendingTaskCount, role }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="search" role="search">
        <Icon name="search" />
        <input aria-label="ค้นหา" placeholder="ค้นหาแบบสำรวจ รอบ หรือประเด็น" type="search" />
      </div>

      <div className="topbar-actions">
        <Link
          aria-label={`งานที่รออยู่ ${pendingTaskCount ?? "ไม่ทราบจำนวน"} รายการ`}
          className="icon-btn"
          href="/dashboard#pending"
        >
          <Icon name="bell" />
          {pendingTaskCount !== null && <span className="badge">{pendingTaskCount}</span>}
        </Link>
        <button
          aria-label={dark ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}
          className="icon-btn theme-btn"
          onClick={(event) => onToggleTheme(event.currentTarget)}
          type="button"
        >
          {/* Keyed on the theme so the icon turns in again after each change */}
          <Icon key={dark ? "dark" : "light"} name="moon" />
        </button>
        <Link aria-label="ตั้งค่า" className="icon-btn" href="/settings">
          <Icon name="sliders" />
        </Link>
        <div className="me">
          <span className="me-avatar">
            <Icon name="user" />
          </span>
          <span className="me-text">
            <strong>ผู้ใช้ตัวอย่าง</strong>
            <span>{role} · ตัวอย่าง</span>
          </span>
        </div>
        <Link className="btn" href="/surveys/new">
          <Icon name="plus" />
          <span>สร้างแบบสำรวจ</span>
        </Link>
      </div>
    </header>
  );
}
