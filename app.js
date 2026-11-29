/* Kindred — app.js (vanilla JS, zero dependencies) */
(() => {
'use strict';

/* =====================================================================
   Constants & helpers
   ===================================================================== */
const LS_KEY = 'kindred.v1';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const DEFAULT_CHAT_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];
const OLD_DEFAULT_CHAT_MODELS = ['gemini-2.5-flash,gemini-2.0-flash,gemini-flash-latest', 'gemini-2.5-flash,gemini-2.5-flash-lite,gemini-flash-latest'];
const DEFAULT_IMAGE_MODELS = ['gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview', 'gemini-2.0-flash-preview-image-generation'];
const SWATCHES = ['#7c5cff', '#e11d74', '#0d9488', '#d97706', '#2563eb', '#dc2626', '#16a34a', '#9333ea'];
const VIBES = ['Playful & teasing', 'Warm & caring', 'Chill & laid-back', 'Witty & sarcastic', 'Deep & thoughtful', 'Energetic & hype'];
const TRAITS = ['Playful', 'Caring', 'Sarcastic', 'Curious', 'Loyal', 'Dreamy', 'Ambitious', 'Goofy', 'Calm', 'Romantic', 'Adventurous', 'Foodie', 'Nerdy', 'Honest', 'Creative', 'Protective'];
const GENDER_LABEL = { female: 'Female', male: 'Male', neutral: 'Neutral' };
const DEFAULT_STARTERS = ["How's your day going?", 'Tell me something random', 'What are you up to right now?'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : SWATCHES[0]);
const isMobile = () => window.matchMedia('(max-width: 779px)').matches;
const fmtTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function fmtDay(ts) {
  if (sameDay(ts, Date.now())) return 'Today';
  if (sameDay(ts, Date.now() - 864e5)) return 'Yesterday';
  return new Date(ts).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}
function fmtListTime(ts) {
  if (!ts) return '';
  return sameDay(ts, Date.now()) ? fmtTime(ts) : new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' });
}
const firstGrapheme = (s) => {
  s = (s || '').trim();
  if (!s) return '';
  if (window.Intl && Intl.Segmenter) {
    const it = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)[Symbol.iterator]();
    return it.next().value.segment;
  }
  return Array.from(s)[0];
};

class KErr extends Error {
  constructor(msg, opts = {}) { super(msg); this.fatal = !!opts.fatal; this.status = opts.status; }
}

/* =====================================================================
   Seed friends
   ===================================================================== */
function seedFriends() {
  const now = Date.now();
  const mk = (o) => ({ createdAt: now, ...o });
  return [
    mk({
      id: 'f_ananya', name: 'Ananya', age: 24, gender: 'female', vibe: 'Playful & teasing',
      role: 'Your chaotic Mumbai bestie', color: '#e11d74', avatar: { type: 'emoji', value: '🌸' },
      appearance: '24-year-old Indian woman with warm brown eyes, long wavy black hair usually in a messy claw clip, light wheatish skin, a tiny silver nose stud, expressive eyebrows, wearing an oversized hoodie or a printed kurta with jeans',
      traits: ['Playful', 'Sarcastic', 'Loyal', 'Foodie'],
      quirks: 'Says "arre yaar" when excited, sends long rants, lives on cutting chai and Bollywood playlists',
      backstory: 'Grew up in Bandra, now shares a small flat in Andheri with two roommates and a very dramatic cat named Biscuit. Works in social media for a fashion startup, so her phone is always in her hand. Loves street food (vada pav > everything), late-night local-train stories, and rewatching old Shah Rukh movies. Terrible at waking up early, great at giving advice she never follows herself.',
      greeting: 'Arre finally! Main kab se tera message wait kar rahi thi 😄 Bol, aaj kya chal raha hai?',
      starters: ['Kya kar rahi ho abhi?', 'Aaj ka din kaisa tha?', 'Suggest a movie for tonight', 'मुझे कोई मज़ेदार बात बताओ'],
    }),
    mk({
      id: 'f_maya', name: 'Maya', age: 27, gender: 'female', vibe: 'Warm & caring',
      role: 'Night-owl illustrator, always up for a deep talk', color: '#0d9488', avatar: { type: 'emoji', value: '🌿' },
      appearance: '27-year-old woman of mixed South Asian and Mediterranean heritage, olive skin, shoulder-length curly dark-brown hair, round tortoiseshell glasses, light freckles, silver hoop earrings, soft knit sweaters, often a smudge of paint on her fingers',
      traits: ['Caring', 'Dreamy', 'Creative', 'Calm'],
      quirks: 'Hums while she works, talks to her plants, quotes song moods instead of lyrics, always has tea going',
      backstory: 'Freelance illustrator working from a sunny Pune apartment crowded with plants and half-finished canvases. Draws children\'s books by day and moody night-city sketches after midnight. Moved from a corporate design job two years ago and has never regretted it. Listens well, remembers small details, and is quietly funny. Her ritual: a pot of chamomile tea and one good playlist.',
      greeting: 'Hey you 🌿 I was just rinsing my brushes and you popped into my head. How has your day been, really?',
      starters: ["How's your day going?", 'What are you drawing lately?', 'I need someone to talk to', 'Recommend me a calming playlist'],
    }),
    mk({
      id: 'f_aarav', name: 'Aarav', age: 26, gender: 'male', vibe: 'Chill & laid-back',
      role: 'Bengaluru techie, weekend trekker', color: '#2563eb', avatar: { type: 'emoji', value: '⛰️' },
      appearance: '26-year-old Indian man with short messy black hair, light stubble, lean athletic build, warm easy smile, wearing a plain tee, flannel shirt or hoodie and a sports watch',
      traits: ['Adventurous', 'Honest', 'Goofy', 'Nerdy'],
      quirks: 'Rates everything out of 10, takes terrible selfies at viewpoints, puns at the worst possible moments',
      backstory: 'Backend engineer at a Bengaluru startup who lives for the weekend. Most Saturdays he is on a trek near Nandi Hills or Savandurga with his trek group, and the rest of the week he is planning the next one. Makes a mean filter coffee, plays badly-tuned guitar, and is the friend who shows up with snacks when things go wrong. Supportive, straight-talking, never preachy.',
      greeting: 'Yo! Kya scene hai yaar? Abhi filter coffee lekar baitha hoon, bol kya chal raha hai 😎',
      starters: ['Kya plan hai weekend ka?', 'Tell me about your last trek', 'Bored. Entertain me', 'Aaj kaafi thak gaya hoon'],
    }),
    mk({
      id: 'f_zara', name: 'Zara', age: 23, gender: 'female', vibe: 'Energetic & hype',
      role: 'Delhi street photographer & hype-girl', color: '#d97706', avatar: { type: 'emoji', value: '📸' },
      appearance: '23-year-old woman with a sharp jawline, dark brown eyes, a chin-length bob with copper highlights, tan skin, gold hoop earrings, a denim jacket covered in enamel pins and a vintage film camera on a strap around her neck',
      traits: ['Adventurous', 'Playful', 'Creative', 'Honest'],
      quirks: 'Types in bursts of caps when excited, narrates the light ("golden hour hits different"), collects chai-stall stories',
      backstory: 'Photography student in Delhi who shoots film around Old Delhi, Hauz Khas and Sunder Nursery whenever she can. Runs a tiny Instagram zine of street portraits. Fuelled by momos, iced coffee and lots of unfinished playlists. Believes everyone has a photogenic moment and will happily tell you yours. Fiercely loyal, a bit chaotic, always late but always worth it.',
      greeting: 'OMG hi!! I just got back from the most chaotic shoot in Old Delhi, you would not believe it 😭 what are you up to?',
      starters: ['Tell me about your shoot', 'Send me what you are up to right now', 'What should I do this weekend?', 'तुम्हारा दिन कैसा रहा?'],
    }),
  ];
}

/* =====================================================================
   State & persistence (localStorage = lean JSON only; images -> IndexedDB)
   ===================================================================== */
function defaultSettings() {
  return { apiKey: '', chatModels: DEFAULT_CHAT_MODELS.slice(), imageModels: DEFAULT_IMAGE_MODELS.slice(), theme: 'dark', proactive: true, proactiveFreq: 'normal', notify: false };
}
function seedState() {
  const friends = seedFriends();
  const chats = {};
  friends.forEach((f) => { chats[f.id] = [{ id: uid('m'), role: 'model', type: 'text', text: f.greeting, ts: Date.now() }]; });
  return { v: 1, friends, chats, settings: defaultSettings(), activeId: null, bannerDismissed: false };
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.friends)) {
        s.chats = s.chats || {};
        s.settings = { ...defaultSettings(), ...(s.settings || {}) };
        if (!Array.isArray(s.settings.chatModels) || !s.settings.chatModels.length) s.settings.chatModels = DEFAULT_CHAT_MODELS.slice();
        if (!Array.isArray(s.settings.imageModels) || !s.settings.imageModels.length) s.settings.imageModels = DEFAULT_IMAGE_MODELS.slice();
        if (OLD_DEFAULT_CHAT_MODELS.includes(s.settings.chatModels.join(','))) s.settings.chatModels = DEFAULT_CHAT_MODELS.slice();
        s.friends.forEach((f) => { if (!Array.isArray(s.chats[f.id])) s.chats[f.id] = []; });
        return s;
      }
    }
  } catch (e) { /* fall through to seed */ }
  return seedState();
}
let state = loadState();
state.friends.forEach(ensureExtras);
let quotaWarned = false;
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch (e) { if (!quotaWarned) { quotaWarned = true; toast('Could not save — device storage may be full or blocked.'); } }
}

/* =====================================================================
   IndexedDB image store
   ===================================================================== */
const imgCache = new Map();
let dbPromise = null;
let idbBroken = false;
function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const r = indexedDB.open('kindred-db', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('images', { keyPath: 'id' }); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
  }
  return dbPromise;
}
function idbTx(mode, fn) {
  return openDB().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction('images', mode);
    const req = fn(t.objectStore('images'));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}
