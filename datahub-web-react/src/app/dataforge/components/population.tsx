import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import SelectIcon from '../../../images/select-icon-light.svg';

interface PopulationProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    className?: string;
}

export const Population = ({ value, disabled, onChange, className }: PopulationProps): JSX.Element => {
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'parentNode',
                        values: ['urn:li:glossaryNode:Population'],
                    }]
                }],
                start: 0,
                count: 1000,
            },
        },
    });

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching Population: ${error.message}`, 5);
        }
    }, [loading, error]);
    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && (
                <div>
                    <Select
                        size="large"
                        style={{ width: '371px', border: '1px solid #5A81AF', borderRadius: '4px' }}
                        className={className || "multi-select-dropdown-small"}
                        mode="multiple"
                        options={data?.search?.searchResults
                            ?.map((r) => r.entity as GlossaryTerm)
                            .sort((a, b) => a?.hierarchicalName.localeCompare(b?.hierarchicalName))
                            .map(({ urn, properties }) => ({
                                value: JSON.stringify({ urn, name: properties?.name || 'NA' }),
                                label: properties?.name || 'NA',
                            }))}
                        placeholder="Please select"
                        value={value}
                        notFoundContent={loading ? <Spin size="small" /> : null}
                        disabled={disabled}
                        onChange={handleMultiSelect}
                        showSearch
                        showArrow={true || <img src={SelectIcon} alt="select" />}
                        suffixIcon={<img src={SelectIcon} alt="select" />}
                    />
                </div>
            )}
        </>
    );
};
