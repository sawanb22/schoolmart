import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import type { WgLinkField, WgMediaField } from '@/components/wondergarten/contracts';
import {
  WgDocumentUploadField,
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './index';

describe('WgEditorFields reusable admin components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('WgEditorSection', () => {
    it('toggles visibility checkbox without toggling the collapsible <details> open state', async () => {
      const user = userEvent.setup();
      const onVisibleChange = vi.fn();

      const { container } = render(
        <WgEditorSection
          title="Hero Banner"
          subtitle="Top showcase banner"
          badge="Required"
          visible={true}
          onVisibleChange={onVisibleChange}
          defaultOpen={true}
        >
          <p>Hero section body</p>
        </WgEditorSection>
      );

      const details = container.querySelector('details') as HTMLDetailsElement;
      expect(details).toBeTruthy();
      expect(details.open).toBe(true);
      expect(screen.getByText('Required')).toBeInTheDocument();

      const visibilityCheckbox = screen.getByRole('checkbox', {
        name: 'Show Hero Banner section',
      }) as HTMLInputElement;
      expect(visibilityCheckbox.checked).toBe(true);

      await user.click(visibilityCheckbox);
      expect(onVisibleChange).toHaveBeenCalledWith(false);
      expect(details.open).toBe(true);

      // Clicking the label text should also stop propagation and not collapse <details>
      await user.click(screen.getByText('Visible'));
      expect(onVisibleChange).toHaveBeenCalledTimes(2);
      expect(details.open).toBe(true);

      // Clicking the summary heading still toggles <details> without touching visibility
      await user.click(screen.getByText('Hero Banner'));
      expect(details.open).toBe(false);
      expect(onVisibleChange).toHaveBeenCalledTimes(2);
    });

    it('keeps visibility control accessible when defaultOpen is false', async () => {
      const user = userEvent.setup();
      const onVisibleChange = vi.fn();

      const { container } = render(
        <WgEditorSection
          title="Testimonials"
          visible={false}
          onVisibleChange={onVisibleChange}
          defaultOpen={false}
        >
          <p>Testimonials body</p>
        </WgEditorSection>
      );

      const details = container.querySelector('details') as HTMLDetailsElement;
      expect(details.open).toBe(false);

      const visibilityCheckbox = screen.getByRole('checkbox', {
        name: 'Show Testimonials section',
      }) as HTMLInputElement;
      expect(visibilityCheckbox.checked).toBe(false);

      await user.click(visibilityCheckbox);
      expect(onVisibleChange).toHaveBeenCalledWith(true);
      expect(details.open).toBe(false);
    });
  });

  describe('WgTextField', () => {
    it('wires label htmlFor, aria-invalid, and aria-describedby for helper and error text', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      const { rerender } = render(
        <WgTextField
          label="Section Title"
          value="Play & Learn"
          onChange={handleChange}
          helperText="Displayed above the product grid"
          maxLength={80}
          required
        />
      );

      const input = screen.getByLabelText('Section Title') as HTMLInputElement;
      expect(input.tagName).toBe('INPUT');
      expect(input).toHaveAttribute('aria-invalid', 'false');
      expect(input).toHaveAttribute('maxlength', '80');
      expect(input).toBeRequired();

      const describedBy = input.getAttribute('aria-describedby') || '';
      expect(describedBy.length).toBeGreaterThan(0);
      expect(document.getElementById(describedBy)).toHaveTextContent(
        'Displayed above the product grid'
      );

      await user.type(input, '!');
      expect(handleChange).toHaveBeenLastCalledWith('Play & Learn!');

      rerender(
        <WgTextField
          label="Section Title"
          value=""
          onChange={handleChange}
          multiline
          rows={4}
          helperText="Displayed above the product grid"
          error="Title is required"
          disabled
        />
      );

      const textarea = screen.getByLabelText('Section Title') as HTMLTextAreaElement;
      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea).toHaveAttribute('rows', '4');
      expect(textarea).toBeDisabled();
      expect(textarea).toHaveAttribute('aria-invalid', 'true');
      const ids = (textarea.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      expect(ids).toHaveLength(2);
      const describedTexts = ids.map((id) => document.getElementById(id)?.textContent || '');
      expect(describedTexts).toContain('Displayed above the product grid');
      expect(describedTexts).toContain('Title is required');
    });
  });

  describe('WgLinkFieldEditor', () => {
    function ControlledLinkEditor({
      initial,
      error,
      onUpdate,
    }: {
      initial: WgLinkField;
      error?: string;
      onUpdate?: (next: WgLinkField) => void;
    }) {
      const [val, setVal] = useState<WgLinkField>(initial);
      return (
        <WgLinkFieldEditor
          label="Hero CTA"
          value={val}
          onChange={(next) => {
            setVal(next);
            onUpdate?.(next);
          }}
          error={error}
          showVisibilityToggle
          showNewTabToggle
        />
      );
    }

    it('classifies internal, anchor, external, and unsafe URLs via safeHref and updates toggles', async () => {
      const user = userEvent.setup();
      const onUpdate = vi.fn();

      render(
        <ControlledLinkEditor
          initial={{ label: 'Explore', href: '/design-planning', visible: true, openInNewTab: false }}
          onUpdate={onUpdate}
        />
      );

      expect(screen.getByText('Internal link')).toBeInTheDocument();

      const hrefInput = screen.getByLabelText(/Destination URL|Link URL/i);
      fireEvent.change(hrefInput, { target: { value: '#products' } });
      expect(screen.getByText('Section anchor')).toBeInTheDocument();

      fireEvent.change(hrefInput, { target: { value: 'https://schoolmart.in/guide' } });
      expect(screen.getByText('External URL')).toBeInTheDocument();

      fireEvent.change(hrefInput, { target: { value: 'javascript:alert(1)' } });
      expect(screen.getByText('Unsafe or invalid URL')).toBeInTheDocument();
      expect(hrefInput).toHaveAttribute('aria-invalid', 'true');

      fireEvent.change(hrefInput, { target: { value: '' } });
      expect(screen.queryByText('Unsafe or invalid URL')).not.toBeInTheDocument();

      const labelInput = screen.getByLabelText(/Link Label/i);
      fireEvent.change(labelInput, { target: { value: 'Book Consultation' } });
      expect(onUpdate.mock.calls.at(-1)?.[0].label).toBe('Book Consultation');

      const visibleToggle = screen.getByRole('checkbox', { name: /Show link|Visible/i });
      await user.click(visibleToggle);
      expect(onUpdate.mock.calls.at(-1)?.[0].visible).toBe(false);

      const newTabToggle = screen.getByRole('checkbox', { name: /Open in new tab/i });
      await user.click(newTabToggle);
      expect(onUpdate.mock.calls.at(-1)?.[0].openInNewTab).toBe(true);
    });

    it('renders Invalid link badge instead of Internal link and wires aria-invalid + aria-describedby when error is provided', () => {
      const { rerender } = render(
        <WgLinkFieldEditor
          label="Sub-link"
          value={{ label: 'Legacy', href: '/p/legacy-zone' }}
          onChange={vi.fn()}
          error="Legacy /p/ paths are not allowed."
        />
      );

      expect(screen.getByText('Invalid link')).toBeInTheDocument();
      expect(screen.queryByText('Internal link')).not.toBeInTheDocument();
      const hrefInput = screen.getByLabelText(/Destination URL/i);
      expect(hrefInput).toHaveAttribute('aria-invalid', 'true');

      const describedByIds = (hrefInput.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter(Boolean);
      const describedTexts = describedByIds.map((id) => document.getElementById(id)?.textContent || '');
      expect(describedTexts).toContain('Invalid link');
      expect(describedTexts).toContain('Legacy /p/ paths are not allowed.');

      rerender(
        <WgLinkFieldEditor
          label="Sub-link"
          value={{ label: 'Empty', href: '' }}
          onChange={vi.fn()}
          error="Destination URL is required."
        />
      );
      expect(screen.queryByText('Invalid link')).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Destination URL/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Destination URL is required.')).toBeInTheDocument();
    });
  });

  describe('WgMediaPickerField', () => {
    it('wraps MediaImageField for src updates while preserving and editing alt text', () => {
      function ControlledMediaPicker({
        initial,
        onSpy,
      }: {
        initial: WgMediaField;
        onSpy: (next: WgMediaField) => void;
      }) {
        const [media, setMedia] = useState<WgMediaField>(initial);
        return (
          <WgMediaPickerField
            label="Hero Photo"
            value={media}
            onChange={(next) => {
              setMedia(next);
              onSpy(next);
            }}
            altPlaceholder="Describe the classroom scene"
          />
        );
      }

      const onSpy = vi.fn<(next: WgMediaField) => void>();
      const { rerender } = render(
        <ControlledMediaPicker
          initial={{
            src: '/images/kindergarten/hero-child.jpg',
            alt: 'Initial alt text',
            width: 1200,
            height: 800,
          }}
          onSpy={onSpy}
        />
      );

      const srcInput = screen.getByPlaceholderText(/Paste an image\/video URL or upload a file/i);
      fireEvent.change(srcInput, { target: { value: '/uploads/new-hero.webp' } });

      expect(onSpy.mock.calls.at(-1)?.[0]).toEqual({
        src: '/uploads/new-hero.webp',
        alt: 'Initial alt text',
        width: 1200,
        height: 800,
      });

      const altInput = screen.getByLabelText('Alt Text');
      fireEvent.change(altInput, { target: { value: 'Children building wooden blocks' } });

      expect(onSpy.mock.calls.at(-1)?.[0]).toEqual({
        src: '/uploads/new-hero.webp',
        alt: 'Children building wooden blocks',
        width: 1200,
        height: 800,
      });

      rerender(
        <WgMediaPickerField
          label="Decorative"
          value={{ src: '/images/shape.svg', alt: '' }}
          onChange={vi.fn()}
          showAltField={false}
        />
      );
      expect(screen.queryByLabelText('Alt Text')).not.toBeInTheDocument();
    });

    it('preserves latest alt text if edited while an async image upload is in flight', async () => {
      let resolveUpload: ((res: Response) => void) | undefined;
      server.use(
        http.post(
          '*/api/media',
          () =>
            new Promise<Response>((resolve) => {
              resolveUpload = resolve;
            })
        )
      );

      function AsyncControlledPicker({ onSpy }: { onSpy: (next: WgMediaField) => void }) {
        const [media, setMedia] = useState<WgMediaField>({
          src: '/images/kindergarten/hero-child.jpg',
          alt: 'Old alt text',
        });
        return (
          <WgMediaPickerField
            label="Async Hero Photo"
            value={media}
            onChange={(next) => {
              setMedia(next);
              onSpy(next);
            }}
          />
        );
      }

      const onSpy = vi.fn<(next: WgMediaField) => void>();
      const { container } = render(<AsyncControlledPicker onSpy={onSpy} />);

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const imgFile = new File(['png-bytes'], 'classroom.png', { type: 'image/png' });
      fireEvent.change(fileInput, { target: { files: [imgFile] } });

      // Wait until the upload request is actively in flight in MSW
      await waitFor(() => {
        expect(resolveUpload).toBeTypeOf('function');
      });

      // Edit alt text while upload is still pending
      const altInput = screen.getByLabelText('Alt Text');
      fireEvent.change(altInput, { target: { value: 'Updated alt during upload' } });

      // Complete upload
      resolveUpload!(HttpResponse.json({ url: '/uploads/classroom-uploaded.png' }));

      await waitFor(() => {
        expect(onSpy.mock.calls.at(-1)?.[0]).toEqual({
          src: '/uploads/classroom-uploaded.png',
          alt: 'Updated alt during upload',
        });
      });
    });
  });

  describe('WgDocumentUploadField', () => {
    it('uploads PDF via POST /api/pages/upload-document, safely decodes malformed % filenames, and surfaces errors', async () => {
      let uploadedBody = '';
      let uploadContentType = '';

      server.use(
        http.post('*/api/pages/upload-document', async ({ request }) => {
          uploadContentType = request.headers.get('content-type') || '';
          uploadedBody = await request.text();
          return HttpResponse.json(
            { url: '/uploads/documents/Wondergarten%202026.pdf' },
            { status: 201 }
          );
        })
      );

      function ControlledDocField({ onSpy }: { onSpy: (url: string) => void }) {
        const [docUrl, setDocUrl] = useState('');
        return (
          <WgDocumentUploadField
            label="Catalogue PDF"
            value={docUrl}
            onChange={(next) => {
              setDocUrl(next);
              onSpy(next);
            }}
            helperText="Upload a downloadable PDF brochure"
          />
        );
      }

      const onSpy = vi.fn<(url: string) => void>();
      render(<ControlledDocField onSpy={onSpy} />);

      const fileInput = screen.getByLabelText(/Upload PDF file for Catalogue PDF/i) as HTMLInputElement;
      expect(fileInput).toHaveAttribute('accept', '.pdf,application/pdf');

      const pdf = new File(['%PDF-1.4 content'], 'Wondergarten 2026.pdf', {
        type: 'application/pdf',
      });
      fireEvent.change(fileInput, { target: { files: [pdf] } });

      await waitFor(() => {
        expect(onSpy).toHaveBeenCalledWith('/uploads/documents/Wondergarten%202026.pdf');
      });

      expect(uploadContentType).toContain('multipart/form-data');
      expect(uploadedBody).toContain('name="file"');
      expect(screen.getByRole('link', { name: 'Wondergarten 2026.pdf' })).toBeInTheDocument();

      // Malformed percent encoding must not crash decodeURIComponent
      const urlInput = screen.getByLabelText('Catalogue PDF');
      fireEvent.change(urlInput, { target: { value: 'https://example.com/100%_off.pdf' } });
      expect(screen.getByRole('link', { name: '100%_off.pdf' })).toHaveAttribute(
        'href',
        'https://example.com/100%_off.pdf'
      );

      // Surface backend error on failed upload
      server.use(
        http.post('*/api/pages/upload-document', () =>
          HttpResponse.json({ error: 'Only PDF documents are permitted.' }, { status: 400 })
        )
      );

      const badFile = new File(['hello'], 'notes.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      fireEvent.change(fileInput, { target: { files: [badFile] } });

      await waitFor(() => {
        expect(screen.getByText('Only PDF documents are permitted.')).toBeInTheDocument();
      });

      // Hash and mailto URLs are not valid downloadable document URLs and expose accessible error via aria-describedby
      fireEvent.change(urlInput, { target: { value: '#section' } });
      expect(urlInput).toHaveAttribute('aria-invalid', 'true');
      const unsafeIds = (urlInput.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      const unsafeTexts = unsafeIds.map((id) => document.getElementById(id)?.textContent || '');
      expect(unsafeTexts.some((txt) => /Unsafe or invalid document URL/i.test(txt))).toBe(true);

      fireEvent.change(urlInput, { target: { value: 'mailto:test@example.com' } });
      expect(urlInput).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByRole('link', { name: 'mailto:test@example.com' })).not.toBeInTheDocument();
    });
  });

  describe('WgRepeatableListEditor', () => {
    interface TestItem {
      id: string;
      title: string;
      visible?: boolean;
    }

    it('renders empty state and handles add, remove, move boundaries, and per-item visibility', async () => {
      const user = userEvent.setup();
      const onAdd = vi.fn();
      const onRemove = vi.fn();
      const onMove = vi.fn();
      const onToggleVisible = vi.fn();

      const { rerender } = render(
        <WgRepeatableListEditor<TestItem>
          title="Feature Cards"
          items={[]}
          itemLabel={(item) => item.title}
          onAdd={onAdd}
          onRemove={onRemove}
          onMove={onMove}
          onToggleVisible={onToggleVisible}
          renderItem={(item) => <div>{item.title} body</div>}
          addLabel="Add Feature"
          emptyMessage="No features configured yet."
        />
      );

      expect(screen.getByText('No features configured yet.')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Add Feature/i }));
      expect(onAdd).toHaveBeenCalledTimes(1);

      const items: TestItem[] = [
        { id: 'f1', title: 'Reading Nook', visible: true },
        { id: 'f2', title: 'Active Play', visible: false },
        { id: 'f3', title: 'Discovery Lab' },
      ];

      rerender(
        <WgRepeatableListEditor<TestItem>
          title="Feature Cards"
          items={items}
          itemLabel={(item) => item.title}
          onAdd={onAdd}
          onRemove={onRemove}
          onMove={onMove}
          onToggleVisible={onToggleVisible}
          renderItem={(item) => <div>{item.title} body</div>}
          addLabel="Add Feature"
          emptyMessage="No features configured yet."
        />
      );

      expect(screen.queryByText('No features configured yet.')).not.toBeInTheDocument();
      expect(screen.getByText('Reading Nook body')).toBeInTheDocument();

      const moveFirstUp = screen.getByRole('button', { name: 'Move Reading Nook up' });
      const moveFirstDown = screen.getByRole('button', { name: 'Move Reading Nook down' });
      const moveMiddleUp = screen.getByRole('button', { name: 'Move Active Play up' });
      const moveLastUp = screen.getByRole('button', { name: 'Move Discovery Lab up' });
      const moveLastDown = screen.getByRole('button', { name: 'Move Discovery Lab down' });

      expect(moveFirstUp).toBeDisabled();
      expect(moveFirstDown).toBeEnabled();
      expect(moveMiddleUp).toBeEnabled();
      expect(moveLastUp).toBeEnabled();
      expect(moveLastDown).toBeDisabled();

      await user.click(moveFirstDown);
      expect(onMove).toHaveBeenCalledWith(0, 1);

      await user.click(moveMiddleUp);
      expect(onMove).toHaveBeenCalledWith(1, 0);

      const secondVisibility = screen.getByRole('checkbox', {
        name: 'Show Active Play',
      }) as HTMLInputElement;
      expect(secondVisibility.checked).toBe(false);

      await user.click(secondVisibility);
      expect(onToggleVisible).toHaveBeenCalledWith(1, true);

      await user.click(screen.getByRole('button', { name: 'Remove Active Play' }));
      expect(onRemove).toHaveBeenCalledWith(1);
    });

    it('falls back to Item #N for labels and aria-labels when itemLabel returns empty or whitespace', () => {
      render(
        <WgRepeatableListEditor<TestItem>
          title="Cards"
          items={[{ id: 'blank-1', title: '   ', visible: true }]}
          itemLabel={(item) => item.title}
          onAdd={vi.fn()}
          onRemove={vi.fn()}
          onMove={vi.fn()}
          onToggleVisible={vi.fn()}
          renderItem={() => <div>Blank item body</div>}
        />
      );

      expect(screen.getByText('Item #1')).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Show Item #1' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Move Item #1 up' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Move Item #1 down' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Remove Item #1' })).toBeInTheDocument();
    });
  });
});
