import { seedRoom } from './seed-kit';

const seed = await seedRoom([['Ana', 'fox']]);
await seed.host.waitFor(() => seed.roomSize() >= 2);
await seed.host.command('configureGame', { gameId: 'trivia', mode: 'standard' });
await seed.host.command('startCountdown', {});
await seed.hold(90_000);
await seed.finish(0);
