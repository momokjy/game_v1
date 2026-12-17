import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENTRY_MODULE = 'src/main.mjs';

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function resolveModuleId(fromModuleId, specifier) {
  if (!specifier.startsWith('.')) {
    throw new Error(`Unsupported non-relative import "${specifier}" in ${fromModuleId}`);
  }
  const fromDir = path.posix.dirname(fromModuleId);
  const resolved = path.posix.normalize(path.posix.join(fromDir, specifier));
  return resolved;
}

const REGEX_PREV_TOKENS = new Set([
  '=', '(', '[', '{', ',', ';', ':', '?', '!', '~', '&', '|', '^', '+', '-', '*', '/', '%', '<', '>',
  'return', 'throw', 'case', 'delete', 'void', 'typeof', 'in', 'instanceof', 'of', 'await', 'yield', 'else',
]);

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || (ch >= '0' && ch <= '9');
}

function isWhitespace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n';
}

/**
 * Skips whitespace and comments starting at index `i`.
 */
function skipSpaceAndComments(src, i) {
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (isWhitespace(ch)) {
      i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < len && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    break;
  }
  return i;
}

function readIdent(src, i) {
  let end = i;
  while (end < src.length && isIdentPart(src[end])) end++;
  return { name: src.slice(i, end), end };
}

function readStringLiteral(src, i) {
  const quote = src[i];
  let end = i + 1;
  while (end < src.length) {
    const ch = src[end];
    if (ch === '\\') {
      end += 2;
      continue;
    }
    if (ch === quote) {
      return { value: src.slice(i + 1, end), end: end + 1 };
    }
    end++;
  }
  throw new Error('Unterminated string literal');
}

/**
 * Finds the matching closing brace `}` for an opening `{` at `openIdx`,
 * skipping nested braces, strings, template literals, and comments.
 */
function findMatchingBrace(src, openIdx) {
  let depth = 0;
  let i = openIdx;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === "'" || ch === '"') {
      const str = readStringLiteral(src, i);
      i = str.end;
      continue;
    }
    if (ch === '`') {
      i = skipTemplateLiteral(src, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < len && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  throw new Error('Unterminated brace block');
}

function skipTemplateLiteral(src, startIdx) {
  let i = startIdx + 1;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '`') {
      return i + 1;
    }
    if (ch === '$' && src[i + 1] === '{') {
      const closeIdx = findMatchingBrace(src, i + 1);
      i = closeIdx + 1;
      continue;
    }
    i++;
  }
  throw new Error('Unterminated template literal');
}

function skipRegexLiteral(src, startIdx) {
  let i = startIdx + 1;
  let inClass = false;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '[') {
      inClass = true;
    } else if (ch === ']' && inClass) {
      inClass = false;
    } else if (ch === '/' && !inClass) {
      i++;
      while (i < len && isIdentPart(src[i])) i++;
      return i;
    }
    i++;
  }
  return startIdx + 1;
}

/**
 * Converts `a, b as c` inside `import { ... }` into `a, b: c`,
 * preserving comments and formatting.
 */
