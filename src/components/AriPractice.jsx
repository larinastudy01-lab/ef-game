import React, { useCallback, useEffect, useRef, useState } from "react";
import mouse from "../asset/mouse.webp";
import voice from "../asset/voice.webp";
import start from "../asset/home/start.webp";
import AriNarrator from "./AriNarrator";
import chicken from "../asset/chicken.webp";
import chickenClosed from "../asset/chicken01.webp";
import { useAriResources } from "../utils/useAriResources";
import { playAriPracticeAudio, waitForAriPractice } from "../utils/ariPracticeAudio";
import "../styles/ARIPractice.css";

export const MAX_PRACTICE_ROUNDS = 3;
const FEEDBACK_MS = 1000;
const opposite = (sound) => sound === "cat" ? "dog" : "cat";
const randomSound = () => Math.random() < 0.5 ? "cat" : "dog";

// This is the practice stage of TestPage_ARI. All answers stay in memory;
// only its parent can start the existing formal assessment recorder.
export default function AriPractice({ assessment, onComplete, onReviewStep, playAudio = playAriPracticeAudio, prepareAudio, background }) {
  const { audio, animals } = assessment;
  const [state, setState] = useState("initializing");
  const [feedback, setFeedback] = useState(null);
  const [audioIssue, setAudioIssue] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [completionReady, setCompletionReady] = useState(false);
  const [narration, setNarration] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const session = useRef(null);
  const stateRef = useRef("initializing");
  const busy = useRef(true);
  const retry = useRef(null);
  const soundRef = useRef(null);
  const streakRef = useRef(0);
  const failedRounds = useRef(0);
  const records = useRef([]);
  const resources = useAriResources();
  const sceneRef = useRef(null);
  const [resourceState, setResourceState] = useState("loading");
  const imagesReady = useRef(false);
  const prepareImages = resources.prepare;

  const transition = useCallback((next) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const runCues = useCallback(async function playSequence(cues, done, signal) {
    busy.current = true;
    setAudioIssue(false);
    retry.current = null;
    for (let index = 0; index < cues.length; index += 1) {
      if (signal.aborted) return;
      const [nextState, source] = cues[index];
      transition(nextState);
      const isNarration = source !== audio.cat && source !== audio.dog;
      setNarration(isNarration ? nextState : null);
      setSpeaking(false);
      try {
        setResourceState("loading");
        await playAudio(source, signal, (playing) => {
          if (!signal.aborted) {
            setResourceState(playing ? "playing" : "ready");
            if (isNarration) setSpeaking(playing);
          }
        });
      } catch {
        if (signal.aborted) return;
        setNarration(null);
        setSpeaking(false);
        busy.current = false;
        setReplaying(false);
        retry.current = () => playSequence(cues.slice(index), done, signal);
        setAudioIssue(true);
        setResourceState("error");
        return;
      }
      if (signal.aborted) return;
      setNarration(null);
      setSpeaking(false);
    }
    if (!signal.aborted) { setResourceState("completed"); done(); }
  }, [transition, audio, playAudio]);

  const askQuestion = useCallback((sound, signal) => {
    soundRef.current = sound;
    setFeedback(null);
    setReplaying(false);
    runCues([
      ["question_prompt", audio.question],
      ["stimulus_playing", audio[sound]],
      ["answer_prompt", audio.answer],
    ], () => {
      busy.current = false;
      transition("awaiting_answer");
    }, signal);
  }, [runCues, transition, audio]);

  const startPractice = useCallback(() => {
    session.current?.abort();
    const controller = new AbortController();
    session.current = controller;
    busy.current = true;
    retry.current = null;
    soundRef.current = null;
    streakRef.current = 0;
    failedRounds.current = 0;
    records.current = [];
    setFeedback(null);
    setAudioIssue(false);
    setReplaying(false);
    setCompletionReady(false);
    transition("initializing");
    setResourceState("loading");
    imagesReady.current = false;
    prepareImages([background, chicken, chickenClosed, mouse, ...Object.values(animals).map(animal => animal.image)], sceneRef.current, () => {
      if (controller.signal.aborted) return;
      imagesReady.current = true;
      setResourceState("ready");
      runCues([["intro", audio.intro], ["rule", audio.rule]], () => {
        askQuestion(randomSound(), controller.signal);
      }, controller.signal);
    }, () => {
      if (controller.signal.aborted) return;
      busy.current = false;
      retry.current = startPractice;
      setAudioIssue(true);
      setResourceState("error");
    });
  }, [askQuestion, runCues, transition, audio, animals, background, prepareImages]);

  useEffect(() => {
    startPractice();
    return () => session.current?.abort();
  }, [startPractice]);

  const handleAnswer = (selected) => {
    if (busy.current || stateRef.current !== "awaiting_answer" || retry.current) return;
    busy.current = true; // Synchronous guard also covers rapid touch/click events.
    const signal = session.current.signal;
    const sound = soundRef.current;
    const correct = selected === opposite(sound);
    records.current.push({ soundType: sound, selectedTarget: selected, isCorrect: correct });
    streakRef.current = correct ? streakRef.current + 1 : 0;
    if (!correct) failedRounds.current += 1;
    setFeedback(correct ? "correct" : "wrong");
    const feedbackDelay = waitForAriPractice(FEEDBACK_MS, signal);
    const cues = [["feedback", correct ? audio.correct : audio.wrong]];
    if (!correct && failedRounds.current < MAX_PRACTICE_ROUNDS) {
      cues.push(["retry_prompt", audio.retry]);
    }
    runCues(cues, async () => {
      await feedbackDelay;
      if (signal.aborted) return;
      if (streakRef.current === 2) {
        setFeedback(null);
        runCues([["completed", audio.complete]], () => {
          busy.current = false;
          setCompletionReady(true);
        }, signal);
      } else if (failedRounds.current >= MAX_PRACTICE_ROUNDS) {
        setFeedback(null);
        transition("assistance_required");
        busy.current = false;
      } else {
        // A successful first answer always gets the other sound. Any mistake
        // starts a fresh random pair; choosing one position twice cannot pass.
        askQuestion(correct ? opposite(sound) : randomSound(), signal);
      }
    }, signal);
  };

  const replay = () => {
    if (busy.current || retry.current || stateRef.current !== "awaiting_answer") return;
    busy.current = true;
    setReplaying(true);
    runCues([["stimulus_playing", audio[soundRef.current]]], () => {
      busy.current = false;
      setReplaying(false);
      transition("awaiting_answer");
    }, session.current.signal);
  };

  const recoverAudio = () => {
    if (busy.current || !retry.current) return;
    // Reuse the failed cue and current sound; never create another question.
    const ready = prepareAudio?.();
    if (ready) ready.then(() => { if (!session.current.signal.aborted) retry.current?.(); }, () => { if (!session.current.signal.aborted) setAudioIssue(true); });
    else retry.current();
  };

  const canAnswer = state === "awaiting_answer" && !replaying && !audioIssue;
  const playing = state === "stimulus_playing" && !audioIssue;
  const guidedTarget = canAnswer ? opposite(soundRef.current) : null;
  const passed = state === "completed" || state === "assessment_intro";
  const solo = state === "intro" || passed;
  const narratorEvent = narration || (solo ? state : null);
  const message = audioIssue ? "聲音沒播出來，請再試一次" :
    state === "intro" ? "小耳朵準備好，開始囉！" :
    state === "rule" ? assessment.ruleText :
    state === "question_prompt" ? "小耳朵準備好！聽一聽，再點相反的動物！" :
    state === "assessment_intro" ? "記得喔！要點另一隻動物！" :
    state === "assistance_required" ? "請大人陪你再練習" :
    state === "retry_prompt" ? "沒關係，重新找另一隻動物！" :
    feedback === "correct" ? "太棒了！你有找到正確的動物喔！" :
    feedback === "wrong" ? "哎呀！要點另一隻動物！" : canAnswer ? "換你選囉" : "仔細聽一聽";

  return (
    <main ref={sceneRef} className={`ari-practice${solo ? "" : " ari-practice--with-animals"}`} data-resource-state={resourceState} data-testid="ari-practice" data-state={state} data-can-answer={canAnswer} data-test-version={assessment.testVersion} data-stimulus-set={assessment.stimulusSetId} aria-label="動物聲音試玩" onErrorCapture={event => {
      if (event.target.tagName !== "IMG" || !imagesReady.current) return;
      session.current?.abort(); resources.cancel(); busy.current = true;
      setSpeaking(false); setAudioIssue(true); setResourceState("error");
      transition("assistance_required");
    }}>
      <h1 className="ari-practice-sr-only">請選擇相反的動物</h1>
      <p className="ari-practice-sr-only" role="status">{message}</p>
      <div className="ari-practice-scene" data-narrator-layout={solo ? "center" : narratorEvent ? "beside" : "animals"}>
        {!solo && <div className="ari-practice-animals" aria-label="選擇動物">
        {Object.entries(animals).map(([target, { image: source, label }]) => (
          <button key={target} type="button" className="ari-practice-animal" aria-label={label} disabled={!canAnswer} onClick={() => handleAnswer(target)}>
            <img src={source} alt="" draggable="false" />
            {target === guidedTarget && <img className="ari-practice-guide" src={mouse} alt="提示點擊正確動物" aria-hidden="true" draggable="false" />}
          </button>
        ))}
        </div>}
        {narratorEvent && <AriNarrator event={narratorEvent} speaking={speaking} />}
      </div>
      {!solo && <div className="ari-practice-toolbar">
        <button type="button" className={`ari-practice-replay ${playing ? "is-playing" : ""}`} aria-label="重播動物聲音" disabled={!canAnswer} onClick={replay}>
          <img src={voice} alt="" draggable="false" />
        </button>
      </div>}
      {(audioIssue || state === "assistance_required" || completionReady) && (
        <div className="ari-practice-actions">
          {audioIssue && <button type="button" onClick={recoverAudio}>再播一次</button>}
          {completionReady && <button type="button" className="ari-practice-start" aria-label="開始挑戰" onClick={() => {
            if (busy.current) return;
            // Invoke synchronously from this click, before any narration awaits.
            const ready = prepareAudio?.();
            busy.current = true;
            setCompletionReady(false);
            const begin = () => runCues([["assessment_intro", audio.assessmentStart]], () => {
              session.current.abort();
              onComplete();
            }, session.current.signal);
            if (ready) ready.then(() => { if (!session.current.signal.aborted) begin(); }, () => {
              if (session.current.signal.aborted) return;
              busy.current = false;
              retry.current = begin;
              setAudioIssue(true);
            });
            else begin();
          }}>
            <img className="ari-practice-start-image" src={start} width="280" height="180" alt="" draggable="false" />
            <img className="ari-practice-guide" src={mouse} alt="提示點擊開始挑戰" aria-hidden="true" draggable="false" />
          </button>}
          {state === "assistance_required" && <>
            <p>請家長或專業人員陪同，重看示範再試一次。</p>
            <button type="button" onClick={onReviewStep}>重看 STEP 示範</button>
            <button type="button" onClick={startPractice}>重新試玩</button>
          </>}
        </div>
      )}
    </main>
  );
}
