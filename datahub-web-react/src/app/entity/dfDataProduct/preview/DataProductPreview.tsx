import {
    DataPlatform,
    DataProduct,
    Domain,
    EntityType,
    GlobalTags,
    GlossaryTerms,
    Owner,
} from '../../../../types.generated';
import DefaultPreviewCard from '../../../preview/DefaultPreviewCard';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { IconStyleType } from '../../Entity';

export const DataProductPreview = ({
    urn,
    name,
    uniqueId,
    description,
    owners,
    productData,
    platform,
    domains,
    globalTags,
    glossaryTerms,
}: {
    urn: string;
    name: string;
    uniqueId?: string | null;
    description?: string | null;
    owners?: Array<Owner> | null;
    productData?: DataProduct | null;
    platform?: DataPlatform | any;
    domains?: Array<Domain> | null;
    globalTags?: GlobalTags | null;
    glossaryTerms?: GlossaryTerms | null;
}): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const platformModal = productData?.modalities?.modalities?.map(
        (modality) => modality?.platform?.properties,
    ) as any[];
    return (
        <DefaultPreviewCard
            url={entityRegistry.getEntityUrl(EntityType.DataProduct, urn)}
            type="Data Product"
            name={`${name  } ${  productData?.properties?.productVersion}` || ''}
            urn={urn}
            description={description || ''}
            typeIcon={entityRegistry.getIcon(EntityType.DataProduct, 12, IconStyleType.ACCENT)}
            uniqueId={uniqueId || ''}
            qualifier={origin}
            owners={owners}
            tags={globalTags || undefined}
            domains={domains}
            logoUrls={platformModal?.map((platform) => platform?.logoUrl) || []}
            platforms={platformModal?.map((platform) => platform?.displayName) || []}
            glossaryTerms={glossaryTerms || undefined}
            dataProduct={productData || undefined}
            titleSizePx={18}
        />
    );
};
