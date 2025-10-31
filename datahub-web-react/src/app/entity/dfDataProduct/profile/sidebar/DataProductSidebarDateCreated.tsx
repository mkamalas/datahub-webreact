import React from 'react';
import moment from 'moment';
import styled from 'styled-components/macro';
import { DataProduct } from '../../../../../types.generated';
import { useEntityData } from '../../../shared/EntityContext';
import { SidebarHeader } from '../../../shared/containers/profile/sidebar/SidebarHeader';

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const DateStyle = styled.span`
    display: flex;
    align-items: center;
    gap: 10px;
`;

const formatDate = (date) => {
    return moment(date)?.format('MM/DD/YYYY').toString();
};

const DataProductSidebarDateCreated = () => {
    const { entityData } = useEntityData();
    const dataProductDateCreated = formatDate((entityData as DataProduct)?.properties?.created?.time);

    return (
        <StatusSidebar>
            <SidebarHeader title="Created" />
            <DateStyle>{dataProductDateCreated}</DateStyle>
        </StatusSidebar>
    );
};

export default DataProductSidebarDateCreated;
