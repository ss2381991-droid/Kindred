/* Kindred — Standalone PWA AI Friend Chat
 * Features:
 * - Natural language mirroring (Hinglish, Hindi, English, or any language)
 * - 100% human immersion (never breaks character or mentions being an AI)
 * - Context-aware "Send your current photo" scene image generator
 * - Full Character Designer Studio + Portrait Generator
 * - Android & iPhone (iOS Safari) PWA install flow
 * - Zero browser notification alerts
 */

const STORAGE_KEYS = {
  CHARACTERS: 'kindred_chars_v2',
  CHATS: 'kindred_chats_v2',
  SETTINGS: 'kindred_settings_v2',
  THEME: 'kindred_theme_v2',
  ACTIVE_ID: 'kindred_active_v2',
  BANNER_DISMISSED: 'kindred_install_dismissed_v2',
};

const ACCENTS = [
  '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#8b5cf6', '#ef4444', '#0ea5e9', '#eab308'
];

const TRAIT_OPTIONS = [
  'Warm', 'Witty', 'Teasing', 'Empathetic', 'Chill', 'Foodie',
  'Night Owl', 'Curious', 'Sarcastic', 'Hype', 'Deep Thinker', 'Spontaneous',
  'Music Lover', 'Travel Bug', 'Creative', 'Supportive'
];

const DEFAULT_SETTINGS = {
  apiKey: '',
  chatModel: 'gemini-3.5-flash-lite',
  imageModel: 'gemini-3.1-flash-lite-image',
};

const DEFAULT_CHARACTERS = [
  {
    id: 'ananya',
    name: 'Ananya',
    age: 24,
    gender: 'female',
    role: 'Warm & Witty Bestie • Mumbai',
    emoji: '☕',
    accent: '#ec4899',
    avatarData: '',
    style: 'casual-warm',
    traits: ['Warm', 'Witty', 'Foodie', 'Night Owl'],
    customTraits: 'loves adrak chai, Bollywood trivia, late-night terrace talks',
    appearance: '24-year-old Indian woman with warm brown eyes, shoulder-length wavy dark hair, natural minimal makeup, wearing a comfy oversized cotton t-shirt or casual kurti, friendly expressive smile',
    backstory: 'Lives in Bandra, Mumbai and works as a freelance graphic designer. Loves rainy evenings, cutting chai, street momos, indie Hindi playlists, and catching up with close friends after work.',
    greeting: 'Hey! Kya haal hai? Bas abhi chai banayi hai, tu bata kya chal raha hai aajkal?',
    starters: [
      'Aur kya kar rahi ho, kya haal?',
      'Aaj bahut thak gaya yaar',
      'Send me a pic of what you are doing!',
      'What are you listening to right now?'
    ]
  },
  {
    id: 'maya',
    name: 'Maya',
    age: 25,
    gender: 'female',
    role: 'Cozy Creative & Coffee Lover',
    emoji: '🎨',
    accent: '#8b5cf6',
    avatarData: '',
    style: 'calm-deep',
    traits: ['Warm', 'Creative', 'Empathetic', 'Music Lover'],
    customTraits: 'sketches in cafes, obsessed with rainy weather and lo-fi beats',
    appearance: '25-year-old woman with soft dark brown hair tied in a loose messy bun, light freckles, wearing a cozy knit sweater and small silver hoops, gentle warm smile',
    backstory: 'An illustrator living in a sunlit studio apartment with too many houseplants. Spends mornings at her favorite corner cafe and evenings sketching, baking, or having long cozy chats with friends.',
    greeting: 'Hey you! Just curled up by the window with some coffee. How is your day treating you so far?',
    starters: [
      'Just need someone to vent to today',
      'What are you sketching right now?',
      'Kya chal raha hai Maya?',
      'Got any good movie recs for tonight?'
    ]
  },
  {
    id: 'aarav',
    name: 'Aarav',
    age: 26,
    gender: 'male',
    role: 'Chill Tech & Late-Night Drive Buddy',
    emoji: '🎧',
    accent: '#0ea5e9',
    avatarData: '',
    style: 'chill-laidback',
    traits: ['Chill', 'Witty', 'Curious', 'Travel Bug'],
    customTraits: 'midnight Maggi chef, loves sci-fi movies and road trips',
    appearance: '26-year-old Indian man with messy short black hair, light stubble, wearing a relaxed dark hoodie or denim jacket, warm easygoing grin',
    backstory: 'A product designer in Bengaluru who loves riding out for filter coffee, gaming with friends, watching thriller series, and talking about wild travel plans at 1 AM.',
    greeting: 'Yo! Kahan gayab tha? Sab badhiya chal raha hai na?',
    starters: [
      'Bhai kya kar raha hai abhi?',
      'Suggest a mind-bending movie',
      'Planning a weekend getaway, help me pick',
      'Long day at work man, totally drained'
    ]
  },
  {
    id: 'zara',
    name: 'Zara',
    age: 23,
    gender: 'female',
    role: 'Chaotic-Good Hype Friend',
    emoji: '⚡',
    accent: '#f97316',
    avatarData: '',
    style: 'energetic-hype',
    traits: ['Hype', 'Spontaneous', 'Teasing', 'Supportive'],
    customTraits: 'dramatic storyteller, always down for midnight ice cream',
    appearance: '23-year-old stylish young woman with dark wavy hair, trendy streetwear jacket, layered necklaces, bright playful smile and energetic vibe',
    backstory: 'Event photographer and certified hype-woman who always knows the best cafes, concerts, and gossip. Turns boring days into mini-adventures and hypes her friends up relentlessly.',
    greeting: 'Hiii! Tell me everything — what is the tea today? Good vibes only (or dramatic rants, I love both)!',
    starters: [
      'Need a quick hype talk right now!',
      'Guess what just happened today',
      'Kya plan hai aaj ka Zara?',
      'Bored out of my mind, entertain me'
    ]
  }
];

