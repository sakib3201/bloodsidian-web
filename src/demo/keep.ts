// What the visitor changed, kept in their own browser. Nothing is sent anywhere.
const PLACE = 'bloodsidian-demo';

export interface Vault {
	notes: { path: string; text: string }[];
	folders?: string[];
	open?: string;
	saved?: unknown;
	/** The theme and the language that were chosen. */
	look?: string;
	/** The notes can be read, not changed: on phones. */
	reads?: boolean;
}
/** `notes` is missing while the example notes are as they were: then later examples can still replace them. */
type Kept = Partial<Vault>;

export function kept(): Kept {
	try {
		const all = JSON.parse(localStorage.getItem(PLACE) ?? '{}');
		return all && typeof all === 'object' ? all : {};
	} catch {
		return {};
	}
}
/** False when the browser has no room or does not allow it. */
export function keep(what: Kept) {
	try {
		localStorage.setItem(PLACE, JSON.stringify(what));
		return true;
	} catch {
		return false;
	}
}
export function forget() {
	try {
		localStorage.removeItem(PLACE);
	} catch {
		// Then nothing was kept either.
	}
}
/** Calls back when another tab with the demo changed what is kept. */
export const onOther = (then: () => void) => addEventListener('storage', (e) => e.key === PLACE && e.newValue !== null && then());
