import React, { useEffect, useState } from 'react';
import { message, Modal, Tooltip } from 'antd';
import { EditOutlined, ExclamationCircleOutlined, SearchOutlined } from '@ant-design/icons';
// TODO 0.8.40
// CascaderOptionType is not available at the last versions of antd module (we currently use 4.16.13)
import { DataProductModality, EntityType } from '../../../types.generated';
import { DatasetBrowsePath } from './DatasetBrowsePath';
import '../productRegistration/ProductRegistrationPage.less';
import { SearchSelectModal } from './SearchSelectModal';
import { DatasetRec } from '../shared';
import { NewStyledButton } from '../../shared/styleUtils';
import {
    PlatformInstanceSelectionModal,
    StyledInstanceSelectionHeader,
} from '@src/app/entity/dfDataProduct/profile/DataProductProfile';
import { StyledTable } from '@src/app/entity/shared/components/styled/StyledTable';

interface DatasetSelectModalProps {
    disabled?: boolean;
    value?: string;
    selectedDataSets?: string[];
    selectedDataAssets?: string[];
    onSelectionUpdate?: (newDataset: string[]) => void;
    searchPrefix?: string[];
    modalVisible?: boolean;
    setModalVisible?: any;
    isRoleType?: boolean;
    extraCustomFilters?: any[];
    isPublished: boolean;
    isProductVersionEnabled: boolean;
    singleSelect?: boolean;
    isAssetType?: boolean;
    isProductType?: boolean;
    isMLEnrichmentsFlow?: boolean;
    customModalTitle?: string;
    briefDescriptions?: string[];
    isSubscriptionType?: boolean;
    onInstanceSubmit?: (newModalities: any[]) => void;
    existingSubscriptionProducts?: any;
}

