import { getTaskDisplayName, TASK_DISPLAY_NAMES } from "./taskDisplayNames";

test.each(["ARI", "ari", " ARI "])("%s uses the current name regardless of the historical name", (code) => {
  for (const name of ["蒼蠅派對任務", "蒼蠅注意任務", "動物聲音辨識", undefined]) {
    expect(getTaskDisplayName(code, name)).toBe("貓狗合唱團");
  }
  expect(TASK_DISPLAY_NAMES.ARI).toBe("貓狗合唱團");
});

test.each(["SRT", "PM", "CBT", "LB", "DCCS", "SSG", undefined])("%s retains its existing label without guessing from names", (code) => {
  expect(getTaskDisplayName(code, "原有任務名稱")).toBe("原有任務名稱");
  expect(getTaskDisplayName(code, "蒼蠅派對任務")).toBe("蒼蠅派對任務");
});
