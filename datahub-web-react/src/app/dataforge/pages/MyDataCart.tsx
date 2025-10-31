import { EditOutlined, ExclamationCircleOutlined, SearchOutlined } from '@ant-design/icons';
import {
    Alert,
    Button,
    Divider,
    Empty,
    Input,
    InputRef,
    List,
    Modal,
    Result,
    Space,
    Tooltip,
    Typography,
    message,
} from 'antd';
import { ColumnType } from 'antd/es/table';
import { ColumnFilterItem, FilterConfirmProps } from 'antd/lib/table/interface';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useHistory, useParams } from 'react-router';
import styled from 'styled-components/macro';
import { useGetSearchResultsForMultipleQuery } from '../../../graphql/search.generated';
import AlertBlueIcon from '../../../images/AlertBlueIcon.svg';
import ShoppingCart from '../../../images/ShoppingCart.svg';
import Subscribe from '../../../images/Subscribe.svg';
import EditIcon from '../../../images/Edit-icon-blue.svg';
import DeleteCartItem from '../../../images/delete-cart-item.svg';
import EmptyCart from '../../../images/empty-cart.svg';
import { CartData } from '../../../providers/MyCartContext';
import {
    AndFilterInput,
    DataProductModality,
    DfSubscriptionBundle,
    EntityType,
    SearchSortInput,
    SortOrder,
    DataProductModalities,
    DfSubscriptionUpdateInput,
    SubscriptionStatus,
    FilterOperator,
    FacetFilterInput
} from '../../../types.generated';
import { useUserContext } from '../../context/useUserContext';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { NewStyledButton, StyledLink, StyledSearchBar } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { DatasetSelectModal } from '../components/DatasetSelectModal';
import { useGetUserCart } from '../useGetUserCart';
import { PlatformInstanceSelectionModal } from '../../entity/dfDataProduct/profile/DataProductProfile';
import { DatasetRec, getPlatformInstanceFilters, platformInstanceEditColumns, prepareDataForPlatformInstanceEdit, prepareProductsResultForCartData } from '../shared';
import { useGetIdentityUrns } from '../useGetUserIdentity';
import './DatasetsPage.less';
import { useFieldEditor, useOriginalDataUsageRights } from '../dataUsageRights/DataUsageRightsContext';
import { useUpdateDfSubscriptionBundleMutation } from '@src/graphql/dfSubscription.generated';
import { DataProductRemoveModal, RequestCancellationIntermediateModal, SubscriptionRequestCancellationModal } from '../dataUsageRights/ManagingProducts';

type MyDataCartProps = {
    cartContainerClassName?: string;
    showCartTitle?: boolean;
    showSelection?: boolean;
    showAddItemsToCart?: boolean;
    showCheckout?: boolean;
    showSearch?: boolean;
    showEditTable?: boolean;
    showEmptyCart?: boolean;
    showDeleteCartItem?: boolean;
    showEditCart?: boolean;
    cartItems?: CartData[];
    disableAction?: boolean;
    emptyCartText?: string;
    checkoutText?: string;
    searchPlaceholderText?: string;
    allowFilters?: boolean;
    isSubscriptionForm?: boolean;
    onReviewPageEdit?: () => void;
    summaryChanges?: boolean;
};

const DEFAULT_PAGE_SIZE = 10;

