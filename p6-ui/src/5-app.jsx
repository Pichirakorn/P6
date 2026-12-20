// ---------- หน้าผู้ตอบ เข้าสู่ระบบ และโครงหลัก ----------
const RespBox = ({ back, k, children }) => <div className="respin"><div className="rbrand"><Logo /><span>แบบสำรวจเพื่อพัฒนาหลักสูตร</span><ModeBtn /></div><div className="enter" key={k}>{children}</div>
  <p style={{ marginTop: 40 }} className="small soft"><span className="demo">DEMO</span> หน้านี้คือสิ่งที่ผู้ตอบเห็น <a href={'#' + back}>กลับไปหลังบ้าน</a></p></div>;

function Respond({ id }) {
  const { db, up } = useApp(), r = db.rounds.find(x => x.id === id);
  const [step, setStep] = useState('intro'), [v, setV] = useState({}), [tried, setTried] = useState(false);
  if (!r) return <RespBox back="dashboard" k="none"><h1>ไม่พบแบบสำรวจ</h1><p>ตรวจลิงก์อีกครั้ง หรือขอลิงก์ใหม่จากผู้ส่ง</p></RespBox>;
  const back = 'round-' + id, s = surveyOf(db, r);
  const has = q => q.type === 'text' ? !!(v[q.id] || '').trim() : v[q.id] != null, miss = s.qs.filter(q => q.req && !has(q));

  if (step === 'done') return <RespBox back={back} k="done"><h1>ส่งคำตอบแล้ว ขอบคุณ</h1>
    <p style={{ marginTop: 12 }}>หลักสูตรจะใช้ผลรวมของทุกคนไปพิจารณาปรับปรุง ปิดหน้านี้ได้เลย</p></RespBox>;

  if (r.status !== 'open') return <RespBox back={back} k="shut"><h1>{r.status === 'draft' ? 'แบบสำรวจยังไม่เปิด' : 'แบบสำรวจนี้ปิดแล้ว'}</h1>
    <p style={{ marginTop: 12 }}>{r.status === 'draft' ? `เริ่มตอบได้วันที่ ${day(r.open)}` : `ปิดรับคำตอบเมื่อ ${day(r.close)} ขอบคุณที่สนใจให้ความเห็น`}</p></RespBox>;

  if (db.answered.includes(id)) return <RespBox back={back} k="again"><h1>คุณตอบแบบสำรวจนี้แล้ว</h1><p style={{ margin: '12px 0 20px' }}>แต่ละคนตอบได้หนึ่งครั้ง</p>
    <button className="btn" onClick={() => up(d => { d.answered = d.answered.filter(x => x !== id); })}>ลองตอบใหม่ (เฉพาะต้นแบบ)</button></RespBox>;

  if (step === 'intro') return <RespBox back={back} k="intro"><h1>{s.title}</h1>
    <p className="soft" style={{ marginBottom: 22 }}>สำหรับ{r.group} มี {s.qs.length} ข้อ ตอบได้ถึง {day(r.close)}</p>
    <p>{r.notice}</p>
    <div className="note" style={{ margin: '22px 0' }}><h3>{r.mode === 'anon' ? 'ตอบแบบนิรนาม' : 'ตอบแบบระบุตัวตน'}</h3>
      <p>{r.mode === 'anon' ? 'ระบบไม่เก็บชื่อ อีเมล หรือรหัสของคุณ' : 'ระบบเก็บรหัสของคุณคู่กับคำตอบ เฉพาะผู้มีสิทธิ์เท่านั้นที่เห็น'}</p></div>
    <button className="btn fill" onClick={() => { setStep('form'); scrollTo(0, 0); }}>เริ่มตอบ</button></RespBox>;

  const send = e => {
    e.preventDefault(); setTried(true);
    if (miss.length) { document.getElementById('a' + miss[0].id).scrollIntoView({ block: 'center', behavior: CALM.matches ? 'auto' : 'smooth' }); return; }
    const cid = uid('c');
    up(d => {
      const x = d.rounds.find(a => a.id === id); x.n++;
      s.qs.forEach(q => {
        if (q.type === 'text') { if (has(q)) d.comments.push({ id: cid + q.id, r: id, text: v[q.id].trim(), cat: '', issue: null }); return; }
        const c = x.counts[q.id] = x.counts[q.id] || blank(q); c[has(q) ? v[q.id] : c.length - 1]++;
      });
      d.answered.push(id);
    });
    setStep('done'); scrollTo(0, 0);
  };
  return <RespBox back={back} k="form"><form onSubmit={send} noValidate>
    <h1>{s.title}</h1>
    <div className="prog"><span style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }} aria-hidden="true">{s.qs.map(q => <i key={q.id} className={has(q) ? 'on' : ''} />)}</span>
      <span className="small" aria-live="polite">ตอบแล้ว {s.qs.filter(has).length} จาก {s.qs.length} ข้อ</span></div>
    {s.qs.map((q, i) => <Answer key={q.id} pre="a" q={q} no={i + 1} value={v[q.id]} onChange={x => setV(o => ({ ...o, [q.id]: x }))} err={tried && q.req && !has(q)} />)}
    <div className="acts" style={{ marginTop: 26 }}><button className="btn fill">ส่งคำตอบ</button>{tried && miss.length > 0 && <span className="err">เหลือข้อที่ต้องตอบ {miss.length} ข้อ</span>}</div>
  </form></RespBox>;
}

