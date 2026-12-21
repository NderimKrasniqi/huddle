import type { TvGameScreenProps } from '@huddle/domain';

import type { State } from './state';

type Factory = NonNullable<TvGameScreenProps<State>['createSound']>;
let context: AudioContext | undefined;
const clips = new Map<string, Promise<AudioBuffer>>();

// Safari requires the context to start during the user's tap, often in the lobby.
function unlock() {
  if (typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  if (context.state !== 'running') void context.resume().catch(() => undefined);
}

if (typeof window !== 'undefined') {
  for (const event of ['click', 'touchend', 'keydown']) {
    window.addEventListener(event, unlock, { once: true, passive: true });
  }
}

function load(asset: number, ctx: AudioContext) {
  const uri = String(asset);
  const cached = clips.get(uri);
  if (cached) return cached;
  const clip = fetch(uri).then(r => r.arrayBuffer()).then(bytes => ctx.decodeAudioData(bytes));
  clips.set(uri, clip);
  void clip.catch(() => clips.delete(uri));
  return clip;
}

const createClip: Factory = asset => {
  const playing = new Set<AudioBufferSourceNode>();
  if (context) void load(asset, context);
  let generation = 0;
  let file = asset;
  function stop() {
    generation++;
    playing.forEach(source => source.stop());
    playing.clear();
  }
  return {
    play() {
      unlock();
      const ctx = context;
      if (!ctx) return;
      const token = generation;
      const start = performance.now();
      const resumed = ctx.state === 'running' ? undefined : ctx.resume();
      void Promise.all([load(file, ctx), resumed]).then(([buffer]) => {
        const delay = (performance.now() - start) / 1000;
        if (token !== generation || delay >= (buffer.duration > 1 ? buffer.duration : 0.25)) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => playing.delete(source);
        playing.add(source);
        source.start(0, buffer.duration > 1 ? delay : 0);
      }).catch(() => undefined);
    },
    pause: stop, remove: stop,
    replace(next) { stop(); file = next; },
  };
};

export function audioFactory(create?: Factory) {
  return create ? createClip : undefined;
}
