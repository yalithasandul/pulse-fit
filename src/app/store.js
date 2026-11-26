import { useSyncExternalStore } from 'react';
import { workouts as builtIn, categories } from '../data/workouts';
import { freeItems, itemById, accessories, rollChest, REWARD } from '../data/cosmetics';

/* Persistent store in localStorage. Everything stays on the user's device. */
const KEY = 'pf-data-v1';
const DEFAULT_SETTINGS = {
  weeklyGoal: 3, sound: true, voice: false, name: '',
  trainer: {
    gender: 'female', skin: '#d9a27c', outfit: '#9be22d', helmet: 'classic',
    hair: 'ponytail', hairSeed: 1, hairColor: '#3b2518',
    acc: { head: null, face: null, neck: null, back: null, waist: null, wrist: null },
    accColors: {},
  },
};
const DEFAULTS = {
  history: [], settings: DEFAULT_SETTINGS,
  favs: { ex: [], wo: [] }, // favourite exercise ids / workout ids
  custom: [], // user-built workouts
  tweaks: {}, // workoutId -> blocks the user made easier / harder / swapped
  logs: {}, // { exerciseId: [{ at, reps, note }] }
  session: null, // unfinished workout to resume
  wallet: 500, // diamonds (500 starter gift)
  starter: true, // starter gift already given
  owned: freeItems, // item ids
  chests: 0, // unopened chests
  lastGift: '', // date of the last daily accessory gift
  freezes: 1, // streak freezes in stock (max 2)
  frozen: [], // days saved by a freeze
  milestones: [], // streak milestones already rewarded
};

const arr = (v) => (Array.isArray(v) ? v : []);
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || {};
    return {
      history: arr(raw.history),
      settings: {
        ...DEFAULT_SETTINGS, ...raw.settings,
        trainer: {
          ...DEFAULT_SETTINGS.trainer, ...raw.settings?.trainer,
          acc: { ...DEFAULT_SETTINGS.trainer.acc, ...raw.settings?.trainer?.acc },
          ...(typeof raw.settings?.trainer?.hair === 'string' ? {} : { hair: DEFAULT_SETTINGS.trainer.hair }),
          ...(!raw.settings?.trainer?.helmet || raw.settings.trainer.helmet === 'face' ? { helmet: 'classic' } : {}),
        },
      },
      favs: { ex: arr(raw.favs?.ex), wo: arr(raw.favs?.wo) },
      custom: arr(raw.custom).filter((w) => w && Array.isArray(w.blocks) && w.blocks.length),
      tweaks: raw.tweaks && typeof raw.tweaks === 'object' ? raw.tweaks : {},
      logs: raw.logs && typeof raw.logs === 'object' ? raw.logs : {},
      session: raw.session && raw.session.workoutId ? raw.session : null,
      wallet: (Number.isFinite(raw.wallet) ? Math.max(0, raw.wallet) : 0) + (raw.starter ? 0 : 500), // one-time 500 starter diamonds
      starter: true,
      owned: [...new Set([...freeItems, ...arr(raw.owned).filter((id) => itemById[id])])],
      chests: Number.isFinite(raw.chests) ? Math.max(0, raw.chests) : 0,
      lastGift: typeof raw.lastGift === 'string' ? raw.lastGift : '',
      freezes: Number.isFinite(raw.freezes) ? Math.max(0, Math.min(2, raw.freezes)) : 1,
      frozen: arr(raw.frozen),
      milestones: arr(raw.milestones),
    };
  } catch {
    return DEFAULTS;
  }
}

let state = load();
const subs = new Set();
function set(patch) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
// keep several open tabs in sync
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()); } });
}

export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const getState = () => state;

/* ---------- history ---------- */
export function logWorkout(entry) {
  const at = new Date().toISOString();
  set({ history: [{ ...entry, at }, ...state.history].slice(0, 500) });
  return at;
}
export function deleteEntry(at) { set({ history: state.history.filter((h) => h.at !== at) }); }
export function clearAll() { set({ history: [], logs: {}, session: null }); }

