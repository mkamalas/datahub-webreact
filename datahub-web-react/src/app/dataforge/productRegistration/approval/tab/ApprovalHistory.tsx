import { SearchOutlined } from '@ant-design/icons';
import { Input, Pagination } from 'antd';
import { ColumnType } from 'antd/lib/table';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled, { css } from 'styled-components/macro';
import { useGetApprovalActivitiesQuery } from '../../../../../graphql/getApprovalActivities.generated';
import {
    DataAsset,
    DataAssetStatus,
    DataProduct,
    DfSubscription,
    DfSubscriptionBundle,
    EntityType,
    EventType,
    FacetFilterInput,
    SearchSortInput,
    SortOrder
} from '../../../../../types.generated';
import { useEntityContext } from '../../../../entity/shared/EntityContext';
import { StyledTable } from '../../../../entity/shared/components/styled/StyledTable';
import { UserPreview } from '../../../components/UserPreview';
import { ProductStatus, SubscriptionStatus, findTaskGroup } from '../../../shared';

const StyledTableWithBorder = styled(StyledTable)`
  &&& .ant-table-cell {
    border: 1px solid #0000000F
  }
`;

export const Container = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding-top: 32px;
    ${css`
        .ant-pagination {
            padding: 4px 20px 20px 20px;
            width: 100%;
            display: flex;
            justify-content: end;
        }
        .ant-input-affix-wrapper {
            border: 1px solid #595959;
            border-radius: 4px;
        }
    `}
`;

export const SearchBar = styled.div`
    display: flex;
    justify-content: end;
    width: 100%;
    padding-right: 24px;
