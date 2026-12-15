"use client";

import { useEffect, useState, type ReactNode } from "react";

type IconName =
  | "grid" | "folder" | "calendar" | "download" | "chart" | "flag"
  | "report" | "settings" | "search" | "bell" | "sliders" | "user"
  | "plus" | "link" | "eye" | "bar" | "moon" | "sun" | "logout";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    download: <><path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16"/></>,
    chart: <><path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/></>,
    flag: <><path d="M5 21V4m0 1h11l-2 4 2 4H5"/></>,
    report: <><path d="M6 2h9l4 4v16H6Z"/><path d="M15 2v5h5M9 12h7M9 16h7"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14H6v-2.6h.4A1.7 1.7 0 0 0 8 10.4a1.7 1.7 0 0 0-.3-1.9L7.6 8l1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 12.4 5v-.2H15V5a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 8l-.1.1a1.7 1.7 0 0 0-.3 1.9A1.7 1.7 0 0 0 21 11h.2v2.6H21a1.7 1.7 0 0 0-1.6 1.4Z"/></>,
    search: <><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    sliders: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    link: <><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></>,
    eye: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
    bar: <><path d="M5 20V10m7 10V4m7 16v-7"/></>,
    moon: <path d="M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

const navItems: [IconName, string][] = [
  ["grid", "ภาพรวม"], ["folder", "แบบสำรวจ"], ["calendar", "รอบสำรวจ"],
  ["download", "นำเข้าข้อมูล"], ["chart", "ผลสำรวจ"], ["flag", "ประเมิน"], ["report", "รายงาน"], ["sliders", "ตั้งค่า"],
];

