import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Zara', 'purple-owl']]);
await seed.host.waitFor(() => seed.roomSize() === 4, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'soffpanelen') === true, 120_000);
await seed.host.command('configureGame', { gameId: 'soffpanelen', mode: 'custom', settings: { seconds: '60' } });
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'voting', 30_000);
for (const [i, bot] of seed.bots.entries()) {
  await bot.command('sendEvent', { event: { kind: 'pick', choice: i % 2, match: 0, round: 0 } });
  await bot.command('sendEvent', { event: { kind: 'guess', guess: 2, match: 0, round: 0 } });
}
await seed.hold(90_000);
await seed.finish(0);
