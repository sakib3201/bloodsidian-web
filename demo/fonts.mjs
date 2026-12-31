// Makes small copies (without the alternative shapes that nothing asks for) of the app's fonts: only the letters that notes in English and its neighbours use, and the signs of formulas.
import fs from 'node:fs';
import path from 'node:path';
import subset from 'subset-font';

const [from, to] = process.argv.slice(2);
const letters = (ranges) => ranges.map(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('')).join('');
const TEXT = [[0x20, 0x7e], [0xa0, 0x24f], [0x2c6, 0x2dd], [0x370, 0x3ff], [0x2010, 0x2060], [0x20a0, 0x20bf], [0x2100, 0x214f], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2300, 0x23ff], [0x2500, 0x27bf]];
const SIGNS = [[0x20, 0x7e], [0xa0, 0xff], [0x370, 0x3ff], [0x2010, 0x2060], [0x2100, 0x214f], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2308, 0x230b], [0x27e8, 0x27e9], [0x2a00, 0x2a10], [0x1d400, 0x1d7ff]];
let all = 0;
for (const file of fs.readdirSync(from)) {
	if (file.endsWith('LICENSE.txt')) fs.copyFileSync(path.join(from, file), path.join(to, file));
	if (!/\.(ttf|otf)$/.test(file)) continue;
	const small = await subset(fs.readFileSync(path.join(from, file)), letters(file.startsWith('STIX') ? SIGNS : TEXT), { targetFormat: 'woff2', noLayoutClosure: true });
	fs.writeFileSync(path.join(to, file.replace(/\.\w+$/, '.woff2')), small);
	all += small.length;
}
console.log(`fonts: ${all} bytes`);
