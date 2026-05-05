import re, sys
sys.path.insert(0, '.')
exec(open('_shadow_cleanup.py').read().split("if __name__ == '__main__':")[0])

changes = process_file('components/features/Kungfu/KungfuModal.tsx')
print(f"process_file returned {changes} changes")

# Check remaining
with open('components/features/Kungfu/KungfuModal.tsx', 'r', encoding='utf-8') as f:
    content = f.read()
remaining = len(re.findall(r'\bshadow-\b|\bshadow-\[|\bdrop-shadow', content))
print(f"Remaining shadow/drop-shadow: {remaining}")
if remaining:
    for i, m in enumerate(re.finditer(r'\bshadow-\b|\bshadow-\[|\bdrop-shadow', content)):
        if i >= 5: break
        start = max(0, m.start() - 20)
        end = min(len(content), m.end() + 20)
        print(f"  [{content[start:end]}]")
