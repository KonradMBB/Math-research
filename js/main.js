import { initIntro } from './widgets/intro.js';
import { initRoll } from './widgets/roll.js';
import { initInsertion, initBlind } from './widgets/trivial.js';
import { initA } from './widgets/widgetA.js';
import { initB } from './widgets/widgetB.js';
import { initC } from './widgets/widgetC.js';
import { initD } from './widgets/widgetD.js';
import { initE } from './widgets/widgetE.js';
import { initF } from './widgets/widgetF.js';
import { initG, initSurvey, initStair } from './widgets/widgetG.js';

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
