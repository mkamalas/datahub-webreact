import React from 'react';
import styled from 'styled-components/macro';
import { stateStyling } from '../../../dataforge/shared';
import { SidebarHeader } from '../../shared/containers/profile/sidebar/SidebarHeader';
import { useEntityData } from '../../shared/EntityContext';
import { DfSubscription } from '../../../../types.generated';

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
    font-family: "Enterprise Sans VF" !important;
    font-size: 14px !important;
    display: flex;
    align-items: center;
    gap: 10px;
`;

const DFSubscriptionSidebarStatus = () => {
    const { entityData } = useEntityData();
    const subStatus = (entityData as DfSubscription)?.dfSubscriptionMVP?.status as string;
    return (
        <StatusSidebar>
            <SidebarHeader title="Status" />
            <AssetStatus>
                <>{stateStyling[subStatus]?.icon}</>
                <>{stateStyling[subStatus]?.activityStatus}</>
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DFSubscriptionSidebarStatus;
