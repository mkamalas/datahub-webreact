import React from 'react';
import styled from 'styled-components/macro';
import { SidebarHeader } from '../../shared/containers/profile/sidebar/SidebarHeader';
import { useEntityData } from '../../shared/EntityContext';
import { DfSubscription, DfSubscriptionBundle } from '../../../../types.generated';
import { UserPreview } from '../../../dataforge/components/UserPreview';

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const AssetStatus = styled.span`
    font-family: 'Enterprise Sans VF' !important;
    font-size: 14px !important;
    display: table-column-group;
    align-items: center;
    gap: 10px;
`;

const DFSubscriptionBundleBS = () => {
    const { entityData } = useEntityData();
    const firstSubscription = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0] as DfSubscription;
    const businessSponsor = JSON.stringify(
        (firstSubscription as DfSubscription)?.dfSubscriptionGovernsDUR?.dataUsageRights?.businessInfo?.businessSponsor?.at(0),
    );
    return (
        <StatusSidebar>
            <SidebarHeader title="Business Sponsor" />
            <AssetStatus>
                <UserPreview user={businessSponsor!= undefined && JSON.parse(businessSponsor)} />
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DFSubscriptionBundleBS;
