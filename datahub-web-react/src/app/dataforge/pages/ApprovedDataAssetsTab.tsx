import React, { useEffect, useState } from 'react';
import { Checkbox, message, Tooltip } from 'antd';
import moment from 'moment';
import { ColumnType } from 'antd/es/table';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { approvalStatusStyling, getApprovalStatus, renderNewApprovalStatusIcon, renderStatusIcon } from '../shared';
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

interface ApprovedDataAssetsListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    isChecked?: boolean;
}
type DataAssetApprovalProperties = {
    DataAssetUrn: string;
    taskGroupUrn: string;
    taskName: string;
    ApprovalStatus: string;
    PendingDays: number;
    changeRequestEvent: string;
    SubmissionDate: string;
    ApprovalDenialDate: string;
};

const pageSize = 10;
const ApprovedDataAssetsSearchList = ({ search, currentPage, setCurrentPage, isChecked }: ApprovedDataAssetsListProps) => {
    const [totalRecords, setTotalRecords] = useState(0);
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('creationTimestamp');
    const {
        loading,
        data: dataAssetList,
        error,
    } = useGetEntityApprovalsQuery({
        variables: {
            searchText: `${search ? `*${search}*` : '*'}`,
            start: (currentPage - 1) * pageSize,
            count: pageSize,
            entityType: 'dataAsset',
            sort: {
                sortCriterion: {
                    sortOrder: sortOrder as SortOrder,
                    field: sortField,
                },
            },
            pendingFilter: isChecked
        },
    });

    const approvalData = [] as DataAssetApprovalProperties[];
    const [productApprovalData, setProductApprovalData] = useState([] as DataAssetApprovalProperties[]);
    useEffect(() => {
        dataAssetList?.getEntityApprovals?.approvalProperties?.forEach((result) => {
            approvalData.push({
                DataAssetUrn: result?.entityUrn,
                taskGroupUrn: result?.taskGroupUrn || '',
                taskName: result?.name || result?.entityUrn || '',
                ApprovalStatus: getApprovalStatus(result?.ApprovalStatus, result?.entityStatus)
                    ? '-'
                    : approvalStatusStyling[result?.ApprovalStatus || '']?.text || '',
                PendingDays: result?.PendingDays || 0,
                changeRequestEvent: result?.changeRequestEvent || '-',
                SubmissionDate: moment(result.SubmissionDate || 0).format('MM/DD/YYYY'),
                ApprovalDenialDate: result.ApprovalDenialDate
                    ? moment(result.ApprovalDenialDate).format('MM/DD/YYYY')
                    : '-',
            });
        });

        setProductApprovalData(approvalData);
        setTotalRecords(dataAssetList?.getEntityApprovals?.total || 0);
    }, [dataAssetList, loading]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approval Name',
            dataIndex: 'taskName',
            render: (text, record: any) => (
                <>
                    <StyledLink
                        to={`/data-forge/approvals/${urlEncodeUrn(record?.DataAssetUrn)}/${urlEncodeUrn(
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
export const ApprovedDataAssetsTab = (): JSX.Element => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(1);
    const [isChecked, setIsChecked] = useState(false);
    const handleCheckBoxChange = (event) => {
        setIsChecked(event.target.checked);
    };

    return (
        <MyDataContainer>
            <div>
                <MyDataHeader>Data Asset Approvals</MyDataHeader>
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
                        <span className="admin-text">Show Data Asset that require my approval</span>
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
            <ApprovedDataAssetsSearchList
                search={currentSearch}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                isChecked={isChecked}
            />
        </MyDataContainer>
    );
};
