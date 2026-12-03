import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // escucha en todas las interfaces de red, no solo localhost
  },
  preview: {
    port: 5173,
    host: true,
  },
})