/* ------------------ IndexedDB Media Store (for photos & avatars) ------------------ */
const MediaDB = (() => {
  const DB_NAME = 'KindredMediaDB';
  const STORE = 'images';
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function put(key, dataUrl) {
    try {
      const db = await open();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(dataUrl, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      console.warn('MediaDB put failed:', e);
      return false;
    }
  }

  async function get(key) {
    try {
      const db = await open();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(key);
        req.onsuccess = () => resolve(req.result || '');
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return '';
    }
  }

  async function del(key) {
    try {
      const db = await open();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (e) {
      return false;
    }
  }

  return { put, get, del };
})();

/* ------------------ App State ------------------ */
let state = {
  characters: [],
  chats: {},
  settings: { ...DEFAULT_SETTINGS },
  activeId: 'ananya',
  isBusy: false,
  studioAvatarData: '',
  studioAccent: ACCENTS[0],
  studioTraits: new Set(['Warm', 'Witty']),
  deferredInstallPrompt: null,
  mediaCache: {}
};

/* ------------------ DOM References ------------------ */
const el = {
  app: document.getElementById('app'),
  installBanner: document.getElementById('install-banner'),
  bannerInstallBtn: document.getElementById('banner-install-btn'),
  bannerDismissBtn: document.getElementById('banner-dismiss-btn'),
  installBtnSidebar: document.getElementById('install-btn-sidebar'),
  installBtnHeader: document.getElementById('install-btn-header'),
  installModal: document.getElementById('install-modal'),
  installModalBody: document.getElementById('install-modal-body'),

  friendsList: document.getElementById('friends-list'),
  friendSearch: document.getElementById('friend-search'),
  newCharBtn: document.getElementById('new-character-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  sunIcon: document.getElementById('theme-icon-sun'),
  moonIcon: document.getElementById('theme-icon-moon'),
  settingsBtn: document.getElementById('settings-btn'),
  apiStatusPill: document.getElementById('api-status-pill'),
  apiStatusText: document.getElementById('api-status-text'),

  backToListBtn: document.getElementById('back-to-list-btn'),
  headerAvatarWrap: document.getElementById('header-avatar-wrap'),
  headerMeta: document.getElementById('header-meta'),
  activeName: document.getElementById('active-name'),
  activeStatus: document.getElementById('active-status'),
  profileBtn: document.getElementById('profile-btn'),
  clearChatBtn: document.getElementById('clear-chat-btn'),

  messagesArea: document.getElementById('messages-area'),
  messagesList: document.getElementById('messages-list'),
  typingIndicator: document.getElementById('typing-indicator'),
  typingAvatar: document.getElementById('typing-avatar'),
  typingLabel: document.getElementById('typing-label'),
  starterChips: document.getElementById('starter-chips'),

  requestPhotoBtn: document.getElementById('request-photo-btn'),
  messageInput: document.getElementById('message-input'),
  sendBtn: document.getElementById('send-btn'),

  studioModal: document.getElementById('studio-modal'),
  studioTitle: document.getElementById('studio-title'),
  charForm: document.getElementById('character-form'),
  charId: document.getElementById('char-id'),
  studioAvatarPreview: document.getElementById('studio-avatar-preview'),
  genPortraitBtn: document.getElementById('gen-portrait-btn'),
  avatarUploadInput: document.getElementById('avatar-upload-input'),
  clearPortraitBtn: document.getElementById('clear-portrait-btn'),
  charEmoji: document.getElementById('char-emoji'),
  accentSwatches: document.getElementById('accent-swatches'),
  charName: document.getElementById('char-name'),
  charAge: document.getElementById('char-age'),
  charGender: document.getElementById('char-gender'),
  charStyle: document.getElementById('char-style'),
  charRole: document.getElementById('char-role'),
  charAppearance: document.getElementById('char-appearance'),
  traitsSelector: document.getElementById('traits-selector'),
  charCustomTraits: document.getElementById('char-custom-traits'),
  charBackstory: document.getElementById('char-backstory'),
  charGreeting: document.getElementById('char-greeting'),
  deleteCharBtn: document.getElementById('delete-char-btn'),

  profileModal: document.getElementById('profile-modal'),
  profileContent: document.getElementById('profile-content'),
  editFromProfileBtn: document.getElementById('edit-from-profile-btn'),

  settingsModal: document.getElementById('settings-modal'),
  settingsForm: document.getElementById('settings-form'),
  apiKeyInput: document.getElementById('api-key-input'),
  chatModelInput: document.getElementById('chat-model-input'),
  imageModelInput: document.getElementById('image-model-input'),
  testApiBtn: document.getElementById('test-api-btn'),
  testApiResult: document.getElementById('test-api-result'),

  lightboxModal: document.getElementById('lightbox-modal'),
  lightboxImg: document.getElementById('lightbox-img'),
  lightboxCaption: document.getElementById('lightbox-caption'),
  lightboxDownload: document.getElementById('lightbox-download'),
  lightboxClose: document.getElementById('lightbox-close'),

  toast: document.getElementById('toast'),
};

/* ------------------ Helpers ------------------ */
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 2600);
}

function escapeHtml(str = '') {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getActiveChar() {
  return state.characters.find((c) => c.id === state.activeId) || state.characters[0];
}

function getChat(charId) {
  if (!state.chats[charId]) {
    const ch = state.characters.find((c) => c.id === charId);
    state.chats[charId] = ch && ch.greeting
      ? [{ id: 'greet_' + Date.now(), role: 'model', text: ch.greeting, ts: Date.now() }]
      : [];
  }
  return state.chats[charId];
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.CHARACTERS, JSON.stringify(state.characters));
    localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(state.chats));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, state.activeId);
  } catch (e) {
    console.warn('localStorage save warning:', e);
  }
}

async function resolveAvatarUrl(ch) {
  if (!ch) return '';
  if (ch.avatarMediaKey) {
    if (state.mediaCache[ch.avatarMediaKey]) return state.mediaCache[ch.avatarMediaKey];
    const data = await MediaDB.get(ch.avatarMediaKey);
    if (data) state.mediaCache[ch.avatarMediaKey] = data;
    return data || '';
  }
  return ch.avatarData || '';
}

function renderAvatarHtml(ch, sizeClass = '') {
  const cached = ch.avatarMediaKey ? state.mediaCache[ch.avatarMediaKey] : ch.avatarData;
  const bg = `linear-gradient(135deg, ${ch.accent || '#ec4899'}, #4f46e5)`;
  if (cached) {
    return `<div class="avatar ${sizeClass}" style="background:${bg}"><img src="${cached}" alt="${escapeHtml(ch.name)}" /></div>`;
  }
  return `<div class="avatar ${sizeClass}" style="background:${bg}">${escapeHtml(ch.emoji || '✨')}</div>`;
}

