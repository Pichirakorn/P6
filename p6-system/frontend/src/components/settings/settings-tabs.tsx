"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { formatThaiDateTime } from "@/lib/format";
import { referenceKindLabels } from "@/lib/reference";
import type { ActivityEntry, ReferenceItem, RolePermission } from "@/types/settings";

type Tab = "reference" | "roles" | "activity";

const tabs: { value: Tab; label: string }[] = [
  { value: "reference", label: "ข้อมูลอ้างอิง" },
  { value: "roles", label: "ผู้ใช้และสิทธิ์" },
  { value: "activity", label: "ประวัติการทำงาน" },
];

interface SettingsTabsProps {
  reference: ReferenceItem[];
  roles: RolePermission[];
  activity: ActivityEntry[];
}

// Settings (Figma 15). Figma shows the "ข้อมูลอ้างอิง" tab; the other two tabs follow its layout.
// Everything here is read-only: reference data comes from IF01, roles and the log from the main system.
export function SettingsTabs({ reference, roles, activity }: SettingsTabsProps) {
  const [tab, setTab] = useState<Tab>("reference");
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  // Tab pattern: arrow keys, Home and End move between tabs and open the one reached.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((item) => item.value === tab);
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setTab(tabs[next].value);
    tabRefs.current[tabs[next].value]?.focus();
  };

  return (
    <div className="settings">
      <div aria-label="หมวดการตั้งค่า" className="chips settings-tabs" role="tablist">
        {tabs.map((item) => (
          <button
            aria-controls={`settings-panel-${item.value}`}
            aria-selected={tab === item.value}
            className="chip"
            id={`settings-tab-${item.value}`}
            key={item.value}
            onClick={() => setTab(item.value)}
            onKeyDown={onKeyDown}
            ref={(element) => {
              tabRefs.current[item.value] = element;
            }}
            role="tab"
            tabIndex={tab === item.value ? 0 : -1}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      {tabs.map((panel) => (
        <div
          aria-labelledby={`settings-tab-${panel.value}`}
          className="settings-panel"
          hidden={tab !== panel.value}
          id={`settings-panel-${panel.value}`}
          key={panel.value}
          role="tabpanel"
          tabIndex={0}
        >
          {panel.value === "reference" ? (
            <>
              <p className="settings-note">
                ข้อมูลชุดนี้รับมาจากระบบอื่นผ่าน IF01 แก้ที่ P6 ไม่ได้ รายการด้านล่างเป็นตัวอย่าง
              </p>
              <div className="table-scroll">
                <table className="table reference-table">
                  <caption className="sr-only">ข้อมูลอ้างอิง</caption>
                  <thead>
                    <tr>
                      <th scope="col">รายการ</th>
                      <th scope="col">ชนิด</th>
                      <th scope="col">ที่มา</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reference.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{referenceKindLabels[item.kind]}</td>
                        <td>{item.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : panel.value === "roles" ? (
            <>
              <p className="settings-note">สิทธิ์ของแต่ละบทบาทใน P6 แก้ที่หน้านี้ไม่ได้ รายการด้านล่างเป็นตัวอย่าง</p>
              <div className="table-scroll">
                <table className="table roles-table">
                  <caption className="sr-only">บทบาทและสิทธิ์</caption>
                  <thead>
                    <tr>
                      <th scope="col">บทบาท</th>
                      <th scope="col">ทำได้</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map((item) => (
                      <tr key={item.role}>
                        <td>{item.role}</td>
                        <td>{item.can}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <p className="settings-note">งานสำคัญที่ทำในระบบ ล่าสุดอยู่บน รายการด้านล่างเป็นตัวอย่าง</p>
              <div className="table-scroll">
                <table className="table activity-table">
                  <caption className="sr-only">ประวัติการทำงาน</caption>
                  <thead>
                    <tr>
                      <th scope="col">เวลา</th>
                      <th scope="col">ผู้ทำ</th>
                      <th scope="col">รายการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activity.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <time dateTime={entry.at}>{formatThaiDateTime(entry.at)}</time>
                        </td>
                        <td>{entry.actor}</td>
                        <td>{entry.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
