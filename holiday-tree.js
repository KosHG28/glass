const holidayTree = document.getElementById('holiday-tree');
const treeCanvas = document.getElementById('holiday-tree-canvas');
const treeContext = treeCanvas.getContext('2d');
const holidayGreeting = document.getElementById('holiday-greeting');
const treeInSideGutter = window.matchMedia('(min-width: 1220px)');
const greetings = ['С Новым годом!', 'Happy New Year!', '¡Feliz Año Nuevo!', 'Bonne année !', 'Frohes neues Jahr!'];
const shuffleGlyphs = '·+✦×*';
const treeWidth = 180;
const treeHeight = 184;
const dotSpacing = 3;
const shadeWidth = Math.ceil(treeWidth / dotSpacing) - 1;
const shadeHeight = Math.ceil((treeHeight - 2) / dotSpacing);
const shadeCanvas = document.createElement('canvas');
shadeCanvas.width = shadeWidth;
shadeCanvas.height = shadeHeight;
const shadeContext = shadeCanvas.getContext('2d', {willReadFrequently: true});
shadeContext.setTransform(1 / dotSpacing, 0, 0, 1 / dotSpacing, -.5, -1 / 6);
const shades = Array.from({length: 32}, (_, i) => `rgb(${i * 8 + 7} ${i * 8 + 7} ${i * 8 + 7})`);
const vertices = [];
const surfaces = [];
const sectors = 48;
let treeStartedAt;
let treeDrawnAt = -Infinity;

function addTier(top, height, radius, offset, trunk = false) {
 const first = vertices.length;
 const rings = trunk ? 1 : 7;
 for (let ring = 0; ring <= rings; ring++) {
  const t = ring / rings;
  for (let sector = 0; sector < sectors; sector++) {
   const angle = sector / sectors * Math.PI * 2;
   const folds = .6 * Math.cos(angle * 5 + offset) + .4 * Math.sin(angle * 9 + offset);
   const width = trunk ? radius : radius * (.025 + .975 * t ** 1.17) * (1 + folds * .13);
   const y = top + t * height + (trunk ? 0 : t ** 1.8 * (folds * 6 - 4 * Math.cos(angle * 3 + offset)));
   vertices.push({x: width * Math.cos(angle), y, z: width * Math.sin(angle)});
   if (ring === 0) continue;
   const lower = first + ring * sectors;
   const next = lower + (sector + 1) % sectors;
   const current = lower + sector;
   surfaces.push({corners: [current - sectors, next - sectors, next, current], angle, folds, t, offset, trunk});
  }
 }
}

addTier(43, 23, 8, 0, true);
addTier(-17, 69, 65, 1.8);
addTier(-43, 55, 51, 3.4);
addTier(-65, 42, 37, .1);
treeContext?.scale(2, 2);

