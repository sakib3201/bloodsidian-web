import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { SOURCE_CODE } from './src/source.ts';

export default defineConfig({
	site: 'https://bloodsidian.pages.dev',
	integrations: [
		starlight({
			title: 'Bloodsidian',
			description: 'A fast, native note app for Linux.',
			social: [{ icon: 'github', label: 'Bloodsidian on GitHub', href: SOURCE_CODE }],
			customCss: ['./src/styles/fonts.css', './src/styles/tokens.css', './src/styles/docs.css', './src/styles/scrollbar.css'],
			// The app is dark, and so is its website.
			components: { ThemeProvider: './src/components/AlwaysDark.astro', ThemeSelect: './src/components/Nothing.astro', MarkdownContent: './src/components/Films.astro' },
			sidebar: [
				{ label: 'Start here', items: [{ label: 'What Bloodsidian is', slug: 'docs' }, 'docs/install', 'docs/first-steps', 'docs/obsidian', 'docs/import'] },
				{ label: 'Use it', items: ['docs/reading', 'docs/writing', 'docs/tasks', 'docs/queries', 'docs/canvases', 'docs/shortcuts'] },
				{ label: 'In a note', items: ['docs/diagrams', 'docs/scripts', 'docs/code-changes'] },
				{ label: 'Make it yours', items: ['docs/settings', 'docs/themes', 'docs/agents'] },
				{ label: 'Help', items: ['docs/help'] },
			],
		}),
	],
});
