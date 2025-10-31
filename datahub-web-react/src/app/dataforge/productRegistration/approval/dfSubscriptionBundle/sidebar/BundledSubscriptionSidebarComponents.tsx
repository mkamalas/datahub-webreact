import CustomAvatar from '@src/app/shared/avatar/CustomAvatar';
import { useGetTaskGroupInfoQuery } from '@src/graphql/dfSubscriptionBundle.generated';
import { Spin, Tag, Tooltip } from 'antd';
import { findTaskGroup } from '../../../../shared';
import moment from 'moment';
import { useParams } from 'react-router-dom';
import styled from 'styled-components/macro';
import { DfSubscriptionBundle, EntityType, TaskGroup } from '../../../../../../types.generated';
import { useEntityData } from '../../../../../entity/shared/EntityContext';
import { SidebarHeader } from '../../../../../entity/shared/containers/profile/sidebar/SidebarHeader';
import { pluralize } from '../../../../../shared/textUtil';
import {
    DerivedCancelled,
    SubscriptionStatus,
    approvalStatusStyling,
    approverDecisionStyling,
} from '../../../../shared';

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const ProductStatus = styled.span`
    display: flex;
    align-items: center;
    gap: 10px;
`;

const ApproverGroupTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;

interface Props {
    properties?: any;
}

export const DFSubscriptionBundleApprovalsSidebarStatus = () => {
    const { entityData } = useEntityData();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();

    const getRootTaskGroupStatus = () => {
        const taskGroup = findTaskGroup((entityData as DfSubscriptionBundle)?.taskGroups, taskGroupUrn);
        if (taskGroup === null) {
            return '';
        }
        return approverDecisionStyling[taskGroup?.info?.decision as string] || DerivedCancelled['Cancelled'];
    };
    const rootTaskGroupStatus = getRootTaskGroupStatus();
    return (
        <StatusSidebar>
            <SidebarHeader title="Overall Approval Status" />
            <ProductStatus>
                <>{rootTaskGroupStatus?.icon}</>
                <>{rootTaskGroupStatus?.text}</>
            </ProductStatus>
        </StatusSidebar>
    );
};

export const DFSubscriptionBundleApprovalsSidebarSubmitted = () => {
    const { entityData } = useEntityData();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();


    function formatSubmissionDate(submissionDate): string {
        return submissionDate ? moment(submissionDate).format('MM/DD/YYYY') : '';
    }

    const taskGroup = findTaskGroup((entityData as DfSubscriptionBundle)?.taskGroups, taskGroupUrn);
    const isDraft =
        (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0]?.dfSubscriptionMVP?.status ===
        SubscriptionStatus.Editing;
    const submissionDate = taskGroup?.info?.created?.time;
    return (
        <StatusSidebar>
            <SidebarHeader title="Submitted" />
            {isDraft ? <>-</> : <>{formatSubmissionDate(submissionDate)}</>}
        </StatusSidebar>
    );
};

export const DFSubscriptionBundleApprovalsSidebarPendingDays = ({ properties }: Props) => {
    const { entityData } = useEntityData();
    const isDraft =
        (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0]?.dfSubscriptionMVP?.status ===
        SubscriptionStatus.Editing;
    const pendingDays = properties?.approvalData?.getApprovalProperties?.PendingDays || 0;
    return (
        <StatusSidebar>
            <SidebarHeader title="Pending" />
            {isDraft ? (
                <>-</>
            ) : (
                <>
                    {pendingDays} {pluralize(pendingDays, 'day')}
                </>
            )}
        </StatusSidebar>
    );
};

export const DFSubscriptionBundleApprovalsSidebarApproverGroup = ({ properties }: Props) => {
    const approverRoleDisplay = properties?.approverRoleDisplay || '';
    return (
        <>
            <SidebarHeader title="Your Approver Group" />
            {approverRoleDisplay === '' ? (
                <>-</>
            ) : (
                <ApproverGroupTag>
                    <CustomAvatar name={approverRoleDisplay} useDefaultAvatar={false} />
                    <Tooltip placement="top" title={approverRoleDisplay}>
                        {approverRoleDisplay}
                    </Tooltip>
                </ApproverGroupTag>
            )}
        </>
    );
};

export const DFSubscriptionBundleApprovalsSidebarApprovalStatus = ({ properties }: Props) => {
    const approvalStatus = properties?.approvalStatusDisplay;
    const productStatus = approvalStatusStyling[approvalStatus];
    return (
        <StatusSidebar>
            <SidebarHeader title="Your Approval Status" />
            <ProductStatus>
                <>{productStatus?.icon}</>
                <>{productStatus?.text || '-'}</>
            </ProductStatus>
        </StatusSidebar>
    );
};
