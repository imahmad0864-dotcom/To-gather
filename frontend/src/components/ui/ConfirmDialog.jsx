import { useId, useRef, useState } from 'react';
import { Button } from './Button.jsx';
import { Input } from './Input.jsx';
import { Modal } from './Modal.jsx';

/**
 * ConfirmDialog — destructive/consequential action confirmation (UI_UX.md §4).
 *
 * Pass `typedConfirmation` (e.g. a word like "RESET") to require the user to type it
 * before the confirm button enables. `tone="danger"` styles the confirm action as
 * bearish (amber) and the label always states the consequence.
 *
 * @param {{typedConfirmation?: string}} props
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description = null,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  typedConfirmation = null,
  loading = false,
  children = null,
}) {
  const [typedValue, setTypedValue] = useState('');
  const inputId = useId();
  const typedInputRef = useRef(null);

  // Every dismissal path (cancel, X, overlay, Escape) resets the typed confirmation.
  const handleClose = () => {
    setTypedValue('');
    onClose?.();
  };

  const typed = typeof typedConfirmation === 'string' && typedConfirmation.length > 0;
  const confirmedByTyping = !typed || typedValue.trim() === typedConfirmation;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      description={description}
      size="sm"
      initialFocusRef={typed ? typedInputRef : null}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            disabled={!confirmedByTyping}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {children}
        {typed ? (
          <Input
            ref={typedInputRef}
            id={inputId}
            label={`Type ${typedConfirmation} to confirm`}
            value={typedValue}
            onChange={(event) => setTypedValue(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder={typedConfirmation}
          />
        ) : null}
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
