import { show, signal, tags } from 'ecmact';

const loading = signal(true);

export const Panel = () => show(() => !loading.value, () => tags.p('ready'));
