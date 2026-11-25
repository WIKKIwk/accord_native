import { createContext } from 'react';

export const ContentSheetCloseContext = createContext<(() => void) | null>(null);
