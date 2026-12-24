import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

function ghPagesFallbackPlugin(): Plugin {
  return {
    name: 'gh-pages-spa-fallback',
    closeBundle() {
      const distDir = fileURLToPath(new URL('./dist', import.meta.url))
      const indexHtml = resolve(distDir, 'index.html')
      const fallbackHtml = resolve(distDir, '404.html')
      if (existsSync(indexHtml)) {
        copyFileSync(indexHtml, fallbackHtml)
      }
      const privacyHtml = resolve(distDir, 'privacy.html')
      if (existsSync(privacyHtml)) {
        const privacyDir = resolve(distDir, 'privacy')
        mkdirSync(privacyDir, { recursive: true })
        copyFileSync(privacyHtml, resolve(privacyDir, 'index.html'))
      }
    },
  }
}

function stripUnusedOrtWasmPlugin(): Plugin {
  return {
    name: 'strip-unused-ort-wasm',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('@huggingface/transformers') && !id.includes('onnxruntime-web')) {
        return null
      }
      if (!code.includes('ort-wasm-simd-threaded')) {
        return null
      }
      const replaced = code.replace(
        /new URL\(\s*["']ort-wasm[^"']*\.wasm["']\s*,\s*import\.meta\.url\s*\)\.href/g,
        '""',
      )
      return replaced === code ? null : { code: replaced, map: null }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: process.env.CF_PAGES === '1' ? '/' : (process.env.NODE_ENV === 'production' ? '/magicforge/' : '/'),
  worker: {
    format: 'es',
    plugins: () => [stripUnusedOrtWasmPlugin()],
  },
  plugins: [
    stripUnusedOrtWasmPlugin(),
    vue(),
    vueDevTools(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
    ghPagesFallbackPlugin(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          // 统一将 Vue 运行时核心与导出辅助文件收拢到 vue chunk，避免 @vue/* 落入 element-plus 产生循环依赖
          if (
            normalized.includes('plugin-vue:export-helper') ||
            normalized.includes('/node_modules/vue/') ||
            normalized.includes('/node_modules/@vue/') ||
            normalized.includes('/node_modules/.pnpm/vue@') ||
            normalized.includes('/node_modules/.pnpm/@vue+')
          ) {
            return 'vue';
          }
          if (
            normalized.includes('/node_modules/vue-router/') ||
            normalized.includes('/node_modules/.pnpm/vue-router@')
          ) {
            return 'vue-router';
          }
          if (
            normalized.includes('/node_modules/pinia/') ||
            normalized.includes('/node_modules/.pnpm/pinia@')
          ) {
            return 'pinia';
          }
          if (
            normalized.includes('/node_modules/element-plus/') ||
            normalized.includes('/node_modules/@element-plus/') ||
            normalized.includes('/node_modules/.pnpm/element-plus@') ||
            normalized.includes('/node_modules/.pnpm/@element-plus+')
          ) {
            return 'element-plus';
          }
          if (
            normalized.includes('/node_modules/katex/') ||
            normalized.includes('/node_modules/.pnpm/katex@')
          ) {
            return 'katex';
          }
          if (
            normalized.includes('/node_modules/highlight.js/') ||
            normalized.includes('/node_modules/.pnpm/highlight.js@')
          ) {
            return 'hljs';
          }
          if (
            normalized.includes('/node_modules/markdown-it/') ||
            normalized.includes('/node_modules/.pnpm/markdown-it@')
          ) {
            return 'markdown-it';
          }
        },
        // 简化文件命名
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (info) => {
          const fileName = info.name || '';
          if (fileName.endsWith('.css')) {
            return 'css/[name]-[hash][extname]';
          }
          if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(fileName)) {
            return 'img/[name]-[hash][extname]';
          }
          if (/\.(woff2?|eot|ttf|otf)$/i.test(fileName)) {
            return 'fonts/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
        preserveModules: false,  // 禁用 preserveModules
        sanitizeFileName: true,  // 启用文件名清理
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
