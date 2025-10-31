import React from 'react';
import { Typography } from 'antd';
import styled from 'styled-components/macro';
import { DataAsset } from '../../../../types.generated';

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000d9 !important;
    font-weight: 500 !important;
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

function DataAssetName({ dataAsset }: { dataAsset: DataAsset }) {
    const entityName = dataAsset?.properties?.name || '';

    return (
        <>
            <EntityTitle level={3}>{entityName}</EntityTitle>
        </>
    );
}

export default DataAssetName;
