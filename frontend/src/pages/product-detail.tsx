import { lazy, useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Share2, Award, Truck, ShieldCheck, Heart, ArrowLeft, Send, Package } from 'lucide-react';
import api from '@/api/client';
import LoginPromptModal from '@/components/login-prompt-modal';
import { resolveMediaUrl } from '@/lib/media-url';
import { useWishlist } from '@/contexts/WishlistContext';

interface Product {
  id: number;
  name: string;
  slug: string;
  sku?: string;
  price: number;
  description?: string;
  imageUrl?: string;
  images?: string; // Stringified JSON array
  specifications?: string; // Stringified JSON object
  rating: number;
  reviewCount: number;
  stock: number;
  category?: { name: string; slug: string };
}

const WondergartenProduct = lazy(() => import('@/components/wondergarten/WondergartenProduct'));

function ProductWishlistButton({ id }: { id: number }) {
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const { isInWishlist, addProduct, removeProduct } = useWishlist();
  const inWishlist = isInWishlist(id);

  const handleToggleWishlist = async () => {
    if (inWishlist) {
      const res = await removeProduct(id);
      if (res.success) {
        setFeedbackMsg('Removed from wishlist');
      } else {
        setFeedbackMsg(res.error || 'Failed to remove from wishlist');
      }
    } else {
      const res = await addProduct(id);
      if (res.unauthenticated) {
        setShowLoginPrompt(true);
      } else if (res.success) {
        setFeedbackMsg('Product saved to wishlist!');
      } else {
        setFeedbackMsg(res.error || 'Failed to add to wishlist');
      }
    }
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  return <>
    <LoginPromptModal open={showLoginPrompt} onClose={() => setShowLoginPrompt(false)} />
    {feedbackMsg && <span role="status" className="self-center text-sm">{feedbackMsg}</span>}
    <button
      onClick={handleToggleWishlist}
      className={`flex-1 h-11 border rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
        inWishlist
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
      }`}
    >
       {inWishlist ? <Check className="w-4 h-4 text-emerald-600" /> : <Heart className="w-4 h-4 text-rose-500" />}
       {inWishlist ? 'Saved in Wishlist' : 'Add to Wishlist'}
    </button>
  </>;
}

function ProductDetail() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  if (params.get('source') === 'wondergarten') {
    return <WondergartenProduct key={slug} slug={slug} wishlist={id => <ProductWishlistButton id={id} />} />;
  }
  return <SchoolmartProduct key={slug} />;
}

