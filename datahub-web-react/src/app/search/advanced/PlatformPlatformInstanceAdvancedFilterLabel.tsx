import React, { useMemo } from 'react';
import styled from 'styled-components';
import { FILTER_DELIMITER } from '../utils/constants';
import { useEntityRegistry } from '../../useEntityRegistry';
import { FacetMetadata, FacetFilterInput } from '../../../types.generated';
import { ANTD_GRAY } from '../../entity/shared/constants';
import AdvancedFilterCloseButton from './AdvancedFilterCloseButton';
import { FilterContainer } from './styles';
import { getFilterIconAndLabel } from '../filters/utils';


const FilterFieldLabel = styled.span`
    font-weight: 600;
    margin-right: 4px;
`;

const FilterWrapper = styled.span`
    padding: 2px 4px;
    display: flex;
    align-items: center;
`;

const FilterValuesWrapper = styled.div`
    color: ${ANTD_GRAY[9]};
    margin: 4px;
`;

const ConditionWrapper = styled.div`
    padding: 0 7px;
    border-radius: 5px;
    height: 24px;
    display: flex;
    align-items: center;
    color: ${ANTD_GRAY[9]};
    background: ${ANTD_GRAY[2]};
`;

function getPlatformToPlatformInstance(nestedPlatformInstances?: string[]): { [key: string]: string[] } {
    const platformToPlatformInstances = {};
    nestedPlatformInstances?.forEach((nestedSubType) => {
        const [platform, platformInstance] = nestedSubType.split(FILTER_DELIMITER);
        platformToPlatformInstances[platform] = [...(platformToPlatformInstances[platform] || []), platformInstance];
    });
    return platformToPlatformInstances;
}

interface Props {
    facets: FacetMetadata[];
    filter: FacetFilterInput;
    isCompact: boolean;
    disabled: boolean;
    onClose: () => void;
}

export default function PlatformPlatformInstanceAdvancedFilterLabel({ facets, filter, isCompact, disabled, onClose }: Props) {
    const entityRegistry = useEntityRegistry();
    const platforms = useMemo(
        () => filter.values?.filter((value) => !value.includes(FILTER_DELIMITER)),
        [filter.values],
    );
    const nestedPlatformInstances = useMemo(
        () => filter.values?.filter((value) => value.includes(FILTER_DELIMITER)),
        [filter.values],
    );
    const platformToPlatformInstances = useMemo(() => getPlatformToPlatformInstance(nestedPlatformInstances), [nestedPlatformInstances]);

    const getLabel = (filterValue) => {
        let matchedAggregation;
        let matchedPlatform;
        facets?.forEach((facet) => {
            matchedAggregation = facet?.aggregations?.find((aggregation) => aggregation.value.endsWith(filterValue));
            matchedPlatform = 
                facet?.aggregations?.find((aggregation) => (aggregation?.entity as any)?.platform?.urn === filterValue);
        });
        const { label } = getFilterIconAndLabel(
            filter.field,
            filterValue,
            entityRegistry,
            matchedAggregation?.entity || (matchedPlatform?.entity as any)?.platform || null,
            12,
        );
        return label;
    }
    return (
        <FilterContainer isCompact={isCompact} isDisabled>
            <FilterWrapper>
                {platforms && platforms.length > 0 && (
                    <>
                        <FilterFieldLabel>Platform</FilterFieldLabel>
                        <ConditionWrapper>is any of</ConditionWrapper>
                        <FilterValuesWrapper>
                            {platforms?.map((platform, index) => (
                                <>
                                    {getLabel(platform)}
                                    {index !== platforms.length - 1 && ', '}
                                </>
                            ))}
                        </FilterValuesWrapper>
                    </>
                )}
                {Object.entries(platformToPlatformInstances).map(([platform, platformInstances]) => (
                    <>
                        <FilterFieldLabel>Platform</FilterFieldLabel>
                        <ConditionWrapper>is</ConditionWrapper>
                        <FilterValuesWrapper>
                            {getLabel(platform)}
                        </FilterValuesWrapper>
                        <FilterFieldLabel>Platform Instance</FilterFieldLabel>
                        <ConditionWrapper>is any of</ConditionWrapper>
                        <FilterValuesWrapper>
                            {platformInstances.map((v, index) => (
                                <>
                                    {getLabel(v)}
                                    {index !== platformInstances.length - 1 && ', '}
                                </>
                            ))}
                        </FilterValuesWrapper>
                    </>
                ))}
                {!disabled && <AdvancedFilterCloseButton onClose={onClose} />}
            </FilterWrapper>
        </FilterContainer>
    );
}
