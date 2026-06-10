import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: {
      sizes: [512],
      padding: 0.35,
      resizeOptions: { background: '#030B14' },
    },
    apple: {
      sizes: [180],
      padding: 0.15,
      resizeOptions: { background: '#030B14' },
    },
  },
  images: ['public/favicon.svg'],
});
