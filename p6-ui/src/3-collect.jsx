// ---------- ภาพรวม แบบสำรวจ รอบสำรวจ นำเข้าข้อมูล ----------
function Delta({ d, unit }) {
  if (d == null) return <p className="delta small soft">ไม่มีรอบให้เทียบ</p>;
  if (Math.abs(d) < .005) return <p className="delta small soft">เท่ากับรอบที่เทียบ</p>;
  return <p className={'delta small ' + (d > 0 ? 'up' : 'down')}><Icon n={d > 0 ? 'up' : 'down'} s={15} />{d > 0 ? 'เพิ่ม' : 'ลด'} {Math.abs(d)}{unit} จากรอบที่เทียบ</p>;
}

// คะแนนเฉลี่ยรายข้อเป็นแท่งลายเฉียง แท่งเทาด้านหลังคือรอบที่เทียบ
function MeanBars({ rows, low, prev }) {
  const h = v => v == null ? 0 : v / 5 * 100 + '%';
  return <div className="chart">
    <div className="yax" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map(v => <span key={v} style={{ '--v': v }}>{v}</span>)}</div>
    <ul className="plot" style={{ '--n': rows.length }}>{rows.map((x, i) => <li key={x.q.id} tabIndex={0} className={x === low ? 'is-low' : ''}>
      <span className="sr">ข้อ {i + 1} {x.q.text} เฉลี่ย {f2(x.m)}{prev ? `, รอบที่เทียบ ${f2(x.pm)}` : ''}</span>
      <span className="cols" aria-hidden="true">
        {prev && <i className="ghost" style={{ height: h(x.pm) }} />}
        <i className="val" style={{ height: h(x.m) }}><b className="num">{x.m == null ? '' : f2(x.m)}</b></i>
      </span>
      <span className="tip" aria-hidden="true"><b>{x.q.text}</b><span>รอบนี้ <b className="num">{f2(x.m)}</b></span>{prev && <span>รอบที่เทียบ <b className="num">{f2(x.pm)}</b></span>}<span>ตอบข้อนี้ {x.n} คน</span></span>
    </li>)}</ul>
    <ol className="xax" aria-hidden="true" style={{ '--n': rows.length }}>{rows.map((x, i) => <li key={x.q.id}><b>ข้อ {i + 1}</b><span>{x.q.text}</span></li>)}</ol>
  </div>;
}

// มาตรครึ่งวงกลม แบ่ง 14 ช่อง ช่องที่ถึงแล้วไล่สีจากเหลืองไปเขียว
function Gauge({ v }) {
  const N = 14, cx = 110, cy = 106, R = 100, r0 = 74, gap = .011, on = v == null ? 0 : Math.round(Math.min(1, v) * N);
  const P = (t, rr) => { const a = Math.PI * (1 - t); return (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy - rr * Math.sin(a)).toFixed(2); };
  const seg = i => { const t0 = i / N + gap, t1 = (i + 1) / N - gap; return `M${P(t0, R)}A${R} ${R} 0 0 1 ${P(t1, R)}L${P(t1, r0)}A${r0} ${r0} 0 0 0 ${P(t0, r0)}Z`; };
  return <svg className="gauge" viewBox="0 0 220 110" aria-hidden="true">
    <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="7" fill="rgb(255 255 255 / .38)" /></pattern></defs>
    {Array.from({ length: N }, (_, i) => <g key={i} style={{ '--i': i }}><path d={seg(i)} fill={i < on ? SCORE[2 + Math.min(2, Math.floor(i / N * 3))] : 'var(--tint2)'} />{i < on && <path d={seg(i)} fill="url(#hatch)" />}</g>)}
  </svg>;
}

const CGROUPS = [['PLO', 'var(--s5)'], ['CLO', 'var(--s4)'], ['บริการสนับสนุน', 'var(--s3)'], ['ยังไม่จัดหมวด', 'var(--s2)']];
const groupOf = cat => !cat ? 'ยังไม่จัดหมวด' : (CATS.find(([g, xs]) => xs.includes(cat)) || ['ยังไม่จัดหมวด'])[0].split(' ')[0];

