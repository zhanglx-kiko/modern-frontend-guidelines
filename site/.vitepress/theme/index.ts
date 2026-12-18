import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import { inBrowser } from 'vitepress';
import { toRaw, watch } from 'vue';
import { createMiniSearchConfig } from '../search-tokenizer.mjs';
import './custom.css';

const theme: Theme = {
  extends: DefaultTheme,
  enhanceApp({ siteData }) {
    watch(
      siteData,
      (val) => {
        const raw = toRaw(val);
        const search = raw?.themeConfig?.search;
        if (search?.provider === 'local') {
          search.options = search.options || {};
          search.options.detailedView = true;
          search.options.miniSearch = createMiniSearchConfig();
        }
      },
      { immediate: true }
    );

    if (inBrowser) {
      try {
        const migratedKey = 'lingxiao-fe:search-detailed-v1';
        if (!window.localStorage.getItem(migratedKey)) {
          window.localStorage.setItem('vitepress:local-search-detailed-list', 'true');
          window.localStorage.setItem(migratedKey, '1');
        }
      } catch {
        // ignore restricted storage
      }
    }
  }
};

export default theme;
