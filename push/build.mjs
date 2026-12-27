// 앱의 data.js(인사 시각과 문구)와 shared.js 를 서버에서 쓸 수 있게 한 파일로 묶는다. wrangler 가 배포할 때 알아서 부른다
import {readFileSync, writeFileSync} from 'node:fs';
const read = f => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8');
writeFileSync(new URL('./app.gen.js', import.meta.url), `// build.mjs 가 만든 파일. 고치지 말 것\n${read('data.js')}\n${read('shared.js')}\nexport {BASE, SITE, autosOf, briefOf, openOf};\n`);
