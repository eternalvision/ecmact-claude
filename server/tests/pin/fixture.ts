import { createHash } from 'node:crypto';

const encoder = new TextEncoder();

/**
 * Makes the files of a small reference with their manifest, as the generator of ecmact writes it.
 */
export const reference = (
  texts: Record<string, string> = { 'signals.md': '# Signals\n', 'llms-full.txt': 'all\n' },
  version = '3.1.2',
): Map<string, Uint8Array> => {
  const files = new Map(Object.entries(texts).map(([path, text]) => [path, encoder.encode(text)]));
  const listed = [...files].map(([path, data]) => ({
    path,
    bytes: data.length,
    sha256: createHash('sha256').update(data).digest('hex'),
  }));
  files.set(
    'manifest.json',
    encoder.encode(JSON.stringify({ package: 'ecmact', version, files: listed })),
  );
  return files;
};