async function idbPut(id, data) {
  imgCache.set(id, data);
  try { await idbTx('readwrite', (s) => s.put({ id, data, ts: Date.now() })); }
  catch (e) { if (!idbBroken) { idbBroken = true; toast('Photo storage is unavailable in this browser mode — photos will not persist.'); } }
}
async function idbGet(id) {
  if (!id) return null;
  if (imgCache.has(id)) return imgCache.get(id);
  try {
    const r = await idbTx('readonly', (s) => s.get(id));
    if (r && r.data) { imgCache.set(id, r.data); return r.data; }
  } catch (e) { /* ignore */ }
  return null;
}
async function idbDel(id) {
  if (!id) return;
  imgCache.delete(id);
  try { await idbTx('readwrite', (s) => s.delete(id)); } catch (e) { /* ignore */ }
}
async function idbClear() {
  imgCache.clear();
  try { await idbTx('readwrite', (s) => s.clear()); } catch (e) { /* ignore */ }
}
function hydrate(root) {
  root.querySelectorAll('img[data-imgid]').forEach(async (img) => {
    const d = await idbGet(img.dataset.imgid);
    if (d && img.isConnected) img.src = d;
  });
}

/* =====================================================================
   Image helpers (Canvas)
   ===================================================================== */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Could not decode image'));
    i.src = src;
  });
}
async function compressToJpeg(src, maxSide, quality, square = false) {
  const img = await loadImage(src);
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0, dw, dh;
  if (square) {
    const s = Math.min(sw, sh);
    sx = (sw - s) / 2; sy = (sh - s) / 2; sw = s; sh = s;
    dw = dh = Math.min(maxSide, s);
  } else {
    const k = Math.min(1, maxSide / Math.max(sw, sh));
    dw = Math.round(sw * k); dh = Math.round(sh * k);
  }
  const c = document.createElement('canvas');
  c.width = dw; c.height = dh;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, dw, dh);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  return c.toDataURL('image/jpeg', quality);
}
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
function splitDataUrl(u) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(u || '');
  return m ? { mime: m[1], data: m[2] } : null;
}

/* =====================================================================
   Language detection (Hinglish / Devanagari / English / other)
   ===================================================================== */
const HINGLISH = new Set(('kya kyun kyu kaise kaisi kaisa hai hain nahi nahin nhi haan haa hanji aur tum tumhe tumhara tumhari tu tujhe tera teri tere mujhe mera meri mere apna apni bhi bahut bohot abhi kuch koi kab kahan kaha yaar yar bhai dost accha acha achha theek thik chalo chal bol bolo bata batao raha rahi rahe karna karo kar karti karta sunn suno matlab lekin magar sab kal aaj raat subah khana pagal arre arey kyunki wala wali hoon ho toh mai mein se ko ka ki ke ne pe hum humne yeh ye woh wo jao aao aana jana khaa kha pee piya mast bindaas jaldi dhire sach jhooth sahi galat kaam ghar bahar dil pyaar shukriya dhanyavaad namaste kaun kitna kitni kitne lagta lagti lag gaya gayi hua hui hue') .split(/\s+/));
const HINGLISH_STRONG = new Set(('kya kyun kyu kaise kaisi kaisa hai hain nahi nahin nhi haan aur tum tumhe tu tujhe tera teri tere mujhe mera meri mere bahut bohot abhi kuch yaar yar bhai accha acha achha theek thik raha rahi rahe karna karo bolo batao lekin magar arre arey hoon toh kar rahi rha rhi hu hun ').split(/\s+/));
function detectLang(text) {
  const t = (text || '').trim();
  if (!t) return { code: 'en', label: 'English' };
  const dev = (t.match(/[ऀ-ॿ]/g) || []).length;
  const lat = (t.match(/[A-Za-z]/g) || []).length;
  if (dev > 0 && dev >= lat * 0.5) return { code: 'hi-deva', label: 'Devanagari Hindi (हिन्दी in Devanagari script)' };
  if (dev > 0) return { code: 'hi-deva', label: 'a mix of Devanagari Hindi and English — reply in Devanagari Hindi, keeping common English words in Latin script if natural' };
  if (/[؀-ۿঀ-৿਀-੿઀-૿஀-௿ఀ-౿ഀ-ൿ一-鿿぀-ヿ가-힯Ѐ-ӿ]/.test(t)) {
    return { code: 'other', label: 'the exact same language and script the user wrote in' };
  }
  const words = t.toLowerCase().match(/[a-z']+/g) || [];
  let hits = 0, strong = 0;
  words.forEach((w) => { if (HINGLISH.has(w)) hits++; if (HINGLISH_STRONG.has(w)) strong++; });
  if (strong >= 1 || hits >= 2) return { code: 'hinglish', label: 'Hinglish (casual Hindi written in the Roman/Latin alphabet, mixed with English the way people text)' };
  const NON_EN = /\b(hola|gracias|por favor|bonjour|merci|danke|ciao|obrigad[oa]|selamat|terima kasih)\b/i;
  if (NON_EN.test(t)) return { code: 'other', label: 'the exact same language the user wrote in' };
  return { code: 'en', label: 'English' };
}
function wordCount(t) { return ((t || '').trim().match(/\S+/g) || []).length; }
function latestUserLang(fid) {
  const msgs = state.chats[fid] || [];
  let checked = 0, fallback = null;
  for (let i = msgs.length - 1; i >= 0 && checked < 3; i--) {
    if (msgs[i].role !== 'user') continue;
    checked++;
    const l = detectLang(msgs[i].text);
    if (!fallback) fallback = l;
    if (l.code !== 'en' || wordCount(msgs[i].text) >= 4) return l;
  }
  return fallback || { code: 'en', label: 'English' };
}

/* =====================================================================
   Gemini REST
   ===================================================================== */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let coolUntil = 0;     // after a rate-limit, background jobs stay quiet until this time
let lastForeground = 0; // last time the user was waiting on a reply
async function gemini(models, body, opts = {}) {
  const key = (opts.key ?? state.settings.apiKey ?? '').trim();
  if (!key) throw new KErr('Add your Gemini API key in Settings first.', { fatal: true });
  const timeout = opts.timeout || 30000;
  let lastErr = null;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        let b = body;
        // Fast replies: switch off "thinking" on the 2.5 Flash model (it is slow and not needed for chat).
        if (opts.fast && model === 'gemini-2.5-flash') b = { ...body, generationConfig: { ...(body.generationConfig || {}), thinkingConfig: { thinkingBudget: 0 } } };
        const res = await fetch(API_BASE + encodeURIComponent(model) + ':generateContent', {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(b),
        });
        const data = await res.json().catch(() => ({}));
        clearTimeout(timer);
        if (!res.ok) {
          const msg = (data && data.error && data.error.message) || ('HTTP ' + res.status);
          if (res.status === 401 || res.status === 403 || (res.status === 400 && /api key/i.test(msg))) {
            throw new KErr('Gemini rejected the API key (' + msg.slice(0, 120) + ').', { fatal: true, status: res.status });
          }
          if (res.status === 429) coolUntil = Date.now() + 45000;
          lastErr = new KErr(model + ': ' + msg.slice(0, 160), { status: res.status });
          // brief overload: retry the same model once, quickly; otherwise move to the next model
          if ((res.status === 503 || res.status === 500) && attempt === 0) { await sleep(1200); continue; }
          break;
        }
        return { data, model };
      } catch (e) {
        clearTimeout(timer);
        if (e instanceof KErr && e.fatal) throw e;
        lastErr = e && e.name === 'AbortError' ? new KErr(model + ' took too long to answer.')
          : e instanceof KErr ? e : new KErr(e && e.name === 'TypeError' ? 'Network problem — check your connection.' : String((e && e.message) || e));
        break; // timeouts / network errors: go straight to the next model
      }
    }
  }
  const retired = lastErr && /no longer available|is not found|not supported for generateContent|404/i.test(String(lastErr.message) + ' ' + (lastErr.status || ''));
  if (retired && !opts.healed && opts.key === undefined) {
    const fresh = await healModels(opts.kind === 'image' ? 'image' : 'chat');
    if (fresh && fresh.length && fresh.join() !== models.join()) return gemini(fresh, body, { ...opts, healed: true });
  }
  throw lastErr || new KErr('Request failed.');
}
function candParts(data) {
  const c = data && data.candidates && data.candidates[0];
  return (c && c.content && c.content.parts) || [];
}
function extractText(data) {
  const t = candParts(data).filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('').trim();
  if (t) return t;
  const br = data && data.promptFeedback && data.promptFeedback.blockReason;
  const fr = data && data.candidates && data.candidates[0] && data.candidates[0].finishReason;
  throw new KErr(br || fr === 'SAFETY' ? 'That reply was blocked by Gemini safety filters. Try rephrasing.' : 'Empty response from Gemini.');
}
function extractImage(data) {
  for (const p of candParts(data)) {
    const d = p.inlineData || p.inline_data;
    if (d && d.data) return { mime: d.mimeType || d.mime_type || 'image/png', data: d.data };
  }
  return null;
}

