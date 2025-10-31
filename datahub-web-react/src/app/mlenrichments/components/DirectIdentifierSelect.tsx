import React, { useMemo, useState } from 'react';
import { Select, message } from 'antd';
import styled from 'styled-components';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';

const StyledSelect = styled(Select)`
&&& {
    margin-top: -8px;
}
> .ant-select-selector {
        height: 32px;
        background: #FFFFFF;
        border: 1px solid #595959;
        border-radius: 4px;
        width: 204px !important;
    }
`;

interface OnChangeHandler {
    (e): void;
}
interface DirectIdentifierSelectProps {
    onChange?: OnChangeHandler;
    value?: any;
    disabled?: boolean;
    modelType: string;
}
export const DirectIdentifierSelect = ({ onChange, value, disabled, modelType }: DirectIdentifierSelectProps): JSX.Element => {
    const [terms, setTerms] = useState<GlossaryTerm[]>([]);
    const { data, loading, error } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: `/q parentNode: MLEnrichments`,
                start: 0,
                count: 10,
            },
        },
    });
    const getNameFromUrn = (urn: string) => {
        return urn !== '' ? urn.split('.')[2] : '';
    };   
    const getSelectOptions = () => {
        return terms
            ?.filter((term) => term?.urn?.includes(modelType))
            .map(({ urn }) => ({
                value: getNameFromUrn(urn),
                label: getNameFromUrn(urn) || 'NA',
            }));
    };
    
    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching MLEnrichments glossary terms: ${error.message}`, 5);
        }

        let newTerms: GlossaryTerm[] = [];
        if (!loading && data?.search && !error) {
            newTerms = data.search.searchResults?.map((r) => r.entity as GlossaryTerm);
            newTerms.sort((a, b) => a?.name.localeCompare(b?.name));
        }
        setTerms(newTerms);
    }, [data, loading, error]);

    const handleChange = (newVal) => {
        onChange?.(newVal);
    };

    return (
        <StyledSelect
        disabled={disabled}
        placeholder="Select Option"
        options={getSelectOptions()}
        value={value && value.length > 0 ? value : undefined}
        onChange={handleChange}
        />
    );
};