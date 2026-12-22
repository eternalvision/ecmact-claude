import { describe, expect, it, vi } from 'vitest';

describe('main', () => {
  it('runs on the environment of the process', async () => {
    const started = vi.fn(async () => undefined);
    vi.doMock('#server/run', () => ({ run: started }));
    await import('#server/main');
    expect(started).toHaveBeenCalledWith(process.env);
  });
});