export default function Home() {
  const [dark, setDark] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const confirmAction = (message: string, successMessage: string) => {
    if (window.confirm(message)) setNotice(successMessage);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-mark">P6</div>
            <div><strong>ข้อมูลสะท้อนกลับ</strong><span>หลักสูตร ระบบบริบัท P6</span></div>
          </div>
          <nav className="nav">
            {navItems.map(([icon, label], index) => (
              <button className={`nav-item ${index === 0 ? "active" : ""}`} key={label}>
                <Icon name={icon} size={17}/><span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">ผู้</div>
            <div><strong>ทีมแผนสำหรับรวีวิว</strong><span>ข้อมูลสำหรับผู้ใช้ในต้องบ้านใหม่</span></div>
          </div>
          <button className="profile-select"><span>ดูไม่พลาดหามาแพท</span><span>⌄</span></button>
          <div className="sidebar-actions">
            <button><Icon name="logout" size={16}/>ออกจาการระบบ</button>
            <button><Icon name="settings" size={16}/></button>
            <button onClick={() => setDark(!dark)}><Icon name={dark ? "sun" : "moon"} size={16}/></button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="search"><Icon name="search" size={17}/><span>ค้นหาแบบสำรวจ รอบ หรือประเด็น</span></div>
          <div className="top-actions">
            <button className="icon-button notification"><Icon name="bell" size={18}/><b>7</b></button>
            <button className="icon-button"><Icon name={dark ? "sun" : "moon"} size={18}/></button>
            <button className="icon-button"><Icon name="sliders" size={18}/></button>
            <button className="icon-button"><Icon name="user" size={18}/></button>
            <button className="create-button" onClick={() => setNotice("เปิดหน้าสร้างแบบสำรวจใหม่")}><Icon name="plus" size={17}/>สร้างแบบสำรวจ</button>
          </div>
        </header>

        <div className="dashboard">
          {notice && (
            <div className="action-notice" role="status">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="ปิดข้อความ">×</button>
            </div>
          )}
          <div className="title-row">
            <div>
              <span className="role-badge">ผู้วิเคราะห์หลักสูตร</span>
              <h1>ห้องปฏิบัติการพร้อมใช้งาน — คะแนนเฉลี่ยต่ำสุด 2.92 จาก 5</h1>
              <p>รอบสำรวจ: นักศึกษา ภาคการศึกษาที่ 1/2569 · ข้อมูล ณ 20 ธ.ค. 2569</p>
            </div>
            <div className="report-actions">
              <button onClick={() => setNotice("กำลังจัดเตรียมรายงาน PDF")}><Icon name="download" size={15}/>ส่งออก PDF</button>
              <button onClick={() => setNotice("กำลังจัดเตรียมไฟล์ XLSX")}><Icon name="download" size={15}/>ส่งออก XLSX</button>
            </div>
          </div>

          <div className="summary-strip" aria-label="ข้อมูลการคำนวณผลสรุป">
            <div><span>จำนวนคำตอบ (n)</span><strong>12 รายการ</strong></div>
            <div><span>ข้อมูลขาดหาย (Missing)</span><strong>2 รายการ</strong></div>
            <div><span>จำนวนผู้ได้รับเชิญ</span><strong>20 คน</strong></div>
            <div><span>วิธีคำนวณ</span><strong>ค่าเฉลี่ยรายข้อ (เฉพาะข้อมูลที่ตอบครบ)</strong></div>
          </div>

          <div className="content-grid">
            <div className="left-column">
              <div className="top-cards">
                <Card className="score-card">
                  <div className="score-row"><strong>3.59</strong><span>จาก 5</span></div>
                  <p>คะแนนเฉลี่ยทุกข้อมูลข้อนี้</p>
                  <div className="filters">
                    <button>นักศึกษา ภาคการศึกษา 1/2569 ⌄</button>
                    <button>เปรียบเทียบกับภาคการศึกษาก่อนหน้า ⌄</button>
                  </div>
                  <div className="legend">
                    <span><i className="green"/>รอบนี้</span>
                    <span><i className="orange"/>ข้อที่ต่ำสุด</span>
                    <span><i className="gray"/>ภาคการศึกษาก่อนหน้า</span>
                  </div>
                  <div className="bar-chart">
                    {[3.92,4.17,3.36,2.92].map((value, i) => (
                      <div className="bar-group" key={i}>
                        <b>{value.toFixed(2)}</b>
                        <div className={`bar ${i === 1 ? "bar-gray" : i === 3 ? "bar-orange" : ""}`} style={{height: `${(value / 5) * 88}px`}}/>
                        <span>{["ข้อ 1<br/>พร้อมใช้สำหรับทำงานในห้องปฏิบัติการ","ข้อ 2<br/>เอกสารและอุปกรณ์ครบถ้วน","ข้อ 3<br/>ระบบสนับสนุนการเรียนการสอน","ข้อ 4<br/>ความพร้อมในการเข้าถึงทรัพยากร"][i].split("<br/>").map((line, j) => <em key={j}>{line}</em>)}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="metric-column">
                  <Card className="metric-card"><p>ผู้ตอบ (n)</p><strong>12 คน</strong><span>ลด 2 คน จากรอบก่อนหน้า</span></Card>
                  <Card className="metric-card"><p>อัตราการตอบ</p><strong>60%</strong><span>12 จาก 20 คนที่ได้รับเชิญ</span></Card>
                  <Card className="metric-card"><p>ความเห็นปลายเปิด</p><strong>3 รายการ</strong><span>รอจัดหมวด 3 รายการ</span></Card>
                </div>

                <Card className="action-card">
                  <h3>รอบสำรวจที่เปิดอยู่</h3><p>รอบแบบระบุตัวตน · นโยบายข้อมูลส่วนบุคคล PDPA</p>
                  <div className="live-survey">
                    <div><span>นักศึกษา</span><b>ประกาศภาค 1/2569</b><strong>12</strong><small>จาก 20 คน</small></div>
                    <p>ปิดรับ 20 ธ.ค. 2569</p>
                  </div>
                  <div className="survey-actions">
                    <button onClick={() => setNotice("คัดลอกลิงก์แบบสำรวจแล้ว")}><Icon name="link" size={14}/>คัดลอกลิงก์</button>
                    <button onClick={() => setNotice("เปิดหน้าสถานะการตอบ")}><Icon name="eye" size={14}/>ดูสถานะ</button>
                    <button onClick={() => setNotice("เปิดผลสรุปของรอบสำรวจ")}><Icon name="bar" size={14}/>ดูผล</button>
                    <button onClick={() => confirmAction("ยืนยันการปิดรอบสำรวจนี้หรือไม่?", "ปิดรอบสำรวจแล้ว")}><Icon name="calendar" size={14}/>ปิดรอบ</button>
                  </div>
                  <div className="rounds">
                    <h4>กลุ่มผู้ตอบ รอบล่าสุด</h4>
                    {[
                      ["N","นักศึกษา","ประปาค","ค","12 คน","green"],
                      ["R","ผู้ใช้ส่วนภาค","ผู้ใช้","ก","11 คน","yellow"],
                      ["G","ผู้ใช้ฝึก","พัฒนาการ","จากการ","3 คน","orange"],
                      ["A","สถานประ","หาคความ","เสริบวร","-","purple"],
                    ].map((r, i) => <div className="round-item" key={i}><i className={`round-icon ${r[5]}`}>{r[0]}</i><div><b>{r[1]}</b><span>{r[2]}<br/>{r[3]}</span></div><strong>{r[4]}</strong></div>)}
                  </div>
                </Card>
              </div>

              <div className="bottom-cards">
                <Card className="bottom-card evaluation">
                  <h3>เป้าหมายผู้ตอบ</h3><p>เกัยเป้าหมายที่อยู่ปรับ</p>
                  <div className="goal-track"><div/></div>
                  <div className="goal-label"><strong>12 คน</strong><span>เป้า 20 คน</span></div>
                  <small>ยังค้ำพ้อย 5 คน จำนวนเพิ่มทำที่ระเบเบาร้อนและของระบบนี้</small>
                </Card>

                <Card className="bottom-card issue-card">
                  <h3>งานที่รออยู่</h3>
                  <div className="issue-count"><span className="orange-dot"/>ความคิดเห็นยังไม่จัดหมวด <b>3</b></div>
                  {[
                    ["green","ประเด็นรอจัดหมวด","1"],
                    ["orange","ประเด็นพร้อมส่ง P1/P2","1"],
                    ["yellow","รายการรอรับรอง","1"],
                    ["orange","แบบสำรวจยังไม่มีผู้ตอบ","1"],
                  ].map((r, i) => <div className="issue-line" key={i}><span className={`mini-dot ${r[0]}`}/>{r[1]}<b>{r[2]}</b>{i < 2 && <div className="tiny-track"><i className={r[0]}/></div>}</div>)}
                </Card>

                <Card className="bottom-card comment-card">
                  <h3>ความเห็นแยกตามหมวด</h3><p>ทุกรอบสำรวจ</p>
                  <div className="comment-total"><strong>8</strong><span>ความเห็น</span></div>
                  {[
                    ["green","RLO","2","25%"],
                    ["orange","CLO","1","13%"],
                    ["yellow","บริการสนับสนุน","2","25%"],
                    ["purple","ยังไม่จัดหมวด","3","38%"],
                  ].map((r,i)=><div className="comment-line" key={i}><span className={`mini-dot ${r[0]}`}/>{r[1]}<b>{r[2]}</b><em>{r[3]}</em></div>)}
                </Card>

                <Card className="bottom-card gauge-card">
                  <h3>อัตราการตอบ</h3><p>นักศึกษา ประปาศัก 1/2569</p>
                  <div className="gauge"><div className="gauge-inner"><strong>60%</strong><span>12 จาก 20 คน</span></div></div>
                  <small>เป้าะการทำกิจตอบ อย่างน้อย 10<br/>ค่ายามผู้ตอบ</small>
                </Card>

                <Card className="bottom-card follow-card">
                  <div className="card-heading"><h3>ติดตามประเด็น</h3><button>ดูทั้งหมด</button></div><p>จากร้ายฉบับสื่อจัดค C1</p>
                  {[
                    ["P1","ห้องปฏิบัติการเปิดพร้อม สำหรับงานด้านวิชา","ยังทีม C1-C1-2569-014","ยังยืนยัน"],
                    ["P2","ฝึกทดสอบระบบที่ไม่เสิร์ฟ งานเสอน้ไอ่น","รับระบบแล้ว",""],
                    ["P2","คืนผู้คำคไม่คืนกับการส่ง ยินหแอพบปัสวิ้ว","-",""],
                  ].map((r,i)=><div className="follow-item" key={i}><b>{r[0]}</b><div><strong>{r[1]}</strong><span>{r[2]}</span><em className={i===0?"status-wait":i===1?"status-ok":"status-empty"}>{r[3] || "ร้าง"}</em></div></div>)}
                </Card>
              </div>
            </div>

            <aside className="right-column">
              <Card className="send-card">
                <h3>ส่งเชิญผู้ตอบ</h3><p>กลุ่มเป้าหมายของรอบสำรวจ</p>
                <button className="add-user" onClick={() => setNotice("เปิดหน้าจัดกลุ่มผู้ตอบ")}><Icon name="plus" size={14}/>เพิ่มกลุ่มผู้ตอบ</button>
                <div className="live-survey">
                  <div><span>นักศึกษา</span><b>ประกาศภาค 1/2569</b><strong>12</strong><small>จาก 20 คน</small></div>
                  <p>ปิดรับ 20 ธ.ค. 2569</p>
                </div>
                <div className="survey-actions">
                  <button><Icon name="link" size={14}/><span>คัดลอกลิงก์</span></button><button><Icon name="eye" size={14}/><span>ดูสถานะ</span></button><button><Icon name="bar" size={14}/><span>ดูผล</span></button><button><Icon name="calendar" size={14}/><span>จัดการรอบ</span></button>
                </div>
                <h4>กลุ่มผู้ตอบ รอบล่าสุด</h4>
                <div className="group-grid">
                  {[
                    ["N","นักศึกษา","12 คน","green"],["R","ผู้ใช้ภาค","11 คน","yellow"],["G","ผู้ใช้ฝึก","3 คน","orange"],["A","สถานประ","หทมการร้อย","purple"]
                  ].map((g,i)=><div key={i}><i className={`round-icon ${g[3]}`}>{g[0]}</i><b>{g[1]}</b><span>{g[2]}</span></div>)}
                </div>
              </Card>

              <Card className="activity-card">
                <div className="card-heading">
                  <h3>ส่งไประบบ P1/P2</h3>
                  <button onClick={() => confirmAction("ยืนยันการส่ง Issue Pack ไปยัง P1/P2 หรือไม่?", "ส่ง Issue Pack แล้ว")}><Icon name="download" size={13}/>ส่งต่อ</button>
                </div>
                {[
                  ["P1","ผลสรุป: กองผู้ค่า<br/>ง2569","2 ธ.ค. 2569","ไม่สำเร็จ"],
                  ["P1","Issue:<br/>ระบบปฏิบัติการไม่พบ<br/>วนสำหรบงานภาคณ์<br/>ศูนย์ (รุ่น 4)","26 ส.ค. 2569","สำเร็จ"],
                  ["P1","","25 ส.ค. 2569",""],
                ].map((a,i)=><div className="activity" key={i}><b>{a[0]}</b><div><strong dangerouslySetInnerHTML={{__html:a[1]}}/><span>{a[2]}</span><em className={i===1?"status-ok":"status-wait"}>{i===1?"สำเร็จ":"ไม่สำเร็จ"}</em></div></div>)}
              </Card>

              <Card className="latest-card">
                <h3>กิจกรรมล่าสุด</h3>
                {[
                  ["A","เปิดระบบ ปฏิวัติการ<br/>ปรามภาค 1/2569","อัพเดนแบบสำรวจ","3 ธ.ค. 2569"],
                  ["A","ส่งประเด็น:<br/>เป็ดกปฏิบัติการเปิดพร้อม<br/>หรังงานภาคที่สุใกล้ ไป P1","ผู้ใช้คัตรที่สำคบ","26 ส.ค. 2569"],
                  ["A","รับมอบประเด็น<br/>ห้องปฏิบัติการเปิดพร้อมใช้<br/>หลังงานภาคปฐิ","ผู้วิครจากผู้สำคณ<br/>25 ส.ค. 2569"],
                ].map((a,i)=><div className="latest-item" key={i}><i>{a[0]}</i><div><strong dangerouslySetInnerHTML={{__html:a[1]}}/><span>{a[2]}</span><small>{a[3]}</small></div></div>)}
              </Card>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