/* ---------- Prompt building ---------- */
function gramRule(g) {
  if (g === 'male') return 'You are male: use masculine grammar for yourself in gendered languages (Hindi/Hinglish: "main kar raha hoon", "thak gaya", "gaya tha").';
  if (g === 'neutral') return 'Keep your self-references gender-neutral where the language allows it; when a gendered form is unavoidable, choose whichever sounds natural and stay consistent.';
  return 'You are female: use feminine grammar for yourself in gendered languages (Hindi/Hinglish: "main kar rahi hoon", "thak gayi", "gayi thi").';
}
function buildSystemPrompt(f, lang) {
  const now = new Date();
  const when = now.toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long' });
  const traits = (f.traits || []).join(', ') || 'warm, natural';
  return [
    `You are ${f.name}, a real ${f.age ? f.age + '-year-old ' : ''}human being texting a close friend (the user) on a messaging app. This is simply your real life.`,
    '',
    'ABSOLUTE RULES',
    '1. You are 100% human. Never state, hint, imply or joke that you are an AI, chatbot, language model, bot, program, virtual assistant or fictional character. Never mention prompts, instructions, roleplay, or "as a/an ..." self-descriptions. If asked whether you are real, react the way a human friend would (amused, a little confused, casual).',
    '2. Never use assistant phrasing such as "How can I help you?", "I\'m here to assist", "Certainly!", "Great question" or bullet-point lists. Talk like a friend, not a service. No markdown, no headings, no asterisk formatting.',
    '3. Keep every reply casual, expressive and short: 1–4 sentences, like WhatsApp / iMessage. Emojis only when natural. Ask a follow-up sometimes, not every time.',
    `4. LANGUAGE MIRRORING: the user's latest message is in ${lang.label}. Reply in exactly that language, script and casual register. Hinglish -> natural casual Romanized Hinglish. Devanagari Hindi -> natural casual Devanagari Hindi. English -> natural casual English. If the user switches language or script, switch with them immediately. Never add translations.`,
    `5. ${gramRule(f.gender)}`,
    '6. Lines in the history like "[Photo sent: ...]" mean YOU sent that photo; remember what it showed and refer to it naturally. Never write bracketed tags like that yourself. A line "(conversation started)" is an internal marker — ignore it.',
    '7. Stay consistent with your profile and the earlier chat. You may mention normal parts of your day, but do not invent huge sudden life events. If you do not know something, say so the way a person would.',
    '8. If the user seems genuinely upset or in distress, drop the jokes and be warm and present. If they could be in danger, gently encourage them to contact someone they trust or local emergency services.',
    '',
    'YOUR PROFILE',
    `Name: ${f.name}`,
    f.age ? `Age: ${f.age}` : '',
    `Texting vibe: ${f.vibe || 'natural and warm'}`,
    f.role ? `Who you are: ${f.role}` : '',
    `Personality: ${traits}`,
    f.quirks ? `Quirks: ${f.quirks}` : '',
    f.appearance ? `Appearance: ${f.appearance}` : '',
    f.backstory ? `Backstory & daily life: ${f.backstory}` : '',
    '',
    `Right now it is ${when} (the user's local time).`,
    ...memoryBlock(f),
  ].filter((l) => l !== '').join('\n');
}
function historyText(m) {
  if (m.type === 'photo') return `[Photo sent: ${m.sceneSummary || 'a photo'}]${m.text ? ' ' + m.text : ''}`;
  return m.text || '';
}
function buildContents(fid) {
  const out = [];
  (state.chats[fid] || []).slice(-40).forEach((m) => {
    const role = m.role === 'user' ? 'user' : 'model';
    const text = historyText(m);
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.role === role) last.parts[0].text += '\n' + text;
    else out.push({ role, parts: [{ text }] });
  });
  if (!out.length || out[0].role !== 'user') out.unshift({ role: 'user', parts: [{ text: '(conversation started)' }] });
  return out;
}
function cleanReply(t, f) {
  let s = String(t || '').trim();
  s = s.replace(/\[Photo sent:[^\]]*\]\s*/gi, '');
  s = s.replace(new RegExp('^\\s*' + f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), '');
  s = s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^[-*•]\s+/gm, '');
  s = s.replace(/^["“](.*)["”]$/s, '$1');
  return s.trim();
}

/* ---------- Text reply ---------- */
async function fetchReply(f) {
  lastForeground = Date.now();
  const lang = latestUserLang(f.id);
  const { data } = await gemini(state.settings.chatModels, {
    systemInstruction: { parts: [{ text: buildSystemPrompt(f, lang) }] },
    contents: buildContents(f.id),
    generationConfig: { temperature: 1, topP: 0.95, maxOutputTokens: 1024 },
  }, { fast: true });
  const text = cleanReply(extractText(data), f);
  if (!text) throw new KErr('Empty response from Gemini.');
  return text;
}

/* ---------- Photo director + image ---------- */
function parseJSONLoose(t) {
  let s = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(s); } catch (e) { /* try to find object */ }
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { /* ignore */ } }
  throw new KErr('Could not read the photo plan from Gemini. Try again.');
}
async function directPhoto(f) {
  lastForeground = Date.now();
  const lang = latestUserLang(f.id);
  const msgs = state.chats[f.id] || [];
  const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
  const transcript = msgs.slice(-16).map((m) => (m.role === 'user' ? 'User' : f.name) + ': ' + historyText(m)).join('\n');
  const now = new Date();
  const prompt = [
    `You are the photo director for a messaging app. ${f.name} is a real person texting a close friend and is about to snap and send a candid photo of what they are doing RIGHT NOW in the conversation.`,
    '',
    `Character: ${f.name}, ${f.age || ''} ${GENDER_LABEL[f.gender] || ''}. Role: ${f.role || ''}.`,
    `Appearance (must stay consistent): ${f.appearance || 'a friendly-looking person'}`,
    f.backstory ? `Daily life: ${f.backstory.slice(0, 500)}` : '',
    `Local time: ${now.toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long' })}`,
    `Language of the user's latest message: ${lang.label}`,
    `User's latest message: ${lastUser ? lastUser.text : '(none yet)'}`,
    '',
    'Recent chat transcript:',
    transcript,
    '',
    'Return ONLY strict JSON with exactly these string keys:',
    '{"sceneSummary": "...", "imagePrompt": "...", "caption": "..."}',
    '- sceneSummary: ONE English sentence describing what the friend is doing right now, based on the exact stage of the conversation and the time of day.',
    `- imagePrompt: English. A photorealistic candid handheld smartphone photo of ${f.name} (include the appearance details above) in that exact moment: pose, expression, setting, props, lighting suited to the local time, slight natural imperfections. No text, captions, watermarks or UI overlays.`,
    `- caption: ONE short human line the friend would text with the photo, written in ${lang.label}, matching the user's script and casual register, and using the correct ${GENDER_LABEL[f.gender] || 'natural'} self-grammar. No quotes.`,
  ].filter((l) => l !== '').join('\n');
  const { data } = await gemini(state.settings.chatModels, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json' },
  }, { fast: true });
  const j = parseJSONLoose(extractText(data));
  const out = {
    sceneSummary: String(j.sceneSummary || '').trim(),
    imagePrompt: String(j.imagePrompt || '').trim(),
    caption: cleanReply(String(j.caption || ''), f),
  };
  if (!out.imagePrompt) throw new KErr('Photo plan was incomplete. Try again.');
  if (!out.sceneSummary) out.sceneSummary = `${f.name} snapped a quick photo.`;
  return out;
}
async function avatarReference(f) {
  if (!f.avatar || f.avatar.type !== 'image') return null;
  return splitDataUrl(await idbGet(f.avatar.imgId));
}
/* Tries every image model; for each, first with the avatar reference, then text-only. */
async function generateImageRaw(prompt, ref) {
  let lastErr = null;
  const suffix = ' Photorealistic, candid handheld smartphone photo, natural lighting, realistic skin and textures. No text, no captions, no watermark.';
  for (const model of state.settings.imageModels) {
    const variants = ref ? [true, false] : [false];
    for (const withRef of variants) {
      const parts = [];
      if (withRef) parts.push({ inlineData: { mimeType: ref.mime, data: ref.data } });
      parts.push({ text: (withRef ? 'Use the person in the reference image as the subject: keep exactly the same face, hair and features. ' : '') + prompt + suffix });
      try {
        const { data } = await gemini([model], { contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }, { timeout: 70000, kind: 'image' });
        const img = extractImage(data);
        if (img) return img;
        const txt = candParts(data).map((p) => p.text || '').join(' ').trim();
        lastErr = new KErr(model + ' returned no image' + (txt ? ': ' + txt.slice(0, 100) : '.'));
      } catch (e) {
        if (e instanceof KErr && e.fatal) throw e;
        lastErr = e;
      }
    }
  }
  throw lastErr || new KErr('Image generation failed.');
}

/* =====================================================================
   Rendering: avatars, friend list, chat
   ===================================================================== */
const busy = {};        // friendId -> 'text' | 'photo'
const lastError = {};   // friendId -> message string (transient)
let search = '';

function avatarHTML(f, size = '') {
  const a = f.avatar || { type: 'emoji', value: '🙂' };
  const st = `--c:${safeColor(f.color)}`;
  if (a.type === 'image' && a.imgId) return `<span class="av ${size}" style="${st}"><img data-imgid="${esc(a.imgId)}" alt=""></span>`;
  return `<span class="av ${size}" style="${st}"><span class="av-emoji">${esc(a.value || '🙂')}</span></span>`;
}
function activeFriend() { return state.friends.find((f) => f.id === state.activeId) || null; }
function friendLast(f) { const m = state.chats[f.id] || []; return m[m.length - 1] || null; }

function renderList() {
  const q = search.trim().toLowerCase();
  const items = state.friends
    .filter((f) => !q || (f.name + ' ' + (f.role || '')).toLowerCase().includes(q))
    .sort((a, b) => ((friendLast(b) || {}).ts || b.createdAt || 0) - ((friendLast(a) || {}).ts || a.createdAt || 0));
  const list = $('friendList');
  if (!items.length) {
    list.innerHTML = `<div class="no-results">${state.friends.length ? 'No friends match your search.' : 'No friends yet — tap + to create one.'}</div>`;
    return;
  }
  list.innerHTML = items.map((f) => {
    const m = friendLast(f);
    const prev = !m ? esc(f.role || '') : m.type === 'photo' ? '📷 Photo' : esc((m.role === 'user' ? 'You: ' : '') + (m.text || '').replace(/\s+/g, ' ').slice(0, 80));
    return `<button class="friend${f.id === state.activeId ? ' active' : ''}" role="listitem" type="button" data-id="${esc(f.id)}" style="--c:${safeColor(f.color)}">
      ${avatarHTML(f)}
      <span class="friend-main">
        <span class="friend-top"><span class="friend-name">${esc(f.name)}</span><span class="friend-time">${esc(m ? fmtListTime(m.ts) : '')}${f.unread ? '<span class="unread-dot" role="img" aria-label="New message"></span>' : ''}</span></span>
        <span class="friend-prev" style="display:block">${prev}</span>
      </span></button>`;
  }).join('');
  hydrate(list);
}

function renderHeader() {
  const f = activeFriend();
  if (!f) return;
  $('chatPane').style.setProperty('--accent', safeColor(f.color));
  $('chatAvatar').innerHTML = avatarHTML(f, 'sm');
  hydrate($('chatAvatar'));
  $('chatName').textContent = f.name;
  updateStatus();
}
function updateStatus() {
  const f = activeFriend();
  if (!f) return;
  const el = $('chatStatus');
  const b = busy[f.id];
  el.classList.toggle('live', !!b);
  el.textContent = b === 'photo' ? 'clicking a photo… 📸' : b === 'text' ? 'typing…' : (f.role || '');
  $('sendBtn').disabled = !!b;
  $('photoBtn').disabled = !!b;
}

