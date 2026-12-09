import katex from 'katex';
import 'katex/dist/katex.min.css';

export function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineSegment(segment) {
  let out = escHtml(segment);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\n/g, '<br>');
  return out;
}

/**
 * Render prose mixed with $$...$$ display math and $...$ inline math into
 * 100% offline KaTeX HTML. Unmatched $ fall back safely as plain text.
 */
export function renderMathHtml(text) {
  const raw = String(text || '');
  if (!raw) return '';
  if (!raw.includes('$')) return renderInlineSegment(raw);

  const tokens = raw.split(/(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\n])+?\$)/g);
  return tokens
    .map((tok) => {
      if (!tok) return '';
      if (tok.startsWith('$$') && tok.endsWith('$$') && tok.length > 4) {
        const expr = tok.slice(2, -2).trim();
        return `<div class="katex-block">${katex.renderToString(expr, {
          displayMode: true,
          throwOnError: false,
          strict: false,
        })}</div>`;
      }
      if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
        const expr = tok.slice(1, -1).trim();
        return katex.renderToString(expr, {
          displayMode: false,
          throwOnError: false,
          strict: false,
        });
      }
      return renderInlineSegment(tok);
    })
    .join('');
}

/**
 * Render multi-line answers/explanations where each \n-delimited item gets
 * its own airy row with clean KaTeX formatting.
 */
export function renderAnswerLines(answerStr) {
  const lines = String(answerStr || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return '';
  return lines
    .map((line) => `<div class="formula-line">${renderMathHtml(line)}</div>`)
    .join('');
}
