import en from './en.json';
import ta from './ta.json';

export type Language = 'en' | 'ta';

export function t(path: string, lang: Language = 'en'): string {
  const dict = lang === 'ta' ? ta : en;
  const parts = path.split('.');
  let current: any = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      // Fallback to English
      let fallback: any = en;
      for (const p of parts) {
        if (fallback && typeof fallback === 'object' && p in fallback) {
          fallback = fallback[p];
        } else {
          return path;
        }
      }
      return typeof fallback === 'string' ? fallback : path;
    }
  }
  return typeof current === 'string' ? current : path;
}
