import AsyncStorage from '@react-native-async-storage/async-storage';

const STATE_KEY = '@nemo_ai_state_v1';
const SESSION_KEY = '@nemo_ai_session_v1';
const SETTINGS_KEY = '@nemo_ai_settings_v1';

export async function loadAppState() {
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn('Failed to load app state:', err);
    return null;
  }
}

export async function saveAppState(state) {
  try {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save app state:', err);
  }
}

export async function loadSession() {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveSession(session) {
  try {
    if (!session) {
      await AsyncStorage.removeItem(SESSION_KEY);
    } else {
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch (err) {
    console.warn('Failed to save session:', err);
  }
}

export async function loadClientSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveClientSettings(settings) {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Failed to save client settings:', err);
  }
}

export async function clearAllLocalData() {
  try {
    await AsyncStorage.multiRemove([STATE_KEY, SESSION_KEY]);
  } catch (err) {
    console.warn('Failed to clear local data:', err);
  }
}
