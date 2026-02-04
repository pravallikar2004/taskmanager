import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'


export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
     
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true,
        changeOrigin: true,
      },
      
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/create': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/register': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/forgot': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})

