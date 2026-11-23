import { ListFilterPicker } from '../shared/lists/ListFilterPicker';
import { workerQueueLimitFilter, type WorkerQueueFilterProps } from './workerQueueFilterProps';

export function WorkerQueueFilter({ backgroundColor, ...props }: WorkerQueueFilterProps) {
  return <ListFilterPicker filter={workerQueueLimitFilter(props)} backgroundColor={backgroundColor} />;
}
