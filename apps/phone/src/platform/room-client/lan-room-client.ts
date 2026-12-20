import { RoomRefusal } from '@huddle/contracts/protocol';
import { nativeRelayUrl, normalizeRoomCode, ROOM_CODE_LENGTH } from '@huddle/domain';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { lanDiscovery } from '../lan-discovery/native';
import type { ConnectionProblem, JoinAvailability, PlayerSession, RoomClient, RoomViewName, RoomViews } from './index';
import { type Endpoint, endpointKey, IncompatibleTv, LocalNetworkDenied, localTvHosts, RoomMissing, TvLink, TvUnreachable } from './tv-link';

const DISCOVERY_TIMEOUT_MS = 4_000;
const AVAILABILITY_RETRY_MS = 3_000;
const AVAILABILITY_KEEPALIVE_MS = 10_000;
const SEAT_RECORD_KEY = 'huddle.seat.v2';
const RELAY_URL = nativeRelayUrl(process.env.EXPO_PUBLIC_HUDDLE_RELAY_URL, __DEV__);

type SeatRecord = Endpoint & {
  readonly sessionToken: string;
  readonly code: string;
};

export function lanRoomClient(): RoomClient {
  const links = new Map<string, TvLink>();
  const knownByCode = new Map<string, Endpoint>();
  const seatLinks = new Map<string, TvLink>();
  const attaching = new Map<string, Promise<TvLink | undefined>>();
  let previewLink: TvLink | undefined;
  let problem: ConnectionProblem | undefined;
  const problemListeners = new Set<() => void>();

  function setProblem(next: ConnectionProblem | undefined): void {
    if (problem === next) return;
    problem = next;
    for (const listener of problemListeners) listener();
  }

  function noted(error: unknown): unknown {
    if (error instanceof LocalNetworkDenied) setProblem('localNetworkDenied');
    else if (error instanceof IncompatibleTv) setProblem('incompatible');
    else if (error instanceof TvUnreachable) setProblem('unreachable');
    return error;
  }

  async function reaching<T>(step: () => Promise<T>): Promise<T> {
    try {
      const value = await step();
      setProblem(undefined);
      return value;
    } catch (error) {
      throw noted(error);
    }
  }

  async function linkFor(endpoint: Endpoint): Promise<TvLink> {
    const key = endpointKey(endpoint);
    let link = links.get(key);
    if (link === undefined) {
      link = new TvLink(endpoint);
      links.set(key, link);
    }
    if (!link.connected) await link.open();
    return link;
  }

  async function endpointForCode(raw: string): Promise<Endpoint | undefined> {
    const code = normalizeRoomCode(raw);
    if (code.length !== ROOM_CODE_LENGTH) return undefined;
    const known = knownByCode.get(code);
    if (known !== undefined) return known;
    let denied = false;
    const found = await lanDiscovery.find(code, DISCOVERY_TIMEOUT_MS).catch((error: unknown) => {
      if ((error as { code?: string }).code !== 'E_LOCAL_NETWORK_DENIED') throw error;
      if (RELAY_URL === undefined) throw new LocalNetworkDenied();
      denied = true;
      return null;
    });
    const hosts = localTvHosts(found?.hosts ?? []);
    if (found === null || hosts.length === 0) {
      return RELAY_URL === undefined ? undefined : { hosts: [], port: 0, relay: RELAY_URL, code, ...(denied ? { lanDenied: true } : {}) };
    }
    const endpoint = { hosts, port: found.port, code, relay: RELAY_URL };
    knownByCode.set(code, endpoint);
    return endpoint;
  }

  // Record writes run in order, so a slow forget can never wipe a newer join.
  let recordQueue: Promise<unknown> = Promise.resolve();
  function queued<T>(step: () => Promise<T>): Promise<T> {
    const next = recordQueue.then(step, step);
    recordQueue = next.catch(() => undefined);
    return next;
  }

  function readRecord(): Promise<SeatRecord | undefined> {
    return queued(async () => {
      try {
        const raw = await SecureStore.getItemAsync(SEAT_RECORD_KEY);
        return raw === null ? undefined : (JSON.parse(raw) as SeatRecord);
      } catch {
        return undefined;
      }
    });
  }

  function writeRecord(record: SeatRecord | undefined): Promise<void> {
    return queued(async () => {
      try {
        if (record === undefined) await SecureStore.deleteItemAsync(SEAT_RECORD_KEY);
        else await SecureStore.setItemAsync(SEAT_RECORD_KEY, JSON.stringify(record));
      } catch {
        // Without the record the phone only fails to find its seat after a relaunch.
      }
    });
  }

  // A seated link answers to its TV, not an address, so a new TV at the same address gets a fresh link.
  function keepForSeat(link: TvLink): void {
    for (const [key, value] of links) if (value === link) links.delete(key);
    if (link.tvInstanceId !== undefined) links.set(link.tvInstanceId, link);
  }

  function seatLink(sessionToken: string): Promise<TvLink | undefined> {
    const known = seatLinks.get(sessionToken);
    if (known !== undefined) return Promise.resolve(known);
    let pending = attaching.get(sessionToken);
    if (pending === undefined) {
      pending = (async () => {
        const record = await readRecord();
        if (record === undefined || record.sessionToken !== sessionToken) return undefined;
        const link = await linkFor({ ...record, hosts: localTvHosts(record.hosts), relay: RELAY_URL });
        const session = await link.request('resumeSession', { sessionToken });
        if (session === null) return undefined;
        link.seatToken = sessionToken;
        seatLinks.set(sessionToken, link);
        keepForSeat(link);
        return link;
      })().finally(() => attaching.delete(sessionToken));
      attaching.set(sessionToken, pending);
    }
    return pending;
  }

  function useLink(token: string | undefined): TvLink | undefined {
    const [link, setLink] = useState<TvLink | undefined>(() => (token === undefined ? undefined : seatLinks.get(token)));
    useEffect(() => {
      if (token === undefined) return;
      let live = true;
      seatLink(token)
        .then((found) => {
          if (live) setLink(found);
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, [token]);
    return token === undefined ? undefined : link?.seatToken === token ? link : seatLinks.get(token);
  }

  return {
    joinAddress: (code) => {
      const endpoint = knownByCode.get(code);
      if (!endpoint?.tvInstanceId) return undefined;
      return { hosts: endpoint.hosts, port: endpoint.port, tvInstanceId: endpoint.tvInstanceId, relay: endpoint.relay };
    },
    rememberTv: (code, lan) => {
      const normalized = normalizeRoomCode(code);
      const hosts = localTvHosts(lan.hosts);
      // Only a relay configured by this build may receive a player's room traffic.
      const relay = lan.relay === undefined ? undefined : RELAY_URL;
      if (hosts.length === 0 && !relay) return;
      knownByCode.set(normalized, {
        hosts,
        port: lan.port,
        tvInstanceId: lan.tvInstanceId,
        code: normalized,
        relay,
      });
    },

    useView: <Name extends RoomViewName>(name: Name, sessionToken: string | undefined) => {
      const link = useLink(sessionToken);
      return useSyncExternalStore(
        (listener) => (link === undefined ? () => {} : link.subscribe(listener)),
        () => link?.view(name) as RoomViews[Name] | undefined,
      );
    },

    useJoinAvailability: (code) => {
      const [answer, setAnswer] = useState<{ code: string; value: JoinAvailability } | undefined>();
      useEffect(() => {
        if (code === undefined) return;
        let live = true;
        let watched: TvLink | undefined;
        let unsubscribe = () => {};
        const show = (value: JoinAvailability) => {
          if (live) setAnswer({ code, value });
        };
        let asking = false;
        let lastPing = Date.now();
        const ask = async () => {
          if (asking) return;
          asking = true;
          try {
            const value = await reaching(async () => {
              const endpoint = await endpointForCode(code);
              if (endpoint === undefined) return null;
              const link = await linkFor(endpoint);
              if (link !== watched) {
                unsubscribe();
                watched = link;
                // The TV pushes changes to a form that asked, so later answers arrive on their own.
                unsubscribe = link.subscribe(() => {
                  const pushed = link.view('availability');
                  if (pushed !== undefined) show(pushed as JoinAvailability);
                });
              }
              return (await link.request('joinAvailability', { code })) as JoinAvailability;
            });
            show(value);
          } catch (error) {
            if (error instanceof RoomMissing) show(null);
          } finally {
            asking = false;
          }
        };
        void ask();
        const keepWatching = setInterval(() => {
          if (watched?.connected !== true) {
            void ask();
          } else if (Date.now() - lastPing >= AVAILABILITY_KEEPALIVE_MS) {
            lastPing = Date.now();
            watched.ping();
          }
        }, AVAILABILITY_RETRY_MS);
        return () => {
          live = false;
          unsubscribe();
          clearInterval(keepWatching);
        };
      }, [code]);
      return code !== undefined && answer?.code === code ? answer.value : undefined;
    },

    command: async (name, sessionToken, args) => {
      if (name === 'leaveRoom') {
        const link = await seatLink(sessionToken).catch(() => undefined);
        await link?.request('leaveRoom', {}).catch((error: unknown) => {
          if (!(error instanceof TvUnreachable)) throw error;
        });
        if (link !== undefined) link.seatToken = undefined;
        seatLinks.delete(sessionToken);
        await writeRecord(undefined);
        return;
      }
      const link = await seatLink(sessionToken);
      if (link === undefined) throw new RoomRefusal({ kind: 'notInRoom' });
      await link.request(name, args);
    },

    joinRoom: async (args) => {
      const endpoint = await reaching(() => endpointForCode(args.code));
      if (endpoint === undefined) throw new RoomRefusal({ kind: 'roomNotFound', code: normalizeRoomCode(args.code) });
      const link = await reaching(() => linkFor(endpoint)).catch((error: unknown) => {
        if (error instanceof RoomMissing) throw new RoomRefusal({ kind: 'roomNotFound', code: normalizeRoomCode(args.code) });
        throw error;
      });
      const seat = (await link.request('joinRoom', args)) as Awaited<ReturnType<RoomClient['joinRoom']>>;
      link.seatToken = seat.sessionToken;
      seatLinks.set(seat.sessionToken, link);
      keepForSeat(link);
      await writeRecord({
        sessionToken: seat.sessionToken,
        code: seat.code,
        hosts: link.hosts,
        port: link.port,
        ...(link.tvInstanceId === undefined ? {} : { tvInstanceId: link.tvInstanceId }),
      });
      return seat;
    },

    savedSeatToken: async () => (await readRecord())?.sessionToken,

    forgetSeat: async (sessionToken) => {
      const record = await readRecord();
      if (record?.sessionToken === sessionToken) await writeRecord(undefined);
      const link = seatLinks.get(sessionToken);
      if (link !== undefined) link.seatToken = undefined;
      seatLinks.delete(sessionToken);
    },

    lookupSession: async (sessionToken): Promise<PlayerSession | null> => {
      const record = await readRecord();
      if (record === undefined || record.sessionToken !== sessionToken) return null;
      const link = await seatLink(sessionToken);
      return link === undefined ? null : ((link.view('session') as PlayerSession | null | undefined) ?? null);
    },

    previewSeat: async (args) => {
      const endpoint = await endpointForCode(args.code);
      if (endpoint === undefined) return;
      previewLink = await linkFor(endpoint);
      await previewLink.request('previewSeat', args);
    },

    clearSeatPreview: async (previewKey) => {
      await previewLink?.request('clearSeatPreview', { previewKey });
    },

    heartbeat: async (sessionToken) => {
      seatLinks.get(sessionToken)?.ping();
    },

    useConnectionProblem: () =>
      useSyncExternalStore(
        (listener) => {
          problemListeners.add(listener);
          return () => problemListeners.delete(listener);
        },
        () => problem,
      ),

    retryConnection: () => setProblem(undefined),
  };
}
