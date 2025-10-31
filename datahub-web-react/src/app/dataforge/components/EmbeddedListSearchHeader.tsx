import React from 'react';
import { Button, Typography } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';
import { AndFilterInput } from '../../../types.generated';
import { DownloadSearchResults, DownloadSearchResultsInput } from '../../search/utils/types';
import { UnionType } from '../../search/utils/constants';
import { EntityAndType } from '../../lineage/types';
import TabToolbar from '../../entity/shared/components/styled/TabToolbar';
import useEntityRegistry from '../../useEntityRegistry';
import { SearchBar } from '../../search/SearchBar';
import SearchExtendedMenu from '../../entity/shared/components/styled/search/SearchExtendedMenu';
import { SearchSelectBar } from './SearchSelectBar';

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
    isSelectMode: boolean;
    isSelectAll: boolean;
    selectedEntities: EntityAndType[];
    setSelectedEntities: (entities: EntityAndType[]) => any;
    setIsSelectMode: (showSelectMode: boolean) => any;
    onChangeSelectAll: (selected: boolean) => void;
    refetch?: () => void;
    searchBarStyle?: any;
    searchBarInputStyle?: any;
    unionType?: UnionType;
    dropDown?: any;
    addExactMatchSearch?: boolean;
    hideBulkActionsFlag?: boolean;
    bulkDeleteFlag?: boolean;
    diffMap?: Map<string, string>;
    pillCountMap?: Map<string, number>;
};

export default function EmbeddedListSearchHeader({
    onSearch,
    onToggleFilters,
    placeholderText,
    downloadSearchResults,
    filters,
    totalResults,
    query,
    isSelectMode,
    isSelectAll,
    selectedEntities,
    setSelectedEntities,
    setIsSelectMode,
    onChangeSelectAll,
    refetch,
    searchBarStyle,
    searchBarInputStyle,
    unionType,
    dropDown,
    addExactMatchSearch,
    hideBulkActionsFlag = false,
    bulkDeleteFlag = false,
    diffMap,
    pillCountMap,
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
                            initialQuery=""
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
                        {!hideBulkActionsFlag && (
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
                        )}
                    </SearchAndDownloadContainer>
                </HeaderContainer>
            </TabToolbar>
            {isSelectMode && (
                <TabToolbar>
                    <SearchSelectBar
                        isSelectAll={isSelectAll}
                        onChangeSelectAll={onChangeSelectAll}
                        selectedEntities={selectedEntities}
                        setSelectedEntities={setSelectedEntities}
                        onCancel={() => {
                            setIsSelectMode(false);
                        }}
                        refetch={refetch}
                        bulkDeleteFlag={bulkDeleteFlag}
                        diffMap={diffMap}
                        pillCountMap={pillCountMap}
                    />
                </TabToolbar>
            )}
        </>
    );
}
