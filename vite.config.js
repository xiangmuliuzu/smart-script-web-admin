import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { remoteMediaFallback } from './vite.media-fallback'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_TARGET || 'http://127.0.0.1:8080'
  // 认证/系统 API 统一前缀，避免把 SPA 路由 /login 代理到后端
  const apiPrefix = env.VITE_APP_BASE_API || '/dev-api'

  return {
    base: '/',
    plugins: [
      vue(),
      // 本机 uploadPath 缺的媒体从远端存储回源（仅 dev server 生效）
      remoteMediaFallback({
        apiPrefix,
        apiTarget: target,
        remoteBase: env.VITE_REMOTE_MEDIA_BASE,
        localDir: env.VITE_LOCAL_PROFILE_DIR
      })
    ],
    optimizeDeps: {
      include: ['vue', 'vue-router', 'pinia', 'axios', 'element-plus', '@element-plus/icons-vue']
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('echarts') || id.includes('zrender')) return 'vendor-echarts'
            if (id.includes('element-plus')) return 'vendor-element'
            if (id.includes('dompurify')) return 'vendor-dompurify'
            if (id.includes('vue-router') || id.includes('pinia') || id.includes('/vue/') || id.includes('@vue/')) return 'vendor-vue'
          }
        }
      }
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      }
    },
    server: {
      port: 3000,
      warmup: {
        clientFiles: ['./src/main.js', './src/App.vue', './src/layout/MainLayout.vue']
      },
      proxy: {
        // 若依原生接口（captcha/login/getInfo/getRouters/logout/system/monitor/common）
        [apiPrefix]: {
          target,
          changeOrigin: true,
          rewrite: (p) => p.replace(new RegExp(`^${apiPrefix}`), '')
        },
        // 产品业务 API（后续接真实后端）
        '/api': {
          target,
          changeOrigin: true
        },
        // 静态资源（上传的图片、文档等）
        '/profile': {
          target,
          changeOrigin: true
        },
        // 站内实时通知长连接。ws: true 才会转发 HTTP Upgrade；
        // 生产环境的 Nginx 同样需要为 /ws 打开 proxy_http_version 1.1 + Upgrade 头。
        '/ws': {
          target,
          changeOrigin: true,
          ws: true
        },
        // PC端管理API（提现审核、合同管理、结算管理、财务异常等），统一前缀 /pc/copyright。
        // 只代理 /pc/copyright 而非 /pc：否则会拦截 SPA 用户端路由（/pc/user/**），
        // 导致直接访问或刷新用户端页面时被转发到后端并返回 JSON 401。
        '/pc/copyright': {
          target,
          changeOrigin: true
        }
      }
    }
  }
})
