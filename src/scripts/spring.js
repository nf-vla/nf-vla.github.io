/*
 * A closed-form spring, described the way a designer thinks about it:
 *   damping   1 = critically damped (no overshoot), below 1 = bouncier
 *   response  roughly how long the value takes to arrive, in seconds
 *
 * Retargeting always starts from the value and velocity on screen right now, so
 * a spring can be grabbed, redirected, or reversed mid-flight without a jump.
 */
const active = new Set();
let frame = 0;

const tick = now => {
  frame = 0;
  active.forEach(spring => spring.step(now));
  if (active.size && !frame) frame = requestAnimationFrame(tick);
};
const schedule = () => {
  if (!frame) frame = requestAnimationFrame(tick);
};

export class Spring {
  constructor({ value = 0, response = 0.4, damping = 1, precision = 0.0005, onUpdate } = {}) {
    this.value = value;
    this.velocity = 0;
    this.target = value;
    this.response = response;
    this.damping = damping;
    this.precision = precision;
    this.onUpdate = onUpdate;
  }

  /** Jump to a value with no animation (used while a finger is driving). */
  set(value) {
    active.delete(this);
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.onUpdate?.(value);
  }

  /** Freeze at the value on screen, e.g. the moment a moving element is grabbed. */
  stop() {
    active.delete(this);
    this.target = this.value;
    this.velocity = 0;
  }

  /** Animate toward a target, carrying the current (or a handed-off) velocity. */
  to(target, { velocity, response = this.response, damping = this.damping } = {}) {
    this.target = target;
    this.from = this.value - target;
    this.launch = velocity ?? this.velocity;
    this.omega = (2 * Math.PI) / response;
    this.zeta = Math.min(damping, 1);
    this.start = performance.now();
    active.add(this);
    schedule();
  }

  step(now) {
    const t = Math.max(0, (now - this.start) / 1000);
    const { from: x0, launch: v0, omega, zeta } = this;
    let x;
    let v;
    if (zeta >= 1) {
      const c = v0 + omega * x0;
      const decay = Math.exp(-omega * t);
      x = (x0 + c * t) * decay;
      v = (c - omega * (x0 + c * t)) * decay;
    } else {
      const wd = omega * Math.sqrt(1 - zeta * zeta);
      const b = (v0 + zeta * omega * x0) / wd;
      const decay = Math.exp(-zeta * omega * t);
      const cos = Math.cos(wd * t);
      const sin = Math.sin(wd * t);
      x = decay * (x0 * cos + b * sin);
      v = decay * ((b * wd - zeta * omega * x0) * cos - (x0 * wd + zeta * omega * b) * sin);
    }
    if (Math.abs(x) < this.precision && Math.abs(v) < this.precision * 20) {
      active.delete(this);
      this.value = this.target;
      this.velocity = 0;
    } else {
      this.value = this.target + x;
      this.velocity = v;
    }
    this.onUpdate?.(this.value);
  }
}
