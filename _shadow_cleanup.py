#!/usr/bin/env python3
"""Replace ALL shadow/drop-shadow Tailwind classes in .tsx/.ts files."""

import re
import os
import glob

SEARCH_PATHS = [
    r'D:\Ai\Lu_One\components',
    r'D:\Ai\Lu_One\ui',
    r'D:\Ai\Lu_One\hooks',
]
ROOT_FILES = [r'D:\Ai\Lu_One\App.tsx']


def find_files():
    files = []
    for root in SEARCH_PATHS:
        for ext in ('*.tsx', '*.ts'):
            files.extend(glob.glob(os.path.join(root, '**', ext), recursive=True))
    for fp in ROOT_FILES:
        if os.path.exists(fp):
            files.append(fp)
    return files


def is_shadow_base(c):
    if c.startswith('drop-shadow'): return True
    if c == 'shadow': return True
    if c.startswith('shadow-'): return True
    return False


def is_drop_shadow_base(c):
    return c.startswith('drop-shadow')


def is_sm_base(c):
    return c == 'shadow-sm'


def parse_shadow_class(c):
    """Returns (prefix, base_class) or (None, None)."""
    if is_shadow_base(c):
        return ('', c)
    if ':' in c:
        parts = c.split(':')
        for i in range(len(parts) - 1, 0, -1):
            base = parts[i]
            prefix = ':'.join(parts[:i]) + ':'
            if is_shadow_base(base):
                return (prefix, base)
    return (None, None)


def clean_class_str(class_str):
    classes = class_str.split()
    if not classes:
        return class_str

    non_shadow = []
    shadow_entries = []  # (prefix, base)
    drop_entries = []

    for c in classes:
        prefix, base = parse_shadow_class(c)
        if base is not None:
            if is_drop_shadow_base(base):
                drop_entries.append((prefix, base))
            else:
                shadow_entries.append((prefix, base))
        else:
            non_shadow.append(c)

    if not shadow_entries and not drop_entries:
        return class_str

    def has_border_for_prefix(pfx):
        if pfx == '':
            return any(c == 'border' or c.startswith('border-') for c in non_shadow)
        return any(c == pfx + 'border' or c.startswith(pfx + 'border-') for c in non_shadow)

    def has_elevated_for_prefix(pfx):
        return (pfx + 'bg-ui-elevated') in non_shadow

    by_prefix = {}
    for pfx, base in shadow_entries:
        by_prefix.setdefault(pfx, []).append(base)

    additions = []
    for pfx, bases in by_prefix.items():
        all_sm = all(is_sm_base(b) for b in bases)
        if all_sm:
            if not has_border_for_prefix(pfx):
                additions.extend([pfx + 'border', pfx + 'border-ui-border'])
        else:
            if not has_border_for_prefix(pfx):
                additions.extend([pfx + 'border', pfx + 'border-ui-border'])
            if not has_elevated_for_prefix(pfx):
                additions.append(pfx + 'bg-ui-elevated')

    return ' '.join(non_shadow + additions)


def split_top_level_templates(text):
    """Split text by top-level ${...} patterns (not nested ones).
    Returns list of alternating [text_part, template_expr, text_part, ...].
    Template expressions include the ${ and } markers.
    """
    result = []
    i = 0
    while i < len(text):
        # Find next ${
        idx = text.find('${', i)
        if idx == -1:
            result.append(text[i:])
            break
        # Include text before ${
        result.append(text[i:idx])
        # Find matching } by tracking brace depth
        depth = 1
        j = idx + 2
        while j < len(text) and depth > 0:
            if text[j] == '{':
                depth += 1
            elif text[j] == '}':
                depth -= 1
            j += 1
        if depth == 0:
            # Found matching }
            result.append(text[idx:j])  # ${...} inclusive
            i = j
        else:
            # Unmatched brace, include rest
            result.append(text[idx:])
            break
    return result


def process_quoted_strings_in_block(block_text):
    """Process single, double, and backtick quoted strings within a text block."""
    changes = 0

    def replace_sq(m):
        nonlocal changes
        inner = m.group(1)
        cleaned = clean_class_str(inner)
        if cleaned != inner:
            changes += 1
        return "'" + cleaned + "'"

    block_text = re.sub(r"'([^']*)'", replace_sq, block_text)

    def replace_dq(m):
        nonlocal changes
        inner = m.group(1)
        cleaned = clean_class_str(inner)
        if cleaned != inner:
            changes += 1
        return '"' + cleaned + '"'

    block_text = re.sub(r'"([^"]*)"', replace_dq, block_text)

    # Also process backtick template literals within the block
    def replace_bt(m):
        nonlocal changes
        full = m.group(0)
        body = full[1:-1]
        if not re.search(r'\bshadow-|\bdrop-shadow', body):
            return full

        parts = split_top_level_templates(body)
        new_parts = []
        for part in parts:
            if part.startswith('${') and part.endswith('}'):
                inner_body = part[2:-1]
                new_inner, c = process_quoted_strings_in_block(inner_body)
                changes += c
                new_parts.append('${' + new_inner + '}')
            else:
                lm = re.match(r'^(\s*)', part)
                leading = lm.group(1) if lm else ''
                sm = re.search(r'(\s*)$', part)
                trailing = sm.group(1) if sm else ''
                trimmed = part.strip()
                if trimmed:
                    cleaned = clean_class_str(trimmed)
                    new_parts.append(leading + cleaned + trailing)
                else:
                    new_parts.append(part)

        new_body = ''.join(new_parts)
        if new_body != body: changes += 1
        return '`' + new_body + '`'

    block_text = re.sub(r'`([^`]*)`', replace_bt, block_text)

    return block_text, changes