function Dashboard() {
  const { db, can, say } = useApp();
  const live = db.rounds.filter(r => r.status !== 'draft');
  const [rid, setRid] = useState('r3'), [pid, setPid] = useState('r1');
  const r = live.find(x => x.id === rid) || live[0], s = surveyOf(db, r);
  const others = live.filter(x => x.id !== r.id && x.n >= MIN_GROUP && surveyOf(db, x).fam === s.fam);
  const prev = others.find(x => x.id === pid), ps = prev && surveyOf(db, prev), shown = r.n >= MIN_GROUP;
  const rows = ratings(s).map(q => {
    const pq = prev && ps.qs.find(x => x.id === q.id);
    return { q, k: q.opts.length, m: mean(countsOf(r, q)), n: sum(countsOf(r, q).slice(0, -1)), pm: pq && pq.opts.length === q.opts.length ? mean(countsOf(prev, pq)) : null };
  });
  const low = shown ? rows.filter(x => x.m != null).sort((a, b) => a.m - b.m)[0] : null;
  const avg = shown ? roundMean(r, s) : null, rate = pct(r.n, r.invited), prate = prev ? pct(prev.n, prev.invited) : null;
  const open = db.rounds.find(x => x.status === 'open'), rc = db.comments.filter(c => c.r === r.id), todo = todos(db, can);
  const goal = r.invited || 10, w = v => Math.min(100, v / goal * 100) + '%';
  const cg = CGROUPS.map(([t, c]) => [t, c, db.comments.filter(x => groupOf(x.cat) === t).length]);

  return <>
    <Head title={low ? `“${low.q.text}” ได้คะแนนต่ำสุด เฉลี่ย ${f2(low.m)} จาก ${low.k}` : r.name}
      sub={`${r.name} ${r.status === 'open' ? 'ยังเปิดรับคำตอบถึง ' + day(r.close) : 'ปิดรับคำตอบแล้ว'}`} />
    <div className="bento">
      <section className="card ga" aria-label="คะแนนเฉลี่ยรายข้อ">
        <div className="chead">
          <div><p className="big"><span className="num">{avg == null ? '–' : f2(avg)}</span> <small>จาก 5</small></p><p className="small soft">คะแนนเฉลี่ยทุกข้อของรอบนี้</p></div>
          <div className="pills">
            <select className="pill" aria-label="รอบที่ดู" value={r.id} onChange={e => setRid(e.target.value)}>{live.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            <select className="pill" aria-label="เทียบกับ" value={prev ? prev.id : ''} onChange={e => setPid(e.target.value)}><option value="">ไม่เทียบ</option>{others.map(x => <option key={x.id} value={x.id}>เทียบ {x.name}</option>)}</select>
          </div>
        </div>
        {shown ? <>
          <ul className="key"><li><i style={{ '--c': 'var(--s5)' }} />รอบนี้</li><li><i style={{ '--c': 'var(--s1)' }} />ข้อที่ต่ำสุด</li>{prev && <li><i className="g" />{prev.name}</li>}</ul>
          <MeanBars rows={rows} low={low} prev={!!prev} />
        </> : <Hidden r={r} />}
      </section>

      <section className="card gb" aria-label="ตัวเลขสำคัญของรอบนี้">
        <ul className="kpis">
          <li><p className="small soft">ผู้ตอบ</p><p className="kpi"><span className="num">{r.n}</span> คน</p><Delta d={prev ? r.n - prev.n : null} unit=" คน" /></li>
          <li><p className="small soft">อัตราการตอบ</p><p className="kpi">{rate == null ? 'ไม่ทราบ' : <><span className="num">{rate}</span>%</>}</p><Delta d={rate != null && prate != null ? rate - prate : null} unit=" จุด" /></li>
          <li><p className="small soft">ความเห็นปลายเปิด</p><p className="kpi"><span className="num">{rc.length}</span> รายการ</p><p className="delta small soft">ยังไม่จัดหมวด {rc.filter(c => !c.cat).length} รายการ</p></li>
        </ul>
      </section>

      <section className="card gc" aria-label="รอบที่เปิดอยู่">
        <div className="chead"><div><h2>รอบที่เปิดอยู่</h2><p className="small soft">ส่งลิงก์ให้ผู้ตอบ</p></div>{can('rounds') && <a className="btn sm" href="#roundnew"><Icon n="plus" s={16} />สร้างรอบ</a>}</div>
        {open ? <div className="live">
          <span className="small">{open.group}</span>
          <b>{open.name}</b>
          <span className="live-n"><span className="num">{open.n}</span> <small>{open.invited ? `จาก ${open.invited} คน` : 'คำตอบ'}</small></span>
          <span className="small">ปิดรับ {day(open.close)}</span>
        </div> : <p className="note">ยังไม่มีรอบที่เปิดรับคำตอบ</p>}
        {open && <ul className="quick">
          <li><button onClick={() => copyText('https://p6.example/s/' + open.id, say)}><span><Icon n="link" /></span>คัดลอกลิงก์</button></li>
          <li><a href={'#answer-' + open.id}><span><Icon n="eye" /></span>หน้าผู้ตอบ</a></li>
          {can('results') && <li><a href={'#results-' + open.id}><span><Icon n="results" /></span>ดูผล</a></li>}
          {can('rounds') && <li><a href={'#round-' + open.id}><span><Icon n="rounds" /></span>จัดการรอบ</a></li>}
        </ul>}
        <h3 className="mini">กลุ่มผู้ตอบ รอบล่าสุด</h3>
        <ul className="people">{GROUPS.map((g, i) => {
          const x = live.filter(a => a.group === g).sort((a, b) => b.open.localeCompare(a.open))[0];
          return <li key={g}><span className="av" style={{ '--c': SCORE[[4, 2, 1, 3][i]] }}>{g[0]}</span><span>{g}</span><span className="small soft">{x ? x.n + ' คน' : 'ยังไม่มี'}</span></li>;
        })}</ul>
      </section>

      <section className="card gd" aria-label="เป้าจำนวนผู้ตอบ">
        <div className="chead"><div><h2>เป้าจำนวนผู้ตอบ</h2><p className="small soft">{r.invited ? 'เทียบกับจำนวนผู้ได้รับเชิญ' : 'ไม่ทราบผู้ได้รับเชิญ ใช้เกณฑ์นำร่อง 10 คน'}</p></div></div>
        <div className="meter" role="img" aria-label={`ผู้ตอบ ${r.n} คน จากเป้า ${goal} คน`}><i style={{ width: w(r.n) }} /><b style={{ left: w(MIN_GROUP) }} /></div>
        <div className="mlab"><span><b className="num">{r.n}</b> คน</span><span className="soft">เป้า {goal} คน</span></div>
        <p className="small soft">ขีดตั้งคือ {MIN_GROUP} คน จำนวนขั้นต่ำที่ระบบแสดงผลของกลุ่มได้</p>
      </section>

      <section className="card ge" aria-label="งานที่รออยู่">
        <div>
          <h2>งานที่รออยู่</h2>
          {todo.length
            ? <ul className="todo">{todo.map(t => <li key={t[3]}><a href={'#' + t[1]}><i style={{ '--c': t[4] }} /><span>{t[3]}</span><b className="num">{t[2]}</b></a></li>)}</ul>
            : <p className="soft">ไม่มีงานค้างสำหรับบทบาทนี้</p>}
        </div>
        <div className="blocks" aria-hidden="true">{todo.map(t => <span key={t[3]}>{Array.from({ length: Math.min(t[2], 5) }, (_, i) => <i key={i} style={{ '--c': t[4] }} />)}</span>)}</div>
      </section>

      <section className="card gf" aria-label="ความเห็นแยกตามหมวด">
        <div className="chead"><div><h2>ความเห็นแยกตามหมวด</h2><p className="small soft">ทุกรอบสำรวจ</p></div></div>
        <p className="big"><span className="num">{db.comments.length}</span> <small>ความเห็น</small></p>
        <div className="segs" role="img" aria-label={cg.map(x => `${x[0]} ${x[2]} รายการ`).join(', ')}>{cg.filter(x => x[2]).map(x => <i key={x[0]} style={{ flexGrow: x[2], '--c': x[1] }} />)}</div>
        <ul className="legend2">{cg.map(x => <li key={x[0]}><i style={{ '--c': x[1] }} /><span>{x[0]}</span><b className="num">{x[2]}</b><span className="num soft">{pct(x[2], db.comments.length)}%</span></li>)}</ul>
      </section>

      <section className="card gg" aria-label="อัตราการตอบ">
        <div className="chead"><div><h2>อัตราการตอบ</h2><p className="small soft">{r.name}</p></div></div>
        <div className="gwrap"><Gauge v={rate == null ? null : rate / 100} />
          <p className="gval"><span className="num">{rate == null ? '–' : rate + '%'}</span><small className="soft">{r.invited ? `${r.n} จาก ${r.invited} คน` : 'ไม่ทราบผู้ได้รับเชิญ'}</small></p></div>
        <p className="small soft">{r.n >= 10 ? 'ผ่านเกณฑ์นำร่อง อย่างน้อย 10 คำตอบต่อรอบ' : `ขาดอีก ${10 - r.n} คำตอบ ตามเกณฑ์นำร่อง 10 คำตอบต่อรอบ`}</p>
      </section>

      <section className="card gt" aria-label="ติดตามประเด็น">
        <div className="chead"><div><h2>ติดตามประเด็น</h2><p className="small soft">จากร่างจนได้รหัส CI</p></div>{can('issues') && <a className="btn sm" href="#issues">ดูทั้งหมด</a>}</div>
        <ul className="track">{db.issues.slice(0, 4).map(i => <li key={i.id}>
          <span className="tile">{i.kind === 'issue' ? 'P1' : 'P2'}</span>
          <div><p className="tt">{can('issues') ? <a href={'#issue-' + i.id}>{i.title || 'ประเด็นไม่มีชื่อ'}</a> : i.title || 'ประเด็นไม่มีชื่อ'}</p>
            <div className="meter sm"><i style={{ width: Math.max(5, S_ISSUE[i.status][1]) + '%' }} /></div>
            <p className="small soft">{S_ISSUE[i.status][0]}{i.ci && ', ' + i.ci}</p></div>
        </li>)}</ul>
      </section>

      <section className="card gh" aria-label="ส่งไประบบหลัก">
        <div className="chead"><div><h2>ส่งไประบบหลัก</h2><p className="small soft">ล่าสุดอยู่บน</p></div>{can('issues') && <a className="btn sm" href="#send">ส่งต่อ</a>}</div>
        <ul className="hist">{db.sends.slice(0, 4).map(x => <li key={x.id}><span className="tile dark">{x.to}</span>
          <div><p className="tt">{x.what}</p><p className="small soft">{x.at}</p></div>
          <p className={'small st2 ' + (x.ok ? 'ok' : 'bad')}>{x.ok ? 'สำเร็จ' : 'ไม่สำเร็จ'}</p></li>)}</ul>
        <h3 className="mini">กิจกรรมล่าสุด</h3>
        <ul className="hist">{db.log.slice(0, 4).map((l, i) => <li key={i}><span className="tile"><Icon n="user" s={16} /></span>
          <div><p className="tt">{l.what}</p><p className="small soft">{l.who}, {l.at}</p></div></li>)}</ul>
      </section>
    </div>
  </>;
}

// ทั้งเมนูซ้ายและปุ่มในหน้ารายการมาที่ #surveynew แล้วหน้านี้สร้างร่างให้
// ใช้ location.replace เพื่อให้ปุ่มย้อนกลับจากหน้าแก้ไขกลับไปที่รายการ ไม่วนมาสร้างร่างซ้ำ
function SurveyNew() {
  const { up } = useApp();
  useEffect(() => {
    const id = uid('s');
    up(d => d.surveys.unshift({ id, fam: id, v: 1, title: '', desc: '', status: 'draft', qs: [rate(id + 'q', '')] }));
    location.replace('#surveyedit-' + id);
  }, []);
  return null;
}

function Surveys() {
  const { db } = useApp(), [find, setFind] = useState('');
  const latest = db.surveys
    .filter(s => !db.surveys.some(x => x.fam === s.fam && x.v > s.v))
    .filter(s => s.title.includes(find.trim()));
  return <>
    <Head title="แบบสำรวจ" sub="สร้างคำถาม ยืนยันรุ่น แล้วนำไปเปิดรอบสำรวจ">
      <a className="btn fill" href="#surveynew"><span aria-hidden="true" className="plus">+</span>สร้างแบบสำรวจ</a>
    </Head>
    <div style={{ maxWidth: 380, marginBottom: 16 }}>
      <Field id="sf" label="ค้นหาชื่อแบบสำรวจ"><input id="sf" type="search" value={find} onChange={e => setFind(e.target.value)} /></Field>
    </div>
    <Table heads={['ชื่อ', 'รุ่น', 'คำถาม', 'สถานะ', 'ใช้ในรอบ']} empty="ไม่พบแบบสำรวจที่ค้นหา ลองใช้คำที่สั้นลง"
      rows={latest.map(s => {
        const st = surveyState(db, s);
        return [s.id,
          <a href={`#${st === 'draft' ? 'surveyedit' : 'survey'}-${s.id}`}>{s.title || 'แบบสำรวจไม่มีชื่อ'}</a>,
          s.v, s.qs.length + ' ข้อ', <Status map={S_SURVEY} k={st} />, db.rounds.filter(r => r.sid === s.id).length + ' รอบ'];
      })} />
  </>;
}

const SCALES = { 3: ['น้อย', 'ปานกลาง', 'มาก'], 4: ['น้อยที่สุด', 'น้อย', 'มาก', 'มากที่สุด'], 5: SCALE5 };

function SurveyEdit({ id }) {
  const { db, up, ask, say } = useApp(), [show, setShow] = useState(false), [tried, setTried] = useState(false);
  const s = db.surveys.find(x => x.id === id);
  if (!s) return <Missing />;
  if (s.status !== 'draft') return <SurveyView id={id} />;
  const edit = fn => up(d => fn(d.surveys.find(x => x.id === id))), bad = problems(s);
  const add = type => {
    const qid = uid('q');
    edit(x => x.qs.push({ id: qid, type, text: '', req: type !== 'text', opts: type === 'rating' ? [...SCALE5] : type === 'choice' ? ['', ''] : [] }));
  };
  const move = (i, j) => edit(x => { const [q] = x.qs.splice(i, 1); x.qs.splice(j, 0, q); });
  const copy = (q, i) => { const qid = uid('q'); edit(x => x.qs.splice(i + 1, 0, { ...q, opts: [...q.opts], id: qid })); };
  const confirm = () => {
    setTried(true);
    if (bad.length) return say('ยังยืนยันรุ่นไม่ได้ ดูรายการที่ต้องแก้ด้านบน');
    ask({
      title: `ยืนยันรุ่น ${s.v}`, body: 'หลังยืนยันจะแก้คำถามในรุ่นนี้ไม่ได้ ถ้าต้องแก้ภายหลังให้สร้างรุ่นใหม่', ok: 'ยืนยันรุ่น',
      run: () => { up(d => { d.surveys.find(x => x.id === id).status = 'ok'; }, `ยืนยันแบบสำรวจ ${s.title} รุ่น ${s.v}`); go('survey-' + id); say('ยืนยันรุ่นแล้ว'); },
    });
  };
  return <>
    <Head back={['surveys', 'รายการแบบสำรวจ']} title={s.title || 'แบบสำรวจใหม่'} sub={`รุ่น ${s.v} เป็นร่าง บันทึกให้อัตโนมัติระหว่างแก้`}>
      <button className="btn narrow" onClick={() => setShow(!show)}>{show ? 'ซ่อนตัวอย่าง' : 'ดูตัวอย่าง'}</button>
      <button className="btn fill" onClick={confirm}>ยืนยันรุ่น</button>
    </Head>
    {tried && bad.length > 0 && <div className="note warn" role="alert" style={{ marginBottom: 20 }}>
      <h3>แก้ {bad.length} จุดก่อนยืนยัน</h3><ul>{bad.map(b => <li key={b}>{b}</li>)}</ul></div>}
    <div className="builder">
      <div>
        <div className="stackv" style={{ marginBottom: 24 }}>
          <Field id="st" label="ชื่อแบบสำรวจ"><input id="st" value={s.title} onChange={e => edit(x => { x.title = e.target.value; })} /></Field>
          <Field id="sd" label="คำอธิบาย (ไม่บังคับ)"><input id="sd" value={s.desc} onChange={e => edit(x => { x.desc = e.target.value; })} /></Field>
        </div>
        {s.qs.map((q, i) => {
          const eq = fn => edit(x => fn(x.qs[i]));
          const word = q.type === 'rating' ? 'ระดับ' : 'ตัวเลือก';
          return <div className="q" key={q.id}>
            <div className="qhead"><b>ข้อ {i + 1} {TYPES[q.type]}</b>
              <button className="tool" disabled={!i} onClick={() => move(i, i - 1)}>เลื่อนขึ้น</button>
              <button className="tool" disabled={i === s.qs.length - 1} onClick={() => move(i, i + 1)}>เลื่อนลง</button>
              <button className="tool" onClick={() => copy(q, i)}>ทำสำเนา</button>
              <button className="tool" onClick={() => edit(x => x.qs.splice(i, 1))}>ลบ</button></div>
            <div className="qbody">
              <Field id={'t' + q.id} label="คำถาม" err={tried && !q.text.trim() && 'ใส่ข้อความคำถาม'}>
                <input id={'t' + q.id} value={q.text} onChange={e => eq(x => { x.text = e.target.value; })} /></Field>
              {q.type === 'rating' && <div className="field" style={{ maxWidth: 220 }}><label htmlFor={'k' + q.id}>จำนวนระดับ</label>
                <select id={'k' + q.id} value={q.opts.length} onChange={e => eq(x => { x.opts = [...SCALES[e.target.value]]; })}>
                  {[3, 4, 5].map(k => <option key={k} value={k}>{k} ระดับ</option>)}</select></div>}
              {q.type !== 'text' && <div>
                <p className="lab">{q.type === 'rating' ? 'คำอธิบายแต่ละระดับ' : 'ตัวเลือก'}</p>
                {q.opts.map((o, j) => <div className="opt" key={j}><span className="num">{j + 1}</span>
                  <input aria-label={`${word} ${j + 1} ของข้อ ${i + 1}`} value={o} onChange={e => eq(x => { x.opts[j] = e.target.value; })} />
                  {q.type === 'choice' ? <button className="tool" disabled={q.opts.length < 3} onClick={() => eq(x => x.opts.splice(j, 1))}>ลบ</button> : <span />}</div>)}
                {q.type === 'choice' && <button className="tool" onClick={() => eq(x => x.opts.push(''))}>เพิ่มตัวเลือก</button>}
              </div>}
              <label className="check"><input type="checkbox" checked={q.req} onChange={e => eq(x => { x.req = e.target.checked; })} />ต้องตอบข้อนี้</label>
            </div>
          </div>;
        })}
        <p className="lab">เพิ่มคำถาม</p>
        <div className="acts">{Object.entries(TYPES).map(([k, t]) => <button key={k} className="btn" onClick={() => add(k)}>{t}</button>)}</div>
      </div>
      <aside className={'phone' + (show ? ' show' : '')}><p>ตัวอย่างบนมือถือ</p>
        <div><h2>{s.title || 'แบบสำรวจไม่มีชื่อ'}</h2>{s.desc && <p className="soft">{s.desc}</p>}<Preview s={s} /></div></aside>
    </div>
  </>;
}

function Preview({ s }) {
  const [v, setV] = useState({});
  return s.qs.map((q, i) => <Answer key={q.id} pre="pv" q={q} no={i + 1} value={v[q.id]} onChange={x => setV({ ...v, [q.id]: x })} />);
}

function SurveyView({ id }) {
  const { db, up, say } = useApp(), s = db.surveys.find(x => x.id === id);
  if (!s) return <Missing />;
  const vs = db.surveys.filter(x => x.fam === s.fam).sort((a, b) => b.v - a.v), draft = vs.find(x => x.status === 'draft');
  const next = () => {
    if (draft) return go('surveyedit-' + draft.id);
    const n = uid('s');
    up(d => d.surveys.unshift({ ...structuredClone(s), id: n, v: vs[0].v + 1, status: 'draft' }), `สร้าง ${s.title} รุ่น ${vs[0].v + 1}`);
    go('surveyedit-' + n); say('สร้างรุ่นใหม่แล้ว แก้คำถามได้เลย');
  };
  return <>
    <Head back={['surveys', 'รายการแบบสำรวจ']} title={s.title} sub={s.desc}>
      <button className="btn" onClick={next}>{draft ? `แก้ร่างรุ่น ${draft.v}` : 'สร้างรุ่นใหม่'}</button>
      {s.status === 'ok' && <a className="btn fill" href={'#roundnew-' + s.id}>สร้างรอบสำรวจ</a>}
    </Head>
    <div className="split">
      <section><h2>คำถามในรุ่น {s.v}</h2>
        <Table heads={['คำถาม', 'ชนิด', 'ต้องตอบ']} rows={s.qs.map((q, i) => [q.id, `${i + 1}. ${q.text}`, TYPES[q.type] + (q.type === 'rating' ? ` ${q.opts.length} ระดับ` : ''), q.req ? 'ใช่' : 'ไม่'])} /></section>
      <section style={{ marginTop: 0 }}><h2>รุ่นทั้งหมด</h2>
        <Table heads={['รุ่น', 'สถานะ', 'ใช้ในรอบ']} rows={vs.map(x => [x.id,
          x.id === id ? <b>รุ่น {x.v} (กำลังดู)</b> : <a href={`#${x.status === 'draft' ? 'surveyedit' : 'survey'}-${x.id}`}>รุ่น {x.v}</a>,
          <Status map={S_SURVEY} k={surveyState(db, x)} />, db.rounds.filter(r => r.sid === x.id).length + ' รอบ'])} /></section>
    </div>
  </>;
}

const Chips = ({ list, value, onChange }) => <div className="filters">{list.map(([k, t]) => <button key={k} className="chip" aria-pressed={value === k} onClick={() => onChange(k)}>{t}</button>)}</div>;
const stateChips = map => [['all', 'ทั้งหมด'], ...Object.entries(map).map(([k, v]) => [k, v[0]])];

function Rounds() {
  const { db } = useApp(), [f, setF] = useState('all');
  return <>
    <Head title="รอบสำรวจ" sub="หนึ่งรอบใช้แบบสำรวจหนึ่งรุ่นกับผู้ตอบหนึ่งกลุ่ม"><a className="btn fill" href="#roundnew">สร้างรอบสำรวจ</a></Head>
    <Chips list={stateChips(S_ROUND)} value={f} onChange={setF} />
    <Table heads={['ชื่อรอบ', 'กลุ่มผู้ตอบ', 'ช่วงเวลา', 'คำตอบ', 'สถานะ']} empty="ยังไม่มีรอบในสถานะนี้"
      rows={db.rounds.filter(r => f === 'all' || r.status === f).map(r => [r.id,
        <a href={'#round-' + r.id}>{r.name}</a>, r.group, `${day(r.open)} ถึง ${day(r.close)}`,
        r.n + (r.invited ? ` จาก ${r.invited}` : '') + ' คน', <Status map={S_ROUND} k={r.status} />])} />
  </>;
}

function RoundNew({ id }) {
  const { db, up, say } = useApp(), ok = db.surveys.filter(s => s.status === 'ok');
  const [v, setV] = useState({ sid: ok.some(s => s.id === id) ? id : ok[0].id, name: '', group: GROUPS[0], mode: 'anon', open: iso(0), close: iso(14), invited: '', notice: NOTICE });
  const [tried, setTried] = useState(false);
  const set = k => e => setV({ ...v, [k]: e.target.value });
  const err = {
    name: !v.name.trim() && 'ใส่ชื่อรอบ',
    close: (!v.open || !v.close || v.close < v.open) && 'วันปิดต้องไม่ก่อนวันเปิด',
    invited: v.invited !== '' && !(+v.invited >= 1) && 'ใส่ตั้งแต่ 1 คนขึ้นไป หรือเว้นว่าง',
    notice: !v.notice.trim() && 'ใส่คำชี้แจงให้ผู้ตอบอ่านก่อนเริ่ม',
  };
  const save = e => {
    e.preventDefault(); setTried(true);
    if (Object.values(err).some(Boolean)) return say('ยังสร้างรอบไม่ได้ ดูช่องที่มีข้อความเตือน');
    const n = uid('r');
    up(d => d.rounds.unshift({ ...v, name: v.name.trim(), id: n, invited: v.invited === '' ? null : +v.invited, status: 'draft', n: 0, counts: {} }), `สร้างรอบ ${v.name.trim()}`);
    go('round-' + n); say('สร้างรอบแล้ว ตรวจอีกครั้งก่อนเปิดรับคำตอบ');
  };
  return <>
    <Head back={['rounds', 'รายการรอบสำรวจ']} title="สร้างรอบสำรวจ" />
    <form className="stackv" style={{ maxWidth: 780 }} onSubmit={save} noValidate>
      <Field id="rs" label="แบบสำรวจที่ใช้" hint="เลือกได้เฉพาะรุ่นที่ยืนยันแล้ว">
        <select id="rs" value={v.sid} onChange={set('sid')}>{ok.map(s => <option key={s.id} value={s.id}>{s.title} รุ่น {s.v}</option>)}</select></Field>
      <Field id="rn" label="ชื่อรอบ" hint="เช่น นักศึกษา ต้นภาค 2/2569" err={tried && err.name}><input id="rn" value={v.name} onChange={set('name')} /></Field>
      <div className="grid2">
        <Field id="rg" label="กลุ่มผู้ตอบ"><select id="rg" value={v.group} onChange={set('group')}>{GROUPS.map(g => <option key={g}>{g}</option>)}</select></Field>
        <Field id="ri" label="จำนวนผู้ได้รับเชิญ" hint="เว้นว่างถ้าไม่ทราบ ระบบจะไม่คำนวณอัตราการตอบ" err={tried && err.invited}><input id="ri" type="number" min="1" inputMode="numeric" value={v.invited} onChange={set('invited')} /></Field>
        <Field id="ro" label="วันเปิด"><input id="ro" type="date" value={v.open} onChange={set('open')} /></Field>
        <Field id="rc" label="วันปิด" err={tried && err.close}><input id="rc" type="date" value={v.close} onChange={set('close')} /></Field>
      </div>
      <div className="pick" role="radiogroup" aria-label="โหมดการตอบ"><p className="lab">โหมดการตอบ</p>
        {[['anon', 'นิรนาม: ไม่เก็บข้อมูลที่ระบุตัวผู้ตอบ'], ['named', 'ระบุตัวตน: เก็บรหัสผู้ตอบ และแสดงตามสิทธิ์เท่านั้น']].map(([k, t]) =>
          <label key={k}><input type="radio" name="mode" checked={v.mode === k} onChange={() => setV({ ...v, mode: k })} /><span>{t}</span></label>)}</div>
      <Field id="rt" label="คำชี้แจงก่อนตอบ" err={tried && err.notice}><textarea id="rt" value={v.notice} onChange={set('notice')} /></Field>
      <div className="acts"><button className="btn fill">สร้างรอบสำรวจ</button><a className="btn quiet" href="#rounds">ยกเลิก</a></div>
    </form>
  </>;
}

function Round({ id }) {
  const { db, up, ask, say, can } = useApp(), r = db.rounds.find(x => x.id === id);
  if (!r) return <Missing />;
  const s = surveyOf(db, r), link = 'https://p6.example/s/' + r.id;
  const turn = (st, log) => up(d => {
    const x = d.rounds.find(a => a.id === id); x.status = st;
    if (st === 'open' && x.open > iso(0)) x.open = iso(0);
    if (st === 'closed' && x.close > iso(0)) x.close = iso(0);
  }, log + ' ' + r.name);
  const copy = () => {
    const fail = () => say('คัดลอกไม่ได้ เลือกข้อความลิงก์แล้วคัดลอกเอง');
    try { navigator.clipboard.writeText(link).then(() => say('คัดลอกลิงก์แล้ว'), fail); } catch (e) { fail(); }
  };
  const open = () => ask({ title: 'เปิดรอบสำรวจ', body: `ผู้ที่มีลิงก์จะเริ่มตอบได้ทันที และแบบสำรวจรุ่น ${s.v} จะถูกล็อก`, ok: 'เปิดรอบ', run: () => { turn('open', 'เปิดรอบ'); say('เปิดรอบแล้ว ส่งลิงก์ให้ผู้ตอบได้เลย'); } });
  const close = () => ask({ title: 'ปิดรอบสำรวจ', body: `ตอนนี้มี ${r.n} คำตอบ หลังปิดแล้วลิงก์จะไม่รับคำตอบเพิ่ม`, ok: 'ปิดรอบ', run: () => { turn('closed', 'ปิดรอบ'); say('ปิดรอบแล้ว'); } });
  return <>
    <Head back={['rounds', 'รายการรอบสำรวจ']} title={r.name} sub={<Status map={S_ROUND} k={r.status} />}>
      {r.status === 'draft' && <button className="btn fill" onClick={open}>เปิดรอบ</button>}
      {r.status === 'open' && <button className="btn" onClick={close}>ปิดรอบ</button>}
      {r.status !== 'draft' && can('results') && <a className="btn fill" href={'#results-' + r.id}>ดูผล</a>}
    </Head>
    <Facts r={r} />
    <div className="split">
      <section><h2>ส่งให้ผู้ตอบ</h2>
        {r.status === 'draft' && <p className="note">ลิงก์และ QR Code จะใช้ได้หลังเปิดรอบ</p>}
        {r.status === 'closed' && <p className="note">รอบนี้ปิดแล้ว ผู้ที่เปิดลิงก์จะเห็นหน้าแจ้งว่าปิดรับคำตอบ <a href={'#answer-' + r.id}>ดูหน้านั้น</a></p>}
        {r.status === 'open' && <div className="stackv">
          <Field id="lk" label="ลิงก์แบบสำรวจ" hint="ลิงก์ตัวอย่าง ยังเปิดจากเครื่องอื่นไม่ได้"><input id="lk" readOnly value={link} onFocus={e => e.target.select()} /></Field>
          <div className="acts"><button className="btn fill" onClick={copy}>คัดลอกลิงก์</button><a className="btn" href={'#answer-' + r.id}>เปิดหน้าผู้ตอบ</a></div>
          <QR text={link} /></div>}
      </section>
      <section style={{ marginTop: 0 }}><h2>การตั้งค่า</h2>
        <Table kv heads={['รายการ', 'ค่า']} rows={[
          ['a', 'แบบสำรวจ', <a href={'#survey-' + s.id}>{s.title} รุ่น {s.v}</a>],
          ['b', 'กลุ่มผู้ตอบ', r.group],
          ['c', 'โหมดการตอบ', r.mode === 'anon' ? 'นิรนาม' : 'ระบุตัวตน'],
          ['d', 'คำชี้แจง', r.notice]]} /></section>
    </div>
  </>;
}

function Import() {
  const { db, up, ask, say, can } = useApp(), [k, setK] = useState(null);
  const r = db.rounds.find(x => x.id === 'r4'), s = surveyOf(db, r), f = k && FILES[k], qs = s.qs.filter(q => q.type !== 'text');
  const check = row => [
    ...(row[1] !== s.v ? [`รุ่น ${row[1]} ไม่ตรงกับรอบนี้ (รุ่น ${s.v})`] : []),
    ...qs.flatMap((q, i) => {
      const v = row[i + 2];
      if (v === '') return q.req ? [`${q.id} ต้องตอบแต่ไม่มีค่า`] : [];
      return v < 1 || v > q.opts.length ? [`${q.id} มีค่า ${v} อยู่นอกสเกล 1–${q.opts.length}`] : [];
    })];
  const errs = f ? f.rows.map(check) : [], bad = errs.filter(e => e.length).length, dup = f && db.imported.includes(f.name);
  const run = () => {
    up(d => {
      const x = d.rounds.find(a => a.id === 'r4');
      f.rows.forEach(row => {
        x.n++;
        qs.forEach((q, i) => {
          const c = x.counts[q.id] = x.counts[q.id] || blank(q), v = row[i + 2];
          c[v === '' ? c.length - 1 : v - 1]++;
        });
      });
      d.imported.push(f.name);
    }, `นำเข้า ${f.name} จำนวน ${f.rows.length} คำตอบ`);
    say(`นำเข้า ${f.rows.length} คำตอบแล้ว`);
  };
  return <>
    <Head title="นำเข้าข้อมูล" sub="นำคำตอบจากไฟล์ CSV หรือ XLSX เข้ารอบสำรวจที่ปิดแล้ว" />
    <section><h2>เลือกไฟล์</h2>
      <p style={{ marginBottom: 12 }}>นำเข้าสู่รอบ <b>{r.name}</b> ซึ่งมี {r.n} คำตอบ ต้นแบบนี้ใช้ไฟล์ตัวอย่างแทนการอัปโหลด</p>
      <Chips list={Object.entries(FILES).map(([a, x]) => [a, `${x.label}: ${x.name}`])} value={k} onChange={setK} /></section>
    {f && <section>
      <h2>{dup ? 'ไฟล์นี้นำเข้าแล้ว' : bad ? `พบข้อผิดพลาด ${bad} จาก ${f.rows.length} แถว` : `ตรวจผ่านทั้ง ${f.rows.length} แถว`}</h2>
      <p style={{ marginBottom: 12 }}>{dup ? 'ระบบจะไม่เพิ่มคำตอบซ้ำ เลือกไฟล์อื่นเพื่อนำเข้าเพิ่ม' : bad ? 'ยังไม่มีข้อมูลถูกบันทึก แก้ไฟล์ตามรายการแล้วเลือกใหม่' : 'ตรวจตัวอย่างข้อมูล แล้วกดยืนยันเพื่อบันทึก'}</p>
      <Table heads={['รหัสคำตอบ', 'รุ่น', ...qs.map(q => q.id), 'ผลตรวจ']}
        rows={f.rows.map((row, i) => [row[0], ...row.map(x => x === '' ? 'ไม่ตอบ' : x), errs[i].length ? <span className="err">{errs[i].join(', ')}</span> : 'ผ่าน'])} />
      <div className="acts" style={{ marginTop: 18 }}>
        {dup
          ? can('results') && <a className="btn fill" href="#results-r4">ดูผลของรอบนี้</a>
          : <button className="btn fill" disabled={bad > 0} onClick={() => ask({ title: 'ยืนยันการนำเข้า', body: `เพิ่ม ${f.rows.length} คำตอบในรอบ ${r.name}`, ok: 'นำเข้า', run })}>ยืนยันการนำเข้า</button>}
      </div></section>}
  </>;
}
