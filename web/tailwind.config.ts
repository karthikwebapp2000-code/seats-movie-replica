import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink: '#10131b', panel: '#191e29', accent: '#f4c95d' } } }, plugins: [] };
export default config;
