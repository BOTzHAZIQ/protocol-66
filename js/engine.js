/**
 * Protocol 66 — 66-Day Comeback Engine
 * Pure calculation module for challenge days, consistency score, streaks,
 * XP/Rank progression, 66-day heatmap, 7-day metrics, and anti-cheat locks.
 */

export const CHALLENGE_DAYS = 66;
export const BENCHMARK_PERCENT = 70;

export const CATEGORIES = ['Workout', 'Disiplin', 'Fokus', 'Kesihatan'];

export const CATEGORY_META = {
  Workout: {
    label: 'Workout',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    dotClass: 'bg-blue-400'
  },
  Disiplin: {
    label: 'Disiplin',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400'
  },
  Fokus: {
    label: 'Fokus',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400'
  },
  Kesihatan: {
    label: 'Kesihatan',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400'
  }
};

export const XP_RULES = {
  perHabit: 25,
  benchmarkBonus: 20,
  perfectBonus: 30
};

export const RANKS = [
  { code: 'E-Rank', title: 'Initiate', minXp: 0, color: '#94A3B8', badgeClass: 'border-slate-500/40 bg-slate-500/15 text-slate-200' },
  { code: 'D-Rank', title: 'Apprentice', minXp: 300, color: '#60A5FA', badgeClass: 'border-blue-400/40 bg-blue-500/15 text-blue-200' },
  { code: 'C-Rank', title: 'Disciplined', minXp: 900, color: '#38BDF8', badgeClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200' },
  { code: 'B-Rank', title: 'Vanguard', minXp: 2000, color: '#22D3EE', badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200' },
  { code: 'A-Rank', title: 'Elite', minXp: 3800, color: '#818CF8', badgeClass: 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200' },
  { code: 'S-Rank', title: 'Sovereign', minXp: 6000, color: '#38BDF8', badgeClass: 'border-sky-300/70 bg-gradient-to-r from-sky-500/25 to-blue-600/25 text-sky-100 glow-cyan' }
];

const MALAY_DAYS_FULL = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MALAY_DAYS_SHORT = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const MALAY_MONTHS_SHORT = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

/**
 * Format a Date object into local YYYY-MM-DD key.
 */
export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse a YYYY-MM-DD key into a local midnight Date.
 */
export function parseDateKey(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Validate YYYY-MM-DD format strictly.
 */
export function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Add an integer number of days to a YYYY-MM-DD date key.
 */
export function addDays(dateKey, offsetDays) {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + offsetDays);
  return toDateKey(dt);
}

/**
 * Exact whole-day difference between two YYYY-MM-DD keys (DST-safe via UTC midnight).
 */
export function diffDays(fromDateKey, toDateKeyValue) {
  const [y1, m1, d1] = fromDateKey.split('-').map(Number);
  const [y2, m2, d2] = toDateKeyValue.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((utc2 - utc1) / 86400000);
}

/**
 * Format date key for UI display, e.g. "Isnin, 14 Dis 2026".
 */
export function formatDisplayDate(dateKey) {
  const dt = parseDateKey(dateKey);
  const dayName = MALAY_DAYS_FULL[dt.getDay()];
  const monthName = MALAY_MONTHS_SHORT[dt.getMonth()];
  return `${dayName}, ${dt.getDate()} ${monthName} ${dt.getFullYear()}`;
}

/**
 * Short weekday label, e.g. "Isn".
 */
export function formatShortWeekday(dateKey) {
  const dt = parseDateKey(dateKey);
  return MALAY_DAYS_SHORT[dt.getDay()];
}

/**
 * Short day & month label, e.g. "14 Dis".
 */
export function formatShortDayMonth(dateKey) {
  const dt = parseDateKey(dateKey);
  return `${dt.getDate()} ${MALAY_MONTHS_SHORT[dt.getMonth()]}`;
}

/**
 * Get the YYYY-MM-DD date corresponding to Day N (1..66).
 */
export function getDateForDay(startDate, dayNumber) {
  return addDays(startDate, dayNumber - 1);
}

/**
 * Calculate current challenge progress info.
 */
export function getChallengeInfo(startDate, todayKey = toDateKey()) {
  const rawDay = diffDays(startDate, todayKey) + 1;
  const clampedDay = Math.max(1, Math.min(CHALLENGE_DAYS, rawDay));
  const elapsedDays = rawDay < 1 ? 0 : Math.min(CHALLENGE_DAYS, rawDay);
  const daysRemaining = Math.max(0, CHALLENGE_DAYS - clampedDay);
  const endDate = getDateForDay(startDate, CHALLENGE_DAYS);

  return {
    dayNumber: clampedDay,
    rawDay,
    elapsedDays,
    daysRemaining,
    isCompletedChallenge: rawDay > CHALLENGE_DAYS,
    endDate
  };
}

/**
 * Strict Anti-Cheat Lock evaluation.
 * - Future days are always locked.
 * - Past days (before local midnight) are locked when strictMode is enabled.
 */
export function isDateLocked(state, dateKey, todayKey = toDateKey()) {
  if (dateKey > todayKey) {
    return { locked: true, reason: 'future' };
  }
  if (dateKey < todayKey && Boolean(state.settings?.strictMode)) {
    return { locked: true, reason: 'strict_past' };
  }
  return { locked: false, reason: null };
}

/**
 * Compute completion summary for a single date.
 */
export function getDaySummary(state, dateKey) {
  const habits = Array.isArray(state.habits) ? state.habits : [];
  const rawCompleted = Array.isArray(state.logs?.[dateKey]) ? state.logs[dateKey] : [];
  const completedSet = new Set(rawCompleted);

  const activeCompletedIds = habits
    .filter((habit) => completedSet.has(habit.id))
    .map((habit) => habit.id);

  const totalCount = habits.length;
  const completedCount = activeCompletedIds.length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    dateKey,
    completedIds: activeCompletedIds,
    completedSet: new Set(activeCompletedIds),
    completedCount,
    totalCount,
    percentage,
    isQualified: totalCount > 0 && percentage >= BENCHMARK_PERCENT,
    isPerfect: totalCount > 0 && percentage === 100
  };
}

/**
 * Live Consistency Score across elapsed days in the 66-day cycle (with 70% benchmark).
 */
export function getLiveConsistencyScore(state, todayKey = toDateKey()) {
  const info = getChallengeInfo(state.startDate, todayKey);
  const daysToCount = Math.max(1, info.elapsedDays);

  let sumPercentages = 0;
  for (let day = 1; day <= daysToCount; day += 1) {
    const dateKey = getDateForDay(state.startDate, day);
    const summary = getDaySummary(state, dateKey);
    sumPercentages += summary.percentage;
  }

  const score = Math.round(sumPercentages / daysToCount);
  const isOnTrack = score >= BENCHMARK_PERCENT;

  return {
    score,
    benchmark: BENCHMARK_PERCENT,
    isOnTrack,
    status: isOnTrack ? 'On Track' : 'At Risk',
    elapsedDays: daysToCount
  };
}

/**
 * Streak & Perfect Day statistics across the 66-day window.
 * A day qualifies for streak when daily completion >= 70% (the Protocol benchmark).
 */
export function getStreakAndPerfectStats(state, todayKey = toDateKey()) {
  const info = getChallengeInfo(state.startDate, todayKey);
  const daysToCheck = Math.max(1, info.elapsedDays);

  let bestStreak = 0;
  let runningStreak = 0;
  let perfectDays = 0;
  let qualifiedDays = 0;
  const dailyQualified = [];

  for (let day = 1; day <= daysToCheck; day += 1) {
    const dateKey = getDateForDay(state.startDate, day);
    const summary = getDaySummary(state, dateKey);

    dailyQualified.push(summary.isQualified);

    if (summary.isPerfect) {
      perfectDays += 1;
    }

    if (summary.isQualified) {
      qualifiedDays += 1;
      runningStreak += 1;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
    } else {
      runningStreak = 0;
    }
  }

  // Current streak: count backwards from today; if today isn't qualified yet,
  // allow yesterday's active streak to remain alive until midnight.
  let currentStreak = 0;
  let pointer = dailyQualified.length - 1;

  if (pointer >= 0 && !dailyQualified[pointer]) {
    pointer -= 1;
  }

  while (pointer >= 0 && dailyQualified[pointer]) {
    currentStreak += 1;
    pointer -= 1;
  }

  return {
    currentStreak,
    bestStreak,
    perfectDays,
    qualifiedDays
  };
}

/**
 * Deterministic XP and Dynamic Rank (E-Rank -> S-Rank) computation.
 */
export function getXpAndRank(state, todayKey = toDateKey()) {
  const info = getChallengeInfo(state.startDate, todayKey);
  const daysToScore = Math.max(1, info.elapsedDays);

  let totalXp = 0;
  for (let day = 1; day <= daysToScore; day += 1) {
    const dateKey = getDateForDay(state.startDate, day);
    const summary = getDaySummary(state, dateKey);
    totalXp += summary.completedCount * XP_RULES.perHabit;
    if (summary.isQualified) totalXp += XP_RULES.benchmarkBonus;
    if (summary.isPerfect) totalXp += XP_RULES.perfectBonus;
  }

  let rankIndex = 0;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (totalXp >= RANKS[i].minXp) {
      rankIndex = i;
    }
  }

  const rank = RANKS[rankIndex];
  const nextRank = RANKS[rankIndex + 1] || null;

  let progressPercent = 100;
  let xpIntoRank = totalXp - rank.minXp;
  let xpSpan = 0;
  let xpRemaining = 0;

  if (nextRank) {
    xpSpan = nextRank.minXp - rank.minXp;
    xpRemaining = Math.max(0, nextRank.minXp - totalXp);
    progressPercent = Math.min(100, Math.max(0, Math.round((xpIntoRank / xpSpan) * 100)));
  }

  return {
    totalXp,
    rank,
    nextRank,
    progressPercent,
    xpIntoRank,
    xpSpan,
    xpRemaining,
    isMaxRank: !nextRank
  };
}

/**
 * Map daily percentage into 4 heatmap color intensity levels (0..3).
 * Level 0: 0%
 * Level 1: 1-49% (<50%)
 * Level 2: 50-79%
 * Level 3: 80-100%
 */
export function getHeatmapLevel(percentage) {
  if (percentage <= 0) return 0;
  if (percentage < 50) return 1;
  if (percentage < 80) return 2;
  return 3;
}

/**
 * Generate full 66-day heatmap grid model (Day 1 to Day 66).
 */
export function getHeatmapData(state, todayKey = toDateKey()) {
  const cells = [];

  for (let dayNumber = 1; dayNumber <= CHALLENGE_DAYS; dayNumber += 1) {
    const dateKey = getDateForDay(state.startDate, dayNumber);
    const summary = getDaySummary(state, dateKey);
    const isToday = dateKey === todayKey;
    const isFuture = dateKey > todayKey;
    const isPast = dateKey < todayKey;
    const lockInfo = isDateLocked(state, dateKey, todayKey);
    const level = isFuture ? 0 : getHeatmapLevel(summary.percentage);

    cells.push({
      dayNumber,
      dateKey,
      percentage: isFuture ? 0 : summary.percentage,
      completedCount: isFuture ? 0 : summary.completedCount,
      totalCount: summary.totalCount,
      isPerfect: !isFuture && summary.isPerfect,
      isQualified: !isFuture && summary.isQualified,
      level,
      isToday,
      isFuture,
      isPast,
      lockInfo
    });
  }

  return cells;
}

/**
 * Generate last 7 calendar days performance series for SVG chart.
 */
export function getLast7DaysData(state, todayKey = toDateKey()) {
  const series = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = addDays(todayKey, offset);
    const summary = getDaySummary(state, dateKey);
    const dayIndex = diffDays(state.startDate, dateKey) + 1;
    const inChallenge = dayIndex >= 1 && dayIndex <= CHALLENGE_DAYS;

    series.push({
      dateKey,
      weekday: formatShortWeekday(dateKey),
      shortDate: formatShortDayMonth(dateKey),
      dayNumber: inChallenge ? dayIndex : null,
      inChallenge,
      percentage: inChallenge ? summary.percentage : 0,
      completedCount: inChallenge ? summary.completedCount : 0,
      totalCount: summary.totalCount,
      isToday: dateKey === todayKey
    });
  }

  return series;
}
