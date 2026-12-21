import * as Speech from 'expo-speech';

function cleanForSpeech(text = '') {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/[•→✓]/g, ', ')
    .replace(/₹/g, 'rupees ')
    .replace(/\$/g, 'dollars ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakText(text, { onStart, onDone, language = 'en-IN', rate = 0.98 } = {}) {
  try {
    const cleaned = cleanForSpeech(text);
    if (!cleaned) return;
    Speech.stop();
    if (onStart) onStart();
    Speech.speak(cleaned, {
      language,
      rate,
      pitch: 1.03,
      onDone: () => onDone && onDone(),
      onStopped: () => onDone && onDone(),
      onError: () => onDone && onDone(),
    });
  } catch {
    if (onDone) onDone();
  }
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {
    // ignore
  }
}
