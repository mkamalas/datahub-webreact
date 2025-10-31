import { Alert, Modal, Row, Tooltip, message, Spin } from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router';
import styled from 'styled-components';
import { useGetDataProductQuery, useListDataProductDatasetsQuery } from '../../../../graphql/dataproduct.generated';
import { useGetSubscriptionsScrollForDataProductQuery } from '../../../../graphql/getSubscriptionsScrollForDataProduct.generated';
import { DataProduct as DataProductType, DfSubscription, EntityType, FilterOperator, OwnershipType, ProductAccess, ProductStatus } from '../../../../types.generated';
import { UnauthorizedPage } from '../../../authorization/UnauthorizedPage';
import { DataProduct, queryResultToDataProduct } from '../../../dataforge/productRegistration/ProductContext';
import { HandleFailedEntityLoad, getDefinedInstances, getModalFilter, getModalityInstance, getProdModalitiesWithDatasets, platformInstanceEditColumns } from '../../../dataforge/shared';
import { ErrorSection } from '../../../shared/error/ErrorSection';
import { NewStyledButton } from '../../../shared/styleUtils';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import EntityContext from '../../shared/EntityContext';
import { ANTD_GRAY } from '../../shared/constants';
import { EntityTabs } from '../../shared/containers/profile/header/EntityTabs';
import { EntitySidebar } from '../../shared/containers/profile/sidebar/EntitySidebar';
import { SidebarOwnerSection } from '../../shared/containers/profile/sidebar/Ownership/sidebar/SidebarOwnerSection';
import { ProfileSidebarResizer } from '../../shared/containers/profile/sidebar/ProfileSidebarResizer';
import { SidebarTagsSection } from '../../shared/containers/profile/sidebar/SidebarTagsSection';
import { getDataForEntityType, getDataProductPath, useDataProductRoutedTab } from '../../shared/containers/profile/utils';
import DataAssets from '../../shared/tabs/DataProduct/DataAssets/DataAssets';
import { History } from '../../shared/tabs/DataProduct/History/History';
import { Subscriptions } from '../../shared/tabs/DataProduct/Subscriptions/Subscriptions';
import { DocumentationTab } from '../../shared/tabs/Documentation/DocumentationTab';
import { MeshCertScoreTab } from '@app/entity/shared/tabs/MeshCertScore/MeshCertScore';
import { EntitySidebarSection, EntityTab } from '../../shared/types';
import { DataProductHeader } from './DataProductHeader';
import './ProductSummary.less';
import DataProductSidebarDateCreated from './sidebar/DataProductSidebarDateCreated';
import DataProductSidebarStatus from './sidebar/DataProductSidebarStatus';
import DataProductDatasets from './tab/DataProductDatasets';
import SidebarGlossaryNodes from '../../../shared/sidebar/SidebarGlossaryNodes';
import SidebarDomainsSubdomains from '../../shared/containers/profile/sidebar/SidebarDomainsSubdomains';
import DataProfile from '../../shared/tabs/DataProfile/DataProfile';
import { useGetUserCart } from '../../../dataforge/useGetUserCart';
import { StyledTable } from '../../shared/components/styled/StyledTable';
import { DataAccessPoliciesTab, useDatasetDcapDetails } from '../../shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';
import { ExclamationCircleOutlined, ShoppingCartOutlined } from '@ant-design/icons';

const MAX_SIDEBAR_WIDTH = 800;
const MIN_SIDEBAR_WIDTH = 200;

const ContentContainer = styled.div`
    display: flex;
    height: auto;
    min-height: 100%;
    flex: 1;
    min-width: 0;
`;

const HeaderAndTabs = styled.div`
    flex-grow: 1;
    min-width: 640px;
`;

