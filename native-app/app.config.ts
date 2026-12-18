import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'CookForever',
  slug: 'cookforever-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  scheme: 'cookforever',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0A8E3D',
  },
  assetBundlePatterns: ['**/*'],
  plugins: [
    'expo-secure-store',
    ['expo-image-picker', { photosPermission: 'CookForever potrzebuje dostępu do zdjęć, aby dodawać fotografie przepisów i ikonę aplikacji.' }],
  ],
  android: {
    package: 'pl.cookforever.mobile',
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0A8E3D',
    },
  },
  ios: { bundleIdentifier: 'pl.cookforever.mobile', supportsTablet: true },
  updates: { enabled: false },
  runtimeVersion: '1.0.0',
};

export default config;
