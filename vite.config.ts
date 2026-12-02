import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import pkg from './package.json';

const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];

export default defineConfig({
  plugins: [react()],
  // contornos como JSON.parse: ficheiro mais pequeno e mais rápido de ler
  json: { stringify: true },
  build: {
    lib: { entry: 'src/index.tsx', formats: ['es'], fileName: () => 'index.js' },
    rollupOptions: {
      // as dependências são instaladas pelo npm no projecto de destino, não vão dentro do pacote
      external: (id) => external.some((name) => id === name || id.startsWith(`${name}/`)),
      output: { chunkFileNames: '[name]-[hash].js' },
    },
    minify: false,
    sourcemap: true,
  },
  test: { environment: 'jsdom', globals: true },
});
