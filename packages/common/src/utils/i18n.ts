import type { i18n } from 'i18next';

export function getDisplayLanguage(instance: i18n) {
  const language = instance.resolvedLanguage ?? instance.language;
  return language?.startsWith('zh') ? 'zh' : 'en';
}
