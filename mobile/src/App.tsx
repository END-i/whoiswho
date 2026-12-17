import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Keyboard, KeyboardAvoidingView, Linking, Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { answerScript, ASK_BACK, cameraDir, parseMessage, routeUrl, splitQuestion } from './bridge';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Гра вбудована в застосунок (plugins/with-game.js) і відкривається з файлів телефона — інтернет не потрібен
const GAME_DIR = Platform.OS === 'android' ? 'file:///android_asset/www/' : `${Paths.bundle.uri.replace(/\/?$/, '/')}www/`;
const BACKGROUND = { light: '#FFF5EA', dark: '#1A1224' }; // --bg гри (src/App.svelte)

async function share(name: string, data: string) {
  const file = new File(Paths.cache, name);
  await file.write(data, { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png' });
}

// Повні знімки з камери з минулих запусків: фото гравців мають зникати з телефона, коли їх видалили у грі
function clearCamera() {
  const uri = Platform.OS === 'android' ? cameraDir(Paths.cache.uri) : null;
  if (!uri) return;
  try {
    const dir = new Directory(uri);
    if (dir.exists) for (const f of dir.list()) if (f instanceof File && /^image-.*\.jpg$/.test(f.name)) f.delete();
  } catch { /* теки немає або вона недоступна — гра працює далі */ }
}

function Game() {
  const web = useRef<WebView<object>>(null);
  const [run, setRun] = useState(0); // новий ключ — новий WebView (система могла закрити його процес)
  const dark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();

  // iPhone: з відкритою клавіатурою WebView зсуває всю сторінку разом зі смугою під годинником — тоді її малює оболонка
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const subs = [Keyboard.addListener('keyboardWillShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);

  useEffect(clearCamera, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(ASK_BACK);
      return true; // чи виходити, вирішує відповідь гри
    });
    return () => sub.remove();
  }, []);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    const m = parseMessage(e.nativeEvent.data);
    if (m?.type === 'awake') (m.on ? activateKeepAwakeAsync() : deactivateKeepAwake()).catch(() => {});
    else if (m?.type === 'share') share(m.name, m.data).catch(() => {}); // закрили меню — не помилка
    else if (m?.type === 'confirm') {
      const answer = (yes: boolean) => () => web.current?.injectJavaScript(answerScript(m.id, yes));
      Alert.alert(...splitQuestion(m.text), [{ text: m.no, style: 'cancel', onPress: answer(false) }, { text: m.yes, onPress: answer(true) }], { cancelable: false });
    }
    else if (m?.type === 'back' && !m.handled) BackHandler.exitApp();
  }, []);

  const restart = () => { deactivateKeepAwake().catch(() => {}); setRun((n) => n + 1); }; // гра збережена — відкриється там само
  const ready = () => { SplashScreen.hideAsync().catch(() => {}); };
  const backgroundColor = dark ? BACKGROUND.dark : BACKGROUND.light;

  return (
    // iPhone: гра сама тримає відступи (safe-area-inset у стилях); Android — відступи дає оболонка
    // Android малює застосунок на весь екран і під клавіатурою: KeyboardAvoidingView піднімає гру над нею, на iPhone це робить сам WebView
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} keyboardVerticalOffset={-insets.bottom} style={[styles.fill, { backgroundColor }]}>
    <View style={[styles.fill, Platform.OS === 'android' && { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="auto" />
      <WebView<object>
        key={run}
        ref={web}
        source={{ uri: `${GAME_DIR}index.html` }}
        originWhitelist={['*']}
        allowFileAccess
        allowingReadAccessToURL={GAME_DIR}
        onShouldStartLoadWithRequest={({ url }) => {
          const to = routeUrl(url, GAME_DIR);
          if (to === 'browser') Linking.openURL(url).catch(() => {});
          return to === 'stay';
        }}
        setSupportMultipleWindows={false}
        onMessage={onMessage}
        onLoadEnd={ready}
        onError={ready}
        onContentProcessDidTerminate={restart}
        onRenderProcessGone={restart}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        contentInsetAdjustmentBehavior="never"
        overScrollMode="never"
        textZoom={100}
        // інакше iPhone робить із чисел у питаннях посилання «подзвонити»; саме список: від рядка Android-версія падає на старті
        dataDetectorTypes={['none']}
        webviewDebuggingEnabled={__DEV__}
        style={[styles.fill, { backgroundColor }]}
      />
      {typing && <View pointerEvents="none" style={[styles.strip, { height: insets.top, backgroundColor }]} />}
    </View>
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return <SafeAreaProvider><Game /></SafeAreaProvider>;
}

const styles = StyleSheet.create({ fill: { flex: 1 }, strip: { position: 'absolute', top: 0, left: 0, right: 0 } });
