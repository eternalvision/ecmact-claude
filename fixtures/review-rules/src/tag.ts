import { em, signal, tags } from 'ecmact';

const name = signal('Ada');
const visible = signal(true);

export const Badge = () => em.Badge({}, () => (visible.value ? tags.span(name) : null));

export const note = (): void => {
  const plain = tags.span('static text');
  plain.remove();
};
