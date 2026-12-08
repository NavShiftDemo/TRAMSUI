import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function resolveApiProxyTarget(env: Record<string, string>): string {
  const explicitOrigin = (env.VITE_API_ORIGIN || '').trim();
  if (explicitOrigin) {
    try {
      return new URL(explicitOrigin).origin;
    } catch {
      return explicitOrigin.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
    }
  }

  const baseUrl = (env.VITE_API_BASE_URL || '').trim();
  if (/^https?:\/\//i.test(baseUrl)) {
    try {
      return new URL(baseUrl).origin;
    } catch {
      return baseUrl.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
    }
  }

  return 'https://tramsapi.runasp.net';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = resolveApiProxyTarget(env);
  const devPort = Number(env.VITE_PORT) || 3000;
  const proxyConfig = {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
      secure: false,
      headers: /ngrok/i.test(apiTarget) ? { 'ngrok-skip-browser-warning': 'true' } : undefined,
    },
  };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: devPort,
      allowedHosts: true,
      proxy: proxyConfig,
    },
    preview: {
      port: devPort,
      allowedHosts: true,
      proxy: proxyConfig,
    },
  };
});