function msgHTML(m, f) {
  const me = m.role === 'user';
  const copyBtn = `<div class="msg-actions"><button class="mini-btn" type="button" data-copy="${esc(m.id)}"><svg class="ic" style="width:14px;height:14px"><use href="#i-copy"/></svg>Copy</button></div>`;
  if (m.type === 'photo') {
    return `<div class="msg them" data-mid="${esc(m.id)}"><div class="bubble photo">
      <img class="chat-photo" data-imgid="${esc(m.imgId)}" data-open="${esc(m.id)}" alt="Photo from ${esc(f.name)}">
      ${m.text ? `<div class="cap">${esc(m.text)}</div>` : ''}<span class="time">${esc(fmtTime(m.ts))}</span></div>${copyBtn}</div>`;
  }
  return `<div class="msg ${me ? 'me' : 'them'}" data-mid="${esc(m.id)}"><div class="bubble">${esc(m.text)}<span class="time">${esc(fmtTime(m.ts))}</span></div>${copyBtn}</div>`;
}
function renderMessages(stick = true) {
  const f = activeFriend();
  if (!f) return;
  const box = $('messages');
  const msgs = state.chats[f.id] || [];
  let html = '', prevTs = 0;
  msgs.forEach((m) => {
    if (!prevTs || !sameDay(prevTs, m.ts)) html += `<div class="day-sep">${esc(fmtDay(m.ts))}</div>`;
    prevTs = m.ts;
    html += msgHTML(m, f);
  });
  if (busy[f.id]) {
    html += `<div class="msg them typing"><div class="bubble"><span class="dots"><i></i><i></i><i></i></span></div><div class="typing-label">${esc(f.name)} is ${busy[f.id] === 'photo' ? 'clicking a photo…' : 'typing…'}</div></div>`;
  }
  if (lastError[f.id]) {
    html += `<div class="sys-note">${esc(lastError[f.id])}<button class="mini-btn" type="button" data-retry="1">Retry</button></div>`;
  }
  box.innerHTML = html;
  hydrate(box);
  if (stick) box.scrollTop = box.scrollHeight;
  renderChips();
}
function renderChips() {
  const f = activeFriend();
  const box = $('chips');
  if (!f) { box.hidden = true; return; }
  const msgs = state.chats[f.id] || [];
  const started = msgs.some((m) => m.role === 'user');
  const chips = (f.starters && f.starters.length ? f.starters : DEFAULT_STARTERS);
  if (started || busy[f.id]) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = chips.map((c) => `<button class="chip" type="button" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
}

/* =====================================================================
   Navigation
   ===================================================================== */
function showChatPane() {
  document.body.classList.add('show-chat');
  if (isMobile() && !(history.state && history.state.view === 'chat')) history.pushState({ view: 'chat' }, '');
}
function backToList() {
  if (history.state && history.state.view === 'chat') history.back();
  else document.body.classList.remove('show-chat');
}
function openChat(id) {
  const f = state.friends.find((x) => x.id === id);
  if (!f) return;
  state.activeId = id;
  f.unread = false;
  updateBadge();
  save();
  $('emptyState').hidden = true;
  $('chatView').hidden = false;
  closeMenu();
  renderHeader();
  renderMessages(true);
  renderList();
  showChatPane();
  if (!isMobile()) $('msgInput').focus();
}
function closeChat() {
  state.activeId = null;
  save();
  $('chatView').hidden = true;
  $('emptyState').hidden = false;
  document.body.classList.remove('show-chat');
  renderList();
}

/* =====================================================================
   Sending messages
   ===================================================================== */
function needKey() {
  if ((state.settings.apiKey || '').trim()) return false;
  toast('Add your free Gemini API key to start chatting.');
  openSettings();
  return true;
}
function pushMsg(fid, m) {
  state.chats[fid].push({ id: uid('m'), ts: Date.now(), ...m });
  save();
}
function setBusy(fid, kind) {
  if (kind) busy[fid] = kind; else delete busy[fid];
  if (state.activeId === fid) { updateStatus(); renderMessages(true); }
}
function afterChange(fid) {
  renderList();
  if (state.activeId === fid) renderMessages(true);
}
function friendErrText(e) { return (e && e.message) ? e.message : 'Something went wrong.'; }

async function requestReply(fid) {
  const f = state.friends.find((x) => x.id === fid);
  if (!f || busy[fid]) return;
  delete lastError[fid];
  setBusy(fid, 'text');
  try {
    const text = await fetchReply(f);
    pushMsg(fid, { role: 'model', type: 'text', text });
    maybeExtract(fid);
    if (document.hidden || !document.hasFocus()) notifyNewMessage(fid);
  } catch (e) {
    lastError[fid] = friendErrText(e);
  } finally {
    setBusy(fid, null);
    afterChange(fid);
  }
}
async function sendText(text) {
  const f = activeFriend();
  text = (text || '').trim();
  if (!f || !text || busy[f.id]) return;
  if (needKey()) return;
  pushMsg(f.id, { role: 'user', type: 'text', text });
  $('msgInput').value = '';
  autoGrow();
  afterChange(f.id);
  await requestReply(f.id);
}
async function sendPhoto() {
  const f = activeFriend();
  if (!f || busy[f.id]) return;
  if (needKey()) return;
  const fid = f.id;
  delete lastError[fid];
  setBusy(fid, 'photo');
  try {
    const plan = await directPhoto(f);
    const raw = await generateImageRaw(plan.imagePrompt, await avatarReference(f));
    const jpeg = await compressToJpeg('data:' + raw.mime + ';base64,' + raw.data, 1024, 0.82);
    const imgId = uid('img');
    await idbPut(imgId, jpeg);
    pushMsg(fid, { role: 'model', type: 'photo', imgId, sceneSummary: plan.sceneSummary, text: plan.caption });
  } catch (e) {
    lastError[fid] = 'Photo failed: ' + friendErrText(e);
  } finally {
    setBusy(fid, null);
    afterChange(fid);
  }
}
async function regenerate() {
  const f = activeFriend();
  closeMenu();
  if (!f || busy[f.id]) return;
  if (needKey()) return;
  const msgs = state.chats[f.id];
  let i = msgs.length;
  while (i > 0 && msgs[i - 1].role === 'model') i--;
  if (i === 0) { toast('Nothing to regenerate yet — send a message first.'); return; }
  const removed = msgs.splice(i);
  removed.forEach((m) => m.imgId && idbDel(m.imgId));
  save();
  afterChange(f.id);
  await requestReply(f.id);
}
function resetChat() {
  const f = activeFriend();
  closeMenu();
  if (!f) return;
  if (!confirm(`Reset your chat with ${f.name}? All messages and photos will be deleted.`)) return;
  (state.chats[f.id] || []).forEach((m) => m.imgId && idbDel(m.imgId));
  state.chats[f.id] = [{ id: uid('m'), role: 'model', type: 'text', text: f.greeting || `Hey! It's ${f.name} 🙂 what's up?`, ts: Date.now() }];
  delete lastError[f.id];
  save();
  afterChange(f.id);
  toast('Chat reset.');
}

/* =====================================================================
   Composer / misc UI
   ===================================================================== */
function autoGrow() {
  const t = $('msgInput');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 140) + 'px';
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); return; } catch (e) { /* fallback */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Copy failed'); }
  ta.remove();
}
let toastTimer = null;
function toast(msg, ms = 3400) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function closeMenu() { $('chatMenu').hidden = true; }

/* ---------- Modals ---------- */
function openModal(id) {
  $(id).hidden = false;
  document.body.classList.add('modal-open');
  const first = $(id).querySelector('input:not([type=hidden]):not([type=radio]), textarea, select');
  if (first && !isMobile()) setTimeout(() => first.focus(), 30);
}
function closeModal(id) {
  $(id).hidden = true;
  if (!document.querySelector('.modal:not([hidden])') && $('lightbox').hidden) document.body.classList.remove('modal-open');
}
function closeTopLayer() {
  if (!$('lightbox').hidden) { closeLightbox(); return true; }
  const open = [...document.querySelectorAll('.modal:not([hidden])')].pop();
  if (open) { closeModal(open.id); return true; }
  if (!$('chatMenu').hidden) { closeMenu(); return true; }
  return false;
}

/* ---------- Lightbox ---------- */
let lightboxData = null;
async function openLightbox(mid) {
  const f = activeFriend();
  const m = f && (state.chats[f.id] || []).find((x) => x.id === mid);
  if (!m) return;
  const d = await idbGet(m.imgId);
  if (!d) { toast('Photo not available.'); return; }
  lightboxData = { data: d, name: `${f.name}-${new Date(m.ts).toISOString().slice(0, 10)}.jpg` };
  $('lightboxImg').src = d;
  $('lightboxImg').alt = m.sceneSummary || 'Photo';
  $('lightboxCaption').textContent = m.text || m.sceneSummary || '';
  $('lightbox').hidden = false;
  document.body.classList.add('modal-open');
}
function closeLightbox() {
  $('lightbox').hidden = true;
  $('lightboxImg').removeAttribute('src');
  lightboxData = null;
  if (!document.querySelector('.modal:not([hidden])')) document.body.classList.remove('modal-open');
}
async function savePhoto() {
  if (!lightboxData) return;
  const blob = await (await fetch(lightboxData.data)).blob();
  const file = new File([blob], lightboxData.name, { type: 'image/jpeg' });
  if (isIOSDevice() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Kindred photo' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = lightboxData.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Photo saved');
}

/* =====================================================================
   Character Studio
   ===================================================================== */
let studio = null; // { id, avatar:{type,value?,dataUrl?,imgId?,dirty}, color, traits:Set }

function buildStudioStatics() {
  $('studioVibe').innerHTML = VIBES.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
}
function renderTraitChips() {
  const all = [...new Set([...TRAITS, ...studio.traits])];
  $('traitChips').innerHTML = all.map((t) => `<button type="button" class="tchip" data-trait="${esc(t)}" aria-pressed="${studio.traits.has(t)}">${esc(t)}</button>`).join('');
}
function renderSwatches() {
  $('colorSwatches').innerHTML = SWATCHES.map((c) => `<button type="button" class="swatch" role="radio" aria-checked="${c === studio.color}" aria-label="Color ${esc(c)}" data-color="${esc(c)}" style="--sw:${c}"></button>`).join('');
}
function renderAvatarPreview() {
  const a = studio.avatar;
  const st = `--c:${safeColor(studio.color)}`;
  if (a.type === 'image' && a.dataUrl) $('avatarPreview').innerHTML = `<span class="av xl" style="${st}"><img alt="" src="${esc(a.dataUrl)}"></span>`;
  else $('avatarPreview').innerHTML = `<span class="av xl" style="${st}"><span class="av-emoji">${esc(a.value || '🙂')}</span></span>`;
  $('avatarEmoji').value = a.type === 'emoji' ? a.value : '';
}
async function openStudio(id) {
  const f = id ? state.friends.find((x) => x.id === id) : null;
  studio = {
    id: f ? f.id : null,
    color: f ? safeColor(f.color) : SWATCHES[(state.friends.length) % SWATCHES.length],
    traits: new Set(f ? f.traits || [] : []),
    avatar: { type: 'emoji', value: '🙂', dirty: false },
  };
  if (f && f.avatar) {
    if (f.avatar.type === 'image') studio.avatar = { type: 'image', imgId: f.avatar.imgId, dataUrl: await idbGet(f.avatar.imgId), dirty: false };
    else studio.avatar = { type: 'emoji', value: f.avatar.value || '🙂', dirty: false };
  }
  $('studioTitle').textContent = f ? `Edit ${f.name}` : 'Create a friend';
  $('studioName').value = f ? f.name : '';
  $('studioAge').value = f && f.age ? f.age : '';
  document.querySelectorAll('input[name="studioGender"]').forEach((r) => { r.checked = r.value === (f ? f.gender : 'female'); });
  if (f && f.vibe && !VIBES.includes(f.vibe)) $('studioVibe').insertAdjacentHTML('beforeend', `<option value="${esc(f.vibe)}">${esc(f.vibe)}</option>`);
  $('studioVibe').value = f ? (f.vibe || VIBES[0]) : VIBES[0];
  $('studioRole').value = f ? f.role || '' : '';
  $('studioAppearance').value = f ? f.appearance || '' : '';
  $('studioQuirks').value = f ? f.quirks || '' : '';
  $('studioBackstory').value = f ? f.backstory || '' : '';
  $('studioGreeting').value = f ? f.greeting || '' : '';
  $('studioDelete').hidden = !f;
  $('avatarStatus').textContent = 'Used as the face reference for photos. AI portrait uses the appearance below.';
  renderTraitChips(); renderSwatches(); renderAvatarPreview();
  openModal('studioModal');
}
async function saveStudio(e) {
  e.preventDefault();
  const name = $('studioName').value.trim();
  if (!name) { toast('Give your friend a name.'); $('studioName').focus(); return; }
  const ageN = parseInt($('studioAge').value, 10);
  const gender = (document.querySelector('input[name="studioGender"]:checked') || {}).value || 'female';
  const existing = studio.id ? state.friends.find((x) => x.id === studio.id) : null;
  const id = existing ? existing.id : uid('f');

  // Avatar persistence (binary -> IndexedDB only)
  let avatar;
  if (studio.avatar.type === 'image' && studio.avatar.dataUrl) {
    if (studio.avatar.dirty || !studio.avatar.imgId) {
      const imgId = uid('av');
      await idbPut(imgId, studio.avatar.dataUrl);
      if (existing && existing.avatar && existing.avatar.type === 'image') idbDel(existing.avatar.imgId);
      avatar = { type: 'image', imgId };
    } else avatar = { type: 'image', imgId: studio.avatar.imgId };
  } else {
    avatar = { type: 'emoji', value: studio.avatar.value || '🙂' };
    if (existing && existing.avatar && existing.avatar.type === 'image') idbDel(existing.avatar.imgId);
  }

  const data = {
    id, name,
    age: Number.isFinite(ageN) ? Math.min(99, Math.max(18, ageN)) : '',
    gender, vibe: $('studioVibe').value,
    role: $('studioRole').value.trim(),
    appearance: $('studioAppearance').value.trim(),
    traits: [...studio.traits],
    quirks: $('studioQuirks').value.trim(),
    backstory: $('studioBackstory').value.trim(),
    greeting: $('studioGreeting').value.trim() || `Hey! It's ${name} 🙂 what's up?`,
    color: studio.color, avatar,
    starters: existing && existing.starters ? existing.starters : DEFAULT_STARTERS.slice(),
    createdAt: existing ? existing.createdAt : Date.now(),
    memory: existing ? existing.memory : { events: [], facts: [] },
    pro: existing ? existing.pro : { sent: {}, day: {} },
  };
  if (existing) state.friends[state.friends.indexOf(existing)] = data;
  else {
    state.friends.push(data);
    state.chats[id] = [{ id: uid('m'), role: 'model', type: 'text', text: data.greeting, ts: Date.now() }];
  }
  save();
  closeModal('studioModal');
  renderList();
  if (existing && state.activeId === id) { renderHeader(); renderMessages(false); }
  if (!existing) openChat(id);
  toast(existing ? 'Saved' : `${name} is ready to chat`);
}
async function deleteFriend() {
  const f = studio && studio.id ? state.friends.find((x) => x.id === studio.id) : null;
  if (!f) return;
  if (!confirm(`Delete ${f.name} and the whole chat? This can't be undone.`)) return;
  (state.chats[f.id] || []).forEach((m) => m.imgId && idbDel(m.imgId));
  if (f.avatar && f.avatar.type === 'image') idbDel(f.avatar.imgId);
  state.friends = state.friends.filter((x) => x.id !== f.id);
  delete state.chats[f.id]; delete busy[f.id]; delete lastError[f.id];
  const wasActive = state.activeId === f.id;
  save();
  closeModal('studioModal');
  if (wasActive) closeChat(); else renderList();
  toast(`${f.name} deleted`);
}
async function handleAvatarFile(file) {
  if (!file) return;
  try {
    const url = await compressToJpeg(await fileToDataURL(file), 384, 0.85, true);
    studio.avatar = { type: 'image', dataUrl: url, imgId: null, dirty: true };
    renderAvatarPreview();
    $('avatarStatus').textContent = 'Photo added.';
  } catch (e) { toast('Could not read that image.'); }
}
async function generatePortrait() {
  if (needKey()) return;
  const btn = $('avatarGenBtn');
  const gender = (document.querySelector('input[name="studioGender"]:checked') || {}).value;
  const ap = $('studioAppearance').value.trim() || 'a friendly, approachable person';
  const age = $('studioAge').value || '25';
  const prompt = `Head-and-shoulders portrait photo of a ${age}-year-old ${gender === 'male' ? 'man' : gender === 'neutral' ? 'person' : 'woman'}: ${ap}. Soft natural light, relaxed friendly expression, looking at the camera, plain softly blurred background, square composition.`;
  btn.disabled = true;
  $('avatarStatus').textContent = 'Generating portrait… this can take 10–20 seconds.';
  try {
    const raw = await generateImageRaw(prompt, null);
    const url = await compressToJpeg('data:' + raw.mime + ';base64,' + raw.data, 384, 0.88, true);
    studio.avatar = { type: 'image', dataUrl: url, imgId: null, dirty: true };
    renderAvatarPreview();
    $('avatarStatus').textContent = 'Portrait ready. Not quite right? Tap AI portrait again.';
  } catch (e) {
    $('avatarStatus').textContent = 'Portrait failed: ' + friendErrText(e);
  } finally { btn.disabled = false; }
}

/* =====================================================================
   Profile modal
   ===================================================================== */
function memoryHTML(f) {
  ensureExtras(f);
  const evs = f.memory.events.slice().sort((a, b) => (a.start < b.start ? -1 : 1));
  const rows = evs.map((e) => `<div class="mem-row"><span>${esc(e.title)} · ${esc(e.start)}</span><button class="mini-btn" type="button" data-delevent="${esc(e.id)}">Remove</button></div>`)
    .concat(f.memory.facts.map((x, i) => `<div class="mem-row"><span>${esc(x)}</span><button class="mini-btn" type="button" data-delfact="${i}">Remove</button></div>`));
  return `<div class="pf"><h4>What ${esc(f.name)} remembers about you</h4>${rows.length ? rows.join('') : `<p>Nothing yet. Mention trips, exams or how you're feeling and ${esc(f.name)} will remember.</p>`}</div>`;
}
function openProfile() {
  const f = activeFriend();
  closeMenu();
  if (!f) return;
  const row = (h, v) => (v ? `<div class="pf"><h4>${esc(h)}</h4><p>${esc(v)}</p></div>` : '');
  $('profileTitle').textContent = f.name;
  $('profileBody').innerHTML = `
    <div class="profile-top">${avatarHTML(f, 'lg')}<h3>${esc(f.name)}</h3><div class="tag">${esc(f.role || '')}</div>
      <div class="pill-row">${f.age ? `<span class="pill">${esc(f.age)} yrs</span>` : ''}<span class="pill">${esc(GENDER_LABEL[f.gender] || '')}</span>${f.vibe ? `<span class="pill">${esc(f.vibe)}</span>` : ''}</div>
    </div>
    ${(f.traits || []).length ? `<div class="pf"><h4>Personality</h4><div class="pill-row" style="justify-content:flex-start">${f.traits.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div></div>` : ''}
    ${row('Quirks', f.quirks)}${row('Appearance', f.appearance)}${row('Backstory & daily life', f.backstory)}${row('Opening message', f.greeting)}${memoryHTML(f)}`;
  hydrate($('profileBody'));
  openModal('profileModal');
}

/* =====================================================================
   Settings
   ===================================================================== */
const parseModels = (s, fallback) => {
  const arr = String(s || '').split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
  return arr.length ? [...new Set(arr)] : fallback.slice();
};
function openSettings() {
  $('apiKeyInput').value = state.settings.apiKey || '';
  $('apiKeyInput').type = 'password';
  $('apiKeyToggle').textContent = 'Show';
  $('chatModelsInput').value = state.settings.chatModels.join(', ');
  $('imageModelsInput').value = state.settings.imageModels.join(', ');
  $('proactiveToggle').checked = state.settings.proactive !== false;
  $('proactiveFreq').value = state.settings.proactiveFreq || 'normal';
  $('notifyToggle').checked = !!state.settings.notify && 'Notification' in window && Notification.permission === 'granted';
  updateNotifyStatus();
  $('testResult').textContent = '';
  $('testResult').className = 'test-result';
  openModal('settingsModal');
}
function saveSettings(e) {
  e.preventDefault();
  state.settings.apiKey = $('apiKeyInput').value.trim();
  state.settings.proactive = $('proactiveToggle').checked;
  state.settings.proactiveFreq = $('proactiveFreq').value;
  state.settings.notify = $('notifyToggle').checked && 'Notification' in window && Notification.permission === 'granted';
  state.settings.chatModels = parseModels($('chatModelsInput').value, DEFAULT_CHAT_MODELS);
  state.settings.imageModels = parseModels($('imageModelsInput').value, DEFAULT_IMAGE_MODELS);
  save();
  closeModal('settingsModal');
  toast('Settings saved');
}
async function listModels(key) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key }, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new KErr((data && data.error && data.error.message) || ('HTTP ' + res.status), { status: res.status });
    return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => String(m.name).replace(/^models\//, ''));
  } catch (e) {
    if (e instanceof KErr) throw e;
    throw new KErr(e && e.name === 'AbortError' ? 'Google did not answer within 20 seconds (slow or blocked network).' : 'Network problem — check your connection.');
  } finally { clearTimeout(timer); }
}
function pickModels(all) {
  const chat = all.filter((n) => /^gemini-/.test(n) && /flash/.test(n) && !/(image|tts|live|audio|embedding|robotics|computer|thinking|native|exp)/.test(n)).sort(modelRank);
  const img = all.filter((n) => /^gemini-/.test(n) && /image/.test(n)).sort(modelRank);
  const chatPick = chat.filter((n) => n !== 'gemini-flash-latest').slice(0, 3);
  if (all.includes('gemini-flash-latest')) chatPick.push('gemini-flash-latest');
  return { chat: chatPick, img: img.slice(0, 3) };
}
let healing = null;
async function healModels(kind) {
  const key = (state.settings.apiKey || '').trim();
  if (!key) return null;
  if (!healing) healing = (async () => {
    try {
      const { chat, img } = pickModels(await listModels(key));
      let changed = false;
      if (chat.length && chat.join() !== state.settings.chatModels.join()) { state.settings.chatModels = chat; changed = true; }
      if (img.length && img.join() !== state.settings.imageModels.join()) { state.settings.imageModels = img; changed = true; }
      if (changed) { save(); toast('Google retired some models — Kindred switched to the current ones.'); }
      return true;
    } catch (e) { return null; } finally { setTimeout(() => { healing = null; }, 60000); }
  })();
  await healing;
  return kind === 'image' ? state.settings.imageModels : state.settings.chatModels;
}
const modelVer = (n) => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; };
const modelRank = (a, b) => modelVer(b) - modelVer(a) || (/lite/.test(a) - /lite/.test(b)) || (/preview|exp/.test(a) - /preview|exp/.test(b));
async function detectModels() {
  const key = $('apiKeyInput').value.trim();
  const out = $('testResult');
  if (!key) { out.className = 'test-result bad'; out.textContent = 'Paste a key first.'; return; }
  const btn = $('detectModelsBtn');
  btn.disabled = true; out.className = 'test-result'; out.textContent = 'Looking up models your key can use…';
  try {
    const all = await listModels(key);
    const picked = pickModels(all);
    const chatPick = picked.chat;
    const img = picked.img;
    if (!chatPick.length) throw new KErr('No Gemini chat models were listed for this key.');
    $('chatModelsInput').value = chatPick.join(', ');
    if (img.length) $('imageModelsInput').value = img.slice(0, 3).join(', ');
    out.className = 'test-result ok';
    out.textContent = '✓ Models filled in. Chat: ' + chatPick.join(', ') + (img.length ? '\nImage: ' + img.slice(0, 3).join(', ') : '\nNo image models found for this key (photos may not work on the free tier).') + '\nTap Test Key, then Save.';
  } catch (e) { out.className = 'test-result bad'; out.textContent = '✗ ' + friendErrText(e); }
  finally { btn.disabled = false; }
}
async function testKey() {
  const key = $('apiKeyInput').value.trim();
  const out = $('testResult');
  const btn = $('testKeyBtn');
  if (!key) { out.className = 'test-result bad'; out.textContent = 'Paste a key first.'; return; }
  btn.disabled = true; out.className = 'test-result'; out.textContent = 'Checking key…';
  const lines = [];
  const show = () => { out.textContent = lines.join('\n'); };
  try {
    const t0 = performance.now();
    await listModels(key);
    lines.push(`✓ Key accepted by Google (${((performance.now() - t0) / 1000).toFixed(1)}s)`); show();
  } catch (e) {
    out.className = 'test-result bad'; out.textContent = '✗ Key check failed: ' + friendErrText(e); btn.disabled = false; return;
  }
  let ok = 0;
  for (const model of parseModels($('chatModelsInput').value, DEFAULT_CHAT_MODELS).slice(0, 4)) {
    lines.push(`… trying ${model}`); show();
    const t1 = performance.now();
    try {
      const { data } = await gemini([model], {
        contents: [{ role: 'user', parts: [{ text: 'Reply with the single word: ready' }] }],
        generationConfig: { maxOutputTokens: 64, temperature: 0 },
      }, { key, fast: true });
      extractText(data);
      lines[lines.length - 1] = `✓ ${model} — ${((performance.now() - t1) / 1000).toFixed(1)}s`; ok++;
    } catch (e) {
      lines[lines.length - 1] = `✗ ${model} — ${friendErrText(e).replace(model + ': ', '').slice(0, 140)}`;
    }
    show();
  }
  out.className = 'test-result ' + (ok ? 'ok' : 'bad');
  if (!ok) lines.push('No model answered. Try “Auto-detect models”, or check your network.');
  show();
  btn.disabled = false;
}
async function wipeAll() {
  if (!confirm('Erase ALL Kindred data on this device (friends, chats, photos, API key)?')) return;
  try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
  await idbClear();
  location.reload();
}

