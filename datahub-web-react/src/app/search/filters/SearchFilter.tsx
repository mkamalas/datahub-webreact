import React, { useEffect } from 'react';

import EntityTypeFilter from '@app/search/filters/EntityTypeFilter/EntityTypeFilter';
import SearchFilterView from '@app/search/filters/SearchFilterView';
import useSearchFilterDropdown from '@app/search/filters/useSearchFilterDropdown';
import { getFilterDropdownIcon, useFilterDisplayName } from '@app/search/filters/utils';
import { DOMAINS_FILTER_NAME, ENTITY_FILTER_NAME, PLATFORM_FILTER_NAME } from '@app/search/utils/constants';
import DomainFilter from './DomainFilter/DomainFilter';
import { FacetFilterInput, FacetMetadata } from '@types';
import PlatformFilter from './PlatformFilter/PlatformFilter';

interface Props {
    filter: FacetMetadata;
    activeFilters: FacetFilterInput[];
    onChangeFilters: (newFilters: FacetFilterInput[]) => void;
    hideType?: boolean;
}

export default function SearchFilter({ filter, activeFilters, onChangeFilters, hideType }: Props) {
    const {
        isMenuOpen,
        updateIsMenuOpen,
        updateFilters,
        filterOptions,
        numActiveFilters,
        areFiltersLoading,
        searchQuery,
        updateSearchQuery,
        manuallyUpdateFilters,
    } = useSearchFilterDropdown({
        filter,
        activeFilters,
        onChangeFilters,
    });
    const filterIcon = getFilterDropdownIcon(filter.field);
    const displayName = useFilterDisplayName(filter);

    if (filter.field === ENTITY_FILTER_NAME) {
        if (hideType) {
            return <></>;
        }
            return <EntityTypeFilter filter={filter} activeFilters={activeFilters} onChangeFilters={onChangeFilters} />;

    }

    if (filter.field === PLATFORM_FILTER_NAME) {
        return <PlatformFilter filter={filter} activeFilters={activeFilters} onChangeFilters={onChangeFilters} />;
    }

    if (filter.field === DOMAINS_FILTER_NAME) {
        return <DomainFilter filter={filter} activeFilters={activeFilters} onChangeFilters={onChangeFilters} />;
    }

    useEffect(() => {
        updateIsMenuOpen(false);
    }, [activeFilters])

    return (
        <SearchFilterView
            filterOptions={filterOptions}
            isMenuOpen={isMenuOpen}
            numActiveFilters={numActiveFilters}
            filterIcon={filterIcon}
            displayName={displayName || ''}
            searchQuery={searchQuery}
            loading={areFiltersLoading}
            updateIsMenuOpen={updateIsMenuOpen}
            setSearchQuery={updateSearchQuery}
            updateFilters={updateFilters}
            filter={filter}
            manuallyUpdateFilters={manuallyUpdateFilters}
        />
    );
}
