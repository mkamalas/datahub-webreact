import { ExclamationCircleOutlined } from '@ant-design/icons';
import { useBundledSubscriptionContext, useFieldEditor } from '@src/providers/BundledSubscriptionContext';
import { Button, Input, List, Modal, Tooltip, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import DeleteCartItem from '../../../images/delete-cart-item.svg';
import { DataProductModalities, DataProductModality, DfSubscriptionUpdateInput, EntityType, SubscriptionStatus } from '../../../types.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { NewStyledButton, StyledLink } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { DatasetSelectModal } from '../components/DatasetSelectModal';
import {
    getPlatformInstanceFilters,
    platformInstanceEditColumns,
    prepareDataForPlatformInstanceEdit,
    prepareProductsResultForCartData
} from '../shared';
import { PlatformInstanceSelectionModal } from '@src/app/entity/dfDataProduct/profile/DataProductProfile';
import EditIcon from '../../../images/Edit-icon-blue.svg';
import { useGetSearchResultsForMultipleQuery } from '@src/graphql/search.generated';
import './ManagingProducts.less';
import { useUpdateDfSubscriptionBundleMutation } from '@src/graphql/dfSubscription.generated';
import { useHistory } from 'react-router';

const ManageProducts = ({ selectedCartItems }) => {
    const { rawData, original } = useBundledSubscriptionContext();
    const [existingProductsPlatformInstances, setExistingProductsPlatformInstances] = useState<any>([]);
    const entityRegistry = useEntityRegistry();
    const history = useHistory();
    const [sourceDataForEdit, setSourceDataForEdit] = useState<any>();
    const [modalVisiblity, setModalVisiblity] = useState(false);
    const [addProductsTable, setAddProductsTable] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [platformInstanceEditVisible, setPlatformInstanceEditVisible] = useState(false);
    const [instancesDisabledAlert, setInstancesDisabledAlert] = useState(false);
    const [activeInstancesAlert, setActiveInstancesAlert] = useState(false);
    const [confirmModal, setConfirmModal] = useState<any>();
    const [selectedPlatformInstanceRows, setSelectedPlatformInstanceRows] = useState<string[]>([]);
    const [selectedPlatformInstanceRowKeys, setSelectedPlatformInstanceRowKeys] = useState<string[]>([]);
    const [selectedProductForEdit, setSelectedProductForEdit] = useState<any>(null);
    const [newRequest, setNewRequest] = useState(true);
    useEffect(() => {
        if(rawData?.exists){
            rawData?.info?.associatedSubscriptions?.forEach((result) => {
                if (result?.dfSubscriptionMVP?.status !== SubscriptionStatus.Active) {
                    result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval && setNewRequest(false);
                    return;
                }
                const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
                const platform =
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                    '';
                const instance =
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
                    '';
                const combinedString = `${product?.name}-${platform}-${instance}`;
                setExistingProductsPlatformInstances((prev) => {
                    if(prev?.some((item) => item?.uniqueProductPlatformInstance === combinedString)) {
                        return [...prev];
                    }
                    return [...prev, {
                        key: product?.properties?.uniqueId,
                        urn: product?.urn,
                        productName: product?.name,
                        modality: result?.dfSubscriptionMVP?.dataProductModality,
                        modalitiesDisplayName: `${platform}-${instance}`,
                        isActiveInstance: true,
                        briefDescription: product?.properties?.briefDescription || '',
                        version: product?.properties?.productVersion || '',
                        uniqueProductPlatformInstance: combinedString,
                    }];
                });
            });
            if (selectedCartItems?.length > 0) {
                setAddProductsTable(selectedCartItems || []);
            }
            else {
                setAddProductsTable(original?.additionFormProducts || []);
            }
        }
    }, [rawData, original]);

    const [allProductUrns, setAllProductUrns] = useState<string[]>([]);
    const [productAdditionRec, setProductAdditionRec] = useState<any[]>([]);
    const { data: allDataProducts } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: [EntityType.DataProduct],
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: allProductUrns,
                            },
                        ],
                    },
                ],
            },
        },
        skip: !allProductUrns || allProductUrns?.length === 0,
    });
    
    const stitchedSelectedProducts = useMemo<string[] | undefined>(() => {
        const recs = products.map((item)=>{
            return item?.modalities?.map((modality, index) => {
                return {
                    key: item?.key,
                    urn: item?.productUrn,
                    productName: item?.productName,
                    modality: modality,
                    modalitiesDisplayName: item?.modalitiesDisplayName[index],
                    isActiveInstance: false,
                    briefDescription: item?.briefDescription || '',
                    version: '',
                    uniqueProductPlatformInstance: `${item?.productUrn}-${modality?.platformInstance?.urn}`,
                };
            });
        }).flat();
        
        return [...recs, ...Array.from(existingProductsPlatformInstances?.values())];
    }, [products, existingProductsPlatformInstances]);

    useEffect(() => {
        if (
            allProductUrns?.length > 0 &&
            allDataProducts?.searchAcrossEntities &&
            allDataProducts?.searchAcrossEntities?.searchResults?.length > 0
        ) {
            browseProductChanges();
        }
    }, [allDataProducts]);

    function browseProductChanges() {
        const dataProducts = prepareProductsResultForCartData(allDataProducts);
        const cartDataMap = new Map();

        //retain prev cart values whose urn matches the allProductUrns
        products?.forEach((cartData) => {
            if (cartData?.productUrn && allProductUrns.includes(cartData?.productUrn)) {
                cartDataMap.set(cartData?.key, cartData);
            }
        });

        //add new selections to cart data
        productAdditionRec?.forEach((record) => {
            const prodUrn = record?.productUrn;
            const dataProductModality = record?.value?.modalities?.filter(
                (mod) => mod?.platformInstance?.urn === record?.instanceUrn,
            )?.[0];

            const uniqueId = dataProducts?.filter((prod) => prod?.urn === prodUrn)?.[0]?.properties?.uniqueId;
            if (cartDataMap.has(uniqueId)) {
                const existingCartData = cartDataMap.get(uniqueId);
                existingCartData?.modalities?.push(dataProductModality || []);
                existingCartData?.modalitiesDisplayName?.push(record?.label);
            } else {
                cartDataMap.set(uniqueId, {
                    key: uniqueId,
                    dataProduct: '',
                    productName: record?.value?.displayName || '',
                    productUrn: prodUrn || '',
                    modalities: [dataProductModality],
                    modalitiesDisplayName: [record?.label],
                    briefDescription: record?.value?.briefDescription || '',
                    version:
                        dataProducts?.filter((prod) => prod?.urn === prodUrn)?.[0]?.properties?.productVersion || '',
                });
            }
        });
        const cartData = Array.from(cartDataMap.values());

        const updatedCartData = cartData.map((cartItem) => ({
            ...cartItem,
            dataProduct: {
                dataProducts: dataProducts,
            },
        }));

        setProducts(updatedCartData);
        editors.additionFormProducts.updateField(updatedCartData);
        setAllProductUrns([]);
        setProductAdditionRec([]);
    }

    const newTableData = [] as any;
    let updatedProductsCopy: any = [];

    const editors = {
        additionFormProducts: useFieldEditor('additionFormProducts'),
        name: useFieldEditor('name'),
    };

    useEffect(() => {
        if(addProductsTable?.length === 0) {
            return;
        }
        updatedProductsCopy = [];
        const notAdded: any = [];

        addProductsTable?.forEach((product) => {
            let parsedData = product;
            parsedData.modalities = parsedData?.modalities?.filter((modality) => {
                const platform = modality?.platform?.properties?.displayName || modality?.platform?.name || '';
                const instance =
                    modality?.platformInstance?.instanceId || modality?.platformInstance?.properties?.name || '';
                const combinedString = `${parsedData?.productName}-${platform}-${instance}`;
                if (
                    existingProductsPlatformInstances?.some(
                        (item) => item?.uniqueProductPlatformInstance === combinedString && item?.isActiveInstance,
                    )
                ) {
                    notAdded.push({
                        productName: parsedData?.productName,
                        modalitiesDisplayName: `${platform}-${instance}`,
                    });
                    parsedData.modalitiesDisplayName = parsedData.modalitiesDisplayName?.filter((name) => name !== `${platform} - ${instance}`);
                    return false;
                }
                return true;
            });
            if(!parsedData?.version){
                const version  = parsedData?.dataProduct?.dataProducts?.filter(
                    (prod) => prod?.urn === parsedData?.productUrn,
                )?.[0]?.properties?.productVersion || '';
                parsedData = {
                    ...parsedData,
                    version: version,
                }
            }

            if ((parsedData.modalities?.length || 0) > 0) {
                updatedProductsCopy.push(parsedData);
            }
        });

        notAdded?.length > 0 &&
            Modal.error({
                title: 'Data Products can not be added',
                content: (
                    <div>
                        <>
                            <p>The following Data Product(s) are already included in this subscription:</p>
                            <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }}>
                                {notAdded.map((item) => (
                                    <li
                                        key={`${item?.productName}-${item?.modalitiesDisplayName}`}
                                    >{`${item?.productName} - ${item?.modalitiesDisplayName}`}</li>
                                ))}
                            </ul>
                        </>
                    </div>
                ),
                okText: 'OK',
                icon: <ExclamationCircleOutlined />,
                style: { minWidth: '600px' },
            });

        setProducts(updatedProductsCopy);
        editors.additionFormProducts.updateField(updatedProductsCopy);
    }, [addProductsTable]);

    const [removeProductModalVisible, setRemoveProductModalVisible] = useState(false);
    const [productToRemove, setProductToRemove] = useState<any>(null);
    const [additionCancelModalVisible, setAdditionCancelModalVisible] = useState(false);

    const onDeleteProd = (record) => {
        const dataProducts = products.filter((item) => item.key !== record.key);

        if (dataProducts?.length == 0 && !newRequest) {
            setAdditionCancelModalVisible(true);
        } else {
            setProductToRemove({ record, dataProducts });
            setRemoveProductModalVisible(true);
        }
    };

    const productsAndModalities = products[0]?.dataProduct?.dataProducts?.map((item) => {
        return {
            key: item?.urn,
            modalities: item?.modalities as DataProductModalities,
        };
    });

    const onEditPlatformInstance = (record) => {
        setSelectedProductForEdit(record);
        const activeInstances = [];
        setSourceDataForEdit(
            prepareDataForPlatformInstanceEdit(record.productUrn, productsAndModalities)?.map((item) => {
                const productUrn = record?.productUrn || '';
                const platformInstance = JSON.parse(item?.options[0]?.value)?.instanceUrn;
                const isActiveInstance =
                    rawData?.info?.associatedSubscriptions?.some((result) => {
                        return (
                            result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn ===
                                platformInstance &&
                            result?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn === productUrn &&
                            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active
                        );
                    }) || false;
                isActiveInstance && activeInstances.push(item?.options[0]?.label);
                return {
                    key: item?.options[0]?.label,
                    label: item?.options[0]?.label,
                    value: item?.options[0]?.value,
                    isActiveInstance: isActiveInstance,
                };
            }),
        );
        setSelectedPlatformInstanceRows([ ...activeInstances , ...record?.modalitiesDisplayName]);
    };

    useEffect(() => {
        if (
            selectedPlatformInstanceRows.length > 0 &&
            selectedProductForEdit !== undefined &&
            !platformInstanceEditVisible
        ) {
            confirmSelection();
            setSelectedPlatformInstanceRowKeys(
                sourceDataForEdit?.filter((modality) => {
                    return selectedPlatformInstanceRows?.some((selectedPlatformInstance) => {
                        return modality?.key === selectedPlatformInstance;
                    });
                }),
            );
            setInstancesDisabledAlert(
                sourceDataForEdit?.some((modality) => {
                    const platformInstance = JSON.parse(modality?.value);
                    return !platformInstance?.isSubscriptionEnabled;
                }),
            );
            setActiveInstancesAlert(
                sourceDataForEdit?.some((modality) => {
                    return modality?.isActiveInstance;
                }),
            );
        }
    }, [selectedPlatformInstanceRows]);

    const onCancelPlatformInstanceEdit = () => {
        setPlatformInstanceEditVisible(false);
        setSelectedPlatformInstanceRows([]);
        setSelectedPlatformInstanceRowKeys([]);
        setInstancesDisabledAlert(false);
    };

    const handleEditPlatformInstance = () => {
        const dataProductUniqueId = selectedProductForEdit?.key;

        const selectedPlatformInstances = selectedPlatformInstanceRowKeys?.filter((item)=>!item?.isActiveInstance)?.map((selectedRow) => {
            return {
                platformUrn: JSON.parse(selectedRow?.value)?.platformUrn,
                instanceUrn: JSON.parse(selectedRow?.value)?.instanceUrn,
            };
        });
        if (selectedPlatformInstances && selectedPlatformInstances.length === 0) {
            message.error({
                content: 'To proceed, you must select at least one platform instance, or remove this product from your cart',
                duration: 3,
            });
            return;
        }

        const prodModalitiesToSubscribe = productsAndModalities
            ?.filter((item) => item?.key === selectedProductForEdit?.productUrn)[0]
            ?.modalities?.modalities?.filter((modality) => {
                return selectedPlatformInstances?.some((selectedPlatformInstance) => {
                    return (
                        modality?.platform?.urn === selectedPlatformInstance?.platformUrn &&
                        modality?.platformInstance?.urn === selectedPlatformInstance?.instanceUrn
                    );
                });
            });

        const modifiedProduct = {
            key: dataProductUniqueId,
            briefDescription: selectedProductForEdit?.briefDescription,
            productName: selectedProductForEdit?.productName,
            productUrn: selectedProductForEdit?.productUrn,
            modalities: prodModalitiesToSubscribe,
            modalitiesDisplayName: selectedPlatformInstanceRowKeys?.filter((item)=>!item?.isActiveInstance)?.map((item) => {
                return item?.label;
            }),
            dataProduct: selectedProductForEdit?.dataProduct,
            accessTimeline: selectedProductForEdit?.accessTimeline || [],
        };
        var newTableData;
        newTableData = [modifiedProduct, ...products.filter((item) => item?.key !== dataProductUniqueId)];
        setAddProductsTable(newTableData);
        editors.additionFormProducts.updateField(newTableData);
        onCancelPlatformInstanceEdit();
    };

    const onPlatformInstanceSelect = (selectedRows, selectedRowkeys) => {
        setSelectedPlatformInstanceRows(selectedRows);
        setSelectedPlatformInstanceRowKeys(selectedRowkeys);
    };

    const rowSelectionPlatformInstance = {
        selectedPlatformInstanceRows,
        type: 'checkbox',
        onChange: onPlatformInstanceSelect,
        getCheckboxProps: (record) => ({
            disabled: !JSON.parse(record?.value)?.isSubscriptionEnabled || record?.isActiveInstance,
        }),
        defaultSelectedRowKeys: selectedPlatformInstanceRows,
    };

    function confirmSelection() {
        setPlatformInstanceEditVisible(true);
        setConfirmModal(
            <>
                <StyledTable
                    columns={platformInstanceEditColumns}
                    dataSource={sourceDataForEdit}
                    showHeader={false}
                    size="large"
                    pagination={{
                        position: ['bottomRight'],
                        size: 'default',
                        showSizeChanger: false,
                        pageSize: 10,
                    }}
                    rowSelection={rowSelectionPlatformInstance}
                    rowClassName={(record) => (record?.isActiveInstance ? 'active-instance' : '')}
                />
            </>,
        );
    }
    const columns = [
        {
            title: 'Product Name',
            dataIndex: 'name',
            width: '20%',
            sorter: (a, b) => a.productName.localeCompare(b.productName),
            render: (text, record) => (
                <>
                    <div style={{ display: 'flex', justifyItems: 'center', alignItems: 'center' }}>
                        <Tooltip title={record?.productName}>
                            <StyledLink
                                to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.productUrn)}
                                target="_blank"
                                className="hyperlink"
                            >
                                {record?.productName} {record?.version}
                            </StyledLink>
                        </Tooltip>
                    </div>
                </>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: 'Platform Instance',
            key: 'PlatformInstance',
            filtered: false,
            defaultFilteredValue: [],
            ...{ filters: getPlatformInstanceFilters(products) },
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
            onFilter: (value: any, record) =>
                record?.modalities?.some(
                    (modality) => (modality as DataProductModality)?.platformInstance?.instanceId === value,
                ),
            render: (record) => (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <List
                        size="small"
                        dataSource={record?.modalitiesDisplayName}
                        renderItem={(item) => (
                            <div className="table-list-item">
                                <span>{item}</span>
                            </div>
                        )}
                    />
                    {record?.modalities &&
                        productsAndModalities?.some(
                            (item) =>
                                item?.key === record.productUrn &&
                                item?.modalities?.modalities &&
                                item?.modalities?.modalities?.length > 1,
                        ) && (
                            <Button
                                type="link"
                                onClick={() => onEditPlatformInstance(record)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    color: '#0066F5',
                                    fontWeight: 200,
                                }}
                            >
                                <img src={EditIcon} alt="Remove" className="edit-image" style={{ height: '20px' }} />
                                Edit
                            </Button>
                        )}
                    {
                        <PlatformInstanceSelectionModal
                            confirmSubscriptionModalVisible={platformInstanceEditVisible}
                            setConfirmSubscriptionModalVisible={setPlatformInstanceEditVisible}
                            handleRequestAccess={handleEditPlatformInstance}
                            confirmModal={confirmModal}
                            onCancel={onCancelPlatformInstanceEdit}
                            showAlert={instancesDisabledAlert}
                            showActiveAlert={activeInstancesAlert}
                        />
                    }
                </div>
            ),
        },
        {
            title: 'Brief Description',
            dataIndex: 'briefDescription',
            width: '50%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
            render: (text) => (
                <div className="brief-description-cell">
                    {text || '-'}
                </div>
            ),
        },
        {
            title: '',
            dataIndex: 'X',
            width: '5%',
            render: (_, record) => (
                <Button type="link" onClick={() => onDeleteProd(record)}>
                    <img src={DeleteCartItem} alt="Remove" className="remove-image" style={{ height: '20px' }} />
                </Button>
            ),
        },
    ];

    const [cancelSubsModalVisible, setCancelSubsModalVisible] = useState<boolean>(false);
    const [cancelationReason, setCancelationReason] = useState('');

    const [updateDfSubscriptionBundle] = useUpdateDfSubscriptionBundleMutation();

    const updateSubscriptionBundle = async () => {
        const dfSubscriptionUpdateInputs =
            rawData?.info?.associatedSubscriptions?.filter((sub)=>sub?.dfSubscriptionMVP?.status===SubscriptionStatus.PendingApproval)?.map((sub) => {
                return {
                    name: rawData?.info?.name || '',
                    relatedSubscriptionUrn: sub?.urn,
                    mvpUpdate: {
                        urn: sub?.urn,
                        readyForApproval: true,
                        cancelSubscription: true,
                        terminationReason: cancelationReason || '',
                    },
                } as DfSubscriptionUpdateInput;
            }) || [];

        updateDfSubscriptionBundle({
            variables: {
                urn: rawData?.urn as string,
                dfSubscriptionUpdateInputs,
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({ content: 'Subscription(s) canceled!', duration: 3 });
                    history.push('/data-forge/datasets/mySubscriptions', { refresh: true });
                }
            })
            .catch((e) => {
                message.destroy();
                message.error({
                    content: `Failed to cancel subscription: \n ${e.message || ''}`,
                    duration: 3,
                });
            });
    };

    const cancelSelectedSubscriptions = async () => {
        if (cancelationReason) {
            setCancelSubsModalVisible(false);
            await updateSubscriptionBundle();
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please add cancellation reason',
                duration: 3,
            });
        }
    };

    return (
        <div style={{ paddingBottom: '20px' }}>
            <DatasetSelectModal
                isPublished={false}
                isSubscriptionType
                selectedDataSets={[]}
                value=""
                isProductVersionEnabled={false}
                modalVisible={modalVisiblity}
                setModalVisible={setModalVisiblity}
                onInstanceSubmit={(prod) => {
                    setAllProductUrns([
                        ...new Set([
                            ...products?.map((item) => item?.productUrn),
                            ...prod.map((item) => item?.productUrn),
                        ]),
                    ]);
                    setProductAdditionRec(prod);
                }}
                existingSubscriptionProducts={stitchedSelectedProducts}
            />

            <StyledTable
                style={{ marginTop: '24px' }}
                columns={columns}
                dataSource={products}
                pagination={false}
                size="large"
            />
            <DataProductRemoveModal
                visible={removeProductModalVisible}
                onClose={() => setRemoveProductModalVisible(false)}
                onRemove={() => {
                    setProducts(productToRemove.dataProducts);
                    editors.additionFormProducts.updateField(productToRemove.dataProducts);
                    setRemoveProductModalVisible(false);
                }}
                newRequest={newRequest}
                productName={productToRemove?.record?.productName}
                addition=' addition'
            />
            <RequestCancellationIntermediateModal
                visible={additionCancelModalVisible}
                onClose={() => setAdditionCancelModalVisible(false)}
                onCancel={() => {
                    setAdditionCancelModalVisible(false);
                    setCancelSubsModalVisible(true);
                }}
                subscriptionName={editors.name.current}
                addition
            />
            <SubscriptionRequestCancellationModal
                visible={cancelSubsModalVisible}
                onClose={() => setCancelSubsModalVisible(false)}
                onCancelConfirm={cancelSelectedSubscriptions}
                reason={cancelationReason}
                setReason={setCancelationReason}
                addition={"addition"}
            />
            <p
                style={{
                    color: 'rgba(0, 0, 0, 0.85)',
                    fontFamily: 'Enterprise Sans VF',
                    fontSize: '14px',
                    fontStyle: 'italic',
                    lineHeight: '22px',
                    fontWeight: 400,
                }}
            >
                The intended use of the Data Product(s) selected must align with the existing subscription
            </p>
        </div>
    );
};

