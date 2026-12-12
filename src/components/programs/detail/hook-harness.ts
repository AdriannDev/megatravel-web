/**
 * Test-only hook runtime for the detail islands (the repo has no DOM test environment).
 *
 * Test files must call `vi.mock("react", { spy: true })`. `mountHooks` then backs useState, useRef,
 * useEffect, useLayoutEffect, useId and useSyncExternalStore with plain arrays so a Client Component can be
 * called as a function, its handlers invoked from the returned element tree, and its effects flushed after
 * each render (refs are attached first through `attach`, like React does before effects run).
 */
import { isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from "react";
import { vi } from "vitest";

type Effect = { deps?: readonly unknown[]; run?: () => void | (() => void); cleanup?: void | (() => void) };
type Props = Record<string, unknown>;
export type Element = ReactElement<Props>;

const changed = (prev?: readonly unknown[], next?: readonly unknown[]) =>
  !prev || !next || prev.length !== next.length || next.some((value, index) => !Object.is(value, prev[index]));

/** Replaces elements of the hook-free local components named in `names` with their output, recursively. */
function expand(node: unknown, names: string[]): unknown {
  if (Array.isArray(node)) return node.map((child) => expand(child, names));
  if (!isValidElement<Props>(node)) return node;
  if (typeof node.type === "function" && names.includes(node.type.name)) return expand((node.type as (props: Props) => unknown)(node.props), names);
  const props = Object.fromEntries(Object.entries(node.props).map(([key, value]) => [key, expand(value, names)]));
  return { ...node, props };
}

export function mountHooks<P extends object>(component: (props: P) => ReactNode, initialProps: P, attach?: (tree: Element) => void, inline: string[] = []) {
  const states: unknown[] = [];
  const refs: { current: unknown }[] = [];
  const effects: Effect[] = [];
  let props = initialProps;
  let cursor = { state: 0, ref: 0, effect: 0, id: 0 };
  let dirty = false;
  let tree = null as unknown as Element;

  /** (Re)installs the hook mocks, e.g. after `vi.resetAllMocks()` was used to render markup with the real React. */
  function install() {
    vi.mocked(useState).mockImplementation(((initial: unknown) => {
      const key = cursor.state++;
      if (!(key in states)) states[key] = typeof initial === "function" ? (initial as () => unknown)() : initial;
      const set = (value: unknown) => {
        const next = typeof value === "function" ? (value as (current: unknown) => unknown)(states[key]) : value;
        if (!Object.is(next, states[key])) dirty = true;
        states[key] = next;
      };
      return [states[key], set];
    }) as typeof useState);
    vi.mocked(useRef).mockImplementation(((initial: unknown) => {
      const key = cursor.ref++;
      refs[key] ??= { current: initial };
      return refs[key];
    }) as typeof useRef);
    const effect = ((run: () => void | (() => void), deps?: readonly unknown[]) => {
      const key = cursor.effect++;
      const current = effects[key] ??= {};
      if (changed(current.deps, deps)) Object.assign(current, { run, deps });
      else current.run = undefined;
    }) as typeof useEffect;
    vi.mocked(useEffect).mockImplementation(effect);
    vi.mocked(useLayoutEffect).mockImplementation(effect);
    vi.mocked(useId).mockImplementation(() => `id${cursor.id++}`);
    vi.mocked(useSyncExternalStore).mockImplementation(((_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot()) as typeof useSyncExternalStore);
  }

  function renderOnce() {
    cursor = { state: 0, ref: 0, effect: 0, id: 0 };
    dirty = false;
    tree = expand(component(props), inline) as Element;
    if (attach && isValidElement(tree)) attach(tree);
    for (const entry of effects) {
      if (!entry.run) continue;
      if (typeof entry.cleanup === "function") entry.cleanup();
      entry.cleanup = entry.run();
      entry.run = undefined;
    }
  }

  /** Renders until state settles, like React re-rendering after a state update. */
  function render(next?: Partial<P>) {
    if (next) props = { ...props, ...next };
    renderOnce();
    for (let pass = 0; dirty && pass < 20; pass++) renderOnce();
    return tree;
  }

  /** Runs a handler (or timer callback) and re-renders if it changed state. */
  function act(run: () => unknown) {
    run();
    return dirty ? render() : tree;
  }

  function unmount() {
    for (const entry of effects) if (typeof entry.cleanup === "function") entry.cleanup();
  }

  install();
  render();
  return { get tree() { return tree; }, render, act, unmount, install, refs };
}

function children(element: Element): unknown[] {
  return Object.values(element.props).flatMap((value) => Array.isArray(value) ? value.flat(Infinity) : [value]);
}

/** Depth-first search over host and component elements, including element-valued props such as `footer`. */
export function findAll(node: unknown, match: (element: Element) => boolean): Element[] {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, match));
  if (!isValidElement<Props>(node)) return [];
  return [...(match(node) ? [node] : []), ...children(node).flatMap((child) => findAll(child, match))];
}

export function textOf(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<Props>(node) ? textOf(node.props.children) : "";
}

/** First element whose aria-label or text content equals `name` (or matches it as a RegExp). */
export function byName(node: unknown, name: string | RegExp, type?: unknown): Element {
  const test = (value: string) => typeof name === "string" ? value === name : name.test(value);
  const [found] = findAll(node, (element) => (type === undefined || element.type === type)
    && (test(String(element.props["aria-label"] ?? "")) || test(textOf(element).trim())));
  if (!found) throw new Error(`No element named ${String(name)}`);
  return found;
}

export function queryByName(node: unknown, name: string | RegExp, type?: unknown): Element | undefined {
  try {
    return byName(node, name, type);
  } catch {
    return undefined;
  }
}

/** Fakes `window.matchMedia` with a set of matching queries. */
export function stubMatchMedia(matching: string[] = []) {
  const listeners = new Set<() => void>();
  const matchMedia = vi.fn((query: string) => ({
    matches: matching.includes(query),
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }));
  vi.stubGlobal("matchMedia", matchMedia);
  return matchMedia;
}