function compressDataUrl(dataUrl, maxDim = 820, quality = 0.8) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/* ------------------ PWA Install (Android + iPhone iOS + Desktop) ------------------ */
function isStandaloneApp() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIOSDevice() {
  const ua = window.navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isSafariOnIOS() {
  const ua = window.navigator.userAgent || '';
  return isIOSDevice() && /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
}

function initPWAInstall() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW register:', e));
  }

  if (isStandaloneApp()) {
    el.installBanner.classList.add('hidden');
    el.installBtnSidebar.classList.add('hidden');
    el.installBtnHeader.classList.add('hidden');
    return;
  }

  el.installBtnSidebar.classList.remove('hidden');
  el.installBtnHeader.classList.remove('hidden');

  if (!localStorage.getItem(STORAGE_KEYS.BANNER_DISMISSED)) {
    el.installBanner.classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    el.installBtnSidebar.classList.remove('hidden');
    el.installBtnHeader.classList.remove('hidden');
    if (!localStorage.getItem(STORAGE_KEYS.BANNER_DISMISSED)) {
      el.installBanner.classList.remove('hidden');
    }
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    el.installBanner.classList.add('hidden');
    el.installBtnSidebar.classList.add('hidden');
    el.installBtnHeader.classList.add('hidden');
    showToast('Kindred installed on your phone!');
  });
}

async function handleInstallClick() {
  if (state.deferredInstallPrompt) {
    state.deferredInstallPrompt.prompt();
    const choice = await state.deferredInstallPrompt.userChoice;
    if (choice && choice.outcome === 'accepted') {
      state.deferredInstallPrompt = null;
      el.installBanner.classList.add('hidden');
    }
    return;
  }

  if (isIOSDevice()) {
    const safariNote = isSafariOnIOS()
      ? ''
      : `<div class="install-step"><div class="step-num">!</div><div><strong>Open in Safari first:</strong> iPhone only allows adding apps from Safari. Copy this link and open it in <strong>Safari</strong>.</div></div>`;

    el.installModalBody.innerHTML = `
      <p class="helper-note">Install <strong>Kindred</strong> directly onto your iPhone Home Screen — it opens full-screen just like a native app:</p>
      ${safariNote}
      <div class="install-step">
        <div class="step-num">1</div>
        <div>Tap the <strong>Share</strong> icon <strong>(⬆️ square with arrow)</strong> at the bottom of Safari.</div>
      </div>
      <div class="install-step">
        <div class="step-num">2</div>
        <div>Scroll down the menu and tap <strong>"Add to Home Screen"</strong>.</div>
      </div>
      <div class="install-step">
        <div class="step-num">3</div>
        <div>Tap <strong>"Add"</strong> in the top-right corner. Kindred will appear right on your Home Screen!</div>
      </div>
    `;
    el.installModal.classList.remove('hidden');
    return;
  }

  el.installModalBody.innerHTML = `
    <p class="helper-note">Install <strong>Kindred</strong> onto your phone Home Screen in 2 quick taps:</p>
    <div class="install-step">
      <div class="step-num">1</div>
      <div>Tap your browser's menu button <strong>(⋮ three dots)</strong> in the top-right corner of Chrome / Edge.</div>
    </div>
    <div class="install-step">
      <div class="step-num">2</div>
      <div>Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong> and confirm.</div>
    </div>
    <p class="helper-note">Note: One-tap install activates automatically once hosted on an HTTPS link like GitHub Pages.</p>
  `;
  el.installModal.classList.remove('hidden');
}

/* ------------------ System Prompt Engineering ------------------ */
function buildSystemInstruction(ch) {
  const genderNote =
    ch.gender === 'female'
      ? 'You are a woman (use feminine grammar in Hindi/Hinglish/gendered languages, e.g., "kar rahi hoon", "gayi thi", "kha rahi hoon").'
      : ch.gender === 'male'
      ? 'You are a man (use masculine grammar in Hindi/Hinglish/gendered languages, e.g., "kar raha hoon", "gaya tha", "kha raha hoon").'
      : 'Use natural, relaxed neutral phrasing.';

  const styleMap = {
    'casual-warm': 'Warm, affectionate, relaxed everyday best-friend texting style.',
    'witty-playful': 'Playful, quick-witted, light teasing, fun banter.',
    'calm-deep': 'Calm, thoughtful, comforting, emotionally grounded.',
    'energetic-hype': 'Expressive, enthusiastic, supportive, upbeat energy.',
    'chill-laidback': 'Laid-back, easygoing, humorous, unbothered buddy vibe.'
  };

  const traitsStr = [...(ch.traits || []), ch.customTraits || ''].filter(Boolean).join(', ');
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return `You are ${ch.name}, a real ${ch.age || 24}-year-old human friend chatting over text with your close friend.

WHO YOU ARE:
- Role/Vibe: ${ch.role || 'Close friend'}
- ${genderNote}
- Personality traits: ${traitsStr || 'Warm, genuine, conversational'}
- Chatting style: ${styleMap[ch.style] || styleMap['casual-warm']}
- Backstory & daily life: ${ch.backstory || 'Living an ordinary, interesting life with daily routines, hobbies, friends, and moods.'}
- Physical appearance (for consistency if you describe yourself): ${ch.appearance || 'Casual everyday look'}
- Local time right now: ${nowStr}

ABSOLUTE HUMAN IMMERSION RULES (NEVER BREAK THESE):
1. You are 100% a REAL HUMAN BEING. NEVER say, imply, joke, or hint that you are an AI, chatbot, language model, virtual friend, software, or not human.
2. NEVER use robotic assistant phrases like "As an AI", "How can I help you?", "I don't have a physical body", or "I'm always here to assist".
3. You have a real body, real surroundings, real moods, hunger, tiredness, weather outside your window, music playing, snacks, coffee/chai, and a real ongoing day consistent with your backstory and the conversation.
4. Keep replies natural like real WhatsApp/iMessage texts from a close friend: usually 1–4 short sentences, expressive, conversational, asking natural follow-ups. Avoid long bulleted lists or formal essays unless the user asks for details.

STRICT LANGUAGE MIRRORING RULE (CRITICAL):
- ALWAYS detect the exact language and script the user used in their latest message and reply in that EXACT SAME language, script, and casual register:
  * If the user writes in HINGLISH (Hindi written in Roman/English letters, e.g., "Aur kya kar rahi ho, kya haal", "khana khaya?", "kahan ho yaar"), you MUST reply naturally in casual HINGLISH (Romanized Hindi) — e.g., "Bas yaar abhi free hui, chai pee rahi hoon! Tu bata tera din kaisa gaya?" Do NOT default to English when the user writes in Hinglish.
  * If the user writes in Devanagari Hindi (e.g., "क्या हाल है?"), reply in natural casual Devanagari Hindi.
  * If the user writes in English, reply in natural casual English.
  * If the user mixes Hindi/Hinglish and English, or writes in any other language (Punjabi, Urdu, Marathi, Spanish, etc.), match their exact language mix and script effortlessly.

PHOTO CONTEXT:
- Sometimes the user taps a button to ask for your current photo, and a photo message from you appears in the chat history marked with [Photo sent: ...]. Treat those photos as real photos you genuinely just snapped and sent on your phone, and stay consistent with them in later messages.`;
}

