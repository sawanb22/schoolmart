import { technologyConfig, type TechnologyConfig } from '@/components/wondergarten/technologyConfig';
import { WgEditorSection, WgTextField, WgMediaPickerField } from './WgEditorFields';

export function TechnologyEditor({ value, onChange }: { value: unknown; onChange: (data: TechnologyConfig) => void }) {
  const config = technologyConfig(value);
  const { hero, solutions } = config;
  const update = (index: number, patch: Partial<TechnologyConfig['solutions'][number]>) =>
    onChange({ ...config, solutions: solutions.map((item, i) => i === index ? { ...item, ...patch } : item) });

  return <div className="space-y-4">
    <WgEditorSection title="Technology solutions" defaultOpen>
      {(['eyebrow', 'title', 'subtitle'] as const).map(key =>
        <WgTextField key={key} label={{ eyebrow: 'Eyebrow', title: 'Page heading', subtitle: 'Introduction' }[key]}
          value={hero.heading[key]} multiline={key === 'subtitle'}
          onChange={next => onChange({ ...config, hero: { ...hero, heading: { ...hero.heading, [key]: next } } })} />
      )}
      <WgMediaPickerField label="Classroom image" value={hero.heroImage}
        onChange={heroImage => onChange({ ...config, hero: { ...hero, heroImage } })} />
      <WgTextField label="Demo request note" value={config.demoNote}
        onChange={demoNote => onChange({ ...config, demoNote })} />
    </WgEditorSection>
    {solutions.map((item, index) =>
      <WgEditorSection key={item.id} title={item.title || 'Solution ' + (index + 1)}
        visible={item.visible} onVisibleChange={visible => update(index, { visible })}>
        <WgTextField label="Solution name" value={item.title} onChange={title => update(index, { title })} />
        <WgTextField label="Description" multiline value={item.description} onChange={description => update(index, { description })} />
        <WgTextField label="Age guidance" helperText="Use approved guidance only. Leave blank if unavailable."
          value={item.ageGuidance} onChange={ageGuidance => update(index, { ageGuidance })} />
      </WgEditorSection>
    )}
  </div>;
}
