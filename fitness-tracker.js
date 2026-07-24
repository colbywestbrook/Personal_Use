const STORAGE_KEY = 'fitness-tracker-entries-v1';
const entryForm = document.getElementById('entryForm');
const entriesList = document.getElementById('entriesList');
const allPushEl = document.getElementById('allPush');
const allSitEl = document.getElementById('allSit');
const todayPushEl = document.getElementById('todayPush');
const todaySitEl = document.getElementById('todaySit');
const weekPushEl = document.getElementById('weekPush');
const weekSitEl = document.getElementById('weekSit');
const monthPushEl = document.getElementById('monthPush');
const monthSitEl = document.getElementById('monthSit');
const quarterPushEl = document.getElementById('quarterPush');
const quarterSitEl = document.getElementById('quarterSit');
const yearPushEl = document.getElementById('yearPush');
const yearSitEl = document.getElementById('yearSit');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const dateInput = document.getElementById('entryDate');
const situpsInput = document.getElementById('situps');
const pushupsInput = document.getElementById('pushups');
const canvas = document.getElementById('trendChart');
const ctx = canvas.getContext('2d');
const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

let entries = loadEntries();

function loadEntries() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function normalizeEntry({ date, situps, pushups }) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    date,
    situps: Number(situps) || 0,
    pushups: Number(pushups) || 0,
  };
}

function formatDateInput(date) {
  return new Date(date).toISOString().split('T')[0];
}

function getDateKey(date) {
  return new Date(date).toISOString().split('T')[0];
}

function sumByExercise(items, key) {
  return items.reduce((sum, entry) => sum + (entry[key] || 0), 0);
}

function getPeriodEntries(periodStart, periodEnd) {
  return entries.filter((entry) => {
    const entryDate = new Date(entry.date);
    return entryDate >= periodStart && entryDate <= periodEnd;
  });
}

function updateSummary() {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

  const weekStart = new Date(startOfDay);
  weekStart.setDate(startOfDay.getDate() - startOfDay.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

  const quarter = Math.floor(today.getMonth() / 3);
  const quarterStart = new Date(today.getFullYear(), quarter * 3, 1);
  const quarterEnd = new Date(today.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59, 999);

  const yearStart = new Date(today.getFullYear(), 0, 1);
  const yearEnd = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);

  const todayEntries = getPeriodEntries(startOfDay, endOfDay);
  const weekEntries = getPeriodEntries(weekStart, weekEnd);
  const monthEntries = getPeriodEntries(monthStart, monthEnd);
  const quarterEntries = getPeriodEntries(quarterStart, quarterEnd);
  const yearEntries = getPeriodEntries(yearStart, yearEnd);

  allPushEl.textContent = sumByExercise(entries, 'pushups');
  allSitEl.textContent = sumByExercise(entries, 'situps');
  todayPushEl.textContent = sumByExercise(todayEntries, 'pushups');
  todaySitEl.textContent = sumByExercise(todayEntries, 'situps');
  weekPushEl.textContent = sumByExercise(weekEntries, 'pushups');
  weekSitEl.textContent = sumByExercise(weekEntries, 'situps');
  monthPushEl.textContent = sumByExercise(monthEntries, 'pushups');
  monthSitEl.textContent = sumByExercise(monthEntries, 'situps');
  quarterPushEl.textContent = sumByExercise(quarterEntries, 'pushups');
  quarterSitEl.textContent = sumByExercise(quarterEntries, 'situps');
  yearPushEl.textContent = sumByExercise(yearEntries, 'pushups');
  yearSitEl.textContent = sumByExercise(yearEntries, 'situps');
}

function renderEntries() {
  entries.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!entries.length) {
    entriesList.innerHTML = '<div class="entry-row">No entries yet. Add your first workout.</div>';
    return;
  }

  entriesList.innerHTML = entries.map((entry) => `
    <div class="entry-row">
      <div>
        <strong>${entry.date}</strong><br />
        Sit-ups: ${entry.situps} · Push-ups: ${entry.pushups}
      </div>
      <div>${entry.situps + entry.pushups} total</div>
      <div class="entry-actions">
        <button class="delete-btn" data-id="${entry.id}">Delete</button>
      </div>
    </div>
  `).join('');

  entriesList.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => deleteEntry(btn.dataset.id));
  });
}

function deleteEntry(id) {
  entries = entries.filter((entry) => entry.id !== id);
  saveEntries();
  renderEntries();
  updateSummary();
  drawChart();
}

function niceCeiling(value) {
  if (value <= 0) {
    return 10;
  }

  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;

  let niceNormalized = 1;
  if (normalized <= 1) {
    niceNormalized = 1;
  } else if (normalized <= 2) {
    niceNormalized = 2;
  } else if (normalized <= 5) {
    niceNormalized = 5;
  } else {
    niceNormalized = 10;
  }

  return niceNormalized * magnitude;
}

