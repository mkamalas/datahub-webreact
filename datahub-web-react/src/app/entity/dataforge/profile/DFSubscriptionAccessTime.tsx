import styled from 'styled-components/macro';
import React from 'react';
import moment from 'moment';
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
    font-family: 'Enterprise Sans VF' !important;
    font-size: 14px !important;
    display: flex;
    align-items: center;
    gap: 10px;
`;

const DFSubscriptionAccessTime = () => {
    const { entityData } = useEntityData();
    const accessTimeArray: any = [];
    accessTimeArray.push(
        `${moment(
            (entityData as DfSubscription)?.dfSubscriptionMVP?.originalStartDate ||
                (entityData as DfSubscription)?.dfSubscriptionMVP?.startDate,
        )
            .format('MM/DD/YYYY')
            .toString()} - ${moment(
            (entityData as DfSubscription)?.dfSubscriptionMVP?.originalEndDate ||
                (entityData as DfSubscription)?.dfSubscriptionMVP?.endDate,
        )
            .format('MM/DD/YYYY')
            .toString()}`,
    );
    function processDates(data: any[], prefix: string, accessTimeArray: string[]) {
        data.forEach((item: any, index: number) => {
            const dateRange = `${moment(item?.startDate).format('MM/DD/YYYY')} - ${moment(item?.endDate).format('MM/DD/YYYY')} (${prefix} ${index + 1})`;
            accessTimeArray.push(dateRange);
        });
    }
    const extensions = (entityData as DfSubscription)?.dfSubscriptionExtensions?.extensions || [];
    const upgrades = (entityData as DfSubscription)?.dfSubscriptionUpgrades?.upgrades || [];

    processDates(extensions, 'EXT', accessTimeArray);
    processDates(upgrades, 'UPG', accessTimeArray);

    return (
        <StatusSidebar>
            <SidebarHeader title="Access Time" />
            <AssetStatus>
                <> 
                    {accessTimeArray?.reverse().map((extAccessTime) => 
                        <>{extAccessTime}<br/></>
                    )}
                </>
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DFSubscriptionAccessTime;
