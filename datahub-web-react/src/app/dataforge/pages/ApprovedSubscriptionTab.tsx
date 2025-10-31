import React, { useEffect, useState } from 'react';
import { Checkbox, message, Tooltip } from 'antd';
import moment from 'moment';
import { ColumnType } from 'antd/es/table';
import { getApprovalType, urlEncodeUrn } from '../../entity/shared/utils';
import { approvalStatusStyling, getApprovalStatus, renderNewApprovalStatusIcon } from '../shared';
import { useGetEntityApprovalsQuery } from '../../../graphql/dataproduct.generated';
import {
    ClearIcon,
    MyDataContainer,
    MyDataDescription,
    MyDataHeader,
    SearchIcon,
    StyledLink,
    StyledSearchBar,
    approvalIconStyling,
} from '../../shared/styleUtils';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { SortOrder } from '../../../types.generated';

interface ApprovedSubscriptionListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    isChecked?: boolean;
}
type SubApprovalProperties = {
    SubUrn: string;
    taskGroupUrn: string;
    taskName: string;
    UniqueId: string;
    ApprovalStatus: string;
    approvalType: string;
    PendingDays: number;
    changeRequestEvent: string;
    askID: string;
    dataAccessGroupName: string;
    SubmissionDate: string;
    ApprovalDenialDate: string;
};

