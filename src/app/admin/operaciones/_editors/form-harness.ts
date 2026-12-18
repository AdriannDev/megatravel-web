import { vi } from "vitest";
import { findAll, textOf, type Element } from "../../../../components/programs/detail/hook-harness";

// Test-only helpers for the Operations dialogs and forms mounted with `mountHooks` (no DOM test environment).
type Harness = { readonly tree: Element; act: (run: () => unknown) => Element; render: () => Element };

export function named(tree: Element, name: string) {
  const [found] = findAll(tree, (element) => element.props.name === name);
  if (!found) throw new Error(`No field ${name}`);
  return found;
}

export const typeInto = (harness: Harness, name: string, value: string) =>
  harness.act(() => (named(harness.tree, name).props.onChange as (event: unknown) => void)({ target: { value } }));

/** Submits the first form and lets the awaited server action settle. */
export async function submitForm(harness: Harness) {
  const [form] = findAll(harness.tree, (element) => element.type === "form");
  harness.act(() => (form.props.onSubmit as (event: unknown) => unknown)({ preventDefault: vi.fn() }));
  for (let tick = 0; tick < 5; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  return harness.render();
}

export const alertText = (tree: Element) => findAll(tree, (element) => element.props.role === "alert").map((element) => textOf(element)).join(" ");
