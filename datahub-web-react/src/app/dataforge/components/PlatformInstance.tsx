import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { DataPlatformInstance, EntityType } from '../../../types.generated';
import SelectIcon from '../../../images/select-icon-light.svg';
import { getFormattedPlatformInstance } from '../shared';

interface PlatformInstanceProps {
    isObjectField?: boolean;
    value?: any;
    disabled?: boolean;
    onChange?: any;
    placeholder?: string;
    className?: string;
}

export const PlatformInstance = ({
    value,
    disabled,
    onChange,
    placeholder,
    className,
}: PlatformInstanceProps): JSX.Element => {
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DataPlatformInstance,
                query: `*`,
                start: 0,
                count: 1000,
            },
        },
    });
    getData();

    function getData() {
        const platformInstance = data?.search?.searchResults
            ?.map((r) => r.entity as DataPlatformInstance)
            .sort((a, b) => (a?.platform?.name || 'NA').localeCompare(b?.platform?.name || 'NA'))
            .map((obj) => ({
                value: JSON.stringify({
                    platformUrn: obj?.platform?.urn || 'NA',
                    platformInstanceUrn: obj?.urn || 'NA',
                    name: getFormattedPlatformInstance(obj),
                }),
                label: getFormattedPlatformInstance(obj),
            }));
            // if a selected value is not one of the options in the platform instance dropdown, remove it from the value array
            // this is to prevent a bad value from being selected which does not exist in the dropdown
            if (value && value.length > 0) {
                value.forEach((val) => {
                   const platformInstanceVal = JSON.parse(val)?.platformInstanceUrn;
                   const platformVal = JSON.parse(val)?.platformUrn;
                   const filteredValue = platformInstance?.filter((obj) =>
                        JSON.parse(obj.value)?.platformInstanceUrn === platformInstanceVal && JSON.parse(obj.value)?.platformUrn === platformVal);
                    if (filteredValue?.length === 0) {
                        // remove the non-existent value from value array
                        const index = value.indexOf(val);
                        value.splice(index, 1);
                    }
                });
            }
        return platformInstance;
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
                        mode="multiple"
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