def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content
    total = 0

    # === Pass 1: className="..." ===
    def r1(m):
        nonlocal total
        p, cs, s = m.group(1), m.group(2), m.group(3)
        n = clean_class_str(cs)
        if n != cs: total += 1
        return p + n + s

    content = re.sub(r'(className=")([^"]*?)(")', r1, content)

    # === Pass 2: className='...' ===
    def r2(m):
        nonlocal total
        p, cs, s = m.group(1), m.group(2), m.group(3)
        n = clean_class_str(cs)
        if n != cs: total += 1
        return p + n + s

    content = re.sub(r"(className=')([^']*?)(')", r2, content)

    # === Pass 3: className={`...`} (template literals) ===
    def r3(m):
        nonlocal total
        prefix, body, suffix = m.group(1), m.group(2), m.group(3)

        parts = split_top_level_templates(body)
        new_parts = []
        for part in parts:
            if part.startswith('${') and part.endswith('}'):
                inner_body = part[2:-1]
                new_inner, c = process_quoted_strings_in_block(inner_body)
                total += c
                new_parts.append('${' + new_inner + '}')
            else:
                lm = re.match(r'^(\s*)', part)
                leading = lm.group(1) if lm else ''
                sm = re.search(r'(\s*)$', part)
                trailing = sm.group(1) if sm else ''
                trimmed = part.strip()
                if trimmed:
                    cleaned = clean_class_str(trimmed)
                    new_parts.append(leading + cleaned + trailing)
                else:
                    new_parts.append(part)

        new_body = ''.join(new_parts)
        if new_body != body: total += 1
        return prefix + new_body + suffix

    content = re.sub(r"(className=\{\`)(.*?)(\`\})", r3, content, flags=re.DOTALL)

    # === Pass 4: handle remaining string literals and template literals ===
    # Only process strings that actually contain shadow/drop-shadow patterns

    # -- Single and double quoted strings --
    def replace_str_if_shadow(m):
        nonlocal total
        full = m.group(0)
        quote = full[0]
        inner = full[1:-1]
        if re.search(r'\bshadow-|\bdrop-shadow', inner):
            cleaned = clean_class_str(inner)
            if cleaned != inner:
                total += 1
                return quote + cleaned + quote
        return full

    if re.search(r'\bshadow-|\bdrop-shadow', content):
        content = re.sub(r"'([^']*)'", replace_str_if_shadow, content)
        content = re.sub(r'"([^"]*)"', replace_str_if_shadow, content)

    # -- Backtick template literals (using safe brace-aware split) --
    def replace_tl_if_shadow(m):
        nonlocal total
        full = m.group(0)
        body = full[1:-1]  # Strip backticks
        if not re.search(r'\bshadow-|\bdrop-shadow', body):
            return full

        parts = split_top_level_templates(body)
        new_parts = []
        for part in parts:
            if part.startswith('${') and part.endswith('}'):
                inner_body = part[2:-1]
                new_inner, c = process_quoted_strings_in_block(inner_body)
                total += c
                new_parts.append('${' + new_inner + '}')
            else:
                lm = re.match(r'^(\s*)', part)
                leading = lm.group(1) if lm else ''
                sm = re.search(r'(\s*)$', part)
                trailing = sm.group(1) if sm else ''
                trimmed = part.strip()
                if trimmed:
                    cleaned = clean_class_str(trimmed)
                    new_parts.append(leading + cleaned + trailing)
                else:
                    new_parts.append(part)

        new_body = ''.join(new_parts)
        if new_body != body: total += 1
        return '`' + new_body + '`'

    if re.search(r'\bshadow-|\bdrop-shadow', content):
        content = re.sub(r'`([^`]*)`', replace_tl_if_shadow, content)

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        return total
    return 0


if __name__ == '__main__':
    files = find_files()
    total_modified = 0
    total_changes = 0
    for fp in sorted(files):
        changes = process_file(fp)
        if changes:
            total_modified += 1
            total_changes += changes
            print(f'  {fp}: {changes} changes')
    print(f'\nFiles modified: {total_modified}')
    print(f'Total shadow occurrences removed: {total_changes}')
