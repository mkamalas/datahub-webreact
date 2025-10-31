import React from 'react';
import moment from 'moment';
import styled from 'styled-components/macro';
import { DataAsset, DataAssetStatus } from '../../../../../../types.generated';
import { useEntityData } from '../../../../../entity/shared/EntityContext';
import { SidebarHeader } from '../../../../../entity/shared/containers/profile/sidebar/SidebarHeader';
import { pluralize } from '../../../../../shared/textUtil';
import { GroupPreview } from '../../../../components/GroupPreview';
import { approvalStatusStyling, dataAssetStateStyling } from '../../../../shared';

const Status = styled.div`
    color: #000000;
    font-weight: 400;
`;

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const AssetStatus = styled.span`
    display: flex;
    align-items: center;
    gap: 10px;
`;

export const DataAssetApprovalsSidebarStatus = () => {
    const { entityData } = useEntityData();
    const dataAssetStatus = dataAssetStateStyling[(entityData as DataAsset)?.properties?.dataAssetStatus as string];
    return (
        <StatusSidebar>
            <SidebarHeader title="Overall Approval Status" />
            <AssetStatus>
                <>{dataAssetStatus?.icon}</>
                <>{dataAssetStatus?.text}</>
            </AssetStatus>
        </StatusSidebar>
    );
};

export const DataAssetApprovalsSidebarSubmitted = () => {
    const { entityData } = useEntityData();
    const isDraft = (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.Draft;
    return (
        <StatusSidebar>
            <SidebarHeader title="Submitted" />
            {isDraft ? (
                <>-</>
            ) : (
                <>{moment((entityData as DataAsset)?.approvalProperties?.SubmissionDate || 0).format('MM/DD/YYYY')}</>
            )}
        </StatusSidebar>
    );
};

export const DataAssetApprovalsSidebarPendingDays = () => {
    const { entityData } = useEntityData();
    const isDraft = (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.Draft;
    return (
        <StatusSidebar>
            <SidebarHeader title="Pending" />
            {isDraft ? (
                <>-</>
            ) : (
                <>
                    {(entityData as DataAsset)?.approvalProperties?.PendingDays}{' '}
                    {pluralize((entityData as DataAsset)?.approvalProperties?.PendingDays as number, 'day')}
                </>
            )}
        </StatusSidebar>
    );
};

export const DataAssetApprovalsSidebarApproverGroup = () => {
    const CDO_APPROVER_GROUP = {
        urn: 'urn:li:corpGroup:cdo_data_governance',
    } as any;
    return (
        <>
            <SidebarHeader title="Your Approver Group" />
            <GroupPreview group={CDO_APPROVER_GROUP} />
        </>
    );
};
export const DataAssetApprovalsSidebarApprovalStatus = () => {
    const { entityData } = useEntityData();
    const approvalStatus: any = (entityData as DataAsset)?.approvalProperties?.ApprovalStatus;
    const dataAssetStatus = approvalStatusStyling[approvalStatus];
    return (
        <StatusSidebar>
            <SidebarHeader title="Your Approval Status" />
            <AssetStatus>
                <>{dataAssetStatus?.icon}</>
                <>{dataAssetStatus?.text || '-'}</>
            </AssetStatus>
        </StatusSidebar>
    );
};
