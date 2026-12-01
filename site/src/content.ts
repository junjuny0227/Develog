// Code shown on the page. Kept in TypeScript so the HTML never needs escaped markup.

export const setupSnippet = `// logger.ts
import { createLogger } from 'develog';

export const logger = createLogger({
  enabled: import.meta.env.DEV,
});
export const api = logger.namespace('API');

// anywhere in your app
api.info('GET /users', response);
api.namespace('Auth').warn('token expires soon');`;

export const enableSnippets: Record<string, string> = {
  vite: `// Vite, Astro, SvelteKit: the bundler knows the mode
createLogger({ enabled: import.meta.env.DEV });`,
  next: `// Next.js, webpack, Rspack
createLogger({ enabled: process.env.NODE_ENV !== 'production' });`,
  node: `# SSR, scripts, tests: off unless you ask for it
DEVELOG='API:*' node server.js`,
  production: `// A deployed page, only in your browser
https://your.app/?develog=API:*

// or keep it on across reloads
localStorage.develog = 'API:*,-API:Poll';`,
};

export const filterExamples: readonly { pattern: string; meaning: string }[] = [
  { pattern: 'API', meaning: 'API only' },
  { pattern: 'API:*', meaning: 'API and everything below it' },
  { pattern: '*:Auth', meaning: 'every namespace ending in Auth' },
  { pattern: 'API:*,-API:Poll', meaning: 'everything under API except the poller' },
  { pattern: '-API:Poll', meaning: 'everything except the poller' },
];
