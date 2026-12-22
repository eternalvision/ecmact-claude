import { signal, tags } from 'ecmact';

const count = signal(0);

export const label = tags.p(count.value);
