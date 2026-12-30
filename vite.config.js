import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/analyst/')) return 'coach-ia';
          if (
            id.includes('leaflet') ||
            id.includes('/src/config/colombiaGeo') ||
            id.includes('/src/config/storeLocations')
          ) {
            return 'colombia-map';
          }
          if (!id.includes('node_modules')) return;
          if (id.includes('xlsx')) return 'vendor-xlsx';
          if (id.includes('firebase')) return 'vendor-firebase';
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-recharts';
          if (id.includes('lucide-react')) return 'vendor-icons';
          return 'vendor-core';
        },
      },
    },
  },
});
