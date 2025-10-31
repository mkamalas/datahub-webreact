import React from 'react';
import {
    EntityType,
    Owner,
    GlobalTags,
    GlossaryTerms,
    Domain,
    Deprecation,
    Maybe,
} from '@types';
import DefaultPreviewCard from '@app/preview/DefaultPreviewCard';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { IconStyleType } from '@app/entity/Entity';

export const Preview = ({
    urn,
    name,
    description,
    owners,
    globalTags,
    domains,
    glossaryTerms,
    platformNames,
    platformLogos,
}: {
    urn: string;
    name: string;
    description?: string | null;
    owners?: Array<Owner> | null;
    domains?: Array<Domain> | null;
    deprecation?: Deprecation | null;
    globalTags?: GlobalTags | null;
    glossaryTerms?: GlossaryTerms | null;
    platformNames?: (Maybe<string> | undefined)[];
    platformLogos?: (Maybe<string> | undefined)[];
}): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    return (
        <DefaultPreviewCard
            url={entityRegistry.getEntityUrl(EntityType.DataAsset, urn)}
            type="Data Asset"
            platforms={platformNames}
            logoUrls={platformLogos}
            name={name || ''}
            urn={urn}
            description={description || ''}
            typeIcon={entityRegistry.getIcon(EntityType.DataAsset, 12, IconStyleType.ACCENT)}
            qualifier={origin}
            tags={globalTags || undefined}
            owners={owners}
            domains={domains}
            glossaryTerms={glossaryTerms || undefined}
            titleSizePx={18}
        />
    );
};
