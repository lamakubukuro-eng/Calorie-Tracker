/* ═══════════════════════════════════════════════════════════
   CalorieFlow — Application Logic
   localStorage-based calorie & macro tracker
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ──── Constants ────
  const STORAGE_KEYS = {
    ENTRIES: 'calorieflow_entries',
    SETTINGS: 'calorieflow_settings',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // ──── State ────
  let currentDate = new Date();
  let settings = loadSettings();

  // ──── DOM References ────
  const $ = (id) => document.getElementById(id);

  const dom = {
    // Header
    currentDate: $('current-date'),
    btnSettings: $('btn-settings'),

    // Date nav
    btnPrevDay: $('btn-prev-day'),
    btnNextDay: $('btn-next-day'),
    displayDate: $('display-date'),
    displayDateFull: $('display-date-full'),

    // Dashboard
    calorieRing: $('calorie-ring'),
    ringConsumed: $('ring-consumed'),
    ringGoal: $('ring-goal'),
    remainingLabel: $('remaining-label'),
    remainingValue: $('remaining-value'),

    // Macros
    macroProtein: $('macro-protein'),
    macroCarbs: $('macro-carbs'),
    macroFat: $('macro-fat'),
    proteinBar: $('protein-bar'),
    carbsBar: $('carbs-bar'),
    fatBar: $('fat-bar'),

    // Meals
    entriesBreakfast: $('entries-breakfast'),
    entriesLunch: $('entries-lunch'),
    entriesDinner: $('entries-dinner'),
    entriesSnacks: $('entries-snacks'),
    totalBreakfast: $('total-breakfast'),
    totalLunch: $('total-lunch'),
    totalDinner: $('total-dinner'),
    totalSnacks: $('total-snacks'),

    // Weekly
    weeklyBars: $('weekly-bars'),

    // Add food modal
    btnAddEntry: $('btn-add-entry'),
    modalOverlay: $('modal-overlay'),
    btnCloseModal: $('btn-close-modal'),
    formAddFood: $('form-add-food'),
    inputFoodName: $('input-food-name'),
    inputCalories: $('input-calories'),
    inputProtein: $('input-protein'),
    inputCarbs: $('input-carbs'),
    inputFat: $('input-fat'),
    selectMeal: $('select-meal'),

    // Settings modal
    settingsOverlay: $('settings-overlay'),
    btnCloseSettings: $('btn-close-settings'),
    formSettings: $('form-settings'),
    inputCalorieGoal: $('input-calorie-goal'),
    inputProteinGoal: $('input-protein-goal'),
    inputCarbsGoal: $('input-carbs-goal'),
    inputFatGoal: $('input-fat-goal'),
    btnClearToday: $('btn-clear-today'),
    btnClearAll: $('btn-clear-all'),

    // Toast
    toastContainer: $('toast-container'),
  };

  // ═══════════════════════════════════════════════════════════
  //  LOCAL STORAGE
  // ═══════════════════════════════════════════════════════════

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  }

  // ═══════════════════════════════════════════════════════════
  //  UTILITIES
  // ═══════════════════════════════════════════════════════════

  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isToday(date) {
    const now = new Date();
    return dateKey(date) === dateKey(now);
  }

  function isSameDay(a, b) {
    return dateKey(a) === dateKey(b);
  }

  function formatDateDisplay(date) {
    if (isToday(date)) return 'Today';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (isSameDay(date, yesterday)) return 'Yesterday';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (isSameDay(date, tomorrow)) return 'Tomorrow';
    return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
  }

  function formatFullDate(date) {
    return `${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ═══════════════════════════════════════════════════════════
  //  TOAST NOTIFICATIONS
  // ═══════════════════════════════════════════════════════════

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2400);
  }

  // ═══════════════════════════════════════════════════════════
  //  ENTRIES MANAGEMENT
  // ═══════════════════════════════════════════════════════════

  function getEntriesForDate(date) {
    const all = loadEntries();
    const key = dateKey(date);
    return all[key] || [];
  }

  function addEntry(entry) {
    const all = loadEntries();
    const key = dateKey(currentDate);
    if (!all[key]) all[key] = [];
    all[key].push(entry);
    saveEntries(all);
  }

  function deleteEntry(entryId) {
    const all = loadEntries();
    const key = dateKey(currentDate);
    if (all[key]) {
      all[key] = all[key].filter((e) => e.id !== entryId);
      if (all[key].length === 0) delete all[key];
      saveEntries(all);
    }
  }

  function clearEntriesForDate(date) {
    const all = loadEntries();
    const key = dateKey(date);
    delete all[key];
    saveEntries(all);
  }

  function clearAllEntries() {
    localStorage.removeItem(STORAGE_KEYS.ENTRIES);
  }

  // ═══════════════════════════════════════════════════════════
  //  RENDERING
  // ═══════════════════════════════════════════════════════════

  function renderAll() {
    renderDateNav();
    renderDashboard();
    renderMeals();
    renderWeeklyOverview();
    renderHeaderDate();
  }

  function renderHeaderDate() {
    const now = new Date();
    dom.currentDate.textContent = `${DAY_NAMES[now.getDay()]}, ${MONTH_NAMES[now.getMonth()]} ${now.getDate()}`;
  }

  function renderDateNav() {
    dom.displayDate.textContent = formatDateDisplay(currentDate);
    dom.displayDateFull.textContent = formatFullDate(currentDate);
  }

  function renderDashboard() {
    const entries = getEntriesForDate(currentDate);

    // Totals
    let totalCal = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;
    entries.forEach((e) => {
      totalCal += e.calories || 0;
      totalProtein += e.protein || 0;
      totalCarbs += e.carbs || 0;
      totalFat += e.fat || 0;
    });

    // Ring
    const circumference = 2 * Math.PI * 85; // ≈534.07
    const progress = clamp(totalCal / settings.calorieGoal, 0, 1);
    const offset = circumference * (1 - progress);
    dom.calorieRing.style.strokeDasharray = circumference;
    dom.calorieRing.style.strokeDashoffset = offset;

    // Animate number
    animateNumber(dom.ringConsumed, totalCal);
    dom.ringGoal.textContent = settings.calorieGoal;

    // Remaining
    const remaining = settings.calorieGoal - totalCal;
    if (remaining >= 0) {
      dom.remainingLabel.textContent = 'Remaining';
      dom.remainingValue.textContent = `${remaining} kcal`;
      dom.remainingValue.classList.remove('over');
    } else {
      dom.remainingLabel.textContent = 'Over by';
      dom.remainingValue.textContent = `${Math.abs(remaining)} kcal`;
      dom.remainingValue.classList.add('over');
    }

    // Change ring color when over
    const ringGradient = document.getElementById('ring-gradient');
    if (totalCal > settings.calorieGoal) {
      ringGradient.querySelector('stop:first-child').setAttribute('stop-color', '#ff6b6b');
      ringGradient.querySelector('stop:last-child').setAttribute('stop-color', '#ff8787');
    } else {
      ringGradient.querySelector('stop:first-child').setAttribute('stop-color', 'var(--accent-primary)');
      ringGradient.querySelector('stop:last-child').setAttribute('stop-color', 'var(--accent-secondary)');
    }

    // Macros
    dom.macroProtein.textContent = Math.round(totalProtein * 10) / 10;
    dom.macroCarbs.textContent = Math.round(totalCarbs * 10) / 10;
    dom.macroFat.textContent = Math.round(totalFat * 10) / 10;

    const pPct = clamp((totalProtein / settings.proteinGoal) * 100, 0, 100);
    const cPct = clamp((totalCarbs / settings.carbsGoal) * 100, 0, 100);
    const fPct = clamp((totalFat / settings.fatGoal) * 100, 0, 100);
    dom.proteinBar.style.width = pPct + '%';
    dom.carbsBar.style.width = cPct + '%';
    dom.fatBar.style.width = fPct + '%';
  }

  function animateNumber(element, target) {
    const current = parseInt(element.textContent) || 0;
    if (current === target) return;

    const duration = 600;
    const start = performance.now();

    function step(timestamp) {
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.round(current + (target - current) * eased);
      element.textContent = value;
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function renderMeals() {
    const entries = getEntriesForDate(currentDate);

    MEALS.forEach((meal) => {
      const mealEntries = entries.filter((e) => e.meal === meal);
      const container = dom[`entries${capitalize(meal)}`];
      const totalEl = dom[`total${capitalize(meal)}`];

      container.innerHTML = '';
      let mealCal = 0;

      mealEntries.forEach((entry) => {
        mealCal += entry.calories || 0;
        container.appendChild(createEntryElement(entry));
      });

      totalEl.textContent = `${mealCal} kcal`;
    });
  }

  function createEntryElement(entry) {
    const item = document.createElement('div');
    item.className = 'entry-item';
    item.dataset.id = entry.id;

    const macroText = [];
    if (entry.protein) macroText.push(`<span class="protein-text">P: ${entry.protein}g</span>`);
    if (entry.carbs) macroText.push(`<span class="carbs-text">C: ${entry.carbs}g</span>`);
    if (entry.fat) macroText.push(`<span class="fat-text">F: ${entry.fat}g</span>`);

    item.innerHTML = `
      <div class="entry-info">
        <div class="entry-name">${escapeHtml(entry.name)}</div>
        ${macroText.length ? `<div class="entry-macros">${macroText.join('')}</div>` : ''}
      </div>
      <span class="entry-calories">${entry.calories} kcal</span>
      <button class="entry-delete" aria-label="Delete ${escapeHtml(entry.name)}" data-id="${entry.id}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
          <path d="M10 11v6"/>
          <path d="M14 11v6"/>
        </svg>
      </button>
    `;

    const deleteBtn = item.querySelector('.entry-delete');
    deleteBtn.addEventListener('click', () => {
      item.style.transform = 'translateX(60px)';
      item.style.opacity = '0';
      item.style.transition = 'all 0.3s ease';
      setTimeout(() => {
        deleteEntry(entry.id);
        renderAll();
        showToast('Entry deleted', 'success');
      }, 300);
    });

    return item;
  }

  function renderWeeklyOverview() {
    dom.weeklyBars.innerHTML = '';
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday

    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);

      const entries = getEntriesForDate(day);
      let dayCal = 0;
      entries.forEach((e) => (dayCal += e.calories || 0));

      const pct = settings.calorieGoal > 0
        ? clamp((dayCal / settings.calorieGoal) * 100, 0, 120)
        : 0;

      const isCurrentDay = isToday(day);
      const isOver = dayCal > settings.calorieGoal;

      const col = document.createElement('div');
      col.className = 'week-day';
      col.innerHTML = `
        <span class="week-day-cal">${dayCal > 0 ? dayCal : ''}</span>
        <div class="week-bar-track">
          <div class="week-bar-fill ${isOver ? 'over' : ''}" style="height: ${pct}%"></div>
        </div>
        <span class="week-day-label ${isCurrentDay ? 'today' : ''}">${DAY_NAMES[day.getDay()]}</span>
      `;
      dom.weeklyBars.appendChild(col);
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  HELPERS
  // ═══════════════════════════════════════════════════════════

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ═══════════════════════════════════════════════════════════
  //  MODAL MANAGEMENT
  // ═══════════════════════════════════════════════════════════

  function openModal(overlay) {
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  function openAddFoodModal() {
    // Auto-select meal based on time
    const hour = new Date().getHours();
    if (hour < 11) dom.selectMeal.value = 'breakfast';
    else if (hour < 15) dom.selectMeal.value = 'lunch';
    else if (hour < 20) dom.selectMeal.value = 'dinner';
    else dom.selectMeal.value = 'snacks';

    dom.formAddFood.reset();
    openModal(dom.modalOverlay);
    setTimeout(() => dom.inputFoodName.focus(), 350);
  }

  function openSettingsModal() {
    dom.inputCalorieGoal.value = settings.calorieGoal;
    dom.inputProteinGoal.value = settings.proteinGoal;
    dom.inputCarbsGoal.value = settings.carbsGoal;
    dom.inputFatGoal.value = settings.fatGoal;
    openModal(dom.settingsOverlay);
  }

  // ═══════════════════════════════════════════════════════════
  //  EVENT LISTENERS
  // ═══════════════════════════════════════════════════════════

  // Date navigation
  dom.btnPrevDay.addEventListener('click', () => {
    currentDate.setDate(currentDate.getDate() - 1);
    renderAll();
  });

  dom.btnNextDay.addEventListener('click', () => {
    currentDate.setDate(currentDate.getDate() + 1);
    renderAll();
  });

  // Add food
  dom.btnAddEntry.addEventListener('click', openAddFoodModal);

  dom.btnCloseModal.addEventListener('click', () => closeModal(dom.modalOverlay));
  dom.modalOverlay.addEventListener('click', (e) => {
    if (e.target === dom.modalOverlay) closeModal(dom.modalOverlay);
  });

  dom.formAddFood.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = dom.inputFoodName.value.trim();
    const calories = parseInt(dom.inputCalories.value) || 0;
    const protein = parseFloat(dom.inputProtein.value) || 0;
    const carbs = parseFloat(dom.inputCarbs.value) || 0;
    const fat = parseFloat(dom.inputFat.value) || 0;
    const meal = dom.selectMeal.value;

    if (!name) {
      showToast('Please enter a food name', 'error');
      return;
    }
    if (calories <= 0) {
      showToast('Calories must be greater than 0', 'error');
      return;
    }

    const entry = {
      id: generateId(),
      name,
      calories,
      protein,
      carbs,
      fat,
      meal,
      timestamp: Date.now(),
    };

    addEntry(entry);
    closeModal(dom.modalOverlay);
    renderAll();
    showToast(`${name} added — ${calories} kcal`, 'success');
  });

  // Settings
  dom.btnSettings.addEventListener('click', openSettingsModal);
  dom.btnCloseSettings.addEventListener('click', () => closeModal(dom.settingsOverlay));
  dom.settingsOverlay.addEventListener('click', (e) => {
    if (e.target === dom.settingsOverlay) closeModal(dom.settingsOverlay);
  });

  dom.formSettings.addEventListener('submit', (e) => {
    e.preventDefault();

    settings.calorieGoal = parseInt(dom.inputCalorieGoal.value) || DEFAULT_SETTINGS.calorieGoal;
    settings.proteinGoal = parseInt(dom.inputProteinGoal.value) || DEFAULT_SETTINGS.proteinGoal;
    settings.carbsGoal = parseInt(dom.inputCarbsGoal.value) || DEFAULT_SETTINGS.carbsGoal;
    settings.fatGoal = parseInt(dom.inputFatGoal.value) || DEFAULT_SETTINGS.fatGoal;

    saveSettings(settings);
    closeModal(dom.settingsOverlay);
    renderAll();
    showToast('Settings saved', 'success');
  });

  dom.btnClearToday.addEventListener('click', () => {
    if (confirm('Clear all entries for today? This cannot be undone.')) {
      clearEntriesForDate(currentDate);
      renderAll();
      showToast('Today\'s entries cleared', 'success');
    }
  });

  dom.btnClearAll.addEventListener('click', () => {
    if (confirm('Delete ALL data? This includes all entries and cannot be undone.')) {
      clearAllEntries();
      renderAll();
      showToast('All data cleared', 'success');
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(dom.modalOverlay);
      closeModal(dom.settingsOverlay);
    }
    // Ctrl/Cmd + N to add food
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      openAddFoodModal();
    }
  });

  // ═══════════════════════════════════════════════════════════
  //  INIT
  // ═══════════════════════════════════════════════════════════

  function init() {
    renderAll();
  }

  // Wait for DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
