import { useId, useState } from 'react';
import { ActionButton } from './WondergartenActions';

export function TechnologySolutionPicker({
  solutions,
  onDemo,
}: {
  solutions: readonly { id: string; title: string; description: string; ageGuidance?: string }[];
  onDemo?: (id: string) => void;
}) {
  const group = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const active = solutions.some((s) => s.id === selected) ? selected : (solutions[0]?.id ?? null);

  return (
    <fieldset className="m-0 w-full border-0 p-0">
      <legend className="mb-3 text-lg font-semibold text-[var(--wg-ink)]">Technology solutions</legend>
      {solutions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--wg-ink)]/30 p-4 text-sm text-[var(--wg-ink)]/70">
          No technology solutions are available yet.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {solutions.map((s) => (
            <label key={s.id} className="relative block cursor-pointer">
              <input type="radio" name={group} value={s.id} checked={active === s.id} onChange={() => setSelected(s.id)} className="peer absolute top-5 left-4 accent-[var(--wg-ink)]" />
              <span className="block h-full rounded-xl border-2 border-[var(--wg-ink)]/20 bg-white p-4 pl-10 text-[var(--wg-ink)] [--badge:#8a6100] peer-checked:border-[var(--wg-ink)] peer-checked:bg-[var(--wg-ink)] peer-checked:text-white peer-checked:[--badge:var(--wg-sun)] peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--wg-focus-ring)] peer-focus-visible:ring-offset-2">
                <span className="block font-semibold">{s.title}</span>
                <span className="mt-1 block text-sm opacity-80">{s.description}</span>
                {s.ageGuidance ? <span className="mt-2 block text-xs font-medium text-[var(--badge)]">{s.ageGuidance}</span> : null}
              </span>
            </label>
          ))}
        </div>
      )}
      <ActionButton disabled={!active || !onDemo} onClick={() => active && onDemo?.(active)} className="mt-4">
        Request a demo
      </ActionButton>
    </fieldset>
  );
}
