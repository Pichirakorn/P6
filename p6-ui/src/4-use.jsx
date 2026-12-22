// ---------- ผลสำรวจ ประเด็น รายงาน ตั้งค่า ----------
function Results({ id }) {
  const { db } = useApp(), live = db.rounds.filter(r => r.status !== 'draft');
  const r = live.find(x => x.id === id) || live[0], s = surveyOf(db, r), cs = db.comments.filter(c => c.r === r.id);
  return <>
    <Head title="ผลสำรวจ" sub={`${s.title} รุ่น ${s.v}, ${r.mode === 'anon' ? 'ตอบแบบนิรนาม' : 'ตอบแบบระบุตัวตน'}`}>
      {r.n >= MIN_GROUP && <a className="btn fill" href={'#comments-' + r.id}>อ่านความเห็น {cs.length} รายการ</a>}
    </Head>
    <div style={{ maxWidth: 420, marginBottom: 22 }}><RoundSelect id="rr" label="รอบสำรวจ" value={r.id} onChange={v => go('results-' + v)} list={live} /></div>
    {r.n < MIN_GROUP ? <Hidden r={r} /> : <>
      <Facts r={r} /><Sheet r={r} s={s} />
      {s.qs.filter(q => q.type === 'choice').map(q => {
        const c = countsOf(r, q), n = sum(c.slice(0, -1));
        return <section key={q.id}><h2>{q.text}</h2><p className="small soft">ตอบข้อนี้ {n} คน ไม่ตอบ {c[c.length - 1]} คน</p>
          {q.opts.map((o, i) => [o, c[i], i]).sort((a, b) => b[1] - a[1]).map(([o, x, i]) =>
            <div className="bar" key={i}><span>{o}</span><div>{x > 0 && <i style={{ width: x / n * 100 + '%' }} />}</div><b className="num">{x} คน</b></div>)}</section>;
      })}
      <section><h2>วิธีคำนวณ</h2><p style={{ maxWidth: '68ch' }}>ค่าเฉลี่ย = ผลรวมของ (คะแนน × จำนวนคนที่เลือก) หารด้วยจำนวนคนที่ตอบข้อนั้น คนที่ไม่ตอบจะไม่ถูกนับเป็นศูนย์</p></section>
    </>}
  </>;
}

function Comments({ id }) {
  const { db, up, edit, say } = useApp(), r = db.rounds.find(x => x.id === id), [sel, setSel] = useState([]), [f, setF] = useState('all');
  if (!r) return <Missing />;
  const all = db.comments.filter(c => c.r === id), list = all.filter(c => f === 'all' || (f === 'none' ? !c.cat : !!c.issue));
  const make = () => {
    const n = uid('i'), cat = (db.comments.find(c => sel.includes(c.id) && c.cat) || { cat: '' }).cat;
    up(d => {
      d.issues.unshift({ id: n, v: 1, title: '', kind: 'issue', cat, rec: '', r: id, qid: '', status: 'draft', by: '', ci: '', cis: '' });
      d.comments.forEach(c => { if (sel.includes(c.id)) c.issue = n; });
    }, `สร้างประเด็นจาก ${sel.length} ความเห็น`);
    go('issue-' + n); say('สร้างประเด็นแล้ว ใส่ชื่อและข้อเสนอแนะต่อได้เลย');
  };
  return <>
    <Head back={['results-' + id, 'ผลสำรวจ']} title="ความเห็นปลายเปิด" sub={r.name} />
    {r.n < MIN_GROUP ? <Hidden r={r} /> : <>
      <Chips value={f} onChange={setF} list={[['all', `ทั้งหมด ${all.length}`], ['none', `ยังไม่จัดหมวด ${all.filter(c => !c.cat).length}`], ['used', `อยู่ในประเด็นแล้ว ${all.filter(c => c.issue).length}`]]} />
      {!list.length && <p className="note">{all.length ? 'ไม่มีความเห็นในตัวกรองนี้' : 'รอบนี้ไม่มีความเห็นปลายเปิด'}</p>}
      {list.map(c => {
        const is = db.issues.find(i => i.id === c.issue);
        return <div className="comment" key={c.id}>
          <input type="checkbox" aria-label={'เลือก: ' + c.text} disabled={!edit || !!is} checked={sel.includes(c.id) || !!is}
            onChange={e => setSel(e.target.checked ? [...sel, c.id] : sel.filter(x => x !== c.id))} />
          <div><p>{c.text}</p>{is && <p className="small soft">อยู่ในประเด็น <a href={'#issue-' + is.id}>{is.title || 'ไม่มีชื่อ'}</a></p>}</div>
          <CatSelect label={'หมวดของ: ' + c.text} value={c.cat} disabled={!edit} onChange={v => up(d => { d.comments.find(x => x.id === c.id).cat = v; })} />
        </div>;
      })}
      {edit && sel.length > 0 && <div className="bulk"><b>เลือก {sel.length} ความเห็น</b>
        <div className="acts"><button className="btn quiet" onClick={() => setSel([])}>ยกเลิกการเลือก</button><button className="btn fill" onClick={make}>สร้างประเด็น</button></div></div>}
    </>}
  </>;
}

