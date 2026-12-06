import { transportPlot } from './methods.js';

const preference = matchMedia('(prefers-reduced-motion: reduce)');
const globalMotion = document.querySelector('#motion');

function mountRoot() {
  const host = document.querySelector('#home-root-orbit');
  const controls = document.querySelector('#home-root-controls');
  const orientation = document.querySelector('#home-root-orientation');
  const angleInput = document.querySelector('#home-root-angle');
  const spin = document.querySelector('#home-root-spin');
  const status = document.querySelector('#home-root-status');
  const choices = [...controls.querySelectorAll('[data-root-choice]')];
  const poster = host.querySelector('.orbit-poster');
  const labels = {
    never: 'Never-retry · 8 exported axes',
    always: 'Always-retry · 554 exported axes',
    probabilistic: 'Probabilistic (RP .50) · 177 exported axes'
  };
  let orbit;
  let selected = 'always';
  let live = false;
  let wantsSpin = false;
  let visible = false;
  let frame = 0;
  let previous = 0;
  let angle = Number(angleInput.value);

  function move(now) {
    if (!previous) previous = now;
    const elapsed = Math.min(now - previous, 100);
    if (elapsed >= 32) {
      angle = ((angle + 180 + elapsed * .007) % 360) - 180;
      orbit.setAngle(angle);
      // Keep the visible slider in sync without announcing every rotation frame.
      angleInput.value = String(Math.round(angle));
      previous = now;
    }
    frame = requestAnimationFrame(move);
  }

  function sync() {
    const globallyPaused = globalMotion.getAttribute('aria-pressed') === 'true';
    spin.disabled = preference.matches || globallyPaused;
    spin.title = preference.matches ? 'Automatic rotation is disabled by reduced motion' :
      globallyPaused ? 'Resume motion to enable slow rotation' : '';
    const playing = wantsSpin && visible && live && !document.hidden &&
      !preference.matches && !globallyPaused;
    spin.setAttribute('aria-pressed', String(wantsSpin && !preference.matches));
    spin.textContent = wantsSpin && !preference.matches ? 'Stop rotation' : 'Slow rotation';
    if (playing && !frame) {
      previous = 0;
      frame = requestAnimationFrame(move);
    } else if (!playing && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function show(key) {
    selected = key;
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.rootChoice === key)));
    status.textContent = labels[key];
    if (orbit) orbit.show(key);
    else {
      poster.src = 'assets/comparative/root-' + key + '-standalone.png';
      poster.alt = labels[key] + ' · saved projection';
    }
  }

  controls.hidden = false;
  choices.forEach(button => button.addEventListener('click', () => show(button.dataset.rootChoice)));
  angleInput.addEventListener('input', () => {
    wantsSpin = false;
    angle = Number(angleInput.value);
    orbit?.setAngle(angle);
    sync();
  });
  spin.addEventListener('click', () => {
    wantsSpin = !wantsSpin;
    sync();
  });
  preference.addEventListener('change', () => {
    if (preference.matches) wantsSpin = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(globalMotion, {attributes:true, attributeFilter:['aria-pressed']});
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(host);

  const load = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    load.disconnect();
    try {
      const {rootOrbit} = await import('./root-view.js');
      orbit = rootOrbit(host, (message, available) => {
        live = available;
        orientation.hidden = !available;
        status.textContent = available ? message : labels[selected] + ' · saved projection';
        sync();
      });
      orbit.setAngle(angle);
      show(selected);
    } catch {
      status.textContent = labels[selected] + ' · saved projection';
    }
  }, {rootMargin:'240px'});
  load.observe(host);
}

function mountCtx() {
  const figure = document.querySelector('#ctx-image');
  const slider = document.querySelector('#ctx-blend');
  const value = document.querySelector('#ctx-blend-value');
  const buttons = [...document.querySelectorAll('[data-ctx-view]')];

  function blend(amount) {
    slider.value = String(amount);
    slider.setAttribute('aria-valuetext', amount + '% saved segmentation');
    figure.style.setProperty('--mask-opacity', String(amount / 100));
    value.textContent = amount + '%';
    buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.ctxView) === amount)));
  }
  buttons.forEach(button => button.addEventListener('click', () => blend(Number(button.dataset.ctxView))));
  slider.addEventListener('input', () => blend(Number(slider.value)));
  document.querySelector('#ctx-controls').hidden = false;
  blend(0);
}

mountRoot();
transportPlot(document.querySelector('#home-math-control'));
mountCtx();
