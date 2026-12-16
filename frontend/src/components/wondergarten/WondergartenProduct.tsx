import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Seo } from '@/components/seo/Seo';
import { useWondergartenProduct } from '@/hooks/useWondergartenCatalogue';
import { ProductDetailView } from './ProductDetailView';
import { resolveWgProductDetail } from './productDetailConfig';
import { ContactForm } from './ContactForm';
import { DEFAULT_WG_CONTACT_CONFIG as contact } from './contactConfig';
import { WondergartenShell } from './WondergartenLayout';
import './contact.css';

const quoteConfig = {
  ...contact,
  consultations: { ...contact.consultations, visible: false },
  form: {
    ...contact.form,
    heading: { eyebrow: 'Wondergarten', title: 'Request a product quote', subtitle: 'Include the quantity you need and your delivery location.' },
    submitLabel: 'Send quote request',
    successTitle: 'Quote request sent',
  },
};

export default function WondergartenProduct({ slug, wishlist }: { slug?: string; wishlist: (id: number) => ReactNode }) {
  const query = useWondergartenProduct(slug);
  const product = resolveWgProductDetail(query.data);
  const [choice, setChoice] = useState('');
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const color = product?.colorOptions.find(option => option.name === choice)?.name || product?.colorOptions[0]?.name;

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  return <>
    <Seo title={product?.name || 'Product'} path={product ? '/product/' + product.slug : '/shop'}
      description={product?.summary} image={product?.primaryImage?.src} noindex={!product} />
    <ProductDetailView product={product} loading={query.isLoading} error={query.isError}
      onRetry={() => void query.refetch()} onColorChange={setChoice}
      onEnquire={() => { setOpen(true); panel.current?.focus(); }}>
      {product && wishlist(product.id)}
    </ProductDetailView>
    {open && product && (
      <WondergartenShell className="wg-contact-page">
        <div ref={panel} tabIndex={-1} className="mx-auto max-w-3xl px-4 py-8">
          <p className="mb-4 font-semibold">{product.name}{color && ' · ' + color}</p>
          <ContactForm config={quoteConfig} productOptions={{ ...product.enquiryOptions, color }} />
        </div>
      </WondergartenShell>
    )}
  </>;
}
