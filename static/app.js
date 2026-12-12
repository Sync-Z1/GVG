/* 塵煙似夢 — 前端(Vue 3,免建置)。資料全部透過 /api 存取。 */
const CLS = {
  鐵衣: '#e8a33d', 血河: '#d9534f', 九靈: '#8e8cf0', 神相: '#5b9bf0', 龍吟: '#4fbf7a',
  潮光: '#2bb3d6', 碎夢: '#a6e8cf', 玄機: '#e6d44f', 滄瀾: '#3f5fd6', 素問: '#ef8fb8',
};
const BT_OV_COLS = [{ k: 'kill', t: '擊敗' }, { k: 'assist', t: '助攻' }, { k: 'dp', t: '人傷' }, { k: 'db', t: '塔傷' }, { k: 'heal', t: '治療' }, { k: 'taken', t: '承傷' }, { k: 'down', t: '重傷' }, { k: 'hq', t: '化羽/清泉' }, { k: 'burn', t: '焚骨' }, { k: 'res', t: '資源' }];
const MAX_TEAMS = 10;
const MAX_PER_GROUP = 5;   // 陣容:每一團最多幾隊   // 一套陣容的小隊總數上限,後端也會檢查
const PLAYED_SET = ['準時上場', '遲到', '替補上場'];
// 沒開通的進階功能:給幫主看的介紹與「示範資料」(純前端的假資料,不碰幫會真實資料)
// 多幫管理使用說明(名冊頁「多幫管理使用說明」按鈕開啟);內容與 docs/GROUPS-GUIDE.md 的幫主段落一致,改動時兩邊一起改
const GROUP_HELP = [
  { h: '這個功能在做什麼', items: [
    '名冊每個人有「幫別」與「俱樂部」兩個欄位，各自獨立。',
    '一個人可以只在幫、只在俱樂部、兩邊都在，或兩邊都沒有（視為外援）。',
    '排表、月結算、抽獎都可以按組別處理，不會被其他組別的場次稀釋出席率。' ] },
  { h: '第一次要做的事', items: [
    '按名冊頁右上角的「幫別與俱樂部設定」，建立幫別（例如一幫、二幫、三幫）與俱樂部，名稱隨時可改，各最多 10 個，幫別至少留 1 個。',
    '「名冊上限」只用來提醒，不會擋你新增。',
    '「計福利」只有俱樂部有：打勾，只在該俱樂部的人也會計出席率與抽獎；不打勾，他們視為外援。',
    '儲存後，在名冊裡替每個人選「幫別」與「俱樂部」，改了就生效。',
    '第一次開啟時，原本的幫會成員已歸進第一個幫，原本標「俱樂部」的人已歸進第一個俱樂部（不計福利），請檢查一次。' ] },
  { h: '排表', items: [
    '新增場次時可以勾選「參與組別」。約戰預設全部，幫戰預設第一個幫。',
    '排表頁上方的「範圍」按鈕可以隨時修改這場的範圍。',
    '候補名單只列出範圍內的人，需要借別組的人補位，勾「含其他幫/俱樂部的人」。',
    '請假各場次各自登記，沒有跨場次共用。' ] },
  { h: '月結算與抽獎', items: [
    '月結算上方有組別選單，每個幫、每個計福利的俱樂部各看各的。',
    '每個人只計「範圍包含該組別」的場次，加上「自己有出戰」的場次，有出戰的場次不論範圍都算一次。',
    '沒打開「計福利」的俱樂部沒有月結算。',
    '抽獎可以選「全部」或勾選組別，候選人是在所選組別的月結算符合資格的人，同一人只算一次。' ] },
  { h: '規則與幹部分權', items: [
    '規則頁上方可以選「共用規則」或某個組別，沒設定自己規則的組別沿用共用規則。',
    '「權限」頁可以限定幹部只能管理哪些組別，受限的幹部只能改自己組別的成員與場次，不能用 Discord 同步、規則、陣容模板、抽獎。' ] },
  { h: '常見問題', items: [
    '候補名單少了人：看排表頁的「範圍」按鈕，這場是否沒有包含他的組別，或勾「含其他幫/俱樂部的人」。',
    '俱樂部沒有月結算：到「幫別與俱樂部設定」把該俱樂部的「計福利」打勾。',
    '刪不掉某個組別：該組別還有人，請先把人改到其他組別。',
    '兩邊都在的人有兩份分數：幫與俱樂部各算各的，這是預期行為。',
    '想關閉多幫管理：請站長處理，關閉不會刪資料。' ] },
];

