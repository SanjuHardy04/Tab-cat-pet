// Tab Pet MV3 Service Worker
// Only manages local age days and optional wellness reminder alarms.
// Sends zero data anywhere.

const STORAGE_KEY = 'tab-pet:settings:v1';
const DEFAULTS = {
  name: 'Milo',
  species: 'cat',
  coat: 'ginger-tabby',
  accessory: 'none',
  quietMode: false,
  remindersEnabled: true,
  waterIntervalMin: 45,
  breakIntervalMin: 60,
  ageDays: 1,
  visible: true,
  installedAt: Date.now()
};

function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
  const cleanName = typeof raw.name === 'string'
    ? raw.name.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F]/g, '').trim().slice(0, 20)
    : DEFAULTS.name;
  return {
    ...DEFAULTS,
    ...raw,
    name: cleanName || DEFAULTS.name,
    waterIntervalMin: Math.min(180, Math.max(10, Number(raw.waterIntervalMin) || 45)),
    breakIntervalMin: Math.min(240, Math.max(15, Number(raw.breakIntervalMin) || 60))
  };
}

async function scheduleAlarms() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const s = sanitize(data[STORAGE_KEY]);
  await chrome.alarms.clearAll();
  if (!s.remindersEnabled) return;
  chrome.alarms.create('tab-pet-water', { periodInMinutes: s.waterIntervalMin });
  chrome.alarms.create('tab-pet-break', { periodInMinutes: s.breakIntervalMin });
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const existing = sanitize(data[STORAGE_KEY]);
  if (!existing.installedAt) existing.installedAt = Date.now();
  await chrome.storage.local.set({ [STORAGE_KEY]: existing });
  await scheduleAlarms();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[STORAGE_KEY]) {
    scheduleAlarms();
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'tab-pet-water' && alarm.name !== 'tab-pet-break') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: alarm.name === 'tab-pet-water' ? 'TAB_PET_WATER' : 'TAB_PET_BREAK'
    });
  } catch {
    // Special Chrome pages (chrome://) ignore content script messages harmlessly.
  }
});
