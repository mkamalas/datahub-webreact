import React from 'react';
import { Typography } from 'antd';
import styled from 'styled-components/macro';
import { DataProduct } from '../../../../types.generated';

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000d9 !important;
    font-weight: 500 !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;

function DataProductName({ dataProduct }: { dataProduct: DataProduct }) {
    const entityName = dataProduct?.properties?.productName || '';
    const productVersion = dataProduct?.properties?.productVersion || 'v1.0';

    return (
        <>
            <EntityTitle level={3}>{entityName} {productVersion}</EntityTitle>
        </>
    );
}

export default DataProductName;
