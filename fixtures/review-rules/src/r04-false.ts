import { tags } from 'ecmact';

export const Banner = () => tags.div({ html: '<strong>Sale</strong> ends today' });
export const Plain = (comment: string) => tags.div(comment);
