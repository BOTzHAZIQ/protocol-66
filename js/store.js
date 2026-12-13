/**
 * Protocol 66 — State & LocalStorage Persistence Store
 * Handles habits CRUD, daily completion logs, strict anti-cheat enforcement,
 * JSON backup Export/Import, and safe challenge resets.
 */

import {
  CATEGORIES,
  isDateLocked,
  isValidDateKey,
  toDateKey
} from './engine.js';

export const STORAGE_KEY = 'protocol66_state_v1';

/**
 * 4 realistic starter habits so the dashboard looks immediately alive on first open.
 */
export function createDefaultHabits() {
  const now = Date.now();
  return [
    {
      id: 'habit-workout-1',
      title: 'Larian / Latihan Kekuatan',
      category: 'Workout',
      target: '5km Run atau 45m Latihan',
      createdAt: now
    },
    {
      id: 'habit-fokus-1',
      title: 'Sesi Deep Work',
      category: 'Fokus',
      target: '60m Coding / Belajar Fokus',
      createdAt: now + 1
    },
    {
      id: 'habit-disiplin-1',
      title: 'Bangun Awal & Tanpa Skrol Pagi',
      category: 'Disiplin',
      target: 'Sebelum 6:00 AM • 0m Media Sosial',
      createdAt: now + 2
    },
    {
      id: 'habit-kesihatan-1',
      title: 'Hidrasi & Pemulihan Tidur',
      category: 'Kesihatan',
      target: '3L Air Kosong & 7.5 Jam Tidur',
      createdAt: now + 3
    }
  ];
}

export function createDefaultState(todayKey = toDateKey()) {
  return {
    version: 1,
    startDate: todayKey,
    habits: createDefaultHabits(),
    logs: {},
    settings: {
      strictMode: true
    }
  };
}

