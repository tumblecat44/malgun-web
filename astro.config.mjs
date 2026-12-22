import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://malgun.vibejason.com',
  devToolbar: { enabled: false },
  integrations: [sitemap()],
  // CSS를 HTML에 넣어 첫 화면이 CSS 요청을 기다리지 않게 한다.
  build: { inlineStylesheets: 'always' },
});
