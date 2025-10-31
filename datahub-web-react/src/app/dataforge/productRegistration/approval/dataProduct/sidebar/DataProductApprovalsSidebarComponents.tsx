import React from 'react';
import { Tooltip } from 'antd';
import moment from 'moment';
import { Link, useParams } from 'react-router-dom';
import styled from 'styled-components/macro';
import { DataProduct, DfSubscription, EntityType, TaskGroupType } from '../../../../../../types.generated';
import { useEntityData } from '../../../../../entity/shared/EntityContext';
import { SidebarHeader } from '../../../../../entity/shared/containers/profile/sidebar/SidebarHeader';
import { getApprovalType } from '../../../../../entity/shared/utils';
import { pluralize } from '../../../../../shared/textUtil';
import {
    DerivedCancelled,
    SubscriptionStatus,
    approvalStatusStyling,
    approverDecisionStyling,
    findTaskGroup,
    productStateStyling,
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

const StyledLink = styled.div`
    color: #0066f5;
    font-size: 14px;
    font-weight: 500;
`;

interface Props {
    properties?: any;
}

function formatSubmissionDate(entityData, isProduct): string {
    const submissionDate = (isProduct ? (entityData as DataProduct) : (entityData as DfSubscription))?.approvalProperties?.SubmissionDate;
    return submissionDate ? moment(submissionDate).format('MM/DD/YYYY') : '';
}

export const DataProductApprovalsSibebarApprovalType = ({ properties }: Props) => {
    return (
        <StatusSidebar>
            <SidebarHeader title="Approval Type" />
            <ProductStatus>
                <>{getApprovalType(properties?.approvalType)}</>
            </ProductStatus>
        </StatusSidebar>
    );
};

export const DataProductApprovalsSidebarStatus = () => {
    const { entityType, entityData } = useEntityData();
    const isProduct = entityType === EntityType.DataProduct;
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();

    const getEntityStatus = () => {
        let taskGroup = findTaskGroup(
                            (entityData as any)?.taskGroups,
                            taskGroupUrn || '',
                            (entityData as any)?.proposedDataAssets,
                        );

        if (taskGroup === null) {
            return '';
        }

        if (isProduct && taskGroup?.info?.taskGroupType === TaskGroupType.AssetAssociation) {
            return approverDecisionStyling[(entityData as DataProduct)?.approvalProperties?.ApprovalStatus as string];
        } else {
            return isProduct
                ? productStateStyling[(entityData as DataProduct)?.properties?.productStatus as string]
                : approverDecisionStyling[taskGroup?.info?.decision as string] || DerivedCancelled['Cancelled'];
        }
    };
    const entityStatus = getEntityStatus();
    return (
        <StatusSidebar>
            <SidebarHeader title="Overall Approval Status" />
            <ProductStatus>
                <>{entityStatus?.icon}</>
                <>{entityStatus?.text}</>
            </ProductStatus>
        </StatusSidebar>
    );
};

export const DataProductApprovalsSidebarSubmitted = () => {
    const { entityType, entityData } = useEntityData();
    const isProduct = entityType === EntityType.DataProduct;
    const isDraft = isProduct
        ? (entityData as DataProduct)?.properties?.productStatus === ProductStatus.Draft
        : (entityData as DfSubscription)?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing;
    return (
        <StatusSidebar>
            <SidebarHeader title="Submitted" />
            {isDraft ? (
                <>-</>
            ) : (
                <>
                    {formatSubmissionDate(entityData, isProduct)}
                </>
            )}
        </StatusSidebar>
    );
};

export const DataProductApprovalsSidebarPendingDays = () => {
    const { entityType, entityData } = useEntityData();
    const isProduct = entityType === EntityType.DataProduct;
    const isDraft = isProduct
        ? (entityData as DataProduct)?.properties?.productStatus === ProductStatus.Draft
        : (entityData as DfSubscription)?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing;
    return (
        <StatusSidebar>
            <SidebarHeader title="Pending" />
            {isDraft ? (
                <>-</>
            ) : (
                <>
                    {
                        (isProduct ? (entityData as DataProduct) : (entityData as DfSubscription))?.approvalProperties
                            ?.PendingDays
                    }{' '}
                    {pluralize(
                        (isProduct ? (entityData as DataProduct) : (entityData as DfSubscription))?.approvalProperties
                            ?.PendingDays as number,
                        'day',
                    )}
                </>
            )}
        </StatusSidebar>
    );
};

export const DataProductApprovalsSidebarApproverGroup = ({ properties }: Props) => {
    const approverRoleDisplay = properties?.approverRoleDisplay;
    return (
        <>
            <SidebarHeader title="Your Approver Group" />
            <Tooltip title={approverRoleDisplay}>{approverRoleDisplay}</Tooltip>
        </>
    );
};
export const DataProductApprovalsSidebarApprovalStatus = ({ properties }: Props) => {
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

export const DataProductApprovalsSidebarHistory = ({ properties }: Props) => {
    return (
        <StatusSidebar>
            Previous data product approvals can be found in the
            <StyledLink>
                <Link to={`/dataProduct/${properties?.urn}/history`}>product history tab.</Link>
            </StyledLink>
        </StatusSidebar>
    );
};

export const SubscriptionApprovalsSidebarApplicationId = () => {
    const { entityData } = useEntityData();
    return (
        <StatusSidebar>
            <SidebarHeader title="Application Id" />
            <ProductStatus>
                {(entityData as DfSubscription)?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties
                    ?.name ||
                    (entityData as DfSubscription)?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.name}
            </ProductStatus>
        </StatusSidebar>
    );
};

export const SubscriptionApprovalsSidebarResourceGroup = () => {
    const { entityData } = useEntityData();
    return (
        <StatusSidebar>
            <SidebarHeader title="Resource Group" />
            <ProductStatus>{(entityData as DfSubscription)?.hcdpIdentity?.info?.resourceGroupAlias}</ProductStatus>
        </StatusSidebar>
    );
};

export const SubscriptionApprovalsSidebarDataAccessGroup = () => {
    const { entityData } = useEntityData();
    return (
        <StatusSidebar>
            <SidebarHeader title="Data Access Group" />
            <ProductStatus>{(entityData as DfSubscription)?.hcdpIdentity?.info?.dataAccessGroupName}</ProductStatus>
        </StatusSidebar>
    );
};
