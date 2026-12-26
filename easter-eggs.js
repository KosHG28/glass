import {localize} from './preferences.js?v=23';

const seasonalEffects = {
 spring: {icon: '🥚', label: 'Весеннее яйцо', particles: 0, duration: 2300},
 summer: {icon: '✦', label: 'Летние светлячки', particles: 10, duration: 0},
 autumn: {icon: '🍂', label: 'Осенние листья', particles: 12, duration: 5200}
};

function getSeasonalEffect() {
 const month = new Date().getMonth();
 if (month >= 2 && month <= 4) return 'spring';
 if (month >= 5 && month <= 7 && document.documentElement.dataset.theme === 'dark') return 'summer';
 if (month >= 8 && month <= 10) return 'autumn';
 return '';
}

export function createEasterEggs(counter, reducedMotion, demo) {
 const trigger = document.getElementById('seasonal-egg-toggle');
 const scene = document.getElementById('seasonal-scene');
 const particles = scene.querySelector('.seasonal-particles');
 const engraving = document.getElementById('glass-engraving');
 const penguin = document.getElementById('penguin-scene');
 let effectKey = '';
 let effectTimer;
 let engravingTimer;
 let midnightTimer;
 let tapCount = 0;
 let lastTap = -Infinity;

 if (demo) {
  counter.disabled = true;
  return () => false;
 }

 function hideSeasonalScene() {
  clearTimeout(effectTimer);
  scene.hidden = true;
  particles.replaceChildren();
  if (effectKey === 'summer') trigger.setAttribute('aria-pressed', 'false');
 }

 function syncSeasonalTrigger() {
  const next = getSeasonalEffect();
  if (effectKey === next) return;
  hideSeasonalScene();
  effectKey = next;
  trigger.hidden = !next;
  trigger.removeAttribute('aria-pressed');
  if (!next) return;
  const effect = seasonalEffects[next];
  trigger.firstElementChild.textContent = effect.icon;
  localize(trigger, effect.label, undefined, 'aria-label', 'title');
  if (next === 'summer') trigger.setAttribute('aria-pressed', 'false');
 }

 function scheduleSeasonCheck() {
  syncSeasonalTrigger();
  clearTimeout(midnightTimer);
  const midnight = new Date();
  midnight.setHours(24, 0, 1, 0);
  midnightTimer = setTimeout(scheduleSeasonCheck, midnight - Date.now());
 }

 trigger.addEventListener('click', () => {
  syncSeasonalTrigger();
  if (!effectKey) return;
  const wasVisible = !scene.hidden;
  hideSeasonalScene();
  if (effectKey === 'summer' && wasVisible) return;
  const effect = seasonalEffects[effectKey];
  scene.dataset.effect = effectKey;
  for (let index = 0; index < effect.particles; index++) {
   const particle = document.createElement('span');
   particle.textContent = effectKey === 'autumn' ? (index % 2 ? '🍁' : '🍂') : '';
   const x = 6 + (index * 17) % 87;
   particle.style.setProperty('--particle-x', `${x}%`);
   particle.style.setProperty('--particle-travel', `calc(${100 - x}vw - clamp(24px, 8vw, 100px) - 22px)`);
   particle.style.setProperty('--particle-y', `${9 + (index * 29) % 78}%`);
   particle.style.setProperty('--particle-delay', `${index * .12}s`);
   particle.style.setProperty('--particle-time', `${5 + index % 4}s`);
   particles.append(particle);
  }
  scene.hidden = false;
  if (effect.duration) effectTimer = setTimeout(hideSeasonalScene, effect.duration);
  else trigger.setAttribute('aria-pressed', 'true');
 });

 const root = document.documentElement;
 const themeObserver = new MutationObserver(syncSeasonalTrigger);
 themeObserver.observe(root, {attributes: true, attributeFilter: ['data-theme']});
 document.addEventListener('visibilitychange', () => {
  scene.classList.toggle('is-paused', document.hidden);
  if (!document.hidden) scheduleSeasonCheck();
 });
 scheduleSeasonCheck();

 counter.addEventListener('click', () => {
  const now = performance.now();
  tapCount = now - lastTap > 620 ? 1 : tapCount + 1;
  lastTap = now;
  if (tapCount !== 3) return;
  tapCount = 0;
  clearTimeout(engravingTimer);
  engraving.hidden = false;
  if (!reducedMotion.matches) {
   const shine = engraving.querySelector('span');
   for (const animation of shine.getAnimations()) animation.cancel();
   shine.animate([{opacity: 0}, {opacity: 1, offset: .25}, {opacity: 1, offset: .8}, {opacity: 0}],
    {duration: 1550, easing: 'ease-out'});
  }
  engravingTimer = setTimeout(() => { engraving.hidden = true; }, 1550);
 });

 return value => {
  const visible = ['пингвин', 'penguin'].includes(value.trim().toLowerCase());
  penguin.hidden = !visible;
  return visible;
 };
}