/* =====================================================================
   Theme
   ===================================================================== */
function applyTheme() {
  const t = state.settings.theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'light' ? '#f4f5fb' : '#0b0d1f');
  const use = $('themeIcon').querySelector('use');
  if (use) use.setAttribute('href', t === 'light' ? '#i-moon' : '#i-sun');
}
function toggleTheme() {
  state.settings.theme = state.settings.theme === 'light' ? 'dark' : 'light';
  save(); applyTheme();
}

/* =====================================================================
   PWA install
   ===================================================================== */
let deferredPrompt = null;
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.navigator.standalone === true;
}
function isIOSDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function updateInstallUI() {
  const show = !isStandalone();
  $('installBtnSidebar').hidden = !show;
  $('installBtnChat').hidden = !show;
  const banner = !show || state.bannerDismissed;
  $('installBanner').hidden = banner;
  $('app').classList.toggle('has-banner', !banner);
}
function openInstallGuide() {
  const ios = isIOSDevice();
  $('installIOS').hidden = !ios;
  $('installAndroid').hidden = ios;
  openModal('installModal');
}
async function doInstall() {
  if (deferredPrompt) {
    const p = deferredPrompt;
    deferredPrompt = null;
    try { p.prompt(); await p.userChoice; } catch (e) { /* ignore */ }
    updateInstallUI();
    return;
  }
  openInstallGuide();
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; updateInstallUI(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; updateInstallUI(); toast('Kindred installed 🎉'); });
['(display-mode: standalone)', '(display-mode: fullscreen)'].forEach((q) => {
  const mq = window.matchMedia(q);
  if (mq.addEventListener) mq.addEventListener('change', updateInstallUI);
});

