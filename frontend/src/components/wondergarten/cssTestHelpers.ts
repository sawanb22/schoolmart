export interface CssRuleBlock {
  selector: string;
  body: string;
}

const GROUPING_AT_RULE_RE =
  /^@(?:media|supports|container|layer|scope|starting-style|(?:-webkit-|-moz-)?document)\b/i;
const KEYFRAMES_AT_RULE_RE = /^@(?:-[a-z-]+-)?keyframes\b/i;
const FONT_FACE_AT_RULE_RE = /^@font-face\b/i;

function stripCssComments(cssText: string): string {
  let result = '';
  let inQuote: string | null = null;

  for (let i = 0; i < cssText.length; i += 1) {
    const ch = cssText[i];
    if (inQuote) {
      result += ch;
      if (ch === '\\' && i + 1 < cssText.length) {
        i += 1;
        result += cssText[i];
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
      result += ch;
      continue;
    }

    if (ch === '/' && cssText[i + 1] === '*') {
      const closeIdx = cssText.indexOf('*/', i + 2);
      if (closeIdx === -1) {
        break;
      }
      i = closeIdx + 1;
      continue;
    }

    result += ch;
  }

  return result;
}

function findNextStatementToken(
  text: string,
  from: number
): { index: number; kind: ';' | '{' } | null {
  let inQuote: string | null = null;
  let parenDepth = 0;
  let bracketDepth = 0;

  for (let idx = from; idx < text.length; idx += 1) {
    const ch = text[idx];
    if (inQuote) {
      if (ch === '\\') {
        idx += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
    } else if (ch === '[') {
      bracketDepth += 1;
    } else if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
    } else if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === ';' || ch === '{') {
        return { index: idx, kind: ch };
      }
    }
  }

  return null;
}

export function extractRuleBlocks(cssText: string): CssRuleBlock[] {
  const withoutComments = stripCssComments(cssText);
  const rules: CssRuleBlock[] = [];

  function walk(block: string) {
    let i = 0;
    while (i < block.length) {
      const token = findNextStatementToken(block, i);
      if (!token) break;

      if (token.kind === ';') {
        // Semicolon-terminated at-rules (@import, @charset, @layer) end at `;`
        // outside quotes/parens so they never swallow the following rule header.
        i = token.index + 1;
        continue;
      }

      const openIdx = token.index;
      const header = block.slice(i, openIdx).trim();
      let depth = 1;
      let cursor = openIdx + 1;
      let inQuote: string | null = null;
      while (cursor < block.length && depth > 0) {
        const ch = block[cursor];
        if (inQuote) {
          if (ch === '\\') {
            cursor += 2;
            continue;
          }
          if (ch === inQuote) inQuote = null;
        } else if (ch === '"' || ch === "'") {
          inQuote = ch;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
        }
        cursor += 1;
      }
      const bodyEnd = depth === 0 ? cursor - 1 : cursor;
      const body = block.slice(openIdx + 1, bodyEnd);

      if (KEYFRAMES_AT_RULE_RE.test(header)) {
        // Keyframes contain percentages/from/to rather than DOM selectors.
      } else if (FONT_FACE_AT_RULE_RE.test(header)) {
        // Surface @font-face explicitly so global font rules are never silently skipped.
        rules.push({ selector: header, body });
      } else if (GROUPING_AT_RULE_RE.test(header)) {
        walk(body);
      } else if (header) {
        rules.push({ selector: header, body });
      }

      i = cursor;
    }
  }

  walk(withoutComments);
  return rules;
}

export function extractRuleSelectors(cssText: string): string[] {
  return extractRuleBlocks(cssText).map((rule) => rule.selector);
}

export function splitTopLevelSelectors(selectorGroup: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let inQuote: string | null = null;

  for (let i = 0; i < selectorGroup.length; i += 1) {
    const ch = selectorGroup[i];
    if (inQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
    } else if (ch === ',' && depth === 0) {
      const part = selectorGroup.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
    }
  }

  const tail = selectorGroup.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}
