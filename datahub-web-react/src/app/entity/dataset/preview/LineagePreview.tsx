import React from 'react';
import {
    EntityType,
    FabricType,
    Owner,
    GlobalTags,
    GlossaryTerms,
    SearchInsight,
    Domain,
    Container,
    ParentContainersResult,
    Maybe,
    Deprecation,
    DatasetStatsSummary,
    Health,
    EntityPath,
    FineGrainedLineage,
} from '../../../../types.generated';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { capitalizeFirstLetterOnly } from '../../../shared/textUtil';
import { IconStyleType } from '../../Entity';
import { DatasetStatsSummary as DatasetStatsSummaryView } from '../shared/DatasetStatsSummary';
import LineagePreviewCard from './LineagePreviewCard';

export const LineagePreview = ({
    urn,
    name,
    origin,
    description,
    platformName,
    platformLogo,
    platformNames,
    platformLogos,
    platformInstanceId,
    owners,
    globalTags,
    domain,
    removed,
    deprecation,
    snippet,
    insights,
    glossaryTerms,
    subtype,
    externalUrl,
    container,
    parentContainers,
    rowCount,
    columnCount,
    sizeInBytes,
    statsSummary,
    lastUpdatedMs,
    technicalName,
    health,
    degree,
    paths,
    fineGrainedLineages,
    fieldFilter,
}: {
    urn: string;
    name: string;
    origin: FabricType;
    description?: string | null;
    platformName?: string;
    platformLogo?: string | null;
    platformNames?: (Maybe<string> | undefined)[];
    platformLogos?: (Maybe<string> | undefined)[];
    platformInstanceId?: string;
    owners?: Array<Owner> | null;
    domain?: Domain | null;
    removed?: boolean | undefined;
    deprecation?: Deprecation | null;
    globalTags?: GlobalTags | null;
    snippet?: React.ReactNode | null;
    insights?: Array<SearchInsight> | null;
    glossaryTerms?: GlossaryTerms | null;
    subtype?: string | null;
    externalUrl?: string | null;
    container?: Container | null;
    parentContainers?: ParentContainersResult | null;
    rowCount?: number | null;
    columnCount?: number | null;
    sizeInBytes?: number | null;
    statsSummary?: DatasetStatsSummary | null;
    lastUpdatedMs?: number | null;
    technicalName?: string;
    health?: Health[] | null;
    degree?: number;
    paths?: EntityPath[];
    fineGrainedLineages?: Maybe<FineGrainedLineage[]> | undefined;
    fieldFilter?: string;
}): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    return (
        <LineagePreviewCard
            url={entityRegistry.getEntityUrl(EntityType.Dataset, urn)}
            name={name || ''}
            urn={urn}
            isRemoved={removed || undefined}
            description={description || ''}
            type={capitalizeFirstLetterOnly(subtype) || 'Dataset'}
            logoUrl={platformLogo || ''}
            typeIcon={entityRegistry.getIcon(EntityType.Dataset, 18, IconStyleType.ACCENT, '#000000D9')}
            platform={platformName}
            platforms={platformNames}
            logoUrls={platformLogos}
            platformInstanceId={platformInstanceId}
            qualifier={origin}
            tags={globalTags || undefined}
            owners={owners}
            domain={domain}
            container={container || undefined}
            deprecation={deprecation}
            snippet={snippet}
            glossaryTerms={glossaryTerms || undefined}
            insights={insights}
            parentContainers={parentContainers}
            titleSizePx={18}
            externalUrl={externalUrl}
            topUsers={statsSummary?.topUsersLast30Days}
            subHeader={
                <DatasetStatsSummaryView
                    rowCount={rowCount}
                    columnCount={columnCount}
                    sizeInBytes={sizeInBytes}
                    lastUpdatedMs={lastUpdatedMs}
                />
            }
            technicalName={technicalName}
            health={health || undefined}
            degree={degree}
            paths={paths}
            fineGrainedLineages={fineGrainedLineages}
            upstreamLineages={paths?.[0].path?.at(0)?.fineGrainedLineages}
            fieldFilter={fieldFilter}
        />
    );
};