export const MyDataCart = ({
    cartContainerClassName,
    showCartTitle,
    showSelection,
    showAddItemsToCart,
    showCheckout,
    showSearch,
    showEmptyCart,
    showEditTable = false,
    showDeleteCartItem,
    showEditCart,
    cartItems,
    disableAction,
    emptyCartText,
    checkoutText,
    searchPlaceholderText,
    allowFilters = true,
    isSubscriptionForm = false,
    onReviewPageEdit,
    summaryChanges = false,
}: MyDataCartProps) => {
    const entityRegistry = useEntityRegistry();
    const userContext = useUserContext();
    const { urn } = useParams<{ urn: string }>();
    const isBundledSubscriptionEnabled = userContext?.platformPrivileges?.enableBundledSubcription || false;
    const isCartEnabled = userContext?.platformPrivileges?.enableCartForSubscription || false;

    const { dataCart, emptyDataCart, updateDataCart, loading: cartLoading } = useGetUserCart();
    const [selectedCartItems, setSelectedCartItems] = useState<any[]>([]);

    const [tableCartData, setTableCartData] = useState<CartData[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [productSelectionModal, setProductSelectionModal] = useState(false);
    const [searchTableValue, setSearchTableValue] = useState<string>('');
    const [columnFilters, setColumnFilters] = useState<{[key: string]: string[]}>({});
    const [searchLoading, setSearchLoading] = useState(false);
    const history = useHistory();

    useEffect(() => {
        if (isSubscriptionForm && cartItems) {
            setTableCartData(cartItems);
        } else if (!isSubscriptionForm && dataCart) {
            setTableCartData(dataCart);
        }
        searchTableValue && filterCartItems(searchTableValue);
    }, [dataCart, cartItems]);

    const CartHeader = styled(Typography)`
        color: #000;
        font-family: 'Enterprise Sans VF';
        font-size: 20px;
        font-style: normal;
        font-weight: 500;
        line-height: 28px;
        text-align: left;
    `;

    type ActionButtonsProps = {
        emptyCartButtonText?: string;
        checkoutButtonText?: string;
        showCheckoutButton?: boolean;
        showEmptyCartButton?: boolean;
        disableButtons?: boolean;
    };

    const [cancelSubsModalVisible, setCancelSubsModalVisible] = useState<boolean>(false);
    const [cancelationReason, setCancelationReason] = useState('');
    
    const onRemoveCartAction = async (record) => {
        const newCartData = dataCart?.filter((item) => item?.key !== record?.key);
        updateDataCart('Data Product removed from Cart', newCartData);
    };
    const editors = {
        dataProducts: useFieldEditor('dataProducts'),
        dataUsageRightsName: useFieldEditor('dataUsageRightsName'),
    };

    const onRemoveProductInForm = async (record) => {
        const newCartData = cartItems?.filter((item) => item?.key !== record?.key) || [];
        setTableCartData(newCartData);
        editors.dataProducts.updateField(newCartData);
    };

    const [removeProductModalVisible, setRemoveProductModalVisible] = useState(false);
    const [productToRemove, setProductToRemove] = useState<any>(null);
    const [additionCancelModalVisible, setAdditionCancelModalVisible] = useState(false);
    const onDeleteProd = (record) => {
        if (isSubscriptionForm) {
            if (cartItems?.filter((item) => item?.key !== record?.key)?.length == 0 && urn !== 'new') {
                setAdditionCancelModalVisible(true);
            } else {
                setProductToRemove({ record });
                setRemoveProductModalVisible(true);
            }
        } else {
            onRemoveCartAction(record);
        }
    };

    const [updateDfSubscriptionBundle] = useUpdateDfSubscriptionBundleMutation();
    const originalBundle = useOriginalDataUsageRights();

    const updateSubscriptionBundle = async () => {
        const dfSubscriptionUpdateInputs = originalBundle?.childSubscriptionDetails?.map((sub) => {
            return {
                name: originalBundle?.dataUsageRightsName || '',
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
                urn: originalBundle?.subscriptionBundleUrn as string,
                dfSubscriptionUpdateInputs,
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({content:'Subscription(s) canceled!', duration: 3});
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

    const filterCartItems = (value) => {
        var activeCart: any = [];

        if (isSubscriptionForm && cartItems && cartItems?.length > 0) activeCart = cartItems;
        else if (!isSubscriptionForm && dataCart) activeCart = dataCart;

        if (!activeCart || activeCart?.length === 0) {
            return;
        }
        if (value && value?.length > 0) {
            const newCartData = activeCart?.filter((item) => {
                return item?.productName?.toLowerCase().includes(value.toLowerCase());
            });
            if (newCartData?.length >= 1) {
                setTableCartData(newCartData);
            } else {
                setTableCartData([]);
            }
        } else {
            setTableCartData(activeCart);
        }
    };
    const [confirmSubscriptionModalVisible, setConfirmSubscriptionModalVisible] = useState(false);
    const [confirmModal, setConfirmModal] = useState<any>();
    const [modalErrorInfo, setModalErrorInfo] = useState('');
    const [errorModalVisible, setErrorModalVisible] = useState(false);
    const [selectedProductForEdit, setSelectedProductForEdit] = useState<any>(null);
    const [selectedPlatformInstanceRows, setSelectedPlatformInstanceRows] = useState<string[]>([]);
    const [selectedPlatformInstanceRowKeys, setSelectedPlatformInstanceRowKeys] = useState<string[]>([]);
    const [sourceDataForEdit, setSourceDataForEdit] = useState<any>();
    const [InstancesDisabledAlert, setInstancesDisabledAlert] = useState(false);

    const onPlatformInstanceSelect = (selectedRows, selectedRowkeys) => {
        setSelectedPlatformInstanceRows(selectedRows);
        setSelectedPlatformInstanceRowKeys(selectedRowkeys);
    };
    const rowSelectionPlatformInstance = {
        selectedPlatformInstanceRows,
        type: isBundledSubscriptionEnabled ? 'checkbox' : 'radio',
        onChange: onPlatformInstanceSelect,
        getCheckboxProps: (record) => ({
            disabled: !JSON.parse(record?.value)?.isSubscriptionEnabled, // Disable checkbox if subscription is not enabled
        }),
        defaultSelectedRowKeys: selectedPlatformInstanceRows,
    };

    const productsAndModalities = tableCartData[0]?.dataProduct?.dataProducts?.map((item) => {
        return {
            key: item?.urn,
            modalities: item?.modalities as DataProductModalities,
        };
    });

    function confirmSelection(): void {
        setConfirmSubscriptionModalVisible(true);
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
                />
            </>,
        );
    }
    function onCancel() {
        setConfirmSubscriptionModalVisible(false);
        setSelectedPlatformInstanceRows([]);
        setSelectedPlatformInstanceRowKeys([]);
        setInstancesDisabledAlert(false);
    }
    const onEditPlatformInstance = (record) => {
        setSelectedProductForEdit(record);
        setSelectedPlatformInstanceRows(record?.modalitiesDisplayName);
        setSourceDataForEdit(
            prepareDataForPlatformInstanceEdit(record.productUrn, productsAndModalities)?.flatMap((item) => {
                return item?.options?.map((option: any) => ({
                    key: option?.label,
                    label: option?.label,
                    value: option?.value,
                }))
            }),
        );
    };

    useEffect(() => {
        if (
            selectedPlatformInstanceRows.length > 0 &&
            selectedProductForEdit !== undefined &&
            !confirmSubscriptionModalVisible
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
        }
    }, [selectedPlatformInstanceRows]);

    const handleCartAction = async () => {
        const dataProductUniqueId = selectedProductForEdit?.key;

        const selectedPlatformInstances = selectedPlatformInstanceRowKeys?.map((selectedRow) => {
            return {
                platformUrn: JSON.parse(selectedRow?.value)?.platformUrn,
                instanceUrn: JSON.parse(selectedRow?.value)?.instanceUrn,
            };
        });

        if (selectedPlatformInstances && selectedPlatformInstances.length === 0) {
            message.error({
                content: 'To proceed, you must select at least one platform instance, or remove this product from your cart ',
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
            modalitiesDisplayName: selectedPlatformInstanceRows,
            dataProduct: selectedProductForEdit?.dataProduct,
            accessTimeline: selectedProductForEdit?.accessTimeline || [],
        };
        var newCartData;
        if (isSubscriptionForm) {
            newCartData = cartItems
                ? [modifiedProduct, ...cartItems.filter((item) => item?.key !== dataProductUniqueId)]
                : [modifiedProduct];
        } else {
            newCartData = dataCart
                ? [modifiedProduct, ...dataCart.filter((item) => item?.key !== dataProductUniqueId)]
                : [modifiedProduct];
        }
        if (isSubscriptionForm) {
            setTableCartData(newCartData);
            editors.dataProducts.updateField(newCartData);
        } else {
            updateDataCart('Modified Platform Instance', newCartData);
        }
        // if updated product is one of the selected products in cart, update the selection row with updated details
        if (selectedCartItems?.length > 0) {
            //if modifiedProduct exist in selectedCartItems
            const isProductSelected = selectedCartItems?.some((item) => item?.key === dataProductUniqueId);
            //if it exists replace that item with modifiedProduct
            if (isProductSelected) {
                const updatedSelectedCartItems = selectedCartItems?.map((item) => {
                    if (item?.key === dataProductUniqueId) {
                        return modifiedProduct;
                    }
                    return item;
                });
                setSelectedCartItems(updatedSelectedCartItems);
            }
        }
        onCancel();
    };

    const cartColumns = [
        {
            title: 'Product Name',
            dataIndex: 'productName',
            sorter: (a, b) => a.productName.localeCompare(b.productName),
            render: (text, record) => (
                <>
                    <div style={{ display: 'flex', justifyItems: 'center', alignItems: 'center' }}>
                        <Tooltip title={record.productName}>
                            <StyledLink
                                to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.productUrn)}
                                target="_blank"
                                className="hyperlink"
                            >
                                {record.productName} {record?.productVersion}
                            </StyledLink>
                        </Tooltip>
                    </div>
                </>
            ),
        },
        {
            title: 'Platform Instance',
            key: 'PlatformInstance',
            filtered: false,
            defaultFilteredValue: [],
            ...(allowFilters && { filters: getPlatformInstanceFilters(tableCartData) }),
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
                    {!showEditTable &&
                        record?.modalities &&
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
                    {confirmSubscriptionModalVisible && (
                        <PlatformInstanceSelectionModal
                            confirmSubscriptionModalVisible={confirmSubscriptionModalVisible}
                            setConfirmSubscriptionModalVisible={setConfirmSubscriptionModalVisible}
                            handleRequestAccess={handleCartAction}
                            confirmModal={confirmModal}
                            onCancel={onCancel}
                            showAlert={InstancesDisabledAlert}
                        />
                    )}
                    <Modal
                        open={errorModalVisible}
                        keyboard
                        closable
                        onCancel={() => setErrorModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={null}
                    >
                        <h1 className="modal-title">Subscription</h1>
                        <p className="modal-content">{modalErrorInfo}</p>
                        <div className="button-class">
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                onClick={() => setErrorModalVisible(false)}
                            >
                                Close
                            </NewStyledButton>
                        </div>
                    </Modal>
                </div>
            ),
        },
        {
            title: summaryChanges ? 'Access timeline' : 'Brief Description',
            dataIndex: summaryChanges ? 'accessTimeline' : 'briefDescription',
        },
        ...(showDeleteCartItem && !showEditTable
            ? [
                  {
                      title: '',
                      dataIndex: 'X',
                      width: '5%',
                      render: (_, record) => (
                          <Button
                              type="link"
                              onClick={() =>
                                  onDeleteProd(record)
                              }
                          >
                              <img
                                  src={DeleteCartItem}
                                  alt="Remove"
                                  className="remove-image"
                                  style={{ height: '20px' }}
                              />
                          </Button>
                      ),
                  },
              ]
            : []),
        ...(isBundledSubscriptionEnabled && showEditTable
            ? [
                  {
                      title: '',
                      key: 'Y',
                      width: '5%',
                      onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
                      render: () => (
                          <Button
                              className="edit-button-style"
                              type="text"
                              hidden={!showEditTable}
                              icon={<EditOutlined style={{ color: '#0066F5', fontSize: '130%' }} />}
                              onClick={() => {
                                  // TODO: Edit Product Selection
                                  if (isSubscriptionForm) {
                                      onReviewPageEdit?.();
                                  }
                              }}
                          />
                      ),
                  },
              ]
            : []),
    ];

    const proceedToSubscribe = () => {
        if (selectedCartItems?.length === 0) {
            message.destroy();
            message.error({ content: 'Please select at least one product to subscribe', duration: 3 });
        }
        // Part 1 - If only the cart experience is enabled but bundled subscriptions is not enabled, then proceed to subscribe
        // directly with the selected product from the cart without creating any bundle
        if (!isBundledSubscriptionEnabled && isCartEnabled) {
            // get the first product from the selectedCartItems if more than one product is selected
            const selectedRow = tableCartData?.filter((item) => selectedCartItems[0] === item?.key);
            const selectedPlatformInstance = {
                platform: selectedRow[0]?.modalities[0]?.platform?.properties?.displayName || '',
                instance: selectedRow[0]?.modalities[0]?.platformInstance?.instanceId || '',
                platformUrn: selectedRow[0]?.modalities[0]?.platform?.urn,
                instanceUrn: selectedRow[0]?.modalities[0]?.platformInstance?.urn,
            };
            if (selectedRow?.length > 0) {
                history.push('/data-forge/dataUsageRights/new/', {
                    dataProduct: selectedRow[0]?.dataProduct,
                    platformInstance: selectedPlatformInstance,
                    dataProducts: [
                        {
                            dataProduct: selectedRow[0]?.dataProduct,
                            modalities: selectedRow[0]?.modalities,
                        },
                    ],
                });
            }
        } else {
            // alert('Part - Bundled Subscription');
            // This is Part 2 work
            // If bundled subscriptions is enabled, then create a bundle with the selected products
            // and proceed to subscribe with the bundle
            // TO DO: Proceed to subscribe with the selected products-modalities for creating bundled subscription
        }
    };

    const enum NewSubscriptionType {
        NEW_SUBSCRIPTION = 'NEW_SUBSCRIPTION',
        EXISTING_SUBSCRIPTION = 'EXISTING_SUBSCRIPTION',
    }

    const [bundledSubscriptionType, setBundledSubscriptionType] = useState<NewSubscriptionType>(
        NewSubscriptionType.NEW_SUBSCRIPTION,
    );
    const [showSubscriptionSelectorModal, setShowSubscriptionSelectorModal] = useState<boolean>(false);

    const searchColumnInput = useRef<InputRef>(null);

    const [selectedExistingSubscription, setSelectedExistingSubscription] = useState([]);
    const [selectedExistingSubscriptionRows, setSelectedExistingSubscriptionRows] = useState([]);
    const selectExistingSubscription = (selectedRowKeys, selectedRows) => {
        setSelectedExistingSubscription(selectedRowKeys);
        setSelectedExistingSubscriptionRows(selectedRows);
    };

    const { identity: identity, loading: loadingIdentity } = useGetIdentityUrns();
    const [searchFilter, setSearchFilter] = useState<AndFilterInput[]>([]);
    const [search, setSearch] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(0);

    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: 'editTimestamp',
            sortOrder: SortOrder.Descending,
        },
    };

    const proceedBundledSubscription = () => {
        if (bundledSubscriptionType === NewSubscriptionType.NEW_SUBSCRIPTION) {
            history.push('/data-forge/dataUsageRights/new/', {
                dataProducts: selectedCartItems,
            });
        } else {
            setModalVisible(false);
            setShowSubscriptionSelectorModal(true);
            setColumnFilters({});
            setSearchLoading(false);
        }
    };

    // Handle column search - sets state to trigger API call
    const handleColumnSearch = (selectedKeys: string[], confirm: (param?: FilterConfirmProps) => void, dataIndex: string) => {
        const searchValue = selectedKeys[0];
        
        setColumnFilters(prev => ({
            ...prev,
            [dataIndex]: searchValue ? [searchValue] : []
        }));
        
        confirm();
        setSearchLoading(true);
    };

    // Handle column reset
    const handleColumnReset = (clearFilters: (() => void) | undefined, confirm: (param?: FilterConfirmProps) => void, dataIndex: string) => {
        setColumnFilters(prev => {
            const newFilters = { ...prev };
            delete newFilters[dataIndex];
            return newFilters;
        });
        
        clearFilters?.();
        confirm();
        setSearchLoading(true);
    };

    // Implements functionality for searching within columns
    const getColumnSearchProps = (dataIndex: any): ColumnType<any> => ({
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
            <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
                <Input
                    ref={searchColumnInput}
                    placeholder={`Search ${dataIndex}`}
                    value={selectedKeys[0]}
                    onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                    onPressEnter={() => handleColumnSearch(selectedKeys as string[], confirm, dataIndex)}
                    style={{ marginBottom: 8, display: 'block' }}
                />
                <Space>
                    <Button
                        type="primary"
                        onClick={() => handleColumnSearch(selectedKeys as string[], confirm, dataIndex)}
                        icon={<SearchOutlined />}
                        size="small"
                        style={{ width: 90 }}
                        loading={searchLoading}
                    >
                        Search
                    </Button>
                    <Button
                        onClick={() => handleColumnReset(clearFilters, confirm, dataIndex)}
                        size="small"
                        style={{ width: 90 }}
                    >
                        Reset
                    </Button>
                    <Button
                        type="link"
                        size="small"
                        onClick={() => {
                            close();
                        }}
                    >
                        Close
                    </Button>
                </Space>
            </div>
        ),
        filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />,
        onFilterDropdownOpenChange: (visible) => {
            if (visible) {
                setTimeout(() => searchColumnInput.current?.select(), 100);
            }
        },
        filteredValue: columnFilters[dataIndex] || null,
    });

    const subscriptionSelectorColumns: ColumnType<any>[] = [
        {
            title: 'Subscription Name',
            dataIndex: 'subscriptionName',
            ...getColumnSearchProps('subscriptionName'),
            render: (text, record) => (
                <StyledLink to={record.subscriptionLink} target="_blank">
                    {text}
                </StyledLink>
            ),
            width: '50%',
        },
        {
            title: 'Subscription ID',
            dataIndex: 'subscriptionId',
            ...getColumnSearchProps('subscriptionId'),
            width: '50%',
        },
    ];

    const COLUMN_TO_FIELD_MAPPING = {
        'subscriptionId': 'uniqueId',
    };

    useEffect(() => {
        if (identity && !loadingIdentity) {
            const selectedIdentity = (identity || [])?.filter((item) => item.isAdmin);
            const identityUrnsQuery = selectedIdentity?.map((item) => item.urn);
            // Add column filters
            let columnSearchFilter: FacetFilterInput[] = [];
            Object.entries(columnFilters).forEach(([field, values]) => {
                if (values && values.length > 0) {
                    columnSearchFilter.push(
                        {
                            field: COLUMN_TO_FIELD_MAPPING[field] || field,
                            values: values,
                            condition: FilterOperator.Contain
                        }
                    );
                }
            });
            const searchFilter = [
                {
                    and: [
                        {
                            field: 'hcdpIdentityUrn',
                            values: identityUrnsQuery,
                        },
                        {
                            field: "subscriptionBundleStatus",
                            values: ["ACTIVE"],
                            condition: FilterOperator.Contain
                        },
                        ...columnSearchFilter,
                    ],
                },
            ];
            setSearchFilter(searchFilter);
        }
    }, [identity, loadingIdentity, columnFilters]);

    const {
        loading,
        data: subscriptionList,
        error,
        refetch,
    } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: [EntityType.DfSubscriptionBundle],
                query: `${search ? ` AND ${search}` : ''}`,
                orFilters: searchFilter,
                start: currentPage * DEFAULT_PAGE_SIZE,
                count: DEFAULT_PAGE_SIZE,
            },
        },
        skip: searchFilter?.length == 0 || !showSubscriptionSelectorModal || !showCheckout,
    });

    useEffect(() => {
        if (showCheckout) {
            setTimeout(() => {
                refetch();
            }, 500);
        }
    }, [search, showCheckout]);

    const [subscriptionSelectorData, setSubscriptionSelectorData] = useState<any>([]);
    useEffect(() => {
        if (!loading && subscriptionList && !error) {
            const tableData = subscriptionList?.searchAcrossEntities?.searchResults?.map((item, index) => {
                const subscription = item?.entity as DfSubscriptionBundle;
                const childSubscriptions =
                    subscription?.info?.associatedSubscriptions?.filter((childSub) =>
                        ![
                            SubscriptionStatus.Cancelled,
                            SubscriptionStatus.Revoked,
                            SubscriptionStatus.ApprovalDenied,
                        ].includes(childSub?.dfSubscriptionMVP?.status)
                    ) || [];
                return {
                    key: subscription?.urn,
                    subscriptionName: subscription?.info?.name || '',
                    subscriptionId: subscription?.info?.uniqueId || '',
                    subscriptionLink: entityRegistry.getEntityUrl(
                        EntityType.DfSubscriptionBundle,
                        subscription?.urn || '',
                    ),
                    hasPending:
                        childSubscriptions?.filter((sub) => sub?.dfSubscriptionMVP?.status === 'PENDING_APPROVAL')
                            ?.length > 0 ||
                        childSubscriptions?.filter(
                            (sub) =>
                                (sub?.dfSubscriptionUpgrades?.upgrades || [])?.filter(
                                    (upgrade) => upgrade?.status === 'PENDING_APPROVAL',
                                )?.length > 0,
                        )?.length > 0 ||
                        childSubscriptions?.filter(
                            (sub) =>
                                (sub?.dfSubscriptionExtensions?.extensions || [])?.filter(
                                    (ext) => ext?.status === 'PENDING_APPROVAL',
                                )?.length > 0,
                        )?.length > 0 ||
                        false,
                    subscribedProductInstances: childSubscriptions?.map((sub) => {
                        const uniqueId =  sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.uniqueId || '';
                        const platformInstanceUrn = sub?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn || '';
                        return `${uniqueId}-${platformInstanceUrn}`;
                    }),
                };
            });
            setSubscriptionSelectorData(tableData);
            setSearchLoading(false);
        }
    }, [loading, subscriptionList, error]);

    const handleChange = () => {
        if (selectedCartItems.length === 0) {
            message.destroy();
            message.error({ content: 'Please select at least one product to subscribe', duration: 3 });
            return;
        }

        // Part 2 - if Bundled subscription is enabled, show the modal for new or existing subscriptions (bundle)
        if (isBundledSubscriptionEnabled) {
            setModalVisible(true);
        } else {
            // Part 1 - proceed to current subscription experience with the selected product (non-bundle)
            proceedToSubscribe();
        }
    };

    const ActionButtons = ({
        emptyCartButtonText,
        checkoutButtonText,
        showCheckoutButton,
        showEmptyCartButton,
        disableButtons,
    }: ActionButtonsProps) => {
        const getSelectedCartItems = () => {
            if (selectedCartItems.length === 0) {
                return '';
            }
            return `(${selectedCartItems.length})`;
        };

        return (
            <div className="action-buttons">
                <Space>
                    {showEmptyCartButton && (
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={emptyDataCart}
                            disabled={disableButtons}
                            id="shopping-cart-empty"
                        >
                            <img src={EmptyCart} alt={emptyCartButtonText} /> {emptyCartButtonText || 'Empty cart'}
                        </NewStyledButton>
                    )}
                    {showCheckoutButton && (
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => handleChange()}
                            disabled={disableButtons}
                            id="shopping-cart-checkout"
                        >
                            <img src={Subscribe} alt={checkoutButtonText} />
                            {checkoutButtonText
                                ? checkoutButtonText.concat(getSelectedCartItems())
                                : 'Subscribe '.concat(getSelectedCartItems())}
                        </NewStyledButton>
                    )}
                </Space>
            </div>
        );
    };

    const onCartItemSelect = (selectedRowKeys, selectedRows) => {
        setSelectedCartItems(selectedRows);
    };

    const rowSelection = {
        selectedCartItems,
        // Part 1: Single product subscription
        // Part 2: Bundle subscription allowing multiple products selection
        type: isBundledSubscriptionEnabled ? 'checkbox' : 'radio',
        onChange: onCartItemSelect,
        hideSelectAll: true,
        defaultSelectedRowKeys: selectedCartItems,
    };

    const CartEmpty = (): JSX.Element => {
        const EmptyCartContainer = styled.div`
            display: flex;
            align-items: center;
            flex-direction: column;
            height: 100vh; /* Full viewport height */
        `;
        const browsePageUrl =
            '/data-forge/search?filter__entityType␞typeNames___false___EQUAL___0=DATA_PRODUCT&page=1&query=&unionType=0';
        return (
            <EmptyCartContainer>
                <Result
                    status="info"
                    title="Your Data Products Cart is empty"
                    subTitle="You can go to Browse Page to find Data Products. After selecting Data Product you will be able to add it to the cart."
                />
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    key="search"
                    id="cart-empty-browse"
                    onClick={() => history.push(browsePageUrl)}
                >
                    Browse Page &gt;
                </NewStyledButton>
            </EmptyCartContainer>
        );
    };

    const SingleProductSubscriptionMessage = (): JSX.Element => {
        return (
            <div className="message-banner" style={{ width: '100%', marginBottom: '25px' }}>
                <div className="left-alert-content">
                    <img src={AlertBlueIcon} alt="alert" />
                    <span>
                        You can subscribe to one Data Product at a time. Subscribing to multiple Data Products at once
                        will be available in the future.
                    </span>
                </div>
            </div>
        );
    };

    let cartTableClassName = 'cart-table-no-selection';
    if (showSelection) {
        cartTableClassName = isBundledSubscriptionEnabled ? 'cart-table-full' : 'cart-table-full cart-table-full-radio';
    }

    const EmptyProductsTableBody = (props) => {
        if (isSubscriptionForm && cartItems?.length === 0 && showEditTable) {
            return (
                <tbody>
                    <tr>
                        <td />
                        <td />
                        <td />
                        <td colSpan={1} style={{ alignItems: 'center', padding: '20px 50px', width: '5%' }}>
                            <Button
                                style={{ display: 'flex', margin: 'auto' }}
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: 'rgb(0, 102, 245)', fontSize: '130%' }} />}
                                onClick={() => {
                                    onReviewPageEdit?.();
                                }}
                            />
                        </td>
                    </tr>
                </tbody>
            );
        }
        return <tbody {...props} />;
    };
    
    const stitchedSelectedProducts = useMemo<string[] | undefined>(() => {
        if(tableCartData?.length === 0) {  
            return undefined;
        }
        const recs = tableCartData.map((item)=>{
            return item?.modalities?.map((modality, index) => {
                return {
                    key: item?.key,
                    urn: item?.productUrn,
                    productName: item?.productName,
                    modality: modality,
                    modalitiesDisplayName: item?.modalitiesDisplayName ? item?.modalitiesDisplayName[index] : '',
                    isActive: false,
                    briefDescription: item?.briefDescription || '',
                    version: '',
                    uniqueProductPlatformInstance: `${item?.productUrn}-${modality?.platformInstance?.urn}`,
                };
            });
        }).flat();
        return recs;
    }, [tableCartData, selectedCartItems]);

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
        tableCartData?.forEach((cartData) => {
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

        setTableCartData(updatedCartData);
        editors.dataProducts.updateField(updatedCartData);
        setAllProductUrns([]);
        setProductAdditionRec([]);
    }

    return (
        <div className={cartContainerClassName || 'shopping-cart-page-container'}>
            {showCartTitle && isCartEnabled && !isBundledSubscriptionEnabled && <SingleProductSubscriptionMessage />}
            {showCartTitle && (
                <Space>
                    <img src={ShoppingCart} alt="Cart" />
                    <CartHeader>Your Data Products Cart</CartHeader>
                </Space>
            )}
            <ActionButtons
                showEmptyCartButton={showEmptyCart && dataCart?.length > 0}
                showCheckoutButton={showCheckout && dataCart?.length > 0}
                disableButtons={disableAction}
                emptyCartButtonText={emptyCartText}
                checkoutButtonText={checkoutText}
            />
            {showCartTitle && <Divider style={{ marginBottom: '20px' }} />}
            <div style={{ display: 'flex', flexDirection: 'row', paddingBottom: '10px' }}>
                {/* Part 2 TO DO: Products addition from Subscription flow */}
                {showAddItemsToCart && (
                    <DatasetSelectModal
                        disabled={disableAction}
                        isPublished={false}
                        isSubscriptionType
                        selectedDataSets={[]}
                        value=""
                        setModalVisible={setProductSelectionModal}
                        isProductVersionEnabled={false}
                        modalVisible={productSelectionModal}
                        onInstanceSubmit={(prod) => {
                            setAllProductUrns([
                                ...new Set([
                                    ...tableCartData?.map((item) => item?.productUrn),
                                    ...prod.map((item) => item?.productUrn),
                                ]),
                            ]);
                            setProductAdditionRec(prod);
                        }}
                        existingSubscriptionProducts={stitchedSelectedProducts}
                    />
                )}
                {showSearch && (dataCart?.length > 0 || (cartItems && cartItems?.length > 0)) && (
                    <StyledSearchBar
                        prefix={<SearchOutlined style={{ color: '#595959' }} />}
                        size="large"
                        style={{
                            width: '220px',
                            height: '32px',
                            justifyContent: 'center',
                            alignItems: 'center',
                            display: 'flex',
                            marginLeft: 'auto',
                            marginRight: '0',
                        }}
                        placeholder={searchPlaceholderText || 'Search in Products...'}
                        type="search"
                        allowClear
                        value={searchTableValue}
                        onChange={(item) => {
                            setSearchTableValue(item.target.value);
                            filterCartItems(item.target.value);
                        }}
                    />
                )}
            </div>
            <div>
                {modalVisible && (
                    <Modal
                        className="product-detail-subscribe-modal"
                        open={modalVisible}
                        keyboard
                        closable
                        onCancel={() => setModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={
                            <div className="footer-parent-div">
                                <div style={{ display: 'flex', justifyContent: 'right', width: '100%' }}>
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor="#0066f5"
                                        id="cancel-join"
                                        onClick={() => setModalVisible(false)}
                                    >
                                        Cancel
                                    </NewStyledButton>
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        onClick={() => proceedBundledSubscription()}
                                    >
                                        Next
                                    </NewStyledButton>
                                </div>
                            </div>
                        }
                        title="New or existing subscription"
                    >
                        <>
                            <div
                                style={{
                                    fontFamily: 'Enterprise Sans VF',
                                    fontWeight: 700,
                                }}
                            >
                                <span style={{ color: 'red' }}>*</span> Please select
                            </div>
                            <div className="form-check">
                                <input
                                    className="options"
                                    type="radio"
                                    id="option1"
                                    name="myOptions"
                                    value="option1"
                                    onClick={() => {
                                        setBundledSubscriptionType(NewSubscriptionType.NEW_SUBSCRIPTION);
                                    }}
                                />
                                <label htmlFor="option1">I want to create a brand new Subscription</label>
                                <br />
                                <input
                                    className="options"
                                    type="radio"
                                    id="option2"
                                    name="myOptions"
                                    value="option2"
                                    onClick={() => {
                                        setBundledSubscriptionType(NewSubscriptionType.EXISTING_SUBSCRIPTION);
                                    }}
                                />
                                <label htmlFor="option2">
                                    I want to add selected Data Product(s) to an existing Subscription
                                </label>
                            </div>
                        </>
                    </Modal>
                )}
            </div>
            <div>
                <Modal
                    className="subscription-selector-modal"
                    open={showSubscriptionSelectorModal}
                    keyboard
                    closable
                    onCancel={() => setShowSubscriptionSelectorModal(false)}
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    footer={
                        <div className="footer-parent-div">
                            <div style={{ display: 'flex', justifyContent: 'right', width: '100%' }}>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066f5"
                                    id="cancel-join"
                                    onClick={() => {
                                        setShowSubscriptionSelectorModal(false);
                                        setModalVisible(true);
                                    }}
                                >
                                    Back
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    onClick={() => {
                                        setShowSubscriptionSelectorModal(false);
                                        setModalVisible(false);

                                        if (selectedExistingSubscriptionRows[0]?.hasPending) {
                                            Modal.error({
                                                title: 'Subscription has pending approval request',
                                                content: (
                                                    <>
                                                        {
                                                            'The subscription selected has a pending approval request. A decision must be made before additional data product(s) can be added to this subscription. '
                                                        }
                                                    </>
                                                ),
                                                okText: 'Done',
                                                icon: <ExclamationCircleOutlined />,
                                                style: { minWidth: '600px' },
                                            });
                                        } else {
                                            const isAnyNewModality = selectedCartItems.some((item) => {
                                                const uniqueId = item?.key;

                                                return item?.modalities?.some((modality) => {
                                                    const platformInstanceUrn = modality?.platformInstance?.urn || '';
                                                    const uniquePlatformInstance = `${uniqueId}-${platformInstanceUrn}`;
                                                    return !selectedExistingSubscriptionRows[0]?.subscribedProductInstances?.includes(
                                                        uniquePlatformInstance,
                                                    );
                                                });
                                            });

                                            if (isAnyNewModality) {
                                                history.push(
                                                    `/data-forge/dfSubscriptionBundle/add/${selectedExistingSubscription?.at(
                                                        0,
                                                    )}`,
                                                    { selectedCartItems: selectedCartItems },
                                                );
                                            } else {
                                                Modal.error({
                                                    title: 'Data Products can not be added',
                                                    content: (
                                                        <>
                                                            {`Following Data Products are already included in your active ${selectedExistingSubscriptionRows[0]?.subscriptionName} Subscription:`}
                                                            <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }}>
                                                                {selectedCartItems?.map((item) =>
                                                                    item?.modalitiesDisplayName?.map((mod) => (
                                                                        <li key={item?.key}>
                                                                            {`${item?.productName} - ${mod}`}
                                                                        </li>
                                                                    )),
                                                                )}
                                                            </ul>
                                                        </>
                                                    ),
                                                    okText: 'OK',
                                                    icon: <ExclamationCircleOutlined />,
                                                    style: { minWidth: '600px' },
                                                });
                                            }
                                        }
                                    }}
                                >
                                    Next
                                </NewStyledButton>
                            </div>
                        </div>
                    }
                    title="New or existing subscription"
                >
                    <>
                        <Alert
                            type="warning"
                            style={{ fontFamily: 'Enterprise Sans VF', fontWeight: 400 }}
                            showIcon
                            message={
                                <>
                                    To add the data product(s) to an existing subscription, the intended use of the new
                                    data product(s) and access group must align with the existing subscription.
                                    Additionally, you must have contributor or admin role within the resource group OR
                                    an admin role within the access group.
                                </>
                            }
                        />
                        <div
                            style={{
                                fontFamily: 'Enterprise Sans VF',
                                fontWeight: 700,
                                paddingBottom: '10px',
                                paddingTop: '30px',
                            }}
                        >
                            <span style={{ color: 'red' }}>*</span> Please select an existing Subscription
                        </div>
                        <StyledTable
                            columns={subscriptionSelectorColumns}
                            dataSource={subscriptionSelectorData}
                            loading={loading || loadingIdentity || searchLoading}
                            rowSelection={{
                                type: 'radio',
                                onChange: selectExistingSubscription,
                                selectedRowKeys: selectedExistingSubscription,
                            }}
                            pagination={{
                                defaultPageSize: DEFAULT_PAGE_SIZE,
                                showTotal: (total) => `Total ${total} ${total > 1 ? 'items' : 'item'}`,
                                current: currentPage + 1,
                                total: subscriptionList?.searchAcrossEntities?.total || 0,
                                onChange: (page) => {
                                    setCurrentPage(page - 1);
                                    selectExistingSubscription([],[]);
                                },
                                showSizeChanger: false,
                            }}
                        />
                    </>
                </Modal>
            </div>
            {dataCart?.length === 0 && !cartLoading && !isSubscriptionForm && <CartEmpty />}
            {(dataCart?.length > 0 || isSubscriptionForm) && (
                <>
                    <StyledTable
                        columns={cartColumns}
                        dataSource={tableCartData}
                        size="large"
                        className={cartTableClassName}
                        pagination={{
                            position: ['bottomRight'],
                            size: 'default',
                            showSizeChanger: false,
                            pageSize: 10,
                        }}
                        rowSelection={showSelection ? (rowSelection as any) : undefined}
                        locale={{
                            emptyText: showEditTable ? (
                                <EmptyProductsTableBody />
                            ) : (
                                <Empty description="No Data" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                            ),
                        }}
                    />
                    <SubscriptionRequestCancellationModal
                        visible={cancelSubsModalVisible}
                        onClose={() => setCancelSubsModalVisible(false)}
                        onCancelConfirm={cancelSelectedSubscriptions}
                        reason={cancelationReason}
                        setReason={setCancelationReason}
                    />
                    <DataProductRemoveModal
                        visible={removeProductModalVisible}
                        onClose={() => setRemoveProductModalVisible(false)}
                        onRemove={() => {
                            onRemoveProductInForm(productToRemove.record);
                            setRemoveProductModalVisible(false);
                        }}
                        newRequest={urn==="new"}
                        productName={productToRemove?.record?.productName}
                    />
                    
                    <RequestCancellationIntermediateModal
                        visible={additionCancelModalVisible}
                        onClose={() => setAdditionCancelModalVisible(false)}
                        onCancel={() => {
                            setAdditionCancelModalVisible(false);
                            setCancelSubsModalVisible(true);
                        }}
                        subscriptionName={editors.dataUsageRightsName.current}
                    />
                </>
            )}
        </div>
    );
};