export type StandardAlertData = { title: string; message: string; confirmLabel?: string; cancelLabel?: string; onConfirm?: () => void };
export type StandardAlertProps = { alert: StandardAlertData | null; onDismiss: () => void; onCancel?: () => void };
