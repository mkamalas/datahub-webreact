import React from 'react';
import { Typography } from 'antd';
import styled from 'styled-components/macro';
import { DfSubscription } from '../../../../types.generated';

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 100%;
    color: #000000d9 !important;
    font-weight: 600 !important;
    font-family: "Enterprise Sans VF" !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;

function DFSubscriptionName({ dfSubscription }: { dfSubscription?: DfSubscription }) {
    const entityName = dfSubscription?.name || '';

    return (
        <>
            <EntityTitle level={3}>{entityName}</EntityTitle>
        </>
    );
}

export default DFSubscriptionName;