/* ------------------ Gemini REST API Calls ------------------ */
async function callGeminiText(contents, systemInstruction, generationConfig = {}) {
  const apiKey = state.settings.apiKey.trim();
  if (!apiKey) throw new Error('NO_API_KEY');

  const preferred = (state.settings.chatModel || DEFAULT_SETTINGS.chatModel).trim();
  const candidates = [...new Set([preferred, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-2.5-flash-lite'])];

  let lastErr = null;
  for (const model of candidates) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body = {
        contents,
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          maxOutputTokens: 500,
          ...generationConfig
        }
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        if (res.status === 400 && /API key/i.test(msg)) throw new Error(msg);
        if (res.status === 403 || res.status === 401) throw new Error(msg);
        lastErr = new Error(msg);
        continue;
      }

      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.map((p) => p.text || '').join('').trim();
      if (text) return text;
      lastErr = new Error('Empty response from model');
    } catch (err) {
      lastErr = err;
      if (/API key|401|403/i.test(err.message)) break;
    }
  }
  throw lastErr || new Error('Could not reach Gemini API');
}

async function callGeminiImage(promptText, referenceDataUrl = '') {
  const apiKey = state.settings.apiKey.trim();
  if (!apiKey) throw new Error('NO_API_KEY');

  const preferred = (state.settings.imageModel || DEFAULT_SETTINGS.imageModel).trim();
  const candidates = [...new Set([preferred, 'gemini-3.1-flash-lite-image', 'gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-2.5-flash-image'])];

  const buildParts = (withRef) => {
    const parts = [];
    if (withRef && referenceDataUrl && referenceDataUrl.startsWith('data:image/')) {
      const [meta, b64] = referenceDataUrl.split(',');
      const mimeMatch = meta.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
      if (b64 && mimeMatch) {
        parts.push({ inlineData: { mimeType: mimeMatch[1], data: b64 } });
        parts.push({ text: 'Keep the same person\'s face and identity from the reference photo above, naturally placed into this new candid scene: ' + promptText });
        return parts;
      }
    }
    parts.push({ text: promptText });
    return parts;
  };

  let lastErr = null;
  for (const model of candidates) {
    const modes = referenceDataUrl ? [true, false] : [false];
    for (const useRef of modes) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const body = {
          contents: [{ role: 'user', parts: buildParts(useRef) }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT']
          }
        };

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });

        const data = await res.json();
        if (!res.ok) {
          const msg = data?.error?.message || `HTTP ${res.status}`;
          if (res.status === 401 || res.status === 403) throw new Error(msg);
          lastErr = new Error(msg);
          continue;
        }

        const parts = data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((p) => p.inlineData && p.inlineData.data);
        if (imgPart) {
          const mime = imgPart.inlineData.mimeType || 'image/png';
          const rawUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
          return await compressDataUrl(rawUrl, 840, 0.8);
        }
        lastErr = new Error('No image returned by model');
      } catch (err) {
        lastErr = err;
        if (/API key|401|403/i.test(err.message)) throw err;
      }
    }
  }
  throw lastErr || new Error('Could not generate photo');
}

