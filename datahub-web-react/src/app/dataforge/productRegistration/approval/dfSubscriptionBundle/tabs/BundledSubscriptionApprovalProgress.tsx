import { GroupPreview } from '@src/app/dataforge/components/GroupPreview';
import { UserPreview } from '@src/app/dataforge/components/UserPreview';
import { approverDecisionStyling, renderDecisionStatusIcon } from '@src/app/dataforge/shared';
import { StyledTable } from '@src/app/entity/shared/components/styled/StyledTable';
import { useEntityData } from '@src/app/entity/shared/EntityContext';
import CustomAvatar from '@src/app/shared/avatar/CustomAvatar';
import { approvalIconStyling } from '@src/app/shared/styleUtils';
import { useGetApprovalProgressQuery } from '@src/graphql/getApprovalProgress.generated';
import { CorpGroup, CorpUser, DfSubscriptionBundle, TaskGroupDecision } from '@src/types.generated';
import { Tag, Tooltip } from 'antd';
import { ColumnType } from 'antd/lib/table';
import moment from 'moment';
import { memo, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import styled from 'styled-components/macro';
import SubscriptionBundleApproverActions from '../components/SubscriptionBundleApproverActions';

const Container = styled.div`
    padding-top: 32px;
`;

const TableData = styled.div`
    display: flex;
    gap: 10px;
    font-size: 14px;
    font-style: normal;
    align-items: center;
`;

const ApproverGroupTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;

type ApprovalRec = {
    key: string;
    approverGroup: CorpUser | CorpGroup | string;
    approvalStatus: string;
    approvedCount: number;
    approvalsReceived: string;
    totalCount: number;
    approvalDate: string;
    conditionType: string;
    children?: ApprovalRec[];
    isRoot?: boolean;
    taskGroupUrn: string;
};

const ApprovalProgressTable = ({ properties }: { properties?: any }) => {
    const { urn } = useParams<{ urn: string }>();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();
    const [productApprovalData, setProductApprovalData] = useState([] as ApprovalRec[]);

    const { entityData } = useEntityData();

    const subData = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0];

    const { data: approvalProgressData, loading } = useGetApprovalProgressQuery({
        variables: {
            rootTaskGroupUrn: taskGroupUrn,
            parentUrn: urn,
        },
        skip: !taskGroupUrn,
    });      

    const fixedApproverGroupsOrder = [
        'Package Owners',
        'Business Owners',
        'Technical Owners',
        'Technical Stewards',
        'Tier 1 Governance',
        'Tier 1 Additional',
        'Tier 1 Delegated',
        'Package Additional',
    ];
    const getIndex = (group) => {
        const idx = fixedApproverGroupsOrder.indexOf(group);
        return idx === -1 ? Infinity : idx;
    };
    const extractTableData = (approverGroup, parentUrn, isRoot: boolean): ApprovalRec => {
        const returnedData = {
            key: approverGroup.approverGroup.isEntity
                ? approverGroup?.approverGroup.entity?.urn
                      .toString()
                      ?.concat('_')
                      ?.concat(parentUrn)
                      ?.concat('_')
                      ?.concat(approverGroup?.taskGroupUrn)
                : approverGroup?.approverGroup.subject?.concat('_')?.concat(approverGroup?.taskGroupUrn),
            approverGroup: approverGroup.approverGroup.isEntity
                ? approverGroup?.approverGroup.entity
                : approverGroup?.approverGroup.subject,
            approvalStatus: (() => {
                const decision = approverGroup?.approvalStatus || '';
                const decisionStyle = approverDecisionStyling[decision];
                return decisionStyle.text === 'Pending' &&
                    (subData?.dfSubscriptionMVP?.status === 'APPROVAL_DENIED' ||
                        subData?.dfSubscriptionMVP?.status === 'CANCELLED')
                    ? '-'
                    : decisionStyle.text;
            })(),
            approvedCount: approverGroup?.approvalsReceived,
            totalCount: approverGroup?.totalApprovals,
            approvalDate: (() => {
                const dectimestamp = approverGroup?.decisionDate || 0;
                const decisionDate = new Date(dectimestamp);
                if (approverGroup?.approvalStatus === TaskGroupDecision.Approved) {
                    return moment(decisionDate).format('MM/DD/YY').toString();
                }
                return '-';
            })(),
            approvalsReceived: (() => {
                if (approverGroup?.approvalStatus.toString() === 'DELEGATED') {
                    return '-';
                }
                if (approverGroup?.approvalsReceived === -1) {
                    return '-';
                }
                return `${approverGroup?.approvalsReceived} of ${approverGroup?.totalApprovals}`;
            })(),
            conditionType: approverGroup?.approverGroup?.conditionType,
            taskGroupUrn: approverGroup?.taskGroupUrn,
            bundleTaskGroupUrn: taskGroupUrn,
            parentUrn: approverGroup?.parentUrn,
            isRoot,
        } as ApprovalRec;
        if (approverGroup.children && approverGroup.children.length > 0) {
            returnedData.children = approverGroup.children.map((child) =>
                extractTableData(child, approverGroup?.taskGroupUrn, false),
            );
        }
        return returnedData;
    };
    // Helper function to recursively sort children
    const sortChildren = (item) => {
        if (item.children && item.children.length > 0) {
            item.children.sort((childA, childB) => getIndex(childA.approverGroup) - getIndex(childB.approverGroup));
            item.children.forEach(sortChildren); // Recursively sort nested children
        }
    };
    useEffect(() => {
        if (approvalProgressData) {
            const tableData = approvalProgressData.getApprovalProgress?.map((approverGroups) =>
                extractTableData(approverGroups, approverGroups?.taskGroupUrn, true),
            ) as ApprovalRec[];
            tableData.sort((a, b) => {
                // Sort top-level items by approverGroup
                const result = getIndex(a.approverGroup) - getIndex(b.approverGroup);
                // Sort children for both items
                sortChildren(a);
                sortChildren(b);
                return result;
            });
            setProductApprovalData(tableData);
        }
    }, [approvalProgressData]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approver Group/Data Product',
            dataIndex: 'approverGroup',
            render: (text, record: any) => {
                if (record.isRoot) {
                    return <>{text}</>;
                }
                return (
                    <>
                        {typeof text === 'string' ? (
                            <ApproverGroupTag>
                                <CustomAvatar name={text} useDefaultAvatar={false} />
                                <Tooltip placement="top" title={text}>
                                    {text}
                                </Tooltip>
                            </ApproverGroupTag>
                        ) : text.__typename === 'CorpUser' ? (
                            <UserPreview user={text} />
                        ) : (
                            <GroupPreview group={text} />
                        )}
                    </>
                );
            },
            sorter: ({ approverGroup: a }, { approverGroup: b }) => {
                if (typeof a === 'string' && typeof b === 'string') {
                    return a.localeCompare(b);
                }
                return 0;
            },
            width: '22%',
        },
        {
            title: 'Approval Status',
            dataIndex: 'approvalStatus',
            sorter: ({ approvalStatus: a }, { approvalStatus: b }) => a.localeCompare(b),
            render: (text, _record: any) => (
                <TableData>
                    {text && text !== '-' && (
                        <span style={{ ...approvalIconStyling }}>{renderDecisionStatusIcon(text)}</span>
                    )}
                    {text}
                </TableData>
            ),
            width: '20%',
        },
        {
            title: 'Approvals Received/total',
            dataIndex: 'approvalsReceived',
            render: (text, _record: any) => <TableData>{text}</TableData>,
            sorter: ({ approvalsReceived: a }, { approvalsReceived: b }) => a.localeCompare(b),
            width: '20%',
        },
        {
            title: 'Status Date',
            dataIndex: 'approvalDate',
            render: (text, record: any) =>
                record.approvalStatus?.text !== '-' && record.approvalStatus?.text !== 'Pending' ? (
                    <TableData>{text}</TableData>
                ) : (
                    <>-</>
                ),
            sorter: ({ approvalDate: a }, { approvalDate: b }) => a.localeCompare(b),
            width: '20%',
        },
        {
            title: 'Actions',
            dataIndex: 'actions',
            render: (_, record: any) => {
                if (record.isRoot) {
                    return <SubscriptionBundleApproverActions record={record} properties={properties}/>;
                }
            },
            width: '20%',
        },
    ];

    return (
        <>
            <Container>
                <StyledTable columns={columns} dataSource={productApprovalData} pagination={false} loading={loading} />
            </Container>
        </>
    );
};

const BundledSubscriptionApprovalProgress = memo(({ properties }: { properties?: any }) => {
    return <ApprovalProgressTable properties={properties} />;
});

export default BundledSubscriptionApprovalProgress;
