/**
 * Protocol 66 — Main Application Controller
 * Coordinates navigation, modals, event delegation, PWA install prompt,
 * Service Worker registration, and reactive re-rendering.
 */

import { CATEGORIES, CHALLENGE_DAYS, getChallengeInfo, getXpAndRank, toDateKey } from './engine.js';
import { store } from './store.js';
import {
  renderDayDetailModalContent,
  renderProgressView,
  renderSettingsView,
  renderTodayView
} from './ui.js';

const uiState = {
  activeTab: 'today', // 'today' | 'progress' | 'settings'
  activeCategory: 'Semua',
  editingHabitId: null,
  lastToggledHabitId: null,
  openDayModal: null, // { dayNumber, dateKey } | null
  deferredInstallPrompt: null,
  toastTimer: null
};

const elements = {
  mainContent: document.getElementById('main-content'),
  headerDayPill: document.getElementById('header-day-pill'),
  navButtons: document.querySelectorAll('[data-nav-tab]'),

  // Habit Modal
  habitModal: document.getElementById('habit-modal'),
  habitModalTitle: document.getElementById('habit-modal-title'),
  habitForm: document.getElementById('habit-form'),
  habitTitleInput: document.getElementById('habit-title-input'),
  habitCategoryInput: document.getElementById('habit-category-input'),
  habitTargetInput: document.getElementById('habit-target-input'),
  habitDeleteBtn: document.getElementById('habit-modal-delete-btn'),
  habitSubmitLabel: document.getElementById('habit-submit-label'),

  // Day Detail Modal
  dayDetailModal: document.getElementById('day-detail-modal'),
  dayDetailBody: document.getElementById('day-detail-body'),

  // Reset Modal
  resetModal: document.getElementById('reset-modal'),
  resetRestoreDefaults: document.getElementById('reset-restore-defaults'),
  confirmResetBtn: document.getElementById('confirm-reset-btn'),

  // Toast
  toastContainer: document.getElementById('toast-container')
};

function showToast(message, variant = 'info') {
  if (!elements.toastContainer) return;

  const styles = {
    info: 'border-blue-500/45 bg-slate-900/95 text-slate-100',
    success: 'border-sky-400/55 bg-slate-900/95 text-sky-200',
    warning: 'border-amber-400/55 bg-slate-900/95 text-amber-200',
    error: 'border-rose-500/55 bg-slate-900/95 text-rose-200'
  };

  elements.toastContainer.innerHTML = '';
  const toastEl = document.createElement('div');
  toastEl.className = `toast-enter pointer-events-auto px-4 py-2.5 rounded-2xl border shadow-xl text-xs sm:text-sm font-semibold backdrop-blur-md ${styles[variant] || styles.info}`;
  toastEl.textContent = String(message);
  elements.toastContainer.appendChild(toastEl);

  if (uiState.toastTimer) {
    clearTimeout(uiState.toastTimer);
  }

  uiState.toastTimer = setTimeout(() => {
    if (elements.toastContainer) {
      elements.toastContainer.innerHTML = '';
    }
  }, 3000);
}

function updateNavigationUI() {
  elements.navButtons.forEach((btn) => {
    const tab = btn.dataset.navTab;
    const isActive = tab === uiState.activeTab;
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');

    if (btn.dataset.navVariant === 'desktop') {
      btn.className = isActive
        ? 'px-4 py-1.5 rounded-xl text-xs font-bold bg-blue-600/25 text-sky-300 border border-blue-500/55 transition-all'
        : 'px-4 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent transition-all';
    } else {
      // Mobile Bottom Nav
      btn.className = isActive
        ? 'relative flex flex-col items-center justify-center gap-1 py-1.5 px-4 rounded-2xl text-sky-300 transition-colors'
        : 'relative flex flex-col items-center justify-center gap-1 py-1.5 px-4 rounded-2xl text-slate-400 hover:text-slate-200 transition-colors';

      const indicator = btn.querySelector('[data-active-indicator]');
      if (indicator) {
        indicator.classList.toggle('opacity-100', isActive);
        indicator.classList.toggle('opacity-0', !isActive);
      }
    }
  });
}

