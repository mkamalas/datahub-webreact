import { FilterOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import React from 'react';
import styled from 'styled-components/macro';

import TabToolbar from '@app/entity/shared/components/styled/TabToolbar';
import SearchExtendedMenu from '@app/entity/shared/components/styled/search/SearchExtendedMenu';
import { SearchSelectBar } from '@app/entity/shared/components/styled/search/SearchSelectBar';
import { EntityAndType } from '@app/entity/shared/types';
import { SearchBar } from '@app/search/SearchBar';
import { DownloadSearchResults, DownloadSearchResultsInput } from '@app/search/utils/types';
import { UnionType } from '../../../../../search/utils/constants';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { AndFilterInput } from '@types';

const HeaderContainer = styled.div`
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding-right: 4px;
    padding-left: 4px;
    height: fit-content !important;
`;

const SearchAndDownloadContainer = styled.div`
    display: flex;
`;

const SearchMenuContainer = styled.div`
    padding-left: 10px;
`;

type Props = {
    onSearch: (q: string) => void;
    onToggleFilters: () => void;
    placeholderText?: string | null;
    downloadSearchResults: (input: DownloadSearchResultsInput) => Promise<DownloadSearchResults | null | undefined>;
    filters: AndFilterInput[];
    totalResults?: number;
    query: string;
    emptySearchQuery?: string | null;
    isSelectMode: boolean;
    isSelectAll: boolean;
    selectedEntities: EntityAndType[];
    setIsSelectMode: (showSelectMode: boolean) => any;
    onChangeSelectAll: (selected: boolean) => void;
    refetch?: () => void;
    searchBarStyle?: any;
    searchBarInputStyle?: any;
    unionType?: UnionType;
    dropDown?: any;
    addExactMatchSearch?: boolean;
};

export default function EmbeddedListSearchHeader({
    onSearch,
    onToggleFilters,
    placeholderText,
    downloadSearchResults,
    filters,
    totalResults,
    query,
    emptySearchQuery,
    isSelectMode,
    isSelectAll,
    selectedEntities,
    setIsSelectMode,
    onChangeSelectAll,
    refetch,
    searchBarStyle,
    searchBarInputStyle,
    unionType,
    dropDown,
    addExactMatchSearch,
}: Props) {
    const entityRegistry = useEntityRegistry();

    return (
        <>
            <TabToolbar style={{ height: '65px' }}>
                <HeaderContainer>
                    <Button type="text" onClick={onToggleFilters}>
                        <FilterOutlined />
                        <Typography.Text>Filters</Typography.Text>
                    </Button>
                    {dropDown}
                    <SearchAndDownloadContainer>
                        <SearchBar
                            data-testid="embedded-search-bar"
                            initialQuery={query && query !== (emptySearchQuery ?? '') ? query : ''}
                            placeholderText={placeholderText || 'Search entities...'}
                            suggestions={[]}
                            style={
                                searchBarStyle || {
                                    maxWidth: 220,
                                    padding: 0,
                                }
                            }
                            inputStyle={
                                searchBarInputStyle || {
                                    height: 32,
                                    fontSize: 12,
                                    width: 220,
                                    borderRadius: '4px',
                                    border: '1px solid #595959',
                                }
                            }
                            onSearch={onSearch}
                            onQueryChange={onSearch}
                            entityRegistry={entityRegistry}
                            hideRecommendations
                            addExactMatchSearch={addExactMatchSearch}
                        />
                        <SearchMenuContainer>
                            <SearchExtendedMenu
                                downloadSearchResults={downloadSearchResults}
                                filters={filters}
                                totalResults={totalResults}
                                query={query}
                                setShowSelectMode={setIsSelectMode}
                                isGlobal={false}
                            />
                        </SearchMenuContainer>
                    </SearchAndDownloadContainer>
                </HeaderContainer>
            </TabToolbar>
            {isSelectMode && (
                <TabToolbar>
                    <SearchSelectBar
                        isSelectAll={isSelectAll}
                        onChangeSelectAll={onChangeSelectAll}
                        selectedEntities={selectedEntities}
                        onCancel={() => {
                            setIsSelectMode(false);
                        }}
                        refetch={refetch}
                    />
                </TabToolbar>
            )}
        </>
    );
}
