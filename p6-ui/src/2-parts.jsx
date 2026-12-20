// ---------- ชิ้นส่วน UI ที่ใช้ร่วมกัน ----------
const App = createContext();
const useApp = () => useContext(App);
const go = to => { location.hash = to; };
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const copyText = (text, say) => {
  const fail = () => say('คัดลอกไม่ได้ เลือกข้อความลิงก์แล้วคัดลอกเอง');
  try { navigator.clipboard.writeText(text).then(() => say('คัดลอกลิงก์แล้ว'), fail); } catch (e) { fail(); }
};

// ไอคอนเส้น 24px ใช้สีตัวอักษรของที่วาง
const ICONS = {
  dashboard: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  surveys: 'M9 3.5h6v3H9zM7.5 5H5v15.5h14V5h-2.5M8.5 11h7M8.5 15h4.5',
  rounds: 'M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5',
  import: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M4 16.5V20h16v-3.5',
  results: 'M5 20v-8M10 20V5M15 20v-6M20 20V9',
  issues: 'M5.5 21V4M5.5 4.5h12l-2.5 4 2.5 4h-12',
  reports: 'M6 3h8.5L19 7.5V21H6zM14 3v5h5M9 13h7M9 17h5',
  config: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  plus: 'M12 5v14M5 12h14',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  up: 'M7 17 17 7M9 7h8v8',
  down: 'M7 7l10 10M17 9v8H9',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
};
const Icon = ({ n, s = 20 }) => <svg className="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>;

// สีคะแนน 1–5 ไล่จากส้มไปเขียว ใช้ทั้งวงกลมผู้ตอบและกราฟ
const SCORE = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
const scoreColor = (j, k) => SCORE[k > 1 ? Math.round(j * 4 / (k - 1)) : 4];

// งานค้างตามสิทธิ์ ใช้ทั้งหน้าภาพรวมและกระดิ่งแจ้งเตือน: [เมนู, ลิงก์, จำนวน, ข้อความ, สี]
const todos = (db, can) => [
  ['results', 'comments-' + (db.comments.find(c => !c.cat) || { r: 'r3' }).r, db.comments.filter(c => !c.cat).length, 'ความเห็นยังไม่จัดหมวด', 'var(--s2)'],
  ['issues', 'issues', db.issues.filter(i => i.status === 'draft').length, 'ประเด็นรอรับรอง', 'var(--s3)'],
  ['issues', 'send', db.issues.filter(i => i.status === 'approved').length, 'ประเด็นพร้อมส่ง P1/P2', 'var(--s5)'],
  ['issues', 'send', db.sends.filter(h => !h.ok).length, 'รายการที่ส่งไม่สำเร็จ', 'var(--s1)'],
  ['surveys', 'surveys', db.surveys.filter(x => x.status === 'draft').length, 'แบบสำรวจที่ยังเป็นร่าง', 'var(--s4)'],
].filter(t => can(t[0]) && t[2]);

