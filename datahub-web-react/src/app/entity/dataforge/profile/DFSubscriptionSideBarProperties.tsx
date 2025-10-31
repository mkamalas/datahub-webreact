import React from 'react';
import styled from 'styled-components/macro';
import { SidebarHeader } from '../../shared/containers/profile/sidebar/SidebarHeader';
import { useEntityData } from '../../shared/EntityContext';
import { DfSubscription } from '../../../../types.generated';

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const AssetStatus = styled.span`
    font-family: 'Enterprise Sans VF' !important;
    font-size: 14px !important;
    display: flex;
    align-items: center;
    gap: 10px;
`;

const DFSubscriptionSideBarProperties = (properties: { properties?: any }) => {
    const { entityData } = useEntityData();
    const subStatus = (entityData as DfSubscription)?.dfSubscriptionMVP?.status as string;
    const determineCase = (curCase) => {
        if (curCase === 'aide') {
            return {
                title: 'Application ID',
                result: (entityData as DfSubscription).hcdpIdentity?.info?.aideID,
            };
        } if (curCase === 'rg') {
            return {
                title: 'Resource Group',
                result:
                    (entityData as DfSubscription)?.hcdpIdentity?.info?.resourceGroupAlias ||
                    // @ts-ignore
                    (entityData as DfSubscription)?.hcdpIdentity?.resourceGroupId,
            };
        } if (curCase === 'dag') {
            return {
                title: 'Data Access Group',
                result: (entityData as DfSubscription)?.hcdpIdentity?.info?.dataAccessGroupName,
            };
        }
    };
    return (
        <StatusSidebar>
            <SidebarHeader title={determineCase(properties.properties)?.title as string} />
            <AssetStatus>
                <>{determineCase(properties.properties)?.result}</>
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DFSubscriptionSideBarProperties;
