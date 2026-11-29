/*
 * The lead illustration: drag an action chunk through the flow and back.
 *
 * The chunk tracks the pointer 1:1 from wherever it was grabbed, resists softly
 * past either end, and on release is thrown to the resting point its momentum
 * was heading for. Every animation is a spring that starts from the value and
 * velocity on screen, so the chunk can be caught and reversed mid-flight.
 *
 * Positions are kept in training order (0 = action chunk, 1 = Gaussian latent).
 * On screen that axis runs right to left, matching the architecture figure:
 * noise on the left, actions on the right, sampling reading left to right.
 */
import { Spring } from './spring.js';
import { BLOCKS, RESTS, STAGE_NAMES, plotX, plotY } from './flow-geometry.js';
import { H, FIRST_SEED, createFlow, noise } from './toyflow.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const lerp = (a, b, t) => a + (b - a) * t;

/* The further past the end, the less the chunk follows. */
const rubberband = (overshoot, dimension = 64, constant = 0.55) =>
  (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));

/* Where a flick would come to rest, as scroll deceleration would carry it. */
const project = (velocity, rate = 0.998) => ((velocity / 1000) * rate) / (1 - rate);

const SYMBOLS = [
  ['Â', ''], ['X̃', ''], ['X', '(1)'], ['X', '(2)'], ['X', '(3)'], ['X', '(4)'], ['X', '(5)'], ['Z', ''],
];

function locate(p) {
  let stage = 0;
  for (let index = 0; index < BLOCKS.length; index++) {
    const { from, to } = BLOCKS[index];
    if (p >= to) { stage = index + 1; continue; }
    if (p > from) return { block: index, lambda: (p - from) / (to - from), stage: index };
    break;
  }
  return { block: -1, lambda: 0, stage };
}

const nearestRest = p => RESTS.reduce((best, rest, index) => (Math.abs(rest - p) < Math.abs(RESTS[best] - p) ? index : best), 0);

