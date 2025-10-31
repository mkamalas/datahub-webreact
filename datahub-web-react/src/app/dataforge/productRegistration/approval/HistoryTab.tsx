import { Form, Input, Table } from 'antd';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Link } from 'react-router-dom';
import { ColumnType } from 'antd/lib/table';
import FilterIconButton from '../../../../images/FilterIconButton.png';
import './HistoryTab.less';
import { useGetApprovalActivitiesQuery } from '../../../../graphql/getApprovalActivities.generated';
import { UserPreview } from '../../components/UserPreview';
import Pagination from '../../components/PaginationButtons';
import { CorpUser, SortOrder, EventType, FacetFilterInput, SearchSortInput } from '../../../../types.generated';
import { getDatasetNameFromUrn } from '../../subscriptions/SubscriptionContext';

interface DataProductHistoryListProps {
    browsePathPrefix: string[];
    search: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    pageSize: number;
    setPageSize: (number) => void;
}

type DpHistoryProperties = {
    comment: string;
    date: string;
    user: CorpUser;
    userRole: string;
    eventType: string;
};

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


const ApprovedDataProductSearchList = ({
    browsePathPrefix: _browsePathPrefix,
    search,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
}: DataProductHistoryListProps) => {
    const { urn } = useParams<{ urn: string }>();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('auditStamp');
    const [filters, setFilters] = useState([] as FacetFilterInput[])
    const searchSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        }

    };
    const { data: result, loading, error } = useGetApprovalActivitiesQuery(
        {
            variables: {
                input: {
                    entityUrn: urn || '',
                    taskGroupUrn,
                    start: (currentPage - 1) * pageSize,
                    count: pageSize,
                    sort: searchSortInput,
                    searchText: search,
                    filters,
                },
            }
        });
    const [dataProductHistoryData, setDataProductHistoryData] = useState([] as DpHistoryProperties[]);
    useEffect(() => {
        const historyData = result?.getApprovalActivities?.approvalActivities?.map((hs) => {
                const eventFinal = formatEvent(hs?.eventType);
                const displayDate = new Date(Number(hs?.AuditStamp?.time)).toLocaleDateString();
                return {
                    comment: hs?.comment || '',
                    eventType: eventFinal,
                    userRole:
                        eventFinal === formatEvent(EventType.RegistrationSubmitted) ||
                        eventFinal === formatEvent(EventType.SubscriptionSubmitted)
                            ? ''
                            : hs?.userRole,
                    date: displayDate,
                    user: hs?.user,
                } as DpHistoryProperties;
        });
        setDataProductHistoryData(historyData || []);
    }, [result, loading]);
    const isProductUrn = urn.includes('dataProduct') || false;

    const roleFilters = [{text: "Package Owners", value: "Package Owners"},
        {text: "Package Additional", value: "Package Additional"},
        {text: "Tier 1 Governance", value: "Tier 1 Governance"},
        {text: "Tier 1 Additional", value: "Tier 1 Additional"},
        {text: "Tier 1 Delegated", value: "Tier 1 Delegated"},
        {text: "Business Owners", value: "Business Owners"},
        {text: "Technical Owners", value: "Technical Owners"},
        {text: "Technical Stewards", value: "Technical Stewards"},
        {text: isProductUrn ? "Product Owner" : 'Data Admin', value: isProductUrn ? "Product Owner" : 'Data Admin'},
    ];

    const columns: ColumnType<any>[] = [
        {
            title: 'Event',
            dataIndex: 'eventType',
            render: (text, _record: any) => <>{text}</>,
            sorter: true,
            filterIcon: (filtered) => <div className={filtered ? 'FilterIconFiltered' : 'FilterIconUnfiltered'} />,
            filtered: false,
            filters: getEventTypeFilters(),
        },
        {
            title: 'Date',
            dataIndex: 'date',
            sorter: true,
            align: 'left',
            render: (text, _record: any) => <>{text}</>,
        },
        {
            title: 'User',
            dataIndex: 'user',
            sorter: true,
            render: (text, _record: any) => (
                <>
                    <UserPreview user={text} />
                </>
            ),
        },
        {
            title: 'Approver Group',
            dataIndex: 'userRole',
            render: (text, _record: any) => <>{text}</>,
            sorter: true,
            filterIcon: (filtered) => <div className={filtered ? 'FilterIconFiltered' : 'FilterIconUnfiltered'} />,
            filtered: false,
            filters: roleFilters,
            
        },
        {
            title: 'Details',
            dataIndex: 'comment',
            render: (text, _record: any) =>
                text.toString().startsWith('urn:') ? (
                    <Link to={`/dataset/${text}`} target="_blank">
                        {getDatasetNameFromUrn(text)}
                    </Link>
                ) : (
                    <>{text}</>
                ),
        },
    ];

    const sortFieldMap = {
        eventType: 'eventType',
        date: 'auditStamp',
        user: 'user',
        userRole: 'userRole',
        comment: 'comment'
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.dataIndex] || 'auditStamp');
        setFilters(Object.keys(filters).map((key) => {
            return {
                field: key,
                values: filters[key],
            } as FacetFilterInput;
        }));
        setCurrentPage(1);
    };

    return (
        <>
            {error && <span>Error: {error.message}</span>}
            <Table
                className="dptable-history"
                loading={loading}
                columns={columns}
                dataSource={dataProductHistoryData}
                pagination={false}
                onChange={handleTableChange}
            />
            <Pagination
                currentPage={currentPage}
                totalCount={result?.getApprovalActivities?.total || 0}
                pageSize={pageSize}
                onShowSizeChange={(_currNum, newNum) => {
                    setPageSize(newNum);
                    setCurrentPage(1);
                }}
                onPageChange={(page) => setCurrentPage(page)}
                showSizeChanger
                pageSizeOptions={['10', '20', '50']}
            />
        </>
    );
};

export const HistoryTab = (): JSX.Element => {
    const searchPrefix = [];
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchedText, setSearchedText] = useState<string>('');

    return (
        <div className="history-wrapper">
            <div className="inner-wrapper">
                <Form layout="vertical">
                    <Form.Item label="Filter by keyword">
                        <div className="row-flex">
                            <Input
                                prefix={<img src={FilterIconButton} alt="filter" />}
                                size="large"
                                style={{ width: '371px', height: '48px', border: '1px solid #5A81AF' }}
                                type="search"
                                value={searchedText}
                                allowClear
                                onChange={(ev) => {
                                    setSearchedText(ev.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                    </Form.Item>
                </Form>
                <ApprovedDataProductSearchList
                    search={searchedText}
                    browsePathPrefix={searchPrefix}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    pageSize={pageSize}
                    setPageSize={setPageSize}
                />
            </div>
        </div>
    );
};
