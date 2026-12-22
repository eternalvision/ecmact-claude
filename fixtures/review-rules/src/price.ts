import { defineWidget, em, tags } from 'ecmact';

defineWidget('price-tag', ({ props }) => tags.span(() => `${props.price} ${props.currency}`), {
  attributes: { price: 0, currency: 'USD' },
});

export const Card = () => em.Card({}, tags.p('default prefix'));
