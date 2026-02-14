import "dotenv/config";

export default {
  expo: {
    name: "ShiftPro Station",
    slug: "shiftpro-station",
    version: "1.0.3",

    orientation: "default",

    icon: "./assets/icon.png",

    userInterfaceStyle: "light",

    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },

    assetBundlePatterns: ["**/*"],

    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.shiftpro.station"
    },

    android: {
      package: "com.shiftpro.station",
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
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
        projectId: "4d749863-d070-4250-9db9-399d7139a8c7"
      }
    },

    plugins: [
      "expo-secure-store",
      "expo-font",
      "expo-asset",
      "expo-web-browser"
    ],

    scheme: "shiftpro-station"
  }
};
