import {
    BookOutlined,
    DatabaseOutlined,
    DesktopOutlined,
    FileOutlined,
    FolderFilled,
    FolderOpenOutlined,
    TagOutlined,
    UserOutlined,
} from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import moment from 'moment-timezone';
import React, { useLayoutEffect, useState } from 'react';
import styled from 'styled-components';

import { IconStyleType } from '@app/entity/Entity';
import EntityRegistry from '@app/entity/EntityRegistry';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import { FACETS_TO_ENTITY_TYPES } from '@app/search/filters/constants';
import { FilterOptionType } from '@app/search/filters/types';
import {
    BROWSE_PATH_V2_FILTER_NAME,
    CONTAINER_FILTER_NAME,
    DOMAINS_FILTER_NAME,
    ENTITY_FILTER_NAME,
    ENTITY_SUB_TYPE_FILTER_NAME,
    FILTER_DELIMITER,
    GLOSSARY_TERMS_FILTER_NAME,
    LEGACY_ENTITY_FILTER_NAME,
    ORIGIN_FILTER_NAME,
    OWNERS_FILTER_NAME,
    PACKAGE_FILTER_NAME,
    PLATFORM_FILTER_NAME,
    STRUCTURED_PROPERTIES_FILTER_NAME,
    PLATFORM_INSTANCE_FILTER_NAME,
    PLATFORM_PLATFORM_INSTANCE_FILTER_NAME,
    TAGS_FILTER_NAME,
    TYPE_NAMES_FILTER_NAME,
    UNIT_SEPARATOR,
} from '@app/search/utils/constants';
import { capitalizeFirstLetterOnly } from '@app/shared/textUtil';
import { removeMarkdown } from '@src/app/entity/shared/components/styled/StripMarkdownText';
import { STRUCTURED_PROPERTY_FILTER } from '@src/app/searchV2/filters/field/fields';
import { DATE_TYPE_URN } from '@src/app/shared/constants';
import { useEntityRegistry } from '@src/app/useEntityRegistry';
import TableIcon from '@src/images/table-icon.svg?react';

import { GetAutoCompleteMultipleResultsQuery } from '@graphql/search.generated';
import {
    AggregationMetadata,
    Container,
    DataPlatform,
    DataPlatformInstance,
    Domain,
    Entity,
    EntityType,
    FacetFilterInput,
    FacetMetadata,
    GlossaryTerm,
    StructuredPropertyEntity,
} from '@types';

import DomainsIcon from '@images/domain.svg?react';

// either adds or removes selectedFilterValues to/from activeFilters for a given filterField
export function getNewFilters(filterField: string, activeFilters: FacetFilterInput[], selectedFilterValues: string[]) {
    let newFilters = activeFilters;
    if (activeFilters.find((activeFilter) => activeFilter.field === mapFilterField(filterField))) {
        newFilters = activeFilters
            .map((f) => (f.field === filterField ? { ...f, values: selectedFilterValues } : f))
            .filter((f) => !(f.values?.length === 0));
    } else {
        newFilters = [...activeFilters, { field: filterField, values: selectedFilterValues }].filter(
            (f) => !(f.values?.length === 0),
        );
    }
    return newFilters;
}

export function isFilterOptionSelected(selectedFilterOptions: FilterOptionType[], filterValue: string, entity: any) {
    const parentUrns = getParentEntities(entity as Entity)?.map((en) => en.urn);
    const parentFilterValues = filterValue.includes(FILTER_DELIMITER)
        ? filterValue.split(FILTER_DELIMITER).slice(0, -1)
        : [];
    return !!selectedFilterOptions.find(
        (option) =>
            option.value === filterValue ||
            parentFilterValues.includes(option.value) ||
            parentUrns?.includes(option.value) ||
            checkSubPackageSelected(option.value, parentUrns),
    );
}

export function checkSubPackageSelected(optionValue: string, parentUrns: string[] | undefined) {
    return parentUrns
        ?.map((parentUrn) => parentUrn.replace('urn:li:glossaryNode:Package.', ''))
        .includes(optionValue.replace('urn:li:glossaryTerm:', ''));
}

export function mapFilterField(filterField: string) {
    if (filterField === PACKAGE_FILTER_NAME) {
        return GLOSSARY_TERMS_FILTER_NAME;
    }
    return filterField;
}

