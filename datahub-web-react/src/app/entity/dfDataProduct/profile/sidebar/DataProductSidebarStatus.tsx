import React from 'react';
import styled from 'styled-components/macro';
import { DataProduct } from '../../../../../types.generated';
import { productStateStyling } from '../../../../dataforge/shared';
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
    display: flex;
    align-items: center;
    gap: 10px;
`;

const DataProductSidebarStatus = () => {
    const { entityData } = useEntityData();
    const dataProductStatus = productStateStyling[(entityData as DataProduct)?.properties?.productStatus as string];
    return (
        <StatusSidebar>
            <SidebarHeader title="Status" />
            <AssetStatus>
                <>{dataProductStatus?.icon}</>
                <>{dataProductStatus?.text}</>
            </AssetStatus>
        </StatusSidebar>
    );
};

export default DataProductSidebarStatus;
