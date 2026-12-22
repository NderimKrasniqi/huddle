import { seedRoom } from './seed-kit';

const seed = await seedRoom([['Ana', 'fox']], process.env.HEADLESS_TV_JOIN_HOST);
await seed.host.waitFor(() => seed.roomSize() >= 2, 240_000);
await seed.host.command('configureGame', { gameId: 'trivia', mode: 'standard' });
await seed.host.command('startCountdown', {});
await seed.host.command('sendEvent', { event: { kind: 'ready', questionIndex: 0 } });
await seed.hold(90_000);
await seed.finish(0);
