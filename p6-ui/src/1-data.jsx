// ---------- ข้อมูลจำลองและตัวช่วยคำนวณ (แทน API) ----------
const { useState, useEffect, useRef, createContext, useContext } = React;

const MIN_GROUP = 5; // กลุ่มที่ตอบน้อยกว่านี้จะไม่แสดงผล (รอหลักสูตรรับรอง)
const ROLES = { all: 'ทุกเมนู (สำหรับรีวิว)', admin: 'ผู้ดูแลแบบสำรวจ', analyst: 'ผู้วิเคราะห์หลักสูตร', qa: 'ผู้รับผิดชอบ QA', exec: 'ผู้บริหาร' };
const MENU = [
  ['dashboard', 'ภาพรวม', ['admin', 'analyst', 'qa', 'exec']],
  ['surveys', 'แบบสำรวจ', ['admin']],
  ['rounds', 'รอบสำรวจ', ['admin']],
  ['import', 'นำเข้าข้อมูล', ['admin', 'analyst']],
  ['results', 'ผลสำรวจ', ['analyst', 'qa']],
  ['issues', 'ประเด็น', ['analyst', 'qa']],
  ['reports', 'รายงาน', ['analyst', 'qa', 'exec']],
  ['config', 'ตั้งค่า', ['admin']],
];
const PARENT = { survey: 'surveys', surveyedit: 'surveys', surveynew: 'surveys', round: 'rounds', roundnew: 'rounds', comments: 'results', issue: 'issues', send: 'issues' };
const GROUPS = ['นักศึกษา', 'ศิษย์เก่า', 'ผู้ใช้บัณฑิต', 'สถานประกอบการ'];
const CATS = [
  ['PLO (ผลลัพธ์ระดับหลักสูตร)', ['PLO1 วิเคราะห์และออกแบบซอฟต์แวร์', 'PLO2 พัฒนาและทดสอบซอฟต์แวร์', 'PLO3 ทำงานเป็นทีมและสื่อสาร']],
  ['CLO (ผลลัพธ์ระดับรายวิชา)', ['CLO2 เขียนกรณีทดสอบได้', 'CLO4 ส่งมอบงานแบบต่อเนื่องได้']],
  ['บริการสนับสนุน', ['ห้องปฏิบัติการ', 'อาจารย์ที่ปรึกษา']],
];
const SCALE5 = ['น้อยที่สุด', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด'];
const TYPES = { rating: 'ให้คะแนน', choice: 'ตัวเลือก', text: 'ข้อความ' };
const S_SURVEY = { draft: ['ร่าง', 0], ok: ['ยืนยันแล้ว', 50], used: ['ใช้งานแล้ว (ล็อก)', 100] };
const S_ROUND = { draft: ['ร่าง', 0], open: ['เปิดรับคำตอบ', 50], closed: ['ปิดแล้ว', 100] };
const S_ISSUE = { draft: ['ร่าง', 0], approved: ['รับรองแล้ว', 35], sent: ['ส่งแล้ว', 70], ci: ['มีรหัส CI', 100] };

const iso = off => { const d = new Date(); d.setDate(d.getDate() + off); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const day = s => { if (!s) return 'ยังไม่กำหนด'; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0'); };
const now = () => new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const uid = p => p + Math.random().toString(36).slice(2, 8);

const rate = (id, text, req = true) => ({ id, type: 'rating', text, req, opts: [...SCALE5] });
const Q = [
  rate('q1', 'เนื้อหาหลักสูตรตรงกับทักษะที่ใช้ทำงาน'),
  rate('q2', 'ได้ฝึกเขียนและทดสอบซอฟต์แวร์เพียงพอ', false),
  rate('q3', 'ได้ฝึกทำงานเป็นทีมและสื่อสาร'),
  rate('q4', 'ห้องปฏิบัติการพร้อมใช้งาน', false),
  { id: 'q5', type: 'choice', text: 'อยากให้เพิ่มเนื้อหาด้านใดมากที่สุด', req: true, opts: ['Cloud และ DevOps', 'การทดสอบซอฟต์แวร์', 'UX/UI', 'ข้อมูลและ AI'] },
  { id: 'q6', type: 'text', text: 'สิ่งที่หลักสูตรควรปรับปรุง', req: false, opts: [] },
];
const NOTICE = 'แบบสำรวจนี้ใช้เพื่อปรับปรุงหลักสูตรวิศวกรรมซอฟต์แวร์ ผลจะแสดงเป็นภาพรวมของกลุ่มเท่านั้น คุณหยุดตอบได้ทุกเมื่อก่อนกดส่ง';
// counts: จำนวนคนต่อคะแนน/ตัวเลือก ช่องสุดท้ายคือไม่ตอบ
const SEED = {
  surveys: [
    { id: 's1', fam: 'A', v: 2, title: 'ความพึงพอใจต่อหลักสูตร', desc: 'ถามความเห็นต่อเนื้อหา การฝึกปฏิบัติ และห้องปฏิบัติการ', status: 'ok', qs: Q },
    { id: 's0', fam: 'A', v: 1, title: 'ความพึงพอใจต่อหลักสูตร', desc: 'รุ่นทดลอง', status: 'ok', qs: Q.slice(0, 3) },
    { id: 's2', fam: 'B', v: 1, title: 'ทักษะที่ต้องการจากบัณฑิต', desc: 'สำหรับสถานประกอบการที่รับนักศึกษาหรือบัณฑิต', status: 'ok', qs: [rate('k1', 'บัณฑิตเขียนโปรแกรมตามมาตรฐานของทีมได้'), rate('k2', 'บัณฑิตสื่อสารกับผู้ใช้งานได้'), { id: 'k3', type: 'text', text: 'ทักษะที่อยากให้เพิ่ม', req: false, opts: [] }] },
    { id: 's3', fam: 'C', v: 1, title: 'ความพร้อมของห้องปฏิบัติการ', desc: '', status: 'draft', qs: [rate('b1', 'คอมพิวเตอร์ทำงานได้เร็วพอสำหรับงานในวิชา'), rate('b2', '')] },
  ],
  rounds: [
    { id: 'r3', sid: 's1', name: 'นักศึกษา ปลายภาค 1/2569', group: 'นักศึกษา', mode: 'anon', open: iso(-9), close: iso(8), invited: 20, status: 'open', notice: NOTICE, n: 12, counts: { q1: [0, 1, 2, 6, 3, 0], q2: [0, 2, 4, 4, 1, 1], q3: [0, 0, 2, 6, 4, 0], q4: [1, 3, 5, 2, 1, 0], q5: [4, 3, 2, 3, 0] } },
    { id: 'r1', sid: 's1', name: 'นักศึกษา ต้นภาค 1/2569', group: 'นักศึกษา', mode: 'anon', open: iso(-129), close: iso(-115), invited: 18, status: 'closed', notice: NOTICE, n: 14, counts: { q1: [0, 1, 4, 6, 3, 0], q2: [1, 4, 5, 3, 0, 1], q3: [0, 0, 3, 7, 4, 0], q4: [3, 5, 4, 1, 0, 1], q5: [5, 4, 2, 3, 0] } },
    { id: 'r2', sid: 's1', name: 'ศิษย์เก่า ปี 2569', group: 'ศิษย์เก่า', mode: 'anon', open: iso(-100), close: iso(-81), invited: null, status: 'closed', notice: NOTICE, n: 11, counts: { q1: [0, 2, 3, 4, 2, 0], q2: [1, 3, 4, 2, 0, 1], q3: [0, 1, 2, 5, 3, 0], q4: [0, 2, 4, 3, 0, 2], q5: [4, 5, 0, 2, 0] } },
    { id: 'r4', sid: 's1', name: 'ผู้ใช้บัณฑิต ปี 2569', group: 'ผู้ใช้บัณฑิต', mode: 'named', open: iso(-66), close: iso(-41), invited: 9, status: 'closed', notice: NOTICE, n: 3, counts: { q1: [0, 0, 1, 2, 0, 0], q2: [0, 1, 1, 1, 0, 0], q3: [0, 0, 0, 2, 1, 0], q4: [0, 0, 2, 0, 0, 1], q5: [1, 1, 0, 1, 0] } },
    { id: 'r5', sid: 's2', name: 'สถานประกอบการ ปี 2569', group: 'สถานประกอบการ', mode: 'named', open: iso(12), close: iso(40), invited: null, status: 'draft', notice: NOTICE, n: 0, counts: {} },
  ],
  comments: [
    { id: 'c1', r: 'r1', text: 'เครื่องในห้องแล็บเปิดโปรแกรมช้า ต้องรอนานก่อนเริ่มทำงาน', cat: 'ห้องปฏิบัติการ', issue: 'i1' },
    { id: 'c2', r: 'r1', text: 'อยากฝึกเขียนเทสต์กับโปรเจกต์จริง ไม่ใช่ตัวอย่างสั้น ๆ', cat: 'PLO2 พัฒนาและทดสอบซอฟต์แวร์', issue: 'i2' },
    { id: 'c3', r: 'r1', text: 'ปลั๊กไฟในแล็บไม่พอ เวลานำโน้ตบุ๊กมาเองต้องผลัดกันชาร์จ', cat: 'ห้องปฏิบัติการ', issue: 'i1' },
    { id: 'c5', r: 'r2', text: 'ตอนเริ่มทำงานต้องเรียน CI/CD ใหม่เองทั้งหมด', cat: 'CLO4 ส่งมอบงานแบบต่อเนื่องได้', issue: 'i3' },
    { id: 'c6', r: 'r2', text: 'งานกลุ่มช่วยเรื่องการคุยกับทีมมาก อยากให้มีต่อไป', cat: 'PLO3 ทำงานเป็นทีมและสื่อสาร', issue: null },
    { id: 'c7', r: 'r3', text: 'แล็บดีขึ้น แต่บางเครื่องยังลงโปรแกรมไม่ครบ', cat: '', issue: null },
    { id: 'c8', r: 'r3', text: 'หลายวิชาส่งงานกลุ่มสัปดาห์เดียวกัน อยากให้กระจายกำหนดส่ง', cat: '', issue: null },
    { id: 'c9', r: 'r3', text: 'ชอบที่ได้รีวิวโค้ดของเพื่อน อยากให้มีทุกวิชาที่เขียนโปรแกรม', cat: '', issue: null },
  ],
  issues: [
    { id: 'i1', v: 1, title: 'ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ', kind: 'issue', cat: 'ห้องปฏิบัติการ', rec: 'ตรวจเครื่องและโปรแกรมก่อนเปิดภาค และเพิ่มจุดจ่ายไฟ', r: 'r1', qid: 'q4', status: 'ci', by: 'ผู้วิเคราะห์หลักสูตร', ci: 'CI-2569-014', cis: 'กำลังดำเนินการ' },
    { id: 'i2', v: 1, title: 'ฝึกทดสอบซอฟต์แวร์กับงานจริงไม่พอ', kind: 'need', cat: 'PLO2 พัฒนาและทดสอบซอฟต์แวร์', rec: 'เพิ่มงานทดสอบในโปรเจกต์รายวิชาอย่างน้อยหนึ่งครั้งต่อภาค', r: 'r1', qid: 'q2', status: 'approved', by: 'ผู้วิเคราะห์หลักสูตร', ci: '', cis: '' },
    { id: 'i3', v: 1, title: 'ศิษย์เก่าไม่คุ้นกับการส่งมอบงานแบบต่อเนื่อง', kind: 'need', cat: 'CLO4 ส่งมอบงานแบบต่อเนื่องได้', rec: '', r: 'r2', qid: 'q2', status: 'draft', by: '', ci: '', cis: '' },
  ],
  sends: [
    { id: 'h2', at: day(iso(-70)), what: 'ผลสรุป: ศิษย์เก่า ปี 2569', to: 'P1', ok: false, msg: 'P1 ไม่ตอบกลับภายในเวลาที่กำหนด' },
    { id: 'h1', at: day(iso(-108)), what: 'Issue: ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ (รุ่น 1)', to: 'P1', ok: true, msg: 'ได้รับ CI-2569-014' },
  ],
  users: [['ผู้ใช้ตัวอย่าง ก', 'admin', true], ['ผู้ใช้ตัวอย่าง ข', 'analyst', true], ['ผู้ใช้ตัวอย่าง ค', 'qa', true], ['ผู้ใช้ตัวอย่าง ง', 'exec', false]],
  log: [
    { at: day(iso(-9)), who: 'ผู้ดูแลแบบสำรวจ', what: 'เปิดรอบ นักศึกษา ปลายภาค 1/2569' },
    { at: day(iso(-108)), who: 'ผู้วิเคราะห์หลักสูตร', what: 'ส่งประเด็น ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ ไป P1' },
    { at: day(iso(-109)), who: 'ผู้วิเคราะห์หลักสูตร', what: 'รับรองประเด็น ห้องปฏิบัติการไม่พร้อมสำหรับงานภาคปฏิบัติ' },
  ],
  imported: [], answered: [],
};
const FILES = {
  ok: { name: 'grad-employers-oct.csv', label: 'ไฟล์ถูกต้อง', rows: [['E-101', 2, 4, 3, 5, 3, 1], ['E-102', 2, 3, 2, 4, 4, 2], ['E-103', 2, 4, 3, 4, '', 2], ['E-104', 2, 5, 4, 4, 3, 1], ['E-105', 2, 3, 2, 5, 2, 4]] },
  bad: { name: 'grad-employers-old.csv', label: 'ไฟล์มีข้อผิดพลาด', rows: [['E-201', 2, 4, 3, 5, 3, 1], ['E-202', 1, 3, 2, 4, 4, 2], ['E-203', 2, 4, 7, 4, 3, 1], ['E-204', 2, '', 4, 4, 3, 3]] },
};

const sum = a => a.reduce((x, y) => x + y, 0);
const blank = q => Array(q.opts.length + 1).fill(0);
const countsOf = (r, q) => r.counts[q.id] || blank(q);
const mean = c => { const k = c.slice(0, -1), n = sum(k); return n ? sum(k.map((x, i) => x * (i + 1))) / n : null; };
const f2 = x => x == null ? 'ไม่มีข้อมูล' : x.toFixed(2);
const ratings = s => s.qs.filter(q => q.type === 'rating');
const roundMean = (r, s) => { const m = ratings(s).map(q => mean(countsOf(r, q))).filter(x => x != null); return m.length ? sum(m) / m.length : null; };
const surveyState = (db, s) => db.rounds.some(r => r.sid === s.id && r.status !== 'draft') ? 'used' : s.status;
const surveyOf = (db, r) => db.surveys.find(s => s.id === r.sid);
const problems = s => [...(!s.title.trim() ? ['ใส่ชื่อแบบสำรวจ'] : []), ...(!s.qs.length ? ['เพิ่มคำถามอย่างน้อย 1 ข้อ'] : []), ...s.qs.flatMap((q, i) => [...(!q.text.trim() ? [`ข้อ ${i + 1}: ใส่ข้อความคำถาม`] : []), ...(q.opts.some(o => !o.trim()) ? [`ข้อ ${i + 1}: ใส่ข้อความให้ครบทุกระดับหรือตัวเลือก`] : [])])];
