import { aboutUsConfig } from './aboutUsConfig';
import { AboutUsView } from './AboutUsView';

export function AboutUsPage({
  value,
  isPreview = false,
}: {
  value: unknown;
  isPreview?: boolean;
}) {
  const config = aboutUsConfig(value);
  const heading = config.hero.heading;
  const hero = {
    ...config.hero,
    heading: {
      ...heading,
      title: heading.title.trim() || 'About Wondergarten',
    },
  };

  const data = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const closing = data.closing && typeof data.closing === 'object' ? data.closing as Record<string, unknown> : {};
  const projectsCta = closing.projectsCta && typeof closing.projectsCta === 'object' ? closing.projectsCta as Record<string, unknown> : {};
  const useDefaultProjectsHref = typeof projectsCta.href !== 'string';

  return <AboutUsView config={{ ...config, hero }} isPreview={isPreview} useDefaultProjectsHref={useDefaultProjectsHref} />;
}

export default AboutUsPage;