function renderApp() {
  const state = store.getState();
  const challenge = getChallengeInfo(state.startDate, toDateKey());

  if (elements.headerDayPill) {
    elements.headerDayPill.textContent = `Day ${challenge.dayNumber} / ${CHALLENGE_DAYS}`;
  }

  updateNavigationUI();

  if (uiState.activeTab === 'today') {
    elements.mainContent.innerHTML = renderTodayView(state, {
      activeCategory: uiState.activeCategory,
      lastToggledHabitId: uiState.lastToggledHabitId
    });
  } else if (uiState.activeTab === 'progress') {
    elements.mainContent.innerHTML = renderProgressView(state);
  } else if (uiState.activeTab === 'settings') {
    elements.mainContent.innerHTML = renderSettingsView(state, {
      canInstallPwa: Boolean(uiState.deferredInstallPrompt)
    });
  }

  // Keep Day Detail Modal synchronized if open
  if (uiState.openDayModal && !elements.dayDetailModal.classList.contains('hidden')) {
    elements.dayDetailBody.innerHTML = renderDayDetailModalContent(
      state,
      uiState.openDayModal.dayNumber,
      uiState.openDayModal.dateKey
    );
  }

  // Clear one-shot pop animation marker after paint
  uiState.lastToggledHabitId = null;
}

/* ==========================================================================
   Modal Helpers
   ========================================================================== */

function openHabitModal(habitId = null) {
  const state = store.getState();
  uiState.editingHabitId = habitId;

  if (habitId) {
    const habit = state.habits.find((h) => h.id === habitId);
    if (!habit) return;
    elements.habitModalTitle.textContent = 'Sunting Habit';
    elements.habitSubmitLabel.textContent = 'Simpan Perubahan';
    elements.habitTitleInput.value = habit.title;
    elements.habitCategoryInput.value = CATEGORIES.includes(habit.category) ? habit.category : 'Disiplin';
    elements.habitTargetInput.value = habit.target || '';
    elements.habitDeleteBtn.classList.remove('hidden');
  } else {
    elements.habitModalTitle.textContent = 'Tambah Habit Baru';
    elements.habitSubmitLabel.textContent = 'Simpan Habit';
    elements.habitTitleInput.value = '';
    elements.habitCategoryInput.value = uiState.activeCategory !== 'Semua' ? uiState.activeCategory : 'Workout';
    elements.habitTargetInput.value = '';
    elements.habitDeleteBtn.classList.add('hidden');
  }

  elements.habitModal.classList.remove('hidden');
  setTimeout(() => elements.habitTitleInput.focus(), 40);
}

function closeHabitModal() {
  elements.habitModal.classList.add('hidden');
  uiState.editingHabitId = null;
}

function openDayDetailModal(dayNumber, dateKey) {
  uiState.openDayModal = { dayNumber, dateKey };
  elements.dayDetailBody.innerHTML = renderDayDetailModalContent(store.getState(), dayNumber, dateKey);
  elements.dayDetailModal.classList.remove('hidden');
}

function closeDayDetailModal() {
  elements.dayDetailModal.classList.add('hidden');
  uiState.openDayModal = null;
}

function openResetModal() {
  if (elements.resetRestoreDefaults) {
    elements.resetRestoreDefaults.checked = false;
  }
  elements.resetModal.classList.remove('hidden');
}

function closeResetModal() {
  elements.resetModal.classList.add('hidden');
}

/* ==========================================================================
   Actions
   ========================================================================== */

