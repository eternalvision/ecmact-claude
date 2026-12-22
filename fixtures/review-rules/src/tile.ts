import { defineWidget, tags } from 'ecmact';

defineWidget('pricetag', ({ props }) => tags.span(() => `${props.price}`), {
  attributes: { price: 0 },
});
