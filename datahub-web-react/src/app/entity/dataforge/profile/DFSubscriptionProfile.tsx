import {
    ClockCircleOutlined,
    CloseCircleOutlined,
    EditOutlined,
    MoreOutlined,
    PlusSquareOutlined,
    RedoOutlined,
} from '@ant-design/icons';
import {
    Alert,
    Button,
    Checkbox,
    Col,
    Dropdown,
    Menu,
    MenuProps,
    Modal,
    Radio,
    Row,
    Spin,
    Tooltip,
    message,
} from 'antd';
import moment, { Moment } from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import {
    useGetDataProductQuery,
    useListContainersByDataProductQuery,
    useListDataProductDatasetsQuery,
} from '../../../../graphql/dataproduct.generated';
import {
    useGetDfSubscriptionQuery,
    // useRenewDfSubscriptionMutation,
} from '../../../../graphql/dfSubscription.generated';
import { useGetSearchResultsQuery } from '../../../../graphql/search.generated';
import AlertBlueIcon from '../../../../images/AlertBlueIcon.svg';
import ExclamationCircleRed from '../../../../images/ExclamationCircleRed.svg';
import { DfSubscription, EntityType, SubscriptionStatus } from '../../../../types.generated';
import { AccessGroupManager, AccessGroupManagerMode } from '../../../dataforge/dataUsageRights/AccessGroupManager';
import { DataUsageRights } from '../../../dataforge/dataUsageRights/DataUsageRightsContext';
import { queryResultToDataUsageRights } from '../../../dataforge/dataUsageRights/DataUsageRightsPage';
import {
    AccessInstructionsWithoutProvisioning,
    ConnectionInformation,
    CredentialDetails,
    CustomData,
    PlatformGeneralDetails,
    GetAccessDetail,
    getContainerInfo,
} from '../../../dataforge/pages/AccessDetailsSetupModal';
import { HandleFailedEntityLoad, isExtensionAllowed, isMemberActive } from '../../../dataforge/shared';
import { SubscriptionApprovalsTab } from './SubscriptionApprovals';
import { TerminationModal } from '../../../dataforge/pages/TerminationModal';
import { urlEncodeUrn } from '../../shared/utils';
import { useGetUserServiceAccounts } from '../../../dataforge/useGetUserServiceAccounts';

import {
    DataProduct,
    groupByInstance,
    queryResultToDataProduct,
} from '../../../dataforge/productRegistration/ProductContext';
import SubscriptionSummary from '../../../dataforge/productRegistration/approval/SubscriptionSummary';
import { EditorReviewPage } from '../../../shared/EditorReviewPage';
import { NewStyledButton } from '../../../shared/styleUtils';
import useEntityRegistry from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import EntityContext from '../../shared/EntityContext';
import { ANTD_GRAY } from '../../shared/constants';
import { EntityTabs } from '../../shared/containers/profile/header/EntityTabs';
import { EntityProfileNavBar } from '../../shared/containers/profile/nav/EntityProfileNavBar';
import { EntitySidebar } from '../../shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '../../shared/containers/profile/sidebar/ProfileSidebarResizer';
import {
    getDFSubscriptionPath,
    getDataForEntityType,
    useDataAssetRoutedTab,
} from '../../shared/containers/profile/utils';
import { EntitySidebarSection, EntityTab } from '../../shared/types';
import DFSubscriptionAccessTime from './DFSubscriptionAccessTime';
import DFSubscriptionAdmins from './DFSubscriptionAdmins';
import DFSubscriptionBS from './DFSubscriptionBS';
import DFSubscriptionHeader from './DFSubscriptionHeader';
import DFSubscriptionSideBarProperties from './DFSubscriptionSideBarProperties';
import DFSubscriptionSidebarStatus from './DFSubscriptionSidebarStatus';
import './SubscriptionProfile.less';

const MAX_SIDEBAR_WIDTH = 800;
const MIN_SIDEBAR_WIDTH = 200;

const ContentContainer = styled.div`
    display: flex;
    height: auto;
    min-height: 100%;
    flex: 1;
    min-width: 0;
    font-family: 'Enterprise Sans VF' !important;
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
    margin: 15px;
`;

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DfSubscriptionTabType {
    Summary = 'Summary',
    Approvals = 'Approvals',
    Access_Details = 'Access Details',
    Access_Group = 'Access Group',
}

export enum OngoingSubscriptionRenewOptions {
    AnnualRenew = 'annual-renew',
    SubmitNew = 'submit-new',
    CancelCurrentSub = 'cancel-current-sub',
}

export const calculateEndDate = (endDate) => {
    const currentDate = moment(); 
    const subscriptionEndDate = moment(endDate); 
    
    const maxDate = subscriptionEndDate.isValid() && subscriptionEndDate.isAfter(currentDate)
        ? subscriptionEndDate
        : currentDate;
 
    const newEndDate = maxDate;
 
    return newEndDate.valueOf();
};

