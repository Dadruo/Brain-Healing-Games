import { OnlineRun } from '../core/scores';
import { markPlayedToday } from '../core/streak';
import { useEffect, useReducer, useState } from 'react';
import {
  CURTAIN_MS,
  DIFFICULTY_CONFIG,
  MAX_NAME_LENGTH,
  PASS_THRESHOLD,
  READY_COUNTDOWN_MS,
  itemCountForRound,
} from '../data/gameConfig';
import { ITEMS, ITEMS_BY_ID, itemSearchKeys } from '../data/items';
import type {
  AddAnswerResult,
  Difficulty,
  GamePhase,
  GameState,
  LeaderboardEntry,
  RoundResult,
  RunStats,
  TypedAnswer,
} from '../types/game';
import { findBestMatch } from '../utils/fuzzyMatch';
import { createId } from '../utils/random';
import { buildRound, type RoundSetup } from '../utils/round';
import { calculateScore } from '../utils/scoring';
import * as storage from '../utils/storage';

// ─────────────────────────────────────────────────────────────
// Actions — every time-sensitive action carries `now` so the reducer stays pure
// and can reject input that arrives after a phase has expired.
// ─────────────────────────────────────────────────────────────
type Action =
  | { type: 'SET_PLAYER'; player: string }
  | { type: 'SET_DIFFICULTY'; difficulty: Difficulty }
  | { type: 'START_RUN'; runId: string; setup: RoundSetup; now: number }
  | { type: 'NEXT_ROUND'; setup: RoundSetup; now: number }
  | { type: 'PHASE_TIMEOUT'; phase: GamePhase; now: number }
  | { type: 'TOGGLE_ITEM'; itemId: string; now: number }
  | { type: 'ADD_ANSWERS'; answers: TypedAnswer[]; now: number }
  | { type: 'REMOVE_ANSWER'; answerId: string; now: number }
  | { type: 'SUBMIT_RECALL'; now: number }
  | { type: 'BACK_TO_MENU' };

/** setTimeout may fire a few ms early in some browsers. */
const TIMER_TOLERANCE_MS = 25;

const emptyRun = (runId = ''): RunStats => ({
  runId,
  totalScore: 0,
  roundsPlayed: 0,
  totalCorrect: 0,
  totalTargets: 0,
});

function createInitialState(): GameState {
  return {
    phase: 'menu',
    player: storage.loadPlayer().slice(0, MAX_NAME_LENGTH),
    difficulty: storage.loadDifficulty(),
    round: 1,
    run: emptyRun(),
    targets: [],
    candidates: [],
    selectedIds: [],
    typedAnswers: [],
    phaseStartedAt: 0,
    phaseEndsAt: null,
    lastResult: null,
  };
}

function phaseDuration(phase: GamePhase, difficulty: Difficulty): number | null {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  switch (phase) {
    case 'ready':
      return READY_COUNTDOWN_MS;
    case 'memorize':
      return cfg.exposureMs;
    case 'covering':
      return CURTAIN_MS;
    case 'recall':
      return cfg.recallMs;
    default:
      return null;
  }
}

function enterPhase(state: GameState, phase: GamePhase, now: number): GameState {
  const duration = phaseDuration(phase, state.difficulty);
  return { ...state, phase, phaseStartedAt: now, phaseEndsAt: duration === null ? null : now + duration };
}

function withRound(state: GameState, setup: RoundSetup): GameState {
  return { ...state, targets: setup.targets, candidates: setup.candidates, selectedIds: [], typedAnswers: [] };
}

export function isRecallOpen(state: GameState, now: number): boolean {
  return state.phase === 'recall' && state.phaseEndsAt !== null && now < state.phaseEndsAt;
}

