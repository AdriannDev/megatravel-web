import { useTransition } from "react";
import { vi } from "vitest";

/**
 * Test-only: makes `useTransition` queue its callbacks; the returned `settle()` awaits them all.
 * The test file must call `vi.mock("react", { spy: true })`.
 */
export function queuedTransitions() {
  const pending: Promise<unknown>[] = [];
  vi.mocked(useTransition).mockImplementation(() => [false, (run: () => unknown) => { pending.push(Promise.resolve(run())); }]);
  return async () => {
    while (pending.length) await Promise.all(pending.splice(0));
  };
}