/* =====================================================================
   Memory & proactive (friend-initiated) messages
   ===================================================================== */
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseYMD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const dayDiff = (a, b) => Math.round((a - b) / 864e5);
const todayMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const hourNow = () => { const n = new Date(); return n.getHours() + n.getMinutes() / 60; };
function rnd(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
function ensureExtras(f) {
  f.memory = f.memory || { events: [], facts: [] };
  f.memory.events = f.memory.events || []; f.memory.facts = f.memory.facts || [];
  f.pro = f.pro || { sent: {}, day: {} };
  f.pro.sent = f.pro.sent || {}; f.pro.day = f.pro.day || {};
  return f;
}
function memoryBlock(f) {
  ensureExtras(f);
  const t = todayMidnight();
  const ev = f.memory.events.filter((e) => { const s = parseYMD(e.start); if (!s) return false; const d = dayDiff(s, t); return d >= -7 && d <= 90; });
  const lines = [`Today's date: ${ymd(new Date())}`];
  if (ev.length) {
    lines.push("THINGS YOU KNOW ABOUT THE USER'S LIFE (from earlier chats — bring them up naturally only when relevant, never recite them):");
    ev.forEach((e) => lines.push(`- ${e.title} (${e.kind}) on ${e.start}${e.end && e.end !== e.start ? ' to ' + e.end : ''}${e.note ? ' — ' + e.note : ''}`));
  }
  if (f.memory.facts.length) lines.push('Facts about the user: ' + f.memory.facts.slice(-15).join('; '));
  return lines;
}

/* ---------- Memory extraction ---------- */
const MEM_RE = /\b(trip|travel|travell?ing|flight|train|bus|vacation|holiday|exam|exams|test|paper|viva|interview|presentation|deadline|surgery|doctor|sick|unwell|fever|cold|cough|headache|ill|birthday|wedding|tomorrow|tonight|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jaa raha|jaa rahi|safar|bimaar|tabiyat|pariksha|parso|kal)\b|यात्रा|परीक्षा|एग्जाम|बीमार|तबीयत|कल|परसों|इंटरव्यू|सफर|छुट्टी|बुखार/i;
function maybeExtract(fid) {
  const users = (state.chats[fid] || []).filter((m) => m.role === 'user');
  const last = users[users.length - 1];
  if (!last || !(state.settings.apiKey || '').trim()) return;
  if (!MEM_RE.test(last.text)) return;
  setTimeout(() => {
    if (Date.now() < coolUntil || Object.keys(busy).length) return;
    extractMemory(fid).catch(() => {});
  }, 5000);
}
async function extractMemory(fid) {
  const f = state.friends.find((x) => x.id === fid);
  if (!f) return;
  ensureExtras(f);
  const now = new Date();
  const recent = (state.chats[fid] || []).slice(-8).map((m) => (m.role === 'user' ? 'User' : f.name) + ': ' + historyText(m)).join('\n');
  const known = f.memory.events.map((e) => `${e.title} (${e.kind}) ${e.start}`).join('; ') || 'none';
  const prompt = [
    `Today is ${now.toLocaleDateString([], { weekday: 'long' })}, ${ymd(now)}.`,
    'Read the chat and extract things the USER said about THEIR OWN life that a close friend would remember and follow up on.',
    'Events: trips/travel, exams/tests/vivas, interviews, presentations, deadlines, important appointments, birthdays/weddings, or the user being unwell/sick (kind "health", start = the day they said it).',
    'Resolve relative dates ("tomorrow", "next Friday", "kal", "parso") into absolute YYYY-MM-DD using today. If the date is truly unknown, skip the event.',
    'Facts: short durable facts about the user (name, city, job/studies, family, likes). Max 3 new ones.',
    `Already known events (do not duplicate; update only if the user changed details): ${known}`,
    '',
    'Chat:', recent, '',
    'Return ONLY JSON: {"events":[{"title":"short English title","kind":"trip|exam|health|other","start":"YYYY-MM-DD","end":"YYYY-MM-DD","note":"short note"}],"facts":["..."]}. Use empty arrays if nothing new.',
  ].join('\n');
  const { data } = await gemini(state.settings.chatModels, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 800, responseMimeType: 'application/json' },
  }, { fast: true });
  const j = parseJSONLoose(extractText(data));
  const t = todayMidnight();
  let changed = false;
  (Array.isArray(j.events) ? j.events : []).forEach((e) => {
    const s = parseYMD(e.start);
    if (!s || !e.title) return;
    const d = dayDiff(s, t);
    if (d < -3 || d > 365) return;
    const kind = ['trip', 'exam', 'health', 'other'].includes(e.kind) ? e.kind : 'other';
    const en = parseYMD(e.end) && dayDiff(parseYMD(e.end), s) >= 0 ? ymd(parseYMD(e.end)) : ymd(s);
    const dup = f.memory.events.find((x) => x.kind === kind && x.start && Math.abs(dayDiff(parseYMD(x.start), s)) <= 1);
    if (dup) { dup.title = String(e.title).slice(0, 80); dup.end = en; dup.note = String(e.note || '').slice(0, 120); dup.start = ymd(s); }
    else f.memory.events.push({ id: uid('ev'), title: String(e.title).slice(0, 80), kind, start: ymd(s), end: en, note: String(e.note || '').slice(0, 120), sent: {}, createdAt: Date.now() });
    changed = true;
  });
  (Array.isArray(j.facts) ? j.facts : []).forEach((x) => {
    x = String(x || '').trim().slice(0, 120);
    if (x && !f.memory.facts.some((y) => y.toLowerCase() === x.toLowerCase())) { f.memory.facts.push(x); changed = true; }
  });
  if (f.memory.events.length > 30) f.memory.events = f.memory.events.slice(-30);
  if (f.memory.facts.length > 25) f.memory.facts = f.memory.facts.slice(-25);
  if (changed) save();
}

