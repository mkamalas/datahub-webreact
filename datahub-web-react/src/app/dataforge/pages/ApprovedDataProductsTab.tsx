import React, { useEffect, useState } from 'react';
import { Checkbox, message, Tooltip } from 'antd';
import moment from 'moment';
import { ColumnType } from 'antd/es/table';
import { getApprovalType, urlEncodeUrn } from '../../entity/shared/utils';
import { approvalStatusStyling, renderNewApprovalStatusIcon } from '../shared';
import { useGetEntityApprovalsQuery } from '../../../graphql/dataproduct.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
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
import { SortOrder } from '../../../types.generated';

interface ApprovedDataProductListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    isChecked?: boolean;
}
type DPApprovalProperties = {
    productUrn: string;
    taskGroupUrn: string;
    UniqueId: string;
    entityVersion: string;
    approvalType: string;
    taskName: string;
    ApprovalStatus: string;
    PendingDays: number;
    changeRequestEvent: string;
    SubmissionDate: string;
    ApprovalDenialDate: string;
};

const pageSize = 10;
const ApprovedDataProductSearchList = ({ search, currentPage, setCurrentPage, isChecked }: ApprovedDataProductListProps) => {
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
            entityType: 'dataProduct',
            sort: {
                sortCriterion: {
                    sortOrder: sortOrder as SortOrder,
                    field: sortField,
                },
            },
            pendingFilter: isChecked,
        },
    });

    const approvalData = [] as DPApprovalProperties[];
    const [productApprovalData, setProductApprovalData] = useState([] as DPApprovalProperties[]);
    useEffect(() => {
        datasetList?.getEntityApprovals?.approvalProperties?.forEach((result) => {
            approvalData.push({
                productUrn: result?.entityUrn,
                taskGroupUrn: result?.taskGroupUrn || '',
                taskName: result?.name || result?.entityUrn || '',
                ApprovalStatus:
                    result?.ApprovalStatus === 'REQUIRED' && result?.entityStatus === 'DENIED'
                        ? '-'
                        : approvalStatusStyling[result?.ApprovalStatus || '']?.text || '',
                PendingDays: result?.PendingDays || 0,
                UniqueId: result?.UniqueId || '',
                entityVersion: result?.entityVersion || '',
                approvalType: getApprovalType(result?.approvalType) || '',
                changeRequestEvent: result?.changeRequestEvent || '-',
                SubmissionDate: moment(result.SubmissionDate || 0).format('MM/DD/YYYY'),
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
                        to={`/data-forge/approvals/${urlEncodeUrn(record?.productUrn)}/${urlEncodeUrn(
                            record?.taskGroupUrn,
                        )}`}
                        // to={`/data-forge/approvals/${urlEncodeUrn(subUrn)}`}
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
            title: 'Data Product ID',
            dataIndex: 'UniqueId',
            render: (text, record: any) => (
                <>
                    <StyledLink to={`/dataproduct/${urlEncodeUrn(record?.productUrn)}`}>{text}</StyledLink>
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
                    &nbsp; {text || '-'}
                </>
            ),
        },
        {
            title: 'Change Request Events',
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

export const ApprovedDataProductsTab = (): JSX.Element => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(1);
    const [isChecked, setIsChecked] = useState(false);
    const handleCheckBoxChange = (event) => {
        setIsChecked(event.target.checked);
    };

    return (
        <MyDataContainer>
            <div>
                <MyDataHeader>Data Product Approvals</MyDataHeader>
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
                        <span className="admin-text">Show Data Product that require my approval</span>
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
            <ApprovedDataProductSearchList
                search={currentSearch}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                isChecked={isChecked}
            />
        </MyDataContainer>
    );
};