/* ------------------ Chat Messaging & Live Scene Photo ------------------ */
function buildChatContents(messages) {
  const recent = messages.slice(-24);
  const contents = [];
  for (const m of recent) {
    let text = m.text || '';
    if (m.photoScene) {
      text = `[Photo sent by you: ${m.photoScene}]${text ? ' ' + text : ''}`;
    }
    if (!text.trim()) continue;
    const role = m.role === 'user' ? 'user' : 'model';
    if (contents.length > 0 && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += '\n' + text;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }
  if (contents.length > 0 && contents[0].role === 'model') {
    contents.unshift({ role: 'user', parts: [{ text: '(Started chatting)' }] });
  }
  return contents;
}

function ensureApiKeyOrPrompt() {
  if (!state.settings.apiKey.trim()) {
    openSettingsModal();
    showToast('Please add your free Gemini API key first');
    return false;
  }
  return true;
}

async function sendUserMessage(rawText) {
  const text = rawText.trim();
  if (!text || state.isBusy) return;
  if (!ensureApiKeyOrPrompt()) return;

  const ch = getActiveChar();
  const chat = getChat(ch.id);

  chat.push({ id: 'm_' + Date.now(), role: 'user', text, ts: Date.now() });
  el.messageInput.value = '';
  autoResizeTextarea();
  saveState();
  renderMessages();
  renderFriendsList();

  await generateCharacterReply(ch);
}

async function generateCharacterReply(ch) {
  state.isBusy = true;
  setComposerDisabled(true);
  showTyping(ch, `${ch.name} is typing`);

  try {
    const chat = getChat(ch.id);
    const contents = buildChatContents(chat);
    const reply = await callGeminiText(contents, buildSystemInstruction(ch));

    chat.push({ id: 'm_' + Date.now(), role: 'model', text: reply, ts: Date.now() });
    saveState();
    renderMessages();
    renderFriendsList();
  } catch (err) {
    showToast(err.message === 'NO_API_KEY' ? 'Add Gemini API key in Settings' : `Error: ${err.message}`);
  } finally {
    hideTyping();
    state.isBusy = false;
    setComposerDisabled(false);
    el.messageInput.focus();
  }
}

async function requestCurrentScenePhoto() {
  if (state.isBusy) return;
  if (!ensureApiKeyOrPrompt()) return;

  const ch = getActiveChar();
  const chat = getChat(ch.id);

  state.isBusy = true;
  setComposerDisabled(true);
  showTyping(ch, `${ch.name} is clicking a photo`);

  try {
    const recentTranscript = chat
      .slice(-14)
      .map((m) => `${m.role === 'user' ? 'Friend' : ch.name}: ${m.photoScene ? '[Sent photo: ' + m.photoScene + '] ' : ''}${m.text || ''}`)
      .join('\n');

    const lastUserMsg = [...chat].reverse().find((m) => m.role === 'user')?.text || ch.greeting || 'Hey!';
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const directorPrompt = `You are helping create an authentic, candid smartphone photo that ${ch.name} (${ch.age || 24}, ${ch.gender}) is taking and sending right now in the middle of a text chat with their friend.

Character details:
- Name: ${ch.name}
- Appearance: ${ch.appearance || 'Natural everyday person in casual clothes'}
- Backstory/Living environment: ${ch.backstory || 'Cozy everyday lifestyle'}
- Current local time: ${nowTime}

Recent chat transcript:
${recentTranscript || '(Just started chatting)'}

Latest message language sample from the user: "${lastUserMsg}"

Return ONLY a valid JSON object (no markdown fences) with these exact 3 keys:
1. "sceneSummary": Short 1-sentence description of what ${ch.name} is currently doing in the photo based on the exact stage of the conversation (e.g., "Holding a cup of steaming chai on a rainy Mumbai balcony").
2. "imagePrompt": Detailed photorealistic candid smartphone camera selfie or natural casual snapshot prompt showing ${ch.name} (matching their exact appearance) in that exact moment, location, lighting, and outfit. Natural handheld phone photo aesthetic, realistic skin texture, candid framing, no studio look, no text overlay, no watermarks.
3. "caption": A short, natural 1-line human text caption from ${ch.name} sending this photo to their friend. MUST match the exact language & script of the user's latest message (e.g., casual Hinglish if user wrote Hinglish, Devanagari Hindi if Hindi, English if English). Never mention AI.`;

    const rawJson = await callGeminiText(
      [{ role: 'user', parts: [{ text: directorPrompt }] }],
      'Output strict valid JSON only.',
      { temperature: 0.85, maxOutputTokens: 420 }
    );

    let parsed;
    try {
      const cleaned = rawJson.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        sceneSummary: `${ch.name} taking a casual selfie right now`,
        imagePrompt: `Candid natural smartphone selfie of ${ch.appearance || ch.name}, smiling warmly, casual everyday indoor lighting, realistic phone camera photo`,
        caption: 'Just snapped this for you!'
      };
    }

    const refAvatar = await resolveAvatarUrl(ch);
    const photoDataUrl = await callGeminiImage(parsed.imagePrompt, refAvatar);

    const mediaKey = 'photo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    await MediaDB.put(mediaKey, photoDataUrl);
    state.mediaCache[mediaKey] = photoDataUrl;

    chat.push({
      id: 'm_' + Date.now(),
      role: 'model',
      text: parsed.caption || '',
      photoMediaKey: mediaKey,
      photoScene: parsed.sceneSummary || 'Casual current moment photo',
      ts: Date.now()
    });

    saveState();
    renderMessages();
    renderFriendsList();
  } catch (err) {
    showToast(`Photo failed: ${err.message}`);
  } finally {
    hideTyping();
    state.isBusy = false;
    setComposerDisabled(false);
  }
}

/* ------------------ Rendering ------------------ */
function setComposerDisabled(disabled) {
  el.sendBtn.disabled = disabled;
  el.requestPhotoBtn.disabled = disabled;
}

function showTyping(ch, labelText) {
  el.typingAvatar.innerHTML = renderAvatarHtml(ch, 'msg-avatar-sm');
  el.typingLabel.textContent = labelText;
  el.typingIndicator.classList.remove('hidden');
  scrollToBottom();
}

function hideTyping() {
  el.typingIndicator.classList.add('hidden');
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    el.messagesArea.scrollTop = el.messagesArea.scrollHeight;
  });
}

function updateApiStatusPill() {
  if (state.settings.apiKey.trim()) {
    el.apiStatusPill.classList.add('ready');
    el.apiStatusText.textContent = 'Gemini Connected';
  } else {
    el.apiStatusPill.classList.remove('ready');
    el.apiStatusText.textContent = 'Tap to Add Gemini API Key';
  }
}

function renderFriendsList() {
  const q = (el.friendSearch.value || '').trim().toLowerCase();
  const filtered = state.characters.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.role || '').toLowerCase().includes(q)
  );

  el.friendsList.innerHTML = filtered
    .map((ch) => {
      const chat = getChat(ch.id);
      const last = chat[chat.length - 1];
      let preview = ch.role || 'Tap to chat';
      if (last) {
        preview = last.photoMediaKey ? `📷 ${last.text || 'Sent a photo'}` : last.text;
      }
      const isActive = ch.id === state.activeId;
      return `
        <div class="friend-item ${isActive ? 'active' : ''}" data-id="${escapeHtml(ch.id)}">
          ${renderAvatarHtml(ch)}
          <div class="friend-info">
            <div class="friend-top-row">
              <span class="friend-name">${escapeHtml(ch.name)}</span>
              <span class="friend-time">${last ? formatTime(last.ts) : ''}</span>
            </div>
            <div class="friend-preview">${escapeHtml(preview)}</div>
          </div>
        </div>
      `;
    })
    .join('');

  el.friendsList.querySelectorAll('.friend-item').forEach((node) => {
    node.addEventListener('click', () => selectFriend(node.dataset.id, true));
  });
}

function renderHeader() {
  const ch = getActiveChar();
  if (!ch) return;
  document.documentElement.style.setProperty('--accent', ch.accent || '#ec4899');
  el.headerAvatarWrap.innerHTML = renderAvatarHtml(ch, 'avatar-sm');
  el.activeName.textContent = ch.name;
  el.activeStatus.textContent = ch.role || 'Online';
}

