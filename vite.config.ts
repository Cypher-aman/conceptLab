import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import tailwind from '@tailwindcss/vite'

export default defineConfig({ plugins: [mdx({ remarkPlugins: [remarkGfm] }), react(), tailwind()] })