function finishRound(state: GameState, now: number, timedOut: boolean): GameState {
  const cfg = DIFFICULTY_CONFIG[state.difficulty];
  const targetIds = state.targets.map((t) => t.id);
  const targetSet = new Set(targetIds);
  const picked =
    state.difficulty === 'normal' ? state.selectedIds : state.typedAnswers.map((a) => a.itemId);
  const pickedSet = new Set(picked);

  const correctIds = picked.filter((id) => targetSet.has(id));
  const wrongIds = picked.filter((id) => !targetSet.has(id));
  const missedIds = targetIds.filter((id) => !pickedSet.has(id));
  const recallTimeMs = Math.min(cfg.recallMs, Math.max(0, now - state.phaseStartedAt));
  const accuracy = targetIds.length ? correctIds.length / targetIds.length : 0;
  const score = calculateScore(correctIds.length, targetIds.length, state.difficulty, recallTimeMs);

  const result: RoundResult = {
    ...score,
    round: state.round,
    difficulty: state.difficulty,
    targetIds,
    correctIds,
    wrongIds,
    missedIds,
    accuracy,
    recallTimeMs,
    timedOut,
    passed: accuracy >= PASS_THRESHOLD,
  };

  return {
    ...state,
    phase: 'results',
    phaseStartedAt: now,
    phaseEndsAt: null,
    lastResult: result,
    run: {
      ...state.run,
      totalScore: state.run.totalScore + score.total,
      roundsPlayed: state.run.roundsPlayed + 1,
      totalCorrect: state.run.totalCorrect + correctIds.length,
      totalTargets: state.run.totalTargets + targetIds.length,
    },
  };
}

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_PLAYER':
      if (state.phase !== 'menu') return state;
      return { ...state, player: action.player.slice(0, MAX_NAME_LENGTH) };

    case 'SET_DIFFICULTY':
      if (state.phase !== 'menu') return state;
      return { ...state, difficulty: action.difficulty };

    case 'START_RUN': {
      if (state.phase !== 'menu' && state.phase !== 'results') return state;
      const player = state.player.trim();
      if (!player) return state;
      const next = withRound(
        { ...state, player, round: 1, run: emptyRun(action.runId), lastResult: null },
        action.setup,
      );
      return enterPhase(next, 'ready', action.now);
    }

    case 'NEXT_ROUND': {
      if (state.phase !== 'results' || !state.lastResult?.passed) return state;
      const next = withRound({ ...state, round: state.round + 1, lastResult: null }, action.setup);
      return enterPhase(next, 'ready', action.now);
    }

    case 'PHASE_TIMEOUT': {
      // Ignore stale timers (phase already changed, or fired too early).
      if (action.phase !== state.phase || state.phaseEndsAt === null) return state;
      if (action.now < state.phaseEndsAt - TIMER_TOLERANCE_MS) return state;
      switch (state.phase) {
        case 'ready':
          return enterPhase(state, 'memorize', action.now);
        case 'memorize':
          return enterPhase(state, 'covering', action.now);
        case 'covering':
          return enterPhase(state, 'recall', action.now);
        case 'recall':
          return finishRound(state, Math.max(action.now, state.phaseEndsAt), true);
        default:
          return state;
      }
    }

    case 'TOGGLE_ITEM': {
      if (state.difficulty !== 'normal' || !isRecallOpen(state, action.now)) return state;
      if (!state.candidates.some((c) => c.id === action.itemId)) return state;
      if (state.selectedIds.includes(action.itemId)) {
        return { ...state, selectedIds: state.selectedIds.filter((id) => id !== action.itemId) };
      }
      // Cap selections at the number of targets — prevents "select everything".
      if (state.selectedIds.length >= state.targets.length) return state;
      return { ...state, selectedIds: [...state.selectedIds, action.itemId] };
    }

    case 'ADD_ANSWERS': {
      if (state.difficulty !== 'hard' || !isRecallOpen(state, action.now)) return state;
      const next = [...state.typedAnswers];
      for (const answer of action.answers) {
        if (next.length >= state.targets.length) break;
        if (next.some((a) => a.itemId === answer.itemId)) continue;
        next.push(answer);
      }
      return next.length === state.typedAnswers.length ? state : { ...state, typedAnswers: next };
    }

    case 'REMOVE_ANSWER': {
      if (!isRecallOpen(state, action.now)) return state;
      return { ...state, typedAnswers: state.typedAnswers.filter((a) => a.id !== action.answerId) };
    }

    case 'SUBMIT_RECALL':
      if (!isRecallOpen(state, action.now)) return state; // expired → timeout handles it
      return finishRound(state, action.now, false);

    case 'BACK_TO_MENU':
      return {
        ...state,
        phase: 'menu',
        phaseEndsAt: null,
        targets: [],
        candidates: [],
        selectedIds: [],
        typedAnswers: [],
        lastResult: null,
      };

    default:
      return state;
  }
}

// ─────────────────────────────────────────────────────────────
// A throttled rAF clock that only runs while a timed phase is active.
// ─────────────────────────────────────────────────────────────
function useNow(active: boolean, intervalMs = 50): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let last = 0;
    const tick = (ts: number) => {
      if (ts - last >= intervalMs) {
        last = ts;
        setNow(Date.now());
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, intervalMs]);
  return now;
}

