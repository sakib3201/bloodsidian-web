// Serves the built site to the tools beside it, on a port that is free.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/** Another build can be served instead, to compare: FOLDER=... */
export const root = path.resolve(import.meta.dirname, '..', process.env.FOLDER ?? 'dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.gif': 'image/gif' };

export const fileFor = (url) => {
	const file = path.join(root, decodeURIComponent(new URL(url, 'http://x').pathname));
	if (file !== root && !file.startsWith(root + path.sep)) return null;
	const at = fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file;
	return fs.existsSync(at) ? at : null;
};
export async function serve() {
	const packed = new Map();
	const server = http.createServer((q, r) => {
		const file = fileFor(q.url);
		if (!file) return r.writeHead(404).end();
		const type = types[path.extname(file)] ?? 'application/octet-stream';
		// Packed as real hosts do it.
		const packs = !/font|image\/(webp|gif)/.test(type);
		if (packs && !packed.has(file)) packed.set(file, zlib.gzipSync(fs.readFileSync(file)));
		const body = packs ? packed.get(file) : fs.readFileSync(file);
		r.writeHead(200, { 'content-type': type, 'content-length': body.length, ...(packs ? { 'content-encoding': 'gzip' } : {}) }).end(body);
	});
	await new Promise((done) => server.listen(0, '127.0.0.1', done));
	return { server, base: `http://localhost:${server.address().port}` };
}
