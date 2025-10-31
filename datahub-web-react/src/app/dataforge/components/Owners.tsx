import React, { useState } from 'react';
import { Select } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useGetSearchResultsLazyQuery } from '../../../graphql/search.generated';
import { EntityType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';

interface OnChangeHandler {
    (e): void;
}
interface Ownerprops {
    ownersMode?: string | undefined;
    originalValue?: any;
    onChange?: OnChangeHandler;
    value?: any;
    disabled?: boolean;
    excludeCorpGroups?: boolean;
    placeholder?: string;
    className?: string;
}

export const OwnerSelect = ({
    ownersMode,
    originalValue,
    onChange,
    value,
    disabled,
    excludeCorpGroups,
    placeholder,
    className,
}: Ownerprops): JSX.Element => {
    const [userSearch, { data: userSearchData }] = useGetSearchResultsLazyQuery();
    const [groupSearch, { data: groupSearchData }] = useGetSearchResultsLazyQuery();

    const entityRegistry = useEntityRegistry();
    // User and group dropdown search results!
    const userSearchResults =
        userSearchData?.search?.searchResults ||
        (originalValue?.length > 0 ? originalValue?.map((item) => ({ entity: JSON.parse(item) })) : []);
    const groupSearchResults = groupSearchData?.search?.searchResults || [];
    const combinedSearchResults = [...userSearchResults, ...groupSearchResults];
    const ownerChange = (owner) => {
        onChange?.(owner);
    };

    const ownerSearch = (user) => {
        if (user) {
            userSearch({
                variables: {
                    input: {
                        type: EntityType.CorpUser,
                        query: `${user ? `${user}` : ''}`,
                        start: 0,
                        count: 10, // all of them!
                    },
                },
            });
            if (!excludeCorpGroups) {
                groupSearch({
                    variables: {
                        input: {
                            type: EntityType.CorpGroup,
                            query: `${user ? `${user}` : ''}`,
                            start: 0,
                            count: 10, // all of them!
                        },
                    },
                });
            }
        }
    };
    const { Option } = Select;

    return (
        <div>
            <Select
                mode={ownersMode === 'multiple' ? 'multiple' : undefined}
                size="large"
                showSearch
                placeholder={
                    <div style={{ display: 'flex', justifyContent: 'left', alignItems: 'center', gap: '5px' }}>
                        <SearchOutlined style={{ color: 'black' }} />
                        <>Search user</>
                    </div>
                }
                style={{ border: '1px solid #5A81AF', borderRadius: '4px' }}
                className={className || 'multi-select-dropdown-small'}
                suffixIcon={null}
                filterOption={false}
                value={value || undefined}
                disabled={disabled}
                onChange={ownerChange}
                onSearch={ownerSearch}
                optionLabelProp="label"
                notFoundContent={placeholder || 'Select Owner'}
            >
                {combinedSearchResults.map((result) => {
                    const displayName = entityRegistry.getDisplayName(result.entity.type, result.entity);
                    const username = result.entity.username ? ` - ${result.entity.username}` : '';
                    const departmentName = result.entity.info?.departmentName
                        ? ` - ${result.entity.info.departmentName}`
                        : '';
                    return (
                        <Option
                            value={JSON.stringify(result.entity)}
                            label={displayName}
                        >
                            <div>
                            {displayName.concat(username).concat(departmentName)}
                            </div>
                        </Option>
                    );
                })}
            </Select>
        </div>
    );
};
