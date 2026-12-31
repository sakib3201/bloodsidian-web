// The demo's example notes as one file, from demo/notes/. The pictures of the homepage show the shorter ones in notes/.
const files = import.meta.glob<string>('/demo/notes/**/*.{md,canvas,excalidraw,base}', { query: '?raw', import: 'default', eager: true });

export function GET() {
	const notes = Object.entries(files).map(([file, text]) => ({ path: file.replace('/demo/notes/', ''), text }));
	// Where the daily notes are, as Obsidian keeps it.
	notes.push({ path: '.obsidian/daily-notes.json', text: JSON.stringify({ folder: 'Sample project/Daily' }) });
	// The tour is unfolded in the sidebar, so that a visitor sees where to go. The rest of the state is the app's own.
	return new Response(JSON.stringify({ notes, open: 'Start here.md', saved: { tabs: ['Start here.md'], folders: ['Feature tour'] } }));
}
