export async function retry<T>(
  fn: () => Promise<T | null | undefined> | T | null | undefined,
  maxAttempts: number = 5,
  initialDelayMs: number = 500
): Promise<T | null> {
  let attempt = 0;
  let delay = initialDelayMs;

  while (attempt < maxAttempts) {
    try {
      const result = await fn();
      if (result !== null && result !== undefined) {
        return result;
      }
    } catch (e) {
      console.warn(`Retry attempt ${attempt + 1}/${maxAttempts} failed:`, e);
    }

    attempt++;
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }

  return null;
}
