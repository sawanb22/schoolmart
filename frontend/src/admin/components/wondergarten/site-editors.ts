import type { ComponentType } from 'react';
import type { WgFooterContract, WgHeaderContract } from '@/components/wondergarten/contracts';

type Editor<T> = ComponentType<{ value?: Partial<T> | null; onChange: (next: T) => void }>;

// These two UI modules ship independently in #7 and #8. Keep the existing flat
// editors available while either module is absent from this build.
const headers = import.meta.glob<Editor<WgHeaderContract>>('./WondergartenHeaderEditor.tsx', {
  eager: true, import: 'WondergartenHeaderEditor',
});
const footers = import.meta.glob<Editor<WgFooterContract>>('./WondergartenFooterEditor.tsx', {
  eager: true, import: 'WondergartenFooterEditor',
});

export const HeaderEditor = headers['./WondergartenHeaderEditor.tsx'];
export const FooterEditor = footers['./WondergartenFooterEditor.tsx'];