`;

const ApprovalHistory = () => {
    const { entityType, entityData } = useEntityContext();

    const formatEvent = (eventType) => {
        const getEvent = eventType.toLowerCase().split('_');
        let eventFinal = '';
        getEvent?.forEach((word) => {
            eventFinal = eventFinal.concat(`${word.charAt(0).toUpperCase() + word.slice(1)} `);
        });
        return eventFinal;
    };

    const getEventTypeFilters = () => {
        const eventTypes = Object.values(EventType);
        return eventTypes
            .sort((a, b) => a?.toString().localeCompare(b.toString()))
            .map((event) => {
                return { text: formatEvent(event), value: event.toString() };
            });
    };

    const sortFieldMap = {
        eventType: 'eventType',
        date: 'auditStamp',
        user: 'user',
        userRole: 'userRole',
        comment: 'comment',
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.dataIndex] || 'auditStamp');
        setFilters(
            Object.keys(filters).map((key) => {
                return {
                    field: key,
                    values: filters[key],
                } as FacetFilterInput;
            }),
        );
        setCurrentPage(1);
    };

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchedText, setSearchedText] = useState<string>('');

    const columns: ColumnType<any>[] = [
        {
            title: 'Event',
            dataIndex: 'eventType',
            render: (text, _record: any) => <>{text}</>,
            sorter: true,
            width: 200,
            onCell: (record) => ({rowSpan: record?.rowSpan === undefined ? 1 : record?.rowSpan}),
            filters: getEventTypeFilters(),
        },
        {
            title: 'Date',
            dataIndex: 'date',
            sorter: true,
            align: 'left',
            render: (text, _record: any) => <>{text}</>,
            onCell: (record) => ({rowSpan: record?.rowSpan === undefined ? 1 : record?.rowSpan}),
            width: 150,
        },
        {
            title: 'User',
            dataIndex: 'user',
            render: (text, _record: any) => (
                <>
                    <UserPreview user={text} />
                </>
            ),
            width: 200,
            onCell: (record) => ({rowSpan: record?.rowSpan === undefined ? 1 : record?.rowSpan}),
        },
        {
            title: 'Approver Group',
            dataIndex: 'userRole',
            width: 350,
            onCell: (record) => ({rowSpan: record?.rowSpan === undefined ? 1 : record?.rowSpan}),
        },
        ... entityType === EntityType.DfSubscriptionBundle ? [
            {
            title: 'Data Product',
            dataIndex: 'dataProduct',
            width: 350,
            },
            {
                title: 'Platform Instance',
                dataIndex: 'platformInstance',
                width: 350,
            }] 
            : [],
        {
            title: 'Details',
            dataIndex: 'comment',
            width: 450,
            onCell: (record) => ({rowSpan: record?.rowSpan === undefined ? 1 : record?.rowSpan}),
        },
    ];

    const taskGroups = (entityData as any)?.taskGroups;
    let isDraft = false;
    if (entityType === EntityType.DataAsset) {
        isDraft = (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.Draft || false;
    } else if (entityType === EntityType.DataProduct) {
        isDraft = (entityData as DataProduct)?.properties?.productStatus === ProductStatus.Draft || false;
    } else if (entityType === EntityType.DfSubscription) {
        isDraft = (entityData as DfSubscription)?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing || false;
    } else if(entityType === EntityType.DfSubscriptionBundle) {
        isDraft = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0]?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing || false;
    }

    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();

    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('auditStamp');
    const [filters, setFilters] = useState([] as FacetFilterInput[]);
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };
    const { data, loading, error } = useGetApprovalActivitiesQuery({
        variables: {
            input: {
                entityUrn: entityData?.urn || '',
                taskGroupUrn: !taskGroupUrn?.startsWith('urn:li:taskGroup') ? findTaskGroup(taskGroups, null)?.urn : taskGroupUrn,
                start: (currentPage - 1) * pageSize,
                count: pageSize,
                sort: fieldSortInput,
                searchText: searchedText,
                filters,
            },
        },
        skip: !entityData?.urn || isDraft,
    });

    const [entityHistoryData, setEntityHistoryData] = useState([]);

    useEffect(() => {
        const historyData = data?.getApprovalActivities?.approvalActivities?.map((hs) => {
            const eventFinal = formatEvent(hs?.eventType);
            const displayDate = moment(hs?.AuditStamp?.time)?.format('MM/DD/YYYY').toString();
            return {
                comment: hs?.comment || '',
                eventType: eventFinal,
                userRole:
                    eventFinal === formatEvent(EventType.AssetSubmitted) ||
                    eventFinal === formatEvent(EventType.RegistrationSubmitted) ||
                    eventFinal === formatEvent(EventType.SubscriptionSubmitted)
                        ? ''
                        : hs?.userRole,
                date: displayDate,
                actualTimestamp: hs?.AuditStamp?.time,
                dataProduct: hs?.parentEntity?.dfSubscriptionMVP ? (hs?.parentEntity as DfSubscription)?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name + " " + (hs?.parentEntity as DfSubscription)?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion : '',
                platformInstance: hs?.parentEntity?.dfSubscriptionMVP ? (hs?.parentEntity as DfSubscription)?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName + '-' + (hs?.parentEntity as DfSubscription)?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId : '',
                user: hs?.user,
            };
        }) as [];

        // Calculate rowSpan for each row
        const historyDataWithRowSpan = entityType === EntityType.DfSubscriptionBundle ? historyData?.map((row, index) => {
            let rowSpan = 1;

            const previousRowIndex = index - 1;
            const previousValueMatches = 
                previousRowIndex >= 0 &&
                (
                    row.eventType === historyData[previousRowIndex].eventType &&
                    row.actualTimestamp === historyData[previousRowIndex].actualTimestamp &&
                    row.user?.urn === historyData[previousRowIndex].user?.urn &&
                    row.userRole === historyData[previousRowIndex].userRole &&
                    row.comment === historyData[previousRowIndex].comment
                );
            if (!previousValueMatches) {
                for (let i = index + 1; i < historyData.length; i++) {
                    if (
                        row.eventType === historyData[i].eventType &&
                        row.actualTimestamp === historyData[i].actualTimestamp &&
                        row.user?.urn === historyData[i].user?.urn &&
                        row.userRole === historyData[i].userRole &&
                        row.comment === historyData[i].comment
                    ) {
                        rowSpan++;
                    } else {
                        break;
                    }
                }
            } else {
                rowSpan = 0; // If the previous row matches, set rowSpan to 0
            }
            return { ...row, rowSpan };
        })
        : historyData;
        setEntityHistoryData(historyDataWithRowSpan || []);
    }, [data, loading]);

    const StyledTableForEntity = (props) => {
        return entityType === EntityType.DfSubscriptionBundle 
            ? <StyledTableWithBorder {...props} /> 
            : <StyledTable {...props} />;  
    };
    
    return (
        <Container>
            <SearchBar>
                <Input
                    placeholder="Search in events..."
                    style={{ width: '220px' }}
                    allowClear
                    prefix={<SearchOutlined />}
                    onChange={(e) => {
                        setSearchedText(e?.target?.value);
                    }}
                />
            </SearchBar>
            {error && <span>Error: {error.message}</span>}
            <StyledTableForEntity
                dataSource={entityHistoryData}
                loading={loading}
                columns={columns}
                pagination={false}
                onChange={handleTableChange}
            />
            <Pagination
                current={currentPage}
                total={data?.getApprovalActivities?.total || 0}
                pageSize={pageSize}
                onShowSizeChange={(_currNum, newNum) => {
                    setPageSize(newNum);
                    setCurrentPage(1);
                }}
                onChange={(page) => setCurrentPage(page)}
                showSizeChanger
                defaultPageSize={10}
            />
        </Container>
    );
};

export default ApprovalHistory;