export function isAnyOptionSelected(selectedFilterOptions: FilterOptionType[], filterValues?: string[]) {
    return selectedFilterOptions.some((option) => filterValues?.some((filterValue) => filterValue === option.value));
}

export function getFilterEntity(filterField: string, filterValue: string, availableFilters: FacetMetadata[] | null) {
    let newFilterField = filterField;
    let newFilterValue = filterValue;
    if (filterField === PLATFORM_PLATFORM_INSTANCE_FILTER_NAME) {
        if (newFilterValue.includes(FILTER_DELIMITER)) {
            newFilterField = PLATFORM_INSTANCE_FILTER_NAME;
            newFilterValue = filterValue.split(FILTER_DELIMITER)[1];
        } else {
            newFilterField = PLATFORM_FILTER_NAME;
        }
    }
    return (
        availableFilters
            ?.find((facet) => facet.field === newFilterField)
            ?.aggregations.find((agg) => agg.value === newFilterValue)?.entity || null
    );
}

export const PlatformIcon = styled.img<{ size?: number }>`
    max-height: ${(props) => (props.size ? props.size : 12)}px;
    width: auto;
    object-fit: contain;
    background-color: transparent;
`;

function getDataPlatformInstanceIconAndLabel(
    filterEntity: Entity | null,
    entityRegistry: EntityRegistry,
    size?: number,
) {
    let icon: React.ReactNode = null;
    let label: React.ReactNode = null;
    const logoUrl = (filterEntity as DataPlatformInstance)?.platform?.properties?.logoUrl;
    icon = logoUrl ? (
        <PlatformIcon src={logoUrl} size={size} />
    ) : (
        entityRegistry.getIcon(EntityType.DataPlatform, size || 12, IconStyleType.ACCENT, ANTD_GRAY[9])
    );
    label = (filterEntity as DataPlatformInstance).instanceId
        ? (filterEntity as DataPlatformInstance).instanceId
        : (filterEntity as DataPlatformInstance).urn;

    return { icon, label };
}

export function getLastBrowseEntryFromFilterValue(filterValue: string) {
    const browseEntries = filterValue.split(UNIT_SEPARATOR);
    return browseEntries[browseEntries.length - 1] || '';
}

function getEntitySubtypeFilterIconAndLabel(filterValue: string, entityRegistry: EntityRegistry, size?: number) {
    let icon: React.ReactNode = null;
    let label: React.ReactNode = null;

    // If this includes a delimiter, it is a subType
    if (filterValue.includes(FILTER_DELIMITER)) {
        const subType = filterValue.split(FILTER_DELIMITER)[1];
        label = capitalizeFirstLetterOnly(subType);
    } else {
        icon = entityRegistry.getIcon(filterValue as EntityType, size || 12, IconStyleType.ACCENT, ANTD_GRAY[9]);
        label = entityRegistry.getCollectionName(filterValue.toUpperCase() as EntityType);
    }

    return { icon, label };
}

function getPlatformInstanceFilterIconAndLabel(
    filterValue: string,
    entityRegistry: EntityRegistry,
    filterEntity?: Entity,
) {
    const icon: React.ReactNode = null;
    let label: React.ReactNode = null;

    if (!filterEntity) {
        return { icon, label: capitalizeFirstLetterOnly(filterValue.replaceAll('urn:li:dataPlatform:', '')) };
    }
    // If this includes a delimiter, it is a subType
    if (filterValue.includes(FILTER_DELIMITER)) {
        const platformInstance = filterValue.split(FILTER_DELIMITER)[1];
        label = entityRegistry.getDisplayName(filterEntity.type, filterEntity);
    } else {
        const platformInstance = filterValue;
        label = entityRegistry.getDisplayName(filterEntity.type, filterEntity);
    }

    return { icon, label };
}

function getFilterWithEntityIconAndLabel(
    filterValue: string,
    entityRegistry: EntityRegistry,
    filterEntity: Entity,
    size?: number,
) {
    let icon: React.ReactNode = null;
    let label: React.ReactNode = null;

    if (filterEntity.type === EntityType.DataPlatformInstance) {
        const { icon: newIcon, label: newLabel } = getDataPlatformInstanceIconAndLabel(
            filterEntity,
            entityRegistry,
            size,
        );
        icon = newIcon;
        label = newLabel;
    } else if (entityRegistry.hasEntity(filterEntity.type)) {
        icon = entityRegistry.getIcon(filterEntity.type, size || 12, IconStyleType.ACCENT);
        label = entityRegistry.getDisplayName(filterEntity.type, filterEntity);
    } else {
        label = filterValue;
    }

    return { icon, label };
}