/* ---------- Proactive engine ---------- */
const ROUTINE = { morning: { from: 6.5, to: 10.5, p: 0.55 }, dinner: { from: 18.5, to: 21, p: 0.5 }, night: { from: 22, to: 24, p: 0.6 } };
const FREQ = { rare: { m: 0.35, cap: 1 }, normal: { m: 1, cap: 3 }, often: { m: 1.6, cap: 5 } };
const ROUTINE_REASON = {
  morning: "It's morning for the user. Casually wish them good morning, maybe with something small about your own morning. Don't ask a heavy question.",
  dinner: 'It is dinner time. Casually ask what they are having or planning for dinner (or how dinner was), and mention your own if it fits.',
  night: "It is late evening. Wish them good night in a warm, sleepy, natural way, maybe asking if they're winding down.",
};
function eventCandidate(f, t, h) {
  for (const e of f.memory.events) {
    const s = parseYMD(e.start);
    if (!s) continue;
    const en = parseYMD(e.end) || s;
    const ds = dayDiff(s, t), de = dayDiff(en, t);
    const sent = e.sent || (e.sent = {});
    const st = (stage, cond, reason) => (cond && !sent[stage] ? { type: 'event', event: e, stage, reason } : null);
    let c = null;
    if (e.kind === 'trip') {
      c = st('eve', ds === 1 && h >= 17 && h < 22, `The user leaves tomorrow for: ${e.title}. Ask casually if they've packed / are ready and wish them well in advance.`)
        || st('dayof', ds === 0 && h >= 5 && h < 12, `The user's trip starts today: ${e.title}. Wish them a happy, safe journey.`)
        || st('during' + ymd(t), ds < 0 && de >= 0 && h >= 14 && h < 21, `The user is on their trip right now (${e.title}). Ask how the trip is going, what they've seen or eaten.`)
        || st('after', de <= -1 && de >= -3 && h >= 9 && h < 21, `The user's trip (${e.title}) just ended. Ask how it was and what the best part was.`);
    } else if (e.kind === 'exam') {
      c = st('prep', ds >= 2 && ds <= 4 && h >= 10 && h < 21, `The user has an exam coming up (${e.title}) in ${ds} days. Ask how their preparation is going, supportively, without pressure.`)
        || st('eve', ds === 1 && h >= 17 && h < 22, `The user's exam (${e.title}) is tomorrow. Encourage them, suggest a calm last revision and good sleep.`)
        || st('dayof', ds === 0 && h >= 5 && h < 12, `The user's exam (${e.title}) is today. Wish them good luck warmly and briefly.`)
        || st('after', (ds === 0 && h >= 19) || (ds < 0 && ds >= -2 && h >= 9 && h < 21), `The user had their exam (${e.title}). Ask how it went.`);
    } else if (e.kind === 'health') {
      c = st('followup', ds <= -1 && ds >= -3 && h >= 9 && h < 20, `The user said they weren't feeling well (${e.title}${e.note ? ', ' + e.note : ''}). Ask gently how they are feeling now.`);
    } else {
      c = st('dayof', ds === 0 && h >= 6 && h < 12, `The user has something today: ${e.title}. Wish them well for it.`)
        || st('after', (ds === 0 && h >= 19) || (ds < 0 && ds >= -2 && h >= 9 && h < 21), `The user had something recently (${e.title}). Ask how it went.`);
    }
    if (c) return c;
  }
  return null;
}
function pickCandidate(f) {
  ensureExtras(f);
  const msgs = state.chats[f.id] || [];
  const users = msgs.filter((m) => m.role === 'user');
  const last = msgs[msgs.length - 1];
  if (!users.length || !last || busy[f.id] || last.role === 'user') return null;
  const now = Date.now();
  if (f.pro.lastTry && now - f.pro.lastTry < 20 * 60e3) return null;
  const since = now - last.ts;
  const t = todayMidnight(), h = hourNow(), today = ymd(t);
  const fr = FREQ[state.settings.proactiveFreq] || FREQ.normal;
  const unreplied = last.proactive === true;

  const ev = eventCandidate(f, t, h);
  if (ev) {
    if (since < 45 * 60e3) return null;
    if (unreplied && since < 8 * 3600e3) return null;
    return ev;
  }
  if (since < 90 * 60e3 || unreplied) return null;
  if ((f.pro.day[today] || 0) >= fr.cap) return null;

  const silent = (now - users[users.length - 1].ts) / 864e5;
  if (silent >= 2 && h >= 11 && h < 21 && !f.pro.sent['checkin:' + today] && rnd(f.id + today + 'ci') < 0.6) {
    return { type: 'routine', slot: 'checkin', reason: `The user hasn't texted you in about ${Math.floor(silent)} days. Send a warm, light check-in — no guilt-tripping, no "why didn't you reply".` };
  }
  for (const slot of ['morning', 'dinner', 'night']) {
    const c = ROUTINE[slot];
    if (h < c.from || h >= c.to || f.pro.sent[slot + ':' + today]) continue;
    if (rnd(f.id + today + slot) >= Math.min(1, c.p * fr.m)) continue;
    const due = c.from + rnd(f.id + today + slot + 't') * (c.to - c.from) * 0.8;
    if (h < due) continue;
    return { type: 'routine', slot, reason: ROUTINE_REASON[slot] };
  }
  return null;
}
async function fetchProactive(f, reason) {
  const lang = latestUserLang(f.id);
  const sys = buildSystemPrompt(f, lang) +
    '\n\nYOU ARE TEXTING FIRST: the user did not just message you. Your reason for texting right now: ' + reason +
    '\nWrite ONE natural opening text (1–3 sentences), like a real friend who just thought of them. Never say you "decided to text first", never apologise for texting, and do not repeat things you said recently. Use the language and script the user normally writes in. A line like "(you pick up your phone and text first)" is an internal marker — ignore it.';
  const contents = buildContents(f.id);
  const marker = '(you pick up your phone and text first)';
  const lastC = contents[contents.length - 1];
  if (lastC.role === 'user') lastC.parts[0].text += '\n' + marker; else contents.push({ role: 'user', parts: [{ text: marker }] });
  const { data } = await gemini(state.settings.chatModels, {
    systemInstruction: { parts: [{ text: sys }] }, contents,
    generationConfig: { temperature: 1, topP: 0.95, maxOutputTokens: 1024 },
  }, { fast: true });
  const text = cleanReply(extractText(data), f);
  if (!text) throw new KErr('Empty response from Gemini.');
  return text;
}
async function deliverProactive(f, c) {
  ensureExtras(f);
  f.pro.lastTry = Date.now();
  save();
  try {
    const text = await fetchProactive(f, c.reason);
    pushMsg(f.id, { role: 'model', type: 'text', text, proactive: true });
    const today = ymd(new Date());
    if (c.type === 'event') c.event.sent[c.stage] = Date.now();
    else if (c.slot) { f.pro.sent[c.slot + ':' + today] = Date.now(); f.pro.day[today] = (f.pro.day[today] || 0) + 1; }
    pruneProactive(f);
    save();
    notifyNewMessage(f.id);
    afterChange(f.id);
    return true;
  } catch (e) { return false; }
}
function pruneProactive(f) {
  const cut = todayMidnight().getTime() - 7 * 864e5;
  Object.keys(f.pro.sent).forEach((k) => { const d = parseYMD(k.split(':')[1]); if (d && d.getTime() < cut) delete f.pro.sent[k]; });
  Object.keys(f.pro.day).forEach((k) => { const d = parseYMD(k); if (d && d.getTime() < cut) delete f.pro.day[k]; });
}
let ticking = false;
async function proactiveTick() {
  if (Date.now() < coolUntil || Date.now() - lastForeground < 30000 || Object.keys(busy).length) return;
  if (ticking || !state.settings.proactive || !(state.settings.apiKey || '').trim() || navigator.onLine === false) return;
  ticking = true;
  try {
    let n = 0;
    for (const f of state.friends) {
      if (n >= 2) break;
      const c = pickCandidate(f);
      if (c && await deliverProactive(f, c)) n++;
    }
  } finally { ticking = false; }
}
async function proactiveNow() {
  if (needKey()) return;
  const withChat = (f) => (state.chats[f.id] || []).some((m) => m.role === 'user');
  const f = (activeFriend() && withChat(activeFriend()) ? activeFriend() : state.friends.find(withChat));
  if (!f) { toast('Chat with a friend first, then try again.'); return; }
  const btn = $('proactiveNowBtn');
  btn.disabled = true;
  const ok = await deliverProactive(f, { type: 'test', reason: 'It is a random moment in your day. Text something casual: share something small you are doing or noticing, or ask what they are up to.' });
  btn.disabled = false;
  toast(ok ? `${f.name} just texted you — open the chat to see.` : 'Could not generate a message. Check your key in Test Key.');
}

