import { readFile } from 'node:fs/promises';
import less from 'less';

export const themeCss = readFile(new URL('../../style.less', import.meta.url), 'utf8')
  .then(source => less.render(source))
  .then(({ css }) => css);

export const mermaidCss = themeCss.then(css => {
  const status = (css.match(/^  --m-(?:warn|ok|bad)-(?:fill|stroke): [^;]+;/gm) ?? []).slice(0, 6);
  const rules = css.match(/^\.markdown-preview\.markdown-preview \.mermaid\b[^{}]*\{[^{}]*\}/gm) ?? [];
  const scope = '.markdown-preview.markdown-preview .mermaid';
  const svgRules = rules.map(rule => {
    if (rule.startsWith(scope + ' {')) {
      return 'svg { ' + (rule.match(/--m-[\w-]+: [^;]+;/g) ?? []).join(' ') + ' }';
    }
    return rule.replaceAll(scope + ' svg', 'svg').replaceAll(scope, 'svg');
  });
  return ['svg { ' + status.join(' ') + ' }', ...svgRules].join('\n');
});
