import fs from 'node:fs';

import { roomJoinLink, type AvatarId } from '@huddle/domain';

import { Bot } from './bot';
import { type HeadlessTv, startHeadlessTv } from './headless-tv';

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

type SeedTv = Pick<HeadlessTv, 'code' | 'url' | 'close'>;

export type Seed = {
  readonly tv: SeedTv;
  readonly bots: readonly Bot[];
  readonly host: Bot;
  readonly roomSize: () => number;
  readonly hold: (defaultMs: number) => Promise<void>;
  readonly finish: (exitCode: number) => Promise<never>;
};

export async function seedRoom(players: readonly (readonly [string, AvatarId])[], joinHost?: string): Promise<Seed> {
  const codeFile = process.argv[2];
  const tv = await seedTv();
  const bots: Bot[] = [];
  for (const [nickname, avatar] of players) {
    const bot = await Bot.connect(tv.url, nickname);
    await bot.command('joinRoom', { code: tv.code, nickname, avatar });
    bot.startBeating();
    bots.push(bot);
  }
  const host = bots[0]!;
  const endpoint = joinHost && host.tvInstanceId
    ? { hosts: [joinHost], port: Number(new URL(tv.url).port), tvInstanceId: host.tvInstanceId }
    : undefined;
  const query = endpoint ? new URL(roomJoinLink(tv.code, endpoint)).search : '';
  if (codeFile !== undefined) fs.writeFileSync(codeFile, tv.code + query);
  console.log(`Seeded room ${tv.code} on ${tv.url} with ${bots.map((bot) => bot.name).join(', ')}`);
  return {
    tv,
    bots,
    host,
    roomSize: () => host.view('roster')?.length ?? 0,
    hold: (defaultMs) => sleep(Number(process.env.HOLD_MS ?? defaultMs)),
    finish: async (exitCode) => {
      for (const bot of bots) bot.close();
      await tv.close();
      process.exit(exitCode);
    },
  };
}

async function seedTv(): Promise<SeedTv> {
  const url = process.env.TV_URL;
  if (url === undefined) return await startHeadlessTv();
  const probe = await Bot.connect(url, 'probe');
  const code = probe.roomCode ?? '';
  probe.close();
  return { url, code, close: async () => {} };
}

export function stateOf(bot: Bot): Record<string, unknown> | undefined {
  const running = bot.view('running');
  return running?.kind === 'running' ? (running.state as Record<string, unknown>) : undefined;
}
