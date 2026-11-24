import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import { QUEUE_LIMITS, type QueueLimit } from '../workerQueueLimit';
import type { FilteredListFilter } from '../shared/lists/filteredListTypes';

export type WorkerQueueFilterProps = {
  value: QueueLimit;
  enabled: boolean;
  loading?: boolean;
  backgroundColor: ColorValue;
  onChange: (limit: QueueLimit) => void;
  machinePicker?: ReactNode;
  labels?: { title: string; all: string; counts: Record<number, string> };
};

export function workerQueueLimitFilter({ value, enabled, loading, labels, onChange }:
  Pick<WorkerQueueFilterProps, 'value' | 'enabled' | 'loading' | 'labels' | 'onChange'>): FilteredListFilter {
  return {
    id: 'queue-limit',
    label: labels?.title ?? (loading ? 'Yangilanmoqda…' : 'Ko‘rsatish'),
    value: String(value),
    options: QUEUE_LIMITS.map(limit => ({ value: String(limit), label: limit === 0 ? labels?.all ?? 'Barchasi' : labels?.counts[limit] ?? `${limit} ta` })),
    enabled,
    onChange: selected => {
      const limit = QUEUE_LIMITS.find(candidate => String(candidate) === selected);
      if (limit !== undefined) onChange(limit);
    },
  };
}