const KIND = { issue: 'Issue (ส่ง P1)', need: 'Need (ส่ง P2)' };

function Issues() {
  const { db, edit } = useApp(), [f, setF] = useState('all'), n = db.issues.filter(i => i.status === 'approved').length;
  return <>
    <Head title="ประเด็น" sub="ปัญหาและความต้องการที่คัดจากผลสำรวจ ก่อนส่งให้ระบบหลัก">
      {edit && <a className="btn fill" href="#send">ส่งต่อ P1/P2 ({n})</a>}
    </Head>
    <Chips list={stateChips(S_ISSUE)} value={f} onChange={setF} />
    <Table heads={['ประเด็น', 'ประเภท', 'หมวด', 'สถานะ', 'รหัส CI']} empty="ไม่มีประเด็นในสถานะนี้ สร้างประเด็นได้จากหน้าความเห็นปลายเปิด"
      rows={db.issues.filter(i => f === 'all' || i.status === f).map(i => [i.id,
        <a href={'#issue-' + i.id}>{i.title || 'ประเด็นไม่มีชื่อ'}</a>, KIND[i.kind], i.cat || 'ยังไม่จัดหมวด',
        <Status map={S_ISSUE} k={i.status} />, i.ci || (i.kind === 'need' ? 'ไม่ใช้' : 'ยังไม่มี')])} />
  </>;
}

