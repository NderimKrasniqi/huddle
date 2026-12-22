import type { TvGameScreenProps } from '@huddle/domain';
import { useOncePerKey, useReturningToRoom } from '@huddle/ui/game-kit';
import { useEffect, useRef } from 'react';
import { beatOf } from './state';
import type { TriviaState } from './types';

const cues = {
  answer: require('../sounds/answer.wav'),
  enter: require('../sounds/enter.wav'), exit: require('../sounds/exit.wav'),
  hit: require('../sounds/hit.wav'), miss: require('../sounds/miss.wav'),
  ready: require('../sounds/ready.wav'), tick: require('../sounds/tick.wav'), one: require('../sounds/one.wav'),
  start: require('../sounds/start.wav'), question: require('../sounds/question.wav'),
  lock: require('../sounds/lock.wav'), timeout: require('../sounds/timeout.wav'),
  right: require('../sounds/right.wav'), wrong: require('../sounds/wrong.wav'),
  urgent: require('../sounds/urgent.wav'), final: require('../sounds/final.wav'),
};

type SoundFactory = NonNullable<TvGameScreenProps<TriviaState>['createSound']>;
type Cue = keyof typeof cues;

function useCue(createSound: SoundFactory | undefined, cue: Cue | undefined, key: string) {
  const voice = useRef<ReturnType<SoundFactory> | undefined>(undefined);
  useEffect(() => () => {
    voice.current?.remove();
    voice.current = undefined;
  }, []);
  useOncePerKey(cue && key + cue, () => {
    if (!createSound || !cue) return;
    try {
      if (!voice.current) voice.current = createSound(cues[cue]);
      else {
        voice.current.pause();
        voice.current.replace(cues[cue]);
      }
      voice.current.play();
    } catch {
      // Audio output can be unavailable on a TV or blocked until a browser gesture.
    }
  });
}

export function useStageSound({ createSound, state }: TvGameScreenProps<TriviaState>, seconds: number) {
  const exit = useReturningToRoom();
  const { phase, questionIndex } = state;
  const urgent = phase === 'question' && seconds <= 3;
  const cue = exit ? 'exit' : phase === 'practice' ? 'enter' : phase === 'ready' ? 'ready'
    : phase === 'countdown' ? seconds <= 1 ? 'one' : 'tick'
    : urgent ? 'urgent' : phase === 'question' ? questionIndex ? 'question' : 'start'
    : phase === 'reveal' ? 'answer' : phase === 'finished' ? 'final' : undefined;
  useCue(createSound, cue, beatOf(state) + (urgent || phase === 'countdown' ? Math.max(1, seconds) : ''));
}

export function useControllerSound(createSound: SoundFactory | undefined, state: TriviaState, id: string) {
  const trial = state.practiceAnswers[id];
  const choice = state.answers[id];
  const { phase } = state;
  const cue = phase === 'practice' && trial !== undefined ? trial === 1 ? 'hit' : 'miss'
    : phase === 'reveal' ? state.revealVerdicts?.[id] ? 'right' : 'wrong'
    : (phase === 'question' || phase === 'locked') && choice !== undefined ? 'lock'
    : phase === 'locked' ? 'timeout' : undefined;
  useCue(createSound, cue, String(state.questionIndex));
}