export function getFilterIconAndLabel(
    filterField: string,
    filterValue: string,
    entityRegistry: EntityRegistry,
    filterEntity: Entity | null,
    size?: number,
    filterLabelOverride?: string | null,
    facetEntity?: Entity | null,
) {
    let icon: React.ReactNode = null;
    let label: React.ReactNode = null;

    if (filterField === ENTITY_FILTER_NAME || filterField === LEGACY_ENTITY_FILTER_NAME) {
        icon = entityRegistry.getIcon(filterValue as EntityType, size || 12, IconStyleType.ACCENT, ANTD_GRAY[9]);
        label = entityRegistry.getCollectionName(filterValue.toUpperCase() as EntityType);
    } else if (filterField === ENTITY_SUB_TYPE_FILTER_NAME) {
        const { icon: newIcon, label: newLabel } = getEntitySubtypeFilterIconAndLabel(
            filterValue,
            entityRegistry,
            size,
        );
        icon = newIcon;
        label = newLabel;
    } else if (filterField === PLATFORM_PLATFORM_INSTANCE_FILTER_NAME) {
        const { icon: newIcon, label: newLabel } = getPlatformInstanceFilterIconAndLabel(
            filterValue,
            entityRegistry,
            filterEntity || undefined,
        );
        icon = newIcon;
        label = newLabel;
    } else if (filterField === PLATFORM_FILTER_NAME) {
        const logoUrl = (filterEntity as DataPlatform)?.properties?.logoUrl;
        icon = logoUrl ? (
            <PlatformIcon src={logoUrl} size={size} />
        ) : (
            entityRegistry.getIcon(EntityType.DataPlatform, size || 12, IconStyleType.ACCENT, ANTD_GRAY[9])
        );
        label = filterEntity ? entityRegistry.getDisplayName(EntityType.DataPlatform, filterEntity) : filterValue;
    } else if (filterField === CONTAINER_FILTER_NAME) {
        // Scenario where the filter entity exists and filterField is container
        const logoUrl = (filterEntity as Container)?.platform?.properties?.logoUrl;
        icon = logoUrl ? (
            <PlatformIcon src={logoUrl} size={size} />
        ) : (
            entityRegistry.getIcon(EntityType.DataPlatform, size || 12, IconStyleType.ACCENT, ANTD_GRAY[9])
        );
        label = entityRegistry.getDisplayName(EntityType.Container, filterEntity);
    } else if (filterField === BROWSE_PATH_V2_FILTER_NAME) {
        icon = <FolderFilled size={size} color="black" />;
        label = getLastBrowseEntryFromFilterValue(filterValue);
    } else if (filterEntity) {
        const { icon: newIcon, label: newLabel } = getFilterWithEntityIconAndLabel(
            filterValue,
            entityRegistry,
            filterEntity,
            size,
        );

        icon = newIcon;
        label = newLabel;
    } else if (filterField.startsWith(STRUCTURED_PROPERTIES_FILTER_NAME)) {
        label = getStructuredPropFilterDisplayName(filterField, filterValue, facetEntity);
        icon = <Icon component={TableIcon} />;
    } else {
        label = filterValue;
    }

    if (filterLabelOverride) {
        label = filterLabelOverride;
    }

    return { icon, label };
}

export function getNumActiveFiltersForFilter(activeFilters: FacetFilterInput[], filter: FacetMetadata) {
    return activeFilters.find((f) => f.field === mapFilterField(filter.field))?.values?.length || 0;
}

export function getNumActiveFiltersForGroupOfFilters(activeFilters: FacetFilterInput[], filters: FacetMetadata[]) {
    let numActiveFilters = 0;
    filters.forEach((filter) => {
        numActiveFilters += getNumActiveFiltersForFilter(activeFilters, filter);
    });
    return numActiveFilters;
}