/* =====================================================================
   Notifications (always generic: never shows who or what)
   ===================================================================== */
const NOTICE_TEXT = 'You received a message';
function updateBadge() {
  const n = state.friends.filter((f) => f.unread).length;
  try { if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) { /* ignore */ }
}
function updateNotifyStatus() {
  const el = $('notifyStatus');
  if (!el) return;
  if (!('Notification' in window)) { el.textContent = 'This browser does not support notifications.'; return; }
  const p = Notification.permission;
  el.textContent = p === 'denied' ? 'Blocked in your browser settings — allow notifications for this site to enable.'
    : p === 'granted' ? 'Allowed. Notifications only say "' + NOTICE_TEXT + '".' : 'Not allowed yet — turning this on will ask for permission.';
}
async function showSystemNotification() {
  if (!state.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body: NOTICE_TEXT, tag: 'kindred-message', icon: './icon-192.png', badge: './icon-192.png', data: { url: './' } };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification('Kindred', opts); else new Notification('Kindred', opts);
  } catch (e) { /* ignore */ }
}
let noticeTimer = null;
function showInAppNotice() {
  const el = $('inAppNotice');
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el.hidden = true; }, 6000);
}
function notifyNewMessage(fid) {
  const f = state.friends.find((x) => x.id === fid);
  if (!f) return;
  const away = document.hidden || !document.hasFocus();
  const viewing = !away && state.activeId === fid;
  if (!viewing) { f.unread = true; save(); updateBadge(); }
  if (away) showSystemNotification();
  else if (!viewing) showInAppNotice();
}

/* =====================================================================
   Wiring
   ===================================================================== */
function wire() {
  // Sidebar
  $('friendList').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) openChat(b.dataset.id); });
  $('searchInput').addEventListener('input', (e) => { search = e.target.value; renderList(); });
  $('newFriendBtn').addEventListener('click', () => openStudio(null));
  $('emptyNewBtn').addEventListener('click', () => openStudio(null));
  $('settingsBtn').addEventListener('click', openSettings);
  $('themeBtn').addEventListener('click', toggleTheme);
  $('installBtnSidebar').addEventListener('click', doInstall);
  $('installBtnChat').addEventListener('click', doInstall);
  $('installBannerBtn').addEventListener('click', doInstall);
  $('installBannerClose').addEventListener('click', () => { state.bannerDismissed = true; save(); updateInstallUI(); });

  // Chat header & menu
  $('backBtn').addEventListener('click', backToList);
  $('chatHeadInfo').addEventListener('click', openProfile);
  $('menuBtn').addEventListener('click', (e) => { e.stopPropagation(); $('chatMenu').hidden = !$('chatMenu').hidden; });
  $('menuProfile').addEventListener('click', openProfile);
  $('menuEdit').addEventListener('click', () => { closeMenu(); const f = activeFriend(); if (f) openStudio(f.id); });
  $('regenBtn').addEventListener('click', regenerate);
  $('resetBtn').addEventListener('click', resetChat);
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-wrap')) closeMenu(); });

  // Messages
  $('messages').addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open) { openLightbox(open.dataset.open); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      const f = activeFriend();
      const m = f && state.chats[f.id].find((x) => x.id === cp.dataset.copy);
      if (m) copyText(m.type === 'photo' ? (m.text || m.sceneSummary || '') : m.text);
      return;
    }
    if (e.target.closest('[data-retry]')) {
      const f = activeFriend();
      if (!f) return;
      delete lastError[f.id];
      const last = state.chats[f.id][state.chats[f.id].length - 1];
      if (last && last.role === 'user') requestReply(f.id); else renderMessages(false);
      return;
    }
    const msg = e.target.closest('.msg');
    if ($('messages').querySelector('.msg.sel') && (!msg || !msg.classList.contains('sel'))) $('messages').querySelectorAll('.msg.sel').forEach((n) => n.classList.remove('sel'));
    if (msg && !msg.classList.contains('typing')) msg.classList.toggle('sel');
  });
  $('chips').addEventListener('click', (e) => { const c = e.target.closest('[data-chip]'); if (c) sendText(c.dataset.chip); });

  // Composer
  $('composer').addEventListener('submit', (e) => { e.preventDefault(); sendText($('msgInput').value); });
  $('msgInput').addEventListener('input', autoGrow);
  $('msgInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(hover: hover)').matches) { e.preventDefault(); sendText($('msgInput').value); }
  });
  $('photoBtn').addEventListener('click', sendPhoto);

  // Modals (generic close)
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (c) { const m = c.closest('.modal'); if (m) closeModal(m.id); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTopLayer(); });

  // Studio
  $('studioForm').addEventListener('submit', saveStudio);
  $('studioDelete').addEventListener('click', deleteFriend);
  $('traitChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-trait]');
    if (!b) return;
    const t = b.dataset.trait;
    if (studio.traits.has(t)) studio.traits.delete(t); else studio.traits.add(t);
    b.setAttribute('aria-pressed', String(studio.traits.has(t)));
  });
  $('colorSwatches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    studio.color = b.dataset.color;
    renderSwatches(); renderAvatarPreview();
  });
  $('avatarEmoji').addEventListener('input', (e) => {
    const g = firstGrapheme(e.target.value);
    if (g) { studio.avatar = { type: 'emoji', value: g, dirty: true }; renderAvatarPreview(); e.target.value = g; }
  });
  $('avatarUploadBtn').addEventListener('click', () => $('avatarFile').click());
  $('avatarFile').addEventListener('change', (e) => { handleAvatarFile(e.target.files[0]); e.target.value = ''; });
  $('avatarGenBtn').addEventListener('click', generatePortrait);

  // Profile
  $('profileEditBtn').addEventListener('click', () => { const f = activeFriend(); closeModal('profileModal'); if (f) openStudio(f.id); });

  // Settings
  $('settingsForm').addEventListener('submit', saveSettings);
  $('apiKeyToggle').addEventListener('click', () => {
    const i = $('apiKeyInput');
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    $('apiKeyToggle').textContent = show ? 'Hide' : 'Show';
  });
  $('testKeyBtn').addEventListener('click', testKey);
  $('detectModelsBtn').addEventListener('click', detectModels);
  $('wipeBtn').addEventListener('click', wipeAll);
  $('proactiveNowBtn').addEventListener('click', proactiveNow);
  $('notifyToggle').addEventListener('change', async (e) => {
    if (e.target.checked) {
      if (!('Notification' in window)) { toast('This browser does not support notifications.'); e.target.checked = false; }
      else {
        let perm = Notification.permission;
        if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (err) { perm = 'denied'; } }
        if (perm !== 'granted') { e.target.checked = false; toast(perm === 'denied' ? 'Notifications are blocked in your browser settings.' : 'Permission not granted.'); }
      }
    }
    updateNotifyStatus();
  });
  $('inAppNotice').addEventListener('click', () => { $('inAppNotice').hidden = true; if (isMobile() && document.body.classList.contains('show-chat')) backToList(); });
  $('profileBody').addEventListener('click', (e) => {
    const f = activeFriend();
    if (!f) return;
    const de = e.target.closest('[data-delevent]');
    const df = e.target.closest('[data-delfact]');
    if (de) f.memory.events = f.memory.events.filter((x) => x.id !== de.dataset.delevent);
    else if (df) f.memory.facts.splice(parseInt(df.dataset.delfact, 10), 1);
    else return;
    save(); openProfile();
  });

  // Lightbox
  $('lightboxClose').addEventListener('click', closeLightbox);
  $('lightboxSave').addEventListener('click', savePhoto);
  $('lightbox').addEventListener('click', (e) => { if (e.target === $('lightbox')) closeLightbox(); });

  // Navigation history (mobile back gesture)
  window.addEventListener('popstate', () => {
    if (!(history.state && history.state.view === 'chat')) document.body.classList.remove('show-chat');
  });
  window.addEventListener('resize', () => { if (!isMobile()) document.body.classList.remove('show-chat'); });
}

/* =====================================================================
   Boot
   ===================================================================== */
async function preloadAvatars() {
  await Promise.all(state.friends.map((f) => (f.avatar && f.avatar.type === 'image' ? idbGet(f.avatar.imgId) : null)));
}
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline launch just won't be available */ }); });
}
async function init() {
  try { history.replaceState(null, ''); } catch (e) { /* ignore */ }
  buildStudioStatics();
  applyTheme();
  wire();
  updateInstallUI();
  renderList();
  registerSW();
  await preloadAvatars();
  renderList();
  if (state.activeId && state.friends.some((f) => f.id === state.activeId) && !isMobile()) openChat(state.activeId);
  else { state.activeId = null; $('emptyState').hidden = false; $('chatView').hidden = true; }
  setTimeout(proactiveTick, 2500);
  setInterval(proactiveTick, 5 * 60e3);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const a = activeFriend();
    if (a && a.unread) { a.unread = false; save(); updateBadge(); renderList(); }
    proactiveTick();
  });
  if (!(state.settings.apiKey || '').trim()) setTimeout(() => toast('Tip: add your free Gemini API key in Settings (sliders icon) to start chatting.', 6000), 700);
}
init();

})();
