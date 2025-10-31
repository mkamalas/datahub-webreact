import React from 'react';
import styled from 'styled-components/macro';
import { DataAsset } from '../../../../../types.generated';
import { dataAssetStateStyling } from '../../../../dataforge/shared';
import { useEntityData } from '../../../shared/EntityContext';
import { SidebarHeader } from '../../../shared/containers/profile/sidebar/SidebarHeader';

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
    font-family: "Enterprise Sans VF";
    font-size: 14px !important;
    display: flex;
    align-items: center;
    gap: 10px;
`;

const DataAssetSidebarStatus = () => {
    const { entityData } = useEntityData();
    const dataAssetStatus = dataAssetStateStyling[(entityData as DataAsset)?.properties?.dataAssetStatus as string];
    return (
        <StatusSidebar>
            <SidebarHeader title="Status" />
            <AssetStatus>
                <>{dataAssetStatus?.icon}</>
                <>{dataAssetStatus?.text}</>
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DataAssetSidebarStatus;
