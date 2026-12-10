// Web Worker: computes Sun data for a slice of starts and sends typed arrays back.
import { sunBatch } from './collatz.js?v=20261210b';
self.onmessage = (e) => {
  const { i0, i1, id } = e.data;
  const r = sunBatch(i0, i1, (done) => self.postMessage({ id, progress: done }));
  self.postMessage({ id, done: true, i0, ...r }, [r.mu.buffer, r.W.buffer, r.s.buffer, r.route.buffer]);
};