// โลโก้: ช่องคะแนนสามช่อง ฝนช่องสุดท้ายด้วยสีเขียว
const Logo = () => <svg className="logo" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="var(--ink)" />
  {[10, 17, 24].map((x, i) => <circle key={x} cx={x} cy="17" r="3.4" fill={i === 2 ? 'var(--s5)' : 'none'} stroke={i === 2 ? 'var(--s5)' : 'var(--card)'} strokeWidth="1.5" />)}</svg>;

const Login = () => <div className="login"><form onSubmit={e => { e.preventDefault(); go('dashboard'); }}>
  <div className="lhead"><Logo /><ModeBtn /></div><h1>เข้าสู่ระบบ P6</h1>
  <Field id="em" label="อีเมล"><input id="em" type="email" readOnly value="demo@p6.example" /></Field>
  <Field id="pw" label="รหัสผ่าน"><input id="pw" type="password" readOnly value="demo-only" /></Field>
  <button className="btn fill">เข้าสู่ระบบ</button>
  <p className="small soft">หน้าตัวอย่าง ช่องกรอกถูกล็อกไว้และไม่มีการตรวจหรือเก็บรหัสผ่าน ผู้ตอบแบบสำรวจไม่ต้องเข้าสู่ระบบ</p></form></div>;

// โหมดสว่าง/มืด: ค่าที่ผู้ใช้กดเลือกเก็บไว้ใน data-mode ของ <html> และชนะทุกอย่าง
// ถ้ายังไม่เคยเลือก ให้ตาม data-theme ที่หน้าต่างภายนอกตั้งไว้ (ตัวดู artifact ของ Claude ตั้งตามธีมของแอป) แล้วจึงตามเครื่อง
// ห้ามเขียน data-theme เอง เพราะตัวดูเป็นเจ้าของค่านั้นและจะเขียนทับ
const SYS_DARK = matchMedia('(prefers-color-scheme: dark)'), CALM = matchMedia('(prefers-reduced-motion: reduce)'), ROOT = document.documentElement;
const outerTheme = () => ['light', 'dark'].includes(ROOT.dataset.theme) ? ROOT.dataset.theme : SYS_DARK.matches ? 'dark' : 'light';
function useTheme() {
  const [pick, setPick] = useState(() => { try { const t = localStorage.getItem('p6-theme'); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; } });
  const [base, setBase] = useState(outerTheme);
  useEffect(() => {
    const f = () => setBase(outerTheme()), mo = new MutationObserver(f);
    SYS_DARK.addEventListener('change', f); mo.observe(ROOT, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { SYS_DARK.removeEventListener('change', f); mo.disconnect(); };
  }, []);
  const theme = pick || base;
  useEffect(() => { if (pick) ROOT.dataset.mode = pick; else delete ROOT.dataset.mode; }, [pick]);
  // เปลี่ยนธีมแบบวงกลมขยายออกจากปุ่มที่กด ถ้าเบราว์เซอร์รองรับและเครื่องไม่ได้ตั้งให้ลดการเคลื่อนไหว
  const set = (t, from) => {
    try { localStorage.setItem('p6-theme', t); } catch (e) { }
    const apply = () => { ROOT.dataset.mode = t; ReactDOM.flushSync(() => setPick(t)); };
    if (t === theme || !document.startViewTransition || CALM.matches) { ROOT.dataset.mode = t; setPick(t); return; }
    const b = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 0, height: 0 };
    const x = b.left + b.width / 2, y = b.top + b.height / 2, end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    try {
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => ROOT.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
    } catch (e) { apply(); }
  };
  return [theme, set];
}
// ปุ่มไอคอนเดียว ใช้ที่แถบบน หน้าผู้ตอบ และหน้าเข้าสู่ระบบ
function ModeBtn({ cls = '' }) {
  const { theme, setTheme } = useApp(), dark = theme === 'dark';
  const label = dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด';
  return <button type="button" className={'ib tm ' + cls} aria-label={label} title={label} onClick={e => setTheme(dark ? 'light' : 'dark', e.currentTarget)}><Icon key={dark ? 'sun' : 'moon'} n={dark ? 'sun' : 'moon'} /></button>;
}
// ตัวเลือกสองช่องท้ายแถบเมนู ข้างปุ่มออกจากระบบ
function ModeSwitch() {
  const { theme, setTheme } = useApp();
  return <div className="mode" data-on={theme} role="group" aria-label="โหมดการแสดงผล">
    {[['light', 'sun', 'สว่าง'], ['dark', 'moon', 'มืด']].map(([k, ic, t]) =>
      <button key={k} type="button" aria-pressed={theme === k} aria-label={'โหมด' + t} title={'โหมด' + t} onClick={e => setTheme(k, e.currentTarget)}><Icon n={ic} s={18} /></button>)}
  </div>;
}

