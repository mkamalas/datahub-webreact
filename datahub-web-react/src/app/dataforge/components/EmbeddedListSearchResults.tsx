import React, { useEffect, useState } from 'react';
import { Pagination, Typography, Button, Row, Col } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { FacetFilterInput, FacetMetadata, SearchResults as SearchResultType } from '../../../types.generated';
import { SearchCfg } from '../../../conf';
import { EntityNameList } from './EntityNameList';
import LoadingSvg from '../../../images/datahub-logo-color-loading_pendulum.svg';
import { DatasetRec } from '../shared';
import { UnionType } from '../../search/utils/constants';
import { SearchFiltersSection } from '../../search/SearchFiltersSection';
import BrowseSidebar from '../../search/sidebar';
import { BrowseProvider } from '../../search/sidebar/BrowseContext';
import { SidebarProvider } from '../../search/sidebar/SidebarContext';
import { RoleEntityTableColumn } from '../../entity/Access/RoleEntityPreview';

const SearchBody = styled.div`
    height: 100%;
    overflow-y: auto;
    display: flex;
`;

const PaginationInfo = styled(Typography.Text)`
    padding: 0px;
`;

const FiltersContainer = styled.div`
    display: flex;
    flex-direction: column;
    height: 100%;
    max-width: 260px;
    min-width: 260px;
    border-right: 1px solid;
    border-color: ${(props) => props.theme.styles['border-color-base']};
`;

const ResultContainer = styled.div`
    height: auto;
    overflow: auto;
    flex: 1;
`;

const PaginationInfoContainer = styled.span`
    padding: 8px;
    padding-left: 16px;
    border-top: 1px solid;
    border-color: ${(props) => props.theme.styles['border-color-base']};
    display: flex;
    justify-content: space-between;
    align-items: center;
`;

const StyledPagination = styled(Pagination)`
    margin: 0px;
    padding: 0px;
`;

const LoadingContainer = styled.div`
    padding-top: 40px;
    padding-bottom: 40px;
    width: 100%;
    text-align: center;
    flex: 1;
`;

interface Props {
    page: number;
    searchResponse?: SearchResultType | null;
    filters?: Array<FacetMetadata> | null;
    selectedFilters: Array<FacetFilterInput>;
    loading: boolean;
    showFilters?: boolean;
    unionType: UnionType;
    onChangeFilters: (filters: Array<FacetFilterInput>) => void;
    onChangePage: (page: number) => void;
    onChangeUnionType: (unionType: UnionType) => void;
    isSelectMode: boolean;
    selectedEntities: DatasetRec[];
    setSelectedEntities: (entities: DatasetRec[]) => any;
    numResultsPerPage: number;
    setNumResultsPerPage: (numResults: number) => void;
    singleSelect?: boolean;
    isDatasetSelection?: boolean;
    isAssetType?: boolean;
    isProductType?: boolean;
    isMLEnrichmentsFlow?: boolean;
    isRoleType?: boolean;
    showDeleteButton?: boolean;
    diffMap: Map<string, string>;
    pillCountMap: Map<string, number>;
    onDelete?: (urn: string, name: string) => void;
    onEdit: any;
    showEditBtn;
    searchParam?: string;
    datasetDcapDetails?: any[];
    dcapLoading?: boolean;
}

