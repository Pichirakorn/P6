"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";
import { roleNames } from "@/mocks/settings";
import type { PreviewNavigationCounts } from "@/types/api";

interface NavChild {
  label: string;
  href: string;
  count?: number;
}

interface NavItem {
  label: string;
  href: string;
  icon: IconName;
  children?: NavChild[];
}

const navItems: NavItem[] = [
  { label: "ภาพรวม", href: "/dashboard", icon: "nav-dashboard" },
  {
    label: "แบบสำรวจ",
    href: "/surveys",
    icon: "nav-surveys",
    children: [{ label: "สร้างแบบสำรวจ", href: "/surveys/new" }],
  },
  { label: "รอบสำรวจ", href: "/rounds", icon: "rounds" },
  { label: "นำเข้าข้อมูล", href: "/import", icon: "nav-import" },
  {
    label: "ผลสำรวจ",
    href: "/responses",
    icon: "results",
    children: [
      { label: "ความเห็นปลายเปิด", href: "/responses/comments" },
    ],
  },
  {
    label: "ประเด็น",
    href: "/issues",
    icon: "nav-issues",
    children: [{ label: "ส่งต่อ P1/P2", href: "/issues/send" }],
  },
  { label: "รายงาน", href: "/reports", icon: "nav-reports" },
];

const settingsItem: NavItem = { label: "ตั้งค่า", href: "/settings", icon: "sliders" };
const reviewRoles = ["ทุกเมนู (สำหรับรีวิว)", ...roleNames];

interface SidebarProps {
  dark: boolean;
  navigationCounts: PreviewNavigationCounts | null;
  navigationError: boolean;
  onRoleChange: (role: string) => void;
  onThemeChange: (dark: boolean, from: HTMLElement) => void;
  role: string;
}

export function Sidebar({
  dark,
  navigationCounts,
  navigationError,
  onRoleChange,
  onThemeChange,
  role,
}: SidebarProps) {
  const pathname = usePathname();

  const renderItem = (item: NavItem) => {
    // A menu item also covers its sub-pages (e.g. /surveys/[id]) unless a child item matches.
    const childMatches = item.children?.some((child) => pathname === child.href) ?? false;
    const active = pathname === item.href || (!childMatches && pathname.startsWith(`${item.href}/`));
    return (
      <li key={item.href}>
        <Link
          aria-current={active ? "page" : undefined}
          className={`nav-item${active ? " active" : ""}`}
          href={item.href}
          title={item.label}
        >
          <Icon name={item.icon} />
          <span className="nav-label">{item.label}</span>
        </Link>
        {item.children && (
          <ul className="nav-sub">
            {item.children.map((child) => {
              const childActive = pathname === child.href;
              const count =
                child.href === "/responses/comments"
                  ? navigationCounts?.uncategorizedComments
                  : child.href === "/issues/send"
                    ? navigationCounts?.readyToSend
                    : child.count;
              return (
                <li key={child.href}>
                  <Link
                    aria-current={childActive ? "page" : undefined}
                    className={`nav-sub-item${childActive ? " active" : ""}`}
                    href={child.href}
                  >
                    <span>{child.label}</span>
                    {count ? <span className="nav-count">{count}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside className="sidebar">
      <Link className="brand" href="/dashboard">
        <Image alt="" height={34} src="/icons/logo.svg" width={34} />
        <span className="brand-text">
          <strong>ข้อมูลสะท้อนกลับ</strong>
          <span>หลักสูตร ระบบย่อย P6</span>
        </span>
      </Link>

      <nav aria-label="เมนูหลัก" className="nav">
        <ul>{navItems.map(renderItem)}</ul>
        <hr />
        <ul>{renderItem(settingsItem)}</ul>
      </nav>

      <div className="sidebar-bottom">
        <section className="promo" aria-label="ต้นแบบสำหรับรีวิว">
          <div className="promo-head">
            <span className="promo-icon">
              <Icon name="bolt" />
            </span>
            <strong>ต้นแบบสำหรับรีวิว</strong>
          </div>
          <p>การเลือกบทบาทเป็นเพียงตัวอย่าง ไม่ได้เปลี่ยนสิทธิ์การเข้าถึง</p>
          <label className="promo-label" htmlFor="review-role">ดูในบทบาท</label>
          <div className="select select-lg">
            <select id="review-role" onChange={(event) => onRoleChange(event.target.value)} value={role}>
              {reviewRoles.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </div>
          <p>API ผู้ดูแลยังไม่มีการยืนยันตัวตน ห้ามเปิดสู่สาธารณะ</p>
          {navigationError && (
            <p role="status">โหลดจำนวนแจ้งเตือนไม่สำเร็จ ตรวจสอบว่า Backend กำลังทำงาน</p>
          )}
        </section>

        <div className="sidebar-foot">
          <Link className="logout" href="/login" title="ไปยังหน้าตัวอย่างเข้าสู่ระบบ">
            <Icon name="logout" />
            <span>ออกจากระบบ</span>
          </Link>
          <div aria-label="โหมดการแสดงผล" className="mode-switch" role="group">
            <button
              aria-label="โหมดสว่าง"
              aria-pressed={!dark}
              onClick={(event) => onThemeChange(false, event.currentTarget)}
              type="button"
            >
              <Icon name="sun" />
            </button>
            <button
              aria-label="โหมดมืด"
              aria-pressed={dark}
              onClick={(event) => onThemeChange(true, event.currentTarget)}
              type="button"
            >
              <Icon name="moon-sm" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
