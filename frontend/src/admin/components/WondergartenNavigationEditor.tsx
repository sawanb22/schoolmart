import { isNavigationHref } from '@/lib/cms-site';

export interface WondergartenNavigationItem { label: string; href: string }

export function validWondergartenNavigation(value: unknown): boolean {
  return Array.isArray(value) && value.length <= 20 && value.every(item =>
    item && typeof item.label === 'string' && item.label.trim() && item.label.length <= 120 &&
    typeof item.href === 'string' && isNavigationHref(item.href));
}

export default function WondergartenNavigationEditor({ value, onChange, title = 'Wondergarten navigation' }: {
  value: WondergartenNavigationItem[];
  onChange: (items: WondergartenNavigationItem[]) => void;
  title?: string;
}) {
  const change = (index: number, patch: Partial<WondergartenNavigationItem>) =>
    onChange(value.map((item, i) => i === index ? { ...item, ...patch } : item));
  const move = (index: number, delta: number) => {
    const next = [...value];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return <section className="p-6 border rounded-xl space-y-3" aria-label={title}>
    <h4 className="font-bold">{title}</h4>
    <p className="text-sm">Use paths such as /design-planning. Changes apply after saving.</p>
    {value.map((item, index) => <div key={index} className="flex flex-wrap gap-2 items-end">
      <label>{title} label {index + 1}<input className="border rounded p-2 block" maxLength={120} value={item.label} onChange={event => change(index, { label: event.target.value })} /></label>
      <label>{title} path {index + 1}<input className="border rounded p-2 block" value={item.href} onChange={event => change(index, { href: event.target.value })} /></label>
      <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
      <button type="button" disabled={index === value.length - 1} onClick={() => move(index, 1)}>Move down</button>
      <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))}>Remove</button>
    </div>)}
    <button type="button" disabled={value.length >= 20} onClick={() => onChange([...value, { label: '', href: '' }])}>Add {title.toLowerCase()} link</button>
  </section>;
}
