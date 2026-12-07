import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/Proyecto-Mongo-Api-Laravel/' : '/',
  plugins: [react()],
}));
