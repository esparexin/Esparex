import { vi } from 'vitest';

// Next replaces this module at compile time. Vitest loads the UI barrel without SWC.
vi.mock('next/font/local', () => ({
  default: vi.fn(({ variable }: { variable: string }) => ({ variable })),
}));
