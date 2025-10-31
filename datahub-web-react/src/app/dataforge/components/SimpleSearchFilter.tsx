import { DownOutlined, UpOutlined } from '@ant-design/icons';
import { Button, Select, Checkbox } from 'antd';
import { CheckboxChangeEvent } from 'antd/lib/checkbox';
import * as React from 'react';
import { useState } from 'react';
import styled from 'styled-components';
import { EntityType, FacetFilterInput, FacetMetadata, GlossaryTerm } from '../../../types.generated';
import { SearchFilterLabel } from '../../search/SearchFilterLabel';
import { TRUNCATED_FILTER_LENGTH } from '../../search/utils/constants';
import { useEntityRegistry } from '../../useEntityRegistry';

const GRAPH_DEGREE_FILTER_FIELD = 'degree';
const isGraphDegreeFilter = (field: string) => {
    return GRAPH_DEGREE_FILTER_FIELD === field;
};

type Props = {
    facet: FacetMetadata;
    selectedFilters: Array<FacetFilterInput>;
    onFilterSelect: (selected: boolean, field: string, value: string) => void;
    defaultDisplayFilters: boolean;
    askIDList: Array<string>;
    setAskIdList: (askIdList: Array<string>) => void;
    tagList: Array<string>;
    setTagList: (tagList: Array<string>) => void;
};

const SearchFilterWrapper = styled.div`
    padding: 0 25px 15px 25px;
`;
const Title = styled.div`
    align-items: center;
    font-weight: bold;
    margin-bottom: 10px;
    display: flex;
    justify-content: space-between;
    cursor: pointer;
    color: '#5A7587',
    font-family: 'Helvetica',
    font-size: '14px',
`;
const CheckBox = styled(Checkbox)`
    margin: 5px 0;
`;

const ExpandButton = styled(Button)`
    &&& {
        padding: 4px;
        font-size: 12px;
    }
`;

const StyledUpOutlined = styled(UpOutlined)`
    font-size: 10px;
`;
const StyledDownOutlined = styled(DownOutlined)`
    font-size: 10px;
`;

export const SimpleSearchFilter = ({
    facet,
    selectedFilters,
    onFilterSelect,
    defaultDisplayFilters,
    askIDList,
    setAskIdList,
    tagList,
    setTagList,
}: Props) => {
    const [areFiltersVisible, setAreFiltersVisible] = useState(defaultDisplayFilters);
    const [expanded, setExpanded] = useState(false);
    const toDatahubOrigin = (v) => {
        if (v.toLowerCase().startsWith('prod') || v.toLowerCase().startsWith('prd')) {
            return 'Production';
        }
        return 'Non-Production';
    };
    const isFacetSelected = (field, value) => {
        if (field === 'origin') {
            return (
                selectedFilters.find(
                    (f) => f.field === field && f.values?.some((v) => toDatahubOrigin(v) === value),
                ) !== undefined
            );
        }
        return selectedFilters.find((f) => f.field === field && f.values?.includes(value)) !== undefined;
    };
    // Aggregations filtered for count > 0 or selected = true
    const filteredAggregations = facet.aggregations.filter(
        (agg) => agg.count > 0 || isFacetSelected(facet.field, agg.value) || isGraphDegreeFilter(facet.field),
    );
    const shouldTruncate = filteredAggregations.length > TRUNCATED_FILTER_LENGTH;
    const entityRegistry = useEntityRegistry();

    const FilterRender = () => {
        if (facet.field === 'askID') {
            return (
                <Select
                    showArrow
                    className="ForgeSelect"
                    style={{ width: '300px' }}
                    mode="multiple"
                    options={facet.aggregations.map((agg) => {
                        return {
                            value: agg?.entity?.urn || '',
                            label: `${entityRegistry.getDisplayName(
                                EntityType.GlossaryTerm,
                                agg.entity as GlossaryTerm,
                            )} (${agg.count === 10000 ? '10000+' : agg.count})`,
                        };
                    })}
                    value={askIDList}
                    onChange={(newValue) => {
                        setAskIdList(newValue);
                    }}
                    onBlur={() => {
                        onFilterSelect(true, 'askID', askIDList.join(','));
                    }}
                    onDeselect={(value) => {
                        onFilterSelect(true, 'askID', askIDList.filter((ask) => ask !== value).join(','));
                    }}
                />
            );
        }
        if (facet.field === 'tags') {
            return (
                <Select
                    showArrow
                    className="ForgeSelect"
                    style={{ width: '300px' }}
                    mode="multiple"
                    options={facet.aggregations.map((agg) => {
                        return {
                            label: `${agg.value.replaceAll('urn:li:tag:', '')} (${
                                agg.count === 10000 ? '10000+' : agg.count
                            })`,
                            value: agg.value,
                        };
                    })}
                    value={tagList}
                    onChange={(newValue) => {
                        setTagList(newValue);
                    }}
                    onBlur={() => {
                        onFilterSelect(true, 'tags', tagList.join(','));
                    }}
                    onDeselect={(value) => {
                        onFilterSelect(true, 'tags', tagList.filter((tag) => tag !== value).join(','));
                    }}
                />
            );
        }
        return (
            <>
                {facet.aggregations
                    .filter(
                        (agg) =>
                            agg.count > 0 ||
                            isFacetSelected(facet.field, agg.value) ||
                            isGraphDegreeFilter(facet.field),
                    )
                    .map((aggregation, i) => {
                        if (i >= TRUNCATED_FILTER_LENGTH && !expanded) {
                            return null;
                        }
                        return (
                            <span key={`${facet.field}-${aggregation.value}`}>
                                <CheckBox
                                    data-testid={`facet-${facet.field}-${aggregation.value}`}
                                    checked={isFacetSelected(facet.field, aggregation.value)}
                                    onChange={(e: CheckboxChangeEvent) =>
                                        onFilterSelect(e.target.checked, facet.field, aggregation.value)
                                    }
                                >
                                    <SearchFilterLabel
                                        field={facet.field}
                                        value={aggregation.value}
                                        entity={aggregation.entity}
                                        count={aggregation.count}
                                    />
                                </CheckBox>
                                <br />
                            </span>
                        );
                    })}
                {shouldTruncate && (
                    <ExpandButton type="text" onClick={() => setExpanded(!expanded)}>
                        {expanded ? '- Less' : '+ More'}
                    </ExpandButton>
                )}
            </>
        );
    };
    return (
        <SearchFilterWrapper key={facet.field}>
            <Title onClick={() => setAreFiltersVisible((prevState) => !prevState)}>
                {facet?.displayName}
                {areFiltersVisible ? (
                    <StyledUpOutlined />
                ) : (
                    <StyledDownOutlined data-testid={`expand-facet-${facet.field}`} />
                )}
            </Title>
            {areFiltersVisible && FilterRender()}
        </SearchFilterWrapper>
    );
};