export function initFlow(root) {
  const panel = root.querySelector('.flow-panel');
  const stageEl = root.querySelector('.flow-stage');
  const rail = root.querySelector('.flow-rail');
  const card = root.querySelector('.flow-card');
  const plot = root.querySelector('.flow-plot');
  const line = plot.querySelector('polyline');
  const dots = Array.from(plot.querySelectorAll('circle'));
  const frames = Array.from(root.querySelectorAll('.flow-frame'));
  const symbol = root.querySelector('.flow-symbol');
  const gateLabel = root.querySelector('[data-flow-gate]');
  const context = root.querySelector('.flow-context');
  const radios = Array.from(root.querySelectorAll('input[name="flow-direction"]'));
  const resample = root.querySelector('[data-flow-resample]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const flow = createFlow();
  let seed = FIRST_SEED;
  let previous = flow.sample(noise(seed));
  let next = previous;
  let width = rail.getBoundingClientRect().width;
  let direction = -1; // -1 sampling (toward actions), +1 training (toward the latent)
  let goal = 0; // resting stage the chunk is heading for
  let touched = false;
  let painted = { symbol: -1, frame: -2, value: -1, x: 0 };
  let renderFrame = 0;
  let gesture = null;

  const requestRender = () => {
    if (!renderFrame) renderFrame = requestAnimationFrame(render);
  };
  const position = new Spring({ value: 0, response: 0.45, onUpdate: requestRender });
  const sequential = new Spring({ value: 1, response: 0.35, onUpdate: requestRender });
  const blend = new Spring({ value: 1, response: 0.5, onUpdate: requestRender });
  const lift = new Spring({ value: 0, response: 0.25, onUpdate: requestRender });
  const hintOffset = new Spring({ value: 0, response: 0.35, precision: 0.01, onUpdate: requestRender });

  /* Where the chunk's centre sits along the rail, in pixels from its left end. */
  const screenX = () => (1 - position.value) * width;

  const travel = (spring, target, options) => {
    if (reducedMotion.matches) spring.set(target);
    else spring.to(target, options);
  };

  /* A brief invitation along the drag axis, only while an idle reader is here.
   * Its separate spring leaves the plotted values and slider state untouched. */
  let hovered = false;
  let visible = false;
  let discovered = false;
  let hintCount = 0;
  let idleTimer;
  let returnTimer;
  let finishTimer;
  const canHint = () => hovered && visible && !document.hidden && root.isConnected
    && !reducedMotion.matches && !discovered && !gesture && !card.matches(':focus-visible') && hintCount < 2;

  function cancelHint(capture = false) {
    clearTimeout(idleTimer);
    clearTimeout(returnTimer);
    clearTimeout(finishTimer);
    card.removeAttribute('data-hinting');
    if (capture) {
      // Fold the presentation offset into the real position before measuring
      // the grab offset, so catching the hint never jumps under the pointer.
      if (width && hintOffset.value) position.set(-painted.x / width);
      hintOffset.set(0);
    } else {
      travel(hintOffset, 0);
    }
  }

  function queueHint(delay = 0) {
    clearTimeout(idleTimer);
    if (!canHint() || card.hasAttribute('data-hinting')) return;
    idleTimer = setTimeout(() => {
      if (!canHint()) return;
      // Let the introductory pass or a control-triggered move settle first.
      if (Math.abs(position.value - position.target) * width > 0.5 || Math.abs(position.velocity) * width > 1) {
        queueHint(100);
        return;
      }
      hintCount += 1;
      card.setAttribute('data-hinting', '');
      const inward = position.value < 0.5 ? -1 : 1;
      hintOffset.to(inward * 32, { response: 0.35, damping: 1 });
      returnTimer = setTimeout(() => {
        hintOffset.to(0, { response: 0.45, damping: 0.65 });
      }, 300);
      finishTimer = setTimeout(() => {
        card.removeAttribute('data-hinting');
        queueHint(8000);
      }, 1300);
    }, delay);
  }

  panel.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    queueHint();
  });
  panel.addEventListener('pointerleave', () => {
    hovered = false;
    cancelHint();
  });
  panel.addEventListener('pointerdown', event => {
    if (event.target.closest('button, a, input, label')) cancelHint();
  });
  card.addEventListener('focus', () => cancelHint());
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.5;
    if (visible) queueHint();
    else cancelHint();
  }, { threshold: [0, 0.5] }).observe(stageEl);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelHint();
    else queueHint();
  });
  reducedMotion.addEventListener('change', () => {
    cancelHint();
    if (reducedMotion.matches) {
      position.set(position.target);
      sequential.set(sequential.target);
      blend.set(blend.target);
      lift.set(lift.target);
    } else queueHint();
  });

  function setDirection(sign) {
    if (sign === direction) return;
    direction = sign;
    travel(sequential, sign < 0 ? 1 : 0);
    radios.forEach(radio => { radio.checked = radio.value === (sign < 0 ? 'sample' : 'train'); });
    radios[0]?.dispatchEvent(new CustomEvent('segmented:sync', { bubbles: true }));
    gateLabel.textContent = sign < 0 ? 'Tweedie step' : 'Add noise';
    requestRender();
  }

  function goTo(stage, options) {
    goal = clamp(stage, 0, RESTS.length - 1);
    const target = RESTS[goal];
    if (Math.abs(target - position.value) > 0.004) setDirection(target > position.value ? 1 : -1);
    travel(position, target, options);
  }

  /* The ten token values at a position: one stage at rest, a blend inside a block. */
  function tokens(p, shown) {
    const { block, lambda, stage } = locate(p);
    if (block < 0) return shown[stage];
    const before = shown[block];
    const after = shown[block + 1];
    // In sampling a block recovers its tokens one after another; the Tweedie
    // step (block 0) and the whole training pass move every token at once.
    const stagger = block === 0 ? 0 : sequential.value * 1.2;
    const reversed = block % 2 === 0;
    return before.map((value, index) => {
      const rank = (reversed ? H - 1 - index : index) / (H - 1);
      const local = clamp(1 - ((1 - lambda) * (1 + stagger) - stagger * rank), 0, 1);
      return lerp(value, after[index], local);
    });
  }

  function render() {
    renderFrame = 0;
    const p = position.value;
    const inside = clamp(p, 0, 1);
    const scale = 1 + 0.04 * lift.value;
    // The card's home is the right end of the rail (the action chunk).
    painted.x = -p * width + hintOffset.value;
    card.style.transform = `translate3d(${painted.x.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;

    const mix = blend.value;
    const shown = mix >= 1 ? next : next.map((values, s) => values.map((v, i) => lerp(previous[s][i], v, mix)));
    const values = tokens(inside, shown);
    line.setAttribute('points', values.map((v, i) => `${plotX(i).toFixed(1)},${plotY(v).toFixed(1)}`).join(' '));
    dots.forEach((dot, i) => dot.setAttribute('cy', plotY(values[i]).toFixed(1)));

    const { block, lambda, stage } = locate(inside);
    const progress = block < 0 ? stage : block + lambda;
    plot.style.setProperty('--mix', (progress / 7).toFixed(3));

    if (block !== painted.frame) {
      frames.forEach((frame, index) => frame.toggleAttribute('data-active', index === block));
      context.toggleAttribute('data-active', block === BLOCKS.length - 1);
      painted.frame = block;
    }
    const nearest = Math.round(progress);
    if (nearest !== painted.symbol) {
      symbol.replaceChildren(SYMBOLS[nearest][0]);
      if (SYMBOLS[nearest][1]) {
        const sup = document.createElement('sup');
        sup.textContent = SYMBOLS[nearest][1];
        symbol.append(sup);
      }
      painted.symbol = nearest;
    }
    if (nearest !== painted.value) {
      // As a slider it counts sampling progress, so moving right increases it.
      card.setAttribute('aria-valuenow', String(RESTS.length - 1 - nearest));
      card.setAttribute('aria-valuetext', STAGE_NAMES[nearest]);
      painted.value = nearest;
    }
  }

  /* ---- Direct manipulation -------------------------------------------- */
  stageEl.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target.closest('button, a, input, label')) return;
    const onCard = card.contains(event.target);
    cancelHint(true);
    gesture = { id: event.pointerId, startX: event.clientX, onCard, dragging: false, offset: 0, anchor: 0, samples: [] };
    touched = true;
    if (onCard) {
      // Catch the chunk exactly where it is, even mid-flight, and remember
      // where on it the pointer landed so it stays under that point.
      position.stop();
      gesture.offset = event.clientX - rail.getBoundingClientRect().left - screenX();
      card.setAttribute('data-dragging', '');
      travel(lift, 1);
    }
    // Keep tracking when the pointer leaves the panel. Capture can be refused
    // (the pointer is already gone); the drag still works inside the panel.
    try { stageEl.setPointerCapture(event.pointerId); } catch { /* not capturable */ }
  });

  stageEl.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const railLeft = rail.getBoundingClientRect().left;
    if (!gesture.dragging) {
      if (gesture.onCard) {
        if (event.clientX === gesture.startX) return;
      } else {
        // On the empty track a small movement is still a tap. Past that, scrub
        // from here: measure now so starting to drag never makes the chunk jump.
        if (Math.abs(event.clientX - gesture.startX) < 8) return;
        position.stop();
        gesture.offset = event.clientX - railLeft - screenX();
        card.setAttribute('data-dragging', '');
        travel(lift, 1);
      }
      gesture.dragging = true;
      discovered = true;
      gesture.anchor = screenX();
    }
    let x = event.clientX - railLeft - gesture.offset;
    if (x < 0) x = rubberband(x);
    else if (x > width) x = width + rubberband(x - width);

    // Rightward is the sampling direction. Flip only after 12px of real reversal.
    if (direction < 0) {
      if (x > gesture.anchor) gesture.anchor = x;
      else if (gesture.anchor - x > 12) { setDirection(1); gesture.anchor = x; }
    } else if (x < gesture.anchor) gesture.anchor = x;
    else if (x - gesture.anchor > 12) { setDirection(-1); gesture.anchor = x; }

    gesture.samples.push({ time: event.timeStamp, x });
    if (gesture.samples.length > 8) gesture.samples.shift();
    position.set(1 - x / width);
  });

  const release = event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { dragging, onCard, samples } = gesture;
    gesture = null;
    card.removeAttribute('data-dragging');
    travel(lift, 0, { damping: 0.8 });
    if (!dragging) {
      // A tap on the track sends the chunk there; a tap on the chunk does nothing.
      if (!onCard && event.type === 'pointerup') {
        const tapped = (event.clientX - rail.getBoundingClientRect().left) / width;
        goTo(nearestRest(1 - clamp(tapped, 0, 1)), { response: 0.55, damping: 1 });
      } else {
        goTo(nearestRest(position.value), { response: 0.4, damping: 1 });
      }
      queueHint();
      return;
    }
    // Velocity over the last 100 ms of the gesture, handed to the spring.
    const recent = samples.filter(sample => event.timeStamp - sample.time <= 100);
    const first = recent[0];
    const last = recent[recent.length - 1];
    const velocity = recent.length > 1 && last.time > first.time ? ((last.x - first.x) / (last.time - first.time)) * 1000 : 0;
    const landing = clamp((screenX() + project(velocity)) / width, 0, 1);
    goTo(nearestRest(1 - landing), { velocity: -velocity / width, response: 0.42, damping: Math.abs(velocity) > 400 ? 0.82 : 1 });
  };
  stageEl.addEventListener('pointerup', release);
  stageEl.addEventListener('pointercancel', release);

  /* ---- Keyboard: the chunk is a slider -------------------------------- */
  card.addEventListener('keydown', event => {
    // Right and up move toward the action chunk, which is stage 0.
    const step = { ArrowRight: -1, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1 }[event.key];
    let stage;
    if (step) stage = goal + step;
    else if (event.key === 'Home') stage = RESTS.length - 1;
    else if (event.key === 'End') stage = 0;
    else return;
    event.preventDefault();
    touched = true;
    discovered = true;
    cancelHint(true);
    goTo(stage, { response: 0.4, damping: 1 });
  });

  /* ---- Controls ------------------------------------------------------- */
  radios.forEach(radio => radio.addEventListener('change', () => {
    if (!radio.checked) return;
    touched = true;
    cancelHint();
    goTo(radio.value === 'train' ? RESTS.length - 1 : 0, { response: 0.9, damping: 1 });
    queueHint();
  }));

  resample?.addEventListener('click', () => {
    touched = true;
    cancelHint();
    const mix = blend.value;
    previous = next.map((values, s) => values.map((v, i) => lerp(previous[s][i], v, mix)));
    seed += 1;
    next = flow.sample(noise(seed));
    blend.set(0);
    travel(blend, 1);
    queueHint();
  });

  new ResizeObserver(() => {
    width = rail.getBoundingClientRect().width;
    requestRender();
  }).observe(rail);

  /* ---- One orchestrated moment: noise resolves into an action chunk ---- */
  root.setAttribute('data-ready', '');
  if (reducedMotion.matches) {
    render();
    return;
  }
  goal = RESTS.length - 1;
  position.set(1);
  render();
  const intro = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    intro.disconnect();
    setTimeout(() => {
      if (!touched) goTo(0, { response: 1.6, damping: 1 });
    }, 500);
  }, { threshold: 0.5 });
  intro.observe(stageEl);
}
