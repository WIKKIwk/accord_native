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
};

const options = QUEUE_LIMITS.map(limit => ({ value: String(limit), label: limit === 0 ? 'Barchasi' : `${limit} ta` }));

export function workerQueueLimitFilter({ value, enabled, loading, onChange }:
  Pick<WorkerQueueFilterProps, 'value' | 'enabled' | 'loading' | 'onChange'>): FilteredListFilter {
  return {
    id: 'queue-limit',
    label: loading ? 'Yangilanmoqda…' : 'Ko‘rsatish',
    value: String(value),
    options,
    enabled,
    onChange: selected => {
      const limit = QUEUE_LIMITS.find(candidate => String(candidate) === selected);
      if (limit !== undefined) onChange(limit);
    },
  };
}
