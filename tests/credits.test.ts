import { expect, it } from 'vitest';
import file from '../CREDITS.md?raw';
import { CREDITS } from '../src/credits';
it.each(CREDITS)('CREDITS.md lists $name with its license', c => expect(file).toContain(`| [${c.name}](${c.url}) | ${c.use} | ${c.license} |`));
