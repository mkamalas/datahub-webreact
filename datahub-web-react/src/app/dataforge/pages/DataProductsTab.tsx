import { AuditOutlined, CheckCircleOutlined, CloseCircleOutlined, EditOutlined, ExclamationCircleOutlined, EyeInvisibleOutlined, EyeOutlined, HourglassOutlined, MinusCircleOutlined, MoreOutlined, SyncOutlined } from '@ant-design/icons';
import { Alert, Button, Dropdown, Form, MenuProps, Modal, Tooltip, message } from 'antd';
import { ColumnType } from 'antd/es/table';
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router';
import { Link, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useGetDataProductQuery, useUpdateHcpDataProductMutation } from '../../../graphql/dataproduct.generated';
import { useDeleteDataProductMutation } from '../../../graphql/mutations.generated';
import { useGetSearchDataProductsWithRelationshipsQuery, useGetSearchDataProductsQuery } from '../../../graphql/search.generated';
import ErrorIcon from '../../../images/Icon.png';
import VisibilityOff from '../../../images/VisibilityOff.svg';
import VisibilityOn from '../../../images/VisibilityOn.svg';
import { DataProduct, DataProductModalities, EntityType, ProductAccess, SearchSortInput, SortOrder} from '../../../types.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { ClearIcon, ConfirmationModal, MyDataDescription, MyDataHeader, NewStyledButton, SearchIcon, StyledLink, StyledSearchBar } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { DataProduct as DataProductFromContext, createOwnerUpdateList, groupByInstance, queryResultToDataProduct } from '../productRegistration/ProductContext';
import '../productRegistration/ProductRegistrationPage.less';
import { ProductStatus, productAccessStyling, productStateStyling, toTitleCaseChangeCase } from '../shared';
import { useCalculateCertificationScoreMutation } from '@graphql/optumCertification.generated';
import { isMeshCertificationInScopeFromRaw, MESH_CERTIFICATION_URN } from '@app/dataforge/shared';

interface DataProductListProps {
    currentFilter?: { productStatus: string[]; productAccess: string[] };
    setCurrentFilter?: (filter: { productStatus: string[]; productAccess: string[] }) => void;
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
}

type ProductRec = {
    urn: string;
    name: string;
    productVersion: string;
    uniqueId: string | undefined;
    productStatus: string | undefined;
    productAccess: string | undefined;
    changeRequestEvent: string | undefined;
    meshScore: string | undefined;
    meshCertificationInScope: boolean | undefined;
    subscriptions: number | undefined;
    latestVersion: boolean | undefined;
    taskGroupUrn: any | undefined;
    modalities: DataProductModalities | [];

    // tells if the draft exists for the same uniqueID
    draftFlag: boolean | undefined
    // tells if the pending approval exists for the same uniqueID
    pendingFlag: boolean | undefined
}

const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    bottom: '3px',
    right: '8px',
};


const statusArray = Object.values(ProductStatus);
const statusStyle: any = [];
const statusStyleConsumer: any = [];
for (let itr = 0; itr < statusArray.length; itr++) {
    const style = productStateStyling[statusArray[itr]];
    if (statusArray[itr] === 'DRAFT' || statusArray[itr] === 'PUBLISHED') {
        statusStyleConsumer[itr] = { value: statusArray[itr], text: style.text };
    }
    statusStyle[itr] = { value: statusArray[itr], text: style.text };
}
const accessArray = Object.values(ProductAccess);
const accessStyle: any = [];
for (let itr = 0; itr < accessArray.length; itr++) {
    const style = productAccessStyling[accessArray[itr]];
    accessStyle[itr] = { value: accessArray[itr], text: style.text };
}

