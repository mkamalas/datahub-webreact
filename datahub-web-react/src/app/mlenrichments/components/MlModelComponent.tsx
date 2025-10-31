import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import {EntityType, MlModel} from '../../../types.generated';
import SelectIcon from '../../../images/SelectIcon.png';

interface MLModelProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    predictionAttribute?: string;
}

export const MlModelComponent = ({ value, disabled, onChange, predictionAttribute }: MLModelProps): JSX.Element => {
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Mlmodel,
                query: '*',
                start: 0,
                count: 10,
            },
        },
    });
    const getSelectOptions = () => {
        return data?.search?.searchResults
            ?.map((r) => r.entity as MlModel)
            .sort((a, b) => a?.name.localeCompare(b?.name))
            .filter(model => {
                if (model.properties?.mlModelType?.includes("Description")) {
                    return false;
                }
                if (predictionAttribute && predictionAttribute.includes("Direct Identifiers")) {
                    return model.properties?.mlModelType?.includes("Direct Identifiers");
                }
                return !model.properties?.mlModelType?.includes("Direct Identifiers");
            })
            .map(({ urn, name }) => ({
                value: JSON.stringify({ urn, name: name || 'NA' }),
                label: name || 'NA',
            })); 
    };
    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching MLModels: ${error.message}`, 5);
        }
    }, [loading, error]);
    return (
        <>
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            {!loading && !error && (
                <div>
                    <Select
                        size="large"
                        id='mlModel'
                        style={{ width: '371px', border: '1px solid #5A81AF', borderRadius: '4px' }}
                        className="mlmodel"
                        options={getSelectOptions()}  
                        placeholder="Select Option"
                        value={value}
                        notFoundContent={loading ? <Spin size="small" /> : null}
                        disabled={disabled}
                        onChange={handleMultiSelect}
                        suffixIcon={<img src={SelectIcon} alt="select" />}
                    />
                </div>
            )}
        </>
    );
};
