// The demo's example notes as one file. They come from notes/, which the pictures of the homepage show too, and demo/notes/.
const plain = import.meta.glob<string>('/notes/**/*.md', { query: '?raw', import: 'default', eager: true });
const more = import.meta.glob<string>('/demo/notes/**/*.md', { query: '?raw', import: 'default', eager: true });

export function GET() {
	const all = [...Object.entries(plain), ...Object.entries(more)];
	const notes = all.map(([file, text]) => ({ path: file.replace(/^(\/demo)?\/notes\//, ''), text }));
	return new Response(JSON.stringify({ notes, open: 'Start here.md' }));
}