const SchoolmartProduct = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const refIntent = searchParams.get('ref_intent') || '';
  const refInst = searchParams.get('ref_inst') || '';
  const refQty = searchParams.get('ref_qty') || '';
  const refTrace = searchParams.get('ref_trace') || '';
  const refSol = searchParams.get('ref_sol') || '';

  const initialQty = Math.max(1, parseInt(refQty || '1', 10) || 1);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [mainImage, setMainImage] = useState<string>('');
  const [quantity, setQuantity] = useState(initialQty);
  const [gallery, setGallery] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);


  useEffect(() => {
    // Use the get single product endpoint
    api.get(`/products/${slug}`)
      .then(({ data }) => {
        setProduct(data);
        setMainImage(resolveMediaUrl(data.imageUrl) || '');
        
        if (data.images) {
           try {
              const list = JSON.parse(data.images);
              if (Array.isArray(list)) setGallery(list.map((image) => resolveMediaUrl(image)));
           } catch { setGallery([]); }
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-cm-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-800">Product Not Found</h2>
        <p className="text-gray-500 mt-2">The product you are looking for does not exist or has been removed.</p>
        <Link to="/shop" className="inline-block mt-4 px-6 py-2 bg-cm-blue text-white rounded-xl">Back to Shop</Link>
      </div>
    );
  }

  // Parse specifications
  let specsObj: Record<string, string> = {};
  if (product.specifications) {
     try {
        specsObj = JSON.parse(product.specifications);
     } catch {
        specsObj = {};
        product.specifications.split('\n').forEach((line) => {
           const parts = line.split(':');
           if (parts.length >= 2) {
              const k = parts[0].trim();
              const v = parts.slice(1).join(':').trim();
              if (k) specsObj[k] = v;
           }
        });
     }
  }

  // Filter out internal metadata (searchObjective, etc.) so only genuine specifications display
  const visibleSpecs = Object.entries(specsObj).filter(
    ([key]) => !key.toLowerCase().startsWith('search') && key.toLowerCase() !== 'objective'
  );

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: product?.name || 'SchoolMart Product',
      text: product?.description ? product.description.slice(0, 100) : 'Check out this product on SchoolMart',
      url: shareUrl,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <main className="bg-slate-50 pb-8">
      {/* Breadcrumb & Back Action */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 text-sm text-slate-500 font-medium">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/shop');
              }
            }}
            className="flex items-center gap-1 text-cm-blue font-black text-xs mr-1 bg-cm-blue/5 px-2.5 py-1.5 rounded-lg hover:bg-cm-blue/10 transition-all cursor-pointer"
          >
             <ArrowLeft className="w-3.5 h-3.5" />
             <span>Back to List</span>
          </button>
          <div className="h-4 w-px bg-slate-200 mr-1" />
          
          <Link to="/" className="hover:text-cm-blue transition-colors">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-cm-blue transition-colors">Shop</Link>
          <span>/</span>
          {product.category && (
            <>
              <Link to={`/shop?category=${encodeURIComponent(product.category.slug)}`} className="hover:text-cm-blue transition-colors">
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-slate-800 font-bold truncate">{product.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-5 sm:py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 bg-white rounded-2xl sm:rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100">
          {/* Gallery Column */}
          <div className="space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 flex items-center justify-center">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.name}
                  onError={() => setMainImage('')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300">
                  <Package className="w-12 h-12 stroke-[1.5] mb-2" />
                  <span className="text-xs font-semibold text-slate-400">No image preview available</span>
                </div>
              )}
            </div>
            {gallery.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[resolveMediaUrl(product.imageUrl), ...gallery].filter(Boolean).map((img, i) => (
                  <button 
                     key={i} 
                     onClick={() => setMainImage(img || '')}
                     className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${mainImage === img ? 'border-cm-blue' : 'border-slate-100'}`}
                  >
                     <img
                       src={img || ''}
                       alt={`View ${i}`}
                       onError={(e) => {

                         e.currentTarget.style.display = 'none';

       
       

                       }}
                       className="w-full h-full object-cover"
                     />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="flex flex-col">
            <div className="pb-6 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-2">
                {product.category ? (
                  <Link
                    to={`/shop?category=${encodeURIComponent(product.category.slug)}`}
                    className="text-xs font-bold text-slate-500 hover:text-cm-blue uppercase tracking-widest bg-slate-100 hover:bg-blue-50 px-2 py-0.5 rounded transition-colors"
                  >
                    {product.category.name}
                  </Link>
                ) : (
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded">
                    General
                  </span>
                )}
                {product.sku && (
                  <span className="text-xs font-mono text-slate-400">SKU: {product.sku}</span>
                )}
                {product.stock <= 0 ? (
                  <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                    Out of Stock
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    In Stock
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="py-6 border-b border-slate-100 space-y-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-cm-blue">{formatPrice(product.price)}</span>
                <span className="text-xs text-slate-400 font-medium">Institutional pricing (excl. bulk discount)</span>
              </div>
            </div>

            {/* AI Solutions Finder Scope Notice */}
            {(refIntent || refInst || refQty) && (
              <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900 font-medium my-4">
                <div>
                  <span className="font-bold text-blue-700 uppercase tracking-wider text-[10px] block mb-0.5">Matched Institutional Scope</span>
                  <span className="font-semibold text-slate-900">{refIntent || product.name}</span>
                  {refInst && <span className="text-blue-600 font-medium ml-1.5">({refInst})</span>}
                </div>
                {refQty && (
                  <span className="font-black bg-blue-600 text-white px-3 py-1 rounded-full text-xs self-start sm:self-auto shrink-0">
                    Scale: {refQty} Units
                  </span>
                )}
              </div>
            )}

            <div className="py-6 space-y-4">


              <div className="flex items-center gap-4">
                <div className="flex items-center border border-slate-200 rounded-xl bg-white overflow-hidden h-12">
                  <button 
                     onClick={() => setQuantity(Math.max(1, quantity - 1))}
                     className="px-4 text-slate-600 hover:bg-slate-50 font-bold"
                  >-</button>
                  <span className="px-4 font-bold text-slate-800 w-12 text-center">{quantity}</span>
                  <button 
                     onClick={() => setQuantity(quantity + 1)}
                     className="px-4 text-slate-600 hover:bg-slate-50 font-bold"
                  >+</button>
                </div>

                <Link
                  to={`/request-quote?product=${encodeURIComponent(product.slug)}&qty=${quantity}${refIntent ? `&ref_intent=${encodeURIComponent(refIntent)}` : ''}${refInst ? `&ref_inst=${encodeURIComponent(refInst)}` : ''}${refTrace ? `&ref_trace=${encodeURIComponent(refTrace)}` : ''}${refSol ? `&ref_sol=${encodeURIComponent(refSol)}` : ''}`}
                  className="h-12 flex-1 bg-cm-blue hover:bg-cm-blue-dark text-white rounded-xl shadow-lg shadow-cm-blue/20 font-bold flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 text-sm"
                >
                  <Send className="w-4 h-4" />
                  Request Formal Quote
                </Link>
              </div>

              <div className="flex gap-2">
                 <ProductWishlistButton id={product.id} />
                 <button
                   type="button"
                   onClick={handleShare}
                   title={copied ? 'Link copied!' : 'Share product'}
                   aria-label="Share product"
                   className="relative w-11 h-11 flex items-center justify-center border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
                 >
                   <Share2 className="w-4 h-4" />
                   {copied && (
                     <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded shadow whitespace-nowrap z-10">
                       Copied!
                     </span>
                   )}
                 </button>
              </div>
            </div>

            {/* Micro value props grid */}
            <div className="mt-auto grid grid-cols-3 gap-4 border-t border-slate-100 pt-6">
               <div className="flex flex-col items-center text-center">
                  <Award className="w-6 h-6 text-cm-blue mb-1" />
                  <span className="text-[11px] font-bold text-slate-800">Premium Quality</span>
               </div>
               <div className="flex flex-col items-center text-center">
                  <Truck className="w-6 h-6 text-cm-blue mb-1" />
                  <span className="text-[11px] font-bold text-slate-800">Safe Delivery</span>
               </div>
               <div className="flex flex-col items-center text-center">
                  <ShieldCheck className="w-6 h-6 text-cm-blue mb-1" />
                  <span className="text-[11px] font-bold text-slate-800">Support Secure</span>
               </div>
            </div>
          </div>
        </div>

        {/* Continuous Information Flow - No Tabs */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Column */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
               <h2 className="text-lg font-black text-slate-900 mb-4 tracking-tight">Product Description</h2>
               <div className="prose prose-slate max-w-none text-slate-600 font-opensans leading-relaxed whitespace-pre-line">
                 {product.description || 'No description listed for this item yet.'}
               </div>
            </div>

            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
               <h2 className="text-lg font-black text-slate-900 mb-4 tracking-tight">Technical Specifications</h2>
               <div className="overflow-hidden border border-slate-100 rounded-xl divide-y divide-slate-100">
                  {visibleSpecs.length > 0 ? (
                     visibleSpecs.map(([key, value]) => (
                        <div key={key} className="grid grid-cols-3 p-4 bg-white hover:bg-slate-50 transition-colors">
                          <div className="font-bold text-slate-800 text-sm">{key}</div>
                          <div className="col-span-2 text-slate-600 text-sm font-opensans">
                            {typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)}
                          </div>
                        </div>
                     ))
                  ) : (
                     <p className="p-4 text-slate-500 text-sm">No secondary specifications provided for this product.</p>
                  )}
               </div>
            </div>
          </div>

          {/* Side Trust/Features Column */}
          <div className="space-y-6">
             <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                <h3 className="text-sm font-black text-slate-900 mb-4 tracking-tight uppercase">Product Highlights</h3>
                <ul className="space-y-3">
                   {[
                      'Institutional Quality Verification',
                      'Safeguard Protective Loading',
                      'Manufacturer Defect Warranty',
                      'Standard Sizing Compatibility',
                      'Smooth Edge Cornering Finish'
                   ].map((item, i) => (
                      <li key={i} className="flex items-start gap-3 text-slate-600 text-xs font-medium">
                         <div className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0">
                            <Check className="w-3 h-3 text-emerald-600" />
                         </div>
                         <span>{item}</span>
                      </li>
                   ))}
                </ul>
             </div>

             <div className="bg-gradient-to-br from-cm-blue to-cm-blue-dark rounded-3xl p-6 shadow-sm text-white">
                <Award className="w-8 h-8 text-amber-400 mb-2" />
                <h4 className="font-black text-base tracking-tight mb-1">Guarantee of Trust</h4>
                <p className="text-white/80 text-[11px] font-opensans leading-relaxed">
                   Formulated in alignment with modular institutional templates, targeting maximum structural durability for high traffic campus environments.
                </p>
             </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ProductDetail;