function generateHabitId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `habit-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeHabit(rawHabit, fallbackIndex = 0) {
  if (!rawHabit || typeof rawHabit !== 'object') return null;

  const title = String(rawHabit.title || '').trim();
  if (!title) return null;

  const category = CATEGORIES.includes(rawHabit.category) ? rawHabit.category : 'Disiplin';
  const target = String(rawHabit.target || '').trim().slice(0, 80);
  const id = typeof rawHabit.id === 'string' && rawHabit.id.trim()
    ? rawHabit.id.trim()
    : `habit-imported-${fallbackIndex}-${Date.now().toString(36)}`;

  return {
    id,
    title: title.slice(0, 70),
    category,
    target,
    createdAt: Number.isFinite(Number(rawHabit.createdAt)) ? Number(rawHabit.createdAt) : Date.now()
  };
}

function sanitizeState(candidate) {
  const todayKey = toDateKey();
  if (!candidate || typeof candidate !== 'object') {
    return createDefaultState(todayKey);
  }

  const startDate = isValidDateKey(candidate.startDate) ? candidate.startDate : todayKey;

  const habits = Array.isArray(candidate.habits)
    ? candidate.habits.map((h, idx) => sanitizeHabit(h, idx)).filter(Boolean)
    : createDefaultHabits();

  const validHabitIds = new Set(habits.map((h) => h.id));
  const logs = {};

  if (candidate.logs && typeof candidate.logs === 'object' && !Array.isArray(candidate.logs)) {
    for (const [dateKey, ids] of Object.entries(candidate.logs)) {
      if (!isValidDateKey(dateKey) || !Array.isArray(ids)) continue;
      const cleanedIds = [...new Set(ids.filter((id) => typeof id === 'string' && validHabitIds.has(id)))];
      if (cleanedIds.length > 0) {
        logs[dateKey] = cleanedIds;
      }
    }
  }

  const strictMode = typeof candidate.settings?.strictMode === 'boolean'
    ? candidate.settings.strictMode
    : true;

  return {
    version: 1,
    startDate,
    habits,
    logs,
    settings: {
      strictMode
    }
  };
}

class ProtocolStore {
  constructor() {
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultState();
        this.persist(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return sanitizeState(parsed);
    } catch {
      const fallback = createDefaultState();
      this.persist(fallback);
      return fallback;
    }
  }

  persist(nextState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (err) {
      console.error('Protocol 66: Failed to persist state to LocalStorage', err);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  commit(nextState) {
    this.state = nextState;
    this.persist(nextState);
    this.notify();
  }

  addHabit({ title, category, target }) {
    const cleanTitle = String(title || '').trim().slice(0, 70);
    if (!cleanTitle) {
      return { ok: false, error: 'Nama habit diperlukan.' };
    }

    const validCategory = CATEGORIES.includes(category) ? category : 'Disiplin';
    const cleanTarget = String(target || '').trim().slice(0, 80);

    const newHabit = {
      id: generateHabitId(),
      title: cleanTitle,
      category: validCategory,
      target: cleanTarget,
      createdAt: Date.now()
    };

    this.commit({
      ...this.state,
      habits: [...this.state.habits, newHabit]
    });

    return { ok: true, habit: newHabit };
  }

  updateHabit(id, { title, category, target }) {
    const cleanTitle = String(title || '').trim().slice(0, 70);
    if (!cleanTitle) {
      return { ok: false, error: 'Nama habit diperlukan.' };
    }

    const validCategory = CATEGORIES.includes(category) ? category : 'Disiplin';
    const cleanTarget = String(target || '').trim().slice(0, 80);

    const exists = this.state.habits.some((h) => h.id === id);
    if (!exists) {
      return { ok: false, error: 'Habit tidak dijumpai.' };
    }

    const nextHabits = this.state.habits.map((habit) =>
      habit.id === id
        ? { ...habit, title: cleanTitle, category: validCategory, target: cleanTarget }
        : habit
    );

    this.commit({
      ...this.state,
      habits: nextHabits
    });

    return { ok: true };
  }

  deleteHabit(id) {
    const nextHabits = this.state.habits.filter((habit) => habit.id !== id);
    const nextLogs = {};

    for (const [dateKey, ids] of Object.entries(this.state.logs)) {
      const filtered = ids.filter((habitId) => habitId !== id);
      if (filtered.length > 0) {
        nextLogs[dateKey] = filtered;
      }
    }

    this.commit({
      ...this.state,
      habits: nextHabits,
      logs: nextLogs
    });

    return { ok: true };
  }

  toggleHabitCompletion(habitId, dateKey = toDateKey()) {
    const todayKey = toDateKey();
    const lock = isDateLocked(this.state, dateKey, todayKey);

    if (lock.locked) {
      return { ok: false, locked: true, reason: lock.reason };
    }

    const habitExists = this.state.habits.some((h) => h.id === habitId);
    if (!habitExists) {
      return { ok: false, reason: 'not_found' };
    }

    const currentIds = Array.isArray(this.state.logs[dateKey]) ? this.state.logs[dateKey] : [];
    const isAlreadyDone = currentIds.includes(habitId);

    const nextIds = isAlreadyDone
      ? currentIds.filter((id) => id !== habitId)
      : [...currentIds, habitId];

    const nextLogs = { ...this.state.logs };
    if (nextIds.length > 0) {
      nextLogs[dateKey] = nextIds;
    } else {
      delete nextLogs[dateKey];
    }

    this.commit({
      ...this.state,
      logs: nextLogs
    });

    return { ok: true, completed: !isAlreadyDone };
  }

  setStrictMode(enabled) {
    this.commit({
      ...this.state,
      settings: {
        ...this.state.settings,
        strictMode: Boolean(enabled)
      }
    });
  }

  resetChallenge({ restoreDefaultHabits = false } = {}) {
    const todayKey = toDateKey();
    const nextHabits = restoreDefaultHabits ? createDefaultHabits() : this.state.habits;

    this.commit({
      version: 1,
      startDate: todayKey,
      habits: nextHabits,
      logs: {},
      settings: {
        ...this.state.settings
      }
    });
  }

  exportToJson() {
    const payload = {
      app: 'Protocol 66',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: this.state
    };
    return JSON.stringify(payload, null, 2);
  }

  importFromJson(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      const rawData = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;

      if (!rawData || typeof rawData !== 'object') {
        return { ok: false, error: 'Format fail JSON tidak sah.' };
      }

      if (!isValidDateKey(rawData.startDate) || !Array.isArray(rawData.habits)) {
        return { ok: false, error: 'Fail backup tidak mengandungi struktur Protocol 66 yang sah.' };
      }

      const cleanState = sanitizeState(rawData);
      this.commit(cleanState);

      return {
        ok: true,
        habitsCount: cleanState.habits.length,
        loggedDaysCount: Object.keys(cleanState.logs).length
      };
    } catch {
      return { ok: false, error: 'Gagal membaca fail JSON. Pastikan fail tidak rosak.' };
    }
  }
}

export const store = new ProtocolStore();
