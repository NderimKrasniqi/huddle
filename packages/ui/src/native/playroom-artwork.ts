import type { AvatarId, GameSettingIcon } from '@huddle/contracts';
import type { ImageSourcePropType } from 'react-native';

function nativeAsset(load: () => number): ImageSourcePropType {
  try {
    return load();
  } catch {
    return 0;
  }
}

export const PLAYROOM_AVATARS: Readonly<Record<AvatarId, ImageSourcePropType>> = {
  fox: nativeAsset(() => require('../../assets/playroom/avatars/fox.png')),
  'green-alien': nativeAsset(() => require('../../assets/playroom/avatars/green-alien.png')),
  'pink-bunny': nativeAsset(() => require('../../assets/playroom/avatars/pink-bunny.png')),
  'blue-robot': nativeAsset(() => require('../../assets/playroom/avatars/blue-robot.png')),
  'purple-owl': nativeAsset(() => require('../../assets/playroom/avatars/purple-owl.png')),
  'yellow-robot': nativeAsset(() => require('../../assets/playroom/avatars/yellow-robot.png')),
  'red-robot': nativeAsset(() => require('../../assets/playroom/avatars/red-robot.png')),
  'teal-bear': nativeAsset(() => require('../../assets/playroom/avatars/teal-bear.png')),
  'mint-cat': nativeAsset(() => require('../../assets/playroom/avatars/mint-cat.png')),
  puppy: nativeAsset(() => require('../../assets/playroom/avatars/puppy.png')),
  sun: nativeAsset(() => require('../../assets/playroom/avatars/sun.png')),
  jelly: nativeAsset(() => require('../../assets/playroom/avatars/jelly.png')),
  cat: nativeAsset(() => require('../../assets/playroom/avatars/cat.png')),
  moon: nativeAsset(() => require('../../assets/playroom/avatars/moon.png')),
  bolt: nativeAsset(() => require('../../assets/playroom/avatars/bolt.png')),
  toast: nativeAsset(() => require('../../assets/playroom/avatars/toast.png')),
  clover: nativeAsset(() => require('../../assets/playroom/avatars/clover.png')),
  planet: nativeAsset(() => require('../../assets/playroom/avatars/planet.png')),
  bow: nativeAsset(() => require('../../assets/playroom/avatars/bow.png')),
  bear: nativeAsset(() => require('../../assets/playroom/avatars/bear.png')),
  gamepad: nativeAsset(() => require('../../assets/playroom/avatars/gamepad.png')),
  bunny: nativeAsset(() => require('../../assets/playroom/avatars/bunny.png')),
  bell: nativeAsset(() => require('../../assets/playroom/avatars/bell.png')),
  drop: nativeAsset(() => require('../../assets/playroom/avatars/drop.png')),
  star: nativeAsset(() => require('../../assets/playroom/avatars/star.png')),
  candy: nativeAsset(() => require('../../assets/playroom/avatars/candy.png')),
  apple: nativeAsset(() => require('../../assets/playroom/avatars/apple.png')),
  mushroom: nativeAsset(() => require('../../assets/playroom/avatars/mushroom.png')),
  note: nativeAsset(() => require('../../assets/playroom/avatars/note.png')),
  dice: nativeAsset(() => require('../../assets/playroom/avatars/dice.png')),
};

export const PLAYROOM_ARTWORK = {
  brand: {
    wordmark: nativeAsset(() => require('../../assets/playroom/brand/wordmark.png')),
    poster: nativeAsset(() => require('../../assets/playroom/brand/poster.png')),
    phone: nativeAsset(() => require('../../assets/playroom/brand/phone.png')),
  },
  props: {
    players: nativeAsset(() => require('../../assets/playroom/props/players.png')),
    tune: nativeAsset(() => require('../../assets/playroom/props/tune.png')),
    crown: nativeAsset(() => require('../../assets/playroom/props/crown.png')),
    play: nativeAsset(() => require('../../assets/playroom/props/play.png')),
    scan: nativeAsset(() => require('../../assets/playroom/props/scan.png')),
    check: nativeAsset(() => require('../../assets/playroom/props/check.png')),
  },
  status: {
    loading: PLAYROOM_AVATARS.fox,
    waiting: PLAYROOM_AVATARS['blue-robot'],
    roomFull: PLAYROOM_AVATARS.puppy,
    roomNotFound: PLAYROOM_AVATARS['green-alien'],
    disconnected: PLAYROOM_AVATARS['teal-bear'],
    paused: PLAYROOM_AVATARS['pink-bunny'],
    leftRoom: PLAYROOM_AVATARS['purple-owl'],
  },
} as const;

export type PlayroomStatusArt = keyof typeof PLAYROOM_ARTWORK.status;

export const PLAYROOM_SETTING_ICONS: Readonly<Record<GameSettingIcon, ImageSourcePropType>> = {
  count: nativeAsset(() => require('../../assets/playroom/settings/count.png')),
  difficulty: nativeAsset(() => require('../../assets/playroom/settings/difficulty.png')),
  timer: nativeAsset(() => require('../../assets/playroom/settings/timer.png')),
  category: nativeAsset(() => require('../../assets/playroom/settings/category.png')),
  scoring: nativeAsset(() => require('../../assets/playroom/settings/scoring.png')),
  results: nativeAsset(() => require('../../assets/playroom/settings/results.png')),
  players: nativeAsset(() => require('../../assets/playroom/settings/players.png')),
};

const GAME_ART: Readonly<Record<string, ImageSourcePropType>> = {
  tornkampen: nativeAsset(() => require('../../assets/playroom/games/tornkampen.png')),
  studsgolf: nativeAsset(() => require('../../assets/playroom/games/studsgolf.png')),
  ordjakten: nativeAsset(() => require('../../assets/playroom/games/ordjakten.png')),
  nara: nativeAsset(() => require('../../assets/playroom/games/nara.png')),
  soffpanelen: nativeAsset(() => require('../../assets/playroom/games/soffpanelen.png')),
  trivia: nativeAsset(() => require('../../assets/playroom/games/trivia.png')),
};

export function playroomGameArt(gameId: string): ImageSourcePropType | undefined {
  return GAME_ART[gameId];
}
