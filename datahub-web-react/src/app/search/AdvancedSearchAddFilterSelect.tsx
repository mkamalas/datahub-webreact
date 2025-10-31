import { PlusOutlined } from '@ant-design/icons';
import { Select } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

import { DATASET_FILTER_EDITED_NAME, DATASET_FILTER_NAME, DEGREE_FILTER_NAME, FIELD_TO_LABEL, ORDERED_FIELDS } from '@app/search/utils/constants';
import { useEffect, useState } from 'react';

import { FacetFilterInput } from '@types';
import { useGetGlobalSettingsInfoQuery } from '@graphql/app.generated';

const StyledPlus = styled(PlusOutlined)`
    margin-right: 6px;
`;

interface Props {
    hiddenFilters?: string[] | undefined;
    selectedFilters: Array<FacetFilterInput>;
    onFilterFieldSelect: (value) => void;
    isCompact?: boolean;
}

const { Option } = Select;

export const AdvancedSearchAddFilterSelect = ({ hiddenFilters, selectedFilters, onFilterFieldSelect, isCompact }: Props) => {
    const selectStyle = {
        padding: isCompact ? 3 : 6,
        fontWeight: 500,
        width: 'auto',
        paddingTop: isCompact ? 0 : undefined,
        paddingBottom: isCompact ? 0 : undefined,
    };

    const {
        loading: globalSettingsLoading,
        data: globalSettingsData,
        error: globalSettingsError,
    } = useGetGlobalSettingsInfoQuery();

    const [enableDatasetNameAdvancedSearch, setEnableDatasetNameAdvancedSearch] = useState(false);
    useEffect(() => {
        if (!globalSettingsLoading && !globalSettingsError) {
            setEnableDatasetNameAdvancedSearch(globalSettingsData?.globalSettingsInfo?.enableDatasetNameAdvancedSearch || true);
        }
    }, [globalSettingsData, globalSettingsLoading, globalSettingsError]);

    // Hidden filters addition
    /**
    If we have hidden filters, additional to removing them from the display, we want to find any subnested filters
    from the ORDERED_FIELDS (ex: 'platform' and 'platformInstance' related subtype 'platform␞platformInstance')
    Here we push those nested subtypes to the hiddenFilters array to be filtered out from the display.
    */
    if (hiddenFilters) {
        ORDERED_FIELDS.filter((key) => {
            hiddenFilters.map((filter) => {
                if ((key === filter || key.includes(filter)) && !hiddenFilters.includes(key)) {
                    hiddenFilters.push(key);
                }
            })
        });
    }

    // Optum Search Extension - to handle dataset name advanced search
    const keyEnabledForAdvancedSearch = (key) => {
        if (key === DATASET_FILTER_NAME || key === DATASET_FILTER_EDITED_NAME) {
            return enableDatasetNameAdvancedSearch;
        }
        return true;
    };

    return (
        <Select
            value={{
                value: 'value',
                label: (
                    <div
                        style={{
                            display: 'flex',
                            fontFamily: 'Enterprise Sans VF',
                            fontWeight: 600,
                            fontSize: '14px',
                            alignItems: 'center',
                        }}
                    >
                        <StyledPlus />
                        Add Filter
                    </div>
                ),
            }}
            labelInValue
            style={selectStyle}
            onChange={onFilterFieldSelect}
            dropdownMatchSelectWidth={false}
            filterOption={(_, option) => option?.value === 'null'}
        >
            {ORDERED_FIELDS.filter((key) => key !== DEGREE_FILTER_NAME && !hiddenFilters?.includes(key)
                && keyEnabledForAdvancedSearch(key)).map((key) => (
                <Option
                    // disable the `entity` option if they already have an entity filter selected
                    disabled={key === 'entity' && !!selectedFilters.find((filter) => filter.field === 'entity')}
                    value={key}
                    data-testid={`adv-search-add-filter-${key}`}
                    key={key}
                >
                    {FIELD_TO_LABEL[key]}
                </Option>
            ))}
        </Select>
    );
};
