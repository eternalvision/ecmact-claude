import { signal, tags } from 'ecmact';

const count = signal(0);

export const bound = tags.p(count);
export const computed = tags.p(() => `count is ${count.value}`);
export const once = (): number => count.value;
