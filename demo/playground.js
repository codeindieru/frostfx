import { ParticleSystem, SNOW_PRESETS } from '../dist/index.js';

const canvas = document.querySelector('#snow');
const scene = document.querySelector('#scene');
const winter = document.querySelector('#winter');
const background = document.querySelector('#background');
const play = document.querySelector('#play');
const presets = document.querySelectorAll('[data-preset]');
const inputs = document.querySelectorAll('input');

export const duration = 6;
export const snow = new ParticleSystem(canvas.getContext('2d'), {
  seed: 2026, lifetime: duration, loop: true,
});

function resize() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(scene.clientWidth * ratio);
  canvas.height = Math.round(scene.clientHeight * ratio);
  snow.setOptions({ pixelRatio: ratio });
  snow.renderAt();
}

function showPreset(name) {
  const options = SNOW_PRESETS[name];
  snow.setOptions({ ...options, lifetime: duration });
  for (const input of inputs) {
    input.value = options[input.id];
    input.previousElementSibling.value = input.value;
  }
  for (const button of presets) {
    button.setAttribute('aria-pressed', button.dataset.preset === name);
  }
  if (!snow.isRunning()) snow.renderAt();
}

for (const button of presets) {
  button.onclick = () => showPreset(button.dataset.preset);
}
for (const input of inputs) {
  input.oninput = () => {
    input.previousElementSibling.value = input.value;
    snow.setOptions({ [input.id]: input.valueAsNumber });
    if (!snow.isRunning()) snow.renderAt();
  };
}

background.onclick = () => {
  winter.hidden = !winter.hidden;
  background.setAttribute('aria-pressed', !winter.hidden);
};

function toggle(running) {
  if (running) snow.start();
  else snow.pause();
  play.textContent = running ? 'Pause' : 'Play';
}
play.onclick = () => toggle(!snow.isRunning());

resize();
new ResizeObserver(resize).observe(scene);
showPreset('regular');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
toggle(!reducedMotion.matches);
reducedMotion.onchange = () => toggle(!reducedMotion.matches);
