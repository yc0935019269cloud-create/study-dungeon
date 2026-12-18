from pathlib import Path
import json
d=Path(__file__).resolve().parents[1]
templates={p.stem:p.read_text('utf8') for p in sorted((d/'prompts').glob('*.txt'))}
(d/'web/content.js').write_bytes(('const Prompts='+json.dumps(templates,ensure_ascii=False)+';\n').encode())
