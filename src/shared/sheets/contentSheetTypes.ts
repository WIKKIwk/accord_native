import type { ReactNode } from 'react';

export type ContentSheetProps = {
  children: ReactNode;
  onClose: () => void;
  /** iOS callback when native dismissal starts. */
  onDismissStart?: () => void;
  dismissible?: boolean;
  preventDismiss?: boolean;
  compact?: boolean;
  fitContent?: boolean;
  /** Use a measured detent for compact, fitted content on iOS. */
  measureContent?: boolean;
  heightFraction?: number;
  /** Starts the native dismissal animation; `onClose` runs once, after it finishes. */
  dismissRequested?: boolean;
};
