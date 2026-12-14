import type { ComponentType } from 'react';
import type { WgFooterContract } from '@/components/wondergarten/contracts';

type Editor<T> = ComponentType<{ value?: Partial<T> | null; onChange: (next: T) => void }>;

// These two UI modules ship independently in #7 and #8. Keep the existing flat
// editors available while either module is absent from this build.
export { WondergartenHeaderEditor as HeaderEditor } from './WondergartenHeaderEditor';
const footers = import.meta.glob<Editor<WgFooterContract>>('./WondergartenFooterEditor.tsx', {
  eager: true, import: 'WondergartenFooterEditor',
});

export const FooterEditor = footers['./WondergartenFooterEditor.tsx'];