// combine existing aggs from search response with new aggregateAcrossEntities response
export function combineAggregations(
    filterField: string,
    originalAggs: AggregationMetadata[],
    newFacets?: FacetMetadata[] | null,
) {
    const combinedAggregations = [...originalAggs];
    if (newFacets) {
        const modifiedFacets = translateAggregations(newFacets);
        const newAggregations = modifiedFacets.find((facet) => facet.field === filterField)?.aggregations;
        newAggregations?.forEach((agg) => {
            // only add the new aggregations if it is not already in the original to avoid dupes
            if (!originalAggs.find((existingAgg) => existingAgg.value === agg.value)) {
                combinedAggregations.push(agg);
            }
        });
    }
    return combinedAggregations;
}

// filter out any aggregations with a count of 0 unless it's already selected and in activeFilters
export function filterEmptyAggregations(aggregations: AggregationMetadata[], activeFilters: FacetFilterInput[]) {
    return aggregations.filter((agg) => {
        if (agg.count === 0) {
            return activeFilters.find((activeFilter) => activeFilter.values?.includes(agg.value));
        }
        return true;
    });
}

export function sortFacets(facetA: FacetMetadata, facetB: FacetMetadata, sortedFacetFields: string[]) {
    if (sortedFacetFields.indexOf(facetA.field) === -1) return 1;
    if (sortedFacetFields.indexOf(facetB.field) === -1) return -1;
    return sortedFacetFields.indexOf(facetA.field) - sortedFacetFields.indexOf(facetB.field);
}

export function getFilterDropdownIcon(field: string) {
    if (field.startsWith(STRUCTURED_PROPERTIES_FILTER_NAME)) {
        return STRUCTURED_PROPERTY_FILTER.icon as JSX.Element;
    }
    if (field.startsWith(STRUCTURED_PROPERTIES_FILTER_NAME)) {
        return <Icon component={TableIcon} />;
    }

    switch (field) {
        case PLATFORM_FILTER_NAME:
            return <DatabaseOutlined />;
        case ENTITY_FILTER_NAME:
            return <FileOutlined />;
        case TYPE_NAMES_FILTER_NAME:
            return <FileOutlined />;
        case GLOSSARY_TERMS_FILTER_NAME:
            return <BookOutlined />;
        case TAGS_FILTER_NAME:
            return <TagOutlined />;
        case OWNERS_FILTER_NAME:
            return <UserOutlined />;
        case CONTAINER_FILTER_NAME:
            return <FolderOpenOutlined />;
        case DOMAINS_FILTER_NAME:
            return <Icon component={DomainsIcon} style={{ color: 'white' }} />;
        case ORIGIN_FILTER_NAME:
            return <DesktopOutlined />;
        default:
            return null;
    }
}

// maps aggregations and auto complete results to FilterOptionType[] and adds selected filter options if not already there
export function getFilterOptions(
    filterField: string,
    aggregations: AggregationMetadata[],
    selectedFilterOptions: FilterOptionType[],
    autoCompleteResults?: GetAutoCompleteMultipleResultsQuery,
    filterEntity?: Entity | null,
) {
    const aggregationFilterOptions = aggregations.map((agg) => ({
        field: filterField,
        displayName: getStructuredPropFilterDisplayName(filterField, agg.value, filterEntity),
        ...agg,
    }));

    const searchResults = autoCompleteResults?.autoCompleteForMultiple?.suggestions?.find((suggestion) =>
        FACETS_TO_ENTITY_TYPES[filterField]?.includes(suggestion.type),
    );
    const searchFilterOptions = searchResults?.entities
        .filter((entity) => !aggregations.find((agg) => agg.value === entity.urn))
        .map((entity) => ({ field: filterField, value: entity.urn, entity }));

    let filterOptions: FilterOptionType[] = searchFilterOptions
        ? [...aggregationFilterOptions, ...searchFilterOptions]
        : aggregationFilterOptions;

    // if a selected filter option is not in this list (because search results have changed) then insert at the beginning of the list
    selectedFilterOptions.forEach((selectedOption) => {
        if (!filterOptions.find((option) => option.value === selectedOption.value)) {
            filterOptions = [selectedOption, ...filterOptions];
        }
    });
    return filterOptions;
}

