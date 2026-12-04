(() => {
  if (window.__seatsMovieInstalled) return;
  window.__seatsMovieInstalled = true;
  const API = 'http://localhost:3000/api/sync/seatmap';
  let lastPayload = null;
  const text = el => (el?.innerText || el?.getAttribute('aria-label') || el?.getAttribute('title') || '').trim();
  function seatStatus(el) {
    const raw = `${el.className || ''} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('data-status') || ''}`.toLowerCase();
    if (/aisle|spacer|gap/.test(raw)) return 'AISLE';
    if (/sold|booked|occupied|unavailable|disabled|not available/.test(raw) || el.getAttribute('aria-disabled') === 'true') return 'SOLD';
    return 'AVAILABLE';
  }
  function extract() {
    const candidates = [...document.querySelectorAll('[data-seat], [data-seat-id], [data-seat-number], [class*="seat" i], [aria-label*="seat" i]')].filter(el => el instanceof HTMLElement && el.getBoundingClientRect().width > 4 && el.getBoundingClientRect().height > 4);
    const unique = [...new Set(candidates)].filter(el => ![...el.children].some(child => candidates.includes(child)));
    if (!unique.length) return null;
    const items = unique.map((el, index) => {
      const label = text(el); const row = el.getAttribute('data-row') || label.match(/row\s*([A-Z]+)/i)?.[1] || label.match(/^([A-Z]+)[-\s]?\d+/)?.[1] || 'A';
      const number = Number(el.getAttribute('data-seat-number') || el.getAttribute('data-number') || label.match(/\d+/)?.[0] || index + 1);
      const rect = el.getBoundingClientRect(); const priceText = el.getAttribute('data-price') || el.closest('[data-price]')?.getAttribute('data-price') || '';
      return { el, rowLabel: row.toUpperCase(), seatNumber: number, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, status: seatStatus(el), price: Number(String(priceText).replace(/[^\d.]/g, '')) || 0, category: el.getAttribute('data-category') || 'REGULAR' };
    }).filter(s => Number.isFinite(s.seatNumber));
    const rowKeys = [...new Set(items.map(s => s.rowLabel))].sort();
    const rows = rowKeys.map(row => items.filter(s => s.rowLabel === row).sort((a,b)=>a.x-b.x));
    const payloadSeats = [];
    rows.forEach((row, gridY) => row.forEach((seat, gridX) => payloadSeats.push({ rowLabel: seat.rowLabel, seatNumber: seat.seatNumber, gridX, gridY, category: seat.category, price: seat.price, status: seat.status })));
    const title = document.title || 'Movie show';
    const platform = location.hostname.includes('ticketnew') ? 'TICKETNEW' : 'BOOKMYSHOW';
    const cinema = document.querySelector('[class*="cinema" i], [data-cinema-name]')?.getAttribute('data-cinema-name') || text(document.querySelector('[class*="cinema" i]')) || 'Cinema from booking page';
    const movie = document.querySelector('h1')?.textContent?.trim() || title.split('|')[0].trim();
    return { city: 'Unknown city', cinema, screen: document.querySelector('[class*="screen" i]')?.textContent?.trim() || 'Screen 1', movie, startsAt: new Date().toISOString(), sourcePlatform: platform, bookingUrl: location.href, seats: payloadSeats, _elements: rows.flat().map(s=>s.el) };
  }
  async function sync() {
    const data = extract(); if (!data) throw new Error('No seat grid found. Open a show seat-selection page first.');
    const { _elements, ...payload } = data; lastPayload = { payload, elements: _elements };
    const response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error(`Local sync failed (${response.status}). Is localhost:3000 running?`);
    return response.json();
  }
  function addButton() {
    if (document.getElementById('seats-movie-launch')) return;
    const button = document.createElement('button'); button.id = 'seats-movie-launch'; button.textContent = 'View in 3D & Score Seats';
    Object.assign(button.style, { position:'fixed', right:'20px', bottom:'20px', zIndex:'2147483647', padding:'13px 18px', borderRadius:'999px', border:'1px solid #f4c95d', background:'#171c27', color:'#f4c95d', font:'600 14px Arial', boxShadow:'0 8px 28px #0008' });
    button.addEventListener('click', async () => { const original = button.textContent; button.textContent = 'Reading seat map…'; button.disabled = true; try { const result = await sync(); button.textContent = 'Opened 3D seat view'; window.open(new URL(result.viewUrl, 'http://localhost:3000').href, '_blank', 'noopener'); } catch (error) { button.textContent = error.message || 'Could not read seats'; } finally { setTimeout(()=>{button.textContent=original;button.disabled=false;},3500); } });
    document.body.appendChild(button);
  }
  function selectRecommended(count = 2) {
    const data = extract(); if (!data) return { error: 'No seat grid detected' };
    const available = data.seats.filter(s => s.status === 'AVAILABLE'); const byRow = new Map();
    available.forEach(s => byRow.set(s.rowLabel, [...(byRow.get(s.rowLabel)||[]), s]));
    let best = null;
    for (const row of byRow.values()) { row.sort((a,b)=>a.gridX-b.gridX); for(let i=0;i<=row.length-count;i++){const block=row.slice(i,i+count);if(block.every((s,j)=>j===0||s.gridX===block[j-1].gridX+1)){const mid=(block[0].gridX+block.at(-1).gridX)/2;const score=100-Math.abs(mid-(row.length-1)/2)*3;if(!best||score>best.score)best={block,score};}}}
    if (!best) return { error: `No adjacent block of ${count} available seats found` };
    const labels = best.block.map(s=>`${s.rowLabel}${s.seatNumber}`);
    best.block.forEach(s => { const el = lastPayload?.elements?.find(e => {const t=text(e);return t.includes(String(s.seatNumber)) && (t.includes(s.rowLabel)||e.getAttribute('data-row')===s.rowLabel);}); if(el)el.click(); });
    return { selected: labels };
  }
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if(message?.type==='SEATS_SCAN') { const data=extract();if(!data){sendResponse({error:'No seat grid found'});return;}const {_elements,...payload}=data;lastPayload={payload,elements:_elements};sendResponse({payload}); }
    if(message?.type==='SEATS_SYNC') sync().then(sendResponse).catch(e=>sendResponse({error:e.message}));
    if(message?.type==='SEATS_PICK') sendResponse(selectRecommended(Math.max(1,Math.min(6,Number(message.count)||2))));
    return true;
  });
  addButton(); new MutationObserver(addButton).observe(document.documentElement,{childList:true,subtree:true});
})();
