declare module '@ungap/structured-clone' {
  function structuredClonePolyfill<T>(
    value: T,
    options?: { transfer?: unknown[]; json?: boolean; lossy?: boolean }
  ): T;

  export default structuredClonePolyfill;
}
