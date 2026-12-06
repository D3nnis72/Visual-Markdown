import { readFile } from 'node:fs/promises';
import less from 'less';

export const themeCss = readFile(new URL('../../style.less', import.meta.url), 'utf8')
  .then(source => less.render(source))
  .then(({ css }) => css);

