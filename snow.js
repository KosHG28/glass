import {showHolidayTree, drawHolidayTree} from './holiday-tree.js?v=17';

const snowToggle = document.getElementById('snow-toggle');
const snowCanvas = document.getElementById('snow-canvas');
const snowContext = snowCanvas.getContext('2d', {alpha: true});
const snowMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const snowPreference = 'glass-catalog:holiday-snow';
const snowDepths = [0.50, 0.72, 0.94];
const snowShapes = Array.from({length: 8}, (_, orientation) =>
 Array.from({length: 6}, (_, arm) => {
  const angle = (arm + orientation / 8) * Math.PI / 3;
  return [Math.cos(angle), Math.sin(angle)];
 })
);
let snowEnabled = false;
let snowFrame = 0;
let seasonCheck;
let lastSnowFrame = 0;
let snowWidth = 0;
let snowHeight = 0;
let snowCap = 0;
let snowDrifts = [];
let snowLimits = [];
let snowflakes = [];
let snowFill;

try { snowEnabled = localStorage.getItem(snowPreference) === 'on'; } catch {}

function isSnowSeason(date = new Date()) {
 const month = date.getMonth();
 return (month === 11 && date.getDate() >= 20) || (month === 0 && date.getDate() <= 10);
}

function newSnowflake(startOnScreen) {
 const layer = Math.floor(Math.random() * snowDepths.length);
 const depth = snowDepths[layer];
 return {
  layer, x: Math.random() * snowWidth, y: startOnScreen ? Math.random() * snowHeight : -8 - Math.random() * 36,
  radius: 2.3 + (1.5 + Math.random() * 3.4) * depth,
  spokes: snowShapes[Math.floor(Math.random() * snowShapes.length)],
  speed: 30 + 79 * depth + Math.random() * 58,
  side: 9 + Math.random() * 25,
  phase: Math.random() * Math.PI * 2
 };
}

function prepareSnowColors() {
 const dark = document.documentElement.dataset.theme === 'dark';
 snowFill = snowContext.createLinearGradient(0, snowHeight - snowCap - 8, 0, snowHeight);
 snowFill.addColorStop(0, dark ? 'rgba(190,204,232,.23)' : 'rgba(255,255,255,.92)');
 snowFill.addColorStop(1, dark ? 'rgba(136,155,194,.39)' : 'rgba(235,243,253,.97)');
}

function sizeSnow() {
 if (snowCanvas.hidden || !snowCanvas.clientWidth || !snowCanvas.clientHeight) return;
 const previous = snowDrifts;
 snowWidth = snowCanvas.clientWidth;
 snowHeight = snowCanvas.clientHeight;
 const density = Math.min(window.devicePixelRatio || 1, 2);
 snowCanvas.width = Math.round(snowWidth * density);
 snowCanvas.height = Math.round(snowHeight * density);
 snowContext.setTransform(density, 0, 0, density, 0, 0);
 snowCap = Math.min(68, snowHeight * .11);
 const bins = Math.max(8, Math.ceil(snowWidth / 18));
 snowLimits = Array.from({length: bins}, (_, i) => snowCap
  * (.70 + .18 * Math.sin(i * .39) + .12 * Math.sin(i * .14 + 1.6)));
 snowDrifts = snowLimits.map((limit, i) => Math.min(limit, previous[Math.floor(i * previous.length / bins)] || 0));
 const count = Math.min(330, Math.max(145, Math.round(snowWidth * snowHeight / 3400)));
 snowflakes = Array.from({length: count}, () => newSnowflake(true));
 prepareSnowColors();
 if (snowMotion.matches) {
  snowDrifts = snowDrifts.map((_, i) => 6 + (5 + 6 * Math.sin(i / 4)) ** 2 * .18);
  drawSnow();
  drawHolidayTree(0, true);
 }
}

function driftIndex(x) {
 return Math.min(snowDrifts.length - 1, Math.max(0, Math.floor(x / snowWidth * snowDrifts.length)));
}

function settleSnow(flake) {
 const bin = driftIndex(flake.x);
 const gain = .9 + (flake.radius - 2.3) * .68;
 for (let i = Math.max(0, bin - 1); i <= Math.min(bin + 1, snowDrifts.length - 1); i++) {
  snowDrifts[i] = Math.min(snowLimits[i], snowDrifts[i] + gain * (i === bin ? 1 : .35));
 }
}

