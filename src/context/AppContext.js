import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { buildDemoState, buildWelcomeMessage } from '../data/demoData';
import { computeFinancialSummary } from '../services/financeService';
import {
  loadAppState,
  saveAppState,
  loadSession,
  saveSession,
  loadClientSettings,
  saveClientSettings,
  clearAllLocalData,
} from '../services/storageService';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { syncScheduledReminders } from '../services/notificationService';
import { makeId, todayISO } from '../utils/currency';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState(null);
  const [backendUrl, setBackendUrlState] = useState(process.env.EXPO_PUBLIC_BACKEND_URL || '');
  const [voiceRepliesEnabled, setVoiceRepliesEnabledState] = useState(true);
  const [budgetAlertsEnabled, setBudgetAlertsEnabledState] = useState(true);
  const [state, setState] = useState(() => buildDemoState('INR'));

  useEffect(() => {
    (async () => {
      const [savedState, savedSession, savedSettings] = await Promise.all([
        loadAppState(),
        loadSession(),
        loadClientSettings(),
      ]);

      if (savedState && savedState.profile) {
        // Safely migrate older local saves that predate multi-conversation threads or notification prefs
        const migratedConvos = Array.isArray(savedState.conversations) && savedState.conversations.length > 0
          ? savedState.conversations
          : [
              {
                id: 'conv_welcome',
                title: 'Nemo Chat',
                updatedAt: new Date().toISOString(),
                messages: Array.isArray(savedState.chatHistory) && savedState.chatHistory.length > 0
                  ? savedState.chatHistory
                  : [buildWelcomeMessage()],
              },
            ];
        const activeId = savedState.activeConversationId && migratedConvos.some((c) => c.id === savedState.activeConversationId)
          ? savedState.activeConversationId
          : migratedConvos[0].id;
        const activeMsgs = migratedConvos.find((c) => c.id === activeId)?.messages || [buildWelcomeMessage()];
        setState({
          ...savedState,
          notificationPrefs: savedState.notificationPrefs || {
            budgetReminders: true,
            savingsReminders: true,
            spendingAlerts: true,
            monthlySummary: true,
          },
          conversations: migratedConvos,
          activeConversationId: activeId,
          chatHistory: activeMsgs,
        });
      }
      if (savedSession) setSession(savedSession);
      if (savedSettings?.backendUrl !== undefined) setBackendUrlState(savedSettings.backendUrl);
      if (savedSettings?.voiceRepliesEnabled !== undefined) {
        setVoiceRepliesEnabledState(savedSettings.voiceRepliesEnabled);
      }
      if (savedSettings?.budgetAlertsEnabled !== undefined) {
        setBudgetAlertsEnabledState(savedSettings.budgetAlertsEnabled);
      }
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

  const summary = useMemo(
    () => computeFinancialSummary(state.profile, state.transactions, state.budgets, state.goals),
    [state.profile, state.transactions, state.budgets, state.goals]
  );

  const persistSetting = useCallback(async (patch) => {
    const existing = await loadClientSettings();
    await saveClientSettings({ ...existing, ...patch });
  }, []);

  const setBackendUrl = useCallback(async (url) => {
    const clean = String(url || '').trim();
    setBackendUrlState(clean);
    await persistSetting({ backendUrl: clean });
  }, [persistSetting]);

  const setVoiceRepliesEnabled = useCallback(async (val) => {
    setVoiceRepliesEnabledState(Boolean(val));
    await persistSetting({ voiceRepliesEnabled: Boolean(val) });
  }, [persistSetting]);

  const setBudgetAlertsEnabled = useCallback(async (val) => {
    setBudgetAlertsEnabledState(Boolean(val));
    await persistSetting({ budgetAlertsEnabled: Boolean(val) });
  }, [persistSetting]);

  const setNotificationPref = useCallback((key, val) => {
    const nextPrefs = {
      ...(state.notificationPrefs || {
        budgetReminders: true,
        savingsReminders: true,
        spendingAlerts: true,
        monthlySummary: true,
      }),
      [key]: Boolean(val),
    };
    setState((prev) => ({
      ...prev,
      notificationPrefs: {
        ...(prev.notificationPrefs || {}),
        [key]: Boolean(val),
      },
    }));
    syncScheduledReminders(nextPrefs);
  }, [state.notificationPrefs]);

  // ---- Auth Actions ----
  const signIn = useCallback(async ({ email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) return { ok: false, error: error.message };
      const sess = { userId: data.user.id, email: data.user.email, mode: 'supabase' };
      setSession(sess);
      await saveSession(sess);
      setState((prev) => ({ ...prev, profile: { ...prev.profile, email: data.user.email } }));
      return { ok: true, mode: 'supabase' };
    }
    const sess = { userId: `local_${cleanEmail || 'demo'}`, email: cleanEmail || 'demo@nemoai.app', mode: 'local' };
    setSession(sess);
    await saveSession(sess);
    setState((prev) => ({ ...prev, profile: { ...prev.profile, email: sess.email } }));
    return { ok: true, mode: 'local' };
  }, []);

  const signUp = useCallback(async ({ name, email, password, age = '', employment = 'Salaried', occupation = '' }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || cleanEmail.split('@')[0] || 'Friend';

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: cleanName } },
      });
      if (error) return { ok: false, error: error.message };
      const sess = { userId: data.user?.id || makeId('usr'), email: cleanEmail, mode: 'supabase' };
      setSession(sess);
      await saveSession(sess);
      const fresh = buildDemoState(state.profile.currency || 'INR');
      setState({
        ...fresh,
        profile: { ...fresh.profile, name: cleanName, email: cleanEmail, age, employment, occupation, onboardingCompleted: false },
        onboardingDraft: { step: 0, voiceIndex: 0, answers: { name: cleanName, age, employment, occupation } },
        transactions: [],
        statements: [],
      });
      return { ok: true, mode: 'supabase' };
    }

    const sess = { userId: makeId('local_usr'), email: cleanEmail, mode: 'local' };
    setSession(sess);
    await saveSession(sess);
    const fresh = buildDemoState(state.profile.currency || 'INR');
    setState({
      ...fresh,
      profile: { ...fresh.profile, name: cleanName, email: cleanEmail, age, employment, occupation, onboardingCompleted: false },
      onboardingDraft: { step: 0, voiceIndex: 0, answers: { name: cleanName, age, employment, occupation } },
      transactions: [],
      statements: [],
    });
    return { ok: true, mode: 'local' };
  }, [state.profile.currency]);

  const enterDemoAccount = useCallback(async () => {
    const demo = buildDemoState('INR');
    const sess = { userId: 'demo_user', email: demo.profile.email, mode: 'demo' };
    setState(demo);
    setSession(sess);
    await saveSession(sess);
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase && session?.mode === 'supabase') {
      try { await supabase.auth.signOut(); } catch { /* ignore */ }
    }
    setSession(null);
    await saveSession(null);
  }, [session]);

  // ---- Profile & Onboarding Draft Saving ----
  const updateProfile = useCallback((patch) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const saveOnboardingDraft = useCallback((draftPatch) => {
    setState((prev) => ({
      ...prev,
      onboardingDraft: {
        ...(prev.onboardingDraft || {}),
        ...draftPatch,
        answers: {
          ...((prev.onboardingDraft && prev.onboardingDraft.answers) || {}),
          ...(draftPatch.answers || {}),
        },
      },
    }));
  }, []);

  const completeOnboarding = useCallback((profileData) => {
    setState((prev) => {
      const currency = profileData.currency || prev.profile.currency || 'INR';
      const monthlyIncome = Number(profileData.monthlyIncome) || prev.profile.monthlyIncome || 0;
      const fixedExpenses = Number(profileData.fixedExpenses) || 0;

      const hasIncomeTx = prev.transactions.some((t) => t.type === 'income');
      const nextTransactions = !hasIncomeTx && monthlyIncome > 0
        ? [
            {
              id: makeId('tx'),
              title: 'Monthly Income',
              amount: monthlyIncome,
              type: 'income',
              category: 'Salary',
              date: todayISO(),
              source: 'onboarding',
              notes: 'Added during voice onboarding',
            },
            ...(fixedExpenses > 0
              ? [{
                  id: makeId('tx'),
                  title: 'Fixed Bills & Commitments',
                  amount: fixedExpenses,
                  type: 'expense',
                  category: 'Bills',
                  date: todayISO(),
                  source: 'onboarding',
                  notes: profileData.commitments || 'Added during onboarding',
                }]
              : []),
            ...prev.transactions,
          ]
        : prev.transactions;

      return {
        ...prev,
        profile: {
          ...prev.profile,
          ...profileData,
          currency,
          monthlyIncome,
          fixedExpenses,
          totalDebt: Number(profileData.totalDebt) || 0,
          currentSavings: Number(profileData.currentSavings) || 0,
          onboardingCompleted: true,
        },
        onboardingDraft: { step: 0, voiceIndex: 0, answers: {} },
        transactions: nextTransactions,
      };
    });
  }, []);

  const setCurrency = useCallback((nextCurrency) => {
    if (nextCurrency !== 'INR' && nextCurrency !== 'USD') return;
    setState((prev) => ({ ...prev, profile: { ...prev.profile, currency: nextCurrency } }));
  }, []);

  // ---- Transactions ----
  const addTransaction = useCallback((tx) => {
    const newTx = {
      id: makeId('tx'),
      title: tx.title?.trim() || 'Transaction',
      amount: Math.max(0, Number(tx.amount) || 0),
      type: tx.type === 'income' ? 'income' : 'expense',
      category: tx.category || 'Other',
      frequency: tx.type === 'income' ? (tx.frequency || 'Monthly') : undefined,
      date: tx.date || todayISO(),
      source: tx.source || 'manual',
      notes: tx.notes || '',
    };
    setState((prev) => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
    return newTx;
  }, []);

  const addManyTransactions = useCallback((txList, filename = 'statement.pdf') => {
    const formatted = txList.map((tx) => ({
      id: makeId('tx'),
      title: tx.title?.trim() || 'Statement Entry',
      amount: Math.max(0, Number(tx.amount) || 0),
      type: tx.type === 'income' ? 'income' : 'expense',
      category: tx.category || 'Other',
      date: tx.date || todayISO(),
      source: 'statement',
      notes: `Imported from ${filename}`,
    }));
    setState((prev) => ({
      ...prev,
      transactions: [...formatted, ...prev.transactions],
      statements: [{ id: makeId('stmt'), filename, importedCount: formatted.length, createdAt: new Date().toISOString() }, ...prev.statements],
    }));
  }, []);

  const updateTransaction = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === id
          ? { ...t, ...patch, amount: patch.amount !== undefined ? Math.max(0, Number(patch.amount) || 0) : t.amount }
          : t
      ),
    }));
  }, []);

  const deleteTransaction = useCallback((id) => {
    setState((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
  }, []);

  // ---- Budgets ----
  const upsertBudget = useCallback((category, limit) => {
    const numericLimit = Math.max(0, Number(limit) || 0);
    setState((prev) => {
      const exists = prev.budgets.some((b) => b.category.toLowerCase() === category.toLowerCase());
      const budgets = exists
        ? prev.budgets.map((b) => b.category.toLowerCase() === category.toLowerCase() ? { ...b, limit: numericLimit } : b)
        : [...prev.budgets, { id: makeId('bd'), category, limit: numericLimit }];
      return { ...prev, budgets };
    });
  }, []);

  // ---- Goals ----
  const addGoal = useCallback((goal) => {
    const newGoal = {
      id: makeId('gl'),
      title: goal.title?.trim() || 'New Goal',
      target: Math.max(1, Number(goal.target) || 10000),
      current: Math.max(0, Number(goal.current) || 0),
      deadline: goal.deadline || 'Apr 2027',
      icon: goal.icon || 'flag',
      color: goal.color || '#2A9D8F',
    };
    setState((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
    return newGoal;
  }, []);

  const contributeToGoal = useCallback((goalId, amount) => {
    const delta = Math.max(0, Number(amount) || 0);
    if (delta <= 0) return;
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => g.id === goalId ? { ...g, current: g.current + delta } : g),
      profile: { ...prev.profile, currentSavings: (Number(prev.profile.currentSavings) || 0) + delta },
    }));
  }, []);

  const deleteGoal = useCallback((goalId) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
  }, []);

  // ---- Reminders ----
  const addReminder = useCallback((rem) => {
    const item = {
      id: makeId('rm'),
      title: rem.title?.trim() || 'Reminder',
      dueDate: rem.dueDate?.trim() || 'Upcoming',
      amount: Math.max(0, Number(rem.amount) || 0),
      completed: false,
    };
    setState((prev) => ({ ...prev, reminders: [item, ...prev.reminders] }));
  }, []);

  const toggleReminder = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => r.id === id ? { ...r, completed: !r.completed } : r),
    }));
  }, []);

  const deleteReminder = useCallback((id) => {
    setState((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
  }, []);

  const syncActiveConvo = (prev, nextChatHistory, maybeTitle) => {
    const activeId = prev.activeConversationId || prev.conversations?.[0]?.id || 'conv_welcome';
    const existing = Array.isArray(prev.conversations) ? prev.conversations : [];
    const found = existing.some((c) => c.id === activeId);
    const updatedList = found
      ? existing.map((c) =>
          c.id === activeId
            ? {
                ...c,
                title: maybeTitle && (c.title === 'New Chat' || c.title === 'Nemo Chat') ? maybeTitle : c.title,
                updatedAt: new Date().toISOString(),
                messages: nextChatHistory,
              }
            : c
        )
      : [
          {
            id: activeId,
            title: maybeTitle || 'New Chat',
            updatedAt: new Date().toISOString(),
            messages: nextChatHistory,
          },
          ...existing,
        ];
    return {
      activeConversationId: activeId,
      conversations: updatedList,
      chatHistory: nextChatHistory,
    };
  };

  // ---- Chat & Confirmation-Gated Nemo Actions ----
  const appendChatMessage = useCallback((msg) => {
    const item = {
      id: makeId('msg'),
      role: msg.role,
      text: msg.text,
      source: msg.source || 'local-engine',
      mood: msg.mood || null,
      pendingAction: msg.pendingAction || null,
      actionStatus: msg.pendingAction ? 'pending' : null, // 'pending' | 'confirmed' | 'cancelled' | 'undone'
      actionBadge: msg.actionBadge || null,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => {
      const nextHistory = [...prev.chatHistory, item];
      const smartTitle = msg.role === 'user' ? String(msg.text || '').trim().slice(0, 28) : undefined;
      return { ...prev, ...syncActiveConvo(prev, nextHistory, smartTitle) };
    });
    return item;
  }, []);

  const startNewConversation = useCallback(() => {
    const newId = makeId('conv');
    const welcome = buildWelcomeMessage();
    setState((prev) => ({
      ...prev,
      activeConversationId: newId,
      conversations: [
        { id: newId, title: 'New Chat', updatedAt: new Date().toISOString(), messages: [welcome] },
        ...(prev.conversations || []),
      ],
      chatHistory: [welcome],
    }));
  }, []);

  const selectConversation = useCallback((convId) => {
    setState((prev) => {
      const target = (prev.conversations || []).find((c) => c.id === convId);
      if (!target) return prev;
      return {
        ...prev,
        activeConversationId: target.id,
        chatHistory: target.messages || [buildWelcomeMessage()],
      };
    });
  }, []);

  const deleteConversation = useCallback((convId) => {
    setState((prev) => {
      const remaining = (prev.conversations || []).filter((c) => c.id !== convId);
      if (remaining.length === 0) {
        const freshId = makeId('conv');
        const welcome = buildWelcomeMessage();
        return {
          ...prev,
          activeConversationId: freshId,
          conversations: [{ id: freshId, title: 'New Chat', updatedAt: new Date().toISOString(), messages: [welcome] }],
          chatHistory: [welcome],
        };
      }
      const nextActive = prev.activeConversationId === convId ? remaining[0] : remaining.find((c) => c.id === prev.activeConversationId) || remaining[0];
      return {
        ...prev,
        activeConversationId: nextActive.id,
        conversations: remaining,
        chatHistory: nextActive.messages || [buildWelcomeMessage()],
      };
    });
  }, []);

  const applyAIAction = useCallback(
    (action) => {
      if (!action || !action.type) return null;
      switch (action.type) {
        case 'ADD_TRANSACTION':
          if (action.transaction) {
            addTransaction({ ...action.transaction, source: 'nemo-chat' });
            return action.summary || 'Transaction added';
          }
          break;
        case 'UPDATE_INCOME':
          updateProfile({ monthlyIncome: Number(action.amount) || 0 });
          return action.summary || 'Monthly income updated';
        case 'UPDATE_SAVINGS':
          updateProfile({ currentSavings: Number(action.amount) || 0 });
          return action.summary || 'Savings updated';
        case 'UPDATE_BUDGET':
          if (action.category && action.limit) {
            upsertBudget(action.category, action.limit);
            return action.summary || 'Budget updated';
          }
          break;
        case 'ADD_GOAL':
          addGoal({ title: action.goalTitle || action.title, target: action.target, current: 0, deadline: action.deadline || 'Apr 2027' });
          return action.summary || 'Savings goal created';
        default:
          return null;
      }
      return null;
    },
    [addTransaction, updateProfile, upsertBudget, addGoal]
  );

  const confirmChatAction = useCallback((messageId) => {
    let appliedLabel = null;
    setState((prev) => {
      const targetMsg = prev.chatHistory.find((m) => m.id === messageId);
      if (!targetMsg || !targetMsg.pendingAction || targetMsg.actionStatus !== 'pending') return prev;

      const action = targetMsg.pendingAction;
      appliedLabel = action.summary || 'Applied change';

      let nextProfile = prev.profile;
      let nextTransactions = prev.transactions;
      let nextBudgets = prev.budgets;
      let nextGoals = prev.goals;
      let undoData = null;

      switch (action.type) {
        case 'ADD_TRANSACTION':
          if (action.transaction) {
            const newId = makeId('tx');
            undoData = { type: 'REMOVE_TX', id: newId };
            nextTransactions = [
              {
                id: newId,
                title: action.transaction.title?.trim() || 'Transaction',
                amount: Math.max(0, Number(action.transaction.amount) || 0),
                type: action.transaction.type === 'income' ? 'income' : 'expense',
                category: action.transaction.category || 'Other',
                date: action.transaction.date || todayISO(),
                source: 'nemo-chat',
                notes: 'Confirmed via Nemo Actions',
              },
              ...prev.transactions,
            ];
          }
          break;
        case 'UPDATE_INCOME':
          undoData = { type: 'SET_INCOME', value: prev.profile.monthlyIncome };
          nextProfile = { ...prev.profile, monthlyIncome: Math.max(0, Number(action.amount) || 0) };
          break;
        case 'UPDATE_SAVINGS':
          undoData = { type: 'SET_SAVINGS', value: prev.profile.currentSavings };
          nextProfile = { ...prev.profile, currentSavings: Math.max(0, Number(action.amount) || 0) };
          break;
        case 'UPDATE_BUDGET':
          if (action.category && action.limit) {
            const numericLimit = Math.max(0, Number(action.limit) || 0);
            const existing = prev.budgets.find(
              (b) => b.category.toLowerCase() === action.category.toLowerCase()
            );
            undoData = existing
              ? { type: 'RESTORE_BUDGET', category: existing.category, prevLimit: existing.limit }
              : { type: 'REMOVE_BUDGET', category: action.category };
            nextBudgets = existing
              ? prev.budgets.map((b) =>
                  b.category.toLowerCase() === action.category.toLowerCase()
                    ? { ...b, limit: numericLimit }
                    : b
                )
              : [...prev.budgets, { id: makeId('bd'), category: action.category, limit: numericLimit }];
          }
          break;
        case 'ADD_GOAL': {
          const newGoalId = makeId('gl');
          undoData = { type: 'REMOVE_GOAL', id: newGoalId };
          nextGoals = [
            {
              id: newGoalId,
              title: (action.goalTitle || action.title || 'New Goal').trim(),
              target: Math.max(1, Number(action.target) || 10000),
              current: 0,
              deadline: action.deadline || 'Apr 2027',
              icon: 'sparkles',
              color: '#2A9D8F',
            },
            ...prev.goals,
          ];
          break;
        }
        default:
          break;
      }

      const nextHistory = prev.chatHistory.map((m) =>
        m.id === messageId
          ? { ...m, actionStatus: 'confirmed', actionBadge: appliedLabel, undoData }
          : m
      );
      return {
        ...prev,
        profile: nextProfile,
        transactions: nextTransactions,
        budgets: nextBudgets,
        goals: nextGoals,
        ...syncActiveConvo(prev, nextHistory),
      };
    });
    return appliedLabel;
  }, []);

  const undoChatAction = useCallback((messageId) => {
    setState((prev) => {
      const targetMsg = prev.chatHistory.find((m) => m.id === messageId);
      if (!targetMsg || targetMsg.actionStatus !== 'confirmed' || !targetMsg.undoData) return prev;

      const u = targetMsg.undoData;
      let nextProfile = prev.profile;
      let nextTransactions = prev.transactions;
      let nextBudgets = prev.budgets;
      let nextGoals = prev.goals;

      switch (u.type) {
        case 'REMOVE_TX':
          nextTransactions = prev.transactions.filter((t) => t.id !== u.id);
          break;
        case 'SET_INCOME':
          nextProfile = { ...prev.profile, monthlyIncome: u.value };
          break;
        case 'SET_SAVINGS':
          nextProfile = { ...prev.profile, currentSavings: u.value };
          break;
        case 'RESTORE_BUDGET':
          nextBudgets = prev.budgets.map((b) =>
            b.category.toLowerCase() === u.category.toLowerCase() ? { ...b, limit: u.prevLimit } : b
          );
          break;
        case 'REMOVE_BUDGET':
          nextBudgets = prev.budgets.filter(
            (b) => b.category.toLowerCase() !== u.category.toLowerCase()
          );
          break;
        case 'REMOVE_GOAL':
          nextGoals = prev.goals.filter((g) => g.id !== u.id);
          break;
        default:
          break;
      }

      const nextHistory = prev.chatHistory.map((m) =>
        m.id === messageId
          ? { ...m, actionStatus: 'undone', undoData: null }
          : m
      );
      return {
        ...prev,
        profile: nextProfile,
        transactions: nextTransactions,
        budgets: nextBudgets,
        goals: nextGoals,
        ...syncActiveConvo(prev, nextHistory),
      };
    });
  }, []);

  const cancelChatAction = useCallback((messageId) => {
    setState((prev) => {
      const nextHistory = prev.chatHistory.map((m) =>
        m.id === messageId && m.actionStatus === 'pending'
          ? { ...m, actionStatus: 'cancelled' }
          : m
      );
      return { ...prev, ...syncActiveConvo(prev, nextHistory) };
    });
  }, []);

  const clearChatHistory = useCallback(() => {
    setState((prev) => {
      const welcome = buildWelcomeMessage();
      return { ...prev, ...syncActiveConvo(prev, [welcome]) };
    });
  }, []);

  const resetDemoData = useCallback(async () => {
    setState(buildDemoState(state.profile.currency || 'INR'));
  }, [state.profile.currency]);

  const wipeAndReset = useCallback(async () => {
    await clearAllLocalData();
    setSession(null);
    setState(buildDemoState('INR'));
  }, []);

  const value = {
    hydrated,
    session,
    isSupabaseConfigured,
    backendUrl,
    setBackendUrl,
    voiceRepliesEnabled,
    setVoiceRepliesEnabled,
    budgetAlertsEnabled,
    setBudgetAlertsEnabled,
    notificationPrefs: state.notificationPrefs || {
      budgetReminders: true,
      savingsReminders: true,
      spendingAlerts: true,
      monthlySummary: true,
    },
    setNotificationPref,
    profile: state.profile,
    onboardingDraft: state.onboardingDraft || { step: 0, voiceIndex: 0, answers: {} },
    transactions: state.transactions,
    budgets: state.budgets,
    goals: state.goals,
    reminders: state.reminders,
    statements: state.statements,
    conversations: state.conversations || [],
    activeConversationId: state.activeConversationId,
    chatHistory: state.chatHistory,
    summary,
    signIn,
    signUp,
    enterDemoAccount,
    signOut,
    updateProfile,
    saveOnboardingDraft,
    completeOnboarding,
    setCurrency,
    addTransaction,
    addManyTransactions,
    updateTransaction,
    deleteTransaction,
    upsertBudget,
    addGoal,
    contributeToGoal,
    deleteGoal,
    addReminder,
    toggleReminder,
    deleteReminder,
    appendChatMessage,
    startNewConversation,
    selectConversation,
    deleteConversation,
    clearChatHistory,
    applyAIAction,
    confirmChatAction,
    undoChatAction,
    cancelChatAction,
    resetDemoData,
    wipeAndReset,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
