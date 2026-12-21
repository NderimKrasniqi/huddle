import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Bartholomew Jenkins', 'green-alien']]);
await seed.host.waitFor(() => seed.roomSize() === 4, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'studsgolf') === true, 120_000);
await seed.host.command('configureGame', {
  gameId: 'studsgolf', mode: 'custom', settings: { rounds: '1', seconds: '45', sound: 'off' },
});
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'aim', 30_000);
await seed.hold(120_000);
await seed.finish(0);
