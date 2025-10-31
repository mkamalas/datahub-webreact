import React from 'react';
import styled from 'styled-components';
import MDEditor from '@uiw/react-md-editor';

import { DataProduct } from '../../../dataforge/productRegistration/ProductContext';
import { GetSubpackageNameFromTermForFilter } from '../../../dataforge/shared';

const MainContent = styled.div`
    display: flex;
    flex-flow: row wrap;
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #cbd5e0;
    border-radius: 8px;
    background-color: #ffffff;
    box-shadow: 2px 4px 8px 0 rgba(0, 0, 0, 0.15);
    padding: 10px 20px 0px 20px;
`;

const Label = styled.div`
    width: 150px;
    color: #1c3144;
    font-family: Helvetica;
    font-size: 16px;
    font-weight: bold;
    letter-spacing: 0;
    line-height: 24px;
    padding: 5px;
`;

const Text = styled.div`
    flex-grow: 1;
    color: #1c3144;
    font-family: Helvetica;
    font-size: 16px;
    letter-spacing: 0;
    line-height: 24px;
    padding: 5px;
`;

const Details = styled.div`
    width: 100%;
    display: flex;
    flex-flow: row wrap;
`;

const Detail = styled.div`
    display: flex;
    width: 50%;
`;

export const ProductDetailsBox = React.memo(({ data }: { data: DataProduct }) => {
    return (
        <MainContent>
            <div style={{ width: '100%' }}>
                <Label>Description</Label>
                <MDEditor.Markdown style={{ fontWeight: 'bold' }} source={data?.description} />
            </div>
            <Details>
                <Detail>
                    <Label>Package</Label>
                    <Text>{data?.hcpPackage}</Text>
                </Detail>
                <Detail>
                    <Label>PII</Label>
                    <Text>{data?.hasPIIData === 'true' ? 'Yes' : 'No'}</Text>
                </Detail>
                <Detail>
                    <Label>PHI</Label>
                    <Text>{data?.hasPHIData === 'true' ? 'Yes' : 'No'}</Text>
                </Detail>
                <Detail>
                    <Label>Sub-Package</Label>
                    <Text>{GetSubpackageNameFromTermForFilter(data?.subpackage)}</Text>
                </Detail>
            </Details>
        </MainContent>
    );
});
