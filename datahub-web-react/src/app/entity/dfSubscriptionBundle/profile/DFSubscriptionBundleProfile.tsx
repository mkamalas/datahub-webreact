import {
    ArrowUpOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    MoreOutlined,
    PlusSquareOutlined,
    RedoOutlined,
    EditOutlined,
    ExclamationCircleOutlined,
} from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import { Alert, Button, Checkbox, Col, Dropdown, Input, MenuProps, Modal, Radio, Row, Spin, message } from 'antd';
import moment from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import {
    useGetDfSubscriptionBundleQuery,
} from '../../../../graphql/dfSubscriptionBundle.generated';
import DPIcon from '../../../../images/dataProduct.svg?react';
import { DfSubscriptionBundle, EntityType, SubscriptionStatus, DfSubscriptionUpdateInput, TaskGroupType, TaskGroupDecision } from '../../../../types.generated';
import { useUserContext } from '../../../context/useUserContext';
import { AccessGroupManager, AccessGroupManagerMode } from '../../../dataforge/dataUsageRights/AccessGroupManager';
import { DataUsageRights } from '../../../dataforge/dataUsageRights/DataUsageRightsContext';
import { queryResultToDataUsageRights } from '../../../dataforge/dataUsageRights/DataUsageRightsPage';
import { EditorReviewPage } from '../../../shared/EditorReviewPage';
import { NewStyledButton } from '../../../shared/styleUtils';
import useEntityRegistry from '../../../useEntityRegistry';
import AssociatedProductsTab from '../../dataforge/profile/AssociatedProductsTab';
import DFSubscriptionBundleAdmins from './DFSubscriptionBundleAdmins';
import DFSubscriptionBundleBS from './DFSubscriptionBundleBS';
import {calculateEndDate, OngoingSubscriptionRenewOptions} from '../../dataforge/profile/DFSubscriptionProfile';
import DFSubscriptionBundleSideBarProperties from './DFSubscriptionBundleSideBarProperties';
import SubscriptionHistoryTab from '../../dataforge/profile/SubscriptionHistoryTab';
import EntityContext from '../../shared/EntityContext';
import { ANTD_GRAY } from '../../shared/constants';
import { Link } from 'react-router-dom';
import { EntityTabs } from '../../shared/containers/profile/header/EntityTabs';
import { EntityProfileNavBar } from '../../shared/containers/profile/nav/EntityProfileNavBar';
import { EntitySidebar } from '../../shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '../../shared/containers/profile/sidebar/ProfileSidebarResizer';
import {
    getDFSubscriptionBundlePath,
    getDataForEntityType,
    useDataAssetRoutedTab,
} from '../../shared/containers/profile/utils';
import { EntitySidebarSection, EntityTab } from '../../shared/types';
import BundledProfileSubscriptionSummary from '../../../dataforge/productRegistration/approval/BundledProfileSubscriptionSummary';
import DFSubscriptionBundleHeader from './DFSubscriptionBundleHeader';
import {
    useRenewDfSubscriptionBundleMutation,
    useUpdateDfSubscriptionBundleMutation
} from "@graphql/dfSubscription.generated";
import {useCancelSubscriptionRequestMutation} from "@graphql/mutations.generated";
import { urlEncodeUrn } from '../../shared/utils';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import { HandleFailedEntityLoad, isMemberActive } from '../../../dataforge/shared';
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

const ListWithBullets = styled.ul`
    list-style-type: disc;
    padding-left: 22px;
    li::before {
        font-weight: bold;
        margin-right: 6px;
        color: inherit;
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
    margin-top: 20px;
`;

const StyledText = styled.div`
    color: var(--character-primary-85, rgba(0, 0, 0, 0.85));
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px; /* 157.143% */
    padding-bottom: 8px;
`;

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DFSubscriptionBundleTabType {
    Data_Products = 'Data Products',
    Summary = 'Subscription Summary',
    Access_Group = 'Access Group',
    //History = 'History',
}

