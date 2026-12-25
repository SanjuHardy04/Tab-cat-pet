const KEY = 'tab-pet:settings:v1';
const nameInput = document.getElementById('nameInput');
const coatSelect = document.getElementById('coatSelect');
const accessorySelect = document.getElementById('accessorySelect');
const quietCheck = document.getElementById('quietCheck');
const remindersCheck = document.getElementById('remindersCheck');
const toggleVis = document.getElementById('toggleVis');
let current = { name: 'Milo', coat: 'ginger-tabby', accessory: 'none', quietMode: false, remindersEnabled: true, visible: true };

chrome.storage.local.get(KEY, (data) => {
  if (data && data[KEY]) current = { ...current, ...data[KEY] };
  nameInput.value = current.name || 'Milo';
  coatSelect.value = current.coat || 'ginger-tabby';
  accessorySelect.value = current.accessory || 'none';
  quietCheck.checked = Boolean(current.quietMode);
  remindersCheck.checked = current.remindersEnabled !== false;
  toggleVis.textContent = current.visible === false ? 'Show' : 'Hide';
});

function save(patch) {
  current = { ...current, ...patch };
  chrome.storage.local.set({ [KEY]: current });
}

nameInput.addEventListener('input', () => save({ name: nameInput.value.replace(/<[^>]*>/g, '').slice(0, 20) }));
coatSelect.addEventListener('change', () => save({ coat: coatSelect.value }));
accessorySelect.addEventListener('change', () => save({ accessory: accessorySelect.value }));
quietCheck.addEventListener('change', () => save({ quietMode: quietCheck.checked }));
remindersCheck.addEventListener('change', () => save({ remindersEnabled: remindersCheck.checked }));
toggleVis.addEventListener('click', () => {
  const next = current.visible === false;
  save({ visible: next });
  toggleVis.textContent = next ? 'Hide' : 'Show';
});

async function send(type) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    try { await chrome.tabs.sendMessage(tab.id, { type }); } catch {}
  }
}
document.getElementById('dropBallBtn').addEventListener('click', () => send('TAB_PET_DROP_BALL'));
document.getElementById('cheerBtn').addEventListener('click', () => send('TAB_PET_CHEER'));
