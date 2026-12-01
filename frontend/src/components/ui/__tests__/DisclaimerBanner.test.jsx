import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DisclaimerBanner } from '../DisclaimerBanner.jsx';
import { DISCLAIMER_TEXT } from '../../../lib/constants.js';

describe('DisclaimerBanner', () => {
  it('renders the fixed paper-trading disclosure copy', () => {
    render(<DisclaimerBanner />);
    expect(screen.getByText(DISCLAIMER_TEXT)).toBeInTheDocument();
    expect(DISCLAIMER_TEXT).toBe(
      'Paper Trading · Simulated · No real money. No broker connection.',
    );
  });

  it('is exposed as a note landmark with an accessible label', () => {
    render(<DisclaimerBanner />);
    const note = screen.getByRole('note', { name: 'Paper trading disclosure' });
    expect(note).toBeInTheDocument();
    expect(note).toHaveTextContent(DISCLAIMER_TEXT);
  });
});