const DFSubscriptionBundleProfile = ({ urn }: { urn: string }) => {
    const { loading, error, data, refetch } = useGetDfSubscriptionBundleQuery({
        variables: { urn },
        skip: !urn,
    });

    const history = useHistory();
    const user = useGetAuthenticatedUser();
    const [isActionsErrorModalVisible, setActionsErrorModalVisible] = useState(false);
    const [actionsErrorInfo, setActionsErrorInfo] = useState('');
    const [actionsErrorTitle, setActionsErrorTitle] = useState('');
    const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
    const [showPlatformInstanceErrorModal, setShowPlatformInstanceErrorModal] = useState(false);
    const [selectedUpgradeOption, setSelectedUpgradeOption] = useState(null);
    const entityRegistry = useEntityRegistry();
    const entityType = EntityType.DfSubscription;
    const isBrowsable = entityRegistry.getBrowseEntityTypes().includes(entityType);
    const showBrowseBar = isBrowsable;
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);
    const userContext = useUserContext();
    const { platformPrivileges } = userContext;
    const enableBundleSubFlag = (platformPrivileges && platformPrivileges.enableBundledSubcription) || false;

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DFSubscriptionBundleSideBarProperties,
            properties: 'aide',
        },
        {
            component: DFSubscriptionBundleSideBarProperties,
            properties: 'rg',
        },
        {
            component: DFSubscriptionBundleSideBarProperties,
            properties: 'dag',
        },
        {
            component: DFSubscriptionBundleAdmins,
        },
        {
            component: DFSubscriptionBundleBS,
        },
    ];
    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    const dfSubscription = useMemo<DataUsageRights | undefined>(() => {
        if (loading || !data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0]) {
            return undefined;
        }
        return queryResultToDataUsageRights(
            data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0]?.dfSubscriptionGovernsDUR?.dataUsageRights,
            data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0],
            data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0]?.attachments,
            entityRegistry,
        );
    }, [loading, data]);

    const resourceGroupAlias =
        dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup).resourceGroupAlias;
    const dataAccessGroupName = dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).name;
    const dataAccessGroupId =
        dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).dataAccessGroupId;
    const identityUrn = `urn:li:hcdpIdentity:${
        dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup).dataAccessGroupId
    }`;
    const appID = (dfSubscription?.askID && JSON.parse(dfSubscription?.askID)?.name) || '';
    const appName =
        dfSubscription?.askID &&
        (JSON.parse(dfSubscription?.askID)?.properties?.description ||
            JSON.parse(dfSubscription?.askID)?.properties?.name ||
            appID);

    const tabs: EntityTab[] = [
        {
            name: DFSubscriptionBundleTabType.Data_Products,
            tabRoute: 'dataProducts',
            component: AssociatedProductsTab as any,
            properties: {
                entityData: data?.dfSubscriptionBundle as DfSubscriptionBundle,
                loading,
            },
        },
        {
            name: DFSubscriptionBundleTabType.Summary,
            tabRoute: 'summary',
            component: BundledProfileSubscriptionSummary as any,
            properties: {
                profilePage: true,
            },
        },
        {
            name: DFSubscriptionBundleTabType.Access_Group,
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
                hcdpIdentityData: data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0]?.hcdpIdentity,
                mode: AccessGroupManagerMode.ReadOnly,
                loading,
                existingSubscriptions: data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0],
                profilePage: true,
            },
        },
        {
            name: DFSubscriptionBundleTabType.History,
            tabRoute: 'history',
            component: SubscriptionHistoryTab,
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
            history[method](getDFSubscriptionBundlePath(urn, entityRegistry, tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    const currentDate = moment();

    const isAdmin = data?.dfSubscriptionBundle?.commonProperties?.hcdpIdentity?.members
        ?.filter((member) => member?.role === 'ADMIN' && isMemberActive(member))
        ?.map((member) => member?.user?.urn)
        ?.includes(user?.corpUser?.urn);

    const isCreatedByUser = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.createdBy === user?.corpUser?.urn &&
            result?.dfSubscriptionMVP?.status !== SubscriptionStatus.Editing,
    );

    const childSubscriptions = data?.dfSubscriptionBundle?.info?.associatedSubscriptions || [];
    const upgradeTaskGroup = data?.dfSubscriptionBundle?.taskGroups?.relationships
            ?.filter((taskGroupBundle) => (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeRequest ||
                                         taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) && 
                                         taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
            ?.slice(-1)[0]?.entity?.urn;
    const upgradeExtensionTaskGroup = data?.dfSubscriptionBundle?.taskGroups?.relationships
        ?.filter((taskGroupBundle) => (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) &&
            taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
        ?.slice(-1)[0]?.entity?.urn;
    const extensionTaskGroup = data?.dfSubscriptionBundle?.taskGroups?.relationships
            ?.filter((taskGroupBundle) => taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionExtensionRequest &&
                                          taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
            ?.slice(-1)[0]?.entity?.urn;
    const pendingTaskGroup = data?.dfSubscriptionBundle?.taskGroups?.relationships
        ?.filter(
            (taskGroupBundle) =>
                (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionBundleModification ||
                    taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionRequest) &&
                taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending,
        )
        ?.slice(-1)[0]?.entity?.urn;
    const hasUpgradeRequest = !!upgradeTaskGroup;
    const hasExtensionRequest = !hasUpgradeRequest && !!extensionTaskGroup;
    const hasAdditionRequest = childSubscriptions?.filter((sub) => sub?.dfSubscriptionMVP?.status === 'PENDING_APPROVAL')?.length > 0 ;
    const hasPendingApproval =
        childSubscriptions?.filter((sub) => sub?.dfSubscriptionMVP?.status === 'PENDING_APPROVAL')?.length > 0 ||
        hasUpgradeRequest ||
        hasExtensionRequest ||
        hasAdditionRequest ||
        false;
    const canEditBundle = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing ||
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval,
    ) && !data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) => 
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active || 
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired,
    );

    const canCancelSubscriptions = childSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active ||
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval ||
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing,
    );

    const canEditUpgradeBundle = hasUpgradeRequest && data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active || result?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired
    );

    const canEditExtensionBundle = !canEditUpgradeBundle && hasExtensionRequest && data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active || result?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired
    );

    const canEditAdditionBundle = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) => result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval,
    ) && data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) => 
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active || 
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired,
    );

    const canExtend = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some((result) => {
        const endDate = moment(result?.dfSubscriptionMVP?.endDate).format('MM/DD/YY');
        const endDateMoment = moment(endDate, 'MM/DD/YY');
        const differenceInDays = endDateMoment.diff(currentDate, 'days');
        return (
            (result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active ||
                result?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired) &&
            data?.dfSubscriptionBundle?.commonProperties?.dataUsageRights?.project?.lifeCycle !== 'Ongoing' &&
            differenceInDays >= -30 &&
            differenceInDays <= 30
        );
    });

    const canUpgrade = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) =>
            result?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.latestVersion != true &&
            result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active,
    );

    const canAddProducts = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
        (result) => result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active,
    );

    const expiringOngoingSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Active &&
                sub?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle === 'Ongoing' &&
                endDateDiff < 30 &&
                endDateDiff >= 0
            );
        }) || [];
    
    const expiringExtendableSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Active &&
                sub?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle !== 'Ongoing' &&
                endDateDiff < 30 &&
                endDateDiff >= 0
            );
        }) || [];

    const expiredExtendableSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired &&
                sub?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle !== 'Ongoing' &&
                endDateDiff > -30 &&
                endDateDiff < 0
            );
        }) || [];

    const expiredOngoingSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired &&
                sub?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle === 'Ongoing' &&
                endDateDiff > -30 &&
                endDateDiff < 0
            );
        }) || [];

    const expiredGracePeriodSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired &&
                endDateDiff < -30
            );
        }) || [];

    const expiredGracePeriodOngoingSubscriptions =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.filter((sub) => {
            const endDateDiff = moment(sub?.dfSubscriptionMVP?.endDate).diff(currentDate, 'days');
            return (
                sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Expired &&
                sub?.dfSubscriptionGovernsDUR?.dataUsageRights?.project?.lifeCycle === 'Ongoing' &&
                endDateDiff < -30
            );
        }) || [];

    const activeSubscriptionExists =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.some(
            (result) => result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active,
        );

    const expiringOngoingAlertCondition = expiringOngoingSubscriptions.length > 0;
    const expiredOngoingAlertCondition = expiredOngoingSubscriptions.length > 0;
    const expiredGraceAlertCondition = expiredGracePeriodSubscriptions.length > 0 && activeSubscriptionExists;
    const expiredGraceAlertInactiveCondition =
        expiredGracePeriodSubscriptions.length > 0 && !activeSubscriptionExists;

    const expiringExtendableAlertCondition = expiringExtendableSubscriptions.length > 0;
    const expiredExtendableAlertCondition = expiredExtendableSubscriptions.length > 0;
    
    const [ongoingSubscriptionEnding, setOngoingSubscriptionEnding] = useState<boolean>(false);
    const [attestationRenewalModalVisible, setAttestationRenewalModalVisible] = useState<boolean>(false);
    const [cancelSubsModalVisible, setCancelSubsModalVisible] = useState<boolean>(false);
    const [cancelUpgradeSubsModalVisible, setCancelUpgradeSubsModalVisible] = useState<boolean>(false);
    const [cancelExtensionSubsModalVisible, setCancelExtensionSubsModalVisible] = useState<boolean>(false);
    const [renewOngoingModalVisible, setRenewOngoingModalVisible] = useState<boolean>(false);
    const [selectedRenewOption, setSelectedRenewOption] = useState<OngoingSubscriptionRenewOptions | null>(null);

    const [uniqueProducts, setUniqueProducts] = useState<any>(null);
    
    const handleRadioChange = (e) => {
        setSelectedUpgradeOption(e.target.value);
    };
    const handleRadioChangeForRenew = (e) => {
        setSelectedRenewOption(e.target.value);
    };

    const [selectedCancelSubscription, setSelectedCancelSubscription] = useState([]);
    const [cancelationReason, setCancelationReason] = useState('');
    const handleMultipleCheckboxChange = (checkedValues) => {
        setSelectedCancelSubscription(checkedValues);
    };

    const [selectedOngoingSubscriptionEnding, setSelectedOngoingSubscriptionEnding] = useState([]);
    const totalOngoingCheckboxes = selectedOngoingSubscriptionEnding.length;
    const totalOngoingCheckboxesClicked = uniqueProducts?.filter((product) => product?.expiring || product?.expired)?.length || 0;
    const handleMultipleCheckboxChangeForOngoingAttest = (checkedValues) => {
        setSelectedOngoingSubscriptionEnding(checkedValues);
    }

    const bundleName = data?.dfSubscriptionBundle?.info?.name;

    useEffect(() => {
        const uniqueTableData: any = [];
        const dataProductNameSet = new Set();
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.forEach((result, index) => {
            const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
            const platform =
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                '';
            const instance =
                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform.properties?.displayName ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                '';
            const rowData = {
                key: index,
                productUrn: product?.urn,
                subscriptionUrn: result?.urn,
                expiring: expiringOngoingSubscriptions.some((sub) => sub?.urn === result?.urn),
                expired: expiredOngoingSubscriptions.some((sub) => sub?.urn === result?.urn),
                isExtension:
                    result?.dfSubscriptionExtensions?.extensions?.some((ext) => ext?.status === 'PENDING_APPROVAL') ||
                    false,
                isUpgrade:
                    result?.dfSubscriptionUpgrades?.upgrades?.some((upg) => upg?.status === 'PENDING_APPROVAL') ||
                    false,
                isExtendFromUpgrade: result?.dfSubscriptionUpgrades?.upgrades?.some(
                    (upg) =>
                        ((upg?.accomplishments?.trim()?.length  ?? 0) > 0 &&
                        (upg?.extensionDescription?.trim()?.length ?? 0)> 0 &&
                        (upg?.risksAssociated?.trim()?.length ?? 0) > 0) || false,
                ),
                expiredGracePeriod: expiredGracePeriodOngoingSubscriptions.some((sub) => sub?.urn === result?.urn),
                dataProductName: `${product?.name} ${product?.properties?.productVersion}`,
                platformInstance: `${platform} - ${instance}`,
                isPendingOrActive:
                    result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active ||
                    result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval ||
                    result?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing,
            };
            const unqiueKey = rowData?.dataProductName + rowData?.platformInstance;
            if (!dataProductNameSet.has(unqiueKey)) {
                dataProductNameSet.add(unqiueKey);
                uniqueTableData.push(rowData);
            }
        });
        setUniqueProducts(uniqueTableData);
    }, [data]);

    const handleClick = (handleEvent) => {
        if (handleEvent === 'edit') {
            const prodEditUrl = `/data-forge/dataUsageRights/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-extension') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/extend/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(
                extensionTaskGroup,
            )}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-upgrade') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/upgrade/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(
                upgradeTaskGroup,
            )}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-addition') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/add/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(
                pendingTaskGroup || '',
            )}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'add-products') {
            if (hasPendingApproval){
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
            }
            else{
                const prodEditUrl = `/data-forge/dfSubscriptionBundle/add/${urlEncodeUrn(
                    data?.dfSubscriptionBundle?.urn || '',
                )}`;
                history.push(prodEditUrl);
            }
        } else if (handleEvent === 'renew-ongoing-subscription') {
            if (selectedRenewOption === OngoingSubscriptionRenewOptions.AnnualRenew) {
                setOngoingSubscriptionEnding(true);
            } else if (selectedRenewOption === OngoingSubscriptionRenewOptions.SubmitNew) {
                // TODO: Implement this
            } else if (selectedRenewOption === OngoingSubscriptionRenewOptions.CancelCurrentSub) {
                handleClick('cancel');
            }
            setRenewOngoingModalVisible(false);
            setSelectedRenewOption(null);
        } else if (handleEvent === 'cancel') {
            setCancelSubsModalVisible(true);
        } else if (handleEvent === 'cancel-upgrade') {
            setCancelUpgradeSubsModalVisible(true);
        } else if (handleEvent === 'cancel-extension') {
            setCancelExtensionSubsModalVisible(true);
        } else if (handleEvent === 'upgrade') { 
            if (hasPendingApproval){
                Modal.error({
                    title: 'Subscription has pending approval request',
                    content: (
                        <>
                            {
                                'The subscription selected has a pending approval request. A decision must be made before an upgrade can be requested '
                            }
                        </>
                    ),
                    okText: 'Done',
                    icon: <ExclamationCircleOutlined />,
                    style: { minWidth: '600px' },
                });
            } else {
                const prodEditUrl = `/data-forge/dfSubscriptionBundle/upgrade/${urlEncodeUrn(
                    data?.dfSubscriptionBundle?.urn || '',
                )}/new`;
                history.push(prodEditUrl);
            }
        } else if (handleEvent === 'extend') {
            if (hasPendingApproval){
                Modal.error({
                    title: 'Subscription has pending approval request',
                    content: (
                        <>
                            {
                                'The subscription selected has a pending approval request. A decision must be made before an extension can be requested '
                            }
                        </>
                    ),
                    okText: 'Done',
                    icon: <ExclamationCircleOutlined />,
                    style: { minWidth: '600px' },
                });
            } else {
                const prodEditUrl = `/data-forge/dfSubscriptionBundle/extend/${urlEncodeUrn(
                    data?.dfSubscriptionBundle?.urn || '',
                )}/new`;
                history.push(prodEditUrl);
            }
        }
    };

    const [firstAttestation, setFirstAttestation] = useState<boolean>(false);
    const [secondAttestation, setSecondAttestation] = useState<boolean>(false);

    const [renewDfSubscriptionBundle] = useRenewDfSubscriptionBundleMutation();

    const getMaxEndDate = () => {
        const associatedSubscriptions = data?.dfSubscriptionBundle?.info?.associatedSubscriptions || [];
        const selectedUrns = new Set<string>(selectedOngoingSubscriptionEnding);
    
        const matchingSubscriptions = associatedSubscriptions.filter((subscription) =>
            selectedUrns.has(subscription?.urn)
        );
    
        const maxEndDate = matchingSubscriptions.reduce((maxDate, subscription) => {
            const subscriptionEndDate = moment(subscription?.dfSubscriptionMVP?.endDate);
            return subscriptionEndDate.isAfter(maxDate) ? subscriptionEndDate : maxDate;
        }, moment(0)); 
    
        const currentDate = moment();
        const finalEndDate = moment.max(maxEndDate, currentDate).add(1, 'year');
    
        return finalEndDate.isValid() ? finalEndDate.format('YYYY-MM-DD') : null;
    };

    const renewSubscriptionBundle = async () => {
        const maxEndDate = getMaxEndDate();
        const endDate = calculateEndDate(maxEndDate);
        
        const urns = selectedOngoingSubscriptionEnding.map((subscriptionUrn) => subscriptionUrn); 

         renewDfSubscriptionBundle({
             variables: {
                 urn: data?.dfSubscriptionBundle?.urn as string,
                 endDate,
                 subscriptionRenewalUrns: urns
             },
         })
             .then(({ errors }) => {
                 if (!errors) {
                     message.success('Subscription Renewed!');
                     refetch();
                 }
             })
             .catch((e) => {
                 message.destroy();
                 message.error({
                     content: `Failed to renew subscription: \n ${e.message || ''}`,
                     duration: 3,
                 });
             });
    };

    const renewAttestation = async () => {
        if (firstAttestation && secondAttestation) {
            await renewSubscriptionBundle();
            setAttestationRenewalModalVisible(false);
            setFirstAttestation(false);
            setSecondAttestation(false);
        } else {
            message.error({ content: 'Please accept attestations to renew the subscription', duration: 3 });
        }
    };

    const [updateDfSubscriptionBundle] = useUpdateDfSubscriptionBundleMutation();

    const updateSubscriptionBundle = async () => {
        if (!selectedCancelSubscription || selectedCancelSubscription.length === 0) {
            message.warning('Please select at least one subscription to cancel.');
            return;
        }

        const dfSubscriptionUpdateInputs = selectedCancelSubscription.map((subscriptionUrn) => {
            const subscription = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.find(
                (subscription) => subscription?.urn === subscriptionUrn,
            );

            return {
                name: subscription?.name || '',
                relatedSubscriptionUrn: subscriptionUrn,
                mvpUpdate: {
                    urn: subscriptionUrn,
                    readyForApproval: true,
                    cancelSubscription: true,
                    terminationReason: cancelationReason || '',
                },
            } as DfSubscriptionUpdateInput;
        });

        updateDfSubscriptionBundle({
            variables: {
                urn: data?.dfSubscriptionBundle?.urn as string,
                dfSubscriptionUpdateInputs,
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Subscription(s) canceled!');
                    refetch();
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
        if (selectedCancelSubscription?.length > 0 && cancelationReason) {
            setCancelSubsModalVisible(false);
            await updateSubscriptionBundle();
            setSelectedCancelSubscription([]);
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please select at least one Data Product and add cancellation reason',
                duration: 3,
            });
        }
    };

    const [cancelUpgradeDfSubscriptionBundle] = useCancelSubscriptionRequestMutation();

    const cancelUpgradeSubscriptionBundle = async () => {
        cancelUpgradeDfSubscriptionBundle({
            variables: {
                input: {
                    reason: cancelationReason || '',
                    rootTaskGroupUrn: upgradeTaskGroup,
                    subscriptionUrn: '',
                    taskGroupType: 'SUBSCRIPTION_UPGRADE_REQUEST',
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Subscription(s) canceled!');
                    refetch();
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

    const cancelUpgradeSelectedSubscriptions = async () => {
        if (cancelationReason) {
            setCancelUpgradeSubsModalVisible(false);
            await cancelUpgradeSubscriptionBundle();
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please add upgrade cancellation reason',
                duration: 3,
            });
        }
    };

    const [cancelExtensionDfSubscriptionBundle] = useCancelSubscriptionRequestMutation();

    const cancelExtensionSubscriptionBundle = async () => {


        cancelExtensionDfSubscriptionBundle({
            variables: {
                input: {
                    reason: cancelationReason || '',
                    rootTaskGroupUrn: extensionTaskGroup,
                    subscriptionUrn: '',
                    taskGroupType: 'SUBSCRIPTION_EXTENSION_REQUEST',
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Subscription(s) canceled!');
                    refetch();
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

    const cancelExtensionSelectedSubscriptions = async () => {
        if (cancelationReason) {
            setCancelExtensionSubsModalVisible(false);
            await cancelExtensionSubscriptionBundle();
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please add extension cancellation reason',
                duration: 3,
            });
        }
    };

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
            visible: canEditBundle,
        },
        {
            key: 'edit-upgrade',
            onClick: () => handleClick('edit-upgrade'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <EditOutlined style={{ fontSize: '16px' }} />,
            label: <>Edit Upgrade</>,
            visible: canEditUpgradeBundle,
        },
        {
            key: 'edit-extension',
            onClick: () => handleClick('edit-extension'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <EditOutlined style={{ fontSize: '16px' }} />,
            label: <>Edit Extension</>,
            visible: canEditExtensionBundle,
        },

        {
            key: 'edit-addition',
            onClick: () => handleClick('edit-addition'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: 'black',
            },
            icon: <EditOutlined style={{ fontSize: '16px' }} />,
            label: <>Edit Addition</>,
            visible: canEditAdditionBundle,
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
            visible: false, // This is not supported for MVP - expiringOngoingAlertCondition || expiredOngoingAlertCondition,
        },
        {
            key: 'cancel-upgrade',
            onClick: () => handleClick('cancel-upgrade'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: '#CF1322',
            },
            icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
            label: <>Cancel upgrade request</>,
            visible: hasUpgradeRequest,
        },
        {
            key: 'cancel-extension',
            onClick: () => handleClick('cancel-extension'),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: '#CF1322',
            },
            icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
            label: <>Cancel extension request</>,
            visible: hasExtensionRequest,
        },
        {
            key: 'cancel-access-specific-products',
            onClick: () => handleClick('cancel'),
            onMouseEnter: () => setSelectedRenewOption(OngoingSubscriptionRenewOptions.CancelCurrentSub),
            style: {
                display: 'flex',
                fontSize: '16px',
                alignItems: 'center',
                color: '#CF1322',
            },
            icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
            label: <>Cancel access to specified Data Product(s)</>,
            visible: canCancelSubscriptions,
        },
    ].filter((item) => item.visible);

    const entityData =
        (data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0] &&
            getDataForEntityType({
                data: data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0],
                entityType,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const SubscriptionRequestAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to a data product in this subscription is currently under governance review. See approval{' '}
                            <Link
                                to={`/data-forge/approvals/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(pendingTaskGroup)}`}
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                here.
                            </Link>
                        </>
                    }
                    showIcon
                    type="info"
                />
            </div>
        );
    };

    const SubscriptionExtensionAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            An extension is pending for one or more data products in this subscription. See approval{' '}
                            <Link
                                to={`/data-forge/approvals/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(extensionTaskGroup)}`}
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                here.
                            </Link>
                        </>
                    }
                    showIcon
                    type="info"
                />
            </div>
        );
    };

    const SubscriptionUpgradeAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            An upgrade is pending for one or more data products in this subscription. See approval{' '}
                            <Link
                                to={`/data-forge/approvals/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(upgradeTaskGroup)}`}
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                here.
                            </Link>
                        </>
                    }
                    showIcon
                    type="info"
                />
            </div>
        );
    };

    const SubscriptionAdditionAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            An addition of one or more data products in pending in this subscription. See approval{' '}
                            <Link
                                to={`/data-forge/approvals/${urlEncodeUrn(data?.dfSubscriptionBundle?.urn || '')}/${urlEncodeUrn(pendingTaskGroup)}`}
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                here.
                            </Link>
                        </>
                    }
                    showIcon
                    type="info"
                />
            </div>
        );
    };

    const SubscriptionExtendAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to one or more data products in this subscription is expiring. If continued access is still needed, submit an{' '}
                            <span
                                onClick={() => handleClick('extend')}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                extension request.
                            </span>
                        </>
                    }
                    closable
                    showIcon
                    type="warning"
                />
            </div>
        );
    }

    const SubscriptionExpiredExtendableAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to one more more data products in this subscription has expired. To restore access, submit an{' '}
                            <span
                                onClick={() => handleClick('extend')}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                               extension request.
                            </span>
                        </>
                    }
                    closable
                    showIcon
                    type="warning"
                />
            </div>
        );
    }
    
    const SubscriptionExpiringOngoingAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to one or more data products in this subscription is expiring.{' '}
                            <span
                                onClick={() => setRenewOngoingModalVisible(true)}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                Show options.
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

    const SubscriptionExpiredOngoingAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to one or more data products in this subscription has expired. To restore access for the same intended data use, complete the{' '}
                            <span
                                onClick={() => setRenewOngoingModalVisible(true)}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                renewal form.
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

    const SubscriptionExpiredGraceAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to one or more data products in this subscription has expired, and the grace period for reinstatement has passed. To regain access, submit a new{' '}
                            <span
                                onClick={() => handleClick('add-products')}
                                className="content-link"
                                style={{ color: '#0066F5', cursor: 'pointer' }}
                            >
                                 addition request
                            </span>
                            {' '}within this subscription.
                        </>
                    }
                    closable
                    showIcon
                    type="warning"
                />
            </div>
        );
    };

    const SubscriptionExpiredGraceInactiveAlertBox = () => {
        return (
            <div style={{ paddingBottom: '20px' }}>
                <Alert
                    message={
                        <>
                            Access to all data products within this subscription has expired.
                            To regain access. a new subscription must be created.
                        </>
                    }
                    closable
                    showIcon
                    type="warning"
                />
            </div>
        );
    };

    const dfSubscriptionBundleEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    return (
        <>
            {((!loading && (error || data?.dfSubscriptionBundle?.exists === false)) || !enableBundleSubFlag) && (
                <HandleFailedEntityLoad error={error} exists={false} entityType={entityType} />
            )}
            {!error && !loading && data?.dfSubscriptionBundle?.exists === true && enableBundleSubFlag && (
                <EntityContext.Provider
                    value={{
                        urn: urn,
                        entityType,
                        entityData: dfSubscriptionBundleEntityData,
                        baseEntity: data,
                        loading,
                        dataNotCombinedWithSiblings: data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0],
                        updateEntity: () => Promise.resolve({}),
                        routeToTab,
                        refetch,
                        lineage: undefined,
                    }}
                >
                    <Spin spinning={false}>
                        {showBrowseBar && <EntityProfileNavBar urn={urn} entityType={entityType} />}
                        <ContentContainer>
                            <HeaderAndTabs>
                                <HeaderAndTabsFlex>
                                    <Header>
                                        {hasPendingApproval && canEditBundle && <SubscriptionRequestAlertBox />}
                                        {hasExtensionRequest && <SubscriptionExtensionAlertBox />}
                                        {hasUpgradeRequest && <SubscriptionUpgradeAlertBox />}
                                        {canEditAdditionBundle && <SubscriptionAdditionAlertBox />}
                                        {expiringExtendableAlertCondition && isAdmin && <SubscriptionExtendAlertBox />}
                                        {expiredExtendableAlertCondition && isAdmin && <SubscriptionExpiredExtendableAlertBox />}
                                        {expiringOngoingAlertCondition && isAdmin && <SubscriptionExpiringOngoingAlertBox />}
                                        {expiredOngoingAlertCondition && isAdmin && <SubscriptionExpiredOngoingAlertBox />}
                                        {expiredGraceAlertCondition && isAdmin && <SubscriptionExpiredGraceAlertBox />}
                                        {expiredGraceAlertInactiveCondition && isAdmin && <SubscriptionExpiredGraceInactiveAlertBox />}
                                        <div className="top-menu">
                                            <DFSubscriptionBundleHeader
                                                entityData={data?.dfSubscriptionBundle as DfSubscriptionBundle}
                                                loading={loading}
                                            />
                                            {/* {isAdmin && subscriptionStatus !== SubscriptionStatus.ApprovalDenied && ( */}
                                            {/* TODO: Conditions.. ? */}
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                                <NewStyledButton
                                                    onClick={() => handleClick('extend')}
                                                    isPrimary={false}
                                                    id="subscription-profile-extend"
                                                    baseColor="#0066F5"
                                                    icon={<ClockCircleOutlined />}
                                                    hidden={!canExtend || !isAdmin}
                                                >
                                                    Extend
                                                </NewStyledButton>
                                                <NewStyledButton
                                                    onClick={() => handleClick('upgrade')}
                                                    isPrimary={false}
                                                    id="subscription-profile-upgrade"
                                                    baseColor="#0066F5"
                                                    icon={<ArrowUpOutlined />}
                                                    hidden={!canUpgrade || !isAdmin}
                                                >
                                                    Upgrade
                                                </NewStyledButton>
                                                <NewStyledButton
                                                    onClick={() => handleClick('add-products')}
                                                    isPrimary={false}
                                                    id="subscription-profile-add-products"
                                                    baseColor="#0066F5"
                                                    icon={<Icon component={DPIcon} style={{ color: '#0066F5' }} />}
                                                    hidden={!canAddProducts || !isAdmin}
                                                >
                                                    Add Products
                                                </NewStyledButton>
                                                {(isAdmin || isCreatedByUser) && actionsMenu?.length > 0 && (
                                                    <Dropdown menu={{ items: actionsMenu }} className="df-dropdown">
                                                        <Button type="link">
                                                            <MoreOutlined
                                                                style={{
                                                                    color: '#000000',
                                                                    fontSize: '20px',
                                                                }}
                                                            />
                                                        </Button>
                                                    </Dropdown>
                                                )}
                                            </div>
                                            {/* )} */}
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
                                            id="ongoing-bundle-subscription-cancel"
                                            baseColor="#0066F5"
                                            key="cancel"
                                            className="footer-button-cancel"
                                            onClick={() => setRenewOngoingModalVisible(false)}
                                        >
                                            Cancel
                                        </NewStyledButton>
                                        <NewStyledButton
                                            isPrimary
                                            id="ongoing-bundle-subscription-proceed"
                                            baseColor="#0066F5"
                                            key="proceed"
                                            className="footer-button-proceed"
                                            onClick={() => handleClick('renew-ongoing-subscription')}
                                        >
                                            Proceed
                                        </NewStyledButton>
                                    </div>
                                }
                                className="ongoing-bundled-subscription-ending-modal"
                            >
                                <>
                                    <StyledText>
                                        Access to following Data Product(s) is expiring soon (or have recently expired):
                                        <ul style={{ listStyleType: 'disc', paddingLeft: '22px' }}>
                                            {uniqueProducts
                                                ?.filter((product) => product?.expiring || product?.expired)
                                                .map((product) => (
                                                    <li key={product?.key}>
                                                        {product.dataProductName} - {product.platformInstance}
                                                    </li>
                                                ))}
                                        </ul>
                                    </StyledText>
                                    <Radio.Group onChange={handleRadioChangeForRenew} value={selectedRenewOption}>
                                        <Radio
                                            value={OngoingSubscriptionRenewOptions.AnnualRenew}
                                            style={{ minHeight: '70px' }}
                                        >
                                            <strong>Renew Attestation</strong>
                                            <p>Choose this option if you want to continue using this data.</p>
                                        </Radio>
                                        <Radio
                                            value={OngoingSubscriptionRenewOptions.SubmitNew}
                                            style={{ minHeight: '85px' }}
                                        >
                                            <strong>Submit new subscription (pre-filled)</strong>
                                            <p>
                                                Choose this option if your intended use changed. New subscription will
                                                be pre-filled with data from your current subscription.
                                            </p>
                                        </Radio>
                                        {/* {subscriptionStatus === SubscriptionStatus.Active && ( */}
                                        <Radio
                                            value={OngoingSubscriptionRenewOptions.CancelCurrentSub}
                                            style={{ minHeight: '75px' }}
                                        >
                                            <strong>Cancel access</strong>
                                            <p>
                                                Choose this option if you don't need this data anymore. <br />
                                                In case your Subscription contains several Data Products, you will
                                                choose which ones to cancel.
                                            </p>
                                        </Radio>
                                        {/* )} */}
                                    </Radio.Group>
                                </>
                            </Modal>

                            <Modal
                                title="Ongoing subscription ending"
                                open={ongoingSubscriptionEnding}
                                keyboard
                                closable
                                onCancel={() => {
                                    setOngoingSubscriptionEnding(false);
                                    setSelectedOngoingSubscriptionEnding([]);
                                }}
                                okButtonProps={{ hidden: true }}
                                cancelButtonProps={{ hidden: true }}
                                footer={
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                        <NewStyledButton
                                            isPrimary
                                            id="ongoing-subscription-ending-next"
                                            baseColor="#0066F5"
                                            key="proceed"
                                            className="footer-button-proceed"
                                            disabled={selectedOngoingSubscriptionEnding.length === 0}
                                            onClick={() => {
                                                setOngoingSubscriptionEnding(false)
                                                setAttestationRenewalModalVisible(true)
                                            }}
                                        >
                                            Next
                                        </NewStyledButton>
                                    </div>
                                }
                                className="ongoing-subscription-attestation-ending-modal"
                            >
                                <>
                                    {totalOngoingCheckboxes > 0 &&
                                        totalOngoingCheckboxes < totalOngoingCheckboxesClicked && (
                                            <div style={{ paddingBottom: '20px' }}>
                                                <Alert
                                                    message={
                                                        <>
                                                            Data Product(s) not selected will expire on their scheduled
                                                            end date(s). You can renew or cancel access prior to the
                                                            expiration date within the subscription actions menu.
                                                        </>
                                                    }
                                                    showIcon
                                                    type="info"
                                                />
                                            </div>
                                        )}
                                    <div>
                                        <p>Select Data Product(s) for attestation renewal</p>
                                        <StyledText style={{ marginBottom: '50px' }}>
                                            <Checkbox.Group
                                                onChange={handleMultipleCheckboxChangeForOngoingAttest}
                                                value={selectedOngoingSubscriptionEnding}
                                            >
                                                {uniqueProducts
                                                    ?.filter((product) => product?.expiring || product?.expired)
                                                    ?.map((product) => (
                                                        <>
                                                            <Checkbox value={product?.subscriptionUrn}>
                                                                {product?.dataProductName} - {product?.platformInstance}
                                                            </Checkbox>
                                                            <br />
                                                        </>
                                                    ))}
                                            </Checkbox.Group>
                                        </StyledText>
                                    </div>
                                </>
                            </Modal>

                            <Modal
                                title="Attestation Renewal"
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
                                            id="attestation-renewal-submit"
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
                                                I attest the viewers in my Access Group will continue use the Data
                                                Product for the purposes described in this subscription and any
                                                adjustments to the intended use will require a new subscription through
                                                the Data Catalog. Viewers of my Access Group will purge or destroy any
                                                copy(ies) of the Data Product, including derivations thereof, at the
                                                subscription end date. I further attest that I will not enable access or
                                                secondary use of the Data Product outside the viewers within my access
                                                group. I understand that any unapproved use of this subscription will be
                                                subject to company discipline consistent with applicable policies
                                            </p>
                                        </Checkbox>
                                    </div>
                                    <div>
                                        <Checkbox
                                            checked={secondAttestation}
                                            onChange={(value) =>
                                                setSecondAttestation(value?.target?.checked as boolean)
                                            }
                                        >
                                            <p
                                                className="attestation-text-subscription-renew"
                                                style={{ borderBottom: 'none', paddingBottom: '0px' }}
                                            >
                                                I continue to be authorized to incur chargebacks to my application
                                                resource group and GL related to this data product subscription.
                                            </p>
                                        </Checkbox>
                                    </div>
                                </>
                            </Modal>

                            <Modal
                                title="Access Cancellation"
                                open={cancelSubsModalVisible}
                                keyboard
                                closable
                                onCancel={() => {
                                    setCancelSubsModalVisible(false);
                                    setSelectedCancelSubscription([]);
                                }}
                                okButtonProps={{ hidden: true }}
                                cancelButtonProps={{ hidden: true }}
                                footer={
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                        <NewStyledButton
                                            isPrimary={false}
                                            id="access-cancellation-dont-cancel"
                                            baseColor="#0066F5"
                                            key="proceed"
                                            onClick={() => {
                                                setCancelSubsModalVisible(false);
                                                setSelectedCancelSubscription([]);
                                            }}
                                        >
                                            Don't cancel
                                        </NewStyledButton>
                                        <NewStyledButton
                                            isPrimary
                                            id="access-cancellation-proceed"
                                            baseColor="#cf1322"
                                            key="proceed"
                                            onClick={() => {
                                                cancelSelectedSubscriptions();
                                            }}
                                        >
                                            Cancel Access
                                        </NewStyledButton>
                                    </div>
                                }
                                className="ongoing-bundled-subscription-cancel-modal"
                            >
                                <div>
                                    <StyledText>
                                        You can cancel current access to a Data Product if it's no longer necessary.
                                        Upon cancellation, users in the Access Group assigned a viewer role will no
                                        longer have access to the data.
                                    </StyledText>
                                    <br />
                                    <p>Select Data Product(s) for cancellation</p>
                                    <StyledText>
                                        <Checkbox.Group
                                            onChange={handleMultipleCheckboxChange}
                                            value={selectedCancelSubscription}
                                        >
                                            {uniqueProducts
                                                ?.filter((prod) => prod?.isPendingOrActive)
                                                ?.map((product) => (
                                                    <>
                                                        <Checkbox value={product?.subscriptionUrn}>
                                                            {product?.dataProductName} - {product?.platformInstance}
                                                        </Checkbox>
                                                        <br />
                                                    </>
                                                ))}
                                        </Checkbox.Group>
                                    </StyledText>
                                    <br />
                                    <p>Cancellation reason:</p>
                                    <Input.TextArea
                                        value={cancelationReason}
                                        className="reason-input"
                                        placeholder="Enter the reason here"
                                        onChange={(e) => {
                                            setCancelationReason(e.target.value);
                                        }}
                                    />
                                    <br />
                                    <br />
                                    <StyledText>
                                        Cancelling this access could impact the subscriber's production systems. Please
                                        ensure that appropriate change control mitigation actions are implemented.
                                    </StyledText>
                                </div>
                            </Modal>
                            <Modal
                                title={
                                    <span style={{ display: 'flex', alignItems: 'center', paddingTop: 20 }}>
                                        <ExclamationCircleOutlined
                                            style={{ color: '#faad14', marginRight: 8, fontSize: 22 }}
                                        />
                                        Cancel upgrade
                                    </span>
                                }
                                className="ongoing-bundled-subscription-cancel-modal"
                                open={cancelUpgradeSubsModalVisible}
                                keyboard
                                closable
                                onCancel={() => {
                                    setCancelUpgradeSubsModalVisible(false);
                                }}
                                okButtonProps={{ hidden: true }}
                                cancelButtonProps={{ hidden: true }}
                                footer={
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                        <NewStyledButton
                                            isPrimary={false}
                                            id="cancel-upgrade-dont-cancel"
                                            baseColor="#0066F5"
                                            key="proceed"
                                            onClick={() => {
                                                setCancelUpgradeSubsModalVisible(false);
                                            }}
                                        >
                                            Don't cancel
                                        </NewStyledButton>
                                        <NewStyledButton
                                            isPrimary
                                            id="cancel-upgrade-proceed"
                                            baseColor="#cf1322"
                                            key="proceed"
                                            onClick={() => {
                                                cancelUpgradeSelectedSubscriptions();
                                            }}
                                        >
                                            Cancel Upgrade
                                        </NewStyledButton>
                                    </div>
                                }
                            >
                                <div style={{ paddingLeft: 30 }}>
                                    <StyledText>
                                        Do you want to proceed with canceling the upgrade request for the selected data
                                        product(s) in the
                                        <b> {bundleName}</b> subscription?
                                    </StyledText>
                                    <StyledText>
                                        <StyledText>
                                            <ListWithBullets>
                                                {uniqueProducts
                                                    ?.filter((product) => product.isUpgrade)
                                                    .map((product) => (
                                                        <li key={product?.subscriptionUrn}>
                                                            {product?.dataProductName} - {product?.platformInstance}
                                                        </li>
                                                    ))}
                                            </ListWithBullets>
                                        </StyledText>
                                        {upgradeExtensionTaskGroup && (
                                            <>
                                                NOTE: If your upgrade qualified for automatic approval, this
                                                cancellation does not affect that approval.
                                                <br />
                                                <br />
                                                This will also cancel the extension request for the selected data
                                                product(s).
                                                <br />
                                                <br />
                                                <ListWithBullets>
                                                    {uniqueProducts
                                                        ?.filter((product) => product.isExtendFromUpgrade || product.isExtension)
                                                        .map((product) => (
                                                            <li key={product?.subscriptionUrn}>
                                                                {product?.dataProductName} - {product?.platformInstance}
                                                            </li>
                                                        ))}
                                                </ListWithBullets>
                                            </>
                                        )}
                                    </StyledText>
                                    <p>Upgrade cancellation reason:</p>
                                    <Input.TextArea
                                        value={cancelationReason}
                                        className="reason-input"
                                        placeholder="Enter the reason here"
                                        onChange={(e) => {
                                            setCancelationReason(e.target.value);
                                        }}
                                    />
                                    <br />
                                    <br />
                                    <StyledText>
                                        Your access group will continue to have access to the older version of these
                                        data product(s).
                                    </StyledText>
                                </div>
                            </Modal>
                            <Modal
                                title="Cancel extension"
                                open={cancelExtensionSubsModalVisible}
                                keyboard
                                closable
                                onCancel={() => {
                                    setCancelExtensionSubsModalVisible(false);
                                }}
                                okButtonProps={{ hidden: true }}
                                cancelButtonProps={{ hidden: true }}
                                footer={
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                        <NewStyledButton
                                            isPrimary={false}
                                            id="cancel-extension-dont-cancel"
                                            baseColor="#0066F5"
                                            key="proceed"
                                            onClick={() => {
                                                setCancelExtensionSubsModalVisible(false);
                                            }}
                                        >
                                            Don't Cancel
                                        </NewStyledButton>
                                        <NewStyledButton
                                            isPrimary
                                            id="cancel-extension-proceed"
                                            baseColor="#cf1322"
                                            key="proceed"
                                            onClick={() => {
                                                cancelExtensionSelectedSubscriptions();
                                            }}
                                        >
                                            Cancel Extension
                                        </NewStyledButton>
                                    </div>
                                }
                                className="ongoing-bundled-subscription-cancel-modal"
                            >
                                <div>
                                    <StyledText>
                                        Do you want to proceed with canceling the extension request for the selected
                                        data product(s) in the
                                        <b> {bundleName}</b> subscription?
                                    </StyledText>
                                    <br />
                                    <p>Data Product(s) for cancellation</p>
                                    <StyledText>
                                        <ul>
                                            {uniqueProducts
                                                ?.filter((product) => product.isExtension)
                                                .map((product) => (
                                                    <li key={product?.subscriptionUrn}>
                                                        {product?.dataProductName} - {product?.platformInstance}
                                                    </li>
                                                ))}
                                        </ul>
                                    </StyledText>
                                    <br />
                                    <p>Extension cancellation reason:</p>
                                    <Input.TextArea
                                        value={cancelationReason}
                                        className="reason-input"
                                        placeholder="Enter the reason here"
                                        onChange={(e) => {
                                            setCancelationReason(e.target.value);
                                        }}
                                    />
                                    <br />
                                    <br />
                                    <StyledText>
                                        Your access group will lose access to these data products when the subscription
                                        expires.
                                    </StyledText>
                                </div>
                            </Modal>
                            <Modal
                                title={`Subscribe to a new Data Product Version`}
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
                                            Choose this option if the new data will force a change to any of your
                                            subscription details. This includes:
                                            <ul style={{ listStyleType: 'disc' }}>
                                                <li>Business Serving</li>
                                                <li>Business Sponsor</li>
                                                <li>Business Reason</li>
                                                <li>Data Usage (Data Activity, Access Details, Intended Use etc.)</li>
                                            </ul>
                                            This option creates a new subscription for your Data Access Group that will
                                            be related to your original subscription, for expedited review.
                                            <br />
                                            Your original subscription details will be prefilled in a new form.
                                        </p>
                                    </Radio>
                                </Radio.Group>
                            </Modal>
                            <Modal
                                visible={isActionsErrorModalVisible}
                                keyboard
                                closable
                                onCancel={() => setActionsErrorModalVisible(false)}
                                okButtonProps={{ hidden: true }}
                                cancelButtonProps={{ hidden: true }}
                                footer={null}
                            >
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <ExclamationCircleOutlined
                                        style={{ fontSize: '25px', marginBottom: '8px', color: '#FF4D4F' }}
                                    />
                                    <h1 className="modal-title">{actionsErrorTitle}</h1>
                                </div>
                                <p className="modal-content">{actionsErrorInfo}</p>
                                <div className="button-class">
                                    <NewStyledButton
                                        isPrimary
                                        id="my-data-extend-error-ok"
                                        baseColor="#0066F5"
                                        onClick={() => setActionsErrorModalVisible(false)}
                                    >
                                        OK
                                    </NewStyledButton>
                                </div>
                            </Modal>
                        </ContentContainer>
                    </Spin>
                </EntityContext.Provider>
            )}
        </>
    );
};

export default DFSubscriptionBundleProfile;
