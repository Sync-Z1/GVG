/* 塵煙似夢 — 瀏覽器端後端。
 * 前端照舊呼叫 /api/...，這裡攔下來直接處理，資料存在 Supabase(有設定 config.js 時)或這個瀏覽器的 localStorage(試用模式)。
 */
(function () {
  'use strict';
  const CFG = window.NSH_CONFIG || {};
  const CLASSES = ['鐵衣', '血河', '九靈', '神相', '龍吟', '潮光', '碎夢', '玄機', '滄瀾', '素問'];
  const STATUSES = ['準時上場', '遲到', '替補上場', '替補待命', '未出席', '未請假未到', '請假', '候補'];
  const PLAYED = new Set(['準時上場', '遲到', '替補上場']);
  const DEFAULT_GUILD = '塵煙似夢';
  const DEFAULT_RULES = {
    points: { play: 1, video: 1, sub_yuezhan: 1, sub_bangzhan: 2, standby: 0 },
    penalties: { leave: 0, absent: 1, late: 0.5, no_show: 2 },
    penalty_deduct_from_score: false, disqualify_penalty: 5, per_session_max: 2, qualify_ratio: 0.8, rounding: 'round', cap_at_max: false,
    pools: [], allow_double_win: true, weight_enabled: false, weight_mult: 2,
  };
  const DEFAULT_POOL_PREFS = { on: { onlyFree: true, lowFirst: false, showClub: false, showExternal: false, showOffScope: false }, hide: [] };
  const METRICS = [['kill', '擊敗'], ['assist', '助攻'], ['dp', '人傷'], ['db', '塔傷'], ['heal', '治療'], ['taken', '承傷'], ['down', '重傷'], ['hq', '化羽/清泉'], ['burn', '焚骨']];
  const LABELS = Object.assign(Object.fromEntries(METRICS), { res: '資源' });
  const ALL_M = ['kill', 'assist', 'dp', 'db', 'heal', 'taken', 'down', 'res', 'hq', 'burn'];
  const FOCUS_DEFAULT = { '*|進攻': ['db'], '*|保鑣': ['dp', 'kill'], '素問|*': ['heal', 'hq'], '鐵衣|*': ['skip'] };
  const BASE_FOCUS = ['kill', 'assist', 'dp', 'db', 'heal'];
  const KEEP_DAYS = 92;
  const MIN_GROUP = 5;

  class HttpError extends Error { constructor(status, detail) { super(detail); this.status = status; } }
  const fail = (s, d) => { throw new HttpError(s, d); };
  const clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const nowIso = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
  const todayStr = () => nowIso().slice(0, 10);
  const r2 = x => Math.round(x * 100) / 100;
  const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return !n ? 0 : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

  // ================================================================ 儲存層
  // 每筆資料一個 key:kv:名稱、member:1、event:2、battle:3。全部讀進記憶體,寫入時只寫那一筆。
  class LocalStore {
    async init() { try { this.d = JSON.parse(localStorage.getItem('nsh.db') || '{}'); } catch (e) { this.d = {}; } }
    save() { try { localStorage.setItem('nsh.db', JSON.stringify(this.d)); } catch (e) { fail(500, '瀏覽器儲存空間不足'); } }
    async put(k, v) { this.d[k] = clone(v); this.save(); }
    async del(k) { delete this.d[k]; this.save(); }
    async fresh(k) { return clone(this.d[k]); }
    async signedIn() { return true; }
  }
  class SupaStore {
    constructor() { this.c = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true } }); this.d = {}; }
    async signedIn() { const { data } = await this.c.auth.getSession(); return !!(data && data.session); }
    async login(pw) {
      const { error } = await this.c.auth.signInWithPassword({ email: CFG.loginEmail, password: pw });
      if (error) fail(401, /invalid/i.test(error.message) ? '密碼錯誤' : '登入失敗：' + error.message);
    }
    async logout() { await this.c.auth.signOut(); }
    async init() {
      this.d = {};
      for (let from = 0; ; from += 1000) {
        const { data, error } = await this.c.from('docs').select('key,data').range(from, from + 999);
        if (error) fail(500, '讀取資料庫失敗：' + error.message);
        data.forEach(r => { this.d[r.key] = r.data; });
        if (data.length < 1000) break;
      }
    }
    async put(k, v) {
      const { error } = await this.c.from('docs').upsert({ key: k, data: v, updated_at: new Date().toISOString() });
      if (error) fail(500, '存檔失敗：' + error.message);
      this.d[k] = clone(v);
    }
    async del(k) {
      const { error } = await this.c.from('docs').delete().eq('key', k);
      if (error) fail(500, '刪除失敗：' + error.message);
      delete this.d[k];
    }
    async fresh(k) {   // 寫入場次前重讀一次,避免蓋掉別人剛存的
      const { data, error } = await this.c.from('docs').select('data').eq('key', k).maybeSingle();
      if (error) fail(500, '讀取失敗：' + error.message);
      if (data) this.d[k] = data.data; else delete this.d[k];
      return clone(data ? data.data : undefined);
    }
  }
  const cloud = !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase);
  const S = cloud ? new SupaStore() : new LocalStore();
  let loaded = false;
  async function ensure() { if (!loaded) { await S.init(); loaded = true; } }

  const kv = (k, def) => (S.d['kv:' + k] === undefined ? clone(def) : clone(S.d['kv:' + k]));
  const setKv = async (k, v) => { await S.put('kv:' + k, v); return clone(v); };
  const list = kind => Object.keys(S.d).filter(k => k.startsWith(kind + ':')).map(k => clone(S.d[k])).sort((a, b) => a.id - b.id);
  const one = (kind, id) => clone(S.d[`${kind}:${+id}`]);
  const must = (kind, id, what) => one(kind, id) || fail(404, `找不到這個${what}`);
  async function save(kind, obj) {
    if (!obj.id) obj.id = Math.max(0, ...list(kind).map(x => x.id)) + 1;
    await S.put(`${kind}:${obj.id}`, obj);
    return clone(obj);
  }
  const remove = (kind, id) => S.del(`${kind}:${+id}`);

  // ================================================================ 共用設定
  const classes = () => kv('classes', CLASSES);
  const groups = () => kv('groups', { enabled: false, guilds: [], clubs: [] });
  function defaultTemplate() {
    const A = ['鐵衣', '龍吟', '滄瀾', '潮光', '素問', '素問'], B = ['鐵衣', '玄機', '玄機', '碎夢', '潮光', '素問'];
    const C = ['血河', '碎夢', '碎夢', '九靈', '潮光', '素問'], D = ['血河', '神相', '神相', '九靈', '潮光', '素問'];
    const T = [['1-1 拆塔', '進攻一團', 'attack', A, { 3: '前砲' }], ['1-2 拆塔', '進攻一團', 'attack', A, { 3: '後砲' }], ['1-3 保鑣', '進攻一團', 'attack', B, {}],
      ['2-1 拆塔', '進攻二團', 'attack', A, { 3: '前砲' }], ['2-2 拆塔', '進攻二團', 'attack', A, { 3: '後砲' }], ['2-3 保鑣', '進攻二團', 'attack', B, {}],
      ['3-1', '防守一團', 'defense', C, { 4: '輔潮' }], ['3-2', '防守一團', 'defense', D, { 4: '輔潮' }], ['3-3', '防守二團', 'defense', C, { 4: '輔潮' }], ['3-4', '防守二團', 'defense', D, { 4: '輔潮' }]];
    const teams = [], positions = {};
    T.forEach(([name, group, kind, cls, notes], ti) => {
      teams.push({ name, group, kind, note: '' });
      cls.forEach((c, si) => { positions[`${ti}-${si}`] = { cls: c, skill: '', ult: '', note: notes[si] || '' }; });
    });
    return { slots_per_team: 6, teams, positions };
  }
  function templates() {
    return kv('templates', null) || { templates: [{ ...defaultTemplate(), id: 't1', name: '標準' }], template_defaults: { 約戰: 't1', 幫戰: 't1' } };
  }

  // ================================================================ 名冊
  const MEMBER_DEFAULT = { position: '幫眾', cls: '鐵衣', power: 0, days: 0, note: '', aliases: [], discord_id: null, active: true, class_history: [], external: false, source: '' };
  function isExternal(m) {
    if (groups().enabled) return (!m.gid && !m.cid) || m.source === '試訓';
    return !!m.source;
  }
  const members = (activeOnly) => list('member').map(m => ({ ...MEMBER_DEFAULT, ...m })).filter(m => !activeOnly || m.active !== false);
  const SIMP = { 铁衣: '鐵衣', 九灵: '九靈', 龙吟: '龍吟', 碎梦: '碎夢', 玄机: '玄機', 沧澜: '滄瀾', 素问: '素問', 鐵: '鐵衣', 血: '血河', 九: '九靈', 奶: '素問', 相: '神相', 龍: '龍吟', 潮: '潮光', 碎: '碎夢', 玄: '玄機', 滄: '滄瀾', 素: '素問' };
  function normCls(c) { c = String(c || '').trim(); if (!c) return null; if (CLASSES.includes(c)) return c; return SIMP[c] || SIMP[c[0]] || null; }
  function applyMember(m, b) {
    for (const k of ['name', 'note', 'position', 'source', 'tier']) if (k in b && b[k] != null) m[k] = String(b[k]).trim();
    for (const k of ['gid', 'cid']) if (k in b) m[k] = b[k] || null;
    if (b.cls) {
      const c = normCls(b.cls); if (!c) fail(400, '看不懂職業');
      if (m.cls && m.cls !== c) (m.class_history = m.class_history || []).push({ from: m.cls, to: c, at: nowIso() });
      m.cls = c;
    }
    if ('cls2' in b) m.cls2 = b.cls2 ? normCls(b.cls2) : null;
    for (const k of ['avoid', 'prefer']) if (k in b) m[k] = (b[k] || []).map(Number).filter(x => x && x !== m.id);
    if ('aliases' in b) m.aliases = (b.aliases || []).map(x => String(x).trim()).filter(Boolean);
    if ('external' in b && !b.external) m.source = '';
    for (const k of ['power', 'days']) if (k in b) m[k] = parseInt(b[k], 10) || 0;
    if ('active' in b) m.active = !!b.active;
    m.external = isExternal(m);
    return m;
  }
  const nameTaken = (n, exceptId) => members().some(x => x.name === n && x.id !== exceptId && x.active !== false);

  function previewRows(lines) {
    const all = members(), byName = {}; all.forEach(m => { if (!byName[m.name]) byName[m.name] = m; });
    const gs = groups(), seen = new Set();
    const rows = lines.map(([name, clsRaw, cls2Raw, note, source, gname, cname], i) => {
      name = String(name || '').trim();
      const cls = normCls(clsRaw), cls2 = cls2Raw ? normCls(cls2Raw) : null, ex = byName[name];
      const gid = (gs.guilds.find(g => g.name === String(gname || '').trim()) || {}).id || null;
      const cid = (gs.clubs.find(g => g.name === String(cname || '').trim()) || {}).id || null;
      const row = { line: i + 1, name, cls_raw: clsRaw || '', cls, cls2, note: note || '', source: source || '', gid, cid,
        existing_id: ex ? ex.id : null, existing_cls: ex ? ex.cls : null, similar_to: null, changes: [], warn: '' };
      if (!name || name.length > 20) Object.assign(row, { status: 'bad_name', action: 'skip' });
      else if (seen.has(name)) Object.assign(row, { status: 'dup', action: 'skip' });
      else if (!cls) Object.assign(row, { status: 'bad_class', action: 'skip' });
      else if (!ex) Object.assign(row, { status: 'new', action: 'add' });
      else if (ex.active === false) Object.assign(row, { status: 'returning', action: 'update' });
      else {
        const ch = [];
        if (ex.cls !== cls) ch.push(`主職 ${ex.cls} → ${cls}`);
        if (cls2 && ex.cls2 !== cls2) ch.push(`二職 → ${cls2}`);
        Object.assign(row, { status: ch.length ? 'update' : 'same', action: ch.length ? 'update' : 'skip', changes: ch });
      }
      seen.add(name);
      return row;
    });
    return { rows, classes: classes() };
  }
  function parseText(text) {
    return String(text || '').split(/\r?\n/).map(l => l.trim().split(/[\t,，、]+|\s+/).filter(Boolean)).filter(p => p.length).map(p => {
      let rest = p.slice(2), cls2 = '';
      if (rest.length && normCls(rest[0])) { cls2 = rest[0]; rest = rest.slice(1); }
      return [p[0], p[1] || '', cls2, rest.join(' '), '', '', ''];
    });
  }
  function tableLines(table) {
    if (!table.length) return [];
    const head = table[0].map(x => String(x == null ? '' : x).trim());
    const idx = (...n) => { const i = head.findIndex(h => n.includes(h)); return i < 0 ? null : i; };
    let iname = idx('名字', '名稱', '角色名', 'name'), icls = idx('主職', '職業', 'cls'), icls2 = idx('二職', '副職', 'cls2');
    const ig = idx('幫別'), ic = idx('俱樂部'), inote = idx('備註', 'note'), isrc = idx('類別', '身分');
    let body = table.slice(1);
    if (iname === null) { iname = 0; icls = 1; icls2 = 2; body = table; }
    const g = (r, i) => (i !== null && i < r.length && r[i] != null ? String(r[i]).trim() : '');
    return body.filter(r => g(r, iname)).map(r => [g(r, iname), g(r, icls), g(r, icls2), g(r, inote), g(r, isrc), g(r, ig), g(r, ic)]);
  }
  function parseCsv(text) {
    const rows = []; let row = [], cur = '', q = false;
    text = String(text || '').replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  // ================================================================ 場次
  const LIST_KEYS = ['id', 'type', 'sub', 'date', 'time', 'label', 'status', 'settled', 'pair_choice', 'scope', 'games', 'month'];
  const evMonth = e => e.month || e.date.slice(0, 7);
  const placedN = e => Object.values(e.slots || {}).filter(v => v != null).length;
  function evRow(e) {
    const r = {}; LIST_KEYS.forEach(k => { r[k] = e[k] === undefined ? null : e[k]; });
    Object.assign(r, { sub: r.sub || '', scope: r.scope || [], games: r.games || 1, month: r.month || '', placed: placedN(e) });
    if (e.thread_link) r.thread_link = e.thread_link;
    return r;
  }
  const allEvents = () => list('event').sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || b.id - a.id);
  function videoDeadline(d) {
    const dt = new Date(d + 'T00:00:00'), wd = (dt.getDay() + 6) % 7;
    dt.setDate(dt.getDate() + 7 - wd);
    const p = n => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T00:00+08:00`;
  }
  function evOut(e) {
    e = clone(e);
    for (const [k, v] of [['slot_info', {}], ['slot_plan', {}], ['slot_alts', {}], ['slot_note', {}], ['group_notes', {}], ['leaves', []], ['attendance', {}], ['uploads', {}], ['alt', []], ['pair_ignore', []], ['scope', []], ['sub', '']]) if (e[k] === undefined || e[k] === null) e[k] = v;
    e.slots = Object.fromEntries(Object.entries(e.slots || {}).filter(([, v]) => v != null));
    e.video_deadline = videoDeadline(e.date);
    e.games = e.games || 1;
    return e;
  }
  function fromTemplate(t, active) {
    const e = { teams: (t.teams || []).map(x => ({ name: x.name || '', group: x.group || '', kind: x.kind || 'attack', note: x.note || '', ...(x.role ? { role: x.role } : {}) })),
      slots_per_team: t.slots_per_team || 6, slots: {}, slot_info: {}, slot_plan: {}, slot_alts: {}, slot_note: {}, template_name: t.name || '' };
    for (const [k, p] of Object.entries(t.positions || {})) {
      if (p.cls) e.slot_plan[k] = p.cls;
      if (p.alts && p.alts.length) e.slot_alts[k] = [...p.alts];
      if (p.note) e.slot_note[k] = p.note;
      if (p.skill || p.ult) e.slot_info[k] = { skill: p.skill || '', ult: p.ult || '' };
      if (p.member && active.has(p.member)) e.slots[k] = p.member;
    }
    return e;
  }
  function normScope(sc) {
    const gs = groups(), ids = [...gs.guilds, ...gs.clubs].map(x => x.id);
    sc = (sc || []).filter(x => ids.includes(x));
    return sc.length === ids.length && ids.length ? [] : sc;
  }
  async function freshEvent(id) { return (await S.fresh('event:' + (+id))) || fail(404, '找不到這個場次'); }
  function checkRev(e, b) { if (b && b.rev != null && +b.rev !== +(e.rev || 1)) fail(409, '這場已被其他人更新'); }
  async function bump(e) { e.rev = (+e.rev || 1) + 1; return evOut(await save('event', e)); }
  const COPY_KEYS = ['teams', 'slots_per_team', 'slot_info', 'slot_plan', 'slot_alts', 'slot_note', 'alt', 'group_notes'];
  const gameAtt = (e, g) => (g === 2 && e.attendance2 && Object.keys(e.attendance2).length ? e.attendance2 : e.attendance || {});
  function poolInfo(e) {
    const ym = evMonth(e), played = {};
    members(true).forEach(m => { played[m.id] = 0; });
    let sessions = 0;
    for (const x of list('event')) {
      if (!x.settled || evMonth(x) !== ym) continue;
      for (let g = 1; g <= (x.games || 1); g++) {
        sessions++;
        for (const [k, v] of Object.entries(gameAtt(x, g))) if (PLAYED.has(v) && played[k] !== undefined) played[k]++;
      }
    }
    return { sessions, played };
  }
  const effCls = (m, e) => (m.cls2 && (e.alt || []).includes(m.id) ? m.cls2 : m.cls);

  // ================================================================ 戰報
  const COLS = { 玩家名字: 'name', 職業: 'cls', 助攻: 'assist', 資源: 'res', 對玩家傷害: 'dp', 對建築傷害: 'db', 治療值: 'heal', 承受傷害: 'taken', 重傷: 'down', '復活/清泉': 'hq', '化羽/清泉': 'hq', 焚骨: 'burn' };
  function parseBattle(name, text) {
    const rows = parseCsv(text).map(r => r.map(c => String(c).trim()));
    const sides = []; let cur = null, head = null;
    for (const r of rows) {
      if (!r.length || r.every(c => !c)) { cur = null; head = null; continue; }
      if (!cur) { cur = { name: r[0], declared: parseInt(r[1], 10) || 0, players: [] }; sides.push(cur); continue; }
      if (!head) { head = r; continue; }
      const p = { name: '', cls: '', kill: 0, kill2: 0, assist: 0, res: 0, dp: 0, db: 0, heal: 0, taken: 0, down: 0, hq: 0, burn: 0, seq: 1 };
      head.forEach((h, i) => {
        const v = r[i] || '';
        if (h.startsWith('擊敗')) { const [a, b] = v.split('/'); p.kill = parseInt(a, 10) || 0; p.kill2 = parseInt(b, 10) || 0; return; }
        const k = COLS[h]; if (!k) return;
        p[k] = k === 'name' ? v : k === 'cls' ? (normCls(v) || v) : (parseFloat(v.replace(/,/g, '')) || 0);
      });
      if (p.name) { p.seq = cur.players.filter(x => x.name === p.name).length + 1; cur.players.push(p); }
    }
    if (sides.length !== 2 || sides.some(s => !s.players.length)) fail(400, `「${name}」看不出兩邊的數據，不像遊戲匯出的戰後數據檔`);
    const m = /(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/.exec(name);
    const time = m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : nowIso();
    return { time, sides };
  }
  async function sha1(t) {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function nameIndex() {
    const idx = {}, map = kv('bt_names', {});
    members().forEach(m => { [m.name, ...(m.aliases || [])].forEach(n => { if (!(n in idx) || m.active !== false) idx[n] = m.id; }); });
    Object.entries(map).forEach(([n, id]) => { idx[n] = +id; });
    return idx;
  }
  function matchBattle(b) {
    const idx = nameIndex();
    b.sides.forEach((s, si) => { if (si === b.ours || b.both) s.players.forEach(p => { p.mid = idx[p.name] || null; }); else s.players.forEach(p => { delete p.mid; }); });
    return b;
  }
  const battles = () => list('battle').filter(b => (Date.now() - new Date(b.time).getTime()) / 864e5 <= KEEP_DAYS).sort((a, b) => b.time.localeCompare(a.time));
  function nearEvents(time) {
    const d = time.slice(0, 10), t = new Date(time).getTime();
    return allEvents().filter(e => Math.abs(new Date(e.date + 'T00:00:00') - new Date(d + 'T00:00:00')) <= 864e5)
      .map(e => ({ id: e.id, date: e.date, time: e.time, type: e.type, sub: e.sub || '', label: e.label || '', dist: Math.abs(new Date(`${e.date}T${e.time || '20:00'}:00`).getTime() - t) }))
      .sort((a, b) => a.dist - b.dist).map(({ dist, ...e }) => e);
  }
  function battleSlotInfo(b, mid) {   // 這場戰報連結的排表裡,這個人在哪一隊、什麼任務
    const e = b.event_id && one('event', b.event_id);
    if (!e) return { team: '', task: '', role: '', note: '' };
    const k = Object.keys(e.slots || {}).find(k => e.slots[k] === mid);
    if (!k) return { team: '', task: '', role: '', note: '' };
    const t = e.teams[+k.split('-')[0]] || {};
    const task = t.role === '保鑣' || /保鑣/.test(t.name || '') ? '保鑣' : t.kind === 'defense' ? '防守' : t.kind === 'attack' ? '進攻' : '';
    return { team: t.name || '', task, role: t.role || '', note: (e.slot_note || {})[k] || '' };
  }
  function focusOf(cls, task) {
    const rules = kv('bt_focus', null) || FOCUS_DEFAULT;
    return rules[`${cls}|${task}`] || rules[`${cls}|*`] || (task && rules[`*|${task}`]) || BASE_FOCUS;
  }
  function battleStats(b, dims) {
    dims = dims && dims.length ? dims : ['cls'];
    if (dims.some(d => !['cls', 'role', 'note'].includes(d))) fail(400, '比較組只能是 cls、role、note');
    const ours = b.sides[b.ours], theirs = b.sides[1 - b.ours];
    const tot = k => ours.players.reduce((s, p) => s + (p[k] || 0), 0);
    const totals = { heal: tot('heal'), taken: tot('taken') };
    const ps = ours.players.map((p, i) => {
      const si = p.mid ? battleSlotInfo(b, p.mid) : { team: '', task: '', role: '', note: '' };
      return { i, side: b.ours, name: p.name, cls: p.cls, mid: p.mid || null, role: si.role, team: si.team, note: si.note, task: si.task, raw: p };
    });
    const gkey = p => dims.map(d => p[d] || '').join('|');
    const groupsMap = {}; ps.forEach(p => { (groupsMap[gkey(p)] = groupsMap[gkey(p)] || []).push(p); });
    const cmpOf = (p, k) => (k === 'heal' || k === 'taken' ? (totals[k] ? r2(p.raw[k] / totals[k] * 100) : 0) : p.raw[k] || 0);
    ps.forEach(p => {
      const g = groupsMap[gkey(p)];
      p.group_n = g.length; p.small = g.length < MIN_GROUP; p.m = {};
      ALL_M.forEach(k => {
        const med = median(g.map(x => cmpOf(x, k))), v = cmpOf(p, k);
        p.m[k] = { v: p.raw[k] || 0, cmp: v, median: r2(med), ratio: med ? r2(v / med) : null };
      });
      const f = focusOf(p.cls, p.task);
      p.focus = f;
      const rs = f.includes('skip') ? [] : f.map(k => p.m[k] && p.m[k].ratio).filter(x => x != null);
      p.score = rs.length ? r2(mean(rs)) : null;
    });
    ps.forEach(p => { delete p.raw; });
    return ps;
  }
  function shareOf(b) {
    const o = b.sides[b.ours], t = b.sides[1 - b.ours], out = {};
    for (const k of ['kill', 'dp', 'db', 'heal', 'taken', 'down']) {
      const a = o.players.reduce((s, p) => s + p[k], 0), c = t.players.reduce((s, p) => s + p[k], 0);
      out[k] = { ours: a, theirs: c, pct: a + c ? Math.round(a / (a + c) * 1000) / 10 : 0 };
    }
    return out;
  }
  function highlights(b) {
    const o = b.sides[b.ours].players, out = [];
    for (const [k, label] of [['dp', '人傷MVP'], ['db', '塔傷MVP'], ['kill', '擊殺MVP'], ['taken', '承傷MVP'], ['assist', '助攻MVP'], ['heal', '治療MVP'], ['burn', '焚骨MVP']]) {
      const best = o.reduce((a, p) => (!a || p[k] > a[k] ? p : a), null);
      if (best && best[k] > 0) out.push({ metric: k, label, name: best.name, cls: best.cls, value: best[k] });
    }
    return out;
  }
  function classCompare(bs) {
    const acc = {};
    bs.forEach(b => b.sides.forEach((s, si) => s.players.forEach(p => {
      const a = acc[p.cls] = acc[p.cls] || { ours: [], theirs: [] };
      a[si === b.ours ? 'ours' : 'theirs'].push(p);
    })));
    const order = classes();
    return Object.keys(acc).sort((x, y) => order.indexOf(x) - order.indexOf(y)).map(cls => {
      const a = acc[cls], avg = {};
      for (const k of ['kill', 'dp', 'db', 'heal', 'taken']) {
        const o = a.ours.length ? Math.round(mean(a.ours.map(p => p[k]))) : null, t = a.theirs.length ? Math.round(mean(a.theirs.map(p => p[k]))) : null;
        avg[k] = { ours: o, theirs: t, ratio: o != null && t ? r2(o / t) : null };
      }
      return { cls, ours_n: a.ours.length / bs.length, theirs_n: a.theirs.length / bs.length, avg };
    });
  }
  function memberScores() {   // 每個人在每場戰報的分數(新的在前)
    const out = {};
    for (const b of battles()) {
      matchBattle(b);
      for (const p of battleStats(b)) if (p.mid) (out[p.mid] = out[p.mid] || []).push({ b, p });
    }
    return out;
  }

  // ================================================================ 路由
  const R = [];
  const on = (method, path, fn) => R.push([method, new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn]);

  on('GET', '/api/auth', async () => {
    const ok = await S.signedIn();
    if (ok) await ensure();
    return { required: cloud, ok, logged_in: ok, mode: 'single', guild_name: ok ? kv('guild_name', DEFAULT_GUILD) : '', features: [], trials: {} };
  });
  on('POST', '/api/login', async (p, b) => { if (cloud) { await S.login(b.password || ''); loaded = false; await ensure(); } return { ok: true }; });
  on('POST', '/api/logout', async () => { if (cloud) await S.logout(); loaded = false; return { ok: true }; });
  on('GET', '/api/meta', () => {
    const tl = templates();
    return { guild_name: kv('guild_name', DEFAULT_GUILD), classes: classes(), statuses: STATUSES, rules: clone(DEFAULT_RULES), pool_prefs: kv('pool_prefs', DEFAULT_POOL_PREFS),
      template: defaultTemplate(), groups: groups(), templates: tl.templates, template_defaults: tl.template_defaults };
  });
  on('PUT', '/api/guild', async (p, b) => {
    const name = String(b.name || '').trim().slice(0, 20); if (!name) fail(400, '請輸入幫會名稱');
    await setKv('guild_name', name); return { guild_name: name };
  });
  on('PUT', '/api/class-order', async (p, b) => {
    const o = b.order || []; if ([...o].sort().join() !== [...CLASSES].sort().join()) fail(400, '職業清單不正確');
    return { classes: await setKv('classes', o) };
  });
  on('PUT', '/api/pool-prefs', (p, b) => {
    const keys = Object.keys(DEFAULT_POOL_PREFS.on);
    return setKv('pool_prefs', { on: Object.fromEntries(keys.map(k => [k, !!((b.on || {})[k] ?? DEFAULT_POOL_PREFS.on[k])])), hide: (b.hide || []).filter(k => keys.includes(k)) });
  });
  on('GET', '/api/groups', () => groups());
  on('PUT', '/api/groups', async (p, b) => {
    const g = groups(), out = { enabled: !!(b.enabled ?? g.enabled), guilds: [], clubs: [] }, used = new Set();
    for (const kind of ['guilds', 'clubs']) for (const x of (b[kind] || []).slice(0, 10)) {
      const name = String(x.name || '').trim().slice(0, 12); if (!name) continue;
      let id = x.id; while (!id || used.has(id)) id = (kind === 'guilds' ? 'g' : 'c') + Math.random().toString(16).slice(2, 8);
      used.add(id);
      const it = { id, name, cap: parseInt(x.cap, 10) || (kind === 'guilds' ? 80 : 90) }; if (kind === 'clubs') it.welfare = !!x.welfare;
      out[kind].push(it);
    }
    if (out.enabled && !out.guilds.length) fail(400, '幫別至少要留 1 個');
    if (members(true).some(m => (m.gid && !used.has(m.gid)) || (m.cid && !used.has(m.cid)))) fail(400, '要刪除的組別還有人，請先把人改到其他組別');
    const first = out.enabled && !g.enabled;
    await setKv('groups', out);
    if (first) for (const m of members()) {
      if (m.gid || m.cid) continue;
      if (!m.source) m.gid = out.guilds[0].id; else if (m.source.includes('俱樂部') && out.clubs.length) m.cid = out.clubs[0].id;
      m.external = isExternal(m); await save('member', m);
    }
    return out;
  });
  on('GET', '/api/support', () => ({ sponsor_url: '', ecpay: false, ecpay_stage: false, min_amount: 30, max_amount: 100000, contact: '', thanks: [] }));

  // ---------- 陣容
  on('PUT', '/api/templates', async (p, b) => {
    const ts = b.templates || [];
    if (!ts.length) fail(400, '至少要留一套陣容');
    if (ts.length > 20) fail(400, '陣容最多 20 套');
    ts.forEach(t => { if ((t.teams || []).length > 10) fail(400, '一套陣容最多 10 隊');
      const per = {}; (t.teams || []).forEach(x => { per[x.group || ''] = (per[x.group || ''] || 0) + 1; });
      const over = Object.entries(per).find(([, n]) => n > 5); if (over) fail(400, `「${t.name || '陣容'}」的「${over[0] || '未分群'}」有 ${over[1]} 隊，每團最多 5 隊`); t.id = t.id || 't' + Date.now().toString(36); t.name = String(t.name || '陣容').slice(0, 20); });
    const ids = new Set(ts.map(t => t.id)), d = Object.fromEntries(Object.entries(b.template_defaults || {}).filter(([, v]) => ids.has(v)));
    for (const k of ['約戰', '幫戰']) if (!d[k]) d[k] = ts[0].id;
    return setKv('templates', { templates: ts, template_defaults: d });
  });
  on('GET', '/api/template-preset', () => ({ ...defaultTemplate(), id: 'preset' + Math.floor(1000 + Math.random() * 9000), name: '新版預設(2 頁 10 隊)' }));

  // ---------- 名冊
  on('GET', '/api/members', () => ({ members: members(), classes: classes() }));
  on('POST', '/api/members', async (p, b) => {
    const m = clone(MEMBER_DEFAULT);
    if (b.source === '試訓' && !String(b.name || '').trim()) b.name = '試訓' + (members().filter(x => x.source === '試訓').length + 1);
    const name = String(b.name || '').trim();
    if (!name) fail(400, '請輸入名字');
    if (nameTaken(name)) fail(400, '名冊裡已經有這個名字');
    applyMember(m, { ...b, cls: b.cls || classes()[0] }); m.class_history = [];
    return save('member', m);
  });
  on('PATCH', '/api/members/:id', async (p, b) => {
    const m = { ...MEMBER_DEFAULT, ...must('member', p.id, '成員') };
    if ('name' in b) { const n = String(b.name).trim(); if (!n) fail(400, '名字不能空白'); if (nameTaken(n, m.id)) fail(400, '名冊裡已經有這個名字'); }
    return save('member', applyMember(m, b));
  });
  on('DELETE', '/api/members/:id', async p => { const m = must('member', p.id, '成員'); m.active = false; await save('member', m); return { ok: true }; });
  on('POST', '/api/members/leave', async (p, b) => {
    const ids = new Set(b.ids || []); let n = 0;
    for (const m of list('member')) if (ids.has(m.id) && m.active !== false) { m.active = false; await save('member', m); n++; }
    return { left: n };
  });
  on('POST', '/api/members/:id/bind-discord', async (p, b) => { const m = must('member', p.id, '成員'); m.discord_id = b.discord_id ? String(b.discord_id) : null; return save('member', m); });
  on('POST', '/api/members/import-preview', (p, b) => previewRows(parseText(b.text)));
  on('POST', '/api/members/import-csv-preview', (p, b) => {   // 遊戲匯出的戰後數據檔:兩邊各一個區塊,選一邊匯入
    let x; try { x = parseBattle('data.csv', b.text); } catch (e) { fail(400, '看不懂這個檔案，請選遊戲匯出的戰後數據 CSV'); }
    return { blocks: x.sides.map(s => { const r = previewRows(s.players.map(q => [q.name, q.cls, '', '', '', '', ''])).rows; return { guild: s.name, matched: r.filter(y => y.existing_id).length, rows: r }; }), classes: classes() };
  });
  on('POST', '/api/members/import-xlsx-preview', (p, b) => {
    if (!window.XLSX) fail(400, 'Excel 讀取元件沒有載入，請重新整理再試');
    let wb; try { wb = XLSX.read(b.data || '', { type: 'base64' }); } catch (e) { fail(400, '讀不到這個 Excel 檔'); }
    return previewRows(tableLines(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' })));
  });
  on('POST', '/api/members/import', async (p, b) => {
    let added = 0, updated = 0, skipped = 0;
    for (const r of b.rows || []) {
      const name = String(r.name || '').trim(), cls = normCls(r.cls);
      if (!name || !cls) { skipped++; continue; }
      const ex = members().find(m => m.name === name);
      const body = { cls, note: r.note || (ex ? ex.note : ''), source: r.source || '' };
      if (r.cls2) body.cls2 = r.cls2;
      for (const k of ['gid', 'cid']) if (r[k] != null) body[k] = r[k];
      if (ex) { await save('member', applyMember({ ...MEMBER_DEFAULT, ...ex }, { ...body, active: true })); updated++; }
      else { const m = applyMember({ ...clone(MEMBER_DEFAULT), name }, body); m.class_history = []; await save('member', m); added++; }
    }
    return { added, updated, skipped };
  });

  // ---------- 場次
  on('GET', '/api/events', () => allEvents().map(evRow));
  on('GET', '/api/events/:id', p => evOut(must('event', p.id, '場次')));
  on('POST', '/api/events', async (p, b) => {
    const type = ['約戰', '幫戰'].includes(b.type) ? b.type : '約戰', date = b.date || todayStr();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(400, '日期格式不正確');
    const active = new Set(members(true).map(m => m.id));
    const src = b.copy_from && one('event', b.copy_from);
    let body;
    if (src) { body = {}; COPY_KEYS.concat(['template_name']).forEach(k => { if (src[k] !== undefined) body[k] = clone(src[k]); }); body.slots = Object.fromEntries(Object.entries(src.slots || {}).filter(([, v]) => active.has(v))); }
    else {
      const tl = templates(), tid = b.template_id || tl.template_defaults[type];
      body = fromTemplate(tl.templates.find(t => t.id === tid) || tl.templates[0], active);
    }
    const e = { id: null, type, date, time: b.time || '', label: String(b.label || '').slice(0, 40), sub: b.sub || '', status: 'draft', settled: false, group_notes: {}, leaves: [],
      attendance: {}, uploads: {}, snapshot: null, created_at: nowIso(), rev: 1, games: b.games === 2 ? 2 : 1, scope: normScope(b.scope), pair_choice: null, month: '', ...body };
    if (b.two_rosters) e.two_rosters = true;
    return evOut(await save('event', e));
  });
  on('PATCH', '/api/events/:id', async (p, b) => {
    const e = await freshEvent(p.id); checkRev(e, b);
    for (const k of ['label', 'time']) if (k in b) e[k] = String(b[k] || '');
    if ('date' in b) { if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) fail(400, '日期格式不正確'); e.date = b.date; }
    if ('games' in b) e.games = b.games === 2 ? 2 : 1;
    if ('scope' in b) e.scope = normScope(b.scope);
    if ('teams' in b) { if (b.teams.length > 10) fail(400, '小隊最多 10 隊'); e.teams = b.teams; }
    if ('group_notes' in b) e.group_notes = b.group_notes || {};
    return bump(e);
  });
  on('DELETE', '/api/events/:id', async p => { must('event', p.id, '場次'); await remove('event', p.id); return { ok: true }; });
  on('PUT', '/api/events/:id/slots', async (p, b) => {
    const e = await freshEvent(p.id); checkRev(e, b);
    const slots = {}, used = new Set();
    for (const [k, v] of Object.entries(b.slots || {})) { if (v == null || used.has(+v)) continue; slots[k] = +v; used.add(+v); }
    e.slots = slots;
    for (const k of ['slot_info', 'slot_plan', 'slot_alts']) if (k in b) e[k] = b[k] || {};
    for (const k of ['alt', 'pair_ignore']) if (k in b) e[k] = b[k] || [];
    return bump(e);
  });
  on('PUT', '/api/events/:id/leaves', async (p, b) => { const e = await freshEvent(p.id); e.leaves = [...new Set((b.leaves || []).map(Number))].sort((x, y) => x - y); return bump(e); });
  on('PUT', '/api/events/:id/settle', async (p, b) => {
    const e = await freshEvent(p.id);
    const ok = d => Object.fromEntries(Object.entries(d || {}).filter(([, v]) => STATUSES.includes(v)));
    e.attendance = ok(b.attendance);
    if (e.games === 2) e.attendance2 = ok(b.attendance2);
    e.uploads = Object.fromEntries(Object.entries(b.uploads || {}).filter(([, v]) => v && v.done).map(([k, v]) => [k, { done: true, on_time: v.on_time !== false, urls: v.urls || [], at: v.at || '' }]));
    e.settled = b.settled !== false;
    return { ...(await bump(e)), carried: 0 };
  });
  on('PUT', '/api/events/:id/month', async (p, b) => {
    const e = await freshEvent(p.id), m = String(b.month || '');
    if (m && m !== 'none' && !/^\d{4}-\d{2}$/.test(m)) fail(400, '月份格式不正確');
    e.month = m === e.date.slice(0, 7) ? '' : m; return bump(e);
  });
  on('PUT', '/api/events/:id/thread', async (p, b) => { const e = await freshEvent(p.id); e.thread_link = String(b.link || ''); return bump(e); });
  on('POST', '/api/events/:id/copy-from', async (p, b) => {
    const e = await freshEvent(p.id), src = must('event', b.source_id, '來源場次'), active = new Set(members(true).map(m => m.id));
    COPY_KEYS.forEach(k => { if (src[k] !== undefined) e[k] = clone(src[k]); });
    e.slots = Object.fromEntries(Object.entries(src.slots || {}).filter(([, v]) => active.has(v)));
    const leaves = new Set(e.leaves || []);
    return { ...(await bump(e)), on_leave: Object.values(e.slots).filter(v => leaves.has(v)).length };
  });
  on('POST', '/api/events/:id/pair', async (p, b) => {
    const e = await freshEvent(p.id);
    const same = list('event').filter(x => x.id !== e.id && x.date === e.date && x.type === e.type && (x.sub || '') === (e.sub || '')).sort((a, c) => (a.time || '').localeCompare(c.time || '') || a.id - c.id);
    const first = same[0];
    if (b.choice === 'single') {
      if (!first) fail(400, '找不到同一天的第一場');
      first.leaves = [...new Set([...(first.leaves || []), ...(e.leaves || [])])]; first.games = 2;
      await bump(first); await remove('event', e.id); return { event_id: first.id };
    }
    if (b.choice === 'copy' && first) [...COPY_KEYS, 'slots'].forEach(k => { if (first[k] !== undefined) e[k] = clone(first[k]); });
    e.pair_choice = b.choice; await bump(e); return { event_id: e.id };
  });
  on('GET', '/api/events/:id/pool-info', p => poolInfo(must('event', p.id, '場次')));
  on('POST', '/api/events/:id/check', (p, b) => {
    const e = { ...must('event', p.id, '場次'), ...b }, mm = Object.fromEntries(members().map(m => [m.id, m])), leaves = new Set(e.leaves || []);
    const items = [], per = e.slots_per_team || 6;
    e.teams.forEach((t, ti) => {
      for (let si = 0; si < per; si++) {
        const k = `${ti}-${si}`, mid = (e.slots || {})[k], m = mid != null && mm[mid];
        if (!m) continue;
        const pos = `${t.name} 第${si + 1}位`;
        if (m.active === false) items.push({ level: 'err', text: `${pos}：${m.name} 已離幫`, keys: [k] });
        if (leaves.has(mid)) items.push({ level: 'err', text: `${pos}：${m.name} 已請假`, keys: [k] });
        const plan = (e.slot_plan || {})[k], c = effCls(m, e);
        if (plan && c !== plan && !((e.slot_alts || {})[k] || []).includes(c)) items.push({ level: 'warn', text: `${pos}：${m.name} 是 ${c}，此位置預設 ${plan}`, keys: [k] });
      }
    });
    const empty = e.teams.map((t, ti) => ti).filter(ti => !Array.from({ length: per }, (_, si) => (e.slots || {})[`${ti}-${si}`]).some(v => v != null));
    if (empty.length) items.push({ level: 'warn', text: `${empty.length} 隊完全沒排人：` + empty.map(i => e.teams[i].name).join('、'), keys: empty.map(i => `${i}-0`) });
    const notes = e.group_notes || {};
    [...new Set(e.teams.map(t => t.group || ''))].forEach(g => { if (g && !(notes[g] || '').trim() && !(notes[g + '#2'] || '').trim()) items.push({ level: 'warn', text: `${g}：還沒指定指揮`, keys: [] }); });
    return { items };
  });
  on('POST', '/api/events/:id/auto', (p, b) => {
    const e = { ...must('event', p.id, '場次'), ...b }, slots = Object.fromEntries(Object.entries(e.slots || {}).filter(([, v]) => v != null));
    const used = new Set([...Object.values(slots), ...(e.leaves || [])]), sc = e.scope || [];
    const pool = members(true).filter(m => !m.external && !used.has(m.id) && (!sc.length || sc.includes(m.gid) || sc.includes(m.cid)));
    const played = poolInfo(e).played, tier = { main: 0, normal: 1, bench: 2 };
    if (b.mode === 'power') pool.sort((x, y) => (tier[x.tier || 'normal'] ?? 1) - (tier[y.tier || 'normal'] ?? 1) || x.id - y.id);
    else pool.sort((x, y) => (played[x.id] || 0) - (played[y.id] || 0) || x.id - y.id);
    const picks = [], miss = [], later = [], per = e.slots_per_team || 6, plan = e.slot_plan || {};
    for (let ti = 0; ti < e.teams.length; ti++) for (let si = 0; si < per; si++) {
      const k = `${ti}-${si}`; if (k in slots) continue;
      if (!plan[k]) { later.push([ti, si]); continue; }
      const want = [plan[k], ...((e.slot_alts || {})[k] || [])], i = pool.findIndex(m => want.includes(m.cls));
      if (i >= 0) { const m = pool.splice(i, 1)[0]; picks.push({ ti, si, cls: m.cls, mid: m.id }); } else miss.push({ ti, si, cls: plan[k] });
    }
    for (const [ti, si] of later) { if (pool.length) { const m = pool.shift(); picks.push({ ti, si, cls: m.cls, mid: m.id }); } else miss.push({ ti, si, cls: '' }); }
    return { picks, miss };
  });
  on('POST', '/api/events/:id/videos/preview', () => fail(400, '錄屏比對需要 Discord 機器人，這個版本沒有接上'));

  // ---------- 戰報
  on('GET', '/api/battles', () => {
    const bs = battles().map(b => matchBattle(b));
    return { battles: bs.map(b => ({ id: b.id, time: b.time, uploaded: b.uploaded, ours: b.ours, result: b.result || '', opponent: b.opponent || '', event_id: b.event_id || null, both: !!b.both, tag: b.tag || '',
      sides: b.sides.map(s => ({ name: s.name, count: s.players.length })), unmatched: (() => { const ix = nameIndex(); return b.sides[b.ours].players.filter(p => ix[p.name] === undefined).length; })(), suggest: [] })),
      keep_days: KEEP_DAYS, opponents: [...new Set(bs.map(b => b.opponent).filter(Boolean))], roles: ['拆塔', '保鑣', '輸出', '治療', '指揮', '其他'] };
  });
  on('POST', '/api/battles/preview', async (p, b) => {
    const idx = nameIndex(), have = new Set(list('battle').map(x => x.hash)), files = [];
    for (const f of (b.files || []).slice(0, 20)) {
      try {
        const x = parseBattle(f.name, f.text), hash = await sha1(x.sides.map(s => s.name + s.players.map(q => q.name + q.dp + q.taken).join()).join('|') + x.time);
        const hit = x.sides.map(s => s.players.filter(q => idx[q.name]).length);
        const guess = f.ours != null ? f.ours : (hit[0] || hit[1] ? (hit[0] >= hit[1] ? 0 : 1) : null);
        const checks = [];
        ALL_M.forEach(k => { if (x.sides.every(s => s.players.every(q => !q[k]))) checks.push({ text: `整欄都是 0：${LABELS[k]}（匯出格式可能有變，存之前先打開檔案看一下）`, solo: false }); });
        if (guess != null) { const s = x.sides[guess]; if (s.declared && s.players.length < s.declared * 0.8) checks.push({ text: `我方只有 ${s.players.length} 人，確認是不是匯出不完整`, solo: true }); }
        files.push({ name: f.name, ok: true, hash, time: x.time, duplicate: have.has(hash), too_old: (Date.now() - new Date(x.time).getTime()) / 864e5 > KEEP_DAYS, ours: guess,
          events: nearEvents(x.time), checks, sides: x.sides.map(s => ({ name: s.name, count: s.players.length, declared: s.declared, unmatched: s.players.filter(q => idx[q.name] === undefined).map(q => q.name) })) });
      } catch (e) { files.push({ name: f.name, ok: false, error: e.message }); }
    }
    return { files };
  });
  on('POST', '/api/battles/import', async (p, b) => {
    const map = b.map || {};
    if (Object.keys(map).length) await setKv('bt_names', { ...kv('bt_names', {}), ...map });
    const r = { saved: 0, duplicate: 0, too_old: 0, failed: [] };
    for (const f of (b.files || []).slice(0, 20)) {
      try {
        const x = parseBattle(f.name, f.text), hash = await sha1(x.sides.map(s => s.name + s.players.map(q => q.name + q.dp + q.taken).join()).join('|') + x.time);
        if (list('battle').some(y => y.hash === hash)) { r.duplicate++; continue; }
        if ((Date.now() - new Date(x.time).getTime()) / 864e5 > KEEP_DAYS) { r.too_old++; continue; }
        await save('battle', { id: null, hash, time: x.time, uploaded: nowIso(), ours: f.ours === 1 ? 1 : 0, result: '', opponent: String(f.opponent || '').slice(0, 20), event_id: +f.event_id || null,
          sides: x.sides, rev: 1, both: !!f.both, tag: '' });
        r.saved++;
      } catch (e) { r.failed.push({ name: f.name, error: e.message }); }
    }
    return r;
  });
  on('GET', '/api/battles/focus', () => ({ absent_n: kv('bt_absent_n', 4), down_high: kv('bt_down_high', 1.5), ignored: kv('bt_ignored', {}), focus: kv('bt_focus', null) || FOCUS_DEFAULT,
    default: FOCUS_DEFAULT, custom: !!kv('bt_focus', null), metrics: [...METRICS.map(([k, label]) => ({ k, label })), { k: 'skip', label: '不看(不評分、不標警示)' }], tasks: ['進攻', '防守', '保鑣'], classes: classes() }));
  on('PUT', '/api/battles/focus', async (p, b) => { await setKv('bt_focus', b.rules || {}); await setKv('bt_absent_n', b.absent_n || 4); await setKv('bt_down_high', b.down_high || 1.5); return { ok: true }; });
  on('DELETE', '/api/battles/focus', async () => { await setKv('bt_focus', null); return { ok: true }; });
  on('PUT', '/api/battles/ignore', async (p, b) => {
    const ig = kv('bt_ignored', {}), s = new Set(ig[b.mid] || []);
    if (b.on) s.add(b.key); else s.delete(b.key);
    ig[b.mid] = [...s]; return { ignored: await setKv('bt_ignored', ig) };
  });
  on('PUT', '/api/battles/names', async (p, b) => { await setKv('bt_names', { ...kv('bt_names', {}), ...(b.map || {}) }); return { ok: true }; });
  on('GET', '/api/battles/recent', (p, b, q) => {
    const all = memberScores(), n = kv('bt_absent_n', 4), recent = {}, types = new Set();
    battles().forEach(x => { const e = x.event_id && one('event', x.event_id); if (e) types.add(e.type); });
    for (const [mid, rows] of Object.entries(all)) {
      const use = rows.filter(({ b }) => { const e = b.event_id && one('event', b.event_id); return !q.type || !e || e.type === q.type; }).slice(0, 5);
      const sc = use.map(x => x.p.score), ok = sc.filter(x => x != null), ct = {};
      use.forEach(({ p }) => { if (p.task && p.score != null) { const k = `${p.cls}|${p.task}`; (ct[k] = ct[k] || { scores: [] }).scores.push(p.score); } });
      Object.values(ct).forEach(c => { c.avg = r2(mean(c.scores)); c.n = c.scores.length; });
      recent[mid] = { scores: sc, avg: ok.length >= 2 ? r2(mean(ok)) : null, n: ok.length >= 2 ? ok.length : 0, ct, cf: {}, tf: {} };
    }
    return { recent, type: q.type || '', kind: q.kind || '', types: [...types], low: 0.6, star: 1.5, down_high: kv('bt_down_high', 1.5), absent_n: n, labels: LABELS, ignored: kv('bt_ignored', {}) };
  });
  on('GET', '/api/battles/watch', () => ({ watch: [], rules: { low: 0.6, star: 1.5, injured: 2 } }));
  on('GET', '/api/battles/opp', () => {
    const acc = {};
    battles().forEach(b => { if (!b.opponent) return; const o = acc[b.opponent] = acc[b.opponent] || { name: b.opponent, n: 0, win: 0, lose: 0, draw: 0, last: '' }; o.n++; if (o[b.result] !== undefined) o[b.result]++; if (b.time > o.last) o.last = b.time; });
    return { opponents: Object.values(acc).sort((a, b) => b.last.localeCompare(a.last)) };
  });
  on('GET', '/api/battles/opp/:name', p => {
    const name = decodeURIComponent(p.name), bs = battles().filter(b => b.opponent === name);
    if (!bs.length) fail(404, '沒有這個對手的戰報');
    const rec = { win: 0, lose: 0, draw: 0, unmarked: 0 }; bs.forEach(b => { rec[b.result || 'unmarked'] = (rec[b.result || 'unmarked'] || 0) + 1; });
    const last5 = bs.slice(0, 5), recent = { win: 0, lose: 0, draw: 0, n: 0 }; last5.forEach(b => { if (b.result) { recent[b.result]++; recent.n++; } });
    const theirs = b => b.sides[1 - b.ours].players, core = {};
    for (const [k, label] of [['dp', '輸出'], ['taken', '承傷'], ['heal', '治療'], ['db', '拆塔']]) {
      const acc = {}; bs.forEach(b => theirs(b).forEach(q => { const a = acc[q.name] = acc[q.name] || { name: q.name, n: 0, cls: q.cls, sum: 0 }; a.n++; a.sum += q[k]; }));
      core[k] = { label, rows: Object.values(acc).map(a => ({ name: a.name, n: a.n, cls: a.cls, avg: Math.round(a.sum / a.n) })).filter(a => a.avg > 0).sort((x, y) => y.avg - x.avg).slice(0, 5) };
    }
    const names = b => new Set(theirs(b).map(q => q.name));
    const change = bs.length >= 2 ? (() => { const a = names(bs[0]), c = names(bs[1]); return { new: [...a].filter(n => !c.has(n)), gone: [...c].filter(n => !a.has(n)), compared: true }; })() : { new: [], gone: [], compared: false };
    return { name, n: bs.length, record: rec, recent,
      series: bs.map(b => { const s = shareOf(b); return { id: b.id, time: b.time, result: b.result || '', share: { kill: s.kill.pct, dp: s.dp.pct, db: s.db.pct }, ours_n: b.sides[b.ours].players.length, theirs_n: theirs(b).length }; }),
      roster: bs.map(b => { const c = {}; theirs(b).forEach(q => { c[q.cls] = (c[q.cls] || 0) + 1; }); return { id: b.id, time: b.time, classes: c, n: theirs(b).length }; }),
      matchup: classCompare(bs), core, change, small: bs.length < 3, last_ids: last5.map(b => b.id) };
  });
  on('GET', '/api/battles/rank', (p, b, q) => {
    const all = memberScores(), mm = Object.fromEntries(members().map(m => [m.id, m])), n = +q.n || 10, rank = [];
    for (const [mid, rows] of Object.entries(all)) {
      const use = rows.filter(({ p: x }) => x.cls === q.cls && (!q.task || x.task === q.task)).slice(0, n), sc = use.map(x => x.p.score).filter(x => x != null);
      if (!sc.length || !mm[mid]) continue;
      rank.push({ mid: +mid, name: mm[mid].name, games: sc.length, avg: r2(mean(sc)), small: sc.length < 3, scores: sc, focus: use[0].p.focus });
    }
    return { rank: rank.sort((a, c) => c.avg - a.avg), labels: LABELS, low: 0.6, star: 1.5 };
  });
  on('GET', '/api/battles/member/:id', p => {
    const rows = (memberScores()[p.id] || []).map(({ b, p: x }) => ({ id: b.id, time: b.time, result: b.result || '', opponent: b.opponent || '', name: x.name, cls: x.cls, role: x.role, task: x.task,
      btype: (b.event_id && (one('event', b.event_id) || {}).type) || '', side: x.side, small: x.small, score: x.score, focus: x.focus, ratio: Object.fromEntries(ALL_M.map(k => [k, x.m[k].ratio])) }));
    return { mid: +p.id, rows };
  });
  on('GET', '/api/battles/attendance', (p, b, q) => ({ battles: battles().filter(x => +x.event_id === +q.event_id).reverse().map(x => {
    matchBattle(x); const ps = x.sides.filter((s, i) => i === x.ours || x.both).flatMap(s => s.players);
    return { id: x.id, time: x.time, mids: [...new Set(ps.filter(q2 => q2.mid).map(q2 => q2.mid))], unknown: ps.filter(q2 => !q2.mid && nameIndex()[q2.name] === undefined).map(q2 => q2.name) };
  }) }));
  on('GET', '/api/battles/:id/stats', (p, b, q) => {
    const bt = matchBattle(must('battle', p.id, '戰報')), dims = (q.by || 'cls').split(',').filter(Boolean), players = battleStats(bt, dims);
    const e = bt.event_id && one('event', bt.event_id);
    return { battle: bt.id, ours: bt.ours, both: !!bt.both, type: e ? e.type : '', dims, min_group: MIN_GROUP, linked: !!e, roles: [], notes: [], share: shareOf(bt), highlights: highlights(bt), classes: classCompare([bt]), players, labels: LABELS };
  });
  on('GET', '/api/battles/:id/brief', p => { const bt = matchBattle(must('battle', p.id, '戰報')); return { highlights: highlights(bt), improved: [], n: bt.sides[bt.ours].players.length }; });
  on('GET', '/api/battles/:id', p => matchBattle(must('battle', p.id, '戰報')));
  on('PATCH', '/api/battles/:id', async (p, b) => {
    const bt = must('battle', p.id, '戰報');
    if ('ours' in b) bt.ours = +b.ours ? 1 : 0;
    if ('result' in b) bt.result = ['win', 'lose', 'draw'].includes(b.result) ? b.result : '';
    if ('opponent' in b) bt.opponent = String(b.opponent || '').slice(0, 20);
    if ('event_id' in b) bt.event_id = +b.event_id || null;
    if ('both' in b) bt.both = !!b.both;
    if ('tag' in b) bt.tag = String(b.tag || '');
    bt.rev = (bt.rev || 1) + 1; return save('battle', bt);
  });
  on('DELETE', '/api/battles/:id', async p => { must('battle', p.id, '戰報'); await remove('battle', p.id); return { ok: true }; });

  // ---------- Discord / 錄屏 / 站內訊息:這個版本沒有
  on('GET', '/api/discord/status', () => ({ configured: false }));
  on('GET', '/api/discord/channel', () => kv('ds_channel', { channel_id: '', bangzhan_channel_id: '' }));
  on('PUT', '/api/discord/channel', (p, b) => setKv('ds_channel', b));
  on('GET', '/api/discord/video-channels', () => kv('ds_vch', { channel_id: '', channel_id2: '' }));
  on('PUT', '/api/discord/video-channels', (p, b) => setKv('ds_vch', b));
  on('POST', '/api/discord/:what', () => fail(400, 'Discord 機器人還沒有設定，這個功能暫時不能用'));
  on('GET', '/api/videos', () => []);
  on('GET', '/api/me/announcements', () => ({ items: [], last_seen: 0 }));
  on('GET', '/api/me/feedback', () => ({ items: [] }));

  // ================================================================ 對外介面
  async function handle(method, url, body) {
    const u = new URL(url, location.href), path = u.pathname.replace(/^.*?(\/api\/)/, '/api/'), q = Object.fromEntries(u.searchParams);
    const open = path === '/api/auth' || path === '/api/login' || path === '/api/support';
    if (!open) { if (!(await S.signedIn())) fail(401, '請先登入'); await ensure(); }
    for (const [m, re, fn] of R) {
      if (m !== method) continue;
      const hit = re.exec(path);
      if (hit) return fn(hit.groups || {}, body || {}, q);
    }
    fail(404, '這個功能在這個版本沒有提供');
  }
  // 給 app.js 的 api() 用:回傳長得像 fetch Response 的物件
  async function fakeFetch(url, opts = {}) {
    let status = 200, data;
    try { data = await handle(opts.method || 'GET', url, opts.body ? JSON.parse(opts.body) : null); }
    catch (e) { status = e.status || 500; data = { detail: e.message || '操作失敗' }; if (!e.status) console.error(e); }
    return { status, ok: status < 400, json: async () => clone(data) };
  }
  // 下載檔案(名冊 CSV、匯入範本)
  function download(name, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function membersCsv() {
    await ensure();
    const gs = groups(), gname = Object.fromEntries([...gs.guilds, ...gs.clubs].map(x => [x.id, x.name]));
    const esc = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [['名字', '主職', '二職', '幫別', '俱樂部', '類別', '備註'], ...members(true).map(m => [m.name, m.cls, m.cls2 || '', gname[m.gid] || '', gname[m.cid] || '', m.source || '', m.note || ''])];
    download('名冊.csv', new Blob(['﻿' + lines.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  }
  function importTemplate() {
    if (!window.XLSX) return alert('Excel 元件沒有載入，請重新整理再試');
    const head = groups().enabled ? ['名字', '主職', '二職', '幫別', '俱樂部', '類別', '備註'] : ['名字', '主職', '二職', '類別', '備註'];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head]), '名冊');
    XLSX.writeFile(wb, '名冊範本.xlsx');
  }
  window.NSH = { fetch: fakeFetch, membersCsv, importTemplate, cloud };
})();
