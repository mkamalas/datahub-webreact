import EntityRegistry from '@app/entity/EntityRegistry';
import { SearchResultInterface } from '@app/entity/shared/components/styled/search/types';
import { GenericEntityProperties } from '@app/entity/shared/types';
import { capitalizeFirstLetterOnly } from '@app/shared/textUtil';
import { filterPublishedEntities } from '../../../../../dataforge/shared';

import { CorpGroup, CorpUser, DataProduct, EntityType } from '@types';

const searchCsvDownloadHeader = [
    'urn',
    'name',
    'type',
    'description',
    'user owners',
    'user owner emails',
    'group owners',
    'group owner emails',
    'tags',
    'terms',
    'domain',
    'platform',
    'container',
    'entity url',
    '# of products in asset',
    '# of data assets'
];

export const getSearchCsvDownloadHeader = (sampleResult?: SearchResultInterface) => {
    let result = searchCsvDownloadHeader;

    // this is checking if the degree field is filled out- if it is that
    // means the caller is interested in level of dependency.
    if (typeof sampleResult?.degree === 'number') {
        result = [...result, 'level of dependency'];
    }
    return result;
};

export const transformGenericEntityPropertiesToCsvRow = (
    entityRegistry: EntityRegistry,
    properties: GenericEntityProperties | null,
    entityUrl: string,
    result: SearchResultInterface,
) => {
    let row = [
        // urn
        properties?.urn || '',
        // name
        entityRegistry.getDisplayName(result.entity.type, result.entity) || properties?.name || '',
        // type
        result.entity.type === EntityType.DfSubscription ? 'Subscription': result.entity.type,
        // description
        result.entity.type === EntityType.DataProduct
            ? properties?.properties?.briefDescription || properties?.properties?.description || ''
            : properties?.unifiedDatasetProperties?.description || properties?.properties?.description || properties?.editableProperties?.description || '',
        // user owners
        properties?.ownership?.owners
            ?.filter((owner) => owner.owner.type === EntityType.CorpUser)
            .map(
                (owner) =>
                    (owner.owner as CorpUser).editableProperties?.displayName ||
                    (owner.owner as CorpUser).properties?.fullName ||
                    (owner.owner as CorpUser).properties?.displayName,
            )
            .join(',') || '',
        // user owner emails
        properties?.ownership?.owners
            ?.filter((owner) => owner.owner.type === EntityType.CorpUser)
            .map(
                (owner) =>
                    (owner.owner as CorpUser).editableProperties?.email || (owner.owner as CorpUser).properties?.email,
            )
            .join(',') || '',
        // group owners
        properties?.ownership?.owners
            ?.filter((owner) => owner.owner.type === EntityType.CorpGroup)
            .map((owner) => (owner.owner as CorpGroup).name)
            .join(',') || '',
        // group owner emails
        properties?.ownership?.owners
            ?.filter((owner) => owner.owner.type === EntityType.CorpGroup)
            .map((owner) => (owner.owner as CorpGroup).properties?.email)
            .join(',') || '',
        // tags
        properties?.globalTags?.tags?.map((tag) => tag.tag.name).join(',') || '',
        // terms
        properties?.glossaryTerms?.terms
            ?.map((term) => {
                const hierarchicalName = term?.term?.hierarchicalName;
                const termName = term?.term?.properties?.name;

                if (hierarchicalName && hierarchicalName.match(/[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}/)) {
                    return termName;
                }
                    return hierarchicalName;

            })
            ?.join(', ') || '',
        // domain
        properties?.domain?.domain?.properties?.name || properties?.domains?.map((domain) => domain?.domain?.properties?.name).join(',')  || '',
        // properties
        properties?.platform?.properties?.displayName || capitalizeFirstLetterOnly(properties?.platform?.name) || '',
        // container
        properties?.container?.properties?.name || '',
        // entity url
        window.location.origin + entityUrl,
        // number of products in asset
        result.entity.type === EntityType.DataAsset ?
            properties?.dataProducts?.numDataProducts || 0 : '',
        // number of assets a product is associated with
        result.entity.type === EntityType.DataProduct ? result.entity.relationships?.total || 0 : "",
    ];
    if (typeof result.degree === 'number') {
        // optional level of dependency
        row = [...row, String(result?.degree)];
    }
    return row;
};

export const transformResultsToCsvRow = (results: SearchResultInterface[], entityRegistry: EntityRegistry) => {
    return results.filter(filterPublishedEntities).map((result) => {
        const genericEntityProperties = entityRegistry.getGenericEntityProperties(result.entity.type, result.entity);
        const entityUrl = entityRegistry.getEntityUrl(result.entity.type, result.entity.urn);
        return transformGenericEntityPropertiesToCsvRow(entityRegistry, genericEntityProperties, entityUrl, result);
    });
};
