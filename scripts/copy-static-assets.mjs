import { cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

for (const directory of ['views', 'public']) {
  const source = resolve('src', directory);
  const destination = resolve('dist', 'src', directory);

  await rm(destination, { recursive: true, force: true });
  await cp(source, destination, { recursive: true });
}
