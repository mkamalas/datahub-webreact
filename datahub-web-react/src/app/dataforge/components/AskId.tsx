import React, { useState } from 'react';
import { Select, Spin } from 'antd';
import { useGetSearchResultsLazyQuery } from '../../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import SelectIcon from '../../../images/select-icon-light.svg';

interface OnChangeHandler {
    (e): void;
}
interface AskIdProps {
    onChange?: OnChangeHandler;
    value?: any;
    disabled?: boolean;
    originalValue?: any;
    multiSelect?: boolean;
    className?: string;
}
export const AskIdsSelect = ({ onChange, value, disabled, originalValue, multiSelect, className }: AskIdProps): JSX.Element => {
    const [result, setResult] = useState(undefined as any);
    const [loading, setLoading] = useState(false);
    const entityRegistry = useEntityRegistry();
    const [getAskIdSearchResultsQuery] = useGetSearchResultsLazyQuery({
        onCompleted: (data) => {
            setResult(data);
            setLoading(false);
        },
    });

    const askIdChange = (ask) => {
        onChange?.(ask);
    };

    function getData(results: any, originalVal: any): any {
        if (
            results?.search?.total === undefined &&
            originalVal !== undefined &&
            originalVal !== null &&
            originalVal.length > 0
        ) {
            return [
                {
                    value: originalVal,
                    label: JSON.parse(originalVal)
                        .name.concat(' ')
                        .concat(JSON.parse(originalVal).description || 'NA'),
                },
            ];
        }
        if (results?.search?.total >= 10) {
            return results?.search?.searchResults
                ?.map((r) => r.entity as GlossaryTerm)
                .map((askID) => ({
                    value: JSON.stringify({
                        urn: askID.urn || 'NA',
                        name: entityRegistry.getDisplayName(EntityType.GlossaryTerm, askID) || 'NA',
                        description:
                            askID?.properties?.description ||
                            entityRegistry.getDisplayName(EntityType.GlossaryTerm, askID) ||
                            'NA',
                    }),
                    label: entityRegistry
                        .getDisplayName(EntityType.GlossaryTerm, askID)
                        .concat(' ')
                        .concat(askID.properties.description || 'NA'),
                }))
                .concat([
                    {
                        label: 'Showing first 10 matches. Please refine your search',
                        disabled: true,
                    },
                ]);
        }
        if (results?.search?.total === 0) {
            return [
                {
                    label: 'No match found. Please refine your search',
                    disabled: true,
                },
            ];
        }
        return results?.search?.searchResults
            ?.map((r) => r.entity as GlossaryTerm)
            .map((askID) => ({
                value: JSON.stringify({
                    urn: askID.urn || 'NA',
                    name: entityRegistry.getDisplayName(EntityType.GlossaryTerm, askID) || 'NA',
                    description:
                        askID?.properties?.description ||
                        entityRegistry.getDisplayName(EntityType.GlossaryTerm, askID) ||
                        'NA',
                }),
                label: entityRegistry
                    .getDisplayName(EntityType.GlossaryTerm, askID)
                    .concat(' ')
                    .concat(askID.properties.description || 'NA'),
            }));
    }

    const askIdSearch = (ask) => {
        if (ask) {
            setLoading(true);
            getAskIdSearchResultsQuery({
                variables: {
                    input: {
                        type: EntityType.GlossaryTerm,
                        query: `${ask ? `${ask}` : ''}`,
                        orFilters: [{
                            and: [{
                                field: 'parentNode',
                                values: ['urn:li:glossaryNode:ApplicationId'],
                            }]
                        }],
                        start: 0,
                        count: 10, // all of them!
                    },
                },
            });
        } else {
            setResult(undefined);
            setLoading(false);
        }
        // onChange?.(ask);
    };

    return (
        <div>
            <Select
                size="large"
                className={className || "new-input-box"}
                mode={multiSelect ? 'multiple' : undefined}
                showSearch
                showArrow
                allowClear
                options={getData(result, originalValue)}
                filterOption={false}
                notFoundContent={loading ? <Spin size="small" /> : null}
                value={value && value.length > 0 ? value : undefined}
                disabled={disabled}
                onChange={askIdChange}
                onSearch={askIdSearch}
                suffixIcon={<img src={SelectIcon} alt="select" />}
                placeholder="Please select"
            />
        </div>
    );
};