function Issue({ id }) {
  const { db, up, ask, say, edit } = useApp(), i = db.issues.find(x => x.id === id);
  if (!i) return <Missing />;
  const r = db.rounds.find(x => x.id === i.r), s = surveyOf(db, r), cs = db.comments.filter(c => c.issue === id);
  const q = s.qs.find(x => x.id === i.qid), lock = !edit || i.status !== 'draft';
  const set = k => v => up(d => { d.issues.find(x => x.id === id)[k] = v; });
  const need = [['ใส่ชื่อประเด็น', i.title.trim()], ['เลือกหมวด', i.cat], ['มีหลักฐานอย่างน้อย 1 รายการ', cs.length || q], ['ใส่ข้อเสนอแนะ', i.rec.trim()]];
  const ready = need.every(x => x[1]);
  const approve = () => ask({
    title: 'รับรองประเด็น', body: 'หลังรับรองจะแก้ไม่ได้ และประเด็นจะพร้อมส่งให้ระบบหลัก', ok: 'รับรอง',
    run: () => { up(d => { Object.assign(d.issues.find(x => x.id === id), { status: 'approved', by: 'ผู้วิเคราะห์หลักสูตร' }); }, 'รับรองประเด็น ' + i.title); say('รับรองแล้ว'); },
  });
  const reply = () => {
    const ci = 'CI-2569-0' + (20 + db.issues.filter(x => x.ci).length);
    up(d => { Object.assign(d.issues.find(x => x.id === id), { status: 'ci', ci, cis: 'รับเรื่องแล้ว' }); }, `ได้รับ ${ci} จาก P1`);
    say('ได้รับรหัส CI แล้ว');
  };
  const revise = () => {
    up(d => { const x = d.issues.find(a => a.id === id); Object.assign(x, { v: x.v + 1, status: 'draft', by: '' }); }, `เปิดแก้ประเด็น ${i.title} รุ่น ${i.v + 1}`);
    say('เปิดรุ่นใหม่ให้แก้แล้ว รหัสประเด็นยังเป็นรหัสเดิม');
  };
  return <>
    <Head back={['issues', 'รายการประเด็น']} title={i.title || 'ประเด็นใหม่'} sub={<><Status map={S_ISSUE} k={i.status} /> รุ่น {i.v}{i.by && `, รับรองโดย${i.by}`}</>}>
      {edit && i.status === 'draft' && <button className="btn fill" disabled={!ready} onClick={approve}>รับรองประเด็น</button>}
      {edit && i.status !== 'draft' && <button className="btn" onClick={revise}>แก้เป็นรุ่นใหม่</button>}
      {edit && i.status === 'approved' && <a className="btn fill" href="#send">ส่งต่อ {i.kind === 'issue' ? 'P1' : 'P2'}</a>}
    </Head>
    <div className="split">
      <div className="stackv">
        <Field id="it" label="ชื่อประเด็น"><input id="it" value={i.title} disabled={lock} onChange={e => set('title')(e.target.value)} /></Field>
        <div className="grid2">
          <Field id="ik" label="ประเภท"><select id="ik" value={i.kind} disabled={lock} onChange={e => set('kind')(e.target.value)}>{Object.entries(KIND).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
          <Field id="ic" label="หมวด"><CatSelect id="ic" value={i.cat} disabled={lock} onChange={set('cat')} /></Field></div>
        <Field id="ir" label="ข้อเสนอแนะ"><textarea id="ir" value={i.rec} disabled={lock} onChange={e => set('rec')(e.target.value)} /></Field>
        <section><h2>หลักฐานจาก {r.name}</h2>
          <Field id="iq" label="คะแนนที่เกี่ยวข้อง"><select id="iq" value={i.qid} disabled={lock} onChange={e => set('qid')(e.target.value)}>
            <option value="">ไม่ใช้คะแนน</option>{ratings(s).map(x => <option key={x.id} value={x.id}>{x.text}</option>)}</select></Field>
          {q && <p style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', margin: '12px 0' }}>
            <Five v={mean(countsOf(r, q)) || 0} k={q.opts.length} /><b className="num">{f2(mean(countsOf(r, q)))}</b><span className="soft">ตอบ {sum(countsOf(r, q).slice(0, -1))} คน</span></p>}
          <Table heads={['ความเห็น']} empty="ยังไม่มีความเห็นแนบ เลือกได้จากหน้าความเห็นปลายเปิด" rows={cs.map(c => [c.id, c.text])} /></section>
      </div>
      <aside className="stackv">
        {i.status === 'draft' && <div className="note"><h3>ก่อนรับรองต้องมี</h3>
          <ul className="steps">{need.map(([t, ok]) => <li key={t} className={ok ? 'on' : ''}><i />{t}<span className="sr">{ok ? 'ครบแล้ว' : 'ยังขาด'}</span></li>)}</ul></div>}
        <div className="note"><h3>สถานะจากระบบหลัก</h3>
          {i.ci
            ? <><p><b>{i.ci}</b> {i.cis}</p><p className="small soft">P1 เป็นผู้ดูแลและปิด CI หน้านี้แสดงสถานะเท่านั้น</p></>
            : <p>{i.status === 'sent' ? (i.kind === 'issue' ? 'ส่งแล้ว รอรหัส CI จาก P1' : 'ส่งให้ P2 แล้ว') : 'ยังไม่ได้ส่ง'}</p>}
          {i.status === 'sent' && i.kind === 'issue' && <button className="btn" style={{ marginTop: 10 }} onClick={reply}>จำลองคำตอบจาก P1</button>}</div>
      </aside>
    </div>
  </>;
}

function Send() {
  const { db, up, ask, say, edit } = useApp(), ok = db.issues.filter(i => i.status === 'approved');
  const rs = db.rounds.filter(r => r.status === 'closed' && r.n >= MIN_GROUP && !db.sends.some(h => h.what === 'ผลสรุป: ' + r.name));
  const [sel, setSel] = useState(ok.map(i => i.id));
  const items = [
    ...ok.map(i => ({ id: i.id, to: i.kind === 'issue' ? 'P1' : 'P2', what: `${i.kind === 'issue' ? 'Issue' : 'Need'}: ${i.title} (รุ่น ${i.v})`, inc: 'ชื่อ หมวด ข้อเสนอแนะ คะแนนสรุป' })),
    ...rs.map(r => ({ id: r.id, to: 'P1', what: 'ผลสรุป: ' + r.name, inc: 'n จำนวนไม่ตอบ ค่าเฉลี่ยรายข้อ วิธีคำนวณ' }))];
  const picked = items.filter(x => sel.includes(x.id));
  const run = () => {
    const ids = picked.map(() => uid('h'));
    up(d => picked.forEach((p, n) => {
      const i = d.issues.find(x => x.id === p.id); if (i) i.status = i.ci ? 'ci' : 'sent';
      d.sends.unshift({ id: ids[n], at: now(), what: p.what, to: p.to, ok: true, msg: 'ปลายทางรับแล้ว' });
    }), `ส่ง ${picked.length} รายการไประบบหลัก`);
    setSel([]); say(`ส่งแล้ว ${picked.length} รายการ`);
  };
  const again = h => { up(d => { Object.assign(d.sends.find(x => x.id === h.id), { ok: true, at: now(), msg: 'ปลายทางรับแล้ว (ส่งใหม่)' }); }, 'ส่งใหม่ ' + h.what); say('ส่งใหม่สำเร็จ'); };
  return <>
    <Head back={['issues', 'รายการประเด็น']} title="ส่งต่อ P1/P2" sub="ส่งเฉพาะผลสรุปและประเด็นที่รับรองแล้ว ไม่ส่งคำตอบรายบุคคล" />
    <section><h2>พร้อมส่ง</h2>
      <Table heads={['รายการ', 'ปลายทาง', 'ข้อมูลที่ส่ง']} empty="ไม่มีรายการรอส่ง รับรองประเด็นก่อน แล้วรายการจะขึ้นที่นี่"
        rows={items.map(x => [x.id, <label className="check"><input type="checkbox" disabled={!edit} checked={sel.includes(x.id)}
          onChange={e => setSel(e.target.checked ? [...sel, x.id] : sel.filter(a => a !== x.id))} />{x.what}</label>, x.to, x.inc])} />
      {edit && items.length > 0 && <div className="acts" style={{ marginTop: 18 }}><button className="btn fill" disabled={!picked.length}
        onClick={() => ask({ title: `ส่ง ${picked.length} รายการ`, body: 'ปลายทางจะเห็นข้อมูลตามรายการที่เลือก ต้นแบบนี้จำลองการส่ง ไม่มีข้อมูลออกจากหน้านี้', ok: 'ส่ง', run })}>ส่ง {picked.length} รายการ</button></div>}</section>
    <section><h2>ประวัติการส่ง</h2>
      <Table heads={['รายการ', 'ปลายทาง', 'เวลา', 'ผล', '']} rows={db.sends.map(h => [h.id, h.what, h.to, h.at,
        h.ok ? h.msg : <span className="err">ส่งไม่สำเร็จ: {h.msg}</span>, !h.ok && edit ? <button className="btn" onClick={() => again(h)}>ส่งใหม่</button> : null])} /></section>
  </>;
}

function Reports() {
  const { db, say } = useApp(), live = db.rounds.filter(r => r.status !== 'draft'), [id, setId] = useState('r1');
  const r = live.find(x => x.id === id), s = surveyOf(db, r), no = t => () => say(`ต้นแบบนี้ยังไม่สร้างไฟล์ ${t} จริง`);
  return <>
    <Head title="รายงาน" sub="ตรวจตัวอย่างก่อนดาวน์โหลด">
      {r.n >= MIN_GROUP && <><button className="btn" onClick={no('XLSX')}>ดาวน์โหลด XLSX</button><button className="btn fill" onClick={no('PDF')}>ดาวน์โหลด PDF</button></>}
    </Head>
    <div style={{ maxWidth: 420, marginBottom: 22 }}><RoundSelect id="pr" label="รอบสำรวจ" value={id} onChange={setId} list={live} /></div>
    {r.n < MIN_GROUP ? <Hidden r={r} /> : <article className="a4">
      <span className="demo">DEMO</span>
      <h2 style={{ margin: '14px 0 2px', fontSize: 24 }}>รายงานผล{s.title}</h2><p style={{ marginBottom: 20 }}>{r.name}</p>
      <Table kv heads={['รายการ', 'รายละเอียด']} rows={[
        ['a', 'ช่วงเวลา', `${day(r.open)} ถึง ${day(r.close)}`],
        ['b', 'แหล่งข้อมูล', `P6 แบบสำรวจรุ่น ${s.v}`],
        ['c', 'ข้อมูล ณ', now()],
        ['d', 'ผู้ตอบ', `${r.n} คน จากผู้ได้รับเชิญ ${r.invited == null ? 'ไม่ทราบจำนวน' : r.invited + ' คน'}`]]} />
      <h3 style={{ margin: '26px 0 6px' }}>คะแนนรายข้อ</h3>
      <Table heads={['คำถาม', 'ตอบ', 'ไม่ตอบ', 'เฉลี่ย']} rows={ratings(s).map(q => { const c = countsOf(r, q); return [q.id, q.text, sum(c.slice(0, -1)), c[c.length - 1], <b className="num">{f2(mean(c))}</b>]; })} />
      <h3 style={{ margin: '26px 0 6px' }}>ประเด็นที่รับรองแล้ว</h3>
      <Table heads={['ประเด็น', 'ข้อเสนอแนะ']} empty="ยังไม่มีประเด็นที่รับรองจากรอบนี้" rows={db.issues.filter(i => i.r === id && i.status !== 'draft').map(i => [i.id, i.title, i.rec])} />
    </article>}
  </>;
}

function Config() {
  const { db, up, say } = useApp(), [t, setT] = useState('ref');
  return <>
    <Head title="ตั้งค่า" />
    <Chips value={t} onChange={setT} list={[['ref', 'ข้อมูลอ้างอิง'], ['user', 'ผู้ใช้และสิทธิ์'], ['log', 'ประวัติการทำงาน']]} />
    {t === 'ref' && <><p style={{ marginBottom: 14, maxWidth: '68ch' }}>ข้อมูลชุดนี้รับมาจากระบบอื่นผ่าน IF01 แก้ที่ P6 ไม่ได้ รายการด้านล่างเป็นตัวอย่าง</p>
      <Table heads={['รายการ', 'ชนิด', 'ที่มา']} rows={[
        ...GROUPS.map(g => [g, g, 'กลุ่มผู้มีส่วนได้ส่วนเสีย', 'IF01 รุ่นตัวอย่าง 1']),
        ...CATS.flatMap(([g, xs]) => xs.map(x => [x, x, g, 'IF01 รุ่นตัวอย่าง 1']))]} /></>}
    {t === 'user' && <Table heads={['ผู้ใช้', 'บทบาท', 'เข้าใช้งาน']} rows={db.users.map((u, i) => [u[0], u[0],
      <select aria-label={'บทบาทของ' + u[0]} value={u[1]} onChange={e => { const v = e.target.value; up(d => { d.users[i][1] = v; }, `เปลี่ยนบทบาท ${u[0]}`); say('เปลี่ยนบทบาทแล้ว'); }}>
        {Object.entries(ROLES).slice(1).map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select>,
      <label className="check"><input type="checkbox" checked={u[2]} onChange={e => { const v = e.target.checked; up(d => { d.users[i][2] = v; }, `${v ? 'เปิด' : 'ปิด'}การใช้งาน ${u[0]}`); }} />{u[2] ? 'เปิดอยู่' : 'ปิดอยู่'}</label>])} />}
    {t === 'log' && <Table heads={['สิ่งที่ทำ', 'ผู้ทำ', 'เวลา']} rows={db.log.map((l, i) => [i, l.what, l.who, l.at])} />}
  </>;
}

const Missing = () => <>
  <Head title="ไม่พบหน้านี้" sub="รายการอาจถูกลบ หรือหน้าเพิ่งโหลดใหม่จนข้อมูลที่ลองสร้างหายไป" />
  <a className="btn fill" href="#dashboard">ไปหน้าภาพรวม</a></>;
