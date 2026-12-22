import { seedRoom, stateOf } from './seed-kit';

const seed = await seedRoom([
  ['Nora', 'pink-bunny'], ['Leo', 'blue-robot'], ['Bartholomew Jenkins', 'green-alien'],
], process.env.HEADLESS_TV_JOIN_HOST);
await seed.host.waitFor(() => seed.roomSize() === 4, 300_000);
await seed.host.waitFor(bot => bot.view('roster')?.some(seat => seat.suggestion === 'studsgolf') === true, 300_000);
await seed.host.command('configureGame', {
  gameId: 'studsgolf', mode: 'custom', settings: { start: '19', rounds: '1', seconds: '0', sound: 'off' },
});
await seed.host.command('startCountdown', {});
await seed.host.waitFor(bot => stateOf(bot)?.practice === true, 30_000);
for (const bot of seed.bots) {
  await bot.command('sendEvent', { event: { kind: 'ready', round: 0, match: 0, phase: 'aim', serial: 0 } });
}
await seed.host.waitFor(bot => {
  const seats = stateOf(bot)?.seats as { cheer: number }[] | undefined;
  return !!seats?.[3]?.cheer;
}, 300_000);
for (const [i, bot] of seed.bots.entries()) {
  await bot.waitFor(b => {
    const s = stateOf(b);
    return s?.practice === false && s.phase === 'aim' && s.active === i;
  }, 300_000);
  await bot.command('sendEvent', { event: {
    kind: 'strike', round: 0, match: 0, serial: stateOf(bot)?.serial, phase: 'aim', angle: -0.219, power: 0.73,
  } });
}
await seed.hold(300_000);
await seed.finish(0);
