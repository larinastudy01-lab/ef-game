import React from "react";
import { render, screen } from "@testing-library/react";
import { ComparisonConditions } from "../components/professional/ProfessionalData";
import { compareRecords, describeRecord, recordConditions } from "./professionalMetrics";
import { researchConditionGroups, researchPresentationRecord } from "./professionalResearch";
import { calculateSrtScore } from "./srtScoring";
import { normalizeGameResult } from "./resultManager";
import { buildBehavioralHierarchy } from "../analytics/trials/buildBehavioralHierarchy";

const acquisition = (version, duration) => ({ gameId: "SRT", taskCode: "SRT", mode: "test", status: "completed", difficulty: "normal",
  protocolVersion: version, protocol: { version, testVersion: "01", visibleTimeMs: duration, responseWindowMs: duration,
    stimulusIntervalsMs: duration === 500 ? [1000, 3000] : [2000, 3000], validationStatus: "pending_pilot_validation" },
  trials: [{ trialIndex: 1, targetType: "normal", action: "hit", isCorrect: true, reactionTime: 900,
    stimulusId: "synthetic-stimulus-1", stimulusOnsetMs: 2008, stimulusOffsetMs: 3208,
    stimulusIntervalMs: null, nextStimulusIntervalMs: 3000, visibleTimeMs: duration, responseWindowMs: duration, trialValidity: "valid", completed: true }] });
const presentation = raw => ({ gameKey: "SRT", type: "test", difficulty: "normal", raw, trials: raw.trials,
  syncState: { gameResult: "saved", researchHierarchy: "verified", expectedTrialCount: raw.trials.length, verifiedTrialCount: raw.trials.length } });

test("new formal timing fields survive normalization and existing JSON research hierarchy without schema changes", () => {
  const raw = acquisition("3.0.0-pilot.1", 1200);
  const before = JSON.stringify(raw);
  const normalized = normalizeGameResult({ rawResult: raw, gameId: "SRT", mode: "test", difficulty: "normal", child: { childId: "synthetic-child" } });
  const hierarchy = buildBehavioralHierarchy(normalized);
  expect(hierarchy.taskSession.rawData.protocolVersion).toBe("3.0.0-pilot.1");
  expect(hierarchy.trials[0].rawData).toEqual(raw.trials[0]);
  expect(hierarchy.trials[0].taskSpecificMetadata).toMatchObject({ stimulusOnsetMs: 2008, stimulusOffsetMs: 3208, responseWindowMs: 1200, trialValidity: "valid" });
  expect(JSON.stringify(raw)).toBe(before);
});
test("medical detail and research grouping separate legacy 500ms and pilot 1200ms without rewriting history", () => {
  const old = presentation(acquisition("2.2.0", 500)); const next = presentation(acquisition("3.0.0-pilot.1", 1200));
  const before = JSON.stringify(old);
  expect(compareRecords(old, next)).toMatchObject({ comparable: false, change: null, reasons: expect.arrayContaining(["施測版本不同", "作答上限不同"]) });
  expect(researchConditionGroups([old, next])).toHaveLength(2);
  render(<ComparisonConditions record={next} />);
  expect(screen.getByText("3.0.0-pilot.1")).toBeInTheDocument(); expect(screen.getByText("1200")).toBeInTheDocument();
  const cloudInput = { taskSession: { task_code: "SRT", completion_status: "completed", raw_data: next.raw }, trials: next.trials,
    sessionMetadata: { assessment_or_training: "assessment" } };
  expect(recordConditions(researchPresentationRecord(cloudInput)).protocol).toBe("3.0.0-pilot.1");
  expect(JSON.stringify(old)).toBe(before);
});
test("truncated, pending and technical acquisitions remain raw, never scored as cognitive omissions", () => {
  const raw = acquisition("3.0.0-pilot.1", 1200);
  const valid = raw.trials[0];
  const invalid = ["pending_window", "truncated_at_deadline", "technical_frame_gap"].map((trialValidity, i) => ({ ...valid,
    trialIndex: i + 2, stimulusId: `invalid-${i}`, action: "technicalInvalid", isCorrect: null, reactionTime: null,
    missed: false, timeout: false, invalidResponse: true, completed: false, trialValidity }));
  const withTechnical = calculateSrtScore([valid, ...invalid]); const onlyValid = calculateSrtScore([valid]);
  expect(withTechnical.totalScore).toBe(onlyValid.totalScore);
  expect(withTechnical.stars).toBe(onlyValid.stars);
  expect(withTechnical.scoreBreakdown).toEqual(onlyValid.scoreBreakdown);
  expect(withTechnical.summary.totalTrials).toBe(1);
  expect(describeRecord(presentation({ ...raw, trials: [valid, ...invalid] }))).toMatchObject({ total: 1, correct: 1, recordedTrials: 4 });
});
