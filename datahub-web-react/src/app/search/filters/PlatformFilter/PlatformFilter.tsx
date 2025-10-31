import React, { useEffect, useState } from 'react';
import { FacetFilterInput, FacetMetadata } from '../../../../types.generated';
import { useAggregateAcrossEntitiesLazyQuery } from '../../../../graphql/search.generated';
import useGetSearchQueryInputs from '../../useGetSearchQueryInputs';
import {
    PLATFORM_FILTER_NAME,
    PLATFORM_INSTANCE_FILTER_FIELDS,
    PLATFORM_PLATFORM_INSTANCE_FILTER_NAME,
} from '../../utils/constants';
import { getFilterDropdownIcon, getNewFilters } from '../utils';
import { FilterOptionType } from '../types';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { getInitialSelectedOptions, getDisplayedFilterOptions, getNumActiveFilters } from './platformFilterUtils';
import SearchFilterView from '../SearchFilterView';

interface Props {
    filter: FacetMetadata;
    activeFilters: FacetFilterInput[];
    onChangeFilters: (newFilters: FacetFilterInput[]) => void;
}

export default function PlatformFilter({ filter, activeFilters, onChangeFilters }: Props) {
    const entityRegistry = useEntityRegistry();
    const [selectedFilterOptions, setSelectedFilterOptions] = useState<FilterOptionType[]>([]);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { query, orFilters, viewUrn } = useGetSearchQueryInputs(PLATFORM_INSTANCE_FILTER_FIELDS);
    const [aggregateAcrossEntities, { data, loading }] = useAggregateAcrossEntitiesLazyQuery();

    useEffect(() => {
        setSelectedFilterOptions(getInitialSelectedOptions(activeFilters, data));
    }, [activeFilters, data]);

    function updateIsMenuOpen(isOpen: boolean) {
        setIsMenuOpen(isOpen);
        setSearchQuery('');

        if (isOpen) {
            aggregateAcrossEntities({
                variables: {
                    input: {
                        query,
                        orFilters,
                        viewUrn,
                        facets: [PLATFORM_PLATFORM_INSTANCE_FILTER_NAME, PLATFORM_FILTER_NAME],
                        searchFlags: {
                            maxAggValues: 200,
                            enableBrowseFilter: true,
                        },
                    },
                },
            });
        }
    }

    function updateFilters() {
        onChangeFilters(
            getNewFilters(
                PLATFORM_PLATFORM_INSTANCE_FILTER_NAME,
                activeFilters,
                selectedFilterOptions.map((f) => f.value),
            ),
        );
        setIsMenuOpen(false);
    }

    const filterOptions = getDisplayedFilterOptions(
        selectedFilterOptions,
        entityRegistry,
        setSelectedFilterOptions,
        searchQuery,
        data,
    );
    const numActiveFilters = getNumActiveFilters(activeFilters);
    const filterIcon = getFilterDropdownIcon(filter.field);

    return (
        <SearchFilterView
            filterOptions={filterOptions}
            isMenuOpen={isMenuOpen}
            numActiveFilters={numActiveFilters}
            filterIcon={filterIcon}
            displayName={filter.displayName || ''}
            searchQuery={searchQuery}
            loading={loading}
            updateIsMenuOpen={updateIsMenuOpen}
            setSearchQuery={setSearchQuery}
            updateFilters={updateFilters}
        />
    );
}
