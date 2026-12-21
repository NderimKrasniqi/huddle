import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([
  ['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Zara', 'purple-owl'],
  ['Bartholomew Jenkins', 'green-alien'], ['Max', 'teal-bear'], ['Pip', 'mint-cat'],
  ['Elin', 'planet'], ['Nina', 'moon'], ['Milo', 'star'],
]);
await seed.host.waitFor(() => seed.roomSize() === 10, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'ordjakten') === true, 120_000);
await seed.host.command('configureGame', {
  gameId: 'ordjakten', mode: 'custom', settings: { rounds: '1', seconds: '30', side: '6' },
});
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.phase === 'race', 30_000);
await seed.hold(120_000);
await seed.finish(0);
