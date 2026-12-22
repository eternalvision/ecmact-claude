import { em, signal, tags } from 'ecmact';

const time = signal('');

export const Clock = () =>
  em.Clock(
    {
      mounted: () => {
        setInterval(() => (time.value = new Date().toLocaleTimeString()), 1000);
      },
    },
    tags.output(time),
  );
