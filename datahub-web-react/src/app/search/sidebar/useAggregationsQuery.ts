// import { GLOSSARY_ENTITY_TYPES } from '@app/entity/shared/constants';
import { MAX_AGGREGATION_VALUES } from '@app/search/sidebar/constants';
import { useSidebarFilters } from '@app/search/sidebar/useSidebarFilters';
import { ENTITY_FILTER_NAME, ORIGIN_FILTER_NAME, PLATFORM_FILTER_NAME,PLATFORM_INSTANCE_FILTER_NAME, DOMAINS_FILTER_NAME, GLOSSARY_TERMS_FILTER_NAME } from '@app/search/utils/constants';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { useAggregateAcrossEntitiesQuery } from '@graphql/search.generated';
import { EntityType, Domain } from '@types';
import {useGetAuthenticatedUser} from "@app/useGetAuthenticatedUser";

type Props = {
    facets: string[];
    skip?: boolean;
    excludeFilters?: boolean;
    maxAggregationCount?: number;
    domainUrn?: string;
    isMLEnrichmentsFlow?: boolean;
    isDatasetSelection?: boolean;
};

export const DATA_CATALOG_ENTITY_TYPES = [EntityType.DataAsset, EntityType.DataProduct, EntityType.Dataset, EntityType.GlossaryTerm];


const useAggregationsQuery = ({ facets, excludeFilters = false, skip = false, maxAggregationCount = undefined, domainUrn = undefined, isMLEnrichmentsFlow = false, isDatasetSelection = false }: Props) => {
    const registry = useEntityRegistry();
    const sidebarFilters = useSidebarFilters();

    // Optum Search Extension - to handle exact match search
    const updatedQuery = excludeFilters ? '*' : sidebarFilters.isExactMatchSearch === true ? `"${sidebarFilters.query}"` : sidebarFilters.query?.length > 0 ? sidebarFilters.query : '*';

    // append user filter to sidebarFilters
    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    if (isMLEnrichmentsFlow){
        const ownerFilter = {field: 'owners', values: [user || '']}
        if (sidebarFilters.orFilters.length === 0){
            sidebarFilters.orFilters.push({and: [ownerFilter]});
        } else {
            sidebarFilters.orFilters[0]?.and?.push(ownerFilter);
        }
    }
    const {
        data: newData,
        previousData,
        loading,
        error,
        refetch,
    } = useAggregateAcrossEntitiesQuery({
        skip,
        fetchPolicy: 'cache-first',
        variables: {
            input: {
                ...(excludeFilters ? {} : { types: sidebarFilters.entityFilters }),
                facets,
                ...(excludeFilters ? {} : { orFilters: sidebarFilters.orFilters }),
                ...(excludeFilters || isDatasetSelection ? {} : { viewUrn: sidebarFilters.viewUrn }),
                // Optum Search Extension - to handle exact match search
                query: excludeFilters ? '*' : updatedQuery,
                searchFlags: {
                    maxAggValues: maxAggregationCount || MAX_AGGREGATION_VALUES,
                    enableBrowseFilter: true,
                },
            },
        },
    });

    const retry = () => {
        if (refetch) refetch();
    };

    // This approach of falling back to previousData is needed to avoid a full re-mount of the sidebar entities
    const data = error ? null : (newData ?? previousData);
    const loaded = !!data || !!error;

    const entityAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === ENTITY_FILTER_NAME)
        ?.aggregations.filter((aggregation) => {
            const type = aggregation.value as EntityType;
            return DATA_CATALOG_ENTITY_TYPES.includes(type);
        })
        .sort((a, b) => {
            const nameA = registry.getCollectionName(a.value as EntityType);
            const nameB = registry.getCollectionName(b.value as EntityType);
            return nameA.localeCompare(nameB);
        });

    const environmentAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === ORIGIN_FILTER_NAME)
        ?.aggregations.filter((aggregation) => aggregation.count)
        .sort((a, b) => a.value.localeCompare(b.value));

    const platformAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === PLATFORM_FILTER_NAME)
        ?.aggregations.filter((aggregation) => aggregation.count)
        .sort((a, b) => {
            const nameA = a.entity ? registry.getDisplayName(EntityType.DataPlatform, a.entity) : a.value;
            const nameB = b.entity ? registry.getDisplayName(EntityType.DataPlatform, b.entity) : b.value;
            return nameA.localeCompare(nameB);
        });

    // Browse page enhancement - Optum specific code

    const platformInstanceAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === PLATFORM_INSTANCE_FILTER_NAME)
        ?.aggregations.filter((aggregation) => aggregation.count)
        .sort((a, b) => {
            const nameA = a.entity ? registry.getDisplayName(EntityType.DataPlatformInstance, a.entity) : a.value;
            const nameB = b.entity ? registry.getDisplayName(EntityType.DataPlatformInstance, b.entity) : b.value;
            return nameA.localeCompare(nameB);
        });

    const domainAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === DOMAINS_FILTER_NAME)
        ?.aggregations.filter((aggregation) => aggregation.count)
        ?.filter((aggregation) => {
            const domainEntity = aggregation?.entity as Domain;
            return (domainEntity?.parentDomains?.domains?.length || 0) === 0})
        .sort((a, b) => {
            const nameA = a.entity ? registry.getDisplayName(EntityType.Domain, a.entity) : a.value;
            const nameB = b.entity ? registry.getDisplayName(EntityType.Domain, b.entity) : b.value;
            return nameA.localeCompare(nameB);
        });

    const subDomainAggregations = data?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === DOMAINS_FILTER_NAME)
        ?.aggregations.filter((aggregation) => aggregation.count)
        ?.filter((aggregation) => {
            const domainEntity = aggregation?.entity as Domain;
            return (domainEntity?.parentDomains?.domains?.length || 0) > 0 &&
                   domainEntity?.parentDomains?.domains?.some((parentDomain) => parentDomain?.urn === domainUrn);
        })
        .sort((a, b) => {
            const nameA = a.entity ? registry.getDisplayName(EntityType.Domain, a.entity) : a.value;
            const nameB = b.entity ? registry.getDisplayName(EntityType.Domain, b.entity) : b.value;
            return nameA.localeCompare(nameB);
        });

    return {
        loading,
        loaded,
        error,
        entityAggregations,
        environmentAggregations,
        platformAggregations,
        platformInstanceAggregations,
        domainAggregations,
        subDomainAggregations,
        retry,
    } as const;
};

export default useAggregationsQuery;
