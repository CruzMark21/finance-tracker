import json
from pathlib import Path
INPUT_PATH = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()
_ = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8-sig'))
code_files = _['files'].get('code', [])
print(f'code files: {code_files}')
result = {'nodes':[],'edges':[],'input_tokens':0,'output_tokens':0}
Path('graphify-out/.graphify_ast.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
print(f'AST: {len(result["nodes"])} nodes, {len(result["edges"])} edges')