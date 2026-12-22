import { em, signal, tags } from 'ecmact';

const time = signal('');

export const Clock = () =>
  em.Clock(
    {
      mounted: () => {
        const timer = setInterval(() => (time.value = new Date().toLocaleTimeString()), 1000);
        return () => clearInterval(timer);
      },
    },
    tags.output(time),
  );
