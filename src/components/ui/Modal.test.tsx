import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Modal } from './Modal';

/**
 * Mirrors how pages use the Modal: the parent owns the open flag and passes a
 * fresh inline onClose on every render, exactly like AdminUsersPage's
 * "New user" dialog. Typing must keep the caret in the field, not move focus
 * back to the dialog panel.
 */
function Harness({ onClosed }: { onClosed?: () => void }) {
  const [open, setOpen] = useState(true);
  const [value, setValue] = useState('');
  return (
    <Modal
      open={open}
      onClose={() => {
        setOpen(false);
        onClosed?.();
      }}
      title="اختبار"
    >
      <label htmlFor="full-name">الاسم الكامل</label>
      <input id="full-name" value={value} onChange={(event) => setValue(event.target.value)} />
    </Modal>
  );
}

describe('Modal', () => {
  it('keeps focus in the field while the user types', () => {
    render(<Harness />);
    const input = screen.getByLabelText('الاسم الكامل');
    input.focus();
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'أ' } });
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'أح' } });
    expect(input).toHaveFocus();
    expect(input).toHaveValue('أح');
  });

  it('still closes on Escape after re-renders', () => {
    let closed = false;
    render(<Harness onClosed={() => { closed = true; }} />);
    const input = screen.getByLabelText('الاسم الكامل');
    fireEvent.change(input, { target: { value: 'أ' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closed).toBe(true);
  });
});
