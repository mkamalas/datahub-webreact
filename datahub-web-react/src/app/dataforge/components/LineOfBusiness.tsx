import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import SelectIcon from '../../../images/SelectIcon.png';

interface LineOfBusinessProps {
    isObjectField?: boolean;
    value?: any;
    disabled?: boolean;
    onChange?: any;
    placeholder?: string;
}

export const LineOfBusiness = ({
    isObjectField,
    value,
    disabled,
    onChange,
    placeholder,
}: LineOfBusinessProps): JSX.Element => {
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: `/q parentNode: LineOfBusiness`,
                start: 0,
                count: 1000,
            },
        },
    });

    function getData() {
        if (isObjectField) {
            return data?.search?.searchResults
                ?.map((r) => r.entity as GlossaryTerm)
                .sort((a, b) => (a?.properties?.name || 'NA').localeCompare(b?.properties?.name || 'NA'))
                .map(({ urn, properties }) => ({
                    value: JSON.stringify({ urn, name: properties?.name || 'NA' }),
                    label: properties?.name || 'NA',
                }));
        }
        return data?.search?.searchResults
            ?.map((r) => r.entity as GlossaryTerm)
            .sort((a, b) => (a?.properties?.name || 'NA').localeCompare(b?.properties?.name || 'NA'))
            .map(({ properties }) => ({
                value: properties?.name || 'NA',
                label: properties?.name || 'NA',
            }));
    }

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching LOBs: ${error.message}`, 5);
        }
    }, [loading, error]);
    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && (
                <div>
                    <Select
                        size="large"
                        className="multi-select-dropdown-small"
                        style={{ width: '371px', border: '1px solid transparent', borderRadius: '4px' }}
                        mode="multiple"
                        options={getData()}
                        value={value}
                        notFoundContent={loading ? <Spin size="small" /> : null}
                        disabled={disabled}
                        onChange={handleMultiSelect}
                        showArrow={true || <img src={SelectIcon} alt="select" />}
                        suffixIcon={<DownOutlined/>}
                        placeholder={placeholder}
                    />
                </div>
            )}
        </>
    );
};
