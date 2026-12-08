import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function normalizeOrigin(urlOrOrigin: string): string {
  const trimmed = urlOrOrigin.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).origin;
    } catch {
      // Fallback below if malformed
    }
  }
  return trimmed.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
}

function resolveApiProxyTarget(env: Record<string, string>): string {
  const explicitOrigin = (env.VITE_API_ORIGIN || '').trim();
  if (explicitOrigin) {
    return normalizeOrigin(explicitOrigin);
  }

  const baseUrl = (env.VITE_API_BASE_URL || '').trim();
  if (/^https?:\/\//i.test(baseUrl)) {
    return normalizeOrigin(baseUrl);
  }

  return 'https://cognitive-trade-recopy.ngrok-free.dev';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = resolveApiProxyTarget(env);
  const devPort = Number(env.VITE_PORT) || 3000;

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
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
          headers: /ngrok/i.test(apiTarget) ? { 'ngrok-skip-browser-warning': 'true' } : undefined,
        },
      },
    },
  };
});
