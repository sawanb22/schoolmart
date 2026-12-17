import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InceptionMercuryProvider } from '../../src/services/solutions-finder/ai-providers/inception-mercury.provider';
import { ResilientAIProvider } from '../../src/services/solutions-finder/ai-providers/ai-provider.factory';
import { LocalRuleNLPProvider } from '../../src/services/solutions-finder/ai-providers/local-nlp.provider';
import type { IAIProvider } from '../../src/services/solutions-finder/ai-providers/ai-provider.interface';

function completion(content: unknown, finishReason = 'stop') {
  const text = typeof content === 'string' ? content : JSON.stringify(content);
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ finish_reason: finishReason, message: { content: text } }] }),
    text: async () => '',
  };
}

const taxonomy = {
  categories: [{ id: 'furniture', label: 'Early Years Furniture', subcategories: ['Chairs'] }],
  institutions: [{ id: 'schools', label: 'Schools' }],
};

describe('configured AI provider hardening', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('filters private data from prompts and validates dynamic output', async () => {
    fetchMock.mockResolvedValueOnce(completion({
      intentSummary: '<b>Nursery chairs</b>',
      categoryId: 'furniture',
      institutionId: 'schools',
      scale: '20 chairs',
      scopeTags: ['Seating', '<script>x</script>'],
      detectedKeywords: ['wooden', 'chairs'],
      confidenceScore: 0.82,
    }));
    const provider = new InceptionMercuryProvider({ apiKey: 'test-key', baseUrl: 'https://ai.example.test', timeoutMs: 2000 });
    const result = await provider.extractIntent({
      queryText: '20 wooden chairs for user@example.com phone 9876543210',
      institutionHint: 'schools',
      categoryHint: 'furniture',
      taxonomy,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    const prompt = requestBody.messages[1].content as string;
    expect(prompt).toContain('[email]');
    expect(prompt).toContain('[number]');
    expect(prompt).not.toContain('user@example.com');
    expect(prompt).not.toContain('9876543210');
    expect(result).toMatchObject({
      categoryId: 'furniture',
      categoryLabel: 'Early Years Furniture',
      institutionId: 'schools',
      intentSummary: 'Nursery chairs',
      confidenceScore: 0.82,
    });
    expect(result.scopeTags.join(' ')).not.toContain('<');
  });

  it('rejects malformed, truncated and unknown-category completions', async () => {
    const provider = new InceptionMercuryProvider({ apiKey: 'test-key', baseUrl: 'https://ai.example.test', timeoutMs: 2000 });

    fetchMock.mockResolvedValue(completion('{not-json'));
    await expect(provider.extractIntent({ queryText: 'chairs' })).rejects.toThrow(/invalid JSON/);

    fetchMock.mockResolvedValue(completion({ categoryId: 'furniture', institutionId: 'all' }, 'length'));
    await expect(provider.extractIntent({ queryText: 'chairs' })).rejects.toThrow(/token limit/);

    fetchMock.mockResolvedValue(completion({ categoryId: 'invented-category', institutionId: 'all' }));
    await expect(provider.extractIntent({ queryText: 'chairs' })).rejects.toThrow(/unknown category/);

    fetchMock.mockResolvedValue(completion({ categoryId: 'furniture', institutionId: 'all', confidenceScore: 'high' }));
    await expect(provider.extractIntent({ queryText: 'chairs' })).rejects.toThrow(/invalid confidence/);
  });

  it('retries malformed discovery once and validates the recovered catalog intent', async () => {
    fetchMock.mockResolvedValueOnce(completion([]));
    fetchMock.mockResolvedValueOnce(completion({
      sectionA: {
        headline: '<b>Solutions for your Schools</b>',
        narrative: 'We understand that you are looking for <script>bad</script> chairs.',
        userTags: ['Wooden chairs'],
      },
      categoryId: 'furniture',
      institutionId: 'schools',
      scopeTags: ['Planning'],
      selectedPageSlugs: ['wondergarten-furniture', '../bad'],
      selectedCardSlugs: ['wg-card', '../bad'],
      complementaryCategories: ['Labs'],
      catalogIntent: {
        items: ['wooden chairs'],
        setting: 'nursery',
        quantity: 30,
        attributes: ['wooden'],
        exclusions: ['plastic'],
        kind: 'product',
      },
      confidenceScore: 0.91,
    }));
    const provider = new InceptionMercuryProvider({ apiKey: 'test-key', baseUrl: 'https://ai.example.test', timeoutMs: 2000 });
    const result = await provider.discoverSolutions({ queryText: '30 wooden chairs', catalog: [], taxonomy });
    expect(result.sectionA.headline).toBe('Solutions for your Schools');
    expect(result.sectionA.narrative).toBe('We understand that you are looking for bad chairs.');
    expect(result.selectedCardSlugs).toEqual(['wg-card']);
    expect(result.selectedPageSlugs).toEqual(['wondergarten-furniture']);
    expect(result.catalogIntent).toMatchObject({
      items: ['wooden chairs'],
      setting: 'nursery',
      quantity: 30,
      attributes: ['wooden'],
      exclusions: ['plastic'],
      kind: 'product',
    });
  });

  it('enforces timeout by aborting the provider request', async () => {
    fetchMock.mockImplementation((_url: string, init: { signal?: AbortSignal }) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      });
    }));
    const provider = new InceptionMercuryProvider({ apiKey: 'test-key', baseUrl: 'https://ai.example.test', timeoutMs: 250 });
    await expect(provider.extractIntent({ queryText: 'chairs' })).rejects.toThrow(/timed out/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to local deterministic NLP when the configured provider fails or returns invalid output', async () => {
    const failing: IAIProvider = {
      name: 'broken-ai',
      isAvailable: () => true,
      extractIntent: async () => { throw new Error('network down'); },
      discoverSolutions: async () => { throw new Error('network down'); },
      extractPageCards: async () => { throw new Error('network down'); },
    };
    const resilient = new ResilientAIProvider(failing, new LocalRuleNLPProvider());
    const first = await resilient.discoverSolutions({
      queryText: '20 wooden chairs for nursery',
      catalog: [],
      taxonomy,
    });
    const second = await resilient.discoverSolutions({
      queryText: '20 wooden chairs for nursery',
      catalog: [],
      taxonomy,
    });
    expect(first.providerName).toBe('local-nlp');
    expect(first.categoryId).toBe('furniture');
    expect(first.catalogIntent).toMatchObject({ quantity: 20, setting: 'nursery' });
    expect({ ...first, rawLatencyMs: 0 }).toEqual({ ...second, rawLatencyMs: 0 });

    fetchMock.mockResolvedValueOnce(completion({ categoryId: 'invented', institutionId: 'all' }));
    const invalidProvider = new ResilientAIProvider(
      new InceptionMercuryProvider({ apiKey: 'test-key', baseUrl: 'https://ai.example.test', timeoutMs: 1000 }),
      new LocalRuleNLPProvider(),
    );
    const fallback = await invalidProvider.extractIntent({ queryText: 'wooden chairs', taxonomy });
    expect(fallback.providerName).toBe('local-nlp');
    expect(fallback.categoryId).toBe('furniture');
  });
});
