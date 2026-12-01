import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Ensure a clean DOM between tests even when a test renders through a portal.
afterEach(() => {
  cleanup();
});