export function createNestedOptionsForPackage(
    filterOptions: FilterOptionType[],
    entityRegistry: EntityRegistry,
    filterName?: string,
) {
    const nestedOptionsMap = new Map<string, FilterOptionType[]>();
    if (filterName !== 'Package') {
        return nestedOptionsMap;
    }
    const childSubPackageOptions = filterOptions.filter(
        (filterOption) => ((filterOption.entity as GlossaryTerm).parentNodes?.nodes?.length || 0) > 2,
    );
    filterOptions
        .filter((filterOption) => ((filterOption.entity as GlossaryTerm).parentNodes?.nodes?.length || 0) <= 2)
        .forEach((filterOption) => {
            nestedOptionsMap.set(
                filterOption.value,
                childSubPackageOptions.filter((childFilter) =>
                    (childFilter.entity as GlossaryTerm).parentNodes?.nodes
                        ?.map((node) => node.urn)
                        .includes(
                            `urn:li:glossaryNode:Package.${entityRegistry.getDisplayName(EntityType.GlossaryTerm, filterOption.entity)}` ||
                                '',
                        ),
                ),
            );
        });
    return nestedOptionsMap;
}

export function filterOptionsWithSearch(
    entityRegistry: EntityRegistry,
    searchQuery: string,
    name: string,
    nestedOptions: FilterOptionType[] = [],
) {
    if (searchQuery) {
        return (
            name.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()) ||
            !!nestedOptions.find(
                (option) =>
                    option.value.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()) ||
                    (option.entity &&
                        entityRegistry
                            .getDisplayName(option.entity.type, option.entity)
                            .includes(searchQuery.toLocaleLowerCase())),
            )
        );
    }
    return true;
}

export const createBrowseV2SearchFilter = (path: Array<string>) => `${UNIT_SEPARATOR}${path.join(UNIT_SEPARATOR)}`;

export function canCreateViewFromFilters(activeFilters: FacetFilterInput[]) {
    let isValid = true;
    const nestedSubTypeFilter = activeFilters.find((f) => f.field === ENTITY_SUB_TYPE_FILTER_NAME);
    if (nestedSubTypeFilter) {
        const entityTypes = nestedSubTypeFilter.values?.filter((value) => !value.includes(FILTER_DELIMITER));
        const subTypes = nestedSubTypeFilter.values?.filter((value) => value.includes(FILTER_DELIMITER));

        if (entityTypes?.length && subTypes?.length) {
            isValid = false;
        }
    }

    const nestedPlatformFilter = activeFilters.find((f) => f.field === PLATFORM_PLATFORM_INSTANCE_FILTER_NAME);
    if (nestedPlatformFilter) {
        const platforms = nestedPlatformFilter.values?.filter((value) => !value.includes(FILTER_DELIMITER));
        const platformInstances = nestedPlatformFilter.values?.filter((value) => value.includes(FILTER_DELIMITER));

        if (platforms?.length && platformInstances?.length) {
            isValid = false;
        }
    }
    return isValid;
}

export const toDatahubOrigin = (v) => {
    if (v.toLowerCase().startsWith('prod') || v.toLowerCase().startsWith('prd')) {
        return 'Production';
    }
    return 'Non-Production';
};

export const isProdEnv = (v) => {
    if (v.toLowerCase().startsWith('prod') || v.toLowerCase().startsWith('prd')) {
        return true;
    }
    return false;
};

export const matchesOrigin = (aggValue, values) => {
    if (values?.some((value) => value.toLowerCase() === 'production') && isProdEnv(aggValue)) {
        return true;
    }
    if (values?.some((value) => value.toLowerCase() === 'non-production') && !isProdEnv(aggValue)) {
        return true;
    }
    if (values?.some((value) => value.toLowerCase() === aggValue.toLowerCase())) {
        return true;
    }
    return false;
};

export const translateAggregations = (availableFilters) => {
    let modifiedFilters = availableFilters?.filter((f) => f.field !== ORIGIN_FILTER_NAME);
    const hasEnvironmentFilter = (availableFilters?.findIndex((f) => f.field === ORIGIN_FILTER_NAME) || -1) > -1;
    if (hasEnvironmentFilter) {
        modifiedFilters = translateOriginAggregations(availableFilters, modifiedFilters);
    }

    const hasGlossaryTermFilter =
        (availableFilters?.findIndex((f) => f.field === GLOSSARY_TERMS_FILTER_NAME) || -1) > -1;
    if (hasGlossaryTermFilter) {
        modifiedFilters = translateGlossaryTermFilter(availableFilters, modifiedFilters);
    }
    return modifiedFilters;
};