function drawShadedTree(elapsed) {
 const phase = elapsed / 10000 * Math.PI * 2;
 const yaw = -.23 + .66 * Math.sin(phase - .3);
 const tilt = .16 + .10 * Math.cos(phase + .3);
 const zoom = .98 - .10 * Math.cos(phase);
 const sinYaw = Math.sin(yaw);
 const cosYaw = Math.cos(yaw);
 const sinTilt = Math.sin(tilt);
 const cosTilt = Math.cos(tilt);
 function project({x, y, z}) {
  const across = x * cosYaw + z * sinYaw;
  const depth = z * cosYaw - x * sinYaw;
  const cameraZ = depth * cosTilt - y * sinTilt;
  const scale = zoom * 245 / (245 - cameraZ);
  return {x: 90 + across * scale, y: 94 + (y * cosTilt + depth * sinTilt) * scale, z: cameraZ};
 }

 const projected = vertices.map(project);
 const visible = [];
 for (const surface of surfaces) {
  const [ia, ib, ic, id] = surface.corners;
  const a = projected[ia];
  const b = projected[ib];
  const c = projected[ic];
  const d = projected[id];
  // The winding switches on the far side of the tree.
  if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) >= 0) continue;
  visible.push({surface, a, b, c, d, depth: (a.z + b.z + c.z + d.z) / 4});
 }
 visible.sort((a, b) => a.depth - b.depth);

 shadeContext.save();
 shadeContext.resetTransform();
 shadeContext.clearRect(0, 0, shadeWidth, shadeHeight);
 shadeContext.restore();
 const lightAngle = .72 + .75 * Math.sin(phase);
 for (const {surface, a, b, c, d} of visible) {
  const {angle, folds, t, offset, trunk} = surface;
  const lit = Math.sin(angle + lightAngle);
  const ripple = Math.sin(angle * 4 + t * 6 + offset - phase);
  const shade = trunk ? 17 + 10 * lit : 17 + 8 * lit + 5 * folds + 9 * ripple;
  shadeContext.fillStyle = shades[Math.max(2, Math.min(31, Math.round(shade)))];
  shadeContext.beginPath();
  shadeContext.moveTo(a.x, a.y);
  shadeContext.lineTo(b.x, b.y);
  shadeContext.lineTo(c.x, c.y);
  shadeContext.lineTo(d.x, d.y);
  shadeContext.closePath();
  shadeContext.fill();
 }

 const star = project({x: 0, y: -73, z: 0});
 shadeContext.beginPath();
 for (let point = 0; point < 10; point++) {
  const angle = point * Math.PI / 5 - Math.PI / 2;
  const radius = (point % 2 === 0 ? 10 : 4.7) * zoom;
  shadeContext.lineTo(star.x + radius * Math.cos(angle), star.y + radius * Math.sin(angle));
 }
 shadeContext.closePath();
 shadeContext.fillStyle = shades[29];
 shadeContext.fill();
 return shadeContext.getImageData(0, 0, shadeWidth, shadeHeight).data;
}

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
 if (!still && timestamp - treeDrawnAt < 30) return;
 treeDrawnAt = timestamp;
 treeStartedAt ??= timestamp;
 const elapsed = still ? 0 : timestamp - treeStartedAt;
 const cardText = greetingAt(elapsed);
 if (holidayGreeting.textContent !== cardText) holidayGreeting.textContent = cardText;

 const dark = root.dataset.theme === 'dark';
 const colors = dark
  ? ['rgba(221,224,234,.36)', 'rgba(242,243,249,.63)', 'rgba(248,249,252,.87)', '#fcfcff']
  : ['rgba(63,73,93,.33)', 'rgba(54,63,82,.57)', 'rgba(45,53,70,.79)', '#282f3e'];
 const pixels = drawShadedTree(elapsed);
 treeContext.clearRect(0, 0, treeWidth, treeHeight);
 treeContext.lineCap = 'round';
 const paths = colors.map(() => new Path2D());
 for (let row = 0; row < shadeHeight; row++) {
  const y = row * dotSpacing + 2;
  for (let column = 0; column < shadeWidth; column++) {
   const x = (column + 1) * dotSpacing;
   const pixel = (row * shadeWidth + column) * 4;
   if (pixels[pixel + 3] < 105) continue;
   const brightness = pixels[pixel] * (pixels[pixel + 3] / 255);
   if (brightness < 58) continue;
   const pass = Math.min(3, Math.floor((brightness - 58) / 49));
   if (pass === 0 && (x + y) % 2 === 0) continue;
   const size = .19 + pass * .39;
   const path = paths[pass];
   path.moveTo(x - size, y - size);
   path.lineTo(x + size, y + size);
   path.moveTo(x + size, y - size);
   path.lineTo(x - size, y + size);
  }
 }
 for (let pass = 0; pass < colors.length; pass++) {
  treeContext.strokeStyle = colors[pass];
  treeContext.lineWidth = pass === 3 ? 1 : .79;
  treeContext.stroke(paths[pass]);
 }
}
