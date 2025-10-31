import { Button, Modal, Row, Tooltip } from 'antd';
import React, { useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components';
import { useListDataProductDatasetsQuery } from '../../../../graphql/dataproduct.generated';
import { EntityType } from '../../../../types.generated';
import { getDefinedInstances, getModalityInstance } from '../../../dataforge/shared';
import './ProductSummary.less';


export enum DataProductTabType {
    Documentation = 'Documentation',
    Datasets = 'Datasets',
    DataAssets = 'Data Assets',
    Subscriptions = 'Subscriptions',
    History = 'History',
}

const LabelStyle = styled.label`
        font-family: 'Arial';
        font-style: normal;
        font-weight: 400;
        font-size: 14px;
        line-height: 5px;
        margin-left: 5px;
        padding-top: 0px;
`;

const DataProductSubscribeButton = (props: any): JSX.Element => {
    const [modalVisible, setModalVisible] = useState(false);
    const [confirmSubscriptionModalVisible, setConfirmSubscriptionModalVisible] = useState(false);
    const [confirmModal, setconfirmModal] = useState<any>();
    const [modalErrorInfo, setModalErrorInfo] = useState('');
    const [selectedModalityParent, setSelectedModalityParent] = useState<any>(null);
    const history = useHistory();
    const {urn} = props;

    const uniqueModalities = getModalityInstance(props.modalities)
  
    const selectedModalityObj = JSON.parse(selectedModalityParent) || JSON.parse(props.selectedModality);
    const definedInstances = getDefinedInstances(selectedModalityObj, uniqueModalities) || [];
    const { loading: loadingDS, error: errorDS, data } = useListDataProductDatasetsQuery({
        variables: {
            urn: urn || "",
            input:  {
                types: [EntityType.Dataset],
                query: "*",
                orFilters:[
                    {
                        and: [
                            {
                                field: 'platform',
                                values: [selectedModalityObj.platformUrn || ""] ,
                            },
                            {
                                field: 'platformInstance',
                                values: selectedModalityObj.instanceUrn ? [selectedModalityObj.instanceUrn] : definedInstances,
                                negated: !selectedModalityObj.instanceUrn
                            },
                            {	
                                field: "removed",
                                values: ["true"],
                                negated: true
                            }
                        ],
                    },
                ] 
            }
        }
    });

    const {dataProduct} = props;
    const onOptionChange = (val) => {
        props.setSelectedModality(val.value);
        setSelectedModalityParent(val.value);
    };

    const handleRequestAccess = (props) => {
        if (!loadingDS && !errorDS && data?.listDataProductDatasets) {
            if (data?.listDataProductDatasets?.total === 0) {
                setModalVisible(true);
                setConfirmSubscriptionModalVisible(false);
                setModalErrorInfo(
                    'You cannot subscribe to the selected platform instance of this Data Product as it does not have any active datasets. Reach out to the owners of this Data Product for guidance.',
                );
                return;
            }
            const platformInstance = JSON.parse(selectedModalityParent || props.selectedModality);
            let selectedRoles=[];
            props.modalities.map((modality)=>{
                if (modality.instance == JSON.parse(props.selectedModality).instance){
                    selectedRoles=modality.roles;
                }})
            if (!platformInstance?.isSubscriptionEnabled) {
                setModalVisible(true);
                setConfirmSubscriptionModalVisible(false);
                setModalErrorInfo(
                    'Auto-provisioning for this platform instance is not currently supported in the Catalog. Refer to the product description for instructions on how to request access to this data product.',
                );
                return;
            }
            
            history.push('/data-forge/dataUsageRights/new/', {
                dataProduct: {
                    ...dataProduct,
                    urn,
                },
                datasets:
                    data?.listDataProductDatasets?.total || 0,
                platformInstance,
                roles:selectedRoles,
            });
        }
    };

    const hasOwners = dataProduct?.owners ? dataProduct?.owners?.length > 0 : false;

    let tooltipMsg = '';
    if (!hasOwners) {
        tooltipMsg = 'Unable to request subscription. This data product has no owners';
    }

    function confirmSelection(props): void {
        const selectedModalityObj = JSON.parse(props.selectedModality);
        const parentModalityObj = JSON.parse(selectedModalityParent) || null;
        let valueChecked = selectedModalityObj;
        if (parentModalityObj != null && selectedModalityObj != parentModalityObj) {
            props.setSelectedModality(selectedModalityParent);
            valueChecked = parentModalityObj;
        }
        setConfirmSubscriptionModalVisible(true);
        setconfirmModal(
            <>
                    You can only subscribe to one platform instance at a time. Review your selection before proceeding to the subscription form.
                    {uniqueModalities && uniqueModalities.map(element => (
                        element.options.map((option, index) => (
                            <>
                                <div key={index} className="form-check">
                                    <input
                                        type="radio"
                                        name="option"
                                        value={option.label}
                                        defaultValue={`${valueChecked.platform} - ${valueChecked.instance}`}
                                        defaultChecked={`${valueChecked.platform} - ${valueChecked.instance}` === option.label}                                    
                                        onChange={() => onOptionChange(option)}
                                        className="form-check-input"
                                    />
                                    <LabelStyle>{option.label}</LabelStyle>
                                </div>
                            </>
                        ))
                    ))}
            </>
        );
    }

    return (
        <div className="product-summary">
            {/* style={{"paddingLeft": '15%'}} */}
            <div
                >
                <Tooltip title={tooltipMsg}>
                    <Button
                        className="request-access"
                        disabled={!hasOwners}
                        hidden={dataProduct?.productStatus !== 'PUBLISHED'}
                        type={hasOwners ? 'primary' : 'ghost'}
                        onClick={uniqueModalities &&
                            uniqueModalities?.flatMap((uniqueModality) => uniqueModality.options)?.length > 1 ?
                            () => confirmSelection(props) :
                            () => handleRequestAccess(props)}
                        id='product-detail-subscribe-initiate'
                    >
                        Subscribe
                    </Button>
                    </Tooltip>
            </div>
            {confirmSubscriptionModalVisible &&
                <Modal
                open={confirmSubscriptionModalVisible}
                keyboard
                closable
                onCancel={() => setConfirmSubscriptionModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
                >
                        <h1 className="modal-title">Confirmation</h1>
                        {/* <hr/> */}
                        <p className="modal-content" style={{marginBottom: "0px"}}>{confirmModal}</p>
                        {/* <hr/> */}
                        {/* style={{justifyContent: 'flex-end'}} */}
                        <Row>
                        {/* style={{marginRight: "8px"}} */}
                            <Button onClick={() => setConfirmSubscriptionModalVisible(false)} size="large" id='product-detail-subscribe-close'>
                                Close
                            </Button>
                            <Button onClick={() => handleRequestAccess(props)} size="large" id='product-detail-subscribe-confirm'>
                                Subscribe
                            </Button>

                        </Row>
                </Modal>
            }
            <Modal
            visible={modalVisible}
            keyboard
            closable
            onCancel={() => setModalVisible(false)}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={null}
            >
                <h1 className="modal-title">Subscription</h1>
                <p className="modal-content">{modalErrorInfo}</p>
                <div className="button-class">
                    <Button className="modal-sec-btn" onClick={() => setModalVisible(false)} size="large" id='product-detail-subscribe-error-close'>
                        Close
                    </Button>
                </div>
            </Modal> 
                
        </div>
    );
};

export default DataProductSubscribeButton;
