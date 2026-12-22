import { signal, tags } from 'ecmact';

const name = signal('Ada');
const badge = tags.span(name);

export const hide = (): void => {
  badge.remove();
};