function formatShortDate(dateString) {
  const date = new Date(dateString);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function drawChart() {
  const width = Math.max(canvas.clientWidth || 600, 320);
  const height = 260;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const padding = { top: 24, right: 18, bottom: 58, left: 52 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const sortedEntries = entries
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const recentEntries = sortedEntries.slice(-90);

  if (!recentEntries.length) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = '16px Arial';
    ctx.fillText('ADD ENTRIES TO SEE YOUR TREND GRAPH.', 35, height / 2);
    return;
  }

  const maxValue = niceCeiling(Math.max(
    ...recentEntries.flatMap((entry) => [entry.situps, entry.pushups]),
    1
  ));

  const xStep = recentEntries.length > 1 ? chartWidth / (recentEntries.length - 1) : chartWidth;
  const yTicks = 5;
  const xLabelEvery = Math.max(1, Math.ceil(recentEntries.length / 5));

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  for (let i = 0; i <= yTicks; i += 1) {
    const y = padding.top + (chartHeight * i) / yTicks;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.lineTo(width - padding.right, height - padding.bottom);
  ctx.strokeStyle = '#f1c453';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#dbeafe';
  ctx.font = '11px Arial';
  ctx.textAlign = 'right';
  for (let i = 0; i <= yTicks; i += 1) {
    const value = Math.round(maxValue - (maxValue * i) / yTicks);
    const y = padding.top + (chartHeight * i) / yTicks;
    ctx.fillText(String(value), padding.left - 8, y + 3);
  }

  ctx.textAlign = 'center';
  for (let i = 0; i < recentEntries.length; i += xLabelEvery) {
    const x = padding.left + xStep * i;
    const dateLabel = formatShortDate(recentEntries[i].date);
    ctx.fillText(dateLabel, x, height - 24);
  }

  ctx.fillText('DATE', width / 2, height - 6);
  ctx.save();
  ctx.translate(14, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('AMOUNT', 0, 0);
  ctx.restore();

  const getX = (index) => padding.left + xStep * index;
  const getY = (value) => padding.top + chartHeight - (value / maxValue) * chartHeight;

  const drawSeries = (series, color) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;

    recentEntries.forEach((entry, index) => {
      const x = getX(index);
      const y = getY(series(entry));
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    recentEntries.forEach((entry, index) => {
      const x = getX(index);
      const y = getY(series(entry));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  drawSeries((entry) => entry.situps, '#2563eb');
  drawSeries((entry) => entry.pushups, '#f1c453');
}

entryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const date = getDateKey(dateInput.value || new Date().toISOString().split('T')[0]);
  const situps = Number(situpsInput.value || 0);
  const pushups = Number(pushupsInput.value || 0);

  if (!date || Number.isNaN(situps) || Number.isNaN(pushups)) {
    return;
  }

  const existingIndex = entries.findIndex((entry) => entry.date === date);
  if (existingIndex !== -1) {
    entries[existingIndex] = normalizeEntry({ date, situps, pushups });
  } else {
    entries.push(normalizeEntry({ date, situps, pushups }));
  }

  saveEntries();
  renderEntries();
  updateSummary();
  drawChart();
  entryForm.reset();
  dateInput.value = date;
});

exportBtn.addEventListener('click', () => {
  if (!entries.length) {
    return;
  }

  const header = 'date,situps,pushups\n';
  const rows = entries
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((entry) => `${entry.date},${entry.situps},${entry.pushups}`)
    .join('\n');

  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fitness-tracker.csv';
  link.click();
  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', () => importFile.click());

importFile.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(Boolean);
  const parsedEntries = [];

  for (const [index, line] of lines.entries()) {
    if (index === 0 && line.toLowerCase().includes('date')) {
      continue;
    }

    const [date, situps, pushups] = line.split(',').map((value) => value.trim());
    if (!date || Number.isNaN(Number(situps)) || Number.isNaN(Number(pushups))) {
      continue;
    }

    parsedEntries.push(normalizeEntry({ date, situps, pushups }));
  }

  if (!parsedEntries.length) {
    return;
  }

  entries = parsedEntries;
  saveEntries();
  renderEntries();
  updateSummary();
  drawChart();
  importFile.value = '';
});

window.addEventListener('resize', drawChart);

function activateTab(tabName) {
  tabButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabName);
  });

  tabPanels.forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.panel === tabName);
  });

  if (tabName === 'trends') {
    requestAnimationFrame(drawChart);
  }
}

tabButtons.forEach((button) => {
  button.addEventListener('click', () => activateTab(button.dataset.tab));
});

function init() {
  dateInput.value = formatDateInput(new Date());
  renderEntries();
  updateSummary();
  activateTab('log');
  drawChart();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

init();
