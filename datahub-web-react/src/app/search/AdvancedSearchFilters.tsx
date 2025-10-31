import * as React from 'react';
import styled from 'styled-components';

import { ANTD_GRAY } from '@app/entity/shared/constants';
import { AdvancedFilterSelectValueModal } from '@app/search/AdvancedFilterSelectValueModal';
import { AdvancedSearchAddFilterSelect } from '@app/search/AdvancedSearchAddFilterSelect';
import { AdvancedSearchFilter } from '@app/search/AdvancedSearchFilter';
import { AdvancedSearchFilterOverallUnionTypeSelect } from '@app/search/AdvancedSearchFilterOverallUnionTypeSelect';
import useAdvancedSearchSelectFilters from '@app/search/useAdvancedSearchSelectFilters';
import {
    PLATFORM_FILTER_NAME,
    PLATFORM_PLATFORM_INSTANCE_FILTER_NAME,
    PLATFORM_INSTANCE_FILTER_NAME,
    UnionType
} from '@app/search/utils/constants';

import { FacetFilterInput, FacetMetadata } from '@types';

const AnyAllSection = styled.div`
    font-family: "Enterprise Sans VF";
    padding: 6px;
    color: ${ANTD_GRAY[8]};
`;

const EmptyStateSection = styled.div`
    font-family: "Enterprise Sans VF";
    border-radius: 5px;
    background-color: ${ANTD_GRAY[2]};
    padding: 22px;
    margin-top: 10px;
`;

const AdvancedSearchFiltersGroup = styled.div`
    font-family: "Enterprise Sans VF";
    display: flex;
    flex-wrap: wrap;
`;

export enum LayoutDirection {
    Horizontal = 'horizontal',
    Vertical = 'vertical',
}

interface Props {
    hiddenFilters?: string[];
    selectedFilters: Array<FacetFilterInput>;
    facets: Array<FacetMetadata>;
    onFilterSelect: (newFilters: Array<FacetFilterInput>) => void;
    onChangeUnionType: (unionType: UnionType) => void;
    unionType?: UnionType;
    loading: boolean;
    direction?: LayoutDirection;
    disabled?: boolean;
}

export const AdvancedSearchFilters = ({
    unionType = UnionType.AND,
    hiddenFilters,
    facets,
    selectedFilters,
    onFilterSelect,
    onChangeUnionType,
    loading,
    direction = LayoutDirection.Vertical,
    disabled = false,
}: Props) => {
    const { filterField, setFilterField, onFilterFieldSelect, onSelectValueFromModal } = useAdvancedSearchSelectFilters(
        { selectedFilters, onFilterSelect },
    );

    const getFacets = (facets, filter) => {
        let newFilterFields = [filter.field];
        if (filter.field === PLATFORM_PLATFORM_INSTANCE_FILTER_NAME) {
            newFilterFields = [PLATFORM_INSTANCE_FILTER_NAME, PLATFORM_FILTER_NAME];
        }
        let facetsNew = facets.filter((facet) => newFilterFields.includes(facet.field));
        if (facetsNew.length === 0) {
            facetsNew = [facets.at(0)];
        }
        return facetsNew;
    }

    return (
        <>
            {!disabled && (
                <AdvancedSearchAddFilterSelect
                    hiddenFilters={hiddenFilters}
                    selectedFilters={selectedFilters}
                    onFilterFieldSelect={onFilterFieldSelect}
                />
            )}
            <AdvancedSearchFiltersGroup>
                {selectedFilters.map((filter) => (
                    <AdvancedSearchFilter
                        key={`${filter.field}-${filter.condition}-${filter.negated}-${filter.values}-${filter.value}`}
                        facets={getFacets(facets,filter)}
                        loading={loading}
                        filter={filter}
                        onClose={() => {
                            onFilterSelect(selectedFilters.filter((f) => f !== filter));
                        }}
                        onUpdate={(newValue) => {
                            onFilterSelect(
                                selectedFilters.map((f) => {
                                    if (f === filter) {
                                        return newValue;
                                    }
                                    return f;
                                }),
                            );
                        }}
                        disabled={disabled}
                    />
                ))}
            </AdvancedSearchFiltersGroup>
            {filterField && (
                <AdvancedFilterSelectValueModal
                    facet={facets.find((facet) => facet.field === filterField) || null}
                    onCloseModal={() => setFilterField(null)}
                    filterField={filterField}
                    onSelect={onSelectValueFromModal}
                />
            )}
            {selectedFilters?.length >= 2 && (
                <AnyAllSection>
                    Show results that match{' '}
                    <AdvancedSearchFilterOverallUnionTypeSelect
                        unionType={unionType}
                        onUpdate={(newValue) => onChangeUnionType(newValue)}
                        disabled={disabled}
                    />
                </AnyAllSection>
            )}
            {selectedFilters?.length === 0 && direction === LayoutDirection.Vertical && (
                <EmptyStateSection>No filters applied.</EmptyStateSection>
            )}
        </>
    );
};