export const DatasetSelectModal = ({
    disabled,
    value,
    isPublished,
    isProductVersionEnabled,
    selectedDataSets: preSelectedDataSet,
    onSelectionUpdate,
    searchPrefix = [],
    modalVisible,
    isRoleType,
    extraCustomFilters,
    customModalTitle,
    setModalVisible,
    singleSelect,
    isAssetType,
    isProductType,
    isMLEnrichmentsFlow,
    isSubscriptionType,
    onInstanceSubmit,
    existingSubscriptionProducts,
}: DatasetSelectModalProps) => {
    //if subscriptionType is true, then we set isAssetType to true. This is because the product browser is similar in both types and most of the logic is the same.
    isSubscriptionType && (isAssetType = true);
    const [instancesSelectionModal, setInstancesSelectionModal] = useState(false);
    const [confirmModal, setConfirmModal] = useState<any>();
    const [selectedRowKeysMap, setSelectedRowKeysMap] = useState<{ [urn: string]: React.Key[] }>({});
    const [selectedRowsMap, setSelectedRowsMap] = useState<{ [urn: string]: any[] }>({});
    const [dataForInstanceSelection, setDataForInstanceSelection] = useState<DatasetRec[]>([]);
    const [showAlertForDisabledInstances, setShowAlertForDisabledInstances] = useState(false);
    const [showAlertForActiveInstances, setShowAlertForActiveInstances] = useState(false);
    const [disabledInstanceList, setDisabledInstanceList] = useState<any[]>([]);
    const [alreadyExistInTableList, setAlreadyExistInTableList] = useState<any[]>([]);
    const [activeInstancesList, setActiveInstancesList] = useState<any[]>([]);
    const { title, searchSelectModalTitle, continueText } = getLabelEntity(
        isMLEnrichmentsFlow || false,
        isRoleType || false,
        isAssetType || false,
        isProductType || false,
        customModalTitle,
    );
    const getFixedEntityTypes = (isAssetType: boolean, isRoleType: boolean, isProductType: boolean) => {
        if (isAssetType) {
            return [EntityType.DataProduct];
        } else if (isRoleType) {
            return [EntityType.Role];
        } else if (isProductType) {
            return [EntityType.DataAsset];
        } else {
            return [EntityType.Dataset];
        }
    };

    function cleanUpInstanceModal(onCancel: boolean = false) {
        setInstancesSelectionModal(false);
        setSelectedRowKeysMap({});
        setSelectedRowsMap({});
        setDataForInstanceSelection([]);
        setShowAlertForDisabledInstances(false);
        setShowAlertForActiveInstances(false);
        setDisabledInstanceList([]);
        setAlreadyExistInTableList([]);
        setActiveInstancesList([]);
        onCancel && setModalVisible?.(true);
    }

    const handlePlatformInstanceSubmit = () => {
        const allSelectedRow = Object.values(selectedRowsMap)
            .flat()
            ?.filter((row) => !row.isActiveInstance);
        if (allSelectedRow.length === 0) {
            message.error({
                content: 'Please select at least one platform instance to subscribe',
                duration: 3,
            });
            return;
        }
        if (alreadyExistInTableList.length > 0 || showAlertForDisabledInstances || showAlertForActiveInstances) {
            showInstanceErrorModal({
                alreadyExistInTable: alreadyExistInTableList,
                activeInstances: activeInstancesList,
                disabledInstances: disabledInstanceList,
            });
        }
        onInstanceSubmit?.(allSelectedRow);
        cleanUpInstanceModal();
    };

    const handleSelectionChange = (urn: string, selectedRowKeys: React.Key[], selectedRows: any[]) => {
        setSelectedRowKeysMap((prev) => ({
            ...prev,
            [urn]: selectedRowKeys,
        }));
        setSelectedRowsMap((prev) => ({
            ...prev,
            [urn]: selectedRows,
        }));
    };

    function prepareDataForEdit(selectedDataSet: DatasetRec) {
        const modalities =
            selectedDataSet?.modalities?.map((modality: DataProductModality) => {
                const platform = modality?.platform.properties?.displayName || modality?.platform?.name || '';
                const instance =
                    modality?.platformInstance?.instanceId ||
                    modality?.platform.properties?.displayName ||
                    modality?.platform?.name ||
                    '';

                const isActiveInstance = existingSubscriptionProducts?.some(
                    (prod) =>
                        prod?.isActiveInstance &&
                        prod?.uniqueProductPlatformInstance ==
                            `${selectedDataSet?.displayName}-${platform}-${instance}`,
                );

                return {
                    key: selectedDataSet?.urn + '-' + platform + '-' + instance,
                    productUrn: selectedDataSet?.urn,
                    label: platform + ' - ' + instance,
                    platformUrn: modality?.platform.urn,
                    instanceUrn: modality?.platformInstance?.urn,
                    isSubscriptionEnabled: modality?.platformInstance?.properties?.enableSubscription || false,
                    value: selectedDataSet,
                    isActiveInstance: isActiveInstance,
                };
            }) || [];
        return modalities;
    }

    function platformInstanceSelection(selectedDataSet: string[]) {
        const newDataSet = selectedDataSet.filter((ds) => {
            const parsedDs = JSON.parse(ds) as DatasetRec;
            return !existingSubscriptionProducts?.some((selected) => {
                return parsedDs.urn === selected.urn && !selected.isActiveInstance;
            });
        });

        const intersectionProducts = existingSubscriptionProducts?.filter((selected) => {
            return (
                !selected?.isActiveInstance &&
                selectedDataSet.some((ds) => {
                    const parsedDs = JSON.parse(ds) as DatasetRec;
                    return parsedDs.urn === selected.urn;
                })
            );
        });

        // preSelection of active instances
        selectedDataSet
            .filter((ds) => {
                const parsedDs = JSON.parse(ds) as DatasetRec;
                return existingSubscriptionProducts?.some((selected) => {
                    return selected.isActiveInstance;
                });
            })
            ?.forEach((ds) => {
                const parsedDs = JSON.parse(ds) as DatasetRec;
                const rows = prepareDataForEdit(parsedDs)?.filter((data) => data?.isActiveInstance);
                setSelectedRowKeysMap((prev) => ({
                    ...prev,
                    [parsedDs.urn]: rows?.map((row) => row.key) || [],
                }));
                setSelectedRowsMap((prev) => ({
                    ...prev,
                    [parsedDs.urn]: rows || [],
                }));
            });

        if (newDataSet.length === 0) {
            showInstanceErrorModal({
                alreadyExistInTable: intersectionProducts,
            });
            onInstanceSubmit?.([]);
            return;
        }
        setAlreadyExistInTableList((prev) => [...prev, ...(intersectionProducts || [])]);
        setDataForInstanceSelection(
            newDataSet.map((item) => {
                const parsedItem = JSON.parse(item) as DatasetRec;
                parsedItem?.modalities?.forEach((modality: DataProductModality) => {
                    const platform = modality?.platform.properties?.displayName || modality?.platform?.name || '';
                    const instance =
                        modality?.platformInstance?.instanceId ||
                        modality?.platform.properties?.displayName ||
                        modality?.platform?.name ||
                        '';
                    const isSubscriptionEnabled = modality?.platformInstance?.properties?.enableSubscription || false;
                    
                    !isSubscriptionEnabled && !showAlertForDisabledInstances && setShowAlertForDisabledInstances(true);

                    !isSubscriptionEnabled &&
                        setDisabledInstanceList((prev) => [
                            ...prev,
                            {
                                urn: parsedItem?.urn,
                                productName: parsedItem?.displayName,
                                modalityDisplayName: platform + ' - ' + instance,
                            },
                        ]);

                    const isActiveInstance = existingSubscriptionProducts?.some(
                        (prod) =>
                            prod?.isActiveInstance &&
                            prod?.uniqueProductPlatformInstance == `${parsedItem?.displayName}-${platform}-${instance}`,
                    );

                    !showAlertForActiveInstances && isActiveInstance && setShowAlertForActiveInstances(true);

                    isActiveInstance &&
                        setActiveInstancesList((prev) => [
                            ...prev,
                            {
                                urn: parsedItem?.urn,
                                productName: parsedItem?.displayName,
                                modalityDisplayName: platform + ' - ' + instance,
                            },
                        ]);
                });
                return parsedItem;
            }),
        );
    }

    function confirmSelection() {
        setConfirmModal(
            <>
                <div
                    style={{
                        maxHeight: '450px',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                    }}
                >
                    {dataForInstanceSelection.map((ds) => {
                        const rowSelection = {
                            selectedRowKeys: selectedRowKeysMap[ds.urn] || [],
                            onChange: (selectedRowKeys: React.Key[], selectedRows: any[]) => {
                                handleSelectionChange(ds?.urn, selectedRowKeys, selectedRows);
                            },
                            getCheckboxProps: (record) => ({
                                disabled: !record?.isSubscriptionEnabled,
                            }),
                        };
                        return (
                            <div key={ds.urn}>
                                <StyledInstanceSelectionHeader>{ds.displayName}</StyledInstanceSelectionHeader>
                                <StyledTable
                                    columns={[
                                        {
                                            dataIndex: 'label',
                                            key: 'key',
                                            render: (text, record) => (
                                                <span
                                                    style={{
                                                        color:
                                                            !record?.isSubscriptionEnabled || record?.isActiveInstance
                                                                ? 'var(--character-secondary-45, rgba(0, 0, 0, 0.45))'
                                                                : 'inherit',
                                                        pointerEvents:
                                                            !record?.isSubscriptionEnabled || record?.isActiveInstance
                                                                ? 'none'
                                                                : 'auto',
                                                        cursor:
                                                            !record?.isSubscriptionEnabled || record?.isActiveInstance
                                                                ? 'not-allowed'
                                                                : 'pointer',
                                                    }}
                                                >
                                                    {text}
                                                </span>
                                            ),
                                        },
                                    ]}
                                    dataSource={prepareDataForEdit(ds)}
                                    pagination={false}
                                    showHeader={false}
                                    rowKey="key"
                                    size="large"
                                    rowSelection={rowSelection}
                                    style={{
                                        marginBottom: '20px',
                                    }}
                                    rowClassName={(record) => (record?.isActiveInstance ? 'active-instance' : '')}
                                />
                            </div>
                        );
                    })}
                </div>
            </>,
        );
        setInstancesSelectionModal(true);
    }
    useEffect(() => {
        if (dataForInstanceSelection.length > 0 && !modalVisible) {
            confirmSelection();
        }
    }, [dataForInstanceSelection, selectedRowKeysMap]);

    const buttonId = isAssetType
        ? 'dataset-select-modal-add-products'
        : isProductType
        ? 'dataset-select-modal-add-data-assets'
        : 'dataset-select-modal-add-dataset';
    return (
        <>
            {!value && (
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066F5"
                    type="default"
                    onClick={() => setModalVisible(true)}
                    size="large"
                    className={isMLEnrichmentsFlow ? 'ml-datasets-button' : 'datasets-button'}
                    style={
                        !isMLEnrichmentsFlow
                            ? {
                                  width: '145px',
                                  height: '32px',
                                  padding: '4px 15px',
                                  gap: '8px',
                                  borderRadius: '360px',
                                  background: '#FFFFFF',
                                  border: '1px solid #0066F5',
                                  boxShadow: '0px 2px 0px 0px #00000005',
                                  marginTop: '5px',
                                  zIndex: 1,
                              }
                            : {}
                    }
                    disabled={(isPublished && !isProductVersionEnabled) || disabled}
                    id={buttonId}
                >
                    {isAssetType ? (
                        <>
                            <SearchOutlined />
                            <span> Add Products </span>
                        </>
                    ) : isProductType ? (
                        <>
                            <SearchOutlined />
                            <span> Add Assets </span>
                        </>
                    ) : (
                        <>
                            <span>{title}</span>
                        </>
                    )}
                </NewStyledButton>
            )}
            {value && (
                <>
                    <DatasetBrowsePath
                        urn={value}
                        prefix={searchPrefix}
                        addonAfter={
                            disabled ? (
                                <></>
                            ) : (
                                <span>
                                    <Tooltip title="Edit">
                                        <EditOutlined onClick={() => setModalVisible(true)} />
                                    </Tooltip>
                                </span>
                            )
                        }
                    />
                </>
            )}
            {modalVisible && (
                <SearchSelectModal
                    titleText={searchSelectModalTitle}
                    continueText={continueText}
                    onContinue={(selectedDataSet) => {
                        onSelectionUpdate?.(selectedDataSet);
                        setModalVisible(false);
                        isSubscriptionType && platformInstanceSelection(selectedDataSet);
                    }}
                    onCancel={() => setModalVisible(false)}
                    //fixedEntityTypes={[entityType]}
                    fixedEntityTypes={getFixedEntityTypes(!!isAssetType, !!isRoleType, !!isProductType)}
                    initialSelected={preSelectedDataSet?.map((ds) => JSON.parse(ds) as DatasetRec) || []}
                    singleSelect={singleSelect}
                    isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                    hideType
                    isAssetType={isAssetType}
                    isProductType={isProductType}
                    isRoleType={isRoleType}
                    extraCustomFilters={extraCustomFilters}
                />
            )}
            {instancesSelectionModal && (
                <PlatformInstanceSelectionModal
                    confirmSubscriptionModalVisible={instancesSelectionModal}
                    setConfirmSubscriptionModalVisible={setInstancesSelectionModal}
                    onCancel={() => {
                        cleanUpInstanceModal(true);
                    }}
                    handleRequestAccess={handlePlatformInstanceSubmit}
                    confirmModal={confirmModal}
                    showAlert={showAlertForDisabledInstances}
                    showActiveAlert={showAlertForActiveInstances}
                />
            )}
        </>
    );
};