function handleToggleHabit(habitId, dateKey) {
  const prevRankCode = getXpAndRank(store.getState()).rank.code;
  uiState.lastToggledHabitId = habitId;

  const result = store.toggleHabitCompletion(habitId, dateKey);
  if (!result.ok) {
    if (result.reason === 'strict_past') {
      showToast('Rekod hari lepas dikunci oleh Mod Akauntabiliti Ketat.', 'warning');
    } else if (result.reason === 'future') {
      showToast('Hari akan datang belum boleh ditanda.', 'warning');
    }
    return;
  }

  const nextRankCode = getXpAndRank(store.getState()).rank.code;
  if (result.completed && nextRankCode !== prevRankCode) {
    showToast(`Naik Pangkat! Anda kini mencapai ${nextRankCode}.`, 'success');
  }
}

function handleExportJson() {
  const jsonContent = store.exportToJson();
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `protocol66-backup-${toDateKey()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast('Fail backup JSON berjaya dimuat turun.', 'success');
}

function handleImportJsonFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const result = store.importFromJson(String(reader.result || ''));
    if (result.ok) {
      showToast(`Data berjaya diimport (${result.habitsCount} habit, ${result.loggedDaysCount} hari).`, 'success');
    } else {
      showToast(result.error || 'Import gagal.', 'error');
    }
  };
  reader.onerror = () => {
    showToast('Gagal membaca fail daripada peranti.', 'error');
  };
  reader.readAsText(file);
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */

function bindEvents() {
  // Navigation Tabs (Desktop + Mobile Bottom Nav)
  elements.navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.navTab;
      if (!targetTab || targetTab === uiState.activeTab) return;
      uiState.activeTab = targetTab;
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Main Content Event Delegation
  elements.mainContent.addEventListener('click', (event) => {
    const target = event.target;

    // Filter Category
    const filterBtn = target.closest('[data-filter-category]');
    if (filterBtn) {
      uiState.activeCategory = filterBtn.dataset.filterCategory;
      renderApp();
      return;
    }

    // Open Add Habit Modal
    if (target.closest('[data-open-add-habit]')) {
      openHabitModal(null);
      return;
    }

    // Edit Habit
    const editBtn = target.closest('[data-edit-habit]');
    if (editBtn) {
      openHabitModal(editBtn.dataset.editHabit);
      return;
    }

    // Quick Delete Habit
    const deleteBtn = target.closest('[data-delete-habit]');
    if (deleteBtn) {
      const id = deleteBtn.dataset.deleteHabit;
      store.deleteHabit(id);
      showToast('Habit telah dipadam.', 'info');
      return;
    }

    // Toggle Habit Completion
    const toggleTarget = target.closest('[data-toggle-habit]');
    if (toggleTarget) {
      const habitId = toggleTarget.dataset.toggleHabit;
      const dateKey = toggleTarget.dataset.dateKey || toDateKey();
      handleToggleHabit(habitId, dateKey);
      return;
    }

    // Heatmap Tile Click
    const heatmapBtn = target.closest('[data-heatmap-day]');
    if (heatmapBtn) {
      const dayNumber = Number(heatmapBtn.dataset.heatmapDay);
      const dateKey = heatmapBtn.dataset.heatmapDate;
      openDayDetailModal(dayNumber, dateKey);
      return;
    }

    // Settings: Strict Mode Toggle
    if (target.closest('#strict-mode-toggle')) {
      const next = !store.getState().settings.strictMode;
      store.setStrictMode(next);
      showToast(
        next
          ? 'Mod Akauntabiliti Ketat diaktifkan. Hari lepas dikunci.'
          : 'Mod Akauntabiliti Ketat dinyahaktifkan.',
        next ? 'success' : 'warning'
      );
      return;
    }

    // Settings: Export JSON
    if (target.closest('#export-json-btn')) {
      handleExportJson();
      return;
    }

    // Settings: Trigger Import JSON
    if (target.closest('#import-json-trigger')) {
      const fileInput = document.getElementById('import-json-input');
      if (fileInput) fileInput.click();
      return;
    }

    // Settings: PWA Install Prompt
    if (target.closest('#install-pwa-btn') && uiState.deferredInstallPrompt) {
      const promptEvent = uiState.deferredInstallPrompt;
      promptEvent.prompt();
      promptEvent.userChoice.finally(() => {
        uiState.deferredInstallPrompt = null;
        renderApp();
      });
      return;
    }

    // Settings: Open Reset Confirmation Modal
    if (target.closest('#open-reset-modal-btn')) {
      openResetModal();
    }
  });

  // File Input Change Delegation (for Import JSON)
  elements.mainContent.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'import-json-input') {
      const file = event.target.files?.[0];
      handleImportJsonFile(file);
      event.target.value = '';
    }
  });

  // Habit Form Submit
  elements.habitForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const payload = {
      title: elements.habitTitleInput.value,
      category: elements.habitCategoryInput.value,
      target: elements.habitTargetInput.value
    };

    if (uiState.editingHabitId) {
      const res = store.updateHabit(uiState.editingHabitId, payload);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast('Habit berjaya dikemas kini.', 'success');
    } else {
      const res = store.addHabit(payload);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast('Habit baru berjaya ditambah.', 'success');
    }

    closeHabitModal();
  });

  // Delete inside Habit Edit Modal
  elements.habitDeleteBtn.addEventListener('click', () => {
    if (!uiState.editingHabitId) return;
    store.deleteHabit(uiState.editingHabitId);
    closeHabitModal();
    showToast('Habit telah dipadam.', 'info');
  });

  // Day Detail Modal interactions (toggle unlocked historical days)
  elements.dayDetailBody.addEventListener('click', (event) => {
    const toggleBtn = event.target.closest('[data-modal-toggle-habit]');
    if (!toggleBtn) return;
    const habitId = toggleBtn.dataset.modalToggleHabit;
    const dateKey = toggleBtn.dataset.dateKey;
    handleToggleHabit(habitId, dateKey);
  });

  // Confirm Challenge Reset
  elements.confirmResetBtn.addEventListener('click', () => {
    const restoreDefaults = Boolean(elements.resetRestoreDefaults?.checked);
    store.resetChallenge({ restoreDefaultHabits: restoreDefaults });
    closeResetModal();
    uiState.activeTab = 'today';
    renderApp();
    showToast('Cabaran 66 hari dimulakan semula pada Day 1!', 'success');
  });

  // Close Modal Buttons & Backdrop Clicks
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modalId = btn.dataset.closeModal;
      if (modalId === 'habit-modal') closeHabitModal();
      if (modalId === 'day-detail-modal') closeDayDetailModal();
      if (modalId === 'reset-modal') closeResetModal();
    });
  });

  [elements.habitModal, elements.dayDetailModal, elements.resetModal].forEach((modalEl) => {
    modalEl.addEventListener('click', (event) => {
      if (event.target === modalEl) {
        if (modalEl === elements.habitModal) closeHabitModal();
        if (modalEl === elements.dayDetailModal) closeDayDetailModal();
        if (modalEl === elements.resetModal) closeResetModal();
      }
    });
  });

  // Escape key closes open modals
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!elements.habitModal.classList.contains('hidden')) closeHabitModal();
    if (!elements.dayDetailModal.classList.contains('hidden')) closeDayDetailModal();
    if (!elements.resetModal.classList.contains('hidden')) closeResetModal();
  });

  // PWA Install Prompt Capture
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    uiState.deferredInstallPrompt = event;
    if (uiState.activeTab === 'settings') {
      renderApp();
    }
  });

  // Refresh view if user keeps tab open past local midnight
  let currentDateTracker = toDateKey();
  setInterval(() => {
    const nowKey = toDateKey();
    if (nowKey !== currentDateTracker) {
      currentDateTracker = nowKey;
      renderApp();
    }
  }, 60000);
}

/* ==========================================================================
   Service Worker Registration
   ========================================================================== */

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      // Non-fatal in non-HTTPS or restricted contexts
      console.warn('Protocol 66: Service Worker registration skipped:', err.message);
    });
  });
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */

store.subscribe(() => {
  renderApp();
});

bindEvents();
renderApp();
registerServiceWorker();
