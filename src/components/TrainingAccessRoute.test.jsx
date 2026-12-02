import { isTrainingStageAccessible } from "./TrainingAccessRoute";
import { recordTrainingStageProgress } from "../utils/trainingStageProgress";
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("currentChild", JSON.stringify({ childId: "qa-child" }));
  localStorage.setItem("ef_game_training_menu_session:qa-child", "qa-session");
  localStorage.setItem("ef_training_plan_v1:qa-child:qa-session", JSON.stringify({
    0: { stageId: "first", id: "pm", level: 1 }, 1: { stageId: "second", id: "ari", level: 2 },
  }));
});
test("a query cannot bypass the previous-stage completion requirement", () => {
  expect(isTrainingStageAccessible({ pathname: "/training-picture-memory", search: "?stage=first&level=1" })).toBe(true);
  expect(isTrainingStageAccessible({ pathname: "/training-ari", search: "?stage=second&level=2" })).toBe(false);
  recordTrainingStageProgress({ resultId: "qa-attempt", child: { childId: "qa-child" }, game: { gameId: "PM" },
    session: { mode: "training", status: "completed" }, summary: { stars: 0 },
    rawResult: { stageId: "first", completed: true }, createdAt: "2026-12-02" });
  expect(isTrainingStageAccessible({ pathname: "/training-ari", search: "?stage=second&level=2" })).toBe(true);
});
test.each(["?stage=unknown&level=1", "?stage=first&level=5", "?stage=first&level=1&difficulty=expert"])("rejects manipulated stage or difficulty %s", (search) => {
  expect(isTrainingStageAccessible({ pathname: "/training-picture-memory", search })).toBe(false);
});
test("rejects another task and another child's plan", () => {
  expect(isTrainingStageAccessible({ pathname: "/training-cbt", search: "?stage=first&level=1" })).toBe(false);
  localStorage.setItem("currentChild", JSON.stringify({ childId: "other-child" }));
  expect(isTrainingStageAccessible({ pathname: "/training-picture-memory", search: "?stage=first&level=1" })).toBe(false);
});
