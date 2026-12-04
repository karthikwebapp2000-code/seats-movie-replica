const status = document.getElementById('status');
function activeTab() { return new Promise(resolve => chrome.tabs.query({ active: true, currentWindow: true }, tabs => resolve(tabs[0]))); }
async function send(type, extra = {}) {
  const tab = await activeTab(); if (!tab?.id) { status.textContent = 'No active tab.'; return; }
  chrome.tabs.sendMessage(tab.id, { type, ...extra }, response => {
    if (chrome.runtime.lastError) { status.textContent = 'Open a supported booking seat-map page and refresh it.'; return; }
    if (response?.error) status.textContent = response.error;
    else if (type === 'SEATS_SCAN') status.textContent = `Read ${response.payload.seats.length} seats. Click “Open 3D view & sync” to continue.`;
    else if (type === 'SEATS_SYNC') { status.textContent = 'Seat map synced. Opening 3D viewer…'; chrome.tabs.create({ url: `http://localhost:3000${response.viewUrl}` }); }
    else status.textContent = response?.selected ? `Selected ${response.selected.join(', ')}. Confirm the selection on the booking page.` : 'No recommendation available.';
  });
}
document.getElementById('scan').addEventListener('click', () => send('SEATS_SCAN'));
document.getElementById('sync').addEventListener('click', () => send('SEATS_SYNC'));
document.getElementById('pick').addEventListener('click', () => send('SEATS_PICK', { count: Number(document.getElementById('count').value) }));
