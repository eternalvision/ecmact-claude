import { defineWidget, em, show, signal, tags } from 'ecmact';

const items = signal<string[]>([]);
const note = signal('');
const clock = signal('');

export const Cart = () =>
  em.Cart(
    {
      mounted: () => {
        setInterval(() => (clock.value = new Date().toLocaleTimeString()), 1000);
      },
    },
    tags.h2(`Items: ${items.value.length}`),
    tags.div({ html: note.value }),
    show(() => items.value.length > 0, tags.p('Your cart')),
    tags.output(clock),
  );

defineWidget('minicart', Cart, { attributes: ['currency'] });
