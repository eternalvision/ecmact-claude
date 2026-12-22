import { each, signal, tags } from 'ecmact';

const items = signal(['a', 'b']);

export const List = () => tags.ul(each(items, (item) => tags.li(item)));
