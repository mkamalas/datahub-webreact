import React, { useEffect, useState } from 'react';
import { message } from 'antd';
import styled from 'styled-components';

import { useEntityRegistry } from '../../useEntityRegistry';
import { DataProduct, DataProductModalities, Dataset, EntityType, FacetFilterInput, FacetMetadata } from '../../../types.generated';
import { ENTITY_FILTER_NAME, ORIGIN_FILTER_NAME, TYPE_NAMES_FILTER_NAME, UnionType } from '../../search/utils/constants';
import { SearchCfg } from '../../../conf';
import { EmbeddedListSearchResults } from './EmbeddedListSearchResults';
import { useAggregateAcrossEntitiesQuery, useGetSearchResultsForMultipleQuery } from '../../../graphql/search.generated';
import { isListSubset } from '../../entity/shared/utils';
import { SearchBar } from '../../search/SearchBar';
import { ANTD_GRAY } from '../../entity/shared/constants';
import { DatasetRec, filtersToExclude, OwnershipTypeCheck } from '../shared';
import { SearchSelectBar } from './SearchSelectBar';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import SearchFilters from '../../search/filters/SearchFilters';
import useFilterMode from '../../search/filters/useFilterMode';
import useToggleSidebar from '../../search/useToggleSidebar';
import { navigateToSearchUrl } from '../../search/utils/navigateToSearchUrl';
import useGetSearchQueryInputsFromSearchParam from '../../search/useGetSearchQueryInputsFromSearchParam';
import { EntityAndType } from '../../entity/shared/types';
import useSearchFilterAnalytics from '../../search/filters/useSearchFilterAnalytics';
import SearchSortSelect from '../../search/sorting/SearchSortSelect';
import { useSelectedSortOption } from '../../search/context/SearchContext';

const Container = styled.span`
    display: flex;
    flex-direction: column;
    height: 100%;
`;

const SearchBarContainer = styled.div`
    display: flex;
    justify-content: flex-end;
    align-items: center;
    padding: 12px;
    border-bottom: 1px solid ${ANTD_GRAY[4]};
`;

const SEARCH_BAR_STYLE = {
    maxWidth: 680,
    padding: '0px 30px 0px 0px',
};

const SEARCH_INPUT_STYLE = {
    height: 40,
    fontSize: 12,
};

const SelectAndSortContainer = styled.div`
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    border-bottom: 1px solid #f0f0f0;
`;

type Props = {
    fixedEntityTypes?: Array<EntityType> | null;
    placeholderText?: string | null;
    selectedEntities: DatasetRec[];
    setSelectedEntities: (Entities: DatasetRec[]) => void;
    singleSelect?: boolean;
    isMLEnrichmentsFlow?: boolean;
    hideType?: boolean;
    isAssetType?: boolean
    isProductType?: boolean
    isRoleType?: boolean
    extraCustomFilters?: any[]
};

/**
 * An embeddable component that can be used for searching & selecting a subset of the entities on the Metadata Graph
 * in order to perform some action.
 *
 * This component provides easy ways to filter for a specific set of entity types, and provides a set of entity urns
 * when the selection is complete.
 */