/* ---------- settings ---------- */
export function updateSettings(patch) { set({ settings: { ...state.settings, ...patch } }); }
export function updateTrainer(patch) { set({ settings: { ...state.settings, trainer: { ...state.settings.trainer, ...patch } } }); }

/* ---------- favourites ---------- */
export function toggleFav(kind, id) {
  const list = state.favs[kind];
  set({ favs: { ...state.favs, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [id, ...list] } });
}

/* ---------- reps & notes per exercise ---------- */
export function addLog(exId, { reps, note }) {
  const r = Number.parseInt(reps, 10);
  const entry = { at: new Date().toISOString(), reps: Number.isFinite(r) && r > 0 ? Math.min(r, 9999) : null, note: (note || '').trim().slice(0, 280) };
  if (!entry.reps && !entry.note) return;
  set({ logs: { ...state.logs, [exId]: [entry, ...(state.logs[exId] || [])].slice(0, 100) } });
}
export function deleteLog(exId, at) {
  set({ logs: { ...state.logs, [exId]: (state.logs[exId] || []).filter((l) => l.at !== at) } });
}
export function bestReps(logs, exId) {
  return (logs[exId] || []).reduce((m, l) => Math.max(m, l.reps || 0), 0);
}

/* ---------- custom workouts ---------- */
export function saveCustom(w) {
  const clean = {
    id: w.id || `c-${Date.now().toString(36)}`,
    name: (w.name || 'My workout').trim().slice(0, 40) || 'My workout',
    category: 'Custom', level: 'Custom',
    desc: w.blocks.length + ' exercises you picked yourself.',
    rest: Math.min(Math.max(+w.rest || 0, 0), 120), rounds: Math.min(Math.max(+w.rounds || 1, 1), 10),
    blocks: w.blocks.map(([id, s]) => [id, Math.min(Math.max(+s || 30, 5), 300)]),
  };
  const exists = state.custom.some((x) => x.id === clean.id);
  set({ custom: exists ? state.custom.map((x) => (x.id === clean.id ? clean : x)) : [clean, ...state.custom] });
  return clean.id;
}
/* the user's own version of a ready-made workout (moves swapped, made easier/harder, longer/shorter) */
export function setTweak(workoutId, blocks) { set({ tweaks: { ...state.tweaks, [workoutId]: blocks } }); }
export function resetTweak(workoutId) { const t = { ...state.tweaks }; delete t[workoutId]; set({ tweaks: t }); }

export function deleteCustom(id) {
  set({ custom: state.custom.filter((x) => x.id !== id), favs: { ...state.favs, wo: state.favs.wo.filter((x) => x !== id) } });
}
export const allWorkouts = (custom) => [...custom, ...builtIn];
export const findWorkout = (id) => allWorkouts(state.custom).find((w) => w.id === id);
export const accentFor = (w) => categories[w.category]?.accent || categories.Custom.accent;

/* ---------- resume an unfinished workout ---------- */
export function saveSession(s) { set({ session: { ...s, savedAt: Date.now() } }); }
export function clearSession() { if (state.session) set({ session: null }); }
export function resumable(session) {
  return session && Date.now() - session.savedAt < 24 * 3600 * 1000 && findWorkout(session.workoutId) ? session : null;
}

/* ---------- stats ---------- */
const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };
const startOfWeek = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
};

