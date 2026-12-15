import { useMemo } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { ContactView } from './ContactView';
import { contactConfig, extractContactValue } from './contactConfig';

export interface ContactPageProps {
  value?: unknown;
  pageData?: unknown;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

function useSafeTopicParam(): string | undefined {
  const inRouter = useInRouterContext();
  if (!inRouter) {
    return typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('topic') ??
          new URLSearchParams(window.location.search).get('focus') ??
          undefined
      : undefined;
  }
  return undefined;
}

function ContactPageWithRouter({
  value,
  pageData,
  isPreview = false,
  publishedPaths: publishedPathsOverride,
}: ContactPageProps) {
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic') ?? searchParams.get('focus') ?? undefined;
  const { publishedPaths } = useWondergartenNavigation();
  const effectivePublishedPaths = publishedPathsOverride ?? publishedPaths;

  const config = useMemo(() => {
    const rawValue = extractContactValue(pageData, value);
    const parsed = contactConfig(rawValue);
    return {
      ...parsed,
      hero: {
        ...parsed.hero,
        heading: {
          ...parsed.hero.heading,
          title: parsed.hero.heading.title.trim() || 'Speak With Our Kindergarten Specialists.',
        },
      },
    };
  }, [pageData, value]);

  return (
    <ContactView
      config={config}
      initialChoiceId={topicParam}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export function ContactPage(props: ContactPageProps) {
  const inRouter = useInRouterContext();
  const fallbackTopic = useSafeTopicParam();

  if (inRouter) {
    return <ContactPageWithRouter {...props} />;
  }

  const rawValue = extractContactValue(props.pageData, props.value);
  const parsed = contactConfig(rawValue);
  const config = {
    ...parsed,
    hero: {
      ...parsed.hero,
      heading: {
        ...parsed.hero.heading,
        title: parsed.hero.heading.title.trim() || 'Speak With Our Kindergarten Specialists.',
      },
    },
  };

  return (
    <ContactView
      config={config}
      initialChoiceId={fallbackTopic}
      isPreview={props.isPreview}
      publishedPaths={props.publishedPaths}
    />
  );
}

export default ContactPage;
