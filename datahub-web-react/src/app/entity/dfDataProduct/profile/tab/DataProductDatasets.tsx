import React, { useState } from 'react';
import styled, { css } from 'styled-components/macro';
import { getDefinedInstances, getModalityInstance } from '../../../../dataforge/shared';
import { Datasets } from '../../../shared/tabs/DataProduct/Datasets/Datasets';


const Container = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding-top: 32px;
    ${css`
        .ant-pagination {
            padding: 4px 20px 20px 20px;
            width: 100%;
            display: flex;
            justify-content: end;
        }
        .ant-input-affix-wrapper {
            border: 1px solid #595959;
            border-radius: 4px;
        }
    `}
`;

const DatasetsTab = (props: any): JSX.Element => {
    const parentMethod = (val) => {
        props.setSelectedModalityParent(val);
    };

    return (
        <Datasets
            productUrn={props?.productUrn}
            allDatasets={props.allDatasets}
            definedInstances={props.definedInstances}
            selectedModality={props.selectedModality}
            uniqueModalities={props.uniqueModalities}
            setSelectedModalityParent={parentMethod}
            tabPaginationSelectorStyle="product-dataset-selector-options"
        />
    );
};

const DataProductDatasetsTab = (props: any) => {
    const [selectedModalityParent, setSelectedModalityParent] = useState<any>(null);
    const urn = props?.props?.urn;
    const uniqueModalities = getModalityInstance(props?.props?.modalities)
    const selectedModalityObj = JSON.parse(selectedModalityParent) || JSON.parse(props?.props?.selectedModality);
    const definedInstances = getDefinedInstances(selectedModalityObj, uniqueModalities) || [];
    
    if(!selectedModalityObj || Object.keys(selectedModalityObj).length === 0){
        return <></>;
    }
    return (
        <>
        <DatasetsTab
            productUrn={urn}
            dataProduct={props?.props?.dataProduct}
            data={props?.props?.data?.dataProduct}
            allDatasets={props?.props?.allDatasets}
            definedInstances={definedInstances}
            selectedModality={props?.props?.selectedModality}
            setSelectedModality={props?.props?.setSelectedModality}
            setSelectedModalityParent={setSelectedModalityParent}
            uniqueModalities={uniqueModalities} 
        />
    </>
    )
};

export default DataProductDatasetsTab;
