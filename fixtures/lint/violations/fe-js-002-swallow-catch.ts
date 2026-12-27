declare const p: Promise<number>;
export const a = p.catch(() => {});
export const b = p.catch(() => null);
