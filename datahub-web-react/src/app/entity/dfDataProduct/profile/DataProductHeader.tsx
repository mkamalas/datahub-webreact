import * as React from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { EditOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import {Button, Modal, Typography} from "antd";
import {useState, useMemo} from "react";
import { DataProduct, EntityType , SearchSortInput, SortOrder} from '../../../../types.generated';
import ShareButton from '../../../shared/share/ShareButton';
import { NewStyledButton } from '../../../shared/styleUtils';
import { useGetSearchDataProductsQuery } from '../../../../graphql/search.generated';
import { useEntityData } from '../../shared/EntityContext';
import EntityHeaderLoadingSection from '../../shared/containers/profile/header/EntityHeaderLoadingSection';
import DataProductName from './DataProductName';
import DataProductPlatformContent from './DataProductPlatformContent';
import AlertBlueIcon from '../../../../images/AlertBlueIcon.svg';
import AISparkleIcon from "../../../../images/AISparkleBlueIcon.svg";
import ChatHCPDrawer from "../../../dataforge/components/ChatHCPDrawer";
import { useMyCartContext } from '../../../../providers/MyCartContext';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import { urlEncodeUrn } from '../../shared/utils';
import { useGetChatHcpSettings } from '@src/app/settings/features/useGetChatHcpSettings';

const TitleWrapper = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: left;
    align-items: center;

    .ant-typography-edit-content {
        padding-top: 7px;
        margin-left: 15px;
    }
`;

const BriefDescription = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 8px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const UniqueId = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 25px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const HeaderContainer = styled.div`
    display: flex;
    flex-direction: row;
    align-items: space-between;
    margin-bottom: 4px;
`;

const MainHeaderContent = styled.div`
    flex: 1;
    width: 70%;

    .entityCount {
        margin: 5px 0 -4px 0;
    }
`;

const SideHeaderContent = styled.div`
    display: flex;
    flex-direction: column;
`;

const TopButtonsWrapper = styled.div`
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8px;
`;

type Props = {
    dataProduct: DataProduct;
    isProfilePage?: boolean;
};

export const DataProductHeader = ({ dataProduct , isProfilePage,  }: Props) => {
    const getProductStatusFlags = (dataProduct: DataProduct, me: any) => {
        const productStatus = dataProduct?.properties?.productStatus?.toUpperCase();
        return {
            statusIsDraft: productStatus === 'DRAFT',
            statusIsPending: productStatus === 'PENDING_APPROVAL',
            statusIsPublishedAndLatest: productStatus === 'PUBLISHED' && dataProduct?.properties?.latestVersion === true,
            isOwner: dataProduct?.ownership?.owners?.some(
                ({ owner }: any) => owner?.properties?.email === me?.corpUser?.properties?.email
            ),
        };
    };

    const { loading } = useEntityData();
    const { dataCart } = useMyCartContext();
    const { data } = useGetChatHcpSettings();

    const catalogAppName = useMemo(() => {
        return data?.chatHCPSettings?.catalogAppName || 'CatalogAI';
    }, [data?.chatHCPSettings?.catalogAppName]);
    
    const entityName = dataProduct?.properties?.productName || '';
    const briefDescription = dataProduct?.properties?.briefDescription || '';
    const uniqueId = dataProduct?.properties?.uniqueId || '';
    const productVersion = dataProduct?.properties?.productVersion || 'v1.0';
    const productName = `${entityName  } ${  productVersion}`;
    const me = useGetAuthenticatedUser();
    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { statusIsDraft, statusIsPending, statusIsPublishedAndLatest, isOwner } = getProductStatusFlags(dataProduct, me);
    const checkStatus = (statusIsDraft || statusIsPending || statusIsPublishedAndLatest);
    const filteredCart = dataCart?.filter((cartItem) => cartItem?.productUrn === dataProduct?.urn);
    const isBundledSubscriptionEnabled =
    (me && me?.platformPrivileges?.enableBundledSubcription) || false;
    const isCartEnabledForSubscription =
    (me && me?.platformPrivileges?.enableCartForSubscription) || false;
    const useCartExperience = isCartEnabledForSubscription || isBundledSubscriptionEnabled;
    const history = useHistory();
    const [pendingApprovalModalVisibility, setPendingApprovalModalVisibility] = useState(false);
    const [altPendingProductDetails, setAltPendingProductDetails] = useState({} as any);
    const [checkPendingApprovalProduct, setCheckPendingApprovalProduct] = useState(false);
    const [isNavigationCanceled, setIsNavigationCanceled] = useState(false);

    let rightPadding = '0px';
    if (isProfilePage && useCartExperience) {
        rightPadding = filteredCart?.length === 1 ? '170px' : '130px';
    } else {
        rightPadding = '110px';
    }

    const openChatHCPFrame = () => {
        setIsDrawerOpen(true);
    };

    const closeChatHCPFrame = () => {
        setIsDrawerOpen(false);
    };

    const ProductBannerContent = (): JSX.Element => {
        return (
            !dataProduct?.properties?.latestVersion && dataProduct?.properties?.productStatus === 'PUBLISHED' ? (
                <div className="message-banner" style={ {width: '100%'} }>
                        <div className="left-alert-content">
                            <img src={AlertBlueIcon} alt="alert" />
                            <span>
                                This is an older product version. New subscriptions are only supported on the newest product version.
                            </span>
                        </div>
                </div>
            ) : <></>
        );
    };

    const [sortField] = useState('lastModifiedTimestamp');
    const [sortOrder] = useState(SortOrder.Descending);
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };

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
        data: saveDraftList,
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
        skip: !checkPendingApprovalProduct,
    });

    const hasDraft = saveDraftList?.searchAcrossEntities?.searchResults?.some((result) => {
        return (result?.entity as DataProduct)?.properties?.uniqueId === uniqueId;
    });
    const checkHasDraft = !hasDraft || statusIsDraft;

    React.useEffect (() => {
        if (loadingPendingList || errorPendingList) {
            return;
        }
        const altdataProduct = pendingList?.searchAcrossEntities?.searchResults?.find((result) => (result?.entity as DataProduct)?.properties?.uniqueId === uniqueId)
        if (altdataProduct) {
            setPendingApprovalModalVisibility(true);
            setAltPendingProductDetails(altdataProduct);
        } else {
            setPendingApprovalModalVisibility(false);
            setAltPendingProductDetails({});
            if (!isNavigationCanceled && checkPendingApprovalProduct) {
                const prodEditUrl = `/data-forge/productRegistration/new/${urlEncodeUrn(dataProduct?.urn)}`;
                history.push(prodEditUrl);
            }
        }
    }, [loadingPendingList, errorPendingList, pendingList, dataProduct, uniqueId, history, isNavigationCanceled]);

    const editDataProduct = () => {
        if (statusIsPublishedAndLatest) {
            setCheckPendingApprovalProduct(true);
        } else {
            setCheckPendingApprovalProduct(false);
            const prodEditUrl = `/data-forge/productRegistration/${urlEncodeUrn(dataProduct?.urn)}`;
            history.push(prodEditUrl);
        }
    };

    const commonIconStyling: React.CSSProperties = {
        position: 'relative',
        bottom: '3px',
        right: '8px',
    };

    const clearSelection = () => {
        setPendingApprovalModalVisibility(false);
        setCheckPendingApprovalProduct(false);
        setAltPendingProductDetails({});
        setIsNavigationCanceled(true);
    };

    return (
        <>
            <ProductBannerContent />
            <HeaderContainer>
                <MainHeaderContent>
                    {(loading && <EntityHeaderLoadingSection />) || (
                        <>
                            <DataProductPlatformContent dataProduct={dataProduct} />
                            <TitleWrapper>
                                <DataProductName dataProduct={dataProduct} />
                            </TitleWrapper>
                            <UniqueId>{uniqueId}</UniqueId>
                            <BriefDescription>{briefDescription}</BriefDescription>
                        </>
                    )}
                </MainHeaderContent>
                    <SideHeaderContent>
                        <TopButtonsWrapper style={{ paddingRight: isProfilePage ? rightPadding : '0px' }}>
                            {dataProduct?.properties?.productStatus === 'PUBLISHED' &&
                                <>
                                    <Button
                                        id="product-context-chat-hcp-button"
                                        style={{
                                            width: '150px',
                                            height: '30px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            border: 'none'
                                        }}
                                        onClick={openChatHCPFrame}
                                    >
                                        <img src={AISparkleIcon} alt="AISparkleBlueIcon" />
                                        <Typography style={{ font: 'Graphik UHG', color: '#0066F5', fontWeight: '600' }}>
                                            Ask {catalogAppName}
                                        </Typography>
                                    </Button>
                                    <ChatHCPDrawer
                                        open={isDrawerOpen}
                                        onClose={closeChatHCPFrame}
                                        productName={productName}
                                    />
                                </>
                            }
                            <ShareButton entityType={EntityType.DataProduct} urn={dataProduct?.urn} name={entityName} />
                            {(isOwner && checkStatus) && checkHasDraft && 
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    icon={<EditOutlined/>}     
                                    id="product-detail-edit-button"
                                    style={{ marginLeft: "10px", fontFamily: "Enterprise Sans VF" }}
                                    onClick={editDataProduct}
                                >
                                    Edit
                                </NewStyledButton>
                            }
                        </TopButtonsWrapper>
                    </SideHeaderContent>
            </HeaderContainer>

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