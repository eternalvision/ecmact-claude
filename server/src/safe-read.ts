import { closeSync, constants, fstatSync, openSync, readSync, realpathSync } from 'node:fs';
import { sep } from 'node:path';
import { MAX_BYTES } from '#server/pin/manifest';

/**
 * Reads a file of the project only if it is a plain file inside a directory. The real path must stay in the
 * directory, the file is opened without blocking (a pipe cannot hang the server), its type and size are taken
 * from the open descriptor, and no more than its size is read.
 *
 * @param root - The real directory the file must stay in.
 * @param path - The path of the file.
 * @returns The bytes of the file.
 */
export const readInside = (root: string, path: string): Buffer => {
  const real = realpathSync(path);
  if (!real.startsWith(root + sep)) throw new Error(`${path} leaves ${root}`);
  const descriptor = openSync(real, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(descriptor);
    const size = stat.size;
    if (!stat.isFile() || size > MAX_BYTES) {
      throw new Error(`${path} is not a file of at most ${MAX_BYTES} bytes`);
    }
    const buffer = Buffer.alloc(size);
    return buffer.subarray(0, readSync(descriptor, buffer, 0, size, 0));
  } finally {
    closeSync(descriptor);
  }
};
