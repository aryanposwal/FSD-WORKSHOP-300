import React from 'react';
import Modal from './Modal';

const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Delete',
  busy = false,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Working...' : confirmText}
        </button>
      </>
    }
  >
    <p style={{ color: 'var(--text-secondary)' }}>{message}</p>
  </Modal>
);

export default ConfirmDialog;
