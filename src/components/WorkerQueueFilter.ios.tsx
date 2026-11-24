import { buttonStyle } from '@expo/ui/swift-ui/modifiers';
import { ListFilterPicker } from '../shared/lists/ListFilterPicker';
import { workerQueueLimitFilter, type WorkerQueueFilterProps } from './workerQueueFilterProps';

export function WorkerQueueFilter({ machinePicker, ...props }: WorkerQueueFilterProps) {
  return <ListFilterPicker filter={workerQueueLimitFilter(props)} leading={machinePicker} modifiers={[buttonStyle('borderless')]} />;
}
