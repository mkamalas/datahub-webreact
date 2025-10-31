import React, { useEffect, useState } from 'react';
import { Table } from 'antd';
import { useParams } from 'react-router';
import { ColumnType } from 'antd/es/table';
import moment from 'moment';
import { Link } from 'react-router-dom';
import { TaskGroup, TaskGroupDecision } from '../../../../types.generated';

import { useGetDfSubscriptionQuery } from '../../../../graphql/dfSubscription.generated';
import { approverDecisionStyling, renderDecisionStatusIcon, findTaskGroup, DerivedCancelled } from '../../../dataforge/shared';
import { getApprovalType, urlEncodeUrn } from '../../shared/utils';
import { StyledLink, approvalIconStyling } from '../../../shared/styleUtils';

type ApprovalRec = {
    taskGroupUrn: string;
    approvalName: string;
    approvalStatus: string;
    approvalType: string;
    approvalDate: string;
};

const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    top: '3px',
};

const SubscriptionApprovalsSearchList = () => {
    const approvalData = [] as ApprovalRec[];
    const { urn } = useParams<{ urn: string }>();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();

    const {
        loading,
        error,
        data: subData,
    } = useGetDfSubscriptionQuery({
        variables: { urn },
    });
    const [subApprovalData, setSubApprovalData] = useState([] as ApprovalRec[]);
    useEffect(() => {
        if (!loading) {
            const approvalGroups: TaskGroup[] = [];
            const taskGroups = subData?.dfSubscription?.taskGroups;
            if (taskGroups?.relationships && taskGroups?.relationships?.length > 0) {
                for (let itr = 0; itr < taskGroups?.relationships?.length; itr++) {
                    const taskGroup = taskGroups?.relationships?.[itr]?.entity as TaskGroup;
                    approvalGroups.push(taskGroup as TaskGroup);
                }
            }
            approvalGroups.forEach((result) => {
                approvalData.push({
                    taskGroupUrn: result?.urn,
                    approvalName: result?.info?.subject?.replace('Subscription Approval for ', '') || '',
                    approvalStatus: (() => {
                        const decision = result?.info?.decision || '';
                        const decisionStyle = approverDecisionStyling[decision] || DerivedCancelled['Cancelled'];;
                        return decisionStyle.text === 'Pending' &&
                            subData?.dfSubscription?.dfSubscriptionMVP?.status === 'APPROVAL_DENIED'
                            ? '-'
                            : decisionStyle.text;
                    })(),
                    approvalType: getApprovalType(result?.info?.taskGroupType) || '',
                    approvalDate: (() => {
                        const dectimestamp = result?.info?.decisionTimestamp || 0;
                        const decisionDate = new Date(dectimestamp);
                        if (result?.info?.decision === TaskGroupDecision.Approved) {
                            return moment(decisionDate).format('MM/DD/YY').toString();
                        }
                        return '-';
                    })(),
                });
            });
            approvalData.sort((a, b) => {
                if (!moment(a?.approvalDate, 'MM/DD/YY').isValid()) {
                    return 1;
                }
                if (!moment(b?.approvalDate, 'MM/DD/YY').isValid()) {
                    return -1;
                }
                return moment(a?.approvalDate, 'MM/DD/YY').diff(moment(b?.approvalDate, 'MM/DD/YY'));
            });
            setSubApprovalData(approvalData);
        }
    }, [subData, loading]);

    const columns: ColumnType<any>[] = [
        {
            title: 'Approval Name',
            dataIndex: 'approvalName',
            render: (text, record: any) => (
                <>
                    <StyledLink to={`/data-forge/approvals/${urlEncodeUrn(urn)}/${urlEncodeUrn(record?.taskGroupUrn)}`}>
                        {text}
                    </StyledLink>
                </>
            ),
            sorter: ({ approvalName: a }, { approvalName: b }) => a.localeCompare(b),
        },
        {
            title: 'Approval Type',
            dataIndex: 'approvalType',
        },
        {
            title: 'Approval Status',
            dataIndex: 'approvalStatus',
            sorter: ({ approvalStatus: a }, { approvalStatus: b }) => a.localeCompare(b),
            render: (text, _record: any) => (
                <>
                    {text && text !== '-' && (
                        <span style={{ ...approvalIconStyling }}>{renderDecisionStatusIcon(text)}</span>
                    )}
                    {text}
                </>
            ),
        },
        {
            title: 'Status Date',
            dataIndex: 'approvalDate',
            render: (text, _record: any) => <>{text}</>,
            sorter: ({ approvalDate: a }, { approvalDate: b }) => a.localeCompare(b),
        },
    ];

    return (
        <>
            {error && <span>Error: {error.message}</span>}
            <Table
                className="progresstable"
                loading={loading}
                columns={columns}
                dataSource={subApprovalData}
                pagination={false}
            />
        </>
    );
};

export const SubscriptionApprovalsTab = (): JSX.Element => {
    return (
        <div className="wrapper">
            <div className="inner-wrapper">
                <SubscriptionApprovalsSearchList />
            </div>
        </div>
    );
};