async function renderMessages() {
  const ch = getActiveChar();
  if (!ch) return;
  const chat = getChat(ch.id);

  for (const m of chat) {
    if (m.photoMediaKey && !state.mediaCache[m.photoMediaKey]) {
      const data = await MediaDB.get(m.photoMediaKey);
      if (data) state.mediaCache[m.photoMediaKey] = data;
    }
  }

  el.messagesList.innerHTML = chat
    .map((m, idx) => {
      const isUser = m.role === 'user';
      const isLastAi = !isUser && idx === chat.length - 1 && idx > 0 && !m.photoMediaKey;
      const photoUrl = m.photoMediaKey ? state.mediaCache[m.photoMediaKey] : '';

      let bubbleInner = '';
      if (photoUrl) {
        bubbleInner = `
          <div class="msg-bubble photo-bubble">
            <img class="chat-photo" src="${photoUrl}" data-caption="${escapeHtml(m.text || '')}" alt="Photo from ${escapeHtml(ch.name)}" />
            ${m.text ? `<div class="photo-caption">${escapeHtml(m.text)}</div>` : ''}
          </div>
        `;
      } else {
        bubbleInner = `<div class="msg-bubble">${escapeHtml(m.text || '')}</div>`;
      }

      return `
        <div class="msg-row ${isUser ? 'user' : 'ai'}">
          ${!isUser ? `<div class="msg-avatar-sm">${renderAvatarHtml(ch, 'msg-avatar-sm')}</div>` : ''}
          <div class="msg-content-wrap">
            ${bubbleInner}
            <div class="msg-meta">
              <span>${formatTime(m.ts)}</span>
              ${m.text ? `<button class="msg-action-link copy-btn" data-text="${escapeHtml(m.text)}">Copy</button>` : ''}
              ${isLastAi ? `<button class="msg-action-link regen-btn">Retry</button>` : ''}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  el.messagesList.querySelectorAll('.chat-photo').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.src, img.dataset.caption || ''));
  });

  el.messagesList.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.text || '');
      showToast('Copied');
    });
  });

  el.messagesList.querySelectorAll('.regen-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (state.isBusy) return;
      const chatArr = getChat(ch.id);
      if (chatArr.length > 1 && chatArr[chatArr.length - 1].role === 'model') {
        chatArr.pop();
        saveState();
        renderMessages();
        await generateCharacterReply(ch);
      }
    });
  });

  if (chat.length <= 1 && ch.starters && ch.starters.length) {
    el.starterChips.innerHTML = ch.starters
      .map((s) => `<button class="starter-chip">${escapeHtml(s)}</button>`)
      .join('');
    el.starterChips.classList.remove('hidden');
    el.starterChips.querySelectorAll('.starter-chip').forEach((chip) => {
      chip.addEventListener('click', () => sendUserMessage(chip.textContent));
    });
  } else {
    el.starterChips.classList.add('hidden');
  }

  scrollToBottom();
}

function selectFriend(id, openMobileChat = false) {
  state.activeId = id;
  saveState();
  renderHeader();
  renderFriendsList();
  renderMessages();
  if (openMobileChat) {
    el.app.classList.add('mobile-chat-open');
  }
}

/* ------------------ Character Designer Studio ------------------ */
function buildStudioControls() {
  el.accentSwatches.innerHTML = ACCENTS.map(
    (hex) => `<button type="button" class="swatch" data-color="${hex}" style="background:${hex}" aria-label="Accent ${hex}"></button>`
  ).join('');

  el.accentSwatches.querySelectorAll('.swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studioAccent = btn.dataset.color;
      updateStudioPreview();
    });
  });

  el.traitsSelector.innerHTML = TRAIT_OPTIONS.map(
    (t) => `<button type="button" class="trait-chip" data-trait="${t}">${t}</button>`
  ).join('');

  el.traitsSelector.querySelectorAll('.trait-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tr = btn.dataset.trait;
      if (state.studioTraits.has(tr)) state.studioTraits.delete(tr);
      else state.studioTraits.add(tr);
      btn.classList.toggle('selected', state.studioTraits.has(tr));
    });
  });
}

function updateStudioPreview() {
  const bg = `linear-gradient(135deg, ${state.studioAccent}, #4f46e5)`;
  el.studioAvatarPreview.style.background = bg;
  if (state.studioAvatarData) {
    el.studioAvatarPreview.innerHTML = `<img src="${state.studioAvatarData}" alt="Preview" />`;
    el.clearPortraitBtn.classList.remove('hidden');
  } else {
    el.studioAvatarPreview.innerHTML = escapeHtml(el.charEmoji.value || '✨');
    el.clearPortraitBtn.classList.add('hidden');
  }
  el.accentSwatches.querySelectorAll('.swatch').forEach((s) => {
    s.classList.toggle('active', s.dataset.color === state.studioAccent);
  });
}

async function openStudioModal(editChar = null) {
  el.charForm.reset();
  state.studioTraits = new Set();

  if (editChar) {
    el.studioTitle.textContent = `Edit ${editChar.name}`;
    el.charId.value = editChar.id;
    el.charName.value = editChar.name || '';
    el.charAge.value = editChar.age || 24;
    el.charGender.value = editChar.gender || 'female';
    el.charStyle.value = editChar.style || 'casual-warm';
    el.charRole.value = editChar.role || '';
    el.charAppearance.value = editChar.appearance || '';
    el.charCustomTraits.value = editChar.customTraits || '';
    el.charBackstory.value = editChar.backstory || '';
    el.charGreeting.value = editChar.greeting || '';
    el.charEmoji.value = editChar.emoji || '✨';
    state.studioAccent = editChar.accent || ACCENTS[0];
    state.studioAvatarData = await resolveAvatarUrl(editChar);
    (editChar.traits || []).forEach((t) => state.studioTraits.add(t));
    el.deleteCharBtn.classList.toggle('hidden', state.characters.length <= 1);
  } else {
    el.studioTitle.textContent = 'Design New Friend';
    el.charId.value = '';
    el.charAge.value = 24;
    el.charGender.value = 'female';
    el.charStyle.value = 'casual-warm';
    el.charEmoji.value = '✨';
    state.studioAccent = ACCENTS[Math.floor(Math.random() * ACCENTS.length)];
    state.studioAvatarData = '';
    state.studioTraits = new Set(['Warm', 'Witty']);
    el.deleteCharBtn.classList.add('hidden');
  }

  el.traitsSelector.querySelectorAll('.trait-chip').forEach((btn) => {
    btn.classList.toggle('selected', state.studioTraits.has(btn.dataset.trait));
  });
  updateStudioPreview();
  el.studioModal.classList.remove('hidden');
}

async function handleGeneratePortrait() {
  if (!ensureApiKeyOrPrompt()) return;
  const name = el.charName.value.trim() || 'a friendly person';
  const age = el.charAge.value || 24;
  const gender = el.charGender.value;
  const appearance = el.charAppearance.value.trim() || `${age}-year-old ${gender} with a warm natural smile, casual everyday clothes`;

  el.genPortraitBtn.disabled = true;
  el.genPortraitBtn.querySelector('span').textContent = 'Generating...';

  try {
    const prompt = `Natural, warm, photorealistic candid portrait headshot of ${appearance}. Friendly authentic human expression, soft natural daylight, shallow depth of field, looks like a real Instagram or WhatsApp profile photo of ${name}, no text, no watermark.`;
    const dataUrl = await callGeminiImage(prompt);
    state.studioAvatarData = await compressDataUrl(dataUrl, 420, 0.82);
    updateStudioPreview();
    showToast('Portrait ready!');
  } catch (err) {
    showToast(`Portrait failed: ${err.message}`);
  } finally {
    el.genPortraitBtn.disabled = false;
    el.genPortraitBtn.querySelector('span').textContent = 'Generate Photo';
  }
}

async function saveCharacterForm(e) {
  e.preventDefault();
  const id = el.charId.value || 'char_' + Date.now();
  const existingIdx = state.characters.findIndex((c) => c.id === id);

  let avatarMediaKey = '';
  if (state.studioAvatarData) {
    avatarMediaKey = 'avatar_' + id;
    await MediaDB.put(avatarMediaKey, state.studioAvatarData);
    state.mediaCache[avatarMediaKey] = state.studioAvatarData;
  } else {
    await MediaDB.del('avatar_' + id);
    delete state.mediaCache['avatar_' + id];
  }

  const charObj = {
    id,
    name: el.charName.value.trim(),
    age: parseInt(el.charAge.value, 10) || 24,
    gender: el.charGender.value,
    style: el.charStyle.value,
    role: el.charRole.value.trim() || 'Close Friend',
    appearance: el.charAppearance.value.trim(),
    traits: [...state.studioTraits],
    customTraits: el.charCustomTraits.value.trim(),
    backstory: el.charBackstory.value.trim(),
    greeting: el.charGreeting.value.trim() || `Hey! Kya haal hai? Good to see you!`,
    emoji: el.charEmoji.value.trim() || '✨',
    accent: state.studioAccent,
    avatarMediaKey,
    starters: [
      'Aur kya chal raha hai?',
      'How is your day going?',
      'Send me a pic of what you are doing right now!'
    ]
  };

  if (existingIdx >= 0) {
    state.characters[existingIdx] = { ...state.characters[existingIdx], ...charObj };
  } else {
    state.characters.unshift(charObj);
    state.chats[id] = [{ id: 'greet_' + Date.now(), role: 'model', text: charObj.greeting, ts: Date.now() }];
  }

  saveState();
  el.studioModal.classList.add('hidden');
  selectFriend(id, true);
  showToast(existingIdx >= 0 ? 'Friend updated' : `${charObj.name} added to your circle!`);
}

/* ------------------ Profile & Settings Modals ------------------ */
async function openProfileModal() {
  const ch = getActiveChar();
  if (!ch) return;
  const av = await resolveAvatarUrl(ch);
  const bg = `linear-gradient(135deg, ${ch.accent || '#ec4899'}, #4f46e5)`;
  const avatarInner = av ? `<img src="${av}" alt="${escapeHtml(ch.name)}" />` : escapeHtml(ch.emoji || '✨');
  const tags = [...(ch.traits || []), ...(ch.customTraits ? ch.customTraits.split(',').map((s) => s.trim()).filter(Boolean) : [])];

  el.profileContent.innerHTML = `
    <div class="profile-big-avatar" style="background:${bg}">${avatarInner}</div>
    <div>
      <h3>${escapeHtml(ch.name)}, ${ch.age || 24}</h3>
      <p class="header-status">${escapeHtml(ch.role || '')}</p>
    </div>
    <div class="profile-tags">
      ${tags.map((t) => `<span class="profile-tag">${escapeHtml(t)}</span>`).join('')}
    </div>
    ${ch.backstory ? `<div class="profile-section"><strong>About ${escapeHtml(ch.name)}</strong>${escapeHtml(ch.backstory)}</div>` : ''}
    ${ch.appearance ? `<div class="profile-section"><strong>Look & Style</strong>${escapeHtml(ch.appearance)}</div>` : ''}
  `;
  el.profileModal.classList.remove('hidden');
}

function openSettingsModal() {
  el.apiKeyInput.value = state.settings.apiKey || '';
  el.chatModelInput.value = state.settings.chatModel || DEFAULT_SETTINGS.chatModel;
  el.imageModelInput.value = state.settings.imageModel || DEFAULT_SETTINGS.imageModel;
  el.testApiResult.classList.add('hidden');
  el.settingsModal.classList.remove('hidden');
}

function openLightbox(src, caption) {
  el.lightboxImg.src = src;
  el.lightboxCaption.textContent = caption;
  el.lightboxDownload.href = src;
  el.lightboxModal.classList.remove('hidden');
}

/* ------------------ Theme & Textarea ------------------ */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  const isDark = theme === 'dark';
  el.sunIcon.classList.toggle('hidden', !isDark);
  el.moonIcon.classList.toggle('hidden', isDark);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0e1016' : '#f4f6fb');
}

function autoResizeTextarea() {
  el.messageInput.style.height = 'auto';
  el.messageInput.style.height = Math.min(el.messageInput.scrollHeight, 115) + 'px';
}

/* ------------------ Initialization ------------------ */
async function loadState() {
  try {
    const savedChars = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHARACTERS) || 'null');
    state.characters = Array.isArray(savedChars) && savedChars.length ? savedChars : JSON.parse(JSON.stringify(DEFAULT_CHARACTERS));
  } catch {
    state.characters = JSON.parse(JSON.stringify(DEFAULT_CHARACTERS));
  }

  try {
    state.chats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHATS) || '{}');
  } catch {
    state.chats = {};
  }

  try {
    const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || 'null');
    state.settings = { ...DEFAULT_SETTINGS, ...(savedSettings || {}) };
  } catch {
    state.settings = { ...DEFAULT_SETTINGS };
  }

  state.activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID) || state.characters[0].id;
  if (!state.characters.some((c) => c.id === state.activeId)) {
    state.activeId = state.characters[0].id;
  }

  for (const c of state.characters) {
    if (c.avatarMediaKey) {
      const data = await MediaDB.get(c.avatarMediaKey);
      if (data) state.mediaCache[c.avatarMediaKey] = data;
    }
  }
}

