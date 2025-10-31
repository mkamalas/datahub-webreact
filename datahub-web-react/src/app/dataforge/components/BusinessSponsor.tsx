import React from 'react';
import { Select } from 'antd';
import { useGetSearchResultsLazyQuery } from '../../../graphql/search.generated';
import { EntityType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import SearchMagIcon from '../../../images/SearchMagIcon.svg';

interface OnChangeHandler {
    (e): void;
}
interface BusinessSponsorProps {
    originalValue?: any;
    onChange?: OnChangeHandler;
    value?: any;
    disabled?: boolean;
}

export const BusinessSponsorSelect = ({
    originalValue,
    onChange,
    value,
    disabled,
}: BusinessSponsorProps): JSX.Element => {
    const [userSearch, { data: userSearchData }] = useGetSearchResultsLazyQuery();

    const entityRegistry = useEntityRegistry();
    // User and group dropdown search results!
    const userSearchResults =
        userSearchData?.search?.searchResults || (originalValue ? [{ entity: JSON.parse(originalValue) }] : []);
    const businessSponserChange = (businessSponser) => {
        onChange?.(businessSponser);
    };

    const businessSponserSearch = (user) => {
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
        }
    };
    const { Option } = Select;

    return (
        <div>
            <Select
                size="large"
                showSearch
                placeholder={
                    <div>
                        <img
                            src={SearchMagIcon}
                            alt="search mag"
                            style={{
                                display: 'inline',
                                height: '19.31',
                                width: '19.31',
                                padding: '1px',
                                margin: 'auto',
                                marginLeft: '22',
                            }}
                        />
                    </div>
                }
                style={{ width: '371px', border: '1px solid black', borderRadius: '4px' }}
                suffixIcon={null}
                filterOption={false}
                value={value}
                disabled={disabled}
                onChange={businessSponserChange}
                onSearch={businessSponserSearch}
                optionLabelProp="label"
                notFoundContent="Select Business Sponsor"
            >
                {userSearchResults.map((result) => {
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
