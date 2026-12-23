import {countLabel, localize, tr} from './preferences.js?v=16';
import './snow.js?v=18';
const loadStatus = document.getElementById('load-status');
let offlineData;
try {
 const response = await fetch(new URL('./compatibility.json', import.meta.url));
 if (!response.ok) throw new Error('HTTP ' + response.status);
 offlineData = await response.json();
} catch (error) {
 localize(loadStatus, 'Не удалось загрузить базу. Обновите страницу, чтобы повторить.');
 console.error('Could not load the catalog', error);
 throw error;
}
// In demo mode only the two example devices can be searched. Results and links are sample data.
const exampleModels = offlineData.models.filter(model => /^samsunga22[45]g$/.test(model[1]));
const demo = location.hash === '#demo';
const models = demo ? exampleModels : offlineData.models;
const sources = offlineData.sources;
const supplierModels = new Map();
for (const [name, id] of models) {
 for (const [code,,note] of offlineData.supplier[id] || []) {
  if (!supplierModels.has(code)) supplierModels.set(code, []);
  supplierModels.get(code).push({name, id, note});
 }
}
const byId = id => document.getElementById(id);
const catalogUpdated = byId('catalog-updated');
if (/^\d{4}-\d{2}-\d{2}$/.test(offlineData.updatedAt ?? '')) {
 const updatedAt = new Date(offlineData.updatedAt);
 if (Number.isFinite(updatedAt.getTime())) {
  catalogUpdated.dateTime = offlineData.updatedAt;
  localize(catalogUpdated, () => tr('База обновлена {value}', new Intl.DateTimeFormat(
   document.documentElement.lang === 'en' ? 'en-GB' : 'ru-RU',
   {timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric'}
  ).format(updatedAt)));
  catalogUpdated.hidden = false;
 }
}
const query = byId('query');
const rootElement = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const searchLayout = byId('search-layout');
const searchStage = query.closest('.search-stage');
const motionToggle = byId('motion-toggle');
const glowRing = document.querySelector('.glow-ring');
const glowAnimation = glowRing.querySelector('animateTransform');
let glowStarted = false;
function syncMotionToggle() {
 const override = rootElement.classList.contains('play-glow');
 motionToggle.hidden = !reducedMotion.matches;
 localize(motionToggle, override ? 'Выключить анимацию' : 'Включить анимацию');
 if (!glowAnimation) return;
 if (reducedMotion.matches && !override) {
  glowRing.pauseAnimations();
  return;
 }
 glowRing.unpauseAnimations();
 if (!glowStarted) {
  glowAnimation.beginElement();
  glowStarted = true;
 }
}
motionToggle.addEventListener('click', () => {
 rootElement.classList.toggle('play-glow');
 syncMotionToggle();
});
reducedMotion.addEventListener('change', () => {
 rootElement.classList.remove('play-glow');
 syncMotionToggle();
});
syncMotionToggle();
const databaseCount = byId('database-count');
if (demo) {
 localize(databaseCount, 'Демо · Samsung A22');
} else {
 const pairs = new Set();
 for (const [name,,,replacements] of models) {
  for (const [other] of replacements) {
   if (name !== other) pairs.add(JSON.stringify([name, other].sort()));
  }
 }
 localize(databaseCount, () => countLabel(models.length, ['модель', 'модели', 'моделей'], ['model', 'models'])
  + ' · ' + countLabel(pairs.size, ['совместимость', 'совместимости', 'совместимостей'], ['match', 'matches']));
}
const copyToast = byId('copy-toast');
let toastTimer;
async function copyModelName(name) {
 try {
  try {
   await navigator.clipboard.writeText(name);
  } catch {
   const previousFocus = document.activeElement;
   const field = document.createElement('textarea');
   field.className = 'copy-buffer';
   field.value = name;
   field.readOnly = true;
   document.body.append(field);
   try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Copy unavailable');
   } finally {
    field.remove();
    previousFocus?.focus({preventScroll: true});
   }
  }
  localize(copyToast, 'Скопировано: {value}', name);
 } catch {
  localize(copyToast, 'Не удалось скопировать: {value}', name);
 }
 clearTimeout(toastTimer);
 toastTimer = setTimeout(() => { localize(copyToast, ''); }, 2200);
}
function supplierRow([code,,note], modelId, expanded) {
 const row = document.createElement('tr');
 row.className = 'supplier-row';
 if (note) row.dataset.tentative = 'true';
 const codeCell = label('', 'model');
 const badge = document.createElement('strong');
 badge.className = 'supplier-code';
 badge.textContent = code;
 codeCell.append(badge);
 appendMatchNote(codeCell, note);
 const origin = label('', 'supplier-origin');
 const source = document.createElement('span');
 localize(source, 'Таблица поставщика');
 origin.append(source);
 const related = (supplierModels.get(code) || []).filter(model => model.id !== modelId);
 if (related.length) {
  const details = document.createElement('details');
  details.className = 'supplier-fits';
  const summary = document.createElement('summary');
  localize(summary, () => countLabel(related.length,
   ['другая модель', 'другие модели', 'других моделей'], ['other model', 'other models']));
  details.append(summary);
  details.open = expanded;
  const renderList = () => {
   const list = document.createElement('ul');
   if (related.length > 6) list.tabIndex = 0;
   for (const model of related) {
    const item = document.createElement('li');
    item.textContent = model.name;
    appendMatchNote(item, model.note);
    list.append(item);
   }
   details.append(list);
  };
  if (expanded) renderList();
  else details.addEventListener('toggle', renderList, {once: true});
  origin.append(details);
 }
 row.append(codeCell, origin);
 return row;
}
function productLink(code,labelText) {
 const [supplier, description, url] = sources[code];
 const link = document.createElement('a');
 link.href = url;
 link.target = '_blank';
 link.rel = 'noopener noreferrer';
 link.title = supplier + ' · ' + description;
 link.setAttribute('aria-label', [labelText,description].join(', '));
 link.textContent = labelText + ' ↗';
 return link;
}
function detailsBlock(title, value) {
 const details = document.createElement('details');
 const summary = document.createElement('summary');
 localize(summary, title, value);
 const body = document.createElement('div');
 body.className = 'source-expanded';
 details.append(summary,body);
 return [details,body];
}
function sourceGroup(name,codes) {
 if (codes.length === 1) return productLink(codes[0],name);
 const [details,body] = detailsBlock(name + ' ×' + codes.length);
 codes.forEach((code,index) => body.append(productLink(code,name + ' ' + (index + 1))));
 return details;
}
function buildLinks(codes) {
 const suppliers = new Map();
 for (const code of codes) {
  const [name] = sources[code];
  if (!suppliers.has(name)) suppliers.set(name,[]);
  suppliers.get(name).push(code);
 }
 const links = document.createElement('div');
 links.className = 'links';
 const groups = [...suppliers];
 if (groups.length <= 3 && groups.every(([,codes]) => codes.length === 1)) {
  groups.forEach(([name,group])=>links.append(sourceGroup(name,group)));
 } else {
  groups.slice(0,2).forEach(([name,group])=>links.append(sourceGroup(name,group)));
  if (groups.length > 2) {
   const [details,body] = detailsBlock('Ещё {value}', groups.length - 2);
   groups.slice(2).forEach(([name,group])=>body.append(sourceGroup(name,group)));
   links.append(details);
  }
 }
 return links;
}
const searchControls = byId('search-controls');
const quickSearch = byId('quick-search');
const latestAdditions = byId('latest-additions');
const latestPairs = byId('latest-pairs');
const typoOptions = byId('search-typos');
const startActions = byId('start-actions');
const recentSearch = byId('recent-search');
const recentOptions = byId('recent-options');
const proposal = byId('compatibility-proposal');
const proposalDialog = byId('proposal-dialog');
const proposalDevice = proposal?.elements.namedItem('device');
const proposalStatus = byId('proposal-status');
byId('result-footer').hidden = demo;
const openReport = byId('open-report');
const openProposal = byId('open-proposal');
const report = byId('compatibility-report');
const reportStatus = byId('report-status');
const reportDonor = report.elements.namedItem('donor');
const feedbackEndpoint = document.querySelector('meta[name="feedback-endpoint"]').content;
const feedbackRequests = new Map();
const recentKey = 'glass-catalog:recent-models';
let recentIds = [];
let suggestedDevice = '';
let openedModel = null;
let proposalRevision = 0;
function clearProposalStatus() {
 proposalRevision++;
 localize(proposalStatus, '');
}
function setSuggestedDevice(device) {
 if (proposalDevice.value !== device) {
  proposalDevice.value = device;
  clearProposalStatus();
 }
 suggestedDevice = device;
}
proposal.addEventListener('input', clearProposalStatus);
reportDonor.addEventListener('change', () => localize(reportStatus, ''));
try {
 const saved = JSON.parse(localStorage.getItem(recentKey) || '[]');
 if (Array.isArray(saved)) recentIds = saved.filter(id => typeof id === 'string').slice(0,5);
} catch {
 // Browsers that restrict storage can still show recent models during this visit.
}
function rememberModel(model) {
 if (!model || demo) return;
 const id = model[1];
 recentIds = [id, ...recentIds.filter(value => value !== id)].slice(0,5);
 try { localStorage.setItem(recentKey, JSON.stringify(recentIds)); } catch {}
}
function openSearch(value, moveFocus = false) {
 query.value = value;
 if (moveFocus) query.focus({ preventScroll: true });
 update();
 rememberModel(openedModel);
}
function showStartActions(device = '', showRecent = false) {
 if (!startActions || demo) return;
 if (proposalDevice.value === '' || proposalDevice.value === suggestedDevice) {
  setSuggestedDevice(device);
 }
 recentOptions.replaceChildren();
 if (showRecent) {
  for (const id of recentIds) {
   const model = models.find(row => row[1] === id);
   if (!model) continue;
   const button = document.createElement('button');
   button.type = 'button';
   button.textContent = model[0];
   button.addEventListener('click', event => openSearch(model[0], event.detail === 0));
   recentOptions.append(button);
  }
 }
 recentSearch.hidden = !recentOptions.childElementCount;
 startActions.hidden = false;
}
async function feedbackRequest(fields) {
 const key = JSON.stringify(fields);
 if (feedbackRequests.has(key)) return feedbackRequests.get(key);
 let storageKey;
 let savedId;
 try {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  storageKey = 'glass-catalog:feedback:' + [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('');
  savedId = sessionStorage.getItem(storageKey);
 } catch {}
 if (feedbackRequests.has(key)) return feedbackRequests.get(key);
 const request = {id: savedId || crypto.randomUUID()};
 feedbackRequests.set(key, request);
 if (storageKey) {
  try { sessionStorage.setItem(storageKey, request.id); } catch {}
 }
 return request;
}
async function sendFeedback(form, status, fields) {
 const button = form.querySelector('button[type="submit"]');
 if (button.disabled) return;
 if (!navigator.onLine || !feedbackEndpoint) {
  localize(status, navigator.onLine ? 'Автоматическая отправка пока не подключена.' : 'Для отправки подключитесь к интернету.');
  return;
 }
 const revision = proposalRevision;
 const showStatus = text => {
  const sameDraft = form === report
   ? openedModel?.[0] === fields.device && reportDonor.value === fields.donor
   : proposalRevision === revision;
  if (sameDraft) localize(status, text);
 };
 button.disabled = true;
 try {
  const request = await feedbackRequest(fields);
  if (request.sent) {
   showStatus('Заявка уже отправлена.');
   return;
  }
  showStatus('Отправляем…');
  const response = await fetch(feedbackEndpoint, {
   method: 'POST',
   headers: {'Content-Type': 'application/json'},
   body: JSON.stringify({...fields, id: request.id}),
   signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
   showStatus(response.status === 429 ? 'Слишком много сообщений. Попробуйте через минуту.'
    : response.status === 409 ? 'Не удалось подтвердить отправку. Повторите через две минуты.'
    : 'Не удалось отправить. Попробуйте ещё раз.');
   return;
  }
  const {number} = await response.json();
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Invalid issue number');
  request.sent = true;
  showStatus('Заявка отправлена.');
 } catch {
  showStatus('Не удалось подтвердить отправку. Попробуйте ещё раз.');
 } finally {
  button.disabled = false;
 }
}
proposal.addEventListener('submit', event => {
 event.preventDefault();
 const fields = new FormData(proposal);
 const device = fields.get('device').trim();
 const donor = fields.get('donor').trim();
 const fit = fields.get('fit');
 const note = fields.get('note').trim();
 if (!device || !donor || !fit || normalize(device) === normalize(donor)) {
  localize(proposalStatus, 'Укажите две разные модели или модель и код стекла, затем выберите результат.');
  return;
 }
 void sendFeedback(proposal, proposalStatus, {device, donor, fit, note, type: 'proposal'});
});
report.addEventListener('submit', event => {
 event.preventDefault();
 if (!openedModel || !reportDonor.value || demo) return;
 void sendFeedback(report, reportStatus, {
  device: openedModel[0], donor: reportDonor.value, fit: 'Не подходит', type: 'report'
 });
});
function setReportOpen(open) {
 report.hidden = !open;
 openReport.setAttribute('aria-expanded', String(open));
}
openReport.addEventListener('click', () => {
 const opening = report.hidden;
 setReportOpen(opening);
 if (opening) reportDonor.focus();
});
let proposalTrigger;
function showProposalDialog(trigger, device) {
 if (demo || proposalDialog.open) return;
 if (device) setSuggestedDevice(device);
 proposalTrigger = trigger;
 proposalDialog.showModal();
 const firstField = proposalDevice.value ? proposal.elements.namedItem('donor') : proposalDevice;
 firstField.focus({preventScroll: true});
}
byId('open-start-proposal').addEventListener('click', event => showProposalDialog(event.currentTarget));
openProposal.addEventListener('click', event => {
 if (openedModel) showProposalDialog(event.currentTarget, openedModel[0]);
});
byId('close-proposal').addEventListener('click', () => proposalDialog.close());
let pressedBackdrop = false;
proposalDialog.addEventListener('pointerdown', event => {
 pressedBackdrop = event.target === proposalDialog;
});
proposalDialog.addEventListener('click', event => {
 if (pressedBackdrop && event.target === proposalDialog) proposalDialog.close();
 pressedBackdrop = false;
});
proposalDialog.addEventListener('close', () => {
 if (proposalDialog.open) return;
 if (proposalTrigger?.getClientRects().length) proposalTrigger.focus({preventScroll: true});
 proposalTrigger = null;
});
const clear = byId('clear');
const choices = byId('choices');
const variants = byId('choice');
const versionSlider = byId('version-slider');
const results = byId('results');
const empty = byId('empty');
const emptyIcon = byId('empty-search-icon');
const statuses = byId('status');
const rewrites = Object.entries({
 'айфон':'iphone','айпад':'ipad','айпэд':'ipad','макбук':'macbook','эйр':'air','эпл':'apple','леново':'lenovo','таб':'tab','самсунг':'samsung','галакси':'galaxy','редми':'redmi','сяоми':'xiaomi','ксиаоми':'xiaomi','поко':'poco',
 'реалми':'realme','рилми':'realme','хонор':'honor','онор':'honor','хуавей':'huawei','хуавэй':'huawei',
 'инфиникс':'infinix','текно':'tecno','техно':'tecno','спарк':'spark','хот':'hot','смарт':'smart','виво':'vivo',
 'оппо':'oppo','гугл':'google','пиксель':'pixel','ванплас':'oneplus','ноте':'note','нот':'note','про':'pro',
 'плюс':'+','ультра':'ultra','лайт':'lite','нова':'nova','ми':'mi'
});
const similar = {'а':'a','в':'b','е':'e','к':'k','м':'m','н':'h','о':'o','р':'p','с':'c','т':'t','у':'y','х':'x','г':'g'};
function normalize(input) {
 let key = input.toLowerCase().trim().replaceAll('″','').replaceAll('\"','').replace(/[\s().,\-/]/g, '');
 for (const [from,to] of rewrites) key = key.replaceAll(from,to);
 return key.replace(/[авекмнорстухг]/g, letter => similar[letter]).replaceAll('galaxy','')
   .replaceAll('plus','+').replace(/^xiaomi(redmi|poco)/,'$1').replace(/^motorolamoto/,'motorola')
   .replace(/^xiaomimi/,'xiaomi');
}
const spellings = new Map();
const canonicalNames = new Map();
for (const model of models) {
 const [name,id,aliases] = model;
 spellings.set(id, name);
 canonicalNames.set(normalize(name), model);
 const family = name.replace(/\s+[45]G(?:\s+(?:Global|EU|China|India))?$/i, '');
 const familyKey = normalize(family);
 if (aliases.includes(familyKey)) spellings.set(familyKey, family);
}
function oneTypo(first, second) {
 const [shorter, longer] = first.length <= second.length ? [first, second] : [second, first];
 if (longer.length - shorter.length > 1) return false;
 let offset = 0;
 while (offset < shorter.length && shorter[offset] === longer[offset]) offset++;
 if (offset === longer.length) return false;
 if (longer.length !== shorter.length) return shorter.slice(offset) === longer.slice(offset + 1);
 if (shorter.slice(offset + 1) === longer.slice(offset + 1)) return true;
 return shorter[offset] === longer[offset + 1] && shorter[offset + 1] === longer[offset]
  && shorter.slice(offset + 2) === longer.slice(offset + 2);
}
function offerCorrections(key) {
 if (!typoOptions || key.length < 5) return;
 const digits = key.replace(/\D/g, '');
 for (const [candidate, name] of spellings) {
  if (candidate.replace(/\D/g, '') !== digits || !oneTypo(key, candidate)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', event => openSearch(name, event.detail === 0));
  typoOptions.append(button);
  if (typoOptions.childElementCount === 3) break;
 }
 typoOptions.hidden = !typoOptions.childElementCount;
 if (!typoOptions.hidden) localize(empty.querySelector('.notice'), 'Возможно, вы имели в виду:');
}
function latestDeviceIcon(name) {
 const type = /^MacBook\b/i.test(name) ? 'laptop'
  : /\b(?:iPad|Tab|Pad|MatePad|MediaPad|Tablet)\b/i.test(name) ? 'tablet' : 'phone';
 const outlines = {
  laptop: 'M5 17V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v11M3 17h18l-1 2H4l-1-2Z',
  tablet: 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5Zm6 13h2',
  phone: 'M7 5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5Zm4 13h2'
 };
 const badge = document.createElement('span');
 badge.className = 'device-icon';
 badge.setAttribute('aria-hidden', 'true');
 const ns = 'http://www.w3.org/2000/svg';
 const icon = document.createElementNS(ns, 'svg');
 icon.setAttribute('viewBox', '0 0 24 24');
 icon.setAttribute('fill', 'none');
 icon.setAttribute('stroke', 'currentColor');
 icon.setAttribute('stroke-width', '1.5');
 icon.setAttribute('stroke-linecap', 'round');
 icon.setAttribute('stroke-linejoin', 'round');
 const path = document.createElementNS(ns, 'path');
 path.setAttribute('d', outlines[type]);
 icon.append(path);
 badge.append(icon);
 return badge;
}
function renderLatestPairs() {
 if (!latestPairs || demo) return;
 for (const [id, otherId] of (offlineData.recentAdditions || []).slice(0,3)) {
  const model = models.find(row => row[1] === id);
  const other = models.find(row => row[1] === otherId);
  if (!model || !other || !model[3].some(edge => edge[0] === other[0])) continue;
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.title = model[0] + ' → ' + other[0];
  localize(button, () => model[0] + '. ' + tr('Совместимо со стеклом от {value}', other[0]), undefined, 'aria-label');
  const pair = document.createElement('span');
  pair.className = 'latest-models';
  const device = document.createElement('span');
  device.className = 'latest-model';
  device.textContent = model[0];
  const alternative = document.createElement('span');
  alternative.className = 'latest-replacement';
  const arrow = document.createElement('span');
  arrow.className = 'latest-arrow';
  arrow.textContent = '→';
  alternative.append(arrow, other[0]);
  pair.append(device, alternative);
  button.append(pair, latestDeviceIcon(model[0]));
  button.addEventListener('click', event => openSearch(model[0], event.detail === 0));
  item.append(button);
  latestPairs.append(item);
 }
}
function label(text, className = '') {
 const node = document.createElement('td');
 node.textContent = text;
 node.className = className;
 return node;
}
function appendMatchNote(cell, text) {
 if (!text) return;
 const note = document.createElement('span');
 note.className = 'match-note';
 localize(note, () => text.split(' · ').map(part => tr(part)).join(' · '));
 cell.append(' ', note);
}
function replacementCell(name, codes) {
 const cell = label('', 'model');
 const button = document.createElement('button');
 button.type = 'button';
 button.className = 'copy-model';
 button.textContent = name;
 const confirmations = new Set(codes.map(code => sources[code][0].replace(/ (?:UV|5D)$/, ''))).size;
 localize(button, () => tr('Скопировать {value}', name)
  + (confirmations >= 2 ? '. ' + tr('Подтверждено в нескольких источниках') : ''), undefined, 'title', 'aria-label');
 button.classList.toggle('has-confirmations', confirmations >= 2);
 button.addEventListener('click', () => void copyModelName(name));
 cell.append(button);
 return cell;
}
function displayModel(model) {
 startActions.hidden = true;
 openedModel = model;
 const [name,id,,replacements] = model;
 const supplier = offlineData.supplier[id] || [];
 const total = replacements.length + supplier.length;
 const isMacBook = name.startsWith('MacBook');
 variants.hidden = true;
 searchControls.hidden = true;
 query.setAttribute('aria-expanded', 'false');
 query.removeAttribute('aria-activedescendant');
 results.hidden = total === 0;
 setReportOpen(false);
 localize(reportStatus, '');
 const prompt = new Option('', '', true, true);
 prompt.disabled = true;
 prompt.hidden = true;
 localize(prompt, 'Выберите модель или код стекла');
 reportDonor.replaceChildren(prompt);
 for (const donor of new Set([...supplier.map(([code]) => code), ...replacements.map(([phone]) => phone)])) {
  reportDonor.add(new Option(donor, donor));
 }
 empty.hidden = total !== 0;
 if (total === 0) {
  if (emptyIcon) emptyIcon.hidden = true;
  localize(byId('empty-title'), name);
  localize(empty.querySelector('.notice'), 'Подтверждённых замен от других моделей пока нет.');
  showStartActions(name);
 }
 byId('result-title').textContent = name;
 const count = () => countLabel(total, ['вариант', 'варианта', 'вариантов'], ['option', 'options']);
 localize(byId('result-count'), count);
 localize(statuses, () => name + '. ' + count());
 const content = document.createDocumentFragment();
 supplier.forEach(entry => content.append(supplierRow(entry, id, total === 1)));
 for (const [phone, kind, codes] of replacements) {
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  cell.append(buildLinks(codes));
  const modelCell = replacementCell(phone, codes);
  const kinds = kind.split(' / ').filter(value => value !== 'Сверить вырезы');
  if (isMacBook) appendMatchNote(modelCell, kinds.join(' · '));
  row.append(modelCell, cell);
  content.append(row);
 }
 const rowStep = Math.min(27, 540 / Math.max(1, total - 1));
 [...content.children].forEach((row,index) => {
  row.classList.add('result-enter');
  row.style.setProperty('--row-delay', `${(index * rowStep).toFixed(2)}ms`);
 });
 byId('rows').replaceChildren(content);
}
let current = [];
let currentMatches = [];
let highlighted = -1;
function syncHighlightedChoice() {
 const active = choices.children[highlighted];
 if (active) query.setAttribute('aria-activedescendant', active.id);
 else query.removeAttribute('aria-activedescendant');
 for (const button of choices.children) {
  button.classList.toggle('active', button === active);
  button.setAttribute('aria-selected', String(active ? button === active : button.dataset.selected === 'true'));
 }
}
function alignVersionSlider() {
 if (!versionSlider) return;
 const active = variants.hidden ? null : choices.querySelector('[data-selected="true"]');
 if (!active) {
  versionSlider.hidden = true;
  variants.classList.remove('has-slider');
  return;
 }
 versionSlider.classList.toggle('can-slide', !versionSlider.hidden);
 versionSlider.style.setProperty('--slider-x', `${active.offsetLeft}px`);
 versionSlider.style.setProperty('--slider-y', `${active.offsetTop}px`);
 versionSlider.style.setProperty('--slider-width', `${active.offsetWidth}px`);
 versionSlider.style.setProperty('--slider-height', `${active.offsetHeight}px`);
 versionSlider.hidden = false;
 variants.classList.add('has-slider');
}
new ResizeObserver(alignVersionSlider).observe(choices);
function highlightMatch(button, name, key) {
 const tokens = name.split(/(\s+)/).map(text => ({text, match: normalize(text)}));
 const start = tokens.map(token => token.match).join('').indexOf(key);
 if (!key || start < 0) {
  button.textContent = name;
  return;
 }
 let cursor = 0;
 for (const {text, match} of tokens) {
  const first = Math.max(0, start - cursor);
  const last = Math.min(match.length, start + key.length - cursor);
  cursor += match.length;
  if (first >= last) {
   button.append(text);
   continue;
  }
  const emphasis = document.createElement('strong');
  if (match.length === text.length) {
   emphasis.textContent = text.slice(first, last);
   button.append(text.slice(0, first), emphasis, text.slice(last));
  } else {
   emphasis.textContent = text;
   button.append(emphasis);
  }
 }
}
function showChoices(possible, selected = null, animate = false) {
 const next = possible.slice(0,18);
 currentMatches = possible;
 const family = modelFamily(next[0]);
 variants.classList.toggle('is-segmented', next.length > 1 && possible.every(model => modelFamily(model) === family));
 const sameList = next.length === current.length && next.every((model,index) => model === current[index]);
 current = next;
 if (!sameList) {
  choices.replaceChildren();
  const key = normalize(query.value);
  for (const [index, model] of current.entries()) {
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'candidate';
   button.id = 'model-choice-' + index;
   button.tabIndex = -1;
   button.setAttribute('role', 'option');
   highlightMatch(button, model[0], key);
   button.addEventListener('click', () => choose(model));
   choices.append(button);
  }
 }
 [...choices.children].forEach((button,index) => {
  button.dataset.selected = String(current[index] === selected);
 });
 localize(byId('choice-count'), possible.length > current.length ? 'Первые 18 из {value}' : '', possible.length);
 variants.hidden = searchControls.hidden = false;
 query.setAttribute('aria-expanded', 'true');
 syncHighlightedChoice();
 searchControls.classList.toggle('suggestions-enter', animate);
 alignVersionSlider();
}
function choose(model) {
 const available = currentMatches;
 highlighted = -1;
 clear.disabled = false;
 displayModel(model);
 rememberModel(model);
 if (available.length > 1) showChoices(available, model);
 else query.value = model[0];
}
function modelFamily([name, id, aliases]) {
 if (/^(Apple iPad|MacBook)\b/.test(name)) return normalize(name.replace(/\s+\([^)]*\)$/, ''));
 const withoutSize = normalize(name.replace(/\s+\d+(?:\.\d+)?$/, ''));
 const familyId = aliases.includes(withoutSize) ? withoutSize : id;
 return familyId.replace(/(\d)[a-z]?(?:pro(?:max|mini)?|ultra|plus|max|mini|lite|premium|youth|explorer|turbo|vip|power|edge|play|fold|fe|se)?\+?(?:[45]g)?(?:global|eu|china|india)?$/, '$1');
}
function familyChoices(model) {
 const id = model[1];
 const family = modelFamily(model);
 const radioFamily = id.replace(/(?:4g|5g)(global|eu|china|india)?$/, '');
 const hasRadioFamily = radioFamily !== id && model[2].includes(radioFamily);
 return models.filter(candidate =>
  modelFamily(candidate) === family || (hasRadioFamily && candidate[2].includes(radioFamily)));
}
function displayMatch(model, animate) {
 displayModel(model);
 const related = familyChoices(model);
 if (related.length > 1) showChoices(related, model, animate);
}
let layoutAnimation;
function positionSearch(atStart) {
 if (rootElement.classList.contains('at-start') === atStart) return;
 if (demo || reducedMotion.matches || window.scrollY > 0 || !searchLayout?.animate) {
  layoutAnimation?.cancel();
  rootElement.classList.toggle('at-start', atStart);
  return;
 }
 // Take the current on-screen position so reversing a transition starts where it left off.
 const previousTop = searchStage.getBoundingClientRect().top;
 layoutAnimation?.cancel();
 rootElement.classList.toggle('at-start', atStart);
 const offset = previousTop - searchStage.getBoundingClientRect().top;
 if (Math.abs(offset) < 1) return;
 layoutAnimation = searchLayout.animate(
  [{transform: `translateY(${offset}px)`}, {transform: 'translateY(0)'}],
  {duration: 380, easing: 'cubic-bezier(.28,.65,.26,1)'}
 );
}
reducedMotion.addEventListener('change', () => layoutAnimation?.cancel());
function update() {
 const animateSuggestions = searchControls.hidden;
 clear.hidden = query.value.length === 0;
 searchControls.hidden = true;
 const key = normalize(query.value);
 positionSearch(!demo && !key);
 if (quickSearch) quickSearch.hidden = demo || Boolean(key);
 if (latestAdditions) latestAdditions.hidden = demo || Boolean(key) || !latestPairs.childElementCount;
 if (typoOptions) {
  typoOptions.hidden = true;
  typoOptions.replaceChildren();
 }
 if (startActions) startActions.hidden = true;
 openedModel = null;
 current = [];
 currentMatches = [];
 highlighted = -1;
 choices.replaceChildren();
 query.setAttribute('aria-expanded', 'false');
 syncHighlightedChoice();
 results.hidden = variants.hidden = empty.hidden = true;
 alignVersionSlider();
 localize(statuses, '');
 if (!key) return showStartActions('', true);
 const fullMatch = models.find(model => model[1] === key) || canonicalNames.get(key);
 if (fullMatch) return displayMatch(fullMatch, animateSuggestions);
 const exactAliases = [];
 const partialAliases = [];
 for (const model of models) {
  const aliases = model[2];
  if (aliases.includes(key)) exactAliases.push(model);
  else if (aliases.some(alias => alias.includes(key))) partialAliases.push(model);
 }
 let possible = exactAliases.length && !/^\d/.test(key)
  ? exactAliases
  : [...exactAliases, ...partialAliases];
 if (possible.length === 1) return displayMatch(possible[0], animateSuggestions);
 if (possible === exactAliases && exactAliases.length > 1) {
  const family = modelFamily(exactAliases[0]);
  if (exactAliases.every(model => modelFamily(model) === family)) {
   possible = familyChoices(exactAliases[0]);
  }
 }
 if (!possible.length) {
  empty.hidden = false;
  if (emptyIcon) emptyIcon.hidden = false;
  localize(byId('empty-title'), 'Модель не найдена');
  localize(empty.querySelector('.notice'), 'Проверьте написание или введите более короткое название.');
  offerCorrections(key);
  localize(statuses, 'Модель не найдена');
  showStartActions(query.value.trim().slice(0,100));
  return;
 }
 showChoices(possible, null, animateSuggestions);
 localize(statuses, () => countLabel(possible.length, ['совпадение', 'совпадения', 'совпадений'], ['result', 'results'])
  + '. ' + tr('Уточните модель.'));
}
query.addEventListener('input',update);
query.addEventListener('change', () => rememberModel(openedModel));
quickSearch?.addEventListener('click', event => {
 const button = event.target.closest('button');
 if (!button) return;
 openSearch(button.textContent, event.detail === 0);
});
clear.addEventListener('click',() => {
 rememberModel(openedModel);
 query.value = '';
 update();
 query.focus({preventScroll: true});
 if (!reducedMotion.matches) {
  glowRing.animate(
   [{ filter: 'none' }, { filter: 'saturate(1.35) brightness(1.06)', offset: .35 }, { filter: 'none' }],
   { duration: 260, easing: 'ease-out' }
  );
 }
});
query.form.addEventListener('submit', event => {
 event.preventDefault();
 if (highlighted >= 0) choose(current[highlighted]);
 else rememberModel(openedModel);
});
query.addEventListener('keydown', event => {
 if (event.key === 'Escape') {
  event.preventDefault();
  rememberModel(openedModel);
  query.value = '';
  update();
 }
 if (!current.length || !['ArrowDown','ArrowUp'].includes(event.key)) return;
 event.preventDefault();
 highlighted = highlighted < 0 && event.key === 'ArrowUp' ? current.length - 1
   : (highlighted + (event.key === 'ArrowDown' ? 1 : -1) + current.length) % current.length;
 syncHighlightedChoice();
});
loadStatus.hidden = true;
query.disabled = false;
query.value = demo ? 'Samsung A22' : '';
renderLatestPairs();
update();
const example = demo && exampleModels.find(model => model[1] === 'samsunga224g');
if (example) choose(example);
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let parallaxFrame = 0;
let pointerX = 0, pointerY = 0;
function moveBackground(x, y) {
 pointerX = x;
 pointerY = y;
 if (parallaxFrame) return;
 parallaxFrame = requestAnimationFrame(() => {
  rootElement.style.setProperty('--pointer-x', `${pointerX}px`);
  rootElement.style.setProperty('--pointer-y', `${pointerY}px`);
  parallaxFrame = 0;
 });
}
window.addEventListener('pointermove', event => {
 if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
 moveBackground((event.clientX / innerWidth - .5) * 14, (event.clientY / innerHeight - .5) * 14);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => moveBackground(0, 0));

if ('serviceWorker' in navigator) {
 navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(error => {
  console.warn('Offline mode is unavailable', error);
 });
}
