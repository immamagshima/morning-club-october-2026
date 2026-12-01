const $ = selector => document.querySelector(selector);
let stage = 0;
let drops = 0;
let visibleGrowth = 0;
let flowerFrame;
let gardenReturnStage = 0;
let gardenFlowers = [];
let gardenRequest = 0;
const qaRoom = new URLSearchParams(location.search).get('garden-test');
const isolatedGarden = qaRoom && /^qa-[a-zA-Z0-9-]{1,60}$/.test(qaRoom) ? qaRoom : '';
const gardenAPI = '/api/flowers' + (isolatedGarden ? '?room=' + encodeURIComponent(isolatedGarden) : '');
const flowerStorageKey = 'circle-flower-key' + (isolatedGarden ? ':' + isolatedGarden : '');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { name: '', gift: '', seed: '', action: '', values: [] };
const waterLines = [
 'טיפה ראשונה. לתת מקום למה שקיבלת.',
 'עוד טיפה. משהו קטן מתחיל להרים ראש.',
 'יש שורש. גם כשעוד לא רואים הכול.',
 'עלה ראשון. מקום לעוד אפשרות.',
 'עוד עלה. משהו בך כבר יודע את הדרך.',
 'הגבעול עולה. בקצב שלו.',
 'יש ניצן. אפשר רגע להסתכל.',
 'הפרח מתחיל להיפתח.',
 'עוד קצת מקום. עוד קצת אור.',
 'תראי מה צמח. עכשיו יש גם זרע להמשך.'
];
function fullGift() {
 return [state.values.join(' · '), state.gift].filter(Boolean).join('\n');
}
function selectedValues() {
 return [...document.querySelectorAll('#values [aria-pressed="true"]')].map(button => button.textContent);
}
function capture() {
 for (const key of ['name', 'gift', 'seed', 'action', 'signature']) state[key] = $('#' + key).value.trim();
 state.values = selectedValues();
}
function show(nextStage) {
 capture();
 $('#s' + stage).hidden = true;
 stage = nextStage;
 $('#s' + stage).hidden = false;
 $('#back').hidden = stage === 0 || stage === 8;
 if (stage !== 8 && location.hash === '#garden') history.replaceState(null, '', location.pathname + location.search);
 $('#progress').textContent = stage && stage !== 8 ? (stage + 1) + ' / 8' : '';
 if (stage === 4) {
  $('#gift-echo').textContent = fullGift() || 'מה שפרח בי בדרך הזאת';
  $('#flower-name').textContent = state.name ? 'הפרח של ' + state.name : 'הפרח שלך';
  requestAnimationFrame(() => renderFlower($('#flower'), visibleGrowth));
 }
 if (stage === 7) { updateCard(); loadGarden(); }
 if (stage === 8) loadGarden();
 window.scrollTo({ top: 0, behavior: 'instant' });
 const heading = $('#s' + stage + ' h1');
 heading.tabIndex = -1;
 heading.focus({ preventScroll: true });
}
document.querySelectorAll('[data-go]').forEach(button => button.onclick = () => show(Number(button.dataset.go)));
$('#back').onclick = () => show(Math.max(0, stage - 1));
$('#home').onclick = event => { event.preventDefault(); show(0); };
$('#restart').onclick = () => show(0);
function setupChoices(selector) {
 document.querySelectorAll(selector + ' button').forEach(button => {
  button.onclick = () => {
   button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
   if (selector === '#forgive') {
    $('#permission').textContent = button.textContent === 'אני עוד צריכה זמן'
     ? 'יש כאן מקום גם לקצב שלך. אפשר להישאר עם מה שחי עכשיו.'
     : 'אפשר להציע טיפה. אפשר גם לשנות את הבחירה.';
   }
  };
 });
}
setupChoices('#forgive');
setupChoices('#values');
$('#release-button').onclick = () => {
 $('#release-status').textContent = 'אפשר להניח את זה כאן לרגע, ולתת לאדמה להחזיק.';
 $('#release').value = '';
 $('#release-button').textContent = 'הנחתי. אפשר להמשיך';
 $('#release-button').onclick = () => show(2);
};
function renderFlower(canvas, growth, miniature = false) {
 const bounds = canvas.getBoundingClientRect();
 const width = bounds.width || 420;
 const height = bounds.height || 320;
 const ratio = Math.min(devicePixelRatio || 1, 2);
 canvas.width = width * ratio;
 canvas.height = height * ratio;
 const ctx = canvas.getContext('2d');
 ctx.scale(ratio, ratio);
 const g = growth / 10;
 const x = width / 2;
 const base = height - 25;
 const radius = (miniature ? 15 : 25) + g * (miniature ? 12 : 22);
 const stem = Math.max(18, Math.min(25 + g * height * .60, base - radius * 1.5 - 16));
 const top = base - stem;
 const glow = ctx.createRadialGradient(x, top, 0, x, top, radius * 3);
 glow.addColorStop(0, '#f1c7cd24');
 glow.addColorStop(1, '#f1c7cd00');
 ctx.fillStyle = glow;
 ctx.fillRect(0, 0, width, height);
 ctx.strokeStyle = '#b8c8a5'; ctx.lineWidth = miniature ? 1.8 : 3;
 ctx.beginPath(); ctx.moveTo(x, base);
 ctx.bezierCurveTo(x - 9, base - stem / 3, x + 11, top + stem / 3, x, top); ctx.stroke();
 ctx.strokeStyle = '#b39a6d88'; ctx.lineWidth = 1;
 ctx.beginPath(); ctx.ellipse(x, base + 8, width * .28, 8, 0, 0, Math.PI * 2); ctx.stroke();
 const leaves = Math.floor(growth / 2);
 for (let i = 0; i < leaves; i++) {
  const side = i % 2 ? -1 : 1;
  const leafY = base - 18 - i * stem / 7;
  ctx.fillStyle = i % 2 ? '#91ab89' : '#b0c49c';
  ctx.beginPath(); ctx.ellipse(x + side * (miniature ? 11 : 19), leafY, (miniature ? 17 : 29), 7 + g * 3, -side * .6, 0, Math.PI * 2); ctx.fill();
 }
 if (growth < 6) {
  ctx.fillStyle = '#b8c9a0'; ctx.beginPath(); ctx.ellipse(x, top, 7 + growth, 10 + growth * 1.4, .1, 0, Math.PI * 2); ctx.fill();
 } else {
  const openness = .3 + (growth - 6) / 4 * .7;
  for (let layer = 1; layer >= 0; layer--) {
   for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + layer * .3;
    ctx.save(); ctx.translate(x, top); ctx.rotate(a);
    ctx.fillStyle = layer ? '#b87891' : '#e8b3c1';
    ctx.beginPath(); ctx.ellipse(radius * .6 * openness, 0, radius * .7, radius * (.18 + openness * .13), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
   }
  }
  ctx.fillStyle = '#e3bc72'; ctx.beginPath(); ctx.arc(x, top, radius * .2, 0, Math.PI * 2); ctx.fill();
 }
}
$('#water').onclick = () => {
 if (drops >= 10) { show(5); return; }
 drops++;
 $('#water-status').textContent = waterLines[drops - 1];
 $('#water').setAttribute('aria-label', drops === 10 ? 'לקחת זרע להמשך' : 'עוד טיפה של אהבה');
 $('#water-label').textContent = drops === 10 ? 'הפרח שלי מוכן לזרוע הלאה. נגיעה בטיפה תמשיך בדרך.' : 'עוד טיפה של אהבה. געי במים.';
 $('#water .drop-mark').textContent = drops === 10 ? '←' : '+';
 const rain = $('.waterfall');
 rain.classList.remove('pouring');
 void rain.offsetWidth;
 rain.classList.add('pouring');
 cancelAnimationFrame(flowerFrame);
 const start = visibleGrowth;
 const end = drops;
 const startTime = performance.now();
 function grow(now) {
  const t = reduced ? 1 : Math.min((now - startTime) / 650, 1);
  visibleGrowth = start + (end - start) * (1 - Math.pow(1 - t, 3));
  renderFlower($('#flower'), visibleGrowth);
  if (t < 1) flowerFrame = requestAnimationFrame(grow);
 }
 flowerFrame = requestAnimationFrame(grow);
};
addEventListener('resize', () => {
 if (stage === 4) renderFlower($('#flower'), visibleGrowth);
 if (stage === 7 || stage === 8) drawGarden();
});
function updateCard() {
 requestAnimationFrame(() => renderFlower($('#card-flower'), drops, true));
 $('#card-name').textContent = state.name || 'מה שפרח בי';
 $('#card-gift').textContent = fullGift() || 'יש לי מקום בדרך הזאת.';
 $('#card-seed').textContent = state.seed ? 'אני זורעת ' + state.seed : 'בית זה בלב.';
 $('#card-action').textContent = state.action;
}
const song = $('#song');
song.volume = .65;
function syncAudio() {
 document.querySelectorAll('[data-song]').forEach(button => {button.textContent = song.paused ? '▶ להקשיב לשיר' : 'Ⅱ לעצור רגע'; button.setAttribute('aria-pressed', String(!song.paused));});
 $('#sound').textContent = song.paused ? 'להקשיב לשיר ♫' : 'השיר מתנגן ♫';
 $('#sound').setAttribute('aria-pressed', String(!song.paused));
 $('#pause').textContent = song.paused ? 'להמשיך להקשיב' : 'לעצור רגע';
}
async function toggleSong() {
 $('#music').hidden = false;
 try {
  if (song.paused) await song.play(); else song.pause();
  $('#audio-status').textContent = '';
 } catch {
  $('#audio-status').textContent = 'הניגון נעצר. לחצי שוב כדי לנסות.';
 }
 syncAudio();
}
document.querySelectorAll('[data-song]').forEach(button => button.onclick = toggleSong);
$('#sound').onclick = toggleSong;
$('#pause').onclick = toggleSong;
$('#volume').oninput = event => { song.volume = Number(event.target.value); };
song.onended = syncAudio;
song.onpause = syncAudio;
song.onplay = syncAudio;
let planted = null;
try { planted = JSON.parse(localStorage.getItem(flowerStorageKey) || 'null'); } catch {}
$('#remove').hidden = !planted;
function openGarden() {
 if (stage !== 8) gardenReturnStage = stage;
 show(8);
 if (location.hash !== '#garden') history.pushState(null, '', '#garden');
}
document.querySelectorAll('[data-garden]').forEach(link => link.onclick = event => { event.preventDefault(); openGarden(); });
$('#garden-return').onclick = () => show(gardenReturnStage);
$('#garden-refresh').onclick = loadGarden;
addEventListener('hashchange', () => {
 if (location.hash === '#garden') openGarden();
 else if (stage === 8) show(gardenReturnStage);
});
function openSharedFlower(item) {
 $('#shared-name').textContent = item.name;
 $('#shared-gift').textContent = item.gift;
 $('#shared-seed').textContent = item.seed;
 $('#shared-seed-wrap').hidden = !item.seed;
 $('#flower-dialog').showModal();
 renderFlower($('#shared-flower'), item.growth, true);
}
$('#flower-close').onclick = () => $('#flower-dialog').close();
$('#flower-done').onclick = () => $('#flower-dialog').close();
$('#flower-dialog').onclick = event => { if (event.target === $('#flower-dialog')) $('#flower-dialog').close(); };
function drawGarden() {
 for (const selector of ['#community', '#garden-community']) {
  const host = $(selector);
  host.replaceChildren();
  for (const item of gardenFlowers) {
   const article = document.createElement('article');
   const button = document.createElement('button');
   button.className = 'flower-visit';
   button.setAttribute('aria-label', 'לקרוא את הפרח של ' + item.name);
   button.setAttribute('aria-haspopup', 'dialog');
   const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
   const title = document.createElement('span'); title.className = 'flower-signature'; title.textContent = item.name;
   const invitation = document.createElement('span'); invitation.className = 'flower-invitation'; invitation.textContent = 'מה פרח בי ↗';
   button.append(canvas, title, invitation);
   button.onclick = () => openSharedFlower(item);
   article.append(button); host.append(article);
   if (host.getBoundingClientRect().width) renderFlower(canvas, item.growth, true);
  }
 }
}
async function loadGarden() {
 const request = ++gardenRequest;
 $('#garden-refresh').disabled = true;
 $('#walk-status').textContent = 'פותחת את הגינה…';
 try {
  const response = await fetch(gardenAPI, { cache: 'no-store' });
  if (!response.ok) throw new Error();
  const flowers = await response.json();
  if (request !== gardenRequest) return;
  gardenFlowers = flowers;
  drawGarden();
  $('#garden-empty').hidden = flowers.length > 0;
  $('#walk-empty').hidden = flowers.length > 0;
  $('#walk-status').textContent = flowers.length ? 'געי בפרח כדי לקרוא את מה שבחרה לשתף.' : '';
  $('#garden-empty').textContent = 'יש כאן מקום לפרחים שעוד יגיעו.';
 } catch {
  if (request !== gardenRequest) return;
  $('#walk-status').textContent = 'הגינה לא נטענה כרגע. אפשר לנסות שוב בלחיצה על ״לראות מה התווסף״.';
  $('#garden-empty').hidden = false;
  $('#garden-empty').textContent = 'הגינה לא נטענה כרגע. אפשר לנסות שוב דרך ״לטייל בגינה שלנו״.';
 } finally { if (request === gardenRequest) $('#garden-refresh').disabled = false; }
}
$('#plant').onclick = async () => {
 capture();
 if (!state.gift && !state.values.length) {
  $('#plant-status').textContent = 'כדי להשאיר פרח, כתבי או בחרי מה פרח בך.';
  return;
 }
 $('#plant').disabled = true;
 try {
  const response = await fetch(gardenAPI, {
   method: 'POST', headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ name: state.signature || "פרח מהדרך", gift: fullGift(), seed: state.seed, growth: Math.max(1, drops), previous: planted })
  });
  if (!response.ok) throw new Error();
  planted = await response.json();
  localStorage.setItem(flowerStorageKey, JSON.stringify(planted));
  $('#plant-status').textContent = 'הפרח שלך בגינה. תודה על מה שהבאת.';
  $('#plant').textContent = 'לעדכן את הפרח שלי';
  $('#remove').hidden = false;
  await loadGarden();
 } catch { $('#plant-status').textContent = 'הפרח עוד לא נשמר. אפשר לנסות שוב.'; }
 finally { $('#plant').disabled = false; }
};
$('#remove').onclick = async () => {
 if (!planted) return;
 try {
  const response = await fetch(gardenAPI, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(planted) });
  if (!response.ok) throw new Error();
  planted = null; localStorage.removeItem(flowerStorageKey);
  $('#remove').hidden = true;
  $('#plant-status').textContent = 'הפרח הוסר מהגינה.';
  await loadGarden();
 } catch { $('#plant-status').textContent = 'ההסרה עוד לא נשמרה. נסי שוב.'; }
};
$('#save-card').onclick = () => {
 capture();
 const canvas = document.createElement('canvas');
 canvas.width = 1080; canvas.height = 2200;
 const ctx = canvas.getContext('2d');
 ctx.fillStyle = '#f6e8d8'; ctx.fillRect(0, 0, 1080, 2200);
 ctx.fillStyle = '#284235'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
 ctx.font = '36px Heebo, Arial'; ctx.fillText('מה שפרח בנו', 540, 120);
 ctx.font = '58px Heebo, Arial'; ctx.fillText(state.name || 'הפרח שלי', 540, 240);
 function wrap(text, y, size) {
  ctx.font = size + 'px Heebo, Arial';
  let line = '';
  for (const word of text.split(/\s+/)) {
   const candidate = line + word + ' ';
   if (ctx.measureText(candidate).width > 850 && line) { ctx.fillText(line.trim(), 540, y); y += size * 1.65; line = word + ' '; }
   else line = candidate;
  }
  if (line) ctx.fillText(line.trim(), 540, y);
  return y + size * 1.65;
 }
 let y = wrap(fullGift(), 390, 40);
 if (state.seed) y = wrap('אני זורעת ' + state.seed, y + 65, 36);
 if (state.action) y = wrap(state.action, y + 45, 30);
 const flowerCopy = document.createElement('canvas');
 flowerCopy.width = 400; flowerCopy.height = 280;
 renderFlower(flowerCopy, drops, true);
 ctx.drawImage(flowerCopy, 340, Math.max(1280, y + 50), 400, 280);
 ctx.font = '50px Heebo, Arial'; ctx.fillText('בית זה בלב.', 540, 1980);
 ctx.font = '25px Heebo, Arial'; ctx.fillText('באהבה, קרן · אמא מגשימה', 540, 2100);
 canvas.toBlob(blob => {
  if (!blob) return;
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'הפרח-שלי.png'; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
 }, 'image/png');
};

if (location.hash === '#garden') openGarden();
