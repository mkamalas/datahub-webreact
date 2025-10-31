import { ColumnType } from 'antd/lib/table';
import moment from 'moment';
import { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { useGetApprovalProgressQuery } from '../../../../../graphql/getApprovalProgress.generated';
import { CorpGroup, CorpUser, DataAsset, DataAssetStatus } from '../../../../../types.generated';
import { useEntityContext } from '../../../../entity/shared/EntityContext';
import { StyledTable } from '../../../../entity/shared/components/styled/StyledTable';
import { GroupPreview } from '../../../components/GroupPreview';
import { UserPreview } from '../../../components/UserPreview';
import { approverDecisionStyling, findTaskGroup } from '../../../shared';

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

const ApprovalProgress = () => {
    const { entityData } = useEntityContext();

    const taskGroups = (entityData as any)?.taskGroups;

    const [assetApprovalData, setAssetApprovalData] = useState([] as ApprovalRec[]);

    const { refetch } = useGetApprovalProgressQuery({
        variables: {
            rootTaskGroupUrn: '',
        },
        skip: true,
    });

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
                    (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.Denied
                    ? { text: '-' }
                    : decisionStyle;
            })(),
            approvedCount: approverGroup?.approvalsReceived,
            totalCount: approverGroup?.totalApprovals,
            approvalDate: (() => {
                const dectimestamp = approverGroup?.decisionDate || 0;
                const decisionDate = new Date(dectimestamp);
                return moment(decisionDate).format('MM/DD/YY').toString();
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
        if (taskGroups?.relationships && taskGroups?.relationships?.length > 0) {
            const latestTG = findTaskGroup(taskGroups, null);
            refetch({
                rootTaskGroupUrn: latestTG?.urn,
            })?.then((res) => {
                const tableData = res.data.getApprovalProgress?.map((approverGroups) =>
                    extractTableData(approverGroups, approverGroups?.taskGroupUrn),
                ) as ApprovalRec[];
                setAssetApprovalData(tableData);
            });
        }
    }, [entityData]);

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
            width: '25%',
        },
        {
            title: 'Approval Status',
            dataIndex: 'approvalStatus',
            render: (text, _record: any) => (
                <TableData>
                    {text?.text !== '-' && <>{text?.icon}</>}
                    <>{text?.text}</>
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
        <Container>
            <StyledTable dataSource={assetApprovalData} columns={columns} pagination={false} loading={assetApprovalData?.length === 0} />
        </Container>
    );
};

export default ApprovalProgress;
