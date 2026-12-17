import fs from "node:fs";
import path from "node:path";
import type { ExpoConfig } from "expo/config";

const backgroundPath = path.join(process.cwd(), "assets", "icon-background.json");
let iconBackground = "#F7F8F3";

try {
  const saved = JSON.parse(fs.readFileSync(backgroundPath, "utf8")) as {
    backgroundColor?: string;
  };
  if (typeof saved.backgroundColor === "string" && /^#[0-9a-f]{6}$/i.test(saved.backgroundColor)) {
    iconBackground = saved.backgroundColor;
  }
} catch {
  // The asset preparation step creates this file before the Android prebuild.
}

const config: ExpoConfig = {
  name: "CookForever",
  slug: "cookforever-mobile",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "light",
  scheme: "cookforever",
  icon: "./assets/icon.png",
  splash: {
    image: "./assets/splash.png",
    resizeMode: "contain",
    backgroundColor: iconBackground,
  },
  assetBundlePatterns: ["**/*"],
  android: {
    package: "pl.cookforever.mobile",
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: iconBackground,
    },
  },
  ios: {
    bundleIdentifier: "pl.cookforever.mobile",
    supportsTablet: true,
  },
  updates: {
    enabled: false,
  },
  runtimeVersion: "1.0.0",
  extra: {
    websiteUrl: "https://cookforever-pl.vercel.app",
  },
};

export default config;
