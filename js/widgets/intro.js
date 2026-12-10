import { makeCanvas } from '../draw.js?v=20261210b';
import { el, nField, slider, animator, onVisible, short, f4 } from '../ui.js?v=20261210b';
import { trajData, drawTrajDial, emptyPlate } from './common.js?v=20261210b';

export function initIntro(host) {
  let d = trajData(27n);
  let step = 0;
  const stage = el('div', { class: 'stage' });
  const read = el('p', { class: 'readout', 'aria-live': 'off' });
  const sl = slider('step', 0, d.jumps.length, 0, (v) => { step = v; render(); });
  const anim = animator(sl, (v) => { step = v; render(); }, { fps: 14 });
  const nf = nField('n =', 27, (v) => { anim.stop(); d = trajData(v); step = 0; sl.setMax(d.jumps.length); sl.set(0); render(); anim.toggle(); });
  host.append(stage, el('div', { class: 'controls' }, nf, sl, anim.btn), read);

  const st = makeCanvas(stage, { aspect: 1, maxH: 560, label: 'Trajectory of n on the binary clock, drawn as a spiral groove' });
  function render() {
    const { ctx, w, h } = st;
    if (!w) return;
    emptyPlate(st);
    const r = Math.min(w, h) * 0.38;
    drawTrajDial(ctx, w / 2, h / 2 - r * 0.02, r, d, step, { title: 'φ₂ — the binary clock' });
    const i = Math.min(step, d.traj.length - 1);
    const x = d.traj[i];
    const turns = d.cum[i] - d.cum[0];
    read.textContent = `step ${i}/${d.jumps.length} · x = ${short(x)} (${x & 1n ? 'odd → next is 3x+1' : 'even → next is x/2, invisible here'}) · φ₂ = ${f4(d.phases[i])} · turns so far = ${f4(turns)}`;
  }
  st.draw = render;
  onVisible(host, () => anim.toggle());
}
