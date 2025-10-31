import { Form, message, Tooltip } from 'antd';
import { ColumnType } from 'antd/es/table';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetSearchResultsForMultipleWithRelationshipsQuery } from '../../../graphql/search.generated';
import { useGetUserGroupsQuery } from '../../../graphql/user.generated';
import { CorpGroup, EntityType,ProductAccess, SearchSortInput, SortOrder } from '../../../types.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { ClearIcon, MyDataDescription, MyDataHeader, SearchIcon, StyledSearchBar } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { useGetMetadataFailedTestsDetails } from '../useGetMetadataFailedTestsDetails';
import { ShowBanner } from '../ShowBanner';

interface DatasetSearchListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
}

const DatasetSearchList = ({ search, currentPage, setCurrentPage }: DatasetSearchListProps) => {
    const pageSize = 10;
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('');
    const user = useGetAuthenticatedUser();
    const userUrn = user?.corpUser?.urn;

    const {
        loading: loadingUser,
        error: errorUser,
        data: dataUser,
    } = useGetUserGroupsQuery({
        variables: {
            urn: userUrn || '',
            start: 0,
            count: 100,
        },
        skip: !userUrn,
    });

    const relationships = dataUser?.corpUser?.relationships?.relationships;
    const userAndGroups = [userUrn || ''].concat(relationships?.map((rel) => (rel.entity as CorpGroup).urn) || []);
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };
    const {
        loading,
        data: datasetList,
        error,
    } = useGetSearchResultsForMultipleWithRelationshipsQuery({
        variables: {
            input: {
                types: [EntityType.Dataset],
                query: `${search ? `${search}` : '*'}`,
                orFilters: [{
                    and: [{
                        field: 'owners',
                        values: userAndGroups,
                    }]
                }],
                start: currentPage * pageSize,
                count: pageSize,
                ...(sortField && { sortInput: fieldSortInput })
            },
        },
        skip: loadingUser || !!errorUser,
    });
    const entityRegistry = useEntityRegistry();
    const columns: ColumnType<any>[] = [
        {
            title: 'Dataset Name',
            dataIndex: 'name',
            sorter: true,
            width: 400,
            render: (text, record: any) => (
                <>
                    <div
                        style={{
                            maxWidth: '750px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        <Link
                            to={entityRegistry.getEntityUrl(EntityType.Dataset, record?.urn)}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            <Tooltip title={entityRegistry.getDisplayName(EntityType.Dataset, record)} placement="topLeft">
                                {entityRegistry.getDisplayName(EntityType.Dataset, record)}
                            </Tooltip>
                        </Link>
                    </div>
                </>
            ),
        },
        {
            title: 'Environment',
            dataIndex: 'origin',
            sorter: true,
            width: 180,
        },
        {
            title: 'Platform',
            dataIndex: 'platform',
            sorter: true,
            width: 180,
            render: (platform) => platform?.properties?.displayName || platform?.name,
        },
        {
            title: 'Data Product',
            dataIndex: 'incoming',
            width: 180,
            render: (incoming) => (
                <>
                    <div style={{ color: '#0066F5' }}>
                        {incoming?.relationships
                            ?.filter((rel) => rel.type === 'Registers')
                            ?.filter(
                                (rel) =>
                                    rel?.entity?.properties?.productAccess !== ProductAccess.Private &&
                                    rel?.entity?.properties?.latestVersion === true,
                            )?.length || 0}
                    </div>
                </>
            ),
        },
        {
            title: 'Subscriptions',
            dataIndex: 'incoming',
            width: 180,
            render: (incoming) => (
                <div style={{ color: '#0066F5' }}>
                    {incoming?.relationships?.filter((rel) => rel.type === 'Subscribes')?.length || 0}
                </div>
            ),
        },
    ];
    const sortFieldMap = {
        'Dataset Name': 'id',
        Environment: 'origin',
        Platform: 'platform.keyword',
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.title] || '');
    };

    useEffect(() => {
        if (error || errorUser) {
            message.error({
                content: "We're currently unable to load your data. Please refresh this page or contact Catalog Support if the issue continues",
                duration: 10,
            });
        }
    }, [error, errorUser]);

    return (
        <>
            <StyledTable
                onChange={handleTableChange}
                loading={loading || loadingUser}
                columns={columns}
                dataSource={datasetList?.searchAcrossEntities?.searchResults.map((item) => item.entity)}
                size="large"
                pagination={{
                    simple: true,
                    pageSize,
                    current: currentPage + 1,
                    total: datasetList?.searchAcrossEntities?.total || 0,
                    onChange: (page) => {
                        setCurrentPage(page - 1);
                    },
                }}
            />
        </>
    );
};

export const DatasetsTab = () => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(0);
    const me = useGetAuthenticatedUser();
    const user = me?.corpUser?.urn;
    const showMetadataFailedTests = me?.platformPrivileges?.enableFailedMetadataTests ?? false;
    const metadataFailedTestsDetails = useGetMetadataFailedTestsDetails(me?.corpUser?.urn as string);
    let datasetsCount: number | undefined;
    let tagsList: { urn: string }[] | undefined;

    if (showMetadataFailedTests && me && me?.corpUser) {
        datasetsCount = metadataFailedTestsDetails.datasetsCount;
        tagsList = metadataFailedTestsDetails.tagsList;
    }

    return (
        <>
         <div
            style={{
                width: '1430px',
                padding: '24px',
                paddingTop: '12px',
                border: '1px solid #ADC0D7',
                boxShadow: '2px 4px 8px 0px rgba(0, 0, 0, 0.15)',
                margin: '0 0 8px 0',
                minHeight: 'calc(100vh - 300px)',
            }}
        >
            <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                <MyDataHeader>Datasets</MyDataHeader>
                <MyDataDescription>Datasets that you own</MyDataDescription>
            </div>

            {showMetadataFailedTests && datasetsCount ? <ShowBanner text="Failed metadata tests identified." link="Show datasets." tagsList={tagsList} user={user} panelWidth="97%" /> : <></>}

            <Form>
                    <Form.Item label="">
                        <div className="row-flex" style={{justifyContent: 'flex-end' , padding: '11px'}}>
                            <StyledSearchBar
                                allowClear={{ clearIcon: <ClearIcon /> }}
                                prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                size="large"
                                style={{ width: '220px', height: '32px', border: ' 1px solid #595959' }}
                                placeholder="Search in Datasets..."
                                type="search"
                                value={currentSearch}
                                onChange={(ev) => {
                                    setCurrentSearch(ev.target.value);
                                    setCurrentPage(0);
                                }}
                            />
                        </div>
                    </Form.Item>
                </Form>
                <DatasetSearchList
                        search={currentSearch}
                        currentPage={currentPage}
                        setCurrentPage={setCurrentPage}
                    />
            </div>
        </>
    );
};
