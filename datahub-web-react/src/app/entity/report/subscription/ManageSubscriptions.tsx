import React, { useEffect, useRef, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import type { InputRef } from 'antd';
import { Button, Input, message, Space, Spin } from 'antd';
import type { ColumnType, ColumnsType } from 'antd/es/table';
import type { FilterConfirmProps } from 'antd/es/table/interface';
import moment from 'moment';
import styled from 'styled-components';
import { useGetLcraReportQuery } from '../../../../graphql/report.generated';
import { EntityType } from '../../../../types.generated';
import { useGetAuthenticatedUserAndState } from '../../../useGetAuthenticatedUser';
import { StyledTable } from '../../shared/components/styled/StyledTable';
import TabToolbar from '../../shared/components/styled/TabToolbar';
import FilterAndExportHeader from '../components/FilterAndExportHeader';
import SearchBar from '../components/SearchBar';
import {
    FETCH_ENTITIES_IN_SINGLE_REQUEST,
    SubscriptionsColumnFilters,
    filterUniqueReport,
    sanitizeEnums,
    sanitizeTimestamp,
} from '../utils';
import IntendedUse from './IntendedUse';

const SourceContainer = styled.div``;

const PageContainer = styled.span`
    width: 100%;
`;

// All of the data for Subscriptions, used to populate subscription table
export interface SubscriptionsTableData {
    urn: string;
    name: string;
    nameHyperlink: string;
    status: string;
    statusHyperlink: string;
    epochSubmissionDate: number;
    submissionDate: number;
    daysPending: number;
    subscribedTo: string;
    subscribedToHyperlink: string;
    subscribedToPackage: string;
    resourceGroup: string;
    dataAccessGroupHyperlink: string;
    dataAccessGroup: string;
    platform: string;
    instance: string;
    developmentLifecycle: string;
    epochStartDate: number;
    startDate: number;
    epochEndDate: number;
    endData: number;
    relatedDUR: string;
    intendedUse: string;
    businessServing: string;
    businessSponsor: string;
    businessReason: string;
    dataActivity: string;
    dataAccessedBy: string;
    otherDetails: string;
    hasSecureShareProfile: string;
    hasExternalParty: string;
    dataConsumptionEnvironment: string;
    targetApplicationCompliance: string;
    dataLinkedOrAggregated: string;
    dataLinkedOrAggregatedInfo: string;
    offshoreResourcesUsed: string;
    globalLegalReviewNumber: string;
    attachmentIncluded: string;
    totalInfoRequests: number;
    epochDenialDate: number;
    denialDate: number;
    epochDecisionDate: number;
    decisionDate: number;
    deniedBy: string;
    governanceApprovers: string;
    denialReason: string;
}

const DEFAULT_PAGE_SIZE = 10;

type DataIndex = keyof SubscriptionsTableData;

export const ManageSubscriptions = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchColumnText, setSearchColumnText] = useState('');
    const [searchedColumn, setSearchedColumn] = useState('');
    const searchInput = useRef<InputRef>(null);
    const { data: authMe, loading: userLoading } = useGetAuthenticatedUserAndState();
    const testing = (authMe && authMe.platformPrivileges.enableTestingPackage) || false;

    const handleSearch = (
        selectedKeys: string[],
        confirm: (param?: FilterConfirmProps) => void,
        dataIndex: DataIndex,
    ) => {
        confirm();
        setSearchColumnText(selectedKeys[0]);
        setSearchedColumn(dataIndex);
    };

    const handleReset = (clearFilters: () => void, confirm: (param?: FilterConfirmProps) => void) => {
        clearFilters();
        setSearchColumnText('');
        confirm();
    };

    // Implements functionality for searching within columns
    const getColumnSearchProps = (dataIndex: DataIndex): ColumnType<SubscriptionsTableData> => ({
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
            <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
                <Input
                    ref={searchInput}
                    placeholder={`Search ${dataIndex}`}
                    value={selectedKeys[0]}
                    onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                    onPressEnter={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
                    style={{ marginBottom: 8, display: 'block' }}
                />
                <Space>
                    <Button
                        type="primary"
                        onClick={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
                        icon={<SearchOutlined />}
                        size="small"
                        style={{ width: 90 }}
                    >
                        Search
                    </Button>
                    <Button
                        onClick={() => clearFilters && handleReset(clearFilters, confirm)}
                        size="small"
                        style={{ width: 90 }}
                    >
                        Reset
                    </Button>
                    <Button
                        type="link"
                        size="small"
                        onClick={() => {
                            close();
                        }}
                    >
                        close
                    </Button>
                </Space>
            </div>
        ),
        filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />,
        onFilter: (value, record) =>
            record[dataIndex]
                .toString()
                .toLowerCase()
                .includes((value as string).toLowerCase()),
        onFilterDropdownOpenChange: (visible) => {
            if (visible) {
                setTimeout(() => searchInput.current?.select(), 100);
            }
        },
        render: (text, record) => {
            {
                if (searchedColumn === dataIndex && dataIndex === 'name') {
                    return (
                        <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {searchColumnText}
                        </a>
                    );
                } if (searchedColumn !== dataIndex && dataIndex === 'name') {
                    return (
                        <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {text}
                        </a>
                    );
                } if (searchedColumn !== dataIndex && dataIndex === 'subscribedTo') {
                    return (
                        <a href={record.subscribedToHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {text}
                        </a>
                    );
                } if (searchedColumn !== dataIndex && dataIndex === 'subscribedTo') {
                    return (
                        <a href={record.subscribedToHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {text}
                        </a>
                    );
                } if (searchedColumn === dataIndex) {
                    return searchColumnText;
                } 
                    return text;
                
            }
        },
    });

    // Columns for the subscription table
    const columns: ColumnsType<SubscriptionsTableData> = [
        {
            title: 'Subscription Name',
            dataIndex: 'name',
            key: 'name',
            width: 220,
            fixed: 'left',
            render: (text, record) => (
                <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            ...getColumnSearchProps('name'),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 250,
            render: (text, record) => (
                <a href={record.statusHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            filters: [
                {
                    text: 'Editing',
                    value: 'Editing',
                },
                {
                    text: 'Pending Approval',
                    value: 'Pending Approval',
                },
                {
                    text: 'Active',
                    value: 'Active',
                },
                {
                    text: 'Approval Denied',
                    value: 'Approval Denied',
                },
                {
                    text: 'Errors',
                    value: 'Errors',
                },
                {
                    text: 'Expired',
                    value: 'Expired',
                },
                {
                    text: 'Revoked',
                    value: 'Revoked',
                },
                {
                    text: 'Cancelled',
                    value: 'Cancelled',
                },
            ],
            onFilter: (value, record) => record.status.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Submission Date',
            dataIndex: 'submissionDate',
            key: 'submissionDate',
            width: 250,
            sorter: (a, b) => a.epochSubmissionDate - b.epochSubmissionDate,
        },
        {
            title: 'Days Pending',
            dataIndex: 'daysPending',
            key: 'daysPending',
            width: 250,
            sorter: (a, b) => a.daysPending - b.daysPending,
        },
        {
            title: 'Product Subscribed To',
            dataIndex: 'subscribedTo',
            key: 'subscribedTo',
            width: 250,
            render: (text, record) => (
                <a href={record.subscribedToHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            ...getColumnSearchProps('subscribedTo'),
        },
        {
            title: 'Resource Group',
            dataIndex: 'resourceGroup',
            key: 'resourceGroup',
            filters: [],
            onFilter: (value, record) =>
                record.resourceGroup.toString().toLowerCase() === (value as string).toLowerCase(),
            width: 250,
        },
        {
            title: 'Access Group',
            dataIndex: 'dataAccessGroup',
            key: 'dataAccessGroup',
            filters: [],
            onFilter: (value, record) =>
                record.dataAccessGroup.toString().toLowerCase() === (value as string).toLowerCase(),
            render: (text, record) => (
                <a href={record.dataAccessGroupHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            width: 250,
        },
        {
            title: 'Platform',
            dataIndex: 'platform',
            key: 'platform',
            filters: [],
            width: 250,
            onFilter: (value, record) =>
                record.platform
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Instance',
            dataIndex: 'instance',
            key: 'instance',
            filters: [],
            width: 250,
            onFilter: (value, record) =>
                record.instance
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Development Lifecycle',
            dataIndex: 'developmentLifecycle',
            key: 'developmentLifecycle',
            width: 250,
            filters: [
                {
                    text: 'Ongoing',
                    value: 'Ongoing',
                },
                {
                    text: 'POC',
                    value: 'POC',
                },
                {
                    text: 'Project',
                    value: 'Project',
                },
            ],
            onFilter: (value, record) =>
                record.developmentLifecycle.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Requested Data Access Start Date',
            dataIndex: 'startDate',
            key: 'startDate',
            width: 250,
            sorter: (a, b) => a.epochStartDate - b.epochStartDate,
        },
        {
            title: 'Requested Data Access End Date',
            dataIndex: 'endDate',
            key: 'endDate',
            width: 250,
            sorter: (a, b) => a.epochEndDate - b.epochEndDate,
        },
        {
            title: 'Related DUR',
            dataIndex: 'relatedDUR',
            key: 'relatedDUR',
            width: 250,
            ...getColumnSearchProps('relatedDUR'),
        },
        {
            title: 'Intended Use',
            dataIndex: 'intendedUse',
            key: 'intendedUse',
            width: 250,
            render: (text, _, index) => <IntendedUse key={Math.random()} text={text} />,
        },
        {
            title: 'Business Serving',
            dataIndex: 'businessServing',
            key: 'businessServing',
            width: 250,
            filters: [],
            onFilter: (value, record) =>
                record.businessServing
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Business Sponsor',
            dataIndex: 'businessSponsor',
            key: 'businessSponsor',
            width: 250,
            ...getColumnSearchProps('businessSponsor'),
        },
        {
            title: 'Business Reason',
            dataIndex: 'businessReason',
            key: 'buisnessReason',
            width: 250,
            filters: [],
            onFilter: (value, record) =>
                record.businessReason
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Data Activity',
            dataIndex: 'dataActivity',
            key: 'dataActivity',
            width: 250,
            filters: [
                {
                    text: 'Data Analytics',
                    value: 'Data Analytics',
                },
                {
                    text: 'Data Exploration',
                    value: 'Data Exploration',
                },
                {
                    text: 'Data Externalization',
                    value: 'Data Externalization',
                },
                {
                    text: 'Data Movement',
                    value: 'Data Movement',
                },
                {
                    text: 'Operations & Maintenance',
                    value: 'Operations & Maintenance',
                },
            ],
            onFilter: (value, record) =>
                record.dataActivity
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Who Will Have Access?',
            dataIndex: 'dataAccessedBy',
            key: 'dataAccessedBy',
            width: 250,
            filters: [
                {
                    text: 'Internal',
                    value: 'Internal',
                },
                {
                    text: 'External',
                    value: 'External',
                },
                {
                    text: 'Affiliates',
                    value: 'Affiliates',
                },
                {
                    text: 'Other',
                    value: 'Other',
                },
            ],
            onFilter: (value, record) =>
                record.dataAccessedBy
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: "Details of 'Other' [text]",
            dataIndex: 'otherDetails',
            key: 'otherDetails',
            width: 250,
        },
        {
            title: 'SecureShareProflile',
            dataIndex: 'hasSecureShareProfile',
            key: 'hasSecureShareProfile',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'NO',
                    value: 'NO',
                },
            ],
            onFilter: (value, record) =>
                record.hasSecureShareProfile
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Vendor Contracting & Risk Assmnt',
            dataIndex: 'hasExternalParty',
            key: 'hasExternalParty',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'NO',
                    value: 'NO',
                },
            ],
            onFilter: (value, record) =>
                record.hasExternalParty.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'How Data Will Be Consumed',
            dataIndex: 'dataConsumptionEnvironment',
            key: 'dataConsumptionEnvironment',
            width: 250,
            filters: [
                {
                    text: 'Query In Place',
                    value: 'Query In Place',
                },
                {
                    text: 'Target Application',
                    value: 'Target Application',
                },
            ],
            onFilter: (value, record) =>
                record.dataConsumptionEnvironment.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Target App Compliant?',
            dataIndex: 'targetApplicationCompliance',
            key: 'targetApplicationCompliance',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'UNSURE',
                    value: 'UNSURE',
                },
            ],
            onFilter: (value, record) =>
                record.targetApplicationCompliance.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Data Linked/Aggregated',
            dataIndex: 'dataLinkedOrAggregated',
            key: 'dataLinkedOrAggregated',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'NO',
                    value: 'NO',
                },
            ],
            onFilter: (value, record) =>
                record.dataLinkedOrAggregated.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Explanation of Planned Activities',
            dataIndex: 'dataLinkedOrAggregatedInfo',
            key: 'dataLinkedOrAggregatedInfo',
            width: 250,
        },
        {
            title: 'Offshore Resources Access',
            dataIndex: 'offshoreResourcesUsed',
            key: 'offshoreResourcesUsed',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'NO',
                    value: 'NO',
                },
            ],
            onFilter: (value, record) =>
                record.offshoreResourcesUsed.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'GLR Record',
            dataIndex: 'globalLegalReviewNumber',
            key: 'globalLegalReviewNumber',
            width: 250,
        },
        {
            title: 'Attachment',
            dataIndex: 'attachmentIncluded',
            key: 'attachmentIncluded',
            width: 250,
            filters: [
                {
                    text: 'YES',
                    value: 'YES',
                },
                {
                    text: 'NO',
                    value: 'NO',
                },
            ],
            onFilter: (value, record) =>
                record.attachmentIncluded.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Total Info Requests',
            dataIndex: 'totalInfoRequests',
            key: 'totalInfoRequests',
            width: 250,
        },
        {
            title: 'Decision Date',
            dataIndex: 'decisionDate',
            key: 'decisionDate',
            width: 250,
            sorter: (a, b) => a.epochDecisionDate - b.epochDecisionDate,
        },
        {
            title: 'Governance Approvers',
            dataIndex: 'governanceApprovers',
            key: 'governanceApprovers',
            width: 300,
        },
        {
            title: 'Denial Date',
            dataIndex: 'denialDate',
            key: 'denialDate',
            width: 250,
            sorter: (a, b) => a.epochDenialDate - b.epochDenialDate,
        },
        {
            title: 'Denied By',
            dataIndex: 'deniedBy',
            key: 'deniedBy',
            width: 250,
            ...getColumnSearchProps('deniedBy'),
        },
        {
            title: 'Denial Reason',
            dataIndex: 'denialReason',
            key: 'denialReason',
            width: 250,
        },
    ];

    const [allColumns] = useState<ColumnsType<SubscriptionsTableData>>(columns);
    const [currentColumns, setCurrentColumns] = useState<ColumnsType<SubscriptionsTableData>>(columns);
    const [modalSelectedColumns, setModalSelectedColumns] = useState<ColumnsType<SubscriptionsTableData>>(columns);

    const [dateRange, setDateRange] = useState<[number, number]>([
        moment().utcOffset(0, true).startOf('M').valueOf(),
        moment().utcOffset(0, true).endOf('M').valueOf(),
    ]);
    const [fetchReport, setFetchReport] = useState<boolean>(false);
    const [tableData, setTableData] = useState<SubscriptionsTableData[]>([]);
    const [originalTableData, setOriginalTableData] = useState<SubscriptionsTableData[]>([]);
    const [excelData, setExcelData] = useState<SubscriptionsTableData[]>([]);

    const [isLoading, setIsLoading] = useState<boolean>(false);

    // Main query for fetching LCRA Report Data
    const { refetch } = useGetLcraReportQuery({
        variables: {
            input: {
                type: EntityType.DfSubscription,
                count: 1,
                keepAlive: '2m',
                startTimestamp: dateRange[0],
                endTimestamp: dateRange[1],
            },
        },
        skip: true,
    });

    const clearColumnFilters = () => {
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[5].title) {
                    col.filters = [];
                } else if (col.title === columns[6].title) {
                    col.filters = [];
                } else if (col.title === columns[7].title) {
                    col.filters = [];
                } else if (col.title === columns[8].title) {
                    col.filters = [];
                } else if (col.title === columns[14].title) {
                    col.filters = [];
                } else if (col.title === columns[16].title) {
                    col.filters = [];
                }
                return col;
            });
            return newCols;
        });
    };

    useEffect(() => {
        const { rGFilter, agFilter, platformFilter, instanceFilter, businessServingFilter, businessReasonFilter } =
            SubscriptionsColumnFilters(tableData);
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[5].title) {
                    col.filters = rGFilter;
                } else if (col.title === columns[6].title) {
                    col.filters = agFilter;
                } else if (col.title === columns[7].title) {
                    col.filters = platformFilter;
                } else if (col.title === columns[8].title) {
                    col.filters = instanceFilter;
                } else if (col.title === columns[14].title) {
                    col.filters = businessServingFilter;
                } else if (col.title === columns[16].title) {
                    col.filters = businessReasonFilter;
                }
                return col;
            });
            return newCols;
        });
        return () => {
            clearColumnFilters();
        };
    }, [tableData]);

    // First call in the recurison process, when date range is
    // automatically set as start and end of the current month.
    // Why useEffect with "userLoading" as dependency ? -> "testing" is taking time to load
    useEffect(() => {
        if (!userLoading) {
            setIsLoading(true);
            setOriginalTableData([]);
            setExcelData([]);
            setTableData([]);
            fetchNextData();
            setFetchReport(false);
        }
        return () => {
            setOriginalTableData([]);
            setTableData([]);
            setExcelData([]);
        };
    }, [userLoading]);

    // Function for refetching, recursive when dealing with large amounts of data
    let nextScrollId: string | null = null;
    const [isDone, setIsDone] = useState<boolean>(false);

    const fetchNextData = () => {
        refetch({
            input: {
                type: EntityType.DfSubscription,
                count: FETCH_ENTITIES_IN_SINGLE_REQUEST,
                keepAlive: '2m',
                scrollId: nextScrollId,
                startTimestamp: dateRange[0],
                endTimestamp: dateRange[1],
            },
        })
            .then((res) => {
                // Getting data from report and populating table
                const subscriptionReport = res.data.getLCRAReport.reportResults;
                const allData = subscriptionReport
                    ?.map((report) => {
                        const platform = report?.platform
                            ?.map((platform) => platform?.properties?.displayName)
                            .join(', ');
                        const platformInstance = report?.platformInstance
                            ?.map((platformInstance) => platformInstance?.instanceId)
                            .join(', ');
                        return {
                            urn: report?.urn || '-',
                            name: report?.name || '-',
                            nameHyperlink: report?.nameHyperlink || '-',
                            status: sanitizeEnums(report?.status || '-'),
                            statusHyperlink: report?.statusHyperlink || '-',
                            epochSubmissionDate: report?.submissionTimestamp || 0,
                            submissionDate: sanitizeTimestamp(report?.submissionTimestamp),
                            daysPending: report?.pendingDays,
                            subscribedTo:
                                `${report?.subscribedTo?.name  } ${  report?.subscribedTo?.properties?.productVersion}` ||
                                '-',
                            subscribedToHyperlink: report?.subscribedToHyperlink || '-',
                            subscribedToPackage:
                                report?.subscribedTo?.glossaryTerms?.terms
                                    ?.filter(
                                        (glossaryTerm) =>
                                            glossaryTerm?.term?.parentNodes?.count === 2 &&
                                            glossaryTerm?.term?.parentNodes?.nodes[0].urn ===
                                                'urn:li:glossaryNode:Package',
                                    )
                                    ?.map((glossaryTerm) => glossaryTerm?.term?.properties?.name)
                                    ?.at(0) || '-',
                            resourceGroup: report?.resourceGroup || '-',
                            dataAccessGroupHyperlink: report?.dataAccessGroupHyperlink || '-',
                            dataAccessGroup: report?.dataAccessGroup || '-',
                            platform: platform || '-',
                            instance: platformInstance || '-',
                            developmentLifecycle: report?.developmentLifecycle || '-',
                            epochStartDate: report?.startTimestamp || 0,
                            startDate: sanitizeTimestamp(report?.startTimestamp),
                            epochEndDate: report?.endTimestamp || 0,
                            endDate: sanitizeTimestamp(report?.endTimestamp),
                            relatedDUR: report?.relatedDUR?.map((dur) => dur).join(', ') || '-',
                            intendedUse: report?.intendedUse || '-',
                            businessServing: report?.businessServing?.map((business) => business).join(', ') || '-',
                            businessSponsor:
                                report?.businessSponsor
                                    ?.map((corpusers) => corpusers?.properties?.displayName)
                                    .join(', ') || '-',
                            businessReason: report?.businessReason?.map((business) => business === 'Marketing' ? 'Marketing (Sell new products per HIPAA)' : business).join(', ') || '-',
                            dataActivity: sanitizeEnums(report?.dataActivity || '-'),
                            dataAccessedBy:
                                report?.dataAccessedBy?.map((accessed) => sanitizeEnums(accessed || '-')).join(', ') ||
                                '-',
                            otherDetails: report?.dataAccessedByText || '-',
                            hasSecureShareProfile: (report?.hasSecureShareProfile ? 'YES' : 'NO') || '-',
                            hasExternalParty: (report?.hasExternalParty ? 'YES' : 'NO') || '-',
                            dataConsumptionEnvironment: sanitizeEnums(report?.dataConsumptionEnvironment || '-'),
                            targetApplicationCompliance:
                                (report?.targetApplicationCompliance == 'TRUE' ? 'YES' : 'UNSURE') || '-',
                            dataLinkedOrAggregated: (report?.dataLinkedOrAggregated ? 'YES' : 'NO') || '-',
                            dataLinkedOrAggregatedInfo: report?.dataLinkedOrAggregatedInfo || '-',
                            offshoreResourcesUsed: (report?.offshoreResourcesUsed ? 'YES' : 'NO') || '-',
                            globalLegalReviewNumber: report?.globalLegalReviewNumber || '-',
                            attachmentIncluded: (report?.attachmentIncluded ? 'YES' : 'NO') || '-',
                            totalInfoRequests: report?.totalInfoRequests?.toString() || '-',
                            epochDecisionDate: report?.decisionTimestamp || 0,
                            decisionDate: sanitizeTimestamp(report?.decisionTimestamp),
                            governanceApprovers: report?.governanceApprovers || '-',
                            epochDenialDate: report?.denialTimestamp || 0,
                            denialDate: sanitizeTimestamp(report?.denialTimestamp),
                            deniedBy:
                                report?.denialApproverGroup && report?.deniedBy?.properties?.displayName
                                    ? `${report?.denialApproverGroup}: ${report?.deniedBy?.properties?.displayName}`
                                    : '-',
                            denialReason: report?.denialReason || '-',
                        };
                    })
                    .filter((toFilter) => {
                        if (!testing) {
                            if (toFilter.subscribedToPackage === 'Testing') {
                                return false;
                            }
                        }
                        return true;
                    }) as any[];

                // Set the data, filters, and refetch if more data exists
                // Filtering is done to eliminate duplicate records from Report
                setTableData((tableData) => filterUniqueReport(tableData, allData));
                setExcelData((excelData) => filterUniqueReport(excelData, allData));
                setOriginalTableData((originalTableData) => filterUniqueReport(originalTableData, allData));
                if (res.data.getLCRAReport.nextScrollId) {
                    nextScrollId = res.data.getLCRAReport.nextScrollId;
                    fetchNextData();
                }
                else 
                    setIsDone(true);
            })
            .catch((error) => {
                console.error('Error fetching subscriptions report:', error);
                setIsLoading(false);
                setOriginalTableData([]);
                setExcelData([]);
                setTableData([]);
                setFetchReport(false);
                message.error("Error fetching subscriptions report. Please reload the page.", 5);
                setIsDone(true);
            })
            .finally(() => setIsLoading(false));
    };

    // First call in the recurison process, when
    // date range is selected manually by the user
    // date range is selected manually by the user
    useEffect(() => {
        if (fetchReport && !userLoading) {
            setOriginalTableData([]);
            setExcelData([]);
            setTableData([]);
            setIsLoading(true);
            setIsDone(true);
            setTimeout(() => {
                fetchNextData();
            }, 500);
            setFetchReport(false);
        }
        return () => {
            setOriginalTableData([]);
            setTableData([]);
            setExcelData([]);
        };
    }, [fetchReport, userLoading]);

    return (
        <PageContainer>
            <SourceContainer>
                <TabToolbar>
                    <div />
                    <SearchBar
                        placeholderText="Search Subscriptions..."
                        originalTableData={originalTableData}
                        setUpdatedData={setTableData}
                        setUpdatedExcel={setExcelData}
                    />
                </TabToolbar>
                <FilterAndExportHeader
                    isModalOpen={isModalOpen}
                    setIsModalOpen={setIsModalOpen}
                    allColumns={allColumns}
                    currentColumns={currentColumns}
                    excelTableData={excelData}
                    setExcelData={setExcelData}
                    dateRange={dateRange}
                    setCurrentColumns={setCurrentColumns}
                    modalSelectedColumns={modalSelectedColumns}
                    setModalSelectedColumns={setModalSelectedColumns}
                    setDateRange={setDateRange}
                    setFetchReport={setFetchReport}
                    setTableData={setTableData}
                    component="subscriptions"
                    clearColumnFilters={clearColumnFilters}
                    isDone={isDone}
                />

                {isDone ? 
                    <StyledTable
                        columns={currentColumns}
                        dataSource={tableData}
                        scroll={{ x: 300 }}
                        style={{ maxWidth: 'calc(100vw - 257px)' }}
                        loading={isLoading || userLoading}
                        pagination={{
                            defaultPageSize: DEFAULT_PAGE_SIZE,
                            showTotal: (total) => `Total ${total} ${total > 1 ? 'items' : 'item'}`,
                        }}
                        onChange={(pagination, filters, sorter, extra) => {
                            setExcelData(extra.currentDataSource);
                        }}
                        /> 
                : 
                    <Spin spinning={!isDone } size="default" style={{ width: '100%', height: '100%' }}/> 
                }
            </SourceContainer>
        </PageContainer>
    );
};
