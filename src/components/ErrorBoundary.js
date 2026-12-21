import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NemoMascot from './NemoMascot';
import { COLORS, RADIUS, SHADOWS } from '../theme';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error) {
    console.warn('Nemo ErrorBoundary caught:', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.card}>
          <NemoMascot size={96} float={false} mood="encouraging" showMoodBadge />
          <Text style={styles.title}>Nemo took a quick pause</Text>
          <Text style={styles.subtitle}>
            Don't worry — your saved data is completely safe. Tap below to reload the screen.
          </Text>
          <Text style={styles.detail} numberOfLines={3}>
            {this.state.message}
          </Text>
          <TouchableOpacity style={styles.btn} onPress={this.handleRetry} activeOpacity={0.85}>
            <Text style={styles.btnText}>Reload Nemo AI</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.md,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.navy,
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  detail: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 10,
    textAlign: 'center',
  },
  btn: {
    marginTop: 20,
    backgroundColor: COLORS.tealDark,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
  },
  btnText: {
    color: COLORS.white,
    fontSize: 14.5,
    fontWeight: '800',
  },
});
