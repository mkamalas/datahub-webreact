import { ColumnType } from 'antd/es/table';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { useGetApprovalProgressQuery } from '../../../../graphql/getApprovalProgress.generated';
import { CorpGroup, CorpUser, TaskGroup, TaskGroupDecision, TaskGroupType } from '../../../../types.generated';
import useEntityRegistry from '../../../useEntityRegistry';
import { GroupPreview } from '../../components/GroupPreview';
import { UserPreview } from '../../components/UserPreview';
import DataUsageRightsContext from '../../dataUsageRights/DataUsageRightsContext';
import { approverDecisionStyling, findTaskGroup, renderDecisionStatusIcon } from '../../shared';
import DataProductContext from '../ProductContext';
import { StyledTable } from '../../../entity/shared/components/styled/StyledTable';
import { approvalIconStyling } from '../../../shared/styleUtils';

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

interface Props {
    properties?: any;
}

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
};

const ApprovalProgressSearchList = ({
    approverRoleDisplay,
    approvalDetailsRoleMap,
    setApprovalDetailsRoleMap,
}: {
    approverRoleDisplay?: any;
    approvalDetailsRoleMap?: any;
    setApprovalDetailsRoleMap?: any;
}) => {
    const approvalData = [] as ApprovalRec[];
    const { urn } = useParams<{ urn: string }>();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();
    const isProductUrn = urn.includes('dataProduct') || false;
    const { raw: dpData } = useContext(DataProductContext);
    const { raw: subData } = useContext(DataUsageRightsContext);
    const [productApprovalData, setProductApprovalData] = useState([] as ApprovalRec[]);
    const { refetch } = useGetApprovalProgressQuery({
        variables: {
            rootTaskGroupUrn: '',
        },
        skip: true,
    });
    const entityRegistry = useEntityRegistry();

    /**
     * @param type
     * @returns boolean
     * @description Check if the task group type is the same as the provided type
     * @example checkTGType(TaskGroupType.SubscriptionUpgradeRequest)
     */
    const checkTGType = (type: TaskGroupType) => {
        // If taskGroupUrn is empty pick the latest taskGroup
        const latestTG = isProductUrn
            ? findTaskGroup(dpData?.taskGroups, taskGroupUrn, dpData?.proposedDataAssets)?.urn
            : findTaskGroup(subData?.taskGroups, taskGroupUrn)?.urn;
        return (
            (
                subData?.taskGroups?.relationships?.find((tg) => {
                    return (tg.entity as TaskGroup)?.urn === latestTG;
                })?.entity as TaskGroup
            )?.info?.taskGroupType === type || false
        );
    };

    const relatedSubscription = subData?.info?.relatedSubscription;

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
    const extractTableData = (approverGroup, parentUrn): ApprovalRec => {
        const returnedData = {
            key: approverGroup.approverGroup.isEntity
                ? approverGroup?.approverGroup.entity?.urn.toString()?.concat('_')?.concat(parentUrn)
                : approverGroup?.approverGroup.subject,
            approverGroup: approverGroup.approverGroup.isEntity
                ? approverGroup?.approverGroup.entity
                : approverGroup?.approverGroup.subject,
            approvalStatus: (() => {
                const decision = approverGroup?.approvalStatus || '';
                const decisionStyle = approverDecisionStyling[decision];
                return decisionStyle.text === 'Pending' &&
                    (dpData?.properties?.productStatus === 'DENIED' ||
                        subData?.dfSubscriptionMVP?.status === 'APPROVAL_DENIED' ||
                        subData?.dfSubscriptionMVP?.status === 'CANCELLED'||
                        findTaskGroup((isProductUrn ? dpData : subData)?.taskGroups, taskGroupUrn, isProductUrn ? dpData?.proposedDataAssets : undefined)?.info?.decision ===
                            'DENIED')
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
        } as ApprovalRec;
        if (approverGroup.children && approverGroup.children.length > 0) {
            returnedData.children = approverGroup.children.map((child) =>
                extractTableData(child, approverGroup?.taskGroupUrn),
            );
        }
        return returnedData;
    };
    useEffect(() => {
        if (!!dpData || !!subData) {
            const taskGroups = isProductUrn ? dpData?.taskGroups : subData?.taskGroups;
            const proposedDataAssets = isProductUrn ? dpData?.proposedDataAssets : undefined;
            if (taskGroups?.relationships && taskGroups?.relationships?.length > 0) {
                const approvalGroup = findTaskGroup(taskGroups, taskGroupUrn, proposedDataAssets);
                refetch({
                    rootTaskGroupUrn: approvalGroup?.urn || taskGroupUrn,
                })?.then((res) => {
                    const approvalDetailsRoleMap = (res.data.getApprovalProgress || []).reduce(
                        (map, item) =>
                            map.set(
                                item?.approverGroup?.subject,
                                (map.get(item?.approverGroup?.subject) || []).concat({
                                    taskGroupUrn: item?.taskGroupUrn,
                                    conditionType: item?.approverGroup?.conditionType,
                                    approvedCount: item?.approvalsReceived,
                                    totalCount: item?.totalApprovals,
                                }),
                            ),
                        new Map(),
                    );
                    setApprovalDetailsRoleMap?.(approvalDetailsRoleMap);
                    const tableData = res.data.getApprovalProgress?.map((approverGroups) =>
                        extractTableData(approverGroups, approverGroups?.taskGroupUrn),
                    ) as ApprovalRec[];
                    tableData.sort((a, b) => getIndex(a.approverGroup) - getIndex(b.approverGroup));
                    setProductApprovalData(tableData);
                });
            }
        }
    }, [isProductUrn ? dpData : subData]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approver Group',
            dataIndex: 'approverGroup',
            render: (text, _record: any) => {
                return (
                    <>
                        {typeof text === 'string' ? (
                            <>{text}</>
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
            width: '25%',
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
            width: '25%',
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
            width: '25%',
        },
        {
            title: 'Approvals Received/Total',
            dataIndex: 'approvalsReceived',
            render: (text, _record: any) => <TableData>{text}</TableData>,
            sorter: ({ approvalsReceived: a }, { approvalsReceived: b }) => a.localeCompare(b),
            width: '25%',
        },
    ];

    return (
        <>
            <Container>
                <StyledTable columns={columns} dataSource={productApprovalData} pagination={false} loading={productApprovalData?.length === 0} />
            </Container>
            {checkTGType(TaskGroupType.SubscriptionUpgradeRequest) &&
                approverRoleDisplay !== 'Data Admin' &&
                approverRoleDisplay !== '' && (
                    <div className="approval-progress-instructions">
                        <div className="header">Instructions</div>
                        <ul className="content">
                            <li>This is an upgrade of an active subscription.</li>
                            <li>
                                Please review the subscriber's justification for access to new data and possible
                                timeline extension.
                            </li>
                            <li>
                                It is also recommended that you review the Product Summary to see what changes are
                                introduced on the new version.
                            </li>
                        </ul>
                    </div>
                )}
            {checkTGType(TaskGroupType.SubscriptionReview) &&
                approverRoleDisplay !== 'Data Admin' &&
                approverRoleDisplay !== '' && (
                    <div className="approval-progress-instructions">
                        <div className="header">Instructions</div>
                        <ul className="content">
                            <li>This is a review of an Active Subscription.</li>
                            <li>
                                There was classification and/or attribute change(s) to the subscribed-to Data Product.
                                The change(s) can be verified in the{' '}
                                <Link
                                    to={`/dataProduct/${dpData?.urn}/history`}
                                    target="_blank"
                                    style={{ fontWeight: 700, color: '#0066F5' }}
                                >
                                    history tab
                                </Link>{' '}
                                of the Data Product.
                            </li>
                            <li>
                                IMPORTANT: Revocation of active subscriptions should be reserved for high-risk scenarios
                                and should not be executed prior to discussion with Data Product Owners, Data Access
                                Admins and Governance Approvers. Revocation of access could result in detrimental impact
                                to business processes.
                            </li>
                        </ul>
                    </div>
                )}
            {!!relatedSubscription &&
                approverRoleDisplay !== 'Data Admin' &&
                approverRoleDisplay !== '' &&
                checkTGType(TaskGroupType.SubscriptionRequest) && (
                    <div className="approval-progress-instructions">
                        <div className="header">Instructions</div>
                        <ul className="content">
                            <li>
                                {`This new subscription is related to `}
                                <Link
                                    to={entityRegistry.getEntityUrl(relatedSubscription.type, relatedSubscription.urn)}
                                    target="_blank"
                                    style={{ fontWeight: 700, color: '#0066F5' }}
                                >
                                    {relatedSubscription?.name}
                                </Link>
                                {` subscription.`}
                                <br />
                                The introduction of new data caused the subscriber to make changes to their subscription
                                details.
                            </li>
                            <li>Please review the changes to the subscription's details.</li>
                            <li>
                                It is also recommended that you review the Product Summary to see what changes are
                                introduced on the new version.
                            </li>
                        </ul>
                    </div>
                )}
        </>
    );
};

const ApprovalProgressTab = ({ properties }: Props) => {
    return (
        <ApprovalProgressSearchList
            approverRoleDisplay={properties?.approverRoleDisplay}
            approvalDetailsRoleMap={properties?.approvalDetailsRoleMap}
            setApprovalDetailsRoleMap={properties?.setApprovalDetailsRoleMap}
        />
    );
};

export default ApprovalProgressTab;
