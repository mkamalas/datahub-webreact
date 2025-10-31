import { Tooltip } from 'antd';
import { ColumnType } from 'antd/es/table';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useGetEntityApprovalsQuery } from '../../../../../../graphql/dataproduct.generated';
import { approvalStatusStyling, renderNewApprovalStatusIcon } from '../../../../../dataforge/shared';
import {
    ClearIcon,
    SearchIcon,
    StyledLink,
    StyledSearchBar,
    approvalIconStyling,
} from '../../../../../shared/styleUtils';
import { StyledTable } from '../../../components/styled/StyledTable';
import { getApprovalType, urlEncodeUrn } from '../../../utils';
import { SortOrder } from '../../../../../../types.generated';

interface ApprovedDataProductListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    productData: any;
}
type DPApprovalProperties = {
    productUrn: string;
    taskGroupUrn: string;
    approvalType: string;
    taskName: string;
    ApprovalStatus: string;
    SubmissionDate: string;
};

const pageSize = 10;
const ApprovedDataProductSearchList = ({
    search,
    currentPage,
    setCurrentPage,
    productData,
}: ApprovedDataProductListProps) => {
    const [totalRecords, setTotalRecords] = useState(0);
    const [sortOrder, setSortOrder] = useState('desc');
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
                approvalType: getApprovalType(result?.approvalType) || '',
                SubmissionDate: moment(result.SubmissionDate || 0).format('MM/DD/YYYY'),
            });
        });
        approvalData.filter((result) => result.productUrn === productData?.dataProduct?.urn);
        setProductApprovalData(approvalData.filter((result) => result.productUrn === productData?.dataProduct?.urn));
        setTotalRecords(datasetList?.getEntityApprovals?.total || 0);
    }, [datasetList, loading]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approval Name',
            dataIndex: 'taskName',
            render: (text, record: any) => (
                <>
                    <StyledLink
                        style={{
                            maxWidth: '150px',
                            display: 'inline-block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                        to={`/data-forge/approvals/${urlEncodeUrn(record?.productUrn)}/${urlEncodeUrn(
                            record?.taskGroupUrn,
                        )}`}
                    >
                        <Tooltip title={text} placement="topLeft">
                            {text}
                        </Tooltip>
                    </StyledLink>
                </>
            ),
            sorter: true,
        },
        {
            title: 'Approval Type',
            dataIndex: 'approvalType',
        },
        {
            title: 'Approval status',
            dataIndex: 'ApprovalStatus',
            align: 'left',
            render: (text) => (
                <>
                    {text && text !== '-' && (
                        <span style={{ ...approvalIconStyling }}>{renderNewApprovalStatusIcon(text)}</span>
                    )}
                    &nbsp; {text}
                </>
            ),
        },
        {
            title: 'Status date',
            dataIndex: 'SubmissionDate',
            sorter: true,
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

export const Approvals = ({ productData }: { productData?: any }): JSX.Element => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(1);

    return (
        <>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
                productData={productData}
            />
        </>
    );
};
