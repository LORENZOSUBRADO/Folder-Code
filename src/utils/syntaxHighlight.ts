export interface HighlightToken {
  text: string;
  kind: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'tag';
}

const KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'break', 'continue', 'default', 'import', 'export', 'from', 'class', 'extends', 'new', 'try', 'catch',
  'finally', 'throw', 'async', 'await', 'interface', 'type', 'enum', 'public', 'private', 'protected',
  'static', 'void', 'int', 'float', 'double', 'char', 'bool', 'boolean', 'string', 'true', 'false', 'null',
  'undefined', 'None', 'True', 'False', 'def', 'elif', 'pass', 'with', 'as', 'in', 'is', 'not', 'and', 'or',
  'SELECT', 'FROM', 'WHERE', 'ORDER', 'BY', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE',
  'TABLE', 'JOIN', 'ON', 'GROUP', 'LIMIT', 'ASC', 'DESC', 'select', 'from', 'where', 'order', 'by', 'echo',
  'include', 'using', 'namespace', 'std', 'struct', 'printf', 'print', 'println',
]);

export function tokenizeLine(line: string, language: string): HighlightToken[] {
  if (!line) return [{ text: '', kind: 'plain' }];

  const trimmed = line.trimStart();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('--') ||
    (language === 'Python' && trimmed.startsWith('#')) ||
    (language === 'Shell' && trimmed.startsWith('#')) ||
    trimmed.startsWith('/*')
  ) {
    return [{ text: line, kind: 'comment' }];
  }

  const tokens: HighlightToken[] = [];
  const regex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|<\/?[A-Za-z0-9-]+>?|\/\/.*$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), kind: 'plain' });
    }
    const word = match[0];
    if (word.startsWith('//')) {
      tokens.push({ text: word, kind: 'comment' });
    } else if (word.startsWith('"') || word.startsWith("'") || word.startsWith('`')) {
      tokens.push({ text: word, kind: 'string' });
    } else if (word.startsWith('<')) {
      tokens.push({ text: word, kind: 'tag' });
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, kind: 'number' });
    } else if (KEYWORDS.has(word)) {
      tokens.push({ text: word, kind: 'keyword' });
    } else {
      tokens.push({ text: word, kind: 'plain' });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: 'plain' });
  }
  return tokens;
}