export function stats(history, frozen = state.frozen) {
  const trained = new Set(history.map((h) => dayKey(h.at)));
  const days = new Set([...trained, ...frozen]);
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }

  const wk = startOfWeek();
  const thisWeek = history.filter((h) => new Date(h.at) >= wk);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(wk);
    day.setDate(wk.getDate() + i);
    const mins = thisWeek.filter((h) => dayKey(h.at) === dayKey(day)).reduce((s, h) => s + h.secs / 60, 0);
    return { label: 'MTWTFSS'[i], mins: Math.round(mins), today: dayKey(day) === dayKey(new Date()) };
  });
  // longest run ever
  const sorted = [...days].map((k) => { const [y, m, dd] = k.split('-').map(Number); return new Date(y, m, dd).getTime(); }).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const t of sorted) { run = prev !== null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; }
  // the last 7 days, oldest first: 'done' | 'frozen' | 'missed' | 'today'
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(); day.setDate(day.getDate() - (6 - i));
    const k = dayKey(day);
    const st = trained.has(k) ? 'done' : frozen.includes(k) ? 'frozen' : i === 6 ? 'today' : 'missed';
    return { label: 'SMTWTFS'[day.getDay()], state: st };
  });
  const doneToday = trained.has(dayKey(new Date()));
  return {
    streak, best, doneToday, last7,
    total: history.length,
    totalMins: Math.round(history.reduce((s, h) => s + h.secs, 0) / 60),
    weekCount: thisWeek.length,
    weekMins: Math.round(thisWeek.reduce((s, h) => s + h.secs, 0) / 60),
    week,
  };
}

/* ---------- rewards, chests & the locker ---------- */
const today = () => new Date().toISOString().slice(0, 10);

/* Called once when a workout is completed. Returns what was earned. */
export function grantRewards(minutes) {
  const st = stats(state.history);
  const base = REWARD.perWorkout + Math.min(Math.round(minutes) * REWARD.perMinute, REWARD.minuteCap);
  const out = { diamonds: base, chest: true, gift: null };
  const patch = { wallet: state.wallet + out.diamonds, chests: state.chests + 1 };
  // one free accessory per day, for the first workout of the day
  if (state.lastGift !== today()) {
    const unowned = accessories.filter((a) => !state.owned.includes(a.id));
    patch.lastGift = today();
    if (unowned.length) {
      out.gift = unowned[Math.floor(Math.random() * unowned.length)];
      patch.owned = [...state.owned, out.gift.id];
    } else {
      out.giftDiamonds = 50;
      patch.wallet += 50;
    }
  }
  set(patch);
  return out;
}
export const giftAvailableToday = () => state.lastGift !== today();

export function openChest() {
  if (state.chests < 1) return null;
  const r = rollChest(state.owned);
  if (r.type === 'item') set({ chests: state.chests - 1, owned: [...state.owned, r.item.id] });
  else set({ chests: state.chests - 1, wallet: state.wallet + r.amount });
  return r;
}

export function buyItem(id) {
  const item = itemById[id];
  if (!item || state.owned.includes(id) || state.wallet < item.price) return false;
  set({ wallet: state.wallet - item.price, owned: [...state.owned, id] });
  return true;
}

/* equip: a helmet style, or an accessory in its slot */
export function shuffleHair() {
  const t = state.settings.trainer;
  set({ settings: { ...state.settings, trainer: { ...t, hairSeed: Math.floor(Math.random() * 1e6) } } });
}

export function setHelmetColor(kind, color) {
  const t = state.settings.trainer;
  set({ settings: { ...state.settings, trainer: { ...t, helmetColors: { ...t.helmetColors, [kind]: color } } } });
}

export function setAccColor(id, color) {
  const t = state.settings.trainer;
  set({ settings: { ...state.settings, trainer: { ...t, accColors: { ...t.accColors, [id]: color } } } });
}

export function equip(id) {
  const item = itemById[id];
  if (!item || !state.owned.includes(id)) return;
  const t = state.settings.trainer;
  let next = t;
  if (item.helmet) next = { ...t, helmet: item.helmet };
  else if (item.hair) next = { ...t, hair: item.hair, helmet: 'classic', hairSeed: Math.floor(Math.random() * 1e6) };
  else if (item.color && !item.slot) next = { ...t, hairColor: item.color };
  else if (item.slot) next = { ...t, acc: { ...t.acc, [item.slot]: t.acc[item.slot] === id ? null : id } };
  set({ settings: { ...state.settings, trainer: next } });
}
