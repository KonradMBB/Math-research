// Small DOM helpers for widget controls.
import { parseN } from './collatz.js?v=20261210b';

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

let uid = 0;
/** Labelled text field for a positive integer (BigInt). onChange(BigInt). */
export function nField(labelText, value, onChange, { max = null, hint = '' } = {}) {
  const id = 'f' + ++uid;
  const inp = el('input', { id, type: 'text', inputmode: 'numeric', value: String(value), autocomplete: 'off', spellcheck: 'false' });
  const err = el('span', { class: 'err', 'aria-live': 'polite' });
  const apply = () => {
    const v = parseN(inp.value);
    if (v === null) { err.textContent = 'positive integer (e.g. 27, 1e6, 2^64+1)'; return; }
    if (max !== null && v > BigInt(max)) { err.textContent = `max ${max}`; return; }
    err.textContent = '';
    onChange(v);
  };
  inp.addEventListener('change', apply);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
  const wrap = el('label', { class: 'field', for: id }, el('span', {}, labelText), inp, hint ? el('small', {}, hint) : null, err);
  wrap.input = inp;
  wrap.set = (v) => { inp.value = String(v); };
  return wrap;
}

/** Labelled range slider. */
export function slider(labelText, min, max, value, onInput) {
  const id = 'f' + ++uid;
  const inp = el('input', { id, type: 'range', min, max, value, step: 1 });
  const out = el('output', { for: id }, String(value));
  inp.addEventListener('input', () => { out.textContent = inp.value; onInput(+inp.value); });
  const wrap = el('label', { class: 'field slider', for: id }, el('span', {}, labelText), inp, out);
  wrap.setMax = (m) => { inp.max = m; };
  wrap.set = (v) => { inp.value = v; out.textContent = String(v); };
  wrap.get = () => +inp.value;
  return wrap;
}

export function button(text, onClick, cls = '') {
  return el('button', { type: 'button', class: cls, onclick: onClick }, text);
}

export function select(labelText, options, value, onChange) {
  const id = 'f' + ++uid;
  const s = el('select', { id }, options.map(([v, t]) => el('option', { value: v, selected: v === value }, t)));
  s.addEventListener('change', () => onChange(s.value));
  const wrap = el('label', { class: 'field', for: id }, el('span', {}, labelText), s);
  wrap.sel = s;
  return wrap;
}

/**
 * Step animator: drives a slider from its value to max, calling set(i) each frame.
 * Returns {toggle, stop, btn}.
 */
export function animator(sl, onStep, { fps = 24 } = {}) {
  let raf = 0, last = 0;
  const btn = button('▶ Animate', () => toggle(), 'primary');
  const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.textContent = '▶ Animate'; };
  const tick = (t) => {
    if (t - last >= 1000 / fps) {
      last = t;
      const i = sl.get(), max = +sl.querySelector('input').max;
      if (i >= max) { stop(); return; }
      sl.set(i + 1); onStep(i + 1);
    }
    raf = requestAnimationFrame(tick);
  };
  const toggle = () => {
    if (raf) { stop(); return; }
    if (sl.get() >= +sl.querySelector('input').max) { sl.set(0); onStep(0); }
    btn.textContent = '❚❚ Pause';
    raf = requestAnimationFrame(tick);
  };
  return { toggle, stop, btn, get running() { return !!raf; } };
}

/** Run cb once when host scrolls into view. */
export function onVisible(host, cb) {
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); cb(); } }, { threshold: 0.35 });
  io.observe(host);
}

export const short = (b) => { const s = b.toString(); return s.length > 22 ? s.slice(0, 9) + '…' + s.slice(-9) + ` (${s.length} digits)` : s; };
export const f4 = (x) => x.toFixed(4);
