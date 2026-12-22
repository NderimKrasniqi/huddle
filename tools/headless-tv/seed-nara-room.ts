import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Zara', 'purple-owl']], process.env.HEADLESS_TV_JOIN_HOST);
await seed.host.waitFor(() => seed.roomSize() === 4, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'nara') === true, 120_000);
await seed.host.command('configureGame', { gameId: 'nara', mode: 'custom', settings: { rounds: '7', seconds: '45' } });
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'practice', 30_000);
for (const bot of seed.bots) {
  await bot.command('sendEvent', { event: { kind: 'ready', phase: 'practice', match: 0, round: 0 } });
}
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'guess', 120_000);
for (const [i, bot] of seed.bots.entries()) {
  await bot.command('sendEvent', { event: { kind: 'guess', guess: i * 50, match: 0, round: 0 } });
}
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'answer', 120_000);
await seed.host.command('sendEvent', { event: { kind: 'pause', phase: 'answer', match: 0, round: 0 } });
await seed.hold(120_000);
await seed.finish(0);