function drawSnow() {
 const dark = document.documentElement.dataset.theme === 'dark';
 snowContext.clearRect(0, 0, snowWidth, snowHeight);
 snowContext.lineCap = 'round';
 for (const [layer, opacity] of snowDepths.entries()) {
  snowContext.beginPath();
  for (const flake of snowflakes) {
   if (flake.layer !== layer) continue;
   const {x, y, radius} = flake;
   for (const [dx, dy] of flake.spokes) {
    const tipX = radius * dx;
    const tipY = radius * dy;
    snowContext.moveTo(x, y);
    snowContext.lineTo(x + tipX, y + tipY);
    snowContext.moveTo(x + .82 * tipX - .25 * tipY, y + .82 * tipY + .25 * tipX);
    snowContext.lineTo(x + .49 * tipX, y + .49 * tipY);
    snowContext.lineTo(x + .82 * tipX + .25 * tipY, y + .82 * tipY - .25 * tipX);
   }
  }
  snowContext.lineWidth = .85 + layer * .13;
  snowContext.strokeStyle = dark ? `rgba(245,248,255,${opacity})` : `rgba(69,89,116,${opacity * .83})`;
  snowContext.stroke();
 }

 if (!snowDrifts.some(depth => depth > 0)) return;
 const span = snowWidth / (snowDrifts.length - 1);
 const edge = i => snowHeight - snowDrifts[i];
 snowContext.beginPath();
 snowContext.moveTo(0, edge(0));
 snowContext.lineTo(.5 * span, (edge(0) + edge(1)) / 2);
 for (let i = 1; i < snowDrifts.length - 1; i++) {
  snowContext.quadraticCurveTo(i * span, edge(i), (i + .5) * span, (edge(i) + edge(i + 1)) / 2);
 }
 snowContext.lineTo(snowWidth, edge(snowDrifts.length - 1));
 snowContext.strokeStyle = dark ? 'rgba(203,217,243,.33)' : 'rgba(143,174,208,.42)';
 snowContext.lineWidth = 1;
 snowContext.stroke();
 snowContext.lineTo(snowWidth, snowHeight);
 snowContext.lineTo(0, snowHeight);
 snowContext.closePath();
 snowContext.fillStyle = snowFill;
 snowContext.fill();
}

function animateSnow(timestamp) {
 const step = lastSnowFrame ? Math.min((timestamp - lastSnowFrame) / 1000, .04) : 0;
 lastSnowFrame = timestamp;
 const wind = 19 + 21 * Math.sin(timestamp / 2700);
 for (const [i, flake] of snowflakes.entries()) {
  flake.phase += step * (1.1 + flake.layer * .24);
  flake.x += step * (wind + Math.sin(flake.phase) * flake.side);
  flake.y += step * flake.speed;
  if (flake.x > snowWidth + 8) flake.x = -8;
  if (flake.x < -8) flake.x = snowWidth + 8;
  if (flake.y + flake.radius < snowHeight - snowDrifts[driftIndex(flake.x)]) continue;
  settleSnow(flake);
  snowflakes[i] = newSnowflake(false);
 }
 drawSnow();
 drawHolidayTree(timestamp);
 snowFrame = requestAnimationFrame(animateSnow);
}

function syncSnow() {
 if (!snowContext) return;
 const available = isSnowSeason();
 const active = available && snowEnabled;
 snowToggle.hidden = !available;
 snowToggle.setAttribute('aria-pressed', String(active));
 if (snowCanvas.hidden === !active) return;
 cancelAnimationFrame(snowFrame);
 snowCanvas.hidden = !active;
 showHolidayTree(active);
 if (active) {
  lastSnowFrame = 0;
  snowDrifts = [];
  sizeSnow();
  if (!snowMotion.matches) snowFrame = requestAnimationFrame(animateSnow);
 }
}

if (snowContext) {
 snowToggle.addEventListener('click', () => {
  if (!isSnowSeason()) return;
  snowEnabled = !snowEnabled;
  try { localStorage.setItem(snowPreference, snowEnabled ? 'on' : 'off'); } catch {}
  syncSnow();
 });
 window.addEventListener('resize', sizeSnow);
 snowMotion.addEventListener('change', () => {
  if (snowCanvas.hidden) return;
  cancelAnimationFrame(snowFrame);
  showHolidayTree(true);
  lastSnowFrame = 0;
  snowDrifts = [];
  sizeSnow();
  if (!snowMotion.matches) snowFrame = requestAnimationFrame(animateSnow);
 });
 new MutationObserver(() => {
  if (snowCanvas.hidden) return;
  prepareSnowColors();
  if (snowMotion.matches) {
   drawSnow();
   drawHolidayTree(0, true);
  }
 }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'lang', 'class']});
 function checkSnowSeason() {
  syncSnow();
  clearTimeout(seasonCheck);
  const midnight = new Date();
  midnight.setHours(24, 0, 1, 0);
  seasonCheck = setTimeout(checkSnowSeason, midnight - Date.now());
 }
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkSnowSeason();
 });
 checkSnowSeason();
}