const HeaderAndTabsFlex = styled.div`
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    max-height: 100%;
    overflow: hidden;
    min-height: 0;
    overflow-y: auto;

    &::-webkit-scrollbar {
        height: 12px;
        width: 2px;
        background: #f2f2f2;
    }
    &::-webkit-scrollbar-thumb {
        background: #cccccc;
        -webkit-border-radius: 1ex;
        -webkit-box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.75);
    }
`;
const Sidebar = styled.div<{ $width: number }>`
    max-height: 100%;
    width: 20px;
    overflow: hidden; 
    min-width: ${(props) => props.$width}px;
    padding-left: 20px;
    padding-right: 20px;
    padding-bottom: 20px;
`;

const Header = styled.div`
    border-top: 1px solid ${ANTD_GRAY[4.5]};
    border-bottom: 1px solid ${ANTD_GRAY[4.5]};
    padding: 20px 20px 0 20px;
    flex-shrink: 0;
`;

const TabContent = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: auto;
`;

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DataProductTabType {
    Documentation = 'Documentation',
    MeshCertScore = 'Mesh Certification Score',
    Datasets = 'Datasets',
    DataAssets = 'Data Assets',
    Subscriptions = 'Subscriptions',
    DataProfile = 'Data Profile',
    History = 'History',
    DataAccessPolicies = 'Data Access Policies',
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

export const DataProductSubscribeButton = (props: any): JSX.Element => {
    const {
        dataCartUrn,
        dataCart,
        setTotalResults,
        setDataCart,
        updateDataCart,
    } = useGetUserCart();

    const [modalVisible, setModalVisible] = useState(false);
    const [confirmSubscriptionModalVisible, setConfirmSubscriptionModalVisible] = useState(false);
    const [confirmModal, setconfirmModal] = useState<any>();
    const [modalErrorInfo, setModalErrorInfo] = useState('');
    const [selectedModalityParent, setSelectedModalityParent] = useState<any>(null);
    const [selectedPlatformInstanceRows, setSelectedPlatformInstanceRows] = useState<string[]>([]);
    const [selectedPlatformInstanceRowKeys, setSelectedPlatformInstanceRowKeys] = useState<string[]>([]);
    const me = useGetAuthenticatedUser();
    const history = useHistory();
    const {urn} = props;
    const isBundledSubscriptionEnabled =
    (me && me?.platformPrivileges?.enableBundledSubcription) || false;
    const isCartEnabledForSubscription =
    (me && me?.platformPrivileges?.enableCartForSubscription) || false;
    const useNewCartExperience = isBundledSubscriptionEnabled || isCartEnabledForSubscription;

    const uniqueModalities = getModalityInstance(props.modalities);

    const allModalitiesDisabled = uniqueModalities?.every((uniqueModality) =>
        uniqueModality.options?.every((option) => {
            const parsedValue = JSON.parse(option.value);
            return !parsedValue.isSubscriptionEnabled;
        }),
    );

    const someModalitiesDisabled = uniqueModalities?.some((uniqueModality) =>
        uniqueModality.options?.some((option) => {
            const parsedValue = JSON.parse(option.value);
            return !parsedValue.isSubscriptionEnabled;
        }),
    );

    const ModalHeader = styled.div`
        display: flex;
        align-items: flex-start;
        gap: 16px;
        align-self: stretch;

        .icon {
            font-size: 22px;
            color: #1890ff;
        }

        .modal-title {
            margin-bottom: 0px;
        }
    `;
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
    const handleRequestAccess = (props) => {
        const showModal = (errorMessage) => {
            setModalVisible(true);
            setConfirmSubscriptionModalVisible(false);
            setModalErrorInfo(errorMessage);
        };

        if (!loadingDS && !errorDS && data?.listDataProductDatasets) {
            if (data?.listDataProductDatasets?.total === 0) {
                showModal(
                    'You cannot subscribe to the selected platform instance of this Data Product as it does not have any active datasets. Reach out to the owners of this Data Product for guidance.',
                );
                return;
            }

            if (useNewCartExperience) {
                // when cart is enabled, add the product to cart
                handleCartAction();
            } else {
                // when cart is not enabled, redirect to the data usage rights page
                history.push('/data-forge/dataUsageRights/new/', {
                    dataProduct: {
                        ...dataProduct,
                        urn,
                    },
                    datasets: data?.listDataProductDatasets?.total || 0,
                    platformInstance,
                });
            }
        }
    };

    const hasOwners = dataProduct?.owners ? dataProduct?.owners?.length > 0 : false;

    let tooltipMsg = '';
    if (!hasOwners) {
        tooltipMsg = 'Unable to request subscription. This data product has no owners';
    }

    const onPlatformInstanceSelect = (selectedRows, selectedRowkeys) => {
        setSelectedPlatformInstanceRows(selectedRows);
        setSelectedPlatformInstanceRowKeys(selectedRowkeys);
        if (selectedRows?.length) {
            setSelectedModalityParent(selectedRowkeys[0]?.value);
        }
    };

    const rowSelection = {
        selectedPlatformInstanceRows,
        // Part 1: Single product subscription - radio selection
        // Part 2: Bundle subscription allowing multiple products selection - checkbox
        type: isBundledSubscriptionEnabled ? 'checkbox' : 'radio',
        onChange: onPlatformInstanceSelect,
        getCheckboxProps: (record) => ({
            disabled: !JSON.parse(record?.value)?.isSubscriptionEnabled, // Disable checkbox if subscription is not enabled
        }),
        hideSelectAll: true,
        defaultSelectedRowKeys: selectedPlatformInstanceRows,
    };

    const platformInstanceData = uniqueModalities?.flatMap((uniqueModality: any) =>
        uniqueModality?.options?.map((option: any) => ({
            key: option?.label,
            label: option?.label,
            value: option?.value,
        }))
    );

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
                <StyledTable
                    columns={platformInstanceEditColumns}
                    dataSource={platformInstanceData}
                    showHeader={false}
                    size="large"
                    pagination={{
                        position: ['bottomRight'],
                        size: 'default',
                        showSizeChanger: false,
                        pageSize: 10,
                    }}
                    rowSelection={rowSelection}
                />
            </>
        );
    }
    

    const cartAddText = 'Add to Cart';
    const cartRemoveText = 'Remove from Cart';
    const [cartText , setCartText] = useState<string>('');
    const [isProductInCart, setIsProductInCart] = useState<boolean>(false);

    const handleCartAction = async () => {
        if (isProductInCart) {
            const newCartData = dataCart?.filter((item) => item?.productUrn !== props?.urn);
            updateDataCart('Data Product removed from Cart', newCartData);
            return;
        }
        if (props?.dataProduct?.modalities?.length > 1 && selectedPlatformInstanceRowKeys && selectedPlatformInstanceRowKeys.length === 0) {
            message.error({
                content: 'Please select at least one platform instance to subscribe.',
                duration: 3,
            });
            return;
        }
        const dataProductUniqueId = props?.dataProduct?.uniqueId;
        const selectedPlatformInstances = selectedPlatformInstanceRowKeys?.map((selectedRow) => {
                return {
                    platformUrn: JSON.parse(selectedRow?.value)?.platformUrn,
                    instanceUrn: JSON.parse(selectedRow?.value)?.instanceUrn,
                }
        });

        // filter the product modalities based on the selected platform instances and add them to the product
        // Part 1 - only one platform instance can be selected
        // Part 2 - multiple modalities can be selected
        const prodModalitiesToSubscribe = 
            selectedPlatformInstances && selectedPlatformInstances?.length > 0
                ? props?.dataProduct?.modalities?.filter((modality) => {
                        return selectedPlatformInstances?.some((selectedPlatformInstance) => {
                            return modality?.platform?.urn === selectedPlatformInstance?.platformUrn &&
                                modality?.platformInstance?.urn === selectedPlatformInstance?.instanceUrn;
                        });
                    })
                : props?.dataProduct?.modalities;

        // handle addition/removal of product from cart using the current cart state keeping the data fresh from a user's perspective
        const addedProduct = {
            key: dataProductUniqueId,
            briefDescription: props?.dataProduct?.briefDescription,
            productName: props?.dataProduct?.name,
            productUrn: props?.urn,
            modalities: prodModalitiesToSubscribe || props?.dataProduct?.modalities,
        };
        const newCartData = dataCart ? [...dataCart, addedProduct] : [addedProduct];
        updateDataCart('Data Product added to Cart', newCartData);
        setModalVisible(false);
        setConfirmSubscriptionModalVisible(false);
    };
   
    useEffect(() => {
        localStorage.setItem('cart', JSON.stringify(dataCart));
        const filteredCart = dataCart?.filter((item) => item?.productUrn === props?.urn);
        setCartText(filteredCart?.length === 0 ? cartAddText : cartRemoveText);
        setIsProductInCart(filteredCart?.length === 1);
    }, [dataCart, dataProduct]);

    const handleSubscribeAction = () => {
        const showModal = (errorMessage) => {
            setModalVisible(true);
            setConfirmSubscriptionModalVisible(false);
            setModalErrorInfo(errorMessage);
        };

        if (useNewCartExperience && isProductInCart) {
            // if the product is already in cart, remove it from cart
            handleCartAction();
            return;
        }

        if (allModalitiesDisabled) {
            // Show the error modal if all platform instances are subscription-disabled
            setModalErrorInfo(
                'Subscriptions for the chosen platform instance(s) are not enabled in the Data Catalog. To request access, refer to the data product documentation or contact the data product owners directly.'
            );
            setModalVisible(true);
            return;
        }
        
        // if there are multiple platform instances, show the selection modal
        if (uniqueModalities?.flatMap((uniqueModality) => uniqueModality.options)?.length > 1) {
            confirmSelection(props);
        } else if (useNewCartExperience) {
            // if cart experience is enabled, add the product to cart only when there are active datasets
            if (!loadingDS && !errorDS && data?.listDataProductDatasets) {
                if (data?.listDataProductDatasets?.total === 0) {
                    showModal(
                        'You cannot subscribe to the selected platform instance of this Data Product as it does not have any active datasets. Reach out to the owners of this Data Product for guidance.',
                    );
                    return;
                }
            }
            handleCartAction();
        }
    };

    return (
        <>
            {
                <div style={{ display: 'flex', justifyContent: 'flex-end', height: '0px' }}>
                    <Tooltip title={tooltipMsg}>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            disabled={!hasOwners}
                            hidden={dataProduct?.productStatus !== 'PUBLISHED' || !dataProduct?.latestVersion}
                            type={hasOwners ? 'primary' : 'ghost'}
                            style={{ height: '31px' }}
                            onClick={handleSubscribeAction}
                            id="product-detail-subscribe-initiate"
                        >
                            {useNewCartExperience ? cartText : 'Subscribe'}
                        </NewStyledButton>
                    </Tooltip>
                </div>
            }
            <div>
                {confirmSubscriptionModalVisible && (
                    <PlatformInstanceSelectionModal
                        confirmSubscriptionModalVisible={confirmSubscriptionModalVisible}
                        setConfirmSubscriptionModalVisible={setConfirmSubscriptionModalVisible}
                        handleRequestAccess={handleRequestAccess}
                        selectedModality={props.selectedModality}
                        confirmModal={confirmModal}
                        onCancel={() => setConfirmSubscriptionModalVisible(false)}
                        showAlert={someModalitiesDisabled}
                    />
                )}
                <Modal
                    visible={modalVisible}
                    keyboard
                    closable
                    onCancel={() => setModalVisible(false)}
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    footer={null}
                >
                    <ModalHeader>
                        <div className="icon">
                            <ExclamationCircleOutlined />
                        </div>
                        <div>
                            <h1 className="modal-title">Subscription not supported</h1>
                            <p className="modal-content">{modalErrorInfo}</p>
                        </div>
                    </ModalHeader>
                    <div className="button-class">
                        <NewStyledButton isPrimary baseColor="#0066F5" onClick={() => setModalVisible(false)}>
                            OK
                        </NewStyledButton>
                    </div>
                </Modal>
            </div>
        </>
    );
};

export const StyledInstanceSelectionHeader = styled.div`
        color: var(--character-title-85, rgba(0, 0, 0, 0.85));

        /* Body/bold */
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 700;
        line-height: 22px; /* 157.143% */
        margin-top: 16px;
    `;

const StyledAsterisk = styled.span`
    color: var(--Dust-Red-5, #ff4d4f);
    text-align: right;
    font-family: SimSong;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22.001px; /* 157.15% */
`;

export const PlatformInstanceSelectionModal = (props: any): JSX.Element => {
    const { handleRequestAccess, selectedModality } = props;
    return (
        <Modal
            open={props.confirmSubscriptionModalVisible}
            keyboard
            closable
            onCancel={props.onCancel}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={null}
            width={700}
            destroyOnClose
        >
            <h1 className="modal-title">Platform Instance Selection</h1>
            {props.showAlert && (
                <Alert
                    type="warning"
                    message="Subscriptions for one or more of the available platform instances are currently not enabled in the Data Catalog and cannot be selected. To request access to these, please refer to the data product documentation or contact the owners directly."
                    showIcon
                />
            )}
            {props.showActiveAlert && (
                <Alert
                    style={{ marginTop: '10px' }}
                    type="warning"
                    message="The platform instance(s) pre-selected are already included in your current subscription and will not be added again."
                    showIcon
                />
            )}
            <StyledInstanceSelectionHeader>
                <StyledAsterisk>*</StyledAsterisk> Select the platform instances you want to subscribe to
            </StyledInstanceSelectionHeader>
            <p className="modal-content" style={{ marginBottom: '0px' }}>
                {props.confirmModal}
            </p>
            <Row style={{ justifyContent: 'flex-end' }}>
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066F5"
                    onClick={props.onCancel}
                    id="product-detail-subscribe-modal-close"
                    style={{ marginRight: '10px' }}
                >
                    Cancel
                </NewStyledButton>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    onClick={() => handleRequestAccess({ selectedModality })}
                    id="product-detail-subscribe-modal-confirm"
                    style={{ width: '81px' }}
                >
                    Submit
                </NewStyledButton>
            </Row>
        </Modal>
    );
};

const DataProductDatasetsTab = (props: any): JSX.Element => {
    return (
        <>
            <DataProductDatasets props={props?.properties} />
        </>
    );
};

const MeshCertScore = (props: any): JSX.Element => {
    return (
        <>
            <MeshCertScoreTab props={props?.properties} />
        </>
    );
};

const DataProductHistoryTab = (props: any): JSX.Element => {
    return (
        <>
            <History productData={props?.properties} />
        </>
    );
};


export default function DataProductProfile({ urn }: { urn: string }) {
    const { loading, error, data, refetch: productRefetch } = useGetDataProductQuery({
        variables: { urn },
    });

    const [isProductOwner, setIsProductOwner] = useState(false);
    const location = useLocation();
    const me = useGetAuthenticatedUser();
    const enableDataProfile = me?.platformPrivileges?.enableDataProfile || false;
    const history = useHistory();
    const entityRegistry = useEntityRegistry();
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);
    const [selectedModality, setSelectedModality] = useState<any>(null);

    const dataProduct = useMemo<DataProduct | undefined>(() => {
        if (loading || !data?.dataProduct) {
            return undefined;
        }

        return queryResultToDataProduct(data.dataProduct, entityRegistry);
    }, [loading, data]);

    useEffect(() => {
        if (data !== undefined) {
            data.dataProduct?.ownership?.owners?.forEach((owner) => {
                if (owner?.owner?.urn === me?.corpUser.urn) {
                    setIsProductOwner(true);
                }
            });
        }
    }, [data, data?.dataProduct]);


    const prodModalitiesWithDatasets = getProdModalitiesWithDatasets(data?.dataProduct);
    let modalityFilterFinal = {} as any;
    let modalitiesFinal;
    if (prodModalitiesWithDatasets) {
        const {modalities, modalityFilter} = getModalFilter(prodModalitiesWithDatasets);
        modalityFilterFinal = modalityFilter;
        modalitiesFinal = modalities;
    };
    useEffect(() => {
            setSelectedModality(JSON.stringify(modalityFilterFinal));
        }
    ,[data]);

    // Dataset Urns Array
    const allDatasets: string[] = [];
        dataProduct?.datasets?.forEach((dataset) => {
        allDatasets.push(JSON.parse(dataset).urn)
    });

    const { loading: datasetLoading, error: datasetError, datasetDcapDetails } = useDatasetDcapDetails(allDatasets);

    const [subscriptions, setSubscriptions] = useState<any[]>([]);
    const [scrollId, setScrollId] = useState<string | null>(null);
    const [hasMoreSubscriptions, setHasMoreSubscriptions] = useState(true);

    const { data: subscriptionsForDataProduct, loading: subscriptionsLoading } = useGetSubscriptionsScrollForDataProductQuery({
        variables: {
            uniqueId: dataProduct?.uniqueId || '',
            input: {
                types: [EntityType.DfSubscription],
                query: '',
                count: 50,
                scrollId: scrollId || undefined,
                orFilters: [{
                    and: [{
                        field: 'subscriptionStatus',
                        values: ["EDITING"],
                        condition: FilterOperator.Equal,
                        negated: true
                    }],
                }],
            },
        },
        skip: !dataProduct?.uniqueId || !hasMoreSubscriptions,
    });

    useEffect(() => {
        if (subscriptionsForDataProduct?.getSubscriptionsScrollForDataProduct) {
            const results = subscriptionsForDataProduct.getSubscriptionsScrollForDataProduct.searchResults || [];
            setSubscriptions((prev) => [...prev, ...results]);
            const nextScrollId = subscriptionsForDataProduct.getSubscriptionsScrollForDataProduct.nextScrollId;
            if (nextScrollId) {
                setScrollId(nextScrollId);
            } else {
                setHasMoreSubscriptions(false);
            }
        }
    }, [subscriptionsForDataProduct]);

    const prodSubscriptions = subscriptions
        ?.map((sub) => sub.entity as DfSubscription)
        ?.filter((sub) => {
            if (!isProductOwner) {
                if (sub?.dfSubscriptionMVP?.status !== undefined) {
                    return (
                        sub?.dfSubscriptionMVP?.status === 'ACTIVE' &&
                        sub?.dfSubscriptionProvisioningStatus?.status === 'SUCCESS'
                    );
                }
            }
            return sub;
        });

    const DataProductSubscriptionsTab = (props: any): JSX.Element => {
        return (
            <>
            {hasMoreSubscriptions ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
                    <Spin size="default" />
                </div>
            ) : (
                <Subscriptions dataProduct={props?.properties?.dataProduct} data={props?.properties} subscriptions={prodSubscriptions}/>
            )}
            </>
        );
    };

    const [activeTabKey, setActiveTabKey] = useState<string>('documentation');

    const tabs: EntityTab[] = [
        {
            name: DataProductTabType.Documentation,
            tabRoute: "documentation",
            component: DocumentationTab,
            properties: {hideLinksButton: true},
        },
        {
            name: DataProductTabType.MeshCertScore,
            tabRoute: "meshCertScore",
            component: MeshCertScore,
            properties: {data, isProductOwner, productRefetch},
        },
        {
            name: DataProductTabType.Datasets,
            tabRoute: "datasets",
            component: DataProductDatasetsTab,
            properties: {data, modalities: modalitiesFinal, selectedModality, urn, allDatasets}
        },
        {
            name: DataProductTabType.DataAssets,
            tabRoute: "dataAssets",
            component: DataAssets,
            properties: {urn}
        },
        {
            name: DataProductTabType.Subscriptions,
            tabRoute: "subscriptions",
            component: DataProductSubscriptionsTab,
            properties: data,
        },
        enableDataProfile && {
            name: DataProductTabType.DataProfile,
            tabRoute: "dataProfile",
            component: DataProfile,
        },
        {
            name: DataProductTabType.History,
            tabRoute: "history",
            component: DataProductHistoryTab,
            properties: data,
        },
        {
            name: DataProductTabType.DataAccessPolicies,
            tabRoute: "dataAccessPolicies",
            component: () => (
                <DataAccessPoliciesTab datasetObjects={datasetDcapDetails} />
            ),
        },
    ].filter(Boolean) as EntityTab[];
    const tabsWithDefaults = tabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));
    const routedTab = useDataProductRoutedTab(tabsWithDefaults);

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DataProductSidebarStatus,
        },
        {
            component: DataProductSidebarDateCreated,
        },
        {
            component: SidebarDomainsSubdomains,
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:Package',
                glossaryNodeName: 'Package & SubPackage',
            },
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:Population',
                glossaryNodeName: 'Population',
            },
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:Classifications',
                glossaryNodeName: 'Data Classifications & Restrictions',
                hideTerms: ['urn:li:glossaryTerm:Classifications.Licensed'],
            },
        },
        {
            component: SidebarOwnerSection,
            properties: {
                defaultOwnerType: OwnershipType.TechnicalOwner,
            },
            readOnly: true,
        },
        {
            component: SidebarTagsSection,
            properties: {
                hasTags: true,
                hasTerms: true,
            },
            readOnly: false,
        },
    ];

    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    const productEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataProduct,
                getOverrideProperties: () => ({}),
            })) ||
        null;


    const routeToTab = useCallback(
        ({
            tabName,
            tabParams,
            method = 'replace',
        }: {
            tabName: string;
            tabParams?: Record<string, any>;
            method?: 'push' | 'replace';
        }) => {
            history[method](getDataProductPath(urn, entityRegistry, tabName, tabParams));
        },
        [history, EntityType.DataProduct, urn, entityRegistry],
    );

    let isProfilePage = false;
    function isProductPublished (data: any) : boolean {
        if(data?.dataProduct?.properties?.productStatus === ProductStatus.Published){
            isProfilePage = true;
        }
        return isProfilePage;
    }

    const isPrivateProduct = data?.dataProduct?.properties?.productAccess === ProductAccess.Private;
    const isAdmin = me?.platformPrivileges?.manageIngestion;
    if (isPrivateProduct && !(isProductOwner || isAdmin)) {
        return <UnauthorizedPage />;
    }

    return (
        <>
          {!loading && (error || data?.dataProduct?.exists === false) && (
            <HandleFailedEntityLoad error={error} exists={false} entityType="Data Product" />
          )}
          {!loading && !error && data?.dataProduct?.exists === true && (
            <EntityContext.Provider
              value={{
                urn,
                entityType: EntityType.DataProduct,
                entityData: productEntityData,
                baseEntity: data,
                loading,
                dataNotCombinedWithSiblings: data,
                updateEntity: () => Promise.resolve({}),
                routeToTab,
                refetch: productRefetch,
                lineage: undefined,
              }}
            >
              <>
                {(error && <ErrorSection />) || (
                  !error && !loading && (
                    <ContentContainer>
                      <HeaderAndTabs>
                        <HeaderAndTabsFlex>
                            <Header>
                                <DataProductSubscribeButton
                                    dataProduct={dataProduct}
                                    data={data}
                                    urn={urn}
                                    selectedModality={selectedModality}
                                    setSelectedModality={setSelectedModality}
                                    modalities={modalitiesFinal}
                                />
                                <DataProductHeader dataProduct={data?.dataProduct as DataProductType} isProfilePage={isProductPublished(data)} />
                                <EntityTabs tabs={tabsWithDefaults} selectedTab={routedTab} />
                            </Header>
                          <TabContent>
                            {routedTab && <routedTab.component properties={routedTab.properties} />}
                          </TabContent>
                        </HeaderAndTabsFlex>
                      </HeaderAndTabs>
                      <ProfileSidebarResizer
                        setSidePanelWidth={(width) =>
                          setSidebarWidth(Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), MAX_SIDEBAR_WIDTH))
                        }
                        initialSize={sidebarWidth}
                      />
                      <Sidebar $width={sidebarWidth}>
                        <EntitySidebar sidebarSections={sideBarSectionsWithDefaults} />
                      </Sidebar>
                    </ContentContainer>
                  )
                )}
              </>
            </EntityContext.Provider>
          )}
        </>
      );
}
