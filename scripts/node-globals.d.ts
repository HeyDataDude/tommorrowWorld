/**
 * Minimal ambient declarations for the Node globals our build/test scripts use.
 * We can't `npm i @types/node` in this offline sandbox, so we declare the tiny
 * surface we actually touch. These are intentionally narrow.
 */
declare const console: {
  log(...args: unknown[]): void;
  error(...args: unknown[]): void;
  warn(...args: unknown[]): void;
};
declare const process: {
  argv: string[];
  cwd(): string;
  exit(code?: number): never;
};
declare function structuredClone<T>(value: T): T;
