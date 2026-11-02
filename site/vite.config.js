import { defineConfig } from 'vite';

// Relative base so the build works at a custom domain root or a /repo/subpath.
export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      input: {
        main: 'index.html',
        resume: 'resume.html',
      },
      output: {
        // three.js in its own chunk: it changes far less often than the
        // office, so repeat visitors keep it cached across deploys.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] },
      },
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['test/**/*.test.js'],
  },
});
