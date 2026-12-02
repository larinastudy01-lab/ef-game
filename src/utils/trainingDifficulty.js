import { PM_TRAINING_CONFIG, PM_DIFFICULTY_ORDER } from "./pmProtocol";

export function getPMMapSpanPlan(level, memorySpan) {
  const config = PM_TRAINING_CONFIG[PM_DIFFICULTY_ORDER[Math.min(5, Math.max(1, Number(level) || 1)) - 1]];
  const requested = Number(memorySpan);
  return [Number.isFinite(requested) && requested >= config.minMemory && requested <= config.maxMemory
    ? requested : config.minMemory];
}