// ปิดกล่องที่เปิดค้างเมื่อกดนอกกล่องหรือกด Esc
function useAway(open, close) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const down = e => { if (ref.current && !ref.current.contains(e.target)) close(); };
    const key = e => { if (e.key === 'Escape') close(); };
    addEventListener('pointerdown', down); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', down); removeEventListener('keydown', key); };
  }, [open]);
  return ref;
}

function Bar({ menu, setMenu }) {
  const { db, can, role } = useApp(), [q, setQ] = useState(''), [bell, setBell] = useState(false);
  const findRef = useAway(!!q, () => setQ('')), bellRef = useAway(bell, () => setBell(false));
  const t = q.trim().toLowerCase(), list = todos(db, can), n = sum(list.map(x => x[2]));
  const hits = !t ? [] : [
    ...(can('surveys') ? db.surveys.filter(s => !db.surveys.some(x => x.fam === s.fam && x.v > s.v)).map(s => ['แบบสำรวจ', s.title || 'แบบสำรวจไม่มีชื่อ', (s.status === 'draft' ? 'surveyedit-' : 'survey-') + s.id]) : []),
    ...(can('rounds') ? db.rounds.map(r => ['รอบสำรวจ', r.name, 'round-' + r.id]) : can('results') ? db.rounds.filter(r => r.status !== 'draft').map(r => ['ผลสำรวจ', r.name, 'results-' + r.id]) : []),
    ...(can('issues') ? db.issues.map(i => ['ประเด็น', i.title || 'ประเด็นไม่มีชื่อ', 'issue-' + i.id]) : []),
  ].filter(h => h[1].toLowerCase().includes(t)).slice(0, 7);
  return <header className="topbar">
    <button className="ib menu-btn" aria-expanded={menu} aria-label={menu ? 'ปิดเมนู' : 'เปิดเมนู'} onClick={() => setMenu(!menu)}><Icon n="menu" /></button>
    <div className="search" ref={findRef}><Icon n="search" s={18} />
      <input type="search" aria-label="ค้นหาแบบสำรวจ รอบสำรวจ หรือประเด็น" placeholder="ค้นหาแบบสำรวจ รอบ หรือประเด็น" value={q} onChange={e => setQ(e.target.value)} />
      {t && <div className="pop"><p className="small soft" aria-live="polite">{hits.length ? `พบ ${hits.length} รายการ` : 'ไม่พบรายการที่ตรงกัน ลองคำที่สั้นลง'}</p>
        <ul>{hits.map(h => <li key={h[2]}><a href={'#' + h[2]} onClick={() => setQ('')}><span className="small soft">{h[0]}</span>{h[1]}</a></li>)}</ul></div>}
    </div>
    <div className="bar-r">
      <div className="bell" ref={bellRef}>
        <button className="ib" aria-expanded={bell} aria-label={`งานที่รออยู่ ${n} รายการ`} onClick={() => setBell(!bell)}><Icon n="bell" />{n > 0 && <span className="badge num">{n}</span>}</button>
        {bell && <div className="pop right"><p className="lab">งานที่รออยู่</p>
          {list.length ? <ul>{list.map(x => <li key={x[3]}><a href={'#' + x[1]} onClick={() => setBell(false)}><i style={{ '--c': x[4] }} />{x[3]}<b className="num">{x[2]}</b></a></li>)}</ul> : <p className="soft small">ไม่มีงานค้างสำหรับบทบาทนี้</p>}</div>}
      </div>
      <ModeBtn cls="hide-s" />
      {can('config') && <a className="ib hide-s" href="#config" aria-label="ตั้งค่า"><Icon n="config" /></a>}
      <div className="me"><span className="av"><Icon n="user" s={18} /></span><span className="me-t"><b>ผู้ใช้ตัวอย่าง</b><span className="small soft">{ROLES[role]}</span></span></div>
      {can('surveys') && <a className="btn wide" href="#surveynew"><Icon n="plus" s={18} /><span className="wl">สร้างแบบสำรวจ</span></a>}
    </div>
  </header>;
}

