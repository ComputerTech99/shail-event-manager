export const cx = (...c: unknown[]) => c.filter((x): x is string => typeof x === 'string' && x !== '').join(' ');