const DataProductSearchList = ({
    currentFilter,
    setCurrentFilter,
    search,
    currentPage,
    setCurrentPage,
}: DataProductListProps) => {
    const pageSize = 10;
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [refreshed, setRefreshed] = useState(false);
    const [sortField, setSortField] = useState('lastModifiedTimestamp');
    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    const me = useGetAuthenticatedUser();
    const isProductVersionEnabled = (me && me?.platformPrivileges?.enableProductVersioning || false)
    const approveDataProducts = (me && me?.platformPrivileges.dataProductApprovalEnabled) || false;
    const history = useHistory();
    const dpsData = [] as ProductRec[];
    const [productData, setProductData] = useState([] as ProductRec[]);
    const [selectedRecord, setSelectedRecord] = useState({} as ProductRec);
    const [uniqueIdList, setUniqueIdList] = useState<string[]>([])
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };
    const [calculateCertificationScore] = useCalculateCertificationScoreMutation();

    const orFilters = [
        {
            and: [
                {
                    field: 'owners',
                    values: [user || ''],
                },
                {
                    field: 'latestVersion',
                    values: ['true'],
                },
                {
                    field: 'productStatus',
                    values: [ProductStatus.Published],
                }
            ],
        },
        {
            and: [
                {
                    field: 'owners',
                    values: [user || ''],
                },
                {
                    field: 'productStatus',
                    values: [ProductStatus.PendingApproval, ProductStatus.Draft, ProductStatus.Denied],
                }
            ]
        }
    ];

    if (currentFilter) {
        if (currentFilter?.productStatus?.length > 0) {
            orFilters.forEach((filter) => {
                filter?.and?.push({
                    field: 'productStatus',
                    values: currentFilter?.productStatus?.map((status) => status),
                });
            });
        }
        if (currentFilter?.productAccess?.length > 0) {
            orFilters.forEach((filter) => {
                filter?.and?.push({
                    field: 'productAccess',
                    values: currentFilter?.productAccess?.map((access) => access),
                });
            });
        }
    }
    const {
        loading,
        data: dataProductList,
        error,
        refetch,
    } = useGetSearchDataProductsWithRelationshipsQuery({
        variables: {
            input: {
                types: [EntityType.DataProduct],
                query: `${search ? `${search}` : '*'}`,
                orFilters,
                start: currentPage * pageSize,
                count: pageSize,
                sortInput: fieldSortInput,
            },
        },
        fetchPolicy: 'cache-first',
    });

    const draftsFilter = [
        {
            and: [
                {
                    field: 'owners',
                    values: [user || ''],
                },
                {
                    field: 'productStatus',
                    values: ['DRAFT'],
                }
            ],
        },
    ];

    const {
        loading: loadingDraftList,
        data: saveDraftList,
        error: errorDraftList,
    } = useGetSearchDataProductsQuery({
        variables: {
            input: {
                types: [EntityType.DataProduct],
                query: '*',
                orFilters: draftsFilter,
                sortInput: fieldSortInput,
                count: 100,
            },
        },
    });

    const pendingApprovalFilter = [
        {
            and: [
                {
                    field: 'owners',
                    values: [user || ''],
                },
                {
                    field: 'productStatus',
                    values: ['PENDING_APPROVAL'],
                }
            ],
        },
    ];

    const {
        loading: loadingPendingList,
        data: pendingList,
        error: errorPendingList,
    } = useGetSearchDataProductsQuery({
        variables: {
            input: {
                types: [EntityType.DataProduct],
                query: '*',
                orFilters: pendingApprovalFilter,
                sortInput: fieldSortInput,
                count: 100,
            },
        },
    });

    const location = useLocation();

    useEffect(() => {
        if (location?.state?.refresh && !refreshed) {
            setTimeout(() => {
                refetch?.();
                setRefreshed(true);
            }, 2000);
        }
    }, [location, refetch]);

    useEffect(() => {
        const allProductInfo = [] as DataProduct[];
        if (!loading && dataProductList?.searchAcrossEntities && !error) {
            dataProductList?.searchAcrossEntities?.searchResults?.map((r) => {
                allProductInfo.push(r.entity as DataProduct);
                return allProductInfo;
            });
        }
        const uniqueIdList: any[] = allProductInfo?.map((r) => r?.properties?.uniqueId) || [];
        setUniqueIdList(Array.from(new Set(uniqueIdList)));
    }, [dataProductList, loading]);

    useEffect(() => {
        const allProductInfo = [] as DataProduct[];
        if (!loading && dataProductList?.searchAcrossEntities && !error) {
            dataProductList?.searchAcrossEntities?.searchResults?.map((r) => {
                allProductInfo.push(r.entity as DataProduct);
                return allProductInfo;
            });
        }
        if (
            !loadingDraftList &&
            saveDraftList?.searchAcrossEntities &&
            !errorDraftList &&
            !loadingPendingList &&
            pendingList?.searchAcrossEntities &&
            !errorPendingList
        ) {
            const saveDraftListResults = saveDraftList?.searchAcrossEntities?.searchResults;
            const uniqueIdListofSaveDrafts = saveDraftListResults?.map(
                (r) => (r?.entity as DataProduct)?.properties?.uniqueId,
            );
            const pendingApprovalListResults = pendingList?.searchAcrossEntities?.searchResults;
            const uniqueIdListofPendingApproval = pendingApprovalListResults?.map(
                (r) => (r?.entity as DataProduct)?.properties?.uniqueId,
            );
            allProductInfo.forEach((result) => {
                dpsData.push({
                    urn: result?.urn,
                    name: result?.name,
                    productVersion: result?.properties?.productVersion || '',
                    productStatus: result?.properties?.productStatus || '',
                    productAccess: result?.properties?.productAccess || '',
                    uniqueId: result?.properties?.uniqueId || '',
                    subscriptions: result?.getSubscriptionsScrollForDataProduct?.total || 0,
                    changeRequestEvent: result?.approvalProperties?.changeRequestEvent || '',
                    meshScore: result?.certificationScore?.scoreCards?.at(0)?.qualityScore || '',
                    meshCertificationInScope: isMeshCertificationInScopeFromRaw(result),
                    latestVersion: result?.properties?.latestVersion || false,
                    draftFlag: uniqueIdListofSaveDrafts?.includes(result?.properties?.uniqueId) || false,
                    pendingFlag: uniqueIdListofPendingApproval?.includes(result?.properties?.uniqueId) || false,
                    taskGroupUrn: result?.approvalProperties?.taskGroupUrn || '',
                    modalities: result?.modalities || []
                });
            });
            setProductData(dpsData);
        }
    }, [uniqueIdList, loadingDraftList, loadingPendingList]);

    const entityRegistry = useEntityRegistry();
    const [productInfo, setProductInfo] = useState({} as ProductRec);
    const [modalVisible, setModalVisible] = useState(false);
    const [pendingApprovalModalVisibility, setPendingApprovalModalVisibility] = useState(false);
    const [altPendingProductDetails, setAltPendingProductDetails] = useState({} as any);
    const [deleteDraftModalVisibility, setDeleteDraftModalVisibility] = useState(false);
    const {
        loading: dpLoading,
        error: dpError,
        data: dpData,
        refetch: dpRefetch,
    } = useGetDataProductQuery({
        variables: { urn: productInfo?.urn || '' },
        skip: productInfo?.urn === undefined,
    });
    const dataProduct = useMemo<DataProductFromContext | undefined>(() => {
        if (dpLoading || !dpData?.dataProduct) {
            return undefined;
        }
        return queryResultToDataProduct(dpData.dataProduct, entityRegistry);
    }, [dpLoading, dpError, dpData, dpRefetch]);

    useEffect(() => {
        if (dataProduct != null && productInfo?.urn !== undefined) {
            const isPublicProduct = productInfo?.productAccess === ProductAccess.Public || false;
            if (isPublicProduct && dataProduct?.hasActiveSubscriptions === 'true') {
                setModalVisible(true);
            } else {
                updateDataProduct(productInfo.urn, dataProduct, isPublicProduct ? 'make-private' : 'make-public', productInfo.productStatus);
            }
        }
    }, [dataProduct, productInfo]);

    const handleRecalculate = async (productUrn) => {
        try {
            const recalculateResponse = await calculateCertificationScore({
                variables: {
                    urn: productUrn, 
                    certificationUrn: MESH_CERTIFICATION_URN,
                },
            });
            message.success({
                content:
                    "The data mesh certification score will take a few minutes to calculate. Until it's available, a 'score in progress' message will be displayed",
                duration: 5,
            });
        } catch (error: any) {
            message.error({
                content:
                    'Catalog is experiencing errors while calculating the score for the product. Please reach out to Catalog Support for assistance',
                duration: 5,
            });
        }
    };

    const handleClick = async (record, handleEvent) => {
        if (handleEvent === 'edit') {
            const prodEditUrl = `/data-forge/productRegistration/${urlEncodeUrn(record.urn)}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-draft') {
            const draftProductUrn =
                saveDraftList?.searchAcrossEntities?.searchResults?.find((result) => {
                    return (result?.entity as DataProduct)?.properties?.uniqueId === record.uniqueId;
                })?.entity?.urn || '';
            if (!draftProductUrn) {
                // Should never happen !!
                return;
            }
            const draftEditUrl = `/data-forge/productRegistration/${urlEncodeUrn(draftProductUrn)}`;
            history.push(draftEditUrl);
        } else if (handleEvent === 'delete-draft') {
            setSelectedRecord(record);
            setDeleteDraftModalVisibility(true);
        } else if (handleEvent === 'invoke-new-edit') {
            const altdataProduct = pendingList?.searchAcrossEntities?.searchResults?.find((result) => (result?.entity as DataProduct)?.properties?.uniqueId === record.uniqueId)
            if (altdataProduct) {
                setPendingApprovalModalVisibility(true)
                setAltPendingProductDetails(altdataProduct)
            } else {
                const invokeNewEditUrl = `/data-forge/productRegistration/new/${urlEncodeUrn(record.urn)}`;
                history.push(invokeNewEditUrl);
            }
        } else if (handleEvent === 'recalculate-score') {
            handleRecalculate(record.urn);
        } else {
            setProductInfo(record);
        }
    };

    const getCommonMenuItemStyling = (color: string): React.CSSProperties => ({
        display: 'flex',
        fontSize: '16px',
        alignItems: 'center',
        color: color,
    });

    const draftBannerText = 'There is a saved draft of this Data Product '
    const [updateProduct] = useUpdateHcpDataProductMutation();
    const updateDataProduct = async (urn, values, type, productStatus) => {
        message.loading({ content: 'Updating product visibility...' });
        const actionType = type === 'make-private' ? ProductAccess.Private : ProductAccess.Public;
        try {
            await updateProduct({
                refetchQueries: ['dataProduct'],
                variables: {
                    urn,
                    input: {
                        propertiesUpdate: {
                            productName: values.name,
                            briefDescription: values.briefDescription || '',
                            description: values.description || '',
                            productStatus: values.productStatus,
                            productAccess: actionType || '',
                        },
                        accessUpdateOnly: true,
                    },
                },
            });
            message.destroy();
            message.success({
                content:
                    type == 'make-public'
                        ? `${values.name} is now public & can be discovered throughout the Catalog`
                        : `${values.name} is now private & can only be seen in 'My Data' by the product owners`,
                duration: 3,
            });
            refetch();
        } catch (e: any) {
            message.destroy();
            message.error({
                content: `Updating Product Visibility to ${toTitleCaseChangeCase(actionType)} failed! \n ${e.message || ''
                    }`,
                duration: 2,
            });
        }
    };
    const columns: ColumnType<any>[] = [
        {
            title: 'Product Name',
            dataIndex: 'name',
            sorter: true,
            render: (text, record: any) => (
                <>
                    <div
                        style={{
                            maxWidth: '250px',
                            overflowWrap: 'break-word',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        <Link
                            className="content-name"
                            to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.urn)}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            <Tooltip title={record.name} placement="topLeft">
                                {record?.name}
                            </Tooltip>
                        </Link>
                    </div>
                    <div className="id-font">{record?.uniqueId || ''}</div>
                </>
            ),
        },
        {
            title: 'Version',
            dataIndex: 'productVersion',
            sorter: true,
            render: (text, record: any) => <>{record?.productVersion || ''}</>,
        },
        {
            title: 'Status',
            dataIndex: 'productStatus',
            sorter: ({ properties: a }, { properties: b }) =>
                (a?.productStatus || '{').localeCompare(b?.productStatus || '{'),
            filtered: false,
            filters: approveDataProducts ? statusStyle : statusStyleConsumer,
            render: (text, record: any) =>
                record?.productStatus === 'PENDING_APPROVAL' ? (
                    <>
                        <div style={{ display: 'flex', paddingLeft: '10px' }}>
                            <HourglassOutlined />
                            <span style={{ color: 'black', paddingLeft: '10px' }}>
                                {productStateStyling[record?.productStatus]?.text}
                            </span>
                        </div>
                    </>
                ) : (
                    <div style={{ display: 'flex', paddingLeft: '10px' }}>
                        {record?.productStatus === 'DRAFT' ? (
                            <EditOutlined />
                        ) : record?.productStatus === 'DENIED' ? (
                            <MinusCircleOutlined />
                        ) : (
                            <CheckCircleOutlined />
                        )}
                        <span style={{ color: 'black', paddingLeft: '10px' }}>
                            {productStateStyling[record?.productStatus]?.text}
                        </span>
                    </div>
                ),
        },
        {
            title: 'Catalog Visibility',
            dataIndex: 'productAccess',
            sorter: ({ properties: a }, { properties: b }) =>
                (a?.productAccess || '{').localeCompare(b?.productAccess || '{'),
            filtered: false,
            filters: accessStyle,
            render: (text, record: any) => (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img
                        src={record?.productAccess === ProductAccess.Private ? VisibilityOff : VisibilityOn}
                        alt={record?.productAccess === ProductAccess.Private ? 'visibilty off' : 'visibility on'}
                        style={{ marginRight: '8px' }}
                    />
                    {productAccessStyling[record?.productAccess]?.text}
                </div>
            ),
        },
        {
            title: 'Mesh Certification Score',
            dataIndex: 'meshScore',
            render: (text, record: any) => (
                <Link
                    className="content-name"
                    to={`${entityRegistry.getEntityUrl(EntityType.DataProduct, record?.urn)}/meshCertScore`}
                    target="_blank"
                    style={{ color: '#0066F5' }}
                >
                    {text || '-'}
                </Link>
            ),
        },
        {
            title: 'Change Request Events',
            dataIndex: 'changeRequestEvent',
            render: (text, record: any) => <div>{record?.changeRequestEvent || '-'}</div>,
        },
        {
            title: 'Subscriptions',
            dataIndex: 'subscriptions',
            render: (text, record: any) => <div style={{ color: '#0066F5' }}>{record?.subscriptions}</div>,
        },
        {
            title: 'Approvals',
            dataIndex: 'productStatus',
            render: (text, record: any) =>
                record?.productStatus != ProductStatus.Draft ? (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}>
                        <AuditOutlined style={{ color: '#0066F5' }} />
                        <StyledLink
                            to={`/data-forge/approvals/${urlEncodeUrn(record?.urn)}/${urlEncodeUrn(
                                record?.taskGroupUrn,
                            )}`}
                        >
                            Approval
                        </StyledLink>
                    </div>
                ) : (
                    '-'
                ),
        },
        {
            title: '',
            dataIndex: 'urn',
            render: (text, record: any) => {
                const isMeshCertificationInScope = record?.meshCertificationInScope || false;
                const isPrivateProduct = record?.productAccess === ProductAccess.Private || false;
                const isDeniedProduct = record?.productStatus === ProductStatus.Denied || false;
                const actionsMenu: MenuProps['items'] = [
                    {
                        key: 'edit',
                        onClick: () => handleClick(record, 'edit'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EditOutlined style={{ fontSize: '16px' }} />,
                        label: <>Edit</>,
                        visible: !isProductVersionEnabled,
                    },
                    {
                        key: 'draft-banner',
                        label: <Alert message={draftBannerText} type="info" />,
                        visible: isProductVersionEnabled && record?.productStatus === 'PUBLISHED' && record?.draftFlag,
                    },
                    {
                        key: 'edit-draft',
                        onClick: () => handleClick(record, 'edit-draft'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EditOutlined style={{ fontSize: '16px' }} />,
                        label: <>Edit Draft</>,
                        visible: isProductVersionEnabled && record?.draftFlag,
                    },
                    {
                        key: 'delete-draft',
                        onClick: () => handleClick(record, 'delete-draft'),
                        style: getCommonMenuItemStyling('#CF1322'),
                        icon: <CloseCircleOutlined alt="delete-draft" style={{ fontSize: '16px' }} />,
                        label: <>Delete Draft</>,
                        visible: isProductVersionEnabled && record?.draftFlag,
                    },
                    {
                        key: 'non-draft-edit',
                        onClick: () =>
                            record?.productStatus === 'PUBLISHED'
                                ? handleClick(record, 'invoke-new-edit')
                                : handleClick(record, 'edit'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EditOutlined style={{ fontSize: '16px' }} />,
                        label: <>Edit</>,
                        visible: isProductVersionEnabled && !record?.draftFlag,
                    },
                    {
                        key: 'make-public',
                        onClick: () => handleClick(record, 'make-public'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EyeOutlined style={{ fontSize: '16px' }} />,
                        label: <>Make Public</>,
                        visible: isPrivateProduct,
                    },
                    {
                        key: 'make-private',
                        onClick: () => handleClick(record, 'make-private'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EyeInvisibleOutlined style={{ fontSize: '16px' }} />,
                        label: <>Make Private</>,
                        visible: !isPrivateProduct,
                    },
                    {
                        key: 'recalculate-score',
                        onClick: () => handleClick(record, 'recalculate-score'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <SyncOutlined style={{ fontSize: '16px' }} />,
                        label: <>Recalculate Data Mesh Certification Score</>,
                        visible: isMeshCertificationInScope,
                    },
                ].filter((item) => item.visible);

                return (
                    !isDeniedProduct && (
                        <Dropdown menu={{ items: actionsMenu }}>
                            <div style={{ textAlign: 'right' }}>
                                <Button type="link" style={{ color: '#31629B' }}>
                                    <MoreOutlined
                                        style={{
                                            color: '#31629b',
                                            fontSize: '20px',
                                            marginBottom: '10px',
                                            strokeWidth: 70,
                                            stroke: '#31629b',
                                        }}
                                    />
                                </Button>
                            </div>
                        </Dropdown>
                    )
                );
            },
        },
    ];
    const sortFieldMap = {
        'Product Name': 'productName',
        'Catalog Visibility': 'productAccess',
        Status: 'productStatus',
    };
    const clearSelection = () => {
        setSelectedRecord({} as ProductRec)
        setDeleteDraftModalVisibility(false);
        setPendingApprovalModalVisibility(false);
        setAltPendingProductDetails({})
    }

    const [deleteDataProductMutation] = useDeleteDataProductMutation();

    const handleDelete = () => {
        const draftProductUrn =
            saveDraftList?.searchAcrossEntities?.searchResults?.find((result) => {
                return (result?.entity as DataProduct)?.properties?.uniqueId === selectedRecord?.uniqueId;
            })?.entity?.urn || '';
        if (!draftProductUrn) {
            // Should never happen !!
            return;
        }
        deleteDataProductMutation({
            variables: { entityUrn: draftProductUrn || '' },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Deleted Draft Data Product!');
                    clearSelection();
                    refetch();
                }
            })
            .catch((err) => {
                message.destroy();
                message.error({
                    content: `Failed to delete Draft Data Product!: ${err.message}`,
                    duration: 3,
                });
            });
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.title] || 'lastModifiedTimestamp');
        setCurrentFilter?.(filters);
    };

    useEffect(() => {
        if (error) {
            message.error({
                content: "We're currently unable to load your data. Please refresh this page or contact Catalog Support if the issue continues",
                duration: 10,
            });
        }
    }, [error]);

    return (
        <>
            <StyledTable
                onChange={handleTableChange}
                loading={loading}
                columns={columns}
                dataSource={productData}
                size="large"
                pagination={{
                    simple: true,
                    pageSize,
                    current: currentPage + 1,
                    total: dataProductList?.searchAcrossEntities?.total || 0,
                    onChange: (page) => {
                        setCurrentPage(page - 1);
                    },
                }}
            />
            <ConfirmationModal
                visible={modalVisible}
                keyboard
                closable
                onCancel={() => setModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
            >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img src={ErrorIcon} alt="error icon" style={{ marginBottom: '8px' }} />
                    <h1 className="modal-title">Private Not Allowed</h1>
                </div>
                <p className="modal-content">
                    <strong>{productInfo?.name}</strong> has active subscriptions & cannot be private
                </p>
                <NewStyledButton
                    isPrimary
                    style={{ float: 'right' }}
                    baseColor="#0066F5"
                    onClick={() => setModalVisible(false)}
                >
                    Ok
                </NewStyledButton>
                <br />
            </ConfirmationModal>

            <Modal
                className="modal-styling"
                cancelText="Cancel"
                open={deleteDraftModalVisibility}
                onCancel={() => clearSelection()}
                footer={null}
                width={500}
            >
                <div style={{ display: 'flex' }}>
                    <ExclamationCircleOutlined style={{ color: '#FFC53D', fontSize: '22px' }} />
                    <h2 className="modal-title" style={{ padding: '0px', marginLeft: '15px', marginTop: '-3px' }}>
                        {' '}
                        Delete Draft{' '}
                    </h2>
                </div>
                <p className="modal-contents">
                    Are you sure you want to delete {selectedRecord.name} draft? The published {selectedRecord.name}{' '}
                    will not be affected.
                </p>

                <div className="modal-action-buttons">
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066F5"
                        onClick={() => clearSelection()}
                        id="my-data-cancel-delete-product-draft"
                    >
                        Cancel
                    </NewStyledButton>
                    <NewStyledButton
                        isPrimary
                        baseColor="#CF1322"
                        onClick={() => handleDelete()}
                        id='my-data-confirm-delete-product-draft'
                    >
                        Delete
                    </NewStyledButton>
                </div>
            </Modal>
            <Modal
                className="modal-styling"
                cancelText="Cancel"
                open={pendingApprovalModalVisibility}
                onCancel={() => clearSelection()}
                footer={null}
                width={500}
            >
                <h2 className="modal-title">
                    <ExclamationCircleOutlined
                        style={{
                            ...commonIconStyling,
                            color: '#FF9A14',
                            fontSize: '20px',
                        }}
                    />
                    Editing Restrictions{' '}
                </h2>
                <p className="modal-contents">
                    A new version of this data product is pending approval. Additional edits should be made on this
                    version. Would you like to edit {altPendingProductDetails?.entity?.properties?.productName}{' '}
                    {altPendingProductDetails?.entity?.properties?.productVersion}?
                </p>

                <div className="modal-action-buttons">
                    <NewStyledButton style={{}}
                        isPrimary={false}
                        baseColor="#0066F5"
                        onClick={() => clearSelection()}
                        id='my-data-cancel-edit-pending-product'
                    >
                        Cancel
                    </NewStyledButton>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() =>
                            history.push(
                                `/data-forge/productRegistration/${urlEncodeUrn(
                                    altPendingProductDetails?.entity?.urn,
                                )}`,
                            )
                        }
                        id='my-data-confirm-edit-pending-product'
                    >
                        Yes Edit {altPendingProductDetails?.entity?.properties?.productVersion}
                    </NewStyledButton>
                </div>
            </Modal>
        </>
    );
};

export const DataProductsTab = () => {
    const [currentFilter, setCurrentFilter] =
        useState<{ productStatus: string[]; productAccess: string[] } | undefined>();
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(0);
    const history = useHistory();

    return (
        <>
            <div
                style={{
                    width: '1430px',
                    padding: '24px',
                    paddingTop: '12px',
                    border: '1px solid #ADC0D7',
                    boxShadow: '2px 4px 8px 0px rgba(0, 0, 0, 0.15)',
                    margin: '0 0 8px 0',
                    minHeight: 'calc(100vh - 300px)',
                }}
            >
                <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                    <MyDataHeader>Data Product</MyDataHeader>
                    <MyDataDescription>
                        These are the data products for which you are listed as an owner.
                    </MyDataDescription>
                </div>
                <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between' }}>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() => history.push('/data-forge/productRegistration/new')}
                        id="my-data-register-product"
                    >
                        Register Product
                    </NewStyledButton>
                    <Form>
                        <Form.Item label="">
                            <div className="row-flex">
                                <StyledSearchBar
                                    allowClear={{ clearIcon: <ClearIcon /> }}
                                    prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                    placeholder="Search in Products..."
                                    value={currentSearch}
                                    onChange={(ev) => {
                                        setCurrentSearch(ev.target.value);
                                        setCurrentPage(0);
                                    }}
                                    size="large"
                                    style={{ width: '220px', height: '32px', border: ' 1px solid #595959' }}
                                    type="search"
                                 />
                            </div>
                        </Form.Item>
                    </Form>
                </div>

                <div>
                    <DataProductSearchList
                        search={currentSearch}
                        currentFilter={currentFilter}
                        setCurrentFilter={setCurrentFilter}
                        currentPage={currentPage}
                        setCurrentPage={setCurrentPage}
                    />
                </div>
            </div>
        </>
    );
};
