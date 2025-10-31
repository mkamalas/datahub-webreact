import React, { useEffect } from 'react';
import * as QueryString from 'query-string';
import { useHistory, useLocation } from 'react-router';
import { ApolloError } from '@apollo/client';
import { FacetFilterInput, Maybe } from '../../../types.generated';
import { FilterSet, GetSearchResultsParams, SearchResultsInterface } from '../../entity/shared/components/styled/search/types';
import { DownloadSearchResults, DownloadSearchResultsInput, DownloadSearchResultsParams } from '../../search/utils/types';
import { useEntityQueryParams } from '../../entity/shared/containers/profile/utils';
import { UnionType } from '../../search/utils/constants';
import useFilters from '../../search/utils/useFilters';
import { navigateToEntitySearchUrl } from '../../entity/shared/components/styled/search/navigateToEntitySearchUrl';
import { EmbeddedListSearch } from './EmbeddedListSearch';

const FILTER = 'filter';

function getParamsWithoutFilters(params: QueryString.ParsedQuery<string>) {
    const paramsCopy = { ...params };
    Object.keys(paramsCopy).forEach((key) => {
        if (key.startsWith(FILTER)) {
            delete paramsCopy[key];
        }
    });
    return paramsCopy;
}

// Method to get dataset Urn's based on selected pills
export const getValuesByPrefix = (map, filterPillsValuesPrefix): Maybe<string[]> | undefined => {
    const datasetList: string[] = [];
    filterPillsValuesPrefix?.map((selectedPill) => {
        for (const [key, value] of map.entries()) {
            if (key.startsWith(selectedPill)) {
                datasetList.push(value);
            }
        }
    });
    return datasetList.length > 0 ? datasetList : undefined;
};

type Props = {
    emptySearchQuery?: string | null;
    fixedFilters?: FilterSet;
    fixedQuery?: string | null;
    placeholderText?: string | null;
    defaultShowFilters?: boolean;
    defaultFilters?: Array<FacetFilterInput>;
    searchBarStyle?: any;
    searchBarInputStyle?: any;
    skipCache?: boolean;
    skipHighlighting?: boolean
    hiddenFilters?: string[]
    defaultResultsPerPage?: number;
    dropDown?: any;
    includeSoftDeletedFilter?:FacetFilterInput;
    useGetSearchResults?: (params: GetSearchResultsParams) => {
        data: SearchResultsInterface | undefined | null;
        loading: boolean;
        error: ApolloError | undefined;
        refetch: (variables: GetSearchResultsParams['variables']) => Promise<SearchResultsInterface | undefined | null>;
    };
    useGetDownloadSearchResults?: (params: DownloadSearchResultsParams) => {
        loading: boolean;
        error: ApolloError | undefined;
        searchResults: DownloadSearchResults | undefined | null;
        refetch: (input: DownloadSearchResultsInput) => Promise<DownloadSearchResults | undefined | null>;
    };
    shouldRefetch?: boolean;
    resetShouldRefetch?: () => void;
    selectedModality?: any;
    applyView?: boolean;
    onLineageClick?: () => void;
    isLineageTab?: boolean;
    addExactMatchSearch?: boolean;
    showDeleteButton?: boolean;
    hideBulkActionsFlag?: boolean;
    bulkDeleteFlag?: boolean;
    diffMap: Map<string, string>;
    pillCountMap: Map<string, number>;
    onEdit?: any;
    showEditBtn?: boolean;
    datasetDcapDetails?: any[];
    dcapLoading?: boolean;
};

