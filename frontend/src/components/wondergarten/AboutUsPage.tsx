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

  return <AboutUsView config={{ ...config, hero }} isPreview={isPreview} />;
}

export default AboutUsPage;