export default ManageProducts;

export const SubscriptionRequestCancellationModal = ({
    visible,
    onClose,
    onCancelConfirm,
    reason,
    setReason,
    addition,
}: {
    visible: boolean;
    onClose: () => void;
    onCancelConfirm: () => void;
    reason: string;
    setReason: (value: string) => void;
    addition?: string; // "addition" or empty string
}) => {
    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0 0' }}>
                    <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: 20 }} />
                    <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'black' }}>Cancellation Reason</span>
                </div>
            }
            open={visible}
            keyboard
            closable
            onCancel={onClose}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton isPrimary={false} baseColor="#0066F5" key="dont-cancel" onClick={onClose}>
                        Don't cancel
                    </NewStyledButton>
                    <NewStyledButton isPrimary baseColor="#cf1322" key="cancel" onClick={onCancelConfirm}>
                        Cancel
                    </NewStyledButton>
                </div>
            }
            className="bundled-subscription-cancel-modal"
        >
            <div style={{ paddingLeft: '28px' }}>
                <p>
                    All products have been removed from this pending subscription {addition} request. Provide a reason
                    for cancellation.
                </p>
                <p style={{ fontWeight: 'bold', color: 'black' }}>Cancellation reason:</p>
                <Input.TextArea
                    value={reason}
                    className="reason-input"
                    placeholder="Enter the reason here"
                    onChange={(e) => setReason(e.target.value)}
                />
            </div>
        </Modal>
    );
};