function transformImportSpecifiers(clause) {
  let out = '';
  let i = 0;
  const len = clause.length;
  while (i < len) {
    const ch = clause[i];
    if (ch === '/' && clause[i + 1] === '/') {
      const start = i;
      i += 2;
      while (i < len && clause[i] !== '\n') i++;
      out += clause.slice(start, i);
      continue;
    }
    if (ch === '/' && clause[i + 1] === '*') {
      const start = i;
      i += 2;
      while (i < len && !(clause[i] === '*' && clause[i + 1] === '/')) i++;
      i += 2;
      out += clause.slice(start, i);
      continue;
    }
    if (isIdentStart(ch)) {
      const { name, end } = readIdent(clause, i);
      if (name === 'as') {
        out = out.replace(/[ \t]+$/, '') + ':';
      } else {
        out += name;
      }
      i = end;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/**
 * Parses `{ a, b as c }` in `export { ... }` into pairs of `{ local, exported }`.
 */
function parseExportSpecifiers(clause) {
  // Strip comments before splitting by comma
  let clean = '';
  let i = 0;
  while (i < clause.length) {
    if (clause[i] === '/' && clause[i + 1] === '/') {
      i += 2;
      while (i < clause.length && clause[i] !== '\n') i++;
      continue;
    }
    if (clause[i] === '/' && clause[i + 1] === '*') {
      i += 2;
      while (i < clause.length && !(clause[i] === '*' && clause[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    clean += clause[i++];
  }

  const pairs = [];
  for (const rawPart of clean.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const asMatch = part.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
    if (asMatch) {
      pairs.push({ local: asMatch[1], exported: asMatch[2] });
    } else {
      pairs.push({ local: part, exported: part });
    }
  }
  return pairs;
}

/**
 * Extracts bound identifier names from a `const` / `let` / `var` declaration
 * starting immediately after the keyword.
 */
function extractDeclaredNames(src, startIdx) {
  const names = [];
  let i = startIdx;
  const len = src.length;

  function parsePattern() {
    i = skipSpaceAndComments(src, i);
    if (i >= len) return;
    const ch = src[i];
    if (ch === '{') {
      i++;
      while (i < len) {
        i = skipSpaceAndComments(src, i);
        if (src[i] === '}') {
          i++;
          return;
        }
        if (src.slice(i, i + 3) === '...') {
          i += 3;
          parsePattern();
        } else if (src[i] === '[') {
          // Computed property key: `[expr]: target`
          let bDepth = 1;
          i++;
          while (i < len && bDepth > 0) {
            if (src[i] === "'" || src[i] === '"') i = readStringLiteral(src, i).end;
            else if (src[i] === '`') i = skipTemplateLiteral(src, i);
            else if (src[i] === '[') { bDepth++; i++; }
            else if (src[i] === ']') { bDepth--; i++; }
            else i++;
          }
          i = skipSpaceAndComments(src, i);
          if (src[i] === ':') {
            i++;
            parsePattern();
          }
        } else if (src[i] === "'" || src[i] === '"') {
          i = readStringLiteral(src, i).end;
          i = skipSpaceAndComments(src, i);
          if (src[i] === ':') {
            i++;
            parsePattern();
          }
        } else if (isIdentStart(src[i])) {
          const id = readIdent(src, i);
          i = skipSpaceAndComments(src, id.end);
          if (src[i] === ':') {
            i++;
            parsePattern();
          } else {
            names.push(id.name);
          }
        } else {
          i++;
        }
        i = skipSpaceAndComments(src, i);
        if (src[i] === '=') {
          i++;
          skipInitializerExpression();
        }
        i = skipSpaceAndComments(src, i);
        if (src[i] === ',') {
          i++;
        } else if (src[i] === '}') {
          i++;
          return;
        }
      }
      return;
    }
    if (ch === '[') {
      i++;
      while (i < len) {
        i = skipSpaceAndComments(src, i);
        if (src[i] === ']') {
          i++;
          return;
        }
        if (src[i] === ',') {
          i++;
          continue;
        }
        if (src.slice(i, i + 3) === '...') {
          i += 3;
        }
        parsePattern();
        i = skipSpaceAndComments(src, i);
        if (src[i] === '=') {
          i++;
          skipInitializerExpression();
        }
        i = skipSpaceAndComments(src, i);
        if (src[i] === ',') {
          i++;
        } else if (src[i] === ']') {
          i++;
          return;
        }
      }
      return;
    }
    if (isIdentStart(ch)) {
      const id = readIdent(src, i);
      names.push(id.name);
      i = id.end;
    }
  }

  function skipInitializerExpression() {
    let pDepth = 0;
    let bDepth = 0;
    let cDepth = 0;
    while (i < len) {
      const ch = src[i];
      if (ch === "'" || ch === '"') {
        i = readStringLiteral(src, i).end;
        continue;
      }
      if (ch === '`') {
        i = skipTemplateLiteral(src, i);
        continue;
      }
      if (ch === '/' && src[i + 1] === '/') {
        i += 2;
        while (i < len && src[i] !== '\n') i++;
        continue;
      }
      if (ch === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      if (ch === '(') pDepth++;
      else if (ch === ')') pDepth = Math.max(0, pDepth - 1);
      else if (ch === '[') bDepth++;
      else if (ch === ']') {
        if (bDepth === 0 && pDepth === 0 && cDepth === 0) return;
        bDepth--;
      } else if (ch === '{') cDepth++;
      else if (ch === '}') {
        if (cDepth === 0 && pDepth === 0 && bDepth === 0) return;
        cDepth--;
      } else if (pDepth === 0 && bDepth === 0 && cDepth === 0) {
        if (ch === ',' || ch === ';') return;
        if (ch === '\n') {
          // Check if next non-space token ends the statement (heuristic for ASI)
          const next = skipSpaceAndComments(src, i + 1);
          if (next >= len) return;
          const nextCh = src[next];
          if (nextCh === ';' || nextCh === '}') return;
          if (isIdentStart(nextCh)) {
            const nextId = readIdent(src, next).name;
            if (['export', 'import', 'const', 'let', 'var', 'function', 'class', 'async', 'if', 'for', 'while', 'switch', 'try', 'return'].includes(nextId)) {
              return;
            }
          }
        }
      }
      i++;
    }
  }

  while (i < len) {
    parsePattern();
    i = skipSpaceAndComments(src, i);
    if (src[i] === '=') {
      i++;
      skipInitializerExpression();
    }
    i = skipSpaceAndComments(src, i);
    if (src[i] === ',') {
      i++;
      continue;
    }
    break;
  }
  return names;
}

/**
 * Parses and transforms one ES module into CommonJS-style `__define` body + dependency list.
 */
function transformModule(moduleId, src) {
  const deps = [];
  const exportedNames = new Set();
  const len = src.length;
  let out = '';
  let i = 0;
  let braceDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let prevToken = '';
  let reexportCounter = 0;

  function addDep(specifier) {
    const depId = resolveModuleId(moduleId, specifier);
    if (!deps.includes(depId)) deps.push(depId);
    return depId;
  }

  while (i < len) {
    const ch = src[i];

    // Comments
    if (ch === '/' && src[i + 1] === '/') {
      const start = i;
      i += 2;
      while (i < len && src[i] !== '\n') i++;
      out += src.slice(start, i);
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const start = i;
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      out += src.slice(start, i);
      continue;
    }

    // Strings & template literals
    if (ch === "'" || ch === '"') {
      const start = i;
      const str = readStringLiteral(src, i);
      out += src.slice(start, str.end);
      i = str.end;
      prevToken = 'literal';
      continue;
    }
    if (ch === '`') {
      const start = i;
      const end = skipTemplateLiteral(src, i);
      out += src.slice(start, end);
      i = end;
      prevToken = 'literal';
      continue;
    }

    // Regex literal check
    if (ch === '/' && REGEX_PREV_TOKENS.has(prevToken)) {
      const start = i;
      const end = skipRegexLiteral(src, i);
      out += src.slice(start, end);
      i = end;
      prevToken = 'literal';
      continue;
    }

    // Braces / parens / brackets
    if (ch === '{') {
      braceDepth++;
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }
    if (ch === '(') {
      parenDepth++;
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }
    if (ch === '[') {
      bracketDepth++;
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }
    if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      out += ch;
      i++;
      prevToken = ch;
      continue;
    }

    // Identifiers & top-level import/export
    if (isIdentStart(ch)) {
      const { name, end } = readIdent(src, i);
      const atTopLevel = braceDepth === 0 && parenDepth === 0 && bracketDepth === 0;
      const isStatementStart = prevToken === '' || prevToken === ';' || prevToken === '}';

      if (atTopLevel && isStatementStart && name === 'import') {
        let j = skipSpaceAndComments(src, end);
        // Ignore dynamic `import(...)` or `import.meta`
        if (src[j] !== '(' && src[j] !== '.') {
          if (src[j] === "'" || src[j] === '"') {
            const spec = readStringLiteral(src, j);
            j = skipSpaceAndComments(src, spec.end);
            if (src[j] === ';') j++;
            const depId = addDep(spec.value);
            out += `__require('${depId}');`;
            i = j;
            prevToken = ';';
            continue;
          }
          if (src[j] === '*') {
            j = skipSpaceAndComments(src, j + 1);
            const asKw = readIdent(src, j);
            if (asKw.name !== 'as') throw new Error(`Invalid namespace import in ${moduleId}`);
            j = skipSpaceAndComments(src, asKw.end);
            const nsId = readIdent(src, j);
            j = skipSpaceAndComments(src, nsId.end);
            const fromKw = readIdent(src, j);
            if (fromKw.name !== 'from') throw new Error(`Missing 'from' in import in ${moduleId}`);
            j = skipSpaceAndComments(src, fromKw.end);
            const spec = readStringLiteral(src, j);
            j = skipSpaceAndComments(src, spec.end);
            if (src[j] === ';') j++;
            const depId = addDep(spec.value);
            out += `const ${nsId.name} = __require('${depId}');`;
            i = j;
            prevToken = ';';
            continue;
          }
          if (src[j] === '{') {
            const closeIdx = findMatchingBrace(src, j);
            const clause = src.slice(j + 1, closeIdx);
            j = skipSpaceAndComments(src, closeIdx + 1);
            const fromKw = readIdent(src, j);
            if (fromKw.name !== 'from') throw new Error(`Missing 'from' in import in ${moduleId}`);
            j = skipSpaceAndComments(src, fromKw.end);
            const spec = readStringLiteral(src, j);
            j = skipSpaceAndComments(src, spec.end);
            if (src[j] === ';') j++;
            const depId = addDep(spec.value);
            const transformedClause = transformImportSpecifiers(clause);
            out += `const {${transformedClause}} = __require('${depId}');`;
            i = j;
            prevToken = ';';
            continue;
          }
          // Default import (with optional named imports) fallback
          if (isIdentStart(src[j])) {
            const defId = readIdent(src, j);
            j = skipSpaceAndComments(src, defId.end);
            let namedClause = null;
            if (src[j] === ',') {
              j = skipSpaceAndComments(src, j + 1);
              if (src[j] === '{') {
                const closeIdx = findMatchingBrace(src, j);
                namedClause = transformImportSpecifiers(src.slice(j + 1, closeIdx));
                j = skipSpaceAndComments(src, closeIdx + 1);
              }
            }
            const fromKw = readIdent(src, j);
            if (fromKw.name !== 'from') throw new Error(`Missing 'from' in import in ${moduleId}`);
            j = skipSpaceAndComments(src, fromKw.end);
            const spec = readStringLiteral(src, j);
            j = skipSpaceAndComments(src, spec.end);
            if (src[j] === ';') j++;
            const depId = addDep(spec.value);
            if (namedClause !== null) {
              out += `const { default: ${defId.name},${namedClause} } = __require('${depId}');`;
            } else {
              out += `const ${defId.name} = __require('${depId}').default;`;
            }
            i = j;
            prevToken = ';';
            continue;
          }
        }
      }

      if (atTopLevel && isStatementStart && name === 'export') {
        let j = skipSpaceAndComments(src, end);

        // export { a, b as c } [from './mod.mjs'];
        if (src[j] === '{') {
          const closeIdx = findMatchingBrace(src, j);
          const clause = src.slice(j + 1, closeIdx);
          const pairs = parseExportSpecifiers(clause);
          j = skipSpaceAndComments(src, closeIdx + 1);
          const maybeFrom = isIdentStart(src[j]) ? readIdent(src, j) : null;
          if (maybeFrom && maybeFrom.name === 'from') {
            j = skipSpaceAndComments(src, maybeFrom.end);
            const spec = readStringLiteral(src, j);
            j = skipSpaceAndComments(src, spec.end);
            if (src[j] === ';') j++;
            const depId = addDep(spec.value);
            const tmpVar = `__reexport_${++reexportCounter}`;
            const assigns = pairs
              .map((p) => `__exports.${p.exported} = ${tmpVar}.${p.local};`)
              .join(' ');
            out += `const ${tmpVar} = __require('${depId}'); ${assigns}`;
            i = j;
            prevToken = ';';
            continue;
          }
          if (src[j] === ';') j++;
          out += pairs.map((p) => `__exports.${p.exported} = ${p.local};`).join(' ');
          i = j;
          prevToken = ';';
          continue;
        }

        // export async function / export function / export class / export const / export let / export var
        const nextKw = readIdent(src, j);
        if (nextKw.name === 'async') {
          const afterAsync = skipSpaceAndComments(src, nextKw.end);
          const fnKw = readIdent(src, afterAsync);
          if (fnKw.name === 'function') {
            let fnNameStart = skipSpaceAndComments(src, fnKw.end);
            if (src[fnNameStart] === '*') {
              fnNameStart = skipSpaceAndComments(src, fnNameStart + 1);
            }
            const fnId = readIdent(src, fnNameStart);
            exportedNames.add(fnId.name);
            i = j; // Strip `export ` and keep `async function ...`
            prevToken = 'export_stripped';
            continue;
          }
        } else if (nextKw.name === 'function') {
          let fnNameStart = skipSpaceAndComments(src, nextKw.end);
          if (src[fnNameStart] === '*') {
            fnNameStart = skipSpaceAndComments(src, fnNameStart + 1);
          }
          const fnId = readIdent(src, fnNameStart);
          exportedNames.add(fnId.name);
          i = j; // Strip `export ` and keep `function ...`
          prevToken = 'export_stripped';
          continue;
        } else if (nextKw.name === 'class') {
          const clsNameStart = skipSpaceAndComments(src, nextKw.end);
          const clsId = readIdent(src, clsNameStart);
          exportedNames.add(clsId.name);
          i = j; // Strip `export ` and keep `class ...`
          prevToken = 'export_stripped';
          continue;
        } else if (nextKw.name === 'const' || nextKw.name === 'let' || nextKw.name === 'var') {
          const names = extractDeclaredNames(src, nextKw.end);
          for (const id of names) exportedNames.add(id);
          i = j; // Strip `export ` and keep `const/let/var ...`
          prevToken = 'export_stripped';
          continue;
        } else if (nextKw.name === 'default') {
          const afterDef = skipSpaceAndComments(src, nextKw.end);
          const defTarget = isIdentStart(src[afterDef]) ? readIdent(src, afterDef) : null;
          if (defTarget && (defTarget.name === 'function' || defTarget.name === 'class' || defTarget.name === 'async')) {
            let nameScan = defTarget.end;
            if (defTarget.name === 'async') {
              const fk = readIdent(src, skipSpaceAndComments(src, nameScan));
              nameScan = fk.end;
            }
            nameScan = skipSpaceAndComments(src, nameScan);
            if (src[nameScan] === '*') nameScan = skipSpaceAndComments(src, nameScan + 1);
            if (isIdentStart(src[nameScan])) {
              const id = readIdent(src, nameScan);
              out += '';
              i = afterDef;
              // Append `__exports.default = id;` at end
              exportedNames.add(`default:${id.name}`);
              prevToken = 'export_stripped';
              continue;
            }
          }
          out += '__exports.default = ';
          i = afterDef;
          prevToken = '=';
          continue;
        }
      }

      out += name;
      i = end;
      prevToken = name;
      continue;
    }

    out += ch;
    if (!isWhitespace(ch)) {
      prevToken = ch;
    } else if (ch === '\n' && prevToken !== 'export_stripped') {
      // Allow statement boundary on newline for ASI-terminated statements
      if (braceDepth === 0 && parenDepth === 0 && bracketDepth === 0) {
        const nextIdx = skipSpaceAndComments(src, i + 1);
        if (nextIdx < len && isIdentStart(src[nextIdx])) {
          const nextWord = readIdent(src, nextIdx).name;
          if (nextWord === 'import' || nextWord === 'export') {
            prevToken = ';';
          }
        }
      }
    }
    i++;
  }

  if (exportedNames.size > 0) {
    out += '\n';
    for (const entry of exportedNames) {
      if (entry.startsWith('default:')) {
        const local = entry.slice('default:'.length);
        out += `__exports.default = ${local};\n`;
      } else {
        out += `__exports.${entry} = ${entry};\n`;
      }
    }
  }

  return { deps, code: out };
}

export { transformModule, buildBundle };

function buildBundle(options = {}) {
  const rootDir = options.rootDir ? path.resolve(options.rootDir) : ROOT_DIR;
  const entryModule = options.entryModule || ENTRY_MODULE;
  const outputBundle = options.outputBundle
    ? path.resolve(options.outputBundle)
    : path.resolve(rootDir, 'dist/game.bundle.js');

  const entryAbs = path.resolve(rootDir, entryModule);
  if (!fs.existsSync(entryAbs)) {
    throw new Error(`Entry module not found: ${entryAbs}`);
  }

  const visited = new Set();
  const visiting = new Set();
  const orderedModules = [];

  function visit(moduleId) {
    if (visited.has(moduleId)) return;
    if (visiting.has(moduleId)) return;

    const absPath = path.resolve(rootDir, moduleId);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Imported module not found: ${moduleId} (${absPath})`);
    }

    visiting.add(moduleId);
    const source = fs.readFileSync(absPath, 'utf8');
    const { deps, code } = transformModule(moduleId, source);
    for (const depId of deps) {
      visit(depId);
    }
    visiting.delete(moduleId);
    visited.add(moduleId);
    orderedModules.push({ id: toPosix(moduleId), code });
  }

  visit(entryModule);

  const chunks = [
    '// Auto-generated offline IIFE bundle for 《홍연의 성흔: 에스텔리아 연대기》',
    '(function(global) {',
    "  'use strict';",
    '  const __modules = Object.create(null);',
    '  const __cache = Object.create(null);',
    '',
    '  function __define(id, factory) {',
    '    __modules[id] = factory;',
    '  }',
    '',
    '  function __require(id) {',
    '    if (__cache[id]) {',
    '      return __cache[id].exports;',
    '    }',
    '    const factory = __modules[id];',
    '    if (!factory) {',
    "      throw new Error('Module not found: ' + id);",
    '    }',
    '    const module = { exports: {} };',
    '    __cache[id] = module;',
    '    factory(__require, module.exports);',
    '    return module.exports;',
    '  }',
    '',
  ];

  for (const mod of orderedModules) {
    chunks.push(`  // --- ${mod.id} ---`);
    chunks.push(`  __define('${mod.id}', function(__require, __exports) {`);
    chunks.push(mod.code);
    chunks.push('  });');
    chunks.push('');
  }

  chunks.push(`  __require('${entryModule}');`);
  chunks.push("})(typeof globalThis !== 'undefined' ? globalThis : window);");
  chunks.push('');

  fs.mkdirSync(path.dirname(outputBundle), { recursive: true });
  fs.writeFileSync(outputBundle, chunks.join('\n'), 'utf8');

  execFileSync(process.execPath, ['--check', outputBundle], { stdio: 'inherit' });
  console.log(
    `[bundle] Built ${toPosix(path.relative(rootDir, outputBundle))} (${orderedModules.length} modules) and passed node --check.`
  );
  return { outputBundle, modules: orderedModules.map((m) => m.id) };
}

const isMain =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === __filename;

if (isMain) {
  buildBundle();
}
