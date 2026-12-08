// Local, synthetic audit entry only. Never imported by the production app.
import "./p0-concurrency-browser-entry";
import { createAriAudioRuntime } from "../src/utils/ariAudioRuntime";
import { getAriAudioDiagnostics } from "../src/utils/ariAudioDiagnostics";
import { ARI_ASSESSMENT_VERSIONS } from "../src/config/ariAssessmentConfig";
let runtime, sources;
window.ariAudioAudit = {
  version: "01", ready: null,
  reset() { runtime?.dispose(); runtime = null; },
  async play() { for (const [index, src] of sources.entries()) await runtime.play(src, { trialIndex: index + 1 }); },
  diagnostics: getAriAudioDiagnostics,
  firstSource: () => Object.values(ARI_ASSESSMENT_VERSIONS["01"].animals)[0].sound,
};
const button = document.createElement("button"); button.id = "audio-prepare"; button.textContent = "Prepare isolated audio";
button.onclick = () => {
  const assessment = ARI_ASSESSMENT_VERSIONS[window.ariAudioAudit.version];
  sources = Object.values(assessment.animals).map(animal => animal.sound);
  runtime ||= createAriAudioRuntime({ assets: Object.fromEntries(Object.entries(assessment.animals).map(([role, animal]) => [animal.sound, `test${assessment.testVersion}_${role}`])) });
  runtime.setIdentity({ sessionId: crypto.randomUUID() });
  window.ariAudioAudit.ready = runtime.prepareFromGesture(sources);
  window.ariAudioAudit.ready.catch(() => {});
};
(document.body || document.documentElement).append(button);
// Run from the document's timer, not Playwright evaluate (which grants a gesture).
window.ariAudioAudit.autoplayEvidence = new Promise(resolve => window.setTimeout(async () => {
  const probe = new Audio(window.ariAudioAudit.firstSource());
  try { await probe.play(); probe.pause(); resolve({ status: "allowed" }); }
  catch (error) { resolve({ status: "rejected", name: error.name }); }
}, 0));