export const DataProductRemoveModal = ({
    visible,
    onClose,
    onRemove,
    newRequest,
    productName,
    addition,
}: {
    visible: boolean;
    onClose: () => void;
    onRemove: () => void;
    newRequest: boolean;
    productName?: string;
    addition?: string; // "addition" or empty string
}) => {
    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0 0' }}>
                    <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: 20 }} />
                    <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'black' }}>Removing Product</span>
                </div>
            }
            open={visible}
            keyboard
            closable
            width={600}
            onCancel={onClose}
            footer={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton isPrimary={false} baseColor="#0066F5" key="dont-remove" onClick={onClose}>
                        No, don't remove
                    </NewStyledButton>
                    <NewStyledButton isPrimary baseColor="#0066F5" key="remove" onClick={onRemove}>
                        Yes, remove
                    </NewStyledButton>
                </div>
            }
            className="bundled-subscription-remove-modal"
        >
            <div style={{ paddingLeft: '28px' }}>
                {newRequest ? (
                    <p>
                        Are you sure you want to remove {productName}?
                    </p>
                ) : (
                    <p>
                        Removing this product will also remove the associated approvers from the pending subscription{addition}. Confirm if you'd like to proceed.
                    </p>
                )}
                
            </div>
        </Modal>
    );
};