export const EmbeddedListSearchResults = ({
    page,
    searchResponse,
    filters,
    selectedFilters,
    loading,
    showFilters,
    unionType,
    onChangeUnionType,
    onChangeFilters,
    onChangePage,
    isSelectMode,
    selectedEntities,
    setSelectedEntities,
    numResultsPerPage,
    setNumResultsPerPage,
    singleSelect,
    isDatasetSelection,
    isAssetType,
    isProductType,
    isMLEnrichmentsFlow,
    isRoleType,
    showDeleteButton,
    diffMap,
    pillCountMap,
    onDelete,
    onEdit, 
    showEditBtn,
    searchParam,
    datasetDcapDetails = [],
    dcapLoading = false,
}: Props) => {
    const pageStart = searchResponse?.start || 0;
    const pageSize = searchResponse?.count || 0;
    const totalResults = searchResponse?.total || 0;
    const lastResultIndex = pageStart + pageSize > totalResults ? totalResults : pageStart + pageSize;

    const handleDelete = (urn: string, name: string) => {
        if (onDelete) {
            return onDelete(urn, name);
        }
    };
    let hasDatasetStateUrn = false;

    // Define the dataset state facets
    let datasetStateFacets = [ {
        "field": "datasetStateUrn",
        "displayName": "Dataset State",
        "aggregations": [
            {
                "value": "Unchanged",
                "count": pillCountMap?.get("Unchanged") || 0,
                "entity": null,
            },
            {
                "value": "Added",
                "count": pillCountMap?.get("Added") || 0,
                "entity": null,
            },
            {
                "value": "Source Deleted",
                "count": pillCountMap?.get("Source Deleted") || 0,
                "entity": null,
            },
            {
                "value": "Missing Owners",
                "count": pillCountMap?.get("Missing Owners") || 0,
                "entity": null,
            },
        ],
    }]

    // Check if the datasetStateUrn is already in the filters
    filters?.forEach((f) => {
        if (f.displayName === "datasetStateUrn") {
            hasDatasetStateUrn = true;
        }
    });

    // Add the dataset state facets to the filters if it is not already in the filters
    if (!hasDatasetStateUrn) {
        filters = [...datasetStateFacets, ...(filters ?? [])];
    }

    return (
        <>
            <Row>
                <Col span={showEditBtn ? 23: 24}>
                    <SearchBody>
                    {!!showFilters && (
                        <FiltersContainer>
                            <SearchFiltersSection
                                filters={filters}
                                selectedFilters={selectedFilters}
                                unionType={unionType}
                                loading={loading}
                                onChangeFilters={onChangeFilters}
                                onChangeUnionType={onChangeUnionType}
                                isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                                datasetStateFilterFlow={true}
                            />
                        </FiltersContainer>
                    )}
                    {isDatasetSelection && !isRoleType && (
                        <SidebarProvider selectedFilters={selectedFilters} onChangeFilters={onChangeFilters} searchParam={searchParam}>
                            <BrowseProvider isMLEnrichmentsFlow={isMLEnrichmentsFlow || false}>
                                <BrowseSidebar
                                    visible
                                    isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                                    isDatasetSelection={isDatasetSelection}
                                    isAssetType={isAssetType}
                                    isProductType={isProductType}
                                />
                            </BrowseProvider>
                        </SidebarProvider>
                    )}
                    <ResultContainer>
                        {(loading || dcapLoading) && (
                            <LoadingContainer>
                                <img src={LoadingSvg} style={{ height: 80, width: 80 }} />
                            </LoadingContainer>
                        )}
                        {
                            isRoleType && <RoleEntityTableColumn />
                        }
                        {!loading && !dcapLoading && (
                            <EntityNameList
                                entities={searchResponse?.searchResults?.map((searchResult) => searchResult.entity) || []}
                                additionalPropertiesList={
                                    searchResponse?.searchResults?.map((searchResult) => ({
                                        // when we add impact analysis, we will want to pipe the path to each element to the result this
                                        // eslint-disable-next-line @typescript-eslint/dot-notation
                                        degree: searchResult['degree'],
                                        // eslint-disable-next-line @typescript-eslint/dot-notation
                                        paths: searchResult['paths'],
                                    })) || []
                                }
                                isSelectMode={isSelectMode}
                                selectedEntities={selectedEntities}
                                setSelectedEntities={setSelectedEntities}
                                bordered={false}
                                singleSelect={singleSelect}
                                showDeleteButton={showDeleteButton}
                                diffMap={diffMap}
                                onDelete={(urn, name) => handleDelete(urn, name)}
                                datasetDcapDetails={datasetDcapDetails}
                            />
                        )}
                        </ResultContainer>
                    </SearchBody>
                </Col>
                {showEditBtn && (<Col span={1} style={{borderLeft: '1px solid #D9D9D9', display: 'flex'} }>
                    <Button
                        style={{ display: 'flex', margin: 'auto'}}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: 'rgb(0, 102, 245)', fontSize: '130%'}} />}
                        onClick={onEdit}
                        />
                </Col>)}
            </Row>
            <PaginationInfoContainer>
                <PaginationInfo>
                    <b>
                        {lastResultIndex > 0 ? (page - 1) * pageSize + 1 : 0} - {lastResultIndex}
                    </b>{' '}
                    of <b>{totalResults}</b>
                </PaginationInfo>
                <StyledPagination
                    current={page}
                    pageSize={numResultsPerPage}
                    total={totalResults}
                    showLessItems
                    onChange={onChangePage}
                    showSizeChanger={totalResults > SearchCfg.RESULTS_PER_PAGE}
                    onShowSizeChange={(_currNum, newNum) => setNumResultsPerPage(newNum)}
                    pageSizeOptions={['10', '20', '50', '100']}
                />
                <span />
            </PaginationInfoContainer>
        </>
    );
};