// ─────────────────────────────────────────────────────────────
// Public hook
// ─────────────────────────────────────────────────────────────
export function useKimGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => storage.loadLeaderboard());

  const config = DIFFICULTY_CONFIG[state.difficulty];
  const now = useNow(state.phaseEndsAt !== null);

  // Drive phase transitions with a single timeout per phase.
  useEffect(() => {
    if (state.phaseEndsAt === null) return;
    const phase = state.phase;
    const delay = Math.max(0, state.phaseEndsAt - Date.now());
    const id = window.setTimeout(() => dispatch({ type: 'PHASE_TIMEOUT', phase, now: Date.now() }), delay);
    return () => window.clearTimeout(id);
  }, [state.phase, state.phaseEndsAt]);

  // Remember player preferences.
  useEffect(() => storage.savePlayer(state.player), [state.player]);
  useEffect(() => storage.saveDifficulty(state.difficulty), [state.difficulty]);

  // Persist the run to the leaderboard after every round (idempotent upsert by run id).
  const { phase, lastResult, run, player, difficulty } = state;
  const [online] = useState(() => new OnlineRun('kim'));
  useEffect(() => {
    if (run.runId) online.begin();
  }, [online, run.runId]);
  useEffect(() => {
    if (phase !== 'results' || !lastResult) return;
    markPlayedToday();
    if (run.totalScore <= 0) return;
    online.report(run.totalScore, run.roundsPlayed);
    setLeaderboard(
      storage.upsertLeaderboardEntry({
        id: run.runId,
        player,
        difficulty,
        score: run.totalScore,
        rounds: run.roundsPlayed,
        accuracy: run.totalTargets ? run.totalCorrect / run.totalTargets : 0,
        date: new Date().toISOString(),
      }),
    );
  }, [phase, lastResult, run, player, difficulty, online]);

  const effectiveNow = Math.max(now, state.phaseStartedAt);
  const timeLeftMs = state.phaseEndsAt === null ? 0 : Math.max(0, state.phaseEndsAt - effectiveNow);
  const phaseTotalMs = state.phaseEndsAt === null ? 0 : state.phaseEndsAt - state.phaseStartedAt;

  /** Parses a raw string (comma / semicolon / newline separated) into answers. */
  function addAnswers(raw: string): AddAnswerResult[] {
    const t = Date.now();
    const tokens = raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return [];
    if (state.difficulty !== 'hard' || !isRecallOpen(state, t)) {
      return tokens.map((token) => ({ status: 'closed', raw: token }));
    }

    const taken = new Set(state.typedAnswers.map((a) => a.itemId));
    let count = state.typedAnswers.length;
    const accepted: TypedAnswer[] = [];
    const results: AddAnswerResult[] = tokens.map((token) => {
      const match = findBestMatch(token, ITEMS, itemSearchKeys);
      if (!match) return { status: 'unknown', raw: token };
      const item = match.item;
      if (taken.has(item.id)) return { status: 'duplicate', raw: token, item };
      if (count >= state.targets.length) return { status: 'limit', raw: token, item };
      taken.add(item.id);
      count += 1;
      accepted.push({ id: createId(), raw: token, itemId: item.id });
      return { status: 'added', raw: token, item, corrected: match.distance > 0 };
    });

    if (accepted.length) dispatch({ type: 'ADD_ANSWERS', answers: accepted, now: t });
    return results;
  }

  const actions = {
    setPlayer: (name: string) => dispatch({ type: 'SET_PLAYER', player: name }),
    setDifficulty: (d: Difficulty) => dispatch({ type: 'SET_DIFFICULTY', difficulty: d }),
    startRun: () =>
      dispatch({ type: 'START_RUN', runId: createId(), setup: buildRound(state.difficulty, 1), now: Date.now() }),
    nextRound: () =>
      dispatch({
        type: 'NEXT_ROUND',
        setup: buildRound(state.difficulty, state.round + 1, state.targets.map((t) => t.id)),
        now: Date.now(),
      }),
    toggleItem: (itemId: string) => dispatch({ type: 'TOGGLE_ITEM', itemId, now: Date.now() }),
    addAnswers,
    removeAnswer: (answerId: string) => dispatch({ type: 'REMOVE_ANSWER', answerId, now: Date.now() }),
    submitRecall: () => dispatch({ type: 'SUBMIT_RECALL', now: Date.now() }),
    backToMenu: () => dispatch({ type: 'BACK_TO_MENU' }),
    clearLeaderboard: () => {
      storage.clearLeaderboard();
      setLeaderboard([]);
    },
  };

  return {
    state,
    config,
    timeLeftMs,
    phaseTotalMs,
    leaderboard,
    itemsById: ITEMS_BY_ID,
    nextRoundItemCount: itemCountForRound(state.difficulty, state.round + 1),
    actions,
  };
}

export type KimGame = ReturnType<typeof useKimGame>;