export const translateGlossaryTermFilter = (availableFilters, modifiedFilters) => {
    const glossaryTermFilter = availableFilters?.find((f) => f.field === GLOSSARY_TERMS_FILTER_NAME);
    const packageAggregations = glossaryTermFilter?.aggregations?.filter((aggregation) =>
        aggregation?.entity?.parentNodes?.nodes?.map((node) => node.urn)?.includes('urn:li:glossaryNode:Package'),
    );

    if (packageAggregations.length > 0) {
        modifiedFilters?.push({
            ...glossaryTermFilter,
            field: PACKAGE_FILTER_NAME,
            displayName: 'Package',
            aggregations: packageAggregations,
        } as FacetMetadata);
    }
    return modifiedFilters;
};

export const translateOriginAggregations = (availableFilters, modifiedFilters) => {
    const originFilter = availableFilters?.find((f) => f.field === ORIGIN_FILTER_NAME);
    const prodAggregation: AggregationMetadata = {
        value: 'Production',
        count: 0,
    };
    const nonprodAggregation: AggregationMetadata = {
        value: 'Non-Production',
        count: 0,
    };
    availableFilters?.forEach((f) => {
        if (f.field === ORIGIN_FILTER_NAME) {
            f.aggregations.forEach(({ value, count }) => {
                if (isProdEnv(value)) {
                    prodAggregation.count += count;
                } else {
                    nonprodAggregation.count += count;
                }
            });
        }
    });
    const newAggregation: AggregationMetadata[] = [];
    if (prodAggregation.count > 0) {
        newAggregation.push(prodAggregation);
    }
    if (nonprodAggregation.count > 0) {
        newAggregation.push(nonprodAggregation);
    }
    modifiedFilters?.push({
        ...originFilter,
        aggregations: newAggregation,
    } as FacetMetadata);
    return modifiedFilters;
};
export function getParentEntities(entity: Entity, excludePackage?: boolean): Entity[] | null {
    if (!entity) {
        return null;
    }
    if (entity.type === EntityType.GlossaryTerm) {
        if (
            excludePackage &&
            (entity as GlossaryTerm).parentNodes?.nodes
                ?.map((node) => node.urn)
                ?.includes('urn:li:glossaryNode:Package')
        ) {
            return [];
        }
        return (entity as GlossaryTerm).parentNodes?.nodes || [];
    }
    if (entity.type === EntityType.Domain) {
        return (entity as Domain).parentDomains?.domains || [];
    }
    if (entity.type === EntityType.Container) {
        return (entity as Container).parentContainers?.containers || [];
    }
    return null;
}

/**
 * Utility function to get the dimensions of a DOM element.
 * @param {React.MutableRefObject<HTMLElement | null>} ref - Reference to the DOM element.
 * @returns {Object} - Object containing width and height of the element.
 */
export function useElementDimensions(ref) {
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

    useLayoutEffect(() => {
        const updateDimensions = () => {
            if (ref.current) {
                setDimensions({
                    width: ref.current.offsetWidth,
                    height: ref.current.offsetHeight,
                });
            }
        };

        updateDimensions();
    }, [ref]);

    return dimensions;
}

export function getStructuredPropFilterDisplayName(field: string, value: string, entity?: Entity | null) {
    const isStructuredPropertyValue = field.startsWith('structuredProperties.');
    if (!isStructuredPropertyValue) return undefined;

    // check for structured prop entity values
    if (value.startsWith('urn:li:')) {
        // this value is an urn, handle entity display names elsewhere
        return undefined;
    }

    // check for structured prop date values
    if (entity && (entity as StructuredPropertyEntity).definition?.valueType?.urn === DATE_TYPE_URN) {
        return moment(parseInt(value, 10)).tz('GMT').format('MM/DD/YYYY').toString();
    }

    // check for structured prop number values
    if (!Number.isNaN(parseFloat(value))) {
        return parseFloat(value).toString();
    }

    return removeMarkdown(value);
}

export function useFilterDisplayName(filter: FacetMetadata, predicateDisplayName?: string) {
    const entityRegistry = useEntityRegistry();

    if (filter.entity) {
        return entityRegistry.getDisplayName(filter.entity.type, filter.entity);
    }

    return predicateDisplayName || filter.displayName || filter.field;
}

export function getIsDateRangeFilter(field: FacetMetadata) {
    if (field.entity && field.entity.type === EntityType.StructuredProperty) {
        return (field.entity as StructuredPropertyEntity).definition?.valueType?.urn === DATE_TYPE_URN;
    }
    return false;
}