const BT_MAX_FILES = 100;   // 戰報上傳一次最多幾個檔(= 每天上限)
const LOCKED_INFO = {
  battle: {
    name: '戰報', lead: '測試期間（到 12/31）免費使用，需要先申請，站長開通後就能用；12/31 之後依測試狀況再決定是否繼續開放，到期後已上傳的資料會保留。把遊戲匯出的戰後數據存起來，公平比較每個人的表現，累積對手分析。',
    points: ['一次拖入多個檔，自動去重、判斷哪一邊是自己幫會，名字對應一次就記住', '本場亮點、我方佔比、和同職業比的倍數，一鍵出圖貼 Discord', '關注名單、個人近 10 場走勢；排表時直接看到每個人的近況', '對手分析：交手紀錄、對手陣容變化、我方吃虧的職業對位', '資料保留 3 個月，只有幹部看得到'],
    demo: { note: '示範：戰報列表（數字為示範用）', head: ['時間', '對手', '勝負', '我方人數'],
      rows: [['11/22 21:00', '示範幫會甲', '勝', '60'], ['11/15 21:00', '示範幫會乙', '負', '58'], ['11/08 21:00', '示範幫會甲', '勝', '60']] },
  },
  settle: {
    name: '場次結算', lead: '每場結束後，一頁完成出席登記。',
    points: ['預設所有排上場的人為「準時上場」，只需標記例外（遲到、未到、替補上場）', '請假名單自動從排表與 Discord 投票帶入', '結算結果直接進入月結算計分'],
    demo: { note: '示範：某場約戰的結算畫面', head: ['成員', '職業', '狀態'],
      rows: [['月影', '龍吟', '準時上場'], ['柳青青', '素問', '準時上場'], ['江湖夜雨人', '鐵衣', '遲到'], ['落雨', '玄機', '未到'], ['紫電狂', '潮光', '請假'], ['風起雲湧時', '血河', '替補上場']] },
  },
  month: {
    name: '月結算', lead: '每月自動算出每個人的出席率、扣點與福利點數。',
    points: ['上場、錄屏、替補加分；請假不扣點，遲到與未到依規則扣點', '出席率達標且扣點未滿上限，自動列入抽獎資格', '規則數值可以自己調整，結算時以當下規則計算'],
    demo: { note: '示範：11 月月結算（數字為示範用）', head: ['成員', '職業', '出席率', '扣點', '福利點數', '抽獎資格'],
      rows: [['月影', '龍吟', '95%', '0', '18', '✔ 有'], ['柳青青', '素問', '88%', '0.5', '16', '✔ 有'], ['江湖夜雨人', '鐵衣', '81%', '2', '13', '✔ 有'], ['落雨', '玄機', '62%', '5', '8', '✘ 無'], ['寒霜月', '潮光', '90%', '0', '15', '✔ 有']] },
  },
  draw: {
    name: '抽獎', lead: '依月結算的資格名單，直接做福利抽獎。',
    points: ['資格名單由月結算自動產生，不用手動整理', '名單可以鎖定，鎖定後不再變動，過程公開透明', '抽獎結果有紀錄可以回頭查'],
    demo: { note: '示範：11 月福利抽獎（名字為示範用）', head: ['項目', '內容'],
      rows: [['符合資格', '52 人'], ['名單狀態', '已鎖定'], ['抽出', '3 位'], ['中獎者', '月影、柳青青、江湖夜雨人']] },
  },
  rules: {
    name: '規則', lead: '加分與扣點的數值，全部可以自己調整。',
    points: ['上場、錄屏、替補、遲到、未到…每一項都可以改', '月結算會用結算當下的規則計算', '可以一鍵還原成預設規則'],
    demo: { note: '示範：計分規則（數值為示範用）', head: ['項目', '分數'],
      rows: [['準時上場', '+1'], ['錄屏', '+1'], ['替補上場加分', '+1'], ['遲到', '−0.5'], ['未請假未到', '−2'], ['請假', '0（不扣點）']] },
  },
};
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => { const d = new Date(); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

// 頁尾版權(登入頁、引導頁、主畫面共用)
const SITE_FOOT = { render: () => null };
// 表情符號選單:放在輸入框(textarea 或 input)的正後面,點一個就插入游標位置。名稱用來搜尋(中文關鍵字)。
const EMOJI_SETS = [
  { n: '常用', l: '😂 笑哭;🤣 笑翻;👍 讚;❤️ 愛心 心;🙏 感謝 拜託;🎉 慶祝 恭喜;👀 看;😭 哭;🥺 拜託 可憐;✨ 閃亮;💪 加油 肌肉;🔥 火 熱;🤝 握手 合作;😆 開心;😊 微笑;🫡 敬禮 收到;💯 一百 滿分;✅ 完成 好;❓ 問號;🤔 思考' },
  { n: '表情', l: '😀 笑;😃 開心;😄 笑;😁 笑;😅 汗;😉 眨眼;😍 愛心眼 喜歡;🥰 好喜歡;😘 親;😋 好吃;😎 酷;🤩 星星眼 驚喜;🥳 派對;😏 得意;😒 無言;😔 失落;😞 失望;😟 擔心;😢 難過;😤 生氣 哼;😡 怒;🤯 爆炸 震驚;😱 驚嚇;😨 害怕;😰 冷汗;😓 汗;🤗 抱抱;🤭 偷笑;🤫 噓;😴 睡;🥱 哈欠 想睡;😵 暈;🤒 生病;😇 天使;🙃 倒過來;😌 放鬆;🤤 流口水;🙄 翻白眼;😬 尷尬;🤦 扶額 無奈;🤷 聳肩 不知道;😈 壞笑;🤡 小丑' },
  { n: '手勢', l: '👍 讚;👎 倒讚;👏 拍手 鼓掌;🙌 歡呼 舉手;🙏 拜託 感謝;🤝 握手;💪 肌肉 加油;✌️ 耶 勝利;🤞 祈禱 好運;👌 OK;🤙 打電話;👋 揮手 嗨;🫶 比心;🤲 捧;🫡 敬禮;☝️ 一;👇 下;👆 上;👉 右;👈 左;✋ 停;🖐️ 手' },
  { n: '愛心與符號', l: '❤️ 紅心;🧡 橘心;💛 黃心;💚 綠心;💙 藍心;💜 紫心;🖤 黑心;🤍 白心;💕 兩顆心;💖 閃亮心;💗 心跳;💔 心碎;💯 一百;✅ 勾;❌ 叉;⭕ 圈;❗ 驚嘆;❓ 問號;⚠️ 警告;🆗 OK;💤 睡;💢 生氣;💥 爆;💫 暈;💦 水滴 汗;🔔 鈴;📌 釘選;📢 公告;🚫 禁止' },
  { n: '遊戲與物品', l: '⚔️ 劍 戰;🗡️ 短劍;🛡️ 盾 防守;🏹 弓;🏆 獎盃 冠軍;🥇 金牌 第一;🎯 目標 命中;🎮 遊戲;🎲 骰子 抽獎;🎁 禮物;🎊 彩帶;🍀 幸運;🌟 星星;⭐ 星;🌙 月亮;☀️ 太陽;⚡ 閃電;❄️ 雪;🌸 櫻花;🍵 茶;🍜 麵;🍗 雞腿;🍺 啤酒;☕ 咖啡;🎂 蛋糕;🐱 貓;🐶 狗;🐰 兔;🐻 熊;🦊 狐狸;🐉 龍;⏰ 鬧鐘;📅 日期;📝 筆記;🔍 搜尋;💡 點子;🧧 紅包;💰 錢;🔒 鎖' },
].map(s => ({ n: s.n, items: s.l.split(';').map(x => { const [e, ...k] = x.trim().split(' '); return { e, k: k.join(' ') }; }) }));
// 貼圖:圖檔在 static/stickers/<代號>.png(去背);訊息內容整句是 [貼圖:代號] 就顯示成圖。新增貼圖 = 放圖檔 + 在這裡加一筆
const STICKERS = [
  ['catreceived', '灰白貓・收到'], ['catgratitude', '灰白貓・謝謝'], ['cattea', '灰白貓・辛苦了'], ['catokay', '灰白貓・好的'],
  ['catfeature', '灰白貓・想加個功能'], ['catbug', '灰白貓・發現問題'], ['catagain', '灰白貓・還是一樣'], ['catfixed', '灰白貓・修好了！'],
  ['ok', '收到'], ['thanks', '感謝'], ['go', '加油'], ['tired', '辛苦了'], ['cry', '嗚嗚'], ['like', '讚'], ['night', '晚安'], ['yes', '好的'], ['haha', '哈哈哈'], ['love', '愛你'], ['congrats', '恭喜'], ['please', '拜託'], ['speechless', '傻眼'], ['sweat', '冷汗'], ['fire', '衝啊'], ['star', '捉星星'],
];
// 已從選單移除的貼圖仍可顯示在舊訊息中。
const messageStickerKeys = new Set([...STICKERS.map(([key]) => key), 'catcapture']);
const stickerKey = body => { const m = /^\[貼圖:([a-z]+)\]$/.exec((body || '').trim()); return m && messageStickerKeys.has(m[1]) ? m[1] : ''; };
const EMOJI_PICKER = {
  props: { stickers: Boolean },
  emits: ['sticker'],
  data() { return { STK: STICKERS, open: false, tab: 0, q: '', style: {}, sets: EMOJI_SETS }; },
  computed: {
    list() {
      const q = this.q.trim();
      if (!q) return this.tab < this.sets.length ? this.sets[this.tab].items : [];
      const seen = new Set();
      return this.sets.flatMap(s => s.items).filter(i => i.k.includes(q) && !seen.has(i.e) && seen.add(i.e));
    },
  },
  methods: {
    toggle() {
      if (this.open) { this.open = false; return; }
      const r = this.$el.querySelector('button').getBoundingClientRect(), w = 320, h = 360;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), up = r.bottom + h + 8 > window.innerHeight;
      this.style = { left: left + 'px', top: (up ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px' };
      this.q = ''; this.open = true;
      this.$nextTick(() => { const i = this.$el.querySelector('.emo-q'); if (i) i.focus(); });
    },
    pick(e) {
      const f = this.$el.previousElementSibling;      // 緊貼在前面的輸入框
      if (!f || !/^(TEXTAREA|INPUT)$/.test(f.tagName)) return;
      const max = f.maxLength > 0 ? f.maxLength : 1e9, a = f.selectionStart ?? f.value.length, b = f.selectionEnd ?? a;
      if (f.value.length - (b - a) + e.length > max) return;
      f.value = f.value.slice(0, a) + e + f.value.slice(b);
      f.selectionStart = f.selectionEnd = a + e.length;
      f.dispatchEvent(new Event('input', { bubbles: true }));      // 讓 v-model 知道
      f.focus();
    },
    sendSticker(k) { this.open = false; this.$emit('sticker', k); },
    away(ev) { if (this.open && !this.$el.contains(ev.target)) this.open = false; },
  },
  mounted() { document.addEventListener('mousedown', this.away); },
  beforeUnmount() { document.removeEventListener('mousedown', this.away); },
  template: `<span class="emo-wrap"><button type="button" class="emo-btn" title="表情符號" aria-label="表情符號" @click="toggle">☺</button>
    <div v-if="open" class="emo-pop" :style="style" @keydown.esc="open = false">
      <input class="emo-q" v-model="q" maxlength="10" placeholder="找表情（例如：愛心、哭、讚）">
      <div v-if="!q" class="emo-tabs"><button v-for="(s, i) in sets" :key="s.n" type="button" :class="{on: tab === i}" @click="tab = i">{{ s.n }}</button><button v-if="stickers" type="button" :class="{on: tab === sets.length}" @click="tab = sets.length">貼圖</button></div>
      <div v-if="!q && tab === sets.length" class="emo-stk"><button v-for="s in STK" :key="s[0]" type="button" :title="s[1]" @click="sendSticker(s[0])"><img :src="'static/stickers/' + s[0] + '.png'" :alt="s[1]"></button></div>
      <div v-else class="emo-grid"><button v-for="i in list" :key="i.e" type="button" :title="i.k" @click="pick(i.e)">{{ i.e }}</button><p v-if="!list.length" class="emo-none">找不到</p></div>
    </div></span>`,
};
// 登入頁的動態星空:星星閃爍、星座連線依序畫出並呼吸、偶爾劃過一顆流星(純 CSS 動畫;系統設定「減少動態效果」時會靜止)
const SKY_BG = {
  template: `<div class="sky" aria-hidden="true">
    <svg class="sky-lines" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice">
      <path v-for="(d, i) in lines" :key="'l' + i" :d="d" pathLength="1" :style="{ animationDelay: (i * 0.9) + 's, ' + (3 + i * 0.9) + 's' }"/>
      <circle v-for="(n, i) in nodes" :key="'n' + i" :cx="n[0]" :cy="n[1]" :r="n[2]" :style="{ animationDelay: (i * 0.37) + 's' }"/>
    </svg>
    <i v-for="(s, i) in stars" :key="i" class="st" :style="s"></i>
    <b class="meteor"></b>
  </div>`,
  data() {
    const lines = ['M70 140 L190 90 L300 170 L420 110 L540 190 L660 120 L810 200', 'M300 170 L330 300 L450 360 L540 190', 'M120 430 L240 380 L330 300', 'M450 360 L560 450 L700 400 L810 200', 'M700 400 L790 520'];
    const nodes = [[70, 140, 3], [190, 90, 4], [300, 170, 5], [420, 110, 3], [540, 190, 5], [660, 120, 3.5], [810, 200, 4], [330, 300, 4], [450, 360, 5], [120, 430, 3], [240, 380, 3.5], [560, 450, 3], [700, 400, 4], [790, 520, 3]];
    const stars = Array.from({ length: 46 }, () => {
      const s = 1 + Math.random() * 1.8;
      return { left: (Math.random() * 100).toFixed(1) + '%', top: (Math.random() * 100).toFixed(1) + '%', width: s + 'px', height: s + 'px',
        animationDelay: (Math.random() * 6).toFixed(1) + 's', animationDuration: (2.4 + Math.random() * 4).toFixed(1) + 's' };
    });
    return { lines, nodes, stars };
  },
};

Vue.createApp({
  data() {
    return {
      CLS, auth: { required: false, ok: true }, loginPw: '', loginErr: '',
      onb: { show: false, name: '', dgid: '', code: '', err: '', jerr: '', pick: '', other: false, busy: false, admin: false, list: [], busy: false, sum: null, open: null, openMembers: [] }, access: null, inv: { preset: 'viewer', perms: {}, uses: 1, days: 7 }, loginFailed: false,
      tab: 'board', demoBusy: false, demoErr: '', clock: 0, authAt: Date.now(), demoAsk: false, botNoteOff: '', obNotes: [],
      copyOpen: false, copySrc: null, vsOpen: false, vsChannel: '', vsChannel2: '', vsBusy: false, vsScan: null, vsLinks: {}, vsThr: {}, vsThrAll: false, vsAll: false, lockedId: '',
      tour: { on: false, i: 0, steps: [], rect: null, pos: {} },
      // 影片網址功能先隱藏(只統計有沒有上傳)。要恢復:把 showVideoLinks 改 true,並把 { id: 'videos', name: '錄屏' } 加回 tabs。
      showVideoLinks: false,
      tabs: [{ id: 'board', name: '排表' }, { id: 'settle', name: '場次結算' },
             { id: 'lineup', name: '陣容' }, { id: 'roster', name: '名冊' }, { id: 'battle', name: '戰報' }, { id: 'access', name: '權限' }],
      optionalPages: [{ id: 'settle', name: '場次結算' }, { id: 'draw', name: '抽獎' }, { id: 'rules', name: '規則' }, { id: 'battle', name: '戰報' }, { id: 'check', name: '排表檢查' }, { id: 'auto', name: '一鍵建議排表' }],
      classes: Object.keys(CLS), statuses: [], rules: null, template: null,
      members: [], events: [], curId: null, ev: null, q: '', clsFilter: '', onlyFree: true, lowFirst: false, poolInfo: { sessions: 0, played: {} },
      selected: null, selKey: null, focusSlot: null, dnd: null, saveState: '', q_: Promise.resolve(),
      bt: { claim: { name: '', mid: '' }, list: [], opponents: [], open: null, detail: null, files: [], prev: [], map: {}, busy: false, show: false, res: null, dims: ['cls'], view: 'list', oppList: [], oppName: '', opp: null, oppMetric: 'dp', stats: null, rawOpen: false, advOpen: false, pc: null, ov: { side: null, sort: 'dp', dir: -1, cls: '', q: '' }, watch: [], player: null, classMetric: 'dp', rank: { cls: '素問', task: '', n: 5, list: null, labels: {} } }, teamRoles: ["拆塔", "保鑣", "輸出", "治療", "指揮", "其他"], checkOpen: false, checkItems: [], btRecent: {}, sc: { show: false, list: [], name: '', d: null }, flashKeys: [], autoOpen: false, autoMode: 'fair', autoPlan: { picks: [], miss: [] },
      shareOpen: false, shareMode: 'wide', shareUrl: '', shareCanvas: null, shareOpts: { leave: false, bench: false, guild: true, club: false, info: true, light: false, bold: false }, shareEvId: null, card: { open: false, data: null, url: '', canvas: null }, cardRender: false,
      exporting: false, exportMode: 'wide', exportMenu: false, logoPng: '', newOpen: false, ne: { type: '約戰', date: today(), time: '20:00', label: '', copy_from: null, template_id: null },
      leaveModal: false, leaveDraft: [], lq: '',
      guild: '', guildEdit: '', vids: [], vq: '', vym: '', vOpen: false, vMode: 'bot', vText: '', vBusy: false, vPrev: null, vPick: {}, vThread: '',
      dsOpen: false, dsTry: '', dsTryRes: null, dsChannel: '', dsChannelBz: '', dsUnboundAll: false, dsScan: null, dsGuide: false, dsScanPrev: null, dsScanAsk: false, dsScanPick: {}, dsScanBusy: false, dsScanLinks: {}, dsConfigured: true, dsLink: '', dsBusy: false, dsPoll: null, dsPick: {}, dsLinks: {},
      settleId: null, settleEv: null, settleIds: [], updating: false, settleAtt: {}, settleAtt2: {}, settleUp: {}, subOpen: false, subQ: '', subSel: [], subGame: 'both', subKind: '替補上場',
      ym: today().slice(0, 7), month: null, mPickOpen: false, mPickBusy: false, mPickDraft: {}, rSel: [], onlyQualified: false, onlyNoVideo: false, monthQ: '', monthSort: { key: '', dir: 'desc' },
      draws: [], stage: null,
      lk: { names: '', prizes: [{ name: '', qty: 1 }], noRepeat: true, won: [] },
      supportTab: '', poolFilt: (() => { try { return localStorage.getItem('nsh.poolFilt') === '1'; } catch (e) { return false; } })(), bu: null, inboxOpen: false, annOpen: false, annCard: null, annList: [], annSeen: 0, annExp: {}, annAdmExp: {}, annNew: { title: '', body: '', busy: false }, annEdit: null, askDlg: null, pairDlg: null, sxMin: false, admTab: 'guilds', fbFilter: 'todo', fbSel: null, support: { sponsor_url: '', contact: 'starmewverse' }, fb: { kind: '建議', body: '', busy: false }, fbList: [], fbMine: [], reply: {}, mineMsg: {}, sp: { amount: 500, display: 'nickname', nickname: '', guildName: '', message: '', pub: true, busy: false }, spList: null,
      imOpen: false, imFilter: '', imKind: '', imText: '', imRows: null, imBusy: false, imBlocks: null, imBlock: 0, imFileName: '', rq: '', rcls: '', rkind: '', onlyPending: false, onlySponsor: false, GUILD_CAP: 80, MAX_TEAMS, MAX_PER_GROUP, BT_OV_COLS, addMemberOpen: false, nm: { name: '', cls: '素問', position: '幫眾', source: '', gid: '', cid: '', ext: false },
      groups: { enabled: false, guilds: [], clubs: [] }, mgSent: '', btSent: '', btAbsentN: 4, btLabels: {}, btIgnored: {}, settleBt: [], recon: null, btDownHigh: 1.5, btLow: 0.6, btKind: 'same', btPromo: false, btWarnOff: false, btTypes: [], btPlayerCols: [{ k: 'kill', l: '擊敗' }, { k: 'assist', l: '助攻' }, { k: 'dp', l: '人傷' }, { k: 'db', l: '塔傷' }, { k: 'heal', l: '治療' }, { k: 'down', l: '重傷' }, { k: 'hq', l: '化羽/清泉' }], BT_FREE_UNTIL: '2026-12-31', mgBusy: false, mgHelpSeen: true, newVersion: false, groupHelp: GROUP_HELP, groupHelpOpen: false, accScope: {}, mgrp: '', dgrp: [], rgrp: '', customRules: [], pgf: '', showOffScope: false, saveTpl: null, saveTplBusy: false, clsOrd: null, clsBusy: false, clsDrag: null, CLASS_DEFAULT: Object.keys(CLS), evEdit: null, evEditBusy: false, scopeOpen: false, scopeDraft: [], rgid: '', rcid: '', newIds: [], onlyNew: false, grpOpen: false, gdraft: null, grpBusy: false,   // 多幫管理(幫別 + 俱樂部,選配):rgid/rcid 是名冊篩選,'-' 代表「無」
      showExternal: false, showClub: false, nmBoard: false, poolPrefs: { on: {}, hide: [] }, poolSet: null, poolSetBusy: false,   // poolPrefs:幫主設定的候補名單預設勾選/隱藏;poolSet:設定視窗草稿   // nmBoard:新增成員視窗是從排表頁開的(新增後直接選取,點位置就排進去)
      R: null, TL: null, tpIdx: 0, altPick: null, luDetail: null, toast: null,
    };
  },

  computed: {
    fbTodo() { return this.fbList.filter(f => !f.done && !f.closed).length; },
    fbShown() { return this.fbList.filter(f => this.fbFilter === 'all' || (this.fbFilter === 'closed' ? f.closed : (!f.closed && !f.done))); },
    fbCur() { return this.fbList.find(f => f.id === this.fbSel) || null; },
    // 陣容頁:依「群組」把相鄰的隊伍分成一列(例如 進攻一團 3 隊、進攻二團 3 隊、防守 4 隊)
    lineupRows() {
      const rows = [];
      (this.T ? this.T.teams : []).forEach((t, ti) => {
        const last = rows[rows.length - 1];
        if (last && last.group === (t.group || '')) last.items.push({ t, ti });
        else rows.push({ group: t.group || '', items: [{ t, ti }] });
      });
      return rows;
    },
    T() { return this.TL ? this.TL.templates[this.tpIdx] : null; },
    tplMemCount() { return this.T ? this.tplMemN(this.T) : 0; },
    tplMemDup() {   // 同一個人被設在兩個以上位置
      if (!this.T) return [];
      const seen = {}, dup = new Set();
      Object.values(this.T.positions || {}).forEach(p => { if (p && p.member) { if (seen[p.member]) dup.add(p.member); seen[p.member] = 1; } });
      return [...dup].map(id => (this.memberMap[id] || { name: '#' + id }).name);
    },
    neTpl() {   // 新增場次視窗選的陣容(沒選 = 該類型的預設陣容)
      if (!this.TL || !this.ne) return null;
      const type = this.ne.type === '龍虎領地戰' ? '幫戰' : this.ne.type;
      const id = this.ne.template_id || this.TL.template_defaults[type];
      return this.TL.templates.find(t => t.id === id) || this.TL.templates[0];
    },
    activeMembers() { return this.members.filter(m => m.active !== false); },
    multi() { return this.auth.mode === 'multi'; },
    visibleTabs() {
      if (!this.multi) return this.tabs.filter(t => t.id !== 'access');
      if (this.auth.demo) return this.tabs.filter(t => t.id !== 'access');   // 訪客試用:沒有權限頁
      const owner = this.auth.role === 'owner';
      const optional = new Set(this.optionalPages.map(o => o.id));
      return this.tabs.filter(t => this.levelOf(t.id) >= 1 || (owner && optional.has(t.id)))
        .map(t => ({ ...t, locked: this.levelOf(t.id) < 1 && optional.has(t.id) }));
    },
    botNotice() { return !!(this.auth.ok && !this.auth.demo && this.auth.role === 'owner' && this.auth.bot_invite && this.botNoteOff !== '1'); },
    demoLeft() { void this.clock; return Math.max(0, (this.auth.demo_left_min || 0) - Math.floor((Date.now() - this.authAt) / 60000)); },   // 由伺服器算剩餘分鐘(避免伺服器與瀏覽器時區不同),前端只往下扣
    lockedInfo() { return LOCKED_INFO[this.lockedId] || null; },
    tabLevel() { return this.levelOf(this.tab); },
    readOnly() { return this.multi && (this.tabLevel < 2 || this.auth.status === 'suspended'); },
    pendingCount() { return this.activeMembers.filter(m => this.isPending(m)).length; },
    guildFull() { return this.guildMembers.length >= this.GUILD_CAP; },
    clubCount() { return this.activeMembers.filter(m => m.external && this.kindOf(m) === '俱樂部').length; },
    guestCount() { return this.activeMembers.filter(m => m.external && this.kindOf(m) === '外援').length; },
    trialCount() { return this.activeMembers.filter(m => this.isTrial(m)).length; },
    guildMembers() { return this.members.filter(m => m.active !== false && !m.external); },
    gOn() { return !!(this.groups && this.groups.enabled); },
    mgAsk() { return this.multi && !this.auth.demo && this.auth.role === 'owner' && !this.gOn; },   // 這個幫主可以申請(還沒開啟多幫管理);入口在名冊頁工具列與「權限」頁,不主動跳出提示(需要的人不多)
    canEditGroups() { return !this.multi || this.auth.role === 'owner'; },
    canPoolPrefs() { return !this.multi || this.levelOf('board') >= 2; },   // 候補名單設定:有排表編輯權限的人(幫主、幹部)都能改
    poolOptList() {
      return [{ k: 'onlyFree', name: '只看可排的人' }, { k: 'lowFirst', name: '這個月上場少的排前面' },
        this.gOn ? { k: 'showOffScope', name: '含其他幫/俱樂部的人' } : { k: 'showClub', name: '含俱樂部' }, { k: 'showExternal', name: '含外援' }];
    },
    // 各幫、各俱樂部的在籍人數與上限(外援不屬於任何組別,不列入)
    groupStats() {
      const one = (x, f) => { const n = this.activeMembers.filter(m => m[f] === x.id).length; return { id: x.id, name: x.name, cap: x.cap, n, full: n >= x.cap }; };
      return [...this.groups.guilds.map(x => one(x, 'gid')), ...this.groups.clubs.map(x => one(x, 'cid'))];
    },
    memberMap() { const o = {}; this.members.forEach(m => { o[m.id] = m; }); return o; },
    leaveSet() { return new Set(this.ev ? this.ev.leaves : []); },
    // 配對規則(只提醒,不擋排表):不要同隊 = 雙方任一邊設了就算;想同隊 = 想的人看得到對方排在別隊
    pairNotes() {
      const out = {};
      if (!this.ev) return out;
      const mm = this.memberMap, team = this.placedMap, ids = Object.keys(team).map(Number);
      const ign = new Set(this.ev.pair_ignore || []);   // 這場忽略的提醒
      const add = (id, kind, text, key) => { if (!ign.has(key)) (out[id] = out[id] || []).push({ kind, text, key }); };
      for (const a of ids) {
        const ma = mm[a]; if (!ma) continue;
        for (const b of ids) {
          if (a === b || !mm[b]) continue;
          const bad = (ma.avoid || []).includes(b) || (mm[b].avoid || []).includes(a);
          if (bad && team[a] === team[b]) add(a, 'bad', `不要同隊：${mm[b].name}`, `${Math.min(a, b)}-${Math.max(a, b)}`);
        }
        for (const b of (ma.prefer || [])) {
          if (team[b] !== undefined && team[b] !== team[a] && mm[b]) add(a, 'want', `想跟 ${mm[b].name} 同隊（他在別隊）`, `${a}>${b}`);
        }
      }
      return out;
    },
    placedMap() {
      const o = {};
      if (this.ev) Object.entries(this.ev.slots).forEach(([k, mid]) => { o[mid] = +k.split('-')[0]; });
      return o;
    },
    slotsPer() { return this.ev ? Array.from({ length: this.ev.slots_per_team || 6 }, (_, i) => i + 1) : []; },
    teamGroups() {   // 場次的隊伍分組(進攻一團、防守…);不要叫 groups:那是多幫管理(幫別 + 俱樂部)的設定
      if (!this.ev) return [];
      const out = [];
      this.ev.teams.forEach((team, idx) => {
        let g = out.find(x => x.name === team.group);
        if (!g) { g = { name: team.group, teams: [] }; out.push(g); }
        g.teams.push({ idx, team });
      });
      return out;
    },
    posterInfoAny() { const si = (this.ev && this.ev.slot_info) || {}; return Object.values(si).some(i => i && (i.skill || i.ult)); },   // 這場有沒有填任何技能/絕技
    posterHasInfo() { return this.posterInfoAny && this.shareOpts.info; },   // 匯出圖要不要留技能/絕技那一行(可在匯出視窗取消勾選,表格就變矮)   // 這場有任何技能/絕技,匯出圖所有格子就都預留同高的技能行
    totalSlots() { return this.ev ? this.ev.teams.length * (this.ev.slots_per_team || 6) : 0; },
    placedCount() { return this.ev ? Object.keys(this.ev.slots).length : 0; },
    posterLeave() {   // 匯出圖上的「請假名單」:這場請假、且是現役的人
      if (!this.ev) return [];
      return this.activeMembers.filter(m => this.leaveSet.has(m.id) && (!this.gOn || this.inScope(m))).sort((a, b) => this.clsRank(a.cls) - this.clsRank(b.cls) || a.id - b.id);
    },
    posterBench() {   // 匯出圖上的「候補名單」:沒排進這場、也沒請假、且算這場備戰人員的現役成員(規則見 benchable)
      if (!this.ev) return [];
      return this.activeMembers.filter(m => this.benchable(m) && this.placedMap[m.id] === undefined && !this.leaveSet.has(m.id)).sort((a, b) => this.clsRank(a.cls) - this.clsRank(b.cls) || a.id - b.id);
    },
    mPickChanged() { return ((this.month && this.month.candidates) || []).filter(e => !!this.mPickDraft[e.id] !== e.in_month); },   // 選場次視窗裡勾選有變的場次
    benchClubOpt() { return !!this.ev && (this.ev.type === '約戰' || this.ev.sub === '龍虎領地戰'); },   // 約戰、龍虎領地戰可以上俱樂部玩家:匯出圖的候補可選要不要列俱樂部
    benchCount() { return this.activeMembers.filter(m => !m.external && (!this.gOn || this.inScope(m)) && this.placedMap[m.id] === undefined && !this.leaveSet.has(m.id)).length; },
    // 有月結算的組別:所有幫別 + 有打開「計福利」的俱樂部
    monthGroups() { return this.gOn ? [...this.groups.guilds, ...this.groups.clubs.filter(c => c.welfare)] : []; },
    evScope() { return this.ev && this.ev.scope ? this.ev.scope : []; },
    emptyCount() { return this.totalSlots - this.placedCount; },
    warnLeave() {
      if (!this.ev) return [];
      return Object.values(this.ev.slots).filter(id => this.leaveSet.has(id)).map(id => (this.memberMap[id] || {}).name);
    },
    checkCount() { return this.checkItems.filter(x => x.level !== 'info').length; },
    poolList() {
      const q = this.q.trim();
      const pl = this.poolInfo.played;
      const rank = m => (this.leaveSet.has(m.id) ? 1 : this.placedMap[m.id] !== undefined ? 2 : 0);
      const keep = m => this.placedMap[m.id] !== undefined || this.selected === m.id;
      return this.activeMembers
        .filter(m => this.isTrial(m) || keep(m) || (this.gOn
          // 多幫管理:沒有任何組別的人視為外援(要勾「含外援」);其餘依場次範圍,範圍外的人要勾「含其他幫/俱樂部的人」才出現
          ? ((!m.gid && !m.cid) ? this.showExternal : (this.inScope(m) || this.showOffScope)) || keep(m)
          : (!m.external || (this.kindOf(m) === '俱樂部' ? this.showClub : this.showExternal) || keep(m))))   // 試訓的人一律列出(來測試就是要排)
        .filter(m => !this.gOn || !this.pgf || m.gid === this.pgf || m.cid === this.pgf || keep(m))
        .filter(m => (!q || m.name.includes(q)) && (!this.clsFilter || m.cls === this.clsFilter || m.cls2 === this.clsFilter))
        .filter(m => !this.onlyFree || rank(m) === 0 || this.selected === m.id || (this.isAlt(m) && this.placedMap[m.id] !== undefined))   // 只有「用副職業排進去」的人留在左邊(才能切回主職業);用主職業排進去的和一般已排的人一樣不顯示
        .sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 && this.focusTask() ? this.focusSort(b) - this.focusSort(a) : 0) || (this.lowFirst && rank(a) === 0 ? (pl[a.id] || 0) - (pl[b.id] || 0) : 0) || this.clsRank(a.cls) - this.clsRank(b.cls) || a.id - b.id);
    },
    dsMembers() { return this.members.filter(m => m.active !== false); },
    dsUnmatched() {
      if (!this.dsPoll) return 0;
      const ids = new Set();
      this.dsPoll.answers.forEach(a => { if (this.dsPick[a.answer_id] && this.dsPick[a.answer_id].on) a.voters.forEach(v => { if (!v.member_id && !this.dsLinks[v.id]) ids.add(v.id); }); });
      return ids.size;
    },
    leavePool() {
      const q = this.lq.trim();
      return this.activeMembers.filter(m => (!q || m.name.includes(q)) && (!this.gOn || this.inScope(m) || this.leaveDraft.includes(m.id) || this.placedMap[m.id] !== undefined));
    },
    settleRows() {
      if (!this.settleEv) return [];
      const placed = {};
      Object.entries(this.settleEv.slots).forEach(([k, mid]) => { placed[mid] = this.settleEv.teams[+k.split('-')[0]].name; });
      const leaves = new Set(this.settleEv.leaves);
      const rows = this.settleIds.map(id => {
        const m = this.memberMap[id] || { name: String(id), cls: '' };
        return { id, name: m.name, cls: m.cls, team: placed[id] || (leaves.has(id) ? '請假' : '替補'),
                 status: this.settleAtt[id], status2: this.settleAtt2[id], extra: placed[id] === undefined && !leaves.has(id) };
      });
      return this.onlyNoVideo ? rows.filter(r => this.owesVideo(r.id)) : rows;
    },
    settleNoVideoCount() { return this.settleIds.filter(id => this.owesVideo(id)).length; },
    subCandidates() { const q = this.subQ.trim(); return this.guildMembers.filter(m => !this.settleIds.includes(m.id) && (!q || m.name.includes(q)) && (!this.gOn || this.inScope(m, (this.settleEv && this.settleEv.scope) || []))); },
    monthRows() {
      if (!this.month) return [];
      const q = this.monthQ.trim();
      const rows = this.month.rows.filter(r => (!this.onlyQualified || r.qualified) && (!q || r.name.includes(q)));
      const { key, dir } = this.monthSort;
      if (!key) return rows;
      const val = r => key === 'status' ? (r.perfect ? 3 : r.qualified ? 2 : r.disqualified_by_penalty ? 0 : 1) : r[key];
      const sign = dir === 'asc' ? 1 : -1;
      return rows.map((r, i) => [r, i]).sort((a, b) => {   // 同值時維持原本順序
        const x = val(a[0]), y = val(b[0]);
        const c = typeof x === 'string' ? x.localeCompare(y, 'zh-Hant') : (x > y) - (x < y);
        return c ? c * sign : a[1] - b[1];
      }).map(p => p[0]);
    },
    rosterRows() {
      const q = this.rq.trim();
      return this.activeMembers.filter(m => (!q || m.name.includes(q)) && (!this.rcls || m.cls === this.rcls || m.cls2 === this.rcls)
        && (!this.rkind || (this.rkind === 'guild' ? !m.external : this.kindOf(m) === this.rkind))
        && (!this.rgid || (this.rgid === '-' ? !m.gid : m.gid === this.rgid))
        && (!this.rcid || (this.rcid === '-' ? !m.cid : m.cid === this.rcid))
        && (!this.onlyNew || this.newIds.includes(m.id))
        && (!this.onlyPending || !this.pendingCount || this.isPending(m)))
        .sort((a, b) => this.clsRank(a.cls) - this.clsRank(b.cls) || a.id - b.id);   // 照幫會設定的職業順序
    },
  },

  async mounted() {
    setInterval(() => { this.clock++; }, 30000);
    try { if (localStorage.getItem('nsh.shareInfo') === '0') this.shareOpts.info = false; if (localStorage.getItem('nsh.shareLight') === '1') this.shareOpts.light = true; if (localStorage.getItem('nsh.shareBold') === '1') this.shareOpts.bold = true; } catch (e) { /* 沒有儲存空間也沒關係 */ }
    window.addEventListener('keydown', e => {
      if (!this.stage) return;
      if (e.key === 'Escape') this.closeStage();
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) this.stageNext(); }
      else if (e.key === 's' || e.key === 'S') this.stageShuffle();
      else if (e.key === 'm' || e.key === 'M') this.stage.sound = !this.stage.sound;
    });
    window.addEventListener('resize', () => { if (this.stage) this.stage.tick++; if (this.tour.on) this.tourShow(); });
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && this.tour.on) this.endTour(); });
    window.addEventListener('click', () => { this.exportMenu = false; });
    try { const k = localStorage.getItem('nsh.btKind'); if (['same', 'normal', 'pressure', 'all'].includes(k)) this.btKind = k; } catch (e) { /* 預設依場次類型 */ }
    try { this.btWarnOff = localStorage.getItem('nsh.btWarnOff') === '1'; } catch (e) { /* 預設顯示 */ }
    try { const sm = localStorage.getItem('nsh.sx.min'); this.sxMin = sm === null ? window.innerWidth <= 640 : sm === '1'; } catch (e) { /* 預設展開 */ }
    try {
      this.loginFailed = new URLSearchParams(location.search).get('login') === 'failed';
      if (new URLSearchParams(location.search).get('sponsor') === 'back') { history.replaceState(null, '', '/'); this.say('謝謝大俠支持！付款確認後會記進紀錄', 'ok', true); }
      this.auth = await this.api('GET', '/api/auth'); this.authAt = Date.now(); this.setGuild(this.auth.guild_name); this.startPush();
      try { this.botNoteOff = localStorage.getItem('nsh.bot.off.' + this.auth.guild_id) || ''; } catch (e) { /* 預設會提醒 */ }
      this.loadMgState(); this.startVersionWatch();
      this.loadObNotes(!this.auth.ok);      // 還沒進幫會:顯示就算已讀;已在幫會裡:頂端橫幅要按「知道了」才算已讀
      if (this.auth.ok) {
        await this.loadAll(); this.fixTab();
        this.checkBtPromo();
      }
    } catch (e) { this.say(e.message, 'err'); }
  },

  methods: {
    dlMembersCsv() { NSH.membersCsv(); },
    dlImportTemplate() { NSH.importTemplate(); },
    safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; },   // 擋 javascript: 之類的連結
    // ---------- 共用 ----------
    async api(method, url, body) {
      // 伺服器更新重啟時(約 5–10 秒)會連不上或回 502/503/504:顯示「更新中」並自動重試,不讓使用者看到錯誤、也不丟資料
      // 沒有回應(網路錯誤)只重試讀取類請求,避免寫入類請求重複送出;502/503/504 代表請求根本沒進到程式,都可以安全重試
      let res, tries = 0;
      for (;;) {
        let netErr = false;
        try { res = await NSH.fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); }
        catch (e) { netErr = true; if (method !== 'GET') { this.updating = false; throw new Error('連線失敗，請檢查網路後再試一次'); } }
        if (!netErr && ![502, 503, 504].includes(res.status)) break;
        if (++tries > 30) { this.updating = false; if (netErr) throw new Error('連線失敗，請檢查網路後再試一次'); break; }
        this.updating = true;
        await new Promise(r => setTimeout(r, 1500));
      }
      this.updating = false;
      if (res.status === 401 && url !== '/api/login') { this.auth.ok = false; this.auth.logged_in = false; throw new Error('請先登入'); }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(typeof data.detail === 'string' ? data.detail : '操作失敗');
        err.conflict = res.status === 409;
        throw err;
      }
      return data;
    },
    // 網站自己的確認小視窗(取代瀏覽器的 confirm):回傳 Promise<boolean>;刪除、離幫這類動作的確定按鈕是紅色
    ask(msg, opts = {}) {
      if (this.askDlg) this.askDlg.res(false);   // 已經有一個在問:先當取消
      const danger = opts.danger ?? /刪除|離幫|移除|清除|清空|結束|停用|取代|覆蓋/.test(msg);
      return new Promise(res => { this.askDlg = { msg: String(msg), ok: opts.ok || '確定', danger, res }; this.$nextTick(() => { const b = document.querySelector('.ask-dlg .ask-ok'); if (b) b.focus(); }); });
    },
    askDone(v) { const d = this.askDlg; this.askDlg = null; if (d) d.res(v); },
    say(msg, kind = 'ok', big = false) {
      this.toast = { msg: String(msg).replace(/^[✓ℹ⚠]\s*/, ''), kind, big };   // 前面的符號改由圖標顯示
      clearTimeout(this._t);
      this._t = setTimeout(() => { this.toast = null; }, big ? (String(msg).includes('\n') ? 6500 : 3200) : kind === 'err' ? 6500 : 2200);
    },
    enqueue(fn) {
      this.q_ = this.q_.then(fn).catch(async e => {
        if (e.conflict) { this.say('這場已被其他人更新，已重新載入最新內容', 'err'); await this.loadEvent(this.curId); }
        else this.say(e.message, 'err');
      });
      return this.q_;
    },
    async login() {
      try {
        await this.api('POST', '/api/login', { password: this.loginPw });
        this.auth = await this.api('GET', '/api/auth'); this.setGuild(this.auth.guild_name); this.loginPw = ''; this.loginErr = '';
        await this.loadAll();
      } catch (e) { this.loginErr = e.message; }
    },
    async loadAll() {
      const meta = await this.api('GET', '/api/meta');
      this.statuses = meta.statuses; this.rules = meta.rules; this.template = meta.template; this.TL = { templates: meta.templates, template_defaults: meta.template_defaults };
      this.classes = meta.classes;
      this.groups = meta.groups || { enabled: false, guilds: [], clubs: [] };
      this.applyPoolPrefs(meta.pool_prefs);
      const m = await this.api('GET', '/api/members');
      this.members = m.members;
      try { this.support = await this.api('GET', '/api/support'); } catch (e) { /* 感謝名單讀不到就不顯示 */ }
      await this.loadEvents();
      if (this.curId) await this.loadEvent(this.curId);
    },
    // ---------- 操作導覽(依身分顯示不同流程;只存在這個瀏覽器,看過就不再自動跳出) ----------
    tourKey() { return 'nsh.tour.v1:' + (this.multi ? ((this.auth.user && this.auth.user.id) || '') + ':' + (this.auth.guild_id || '') : 'single'); },
    tourSeen() { try { return !!localStorage.getItem(this.tourKey()); } catch (e) { return false; } },
    tourBuild() {
      const has = id => this.visibleTabs.some(t => t.id === id && !t.locked);
      const owner = !this.multi || this.auth.role === 'owner';
      const lv = { 2: '你可以修改。', 1: '你只能查看。' };
      const S = [];
      if (owner) {
        S.push({ title: '歡迎使用塵煙似夢' + (this.guild ? '・' + this.guild : ''), text: '幫主的設定流程大約 2 分鐘，跟著做就能開始排表。隨時可以按右上角的「? 導覽」重看。' });
        if (has('roster')) {
          S.push({ sel: '[data-tour=tab-roster]', tap: true, title: '① 先到「名冊」分頁', text: '成員名單在上方的「名冊」分頁。請點一下亮起的「名冊」（或按「下一步」，我帶你過去）。' });
          S.push({ tab: 'roster', sel: '[data-tour=roster-import]', title: '① 在名冊頁按「匯入名冊」', text: '載入填好的 Excel（可先下載空白範本），或從試算表複製「名字、主職」貼上，就能一次建立所有成員。會先預覽，確認後才寫入。' });
        }
        if (has('board')) {
          S.push({ sel: '[data-tour=tab-board]', tap: true, title: '② 先到「排表」分頁', text: '排表在上方的「排表」分頁。請點一下亮起的「排表」（或按「下一步」，我帶你過去）。' });
          S.push({ tab: 'board', sel: '[data-tour=new-event]', title: '② 在排表頁按「新增場次」', text: '按這個按鈕建立約戰或幫戰，再把左側名單的人拖進位置，就完成排表。' });
          S.push({ tab: 'board', sel: '[data-tour=sync-leave]', title: '③ 同步請假', text: '成員在 Discord 投票請假後，按這裡讓機器人自動讀投票、帶入請假名單。第一次要填一次「請假頻道」ID；不確定投票怎麼建立，視窗裡有教學。' });
        }
        if (has('lineup')) S.push({ sel: '[data-tour=tab-lineup]', tap: true, title: '④ 調整陣容', text: '點上方的「陣容」分頁。約戰、幫戰使用的隊伍與位置範本在那裡設定，新增場次時會自動套用。' });
        if (has('access')) S.push({ sel: '[data-tour=tab-access]', tap: true, title: '⑤ 邀請幹部與成員', text: '點上方的「權限」分頁，在那裡產生邀請碼傳給幹部或成員，可以決定對方每一頁是「看」還是「改」。幫會名稱也在那裡改。' });
        const extra = { settle: '場次結算：每場結束後標記出席、遲到、未到。', month: '月結算：自動算每月出席率與福利點數。', draw: '抽獎：依資格名單進行直播抽獎。', rules: '規則：調整加分與扣點的數值。' };
        const on = Object.keys(extra).filter(has);
        if (on.length) S.push({ title: '已開通的進階功能', text: on.map(k => extra[k]).join('\n') });
        const lk = this.visibleTabs.find(t => t.locked);
        if (this.multi && lk) S.push({ sel: `[data-tour=tab-${lk.id}]`, tap: true, title: '更多進階功能', text: '帶鎖頭的分頁是進階功能，點一下可以看介紹和示範資料（抽獎還有動畫示範）。想使用請聯絡平台管理員，也可以先申請試用 7 天。' });
      } else {
        S.push({ title: '歡迎使用塵煙似夢' + (this.guild ? '・' + this.guild : ''), text: '簡單帶你認識你能使用的頁面。隨時可以按右上角的「? 導覽」重看。' });
        const names = { board: '排表：看每場的安排與請假名單。', lineup: '陣容：各場次使用的隊伍與位置範本。', roster: '名冊：幫會成員與職業。', settle: '場次結算：每場的出席紀錄。', month: '月結算：每月出席率與福利點數。', draw: '抽獎：抽獎名單與結果。', rules: '規則：加分與扣點的數值。' };
        this.visibleTabs.filter(t => names[t.id]).forEach(t => S.push({ sel: `[data-tour=tab-${t.id}]`, title: t.name, text: names[t.id] + (lv[this.levelOf(t.id)] || '') }));
      }
      S.push({ title: '開始吧！', text: '如果有問題，可以隨時按右上角的「? 導覽」重看，或直接問幫主。' });
      return S;
    },
    startTour(force) {
      if (this.tour.on) return;
      if (!force && (this.tourSeen() || (this.multi && !this.auth.ok))) return;
      const steps = this.tourBuild();
      setTimeout(() => { this.tour = { on: true, i: 0, steps, rect: null, pos: {} }; this.tourShow(); }, force ? 0 : 700);
    },
    async tourShow() {
      const st = this.tour.steps[this.tour.i];
      if (st.tab && this.tab !== st.tab) await this.go(st.tab);
      let el = null;
      for (let n = 0; st.sel && n < 12 && !el; n++) { await this.$nextTick(); el = document.querySelector(st.sel); if (!el) await new Promise(r => setTimeout(r, 80)); }
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 30)); }
      this.tourPlace(el);
    },
    tourPlace(el) {
      if (!this.tour.on) return;
      const W = window.innerWidth, H = window.innerHeight, cw = Math.min(340, W * 0.92);
      if (!el) { this.tour.rect = null; this.tour.pos = { left: (W - cw) / 2 + 'px', top: Math.max(40, H * 0.3) + 'px', width: cw + 'px' }; return; }
      const r = el.getBoundingClientRect(), pad = 6;
      this.tour.rect = { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
      const below = r.bottom + 16 + 190 < H;
      const left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), W - cw - 12);
      this.tour.pos = { left: left + 'px', width: cw + 'px', ...(below ? { top: r.bottom + 16 + 'px' } : { bottom: H - r.top + 16 + 'px' }) };
    },
    tourMaskClick(e) {   // 「請點一下亮起的分頁」的步驟:點到亮起區域就真的點下去,並前進到下一步
      const st = this.tour.steps[this.tour.i], r = this.tour.rect;
      if (!st || !st.tap || !r) return;
      if (e.clientX < r.left || e.clientX > r.left + r.width || e.clientY < r.top || e.clientY > r.top + r.height) return;
      const el = document.querySelector(st.sel); if (el) el.click();
      this.tourStep(1);
    },
    tourStep(d) {
      const i = this.tour.i + d;
      if (i >= this.tour.steps.length) { this.endTour(); return; }
      if (i < 0) return;
      this.tour.i = i; this.tourShow();
    },
    endTour() {
      this.tour.on = false;
      try { localStorage.setItem(this.tourKey(), '1'); } catch (e) { /* 無痕模式存不了,下次會再顯示,不影響使用 */ }
    },
    setBtKind() { try { localStorage.setItem('nsh.btKind', this.btKind); } catch (e) { /* 存不了就下次預設 */ } this.btLoadRecent(); },
    setBtWarnOff() { try { localStorage.setItem('nsh.btWarnOff', this.btWarnOff ? '1' : '0'); } catch (e) { /* 存不了就下次預設顯示 */ } },
    setSxMin(v) { this.sxMin = v; try { localStorage.setItem('nsh.sx.min', v ? '1' : '0'); } catch (e) { /* 存不了就下次預設 */ } },
    async openSupport(tab) {
      this.supportTab = tab;
      if (!this.sp.guildName) this.sp.guildName = this.auth.guild_name || '';
      try { this.support = await this.api('GET', '/api/support'); } catch (e) { /* 讀不到就維持「待設定」 */ }
    },
    // 署名裡的裝飾符號(꧁꧂、特殊字體)字形很大,會把行撐高或壓到旁邊的字:切出來讓畫面用小字顯示;一般中英數、日韓文、常用標點不動
    nameParts(n) { return String(n).split(/([^ -~ -ɏ -⁯　-ヿ㐀-鿿豈-﫿＀-￯가-힯]+)/u).filter(Boolean).map(t => ({ t, odd: /[^ -~ -ɏ -⁯　-ヿ㐀-鿿豈-﫿＀-￯가-힯]/u.test(t) })); },
    annTime(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('sv-SE', { timeZone: 'Asia/Taipei' }); },   // 伺服器存 UTC,畫面一律顯示台灣時間
    // 沒看過的公告預設展開,看過的預設縮起來(只留標題和日期),點標題可切換
    annIsOpen(a) { return a.id in this.annExp ? this.annExp[a.id] : a.id > this.annSeen; },
    annAdmToggle(a) { this.annAdmExp = { ...this.annAdmExp, [a.id]: !this.annAdmExp[a.id] }; },   // 平台管理的公告列表:預設全部收起
    annAdmAll(on) { this.annAdmExp = Object.fromEntries(this.annList.map(a => [a.id, on])); },
    annToggle(a) { this.annExp = { ...this.annExp, [a.id]: !this.annIsOpen(a) }; },
    // 新版提醒:頁面開著很久(或重開電腦後還原分頁)時,畫面程式可能是舊版;定時與切回分頁時問伺服器版本,不一樣就提示重新整理
    startVersionWatch() {
      const meta = document.querySelector('meta[name="ui-version"]');
      const mine = meta ? meta.content : '';
      if (!mine || mine.startsWith('__') || this._verWatch) return;
      this._verWatch = true;
      const check = () => this.checkVersion();
      setInterval(check, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      window.addEventListener('focus', check);
    },
    async checkVersion() {   // 問伺服器畫面版本;和這個頁面載入時的不同就標記有新版(回傳 true)。網路不通當成沒新版,不擋操作
      if (this.newVersion) return true;
      const meta = document.querySelector('meta[name="ui-version"]');
      const mine = meta ? meta.content : '';
      if (!mine || mine.startsWith('__')) return false;
      try {
        const r = await fetch('/healthz', { cache: 'no-store' });
        const d = await r.json();
        if (d && d.ui && d.ui !== mine) this.newVersion = true;
      } catch (e) { /* 網路不通就下次再查 */ }
      return this.newVersion;
    },
    async reloadNow() { try { await this.q_; } catch (e) { /* 存檔錯誤已提示過 */ } location.reload(); },   // 等還在送出的存檔完成再重新整理,剛排的人不會不見
    startPush() {   // 即時推播:站長發布公告時,伺服器通知所有開著頁面的人更新紅點(只在多幫會模式、已登入、非訪客時啟用)
      if (this._es || !window.EventSource || !this.multi || !this.auth || !this.auth.ok || this.auth.demo) return;
      const es = new EventSource('/api/me/events');
      es.onmessage = () => this.pollAnnounce(true);
      es.onopen = () => this.pollAnnounce(true);   // 連上(含斷線重連)時補查一次,不漏掉斷線期間發的公告
      this._es = es;
    },
    async pollAnnounce(force = false) {   // 悄悄問一次有沒有新公告,只更新喇叭的紅點數字;不碰其他畫面狀態,失敗也不吭聲
      if (!this.auth || !this.auth.ok || this.annOpen) return;
      if (!force && Date.now() - (this._annPollAt || 0) < 60000) return;
      this._annPollAt = Date.now();
      try {
        const r = await fetch('/api/auth');
        if (!r.ok) return;
        const a = await r.json();
        if (a && a.ok && typeof a.announce_unread === 'number') this.auth.announce_unread = a.announce_unread;
      } catch (e) { /* 網路不通就等下一次 */ }
    },
    // 新公告浮動卡片:有未讀公告時,在喇叭下方浮出最新一則的標題;按「知道了」或「查看」才算已讀
    async loadAnnCard() {
      const n = this.auth && this.auth.announce_unread;
      if (!n || !this.auth.ok || this.annOpen || this.auth.demo) { this.annCard = null; return; }
      try {
        const r = await this.api('GET', '/api/me/announcements');
        const latest = r.items.find(a => a.id > r.last_seen);
        this.annCard = latest ? { id: latest.id, title: latest.title, more: Math.max(0, n - 1) } : null;
      } catch (e) { /* 讀不到就只顯示紅點 */ }
    },
    async dismissAnnCard() {
      this.annCard = null;
      try { await this.api('POST', '/api/me/announcements/seen'); this.auth.announce_unread = 0; } catch (e) { /* 忽略 */ }
    },
    async openAnnounce() {
      this.annCard = null;
      this.annOpen = true; this.annExp = {};
      try {
        const r = await this.api('GET', '/api/me/announcements'); this.annList = r.items; this.annSeen = r.last_seen;
        if (this.auth.announce_unread) { await this.api('POST', '/api/me/announcements/seen'); this.auth.announce_unread = 0; }
      } catch (e) { this.say(e.message, 'err'); }
    },
    async loadAnnAdmin() { try { this.annList = (await this.api('GET', '/api/me/announcements')).items; } catch (e) { this.say(e.message, 'err'); } },
    async postAnnounce() {
      this.annNew.busy = true;
      try { await this.api('POST', '/api/admin/announcements', { title: this.annNew.title, body: this.annNew.body }); this.annNew.title = ''; this.annNew.body = ''; await this.loadAnnAdmin(); this.say('已發布公告'); }
      catch (e) { this.say(e.message, 'err'); }
      this.annNew.busy = false;
    },
    editAnnounce(a) { this.annEdit = { id: a.id, title: a.title, body: a.body, busy: false }; this.annAdmExp = { ...this.annAdmExp, [a.id]: true }; },
    async saveAnnounce() {   // 修改已發布的公告:存在原本那則上,不會再提醒大家一次
      const d = this.annEdit; d.busy = true;
      try { await this.api('PUT', `/api/admin/announcements/${d.id}`, { title: d.title, body: d.body }); this.annEdit = null; await this.loadAnnAdmin(); this.say('已修改公告'); }
      catch (e) { this.say(e.message, 'err'); d.busy = false; }
    },
    async deleteAnnounce(a) {
      if (!(await this.ask(`確定刪除公告「${a.title}」？`))) return;
      try { await this.api('DELETE', `/api/admin/announcements/${a.id}`); await this.loadAnnAdmin(); } catch (e) { this.say(e.message, 'err'); }
    },
    async openInbox() {
      this.inboxOpen = true;
      try {
        this.fbMine = (await this.api('GET', '/api/me/feedback')).items;
        if (this.auth.feedback_unread) { await this.api('POST', '/api/me/feedback/seen'); this.auth.feedback_unread = 0; }
      } catch (e) { this.say(e.message, 'err'); }
    },
    async paySponsor() {
      if (this.sp.busy) return;
      const amount = this.sp.amount;
      if (!Number.isInteger(amount) || amount < this.support.min_amount || amount > this.support.max_amount) { this.say(`金額請填 ${this.support.min_amount} ~ ${this.support.max_amount} 之間的整數`, 'err'); return; }
      this.sp.busy = true;
      try {
        const r = await this.api('POST', '/api/me/sponsor', { amount, display: this.sp.display, nickname: this.sp.display === 'guild' ? this.sp.guildName : this.sp.nickname, message: this.sp.message, public: this.sp.display !== 'anon' && this.sp.pub });
        const form = document.createElement('form');
        form.method = 'POST'; form.action = r.action;
        for (const [k, v] of Object.entries(r.fields)) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; form.appendChild(i); }
        document.body.appendChild(form); form.submit();   // 跳轉到綠界付款頁
      } catch (e) { this.say(e.message, 'err'); this.sp.busy = false; }
    },
    async sponsorPublic(s, on) { try { await this.api('PUT', `/api/admin/sponsors/${s.trade_no}/public`, { public: on }); await this.loadSponsors(); this.say(on ? '已列入感謝名單' : '已移出感謝名單'); } catch (e) { this.say(e.message, 'err'); } },
    async sponsorDelete(s) {
      if (!(await this.ask(`刪除這筆未付款的 NT$ ${s.amount} 訂單？`))) return;
      try { await this.api('DELETE', `/api/admin/sponsors/${s.trade_no}`); await this.loadSponsors(); this.say('已刪除'); } catch (e) { this.say(e.message, 'err'); }
    },
    async loadBattleUsage() { try { this.bu = await this.api('GET', '/api/admin/battle-usage'); } catch (e) { this.say(e.message, 'err'); } },
    async loadSponsors() { try { this.spList = await this.api('GET', '/api/admin/sponsors'); } catch (e) { this.say(e.message, 'err'); } },
    async sendReply(f, text) {
      const t = (text || this.reply[f.id] || '').trim();
      if (!t) return;
      try { await this.api('PUT', `/api/admin/feedback/${f.id}/reply`, { reply: t }); if (!text) this.reply[f.id] = ''; await this.loadFeedback(); this.say('已回覆'); } catch (e) { this.say(e.message, 'err'); }
    },
    async sendFeedback() {
      if (this.fb.busy) return;
      this.fb.busy = true;
      try { await this.api('POST', '/api/me/feedback', { kind: this.fb.kind, body: this.fb.body }); this.fb.body = ''; this.supportTab = ''; this.say('收到了，多謝大俠指點！站長回覆會出現在 ✉ 站內訊息'); }
      catch (e) { this.say(e.message, 'err'); }
      this.fb.busy = false;
    },
    async loadFeedback() { try { this.fbList = (await this.api('GET', '/api/admin/feedback')).items; if (!this.fbCur && this.fbShown.length) this.fbSel = this.fbShown[0].id; } catch (e) { this.say(e.message, 'err'); } },
    async feedbackClose(f) { try { await this.api('PUT', `/api/admin/feedback/${f.id}/close`); await this.loadFeedback(); this.loadSponsors(); } catch (e) { this.say(e.message, 'err'); } },
    stickerKey,
    msgPreview(b) { return stickerKey(b) ? '[貼圖]' : b; },
    async sendMine(f, text) {
      const t = (text || this.mineMsg[f.id] || '').trim();
      if (!t) return;
      try { await this.api('POST', `/api/me/feedback/${f.id}/msg`, { body: t }); if (!text) this.mineMsg[f.id] = ''; this.fbMine = (await this.api('GET', '/api/me/feedback')).items; } catch (e) { this.say(e.message, 'err'); }
    },
    async feedbackDel(f) { if (!(await this.ask('刪除這則意見？'))) return; try { await this.api('DELETE', `/api/admin/feedback/${f.id}`); await this.loadFeedback(); } catch (e) { this.say(e.message, 'err'); } },
    // ---------- 多幫會:登入後選擇/申請/加入、審核、成員權限 ----------
    async refreshAuth() { this.auth = await this.api('GET', '/api/auth'); this.authAt = Date.now(); this.startPush(); },
    async enterGuild(id) {
      try {
        await this.api('POST', '/api/guilds/select', { guild_id: id });
        await this.refreshAuth(); this.onb.show = false; this.setGuild(this.auth.guild_name);
        this.members = []; this.events = []; this.ev = null; this.curId = null; this.tab = 'board';
        await this.loadAll(); this.fixTab();
      } catch (e) { this.say(e.message, 'err'); }
    },
    fixTab() { if (this.multi && this.levelOf(this.tab) < 1 && this.visibleTabs.length) this.tab = this.visibleTabs[0].id; },
    pickServer() {   // 從清單選伺服器:自動帶入伺服器 ID,幫會名稱空白時也一起帶入伺服器名稱
      const v = this.onb.pick; this.onb.err = '';
      if (v === 'other') { this.onb.other = true; this.onb.dgid = ''; return; }
      this.onb.other = false; this.onb.dgid = v;
      const s = (this.auth.servers || []).find(x => x.id === v);
      if (s && s.name && !this.onb.name.trim()) this.onb.name = s.name.slice(0, 20);
    },
    async applyGuild() {
      if (this.onb.busy) return;
      this.onb.busy = true; this.onb.err = '';
      try {
        await this.api('POST', '/api/guilds/apply', { name: this.onb.name, discord_guild_id: this.onb.dgid });
        this.onb.name = ''; this.onb.dgid = ''; this.onb.pick = ''; this.onb.other = false;
        await this.refreshAuth(); this.say('已送出申請，審核通過後就能使用', 'ok', true);
      } catch (e) { this.onb.err = e.message; } finally { this.onb.busy = false; }   // 錯誤固定顯示在按鈕下方,不是只閃一下的提示
    },
    async joinGuild() {
      if (this.onb.busy) return;
      this.onb.busy = true; this.onb.jerr = '';
      try {
        const r = await this.api('POST', '/api/guilds/join', { code: this.onb.code });
        this.onb.code = ''; await this.refreshAuth();
        if (r.member_status === 'pending') { this.say(`已送出加入「${r.name}」的申請，等幫主核准後就能進入`, 'ok', true); return; }
        this.say(`已加入「${r.name}」`);
        if (this.auth.guild_id === r.id) { this.onb.show = false; this.setGuild(this.auth.guild_name); await this.loadAll(); }
      } catch (e) { this.onb.jerr = e.message; } finally { this.onb.busy = false; }   // 錯誤固定顯示在按鈕下方
    },
    owesVideo(id) { return (['準時上場', '遲到', '替補上場'].includes(this.settleAtt[id]) || (this.settleEv && this.settleEv.games === 2 && ['準時上場', '遲到', '替補上場'].includes(this.settleAtt2[id]))) && !(this.settleUp[id] && this.settleUp[id].done); },   // 有上場、但還沒交錄屏的人
    sortMonth(key) {   // 點欄位標題:第一次(數字高到低、名字職業由小到大)→ 第二次反向 → 第三次還原
      const m = this.monthSort, first = (key === 'name' || key === 'cls') ? 'asc' : 'desc';
      if (m.key !== key) { m.key = key; m.dir = first; }
      else if (m.dir === first) m.dir = first === 'asc' ? 'desc' : 'asc';
      else m.key = '';
    },
    sortMark(key) { return this.monthSort.key === key ? (this.monthSort.dir === 'asc' ? ' ▲' : ' ▼') : ' ⇅'; },   // 沒在排序的欄位顯示淡淡的 ⇅,提示可以點
    relogin() { location.href = '/auth/discord/login'; },   // 重新向 Discord 取得伺服器清單(剛加入伺服器時,登入當下的清單是舊的)
    async switchAccount() {   // 換 Discord 帳號:先登出,再到 Discord 的授權畫面(可以按「不是你?」換帳號)
      try { await this.api('POST', '/api/logout'); } catch (e) { /* 忽略 */ }
      location.href = '/auth/discord/login?switch=1';
    },
    async loadObNotes(autoRead = true) {   // 未讀的系統通知(審核結果、功能開啟):「我的幫會」頁一進來就看到;已在幫會裡的人(只有一個幫會的幫主會直接進去)改在頂端橫幅顯示
      this.obNotes = [];
      if (!this.multi || !this.auth.logged_in || this.auth.demo || !this.auth.notice_unread) return;
      try {
        const r = await this.api('GET', '/api/me/feedback?notices=1');
        this.obNotes = r.items.filter(f => f.kind === '系統通知').flatMap(f => f.msgs.filter(m => m.who === 'admin' && !m.seen).map(m => ({ title: f.body, text: m.body })));
        if (this.obNotes.length && autoRead) this.readObNotes(false);   // 顯示出來就算已讀,不用再多按一下(這次畫面上還會留著)
      } catch (e) { /* 讀不到就不顯示 */ }
    },
    async readObNotes(clear = true) { try { await this.api('POST', '/api/me/feedback/seen?system=1'); } catch (e) { /* 忽略 */ } if (clear) this.obNotes = []; },
    dismissBotNote() { this.botNoteOff = '1'; try { localStorage.setItem('nsh.bot.off.' + this.auth.guild_id, '1'); } catch (e) { /* 存不了就下次再提醒 */ } },
    async startDemo() {
      this.demoBusy = true; this.demoErr = '';
      try { await this.api('POST', '/api/demo/start'); location.reload(); }
      catch (e) { this.demoErr = e.message; this.demoBusy = false; }
    },
    async logout() { try { await this.api('POST', '/api/logout'); } catch (e) { /* 忽略 */ } location.reload(); },
    async openSwitch() { this.onb.show = true; this.onb.admin = false; await this.refreshAuth(); },
    async loadAdmin() {
      try { const r = await this.api('GET', '/api/admin/guilds'); this.onb.list = r.guilds; this.onb.sum = r.summary; this.onb.admin = true; this.onb.show = true; this.loadFeedback(); this.loadSponsors(); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async toggleAdminOpen(g) {
      if (this.onb.open === g.id) { this.onb.open = null; return; }
      this.onb.open = g.id; this.onb.openMembers = [];
      try { this.onb.openMembers = (await this.api('GET', `/api/admin/guilds/${g.id}/members`)).members; } catch (e) { this.say(e.message, 'err'); }
    },
    async saveNote(g) { try { await this.api('PUT', `/api/admin/guilds/${g.id}/note`, { note: g.note || '' }); this.say('備註已儲存'); } catch (e) { this.say(e.message, 'err'); } },
    ago(iso) {
      if (!iso) return '尚無資料';
      const d = (Date.now() - new Date(iso).getTime()) / 86400000;
      return d < 1 ? '今天' : d < 2 ? '昨天' : `${Math.floor(d)} 天前`;
    },
    async toggleFeature(g, id, on, el) {
      const fname = (this.optionalPages.find(o => o.id === id) || {}).name || id;
      if (!(await this.ask(`確定${on ? '開通' : '關閉'}「${g.name}」的「${fname}」？`))) { if (el) el.checked = !on; return; }   // 取消:把勾選框還原,不做任何事
      const cur = new Set(g.features || []); on ? cur.add(id) : cur.delete(id);
      try { const r = await this.api('PUT', `/api/admin/guilds/${g.id}/features`, { features: [...cur] }); g.features = r.features; this.say(`「${g.name}」已${on ? '開通' : '關閉'}`); }
      catch (e) { this.say(e.message, 'err'); await this.loadAdmin(); }
    },
    async deleteApplication(g) {
      if (!(await this.ask(`確定刪除「${g.name}」這筆未通過的申請？刪除後無法復原，申請人可以重新申請。`))) return;
      try { await this.api('DELETE', `/api/admin/guilds/${g.id}`); await this.loadAdmin(); this.say('已刪除申請'); } catch (e) { this.say(e.message, 'err'); }
    },
    async adminDo(g, act) {
      const text = { approve: g.status === 'suspended' ? '恢復' : '核准', reject: '拒絕', suspend: '停用' }[act];
      if (act === 'suspend') {   // 停用會讓全幫會變唯讀,要自己打出幫會名稱才會執行,避免誤點
        const t = prompt(`⚠ 停用「${g.name}」${g.sponsor ? '（這是有贊助的幫會！）' : ''}後，全幫會只能看、不能改。\n\n要繼續請輸入幫會名稱：`);
        if (t === null) return;
        if (t.trim() !== g.name) { this.say('名稱不符，沒有停用', 'err'); return; }
      } else if (!(await this.ask(`確定要${text}「${g.name}」？`))) return;
      try { await this.api('POST', `/api/admin/guilds/${g.id}/${act}`, { note: '' }); await this.loadAdmin(); this.say(`已${text}`); } catch (e) { this.say(e.message, 'err'); }
    },
    levelOf(tabId) {
      if (!this.multi) return 2;
      if (tabId === 'locked' || tabId === 'lucky') return 2;   // 快速抽獎不碰幫會資料,所有成員都能用
      if (tabId === 'access') return this.auth.role === 'owner' ? 2 : 0;   // 權限頁只有幫主,不受選配模組影響
      const page = tabId === 'lineup' ? 'template' : tabId;
      return (this.auth.perms || {})[page] ?? 0;
    },
    async toggleGuildSponsor(g, on) {
      try { await this.api('PUT', `/api/admin/guilds/${g.id}/sponsor`, { sponsor: on }); g.sponsor = on ? 1 : 0; if (this.onb.sum) this.onb.sum.sponsors = this.onb.list.filter(x => x.sponsor).length; this.say(`「${g.name}」已${on ? '標為' : '取消'}贊助幫會`); }
      catch (e) { this.say(e.message, 'err'); }
    },
    statusText(s) { return { pending: '待審核', active: '使用中', suspended: '已停用（唯讀）', rejected: '未通過' }[s] || s; },
    async loadAccess() {
      try {
        this.access = await this.api('GET', '/api/access');
        this.accScope = Object.fromEntries(this.access.members.map(m => [m.discord_id, [...((this.access.scopes || {})[m.discord_id] || [])]]));
        if (!Object.keys(this.inv.perms).length) this.applyPreset(this.inv, 'viewer');
      } catch (e) { this.say(e.message, 'err'); }
    },
    applyPreset(target, id) {
      const p = this.access.presets.find(x => x.id === id); if (!p) return;
      target.preset = id; target.perms = { ...p.perms };
    },
    setLevel(perms, page, lv) { perms[page] = lv; },
    permText(perms) {
      const names = Object.fromEntries(((this.access && this.access.pages) || this.auth.pages || []).map(p => [p.id, p.name]));
      if (Object.keys(names).every(k => perms[k] === 2)) return '全部可改';
      const g = lv => Object.keys(names).filter(k => perms[k] === lv).map(k => names[k]).join('、');
      return [g(2) && `改：${g(2)}`, g(1) && `看：${g(1)}`].filter(Boolean).join(';') || '無';
    },
    async newInvite() {
      try { await this.api('POST', '/api/access/invites', { perms: this.inv.perms, uses: +this.inv.uses || 1, days: +this.inv.days || 7 }); await this.loadAccess(); this.say('已產生邀請碼'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async delInvite(c) { await this.api('DELETE', `/api/access/invites/${c}`); await this.loadAccess(); },
    async savePerms(m) {
      try { await this.api('PUT', `/api/access/members/${m.discord_id}`, { perms: m.perms }); this.say('已更新權限'); await this.refreshAuth(); }
      catch (e) { this.say(e.message, 'err'); }
    },
    accGroups() { return this.access && this.access.groups && this.access.groups.enabled ? [...this.access.groups.guilds, ...this.access.groups.clubs] : []; },
    async saveScopes(m) {
      try { const r = await this.api('PUT', `/api/access/members/${m.discord_id}/scopes`, { scopes: this.accScope[m.discord_id] || [] }); this.accScope[m.discord_id] = [...r.scopes]; this.say(r.scopes.length ? '已限定可管理的組別' : '已改為不受限'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async approveMember(m) { try { await this.api('POST', `/api/access/members/${m.discord_id}/approve`); await this.loadAccess(); await this.refreshAuth(); this.say('已核准'); } catch (e) { this.say(e.message, 'err'); } },
    async removeAccess(m) { if (!(await this.ask(`移除「${m.username || m.discord_id}」的存取權？`))) return; await this.api('DELETE', `/api/access/members/${m.discord_id}`); await this.loadAccess(); },
    copyText(t) { navigator.clipboard && navigator.clipboard.writeText(t); this.say('已複製'); },
    async go(t) {
      this.tab = t;
      if (t === 'access' && this.multi && this.auth.role === 'owner') this.loadAccess();
      if (t === 'board') { await this.loadEvents(); }
      if (t === 'settle') {
        await this.loadEvents();
        if (!this.settleId && this.events.length) {
          const pending = this.events.find(e => !e.settled) || this.events[0];
          this.settleId = pending.id;
        }
        if (this.settleId) await this.loadSettle();
      }
      if (t === 'month') {
        if (this.events.length && !this._ymSet) { this.ym = this.events[0].date.slice(0, 7); this._ymSet = true; }
        await this.loadMonth();
      }
      if (t === 'draw') await this.loadDraws();
      if (t === 'battle') await this.loadBattles();
      if (t === 'roster') { const m = await this.api('GET', '/api/members'); this.members = m.members; try { this.groups = await this.api('GET', '/api/groups'); } catch (e) { /* 讀不到就維持原樣 */ } }
      if (t === 'videos') await this.loadVids();
      if (t === 'lineup') { const meta = await this.api('GET', '/api/meta'); this.TL = { templates: meta.templates, template_defaults: meta.template_defaults }; if (this.tpIdx >= this.TL.templates.length) this.tpIdx = 0; }
      if (t === 'rules') {
        const meta = await this.api('GET', '/api/meta'); this.setGuild(meta.guild_name);
        this.rgrp = ''; this.R = JSON.parse(JSON.stringify(meta.rules));
        this.groups = meta.groups || this.groups; await this.loadCustomRules();
      }
    },

    // ---------- 場次 ----------
    async loadEvents() {
      this.events = await this.api('GET', '/api/events');
      if (!this.curId || !this.events.find(e => e.id === this.curId)) this.curId = this.events.length ? this.events[0].id : null;
      if (this.settleId && !this.events.find(e => e.id === this.settleId)) this.resetSettle();   // 結算頁記著的場次已被刪除
    },
    resetSettle() { this.settleId = null; this.settleEv = null; this.settleIds = []; this.settleAtt = {}; this.settleAtt2 = {}; this.settleUp = {}; this.subOpen = false; this.vThread = ''; },
    async loadEvent(id) {
      if (!id) { this.ev = null; return; }
      this.ev = await this.api('GET', `/api/events/${id}`);
      if (!this.ev.slot_info) this.ev.slot_info = {};
      if (!this.ev.slot_plan) this.ev.slot_plan = {};
      if (!this.ev.slot_alts) this.ev.slot_alts = {};
      if (!this.ev.pair_ignore) this.ev.pair_ignore = [];
      if (!this.ev.slot_note) this.ev.slot_note = {};
      this.curId = id; this.selected = null; this.focusSlot = null; this.selKey = null; this.saveState = '';
      this.btLoadRecent();
      this.api('GET', `/api/events/${id}/pool-info`).then(r => { if (this.curId === id) this.poolInfo = r; }).catch(() => {});
    },
    openNew() {
      this.ne = { type: '約戰', date: today(), time: '20:00', label: '', copy_from: this.events.length ? this.events[0].id : null, template_id: null,
                  games: 2, rosters: 'one', type2: '約戰', time2: '21:00', label2: '', scope: [] };
      this.neSync(); this.newOpen = true;
    },
    // ---------- 場次的參與組別(多幫管理):空清單 = 全部 ----------
    scopeText(scope) {
      if (!this.gOn || !scope || !scope.length) return '';
      const names = [...this.groups.guilds, ...this.groups.clubs].filter(x => scope.includes(x.id)).map(x => x.name);
      return names.join('+');
    },
    isGuildMember(m) {   // 本幫成員(多幫管理:有幫別、且幫別在場次範圍內;範圍是全部就都算)
      if (!this.gOn) return !m.external;
      if (!m.gid) return false;
      const sc = this.evScope;
      return !sc.length || sc.includes(m.gid);
    },
    isClubMember(m) {   // 俱樂部成員(沒有幫別、只有俱樂部的人;場次範圍有勾特定俱樂部時只算那幾個)
      if (!this.gOn) return this.kindOf(m) === '俱樂部';
      if (m.gid || !m.cid) return false;
      const clubs = this.evScope.filter(id => this.groups.clubs.some(c => c.id === id));
      return !clubs.length || clubs.includes(m.cid);
    },
    benchable(m) {   // 匯出圖的候補要不要列這個人:幫戰只列幫會成員;約戰、龍虎領地戰照「幫會成員/俱樂部」兩個勾選
      if (!this.benchClubOpt) return this.isGuildMember(m);
      return (this.shareOpts.guild && this.isGuildMember(m)) || (this.shareOpts.club && this.isClubMember(m));
    },
    inScope(m, scope) {   // 這個人在這個場次(預設目前場次)的參與範圍內嗎?
      const sc = scope || this.evScope;
      return !sc.length || sc.includes(m.gid) || sc.includes(m.cid);
    },
    neScopeDefault() {   // 換場次類型時的預設:約戰 = 全部,幫戰/龍虎領地戰 = 第一個幫
      this.ne.scope = this.ne.type === '約戰' || !this.groups.guilds.length ? [] : [this.groups.guilds[0].id];
    },
    // ---------- 候補名單設定(幫主設定預設勾選與要顯示的選項,全幫會共用) ----------
    applyPoolPrefs(p) {
      if (!p || !p.on) return;
      this.poolPrefs = { on: { ...p.on }, hide: [...(p.hide || [])] };
      for (const k of Object.keys(p.on)) this[k] = !!p.on[k];
    },
    poolHide(k) { return this.poolPrefs.hide.includes(k); },
    openPoolPrefs() { this.poolSet = { on: { ...this.poolPrefs.on }, hide: [...this.poolPrefs.hide] }; },
    async savePoolPrefs() {
      this.poolSetBusy = true;
      try {
        this.applyPoolPrefs(await this.api('PUT', '/api/pool-prefs', this.poolSet));
        this.poolSet = null; this.say('已儲存候補名單設定');
      } catch (e) { this.say(e.message, 'err'); }
      finally { this.poolSetBusy = false; }
    },
    scopeToggle(list, id) {   // 勾選組別;全部勾滿會在後端視為「全部」
      const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); else list.push(id);
    },
    // 場次時間:「時」「分」分開選,分只有 00/15/30/45;目前的值不在其中(例如 DC 投票讀到 21:40)也保留,不會被改掉
    tPart(t, i) { const p = /^\d{2}:\d{2}$/.test(t || '') ? t.split(':') : ['20', '00']; return p[i]; },
    tSet(t, i, v) { const p = [this.tPart(t, 0), this.tPart(t, 1)]; p[i] = v; return p.join(':'); },
    hourOpts(t) {   // 約戰、幫戰幾乎都在晚上:只列 18～23 點;目前的值在別的時段(例如 15 點)也保留
      const list = ['18', '19', '20', '21', '22', '23'], h = this.tPart(t, 0);
      return list.includes(h) ? list : [h, ...list].sort();
    },
    minOpts(t) { const list = ['00', '15', '30', '45'], m = this.tPart(t, 1); return list.includes(m) ? list : [...list, m].sort(); },   // 分:每 15 分鐘
    hourLabel(h) {   // 20 → 晚上 8 點
      const n = +h, part = n < 5 ? '凌晨' : n < 12 ? '早上' : n < 13 ? '中午' : n < 18 ? '下午' : '晚上';
      return `${part} ${n % 12 === 0 ? 12 : n % 12} 點`;
    },
    clsRank(c) { const i = this.classes.indexOf(c); return i < 0 ? 99 : i; },
    openClsOrder() { this.clsOrd = [...this.classes]; },
    clsOver(i) {   // 拖拉經過哪一列,被拖的職業就移到那個位置
      const a = this.clsOrd, from = a.indexOf(this.clsDrag);
      if (from < 0 || from === i) return;
      a.splice(i, 0, a.splice(from, 1)[0]); this.clsOrd = [...a];
    },
    clsMove(i, d) { const a = this.clsOrd; [a[i], a[i + d]] = [a[i + d], a[i]]; this.clsOrd = [...a]; },
    async saveClsOrder() {
      this.clsBusy = true;
      try { const r = await this.api('PUT', '/api/class-order', { order: this.clsOrd }); this.classes = r.classes; this.clsOrd = null; this.say('已更新職業順序'); }
      catch (e) { this.say(e.message, 'err'); }
      this.clsBusy = false;
    },
    // 排表頁「存成陣容」:把這場的隊伍、每格預設職業/備註/技能/絕技和人員存成一套陣容(新增或覆蓋)
    async openSaveTpl() {
      try { const meta = await this.api('GET', '/api/meta'); this.TL = { templates: meta.templates, template_defaults: meta.template_defaults }; }
      catch (e) { return this.say(e.message, 'err'); }
      const e = this.ev;
      this.saveTpl = { target: 'new', name: (e.label || this.evName(e)).slice(0, 20), members: true, def: '' };
    },
    evToTemplate(withMembers) {
      const e = this.ev, per = e.slots_per_team || 6, pos = {};
      for (let ti = 0; ti < e.teams.length; ti++) for (let si = 0; si < per; si++) {
        const k = `${ti}-${si}`, mid = e.slots[k], m = mid != null ? this.memberMap[mid] : null;
        const info = (e.slot_info || {})[k] || {};
        const p = { cls: (e.slot_plan || {})[k] || (m ? m.cls : ''), note: (e.slot_note || {})[k] || '', skill: info.skill || '', ult: info.ult || '' };
        const alts = ((e.slot_alts || {})[k] || []).filter(c => c !== p.cls);
        if (alts.length) p.alts = alts;
        if (withMembers && m) p.member = mid;
        if (p.cls || p.note || p.skill || p.ult || p.member) pos[k] = p;
      }
      return { slots_per_team: per, positions: pos,
               teams: e.teams.map(t => ({ name: t.name, group: t.group || '', kind: t.kind || 'attack', note: t.note || '', role: t.role || '' })) };
    },
    async saveAsTemplate() {
      const d = this.saveTpl, TL = JSON.parse(JSON.stringify(this.TL)), body = this.evToTemplate(d.members);
      let id;
      if (d.target === 'new') {
        if (!d.name.trim()) return this.say('請輸入陣容名稱', 'err');
        if (TL.templates.length >= 20) return this.say('陣容最多 20 套，請先到陣容頁刪掉用不到的', 'err');
        id = 't' + Date.now().toString(36);
        TL.templates.push({ id, name: d.name.trim().slice(0, 20), ...body });
      } else {
        const t = TL.templates.find(x => x.id === d.target); if (!t) return;
        if (!(await this.ask(`用這場的排表覆蓋陣容「${t.name}」？原本的設定會被取代。`))) return;
        Object.assign(t, body); id = t.id;
      }
      if (d.def) TL.template_defaults[d.def] = id;
      this.saveTplBusy = true;
      try { this.TL = await this.api('PUT', '/api/templates', TL); this.saveTpl = null; this.say('已存成陣容，新增場次時可以選它'); }
      catch (e) { this.say(e.message, 'err'); }
      this.saveTplBusy = false;
    },
    pairIgnore(key) { this.ev.pair_ignore = [...new Set([...(this.ev.pair_ignore || []), key])]; this.persist(); },   // 這場忽略這則提醒
    pairIgnoredCount() {   // 這場被忽略、而且現在還成立的提醒有幾則(不成立的不用顯示)
      if (!this.ev || !(this.ev.pair_ignore || []).length) return 0;
      const mm = this.memberMap, team = this.placedMap, ids = Object.keys(team).map(Number), keys = new Set();
      for (const a of ids) {
        const ma = mm[a]; if (!ma) continue;
        for (const b of ids) if (a !== b && mm[b] && ((ma.avoid || []).includes(b) || (mm[b].avoid || []).includes(a)) && team[a] === team[b]) keys.add(`${Math.min(a, b)}-${Math.max(a, b)}`);
        for (const b of (ma.prefer || [])) if (team[b] !== undefined && team[b] !== team[a] && mm[b]) keys.add(`${a}>${b}`);
      }
      return (this.ev.pair_ignore || []).filter(k => keys.has(k)).length;
    },
    pairRestore() { this.ev.pair_ignore = []; this.persist(); this.say('已恢復這場所有配對提醒'); },
    pairOf(ti, si) { const m = this.slotMember(ti, si); return (m && this.pairNotes[m.id]) || []; },
    // 排表時選了一個人:哪一隊有他不要同隊 / 想同隊的人,在隊伍標題旁標出來
    teamPairHint(ti) {
      const s = this.selected && this.memberMap[this.selected]; if (!s) return [];
      const out = [];
      const inTeam = id => this.placedMap[id] === ti && id !== s.id;
      const bad = Object.keys(this.placedMap).map(Number).filter(id => inTeam(id) && ((s.avoid || []).includes(id) || ((this.memberMap[id] || {}).avoid || []).includes(s.id)));
      const want = (s.prefer || []).filter(inTeam);
      if (bad.length) out.push({ kind: 'bad', text: `⚠ 有不要同隊的人：${bad.map(i => this.memberMap[i].name).join('、')}` });
      if (want.length) out.push({ kind: 'want', text: `♡ 有想同隊的人：${want.map(i => (this.memberMap[i] || {}).name).join('、')}` });
      return out;
    },
    openPair(m) { this.pairDlg = { id: m.id, name: m.name, avoid: [...(m.avoid || [])], prefer: [...(m.prefer || [])], q: '', busy: false }; },
    pairToggle(kind, id) {   // 同一個人不會同時在「不要」和「想要」
      const d = this.pairDlg, other = kind === 'avoid' ? 'prefer' : 'avoid';
      const i = d[kind].indexOf(id);
      if (i >= 0) d[kind].splice(i, 1); else { d[kind].push(id); d[other] = d[other].filter(x => x !== id); }
    },
    pairCandidates() {
      const d = this.pairDlg; if (!d) return [];
      const q = d.q.trim();
      return this.activeMembers.filter(m => m.id !== d.id && (!q || m.name.includes(q))).sort((a, b) => this.clsRank(a.cls) - this.clsRank(b.cls) || a.id - b.id);
    },
    pairIncoming(id) { return this.activeMembers.filter(m => (m.avoid || []).includes(id)).map(m => m.name); },   // 別人設了不要跟他同隊
    async savePair() {
      const d = this.pairDlg; d.busy = true;
      try {
        const r = await this.api('PATCH', `/api/members/${d.id}`, { avoid: d.avoid, prefer: d.prefer });
        const i = this.members.findIndex(m => m.id === d.id); if (i >= 0) this.members[i] = r;
        this.pairDlg = null; this.say('已儲存配對規則');
      } catch (e) { this.say(e.message, 'err'); d.busy = false; }
    },
    openEvEdit() { const e = this.ev; this.evEdit = { label: e.label || '', date: e.date, time: e.time || '', games: e.games === 2 ? 2 : 1 }; },
    async saveEvEdit() {
      const d = this.evEdit, e = this.ev;
      this.evEditBusy = true;
      try {
        await this.q_;   // 等排表存完,避免 rev 衝突
        const r = await this.api('PATCH', `/api/events/${e.id}`, { label: d.label, date: d.date, time: d.time, games: d.games, rev: e.rev });
        this.evEdit = null;
        await this.loadEvents(); await this.loadEvent(r.id);
        this.say('已更新場次');
      } catch (err) { this.say(err.message, 'err'); }
      this.evEditBusy = false;
    },
    openScope() { this.scopeDraft = [...this.evScope]; this.scopeOpen = true; },
    async saveScope() {
      try {
        const r = await this.api('PATCH', `/api/events/${this.ev.id}`, { scope: this.scopeDraft, rev: this.ev.rev });
        this.ev.scope = r.scope || []; this.ev.rev = r.rev;
        const row = this.events.find(e => e.id === this.ev.id); if (row) row.scope = this.ev.scope;
        this.scopeOpen = false;
        const out = Object.values(this.ev.slots).filter(id => id != null && this.memberMap[id] && !this.inScope(this.memberMap[id])).length;
        this.say(out ? `已更新範圍。有 ${out} 位已排的人不在範圍內，仍會照常計分` : '已更新參與組別');
      } catch (e) { this.say(e.message, 'err'); }
    },
    // 新增場次「打兩場」時的預設:幫戰雙週是兩場幫戰、單週是一場幫戰 + 一場龍虎領地戰(輪替基準日同後端 BZ_DOUBLE_ANCHOR)
    neSync() {
      const n = this.ne;
      if (n.type === '約戰') { n.type2 = '約戰'; n.rosters = 'one'; return; }
      const days = Math.floor((new Date(n.date + 'T00:00:00') - new Date('2026-11-21T00:00:00')) / 864e5);
      const double = Math.floor(days / 7) % 2 === 0;   // 偶數週=雙週
      if (n.type === '龍虎領地戰') n.type2 = '幫戰';
      else n.type2 = double ? '幫戰' : '龍虎領地戰';
      n.rosters = 'two';   // 幫戰預設兩份名單(龍虎領地戰可以有俱樂部玩家);如果是同一份名單,手動改成「一份」
    },
    async createEvent() {
      try {
        const { games, rosters, type2, time2, label2, ...body } = this.ne;
        body.games = (games === 2 && rosters === 'one') ? 2 : 1;   // 一份名單打兩場 = 一個場次記兩場
        if (body.type === '龍虎領地戰') { body.type = '幫戰'; body.sub = '龍虎領地戰'; }
        const ev = await this.api('POST', '/api/events', body);
        let second = null;
        if (games === 2 && rosters === 'two') {   // 兩份名單 = 建兩個場次
          const yue = type2 === '約戰';   // 約戰兩場是同一個對手、接著打:時間與名稱沿用第一場
          const b2 = { type: type2, date: body.date, time: yue ? body.time : time2, label: yue ? body.label : label2, two_rosters: true, scope: body.scope || [] };
          if (b2.type === '龍虎領地戰') { b2.type = '幫戰'; b2.sub = '龍虎領地戰'; }
          second = await this.api('POST', '/api/events', b2);
        }
        this.newOpen = false; this.curId = ev.id;
        await this.loadEvents(); await this.loadEvent(ev.id);
        this.say(second ? '已新增兩個場次' : body.games === 2 ? '已新增場次（一份名單，算兩場）' : '已新增場次');
      } catch (e) { this.say(e.message, 'err'); }
    },
    hasFeature(id) { return !this.multi || (this.auth.features || []).includes(id); },   // 伺服器已算好哪些可用(沒鎖的一律在內);單機版一律可用
    isPro(id) { return ['battle', 'check', 'auto'].includes(id); },
    needPro(name) { this.say(`「${name}」是月訂功能。要開通請聯絡站長（目前由站長手動開通）`, 'err'); },
    proEnd(g) { return (g.trials || {}).check || ''; },
    proPerm(g) { return ['check', 'auto'].every(x => (g.features || []).includes(x)); },
    async toggleProPerm(g, on, el) {
      if (!(await this.ask(`確定${on ? '永久開通' : '取消永久開通'}「${g.name}」的月訂功能（排表檢查、一鍵建議排表）？`))) { if (el) el.checked = !on; return; }
      const cur = new Set(g.features || []); ['check', 'auto'].forEach(x => on ? cur.add(x) : cur.delete(x));
      try { const r = await this.api('PUT', `/api/admin/guilds/${g.id}/features`, { features: [...cur] }); g.features = r.features; this.say(`「${g.name}」已${on ? '永久開通' : '取消永久開通'}月訂功能`); }
      catch (e) { this.say(e.message, 'err'); await this.loadAdmin(); }
    },
    async pro(g, days) {
      if (days === 0 && !(await this.ask(`確定結束「${g.name}」的月訂？`))) return;
      try { const r = await this.api('PUT', `/api/admin/guilds/${g.id}/pro`, { days }); g.trials = r.trials; this.say(days ? `「${g.name}」月訂到 ${this.proEnd(g)}` : '已結束月訂'); }
      catch (e) { this.say(e.message, 'err'); await this.loadAdmin(); }
    },
    openLocked(id) { this.lockedId = id; this.tab = 'locked'; },
    trialLeft(id) {   // 試用還剩幾天(含今天);不是試用中回傳 0
      const t = (this.auth.trials || {})[id];
      return t ? Math.max(1, Math.round((new Date(t) - new Date(today())) / 864e5) + 1) : 0;
    },
    async trial(g, id, days, until) {   // days 0 且沒有 until = 結束試用;until = 指定到期日(含當天)
      const name = this.optionalPages.find(o => o.id === id).name;
      try {
        const r = await this.api('PUT', `/api/admin/guilds/${g.id}/trial`, { features: [id], days, until: until || '' });
        g.trials = r.trials; this.say(until ? `「${g.name}」${name}開通到 ${until}` : (days ? `「${g.name}」${name}試用 ${days} 天` : '已結束試用'));
      } catch (e) { this.say(e.message, 'err'); await this.loadAdmin(); }
    },
    copyList() {
      return this.events.filter(e => e.id !== this.curId && e.placed > 0);
    },
    copyHasPeople() {
      const e = this.events.find(x => x.id === this.curId);
      return e ? e.placed : 0;
    },
    async openCopy() {
      await this.q_;   // 等排表存完
      try { await this.loadEvents(); } catch (e) { this.say(e.message, 'err'); return; }   // 清單可能是舊的(剛排的人還沒算進去)
      const same = this.copyList().find(e => this.ev && e.type === this.ev.type);
      this.copySrc = (same || this.copyList()[0] || {}).id || null;
      this.copyOpen = true;
    },
    async doCopy() {
      try {
        const r = await this.api('POST', `/api/events/${this.curId}/copy-from`, { source_id: +this.copySrc });
        this.copyOpen = false;
        await this.loadEvents(); await this.loadEvent(this.curId);
        this.say(r.on_leave ? `已複製排表，其中 ${r.on_leave} 人這場請假（位置已標紅框）` : '已複製排表');
      } catch (e) { this.say(e.message, 'err'); }
    },
    pairHint() {
      const e = this.ev;
      if (!e || e.settled || e.pair_choice) return false;
      const mine = this.events.find(x => x.id === e.id);
      if (!mine || mine.placed > 0) return false;   // 已經排過人就不再詢問
      const k = x => [x.time || '', x.id];
      const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
      return this.events.some(x => x.id !== e.id && x.date === e.date && x.type === e.type && (x.sub || '') === (e.sub || '') && before(k(x), k(e)));
    },
    async pairChoose(choice) {
      if (choice === 'single' && !(await this.ask('這一場會被移除，它的請假名單併入同一天的第一場，之後掃描投票也不會再建第二場。確定？'))) return;
      try {
        const r = await this.api('POST', `/api/events/${this.curId}/pair`, { choice });
        await this.loadEvents();
        await this.loadEvent(r.event_id);
        this.say({ copy: '已複製第一場的排表', separate: '好，這一場自己排', single: '已改為這天只用一場' }[choice]);
      } catch (e) { this.say(e.message, 'err'); }
    },
    async deleteEvent() {
      if (!(await this.ask('確定刪除這個場次？排表與結算資料都會一起刪除。'))) return;
      const gone = this.curId;
      await this.api('DELETE', `/api/events/${gone}`);
      this.curId = null; this.ev = null;
      if (this.settleId === gone) this.resetSettle();
      await this.loadEvents(); if (this.curId) await this.loadEvent(this.curId);
    },
    setTeam(idx, field, val) {
      this.ev.teams[idx][field] = val;
      this.enqueue(async () => {
        const r = await this.api('PATCH', `/api/events/${this.curId}`, { teams: this.ev.teams });
        this.ev.rev = r.rev;
      });
    },
    cmdText(group) { const n = this.ev.group_notes || {}; return [n[group], n[group + '#2']].filter(x => x && x.trim()).join('、'); },
    setGroupNote(group, val) {
      this.ev.group_notes = { ...(this.ev.group_notes || {}), [group]: val };
      this.enqueue(async () => {
        const r = await this.api('PATCH', `/api/events/${this.curId}`, { group_notes: this.ev.group_notes });
        this.ev.rev = r.rev;
      });
    },

    // ---------- 排人 ----------
    // 這場是否用副職業:只影響這一場的顯示(職業名稱、顏色、是否符合預設),名冊的主職業不動
    isAlt(m) { return !!(m && m.cls2 && this.ev && (this.ev.alt || []).includes(m.id)); },
    effCls(m) { return this.isAlt(m) ? m.cls2 : m.cls; },
    slotMember(ti, si) { const id = this.ev.slots[`${ti}-${si}`]; if (id === undefined || id === null) return null; const m = this.memberMap[id]; return m ? { ...m, cls: this.effCls(m), alt: this.isAlt(m) } : { id, name: String(id), cls: '' }; },
    setAlt(m, on) { if (this.isAlt(m) !== on) this.toggleAlt(m); },
    toggleAlt(m) {
      const s = new Set(this.ev.alt || []); if (s.has(m.id)) s.delete(m.id); else s.add(m.id);
      this.ev.alt = [...s]; this.persist();
    },
    teamLabel(ti) { return this.ev.teams[ti].name; },
    teamMix(ti) {
      const o = {};
      for (let s = 0; s < (this.ev.slots_per_team || 6); s++) { const m = this.slotMember(ti, s); if (m && m.cls) o[m.cls] = (o[m.cls] || 0) + 1; }
      return o;
    },
    pickPool(m) { this.selected = this.selected === m.id && !this.selKey ? null : m.id; this.selKey = null; },
    clickSlot(ti, si) {
      const key = `${ti}-${si}`; const cur = this.slotMember(ti, si);
      if (this.selected !== null) {
        if (cur && cur.id === this.selected) { this.selected = null; this.selKey = null; return; }
        if (this.selKey) {      // 已點開的是場上的人:點別格只換選取對象、不換位置(要換位置請拖拉,避免誤觸)
          if (cur) { this.selected = cur.id; this.selKey = key; } else { this.selected = null; this.selKey = null; this.focusSlot = key; }
          return;
        }
        this.assign(this.selected, key, this.selKey);
        this.selected = null; this.selKey = null; this.focusSlot = null;
      } else if (cur) { this.selected = cur.id; this.selKey = key; this.focusSlot = null; }
      else this.focusSlot = this.focusSlot === key ? null : key;   // 點空位:候補依這個位置的近期表現排序
    },
    focusTask() {   // 目前點的空位屬於哪種位置(進攻／防守／保鑣)
      if (!this.focusSlot || !this.ev) return '';
      return this.taskOfTeam(+this.focusSlot.split('-')[0]);
    },
    taskOfTeam(ti) {
      const t = this.ev && this.ev.teams[ti]; if (!t) return '';
      return t.role === '保鑣' ? '保鑣' : (t.kind === 'defense' ? '防守' : (t.kind === 'attack' ? '進攻' : ''));
    },
    focusRec(m) { const r = this.btRecent[m.id], t = this.focusTask(); return r && t && r.ct ? r.ct[`${this.effCls(m)}|${t}`] || null : null; },
    assign(mid, key, fromKey) {
      const slots = { ...this.ev.slots };
      if (fromKey === key) return;
      // 技能與絕技屬於「位置」,不跟著人走;只有人的位置在變
      if (fromKey) delete slots[fromKey];
      else Object.keys(slots).forEach(k => { if (slots[k] === mid) delete slots[k]; });
      const other = slots[key];
      if (other !== undefined && fromKey) slots[fromKey] = other;   // 兩個位置互換
      slots[key] = mid;
      this.ev.slots = slots; this.persist();
    },
    // ---------- 拖曳 ----------
    dragFromPool(e, m) {
      this.dnd = { mid: m.id, fromKey: null }; this.selected = null; this.selKey = null;
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(m.id));
    },
    dragFromSlot(e, ti, si) {
      const key = `${ti}-${si}`; const id = this.ev.slots[key]; if (id === undefined) return;
      this.dnd = { mid: id, fromKey: key }; this.selected = null; this.selKey = null;
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(id));
    },
    dragEnd() { this.dnd = null; },
    dropSlot(e, ti, si) {
      e.preventDefault(); const d = this.dnd; this.dnd = null; if (!d) return;
      this.assign(d.mid, `${ti}-${si}`, d.fromKey);
    },
    dropPool(e) {   // 從位置拖回左邊人員池 = 移出
      e.preventDefault(); const d = this.dnd; this.dnd = null;
      if (d && d.fromKey) { const s = { ...this.ev.slots }; delete s[d.fromKey]; this.ev.slots = s; this.persist(); }
    },
    removeSlot(ti, si) {
      const s = { ...this.ev.slots }; delete s[`${ti}-${si}`];
      this.ev.slots = s; this.selected = null; this.selKey = null; this.persist();
    },
    slotInfo(ti, si) { return (this.ev.slot_info || {})[`${ti}-${si}`] || { skill: '', ult: '' }; },
    // 目前選取(或正在拖曳)的人的職業:對應職業的空缺會亮起
    pickCls() {
      const id = this.dnd ? this.dnd.mid : this.selected; const m = id != null ? this.memberMap[id] : null;
      return m ? this.effCls(m) : '';
    },
    slotHint(ti, si) { const p = this.planCls(ti, si), c = this.pickCls(); return !!(p && c && (c === p || this.planAlts(ti, si).includes(c)) && !this.slotMember(ti, si)); },
    planNote(ti, si) { return (this.ev.slot_note || {})[`${ti}-${si}`] || ''; },
    async loadPreset() {
      const t = await this.api('GET', '/api/template-preset');
      this.TL.templates.push(t); this.tpIdx = this.TL.templates.length - 1;
      this.say('已載入新版預設，確認後按「儲存陣容」');
    },
    planCls(ti, si) { return (this.ev.slot_plan || {})[`${ti}-${si}`] || ''; },
    planAlts(ti, si) { return (this.ev.slot_alts || {})[`${ti}-${si}`] || []; },   // 這格其他也可以的職業
    planText(ti, si) { return [this.planCls(ti, si), ...this.planAlts(ti, si)].filter(Boolean).join('/'); },
    // ---------- 一鍵建議排表 ----------
    tierOf(m) { return m && (m.tier === 'main' || m.tier === 'bench') ? m.tier : 'normal'; },
    tierLabel(t) { return { main: '主力', normal: '一般', bench: '候補' }[t] || '一般'; },
    // 排表檢查與一鍵建議排表在伺服器上算(月訂功能,沒開通的幫會後端直接擋);送出畫面上目前(可能還沒存)的排表
    boardDraft() { return { slots: this.ev.slots, alt: this.ev.alt || [], slot_info: this.ev.slot_info || {} }; },
    queueCheck() {
      clearTimeout(this._chkT);
      this._chkT = setTimeout(() => this.loadCheck(), 400);
    },
    async loadCheck() {
      const id = this.curId;
      if (!this.ev || !id || !this.hasFeature('check')) { this.checkItems = []; return; }
      try { const r = await this.api('POST', `/api/events/${id}/check`, this.boardDraft()); if (this.curId === id) this.checkItems = r.items; }
      catch (e) { this.checkItems = []; }
    },
    async openCheck() { clearTimeout(this._chkT); await this.loadCheck(); this.checkOpen = true; },
    async openAuto() {
      try { const v = localStorage.getItem('nsh.autoMode'); if (v === 'fair' || v === 'power') this.autoMode = v; } catch (e) { /* 沒有儲存空間也沒關係 */ }
      this.autoPlan = { picks: [], miss: [] };
      if (await this.buildAuto()) this.autoOpen = true;
    },
    setAutoMode(v) { this.autoMode = v; try { localStorage.setItem('nsh.autoMode', v); } catch (e) { /* 忽略 */ } this.buildAuto(); },
    async buildAuto() {   // 只填空位:跳過請假與已排的人;有預設職業的位置先填,其餘位置用剩下的人(伺服器計算)
      if (!this.ev) return false;
      const id = this.curId;
      try {
        const r = await this.api('POST', `/api/events/${id}/auto`, { ...this.boardDraft(), mode: this.autoMode });
        if (this.curId !== id) return false;
        this.autoPlan = { picks: r.picks.filter(p => this.memberMap[p.mid]).map(p => ({ ...p, m: this.memberMap[p.mid], on: true })), miss: r.miss };
        return true;
      } catch (e) { this.say(e.message, 'err'); return false; }
    },
    autoTag(p) {
      if (this.autoMode === 'power') return this.tierOf(p.m) === 'main' ? '' : this.tierLabel(this.tierOf(p.m));
      return `本月 ${(this.poolInfo.played || {})[p.m.id] || 0} 場`;
    },
    applyAuto() {
      const on = this.autoPlan.picks.filter(p => p.on);
      if (!on.length) { this.autoOpen = false; return; }
      const s = { ...this.ev.slots }; on.forEach(p => { s[`${p.ti}-${p.si}`] = p.m.id; });
      this.ev.slots = s; this.autoOpen = false; this.persist(); this.say(`已填入 ${on.length} 位`);
    },
    jumpSlot(keys) {   // 排表檢查:關掉視窗、捲到第一個有問題的位置並閃一下
      if (!keys || !keys.length) return;
      this.checkOpen = false; this.flashKeys = [...keys];
      this.$nextTick(() => {
        const el = document.querySelector(`[data-slot="${keys[0]}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => { this.flashKeys = []; }, 2500);
      });
    },
    clsMismatch(ti, si) { const m = this.slotMember(ti, si), p = this.planCls(ti, si); return !!(m && p && m.cls && m.cls !== p && !this.planAlts(ti, si).includes(m.cls)); },
    async acceptCls(ti, si) {   // 點「預設 X」標籤:確認後把這一場這個位置的預設職業改成實際排的人的職業(陣容不變)
      const m = this.slotMember(ti, si); if (!m || !m.cls) return;
      if (!(await this.ask(`這格預設是 ${this.planText(ti, si)},${m.name} 是 ${m.cls}。

要把這場這一格改成 ${m.cls} 嗎？
（只改這一場，陣容不變；改了之後這格就不會再提醒）`))) return;
      this.ev.slot_plan = { ...(this.ev.slot_plan || {}), [`${ti}-${si}`]: m.cls };
      const al = { ...(this.ev.slot_alts || {}) }; delete al[`${ti}-${si}`]; this.ev.slot_alts = al;   // 改成實際職業後,其他預設職業就不用了
      this.persist();
    },
    // 陣容頁:模板內每個位置的預設職業/技能/絕技
    pos(ti, si) { if (!this.T.positions) this.T.positions = {}; const k = `${ti}-${si}`; if (!this.T.positions[k]) this.T.positions[k] = { cls: '', skill: '', ult: '', note: '' }; return this.T.positions[k]; },
    // 打字時只更新畫面資料(避免重新整理時把還沒存的字清掉),離開輸入欄(change)時才存檔
    setInfo(ti, si, field, val) {
      const key = `${ti}-${si}`; const i = { ...(this.ev.slot_info || {}) };
      i[key] = { ...(i[key] || { skill: '', ult: '' }), [field]: val };
      this.ev.slot_info = i;
    },
    persist() {
      this.saveState = '儲存中…';
      return this.enqueue(async () => {
        const r = await this.api('PUT', `/api/events/${this.curId}/slots`, { slots: this.ev.slots, slot_info: this.ev.slot_info || {}, alt: this.ev.alt || [], slot_plan: this.ev.slot_plan || {}, slot_alts: this.ev.slot_alts || {}, pair_ignore: this.ev.pair_ignore || [], rev: this.ev.rev });
        this.ev.rev = r.rev; this.ev.status = r.status; this.saveState = '已儲存';
      });
    },
    setGuild(n) { if (n) { this.guild = n; this.guildEdit = n; document.title = '塵煙似夢・' + n; } },
    async saveGuild() {
      try { const r = await this.api('PUT', '/api/guild', { name: this.guildEdit }); this.setGuild(r.guild_name); this.say('幫會名稱已更新'); }
      catch (e) { this.say(e.message, 'err'); }
    },

    // ---------- 錄屏總覽 ----------
    async loadVids() { this.vids = await this.api('GET', '/api/videos' + (this.vym ? `?ym=${this.vym}` : '')); },
    vidRows(e) { const q = this.vq.trim(); return q ? e.rows.filter(r => r.name.includes(q)) : e.rows; },
    vidCount(e) { return e.rows.reduce((s, r) => s + r.urls.length, 0); },

    // ---------- 錄屏收集(Discord 討論串) ----------
    async openVideos(mode) {
      this.vMode = mode; this.vOpen = true; this.vPrev = null; this.vPick = {}; this.vText = '';
      try { this.dsConfigured = (await this.api('GET', '/api/discord/status')).configured; } catch (e) { /* 忽略 */ }
      if (mode === 'bot' && this.vThread.trim()) await this.vRun();
    },
    vKey(e) { return e.author_id || 'n:' + e.author; },
    async vRun() {
      this.vBusy = true;
      try {
        const id = this.settleId;
        if (this.vMode === 'bot') {
          if (this.vThread.trim() !== (this.settleEv.thread_link || '')) { await this.api('PUT', `/api/events/${id}/thread`, { link: this.vThread.trim() }); this.settleEv.thread_link = this.vThread.trim(); }
          this.vPrev = await this.api('POST', `/api/events/${id}/videos/preview`, { link: this.vThread.trim() });
        } else this.vPrev = await this.api('POST', `/api/events/${id}/videos/preview`, { text: this.vText });
        const pick = {};
        this.vPrev.entries.forEach(e => { pick[this.vKey(e)] = e.member_id || e.auto_member_id || ''; });
        this.vPick = pick;
        if (!this.vPrev.entries.length) this.say('沒有找到含網址的訊息', 'err');
      } catch (e) { this.say(e.message, 'err'); }
      this.vBusy = false;
    },
    vInEvent(e) { const id = +this.vPick[this.vKey(e)]; return !!id && this.settleIds.includes(id); },
    vTodo() { return this.vPrev ? this.vPrev.entries.filter(e => this.vPick[this.vKey(e)] && this.vInEvent(e)).length : 0; },
    async vApply() {
      let n = 0, skipped = 0;
      for (const e of this.vPrev.entries) {
        const mid = +this.vPick[this.vKey(e)];
        if (!mid) continue;
        if (!this.settleIds.includes(mid)) { skipped++; continue; }
        const cur = this.settleUp[mid];
        const urls = [...new Set([...(cur.urls || []), ...e.urls])];
        const keep = !!cur.at && (!e.at || cur.at < e.at);   // 已有更早的送出時間就沿用它的準時判定
        this.settleUp[mid] = { done: true, on_time: keep ? cur.on_time : e.on_time, urls, at: keep ? cur.at : e.at };
        n++;
        const pm = this.memberMap[mid];
        if (!e.author_id && !e.member_id && pm && pm.name !== e.author && !(pm.aliases || []).includes(e.author)) {   // 記住這個寫法,下次自動對應
          try { const r = await this.api('PATCH', `/api/members/${mid}`, { aliases: [...(pm.aliases || []), e.author] }); pm.aliases = r.aliases; } catch (x) { /* 忽略 */ }
        }
        if (e.author_id && !e.member_id) { try { await this.api('POST', `/api/members/${mid}/bind-discord`, { discord_id: e.author_id }); } catch (x) { /* 對應失敗不影響錄屏 */ } }
      }
      this.say(`已帶入 ${n} 人的錄屏${skipped ? `,${skipped} 人不在這場名單（已略過）` : ''}，記得按「儲存並標記已結算」`);
      this.vOpen = false;
    },

    // ---------- 錄屏討論串自動掃描 ----------
    async openVidScan() {
      this.vsOpen = true; this.vsScan = null;
      try { this.dsConfigured = (await this.api('GET', '/api/discord/status')).configured; } catch (e) { /* 忽略 */ }
      await new Promise(r => setTimeout(r, 0));
      try { const c = await this.api('GET', '/api/discord/video-channels'); this.vsChannel = c.channel_id || ''; this.vsChannel2 = c.channel_id2 || ''; } catch (e) { /* 忽略 */ }
    },
    async vsSave() {
      try { await this.api('PUT', '/api/discord/video-channels', { channel_id: this.vsChannel.trim(), channel_id2: this.vsChannel2.trim() }); this.say('已儲存錄屏頻道'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    vsUnboundShown() { return this.vsScan ? this.vsScan.unbound.slice(0, this.vsAll ? 9999 : 8) : []; },
    async vsRun() {
      this.vsBusy = true; this.vsAll = false;
      try {
        await this.api('PUT', '/api/discord/video-channels', { channel_id: this.vsChannel.trim(), channel_id2: this.vsChannel2.trim() });
        const r = await this.api('POST', '/api/discord/scan-videos');
        const links = {};
        r.unbound.forEach(u => { links[u.key] = this.vsLinks[u.key] || ''; });
        const thr = {};
        (r.thread_list || []).forEach(t => { thr[t.id] = t.status === 'ignored' ? 0 : (t.event_id ?? ''); });
        this.vsScan = r; this.vsLinks = links; this.vsThr = thr; this.vsThrAll = false;
        if (this.settleId) await this.loadSettle();
        if (!r.unbound.length && !r.errors.length && !r.skipped.length && !r.pending && r.threads) {
          this.vsOpen = false;   // 都處理完了:關掉視窗,只留下提示訊息
          this.say(`✓ 已同步：更新 ${r.events} 場，共 ${r.people} 人次的錄屏`, 'ok', true);
        }
      } catch (e) { this.say(e.message, 'err'); }
      this.vsBusy = false;
    },
    vsThrShown() {   // 待確認的一定列出;其他(自動對到、已確認、不同步)按「全部顯示」才列
      const l = (this.vsScan && this.vsScan.thread_list) || [];
      return this.vsThrAll ? l : l.filter(t => t.status === 'confirm');
    },
    vsThrChanged() {   // 有選場次的待確認討論串,和改過對應的討論串
      return ((this.vsScan && this.vsScan.thread_list) || []).filter(t => {
        const v = this.vsThr[t.id]; if (v === '' || v === undefined) return false;
        return t.status === 'confirm' || (t.status === 'ignored' ? v !== 0 : +v !== t.event_id);
      });
    },
    evShort(e, scope) {   // 場次下拉選單用的短名:日期＋類型＋名稱(名稱最多 8 字,超過用…),免得名字太長把選單與右邊按鈕擠開
      const lab = (e.label || '').length > 8 ? e.label.slice(0, 8) + '…' : (e.label || '');
      const d = this.fmtDate(e.date).replace(new RegExp('^' + new Date().getFullYear() + '/'), '');   // 今年的場次不寫年份,選單才放得下
      return `${d} ${this.evName(e)}${scope && this.scopeText(e.scope) ? ' [' + this.scopeText(e.scope) + ']' : ''}${lab ? ' ' + lab : ''}`;
    },
    vsOptName(o) { return `${this.fmtDate(o.date)} ${this.evName(o)}${o.label ? ' ' + o.label : ''}`; },
    async vsThrSave() {
      const links = {};
      this.vsThrChanged().forEach(t => { links[t.id] = +this.vsThr[t.id]; });
      try { await this.api('POST', '/api/discord/video-threads', { links }); } catch (e) { this.say(e.message, 'err'); return; }
      await this.vsRun();
    },
    async vsBind() {
      const items = this.vsScan.unbound.filter(u => this.vsLinks[u.key]).map(u => ({ discord_id: u.author_id || null, name: u.name, member_id: +this.vsLinks[u.key] }));
      try { await this.api('POST', '/api/discord/video-links', { items }); } catch (e) { this.say(e.message, 'err'); return; }
      await this.vsRun();
    },

    // ---------- Discord 投票同步 ----------
    async openDiscord() {
      this.dsOpen = true;
      try { this.dsConfigured = (await this.api('GET', '/api/discord/status')).configured; } catch (e) { /* 忽略 */ }
      try { const c = await this.api('GET', '/api/discord/channel'); this.dsChannel = c.channel_id || ''; this.dsChannelBz = c.bangzhan_channel_id || ''; } catch (e) { /* 忽略 */ }
      this.dsGuide = !(this.dsChannel || this.dsChannelBz);   // 設定過頻道的人把使用說明收起來,第一次用的人才展開
    },
    dsTryRun() {   // 教學的「試試看你的寫法」:交給伺服器用同一套規則解析(停手 0.3 秒才送出)
      clearTimeout(this._tryT);
      const text = this.dsTry.trim();
      if (!text) { this.dsTryRes = null; return; }
      this._tryT = setTimeout(async () => {
        try { this.dsTryRes = await this.api('POST', '/api/discord/parse', { text }); } catch (e) { this.dsTryRes = null; }
      }, 300);
    },
    dsTryText() {
      const r = this.dsTryRes; if (!r) return '';
      if (!r.date) return '看不出日期。請照「月日。對手。時間」的格式寫，例如 11月3。錦月。9點40';
      const wk = '日一二三四五六'[new Date(r.date + 'T00:00:00').getDay()];
      return `✓ 日期 ${r.date.slice(5).replace('-', '/')}（週${wk}）・時間 ${r.time || '沒寫（預設 21:00）'}・對手 ${r.label || '沒寫'}`;
    },
    async dsSaveChannel() {
      try { await this.api('PUT', '/api/discord/channel', { channel_id: this.dsChannel.trim(), bangzhan_channel_id: this.dsChannelBz.trim() }); this.say('已儲存請假頻道'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async dsScanRun() {   // 第一步:只找投票,列給幫主確認,不寫入
      if (!this.curId) { this.say('請先打開要同步的那一場', 'err'); return; }
      this.dsScanBusy = true; this.dsUnboundAll = false; this.dsScan = null; this.dsScanPrev = null; this.dsScanAsk = false;
      try {
        await this.api('PUT', '/api/discord/channel', { channel_id: this.dsChannel.trim(), bangzhan_channel_id: this.dsChannelBz.trim() });
        const r = await this.api('POST', '/api/discord/scan', { event_id: this.curId });
        const pick = {};
        (r.preview || []).forEach(x => { pick[x.message_id + ':' + x.answer_id] = false; });   // 一律由幫主自己勾選要同步哪個投票
        this.dsScanPrev = r; this.dsScanPick = pick; this.dsScanAsk = (r.preview || []).length > 0;
        if (!(r.preview || []).length) this.say([...r.errors.map(e => '⚠ ' + e), ...r.notes.map(n => 'ℹ ' + n)].join('\n') || '沒有找到投票', r.errors.length ? 'err' : 'info', true);
      } catch (e) { this.say(e.message, 'err'); }
      this.dsScanBusy = false;
    },
    async dsScanConfirm() {   // 第二步:幫主確認過的選項才同步
      const picks = (this.dsScanPrev.preview || []).filter(x => this.dsScanPick[x.message_id + ':' + x.answer_id]).map(x => ({ message_id: x.message_id, answer_id: x.answer_id }));
      if (!picks.length) { this.say('請至少勾選一個要同步的選項', 'err'); return; }
      this.dsScanAsk = false; this.dsScanBusy = true;
      try {
        const r = await this.api('POST', '/api/discord/scan', { event_id: this.curId, picks });
        const links = {};
        r.unbound.forEach(v => { links[v.id] = this.dsScanLinks[v.id] || v.auto_member_id || ''; });
        this.dsScan = r; this.dsScanLinks = links;
        await this.loadEvents();
        if (this.curId) await this.loadEvent(this.curId);
        if (!r.unbound.length && !r.errors.length) {
          this.dsOpen = false;   // 都處理完了:關掉視窗,只留下提示訊息
          this.say([`✓ 已同步這一場：${r.leaves} 人請假`, ...r.notes.map(n => 'ℹ ' + n)].join('\n'), 'ok', true);
        }
      } catch (e) { this.say(e.message, 'err'); }
      this.dsScanBusy = false;
    },
    dsUnboundShown() { return this.dsScan ? this.dsScan.unbound.slice(0, this.dsUnboundAll ? 9999 : 8) : []; },   // 對不上名冊的人太多時先顯示前 8 位
    async dsScanBind() {
      const links = {};
      Object.entries(this.dsScanLinks).forEach(([k, v]) => { if (v) links[k] = +v; });
      try { await this.api('POST', '/api/discord/links', { links }); } catch (e) { this.say(e.message, 'err'); return; }
      await this.dsScanConfirm();
    },
    async dsLoad() {
      this.dsBusy = true;
      try {
        const poll = await this.api('POST', '/api/discord/poll', { link: this.dsLink.trim() });
        const pick = {}, links = {};
        poll.answers.forEach(a => {
          // 預設套用位置:單一選項的投票 → 目前這場(先新增場次再同步);多選項 → 依日期對上既有場次,否則新增
          let target = 'new';
          if (poll.answers.length === 1 && this.curId) target = this.curId;
          else if (a.event_id) target = a.event_id;
          pick[a.answer_id] = { on: !a.attend, target, date: a.parsed.date || today(), time: a.parsed.time || '21:00',
            label: a.parsed.label || '', type: '約戰', games: 1, rosters: 'one' };
          a.voters.forEach(v => { if (!v.member_id && !(v.id in links)) links[v.id] = v.auto_member_id || ''; });
        });
        this.dsPoll = poll; this.dsPick = pick; this.dsLinks = links;
      } catch (e) { this.say(e.message, 'err'); }
      this.dsBusy = false;
    },
    dsDateWarn(a) {
      const p = this.dsPick[a.answer_id];
      if (!p || !p.on || p.target === 'new' || !a.parsed.date) return false;
      const e = this.events.find(x => x.id === +p.target);
      return !!e && e.date !== a.parsed.date;
    },
    async dsApply() {
      const answers = this.dsPoll.answers.filter(a => this.dsPick[a.answer_id].on).map(a => {
        const p = this.dsPick[a.answer_id];
        return { answer_id: +a.answer_id, date: p.date, time: p.time, label: p.label, type: p.type, games: p.games, rosters: p.rosters, event_id: p.target === 'new' ? null : +p.target, voter_ids: a.voters.map(v => v.id) };
      });
      if (!answers.length) { this.say('沒有選取要套用的場次', 'err'); return; }
      const links = {};
      Object.entries(this.dsLinks).forEach(([k, v]) => { if (v) links[k] = +v; });
      this.dsBusy = true;
      try {
        const r = await this.api('POST', '/api/discord/import', { answers, links });
        const n = r.results.reduce((s, x) => s + x.leaves, 0);
        this.dsOpen = false;   // 同步完成就關掉視窗,結果訊息顯示在畫面中央
        const nEv = new Set(r.results.map(x => x.event_id)).size;
        this.say(`✓ 已同步 ${nEv} 個場次，共 ${n} 人次請假`, 'ok', true);
        await this.loadEvents();
        if (this.curId) await this.loadEvent(this.curId);
      } catch (e) { this.say(e.message, 'err'); }
      this.dsBusy = false;
    },

    openLeave() { this.leaveDraft = [...this.ev.leaves]; this.lq = ''; },
    closeLeave() { this.leaveModal = false; },
    async saveLeaves() {
      await this.enqueue(async () => {
        const r = await this.api('PUT', `/api/events/${this.curId}/leaves`, { leaves: this.leaveDraft });
        this.ev.leaves = r.leaves; this.ev.rev = r.rev;
      });
      this.leaveModal = false; this.say('已更新請假名單');
    },
    // 匯出排表圖:wide = 電腦寬版(橫向),tall = 手機長版(直向、一隊一列、放大輸出)
    posterOrder(ti) { return this.slotsPer; },   // 匯出圖:從缺的位置留在原處、不往上遞補
    posterDate(d) { const m = /^\d{4}-(\d{1,2})-(\d{1,2})/.exec(d || ''); return m ? `${+m[1]}/${+m[2]}` : (d || ''); },   // 匯出圖標題的日期:2026-12-02 → 12/2
    posterCls(ti, si) { const m = this.slotMember(ti, si); return m ? m.cls : this.planCls(ti, si); },   // 從缺的位置顯示該位置預定要補的職業
    posterCols(n) { return n <= 6 ? Math.max(3, n) : Math.ceil(n / 2); },   // 一團一橫排(最多 6 隊一排,超過才對半折成兩排);兩隊的團也用 3 欄寬
    posterColsAll() { return Math.max(3, ...this.teamGroups.map(g => this.posterCols(g.teams.length))); },   // 全部團用同一個欄數,小隊卡片寬度才會一樣;人少的那排留空位
    async ensureLogoPng() {   // html2canvas 畫不出 SVG 圖片,先轉成 PNG(data:)再放進匯出圖
      return;   // 不放 logo
      try {
        const img = new Image(); img.src = 'static/logo.svg'; await img.decode();
        const cv = document.createElement('canvas'); cv.width = cv.height = 256;
        cv.getContext('2d').drawImage(img, 0, 0, 256, 256);
        this.logoPng = cv.toDataURL('image/png');
      } catch (e) { this.logoPng = ''; }
    },
    async renderPoster(mode) {   // 把目前排表畫成圖(canvas)
      this.exportMode = mode;
      await this.ensureLogoPng();
      this.exporting = true;
      await Vue.nextTick();
      try {
        const el = document.getElementById('poster');
        await Promise.all([...el.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));   // 等 logo 載入完
        let scale = mode === 'tall' ? 3 : 2;
        const px = el.offsetWidth * el.offsetHeight * scale * scale;   // 手機瀏覽器的畫布面積有上限(約 1600 萬像素),太大就自動降低倍率
        if (px > 16e6) scale = Math.max(1, Math.floor(Math.sqrt(16e6 / (el.offsetWidth * el.offsetHeight)) * 10) / 10);
        return await html2canvas(el, { backgroundColor: this.shareOpts.light ? '#f7f7f9' : '#11161f', scale });
      } finally { this.exporting = false; }
    },
    posterName(mode) { return `排表_${this.ev.date}_${this.ev.type}_${mode === 'tall' ? '手機長版' : '電腦寬版'}.png`; },
    // 發布後的「貼內容」視窗:預覽排表圖,可直接複製(到 Discord 按 Ctrl+V)或下載
    pClsStyle(m) {   // 匯出圖職業字:深色版用職業色字;淺色版用淡職業色底的橢圓標籤配深一點的同色字(淺色職業在白底上才看得清楚)
      if (!m || !m.cls) return {};
      if (!this.shareOpts.light) return { color: CLS[m.cls] };
      const h = (CLS[m.cls] || '#888888').slice(1), rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
      const dark = rgb.map(v => Math.round(v * 0.5));   // 同色相調深當字色
      return { color: `rgb(${dark.join(',')})`, background: `rgba(${rgb.join(',')}, .36)` };
    },
    saveShareInfo() { try { localStorage.setItem('nsh.shareInfo', this.shareOpts.info ? '1' : '0'); localStorage.setItem('nsh.shareLight', this.shareOpts.light ? '1' : '0'); localStorage.setItem('nsh.shareBold', this.shareOpts.bold ? '1' : '0'); } catch (e) { /* 忽略 */ } },   // 記住「顯示技能/絕技」與底色的選擇
    async openShare(mode = 'wide') {
      this.shareOpen = true; this.shareMode = mode; this.shareUrl = ''; this.shareCanvas = null;
      if (this.shareEvId !== this.ev.id) { this.shareEvId = this.ev.id; this.shareOpts.guild = true; this.shareOpts.club = false; }   // 換場次就回到預設:列幫會成員、不列俱樂部
      // 頁面是更新前開的:舊版畫面程式畫出來的圖可能不對(例如候補名單規則改過),先請他重新整理再匯出
      if (await this.checkVersion()) return;
      try {
        const canvas = await this.renderPoster(mode);
        if (!this.shareOpen) return;
        this.shareCanvas = canvas; this.shareUrl = canvas.toDataURL('image/png');
      } catch (e) { this.shareOpen = false; this.say('產生圖片失敗：' + e.message, 'err'); }
    },
    async copyShare() {
      if (!this.shareCanvas) return;
      try {
        const blob = await new Promise((ok, no) => this.shareCanvas.toBlob(b => b ? ok(b) : no(new Error('無法產生圖片')), 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        this.say('已複製圖片，到 Discord 按 Ctrl+V 貼上');
      } catch (e) { this.say('這個瀏覽器不能直接複製圖片，請改按「下載」', 'err'); }
    },
    downloadShare() {
      if (!this.shareUrl) return;
      const a = document.createElement('a'); a.download = this.posterName(this.shareMode); a.href = this.shareUrl; a.click();
    },

    // ---------- 通用圖片(月結算、抽獎名單):畫成圖後可複製、下載 ----------
    async openCard(data) {
      this.card = { open: true, data, url: '', canvas: null };
      await this.ensureLogoPng();
      this.cardRender = true;
      await Vue.nextTick();
      try {
        const el = document.getElementById('cardbox');
        await Promise.all([...el.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
        let scale = 2;
        const px = el.offsetWidth * el.offsetHeight * scale * scale;
        if (px > 16e6) scale = Math.max(1, Math.floor(Math.sqrt(16e6 / (el.offsetWidth * el.offsetHeight)) * 10) / 10);
        const canvas = await html2canvas(el, { backgroundColor: '#11161f', scale });
        if (!this.card.open) return;
        this.card.canvas = canvas; this.card.url = canvas.toDataURL('image/png');
      } catch (e) { this.card.open = false; this.say('產生圖片失敗：' + e.message, 'err'); }
      finally { this.cardRender = false; }
    },
    async copyCard() {
      if (!this.card.canvas) return;
      try {
        const blob = await new Promise((ok, no) => this.card.canvas.toBlob(b => b ? ok(b) : no(new Error('無法產生圖片')), 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        this.say('已複製圖片，到 Discord 按 Ctrl+V 貼上');
      } catch (e) { this.say('這個瀏覽器不能直接複製圖片，請改按「下載」', 'err'); }
    },
    downloadCard() {
      if (!this.card.url) return;
      const a = document.createElement('a'); a.download = `${this.card.data.file}.png`; a.href = this.card.url; a.click();
    },
    openMonthCard() {   // 依目前畫面上的篩選與排序出圖;人多時分兩欄,圖才不會太長
      const m = this.month; if (!m || !m.sessions) return;
      const rows = this.monthRows.map((r, i) => ({ n: i + 1, name: r.name, cls: r.cls, color: CLS[r.cls], played: `${r.played}/${m.sessions}`, leave: r.leave, bench: r.bench,
        penalty: r.penalty > 0 ? '-' + r.penalty : '0', score: r.score, rate: Math.round(r.rate * 100) + '%',
        status: r.perfect ? '滿分' : r.qualified ? '有資格' : r.disqualified_by_penalty ? '扣點超標' : '' }));
      const half = Math.ceil(rows.length / 2), two = rows.length > 36;
      this.openCard({ kind: 'month', file: `月結算_${this.ym}`, width: two ? 1500 : 860,
        title: `${this.guild} ${this.ym} 月結算${this.onlyQualified ? '（有抽獎資格）' : ''}`,
        sub: `已結算 ${m.sessions} 場・滿分 ${m.max_score}・資格線 ${m.threshold}（出席率 ${Math.round(this.rules.qualify_ratio * 100)}%）・有資格 ${m.rows.filter(r => r.qualified).length} 人`,
        cols: two ? [rows.slice(0, half), rows.slice(half)] : [rows] });
    },
    poolNames(list, held) { return (list || []).map(w => ({ id: w.id, name: w.name, cls: w.cls, color: CLS[w.cls], held: !!(held && held.includes(w.id)) })); },
    openCandidatesCard(d) {   // 可抽獎名單
      this.openCard({ kind: 'pools', file: `可抽獎名單_${d.month}`, width: 980, title: `${this.guild} ${d.month} 月抽獎・可抽獎名單`,
        sub: `滿分 ${d.max_score}・資格線 ${d.threshold}・${d.sessions} 場`,
        pools: d.pools.map(p => ({ name: p.name, note: [p.prize, `${p.candidates.length} 人參加，抽 ${p.winners} 名`].filter(Boolean).join('・'), names: this.poolNames(p.candidates) })) });
    },
    openWinnersCard(d) {   // 已抽出名單
      if (!d.results) return;
      this.openCard({ kind: 'pools', file: `抽獎結果_${d.month}`, width: 980, title: `${this.guild} ${d.month} 月抽獎・中獎名單`,
        sub: `${d.sessions} 場・隨機種子 ${d.seed}${d.drawn_at ? '・' + d.drawn_at : ''}`,
        pools: d.results.map(p => ({ name: p.name, note: [p.prize, `${p.pool_size} 人參加，抽出 ${p.winners.length} 名`].filter(Boolean).join('・'), names: this.poolNames(p.winners, (d.held || {})[p.name]) })) });
    },
    copyCandidates(d) {
      const text = d.pools.map(p => `${p.name}${p.prize ? '（' + p.prize + '）' : ''}・${p.candidates.length} 人參加，抽 ${p.winners} 名：${p.candidates.map(w => w.name).join('、')}`).join('\n');
      this.copyPlain(`${d.month} 月可抽獎名單\n${text}`, () => this.say('已複製'));
    },
    // 錄屏催繳訊息:只列名冊名字(不 @,因為 Discord 暱稱常和名冊不同)
    fmtDeadline(iso) {
      if (!iso) return '';
      const d = new Date(iso.length === 16 ? iso + ':00' : iso);
      if (isNaN(d)) return '';
      if (d.getHours() === 0 && d.getMinutes() === 0) { d.setDate(d.getDate() - 1); return `${d.getMonth() + 1}/${d.getDate()} 24:00`; }
      return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    },
    copyVideoReminder() {
      const ev = this.settleEv; if (!ev) return;
      const names = this.settleIds.filter(id => this.owesVideo(id)).map(id => (this.memberMap[id] || { name: String(id) }).name);
      if (!names.length) { this.say('這一場的人都交了錄屏'); return; }
      const dl = this.fmtDeadline(ev.video_deadline);
      const text = `【${this.fmtDate(ev.date)} ${this.evName(ev)}${this.scopeText(ev.scope) ? ' ' + this.scopeText(ev.scope) : ''} 錄屏提醒】\n還沒交錄屏的有 ${names.length} 位：\n${names.join('、')}\n` + (dl ? `請在 ${dl} 前到討論串上傳\n` : '請盡快到討論串上傳\n');
      this.copyPlain(text, () => this.say(`已複製未交錄屏名單（${names.length} 人）`));
    },

    // ---------- 場次結算 ----------
    async loadSettle() {
      let ev;
      try { ev = await this.api('GET', `/api/events/${this.settleId}`); }
      catch (e) { this.resetSettle(); await this.loadEvents(); this.say('這個場次已經不存在，已重新整理場次清單', 'err'); return; }
      let ids = [];
      for (let t = 0; t < ev.teams.length; t++) for (let s = 0; s < (ev.slots_per_team || 6); s++) { const id = ev.slots[`${t}-${s}`]; if (id !== undefined) ids.push(id); }
      ev.leaves.forEach(id => { if (!ids.includes(id)) ids.push(id); });
      [...Object.keys(ev.attendance), ...Object.keys(ev.uploads)].forEach(k => { if (!ids.includes(+k)) ids.push(+k); });
      const placed = new Set(Object.values(ev.slots)); const leaves = new Set(ev.leaves);
      const att = {}, att2 = {}, up = {};
      ids.forEach(id => {
        att[id] = ev.attendance[id] || (leaves.has(id) ? '請假' : placed.has(id) ? '準時上場' : '候補');   // 請假優先:還排在位置上的請假者預設也算請假
        att2[id] = (ev.attendance2 || {})[id] || (att[id] === '遲到' ? (leaves.has(id) ? '請假' : placed.has(id) ? '準時上場' : '候補') : att[id]);   // 第二場沒另外記過:跟第一場一樣,但遲到只算在標記的那一場(沒來的未出席、未請假未到兩場都沿用)
        up[id] = ev.uploads[id] ? { ...ev.uploads[id] } : { done: false, on_time: true, urls: [], at: '' };
      });
      ids = ids.filter(id => !(this.memberMap[id] && this.memberMap[id].external));   // 外援不結算
      this.recon = null; this.settleBt = []; this.vThread = ev.thread_link || ''; this.settleEv = ev; this.settleIds = ids; this.settleAtt = att; this.settleAtt2 = att2; this.settleUp = up; this.subOpen = false;
      if (this.canBt()) {
        try { const j = await this.api('GET', `/api/battles/attendance?event_id=${ev.id}`); if (this.settleEv && this.settleEv.id === ev.id) this.settleBt = j.battles; } catch (e) { /* 沒開通戰報:不顯示對帳 */ }
      }
    },
    // ---------- 出席與戰報對帳 ----------
    openRecon() {
      this.recon = { second: this.settleEv.games === 2 && this.settleBt.length === 1 ? 1 : 0, rows: [], unknown: [] };
      this.reconBuild();
    },
    reconBuild() {   // 比出差異:戰報有但沒標上場(預設勾選)、標上場但戰報沒有(會扣分,預設不勾)
      const ev = this.settleEv, two = ev.games === 2, list = this.settleBt;
      const parts = !two ? [{ g: 1, bs: list }] : list.length === 1 ? [{ g: this.recon.second || 1, bs: list }] : [{ g: 1, bs: list.slice(0, 1) }, { g: 2, bs: list.slice(1) }];
      const placed = new Set(Object.values(ev.slots)), rows = [];
      for (const { g, bs } of parts) {
        const seen = new Set(bs.flatMap(b => b.mids)), att = g === 2 ? this.settleAtt2 : this.settleAtt, tag = two ? `第${g === 1 ? '一' : '二'}場` : '';
        for (const id of seen) {
          const m = this.memberMap[id]; if (!m || m.external) continue;
          const now = this.settleIds.includes(id) ? att[id] : '';
          if (!PLAYED_SET.includes(now)) rows.push({ k: `${g}-${id}`, id, g, tag, name: m.name, cls: m.cls, now: now || '不在名單', to: placed.has(id) ? '準時上場' : '替補上場', on: true, found: true });
        }
        for (const id of this.settleIds) {
          if (!seen.has(id) && PLAYED_SET.includes(att[id])) rows.push({ k: `${g}-${id}`, id, g, tag, name: (this.memberMap[id] || { name: String(id) }).name, cls: (this.memberMap[id] || {}).cls, now: att[id], to: '未出席', on: false, found: false });
        }
      }
      this.recon.rows = rows;
      this.recon.unknown = [...new Set(list.flatMap(b => b.unknown))];
    },
    applyRecon() {
      let n = 0;
      for (const r of this.recon.rows.filter(x => x.on)) {
        if (!this.settleIds.includes(r.id)) { this.settleIds.push(r.id); this.settleAtt[r.id] = '候補'; this.settleAtt2[r.id] = '候補'; this.settleUp[r.id] = { done: false, on_time: true, urls: [], at: '' }; }
        if (r.g === 2) this.settleAtt2[r.id] = r.to;
        else this.settleAtt[r.id] = r.to;
        n++;
      }
      this.recon = null;
      if (n) this.say(`已套用 ${n} 筆，記得按「儲存並標記已結算」`, 'ok', true);
    },
    allPlayed() { this.settleRows.forEach(r => { if (!this.settleEv.leaves.includes(r.id) && !r.extra) { this.settleAtt[r.id] = '準時上場'; this.settleAtt2[r.id] = '準時上場'; } }); },
    allUploaded() { this.settleRows.forEach(r => { if (PLAYED_SET.includes(this.settleAtt[r.id]) || (this.settleEv.games === 2 && PLAYED_SET.includes(this.settleAtt2[r.id]))) { this.settleUp[r.id].done = true; this.settleUp[r.id].on_time = true; } }); },
    addExtra(id, game = 'both') {   // game:替補的是哪一場(一份名單打兩場時才有選擇);沒補的那一場記候補
      if (!id || this.settleIds.includes(id)) return;
      this.settleIds.push(id); this.settleAtt[id] = game === '2' ? '候補' : this.subKind; this.settleAtt2[id] = game === '1' ? '候補' : this.subKind; this.settleUp[id] = { done: false, on_time: true, urls: [], at: '' };
    },
    addExtras() { this.subSel.forEach(id => this.addExtra(id, this.settleEv.games === 2 ? this.subGame : 'both')); this.say(`已加入 ${this.subSel.length} 人為${this.subKind}`); this.subSel = []; this.subOpen = false; },
    removeExtra(id) { this.settleIds = this.settleIds.filter(x => x !== id); delete this.settleAtt[id]; delete this.settleAtt2[id]; delete this.settleUp[id]; },
    async saveSettle() {
      try {
        const attendance = {}; const attendance2 = {}; const uploads = {};
        this.settleIds.forEach(id => { attendance[id] = this.settleAtt[id]; attendance2[id] = this.settleAtt2[id]; if (this.settleUp[id].done) uploads[id] = this.settleUp[id]; });
        const r = await this.api('PUT', `/api/events/${this.settleId}/settle`, { attendance, attendance2, uploads, settled: true });
        this.say(r.carried ? `已儲存並標記為已結算。同一天另一場有上場的人，也先帶入 ${r.carried} 人已交錄屏（要取消請到那一場取消勾選）` : '已儲存並標記為已結算', 'ok', !!r.carried); await this.loadEvents();
      } catch (e) { this.say(e.message, 'err'); }
    },

    // ---------- 月結算 ----------
    async loadMonth() {
      let url = `/api/month/${this.ym}`;
      if (this.gOn) {   // 多幫管理:月結算按組別各一份,預設第一個幫
        if (!this.monthGroups.some(x => x.id === this.mgrp)) this.mgrp = (this.monthGroups[0] || {}).id || '';
        if (this.mgrp) url += `?group=${encodeURIComponent(this.mgrp)}`;
      }
      this.month = await this.api('GET', url);
    },
    // 月結選場次:場次可以指定算在哪個月(跨月週次、上個月沒結到),或不計入任何月份
    mPickNote(e) {   // 清單上每場的說明(跟著視窗裡的勾選即時變)
      const own = e.date.slice(0, 7), at = e.month || own;
      const on = !!this.mPickDraft[e.id];
      if (on !== e.in_month) {   // 這次要改的
        if (on) return (own !== this.ym ? `原本算在 ${at === 'none' ? '（不計入）' : +at.slice(5) + ' 月'}，改算本月` : '改回計入本月') + (e.settled ? '' : '；未結算，結算後才計分');
        return own === this.ym ? '改成不計入任何月份' : `改回算在 ${+own.slice(5)} 月`;
      }
      if (on) return (own !== this.ym ? `原本是 ${+own.slice(5)} 月，改算本月` : '') + (e.settled ? '' : (own !== this.ym ? '；' : '') + '未結算，結算後才計分');
      if (at === 'none') return '不計入任何月份';
      return `算在 ${+at.slice(5)} 月` + (e.month ? '（手動指定）' : '');
    },
    openMonthPick() {   // 選場次視窗:先在草稿上勾,按確定才送出
      this.mPickDraft = Object.fromEntries((this.month.candidates || []).map(e => [e.id, e.in_month]));
      this.mPickOpen = true;
    },
    async saveMonthPick() {
      const list = this.mPickChanged;
      this.mPickBusy = true;
      let done = 0;
      try {
        for (const e of list) {
          // 勾:算在本月;取消:本月的場次改成「不計入」,其他月份的場次回到它自己的月份
          const month = this.mPickDraft[e.id] ? this.ym : (e.date.slice(0, 7) === this.ym ? 'none' : '');
          await this.api('PUT', `/api/events/${e.id}/month`, { month }); done++;
        }
        this.mPickOpen = false; this.say(`已更新 ${done} 場`);
      } catch (err) { this.say(`${err.message}（已更新 ${done} 場）`, 'err'); }
      finally { this.mPickBusy = false; await this.loadMonth(); }
    },

    // ---------- 抽獎 ----------
    async loadDraws() { this.draws = await this.api('GET', '/api/draws'); },
    async lockDraw() {
      try { await this.api('POST', '/api/draws/lock', this.gOn ? { month: this.ym, groups: this.dgrp } : { month: this.ym }); await this.loadDraws(); this.say('名單已鎖定'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async runDraw(d) {
      if (!(await this.ask('開始抽獎後，這份名單就不能再抽第二次。確定開始？'))) return;
      try { const rec = await this.api('POST', `/api/draws/${d.id}/run`); await this.loadDraws(); this.openStage(rec); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async deleteDraw(d) { if (!(await this.ask('刪除這份鎖定的名單？'))) return; await this.api('DELETE', `/api/draws/${d.id}`); await this.loadDraws(); },
    // ---------- 快速抽獎(貼名單直接抽,不碰幫會資料;結果先決定,再餵給同一個直播舞台) ----------
    lkParse() {
      const raw = this.lk.names.split(/[\n\r\t,，、;；]+/).map(x => x.trim()).filter(Boolean);
      const names = [...new Set(raw)]; return { names, dup: raw.length - names.length };
    },
    lkPool() { const { names } = this.lkParse(); const won = new Set(this.lk.won); return this.lk.noRepeat ? names.filter(n => !won.has(n)) : names; },
    lkRnd(n) { const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1); do { crypto.getRandomValues(b); } while (b[0] >= lim); return b[0] % n; },
    lkSample(arr, k) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.lkRnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); },
    lkAddPrize() { this.lk.prizes.push({ name: '', qty: 1 }); },
    lkStart() {
      let pool = this.lkPool(); if (!pool.length) return;
      const keys = Object.keys(CLS), multi = this.lk.prizes.length > 1, pools = [], results = [];
      for (let i = 0; i < this.lk.prizes.length && pool.length; i++) {
        const pz = this.lk.prizes[i], name = (pz.name || '').trim() || (multi ? `第 ${i + 1} 項` : '抽獎');
        const qty = Math.max(1, Math.min(100, parseInt(pz.qty, 10) || 1));
        const cands = this.lkSample(pool, pool.length).map((n, j) => ({ id: `lk${i}-${j}`, name: n, cls: keys[this.lkRnd(keys.length)] }));
        const winners = this.lkSample(cands, Math.min(qty, cands.length));
        pools.push({ candidates: cands }); results.push({ name, prize: '快速抽獎', pool_size: cands.length, winners });
        if (this.lk.noRepeat) { const w = new Set(winners.map(x => x.name)); pool = pool.filter(n => !w.has(n)); }
      }
      this.openStage({ id: 0, quick: true, held: {}, pools, results });
    },
    lkCommit() {   // 離開舞台時,把已揭曉的得獎者記為「已中獎」(提早結束只算已抽出的)
      const s = this.stage; if (!s || !s.rec.quick) return;
      const names = s.rec.results.flatMap((p, i) => i < s.pi ? p.winners : i === s.pi ? s.shown : []).map(w => w.name);
      this.lk.won = [...new Set([...this.lk.won, ...names])];
    },
    async lkReset() { if (this.lk.won.length && !(await this.ask('清除中獎者標記，所有人回到抽獎池？'))) return; this.lk.won = []; },
    // 抽獎動畫示範:餵一份虛構的抽獎紀錄給同一個舞台(名字為虛構、不碰任何幫會資料)
    demoDraw() {
      const two = ['月影', '星河', '落雨', '清風', '流光', '夜行', '白羽', '青鳶', '墨染', '雲深', '南風', '北辰'];
      const three = ['柳青青', '紫電狂', '寒霜月', '朝露兒', '聽雨樓', '追光者', '夢蝶生', '飛鴻影', '孤燈客', '長歌行', '折柳人', '素心依'];
      const five = ['江湖夜雨人', '風起雲湧時', '月下獨酌人', '紅塵一場夢', '青衫磊落客', '笑看風雲淡', '醉臥沙場君', '劍指蒼穹處', '星河萬里路', '落花流水意', '煙雨江南客', '踏雪尋梅人'];
      const names = two.flatMap((n, i) => [n, three[i], five[i]]);   // 名字長度兩字、三字、五字交錯
      const keys = Object.keys(CLS);
      const cands = names.map((name, i) => ({ id: 'demo' + i, name, cls: keys[i % keys.length] }));
      const winners = [...cands].sort(() => Math.random() - 0.5).slice(0, 3);
      this.openStage({ id: 0, demo: true, held: {}, pools: [{ candidates: cands }],
        results: [{ name: '福利抽獎・示範', prize: '示範獎品', pool_size: cands.length, winners }] });
    },
    // ---------- 直播抽獎舞台(名牌牆 + 聚光燈) ----------
    openStage(d) {
      this.stage = { rec: d, pi: 0, sound: true, spin: false, lit: null, pop: '', done: false, shown: [], copied: false, won: {}, order: [], pool: null, cands: [], trail: [], tick: 0 };
      this.stagePool(0); this.$nextTick(() => this.$refs.stage && this.$refs.stage.focus());
    },
    closeStage() { this.lkCommit(); const s = this.stage; if (s && s._t) clearTimeout(s._t); this.stage = null; },
    stagePool(pi) {
      const s = this.stage; s.pi = pi; s.pool = s.rec.results[pi]; s.cands = (s.rec.pools[pi].candidates || []).slice();
      s.order = s.cands.map(c => c.id); s.shown = []; s.won = {}; s.lit = null; s.pop = ''; s.done = false; s.trail = []; s.tick++;
    },
    stageTiles() {   // 依目前(可能被打亂的)順序排列的名牌
      const s = this.stage; if (!s) return []; const m = {}; s.cands.forEach(c => { m[c.id] = c; });
      return s.order.map(id => m[id]).filter(Boolean);
    },
    stageShuffle() {   // 只打亂畫面排列,不影響抽獎結果
      const s = this.stage; if (!s || s.spin) return; const a = s.order.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      s.order = a; s.trail = []; this.beep(330, .08, 'triangle', .05);
      setTimeout(() => { if (this.stage === s) s.tick++; }, 800);   // 排列動畫結束後重畫星線
    },
    stageCols() { const n = this.stage ? this.stage.cands.length : 0; return n <= 12 ? 4 : n <= 24 ? 6 : n <= 40 ? 7 : n <= 54 ? 9 : 10; },
    stageRows() { const n = this.stage ? this.stage.cands.length : 0; return Math.max(1, Math.ceil(n / this.stageCols())); },
    // 星線:跳動時最近經過的幾顆星連成淡金軌跡,抽出的得獎者依順序連成星座。位置從畫面上的名牌量出來。
    starPos(id) {
      const w = this.$refs.stage && this.$refs.stage.querySelector('.wall'); if (!w) return null;
      const el = w.querySelector(`[data-id="${id}"]`); if (!el) return null;
      return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight * .38 };
    },
    trailSegs() {
      const s = this.stage; if (!s) return []; void s.tick;
      const pts = s.trail.map(id => this.starPos(id)).filter(Boolean); const out = [];
      for (let i = 1; i < pts.length; i++) out.push({ x1: pts[i - 1].x, y1: pts[i - 1].y, x2: pts[i].x, y2: pts[i].y, o: (0.2 + 0.25 * i).toFixed(2) });
      return out;
    },
    tileLen(name) { return Math.max(4, [...name].length); },
    // 音效(WebAudio 合成,不需要音檔)
    beep(freq, dur = .06, type = 'square', vol = .04) {
      if (!this.stage || !this.stage.sound) return;
      try {
        const ac = this._ac || (this._ac = new (window.AudioContext || window.webkitAudioContext)());
        const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
        o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
      } catch (e) { /* 沒有音效也能抽 */ }
    },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, .22, 'triangle', .08), i * 120)); },
    // 抽獎:按一下(空白鍵/Enter/點擊畫面)抽一位。結果在「開始抽獎」時就已決定,舞台只是揭曉的演出,按的方式不影響誰中獎。
    stageNext() {
      const s = this.stage; if (!s || s.spin) return;
      if (s.shown.length >= s.pool.winners.length) {   // 已抽完:進下一個獎池或結束
        if (s.pi + 1 < s.rec.results.length) this.stagePool(s.pi + 1); else s.done = true;
        return;
      }
      s.pop = ''; s.spin = true; s.trail = [];
      const w = s.pool.winners[s.shown.length];
      const finish = () => {
        s.lit = null; s.trail = []; s.won = { ...s.won, [w.id]: true }; s.shown = [...s.shown, w]; s.spin = false; s.pop = w.name;
        this.fanfare(); setTimeout(() => { if (this.stage === s && s.pop === w.name) s.pop = ''; }, 2200);
      };
      if (reduceMotion) return finish();
      const pool = s.cands.filter(c => !s.won[c.id] && c.id !== w.id).map(c => c.id);
      const path = []; let last = null;
      for (let k = 0; k < 28; k++) { let id; do { id = pool.length ? pool[Math.floor(Math.random() * pool.length)] : w.id; } while (id === last && pool.length > 1); path.push(id); last = id; }
      path.push(w.id);
      let n = 0;
      const tick = () => {
        if (this.stage !== s) return;
        s.lit = path[n]; s.trail = [...s.trail.slice(-3), path[n]]; this.beep(380 + n * 18, .05); n++;
        if (n >= path.length) { s._t = setTimeout(finish, 650); return; }
        const t = n / path.length; s._t = setTimeout(tick, 50 + 340 * t * t * t);   // 越跳越慢,停在得獎者
      };
      tick();
    },
    // 複製抽獎名單:每個獎池一行「獎池名:名字、名字」
    async copyPlain(text, done) {
      try { await navigator.clipboard.writeText(text); done(); }
      catch (e) { window.prompt('複製下面的文字', text); }
    },
    stageCopyText() {   // 前面的獎池整個複製;目前這個獎池只算已揭曉的
      const s = this.stage;
      return s.rec.results.map((p, i) => { const ws = i < s.pi ? p.winners : i === s.pi ? s.shown : []; return ws.length ? `${p.name}:${ws.map(w => w.name).join('、')}` : ''; }).filter(Boolean).join('\n');
    },
    copyStage() {
      const s = this.stage; if (!s) return;
      this.copyPlain(this.stageCopyText(), () => { s.copied = true; setTimeout(() => { if (this.stage === s) s.copied = false; }, 1500); });
    },
    copyDraw(d) {
      const text = (d.results || []).map(p => `${p.name}:${p.winners.map(w => w.name).join('、')}`).join('\n');
      this.copyPlain(`${d.month} 月抽獎\n${text}`,() => this.say('已複製'));
    },
    isHeld(d, pool, w) { return !!((d.held || {})[pool.name] || []).includes(w.id); },
    async toggleHeld(w) {   // 抽到的人不在場:先保留名額
      const s = this.stage; const name = s.pool.name; const cur = new Set((s.rec.held || {})[name] || []);
      if (cur.has(w.id)) cur.delete(w.id); else cur.add(w.id);
      try { const rec = await this.api('POST', `/api/draws/${s.rec.id}/held`, { pool: name, ids: [...cur] }); s.rec.held = rec.held; }
      catch (e) { this.say(e.message, 'err'); }
    },

    // ---------- 名冊 ----------
    async patchMember(m, patch) {
      try { const r = await this.api('PATCH', `/api/members/${m.id}`, patch); Object.assign(m, r); this.say('已更新'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async changeClass(m, ev) {
      const sel = ev.target, to = sel.value;
      if (to === m.cls) return;
      if (!(await this.ask(`確定把「${m.name}」的職業從 ${m.cls} 改成 ${to}？`))) { sel.value = m.cls; return; }
      await this.patchMember(m, { cls: to });
    },
    rSelAll(on) {   // 全選/全不選「目前列出的人」(有搜尋或篩選時只動列出的)
      const ids = this.rosterRows.map(m => m.id);
      this.rSel = on ? [...new Set([...this.rSel, ...ids])] : this.rSel.filter(id => !ids.includes(id));
    },
    async leaveSelected() {
      const ids = this.rSel.filter(id => this.memberMap[id] && this.memberMap[id].active !== false);
      if (!ids.length) { this.rSel = []; return; }
      const all = ids.length >= this.activeMembers.length;
      if (!(await this.ask(`確定讓勾選的 ${ids.length} 人離幫？${all ? '（這是目前名冊的所有人）' : ''}\n月結、戰報等紀錄會保留，之後重新上傳名冊，同名的人會自動重新入幫。`))) return;
      try {
        const r = await this.api('POST', '/api/members/leave', { ids });
        ids.forEach(id => { if (this.memberMap[id]) this.memberMap[id].active = false; });
        this.rSel = []; this.say(`已讓 ${r.left} 人離幫`);
      } catch (e) { this.say(e.message, 'err'); }
    },
    async removeMember(m) {
      if (!(await this.ask(`確定將「${m.name}」標記為離幫？歷史紀錄會保留。`))) return;
      await this.api('DELETE', `/api/members/${m.id}`); m.active = false;
    },
    // 出戰表標題(自己幫會名之後的部分):有填對手(場次標題)時「VS 對手 (BO1/BO2)」,沒填就維持場次類型
    posterMatch(e) {
      const scope = this.scopeText(e.scope) ? ' ' + this.scopeText(e.scope) : '';
      const opp = (e.label || '').replace(/^\s*(約戰|幫戰)?\s*(vs\.?|ｖｓ|對戰|對(?=\s))?\s*/i, '').trim();
      if (!opp) return this.evName(e) + scope;
      return `VS ${opp}${e.sub ? ' ' + e.sub : ''}${scope} (BO${e.games === 2 ? 2 : 1})`;
    },
    evName(e) { return (e.sub || e.type) + (e.games === 2 ? '（兩場）' : ''); },
    fmtDate(d) {   // 2026-11-25 → 2026/11/25（週三）
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return d || '';
      return d.replace(/-/g, '/') + '（週' + '日一二三四五六'[new Date(d + 'T00:00:00').getDay()] + '）';
    },
    kindOf(m) { return !m || !m.external ? '' : (m.source === '試訓' ? '試訓' : (m.source || '').includes('俱樂部') ? '俱樂部' : '外援'); },
    isTrial(m) { return !!m && m.source === '試訓'; },   // 試訓:來測試戰力的人,不計分
    kindTag(m) { const k = this.kindOf(m); return k === '俱樂部' ? 'club' : k === '試訓' ? 'trial' : 'gold'; },
    clsText(c) { return c || '未定'; },   // 試訓可以不填職業
    // ---------- 戰報 ----------
    async loadBattles() {
      const r = await this.api('GET', '/api/battles');
      this.bt.list = r.battles; this.bt.opponents = r.opponents;
      if (this.bt.open && !r.battles.some(b => b.id === this.bt.open)) { this.bt.open = null; this.bt.detail = null; }
      if (!this.bt.open && r.battles.length) await this.btSelect(r.battles[0]);   // 預設看最新一場
      this.btLoadWatch();
      if (!this.members.length) { const m = await this.api('GET', '/api/members'); this.members = m.members; }
    },
    // ---------- 評分重點:同一個職業在進攻/防守/保鑣,綜合表現可以看不同的數字 ----------
    async btOpenFocus() {
      try {
        const r = await this.api('GET', '/api/battles/focus');
        this.bt.focusDlg = { ignored: r.ignored, absentN: r.absent_n, downHigh: r.down_high, rules: JSON.parse(JSON.stringify(r.focus)), def: r.default, custom: r.custom, metrics: r.metrics, tasks: r.tasks, classes: r.classes, busy: false, open: '' };
      } catch (e) { this.say(e.message, 'err'); }
    },
    btFocusGet(cls, task) { return (this.bt.focusDlg.rules[`${cls}|${task}`]) || []; },
    btFocusToggle(cls, task, k) {
      const d = this.bt.focusDlg, key = `${cls}|${task}`, cur = [...(d.rules[key] || [])], i = cur.indexOf(k);
      if (i >= 0) cur.splice(i, 1); else cur.push(k);
      const rules = { ...d.rules }; if (cur.length) rules[key] = cur; else delete rules[key]; d.rules = rules;
    },
    btFocusText(cls, task) {   // 這一格的摘要:空的 = 沿用上一層
      const d = this.bt.focusDlg, ks = d.rules[`${cls}|${task}`];
      if (!ks || !ks.length) return '沿用';
      const lab = Object.fromEntries(d.metrics.map(m => [m.k, m.label]));
      return ks.map(k => lab[k] || k).join('、');
    },
    async btFocusSave() {
      const d = this.bt.focusDlg; d.busy = true;
      try { await this.api('PUT', '/api/battles/focus', { rules: d.rules, absent_n: Math.min(10, Math.max(2, parseInt(d.absentN) || 4)), down_high: Math.min(5, Math.max(1.1, parseFloat(d.downHigh) || 1.5)) }); await this.btFocusAfter(); this.say('已儲存評分重點'); }
      catch (e) { this.say(e.message, 'err'); d.busy = false; }
    },
    async btFocusReset() {
      if (!(await this.ask('恢復成預設的評分重點？你自己設定的會被取代。'))) return;
      try { await this.api('DELETE', '/api/battles/focus'); await this.btFocusAfter(); this.say('已恢復預設'); } catch (e) { this.say(e.message, 'err'); }
    },
    async btFocusAfter() {   // 規則改了:分數全部重算
      this.bt.focusDlg = null;
      if (this.bt.open) await this.btLoadStats(this.bt.open);
      this.btLoadWatch(); this.btLoadRecent();
    },
    btFocusLabel(p) {   // 這個人的綜合表現看哪幾項(只有不是原本五項時才標)
      const lab = (this.bt.stats && this.bt.stats.labels) || {};
      if (!p.focus || p.focus.length === 5 && ['kill', 'assist', 'dp', 'db', 'heal'].every(k => p.focus.includes(k))) return '';
      return p.focus.map(k => lab[k] || k).join('、');
    },
    btOpenUpload() { Object.assign(this.bt, { show: true, files: [], prev: [], map: {}, res: null }); },
    async btPick(ev) {
      const all = Array.from((ev.target.files || [])), room = BT_MAX_FILES - this.bt.files.length;
      ev.target.value = '';
      if (all.length > room) this.say(`一次最多 ${BT_MAX_FILES} 個檔，這次只收前 ${Math.max(0, room)} 個，其他的存完再加`, 'err');
      const fs = all.slice(0, Math.max(0, room));
      if (!fs.length) return;
      const add = [];
      for (const f of fs) {
        if (f.size > 250000) { this.say(`「${f.name}」太大，不是遊戲匯出的數據檔？`, 'err'); continue; }
        add.push({ name: f.name, text: await f.text(), ours: null });
      }
      this.bt.files = [...this.bt.files, ...add].slice(0, BT_MAX_FILES);
      await this.btPreview();
    },
    async btPreview() {
      this.bt.busy = true;
      try {
        const prev = [];   // 伺服器一次最多收 20 個,分批送
        for (let i = 0; i < this.bt.files.length; i += 20) {
          const r = await this.api('POST', '/api/battles/preview', { files: this.bt.files.slice(i, i + 20).map(f => ({ name: f.name, text: f.text, ours: f.ours })) });
          prev.push(...r.files);
        }
        this.bt.prev = prev;
        this.bt.files.forEach((f, i) => { const p = prev[i]; if (p && p.ok && f.ours === null && p.ours !== null) f.ours = p.ours; });
        this.bt.files.forEach((f, i) => {
          const p = prev[i]; if (!p || !p.ok) return;
          if (f.event_id === undefined) f.event_id = (p.events[0] || {}).id || 0;      // 預設連結同一天、時間最近的排表場次
          if (!f.oppEdited) f.opponent = this.btGuessOpp(p, f);
        });
      } catch (e) { this.say(e.message, 'err'); }
      this.bt.busy = false;
    },
    // 對手名稱:先看那天排表場次的標題(去掉「約戰」「vs」這類開頭),沒有標題就用戰報裡對面陣營的名字
    btGuessOpp(p, f) {
      const e = (p.events || []).find(x => x.id === f.event_id);
      const t = ((e && e.label) || '').replace(/^\s*(約戰|幫戰)?\s*(vs\.?|ｖｓ|對戰|對)?\s*/i, '').trim();
      const camp = f.ours === null || f.ours === undefined ? '' : p.sides[1 - f.ours].name;
      return (t || camp).slice(0, 20);
    },
    btSetEvent(i, v) { const f = this.bt.files[i]; f.event_id = +v; if (!f.oppEdited) f.opponent = this.btGuessOpp(this.bt.prev[i], f); },
    btSetBoth(i, v) { const f = this.bt.files[i]; f.both = v; if (v && f.ours === null) f.ours = 0; },      // 內推:哪一邊都可以當主要的一邊
    btSetOurs(i, v) { this.bt.files[i].ours = v === '' ? null : +v; this.btPreview(); },
    // 要指定對應的我方名字:每個檔挑「我方」那一邊還沒對到的,去重
    btUnmatched() {
      const seen = new Set(); const out = [];
      this.bt.prev.forEach((p, i) => {
        const o = this.bt.files[i] && this.bt.files[i].ours;
        if (!p.ok || p.duplicate || p.too_old || o === null || o === undefined) return;
        for (const si of (this.bt.files[i].both ? [o, 1 - o] : [o])) for (const n of p.sides[si].unmatched) if (!seen.has(n)) { seen.add(n); out.push(n); }
      });
      return out;
    },
    btChecks() {   // 存入前的防呆提醒:略過的檔不用看;內推的檔不看「兩邊人數、對名冊」那幾項
      return this.bt.prev.flatMap((p, i) => (!p.ok || p.duplicate || p.too_old) ? [] : (p.checks || []).filter(c => !(c.solo && this.bt.files[i] && this.bt.files[i].both)).map(c => ({ file: p.name, text: c.text })));
    },
    btReady() { return this.bt.prev.some((p, i) => p.ok && !p.duplicate && !p.too_old && this.bt.files[i].ours !== null); },
    async btImport() {
      const map = {};
      for (const [n, v] of Object.entries(this.bt.map)) if (v !== '' && v !== undefined) map[n] = +v;
      this.bt.busy = true;
      try {
        const files = this.bt.files.filter((f, i) => this.bt.prev[i] && this.bt.prev[i].ok && !this.bt.prev[i].duplicate && !this.bt.prev[i].too_old);
        const r = { saved: 0, duplicate: 0, too_old: 0, failed: [] };
        try {
          for (let i = 0; i < files.length; i += 20) {   // 伺服器一次最多收 20 個,分批送;中途失敗時前面已存的保留
            const x = await this.api('POST', '/api/battles/import', { files: files.slice(i, i + 20).map(f => ({ name: f.name, text: f.text, ours: f.ours, opponent: f.opponent || '', event_id: f.event_id || 0, both: !!f.both })), map });
            r.saved += x.saved; r.duplicate += x.duplicate; r.too_old += x.too_old; r.failed.push(...x.failed);
          }
        } catch (e) { if (!r.saved) throw e; r.failed.push({ name: '後面的檔案', error: e.message }); }
        this.bt.res = r; this.bt.files = []; this.bt.prev = []; this.bt.map = {};
        const had = new Set(this.bt.list.map(b => b.id));
        await this.loadBattles();
        const fresh = this.bt.list.find(b => !had.has(b.id));      // 清單新的在前:剛存入的裡面時間最新的那一場
        if (fresh) {
          this.bt.view = 'list';
          await this.btSelect(fresh);
          if (!r.failed.length) this.bt.show = false;      // 有失敗的就留著視窗讓人看原因
          this.$nextTick(() => { const el = document.querySelector('.bt-item.on'); if (el) el.scrollIntoView({ block: 'nearest' }); });
        }
        const extra = [r.duplicate && `重複略過 ${r.duplicate}`, r.too_old && `超過 3 個月略過 ${r.too_old}`, r.failed.length && `失敗 ${r.failed.length}`].filter(Boolean).join('，');
        this.say(`匯入完成：存入 ${r.saved} 場${extra ? `（${extra}）` : ''}`, 'ok', true);
      } catch (e) { this.say(e.message, 'err'); }
      this.bt.busy = false;
    },
    async btPatch(b, body) {
      try { await this.api('PATCH', `/api/battles/${b.id}`, body); await this.loadBattles(); if (this.bt.open === b.id) await this.btLoadDetail(b.id); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async btSelect(b) {   // 左邊選一場,右邊顯示內容(再點同一場不會收起,方便換場次比對)
      if (this.bt.open === b.id && this.bt.detail) return;
      this.bt.open = b.id; await this.btLoadDetail(b.id);
    },
    async btToggle(b) {
      if (this.bt.open === b.id) { this.bt.open = null; this.bt.detail = null; return; }
      this.bt.open = b.id; await this.btLoadDetail(b.id);
    },
    async btLoadDetail(id) {
      try { this.bt.detail = await this.api('GET', `/api/battles/${id}`); } catch (e) { this.say(e.message, 'err'); return; }
      this.bt.rawOpen = false; this.bt.ov = { side: null, sort: 'dp', dir: -1, cls: '', q: '', mine: false }; this.bt.claim = { name: '', mid: '' };
      await this.btLoadStats(id);
    },
    // 基本數據總表:一場裡每個人的原始數字,可選哪一邊、依欄位排序、篩職業、搜名字
    // 白話結論:人傷、塔傷、擊殺、治療四項,我方佔雙方合計 55% 以上算領先、45% 以下算落後,中間算差不多
    btSummary() {
      const rows = this.btShareRows().filter(r => ['dp', 'db', 'kill', 'heal'].includes(r.k) && r.ours + r.theirs > 0);
      if (!rows.length) return null;
      const txt = r => `${r.label}（我方 ${this.btNum(r.ours)}，對手 ${this.btNum(r.theirs)}）`;
      return { win: rows.filter(r => r.pct >= 55).map(txt), lose: rows.filter(r => r.pct <= 45).map(txt), even: rows.filter(r => r.pct > 45 && r.pct < 55).map(r => r.label) };
    },
    btOvSide() { const d = this.bt.detail; return this.bt.ov.side != null ? this.bt.ov.side : (d && d.ours != null ? d.ours : 0); },
    btOvAll() { const d = this.bt.detail; return d && d.sides[this.btOvSide()] ? d.sides[this.btOvSide()].players : []; },
    btOvClasses() { return [...new Set(this.btOvAll().map(p => p.cls).filter(Boolean))]; },
    btOvRows() {
      const o = this.bt.ov, q = o.q.trim();
      const rows = this.btOvAll().filter(p => (!o.mine || !this.bt.detail.both || p.mid) && (!o.cls || p.cls === o.cls) && (!q || (p.name || '').includes(q)));
      return [...rows].sort((a, b) => ((b[o.sort] || 0) - (a[o.sort] || 0)) * (o.dir < 0 ? 1 : -1));
    },
    btNotOurs() {   // 幫內互推:兩邊沒對到名冊的名字(目前被當成敵方)
      const d = this.bt.detail; if (!d) return [];
      return [...new Set(d.sides.flatMap(x => x.players).filter(p => !p.mid).map(p => p.name))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
    },
    async btClaim(b) {
      try {
        await this.api('PUT', '/api/battles/names', { map: { [this.bt.claim.name]: +this.bt.claim.mid } });
        await this.loadBattles(); await this.btLoadDetail(b.id); this.say('已指定，之後的戰報也會記得');
      } catch (e) { this.say(e.message, 'err'); }
    },
    btOvSort(k) { const o = this.bt.ov; if (o.sort === k) o.dir = -o.dir; else { o.sort = k; o.dir = -1; } },
    btOpenPc(p) {   // 這場裡某個人的完整數據:十項數字各排第幾、雷達圖(以同一邊各項最高者為滿格)
      const d = this.bt.detail, si = this.btOvSide(), all = this.btOvAll();
      const mx = k => Math.max(1, ...all.map(x => x[k] || 0));
      const same = all.filter(x => x.cls === p.cls);   // 同職業(同一邊)的人,用來算「同職業第幾名」
      const stats = BT_OV_COLS.map(c => {
        const v = p[c.k] || 0, crank = same.filter(x => (x[c.k] || 0) > v).length + 1;
        return { ...c, v, rank: all.filter(x => (x[c.k] || 0) > v).length + 1, crank, last: same.length >= 3 && v > 0 && crank === same.length && ['dp', 'heal', 'kill'].includes(c.k) };
      });
      const ax = [['kill', '擊敗'], ['burn', '焚骨'], ['hq', '化羽/清泉'], ['down', '重傷'], ['taken', '承傷'], ['heal', '治療'], ['db', '塔傷'], ['dp', '玩傷']];
      const cx = 100, cy = 95, R = 70, pt = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ax.length; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
      const poly = f => ax.map((_, i) => pt(i, typeof f === 'function' ? f(i) : f).map(v => v.toFixed(1)).join(',')).join(' ');
      this.bt.pc = { p, side: d.sides[si].name, n: all.length, sameN: same.length, stats,
        radar: { ring: poly(1), mid: poly(0.5), me: poly(i => (p[ax[i][0]] || 0) / mx(ax[i][0])),
          axes: ax.map((a, i) => { const [x, y] = pt(i, 1.2); return { l: a[1], x, y: y + 4 }; }) } };
    },
    btHasPair() { return !!(this.bt.detail && this.bt.detail.sides.some(s => s.players.some(p => p.kill2 !== undefined))); },   // 新版匯出:擊敗/清泉一格兩個數字
    btKillText(p) { return p.kill2 !== undefined ? `${p.kill}/${p.kill2}` : (p.kill ? this.btNum(p.kill) : '—'); },
    btOvTotal(k) { return this.btOvRows().reduce((s, p) => s + (p[k] || 0), 0); },
    async btDelete(b) {
      if (!(await this.ask('刪除這場戰報？（只刪戰報，不影響排表與名冊）'))) return;
      try { await this.api('DELETE', `/api/battles/${b.id}`); if (this.bt.open === b.id) { this.bt.open = null; this.bt.detail = null; } await this.loadBattles(); } catch (e) { this.say(e.message, 'err'); }
    },
    // ---------- 對手分析 ----------
    async btSetView(v) {
      this.bt.view = v;
      if (v === 'rank') this.btLoadRank();
      if (v === 'opp') {
        try { this.bt.oppList = (await this.api('GET', '/api/battles/opp')).opponents; } catch (e) { this.bt.oppList = []; }
        const keep = this.bt.oppList.find(o => o.name === this.bt.oppName);
        await this.btSelectOpp(keep ? keep.name : (this.bt.oppList[0] || {}).name);
      }
    },
    async btLoadRank() {
      const r = this.bt.rank;
      try { const j = await this.api('GET', `/api/battles/rank?cls=${encodeURIComponent(r.cls)}&task=${encodeURIComponent(r.task)}&n=${r.n}`); r.list = j.rank; r.labels = j.labels; } catch (e) { r.list = []; this.say(e.message, 'err'); }
    },
    btRankSet(k, v) { this.bt.rank[k] = v; this.btLoadRank(); },
    async btSelectOpp(name) {
      this.bt.oppName = name || ''; this.bt.opp = null;
      if (!name) return;
      try { this.bt.opp = await this.api('GET', `/api/battles/opp/${encodeURIComponent(name)}`); } catch (e) { this.say(e.message, 'err'); }
    },
    btOppRecordText(o) { const r = o.record || o; return `${r.win} 勝 ${r.lose} 負${r.draw ? ' ' + r.draw + ' 平' : ''}`; },
    btOppMatchRows() {
      const o = this.bt.opp; if (!o) return [];
      const k = this.bt.oppMetric;
      return o.matchup.filter(c => c.avg[k].ratio !== null).map(c => ({ cls: c.cls, n: c.ours_n, m: c.theirs_n, ratio: c.avg[k].ratio })).sort((x, y) => x.ratio - y.ratio);
    },
    btOppClasses() {
      const o = this.bt.opp; if (!o) return [];
      const tot = {}; o.roster.forEach(r => Object.entries(r.classes).forEach(([c, n]) => { tot[c] = (tot[c] || 0) + n; }));
      return Object.keys(tot).sort((a, b) => tot[b] - tot[a]);
    },
    btOppTrend() {
      const o = this.bt.opp; if (!o) return null;
      const pts = o.series.filter(s => s.share.dp !== null);
      if (pts.length < 2) return null;
      const W = 360, H = 130, P = 16;
      const vs = pts.map(s => s.share.dp), lo = Math.min(40, Math.floor(Math.min(...vs)) - 3), hi = Math.max(60, Math.ceil(Math.max(...vs)) + 3);   // 以 50% 為中心放大,差距小也看得出起伏
      const x = i => P + (i * (W - 2 * P)) / (pts.length - 1), y = v => H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
      return { W, H, base: y(50), line: pts.map((s, i) => `${x(i).toFixed(1)},${y(s.share.dp).toFixed(1)}`).join(' '),
               dots: pts.map((s, i) => ({ x: x(i), y: y(s.share.dp), result: s.result, t: this.btTime(s.time), s: s.share.dp })) };
    },
    // 戰報出圖:亮點、我方佔比、職業人均(只含我方成員名字,不含對手玩家名單,貼到公開頻道也安全)
    btOpenCard() {
      const s = this.bt.stats, d = this.bt.detail; if (!s || !d || d.ours === null) return;
      const k = this.bt.classMetric, kl = { dp: '人傷', db: '塔傷', kill: '擊敗', heal: '治療', taken: '承傷' }[k];
      const res = { win: '勝', lose: '負', draw: '平' }[d.result] || '';
      this.openCard({ kind: 'battle', file: `戰報_${(d.time || '').slice(0, 10) || d.id}`, width: 860,
        title: `${this.guild} ${this.btTime(d.time)} 戰報`,
        sub: [d.both ? '內推' : `${d.sides[d.ours].name} vs ${d.sides[1 - d.ours].name}`, d.opponent && `對手 ${d.opponent}`, res && `結果 ${res}`].filter(Boolean).join('・'),
        hl: s.highlights.map(h => ({ label: h.label, name: h.name, cls: h.cls, color: CLS[h.cls], value: this.btNum(h.value) })),
        share: (d.both ? [] : this.btShareRows()).map(r => ({ label: r.label, pct: r.pct, diff: (r.pct >= 50 ? '+' : '') + (r.pct - 50).toFixed(1), up: r.k === 'down' ? r.pct < 50 : r.pct >= 50, ours: this.btNum(r.ours), theirs: this.btNum(r.theirs) })),
        cmetric: kl,
        classes: d.both ? [] : this.btClassRows().map(this.btVsRow) });
    },
    // 戰後簡報:給成員看的,只放好的事(勝負、各項第一、進步最多),不點名表現差的人
    togglePoolFilt() {
      this.poolFilt = !this.poolFilt;
      try { localStorage.setItem('nsh.poolFilt', this.poolFilt ? '1' : '0'); } catch (e) {}
    },
    async btOpenBrief() {
      const d = this.bt.detail; if (!d || d.ours === null) return;
      let j;
      try { j = await this.api('GET', `/api/battles/${d.id}/brief`); } catch (e) { this.say(e.message, 'err'); return; }
      this.openCard({ kind: 'brief', file: `戰後簡報_${(d.time || '').slice(0, 10) || d.id}`, width: 860,
        title: `${this.guild} ${this.btTime(d.time)} 戰後簡報`,
        sub: [d.both ? '內推' : (d.opponent ? `對手 ${d.opponent}` : `${d.sides[d.ours].name} vs ${d.sides[1 - d.ours].name}`), `${j.n} 人出戰`].join('・'),
        result: { win: '勝利', lose: '', draw: '平手' }[d.result] || '',   // 輸的場次不放大字
        hl: j.highlights.map(h => ({ label: h.label, name: h.name, cls: h.cls, color: CLS[h.cls], value: this.btNum(h.value) })),
        improved: j.improved.map(x => ({ ...x, color: CLS[x.cls], now: x.now.toFixed(2), before: x.before.toFixed(2) })) });
    },
    // ---------- 排表頁戰報提示(只給有戰報權限的人) ----------
    canBt() { return this.multi ? this.levelOf('battle') >= 1 : true; },
    async btLoadRecent() {
      this.btRecent = {};
      if (!this.canBt()) return;
      try { const j = await this.api('GET', '/api/battles/recent' + (this.btKind === 'same' ? (this.ev ? '?type=' + encodeURIComponent(this.ev.type) : '') : '?kind=' + this.btKind)); this.btRecent = j.recent; this.btTypes = j.types || []; this.btIgnored = j.ignored || {}; this.btDownHigh = j.down_high || 1.5; this.btLabels = j.labels || {}; this.btAbsentN = j.absent_n || 4; this.btLow = j.low || 0.6; } catch (e) { this.btRecent = {}; }
    },
    focusSort(m) { const r = this.focusRec(m); return r && r.avg !== null ? r.avg : -1; },
    flagShort(t) {   // 排表格子裡的短字:重傷高、化羽低、塔傷低…(完整說明在滑鼠移上去)
      return /沒上戰報$/.test(t) ? '沒上戰報' : t.replace(/^(進攻|防守|保鑣)/, '').replace('次數', '').replace('偏低', '低').replace('偏高', '高');
    },
    flagKey(cls, t) { return t.endsWith('沒上戰報') ? 'absent' : `${cls}|${t}`; },
    async btIgnore(ti, si, f) {   // 點黃色小標:這個人的這一則 30 天內不再提醒
      const m = this.slotMember(ti, si); if (!m) return;
      if (!(await this.ask(`忽略 ${m.name} 的「${f.t}」30 天？\n\n${f.tip}\n\n到期自動恢復，也可以到戰報頁的「評分重點」提早取消。`))) return;
      try { this.btIgnored = (await this.api('PUT', '/api/battles/ignore', { mid: m.id, key: this.flagKey(this.effCls(m), f.t), on: true })).ignored; }
      catch (e) { this.say(e.message, 'err'); }
    },
    btIgnoreList() {
      const d = this.bt.focusDlg;
      return Object.entries((d && d.ignored) || {}).map(([k, until]) => {
        const [mid, ...rest] = k.split('|');
        return { k, mid: +mid, key: rest.join('|'), name: (this.memberMap[+mid] || { name: '已移出名冊' }).name, text: rest[0] === 'absent' ? '沒上戰報' : rest.join('・'), until: until.slice(5).replace('-', '/') };
      });
    },
    async btUnignore(x) {
      try { this.bt.focusDlg.ignored = (await this.api('PUT', '/api/battles/ignore', { mid: x.mid, key: x.key, on: false })).ignored; await this.btLoadRecent(); }
      catch (e) { this.say(e.message, 'err'); }
    },
    slotFlags(ti, si) { return this.slotFlagsAll(ti, si).slice(0, 2); },   // 畫面上最多標 2 個(嚴重的在前),免得排表太擠
    teamRisk(ti) {   // 同隊重傷偏高的人太多:整隊容易斷線
      let n = 0;
      for (let s = 0; s < (this.ev.slots_per_team || 6); s++) if (this.slotFlagsAll(ti, s).some(f => f.t === '重傷偏高')) n++;
      return n >= 3 ? `${n} 人近期重傷偏高，這隊容易被打斷` : '';
    },
    slotFlagsAll(ti, si) {   // 排表人名下面的近況(只有看得到戰報的人才有),依嚴重程度排序
      if (this.btWarnOff) return [];   // 這台電腦選了「不顯示戰報警示」:人名旁和整隊提醒都不出現
      const m = this.slotMember(ti, si), r = m && this.btRecent[m.id]; if (!r) return [];
      const cls = this.effCls(m), out = [], show = x => x.toFixed(1) + '×';
      if (r.absent && m.tier !== 'bench') out.push({ t: `近 ${this.btAbsentN} 場沒上戰報`, tip: `最近 ${this.btAbsentN} 場戰報都沒出現，最近一次是 ${this.btTime(r.absent)}（可能請假或沒參戰，排前可以先確認）` });
      const keep = list => list.filter(x => !this.btIgnored[`${m.id}|${this.flagKey(cls, x.t)}`]);
      const f = r.cf && r.cf[cls]; if (!f) return keep(this.slotTaskFlags(ti, r, cls).concat(out));
      const tip = `${cls} 近 ${f.n} 場（樣本少的場次不計）`;   // 畫面只標文字,數字放在滑鼠移上去的說明
      if (f.down !== null && f.down >= this.btDownHigh) out.push({ t: '重傷偏高', tip: `${tip}重傷：${f.downs.map(show).join('、')}（同職業中位數 = 1×，越高越不好）` });
      const what = { 素問: '化羽', 潮光: '清泉' }[cls];      // 只有這兩個職業會用到這一欄
      if (what && f.hq !== null && f.hq < this.btLow) out.push({ t: `${what}次數偏低`, tip: `${tip}${what}次數：${f.hqs.map(show).join('、')}（同職業中位數 = 1×）` });
      if (f.score !== null && f.score < this.btLow) out.push({ t: '表現偏低', tip: `${tip}綜合表現平均 ${f.score.toFixed(2)}×（同職業中位數 = 1×）` });
      const rank = t => (t === '重傷偏高' || t.endsWith('沒上戰報')) ? 0 : 1;
      return keep(this.slotTaskFlags(ti, r, cls).concat(out)).sort((a, b) => rank(a.t) - rank(b.t));
    },
    slotTaskFlags(ti, r, cls) {   // 這個位置(進攻／防守／保鑣)要看的數字偏低:例如保鑣人傷、進攻塔傷
      const task = this.taskOfTeam(ti), f = r.tf && r.tf[`${cls}|${task}`], lab = this.btLabels, out = [];
      if (!task || !f) return out;
      for (const [k, v] of Object.entries(f.m)) if (v < this.btLow) out.push({ t: `${task}${lab[k] || k}偏低`, tip: `${cls} 在「${task}」位置近 ${f.n} 場：${lab[k] || k} 平均 ${v.toFixed(2)}×（同職業中位數 = 1×）` });
      return out;
    },
    btRecentTag(m) {
      const ft = this.focusTask();
      if (ft && this.btRecent[m.id]) {
        const f = this.focusRec(m);
        if (!f || f.avg === null) return { t: `無${ft}紀錄`, c: 'bt-none', tip: `沒有這個職業在「${ft}」位置、樣本夠的戰報` };
        return { t: f.avg.toFixed(1) + '×', c: f.avg < 0.6 ? 'bt-lo' : (f.avg >= 1.5 ? 'bt-hi' : ''), tip: `${ft}位置近 ${f.n} 場表現 ${f.scores.map(x => x === null ? '—' : x.toFixed(2) + '×').join('、')}（依評分重點；同職業中位數 = 1×）` };
      }
      const r = this.btRecent[m.id]; if (!r || r.avg === null) return null;
      return { t: r.avg.toFixed(1) + '×', c: r.avg < 0.6 ? 'bt-lo' : (r.avg >= 1.5 ? 'bt-hi' : ''),
               tip: `近 ${r.n} 場表現 ${r.scores.map(x => x === null ? '—' : x.toFixed(2) + '×').join('、')}（同職業中位數 = 1×；樣本少的場次不計入平均）` };
    },
    async openScout() {
      this.sc.show = true;
      try { this.sc.list = (await this.api('GET', '/api/battles/opp')).opponents; } catch (e) { this.sc.list = []; }
      const keep = this.sc.list.find(o => o.name === this.sc.name);
      await this.scoutPick(keep ? keep.name : ([...this.sc.list].sort((a, b) => (b.last || '').localeCompare(a.last || ''))[0] || {}).name);
    },
    async scoutPick(name) {
      this.sc.name = name || ''; this.sc.d = null;
      if (!name) return;
      try { this.sc.d = await this.api('GET', `/api/battles/opp/${encodeURIComponent(name)}`); } catch (e) { this.say(e.message, 'err'); }
    },
    scoutLast() { const r = this.sc.d && this.sc.d.roster; return r && r.length ? r[r.length - 1] : null; },
    scoutWeak() {
      const d = this.sc.d; if (!d) return [];
      return d.matchup.filter(c => c.avg.dp.ratio !== null && c.ours_n >= 2).map(c => ({ cls: c.cls, ratio: c.avg.dp.ratio, n: c.ours_n, m: c.theirs_n }))
        .sort((a, b) => a.ratio - b.ratio).slice(0, 3);
    },
    // 指標畫面:比較組、亮點、佔比條、職業條、個人雷達與折線
    async btLoadStats(id) {
      this.bt.stats = null;
      try { this.bt.stats = await this.api('GET', `/api/battles/${id}/stats?by=${this.bt.dims.join(',')}`); } catch (e) { this.bt.stats = null; }
    },
    async btToggleDim(d) {
      const i = this.bt.dims.indexOf(d);
      if (i >= 0) this.bt.dims.splice(i, 1); else this.bt.dims.push(d);
      if (this.bt.open) await this.btLoadStats(this.bt.open);
    },
    async btLoadWatch() { try { this.bt.watch = (await this.api('GET', '/api/battles/watch?by=cls')).watch; } catch (e) { this.bt.watch = []; } },
    async btOpenPlayer(mid, name) {
      if (!mid) return;
      try { const r = await this.api('GET', `/api/battles/member/${mid}?by=cls`); this.bt.player = { name, cls: (r.rows[0] || {}).cls || '', rows: r.rows }; } catch (e) { this.say(e.message, 'err'); }
    },
    btRatioText(r) { return r === null || r === undefined ? '—' : `${r.toFixed(2)}×`; },
    btRatioCls(r, key) { if (r === null || r === undefined || key === 'taken') return ''; if (key === 'down') return r >= 1.2 ? 'bt-lo' : (r <= 0.6 ? 'bt-hi' : ''); /* 重傷越高越不好 */ return r >= 1.2 ? 'bt-hi' : (r <= 0.6 ? 'bt-lo' : ''); },
    btRows() {
      const rows = (this.bt.stats && this.bt.stats.players) || [];
      const sc = p => (p.score === null || p.score === undefined ? -1 : p.score);   // 後端依評分重點算好的綜合表現
      return [...rows].sort((a, b) => sc(b) - sc(a));
    },
    btScore(p) { return p.score === undefined ? null : p.score; },
    btShareRows() {
      const s = this.bt.stats; if (!s) return [];
      return ['kill', 'dp', 'db', 'heal', 'taken', 'down'].filter(k => s.share[k] && s.share[k].pct !== null).map(k => ({ k, label: s.labels[k], pct: s.share[k].pct, ours: s.share[k].ours, theirs: s.share[k].theirs }));
    },
    btVsRow(r) {   // 職業人均:兩條橫條(以兩邊較大的為滿格)加「差多少 %」
      const mx = Math.max(r.a, r.b, 1), p = Math.round((r.ratio - 1) * 100);
      return { cls: r.cls, color: CLS[r.cls], n: r.n, m: r.m, a: this.btNum(Math.round(r.a)), b: this.btNum(Math.round(r.b)), wa: r.a / mx * 100, wb: r.b / mx * 100,
        pct: Math.abs(p) < 5 ? '差不多' : (p > 0 ? '+' : '−') + Math.abs(p) + '%', cls2: p >= 5 ? 'bt-hi' : (p <= -5 ? 'bt-lo' : '') };
    },
    btClassRows() {
      const s = this.bt.stats; if (!s) return [];
      const k = this.bt.classMetric;
      return s.classes.filter(c => c.avg[k].ratio !== null).map(c => ({ cls: c.cls, n: c.ours_n, m: c.theirs_n, a: c.avg[k].ours, b: c.avg[k].theirs, ratio: c.avg[k].ratio })).sort((x, y) => x.ratio - y.ratio);
    },
    // 雷達:5 軸(擊敗、助攻、人傷、塔傷、治療),中圈 = 同組中位數(1 倍),外圈 = 2 倍;本人取近 10 場平均,算不出來的軸略過
    // 折線:近 10 場綜合表現(舊→新),實心 = 勝、空心 = 負、灰 = 未標記;虛線 = 同組中位數(1 倍)
    btTrend(rows) {
      const pts = [...rows].reverse().filter(r => r.score !== null);
      if (pts.length < 2) return null;
      const W = 420, H = 190, L = 34, T = 22, B = 24, top = Math.max(2, Math.ceil(Math.max(...pts.map(r => r.score)) * 2) / 2);
      const x = i => L + 14 + (i * (W - L - 32)) / (pts.length - 1), y = v => H - B - (v / top) * (H - T - B);
      const grid = []; for (let v = 0; v <= top; v += 0.5) grid.push({ l: v === 1 ? '1×' : (Number.isInteger(v) ? v + '×' : ''), y: y(v) });
      return { W, H, L, y0: y(0), lowY: y(this.btLow), grid, base: y(1), line: pts.map((r, i) => `${x(i).toFixed(1)},${y(r.score).toFixed(1)}`).join(' '),
        dots: pts.map((r, i) => ({ x: x(i), y: y(r.score), result: r.result, t: this.btTime(r.time), d: (r.time || '').slice(5, 10).replace('-', '/'), s: r.score })) };
    },
    btPlayerSum(rows) {   // 一句話總結:近況好壞與變化
      const ok = rows.filter(r => r.score !== null && !r.small);
      if (!ok.length) return null;
      const avg = a => a.reduce((x, y) => x + y.score, 0) / a.length, all = avg(ok), rec = avg(ok.slice(0, 3));
      let text = `近 ${ok.length} 場綜合表現平均 ${all.toFixed(2)}×（同職業中位數 = 1×）`;
      const cls = all < this.btLow ? 'bt-lo' : (all >= 1.2 ? 'bt-hi' : '');
      text += all < this.btLow ? '，整體偏低' : (all >= 1.2 ? '，整體不錯' : '，整體中等');
      if (ok.length >= 4) { const old = avg(ok.slice(3)); const d = rec - old; text += Math.abs(d) < 0.15 ? '；最近 3 場和之前差不多' : `；最近 3 場${d > 0 ? '比之前進步' : '比之前退步'}（${rec.toFixed(2)}× ← ${old.toFixed(2)}×）`; }
      return { text, cls };
    },
    btPlayerBars(rows) {   // 各項平均倍數的橫條(取代雷達圖):條長 = 倍數(2× 滿格),豎線 = 1×
      const ok = rows.filter(r => !r.small), star = new Set((rows[0] && rows[0].focus) || []), out = [];
      for (const { k, l } of this.btPlayerCols) {
        const v = ok.map(r => r.ratio[k]).filter(x => x !== null && x !== undefined);
        if (!v.length) continue;
        const a = v.reduce((x, y) => x + y, 0) / v.length;
        const bad = k === 'down' ? a >= this.btDownHigh : a < this.btLow, good = k === 'down' ? a <= 0.6 : a >= 1.2;
        out.push({ k, l, v: a, w: Math.min(a, 2) / 2 * 100, star: star.has(k), cls: bad ? 'bt-lo' : (good ? 'bt-hi' : ''), tip: `${l}：${v.map(x => x.toFixed(2) + '×').join('、')}（新→舊）` });
      }
      return out;
    },
    btFlagText(f) { return { low: '連 3 場偏低', injured: '重傷偏多', star: '穩定高手' }[f] || f; },
    btNum(n) { return n >= 100000000 ? `${(n / 100000000).toFixed(2)}億` : (n >= 10000 ? `${n < 100000 ? Math.round(n / 1000) / 10 : Math.round(n / 10000).toLocaleString()}萬` : n.toLocaleString()); },   // 傷害動輒上千萬:一億以上用「億」(兩位小數),一萬到一億用「萬」(十萬以下留一位小數，如 1萬、1.5萬)
    btTime(t) { return t ? `${t.slice(5, 10).replace('-', '/')} ${t.slice(11, 16)}` : '時間不明'; },
    btSuggestText(e) { return `${e.type}${e.label ? ' ' + e.label : ''}${e.time ? ' ' + e.time : ''}`; },
    // ---------- 名冊貼上匯入 ----------
    openImport() { this.imOpen = true; this.imText = ''; this.imRows = null; this.imBlocks = null; this.imFileName = ''; },
    // 上傳遊戲戰後數據 CSV:檔案裡有兩個陣營,預設選和現有名冊重疊最多的那個;選定自己幫會那一邊後,新增/重新入幫/職業變更預設都勾好,看不懂職業的要自己處理
    async imFile(ev) {
      const f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!f) return;
      if (f.size > 250000) { this.say('檔案太大，不是遊戲匯出的數據檔？', 'err'); return; }
      this.imBusy = true;
      try {
        const r = await this.api('POST', '/api/members/import-csv-preview', { text: await f.text() });
        this.imBlocks = r.blocks; this.imFileName = f.name;
        const best = r.blocks.reduce((b0, b, i) => (b.matched > r.blocks[b0].matched ? i : b0), 0);
        this.imBlock = r.blocks[best].matched > 0 ? best : -1;   // 和名冊都對不上(新幫會)就不猜,請使用者自己選哪一邊
        this.imPickBlock();
      } catch (e) { this.say(e.message, 'err'); }
      this.imBusy = false;
    },
    imPickBlock() {
      this.imFilter = ''; this.imKind = '';
      if (this.imBlock < 0) { this.imRows = []; return; }
      const rank = { new: 0, returning: 1, update: 2, bad_class: 3 };   // 新增排最前面,需要處理的排最後
      const rows = this.imBlocks[this.imBlock].rows.filter(r => !['same', 'dup', 'bad_name'].includes(r.status));
      this.imRows = rows.map(r => ({ ...r, pick: !!r.cls && r.status !== 'bad_class', source: '' })).sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9) || a.line - b.line);
    },
    imPicked() { return this.imRows ? this.imRows.filter(r => r.pick && r.cls) : []; },
    imPickAll(on) { (this.imRows || []).forEach(r => { r.pick = on && !!r.cls; }); },
    imPickOnly(status) { (this.imRows || []).forEach(r => { r.pick = r.status === status && !!r.cls; }); },
    imStat() {   // 這個陣營的各類人數(摘要列用)
      const rows = this.imBlocks && this.imBlock >= 0 ? this.imBlocks[this.imBlock].rows : [];
      const n = s => rows.filter(r => r.status === s).length;
      return { new: n('new'), update: n('update'), returning: n('returning'), bad_class: n('bad_class'), same: n('same') };
    },
    imShown() { return (this.imRows || []).filter(r => !this.imFilter || r.status === this.imFilter); },
    imPickedText() {   // 按鈕上寫清楚這次會做什麼
      const p = this.imPicked(), c = s => p.filter(r => r.status === s).length;
      const parts = [['新增', c('new')], ['職業變更', c('update')], ['重新入幫', c('returning')]].filter(x => x[1]).map(x => `${x[0]} ${x[1]}`);
      return `加入勾選的 ${p.length} 人` + (parts.length ? `(${parts.join('、')})` : '');
    },
    imSetKind() { (this.imRows || []).forEach(r => { if (r.status === 'new') r.source = this.imKind; }); },   // 新增的人一次設定類別,不用逐列改
    imTag(r) { return { new: 'green', update: 'gold', returning: '', bad_class: 'red' }[r.status] || ''; },
    imSameCount() { return this.imBlocks && this.imBlock >= 0 ?this.imBlocks[this.imBlock].rows.filter(r => r.status === 'same').length : 0; },
    imBackToText() { this.imBlocks = null; this.imRows = null; this.imFileName = ''; },
    async imParse() {
      this.imBusy = true;
      try { const r = await this.api('POST', '/api/members/import-preview', { text: this.imText }); this.imRows = r.rows; }
      catch (e) { this.say(e.message, 'err'); }
      this.imBusy = false;
    },
    imPickCls(r) {   // 職業看不懂的列,選好職業後自動改成新增或更新
      if (r.cls && r.action === 'skip' && r.status === 'bad_class') r.action = r.existing_id ? 'update' : 'add';
    },
    imCount(a) { return this.imRows ? this.imRows.filter(r => r.action === a && r.cls).length : 0; },
    imGroupText(r) {   // 匯入預覽的幫別/俱樂部欄:null = 沒填(新人會放第一個幫、已有的人不變)
      if (r.gid === '' && r.cid === '') return '外援';
      const g = r.gid ? this.groupName(r.gid) : '', c = r.cid ? this.groupName(r.cid) : '';
      if (g || c) return [g, c].filter(Boolean).join(' / ');
      if (r.gid == null && r.cid == null) return r.existing_id ? '不變' : `${(this.groups.guilds[0] || {}).name || ''}（預設）`;
      return '無';
    },
    async imXlsx(ev) {   // 載入 Excel(.xlsx):送到伺服器讀第一個工作表,和貼上文字一樣先預覽
      const f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!f) return;
      if (f.size > 1000000) { this.say('檔案太大（上限 1MB）', 'err'); return; }
      this.imBusy = true;
      try {
        const data = await new Promise((ok, no) => { const rd = new FileReader(); rd.onload = () => ok(String(rd.result).split(',')[1] || ''); rd.onerror = () => no(new Error('讀不到檔案')); rd.readAsDataURL(f); });
        const r = await this.api('POST', '/api/members/import-xlsx-preview', { data });
        this.imRows = r.rows; this.imText = ''; this.say(`已讀取「${f.name}」，共 ${r.rows.length} 列，確認後按下方按鈕匯入`);
      } catch (e) { this.say(e.message, 'err'); }
      this.imBusy = false;
    },
    imStatusText(r) {
      return { new: '新增', same: '已有，資料相同', update: r.changes && r.changes.length ? `變更：${r.changes.join('、')}` : `職業變更（${r.existing_cls} → ${r.cls}）`, returning: '曾離幫，重新入幫', dup: '貼上內容中重複', bad_class: '看不懂職業', bad_name: '沒有名字' }[r.status];
    },
    async imApply() {
      const rows = this.imBlocks
        ? this.imPicked().map(r => ({ name: r.name, cls: r.cls, note: '', source: r.source || '', action: r.existing_id ? 'update' : 'add' }))
        : this.imRows.filter(r => r.action !== 'skip' && r.cls).map(r => ({ name: r.name, cls: r.cls, cls2: r.cls2 || null, gid: r.gid ?? null, cid: r.cid ?? null, note: r.note || '', source: r.source || '', action: r.action }));
      if (!rows.length) { this.say('沒有要匯入的列', 'err'); return; }
      this.imBusy = true;
      try {
        const maxId = Math.max(0, ...this.members.map(x => x.id));
        const r = await this.api('POST', '/api/members/import', { rows });
        const m = await this.api('GET', '/api/members'); this.members = m.members;
        this.newIds = r.added ? this.members.filter(x => x.id > maxId).map(x => x.id) : [];   // 匯入後只看這次新增的人,方便檢查歸屬有沒有放對
        this.onlyNew = this.newIds.length > 0;
        this.rgid = this.rcid = this.rq = this.rcls = this.rkind = '';
        this.imOpen = false; this.say(`已匯入：新增 ${r.added} 人，更新 ${r.updated} 人，略過 ${r.skipped} 人`);
      } catch (e) { this.say(e.message, 'err'); }
      this.imBusy = false;
    },
    isPending(m) { return (m.note || '').includes('待確認'); },
    // 確認名字無誤:把備註裡含「待確認」的那段拿掉
    async confirmMember(m) {
      const note = (m.note || '').split(/[,，;；、]/).filter(x => !x.includes('待確認')).join(',').trim();
      await this.patchMember(m, { note });
      this.say(`已確認「${m.name}」`);
    },
    async confirmAllPending() {
      const list = this.activeMembers.filter(m => this.isPending(m));
      if (!list.length || !(await this.ask(`把目前 ${list.length} 位「待確認」都標為已確認？`))) return;
      for (const m of list) await this.confirmMember(m);
    },
    fullGroupsOf(gid, cid) {   // 新增成員時,選的組別已滿員的名稱(提醒用,不擋)
      return this.groupStats.filter(s => s.full && (s.id === gid || s.id === cid)).map(s => `${s.name} ${s.n}/${s.cap}`);
    },
    async addMember() {
      if (this.nm.trial) { /* 試訓:不受名冊人數上限影響 */ }
      else if (this.gOn) {
        const full = this.nm.ext ? [] : this.fullGroupsOf(this.nm.gid, this.nm.cid);
        if (full.length && !(await this.ask(`${full.join('、')} 已滿員，確定還要再新增嗎？`))) return;
      } else if (!this.nm.source && this.guildFull && !(await this.ask(`幫會成員已經 ${this.guildMembers.length} 人（滿員 ${this.GUILD_CAP} 人），確定還要再新增嗎？`))) return;
      try {
        const ext = this.gOn && this.nm.ext;   // 勾了外援:幫別、俱樂部一律送空
        const body = this.nm.trial ? { name: this.nm.name.trim(), cls: this.nm.cls, source: '試訓' }   // 試訓:名字、職業可不填
          : this.gOn ? { name: this.nm.name, cls: this.nm.cls || this.classes[0], position: this.nm.position, gid: ext ? '' : (this.nm.gid || ''), cid: ext ? '' : (this.nm.cid || '') }
          : { name: this.nm.name, cls: this.nm.cls || this.classes[0], position: this.nm.source || this.nm.position, source: this.nm.source };   // 俱樂部/外援的職位記成類別(同舊的排表頁新增)
        const r = await this.api('POST', '/api/members', body); this.members.push(r); this.addMemberOpen = false;
        if (this.nmBoard) {   // 從排表頁新增:直接選取,左邊名單要看得到他
          if (r.external) { if (this.kindOf(r) === '俱樂部') this.showClub = true; else this.showExternal = true; }
          this.selected = r.id; this.selKey = null; this.say('已新增，點一個位置放進去');
        } else this.say('已新增');
        this.nm = { name: '', cls: this.nm.cls || this.classes[0], position: '幫眾', source: '', gid: '', cid: '', ext: false, trial: false };
      } catch (e) { this.say(e.message, 'err'); }
    },
    nmTrialToggle() {   // 勾試訓:職業預設「未定」、不選組別;取消勾選回到一般新增
      if (this.nm.trial) { this.nm.ext = false; this.nm.cls = ''; }
      else this.nm.cls = this.classes[0];
    },
    nmExtToggle() {   // 勾外援:幫別、俱樂部顯示為「無」並停用;取消勾選時恢復原本選的
      if (this.nm.ext) { this._nmPrev = [this.nm.gid, this.nm.cid]; this.nm.gid = ''; this.nm.cid = ''; }
      else if (this._nmPrev) { [this.nm.gid, this.nm.cid] = this._nmPrev; }
    },
    openAddMember(fromBoard) {   // 名冊與排表頁共用的新增成員視窗
      this.nmBoard = !!fromBoard;
      this.nm = { ...this.nm, name: '', ext: false, trial: false, cls: this.nm.cls || this.classes[0] };
      if (!this.gOn) return void (this.addMemberOpen = true);
      // 預設幫別:排表頁用這場範圍內的第一個幫;名冊用目前篩選的幫別;都沒有就第一個幫
      const scoped = fromBoard ? this.groups.guilds.find(g => !this.evScope.length || this.evScope.includes(g.id)) : null;
      const gid = fromBoard ? (scoped || this.groups.guilds[0] || {}).id || '' : (this.rgid && this.rgid !== '-' ? this.rgid : (this.groups.guilds[0] || {}).id || '');
      const cid = fromBoard ? '' : (this.rcid && this.rcid !== '-' ? this.rcid : '');
      this.nm = { ...this.nm, gid, cid };
      this.addMemberOpen = true;
    },
    // ---------- 幫別與俱樂部設定(幫主) ----------
    // ---------- 幫主申請開啟多幫管理(還沒開啟的幫會:名冊頁工具列按鈕、「權限」頁一列) ----------
    // ---------- 戰報測試期的申請提醒(只跳給還沒開通、也還沒申請的幫主;「之後再說」每兩週再提醒一次,測試期結束後不再跳) ----------
    btPromoKey() { return `nsh.btPromo.${this.auth.guild_id || ''}`; },
    checkBtPromo() {
      if (!(this.multi && this.auth.ok && !this.auth.demo && this.auth.role === 'owner')) return;
      if (this.levelOf('battle') >= 1 || this.btSent) return;
      if (new Date().toISOString().slice(0, 10) > this.BT_FREE_UNTIL) return;
      let last = 0; try { last = +localStorage.getItem(this.btPromoKey()) || 0; } catch (e) { /* 沒有儲存空間就每次都提醒 */ }
      this.btPromo = Date.now() - last >= 14 * 86400000;
    },
    btPromoLater() { this.btPromo = false; try { localStorage.setItem(this.btPromoKey(), String(Date.now())); } catch (e) { /* 存不了就下次再提醒 */ } },
    async btPromoApply() { await this.requestBattle(); this.btPromo = false; },
    async requestBattle() {   // 戰報免費但要申請:送到站長的意見清單,開通後幫主會收到通知
      this.mgBusy = true;
      try {
        const r = await this.api('POST', '/api/me/feature-request', { feature: 'battle' });
        this.btSent = '1'; try { localStorage.setItem(this.mgKey('bt-sent'), '1'); } catch (e) { /* 忽略 */ }
        this.say(r.already ? '之前已經申請過了，站長會盡快聯絡你' : '已送出申請，站長會盡快聯絡你');
      } catch (e) { this.say(e.message, 'err'); }
      this.mgBusy = false;
    },
    mgKey(kind) { return `nsh.mg.${kind}.${this.auth.guild_id || ''}`; },
    loadMgState() {
      try { this.mgSent = localStorage.getItem(this.mgKey('sent')) || ''; } catch (e) { /* 預設可申請 */ }
      try { this.btSent = localStorage.getItem(this.mgKey('bt-sent')) || ''; } catch (e) { /* 預設可申請 */ }
      try { this.mgHelpSeen = !!localStorage.getItem(this.mgKey('help')); } catch (e) { this.mgHelpSeen = true; }   // 沒看過說明就在按鈕上標「新」
    },
    openGroupHelp() { this.groupHelpOpen = true; this.mgHelpSeen = true; try { localStorage.setItem(this.mgKey('help'), '1'); } catch (e) { /* 忽略 */ } },
    async requestMultiGuild() {
      this.mgBusy = true;
      try {
        const r = await this.api('POST', '/api/me/feature-request', { feature: 'multi_guild' });
        this.mgSent = '1'; try { localStorage.setItem(this.mgKey('sent'), '1'); } catch (e) { /* 忽略 */ }
        this.say(r.already ? '之前已經申請過了，站長會盡快聯絡你' : '已送出申請，站長會盡快聯絡你');
      } catch (e) { this.say(e.message, 'err'); }
      this.mgBusy = false;
    },
    openGroups() { this.gdraft = JSON.parse(JSON.stringify({ guilds: this.groups.guilds, clubs: this.groups.clubs })); this.grpOpen = true; },
    grpAdd(kind) {
      const list = this.gdraft[kind];
      if (list.length >= 10) { this.say('最多 10 個', 'err'); return; }
      list.push(kind === 'guilds' ? { id: '', name: '', cap: 80 } : { id: '', name: '', cap: 90, welfare: false });
    },
    grpRemove(kind, i) {
      if (kind === 'guilds' && this.gdraft.guilds.length <= 1) { this.say('至少要留一個幫別', 'err'); return; }
      const x = this.gdraft[kind][i];
      const n = x.id ? this.activeMembers.filter(m => m[kind === 'guilds' ? 'gid' : 'cid'] === x.id).length : 0;
      if (n) { this.say(`「${x.name}」還有 ${n} 人，請先把他們改到別處再刪除`, 'err'); return; }
      this.gdraft[kind].splice(i, 1);
    },
    async saveGroups() {
      this.grpBusy = true;
      try {
        this.groups = await this.api('PUT', '/api/groups', this.gdraft);
        const m = await this.api('GET', '/api/members'); this.members = m.members;   // 「計福利」可能改變誰算外援
        this.grpOpen = false; this.say('幫別與俱樂部設定已儲存');
      } catch (e) { this.say(e.message, 'err'); }
      this.grpBusy = false;
    },
    async toggleGroups(g, on, el) {
      const msg = on
        ? `確定替「${g.name}」開啟「多幫管理」？

・第一次開啟會自動轉換名冊：幫會成員歸進第一個幫，俱樂部成員歸進俱樂部1
・會發一則站內通知給該幫會的幫主
・之後可以再關閉，資料不會刪除`
        : `確定替「${g.name}」關閉「多幫管理」？

資料會保留，名冊與排表回到舊畫面。曾打開「計福利」的俱樂部，只在俱樂部的成員會被當成一般成員計分。`;
      if (!(await this.ask(msg))) { if (el) el.checked = !on; return; }   // 取消:把勾選框還原,不做任何事
      try { const r = await this.api('PUT', `/api/admin/guilds/${g.id}/groups`, { enabled: on }); g.groups_on = r.groups.enabled; this.say(`「${g.name}」已${on ? '開啟' : '關閉'}多幫管理`); }
      catch (e) { this.say(e.message, 'err'); await this.loadAdmin(); }
    },
    historyText(m) { return m.class_history.map(h => `${h.at.slice(0, 10)} ${h.from} → ${h.to}`).join('\n'); },

    // ---------- 規則 ----------
    async saveRules() {
      try {
        const saved = await this.api('PUT', '/api/rules' + this.rulesQuery(), this.R);
        if (!this.rgrp) this.rules = saved;
        this.R = JSON.parse(JSON.stringify(saved));
        await this.loadCustomRules();
        this.say(this.rgrp ? `「${this.groupName(this.rgrp)}」的規則已儲存` : '規則已儲存');
      } catch (e) { this.say(e.message, 'err'); }
    },
    // ---------- 各組別獨立規則(多幫管理) ----------
    rulesQuery() { return this.gOn && this.rgrp ? `?group=${encodeURIComponent(this.rgrp)}` : ''; },
    groupName(id) { const x = [...this.groups.guilds, ...this.groups.clubs].find(y => y.id === id); return x ? x.name : id; },
    async loadCustomRules() { try { this.customRules = this.gOn ? (await this.api('GET', '/api/rules/custom-groups')).groups : []; } catch (e) { this.customRules = []; } },
    async pickRulesGroup() {
      try { this.R = JSON.parse(JSON.stringify(await this.api('GET', '/api/rules' + this.rulesQuery()))); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async useSharedRules() {
      if (!(await this.ask(`「${this.groupName(this.rgrp)}」改回使用共用規則？這個組別自己設定的規則會刪除。`))) return;
      try { this.R = JSON.parse(JSON.stringify(await this.api('DELETE', `/api/rules/group/${encodeURIComponent(this.rgrp)}`))); await this.loadCustomRules(); this.say('已改回共用規則'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    async resetRules() {
      if (this.rgrp) { this.R = JSON.parse(JSON.stringify(this.rules)); this.say('已套入共用規則的內容，按「儲存規則」才會生效'); return; }
      if (!(await this.ask('還原成公告的預設規則？'))) return; this.rules = await this.api('POST', '/api/rules/reset'); this.R = JSON.parse(JSON.stringify(this.rules)); this.say('已還原');
    },
    async saveTemplate() {
      try { this.TL = await this.api('PUT', '/api/templates', this.TL); this.say('陣容已儲存，新增場次時會使用'); }
      catch (e) { this.say(e.message, 'err'); }
    },
    tplAdd(copy) {
      const base = copy ? JSON.parse(JSON.stringify(this.T)) : { slots_per_team: this.T.slots_per_team, positions: {}, teams: JSON.parse(JSON.stringify(this.T.teams)) };
      base.id = 't' + Date.now().toString(36); base.name = copy ? this.T.name + ' 副本' : '新陣容';
      this.TL.templates.push(base); this.tpIdx = this.TL.templates.length - 1;
    },
    altsOf(ti, si) { const p = this.pos(ti, si); return p.alts || (p.cls2 ? [p.cls2] : []); },   // cls2 是舊格式(只讀,改的時候才轉)
    altToggle(ti, si, c) {   // 陣容頁:這格其他也可以的職業(最多 3 個)
      const p = this.pos(ti, si), a = [...this.altsOf(ti, si)], i = a.indexOf(c);
      if (i >= 0) a.splice(i, 1); else if (a.length >= 3) return this.say('每格最多再加 3 個職業', 'err'); else a.push(c);
      p.alts = a; delete p.cls2;
    },
    luShowDetail() {   // 技能/絕技欄:這套有填過就預設顯示,也可以手動開關
      if (this.luDetail !== null) return this.luDetail;
      return Object.values((this.T && this.T.positions) || {}).some(p => p && (p.skill || p.ult));
    },
    tplMemN(t) { return t ? Object.values(t.positions || {}).filter(p => p && p.member).length : 0; },
    tplMemOpts(cls, same) {   // 預設人員的選單:同職業(含副職)放上面,其他放下面
      const list = this.activeMembers.filter(m => !cls || (same ? (m.cls === cls || m.cls2 === cls) : (m.cls !== cls && m.cls2 !== cls)));
      return (!cls && same) ? [] : list.sort((a, b) => this.clsRank(a.cls) - this.clsRank(b.cls) || a.name.localeCompare(b.name, 'zh-Hant'));
    },
    async tplFromEvent() {   // 把目前排表的人放進這套陣容(預設人員)(隊伍數、每隊人數要一樣)
      const e = this.ev, T = this.T;
      if (!e) return;
      if (e.teams.length !== T.teams.length || (e.slots_per_team || 6) !== (T.slots_per_team || 6))
        return this.say(`隊伍配置不一樣（這場 ${e.teams.length} 隊 × ${e.slots_per_team || 6} 人，這套陣容 ${T.teams.length} 隊 × ${T.slots_per_team || 6} 人），沒辦法直接帶入`, 'err');
      if (this.tplMemCount && !(await this.ask('這套陣容已經有放人，要用目前排表的人取代嗎？'))) return;
      for (let ti = 0; ti < T.teams.length; ti++) for (let si = 0; si < (T.slots_per_team || 6); si++) {
        const p = this.pos(ti, si), mid = e.slots[`${ti}-${si}`];
        if (mid != null && this.memberMap[mid]) p.member = mid; else delete p.member;
      }
      this.say('已帶入，按「儲存陣容」才會生效');
    },
    async tplClearMem() {
      if (!(await this.ask('清空這套陣容放的所有人？（職業、技能等設定不變）'))) return;
      Object.values(this.T.positions || {}).forEach(p => { if (p) delete p.member; });
      this.say('已清空，按「儲存陣容」才會生效');
    },
    async tplDel() {
      if (this.TL.templates.length < 2) return this.say('至少要保留一套陣容', 'err');
      if (!(await this.ask(`刪除「${this.T.name}」？已建立的場次不受影響。`))) return;
      const id = this.T.id; this.TL.templates.splice(this.tpIdx, 1); this.tpIdx = 0;
      for (const k of Object.keys(this.TL.template_defaults)) if (this.TL.template_defaults[k] === id) this.TL.template_defaults[k] = this.TL.templates[0].id;
    },
    defaultTplName(type) { if (type === '龍虎領地戰') type = '幫戰'; const id = this.TL && this.TL.template_defaults[type]; const t = this.TL && this.TL.templates.find(x => x.id === id); return t ? t.name : ''; },
    tplCount(kind) { return this.T.teams.filter(t => t.kind === kind).length; },
    // ---------- 陣容:團設定(團名、進攻/防守、每團幾隊;全部最多 MAX_TEAMS 隊) ----------
    // 隊伍增減或換位置時,每個位置的預設職業(positions 的 "隊序-位序")要跟著搬到新的隊序
    tplApply(items) {
      const T = this.T, old = T.positions || {}, pos = {};
      items.forEach((it, ni) => {
        const src = it.from != null ? it.from : it.copyFrom;
        if (src == null) return;
        for (let si = 0; si < (T.slots_per_team || 6); si++) { const p = old[`${src}-${si}`]; if (p) { pos[`${ni}-${si}`] = { ...p }; if (it.from == null) delete pos[`${ni}-${si}`].member; } }   // 新增的隊伍複製職業設定,但不複製預設人員
      });
      T.teams = items.map(it => it.team); T.positions = pos;
    },
    tplItems() { return this.T.teams.map((team, i) => ({ team, from: i })); },
    tplRenameGroup(ri, ev) {
      const name = ev.target.value.trim().slice(0, 20), row = this.lineupRows[ri];
      if (!name) { ev.target.value = row.group; return; }
      if (this.lineupRows.some((r, i) => i !== ri && r.group === name)) { this.say('已經有同名的團，請換一個名字', 'err'); ev.target.value = row.group; return; }
      row.items.forEach(it => { it.t.group = name; });
    },
    tplSetKind(ri, kind) { this.lineupRows[ri].items.forEach(it => { it.t.kind = kind; }); },
    tplSetCount(ri, n) {
      const row = this.lineupRows[ri], cur = row.items.length, total = this.T.teams.length;
      n = Math.round(Number(n)); if (!Number.isFinite(n)) return;
      if (n > MAX_PER_GROUP) this.say(`每團最多 ${MAX_PER_GROUP} 隊`, 'err');
      n = Math.max(1, Math.min(n, MAX_PER_GROUP, cur + (MAX_TEAMS - total)));
      if (n === cur) { this.$forceUpdate(); return; }
      const idx = row.items.map(it => it.ti), items = this.tplItems(), last = idx[idx.length - 1];
      if (n > cur) {
        const add = [];
        for (let k = cur + 1; k <= n; k++) add.push({ team: { name: `${ri + 1}-${k}`, group: row.group, kind: row.items[0].t.kind, note: '' }, from: null, copyFrom: last });
        items.splice(last + 1, 0, ...add);   // 新隊伍接在這團最後面,並沿用這團最後一隊的位置預設
      } else {
        items.splice(idx[n], cur - n);       // 從這團的最後面減少
      }
      this.tplApply(items);
      if (total + (n - cur) >= MAX_TEAMS && n > cur) this.say(`全部隊伍最多 ${MAX_TEAMS} 隊`);
    },
    tplAddGroup() {
      if (this.T.teams.length >= MAX_TEAMS) return this.say(`全部隊伍最多 ${MAX_TEAMS} 隊`, 'err');
      let name = `第${this.lineupRows.length + 1}團`; let k = 1;
      while (this.lineupRows.some(r => r.group === name)) name = `第${this.lineupRows.length + 1 + (k++)}團`;
      const items = this.tplItems(); items.push({ team: { name: `${this.lineupRows.length + 1}-1`, group: name, kind: 'attack', note: '' }, from: null });
      this.tplApply(items);
    },
    async tplDelGroup(ri) {
      if (this.lineupRows.length < 2) return this.say('至少要保留一個團', 'err');
      const row = this.lineupRows[ri], drop = new Set(row.items.map(it => it.ti));
      const hasPos = [...drop].some(ti => Object.keys(this.T.positions || {}).some(k => k.startsWith(ti + '-')));
      if (hasPos && !(await this.ask(`刪除「${row.group || '未分群'}」？這 ${row.items.length} 隊的位置預設也會一起刪除。`))) return;
      this.tplApply(this.tplItems().filter(it => !drop.has(it.from)));
    },
  },

  watch: {
    leaveModal(v) { if (v) this.openLeave(); },
    ev: { deep: true, handler() { this.queueCheck(); } },   // 排表有變就(稍等一下)請伺服器重新檢查
    'auth.announce_unread'() { this.loadAnnCard(); },   // 紅點數字一變(登入、即時推播、看完)就更新公告卡片
  },
}).component('sky-bg', SKY_BG).component('site-foot', SITE_FOOT).component('emoji-picker', EMOJI_PICKER).mount('#app');