DatasetSelectModal.defaultProps = { disabled: false };

const getSearchSelectModalTitle = (isAssetType: boolean, isProductType: boolean) => {
    if (isAssetType) {
        return 'Data Product Browser';
    } else if (isProductType) {
        return 'Data Assets Browser';
    } else {
        return 'Datasets Browser';
    }
};

const getContinueText = (isAssetType: boolean, isProductType: boolean) => {
    if (isAssetType) {
        return 'Add Products';
    } else if (isProductType) {
        return 'Add Assets';
    } else {
        return 'Add Selected Datasets';
    }
};

function getLabelEntity(
    isMLEnrichmentsFlow: boolean | undefined,
    isRoleType: boolean | undefined,
    isAssetType: boolean,
    isProductType: boolean,
    customModalTitle: string | undefined,
) {
    let title = '';
    let searchSelectModalTitle = '';
    let continueText = '';

    if (isMLEnrichmentsFlow) {
        title = 'Open Dataset Browser';
        searchSelectModalTitle = 'Select datasets for prediction';
        continueText = 'Add to Prediction';
    } else if (isRoleType) {
        title = 'Browse Roles';
        searchSelectModalTitle = customModalTitle || '';
        continueText = 'Add Selected Roles';
    } else {
        title = 'Select Datasets';
        searchSelectModalTitle = getSearchSelectModalTitle(isAssetType, isProductType);
        continueText = getContinueText(isAssetType, isProductType);
    }
    return { title, searchSelectModalTitle, continueText };
}

