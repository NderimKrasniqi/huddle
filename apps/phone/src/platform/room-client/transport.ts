import { nativeRelayUrl } from '@huddle/domain';

export * as seatStore from 'expo-secure-store';
export { lanDiscovery } from '../lan-discovery/native';

export const relayUrl = nativeRelayUrl(process.env.EXPO_PUBLIC_HUDDLE_RELAY_URL, __DEV__);
