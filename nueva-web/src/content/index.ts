import { useLoc } from '../lib/router';
import { es } from './es';
import { en } from './en';
export const contentFor = (l: 'es' | 'en') => (l === 'es' ? es : en);
export const useContent = () => contentFor(useLoc().lang);
