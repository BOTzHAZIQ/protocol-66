/**
 * Protocol 66 — UI Renderer Module
 * Pure DOM/SVG rendering helpers for Today dashboard, Circular Progress Ring,
 * 66-Day Interactive Heatmap, Pure SVG 7-Day Performance Chart, Settings, and Modals.
 */

import {
  BENCHMARK_PERCENT,
  CATEGORIES,
  CATEGORY_META,
  CHALLENGE_DAYS,
  XP_RULES,
  formatDisplayDate,
  formatShortDayMonth,
  getChallengeInfo,
  getDateForDay,
  getDaySummary,
  getHeatmapData,
  getLast7DaysData,
  getLiveConsistencyScore,
  getStreakAndPerfectStats,
  getXpAndRank,
  isDateLocked,
  toDateKey
} from './engine.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Render Circular Progress Ring (pure inline SVG).
 */
export function renderCircularProgressRing(percentage, completedCount, totalCount) {
  const size = 152;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return `
    <div class="relative inline-flex items-center justify-center shrink-0" style="width:${size}px;height:${size}px;">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="overflow-visible" aria-label="Kemajuan harian ${clamped}%">
        <defs>
          <linearGradient id="ringElectricGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#38BDF8" />
            <stop offset="55%" stop-color="#3B82F6" />
            <stop offset="100%" stop-color="#2563EB" />
          </linearGradient>
          <filter id="ringGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="none"
          stroke="#1E293B"
          stroke-width="${strokeWidth}"
        />
        <circle
          class="progress-ring-circle"
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="none"
          stroke="url(#ringElectricGrad)"
          stroke-width="${strokeWidth}"
          stroke-linecap="round"
          stroke-dasharray="${circumference.toFixed(2)}"
          stroke-dashoffset="${offset.toFixed(2)}"
          ${clamped > 0 ? 'filter="url(#ringGlow)"' : ''}
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span class="text-3xl font-extrabold tracking-tight ${clamped >= BENCHMARK_PERCENT ? 'text-sky-300 text-glow-cyan' : 'text-slate-50'}">
          ${clamped}%
        </span>
        <span class="text-xs font-medium text-slate-400 mt-0.5">
          ${completedCount}/${totalCount} siap
        </span>
      </div>
    </div>
  `;
}

/**
 * Render Pure SVG 7-Day Performance Chart with 70% benchmark line.
 */
