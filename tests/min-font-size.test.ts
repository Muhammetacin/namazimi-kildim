import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

/** No text below 12 px anywhere in the app (NK-108). */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

test.each(['app', 'src'].flatMap((dir) => sources(join(__dirname, '..', dir))))(
  'no font size below 12 in %s',
  (path) => {
    const sizes = [
      ...readFileSync(path, 'utf8').matchAll(/fontSize: (\d+(?:\.\d+)?)\b/g),
    ].map((m) => Number(m[1]));
    expect(sizes.filter((size) => size < 12)).toEqual([]);
  },
);
