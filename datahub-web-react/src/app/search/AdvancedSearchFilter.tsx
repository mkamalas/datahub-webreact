import React, { useState } from 'react';
import styled from 'styled-components';

import { ANTD_GRAY } from '@app/entity/shared/constants';
import { AdvancedFilterSelectValueModal } from '@app/search/AdvancedFilterSelectValueModal';
import { AdvancedSearchFilterConditionSelect } from '@app/search/AdvancedSearchFilterConditionSelect';
import { AdvancedSearchFilterValuesSection } from '@app/search/AdvancedSearchFilterValuesSection';
import AdvancedFilterCloseButton from '@app/search/advanced/AdvancedFilterCloseButton';
import EntitySubTypeAdvancedFilterLabel from '@app/search/advanced/EntitySubTypeAdvancedFilterLabel';
import { FilterContainer } from '@app/search/advanced/styles';
import { ENTITY_SUB_TYPE_FILTER_NAME, FIELD_TO_LABEL, PLATFORM_PLATFORM_INSTANCE_FILTER_NAME } from '@app/search/utils/constants';

import { FacetFilterInput, FacetMetadata } from '@types';
import PlatformPlatformInstanceAdvancedFilterLabel from './advanced/PlatformPlatformInstanceAdvancedFilterLabel';

type Props = {
    facets: FacetMetadata[];
    filter: FacetFilterInput;
    onClose: () => void;
    onUpdate: (newValue: FacetFilterInput) => void;
    loading: boolean;
    isCompact?: boolean;
    disabled?: boolean;
};

const FieldFilterSection = styled.span<{ isCompact: boolean }>`
    color: ${ANTD_GRAY[9]};
    padding: ${(props) => (props.isCompact ? '2px 4px' : '4px')};
    display: flex;
    justify-content: space-between;

    ${(props) =>
        props.isCompact &&
        `
        display: flex;
        align-items: center;
    `}
`;

const FieldFilterSelect = styled.span<{ isCompact: boolean }>`
    padding-right: ${(props) => (props.isCompact ? '0' : '8px;')};
`;

const FilterFieldLabel = styled.span`
    font-weight: 600;
    margin-right: 4px;
`;

export const AdvancedSearchFilter = ({
    facets,
    filter,
    onClose,
    onUpdate,
    loading,
    isCompact = false,
    disabled = false,
}: Props) => {
    const [isEditing, setIsEditing] = useState(false);

    if (filter.field === ENTITY_SUB_TYPE_FILTER_NAME) {
        return (
            <EntitySubTypeAdvancedFilterLabel
                filter={filter}
                disabled={disabled}
                isCompact={isCompact}
                onClose={onClose}
            />
        );
    }

    if (filter.field === PLATFORM_PLATFORM_INSTANCE_FILTER_NAME) {
        return (
            <PlatformPlatformInstanceAdvancedFilterLabel
                filter={filter}
                facets={facets}
                disabled={disabled}
                isCompact={isCompact}
                onClose={onClose}
            />
        );
    }

    return (
        <>
            <FilterContainer
                onClick={() => {
                    setIsEditing(!isEditing);
                }}
                isCompact={isCompact}
            >
                <FieldFilterSection isCompact={isCompact}>
                    <FieldFilterSelect isCompact={isCompact}>
                        <FilterFieldLabel>{FIELD_TO_LABEL[filter.field]} </FilterFieldLabel>
                        <AdvancedSearchFilterConditionSelect filter={filter} onUpdate={onUpdate} />
                    </FieldFilterSelect>
                    {!loading && isCompact && facets.length > 0 && (
                        // @ts-ignore
                        <AdvancedSearchFilterValuesSection filter={filter} facet={facets.at(0)} isCompact />
                    )}
                    {!disabled && <AdvancedFilterCloseButton onClose={onClose} />}
                </FieldFilterSection>
                {!loading && !isCompact && facets.length > 0 &&  (
                    // @ts-ignore
                    <AdvancedSearchFilterValuesSection filter={filter} facet={facets.at(0)} />
                )}
            </FilterContainer>
            {!disabled && isEditing && facets.length > 0 && !!facets.at(0) && (
                <AdvancedFilterSelectValueModal
                    facet={facets.at(0)}
                    onCloseModal={() => setIsEditing(false)}
                    filterField={filter.field}
                    onSelect={(values) => {
                        const newFilter: FacetFilterInput = {
                            field: filter.field,
                            values: values as string[],
                            condition: filter.condition,
                            negated: filter.negated,
                        };
                        onUpdate(newFilter);
                    }}
                    initialValues={filter.values || []}
                />
            )}
        </>
    );
};