const Status = ({ map, k }) => <span className="st"><i style={{ '--f': map[k][1] + '%' }} />{map[k][0]}</span>;
const Field = ({ id, label, hint, err, children }) => <div className="field"><label htmlFor={id}>{label}</label>{children}{hint && <span className="small soft">{hint}</span>}{err && <span className="err">{err}</span>}</div>;
const Head = ({ title, sub, back, children }) => <header className="pagehead"><div>{back && <a className="back" href={'#' + back[0]}>กลับไป{back[1]}</a>}<h1>{title}</h1>{sub && <p className="soft">{sub}</p>}</div>{children && <div className="acts">{children}</div>}</header>;
const Table = ({ heads, rows, empty, kv }) => rows.length ? <table className={'tbl' + (kv ? ' kv' : '')}><thead><tr>{heads.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{rows.map(([key, ...cells]) => <tr key={key}>{cells.map((c, i) => <td key={i} data-l={heads[i]}>{c}</td>)}</tr>)}</tbody></table> : <p className="note">{empty}</p>;
const Five = ({ v, k = 5 }) => <span className="five" aria-hidden="true">{Array.from({ length: k }, (_, i) => <i key={i} style={{ '--f': Math.max(0, Math.min(1, v - i)) * 100 + '%' }} />)}</span>;
const CatSelect = ({ id, value, onChange, disabled, label }) => <select id={id} aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}><option value="">ยังไม่จัดหมวด</option>{CATS.map(([g, xs]) => <optgroup key={g} label={g}>{xs.map(x => <option key={x}>{x}</option>)}</optgroup>)}</select>;
const RoundSelect = ({ id, value, onChange, label, list }) => <div className="field"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => onChange(e.target.value)}>{list.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>;
const Hidden = ({ r }) => <div className="note"><h3>ยังแสดงผลกลุ่มนี้ไม่ได้</h3><p>มีผู้ตอบ {r.n} คน ต้องมีอย่างน้อย {MIN_GROUP} คน เพื่อไม่ให้เดาได้ว่าใครตอบอะไร{r.status === 'open' ? ' ผลจะแสดงเองเมื่อมีผู้ตอบครบ' : ' นำเข้าคำตอบเพิ่มได้ที่เมนูนำเข้าข้อมูล'}</p></div>;

// แผ่นคำตอบ: หนึ่งวงกลมคือผู้ตอบหนึ่งคน (ถ้าคนเยอะ หนึ่งวงแทนหลายคน)
function Sheet({ r, s, prev, prevS }) {
  const qs = ratings(s);
  if (!qs.length) return <p className="note">แบบสำรวจนี้ไม่มีคำถามแบบให้คะแนน</p>;
  const k = Math.max(...qs.map(q => q.opts.length)), all = qs.map(q => countsOf(r, q));
  const unit = Math.ceil(Math.max(1, ...all.flat()) / 15), means = all.map(mean), low = Math.min(...means.filter(x => x != null));
  const Dots = ({ n, miss, c }) => <><span aria-hidden="true" style={{ '--dc': c }} className={n ? 'dots' + (miss ? ' miss' : '') : 'dots none'}>{Array.from({ length: Math.ceil(n / unit) }, (_, i) => <i key={i} />)}</span><span className="num small soft">{n}</span></>;
  return <figure><table className="sheet" style={{ '--c': k + 1 }}>
    <thead><tr><th>คำถาม</th>{Array.from({ length: k }, (_, i) => <th key={i}>{i + 1}</th>)}<th>ไม่ตอบ</th><th>เฉลี่ย</th></tr></thead>
    <tbody>{qs.map((q, i) => {
      const c = all[i], m = means[i], pq = prev && prevS.qs.find(x => x.id === q.id), pm = pq && pq.opts.length === q.opts.length ? mean(countsOf(prev, pq)) : null, d = pm != null && m != null ? m - pm : null;
      return <tr key={q.id}><td className={m === low ? 'low' : ''}>{q.text}</td>
        {Array.from({ length: k }, (_, j) => <td key={j}>{j < q.opts.length && <Dots n={c[j]} c={scoreColor(j, q.opts.length)} />}</td>)}
        <td><Dots n={c[c.length - 1]} miss /></td>
        <td><span className="mean num">{f2(m)}</span>{prev && <span className="small soft num">{d == null ? 'เทียบไม่ได้' : Math.abs(d) < .005 ? 'เท่าเดิม' : (d > 0 ? 'เพิ่ม ' : 'ลด ') + Math.abs(d).toFixed(2)}</span>}</td></tr>;
    })}</tbody></table>
    <figcaption className="legend"><span><i />{unit === 1 ? 'ผู้ตอบ 1 คน' : `ผู้ตอบไม่เกิน ${unit} คน`}</span><span><i className="m" />ไม่ตอบข้อนั้น (ไม่นำไปคิดค่าเฉลี่ย)</span><span>1 = {qs[0].opts[0]}, {qs[0].opts.length} = {qs[0].opts[qs[0].opts.length - 1]}</span></figcaption></figure>;
}

function Facts({ r }) {
  return <dl className="facts"><div><dt>ผู้ตอบ (n)</dt><dd className="num">{r.n} คน</dd></div>
    <div><dt>ผู้ได้รับเชิญ</dt><dd>{r.invited == null ? 'ไม่ทราบ' : r.invited + ' คน'}</dd></div>
    <div><dt>อัตราการตอบ</dt><dd>{r.invited ? Math.round(r.n / r.invited * 100) + '%' : 'คำนวณไม่ได้'}</dd></div>
    <div><dt>ช่วงเวลา</dt><dd>{day(r.open)} ถึง {day(r.close)}</dd></div></dl>;
}

// ช่องตอบหนึ่งข้อ ใช้ทั้งหน้าผู้ตอบและตัวอย่างในหน้าสร้างแบบสำรวจ
function Answer({ q, no, value, onChange, err, pre }) {
  const name = pre + q.id, set = v => onChange && onChange(v);
  return <fieldset id={name}><legend>{no}. {q.text || 'ยังไม่ได้ใส่คำถาม'} {q.req ? <span className="small soft must">(ต้องตอบ)</span> : null}</legend>
    {q.type === 'rating' && <><div className="scale" style={{ '--k': q.opts.length }}>{q.opts.map((o, i) => <label key={i}><input type="radio" name={name} checked={value === i} onChange={() => set(i)} /><span aria-label={`${i + 1} ${o}`}>{i + 1}</span></label>)}</div><div className="ends"><span>{q.opts[0]}</span>{value != null && value > 0 && value < q.opts.length - 1 && <b>{q.opts[value]}</b>}<span>{q.opts[q.opts.length - 1]}</span></div></>}
    {q.type === 'choice' && <div className="pick">{q.opts.map((o, i) => <label key={i}><input type="radio" name={name} checked={value === i} onChange={() => set(i)} /><span>{o || 'ตัวเลือกว่าง'}</span></label>)}</div>}
    {q.type === 'text' && <><textarea aria-label={q.text} maxLength={500} value={value || ''} onChange={e => set(e.target.value)} /><span className="small soft">ไม่ต้องใส่ชื่อหรือข้อมูลที่ระบุตัวบุคคล</span></>}
    {err && <p className="err" role="alert">ข้อนี้ต้องตอบก่อนส่ง</p>}</fieldset>;
}

function QR({ text }) {
  if (!window.qrcode) return null;
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`;
  return <svg viewBox={`0 0 ${n + 6} ${n + 6}`} width="190" height="190" role="img" aria-label="QR Code ของลิงก์แบบสำรวจ" shapeRendering="crispEdges"><rect width="100%" height="100%" fill="#fff" /><path d={d} fill="#26282c" /></svg>;
}

function Confirm({ ask, close }) {
  const ref = useRef();
  const last = useRef(); if (ask) last.current = ask; const a = ask || last.current; // keep the text while the dialog fades out
  useEffect(() => { if (ask && !ref.current.open) ref.current.showModal(); if (!ask && ref.current.open) ref.current.close(); }, [ask]);
  return <dialog ref={ref} onClose={close} aria-labelledby="askt">{a && <><h2 id="askt">{a.title}</h2><p>{a.body}</p><div className="acts"><button className="btn fill" onClick={() => { close(); a.run(); }}>{a.ok}</button><button className="btn" onClick={close}>ยกเลิก</button></div></>}</dialog>;
}
