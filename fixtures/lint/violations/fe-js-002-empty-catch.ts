export async function c(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch {}
}
