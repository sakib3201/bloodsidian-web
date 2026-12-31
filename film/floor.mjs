// Works out the cracked stone of the opening once, and keeps it as a picture. A lossless one, because its colours are numbers.
import fs from 'node:fs';
import sharp from 'sharp';

const SIZE = 512;
const { instance } = await WebAssembly.instantiate(fs.readFileSync(new URL('../public/film.wasm', import.meta.url)), {});
const blood = instance.exports;
blood.__wasm_call_ctors();
const at = blood.blood_alloc(SIZE * SIZE * 4, 4);
if (!blood.film_cracks(SIZE, at, SIZE * SIZE * 4)) throw Error('the floor has no cracks');
const cracks = new Uint8Array(blood.memory.buffer, at, SIZE * SIZE * 4).slice();
const picture = await sharp(cracks, { raw: { width: SIZE, height: SIZE, channels: 4 } }).webp({ lossless: true, exact: true, effort: 6 }).toBuffer();
if (Buffer.compare(await sharp(picture).ensureAlpha().raw().toBuffer(), Buffer.from(cracks))) throw Error('the picture is not exact');
fs.writeFileSync(new URL('../src/film/floor.webp', import.meta.url), picture);
console.log(`floor.webp: ${picture.length} bytes`);