export const EmbeddedListSearchSection = ({
    hiddenFilters,
    defaultResultsPerPage,
    dropDown,
    includeSoftDeletedFilter,
    emptySearchQuery,
    fixedFilters,
    fixedQuery,
    placeholderText,
    defaultShowFilters,
    defaultFilters,
    searchBarStyle,
    searchBarInputStyle,
    skipCache,
    skipHighlighting,
    useGetSearchResults,
    useGetDownloadSearchResults,
    shouldRefetch,
    resetShouldRefetch,
    selectedModality,
    applyView,
    onLineageClick,
    isLineageTab,
    addExactMatchSearch = false,
    showDeleteButton = false,
    hideBulkActionsFlag = false,
    bulkDeleteFlag = false,
    diffMap,
    pillCountMap,
    onEdit,
    showEditBtn,
    datasetDcapDetails = [],
    dcapLoading = false,
}: Props) => {
    const history = useHistory();
    const location = useLocation();
    const entityQueryParams = useEntityQueryParams();
    const params = QueryString.parse(location.search, { arrayFormat: 'comma' });
    const paramsWithoutFilters = getParamsWithoutFilters(params);
    const baseParams = { ...entityQueryParams, ...paramsWithoutFilters };
    const query: string = params?.query as string;
    const page: number = params.page && Number(params.page as string) > 0 ? Number(params.page as string) : 1;
    const unionType: UnionType = Number(params.unionType as any as UnionType) || UnionType.AND;
    const filters: Array<FacetFilterInput> = useFilters(params);
    const onSearch = (q: string) => {
        navigateToEntitySearchUrl({
            baseUrl: location.pathname,
            baseParams,
            query: q,
            page: 1,
            filters,
            history,
            unionType,
        });
    };

    const onChangeFilters = (newFilters: Array<FacetFilterInput>) => {
        navigateToEntitySearchUrl({
            baseUrl: location.pathname,
            baseParams,
            query,
            page: 1,
            filters: newFilters,
            unionType,
            history,
        });
    };

    const onChangePage = (newPage: number) => {
        navigateToEntitySearchUrl({
            baseUrl: location.pathname,
            baseParams,
            query,
            page: newPage,
            filters,
            history,
            unionType,
        });
    };

    useEffect(() => {
        if (selectedModality) {
            onChangePage(1);
        }
    }, [selectedModality])

    const onChangeUnionType = (newUnionType: UnionType) => {
        navigateToEntitySearchUrl({
            baseUrl: location.pathname,
            baseParams,
            query,
            page,
            filters,
            history,
            unionType: newUnionType,
        });
    };

    return (
        <EmbeddedListSearch
            query={query || ''}
            page={page}
            unionType={unionType}
            filters={filters}
            dropDown={dropDown}
            includeSoftDeletedFilter={includeSoftDeletedFilter}
            hiddenFilters={hiddenFilters}
            defaultResultsPerPage={defaultResultsPerPage}
            onChangeFilters={onChangeFilters}
            onChangeQuery={onSearch}
            onChangePage={onChangePage}
            onChangeUnionType={onChangeUnionType}
            emptySearchQuery={emptySearchQuery}
            fixedFilters={fixedFilters}
            fixedQuery={fixedQuery}
            placeholderText={placeholderText}
            defaultShowFilters={defaultShowFilters}
            defaultFilters={defaultFilters}
            searchBarStyle={searchBarStyle}
            searchBarInputStyle={searchBarInputStyle}
            skipCache={skipCache}
            skipHighlighting={skipHighlighting}
            useGetSearchResults={useGetSearchResults}
            useGetDownloadSearchResults={useGetDownloadSearchResults}
            shouldRefetch={shouldRefetch}
            resetShouldRefetch={resetShouldRefetch}
            applyView={applyView}
            onLineageClick={onLineageClick}
            isLineageTab={isLineageTab}
            addExactMatchSearch={addExactMatchSearch}
            showDeleteButton={showDeleteButton}
            hideBulkActionsFlag={hideBulkActionsFlag}
            bulkDeleteFlag={bulkDeleteFlag}
            diffMap={diffMap}
            pillCountMap={pillCountMap}
            onEdit={onEdit}
            showEditBtn={showEditBtn}
            datasetDcapDetails={datasetDcapDetails}
            dcapLoading={dcapLoading}
        />
    );
};
