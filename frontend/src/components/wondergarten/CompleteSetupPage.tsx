import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { CompleteSetupView } from './CompleteSetupView';
import { cleanSetupSlug, completeSetupConfig } from './completeSetupConfig';

export interface CompleteSetupPageProps {
  value?: unknown;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

export function CompleteSetupPage({
  value,
  isPreview = false,
  publishedPaths: publishedPathsProp,
}: CompleteSetupPageProps) {
  const [searchParams] = useSearchParams();
  const navState = useWondergartenNavigation();
  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;

  const config = completeSetupConfig(value);
  const visibleStages = config.journey.stages.filter(
    (stage) => stage.visible !== false && stage.label.trim().length > 0
  );
  const visiblePackages = config.packagesSection.packages.filter(
    (pkg) => pkg.visible !== false && pkg.title.trim().length > 0
  );

  const requestedSlug = cleanSetupSlug(searchParams.get('package'));
  const preselectedPackageId =
    visiblePackages.find((pkg) => cleanSetupSlug(pkg.slug) === requestedSlug)?.id ?? null;

  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(preselectedPackageId);

  const resolvedStageId =
    selectedStageId && visibleStages.some((stage) => stage.id === selectedStageId)
      ? selectedStageId
      : (visibleStages[0]?.id ?? null);

  const resolvedPackageId =
    selectedPackageId && visiblePackages.some((pkg) => pkg.id === selectedPackageId)
      ? selectedPackageId
      : (preselectedPackageId ?? visiblePackages[0]?.id ?? null);

  return (
    <CompleteSetupView
      config={config}
      selectedStageId={resolvedStageId}
      onSelectStage={setSelectedStageId}
      selectedPackageId={resolvedPackageId}
      onSelectPackage={setSelectedPackageId}
      publishedPaths={publishedPaths}
      isPreview={isPreview}
    />
  );
}

export default CompleteSetupPage;
