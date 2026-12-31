// The open note as normal HTML, for screen readers and for programs that read pages. The app itself only draws.
import type { Block } from './app';

const make = (tag: string, text = '') => Object.assign(document.createElement(tag), { textContent: text });

export function written(blocks: Block[]): HTMLElement[] {
	const out: HTMLElement[] = [];
	let list: HTMLElement | undefined;
	for (const { kind, text, cells, cols } of blocks) {
		if (!['item', 'open', 'done'].includes(kind)) list = undefined;
		else if (!list) out.push((list = make('ul')));
		if (/^h[1-6]$/.test(kind)) {
			// The page has its own first heading.
			out.push(make(`h${Math.min(+kind[1] + 1, 6)}`, text));
		} else if (kind === 'table' && cols) {
			const table = make('table');
			for (let i = 0; i < cells.length; i += cols) {
				const row = make('tr');
				row.append(...cells.slice(i, i + cols).map((c) => make(i ? 'td' : 'th', c)));
				table.append(row);
			}
			out.push(table);
		} else if (list) list.append(make('li', kind === 'item' ? text : `${kind === 'done' ? 'Done' : 'To do'}: ${text}`));
		else if (kind === 'rule') out.push(make('hr'));
		else out.push(make(kind === 'code' ? 'pre' : 'p', text));
	}
	return out;
}
