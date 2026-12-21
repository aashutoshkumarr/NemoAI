import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'nemo-reminders';

// Show banner & list even when the app is open in foreground
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Silent fallback if notification module unavailable
}

export async function ensureNotificationSetup() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Nemo AI Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#2A9D8F',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (err) {
    console.warn('Notification setup skipped:', err?.message);
    return false;
  }
}

/**
 * Schedules a real OS-level local notification that fires even when Nemo AI is closed.
 */
export async function scheduleTestNotification({ screen = 'Goals', safeSpendText = '' } = {}) {
  const granted = await ensureNotificationSetup();
  if (!granted) {
    return {
      ok: false,
      message: 'Notification permission denied. Enable notifications in Android Settings for Nemo AI.',
    };
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Nemo AI • Money Check-In',
        body: safeSpendText
          ? `Your safe-to-spend today is ${safeSpendText}. Tap to review your plans.`
          : 'You have upcoming savings & budget milestones. Tap to open Nemo AI.',
        data: { screen },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: CHANNEL_ID,
      },
    });
    return {
      ok: true,
      message: 'Scheduled! Close or minimize the app — alert arrives in ~3 seconds.',
    };
  } catch (err) {
    return {
      ok: false,
      message: err?.message || 'Could not schedule local notification on this device.',
    };
  }
}

/**
 * Syncs recurring OS-level reminders whenever user toggles Preferences in Settings.
 */
export async function syncScheduledReminders(prefs = {}) {
  try {
    const anyEnabled =
      prefs.budgetReminders || prefs.savingsReminders || prefs.monthlySummary;
    if (!anyEnabled) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }

    const granted = await ensureNotificationSetup();
    if (!granted) return;

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (prefs.budgetReminders) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Nemo Budget Check-In',
          body: 'Quick 30-second check: see how much you can safely spend today.',
          data: { screen: 'Budgets' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 20,
          minute: 0,
          channelId: CHANNEL_ID,
        },
      });
    }

    if (prefs.savingsReminders) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Keep your Nemo goal moving',
          body: 'Review your active savings goals and upcoming bill reminders.',
          data: { screen: 'Goals' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: 1, // Sunday
          hour: 10,
          minute: 0,
          channelId: CHANNEL_ID,
        },
      });
    }

    if (prefs.monthlySummary) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Monthly Financial Summary Ready',
          body: 'Tap to inspect your income, spending breakdown & savings rate.',
          data: { screen: 'Dashboard' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
          day: 1,
          hour: 9,
          minute: 30,
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch (err) {
    console.warn('Could not sync scheduled reminders:', err?.message);
  }
}

export function subscribeNotificationTaps(onNavigate) {
  try {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const screen = response?.notification?.request?.content?.data?.screen;
      if (screen && typeof onNavigate === 'function') {
        onNavigate(screen);
      }
    });
    return () => sub.remove();
  } catch {
    return () => {};
  }
}