export const SearchSelect = ({
    fixedEntityTypes,
    placeholderText,
    selectedEntities,
    setSelectedEntities,
    singleSelect,
    isMLEnrichmentsFlow,
    hideType,
    isAssetType,
    isProductType,
    isRoleType,
    extraCustomFilters
}: Props) => {
    const entityRegistry = useEntityRegistry();

    // Component state
    const [searchParam, setSearchParam] = useState<string>('');
    const [numResultsPerPage, setNumResultsPerPage] = useState(SearchCfg.RESULTS_PER_PAGE);
    const { isSidebarOpen, toggleSidebar } = useToggleSidebar();
    const { trackClearAllFiltersEvent } = useSearchFilterAnalytics();

    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    const me = useGetAuthenticatedUser();
    const registerDataProducts = (me && me?.platformPrivileges?.registerDataProducts) || false;
    const customFilters = !singleSelect && !registerDataProducts
        ? [
            {
                field: 'owners',
                values: [user || ''],
            },
        ]
        : [];

    const {
        query,
        unionType,
        filters,
        orFilters,
        viewUrn,
        page,
        activeType,
        sortInput,
        isExactMatchSearch: isExactMatch,
    } = useGetSearchQueryInputsFromSearchParam(searchParam);
    const newFilters = filters.concat(customFilters);
    const { filterMode, setFilterMode } = useFilterMode(newFilters, unionType);
    const [isSelectMode, setIsSelectMode] = useState(true);
    const [selectedSideBarEntities, setSelectedSideBarEntities] = useState<EntityAndType[]>([]);
    const assignedQS = query ?  `/q metadataProposalUrn:* AND ${  query}` : "/q metadataProposalUrn:*"
    const notAssignedQS = query ?  `/q NOT metadataProposalUrn:* AND ${  query}` : "/q NOT metadataProposalUrn:*"

    const entityFilters: Array<EntityType> = filters
        .filter((filter) => filter.field === ENTITY_FILTER_NAME)
        .flatMap((filter) => filter.values?.map((value) => value.toUpperCase() as EntityType) || []);
    const finalEntityTypes = (entityFilters.length > 0 && entityFilters) || fixedEntityTypes || [];
    const selectedSortOption = useSelectedSortOption();
    const [isExactMatchSearch, setIsExactMatchSearch] = useState(isExactMatch);
    const onExactMatchChange = (value: boolean) => {
        setIsExactMatchSearch(value);
    };
    const updatedQuery = isExactMatchSearch === true && query != '*' ? `"${query.trim()}"` : query;
    // Owner filter is needed for MLEnrichmentsFlow because we need to show only the datasets that the user owns
    if (isMLEnrichmentsFlow) {
        const ownerFilter = { field: 'owners', values: [user || ''] }
        if (orFilters.length === 0) {
            orFilters.push({ and: [ownerFilter] });
        } else {
            if (orFilters.length > 0) {
                orFilters[0].and = orFilters[0]?.and?.filter((input) => input.field !== "proposalUrn");
            }
            orFilters[0]?.and?.push(ownerFilter);
        }
    }

    if (isRoleType) {
        const roleFilter = extraCustomFilters?.[0];
        if (roleFilter) {
            if (orFilters.length === 0) {
                orFilters.push({ and: [roleFilter] });
            } else {
                orFilters[0]?.and?.push(roleFilter);
            }
        }
    }

    if (isAssetType) {
        const productTypeFilter = extraCustomFilters?.[0];
        if (productTypeFilter) {
            if (orFilters.length === 0) {
                orFilters.push({ and: [productTypeFilter] });
            } else {
                orFilters[0]?.and?.push(productTypeFilter);
            }
        }
    }

    const onChangeSidebarSelectAll = (selected: boolean) => {
        if (selected) {
            // Add current page of urns to the master selected entity list
            const entitiesToAdd = searchResultEntities.filter(
                (entity) =>
                    selectedSideBarEntities.findIndex(
                        (element) => element.urn === entity.urn && element.type === entity.type,
                    ) < 0,
            );
            setSelectedSideBarEntities(Array.from(new Set(selectedSideBarEntities.concat(entitiesToAdd))));
        } else {
            // Filter out the current page of entity urns from the list
            setSelectedSideBarEntities(selectedSideBarEntities.filter((entity) => searchResultUrns.indexOf(entity.urn) === -1));
        }
    };


    useEffect(() => {
        // When the query changes, then clear the select mode state
        setIsSelectMode(false);
    }, [query]);

    useEffect(() => {
        if (!isSelectMode) {
            setSelectedSideBarEntities([]);
        }
    }, [isSelectMode]);

    const { data: allAggregateData } = useAggregateAcrossEntitiesQuery({
        variables: {
            input: {
                query: '*',
                facets: [ORIGIN_FILTER_NAME, TYPE_NAMES_FILTER_NAME],
                searchFlags: {
                    enableBrowseFilter: true,
                },
            }
        },
    });
    const useSearchResultsForMultipleQuery = (queryString) => {
        return useGetSearchResultsForMultipleQuery({
            variables: {
                input: {
                    types: finalEntityTypes,
                    query: queryString,
                    start: (page - 1) * numResultsPerPage,
                    count: numResultsPerPage,
                    filters: [],
                    orFilters,
                    searchFlags: { enableBrowseFilter: true }
                },
            },
        });
    }
    // Execute search
    let { data, loading, error, refetch: realRefetch, } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: fixedEntityTypes,
                query: updatedQuery,
                start: (page - 1) * numResultsPerPage,
                count: numResultsPerPage,
                filters: [],
                orFilters,
                sortInput,
                searchFlags: { enableBrowseFilter: true }
            },
        },
    });


    const onSideBarChangeFilters = (newFilters: Array<FacetFilterInput>) => {
        setSearchParam(
            navigateToSearchUrl({
                type: activeType,
                query,
                selectedSortOption,
                page: 1,
                filters: newFilters,
                unionType,
                data: allAggregateData,
                isExactMatchSearch,
            }),
        );
    };

    const onClearFilters = () => {
        trackClearAllFiltersEvent(total);
        onSideBarChangeFilters([]);
    };
    let predictAttributeFacets = Array<FacetMetadata>();
    if (isMLEnrichmentsFlow) {
        const { data: assignedData, loading: assignedLoading, error: assignedError1, refetch: refetch1 } = useSearchResultsForMultipleQuery(assignedQS);
        const { data: notAssignedData, loading: notAssignedLoading, error: notAssignedError, refetch: refetch2 } = useSearchResultsForMultipleQuery(notAssignedQS);
        const assignedDatasetsCount = assignedData?.searchAcrossEntities?.facets
            ?.find((facet) => facet.field === '_entityType')
            ?.aggregations
            ?.find((aggregation) => aggregation.value === EntityType.Dataset)
            ?.count || 0;
        const notAssignedDatasetsCount = notAssignedData?.searchAcrossEntities?.facets
            ?.find((facet) => facet.field === '_entityType')
            ?.aggregations
            ?.find((aggregation) => aggregation.value === EntityType.Dataset)
            ?.count || 0;
        predictAttributeFacets = [ {
            "field": "proposalUrn",
            "displayName": "Predict Attribute",
            "aggregations": [
                {
                    "value": "Assigned",
                    "count": assignedDatasetsCount,
                    "entity": null,
                },
                {
                    "value": "Not Assigned",
                    "count": notAssignedDatasetsCount,
                    "entity": null,
                }

            ],
        }]
        const predictAttributeAssigned = !!filters.find((filter) => filter.values?.find((v) => v === 'Assigned'));
        const predictAttributeNotAssigned = !!filters.find((filter) => filter.values?.find((v) => v === 'Not Assigned'))
        data = (predictAttributeAssigned && predictAttributeNotAssigned)? data: predictAttributeAssigned ? assignedData : predictAttributeNotAssigned ? notAssignedData: data;
    }

    const searchAcrossEntities = data?.searchAcrossEntities;
    const total = data?.searchAcrossEntities?.total || 0;
    const searchResultEntities =
        searchAcrossEntities?.searchResults?.map((result) => {
            const name = entityRegistry.getDisplayName(result.entity.type, result.entity);
            const genericProps = entityRegistry.getGenericEntityProperties(result.entity.type, result.entity);
            const displayName = entityRegistry.getDisplayName(result.entity.type, result.entity);
            let technicalName = '';
            let removed = false;
            let exists = true;
            let modalities: DataProductModalities | any = [];
            if (result.entity.type === EntityType.Dataset) {
                const ds = result.entity as Dataset;
                technicalName = ds?.properties?.name || ds?.name || '';
                removed = ds?.status?.removed || false;
                exists = ds?.exists || true;
            }
            if (result.entity.type === EntityType.DataProduct) {
                const dp = result.entity as DataProduct;
                modalities = dp?.modalities?.modalities || [];
            }
            const platform = genericProps?.platform?.urn || '';
            const ownerError = OwnershipTypeCheck(genericProps?.ownership?.owners?.map((r) => r.type)) as string;
            const platformInstance = genericProps?.dataPlatformInstance?.instanceId as any;
            const platformInstanceUrn = genericProps?.dataPlatformInstance?.urn || '';
            const meshCertificationInScope = (genericProps?.dataPlatformInstance?.properties?.meshCertificationInScope as any) || '';
            const description = genericProps?.properties?.description || '';
            return {
                urn: result.entity.urn,
                type: result.entity.type,
                name,
                description,
                displayName,
                technicalName,
                ownerError,
                platform,
                platformInstance,
                platformInstanceUrn,
                modalities,
                removed,
                exists,
                meshCertificationInScope,
            };
        }) || [];
    const searchResultUrns = searchResultEntities.map((entity) => entity.urn);
    const selectedEntityUrns = selectedEntities.map((entity) => entity.urn);
    let facets =
        searchAcrossEntities?.facets?.filter(
            (facet) => !filtersToExclude.includes(facet.field)) || [];
    if (predictAttributeFacets){
        facets = [...predictAttributeFacets, ...facets]
    }
    
    const onSearch = (q: string) => {
        setSearchParam(
            navigateToSearchUrl({
                type: activeType,
                query: q,
                selectedSortOption,
                page: 1,
                filters: newFilters,
                unionType,
                data: allAggregateData,
                isExactMatchSearch,
            }),
        );
    };

    const onChangeFilters = (newFilters: Array<FacetFilterInput>) => {
        setSearchParam(
            navigateToSearchUrl({
                type: activeType,
                query,
                selectedSortOption,
                page: 1,
                filters: newFilters,
                unionType,
                data: allAggregateData,
                isExactMatchSearch,
            }),
        );
    };

    const onChangeUnionType = (newUnionType: UnionType) => {
        setSearchParam(
            navigateToSearchUrl({
                type: activeType,
                query,
                selectedSortOption,
                page: 1,
                filters,
                unionType: newUnionType,
                data: allAggregateData,
                isExactMatchSearch,
            }),
        );
    };

    const onChangePage = (newPage: number) => {
        setSearchParam(
            navigateToSearchUrl({
                type: activeType,
                query,
                selectedSortOption,
                page: newPage,
                filters: newFilters,
                unionType,
                data: allAggregateData,
                isExactMatchSearch,
            }),
        );
    };

    /**
     * Invoked when the "select all" checkbox is clicked.
     *
     * This method either adds the entire current page of search results to
     * the list of selected entities, or removes the current page from the set of selected entities.
     */
    const onChangeSelectAll = (selected: boolean) => {
        if (selected) {
            // Add current page of urns to the master selected entity list
            const entitiesToAdd = searchResultEntities.filter(
                (entity) =>
                    selectedEntities.findIndex(
                        (element) => element.urn === entity.urn && element.type === entity.type,
                    ) < 0,
            );
            setSelectedEntities(Array.from(new Set(selectedEntities.concat(entitiesToAdd))));
        } else {
            // Filter out the current page of entity urns from the list
            setSelectedEntities(selectedEntities.filter((entity) => searchResultUrns.indexOf(entity.urn) === -1));
        }
    };
    
    return (
        <Container>
            {error && message.error(`Failed to complete search: ${error && error.message}`)}
            <SearchBarContainer>
                <SearchBar
                    initialQuery=""
                    placeholderText={
                        placeholderText || (isAssetType ? 'Search in Data Products...' : 'Search entities...')
                    }
                    suggestions={[]}
                    style={SEARCH_BAR_STYLE}
                    inputStyle={SEARCH_INPUT_STYLE}
                    onSearch={onSearch}
                    onQueryChange={onSearch}
                    entityRegistry={entityRegistry}
                    addExactMatchSearch
                    isExactMatchSearchSelected={isExactMatchSearch}
                    onExactMatchChange={(value) => onExactMatchChange(value)}
                />
            </SearchBarContainer>
            {!isRoleType && (
                <SearchFilters
                    availableFilters={facets || []}
                    activeFilters={filters}
                    unionType={unionType}
                    mode={filterMode}
                    onChangeFilters={onChangeFilters}
                    onClearFilters={onClearFilters}
                    onChangeUnionType={onChangeUnionType}
                    onChangeMode={setFilterMode}
                    loading={false}
                    hideType={hideType}
                />
            )}
            <SelectAndSortContainer>
                <SearchSelectBar
                    isSelectAll={selectedEntities.length > 0 && isListSubset(searchResultUrns, selectedEntityUrns)}
                    onChangeSelectAll={onChangeSelectAll}
                    showCancel={false}
                    showActions={false}
                    refetch={realRefetch}
                    selectedEntities={selectedEntities}
                    singleSelect={singleSelect}
                />
                <SearchSortSelect />
            </SelectAndSortContainer>
            <EmbeddedListSearchResults
                loading={loading}
                searchResponse={searchAcrossEntities}
                filters={facets}
                unionType={unionType}
                selectedFilters={filters}
                onChangeFilters={onChangeFilters}
                onChangePage={onChangePage}
                onChangeUnionType={onChangeUnionType}
                page={page}
                showFilters={false}
                numResultsPerPage={numResultsPerPage}
                setNumResultsPerPage={setNumResultsPerPage}
                isSelectMode
                selectedEntities={selectedEntities}
                setSelectedEntities={setSelectedEntities}
                singleSelect={singleSelect}
                isDatasetSelection
                isAssetType={isAssetType}
                isProductType={isProductType}
                isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                isRoleType={isRoleType}
                searchParam={searchParam}
            />
        </Container>
    );
};
