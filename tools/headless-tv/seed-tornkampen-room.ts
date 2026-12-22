import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([
  ['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Bartholomew Jenkins', 'green-alien'],
  ['Zoe', 'mushroom'], ['Max', 'planet'],
], process.env.HEADLESS_TV_JOIN_HOST);
await seed.host.waitFor(() => seed.roomSize() === 6, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'tornkampen') === true, 120_000);
await seed.host.command('configureGame', {
  gameId: 'tornkampen', mode: 'custom', settings: { rounds: '1', seconds: '45', pattern: 'mixed', pace: 'fast', sound: 'off' },
});
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'practice', 30_000);
for (const bot of seed.bots) {
  await bot.command('sendEvent', { event: { kind: 'ready', round: 0, match: 0 } });
}
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'play', 120_000);
await seed.hold(120_000);
await seed.finish(0);
