const holidayTree = document.getElementById('holiday-tree');
const treeCanvas = document.getElementById('holiday-tree-canvas');
const treeContext = treeCanvas.getContext('2d');
const holidayGreeting = document.getElementById('holiday-greeting');
const treeInSideGutter = window.matchMedia('(min-width: 1220px)');
const greetings = ['С Новым годом!', 'Happy New Year!', '¡Feliz Año Nuevo!', 'Bonne année !', 'Frohes neues Jahr!'];
const shuffleGlyphs = '·+✦×*';
const treeTiers = [[26, 82, 43], [54, 117, 61], [83, 153, 82]];
const treePoints = [];
let treeStartedAt;
let treeDrawnAt = -Infinity;

for (let y = 8; y <= 174; y += 4) {
 for (let x = 10; x <= 170; x += 4) {
  const side = Math.abs(x - 90);
  const star = y <= 25 && side <= 10 && (side < 3 || Math.abs(y - 16) < 3 || Math.abs(side - Math.abs(y - 16)) < 2);
  const trunk = y >= 145 && side <= 9;
  const branch = treeTiers.some(([top, bottom, width]) => {
   const rim = bottom - 4 + 4 * Math.sin(x / 8 + top);
   return y >= top && y <= rim && side <= (y - top) / (bottom - top) * width;
  });
  if (star || trunk || branch) treePoints.push({x, y, star});
 }
}
treeContext?.scale(2, 2);

export function showHolidayTree(visible) {
 holidayTree.hidden = !visible;
 treeStartedAt = undefined;
 treeDrawnAt = -Infinity;
}

function greetingAt(elapsed) {
 const step = 4300;
 const which = (document.documentElement.lang === 'en' ? 1 : 0) + Math.floor(elapsed / step);
 const next = greetings[which % greetings.length];
 const position = elapsed % step;
 if (position >= 620 || elapsed < step) return next;
 const previous = greetings[(which - 1) % greetings.length];
 const length = Math.max(previous.length, next.length);
 const progress = position / 620;
 return Array.from({length}, (_, index) => {
  if (progress >= (index + 1) / length) return next[index] || '';
  if (previous[index] === ' ' || next[index] === ' ') return ' ';
  return shuffleGlyphs[(Math.floor(position / 45) + index * 3) % shuffleGlyphs.length];
 }).join('');
}

export function drawHolidayTree(timestamp, still = false) {
 const root = document.documentElement;
 if (!treeContext || holidayTree.hidden || (!treeInSideGutter.matches && !root.classList.contains('at-start'))) return;
 if (!still && timestamp - treeDrawnAt < 40) return;
 treeDrawnAt = timestamp;
 treeStartedAt ??= timestamp;
 const elapsed = still ? 0 : timestamp - treeStartedAt;
 const cardText = greetingAt(elapsed);
 if (holidayGreeting.textContent !== cardText) holidayGreeting.textContent = cardText;

 const dark = root.dataset.theme === 'dark';
 const colors = dark
  ? ['rgba(202,204,238,.36)', 'rgba(230,232,252,.69)', 'rgba(253,246,254,.89)', '#ffe5ae']
  : ['rgba(87,104,143,.34)', 'rgba(75,90,128,.66)', 'rgba(64,76,108,.88)', '#98642f'];
 const phase = elapsed / 540;
 treeContext.clearRect(0, 0, 180, 184);
 for (let pass = 0; pass < colors.length; pass++) {
  treeContext.beginPath();
  for (const point of treePoints) {
   const {x, y, star} = point;
   const wave = Math.sin(y / 12 - phase + Math.sin(x / 27) * 1.2);
   const grain = Math.sin(x * 1.7 + y * 1.1 + phase * .8);
   const light = star ? 3 : (wave + grain * .46 > .42 ? 2 : wave < -.53 ? 0 : 1);
   if (light !== pass) continue;
   const bend = still ? 0 : 2.4 * Math.sin(y / 15 - phase) * (y / 184);
   const px = x + bend;
   const py = y + (still ? 0 : Math.sin(x / 20 + phase) * (star ? .25 : .72));
   const size = pass === 0 ? .57 : pass === 1 ? .9 : 1.28;
   treeContext.moveTo(px - size, py);
   treeContext.lineTo(px + size, py);
   treeContext.moveTo(px, py - size);
   treeContext.lineTo(px, py + size);
  }
  treeContext.strokeStyle = colors[pass];
  treeContext.lineWidth = pass === 3 ? 1.13 : .85;
  treeContext.lineCap = 'round';
  treeContext.stroke();
 }
}
