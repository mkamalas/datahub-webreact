import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import SelectIcon from '../../../images/select-icon-light.svg';
import { getPaduRank } from '../shared';

interface ApplicationPaduProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    placeholder?: string;
    className?: string;
}

export const  ApplicationPadu = ({
    value,
    disabled,
    onChange,
    placeholder,
    className,
}: ApplicationPaduProps): JSX.Element => {
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: `/q parentNode: padurating`,
                start: 0,
                count: 100,
            },
        },
    });

    function getData() {
        return data?.search?.searchResults
            ?.map((r) => r.entity as GlossaryTerm)
            .sort((a, b) => (getPaduRank(a?.properties?.name || 'NA')) - (getPaduRank(b?.properties?.name || 'NA')))
            .map(({ urn, properties }) => ({
                value: JSON.stringify({ urn, name: properties?.name || 'NA' }),
                label: properties?.name || 'NA',
            }));
    }

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching PADU: ${error.message}`, 5);
        }
    }, [loading, error]);
    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && (
                <div>
                    <Select
                        size="large"
                        className={className || 'padu'}
                        options={getData()}
                        value={value}
                        notFoundContent={loading ? <Spin size="small" /> : null}
                        disabled={disabled}
                        onChange={handleMultiSelect}
                        showArrow={true || <img src={SelectIcon} alt="select" />}
                        suffixIcon={<img src={SelectIcon} alt="select" />}
                        placeholder={placeholder}
                    />
                </div>
            )}
        </>
    );
};
