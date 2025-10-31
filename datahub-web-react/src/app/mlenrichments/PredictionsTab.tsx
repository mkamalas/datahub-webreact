import React, { useEffect, useState } from 'react';
import { Form, Input, Typography } from 'antd';
import { useHistory, useLocation } from 'react-router';
import { SearchOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';
import { useGetSearchResultsForMultipleQuery } from '../../graphql/search.generated';
import { useGetAuthenticatedUser } from "../useGetAuthenticatedUser";
import './MLEnrichmentsPage.less';
import { CorpUser, EntityType, SearchSortInput, MlEnrichmentsRun, SortOrder } from '../../../src/types.generated';
import { PredictionsList } from './PredictionsList';
import { predictionAttributeMapping } from './NewPredictionForm';
import { NewStyledButton } from '../shared/styleUtils';
import { useGetEnrichmentsByStatusQuery } from '../../graphql/mlEnrichments.generated';

const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #595959 !important;
        height: 34px;
        width: 220px !important;
        border-radius: 4px;
        float: right;
        margin-top: 16px;
        margin-right: 20px;
    }
    > .ant-input {
        font-size: 14px;
    }
`;
const SearchIcon = styled(SearchOutlined)`
    svg {
        height: 15px;
        width: 15px;
    }
`;

const Header = styled(Typography)`
    color: #000;
    font-family: 'Graphik UHG';
    font-size: 24px;
    font-style: normal;
    font-weight: 700;
    line-height: 32px;
`;

const Description = styled(Typography)`
    color: #595959;
    font-family: 'Graphik UHG';
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-bottom: 8px;
    border-bottom: 1px solid #e6e6e6;
`;

export const PredictionsTab = () => {
    const me = useGetAuthenticatedUser();
    const history = useHistory();
    const [pageSize, setPageSize] = useState(10);
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [refreshed, setRefreshed] = useState(false);
    const [predictionsData, setPredictionsData] = useState<any>(null);
    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    const [sortField, setSortField] = useState('lastModifiedAt');
    const [currentFilter, setCurrentFilter] = useState<{ predictionStatus: string[] } | undefined>();
    const [currentSearch, setCurrentSearch] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [dsUrn, setDsUrn] = useState<string | null>();
    const [runStatus, setRunStatus] = useState<string | null>();
    const predictionStatusFilterView = !!(dsUrn && runStatus);

    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };
    const orFilters = [
        {
            and: [
                {
                    field: 'requestor',
                    values: [user || ''],
                },
            ],
        },
    ];
    if (currentFilter?.predictionStatus) {
        orFilters.push({
            and: [
                {
                    field: 'predictionStatus',
                    values: currentFilter.predictionStatus,
                },
            ],
        });
    }
    const getProposalAttribute = (result) => {
        let returnAttribute = '';
        const attribute = result?.info?.proposalAttributeType;
        returnAttribute = getKeyByValue(predictionAttributeMapping, attribute);
        return returnAttribute;
    };

    const getCorpUser = (record) => {
        const user: CorpUser = {
            urn: record?.info?.requestor?.urn || '',
            username: record?.info?.requestor?.username || '',
            type: EntityType.CorpUser,
        };
        return user;
    };

    const { data, loading, error, refetch } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: [EntityType.MlenrichmentsRun],
                query: `${currentSearch ? `${currentSearch}` : '*'}`,
                orFilters,
                start: currentPage * pageSize,
                count: pageSize,
                sortInput: fieldSortInput,
            },
        },
        skip: predictionStatusFilterView,
    });
    const {
        data: psFilterViewData,
        loading: psFilterLoading,
        error: psFilterError,
        refetch: psFilterRefetch,
    } = useGetEnrichmentsByStatusQuery({
        variables: {
            dsUrn: dsUrn || '',
            runStatus: runStatus || '',
            start: currentPage * pageSize,
            count: pageSize,
        },
        skip: !predictionStatusFilterView,
    });

    const location = useLocation();
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        setDsUrn(params.get('dsUrn'));
        setRunStatus(params.get('runStatus'));
    }, [location]);
    if (location?.state?.refresh && !refreshed) {
        setTimeout(() => {
            refetch?.();
            setRefreshed(true);
        }, 2000);
    }
    function getKeyByValue(object: any, value: string) {
        return Object.keys(object).find((key) => object[key] === value) || '';
    }

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setCurrentFilter?.(filters);
    };

    const createPredictionData = (record) => {
        return {
            urn: record?.urn || '',
            proposalName: record?.info?.proposalName || '',
            predictionId: record?.info?.proposalRequestId || '',
            status: record?.info?.mlEnrichmentsRunJobStatus || '',
            statusDate: record?.info?.lastModified?.time || 0,
            attribute: getProposalAttribute(record),
            model: record?.info?.model?.name || '',
            user: getCorpUser(record) || '',
        };
    };
    useEffect(() => {
        if (!error && !loading && data?.searchAcrossEntities?.searchResults) {
            const newDataSource = data?.searchAcrossEntities?.searchResults.map((result) => {
                const record = result?.entity as MlEnrichmentsRun;
                return createPredictionData(record);
            });
            setTotalRecords(data?.searchAcrossEntities?.total || 0);
            setPredictionsData(newDataSource);
        } else if (!psFilterError && !psFilterLoading && psFilterViewData?.getEnrichmentsByStatus) {
            const newDataSource = psFilterViewData?.getEnrichmentsByStatus.searchResults.map((result) => {
                const record = result.entity as MlEnrichmentsRun;
                return createPredictionData(record);
            });
            setTotalRecords(psFilterViewData?.getEnrichmentsByStatus?.total || 0);
            newDataSource && setPredictionsData(newDataSource);
        }
    }, [data, loading, error, psFilterViewData, psFilterLoading, psFilterError, runStatus]);

    const ShowNewPredictionForm = () => {
        history.push('/data-forge/mlenrichments/newPrediction');
    };
    return (
        <div>
            <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                <Header>Predictions</Header>
                <Description>Predictions requested by you</Description>
            </div>
            <div className="wrapper">
                <Form style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() => {
                            ShowNewPredictionForm();
                        }}
                        id="ml-new-prediction"
                    >
                        New Prediction
                    </NewStyledButton>
                    <Form.Item>
                        <StyledSearchBar
                            size="large"
                            style={{ width: '371px', border: '1px solid #5A81AF' }}
                            placeholder="Search in predictions..."
                            type="search"
                            value={currentSearch}
                            onChange={(ev) => {
                                setCurrentSearch(ev.target.value);
                                setCurrentPage(0);
                            }}
                            allowClear
                            prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                        />
                    </Form.Item>
                </Form>
                <div className="table-container">
                    <PredictionsList
                        data={predictionsData}
                        loading={loading}
                        user={me}
                        showAction={false}
                        pageSize={pageSize}
                        setPageSize={setPageSize}
                        currentPage={currentPage}
                        setCurrentPage={setCurrentPage}
                        handleTableChange={handleTableChange}
                        totalRecords={totalRecords}
                        predictionStatusFilterView={predictionStatusFilterView}
                    />
                </div>
            </div>
        </div>
    );
};
