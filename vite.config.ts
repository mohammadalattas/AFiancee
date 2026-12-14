import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const ROOT_DIR = import.meta.dirname;

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Optional local-only fallback from gitignored firebase-applet-config.json
  // when VITE_FIREBASE_* secrets are not yet configured in the environment.
  let localFb: Record<string, string> = {};
  const localFbPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
  if (fs.existsSync(localFbPath)) {
    try {
      localFb = JSON.parse(fs.readFileSync(localFbPath, 'utf-8'));
    } catch {
      localFb = {};
    }
  }

  const pick = (key: string, fallback = '') => {
    const raw = (process.env[key] ?? env[key] ?? fallback).trim();
    if (
      (raw.startsWith('"') && raw.endsWith('"')) ||
      (raw.startsWith("'") && raw.endsWith("'"))
    ) {
      return raw.slice(1, -1).trim();
    }
    return raw;
  };

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    define: {
      'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(
        pick('VITE_FIREBASE_API_KEY', localFb.apiKey || '')
      ),
      'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(
        pick('VITE_FIREBASE_AUTH_DOMAIN', localFb.authDomain || '')
      ),
      'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(
        pick('VITE_FIREBASE_PROJECT_ID', localFb.projectId || '')
      ),
      'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(
        pick('VITE_FIREBASE_STORAGE_BUCKET', localFb.storageBucket || '')
      ),
      'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(
        pick('VITE_FIREBASE_MESSAGING_SENDER_ID', localFb.messagingSenderId || '')
      ),
      'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify(
        pick('VITE_FIREBASE_APP_ID', localFb.appId || '')
      ),
      'import.meta.env.VITE_FIREBASE_DATABASE_ID': JSON.stringify(
        pick('VITE_FIREBASE_DATABASE_ID', localFb.firestoreDatabaseId || '')
      ),
      'import.meta.env.VITE_PRIMARY_ADMIN_EMAIL': JSON.stringify(
        pick('VITE_PRIMARY_ADMIN_EMAIL', '')
      ),
      'import.meta.env.VITE_PAYPAL_CLIENT_ID': JSON.stringify(
        pick('VITE_PAYPAL_CLIENT_ID', '')
      ),
      'import.meta.env.VITE_PAYPAL_HOSTED_BUTTON_ID': JSON.stringify(
        pick('VITE_PAYPAL_HOSTED_BUTTON_ID', '')
      ),
      'import.meta.env.VITE_PAYPAL_AMOUNT_USD': JSON.stringify(
        pick('VITE_PAYPAL_AMOUNT_USD', '20')
      ),
      'import.meta.env.VITE_PAYPAL_CURRENCY': JSON.stringify(
        pick('VITE_PAYPAL_CURRENCY', 'USD')
      ),
      'import.meta.env.VITE_PAYPAL_CHECKOUT_URL': JSON.stringify(
        pick('VITE_PAYPAL_CHECKOUT_URL', '')
      ),
    },
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
