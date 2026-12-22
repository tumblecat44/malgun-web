import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://malgun.vibejason.com',
  devToolbar: { enabled: false },
  integrations: [sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },  // 메뉴를 눌렀을 때 기다리지 않게
  // CSS를 HTML에 넣어 첫 화면이 CSS 요청을 기다리지 않게 한다.
  build: { inlineStylesheets: 'always', assets: 'assets' },
});