export function renderWeeklyChartSvg(series) {
  const svgWidth = 600;
  const svgHeight = 230;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 46;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const benchmarkY = padTop + plotH * (1 - BENCHMARK_PERCENT / 100);
  const slotW = plotW / series.length;
  const barW = Math.min(44, slotW * 0.56);

  const gridLines = [0, 50, 100].map((val) => {
    const y = padTop + plotH * (1 - val / 100);
    return `
      <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${svgWidth - padRight}" y2="${y.toFixed(1)}"
        stroke="#1E293B" stroke-width="1" />
      <text x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="#64748B" font-size="11" font-weight="500">${val}%</text>
    `;
  }).join('');

  const bars = series.map((item, idx) => {
    const centerX = padLeft + slotW * idx + slotW / 2;
    const barX = centerX - barW / 2;
    const pct = Math.max(0, Math.min(100, item.percentage));
    const barH = pct > 0 ? Math.max(6, (pct / 100) * plotH) : 4;
    const barY = padTop + plotH - barH;
    const isHit = pct >= BENCHMARK_PERCENT;
    const fillUrl = !item.inChallenge
      ? '#1E293B'
      : pct === 0
        ? '#1E293B'
        : isHit
          ? 'url(#barCyanBlue)'
          : 'url(#barMutedBlue)';

    return `
      <g>
        <title>${escapeHtml(item.weekday)}, ${escapeHtml(item.shortDate)}: ${pct}% (${item.completedCount}/${item.totalCount})</title>
        <!-- Background column rail -->
        <rect
          x="${barX.toFixed(1)}"
          y="${padTop}"
          width="${barW.toFixed(1)}"
          height="${plotH}"
          rx="8"
          fill="#0B1220"
          opacity="0.7"
        />
        <!-- Value bar -->
        <rect
          class="chart-bar-rect"
          x="${barX.toFixed(1)}"
          y="${barY.toFixed(1)}"
          width="${barW.toFixed(1)}"
          height="${barH.toFixed(1)}"
          rx="8"
          fill="${fillUrl}"
          ${isHit ? 'filter="url(#barGlow)"' : ''}
        />
        <!-- Value label -->
        <text
          x="${centerX.toFixed(1)}"
          y="${Math.max(14, barY - 7).toFixed(1)}"
          text-anchor="middle"
          fill="${isHit ? '#38BDF8' : pct > 0 ? '#CBD5E1' : '#475569'}"
          font-size="11"
          font-weight="700"
        >${item.inChallenge ? `${pct}%` : '—'}</text>
        <!-- Weekday -->
        <text
          x="${centerX.toFixed(1)}"
          y="${svgHeight - 24}"
          text-anchor="middle"
          fill="${item.isToday ? '#38BDF8' : '#CBD5E1'}"
          font-size="11.5"
          font-weight="${item.isToday ? '700' : '600'}"
        >${escapeHtml(item.weekday)}</text>
        <!-- Short date -->
        <text
          x="${centerX.toFixed(1)}"
          y="${svgHeight - 8}"
          text-anchor="middle"
          fill="${item.isToday ? '#7DD3FC' : '#64748B'}"
          font-size="10"
          font-weight="500"
        >${escapeHtml(item.isToday ? 'Hari Ini' : item.shortDate)}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${svgWidth} ${svgHeight}" class="w-full h-auto block select-none" role="img" aria-label="Carta prestasi 7 hari terakhir">
      <defs>
        <linearGradient id="barCyanBlue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38BDF8" />
          <stop offset="100%" stop-color="#2563EB" />
        </linearGradient>
        <linearGradient id="barMutedBlue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#1D4ED8" stop-opacity="0.55" />
        </linearGradient>
        <filter id="barGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      ${gridLines}
      ${bars}

      <!-- 70% Benchmark dashed line -->
      <line
        x1="${padLeft}"
        y1="${benchmarkY.toFixed(1)}"
        x2="${svgWidth - padRight}"
        y2="${benchmarkY.toFixed(1)}"
        stroke="#38BDF8"
        stroke-width="1.5"
        stroke-dasharray="5 4"
        opacity="0.85"
      />
      <rect
        x="${svgWidth - padRight - 40}"
        y="${(benchmarkY - 10).toFixed(1)}"
        width="38"
        height="18"
        rx="5"
        fill="#090D16"
        stroke="#38BDF8"
        stroke-width="1"
      />
      <text
        x="${svgWidth - padRight - 21}"
        y="${(benchmarkY + 3).toFixed(1)}"
        text-anchor="middle"
        fill="#38BDF8"
        font-size="10"
        font-weight="700"
      >70%</text>
    </svg>
  `;
}

/**
 * Render Tab 1: Today Dashboard
 */
export function renderTodayView(state, { activeCategory = 'Semua', lastToggledHabitId = null } = {}) {
  const todayKey = toDateKey();
  const challenge = getChallengeInfo(state.startDate, todayKey);
  const todaySummary = getDaySummary(state, todayKey);
  const consistency = getLiveConsistencyScore(state, todayKey);
  const streaks = getStreakAndPerfectStats(state, todayKey);
  const xpInfo = getXpAndRank(state, todayKey);

  const filteredHabits = activeCategory === 'Semua'
    ? state.habits
    : state.habits.filter((h) => h.category === activeCategory);

  const categoryCounts = { Semua: state.habits.length };
  for (const cat of CATEGORIES) {
    categoryCounts[cat] = state.habits.filter((h) => h.category === cat).length;
  }

  const filterPillsHtml = ['Semua', ...CATEGORIES].map((cat) => {
    const isActive = activeCategory === cat;
    return `
      <button
        type="button"
        data-filter-category="${escapeHtml(cat)}"
        class="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
          isActive
            ? 'bg-blue-600/25 text-sky-300 border-blue-500/70 shadow-[0_0_14px_-4px_rgba(59,130,246,0.75)]'
            : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
        }"
      >
        ${escapeHtml(cat)}
        <span class="ml-1 opacity-75">${categoryCounts[cat] ?? 0}</span>
      </button>
    `;
  }).join('');

  const habitsListHtml = filteredHabits.length > 0
    ? filteredHabits.map((habit) => {
        const isDone = todaySummary.completedSet.has(habit.id);
        const meta = CATEGORY_META[habit.category] || CATEGORY_META.Disiplin;
        const animatePop = lastToggledHabitId === habit.id && isDone ? 'habit-check-pop' : '';

        return `
          <div
            class="habit-item glass-card rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-3.5 ${isDone ? 'is-completed' : ''}"
            data-habit-row="${escapeHtml(habit.id)}"
          >
            <button
              type="button"
              data-toggle-habit="${escapeHtml(habit.id)}"
              data-date-key="${escapeHtml(todayKey)}"
              aria-label="${isDone ? 'Nyah tanda' : 'Tanda selesai'} ${escapeHtml(habit.title)}"
              aria-pressed="${isDone ? 'true' : 'false'}"
              class="habit-check-btn ${animatePop} w-10 h-10 rounded-xl border-2 shrink-0 flex items-center justify-center ${
                isDone
                  ? 'border-sky-400 text-slate-950'
                  : 'border-slate-700 bg-slate-900/80 text-transparent hover:border-blue-500/70'
              }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </button>

            <div class="min-w-0 flex-1 cursor-pointer" data-toggle-habit="${escapeHtml(habit.id)}" data-date-key="${escapeHtml(todayKey)}">
              <div class="flex flex-wrap items-center gap-1.5 mb-1">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.badgeClass}">
                  <span class="w-1.5 h-1.5 rounded-full ${meta.dotClass}"></span>
                  ${escapeHtml(meta.label)}
                </span>
                <span class="text-[11px] font-semibold ${isDone ? 'text-sky-400' : 'text-slate-500'}">
                  +${XP_RULES.perHabit} XP
                </span>
              </div>
              <h3 class="text-sm sm:text-[15px] font-semibold leading-snug break-words ${
                isDone ? 'line-through text-slate-400' : 'text-slate-50'
              }">
                ${escapeHtml(habit.title)}
              </h3>
              ${habit.target ? `
                <p class="text-xs text-slate-400 mt-0.5 break-words">
                  ${escapeHtml(habit.target)}
                </p>
              ` : ''}
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-edit-habit="${escapeHtml(habit.id)}"
                title="Sunting habit"
                aria-label="Sunting ${escapeHtml(habit.title)}"
                class="p-2 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-slate-800/80 transition-colors"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </button>
              <button
                type="button"
                data-delete-habit="${escapeHtml(habit.id)}"
                title="Padam habit"
                aria-label="Padam ${escapeHtml(habit.title)}"
                class="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
            </div>
          </div>
        `;
      }).join('')
    : `
      <div class="glass-card rounded-2xl p-8 text-center">
        <div class="w-12 h-12 mx-auto mb-3 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400">
          <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
        </div>
        <p class="text-sm font-semibold text-slate-200">
          ${activeCategory === 'Semua' ? 'Tiada habit ditambah lagi.' : `Tiada habit dalam kategori ${escapeHtml(activeCategory)}.`}
        </p>
        <p class="text-xs text-slate-400 mt-1">
          Tambah habit atau workout harian untuk mula mengumpul XP dan membina disiplin 66 hari.
        </p>
        <button
          type="button"
          data-open-add-habit
          class="btn-electric mt-4 px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <span>+ Tambah Habit</span>
        </button>
      </div>
    `;

  const statusBadgeClass = consistency.isOnTrack
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
    : 'bg-amber-500/15 text-amber-300 border-amber-500/35';

  const statusDotClass = consistency.isOnTrack ? 'bg-emerald-400' : 'bg-amber-400';

  const dailyBannerText = todaySummary.isPerfect
    ? 'Hari Sempurna 100% Dicapai! (+50 Bonus XP)'
    : todaySummary.isQualified
      ? 'Benchmark 70% Harian Lepas! Teruskan ke 100%.'
      : `Capai ≥${BENCHMARK_PERCENT}% hari ini untuk kekalkan streak.`;

  return `
    <section class="tab-panel space-y-5">
      <!-- Hero Comeback Card -->
      <div class="glass-card rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div>
            <div class="inline-flex items-center gap-2">
              <span class="px-2.5 py-1 rounded-lg text-xs font-bold tracking-wide bg-blue-500/20 text-sky-300 border border-blue-500/40">
                Day ${challenge.dayNumber} / ${CHALLENGE_DAYS}
              </span>
              ${state.settings.strictMode ? `
                <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-900/90 text-slate-300 border border-slate-700/80" title="Mod Akauntabiliti Ketat aktif">
                  <svg class="w-3 h-3 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  Strict Lock
                </span>
              ` : ''}
            </div>
            <p class="text-xs sm:text-sm text-slate-400 mt-1.5 font-medium">
              ${escapeHtml(formatDisplayDate(todayKey))}
            </p>
          </div>
          <div class="text-right">
            <span class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">Baki Cabaran</span>
            <span class="text-sm font-bold text-slate-200">${challenge.daysRemaining} hari lagi</span>
          </div>
        </div>

        <div class="mt-5 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
          <!-- Circular Progress Ring -->
          <div class="flex flex-col items-center">
            ${renderCircularProgressRing(todaySummary.percentage, todaySummary.completedCount, todaySummary.totalCount)}
            <p class="text-[11px] font-medium text-center mt-2.5 max-w-[180px] ${
              todaySummary.isPerfect ? 'text-sky-300' : 'text-slate-400'
            }">
              ${escapeHtml(dailyBannerText)}
            </p>
          </div>

          <!-- Live Consistency & Streak/Rank Metrics -->
          <div class="w-full flex-1 space-y-3.5 min-w-0">
            <!-- Live Consistency Score -->
            <div class="rounded-2xl bg-slate-950/65 border border-slate-800/90 p-3.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-slate-400">Live Consistency Score</span>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadgeClass}">
                  <span class="w-1.5 h-1.5 rounded-full ${statusDotClass}"></span>
                  ${escapeHtml(consistency.status)}
                </span>
              </div>

              <div class="flex items-baseline justify-between gap-2 mt-1.5">
                <span class="text-2xl font-extrabold tracking-tight text-slate-50">${consistency.score}%</span>
                <span class="text-[11px] text-slate-400 font-medium">
                  Sasaran <strong class="text-sky-300">${BENCHMARK_PERCENT}% Benchmark</strong>
                </span>
              </div>

              <!-- Consistency bar with 70% marker -->
              <div class="relative mt-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-visible">
                <div
                  class="h-full rounded-full transition-all duration-500 ${
                    consistency.isOnTrack
                      ? 'bg-gradient-to-r from-blue-600 to-sky-400'
                      : 'bg-gradient-to-r from-amber-600 to-amber-400'
                  }"
                  style="width:${Math.min(100, consistency.score)}%"
                ></div>
                <div
                  class="absolute -top-1 bottom-[-4px] w-0.5 bg-sky-300 shadow-[0_0_8px_#38BDF8]"
                  style="left:${BENCHMARK_PERCENT}%"
                  title="70% Benchmark"
                ></div>
              </div>
            </div>

            <!-- Current Streak & Dynamic Rank -->
            <div class="rounded-2xl bg-slate-950/65 border border-slate-800/90 p-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
                    </svg>
                  </div>
                  <div>
                    <span class="text-[11px] text-slate-400 block leading-none">Current Streak</span>
                    <span class="text-base font-extrabold text-sky-300 text-glow-cyan leading-tight">
                      ${streaks.currentStreak} Hari
                    </span>
                  </div>
                </div>

                <div class="text-right">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-extrabold border ${xpInfo.rank.badgeClass}">
                    <span>${escapeHtml(xpInfo.rank.code)}</span>
                    <span class="opacity-75 font-semibold">• ${escapeHtml(xpInfo.rank.title)}</span>
                  </span>
                </div>
              </div>

              <!-- XP Progress Bar -->
              <div class="mt-3">
                <div class="flex items-center justify-between text-[11px] font-medium mb-1">
                  <span class="text-sky-300 font-bold">${xpInfo.totalXp.toLocaleString('en-US')} XP</span>
                  <span class="text-slate-400">
                    ${xpInfo.isMaxRank
                      ? 'Tahap Tertinggi Dicapai!'
                      : `${xpInfo.xpRemaining.toLocaleString('en-US')} XP lagi ke ${escapeHtml(xpInfo.nextRank.code)}`}
                  </span>
                </div>
                <div class="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-500 to-sky-400 transition-all duration-500"
                    style="width:${xpInfo.progressPercent}%"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Daily Habits Header & Controls -->
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-bold text-slate-50 tracking-tight">Habit &amp; Workout Hari Ini</h2>
            <p class="text-xs text-slate-400">Klik untuk tanda selesai • Bonus +${XP_RULES.benchmarkBonus} XP pada ≥70%</p>
          </div>
          <button
            type="button"
            data-open-add-habit
            class="btn-electric shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Tambah Habit</span>
          </button>
        </div>

        <!-- Category Filter Strip -->
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Tapis kategori habit">
          ${filterPillsHtml}
        </div>

        <!-- Habit Checklist -->
        <div class="space-y-2.5">
          ${habitsListHtml}
        </div>
      </div>
    </section>
  `;
}

/**
 * Render Tab 2: Progress, 66-Day Heatmap & Pure SVG 7-Day Chart
 */
export function renderProgressView(state) {
  const todayKey = toDateKey();
  const streaks = getStreakAndPerfectStats(state, todayKey);
  const xpInfo = getXpAndRank(state, todayKey);
  const heatmap = getHeatmapData(state, todayKey);
  const last7 = getLast7DaysData(state, todayKey);
  const endDate = getDateForDay(state.startDate, CHALLENGE_DAYS);

  const heatmapCellsHtml = heatmap.map((cell) => {
    const stateClasses = [
      'heatmap-cell',
      `heatmap-lvl-${cell.level}`,
      cell.isFuture ? 'is-future' : '',
      cell.isToday ? 'is-today' : ''
    ].filter(Boolean).join(' ');

    const label = `Day ${cell.dayNumber} (${formatShortDayMonth(cell.dateKey)}): ${
      cell.isFuture ? 'Belum tiba' : `${cell.percentage}% siap`
    }`;

    return `
      <button
        type="button"
        class="${stateClasses}"
        data-heatmap-day="${cell.dayNumber}"
        data-heatmap-date="${escapeHtml(cell.dateKey)}"
        title="${escapeHtml(label)}"
        aria-label="${escapeHtml(label)}"
      >
        <span>${cell.dayNumber}</span>
        ${cell.isPerfect ? '<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-slate-950/80"></span>' : ''}
      </button>
    `;
  }).join('');

  return `
    <section class="tab-panel space-y-5">
      <!-- Top Stats Summary -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div class="glass-card glass-card-hover rounded-2xl p-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-400">Best Streak</span>
            <span class="text-sky-400">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
              </svg>
            </span>
          </div>
          <p class="text-2xl font-extrabold text-slate-50 mt-2">
            ${streaks.bestStreak} <span class="text-xs font-semibold text-slate-400">Hari</span>
          </p>
          <p class="text-[11px] text-slate-500 mt-0.5">Rekod berturut ≥${BENCHMARK_PERCENT}%</p>
        </div>

        <div class="glass-card glass-card-hover rounded-2xl p-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-400">Hari Sempurna</span>
            <span class="text-blue-400">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </span>
          </div>
          <p class="text-2xl font-extrabold text-slate-50 mt-2">
            ${streaks.perfectDays} <span class="text-xs font-semibold text-slate-400">/ ${CHALLENGE_DAYS}</span>
          </p>
          <p class="text-[11px] text-slate-500 mt-0.5">Siap 100% semua habit</p>
        </div>

        <div class="glass-card glass-card-hover rounded-2xl p-4 col-span-2 sm:col-span-1">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-400">Total XP</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-bold border ${xpInfo.rank.badgeClass}">
              ${escapeHtml(xpInfo.rank.code)}
            </span>
          </div>
          <p class="text-2xl font-extrabold text-sky-300 text-glow-cyan mt-2">
            ${xpInfo.totalXp.toLocaleString('en-US')} <span class="text-xs font-semibold text-slate-400">XP</span>
          </p>
          <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(xpInfo.rank.title)} • ${streaks.qualifiedDays} hari layak</p>
        </div>
      </div>

      <!-- 66-Day Visual Heatmap -->
      <div class="glass-card rounded-3xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 class="text-base sm:text-lg font-bold text-slate-50 tracking-tight">66-Day Visual Heatmap</h2>
            <p class="text-xs text-slate-400 mt-0.5">Klik mana-mana petak hari (Day 1 – Day 66) untuk lihat ringkasan habit.</p>
          </div>
          <!-- Intensity Legend -->
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span class="inline-flex items-center gap-1"><span class="w-3 h-3 rounded heatmap-lvl-0 border border-slate-700 inline-block"></span>0%</span>
            <span class="inline-flex items-center gap-1"><span class="w-3 h-3 rounded heatmap-lvl-1 inline-block"></span>&lt;50%</span>
            <span class="inline-flex items-center gap-1"><span class="w-3 h-3 rounded heatmap-lvl-2 inline-block"></span>50-79%</span>
            <span class="inline-flex items-center gap-1"><span class="w-3 h-3 rounded heatmap-lvl-3 inline-block"></span>80-100%</span>
          </div>
        </div>

        <div class="heatmap-grid" role="grid" aria-label="Grid heatmap 66 hari">
          ${heatmapCellsHtml}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3.5 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span>Mula: <strong class="text-slate-200">${escapeHtml(formatShortDayMonth(state.startDate))}</strong> (Day 1)</span>
          <span>Tamat: <strong class="text-sky-300">${escapeHtml(formatShortDayMonth(endDate))}</strong> (Day 66)</span>
        </div>
      </div>

      <!-- Pure SVG Last 7 Days Performance Chart -->
      <div class="glass-card rounded-3xl p-5 sm:p-6">
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="text-base sm:text-lg font-bold text-slate-50 tracking-tight">Prestasi 7 Hari Terakhir</h2>
            <p class="text-xs text-slate-400 mt-0.5">Peratusan siap harian berbanding garis sasaran 70% Benchmark</p>
          </div>
          <span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-500/10 text-sky-300 border border-sky-500/30 shrink-0">
            SVG Live
          </span>
        </div>

        <div class="w-full overflow-hidden">
          ${renderWeeklyChartSvg(last7)}
        </div>
      </div>
    </section>
  `;
}

/**
 * Render Tab 3: Settings & Data Controls
 */
export function renderSettingsView(state, { canInstallPwa = false } = {}) {
  const isStrict = Boolean(state.settings.strictMode);
  const loggedDays = Object.keys(state.logs).length;

  return `
    <section class="tab-panel space-y-4">
      <!-- Strict Accountability Mode -->
      <div class="glass-card rounded-3xl p-5 sm:p-6">
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-start gap-3.5 min-w-0">
            <div class="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center border ${
              isStrict
                ? 'bg-blue-500/20 border-blue-500/40 text-sky-300 glow-blue'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
            }">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <rect x="9" y="11" width="6" height="5" rx="1"></rect>
                <path d="M10 11V9a2 2 0 0 1 4 0v2"></path>
              </svg>
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-base font-bold text-slate-50">Mod Akauntabiliti Ketat</h2>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isStrict
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }">
                  ${isStrict ? 'Aktif — Sejarah Dikunci' : 'Nyahaktif'}
                </span>
              </div>
              <p class="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
                Apabila aktif, rekod hari-hari yang lepas dikunci secara automatik selepas tengah malam supaya anda tidak boleh mengubah sejarah yang terlepas.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="strict-mode-toggle"
            role="switch"
            aria-checked="${isStrict ? 'true' : 'false'}"
            aria-label="Togol Mod Akauntabiliti Ketat"
            class="toggle-track relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 cursor-pointer ${
              isStrict
                ? 'bg-blue-600 border-sky-400/70'
                : 'bg-slate-800 border-slate-700'
            }"
          >
            <span
              class="toggle-thumb inline-block h-5 w-5 rounded-full bg-white shadow-md ${
                isStrict ? 'translate-x-5' : 'translate-x-0'
              }"
            ></span>
          </button>
        </div>
      </div>

      <!-- Data Backup & Transfer -->
      <div class="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 class="text-base font-bold text-slate-50">Sandaran &amp; Pindah Data (JSON)</h2>
          <p class="text-xs sm:text-sm text-slate-400 mt-1">
            Semua data disimpan 100% secara tempatan di peranti anda tanpa akaun atau paywall. Eksport fail JSON untuk backup atau pindah antara laptop dan telefon.
          </p>
        </div>

        <div class="rounded-2xl bg-slate-950/65 border border-slate-800/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>Habit aktif: <strong class="text-slate-100">${state.habits.length}</strong></span>
          <span>Hari direkod: <strong class="text-slate-100">${loggedDays}</strong></span>
          <span>Tarikh mula: <strong class="text-sky-300">${escapeHtml(state.startDate)}</strong></span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            id="export-json-btn"
            class="btn-electric px-4 py-3 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>Export Data (.json)</span>
          </button>

          <button
            type="button"
            id="import-json-trigger"
            class="px-4 py-3 rounded-2xl text-sm font-semibold bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700 hover:border-blue-500/50 transition-all inline-flex items-center justify-center gap-2"
          >
            <svg class="w-4 h-4 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            <span>Import Data (.json)</span>
          </button>
          <input type="file" id="import-json-input" accept=".json,application/json" class="hidden" />
        </div>
      </div>

      <!-- PWA & Offline Status -->
      <div class="glass-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <h2 class="text-base font-bold text-slate-50">Progressive Web App (Offline Ready)</h2>
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <p class="text-xs text-slate-400">
            Protocol 66 menyokong akses luar talian melalui Service Worker dan boleh dipasang terus ke skrin utama.
          </p>
        </div>
        ${canInstallPwa ? `
          <button
            type="button"
            id="install-pwa-btn"
            class="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/40 transition-colors"
          >
            Pasang Aplikasi
          </button>
        ` : `
          <span class="shrink-0 text-[11px] font-medium text-slate-400 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
            v1.0 • 100% Percuma
          </span>
        `}
      </div>

      <!-- Danger Zone: Reset 66-Day Challenge -->
      <div class="glass-card rounded-3xl p-5 sm:p-6 border-rose-500/25">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-bold text-rose-300">Mula Semula Cabaran 66 Hari</h2>
            <p class="text-xs text-slate-400 mt-1">
              Tetapkan semula tarikh mula ke hari ini (Day 1) dan padam semua rekod kemajuan, streak, serta XP terkumpul.
            </p>
          </div>
          <button
            type="button"
            id="open-reset-modal-btn"
            class="shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 transition-colors"
          >
            Mula Semula Cabaran
          </button>
        </div>
      </div>
    </section>
  `;
}

/**
 * Render Day Detail Modal content (when clicking any cell on the 66-Day Heatmap).
 */
export function renderDayDetailModalContent(state, dayNumber, dateKey) {
  const todayKey = toDateKey();
  const summary = getDaySummary(state, dateKey);
  const lock = isDateLocked(state, dateKey, todayKey);
  const isToday = dateKey === todayKey;

  let statusBanner = '';
  if (lock.reason === 'future') {
    statusBanner = `
      <div class="rounded-xl bg-slate-900/90 border border-slate-700/80 px-3.5 py-2.5 text-xs text-slate-300 flex items-center gap-2">
        <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
        <span>Hari ini belum tiba. Rekod hanya boleh diisi apabila harinya sampai.</span>
      </div>
    `;
  } else if (lock.reason === 'strict_past') {
    statusBanner = `
      <div class="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
        <svg class="w-4 h-4 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span>Terkunci oleh Mod Akauntabiliti Ketat. Rekod hari lepas tidak boleh diubah selepas tengah malam.</span>
      </div>
    `;
  } else if (!isToday) {
    statusBanner = `
      <div class="rounded-xl bg-blue-500/10 border border-blue-500/30 px-3.5 py-2.5 text-xs text-sky-200 flex items-center gap-2">
        <svg class="w-4 h-4 text-sky-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
        <span>Mod Ketat nyahaktif — anda boleh klik habit di bawah untuk kemas kini rekod hari ini.</span>
      </div>
    `;
  }

  const habitsHtml = state.habits.length > 0
    ? state.habits.map((habit) => {
        const done = summary.completedSet.has(habit.id);
        const meta = CATEGORY_META[habit.category] || CATEGORY_META.Disiplin;
        const interactiveAttrs = lock.locked
          ? 'disabled'
          : `data-modal-toggle-habit="${escapeHtml(habit.id)}" data-date-key="${escapeHtml(dateKey)}" data-day-number="${dayNumber}"`;

        return `
          <button
            type="button"
            ${interactiveAttrs}
            class="w-full text-left rounded-xl p-3 border flex items-center gap-3 transition-all ${
              done
                ? 'bg-blue-500/10 border-sky-500/35'
                : 'bg-slate-900/70 border-slate-800'
            } ${lock.locked ? 'opacity-80 cursor-not-allowed' : 'hover:border-blue-500/60 cursor-pointer'}"
          >
            <span class="w-6 h-6 rounded-lg border-2 shrink-0 flex items-center justify-center ${
              done ? 'bg-sky-400 border-sky-400 text-slate-950' : 'border-slate-600 text-transparent'
            }">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="text-sm font-semibold truncate ${done ? 'text-slate-100' : 'text-slate-300'}">
                  ${escapeHtml(habit.title)}
                </span>
              </div>
              <div class="flex items-center gap-2 mt-0.5">
                <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded border ${meta.badgeClass}">
                  ${escapeHtml(meta.label)}
                </span>
                ${habit.target ? `<span class="text-[11px] text-slate-400 truncate">${escapeHtml(habit.target)}</span>` : ''}
              </div>
            </div>
            <span class="text-[11px] font-bold shrink-0 ${done ? 'text-sky-300' : 'text-slate-500'}">
              ${done ? 'Siap' : 'Belum'}
            </span>
          </button>
        `;
      }).join('')
    : '<p class="text-xs text-slate-400 text-center py-4">Tiada habit aktif untuk dipaparkan.</p>';

  return `
    <div class="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-800">
      <div>
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-blue-500/20 text-sky-300 border border-blue-500/40">
            Day ${dayNumber} / ${CHALLENGE_DAYS}
          </span>
          ${isToday ? '<span class="text-[11px] font-bold text-sky-400">Hari Ini</span>' : ''}
        </div>
        <h3 class="text-base font-bold text-slate-50 mt-1.5">${escapeHtml(formatDisplayDate(dateKey))}</h3>
      </div>
      <div class="text-right shrink-0">
        <span class="text-2xl font-extrabold ${summary.percentage >= BENCHMARK_PERCENT ? 'text-sky-300' : 'text-slate-200'}">
          ${lock.reason === 'future' ? '—' : `${summary.percentage}%`}
        </span>
        <span class="block text-[11px] text-slate-400">
          ${lock.reason === 'future' ? 'Akan datang' : `${summary.completedCount}/${summary.totalCount} siap`}
        </span>
      </div>
    </div>

    <div class="mt-4 space-y-3">
      ${statusBanner}
      <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
        ${habitsHtml}
      </div>
    </div>
  `;
}
