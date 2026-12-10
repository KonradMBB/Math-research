import { initIntro } from './widgets/intro.js?v=20261210b';
import { initRoll } from './widgets/roll.js?v=20261210b';
import { initInsertion, initBlind } from './widgets/trivial.js?v=20261210b';
import { initA } from './widgets/widgetA.js?v=20261210b';
import { initB } from './widgets/widgetB.js?v=20261210b';
import { initC } from './widgets/widgetC.js?v=20261210b';
import { initD } from './widgets/widgetD.js?v=20261210b';
import { initE } from './widgets/widgetE.js?v=20261210b';
import { initF } from './widgets/widgetF.js?v=20261210b';
import { initG, initSurvey, initStair } from './widgets/widgetG.js?v=20261210b';

const jobs = [
  ['w-roll', initRoll], ['w-intro', initIntro], ['w-insert', initInsertion], ['w-blind', initBlind],
  ['w-a', initA], ['w-b', initB], ['w-c', initC], ['w-d', initD], ['w-e', initE], ['w-f', initF], ['w-g', initG], ['w-survey', initSurvey], ['w-stair', initStair],
];
for (const [id, fn] of jobs) {
  const host = document.getElementById(id);
  if (!host) continue;
  try { fn(host); } catch (e) {
    console.error(`widget ${id} failed`, e);
    host.append(Object.assign(document.createElement('p'), { className: 'readout', textContent: 'This widget failed to start: ' + e.message }));
  }
}
