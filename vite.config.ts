import { defineConfig } from 'vite'
import path from 'path'
import { fileURLToPath } from 'url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Plugin to handle figma:asset imports
const figmaAssetPlugin = () => {
  return {
    name: 'figma-asset-plugin',
    resolveId(id: string) {
      if (id.startsWith('figma:asset/')) {
        return id;
      }
    },
    load(id: string) {
      if (id.startsWith('figma:asset/')) {
        // Extract the asset ID from the import path
        const assetId = id.replace('figma:asset/', '').replace(/\.(png|jpg|jpeg|svg|gif)$/, '');
        // Return a placeholder data URL or empty string
        // In production, these should be replaced by actual asset URLs from Figma Make's CDN
        console.warn(`[Vite] figma:asset import detected: ${id} - using placeholder`);
        return `export default "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23ddd'/%3E%3C/svg%3E"`;
      }
    }
  }
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    figmaAssetPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
    cssCodeSplit: false, // Bundle all CSS into one file
    rollupOptions: {
      output: {
        manualChunks: undefined,
        // Ensure consistent file naming
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'assets/[name].[hash].css';
          }
          return 'assets/[name].[hash][extname]';
        },
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
      },
    },
  },
  server: {
    port: 3000,
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
})