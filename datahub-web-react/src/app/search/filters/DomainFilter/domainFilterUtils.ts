import { AggregateAcrossEntitiesQuery } from '../../../../graphql/search.generated';
import { AggregationMetadata, FacetFilterInput, FacetMetadata, GlossaryTerm, Domain } from '../../../../types.generated';
import EntityRegistry from '../../../entity/EntityRegistry';
import {
    DOMAINS_FILTER_NAME,
} from '../../utils/constants';
import { mapFilterOption } from '../mapFilterOption';
import { FilterOptionType } from '../types';
import { filterOptionsWithSearch, getFilterIconAndLabel, getFilterOptions } from '../utils';

export function getInitialSelectedOptionsFromAggregations(
    aggregations: AggregationMetadata[],
    activeFilterValues: string[],
    initialSelectedOptions: FilterOptionType[],
) {
    return aggregations
        .filter((agg) => activeFilterValues?.includes(agg.value))
        .filter((agg) => !initialSelectedOptions?.find((initialFilter) => initialFilter.value === agg.value)) // make sure we don't have duplicates
        .map((agg) => ({
            field: DOMAINS_FILTER_NAME,
            value: agg.value,
            entity: agg.entity,
            count: agg.count,
        }));
}

export function getInitialSelectedOptions(activeFilters: FacetFilterInput[], data?: AggregateAcrossEntitiesQuery) {
    let initialSelectedOptions: FilterOptionType[] = [];
    const activeFilterValues = activeFilters.find((f) => DOMAINS_FILTER_NAME.includes(f.field))?.values;
    data?.aggregateAcrossEntities?.facets?.forEach((facet) => {
        if (DOMAINS_FILTER_NAME.includes(facet.field)) {
            initialSelectedOptions = [
                ...initialSelectedOptions,
                ...getInitialSelectedOptionsFromAggregations(
                    facet.aggregations,
                    activeFilterValues || [],
                    initialSelectedOptions,
                ),
            ];
        }
    });

    return initialSelectedOptions;
}

function addAggregationIfNotPresent(aggregations: AggregationMetadata[], facet: FacetMetadata) {
    facet.aggregations.forEach((agg) => {
        if (!aggregations.find((a) => a.value === agg.value)) {
            aggregations.push(agg);
        }
    });
}

function getAggregationsForFilterOptions(data?: AggregateAcrossEntitiesQuery) {
    const aggregations: AggregationMetadata[] = [];
    data?.aggregateAcrossEntities?.facets?.forEach((facet) => {
        if (facet.field === DOMAINS_FILTER_NAME) {
            addAggregationIfNotPresent(aggregations, facet);
        }
    });
    return aggregations;
}

function filterNestedOptions(nestedOption: FilterOptionType, entityRegistry: EntityRegistry, searchQuery: string) {
    const { label } = getFilterIconAndLabel(DOMAINS_FILTER_NAME, nestedOption.value, entityRegistry, null);
    return filterOptionsWithSearch(entityRegistry, searchQuery, (label as string) || '');
}

// transforms options to be displayed and filters them based in the search input the user types in
export function getDisplayedFilterOptions(
    selectedFilterOptions: FilterOptionType[],
    entityRegistry: EntityRegistry,
    setSelectedFilterOptions: (values: FilterOptionType[]) => void,
    searchQuery: string,
    data?: AggregateAcrossEntitiesQuery,
) {
    const aggregations = getAggregationsForFilterOptions(data);

    // map aggregations to filter options, removing nested options, and placing nested options under top level options
    const filterOptions = getFilterOptions(DOMAINS_FILTER_NAME, aggregations, selectedFilterOptions, [] as any)
        .filter((option) => ((option.entity as Domain)?.parentDomains?.count || 0) === 0) // remove nested options
        .map((filterOption) => {
            const nestedOptions = aggregations
                .filter(
                    (option) => ((option.entity as Domain)?.parentDomains?.domains?.map((domain) => domain.urn).includes(filterOption.value)),
                )
                .map((option) => ({ field: DOMAINS_FILTER_NAME, ...option }))
                .filter((o) => filterNestedOptions(o, entityRegistry, searchQuery));
            return mapFilterOption({
                filterOption,
                entityRegistry,
                selectedFilterOptions,
                setSelectedFilterOptions,
                nestedOptions,
            });
        })
        .filter((option) => filterOptionsWithSearch(entityRegistry, searchQuery, option.displayName as string, option.nestedOptions));

    return filterOptions;
}


export function getNumActiveFilters(activeFilters: FacetFilterInput[]) {
    const activeFilterValues = new Set(
        activeFilters.filter((f) => DOMAINS_FILTER_NAME === f.field).map((f) => f.values),
    );
    return activeFilterValues.size;
}
