import React from 'react';
import MDEditor from '@uiw/react-md-editor';
import { DataProduct } from '../../../dataforge/productRegistration/ProductContext';

export const Documentation = ({
    dataProduct,
}: {
    dataProduct: DataProduct | undefined;
    // data: any | undefined;
}) => {
    // console.log(dataproduct, data)

    return (
        <div style={{ padding: '24px' }}>
            <MDEditor.Markdown source={dataProduct?.description} />
        </div>
    );
};