export const RequestCancellationIntermediateModal = ({
    visible,
    onClose,
    onCancel,
    subscriptionName,
    addition,
}: {
    visible: boolean;
    onClose: () => void;
    onCancel: () => void;
    subscriptionName: string;
    addition?: boolean
}) => {
    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0 0' }}>
                    <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: 20 }} />
                    <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'black' }}>
                        {addition ? 'Addition' : 'Subscription'} Request Cancellation
                    </span>
                </div>
            }
            open={visible}
            keyboard
            closable
            onCancel={onClose}
            footer={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton isPrimary={false} baseColor="#0066F5" key="dont-cancel" onClick={onClose}>
                        Don't cancel
                    </NewStyledButton>
                    <NewStyledButton isPrimary baseColor="#cf1322" key="cancel" onClick={onCancel}>
                        Cancel {addition ? 'Addition' : 'Subscription'}
                    </NewStyledButton>
                </div>
            }
            className="bundled-subscription-remove-modal"
        >
            {addition  ?  (
                <div style={{ paddingLeft: '28px' }}>
                <p>
                    You've chosen to remove all data products from your pending subscription addition. If you proceed, this will cancel your pending subscription addition and it cannot be reinstated. Are you sure you want to cancel your pending {subscriptionName} subscription addition?
                </p>
                <p style={{ marginTop: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: 'black' }}>Note:</span> To avoid cancellation, you can modify the associated data products by first adding new ones and removing those you no longer wish to include in this subscription addition.
                </p>
            </div>
            ) : (
                <div style={{ paddingLeft: '28px' }}>
                <p>
                    You’ve chosen to remove all data products from your pending subscription. If you proceed, this will completely cancel your pending subscription and it cannot be reinstated; a new subscription will be required. Are you sure you want to cancel your pending {subscriptionName} subscription?
                </p>
                <p style={{ marginTop: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: 'black' }}>Note:</span> To avoid a full cancellation, you can modify the associated data products by first adding new ones and removing those you no longer want included in this subscription.
                </p>
            </div>
            )}
        </Modal>
    );
};