const PAGES = { dashboard: Dashboard, surveys: Surveys, surveynew: SurveyNew, survey: SurveyView, surveyedit: SurveyEdit, rounds: Rounds, round: Round, roundnew: RoundNew, import: Import, results: Results, comments: Comments, issues: Issues, issue: Issue, send: Send, reports: Reports, config: Config };

function Root() {
  const read = () => (location.hash.slice(1) || 'dashboard').split('-');
  const [[page, id], setAt] = useState(read), [db, setDb] = useState(SEED), [role, setRole] = useState('all');
  const [theme, setTheme] = useTheme(), [askV, ask] = useState(null), [msg, setMsg] = useState(''), [toast, setToast] = useState(false), [menu, setMenu] = useState(false), main = useRef(), timer = useRef();
  useEffect(() => {
    const f = () => { setAt(read()); setMenu(false); scrollTo(0, 0); if (main.current) main.current.focus({ preventScroll: true }); };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  const up = (fn, what) => setDb(d => {
    const n = structuredClone(d); fn(n);
    if (what) n.log.unshift({ at: now(), who: role === 'all' ? 'ผู้รีวิวต้นแบบ' : ROLES[role], what });
    return n;
  });
  const say = t => {
    setMsg(t); setToast(true); clearTimeout(timer.current);
    timer.current = setTimeout(() => { setToast(false); timer.current = setTimeout(() => setMsg(''), 350); }, 3600);
  };
  const can = m => role === 'all' || (MENU.find(x => x[0] === m) || ['', '', []])[2].includes(role);
  const top = PARENT[page] || page, View = PAGES[page] || Missing, known = !!PAGES[page];
  const ctx = { db, up, ask, say, can, role, theme, setTheme, edit: role === 'all' || role === 'analyst' };
  const firstNew = (db.comments.find(c => !c.cat) || { r: 'r3' }).r;
  // เมนูย่อยใต้เมนูหลัก: [ลิงก์, ชื่อ, หน้าที่นับว่าอยู่ตรงนี้, จำนวนที่รอ]
  const SUBS = {
    surveys: [['surveynew', 'สร้างแบบสำรวจ', 'surveynew']],
    results: [['comments-' + firstNew, 'ความเห็นปลายเปิด', 'comments', db.comments.filter(c => !c.cat).length]],
    issues: [['send', 'ส่งต่อ P1/P2', 'send', db.issues.filter(i => i.status === 'approved').length]],
  };
  const link = m => <a href={'#' + m[0]} aria-current={top === m[0] && !(SUBS[m[0]] || []).some(x => x[2] === page) ? 'page' : undefined}><Icon n={m[0]} />{m[1]}</a>;

  const shell = <div className="shell">
    <aside className={'side' + (menu ? ' open' : '')}>
      <div className="brand"><Logo /><span><b>ข้อมูลสะท้อนกลับ</b><small>หลักสูตร ระบบย่อย P6</small></span></div>
      <nav className="nav" aria-label="เมนูหลัก">
        {MENU.filter(m => can(m[0]) && m[0] !== 'config').map(m => <React.Fragment key={m[0]}>
          {link(m)}
          {(SUBS[m[0]] || []).map(x => <a key={x[0]} className="sub" href={'#' + x[0]} aria-current={page === x[2] ? 'page' : undefined}>{x[1]}{x[3] > 0 && <span className="cnt num">{x[3]}</span>}</a>)}
        </React.Fragment>)}
        {can('config') && <><hr />{link(MENU.find(m => m[0] === 'config'))}</>}
      </nav>
      <div className="promo">
        <div className="ptop"><span className="pi"><Icon n="bolt" s={18} /></span><b>ต้นแบบสำหรับรีวิว</b></div>
        <p className="small soft">ข้อมูลทั้งหมดเป็นตัวอย่าง โหลดหน้าใหม่เพื่อเริ่มต้นใหม่</p>
        <Field id="role" label="ดูในบทบาท"><select id="role" value={role} onChange={e => setRole(e.target.value)}>{Object.entries(ROLES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
      </div>
      <div className="foot"><a className="out" href="#login"><Icon n="logout" s={18} />ออกจากระบบ</a><ModeSwitch /></div>
    </aside>
    {menu && <button className="scrim" aria-label="ปิดเมนู" onClick={() => setMenu(false)} />}
    <div className="main">
      <Bar menu={menu} setMenu={setMenu} />
      <main className="page" tabIndex={-1} ref={main}>
        {known && !can(top)
          ? <div className="panel"><Head title="บทบาทนี้เปิดหน้านี้ไม่ได้" sub={`${ROLES[role]}ไม่มีสิทธิ์ใช้เมนูนี้`} /><a className="btn fill" href="#dashboard">ไปหน้าภาพรวม</a></div>
          : page === 'dashboard' ? <View key={page} /> : <div className="panel" key={page + (id || '')}><View id={id} /></div>}
      </main>
    </div>
  </div>;

  return <App.Provider value={ctx}>
    {page === 'login' ? <Login /> : page === 'answer' ? <div className="resp"><Respond key={id} id={id} /></div> : shell}
    <Confirm ask={askV} close={() => ask(null)} />
    <div className={'toast' + (toast ? ' on' : '')} role="status">{msg}</div>
  </App.Provider>;
}

ReactDOM.createRoot(document.getElementById('app')).render(<Root />);
