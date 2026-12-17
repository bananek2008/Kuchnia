import type { ExpoConfig } from "expo/config";

const projectId=process.env.EAS_PROJECT_ID;
const config:ExpoConfig={
 name:"CookForever 🥦",
 slug:"cookforever-mobile",
 version:"1.0.0",
 orientation:"portrait",
 userInterfaceStyle:"light",
 scheme:"cookforever",
 icon:"./assets/icon.png",
 splash:{image:"./assets/splash.png",resizeMode:"contain",backgroundColor:"#F7F8F3"},
 assetBundlePatterns:["**/*"],
 android:{package:"pl.cookforever.mobile",versionCode:Number(process.env.ANDROID_VERSION_CODE??1),adaptiveIcon:{foregroundImage:"./assets/adaptive-icon.png",backgroundColor:"#F7F8F3"}},
 ios:{bundleIdentifier:"pl.cookforever.mobile",supportsTablet:true},
 plugins:["expo-secure-store"],
 updates:projectId?{url:`https://u.expo.dev/${projectId}`,checkAutomatically:"ON_LOAD",fallbackToCacheTimeout:0}:{enabled:false},
 runtimeVersion:{policy:"appVersion"},
 extra:{websiteUrl:"https://cookforever-pl.vercel.app",eas:projectId?{projectId}:undefined}
};
export default config;
