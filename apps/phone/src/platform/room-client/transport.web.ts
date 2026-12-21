// A browser always joins through the server that delivered the controller.
export const lanDiscovery = undefined;
export const relayUrl = window.location.origin.replace(/^http/u, 'ws');

export const seatStore = {
  getItemAsync: async (key: string) => window.sessionStorage.getItem(key),
  setItemAsync: async (key: string, value: string) => window.sessionStorage.setItem(key, value),
  deleteItemAsync: async (key: string) => window.sessionStorage.removeItem(key),
};
