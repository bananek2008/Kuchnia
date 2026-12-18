import { createAuthClient } from 'better-auth/react';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

export const authClient = createAuthClient({
  baseURL: 'https://cookforever-pl.vercel.app',
  plugins: [
    expoClient({
      scheme: 'cookforever',
      storagePrefix: 'cookforever',
      storage: SecureStore,
    }),
  ],
});
