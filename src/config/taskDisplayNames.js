// Presentation names only. Never rewrite stored acquisition names or infer task codes from them.
// Other games retain the caller's existing labels.
export const TASK_DISPLAY_NAMES = Object.freeze({ ARI: "貓狗合唱團" });

export function getTaskDisplayName(taskCode, fallback = taskCode) {
  const code = String(taskCode || "").trim().toUpperCase();
  return TASK_DISPLAY_NAMES[code] ?? fallback;
}
