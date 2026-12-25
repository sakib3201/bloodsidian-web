import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// `site` is missing on purpose: the address is not chosen yet. Add it before publishing, for the sitemap and link previews.
export default defineConfig({
	integrations: [
		starlight({
			title: 'Bloodsidian',
			description: 'A light, native note app for developers.',
			customCss: ['./src/styles/fonts.css', './src/styles/tokens.css', './src/styles/docs.css', './src/styles/scrollbar.css'],
			// The app is dark, and so is its website.
			components: { ThemeProvider: './src/components/AlwaysDark.astro', ThemeSelect: './src/components/Nothing.astro' },
			sidebar: [{ label: 'Start here', items: [{ label: 'What Bloodsidian is', slug: 'docs' }] }],
		}),
	],
});
