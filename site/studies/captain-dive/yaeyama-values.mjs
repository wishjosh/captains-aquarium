// Reading what a record holds: any value in, a sound one or nothing out. Used by both chapters' rules.
export const plain = value => !!value && typeof value === "object" && !Array.isArray(value);
export const whole = (value, low, high) => Number.isFinite(value) ? Math.max(low, Math.min(high, Math.round(value))) : null;
export const own = (value, key) => plain(value) && Object.hasOwn(value, key) ? value[key] : undefined;