export default function DFSubscriptionProfile({ urn, hideBrowseBar = true }: { urn: string; hideBrowseBar?: boolean }) {
    const history = useHistory();
    const {
        loading,
        error,
        data,
        refetch: subRefetch,
    } = useGetDfSubscriptionQuery({
        variables: { urn },
    });

    useEffect(() => {
        const relationships = data?.dfSubscription?.bundle?.relationships;
        if (!loading && data && relationships?.length) {
            const bundleUrn = (relationships[0].entity as DfSubscriptionBundle)?.urn;
            if (bundleUrn) {
                message
                    .info({
                        content: 'Redirecting to the subscription bundle page..',
                        duration: 2,
                    })
                    .then(() => history.push(`/dfSubscriptionBundle/${bundleUrn}`));
            } else {
                message
                    .error({
                        content: 'Error obtaining subscription bundle information',
                        duration: 3,
                    })
                    .then(() => history.push('/'));
            }
        }
    }, [data, loading, history]);

    const [curTimeKey, setCurTimeKey] = useState('');
    const [modalOkText, setModalOkText] = useState('');
    const [modalCancelText, setModalCancelText] = useState('');
    const [modalTitle, setModalTitle] = useState('');
    const [modalType, setModalType] = useState('');
    const [isTerminationModalVisible, setTerminationModalVisible] = useState(false);
    const [modalSubscription, setModalSubscription] = useState({} as DfSubscription);
    const [isExtendErrorModalVisible, setExtendErrorModalVisible] = useState(false);
    const [extendErrorModalInfo, setExtendErrorInfo] = useState('');
    const [alertDismissed, setAlertDismissed] = useState(false);
    const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
    const [renewOngoingModalVisible, setRenewOngoingModalVisible] = useState<boolean>(false);
    const [attestationRenewalModalVisible, setAttestationRenewalModalVisible] = useState<boolean>(false);
    const [showPlatformInstanceErrorModal, setShowPlatformInstanceErrorModal] = useState(false);
    const [selectedUpgradeOption, setSelectedUpgradeOption] = useState(null);
    const [selectedRenewOption, setSelectedRenewOption] = useState<OngoingSubscriptionRenewOptions | null>(null);
    const user = useGetAuthenticatedUser();
    const entityRegistry = useEntityRegistry();
    const entityType = EntityType.DfSubscription;
    const isBrowsable = entityRegistry.getBrowseEntityTypes().includes(entityType);
    const showBrowseBar = isBrowsable && !hideBrowseBar;
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);

    const dfSubscription = useMemo<DataUsageRights | undefined>(() => {
        if (loading || !data?.dfSubscription) {
            return undefined;
        }
        return queryResultToDataUsageRights(
            data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights,
            data.dfSubscription,
            data.dfSubscription?.attachments,
            entityRegistry,
        );
    }, [loading, data]);

    const { serviceAccountsData } = useGetUserServiceAccounts();

    const onSubmit = () => {
        setTerminationModalVisible(false);
        history.go(0);
    };

    const handleRadioChange = (e) => {
        setSelectedUpgradeOption(e.target.value);
    };
    const handleRadioChangeForRenew = (e) => {
        setSelectedRenewOption(e.target.value);
    };
    const dataProductUrn = dfSubscription?.dataProductUrn || '';

    const { data: dpData, loading: dpLoading } = useGetDataProductQuery({
        variables: { urn: dataProductUrn },
        skip: dataProductUrn === '',
    });

    const existingUniqueId = dpData?.dataProduct?.properties?.uniqueId;
    const { data: latestDPUrnData } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DataProduct,
                start: 0,
                count: 1,
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'uniqueId',
                                values: [existingUniqueId || ''],
                            },
                            {
                                field: 'latestVersion',
                                values: ['true'],
                            },
                        ],
                    },
                ],
            },
        },
        skip: !existingUniqueId,
    });

    const latestDPUrn = latestDPUrnData?.search?.searchResults?.[0]?.entity?.urn || '';
    const { loading: latestDPLoading, data: latestDPData } = useGetDataProductQuery({
        variables: { urn: latestDPUrn },
        skip: latestDPUrn === '' || urn === 'new',
    });

    const { data: subscriptionUpgradeData } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DfSubscription,
                start: 0,
                count: 1,
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'inputRelatedSubscriptionUrn',
                                values: [urn],
                            },
                            {
                                field: 'subscriptionStatus',
                                values: ['PENDING_APPROVAL', 'DRAFT'],
                            },
                        ],
                    },
                ],
            },
        },
        skip: !urn,
    });

    const dataPlatformInstanceUrn = data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn;
    const platformInstance = latestDPData?.dataProduct?.modalities?.modalities
        ?.filter((instance) => instance?.platformInstance?.urn === dataPlatformInstanceUrn)
        ?.map((modality) => ({
            instance:
                modality?.platformInstance?.instanceId ||
                modality?.platform.properties?.displayName ||
                modality?.platform?.name ||
                '',
            platform: modality?.platform.properties?.displayName || modality?.platform?.name || '',
            platformUrn: modality?.platform.urn,
            instanceUrn: modality?.platformInstance?.urn,
        }));
    const currPlatformInstance = dpData?.dataProduct?.modalities?.modalities
        ?.filter((instance) => instance?.platformInstance?.urn === dataPlatformInstanceUrn)
        ?.map((modality) => ({
            instance:
                modality?.platformInstance?.instanceId ||
                modality?.platform.properties?.displayName ||
                modality?.platform?.name ||
                '',
            platform: modality?.platform.properties?.displayName || modality?.platform?.name || '',
            platformUrn: modality?.platform.urn,
            instanceUrn: modality?.platformInstance?.urn,
        }));
    const currPlatformInstanceDatasetsLength =
        dpData?.dataProduct?.modalities?.modalities?.filter(
            (instance) => instance?.platformInstance?.urn === dataPlatformInstanceUrn,
        )?.[0]?.datasets?.length || 0;

    const {
        loading: loadingDpDatasets,
        error: errorDpDatasets,
        data: dpDatasets,
    } = useListDataProductDatasetsQuery({
        variables: {
            urn: latestDPUrn || '',
            input: {
                types: [EntityType.Dataset],
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'platform',
                                values: [platformInstance?.[0]?.platformUrn || ''],
                            },
                            {
                                field: 'platformInstance',
                                values: [platformInstance?.[0]?.instanceUrn || ''],
                            },
                            {
                                field: 'removed',
                                values: ['true'],
                                negated: true,
                            },
                        ],
                    },
                ],
            },
        },
        skip: !latestDPUrn,
    });

    const {
        data: containerData,
        loading: containerLoading,
        error: containerError,
    } = useListContainersByDataProductQuery({
        skip: !latestDPUrn,
        variables: {
            urn: latestDPUrn,
            input: {
                types: [EntityType.Container],
                query: '',
            },
        },
    });

    const dataProduct = useMemo<DataProduct | undefined>(() => {
        if (loading || !dpData?.dataProduct) {
            return undefined;
        }
        return queryResultToDataProduct(dpData.dataProduct, entityRegistry);
    }, [loading, data]);

    const handleClick = (handleEvent) => {
        if (handleEvent === 'edit') {
            const prodEditUrl = `/data-forge/dataUsageRights/${urlEncodeUrn(data?.dfSubscription?.urn || '')}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'upgrade') {
            if (!isInstanceAvaliable) {
                setShowPlatformInstanceErrorModal(true);
            } else if (extensionTaskGroup.toString() !== 'new') {
                setExtendErrorInfo(
                    'This subscription has an extension pending.  A decision will need to be granted on the pending extension before an upgrade can be requested or you can chose to cancel the pending extension. The access timeline can be extended in the upgrade request.',
                );
                setModalTitle('Upgrade pending');
                setExtendErrorModalVisible(true);
            } else if (upgradeNotAllowed) {
                setExtendErrorInfo(
                    'This subscription has an upgrade pending.  A decision will need to be granted on the pending upgrade before another can be requested or you can chose to cancel the pending upgrade. Details on the pending upgrade request can also be edited.',
                );
                setModalTitle('Upgrade pending');
                setExtendErrorModalVisible(true);
            } else {
                setUpgradeModalVisible(true);
            }
            if (selectedUpgradeOption === 'upgrade-current') {
                const prodEditUrl = `/data-forge/dataUsageRights/upgrade/${urlEncodeUrn(
                    data?.dfSubscription?.urn || '',
                )}/${urlEncodeUrn(extensionTaskGroup)}`;
                history.push(prodEditUrl, {
                    dataProduct: {
                        ...latestVersiondataProduct,
                        urn: latestDPUrn,
                    },
                });
            } else if (selectedUpgradeOption === 'submit-new') {
                if (extensionTaskGroup.toString() !== 'new') {
                    setExtendErrorInfo(
                        'This subscription has an extension pending.  A decision will need to be granted on the pending extension before another can be requested or you can chose to cancel the pending extension. Details on the pending extension request can also be edited.',
                    );
                    setModalTitle('Extension pending');
                    setExtendErrorModalVisible(true);
                } else if (upgradeNotAllowed) {
                    setExtendErrorInfo(
                        'This subscription has an upgrade pending.  A decision will need to be granted on the pending upgrade before an extension can be requested or you can chose to cancel the pending upgrade. The access timeline can be extended in the upgrade request.',
                    );
                    setModalTitle('Upgrade pending');
                    setExtendErrorModalVisible(true);
                } else if (!loadingDpDatasets && !errorDpDatasets && dpDatasets?.listDataProductDatasets) {
                    history.push('/data-forge/dataUsageRights/createRelated/new/', {
                        dataProduct: {
                            ...latestVersiondataProduct,
                            urn: latestDPUrn,
                        },
                        relatedSubscriptionUrn: data?.dfSubscription?.urn,
                        datasets: dpDatasets?.listDataProductDatasets?.total || 0,
                        platformInstance: platformInstance?.[0],
                    });
                }
            }
        } else if (handleEvent === 'renew-ongoing-subscription') {
            if (selectedRenewOption === OngoingSubscriptionRenewOptions.AnnualRenew) {
                setAttestationRenewalModalVisible(true);
            } else if (selectedRenewOption === OngoingSubscriptionRenewOptions.SubmitNew) {
                history.push('/data-forge/dataUsageRights/new/', {
                    dataProduct: {
                        ...dataProduct,
                        urn: dpData?.dataProduct?.urn,
                    },
                    currentSubscription: data?.dfSubscription,
                    datasets: currPlatformInstanceDatasetsLength || 0,
                    platformInstance: currPlatformInstance?.[0],
                });
            } else if (selectedRenewOption === OngoingSubscriptionRenewOptions.CancelCurrentSub) {
                handleClick('cancel');
            }
            setRenewOngoingModalVisible(false);
            setSelectedRenewOption(null);
        } else if (handleEvent === 'cancel') {
            setCurTimeKey(JSON.stringify(new Date().getTime() / 1000));
            setModalTitle('Cancel subscription');
            setModalOkText('Cancel Subscription');
            setModalCancelText("Don't cancel");
            setModalSubscription(data?.dfSubscription as DfSubscription);
            setModalType('Cancel');
            setTerminationModalVisible(true);
        } else if (handleEvent === 'edit-extension') {
            const prodEditUrl = `/data-forge/dataUsageRights/extend/${urlEncodeUrn(
                data?.dfSubscription?.urn || '',
            )}/${urlEncodeUrn(extensionTaskGroup)}`;
            history.push(prodEditUrl);
        } else if (dfSubscription?.projectLifecycle === 'Ongoing') {
            setExtendErrorInfo(
                'An extension cannot be requested on a subscription with an "ongoing" development lifecycle.',
            );
            setModalTitle('Extension not available');
            setExtendErrorModalVisible(true);
        } else if (extensionTaskGroup.toString() !== 'new') {
            setExtendErrorInfo(
                'This subscription has a pending extension. To proceed with an extension, the current extension will need to be approved or can be cancelled. You can edit the extension to extend the subscription dates.',
            );
            setModalTitle('Extension pending');
            setExtendErrorModalVisible(true);
        } else if (upgradeNotAllowed) {
            setExtendErrorInfo(
                'This subscription has a pending upgrade. To proceed with an extension, the upgrade will need to be approved or can be cancelled. You can edit the upgrade to extend the subscription dates.',
            );
            setModalTitle('Upgrade pending');
            setExtendErrorModalVisible(true);
        } else if (!isExtensionAllowed(moment(dfSubscription?.projectEndDate).format('MM/DD/YY'))) {
            setExtendErrorInfo(
                'The 30 day grace period to request a subscription extension has passed. If access to this data product is still necessary, you will need to submit a new subscription.',
            );
            setModalTitle('Extension not available');
            setExtendErrorModalVisible(true);
        } else {
            const prodEditUrl = `/data-forge/dataUsageRights/extend/${urlEncodeUrn(
                data?.dfSubscription?.urn || '',
            )}/${urlEncodeUrn(extensionTaskGroup)}`;
            history.push(prodEditUrl);
        }
    };

    const [userEmail, setUserEmail] = useState('');
    useEffect(() => {
        setUserEmail(user?.corpUser?.info?.email || user?.corpUser?.info?.displayName || 'Email');
    }, [user, user?.corpUser, dfSubscription]);

    const columns = [
        {
            key: 'name',
            title: 'Kafka Cluster',
            dataIndex: 'name',
        },
        {
            key: 'bootStrapServers',
            title: 'Bootstrap Servers',
            dataIndex: 'bootStrapServers',
            render: (text, record: any) => (
                <>
                    {Math.max(...text?.split('\n')?.map((sub) => sub.length)) > 300 ? (
                        <Tooltip placement="topLeft" title={text}>
                            {text}
                        </Tooltip>
                    ) : (
                        <>{text}</>
                    )}
                </>
            ),
        },
    ];
    const subscriptionStatus = data?.dfSubscription?.dfSubscriptionMVP?.status;
    const identityUrn = `urn:li:hcdpIdentity:${dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).dataAccessGroupId
        }`;
    const identityRole = dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup).name;
    const alias = dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup).alias;
    const platformName = dfSubscription?.platform?.toLowerCase();
    const platformInstanceName = dfSubscription?.instance || '';
    const resourceGroupAlias =
        dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup).resourceGroupAlias;
    const dataAccessGroupName = dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).name;
    const dataAccessGroupId =
        dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).dataAccessGroupId;

    const containers = useMemo(() => {
        if (!containerLoading && !containerError && containerData !== undefined) {
            return getContainerInfo(containerData?.listContainersByDataProduct?.searchResults, platformInstanceName);
        }
        return undefined;
    }, [containerData, containerLoading, containerError]);
    const appID = (dfSubscription?.askID && JSON.parse(dfSubscription?.askID)?.name) || '';
    const appName =
        dfSubscription?.askID &&
        (JSON.parse(dfSubscription?.askID)?.properties?.description ||
            JSON.parse(dfSubscription?.askID)?.properties?.name ||
            appID);
    const accessDetails = GetAccessDetail(
        data?.dfSubscription,
        user?.corpUser?.urn,
        data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || '',
        serviceAccountsData
    )
    // is either the user or their owned service accounts is a viewer
    const isViewer = data?.dfSubscription?.hcdpIdentity?.members
        ?.filter((member) => member?.role === 'VIEWER' && isMemberActive(member))
        ?.map((member) => member?.user?.urn)
        ?.map((obj) => obj === user?.corpUser?.urn || serviceAccountsData?.some((sa) => sa.urn === obj))
        ?.includes(true);
    const isAdmin = data?.dfSubscription?.hcdpIdentity?.members
        ?.filter((member) => member?.role === 'ADMIN' && isMemberActive(member))
        ?.map((member) => member?.user?.urn)
        ?.includes(user?.corpUser?.urn);
    const isCreatedByUser = data?.dfSubscription?.dfSubscriptionMVP?.createdBy === user?.corpUser?.urn;
    const isSubscriptionActive = subscriptionStatus === 'ACTIVE' || false;
    const isProvisioningSuccess = data?.dfSubscription?.dfSubscriptionProvisioningStatus?.status === 'SUCCESS';
    const isUserProvisioningSuccess = data?.dfSubscription?.hcdpIdentity?.userProvisioningStatuses?.find((ups) =>
        ups?.user?.urn === user?.corpUser.urn &&
        ups?.accessProvisioningPartner === data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner
    )?.status === 'SUCCESS' || false;
    const subscriptionLevelProvisioning = data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.enableSubscriptionLevelProvisioning || false;
    const isSubscriptionUserProvisioningSuccess = !subscriptionLevelProvisioning ? false :
        data?.dfSubscription?.hcdpIdentity?.userProvisioningStatuses?.filter(
            (ups) =>
                ups?.user?.urn === user?.corpUser.urn &&
                ups?.accessProvisioningPartner === data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner
        )?.[0]?.subscriptionStatuses?.find(
            (subStatus) => subStatus?.subscriptionUrn === data?.dfSubscription?.urn
        )?.status === 'SUCCESS' || false;
    const secureBackedSubscriptionRoles = data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.roles || [];

    const isAccessProvisioningEnabled =
        data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties
            ?.enableAccessProvisioning || false;
    const isCancelSubscriptionEnabled = (user && user?.platformPrivileges?.enableCancelSubscription) || false;
    const customProperties = CustomData(
        data,
        identityUrn,
        user?.corpUser?.urn,
        platformName,
        identityRole,
        identityRole,
    );
    const extensionTaskGroup =
        data?.dfSubscription?.dfSubscriptionExtensions?.extensions
            ?.filter((ext) => ext?.status !== 'APPROVED' && ext?.status !== 'APPROVAL_DENIED' && ext?.status !== 'CANCELLED')
            ?.slice(-1)[0]?.taskGroup?.urn || 'new';
    const upgradeTaskGroup =
        data?.dfSubscription?.dfSubscriptionUpgrades?.upgrades
            ?.filter(
                (upg) =>
                    upg?.status !== 'APPROVED' &&
                    upg?.status !== 'AUTO_APPROVED' &&
                    upg?.status !== 'APPROVAL_DENIED' &&
                    upg?.status !== 'CANCELLED',
            )
            ?.slice(-1)[0]?.taskGroup?.urn || 'new';
    const pendingExtensions =
        data?.dfSubscription?.dfSubscriptionExtensions?.extensions
            ?.filter(
                (ext) =>
                    ext?.status !== 'APPROVED' && ext?.status !== 'APPROVAL_DENIED' && ext?.status !== 'CANCELLED');
    const uniqueId = data?.dfSubscription?.info?.uniqueId || '';
    const isSubscriptionUpgradePending = (subscriptionUpgradeData?.search?.searchResults || [])?.length > 0;
    const upgradeNotAllowed = upgradeTaskGroup.toString() !== 'new' || isSubscriptionUpgradePending;

    const projectLifecycle = data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle || '';
    const endDate = moment(data?.dfSubscription?.dfSubscriptionMVP?.endDate).format('MM/DD/YY');
    const currentDate = moment();
    const endDateMoment = moment(endDate, 'MM/DD/YY');
    const differenceInDays = endDateMoment.diff(currentDate, 'days');

    const expiringOngoingAlertCondition =
        subscriptionStatus === SubscriptionStatus.Active &&
        projectLifecycle === 'Ongoing' &&
        differenceInDays >= 0 &&
        differenceInDays < 30;

    const expiredOngoingAlertCondition =
        (subscriptionStatus === SubscriptionStatus.Active || subscriptionStatus === SubscriptionStatus.Expired) &&
        projectLifecycle === 'Ongoing' &&
        differenceInDays < 0 &&
        differenceInDays >= -30;

    const expiredGraceOngoingAlertCondition =
        (subscriptionStatus === SubscriptionStatus.Active || subscriptionStatus === SubscriptionStatus.Expired) &&
        projectLifecycle === 'Ongoing' &&
        differenceInDays < -30;

    // TO DO:
    // const [renewDfSubscription] = useRenewDfSubscriptionMutation();

    // const renewSubscription = async () => {
    //     const endDate = calculateEndDate();
    //     renewDfSubscription({
    //         variables: {
    //             urn: data?.dfSubscription?.urn as string,
    //             endDate,
    //         },
    //     })
    //         .then(({ errors }) => {
    //             if (!errors) {
    //                 message.success('Subscription Renewed!');
    //                 subRefetch();
    //             }
    //         })
    //         .catch((e) => {
    //             message.destroy();
    //             message.error({
    //                 content: `Failed to renew subscription: \n ${e.message || ''}`,
    //                 duration: 3,
    //             });
    //         });
    // };

    const [firstAttestation, setFirstAttestation] = useState<boolean>(false);
    const [secondAttestation, setSecondAttestation] = useState<boolean>(false);

    const renewAttestation = async () => {
        if (firstAttestation && secondAttestation) {
            // TO DO:
            // await renewSubscription();
            setAttestationRenewalModalVisible(false);
            setFirstAttestation(false);
            setSecondAttestation(false);
        } else {
            message.error({ content: 'Please accept attestations to renew the subscription', duration: 3 });
        }
    };

    const latestVersiondataProduct = useMemo<DataProduct | undefined>(() => {
        if (latestDPLoading || !latestDPData?.dataProduct) {
            return undefined;
        }
        return queryResultToDataProduct(latestDPData?.dataProduct, entityRegistry);
    }, [latestDPLoading, latestDPData]);

    const currentSubscriptionInstance: string = dfSubscription?.instance?.toLowerCase() || '';
    const latestDPInstances = groupByInstance(latestVersiondataProduct?.datasets);
    var isInstanceAvaliable = false;
    if (!latestDPLoading && latestDPInstances != undefined) {
        // checking if the current subscription's instance exists in latest version dp's instance
        isInstanceAvaliable = latestDPInstances[currentSubscriptionInstance] !== undefined;
    }

    const isUpgradeAvailable = latestDPUrnData ? latestDPUrn !== dataProductUrn : false;

    const subEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DfSubscription,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const actionsMenu: MenuProps['items'] = [
        {
            key: 'edit',
            onClick: () => handleClick('edit'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <EditOutlined style={{ fontSize: '16px' }} />,
            label: <>Edit</>,
            visible:
                subscriptionStatus === SubscriptionStatus.Editing ||
                subscriptionStatus === SubscriptionStatus.PendingApproval,
        },
        {
            key: 'edit',
            onClick: () => handleClick('edit-extension'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <EditOutlined style={{ fontSize: '16px' }} />,
            label: <>Edit</>,
            visible:
                (subscriptionStatus === SubscriptionStatus.Active ||
                    subscriptionStatus === SubscriptionStatus.Expired) &&
                extensionTaskGroup.startsWith('urn'),
        },
        {
            key: OngoingSubscriptionRenewOptions.AnnualRenew,
            onClick: () => handleClick('renew-ongoing-subscription'),
            onMouseEnter: () => setSelectedRenewOption(OngoingSubscriptionRenewOptions.AnnualRenew),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <RedoOutlined style={{ fontSize: '16px' }} />,
            label: <>Annual Renewal</>,
            visible: expiringOngoingAlertCondition || expiredOngoingAlertCondition,
        },
        {
            key: OngoingSubscriptionRenewOptions.SubmitNew,
            onClick: () => handleClick('renew-ongoing-subscription'),
            onMouseEnter: () => setSelectedRenewOption(OngoingSubscriptionRenewOptions.SubmitNew),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <PlusSquareOutlined style={{ fontSize: '16px' }} />,
            label: <>Submit new subscription (pre-filled)</>,
            visible: expiringOngoingAlertCondition || expiredOngoingAlertCondition,
        },
        {
            key: 'extend',
            onClick: () => handleClick('extend'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <ClockCircleOutlined style={{ fontSize: '16px' }} />,
            label: <>Extend access timeline</>,
            visible:
                (subscriptionStatus === SubscriptionStatus.Active ||
                    subscriptionStatus === SubscriptionStatus.Expired) &&
                projectLifecycle !== 'Ongoing' &&
                differenceInDays >= -30 &&
                differenceInDays <= 30,
        },
        {
            key: 'cancel',
            onClick: () => handleClick('cancel'),
            onMouseEnter: () => setSelectedRenewOption(OngoingSubscriptionRenewOptions.CancelCurrentSub),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: '#CF1322',
            },
            icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
            label: <>Cancel Subscription</>,
            visible:
                isCancelSubscriptionEnabled &&
                (subscriptionStatus === SubscriptionStatus.PendingApproval ||
                    subscriptionStatus === SubscriptionStatus.Editing ||
                    subscriptionStatus === SubscriptionStatus.Active),
        },
        {
            key: 'upgrade',
            onClick: () => handleClick('upgrade'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            label: `Subscribe to new Data Product Version ${latestVersiondataProduct?.productVersion}`,
            visible: isUpgradeAvailable && subscriptionStatus === SubscriptionStatus.Active,
        },
    ].filter((item) => item.visible);
    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DFSubscriptionSidebarStatus,
        },
        {
            component: DFSubscriptionAccessTime,
        },
        {
            component: DFSubscriptionSideBarProperties,
            properties: 'aide',
        },
        {
            component: DFSubscriptionSideBarProperties,
            properties: 'rg',
        },
        {
            component: DFSubscriptionSideBarProperties,
            properties: 'dag',
        },
        {
            component: DFSubscriptionAdmins,
        },
        {
            component: DFSubscriptionBS,
        },
    ];
    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    const upgradeAlertConditions =
        isAdmin &&
        isUpgradeAvailable &&
        !alertDismissed &&
        !upgradeNotAllowed &&
        subscriptionStatus === SubscriptionStatus.Active &&
        isInstanceAvaliable;

    const SubscriptionExpiringAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            This subscription is expiring.{' '}
                            <span
                                onClick={() => setRenewOngoingModalVisible(true)}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                Show Options.
                            </span>
                        </>
                    }
                    closable
                    showIcon
                    type="warning"
                />
            </div>
        );
    };

    const SubscriptionExpiredAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            This subscription has expired.{' '}
                            <span
                                onClick={() => setRenewOngoingModalVisible(true)}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                Show Options.
                            </span>
                        </>
                    }
                    closable
                    showIcon
                    type="error"
                />
            </div>
        );
    };

    const SubscriptionExpiredGraceAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            This subscription has expired. If access to the data is still necessary, a new subscription
                            will need to be submitted
                        </>
                    }
                    closable
                    showIcon
                    type="error"
                />
            </div>
        );
    };

    const ProductUpgradeAlertBox = () => {
        return (
            <div className="product-upgrade-alert">
                <div className="left-alert-content">
                    <img src={AlertBlueIcon} alt="alert" />
                    <span>
                        New Version {latestVersiondataProduct?.productVersion} of Data Product{' '}
                        <Link
                            to={entityRegistry.getEntityUrl(
                                EntityType.DataProduct,
                                dfSubscription?.dataProductUrn || '',
                            )}
                            target="_blank"
                            className="content-link"
                            style={{ color: '#0066F5' }}
                        >
                            {dfSubscription?.dataProductName}
                        </Link>{' '}
                        has been detected.
                    </span>
                </div>
                <div className="right-alert-content">
                    <Button
                        className="alert-button-dismiss"
                        onClick={() => {
                            setAlertDismissed(true);
                        }}
                    >
                        Dismiss
                    </Button>
                    <Button
                        className="alert-button-subscribe"
                        onClick={() => {
                            if (pendingExtensions && pendingExtensions.length > 0) {
                                setExtendErrorInfo(
                                    'This subscription has an extension pending. A decision will need to be granted on the pending extension before an upgrade can be requested or you can chose to cancel the pending extension. The access timeline can be extended in the upgrade request.',
                                );
                                setModalTitle('Extension pending');
                                setExtendErrorModalVisible(true);

                            } else {
                                setUpgradeModalVisible(true);
                            }
                        }}
                    >
                        Subscribe
                    </Button>
                </div>
            </div>
        );
    };

    const AccessDetails = (): JSX.Element => {
        // check if access provisioning is enabled AND if subscription provisioning is successful
        // if true, check if PI is subscription level provisioning as true, if true, check if subscription user provisioning is successful
        // if false, check if identity user provisioning is successful
        const isAccessProvisioningSuccess =
            isAccessProvisioningEnabled && isProvisioningSuccess ?
                subscriptionLevelProvisioning ?
                    isSubscriptionUserProvisioningSuccess :
                    isUserProvisioningSuccess : true;

        return isViewer && isSubscriptionActive && isAccessProvisioningSuccess ? (
            <div>
                <div style={{ fontSize: '14px' }}>
                    <br />
                    {!isAccessProvisioningEnabled && <AccessInstructionsWithoutProvisioning />}
                    {isAccessProvisioningEnabled && (
                        <>
                            <PlatformGeneralDetails
                                platformName={platformName}
                                platformInstanceName={platformInstanceName}
                            />
                            <CredentialDetails
                                platformName={platformName}
                                accessDetails={accessDetails || []}
                                customProperties={customProperties}
                                additionalProps={{ secureBackedSubscriptionRoles }}
                            />
                            <ConnectionInformation
                                platformName={platformName}
                                platformInstanceName={platformInstanceName}
                                kafkaContainer={containers}
                                columns={columns}
                            />
                        </>
                    )}
                </div>
            </div>
        ) : (
            <div className="no-access-info">
                You must have an active viewer role in the Access Group tied to this subscription to be granted access
                to the data product. If you have an active viewer role, you will receive email communication when access
                has been provisioned.
            </div>
        );
    };

    const tabs: EntityTab[] = [
        {
            name: DfSubscriptionTabType.Summary,
            tabRoute: 'summary',
            component: SubscriptionSummary,
            properties: {
                profilePage: true,
            },
        },
        {
            name: DfSubscriptionTabType.Approvals,
            tabRoute: 'approvals',
            component: SubscriptionApprovalsTab,
        },
        {
            name: DfSubscriptionTabType.Access_Details,
            tabRoute: 'accessDetails',
            component: AccessDetails,
        },
        {
            name: DfSubscriptionTabType.Access_Group,
            tabRoute: 'accessGroup',
            component: AccessGroupManager,
            properties: {
                hideAdd: true,
                dataAccessGroupName: dataAccessGroupName || '',
                resourceGroupId: identityUrn?.split(':').pop() || '',
                aideId: (dfSubscription?.askID && JSON.parse(dfSubscription?.askID)?.name) || '',
                applicationName: appName || '',
                dataAccessGroupId: dataAccessGroupId || '',
                resourceGroupAlias,
                hcdpIdentityData: data?.dfSubscription?.hcdpIdentity,
                mode: AccessGroupManagerMode.ReadOnly,
                loading,
                existingSubscriptions: data?.dfSubscription,
                profilePage: true,
            },
        },
    ];
    const tabsWithDefaults = tabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));
    const useHCPRoutedTab = useDataAssetRoutedTab(tabsWithDefaults);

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
            history[method](getDFSubscriptionPath(urn, entityRegistry, tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    return (
        <>
            {!loading && (error || data?.dfSubscription?.exists === false) && (
                <HandleFailedEntityLoad error={error} exists={false} entityType="Subscription" />
            )}
            {!error && !loading && data?.dfSubscription?.exists === true && (
                <EntityContext.Provider
                    value={{
                        urn,
                        entityType: EntityType.DfSubscription,
                        entityData: subEntityData,
                        baseEntity: data,
                        loading,
                        dataNotCombinedWithSiblings: data,
                        updateEntity: () => Promise.resolve({}),
                        routeToTab,
                        refetch: subRefetch,
                        lineage: undefined,
                    }}
                >
                    <Spin spinning={loading || loadingDpDatasets}>
                        {showBrowseBar && <EntityProfileNavBar urn={urn} entityType={entityType} />}
                        <ContentContainer>
                            <HeaderAndTabs>
                                <HeaderAndTabsFlex>
                                    <Header>
                                        {expiringOngoingAlertCondition && <SubscriptionExpiringAlertBox />}
                                        {expiredOngoingAlertCondition && <SubscriptionExpiredAlertBox />}
                                        {expiredGraceOngoingAlertCondition && <SubscriptionExpiredGraceAlertBox />}
                                        {upgradeAlertConditions && <ProductUpgradeAlertBox />}
                                        <div className="top-menu">
                                            <DFSubscriptionHeader dfSubscription={data?.dfSubscription} />
                                            {(isAdmin ||
                                                (isCreatedByUser &&
                                                    subscriptionStatus === SubscriptionStatus.Editing)) &&
                                                actionsMenu.length > 0 && (
                                                    <Dropdown menu={{ items: actionsMenu }} className="df-dropdown">
                                                        <Button type="link">
                                                            <MoreOutlined
                                                                style={{
                                                                    color: '#000000',
                                                                    paddingLeft: '40px',
                                                                    fontSize: '24px',
                                                                }}
                                                            />
                                                        </Button>
                                                    </Dropdown>
                                                )}
                                        </div>
                                        <EntityTabs tabs={tabsWithDefaults} selectedTab={useHCPRoutedTab} />
                                    </Header>
                                    <TabContent>
                                        {useHCPRoutedTab && (
                                            <useHCPRoutedTab.component properties={useHCPRoutedTab.properties} />
                                        )}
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
                    </Spin>
                    <TerminationModal
                        modalTitle={modalTitle}
                        type={modalType}
                        modalOkText={modalOkText}
                        modalCancelText={modalCancelText}
                        modalVisible={isTerminationModalVisible}
                        hidden={false}
                        subscription={modalSubscription}
                        key={curTimeKey}
                        onModalSubmit={onSubmit}
                    />
                    <Modal
                        visible={isExtendErrorModalVisible}
                        keyboard
                        closable
                        onCancel={() => setExtendErrorModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={null}
                        className="platform-instance-modal"
                    >
                        <h1>
                            <div className="platform-instance-modal-header-block">
                                <img
                                    src={ExclamationCircleRed}
                                    style={{ height: '22px', width: '22px' }}
                                    alt="content"
                                    className="exclamationCircleImg"
                                />
                                <span className="platform-instance-modal-heading">Error</span>
                            </div>
                        </h1>
                        <div>
                            <span className="platform-instance-text">{extendErrorModalInfo}</span>
                        </div>
                        <div>
                            <Button
                                className="platform-modal-primary-btn"
                                onClick={() => setExtendErrorModalVisible(false)}
                                size="large"
                            >
                                <span className="platform-modal-primary-btn-text">OK</span>
                            </Button>
                        </div>
                    </Modal>
                    <Modal
                        visible={showPlatformInstanceErrorModal}
                        open={showPlatformInstanceErrorModal}
                        okButtonProps={{ hidden: true }}
                        closable={false}
                        footer={null}
                        className="platform-instance-modal"
                    >
                        <h1>
                            <div className="platform-instance-modal-header-block">
                                <img
                                    src={ExclamationCircleRed}
                                    style={{ height: '22px', width: '22px' }}
                                    alt="content"
                                    className="exclamationCircleImg"
                                />
                                <span className="platform-instance-modal-heading">Error</span>
                            </div>
                        </h1>
                        <div>
                            <span className="platform-instance-text">
                                Your subscription is not on the platform/platform instance of the most recent product
                                version. You cannot upgrade your current subscription; a new subscription would be
                                required.
                            </span>
                        </div>
                        <Button
                            className="platform-modal-primary-btn"
                            onClick={() => setShowPlatformInstanceErrorModal(false)}
                            size="large"
                        >
                            <span className="platform-modal-primary-btn-text">OK</span>
                        </Button>
                    </Modal>
                    <Modal
                        title={`Subscribe to ${dfSubscription?.dataProductName} ${latestVersiondataProduct?.productVersion}`}
                        open={upgradeModalVisible}
                        keyboard
                        closable
                        onCancel={() => setUpgradeModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={[
                            <Button
                                key="cancel"
                                className="footer-button-cancel"
                                onClick={() => setUpgradeModalVisible(false)}
                            >
                                Cancel
                            </Button>,
                            <Button
                                key="proceed"
                                className="footer-button-proceed"
                                onClick={() => handleClick('upgrade')}
                            >
                                Proceed
                            </Button>,
                        ]}
                        className="subscription-upgrade-modal"
                    >
                        <Radio.Group onChange={handleRadioChange} value={selectedUpgradeOption}>
                            <Radio value="upgrade-current" style={{ minHeight: '75px' }}>
                                <strong>Upgrade Current Subscription</strong>
                                <p>
                                    Choose this option if subscription details remain the same.
                                    <br />
                                    You will have the ability to request new data access time line.
                                </p>
                            </Radio>
                            <Radio value="submit-new">
                                <strong>Submit a new related subscription</strong>
                                <p>
                                    Choose this option if the new data will force a change to any of your subscription
                                    details. This includes:
                                    <ul style={{ listStyleType: 'disc' }}>
                                        <li>Business Serving</li>
                                        <li>Business Sponsor</li>
                                        <li>Business Reason</li>
                                        <li>Data Usage (Data Activity, Access Details, Intended Use etc.)</li>
                                    </ul>
                                    This option creates a new subscription for your Data Access Group that will be
                                    related to your original subscription, for expedited review.
                                    <br />
                                    Your original subscription details will be prefilled in a new form.
                                </p>
                            </Radio>
                        </Radio.Group>
                    </Modal>

                    <Modal
                        title="Ongoing subscription ending"
                        open={renewOngoingModalVisible}
                        keyboard
                        closable
                        onCancel={() => setRenewOngoingModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    key="cancel"
                                    className="footer-button-cancel"
                                    onClick={() => setRenewOngoingModalVisible(false)}
                                >
                                    Cancel
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    key="proceed"
                                    className="footer-button-proceed"
                                    onClick={() => handleClick('renew-ongoing-subscription')}
                                >
                                    Proceed
                                </NewStyledButton>
                            </div>
                        }
                        className="ongoing-subscription-ending-modal"
                    >
                        <Radio.Group onChange={handleRadioChangeForRenew} value={selectedRenewOption}>
                            <Radio value={OngoingSubscriptionRenewOptions.AnnualRenew} style={{ minHeight: '70px' }}>
                                <strong>Annual Renewal</strong>
                                <p>Choose this option if ongoing access to this data is still neccssary.</p>
                            </Radio>
                            <Radio value={OngoingSubscriptionRenewOptions.SubmitNew} style={{ minHeight: '135px' }}>
                                <strong>Submit a new subscription</strong>
                                <p>
                                    Choose this option if ongoing access to this data is necessary but the intended use
                                    of the data has changed. The new subscription form will be filled in automatically
                                    with the data from this subscription, and you will have the ability to make edits as
                                    needed.
                                </p>
                            </Radio>
                            {subscriptionStatus === SubscriptionStatus.Active && (
                                <Radio
                                    value={OngoingSubscriptionRenewOptions.CancelCurrentSub}
                                    style={{ minHeight: '75px' }}
                                >
                                    <strong>Cancellation</strong>
                                    <p>Chose this option if ongoing access to this data is no longer necessary.</p>
                                </Radio>
                            )}
                        </Radio.Group>
                    </Modal>

                    <Modal
                        title="Subscription Annual Renewal"
                        open={attestationRenewalModalVisible}
                        keyboard
                        closable
                        onCancel={() => setAttestationRenewalModalVisible(false)}
                        okButtonProps={{ hidden: true }}
                        cancelButtonProps={{ hidden: true }}
                        footer={
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    key="proceed"
                                    className="footer-button-proceed"
                                    onClick={() => {
                                        renewAttestation();
                                    }}
                                >
                                    Submit
                                </NewStyledButton>
                            </div>
                        }
                        className="ongoing-subscription-attestation-renewal-modal"
                    >
                        <>
                            <div style={{ paddingBottom: '20px' }}>
                                <strong>Intended Use</strong>
                            </div>

                            <div className="summary-table-subscription">
                                <Row className="grey-header">
                                    <Col span={7}>Section</Col>
                                    <Col>Value</Col>
                                </Row>
                                <Row className="input-review-row">
                                    <EditorReviewPage
                                        consolidatedValue={dfSubscription?.description as string}
                                        itemProps={[
                                            { title: 'Background' },
                                            { title: 'Business Purpose' },
                                            { title: 'Business Value' },
                                            { title: 'Data Segmentation/Filtering' },
                                        ]}
                                        readOnly={true}
                                    />
                                </Row>
                            </div>

                            <div style={{ paddingBottom: '20px', paddingTop: '30px' }}>
                                <strong>Attestation</strong>
                            </div>
                            <div>
                                <Checkbox
                                    checked={firstAttestation}
                                    onChange={(value) => setFirstAttestation(value?.target?.checked as boolean)}
                                >
                                    <p
                                        className="attestation-text-subscription-renew"
                                        style={{ borderBottom: 'none', paddingBottom: '0px' }}
                                    >
                                        I attest the viewers in my Access Group will continue use the Data Product for
                                        the purposes described in this subscription and any adjustments to the intended
                                        use will require a new subscription through the Data Catalog. Viewers of my
                                        Access Group will purge or destroy any copy(ies) of the Data Product, including
                                        derivations thereof, at the subscription end date. I further attest that I will
                                        not enable access or secondary use of the Data Product outside the viewers
                                        within my access group. I understand that any unapproved use of this
                                        subscription will be subject to company discipline consistent with applicable
                                        policies
                                    </p>
                                </Checkbox>
                            </div>
                            <div>
                                <Checkbox
                                    checked={secondAttestation}
                                    onChange={(value) => setSecondAttestation(value?.target?.checked as boolean)}
                                >
                                    <p
                                        className="attestation-text-subscription-renew"
                                        style={{ borderBottom: 'none', paddingBottom: '0px' }}
                                    >
                                        I continue to be authorized to incur chargebacks to my application resource
                                        group and GL related to this data product subscription.
                                    </p>
                                </Checkbox>
                            </div>
                        </>
                    </Modal>
                </EntityContext.Provider>
            )}
        </>
    );
}
