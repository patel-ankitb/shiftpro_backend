import "dotenv/config";

export default {
  expo: {
    name: "ShiftPro Employee",
    slug: "shiftpro-employee",
    version: "1.0.1",

    orientation: "portrait",

    icon: "./assets/icon.png",

    userInterfaceStyle: "automatic",

    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#2563eb"
    },

    assetBundlePatterns: ["**/*"],

    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.shiftpro.employee"
    },

    android: {
      package: "myselfviral.shiftproemployee",
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#2563eb"
      }
    },

    web: {
      favicon: "./assets/favicon.png"
    },

    extra: {
      API_URL: 'https://shiftpro.com.au',
      GOOGLE_CLIENT_ID: '448977004141-kes85qvr1da0ok2kj28n9trfgkqdhfgu.apps.googleusercontent.com',
      MICROSOFT_CLIENT_ID: 'db394423-67ef-4dce-bc32-079e6be1e343',
      eas: {
        projectId: "790e67aa-abb3-4303-8b44-6a7122c32e2e"
      }
    },
    plugins: [
      "expo-secure-store",
      "expo-font",
      "expo-asset",
      "expo-web-browser"
    ],
    scheme: "shiftpro"
  }
};
