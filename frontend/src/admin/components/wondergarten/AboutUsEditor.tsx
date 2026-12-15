import {
  aboutUsConfig,
  type AboutUsConfig,
  type WgAboutUsApproachItem,
  type WgAboutUsHeading,
  type WgAboutUsTeamMember,
} from '@/components/wondergarten/aboutUsConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

function nextId(prefix: string, existing: { id: string }[]): string {
  let index = existing.length + 1;
  while (existing.some(item => item.id === `${prefix}-${index}`)) {
    index += 1;
  }
  return `${prefix}-${index}`;
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function HeadingFields({
  labelPrefix,
  heading,
  onChange,
}: {
  labelPrefix: string;
  heading: WgAboutUsHeading;
  onChange: (heading: WgAboutUsHeading) => void;
}) {
  return (
    <>
      <WgTextField
        label={`${labelPrefix} eyebrow`}
        value={heading.eyebrow}
        onChange={eyebrow => onChange({ ...heading, eyebrow })}
      />
      <WgTextField
        label={`${labelPrefix} heading`}
        value={heading.title}
        onChange={title => onChange({ ...heading, title })}
      />
      <WgTextField
        label={`${labelPrefix} introduction`}
        value={heading.subtitle}
        multiline
        onChange={subtitle => onChange({ ...heading, subtitle })}
      />
    </>
  );
}

export function AboutUsEditor({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (data: AboutUsConfig) => void;
}) {
  const config = aboutUsConfig(value);
  const { hero, philosophy, approach, affiliation, team, closing } = config;

  const updateApproachItem = (
    index: number,
    patch: Partial<WgAboutUsApproachItem>
  ) =>
    onChange({
      ...config,
      approach: {
        ...approach,
        items: approach.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    });

  const updateMember = (index: number, patch: Partial<WgAboutUsTeamMember>) =>
    onChange({
      ...config,
      team: {
        ...team,
        members: team.members.map((member, i) =>
          i === index ? { ...member, ...patch } : member
        ),
      },
    });

  return (
    <div className="space-y-4">
      <WgEditorSection title="Hero" defaultOpen>
        <HeadingFields
          labelPrefix="Hero"
          heading={hero.heading}
          onChange={heading =>
            onChange({ ...config, hero: { ...hero, heading } })
          }
        />
        <WgMediaPickerField
          label="Hero image"
          value={hero.heroImage}
          onChange={heroImage =>
            onChange({ ...config, hero: { ...hero, heroImage } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Brand philosophy"
        visible={philosophy.visible}
        onVisibleChange={visible =>
          onChange({ ...config, philosophy: { ...philosophy, visible } })
        }
      >
        <HeadingFields
          labelPrefix="Philosophy"
          heading={philosophy.heading}
          onChange={heading =>
            onChange({ ...config, philosophy: { ...philosophy, heading } })
          }
        />
        <WgTextField
          label="Philosophy body"
          value={philosophy.body}
          multiline
          rows={5}
          onChange={body =>
            onChange({ ...config, philosophy: { ...philosophy, body } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Design & educational approach"
        visible={approach.visible}
        onVisibleChange={visible =>
          onChange({ ...config, approach: { ...approach, visible } })
        }
      >
        <HeadingFields
          labelPrefix="Approach"
          heading={approach.heading}
          onChange={heading =>
            onChange({ ...config, approach: { ...approach, heading } })
          }
        />
        <WgTextField
          label="Approach body"
          value={approach.body}
          multiline
          rows={4}
          onChange={body =>
            onChange({ ...config, approach: { ...approach, body } })
          }
        />
        <WgRepeatableListEditor<WgAboutUsApproachItem>
          title="Approach items"
          items={approach.items}
          itemLabel={(item, index) =>
            item.title || `Approach item ${index + 1}`
          }
          addLabel="Add approach item"
          emptyMessage="No approach items configured yet."
          onAdd={() =>
            onChange({
              ...config,
              approach: {
                ...approach,
                items: [
                  ...approach.items,
                  {
                    id: nextId('approach', approach.items),
                    title: '',
                    description: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={index =>
            onChange({
              ...config,
              approach: {
                ...approach,
                items: approach.items.filter((_, i) => i !== index),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              approach: {
                ...approach,
                items: moveItem(approach.items, from, to),
              },
            })
          }
          onToggleVisible={(index, visible) =>
            updateApproachItem(index, { visible })
          }
          renderItem={(item, index) => (
            <>
              <WgTextField
                label="Approach item title"
                value={item.title}
                onChange={title => updateApproachItem(index, { title })}
              />
              <WgTextField
                label="Approach item description"
                value={item.description}
                multiline
                onChange={description =>
                  updateApproachItem(index, { description })
                }
              />
            </>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Schoolmart affiliation"
        visible={affiliation.visible}
        onVisibleChange={visible =>
          onChange({ ...config, affiliation: { ...affiliation, visible } })
        }
      >
        <HeadingFields
          labelPrefix="Affiliation"
          heading={affiliation.heading}
          onChange={heading =>
            onChange({
              ...config,
              affiliation: { ...affiliation, heading },
            })
          }
        />
        <WgTextField
          label="Affiliation body"
          value={affiliation.body}
          multiline
          rows={4}
          onChange={body =>
            onChange({ ...config, affiliation: { ...affiliation, body } })
          }
        />
        <WgLinkFieldEditor
          label="Schoolmart link"
          value={affiliation.link}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="https://schoolmart.in/"
          onChange={link =>
            onChange({ ...config, affiliation: { ...affiliation, link } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Team profiles"
        visible={team.visible}
        onVisibleChange={visible =>
          onChange({ ...config, team: { ...team, visible } })
        }
      >
        <HeadingFields
          labelPrefix="Team"
          heading={team.heading}
          onChange={heading =>
            onChange({ ...config, team: { ...team, heading } })
          }
        />
        <WgTextField
          label="Team empty state message"
          value={team.emptyMessage}
          onChange={emptyMessage =>
            onChange({ ...config, team: { ...team, emptyMessage } })
          }
        />
        <WgRepeatableListEditor<WgAboutUsTeamMember>
          title="Team members"
          items={team.members}
          itemLabel={(item, index) =>
            item.name || `Team member ${index + 1}`
          }
          addLabel="Add team member"
          emptyMessage="No team profiles added yet."
          onAdd={() =>
            onChange({
              ...config,
              team: {
                ...team,
                members: [
                  ...team.members,
                  {
                    id: nextId('member', team.members),
                    name: '',
                    role: '',
                    bio: '',
                    portrait: { src: '', alt: '' },
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={index =>
            onChange({
              ...config,
              team: {
                ...team,
                members: team.members.filter((_, i) => i !== index),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              team: {
                ...team,
                members: moveItem(team.members, from, to),
              },
            })
          }
          onToggleVisible={(index, visible) =>
            updateMember(index, { visible })
          }
          renderItem={(item, index) => (
            <>
              <WgTextField
                label="Team member name"
                value={item.name}
                onChange={name => updateMember(index, { name })}
              />
              <WgTextField
                label="Team member role"
                value={item.role}
                onChange={role => updateMember(index, { role })}
              />
              <WgTextField
                label="Team member bio"
                value={item.bio}
                multiline
                rows={4}
                onChange={bio => updateMember(index, { bio })}
              />
              <WgMediaPickerField
                label="Team member portrait"
                value={item.portrait}
                altPlaceholder="Describe the portrait for screen readers"
                onChange={portrait => updateMember(index, { portrait })}
              />
              <p className="text-[11px] text-slate-500">
                Leave the portrait empty to display the member&apos;s initials.
              </p>
            </>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Projects & consultation"
        visible={closing.visible}
        onVisibleChange={visible =>
          onChange({ ...config, closing: { ...closing, visible } })
        }
      >
        <HeadingFields
          labelPrefix="Closing"
          heading={closing.heading}
          onChange={heading =>
            onChange({ ...config, closing: { ...closing, heading } })
          }
        />
        <WgLinkFieldEditor
          label="Projects link"
          value={closing.projectsCta}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="/completed-projects"
          onChange={projectsCta =>
            onChange({ ...config, closing: { ...closing, projectsCta } })
          }
        />
        <WgLinkFieldEditor
          label="Consultation link"
          value={closing.consultationCta}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="/request-quote"
          onChange={consultationCta =>
            onChange({ ...config, closing: { ...closing, consultationCta } })
          }
        />
        <WgMediaPickerField
          label="Closing image"
          value={closing.image}
          onChange={image =>
            onChange({ ...config, closing: { ...closing, image } })
          }
        />
      </WgEditorSection>
    </div>
  );
}

export default AboutUsEditor;
