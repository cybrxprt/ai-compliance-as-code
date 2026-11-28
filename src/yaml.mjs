// Lightweight, zero-dependency YAML/JSON manifest parser tailored for declarative ai-system.yaml files.

function stripComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === "#" && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === "" || s === "null" || s === "~") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((part) => parseScalar(part));
  }
  return s;
}

function splitKeyValue(text) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ":" && !inSingle && !inDouble && (i === text.length - 1 || /\s/.test(text[i + 1]))) {
      return [text.slice(0, i).trim(), text.slice(i + 1).trim()];
    }
  }
  return null;
}

export function parseManifestText(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) throw new Error("Manifest file is empty.");
  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed);
  }

  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((raw, idx) => ({
      lineNo: idx + 1,
      indent: raw.search(/\S/),
      content: stripComment(raw).trim(),
    }))
    .filter((l) => l.indent !== -1 && l.content !== "" && l.content !== "---" && l.content !== "...");

  let pos = 0;

  function parseBlock(minIndent) {
    if (pos >= lines.length) return {};
    if (lines[pos].content.startsWith("- ") || lines[pos].content === "-") {
      return parseArray(lines[pos].indent);
    }
    return parseObject(minIndent);
  }

  function parseArray(arrIndent) {
    const arr = [];
    while (pos < lines.length && lines[pos].indent === arrIndent && (lines[pos].content.startsWith("- ") || lines[pos].content === "-")) {
      const rest = lines[pos].content.slice(1).trim();
      pos++;
      if (!rest) {
        if (pos < lines.length && lines[pos].indent > arrIndent) {
          arr.push(parseBlock(lines[pos].indent));
        } else {
          arr.push(null);
        }
        continue;
      }
      const kv = splitKeyValue(rest);
      if (kv) {
        const [k, v] = kv;
        const itemObj = {};
        if (v !== "") {
          itemObj[k] = parseScalar(v);
        } else if (pos < lines.length && lines[pos].indent > arrIndent) {
          itemObj[k] = parseBlock(lines[pos].indent);
        } else {
          itemObj[k] = null;
        }
        while (pos < lines.length && lines[pos].indent > arrIndent && !lines[pos].content.startsWith("- ")) {
          const subKv = splitKeyValue(lines[pos].content);
          if (!subKv) break;
          const [sk, sv] = subKv;
          const keyIndent = lines[pos].indent;
          pos++;
          if (sv !== "") {
            itemObj[sk] = parseScalar(sv);
          } else if (pos < lines.length && lines[pos].indent > keyIndent) {
            itemObj[sk] = parseBlock(lines[pos].indent);
          } else {
            itemObj[sk] = null;
          }
        }
        arr.push(itemObj);
      } else {
        arr.push(parseScalar(rest));
      }
    }
    return arr;
  }

  function parseObject(objIndent) {
    const obj = {};
    while (pos < lines.length && lines[pos].indent >= objIndent) {
      if (lines[pos].indent > objIndent) break;
      const line = lines[pos];
      if (line.content.startsWith("- ") || line.content === "-") break;
      const kv = splitKeyValue(line.content);
      if (!kv) {
        throw new Error(`Invalid YAML syntax at line ${line.lineNo}: '${line.content}'`);
      }
      const [key, val] = kv;
      pos++;
      if (val !== "") {
        obj[key] = parseScalar(val);
      } else if (pos < lines.length && lines[pos].indent > objIndent) {
        obj[key] = parseBlock(lines[pos].indent);
      } else {
        obj[key] = {};
      }
    }
    return obj;
  }

  return parseBlock(lines[0].indent);
}
