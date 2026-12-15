import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { WG_EDITOR_CONTRACT_REGISTRY } from '@/components/wondergarten/contracts';
import {
  DEFAULT_LEARNING_SPACES_INDEX_CONFIG,
  MOCK_WONDER_ROOM_RECORD,
  type WgLearningSpaceRoomContract,
} from '@/components/wondergarten/learning-spaces';
import {
  LearningSpaceEditor,
  WondergartenLearningSpacesEditor,
} from './WondergartenLearningSpacesEditor';

describe('WondergartenLearningSpacesEditor', () => {
  it('aligns sections with WG_EDITOR_CONTRACT_REGISTRY[learning-space] and exposes LearningSpaceEditor alias', () => {
    expect(LearningSpaceEditor).toBe(WondergartenLearningSpacesEditor);
    const onChange = vi.fn();

    render(
      <MemoryRouter>
        <LearningSpaceEditor value={null} roomKey="wonder-room" onChange={onChange} />
      </MemoryRouter>
    );

    for (const schemaSection of WG_EDITOR_CONTRACT_REGISTRY['learning-space']) {
      expect(screen.getByText(schemaSection.title)).toBeInTheDocument();
    }
    expect(screen.getByText('/learning-spaces/wonder-room')).toBeInTheDocument();
  });

  it('preserves mid-input whitespace, switches room presets, and rejects legacy /p/ URLs', async () => {
    const user = userEvent.setup();
    const emitted: WgLearningSpaceRoomContract[] = [];

    function Harness() {
      const [val, setVal] = useState<WgLearningSpaceRoomContract>(MOCK_WONDER_ROOM_RECORD);
      return (
        <MemoryRouter>
          <WondergartenLearningSpacesEditor
            mode="room"
            value={val}
            onChange={(next) => {
              const roomNext = next as WgLearningSpaceRoomContract;
              emitted.push(roomNext);
              setVal(roomNext);
            }}
          />
        </MemoryRouter>
      );
    }

    render(<Harness />);

    const titleInput = screen.getByLabelText(/Room Title/i) as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, 'Wonder Suite ');
    expect(emitted.at(-1)?.roomOverview.heading.title).toBe('Wonder Suite ');

    const ctaInputs = screen.getAllByLabelText('Destination URL') as HTMLInputElement[];
    await user.clear(ctaInputs[0]);
    await user.type(ctaInputs[0], '/p/legacy-room');
    expect(screen.getByText(/Legacy \/p\/ paths are not allowed/i)).toBeInTheDocument();

    const presetSelect = screen.getByLabelText('Load homepage room preset');
    await user.selectOptions(presetSelect, 'art-creativity-studio');
    expect(emitted.at(-1)?.key).toBe('art-creativity-studio');
  });

  it('supports editing the Learning Spaces index directory in index mode', () => {
    const onChange = vi.fn();
    render(
      <MemoryRouter>
        <WondergartenLearningSpacesEditor
          mode="index"
          value={DEFAULT_LEARNING_SPACES_INDEX_CONFIG}
          onChange={onChange}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Learning Spaces Index Settings')).toBeInTheDocument();
    expect(screen.getByText('Learning Spaces Directory Grid')).toBeInTheDocument();
    expect(screen.getByText('7 spaces')).toBeInTheDocument();
  });
});
