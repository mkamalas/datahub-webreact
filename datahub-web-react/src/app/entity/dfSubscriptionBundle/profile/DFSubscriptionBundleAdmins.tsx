import React from 'react';
import styled from 'styled-components/macro';
import { isMemberActive } from '../../../dataforge/shared';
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

const Content = styled.span`
    font-family: 'Enterprise Sans VF' !important;
    font-size: 14px !important;
    display: table-header-group;
    align-items: center;
    gap: 10px;
`;

const DFSubscriptionBundleAdmins = () => {
    const { entityData } = useEntityData()
    const firstSubscription = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0] as DfSubscription;
    const dataAdmins = (firstSubscription as DfSubscription)?.hcdpIdentity?.members?.filter(
        (member) => member?.role === 'ADMIN' && isMemberActive(member),
    );
    return (
        <StatusSidebar>
            <SidebarHeader title="Admins" />
            <Content>{dataAdmins?.map((admin) => admin?.user && <UserPreview user={admin?.user} />)}</Content>
        </StatusSidebar>
    );
};

export default DFSubscriptionBundleAdmins;
