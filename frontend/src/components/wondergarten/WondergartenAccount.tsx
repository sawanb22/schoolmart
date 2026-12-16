import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Heart, UserRound, X } from 'lucide-react';
import { useRequireLogin } from '@/components/common/LoginGate';
import { useWishlist } from '@/contexts/WishlistContext';
import { clearUserSession, getUserSession, isUserLoggedIn } from '@/lib/auth-session';
import './account.css';

const Login = lazy(() => import('@/pages/login'));
const Registration = lazy(() => import('@/pages/registration'));
type Panel = 'login' | 'signup' | 'profile' | 'wishlist';
type Account = {
  signedIn: boolean;
  open: (panel: Panel, productId?: number) => void;
  retrySave: (id: number) => void;
  notify: (text: string) => void;
};
const Context = createContext<Account | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useWgAccount = () => useContext(Context);

export function WondergartenAccount({ children }: { children: ReactNode }) {
  const { loggedIn } = useRequireLogin();
  const { items, addProduct, removeProduct, removeDesign, refresh, loading, refreshFailed, isInWishlist } = useWishlist();
  const user = loggedIn ? getUserSession() : null;
  const [panel, setPanel] = useState<Panel>();
  const [message, notify] = useState('');
  const saveAfterLogin = useRef<{ id: number; owner: number } | null>(null);
  const pending = useRef<number | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const open: Account['open'] = (next, productId) => {
    pending.current = productId;
    notify('');
    setPanel(next);
    dialog.current?.showModal();
  };
  const close = () => {
    pending.current = undefined;
    dialog.current?.close();
    setPanel(undefined);
  };
  const retrySave = (id: number) => {
    if (!user) return;
    saveAfterLogin.current = { id, owner: user.id };
    notify('');
    void refresh();
  };
  const authenticated = () => {
    const session = getUserSession();
    if (session && pending.current) saveAfterLogin.current = { id: pending.current, owner: session.id };
    close();
  };

  // Wait for the shared login refresh to avoid overwriting a saved quantity.
  useEffect(() => {
    const request = saveAfterLogin.current;
    if (!request || loading) return;
    saveAfterLogin.current = null;
    if (request.owner !== getUserSession()?.id || !isUserLoggedIn()) return;
    const save = async () => {
      if (refreshFailed) return 'Could not load your wishlist. Please try again.';
      if (isInWishlist(request.id)) return 'Already in your wishlist';
      const result = await addProduct(request.id);
      return result.success ? 'Saved to your wishlist' : 'Could not save. Please try again.';
    };
    void save().then(text => {
      if (getUserSession()?.id === request.owner) notify(text);
    });
  }, [panel, loggedIn, loading, refreshFailed, isInWishlist, addProduct]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => notify(''), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const auth = panel === 'login' || panel === 'signup';
  return (
    <Context.Provider value={{ signedIn: Boolean(user), open, notify, retrySave }}>
      {children}
      <dialog className="wg-account-dialog" ref={dialog} aria-label="Wondergarten account"
        onCancel={event => { event.preventDefault(); close(); }}>
        {panel && <>
          <div className="wg-account-top">
            <strong>Wondergarten</strong>
            <button type="button" aria-label="Close account dialog" onClick={close}><X size={20} /></button>
          </div>
          {auth ? <>
            <div className="wg-account-switch" role="group" aria-label="Account access">
              <button type="button" aria-pressed={panel === 'login'} onClick={() => setPanel('login')}>Login</button>
              <button type="button" aria-pressed={panel === 'signup'} onClick={() => setPanel('signup')}>Sign up</button>
            </div>
            <Suspense fallback={<p role="status">Loading account…</p>}>
              {panel === 'signup'
                ? <Registration inline={{ onAuthenticated: authenticated, onBack: () => setPanel('login') }} />
                : <Login onAuthenticated={authenticated} onSignUp={() => setPanel('signup')} />}
            </Suspense>
          </> : user ? <div className="wg-account-content">
            {panel === 'profile' ? <>
              <h2>My profile</h2>
              <strong>{user.name}</strong><p>{user.email}</p>
              {user.institution && <p>{user.institution}</p>}
              {user.phone && <p>{user.phone}</p>}
              <button type="button" className="wg-btn wg-btn--yellow" onClick={() => setPanel('wishlist')}>My wishlist</button>
              <button type="button" onClick={() => { clearUserSession(); close(); }}>Log out</button>
            </> : <>
              <h2>My wishlist</h2>
              {loading ? <p role="status">Loading wishlist…</p> : refreshFailed ? <button type="button" onClick={() => void refresh()}>Retry loading wishlist</button> : !items.length ? <p>Choose a heart to save a product here.</p> :
                <ul>{items.map(item => {
                  const name = item.product?.name || item.designTitle || 'Saved item';
                  const id = item.productId ?? item.product?.id;
                  return <li key={item.id}>
                    <span>{name}{(item.quantity ?? 1) > 1 && ' × ' + item.quantity}</span>
                    <button type="button" aria-label={'Remove ' + name} onClick={async () => {
                      const result = id ? await removeProduct(id) : item.designKey && await removeDesign(item.designKey);
                      if (!result || !result.success) notify('Could not remove. Please try again.');
                    }}><X size={18} /></button>
                  </li>;
                })}</ul>}
            </>}
          </div> : <button type="button" onClick={() => setPanel('login')}>Sign in again</button>}
          {message && <p role="status">{message}</p>}
        </>}
      </dialog>
      {!panel && message && <div role="status" className="wg-save-notice">{message}</div>}
    </Context.Provider>
  );
}

export function AccountActions({ onOpen }: { onOpen: () => void }) {
  const account = useWgAccount();
  const { count } = useWishlist();
  if (!account) return null;
  if (!account.signedIn) return (
    <button type="button" className="wg-account-action" aria-label="Login" aria-haspopup="dialog"
      onClick={() => { onOpen(); account.open('login'); }}>
      <UserRound size={19} aria-hidden="true" /><span>Login</span>
    </button>
  );
  return <>
    <button type="button" className="wg-account-action" aria-label={'Wishlist, ' + count + ' saved'}
      onClick={() => { onOpen(); account.open('wishlist'); }}>
      <Heart size={19} aria-hidden="true" /><span className="wg-save-count">{count}</span>
    </button>
    <DropdownMenu modal={false} onOpenChange={visible => { if (visible) onOpen(); }}>
      <DropdownMenuTrigger className="wg-account-action" aria-label="Account">
        <UserRound size={19} aria-hidden="true" /><span>Account</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44 rounded-2xl bg-white p-2 text-[#1a2b49]">
        <DropdownMenuItem onSelect={() => account.open('profile')}>My profile</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => account.open('wishlist')}>My wishlist</DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/contact">New enquiry</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => clearUserSession()}>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </>;
}

export function ProductHeart({ id, name }: { id?: number | string; name: string }) {
  const account = useWgAccount();
  const { isInWishlist, toggleProduct, loading, refreshFailed } = useWishlist();
  const [busy, setBusy] = useState(false);
  const productId = Number(id);
  if (!account || !Number.isSafeInteger(productId) || productId < 1) return null;
  const saved = account.signedIn && isInWishlist(productId);
  return <button type="button" className="wg-product-heart" aria-pressed={saved}
    aria-label={'Save ' + name + ' to wishlist'} disabled={busy || loading}
    onClick={async () => {
      if (!isUserLoggedIn()) return account.open('login', productId);
      if (refreshFailed) return account.retrySave(productId);
      setBusy(true);
      try {
        const result = await toggleProduct(productId);
        if (result.unauthenticated) account.open('login', productId);
        else account.notify(result.success ? (result.added ? 'Saved to your wishlist' : 'Removed from wishlist') : 'Could not update wishlist. Please try again.');
      } finally { setBusy(false); }
    }}>
    <Heart size={19} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
  </button>;
}
