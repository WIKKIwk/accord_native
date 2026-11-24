import { Column, Picker, Row, Spacer, Text } from '@expo/ui';
import type { ComponentProps, ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import { resolveListFilter, type FilteredListFilter } from './filteredListTypes';

type Props = {
  filter: FilteredListFilter;
  leading?: ReactNode;
  backgroundColor?: ColorValue;
  modifiers?: ComponentProps<typeof Row>['modifiers'];
};

export function ListFilterPicker({ filter, leading, backgroundColor, modifiers }: Props) {
  const { pickerOptions, enabled, onChange } = resolveListFilter(filter);
  const row = <Row alignment="center" spacing={backgroundColor ? 8 : 4} modifiers={modifiers}
    style={backgroundColor
      ? { width: '100%', backgroundColor, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 4 }
      : { paddingVertical: 4 }}>
    <Text numberOfLines={1}>{filter.label}</Text>
    <Spacer flexible />
    {leading}
    <Picker selectedValue={filter.value} enabled={enabled} onValueChange={onChange}>
      {pickerOptions.map(option => <Picker.Item key={option.value} value={option.value} label={option.label} />)}
    </Picker>
  </Row>;
  return backgroundColor ? <Column style={{ paddingHorizontal: 8 }}>{row}</Column> : row;
}
