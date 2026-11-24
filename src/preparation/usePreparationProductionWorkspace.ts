import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';
import type { FilteredListProps } from '../shared/lists/filteredListTypes';
import { registerSessionResetHook, type Session } from '../auth';
import { createPreparationProductionWorkspaceJournal, productionViews, type ProductionRow, type ProductionView } from './preparationJournalFactory';
import type { JournalState, PreparationJournal } from './preparationJournal';
import { usePreparationOutputNotes } from './usePreparationOutputNotes';

export const productionStatuses = [
  { value: 'all', label: 'Barchasi' },
  { value: 'active', label: 'Davom etmoqda' },
  { value: 'completed', label: 'Yakunlangan' },
] as const;
export const productionSearchPlaceholder = 'Xomashyo, buyurtma raqami yoki QR';

export function usePreparationJournal<T, S>(create: (changed: (state: JournalState<T, S>) => void) => PreparationJournal<T, S>) {
  const [snapshot, setSnapshot] = useState<{ journal: PreparationJournal<T, S>; state: JournalState<T, S> }>();
  const group = useMemo(() => {
    const journal = create(state => setSnapshot({ journal, state }));
    let mounts = 0;
    return { journal, mount() {
      mounts++;
      journal.start();
      return () => { mounts--; queueMicrotask(() => { if (!mounts) journal.dispose(); }); };
    } };
  }, [create]);
  const { journal } = group;
  useEffect(() => group.mount(), [group]);
  useEffect(() => registerSessionResetHook(async () => { journal.invalidate(); }), [journal]);
  useFocusEffect(useCallback(() => {
    journal.setVisible(true);
    if (!journal.state.loading) void journal.load({ silent: true });
    return () => journal.setVisible(false);
  }, [journal]));
  useEffect(() => {
    journal.setResumed(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', state => journal.setResumed(state === 'active'));
    return () => subscription.remove();
  }, [journal]);
  return { state: snapshot?.journal === journal ? snapshot.state : journal.state, journal };
}

export function usePreparationProductionWorkspace(session: Session, t: (source: string) => string) {
  const [view, setView] = useState<ProductionView>('batches');
  const [query, setQuery] = useState(''), [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);
  const create = useCallback((changed: (state: JournalState<ProductionRow>) => void) =>
    createPreparationProductionWorkspaceJournal(session, view, () => ({ query: search, status }), changed), [session, view, search, status]);
  const { state, journal } = usePreparationJournal(create);
  const notes = usePreparationOutputNotes(session, () => { void journal.load(); });
  const accountChanged = state.error === 'Akkaunt o‘zgargan. Sahifani qayta oching';

  const listProps = {
    session, search: query, searchPlaceholder: t(productionSearchPlaceholder), syncSearch: false,
    onSearchChange: (value: string) => {
      if (!accountChanged) { notes.clearSelection(); setQuery(value); }
    },
    tabs: {
      items: productionViews.map(tab => ({ ...tab, name: t(tab.name) })), selectedId: view, label: t('Ko‘rinish'), segmented: true,
      onSelect: (id: string) => {
        const target = productionViews.find(item => item.id === id);
        if (!target || target.id === view || accountChanged) return;
        notes.clearSelection();
        setSearch(query.trim());
        setView(target.id);
      },
    },
    filters: [{
      id: 'status', label: t('Holat'), value: status, options: productionStatuses.map(item => ({ ...item, label: t(item.label) })),
      enabled: !accountChanged, last: !state.items.length, placeholder: t('Barchasi'),
      onChange: (value: string) => {
        if (accountChanged || value === status) return;
        notes.clearSelection();
        setSearch(query.trim());
        setStatus(value);
      },
    }],
    onRefresh: () => journal.load(),
  } satisfies Pick<FilteredListProps, 'session' | 'search' | 'searchPlaceholder' | 'syncSearch' | 'onSearchChange' | 'tabs' | 'filters' | 'onRefresh'>;

  return {
    listProps, state, journal, notes, accountChanged,
    openRollNotes: () => notes.openSelection(state.items.flatMap(row => row.kind === 'roll' ? [row.roll] : [])),
    loadMore: () => { if (!state.loading && state.has_more && !state.error) void journal.load({ append: true }); },
  };
}