const showInstanceErrorModal = ({
    alreadyExistInTable,
    activeInstances,
    disabledInstances,
}: {
    alreadyExistInTable?: any[];
    activeInstances?: any[];
    disabledInstances?: any[];
}) => {
    Modal.error({
        title: 'Data Products can not be added',
        content: (
            <div>
                {alreadyExistInTable && alreadyExistInTable?.length > 0 && (
                    <>
                        <p>The following Data Product(s) have already been added to this request:</p>
                        <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }}>
                            {alreadyExistInTable.map((item) => (
                                <li
                                    key={`${item?.key}-${item?.modalitiesDisplayName}`}
                                >{`${item?.productName} - ${item?.modalitiesDisplayName}`}</li>
                            ))}
                        </ul>
                    </>
                )}
                {activeInstances && activeInstances.length > 0 && (
                    <>
                        <p>The following Data Product(s) are already included in this subscription:</p>
                        <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }}>
                            {activeInstances.map((item) => (
                                <li
                                    key={`${item?.productName}-${item?.modalityDisplayName}`}
                                >{`${item?.productName} - ${item?.modalityDisplayName}`}</li>
                            ))}
                        </ul>
                    </>
                )}
                {disabledInstances && disabledInstances.length > 0 && (
                    <>
                        <p>
                            The following Data Products do not have subscriptions enabled in the Data Catalog. Refer to
                            the documentation within each product for access instructions:
                        </p>
                        <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }}>
                            {disabledInstances.map((item) => (
                                <li
                                    key={`${item?.productName}-${item?.modalityDisplayName}`}
                                >{`${item?.productName} - ${item?.modalityDisplayName}`}</li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        ),
        okText: 'OK',
        icon: <ExclamationCircleOutlined />,
        style: { minWidth: '600px' },
    });
};