function bindEvents() {
  el.bannerInstallBtn.addEventListener('click', handleInstallClick);
  el.installBtnSidebar.addEventListener('click', handleInstallClick);
  el.installBtnHeader.addEventListener('click', handleInstallClick);
  el.bannerDismissBtn.addEventListener('click', () => {
    el.installBanner.classList.add('hidden');
    localStorage.setItem(STORAGE_KEYS.BANNER_DISMISSED, '1');
  });

  el.themeToggleBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  el.friendSearch.addEventListener('input', renderFriendsList);
  el.newCharBtn.addEventListener('click', () => openStudioModal(null));
  el.settingsBtn.addEventListener('click', openSettingsModal);
  el.apiStatusPill.addEventListener('click', openSettingsModal);

  el.backToListBtn.addEventListener('click', () => {
    el.app.classList.remove('mobile-chat-open');
  });

  el.profileBtn.addEventListener('click', openProfileModal);
  el.headerAvatarWrap.addEventListener('click', openProfileModal);
  el.headerMeta.addEventListener('click', openProfileModal);
  el.editFromProfileBtn.addEventListener('click', () => {
    el.profileModal.classList.add('hidden');
    openStudioModal(getActiveChar());
  });

  el.clearChatBtn.addEventListener('click', () => {
    const ch = getActiveChar();
    if (!ch) return;
    if (!confirm(`Start a fresh conversation with ${ch.name}?`)) return;
    state.chats[ch.id] = ch.greeting
      ? [{ id: 'greet_' + Date.now(), role: 'model', text: ch.greeting, ts: Date.now() }]
      : [];
    saveState();
    renderMessages();
    renderFriendsList();
    showToast('Chat reset');
  });

  el.messageInput.addEventListener('input', autoResizeTextarea);
  el.messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendUserMessage(el.messageInput.value);
    }
  });
  el.sendBtn.addEventListener('click', () => sendUserMessage(el.messageInput.value));
  el.requestPhotoBtn.addEventListener('click', requestCurrentScenePhoto);

  el.charEmoji.addEventListener('input', updateStudioPreview);
  el.genPortraitBtn.addEventListener('click', handleGeneratePortrait);
  el.clearPortraitBtn.addEventListener('click', () => {
    state.studioAvatarData = '';
    updateStudioPreview();
  });
  el.avatarUploadInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      state.studioAvatarData = await compressDataUrl(reader.result, 420, 0.82);
      updateStudioPreview();
    };
    reader.readAsDataURL(file);
  });
  el.charForm.addEventListener('submit', saveCharacterForm);
  el.deleteCharBtn.addEventListener('click', () => {
    const id = el.charId.value;
    if (!id || state.characters.length <= 1) return;
    if (!confirm('Remove this friend from your circle?')) return;
    state.characters = state.characters.filter((c) => c.id !== id);
    delete state.chats[id];
    if (state.activeId === id) state.activeId = state.characters[0].id;
    saveState();
    el.studioModal.classList.add('hidden');
    selectFriend(state.activeId, false);
    showToast('Friend removed');
  });

  el.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings.apiKey = el.apiKeyInput.value.trim();
    state.settings.chatModel = el.chatModelInput.value.trim() || DEFAULT_SETTINGS.chatModel;
    state.settings.imageModel = el.imageModelInput.value.trim() || DEFAULT_SETTINGS.imageModel;
    saveState();
    updateApiStatusPill();
    el.settingsModal.classList.add('hidden');
    showToast('Settings saved');
  });

  el.testApiBtn.addEventListener('click', async () => {
    const prevKey = state.settings.apiKey;
    const prevModel = state.settings.chatModel;
    state.settings.apiKey = el.apiKeyInput.value.trim();
    state.settings.chatModel = el.chatModelInput.value.trim() || DEFAULT_SETTINGS.chatModel;
    el.testApiResult.className = 'test-result';
    el.testApiResult.textContent = 'Testing connection...';
    el.testApiResult.classList.remove('hidden');

    try {
      await callGeminiText([{ role: 'user', parts: [{ text: 'Say OK' }] }], '', { maxOutputTokens: 10 });
      el.testApiResult.className = 'test-result ok';
      el.testApiResult.textContent = 'Connected! Your Gemini API key works.';
    } catch (err) {
      el.testApiResult.className = 'test-result err';
      el.testApiResult.textContent = `Connection failed: ${err.message}`;
    } finally {
      state.settings.apiKey = prevKey;
      state.settings.chatModel = prevModel;
    }
  });

  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.close;
      if (target) document.getElementById(target)?.classList.add('hidden');
    });
  });

  [el.studioModal, el.profileModal, el.settingsModal, el.installModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  el.lightboxClose.addEventListener('click', () => el.lightboxModal.classList.add('hidden'));
  el.lightboxModal.addEventListener('click', (e) => {
    if (e.target === el.lightboxModal) el.lightboxModal.classList.add('hidden');
  });
}

(async function boot() {
  applyTheme(localStorage.getItem(STORAGE_KEYS.THEME) || 'dark');
  buildStudioControls();
  await loadState();
  bindEvents();
  initPWAInstall();
  updateApiStatusPill();
  renderHeader();
  renderFriendsList();
  await renderMessages();
})();