const pageSize = 10;
const ApprovedSubscriptionSearchList = ({ search, currentPage, setCurrentPage, isChecked }: ApprovedSubscriptionListProps) => {
    const [totalRecords, setTotalRecords] = useState(0);
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('creationTimestamp');
    const {
        loading,
        data: datasetList,
        error,
    } = useGetEntityApprovalsQuery({
        variables: {
            searchText: `${search ? `*${search}*` : '*'}`,
            start: (currentPage - 1) * pageSize,
            count: pageSize,
            entityType: 'dfSubscription',
            sort: {
                sortCriterion: {
                    sortOrder: sortOrder as SortOrder,
                    field: sortField,
                },
            },
            pendingFilter: isChecked,
        },
    });

    const approvalData = [] as SubApprovalProperties[];
    const [productApprovalData, setProductApprovalData] = useState([] as SubApprovalProperties[]);
    useEffect(() => {
        datasetList?.getEntityApprovals?.approvalProperties?.forEach((result) => {
            approvalData.push({
                SubUrn: result?.entityUrn,
                taskGroupUrn: result?.taskGroupUrn || '',
                taskName: result?.name || result?.entityUrn || '',
                UniqueId: result?.UniqueId || '',
                ApprovalStatus: getApprovalStatus(result?.ApprovalStatus, result?.entityStatus)
                    ? '-'
                    : approvalStatusStyling[result?.ApprovalStatus || '']?.text || '',
                approvalType: getApprovalType(result?.approvalType) || '',
                PendingDays: result?.PendingDays || 0,
                changeRequestEvent: result?.changeRequestEvent || '-',
                SubmissionDate: moment(result.SubmissionDate || 0).format('MM/DD/YYYY'),
                askID:
                    result?.subscriptionProperties?.askID?.properties?.description ||
                    result?.subscriptionProperties?.askID?.properties?.name ||
                    result?.subscriptionProperties?.askID?.name ||
                    result?.subscriptionProperties?.askID?.urn ||
                    '',
                dataAccessGroupName: result?.subscriptionProperties?.dataAccessGroupName || '',
                ApprovalDenialDate: result.ApprovalDenialDate
                    ? moment(result.ApprovalDenialDate).format('MM/DD/YYYY')
                    : '-',
            });
        });

        setProductApprovalData(approvalData);
        setTotalRecords(datasetList?.getEntityApprovals?.total || 0);
    }, [datasetList, loading]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approval Name',
            dataIndex: 'taskName',
            render: (text, record: any) => (
                <>
                    <StyledLink
                        to={`/data-forge/approvals/${urlEncodeUrn(record?.SubUrn)}/${urlEncodeUrn(
                            record?.taskGroupUrn,
                        )}`}
                    >
                        <Tooltip title={text} placement="top">
                            {text}
                        </Tooltip>
                    </StyledLink>
                </>
            ),
            sorter: true,
        },
        {
            title: 'Subscription ID',
            dataIndex: 'UniqueId',
            render: (text, record: any) => (
                <>
                    <StyledLink to={`/${record?.SubUrn?.includes('dfSubscriptionBundle') ? 'dfSubscriptionBundle': 'dfSubscription'}/${urlEncodeUrn(record?.SubUrn)}`}>{text}</StyledLink>
                </>
            ),
        },
        {
            title: 'Approval Type',
            dataIndex: 'approvalType',
        },
        {
            title: 'My Approver Group Status',
            dataIndex: 'ApprovalStatus',
            align: 'left',
            render: (text) => (
                <>
                    {text && text !== '-' && (
                        <span style={{ ...approvalIconStyling }}>{renderNewApprovalStatusIcon(text)}</span>
                    )}
                    {text || '-'}
                </>
            ),
        },
        {
            title: 'Information request events',
            dataIndex: 'changeRequestEvent',
        },
        {
            title: 'Pending Days',
            dataIndex: 'PendingDays',
        },
        {
            title: 'Application ID',
            dataIndex: 'askID',
            render: (text, record: any) => (
                <>
                    <Tooltip title={record.askID} placement="rightBottom">
                        {record.askID}
                    </Tooltip>
                </>
            ),
        },
        {
            title: 'Data Access Group',
            dataIndex: 'dataAccessGroupName',
            render: (text, _record: any) => (
                <Tooltip title={text} placement="top">
                    {text}
                </Tooltip>
            ),
        },
        {
            title: 'Submission Date',
            dataIndex: 'SubmissionDate',
            sorter: true,
        },
        {
            title: 'Approval/Denial Date',
            dataIndex: 'ApprovalDenialDate',
        },
    ];

    const sortFieldMap = {
        taskName: 'subject',
        SubmissionDate: 'creationTimestamp',
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.dataIndex] || 'creationTimestamp');
    };

    useEffect(() => {
        if (error) {
            message.error({
                content: "We're currently unable to load your data. Please refresh this page or contact Catalog Support if the issue continues",
                duration: 10,
            });
        }
    }, [error]);

    return (
        <>
            <StyledTable
                loading={loading}
                columns={columns}
                dataSource={productApprovalData}
                pagination={{
                    simple: true,
                    pageSize,
                    current: currentPage,
                    total: totalRecords || 0,
                    onChange: (page) => {
                        setCurrentPage(page);
                    },
                }}
                onChange={handleTableChange}
            />
        </>
    );
};
export const ApprovedSubscriptionTab = (): JSX.Element => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(1);
    const [isChecked, setIsChecked] = useState(false);
    const handleCheckBoxChange = (event) => {
        setIsChecked(event.target.checked);
    };
    return (
        <MyDataContainer>
            <div>
                <MyDataHeader>Subscription Approvals</MyDataHeader>
                <MyDataDescription>Approvals assigned to your approver group.</MyDataDescription>
            </div>
            <div
                style={{
                    padding: '16px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                }}
            >
                <div className="admin-filter">
                    <Checkbox className="checkbox-admin" checked={isChecked} onChange={handleCheckBoxChange}>
                        <span className="admin-text">Show Subscription that require my approval</span>
                    </Checkbox>
                </div>

                <StyledSearchBar
                    style={{ float: 'right', margin: '20px' }}
                    placeholder="Search in Approvals..."
                    onChange={(ev) => {
                        setCurrentSearch(ev.target.value);
                        setCurrentPage(1);
                    }}
                    allowClear={{ clearIcon: <ClearIcon /> }}
                    prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                />
            </div>
            <ApprovedSubscriptionSearchList
                search={currentSearch}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                isChecked={isChecked}
            />
        </MyDataContainer>
    );
};
