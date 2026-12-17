import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";

const WEBSITE_URL = "https://cookforever-pl.vercel.app";
const WEBSITE_ORIGIN = new URL(WEBSITE_URL).origin;

function openExternal(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

function shouldLoadInsideApp(url: string): boolean {
  if (
    url === "about:blank" ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return true;
  }

  if (/^(mailto:|tel:|sms:|intent:)/i.test(url)) {
    openExternal(url);
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.origin === WEBSITE_ORIGIN) {
    // Android WebView does not reliably hand APK files to the system installer.
    // Open the download endpoint in the browser so Android can download and install it.
    if (parsed.pathname === "/api/app-download") {
      openExternal(url);
      return false;
    }
    return true;
  }

  if (parsed.protocol === "https:" || parsed.protocol === "http:") {
    openExternal(url);
  }
  return false;
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadingError, setLoadingError] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (canGoBack) {
          webViewRef.current?.goBack();
          return true;
        }
        return false;
      }
    );

    return () => subscription.remove();
  }, [canGoBack]);

  const retry = () => {
    setLoadingError(false);
    setHasLoaded(false);
    setProgress(0);
    webViewRef.current?.reload();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F7F1" />
      <WebView
        ref={webViewRef}
        source={{ uri: WEBSITE_URL }}
        style={styles.webView}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        databaseEnabled
        cacheEnabled
        incognito={false}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        allowFileAccess
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        javaScriptCanOpenWindowsAutomatically
        setSupportMultipleWindows
        mixedContentMode="never"
        textZoom={100}
        pullToRefreshEnabled={Platform.OS === "android"}
        allowsBackForwardNavigationGestures
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        onShouldStartLoadWithRequest={(request) =>
          shouldLoadInsideApp(request.url)
        }
        onNavigationStateChange={(navigation) =>
          setCanGoBack(navigation.canGoBack)
        }
        onLoadStart={() => {
          setLoadingError(false);
          setProgress(0);
        }}
        onLoadProgress={(event) =>
          setProgress(event.nativeEvent.progress)
        }
        onLoadEnd={() => {
          setHasLoaded(true);
          setProgress(1);
        }}
        onError={(event) => {
          const failedUrl = event.nativeEvent.url ?? "";
          if (!failedUrl || failedUrl.startsWith(WEBSITE_ORIGIN)) {
            setLoadingError(true);
          }
          setHasLoaded(true);
        }}
        onOpenWindow={(event) => openExternal(event.nativeEvent.targetUrl)}
        onFileDownload={(event) =>
          openExternal(event.nativeEvent.downloadUrl)
        }
        onRenderProcessGone={() => {
          setLoadingError(true);
        }}
        onContentProcessDidTerminate={() => {
          webViewRef.current?.reload();
        }}
      />

      {!hasLoaded && !loadingError && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#466A4E" />
          <Text style={styles.loadingTitle}>CookForever</Text>
          <Text style={styles.loadingText}>Otwieranie Twojej przestrzeni…</Text>
        </View>
      )}

      {loadingError && (
        <View style={styles.errorOverlay}>
          <View style={styles.errorMark}>
            <Text style={styles.errorLeaf}>🥦</Text>
          </View>
          <Text style={styles.errorTitle}>Nie udało się połączyć</Text>
          <Text style={styles.errorText}>
            Sprawdź połączenie z internetem i spróbuj ponownie otworzyć CookForever.
          </Text>
          <Pressable onPress={retry} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Spróbuj ponownie</Text>
          </Pressable>
        </View>
      )}

      {hasLoaded && !loadingError && progress > 0 && progress < 1 && (
        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F7F7F1",
  },
  webView: {
    flex: 1,
    backgroundColor: "#F7F7F1",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F7F1",
  },
  loadingTitle: {
    marginTop: 16,
    color: "#293B2D",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  loadingText: {
    marginTop: 7,
    color: "#879184",
    fontSize: 12,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 34,
    backgroundColor: "#F7F7F1",
  },
  errorMark: {
    width: 76,
    height: 76,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF1E7",
  },
  errorLeaf: {
    fontSize: 38,
  },
  errorTitle: {
    marginTop: 22,
    color: "#293B2D",
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
  },
  errorText: {
    marginTop: 10,
    color: "#7F8A7B",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 22,
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#466A4E",
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  progressTrack: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "transparent",
  },
  progressBar: {
    height: 2,
    backgroundColor: "#72906E",
  },
});
