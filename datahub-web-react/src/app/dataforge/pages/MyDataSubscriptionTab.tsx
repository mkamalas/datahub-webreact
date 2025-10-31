import { AuditOutlined, ClockCircleOutlined, CloseCircleOutlined, EditOutlined, ExclamationCircleOutlined, InfoCircleOutlined, MoreOutlined, PlusSquareOutlined, RedoOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Checkbox, Col, Dropdown, Form, MenuProps, Modal, Row, Spin, Popconfirm, message } from 'antd';
import { ColumnType } from 'antd/es/table';
import { FilterValue } from 'antd/lib/table/interface';
import Tooltip from 'antd/lib/tooltip';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useGetDataProductQuery } from '../../../graphql/dataproduct.generated';
import { GetDfSubscriptionQuery, useGetExpiringSubscriptionBundlesQuery } from '../../../graphql/dfSubscription.generated';
import { useEntityData } from "../../entity/shared/EntityContext";
import {
    AndFilterInput,
    DfSubscription,
    EntityType,
    ProvisioningStatus,
    SearchSortInput,
    TaskGroupType,
    TaskGroupDecision,
    SortOrder
} from '../../../types.generated';
import { Identity } from '../../context/CustomUserContextState';
import { OngoingSubscriptionRenewOptions, calculateEndDate } from '../../entity/dataforge/profile/DFSubscriptionProfile';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { EditorReviewPage } from '../../shared/EditorReviewPage';
import { ClearIcon, MyDataDescription, MyDataHeader, NewStyledButton, SearchIcon, StyledSearchBar } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import DataUsageRightsContext from '../dataUsageRights/DataUsageRightsContext';
import { queryResultToDataProduct } from '../productRegistration/ProductContext';
import '../productRegistration/approval/HistoryTab.less';
import { SubscriptionStatus, findLatestTaskGroup, findLatestTaskGroupForBundle, isExtensionAllowed, stateStyling, subscriptionState } from '../shared';
import { useGetIdentityUrns } from '../useGetUserIdentity';
import { AccessDetailsSetupModal, GetAccessDetail } from './AccessDetailsSetupModal';
import './MyDataSubscriptionTab.less';
import { useGetUserServiceAccounts } from '../useGetUserServiceAccounts';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { usePatchUserSubscriptionProvisioningStatusMutation } from '../../../graphql/hcdpIdentity.generated';
import { BundleSubscriptionActionModal } from './BundleSubscriptionActionModal';
import { BundleUpgradeExtendCancelModal } from './BundleUpgradeExtendCancelModal';

const AlertIcon = styled(ExclamationCircleOutlined)`
    font-size: 21px;
`;

const StyledTableWithBorder = styled(StyledTable)`
  &&& .ant-table-cell {
    border: 1px solid #0000000F
  }
`;

interface SubscriptionSearchListProps {
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    setCurrentSearch: (string) => void;
    hcdpIdentityUrn?: string;
    isChecked?: boolean;
    isAnnualRenewChecked?: boolean;
    setMinRole: (boolean) => void;
    approvalView?: boolean;
    accessGroupProfilePage?: boolean; // change name
}

type SubscriptionRec = {
    rowSpan?: number;
    rawSubscription: DfSubscription;
    key: React.Key;
    urn: string;
    bundleUrn: string | undefined;
    taskGroupUrn: string;
    name: string;
    productName: string | undefined;
    productUrn: string | undefined;
    askID: string | undefined;
    accessDetails: string;
    retryInProgress: boolean;
    retryCount: number;
    accessProvisioningPartner: string;
    enableAccessProvisioning: boolean;
    dataAccessGroupIdRL: string;
    resourceGroupIdRL: string;
    platform: string;
    instance: string;
    platformInstance: string;
    changeRequestEvent: string | undefined;
    resourceGroupId: string | undefined;
    dataAccessGroupName: string | undefined;
    origSubscriptionStatus: string;
    subscriptionStatus: string;
    startDate: string;
    endDate: string;
    provisioningStatus: string | undefined;
    createdBy: string | undefined;
    devlifeCycle: string | undefined;
    differenceInDays: number;
    extensionTaskGroup: string | undefined;
    upgradeTaskGroup: string | undefined;
    latestExtensionStatus: string | undefined;
    latestUpgradeStatus: string | undefined;
    uniqueId: string;
    productId: string;
    productVersion: string;
    intendedUse: string;
    canRenewOngoing: boolean;
    canEdit: boolean;
    canEditExtension: boolean;
    canEditUpgrade: boolean;
    canExtendAccessTimeline: boolean;
    canCancelSubscription: boolean;
    canCancelExtensionRequest: boolean;
    canCancelUpgradeRequest: boolean;
    canEditAdditionBundle?: boolean;
    modalityRoles?: any[] | undefined;
    hasPendingApproval?: boolean;
    firstSubscriptionUrn?: string;
    latestSubscriptionTG?: string;
};

const statusArray = Object.values(SubscriptionStatus || {});
const statusStyle: any = [];
for (let itr = 0; itr < statusArray.length; itr++) {
    const style = stateStyling[statusArray[itr]];
    statusStyle[itr] = { text: style.text, value: statusArray[itr] };
}

const getApprovalIdentity = (
    bundleData: any,
    entityType: EntityType,
    durData: any
) => {
    if (entityType === EntityType.DfSubscriptionBundle && bundleData) {
        return bundleData?.info?.associatedSubscriptions?.[0]?.hcdpIdentity?.urn || '';
    }
    return durData?.hcdpIdentity?.urn || '';
};

const getSubscriptionStatusText = (result) => {
    const s = subscriptionState(result as GetDfSubscriptionQuery['dfSubscription']);
    const style = stateStyling[s];
    if (style?.text === 'Active') {
        if (result?.dfSubscriptionProvisioningStatus?.status === 'SUCCESS') {
            return style?.text;
        }
        return 'Pending';
    }
    return style?.text;
};
export const SubscriptionSearchList = ({
    search,
    currentPage,
    setCurrentPage,
    setCurrentSearch,
    hcdpIdentityUrn,
    isChecked,
    isAnnualRenewChecked,
    setMinRole,
    approvalView,
    accessGroupProfilePage=false,
}: SubscriptionSearchListProps): JSX.Element => {
    const pageSize = 10;
    const user = useGetAuthenticatedUser();
    const history = useHistory();
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [refreshed, setRefreshed] = useState(false);
    const [sortField, setSortField] = useState('editTimestamp');
    const [statusFilter, setStatusFilter] = useState<FilterValue>(approvalView ? [SubscriptionStatus.Active, SubscriptionStatus.PendingApproval] : []);
    const [dagFilter, setDagFilter] = useState<FilterValue>([]);
    const [rgFilter, setRgFilter] = useState<FilterValue>([]);
    const [showAccessDetailsModal, setShowAccessDetailsModal] = useState(false);
    const [selectedSubscription, setSelectedSubscription] = useState<any>(null);
    const [searchFilter, setSearchFilter] = useState<AndFilterInput[]>([]);
    const [isTerminationModalVisible, setTerminationModalVisible] = useState(false);
    const [isBundleSubscriptionActionModalVisible, setBundleSubscriptionActionModalVisible] = useState(false);
    const [isExtendErrorModalVisible, setExtendErrorModalVisible] = useState(false);
    const [extendErrorModalInfo, setExtendErrorInfo] = useState('');
    const [revokeSubscription, setRevokeSubscription] = useState({} as DfSubscription);
    const [curTimeKey, setCurTimeKey] = useState('');
    const [modalOkText, setModalOkText] = useState('');
    const [modalCancelText, setModalCancelText] = useState('');
    const [modalTitle, setModalTitle] = useState<any>();
    const [modalType, setModalType] = useState('');
    const [startMap, setStartMap] = useState<Map<number, number>>(new Map());
    const [bundleMap, setBundleMap] = useState<Map<number,string[]>>(new Map());
    const [hasNext, setHasNext] = useState<boolean>(false);
    const [pageLoading, setPageLoading] = useState<boolean>(false);
    const [bundleUrn, setBundleUrn] = useState('');
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };

    // Disables "Submit new subscription (pre-filled)" menu, when clicked once, as click on this menu calls gql
    // to fetch the product. This is to prevent multiple calls, when user clicks on the menu multiple times.
    // After the gql call is finished, irrespective of the result, the menu is enabled again.
    const [prefilledSubscriptionDisabled, setPrefilledSubscriptionDisabled] = useState<boolean>(false);

    const { identity: identity, loading: loadingIdentity } = useGetIdentityUrns();
    const { serviceAccountsData } = useGetUserServiceAccounts();
    const { raw: durData } = useContext(DataUsageRightsContext);
    const { entityData: bundleData, entityType } = useEntityData();
    const approvalIdentity = getApprovalIdentity(bundleData, entityType, durData);
    const iconFormattingWithText = (text: string) => {
        return (
            <div style={{display: 'flex', alignItems: 'center'}}>
                <AlertIcon style={{color:'#f0c03e', stroke: 'none', marginRight: '17px'}}/>
                <text>{text}</text>
            </div>
        )
    }
    const handleClick = (record, handleEvent) => {
        if (handleEvent === 'edit') {
            const prodEditUrl = `/data-forge/dataUsageRights/${urlEncodeUrn(record.bundleUrn)}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'add-product') {
            if (record.hasPendingApproval) {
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
                const prodEditUrl = `/data-forge/dfSubscriptionBundle/add/${urlEncodeUrn(record.bundleUrn)}`;
                history.push(prodEditUrl);
            }
        } else if (handleEvent === 'cancel-extension') {
            const filteredBundle =
                subscriptionList?.getExpiringSubscriptionBundles?.expiringSubscriptionBundles?.filter(
                    (sub) => sub?.urn === record?.bundleUrn,
                );
            setSelectedBundleForCancel(filteredBundle?.[0]);
            setModalTitle(iconFormattingWithText('Cancel Extension'));
            setModalType('cancel-extension');
            setTerminationModalVisible(true);
        } else if (handleEvent === 'cancel-upgrade') {
            const filteredBundle =
                subscriptionList?.getExpiringSubscriptionBundles?.expiringSubscriptionBundles?.filter(
                    (sub) => sub?.urn === record?.bundleUrn,
                );
            setSelectedBundleForCancel(filteredBundle?.[0]);
            setModalTitle(iconFormattingWithText('Cancel Upgrade'));
            setModalType('cancel-upgrade');
            setTerminationModalVisible(true);
        } else if (handleEvent === 'cancel') {
            const filteredSubscriptions = subscriptionData?.filter((sub) => sub?.bundleUrn === record?.bundleUrn);
            setSubscriptionsInBundle(filteredSubscriptions);
            setCurTimeKey(JSON.stringify(new Date().getTime() / 1000));
            setBundleSubscriptionActionModalVisible(true);
            setTerminationModalVisible(false);
        } else if (handleEvent === 'edit-extension') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/extend/${urlEncodeUrn(record.bundleUrn)}/${urlEncodeUrn(
                record.extensionTaskGroup,
            )}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-upgrade') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/upgrade/${urlEncodeUrn(record.bundleUrn)}/${urlEncodeUrn(
                record.upgradeTaskGroup,
            )}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'edit-addition') {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/add/${urlEncodeUrn(record.bundleUrn)}/${urlEncodeUrn(
                record.taskGroupUrn,
            )}`;
            history.push(prodEditUrl);
        } else if (record?.devlifeCycle === 'Ongoing') {
            setExtendErrorInfo(
                'An extension cannot be requested on a subscription with an "ongoing" development lifecycle.',
            );
            setModalTitle('Error');
            setExtendErrorModalVisible(true);
        } else if (record?.latestUpgradeStatus === 'PENDING_APPROVAL') {
            setExtendErrorInfo(
                'This subscription has a pending upgrade. To proceed with an extension, the upgrade will need to be approved or can be cancelled. You can edit the upgrade to extend the subscription dates.',
            );
            setModalTitle('Upgrade pending');
            setExtendErrorModalVisible(true);
        } else if (!isExtensionAllowed(record?.endDate)) {
            setExtendErrorInfo(
                'The 30 day grace period to request a subscription extension has passed. If access to this data product is still necessary, you will need to submit a new subscription.',
            );
            setModalTitle('Extension not available');
            setExtendErrorModalVisible(true);
        } else if (record.extensionTaskGroup.toString() !== 'new') {
            setExtendErrorInfo(
                'An extension is currently pending for this subscription. Details can be found in the “Approvals” tab within the subscription details.',
            );
            setModalTitle('Extension pending');
            setExtendErrorModalVisible(true);
        } else {
            const prodEditUrl = `/data-forge/dfSubscriptionBundle/extend/${urlEncodeUrn(record?.bundleUrn)}/${urlEncodeUrn(
                record.extensionTaskGroup,
            )}`;
            history.push(prodEditUrl);
        }
    };
    const onSubmit = () => {
        setTerminationModalVisible(false);
        history.go(0);
    };


    const [filterIdentity, setFilterIdentity] = useState<Identity[]>([]);
    const [bothView, setBothView] = useState(false);
    const [adminView, setAdminView] = useState(false);
    const [viewerView, setViewerView] = useState(false);

    const [uniqueDAGName, setUniqueDAGName] = useState<(any | undefined)[]>([]);
    const [uniqueresourceGroupAlias, setUniqueResourceGroupAlias] = useState<(any | undefined)[]>([]);
    
    const [isIdentityStillLoading, setIsIdentityStillLoading] = useState(true);

    const getSubscriptionStatus = (result, userUrn, prmPartner) => {
        const userStatus = result?.hcdpIdentity?.userProvisioningStatuses
            ?.filter((userStatus) => (
                (userUrn === userStatus?.user?.urn ||
                (serviceAccountsData?.some((sa) => sa.urn === userStatus?.user?.urn))) && userStatus?.accessProvisioningPartner === prmPartner)
            );
        const subsStatus = userStatus?.[0]?.subscriptionStatuses?.filter((subStatus) =>
            subStatus?.subscriptionUrn === result?.urn
        );
        return subsStatus?.[0];
    };

    const [maxSecureProvisioningRetryCount, setMaxRetryCount] = useState<number>(0);
    const {
        loading: loadingList,
        data: globalValue,
        error: errorList,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorList) {
            setMaxRetryCount(globalValue?.globalSettingsInfo?.maxSecureProvisioningRetryCount || 0)
        }
    }, [globalValue, loadingList, errorList]);

    const [PatchUserSubscriptionProvisioningStatus] = usePatchUserSubscriptionProvisioningStatusMutation();
    const updateUserSubscriptionProvisioningStatus = async (hcdpIdentityUrn, accessProvisioningPartner, corpUserURN,
        retryInProgress, status, subscriptionURN) => {
        try{
            await PatchUserSubscriptionProvisioningStatus({
                variables:{
                    urn:hcdpIdentityUrn,
                    input:{
                        accessProvisioningPartner,
                        corpUserURN,
                        retryInProgress,
                        status,
                        subscriptionURN,
                    },
                },
            });
            message.success({
                content: 'Retry Process Initiated Successfully',
                duration: 3,
            });
            setTimeout(() => {
                refetch?.();
                setRefreshed(true);
            }, 1000);
        } catch (e: any) {
            message.error({ content: `Failed to Initiate retry process'! \n ${e.message || ''}`, 
            duration: 3 });
        }
    }

    useEffect(() => {
        if (identity && !loadingIdentity) {
            setIsIdentityStillLoading(false);
        }
        let selectedIdentity = identity || [];
        if (dagFilter && dagFilter.length) {
            const selectedDAGIdentities = identity?.filter((obj) => dagFilter.includes(obj?.name || '')) || [];
            if (rgFilter && rgFilter.length) {
                selectedIdentity = selectedDAGIdentities?.filter((obj) => rgFilter.includes(obj?.resourceGroupAlias || ''));
            } else {
                selectedIdentity = selectedDAGIdentities;
            }
        } else if (rgFilter && rgFilter.length) {
            selectedIdentity = identity?.filter((obj) => rgFilter.includes(obj?.resourceGroupAlias || '')) || [];
        }

        if (isChecked) {
            selectedIdentity = selectedIdentity
                ?.filter((item) => item.isAdmin);
        }

        setFilterIdentity(selectedIdentity);

    }, [identity, dagFilter, rgFilter, isChecked, loadingIdentity]);

    const [subscriptionData, setSubscriptionData] = useState([] as SubscriptionRec[]);
    const [subscriptionsInBundle, setSubscriptionsInBundle] = useState([] as SubscriptionRec[]);
    const [selectedBundleForCancel, setSelectedBundleForCancel] = useState<any>();

    useEffect(() => {
        let selectedFillterIdentity = filterIdentity || [];
        let data = subscriptionData;
        const atleastOneAdmin = selectedFillterIdentity?.some((item) => item.isAdmin === true) || data?.filter((status) => status?.subscriptionStatus === "Draft" && status?.createdBy === user?.corpUser?.urn).length > 0 ;
        setMinRole(!approvalView && atleastOneAdmin && !(rgFilter?.length > 0 || dagFilter?.length > 0));
        const atleastOneViewer = selectedFillterIdentity?.some((item) => item.isViewer === true);
        setBothView(atleastOneAdmin && atleastOneViewer);
        setAdminView(atleastOneAdmin);
        setViewerView(atleastOneViewer);
    }, [filterIdentity, dagFilter, rgFilter, isChecked , subscriptionData]);

    useEffect(() => {
        let newSearchFilter = [] as AndFilterInput[];
        if (approvalView) {
            newSearchFilter = [{
                and: [
                    {
                        field: "identity",
                        values: [approvalIdentity || ''],
                    },
                    {
                        field: "subscriptionStatus",
                        values: ["EDITING"],
                        negated: true,
                    },
                ]
            }];
            if (statusFilter?.length === 0) {
                newSearchFilter[0].and?.push({
                    field: "subscriptionStatus",
                    values: ["ACTIVE", "PENDING_APPROVAL"],
                });
            }
        } else if (accessGroupProfilePage) {
            newSearchFilter = [{
                and: [
                    {
                        field: "identity",
                        values: [hcdpIdentityUrn || ''],
                    },
                ]
            }];

        } else if (!(rgFilter?.length > 0 || dagFilter?.length > 0 || isChecked)) {
            const identityUrnsQuery = filterIdentity
                ?.filter((item) => item.isAdmin || item.isViewer || !!item.rgRole)
                ?.map((item) => item.urn);
            if (identityUrnsQuery?.length > 0) {
                newSearchFilter =  [
                    {
                        and: [
                            {
                                field: "identity",
                                values: identityUrnsQuery,
                            },
                            {
                                field: "subscriptionStatus",
                                values: ["EDITING"],
                                negated: true,
                            }
                        ],
                    }
                ];
            }
            newSearchFilter.push({
                and: [
                    {
                        field: "createdBy",
                        values: [user?.corpUser?.urn || ''],
                    },
                    {
                        field: "subscriptionStatus",
                        values: ["EDITING"],
                    }
                ],
            });
        } else if (filterIdentity.length) {
                const selectedIdentityUrns = filterIdentity.map((obj) => obj.urn);
                newSearchFilter = [{
                    and: [
                        {
                            field: "identity",
                            values: selectedIdentityUrns,
                        }
                    ]
                }];
            }
        if ((statusFilter && statusFilter.length) || isAnnualRenewChecked) {
            let computedStatusFilter = determineStatusFilter(statusFilter, isAnnualRenewChecked);
            const otherStatus = computedStatusFilter
                .filter((status) => status !== 'ACTIVE' && status !== 'PENDING_APPROVAL')
                .map((status) => status.toString());
            const activeFilterFound = computedStatusFilter.some((status) => status === 'ACTIVE');
            const pendingFilterFound = computedStatusFilter.some((status) => status === 'PENDING_APPROVAL');

            const currentAndFilter = newSearchFilter[0]?.and ?
                [
                    ...newSearchFilter[0]?.and
                ] : [];
            let existingUpdated = false;
            if (otherStatus.length > 0) {
                newSearchFilter.forEach((orFilter) => orFilter?.and?.push({
                    field: "subscriptionStatus",
                    values: otherStatus,
                })
                );
                existingUpdated = true;
            }
            if (activeFilterFound) {
                if (existingUpdated) {
                    newSearchFilter.push({
                        and: [
                            ...currentAndFilter,
                            {
                                field: "subscriptionStatus",
                                values: ["ACTIVE"],
                            }, {
                                field: "provisioningStatus",
                                values: ["SUCCESS"],
                            }
                        ]
                    });
                } else {
                    newSearchFilter.forEach((orFilter) => {
                        orFilter?.and?.push({
                            field: "subscriptionStatus",
                            values: ["ACTIVE"],
                        });
                        orFilter?.and?.push({
                            field: "provisioningStatus",
                            values: ["SUCCESS"],
                        });
                    });
                }
                existingUpdated = true;
            }
            if (pendingFilterFound) {
                if (existingUpdated) {
                    newSearchFilter.push({
                        and: [
                            ...currentAndFilter,
                            {
                                field: "subscriptionStatus",
                                values: ["ACTIVE"],
                            }, {
                                field: "provisioningStatus",
                                values: ["SUCCESS"],
                                negated: true,
                            }
                        ]
                    });
                } else {
                    newSearchFilter.forEach((orFilter) => {
                        orFilter?.and?.push({
                            field: "subscriptionStatus",
                            values: ["ACTIVE"],
                        });
                        orFilter?.and?.push({
                            field: "provisioningStatus",
                            values: ["SUCCESS"],
                            negated: true,
                        });
                    });
                }
                newSearchFilter.push({
                    and: [
                        ...currentAndFilter,
                        {
                            field: "subscriptionStatus",
                            values: ["PENDING_APPROVAL"],
                        }
                    ]
                });
                existingUpdated = true;
            }
        }
        setSearchFilter(newSearchFilter);
    }, [filterIdentity, isChecked, statusFilter, isAnnualRenewChecked, approvalIdentity]);

    const {
        loading,
        data: subscriptionList,
        error,
        refetch,
    } = useGetExpiringSubscriptionBundlesQuery({
        variables: {
            input: {
                query: `${search ? `${search}` : ''}`,
                orFilters: searchFilter,
                sortInput: fieldSortInput,
            },
            startTimestamp: moment().startOf('day').subtract(30, 'days').valueOf(),
            endTimestamp: moment().startOf('day').add(15, 'days').valueOf(),
            start: startMap?.get(currentPage) || 0,
            count: pageSize,
            skipExpiringFilter: !isAnnualRenewChecked,
            prevBundleUrns: bundleMap?.get(currentPage) || [],
        },
        skip: searchFilter?.length == 0,
    });

    const location = useLocation();

    if (location?.state?.refresh && !refreshed) {
        setTimeout(() => {
            refetch?.();
            setRefreshed(true);
        }, 2000);
    }

    useEffect(() => {
        let subsData = [] as SubscriptionRec[];
        const calculateRowSpan = (length: number, index: number) => {
            return index === 0 ? length : 0;
        };
        let computedStatusFilter = determineStatusFilter(statusFilter, isAnnualRenewChecked) as string[];

        if (!loading && subscriptionList?.getExpiringSubscriptionBundles && !error) {
            subsData = subscriptionList.getExpiringSubscriptionBundles?.expiringSubscriptionBundles
                ?.filter((dfBundle) => dfBundle?.info?.associatedSubscriptions?.length > 0)
                ?.flatMap((dfBundle) => {
                    let taskGroupBundle = findLatestTaskGroupForBundle(
                        dfBundle?.taskGroups,
                    );
                    const childSubscriptions = dfBundle?.info?.associatedSubscriptions || [];
                    const upgradeTaskGroup = dfBundle?.taskGroups?.relationships
                            ?.filter((taskGroupBundle) => (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeRequest ||
                                                            taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) && 
                                                            taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
                            ?.slice(-1)[0]?.entity?.urn;
                    const extensionTaskGroup = dfBundle?.taskGroups?.relationships
                            ?.filter((taskGroupBundle) => taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionExtensionRequest &&
                                                            taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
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
                    const firstSubscriptionUrn = childSubscriptions?.at(0)?.urn;
                    const latestSubscriptionTG = findLatestTaskGroup(childSubscriptions?.at(0)?.approvals?.taskGroups)?.urn;
                    let taskGroupUrnBundle = taskGroupBundle?.urn;
                    let filteredSubscriptions = dfBundle?.info?.associatedSubscriptions
                        ?.filter((result) => {
                            const subscriptionStatus = getSubscriptionStatusText(result);
                            return !computedStatusFilter || computedStatusFilter?.length == 0 || computedStatusFilter?.some(statusFilter => stateStyling[statusFilter]?.text === subscriptionStatus);
                        });                    
                    let associatedSubscriptions = filteredSubscriptions
                        ?.map((result, index) => {
                        const projectLifecycle = dfBundle?.commonProperties?.dataUsageRights?.project?.lifeCycle || '';
                        const endDate = moment(result?.dfSubscriptionMVP?.endDate).format('MM/DD/YY');
                        const currentDate = moment();
                        const endDateMoment = moment(endDate, 'MM/DD/YY');
                        const differenceInDays = endDateMoment.diff(currentDate, 'days');
                        const subscriptionStatus = getSubscriptionStatus(
                            result,
                            user?.corpUser?.urn,
                            result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || ''
                        );
                        return {
                            rawSubscription: result,
                            key: result?.urn,
                            bundleUrn: dfBundle?.urn,
                            urn: result?.urn,
                            taskGroupUrn: taskGroupUrnBundle,
                            name: result?.name,
                            productName: result?.dfSubscriptionMVP?.dataProductModality.dataProduct?.name || '',
                            productUrn: result?.dfSubscriptionMVP?.dataProductModality.dataProduct?.urn,
                            askID:
                                dfBundle?.commonProperties?.dataUsageRights?.info?.askID?.properties?.description ||
                                dfBundle?.commonProperties?.dataUsageRights?.info?.askID?.properties?.name ||
                                dfBundle?.commonProperties?.dataUsageRights?.info?.askID?.name ||
                                dfBundle?.commonProperties?.dataUsageRights?.info?.askID?.urn ||
                                '',
                            resourceGroupId:
                                dfBundle?.commonProperties?.hcdpIdentity?.info?.resourceGroupAlias || dfBundle?.commonProperties?.hcdpIdentity?.dataAccessGroupId || '',
                            dataAccessGroupName: dfBundle?.commonProperties?.hcdpIdentity?.info?.dataAccessGroupName || '',
                            accessDetails: GetAccessDetail(
                                result,
                                user?.corpUser?.urn,
                                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || '',
                                serviceAccountsData,
                            ),
                            retryInProgress: subscriptionStatus?.retryInProgress || false,
                            accessProvisioningPartner: result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || '',
                            retryCount: subscriptionStatus?.retryCount || 0,
                            enableAccessProvisioning:
                                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties
                                    ?.enableAccessProvisioning || false,
                            dataAccessGroupIdRL: dfBundle?.commonProperties?.hcdpIdentity?.dataAccessGroupId || '',
                            resourceGroupIdRL: dfBundle?.commonProperties?.hcdpIdentity?.info?.resourceGroupId || '',
                            platform:
                                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.platform.name ||
                                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                                '',
                            instance: result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId || '',
                            platformInstance:
                                (result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.platform?.properties?.displayName ||
                                result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName || '') +
                                ' - ' +
                                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId || '',
                            changeRequestEvent: dfBundle?.approvalProperties?.changeRequestEvent || '',
                            startDate: moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY'),
                            endDate: moment(result?.dfSubscriptionMVP?.endDate).format('MM/DD/YYYY'),
                            origSubscriptionStatus: (() => {
                                const s = subscriptionState(result as GetDfSubscriptionQuery['dfSubscription']);
                                const style = stateStyling[s];
                                return style?.text;
                            })(),
                            subscriptionStatus: getSubscriptionStatusText(result),
                            provisioningStatus: result?.dfSubscriptionProvisioningStatus?.status || undefined,
                            createdBy: result?.dfSubscriptionMVP?.createdBy || '',
                            devlifeCycle: projectLifecycle,
                            differenceInDays,
                            upgradeTaskGroup: 
                                (taskGroupBundle?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeRequest ||
                                 taskGroupBundle?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) && 
                                 taskGroupBundle?.info?.decision === TaskGroupDecision.Pending ? taskGroupBundle?.urn : 'new',
                            extensionTaskGroup:
                                taskGroupBundle?.info?.taskGroupType === TaskGroupType.SubscriptionExtensionRequest && 
                                taskGroupBundle?.info?.decision === TaskGroupDecision.Pending ? taskGroupBundle?.urn : 'new',
                            latestExtensionStatus:
                                result?.dfSubscriptionExtensions?.extensions?.sort(
                                    (a, b) => (a?.statusTimestamp || 0) - (b?.statusTimestamp || 0),
                                )[result?.dfSubscriptionExtensions?.extensions.length - 1]?.status || '',
                            uniqueId: result?.info?.uniqueId || '',
                            latestUpgradeStatus:
                                result?.dfSubscriptionUpgrades?.upgrades?.sort(
                                    (a, b) => (a?.statusTimestamp || 0) - (b?.statusTimestamp || 0),
                                )[result?.dfSubscriptionUpgrades?.upgrades.length - 1]?.status || '',
                            productId: result?.dfSubscriptionMVP?.dataProductModality.dataProduct?.properties?.uniqueId || '',
                            productVersion:
                                result?.dfSubscriptionMVP?.dataProductModality.dataProduct?.properties?.productVersion || '',
                            intendedUse: dfBundle?.commonProperties?.dataUsageRights?.info?.originalDescription || '',
                            modalityRoles: result?.dfSubscriptionMVP?.dataProductModality?.roles || [],
                            hasPendingApproval,
                            firstSubscriptionUrn,
                            latestSubscriptionTG,
                        };
                    });

                    // Compute visibility for each Actions menu item at the bundle level
                    const canEditBundle = associatedSubscriptions?.some(
                        (result) => result?.origSubscriptionStatus === 'Draft' || result?.origSubscriptionStatus === 'Pending'
                    ) && !associatedSubscriptions?.some(
                        (result) => result?.origSubscriptionStatus === 'Active' || result?.origSubscriptionStatus === 'Expired'
                    );

                    const canEditUpgradeBundle = associatedSubscriptions?.some(
                        (result) =>
                            (result?.origSubscriptionStatus === 'Active' || result?.origSubscriptionStatus === 'Expired') &&
                            result?.upgradeTaskGroup.startsWith('urn')
                    );

                    const canEditExtensionBundle = !canEditUpgradeBundle && associatedSubscriptions?.some(
                        (result) =>
                            (result?.origSubscriptionStatus === 'Active' || result?.origSubscriptionStatus === 'Expired') &&
                            result?.extensionTaskGroup.startsWith('urn')
                    );

                    const canRenewOngoingBundle = associatedSubscriptions?.some(
                        (result) =>
                            (result?.origSubscriptionStatus === 'Active' ||
                                result?.origSubscriptionStatus === 'Expired') &&
                            result?.devlifeCycle === 'Ongoing' &&
                            result?.differenceInDays <= 30 &&
                            result?.differenceInDays >= -30
                    );

                    const canExtendAccessTimelineBundle = associatedSubscriptions?.some(
                        (result) =>
                            (result?.subscriptionStatus === 'Active' || result?.subscriptionStatus === 'Expired') &&
                            result?.accessDetails?.some((obj) => obj?.status !== ProvisioningStatus.Denied) &&
                            result?.devlifeCycle !== 'Ongoing' &&
                            result?.differenceInDays >= -30 &&
                            result?.differenceInDays <= 30
                    );

                    const canEditAdditionBundle = !canEditBundle && taskGroupBundle?.info?.taskGroupType === 'SUBSCRIPTION_BUNDLE_MODIFICATION' &&
                        taskGroupBundle?.info?.decision === 'PENDING';

                    const canCancelSubscriptionBundle = associatedSubscriptions?.some(
                        (result) =>
                            isCancelSubscriptionEnabled &&
                            result?.accessDetails?.some((obj) => obj?.status !== ProvisioningStatus.Denied) &&
                            (result?.origSubscriptionStatus === 'Pending' ||
                                result?.subscriptionStatus === 'Draft' ||
                                result?.subscriptionStatus === 'Active')
                    );

                    const canCancelExtensionRequestBundle = canEditExtensionBundle;

                    const canCancelUpgradeRequestBundle = canEditUpgradeBundle;

                    const canAddProduct = associatedSubscriptions?.some(
                        (result) => result?.subscriptionStatus === 'Active'
                    );
                    return associatedSubscriptions
                        ?.sort((a, b) => {
                            const productNameA = a?.productName?.toLowerCase() || '';
                            const productNameB = b?.productName?.toLowerCase() || '';
                            return productNameA.localeCompare(productNameB); // Sort alphabetically by productName
                        })
                        ?.map((subscription, index) => ({
                            ...subscription,
                            rowSpan: calculateRowSpan(associatedSubscriptions?.length || 1, index),
                            canRenewOngoing: canRenewOngoingBundle,
                            canEdit: canEditBundle,
                            canEditExtension: canEditExtensionBundle,
                            canExtendAccessTimeline: canExtendAccessTimelineBundle,
                            canCancelSubscription: canCancelSubscriptionBundle,
                            canCancelExtensionRequest: canCancelExtensionRequestBundle,
                            canCancelUpgradeRequest: canCancelUpgradeRequestBundle,
                            canEditAdditionBundle: canEditAdditionBundle,
                            canEditUpgrade: canEditUpgradeBundle,
                            canAddProduct: canAddProduct,
                    }));
                });
                const currBundleUrns = subscriptionList?.getExpiringSubscriptionBundles?.expiringSubscriptionBundles
                ?.filter((dfBundle) => dfBundle?.info?.associatedSubscriptions?.length > 0)
                ?.map((dfBundle) => dfBundle?.urn) || [];
                const newBundleUrns = (bundleMap.get(currentPage) || []).concat(currBundleUrns);
                bundleMap.set(currentPage + 1, newBundleUrns);
                setHasNext(subscriptionList?.getExpiringSubscriptionBundles?.hasNext || false);
                if (subscriptionList?.getExpiringSubscriptionBundles?.hasNext) {
                    startMap.set(currentPage + 1, subscriptionList?.getExpiringSubscriptionBundles?.nextStart || 0);
                }
                setPageLoading(false);
        }
        setSubscriptionData(subsData);
    }, [subscriptionList, loading]);

    const isCancelSubscriptionEnabled = (user && user?.platformPrivileges?.enableCancelSubscription) || false;

    useEffect(() => {
        setUniqueDAGName(Array.from(new Set(subscriptionData.map((item) => item?.dataAccessGroupName))))
        setUniqueResourceGroupAlias(Array.from(new Set(subscriptionData.map((item) => item?.resourceGroupId))))
    }, [subscriptionData]);

    // when subscription link is clicked - set state to filter by the selected identity  
    useEffect(() => {
        if (hcdpIdentityUrn !== 'All') {
            identity?.map((dag) => {
                if (dag?.urn === hcdpIdentityUrn) {
                    setDagFilter(dag?.name ? [dag?.name] : [])
                }
            })
        }
    }, [hcdpIdentityUrn, identity]);


    const handleTableChange = (pagination, filters, sorter, extra) => {
        setStatusFilter(filters?.subscriptionStatus);
        setDagFilter(filters?.dataAccessGroupName);
        setRgFilter(filters?.resourceGroupId);
    };

    const renderAccessDetails = (record, matchingIdentity ) => {
        if (record?.accessDetails?.some((obj) => obj?.status === ProvisioningStatus.Denied)) {
            return (
                <span style={{ fontSize: '14px', color: 'red', paddingBottom: '5px', display: 'flex', gap: '8px', alignItems: 'center'}} className="table-info">
                    Denied
                    {(record?.accessDetails?.some((obj) => obj?.status === ProvisioningStatus.Denied) &&
                        matchingIdentity?.isViewer &&
                        record?.retryInProgress === false &&
                        record?.retryCount < maxSecureProvisioningRetryCount
                    ) &&
                        (<Popconfirm title={
                            <>
                            Do you want to retry provisioning for the subscription <br/> {record?.name}
                            </>
                        } onConfirm={() =>
                            updateUserSubscriptionProvisioningStatus(matchingIdentity?.urn, record?.accessProvisioningPartner, user?.corpUser?.urn, true, provisioningStatus.Pending, record?.urn)
                        }
                        >
                            <ReloadOutlined />
                        </Popconfirm>
                        )
                    }
                </span>
            );
        } else if (
            matchingIdentity?.isViewer &&
            record?.subscriptionStatus?.toUpperCase() === SubscriptionStatus.Active &&
            (record?.enableAccessProvisioning
                ? record?.accessDetails?.some((obj) => obj?.status === ProvisioningStatus.Success)
                : true)
        ) {
            return (
                <Button
                    type="link"
                    className="access-button"
                    onClick={() => {
                        setSelectedSubscription(record);
                        setShowAccessDetailsModal(true);
                    }}
                >
                    <span style={{ fontSize: '14px', color: '#0066F5' }} className="table-info">
                        {record.enableAccessProvisioning ? 'Provisioned' : 'Ready to Request'}
                    </span>
                </Button>
            );
        } else {
            return <></>;
        }
    };

    const entityRegistry = useEntityRegistry();
    const columns: ColumnType<any>[] = [
        {
            title: 'Subscription Name',
            dataIndex: 'name',
            onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
            render: (text, record: any) => (
                <>
                    <div
                        style={{
                            maxWidth: '220px',
                            overflowWrap: 'break-word',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        <Link
                            className="content-name"
                            to={entityRegistry.getEntityUrl(EntityType.DfSubscriptionBundle, record?.bundleUrn)}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            {record?.name || ''}
                        </Link>
                    </div>
                    <div className="id-font">
                        <Tooltip title={text}>{record?.uniqueId || '?'}</Tooltip>
                    </div>
                </>
            ),
        },
        {
            title: 'Product Name',
            dataIndex: 'productName',
            render: (text, record: any) => (
                <>
                    <div
                        style={{
                            maxWidth: '220px',
                            overflowWrap: 'break-word',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        <Link
                            className="content-name"
                            to={entityRegistry.getEntityUrl(EntityType.DataProduct, record.productUrn)}
                            target="_blank"
                            style={{ color: '#0066F5' }}
                        >
                            <Tooltip title={`${record.productName} ${record.productVersion}`}>
                                {`${record.productName} ${record.productVersion}`}
                            </Tooltip>
                        </Link>
                    </div>
                    <div className="id-font">{record?.productId || ''}</div>
                </>
            ),
        },
        {
            title: 'Platform Instance',
            dataIndex: 'platformInstance',
            key: 'platformInstance'
        },
        {
            title: 'Status',
            dataIndex: 'subscriptionStatus',
            defaultFilteredValue: approvalView ? [SubscriptionStatus.Active, SubscriptionStatus.PendingApproval] : [],
            filteredValue: statusFilter,
            filters: statusStyle,
            render: (text, record: any) => {
                return (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {stateStyling[record.subscriptionStatus.toUpperCase()]?.icon}
                        {stateStyling[record.subscriptionStatus.toUpperCase()]?.text}
                    </div>
                );
            },
        },
        ...(!approvalView && !isChecked && (bothView || viewerView)
            ? [
                  {
                      title: 'Access Details',
                      dataIndex: 'accessDetails',
                      render: (text, record: any) => {
                        const matchingIdentity = filterIdentity?.find(
                            (obj) => obj.urn === `urn:li:hcdpIdentity:${record?.dataAccessGroupIdRL}`,
                        );
                        return (
                          
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {renderAccessDetails(record, matchingIdentity)}
                            </div>
                          
                          );
                    },
                  },
              ]
            : []),
        {
            title: 'Start Date',
            dataIndex: 'startDate',
            key: 'startDate',
            width: 160
        },
        {
            title: 'End Date',
            dataIndex: 'endDate',
            key: 'endDate',
            width: 160
        },
        ...(!approvalView && !accessGroupProfilePage
            ? [
                  {
                    title: 'Application ID',
                    dataIndex: 'askID',
                    key: 'askID',
                    onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                    width: 200
                  },
                  {
                    title: 'Resource Group',
                    dataIndex: 'resourceGroupId',
                    onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                    key: 'resourceGroupId',
                    width: 200
                  },
                  {
                      title: 'Access Group',
                      dataIndex: 'dataAccessGroupName',
                      onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                      defaultFilteredValue: [], // show all by default
                      filteredValue: dagFilter,
                      filters: !approvalView
                          ? uniqueDAGName?.map((rec) => ({
                                text: rec || '',
                                value: rec || '',
                            }))
                          : [],
                      render: (text) => (
                          <>
                              <div className="column-view">
                                  <Tooltip title={text}>{text}</Tooltip>
                              </div>
                          </>
                      ),
                  },
              ]
            : []),
        ...(!approvalView && !accessGroupProfilePage && (bothView || adminView)
            ? [
                  {
                      title: 'Info. Request',
                      onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                      dataIndex: 'changeRequestEvent',
                      render: (text, record: any) => {
                          const matchingIdentity = filterIdentity?.find(
                              (obj) => obj.urn === `urn:li:hcdpIdentity:${record?.dataAccessGroupIdRL}`,
                          );
                          return matchingIdentity?.isAdmin ? (
                              <span className="table-info">{record?.changeRequestEvent}</span>
                          ) : (
                              '-'
                          );
                      },
                  },
              ]
            : []),
        ...(!approvalView
            ? [
                  {
                      title: 'Latest Approval',
                      dataIndex: 'approvals',
                      onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                      render: (text, record: any) => {
                        if (record.subscriptionStatus != 'Draft') {
                            let approvalLink;
                            if (record?.taskGroupUrn) {
                                approvalLink = `/data-forge/approvals/${urlEncodeUrn(record?.bundleUrn)}/${urlEncodeUrn(record?.taskGroupUrn)}`;
                            } else if (record?.latestSubscriptionTG) {
                                approvalLink = `/data-forge/approvals/${urlEncodeUrn(record?.firstSubscriptionUrn)}/${urlEncodeUrn(record?.latestSubscriptionTG)}`;
                            } else {
                                return (
                                    '-'
                                );
                            }
                            
                            return (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <AuditOutlined style={{ color: '#0066F5' }} />
                                  <Link
                                      to={approvalLink}
                                      style={{ color: '#0066F5' }}
                                  >
                                      Approval
                                  </Link>
                              </div>
                            );
                        } else {
                            return (
                                '-'
                            );
                        }
                    }
                  },
              ]
            : []),
        ...(!approvalView && (bothView || adminView) 
            ? [
                  {
                      title: '',
                      dataIndex: 'X',
                      fixed: 'right' as 'right',
                      onCell: (record) => ({rowSpan: record?.rowSpan || 0}),
                      render: (text, record: any) => {
                          const matchingIdentity = filterIdentity?.find(
                              (obj) => obj.urn === `urn:li:hcdpIdentity:${record?.dataAccessGroupIdRL}`,
                          );
                          // Actions menu - Edit, Extend, Cancel subscription, Cancel extension, Cancel upgrade
                          // Can only extend if subscription is active or expired AND no upgrade or extension request is pending
                          const actionsMenu: MenuProps['items'] = [
                            {
                                key: 'edit',
                                onClick: () => handleClick(record, 'edit'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <EditOutlined style={{ fontSize: '16px' }} />,
                                label: <>Edit</>,
                                visible: record?.canEdit,
                            },
                            {
                                key: 'edit-extension',
                                onClick: () => handleClick(record, 'edit-extension'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <EditOutlined style={{ fontSize: '16px' }} />,
                                label: <>Edit Extension</>,
                                visible: record?.canEditExtension,
                            },
                            {
                                key: 'edit-upgrade',
                                onClick: () => handleClick(record, 'edit-upgrade'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <EditOutlined style={{ fontSize: '16px' }} />,
                                label: <>Edit Upgrade</>,
                                visible: record?.canEditUpgrade,
                            },
                            {
                                key: 'edit-addition',
                                onClick: () => handleClick(record, 'edit-addition'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <EditOutlined style={{ fontSize: '16px' }} />,
                                label: <>Edit Addition</>,
                                visible: record?.canEditAdditionBundle,
                            },
                            {
                                key: OngoingSubscriptionRenewOptions.AnnualRenew,
                                onClick: () => setAttestationRenewalModalVisible(true),
                                onMouseEnter: () => setSelectedSubscription(record),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <RedoOutlined style={{ fontSize: '16px' }} />,
                                label: <>Annual Renewal</>,
                                visible: record?.canRenewOngoing,
                            },
                            {
                                key: OngoingSubscriptionRenewOptions.SubmitNew,
                                onClick: () => renewSubscriptionSubmitNew(record?.rawSubscription),
                                disabled: prefilledSubscriptionDisabled,
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <PlusSquareOutlined style={{ fontSize: '16px' }} />,
                                label: <>Submit new subscription (pre-filled)</>,
                                visible: record?.canRenewOngoing,
                            },
                            {
                                key: 'extend-access-timeline',
                                onClick: () => handleClick(record, 'extend'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <ClockCircleOutlined style={{ fontSize: '16px' }} />,
                                label: <>Extend Access Timeline</>,
                                visible: record?.canExtendAccessTimeline,
                            },
                            {
                                key: 'cancel-subscription',
                                onClick: () => handleClick(record, 'cancel'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: '#CF1322',
                                },
                                icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
                                label: <>Cancel Subscription</>,
                                visible: record?.canCancelSubscription,
                            },
                            {
                                key: 'cancel-extension-request',
                                onClick: () => handleClick(record, 'cancel-extension'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: '#CF1322',
                                },
                                icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
                                label: <>Cancel Extension Request</>,
                                visible: record?.canCancelExtensionRequest,
                            },
                            {
                                key: 'cancel-upgrade-request',
                                onClick: () => handleClick(record, 'cancel-upgrade'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: '#CF1322',
                                },
                                icon: <CloseCircleOutlined style={{ fontSize: '16px' }} />,
                                label: <>Cancel Upgrade Request</>,
                                visible: record?.canCancelUpgradeRequest,
                            },
                            {
                                key: 'add-product',
                                onClick: () => handleClick(record, 'add-product'),
                                style: {
                                    display: 'flex',
                                    fontSize: '16px',
                                    alignItems: 'center',
                                    color: 'black',
                                },
                                icon: <PlusSquareOutlined style={{ fontSize: '16px' }} />,
                                label: <>Add Products</>,
                                visible: record?.canAddProduct,
                            },
                        ].filter((item) => item.visible);

                          return (
                              (matchingIdentity?.isAdmin ||
                                  (record?.subscriptionStatus === 'Draft' &&
                                      record?.createdBy === user?.corpUser?.urn)) &&
                              actionsMenu.length > 0 && (
                                  <Dropdown menu={{ items: actionsMenu }}>
                                      <div style={{ textAlign: 'right' }}>
                                          <Button type="link" style={{ color: '#31629B' }} className="table-info">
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
              ]
            : []),
    ];

    // TO DO:
    // const [renewDfSubscription] = useRenewDfSubscriptionMutation();

    // const renewSubscription = async (urn: string) => {
    //     const endDate = calculateEndDate();
    //     renewDfSubscription({
    //         variables: {
    //             urn,
    //             endDate,
    //         },
    //     })
    //         .then(({ errors }) => {
    //             if (!errors) {
    //                 message.success('Subscription Renewed!');
    //                 refetch();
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

    const [attestationRenewalModalVisible, setAttestationRenewalModalVisible] = useState<boolean>(false);
    const [firstAttestation, setFirstAttestation] = useState<boolean>(false);
    const [secondAttestation, setSecondAttestation] = useState<boolean>(false);

    const renewAttestation = async (urn: string) => {
        if (firstAttestation && secondAttestation) {
            // TO DO:
            // await renewSubscription(urn);
            setAttestationRenewalModalVisible(false);
            setFirstAttestation(false);
            setSecondAttestation(false);
        } else {
            message.error({ content: 'Please accept attestations to renew the subscription', duration: 3 });
        }
    };

    const { refetch: refetchProduct } = useGetDataProductQuery({
        variables: { urn: '' },
        skip: true,
    });

    const renewSubscriptionSubmitNew = async (rawSubscription: DfSubscription) => {
        setPrefilledSubscriptionDisabled(true);
        const dataProductUrn = rawSubscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn;
        const platformInstanceUrn = rawSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn;
        await refetchProduct({
            urn: dataProductUrn,
        })
            .then(({ data }) => {
                const dataProduct = queryResultToDataProduct(data?.dataProduct, entityRegistry);
                const currPlatformInstance = data?.dataProduct?.modalities?.modalities
                    ?.filter((instance) => instance?.platformInstance?.urn === platformInstanceUrn)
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
                    data?.dataProduct?.modalities?.modalities?.filter(
                        (instance) => instance?.platformInstance?.urn === platformInstanceUrn,
                    )?.[0]?.datasets?.length || 0;
                history.push('/data-forge/dataUsageRights/new/', {
                    dataProduct: {
                        ...dataProduct,
                        urn: dataProductUrn,
                    },
                    currentSubscription: rawSubscription,
                    datasets: currPlatformInstanceDatasetsLength || 0,
                    platformInstance: currPlatformInstance?.[0],
                });
            })
            .catch((e) => {
                message.error({
                    content: `Failed to fetch data product: \n ${e.message || ''}`,
                    duration: 3,
                });
            })
            .finally(() => {
                setPrefilledSubscriptionDisabled(false);
            });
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
            <StyledTableWithBorder
                loading={loading || isIdentityStillLoading || pageLoading}
                columns={columns}
                dataSource={isIdentityStillLoading ? [] : subscriptionData}
                scroll={{ x: 'max-content' }}
                size="large"
                onChange={handleTableChange}
                pagination={false} // Disable default pagination
            />
            <div style={{ display: 'flex', justifyContent: 'right', marginTop: '16px' }}>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    disabled={currentPage === 0} // Disable "Previous" button on the first page
                    onClick={() => {
                        setPageLoading(true);
                        setCurrentPage(currentPage - 1);
                    }}
                >
                    Previous
                </NewStyledButton>
                <span style={{ margin: '0 16px', lineHeight: '32px' }}>
                    Page {currentPage + 1}
                </span>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    disabled={!hasNext} // Disable "Next" button on the last page
                    onClick={() => {
                        setPageLoading(true);
                        setCurrentPage(currentPage + 1);
                    }}
                >
                    Next
                </NewStyledButton>
            </div>

            <AccessDetailsSetupModal
                visible={showAccessDetailsModal}
                onClose={() => {
                    setShowAccessDetailsModal(false);
                }}
                subscriptionUrn={selectedSubscription?.urn}
                subscriptionName={selectedSubscription?.name}
                resourceGroup={selectedSubscription?.resourceGroupId || ''}
                dataAccessGroupName={selectedSubscription?.dataAccessGroupName || ''}
                productUrn={selectedSubscription?.productUrn}
                productName={selectedSubscription?.productName}
                platformName={selectedSubscription?.platform}
                platformInstanceName={selectedSubscription?.instance}
                prmId={selectedSubscription?.dataAccessGroupIdRL}
                accessDetails={selectedSubscription?.accessDetails || ''}
                accessRole={selectedSubscription?.resourceGroupIdRL || ''}
                userDetails={user?.corpUser?.urn}
                additionalProps={{
                    secureBackedSubscriptionRoles: selectedSubscription?.modalityRoles || [],
                }}
            />
            <BundleSubscriptionActionModal
                subscriptionData={subscriptionsInBundle}
                modalTitle={modalTitle}
                type={modalType}
                modalOkText={modalOkText}
                modalCancelText={modalCancelText}
                modalVisible={isBundleSubscriptionActionModalVisible}
                key={curTimeKey}
                onModalSubmit={onSubmit}
            />
            <BundleUpgradeExtendCancelModal
                bundleData={selectedBundleForCancel}
                modalVisible={isTerminationModalVisible}
                setModalVisible={setTerminationModalVisible}
                type={modalType}
                refetch={refetch}
            />
            <Modal
                visible={isExtendErrorModalVisible}
                keyboard
                closable
                onCancel={() => setExtendErrorModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
            >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <ExclamationCircleOutlined style={{ fontSize: '25px', marginBottom: '8px', color: '#FF4D4F' }} />
                    <h1 className="modal-title">{modalTitle}</h1>
                </div>
                <p className="modal-content">{extendErrorModalInfo}</p>
                <div className="button-class">
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() => setExtendErrorModalVisible(false)}
                        id="my-data-extend-error-ok"
                    >
                        OK
                    </NewStyledButton>
                </div>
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
                                renewAttestation(selectedSubscription?.urn);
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
                                consolidatedValue={selectedSubscription?.intendedUse as string}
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
                                I attest the viewers in my Access Group will continue use the Data Product for the
                                purposes described in this subscription and any adjustments to the intended use will
                                require a new subscription through the Data Catalog. Viewers of my Access Group will
                                purge or destroy any copy(ies) of the Data Product, including derivations thereof, at
                                the subscription end date. I further attest that I will not enable access or secondary
                                use of the Data Product outside the viewers within my access group. I understand that
                                any unapproved use of this subscription will be subject to company discipline consistent
                                with applicable policies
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
                                I continue to be authorized to incur chargebacks to my application resource group and GL
                                related to this data product subscription.
                            </p>
                        </Checkbox>
                    </div>
                </>
            </Modal>
        </>
    );
};

type MySubscriptionsTabProps = {
    dagUrn?: string;
    properties?: any;
};

export const MyDataSubscriptionTab = ({ dagUrn, properties }: MySubscriptionsTabProps) => {
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(0);
    const [hcdpIdentityUrn, setHcdpIdentityUrn] = useState('All');
    const [isChecked, setIsChecked] = useState(false);
    const [isAnnualRenewChecked, setIsAnnualRenewChecked] = useState<boolean>(false);

    const [minRole, setMinRole] = useState(false);
    const accessGroupProfilePage = properties && properties.accessGroupProfilePage ? properties.accessGroupProfilePage : false;
    const approvalTab = properties && properties?.hasOwnProperty('approvalTab') ? properties.approvalTab : false;

    dagUrn = properties && properties?.hcdpIdentityUrn ? properties.hcdpIdentityUrn : '';
    useEffect(() => {
        if (dagUrn !== undefined) {
            setHcdpIdentityUrn(dagUrn);
        } else {
            setHcdpIdentityUrn('');
        }
    }, [dagUrn]);

    const handleCheckBoxChange = (event) => {
        setIsChecked(event.target.checked);
    };

    const handleAnnualRenewCheckBoxChange = (event) => {
        setIsAnnualRenewChecked(event.target.checked);
    };

    return (
        <>
            <div
                style={
                    !approvalTab && !accessGroupProfilePage
                        ? {
                              width: '1430px',
                              padding: '24px',
                              paddingTop: '12px',
                              border: '1px solid #ADC0D7',
                              boxShadow: '2px 4px 8px 0px rgba(0, 0, 0, 0.15)',
                              margin: '0 0 8px 0',
                              minHeight: 'calc(100vh - 300px)',
                          }
                        : {
                              padding: '24px 0px',
                              width: 'auto',
                              margin: '0 0 8px 0',
                          }
                }
            >
                {!approvalTab && !accessGroupProfilePage && (
                    <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                        <MyDataHeader>Subscriptions</MyDataHeader>
                        <MyDataDescription>
                            Subscriptions that you have access to or that you are admin at.
                        </MyDataDescription>
                    </div>
                )}
                <div
                    style={{
                        padding: !approvalTab && !accessGroupProfilePage ? '16px 20px' : '0px',
                        display: 'flex',
                        justifyContent: !approvalTab && !accessGroupProfilePage ? 'space-between' : 'right',
                    }}
                >
                    <div style={{ display: 'flex', gap: '15px' }}>
                        {!approvalTab && !accessGroupProfilePage && (
                            <div className="admin-filter">
                                <Checkbox
                                    className="checkbox-admin"
                                    checked={isChecked}
                                    onChange={handleCheckBoxChange}
                                >
                                    <span className="admin-text-new">Show only admin role</span>
                                </Checkbox>
                            </div>
                        )}
                        {!approvalTab && !accessGroupProfilePage && (
                            <div className="admin-filter">
                                <Checkbox
                                    className="checkbox-admin"
                                    checked={isAnnualRenewChecked}
                                    onChange={handleAnnualRenewCheckBoxChange}
                                >
                                    <span className="admin-text-new">Show expiring subscriptions</span>
                                </Checkbox>
                                <Tooltip
                                    placement="top"
                                    title="Selection will display subscriptions expiring within the next 15 days or those that have expired but can still be extended/renewed within the 30-day grace period. Subscriptions that have expired beyond the 30-day grace period will not display. It is important to note that these expired subscriptions cannot be extended/renewed. If access to the data is still necessary, a new subscription will be required."
                                    overlayInnerStyle={{ width: '470px' }}
                                >
                                    <InfoCircleOutlined style={{ color: '#0066F5' }} />
                                </Tooltip>
                            </div>
                        )}
                    </div>
                    <Form>
                        <Form.Item
                            label=""
                            style={approvalTab || accessGroupProfilePage ? { marginRight: '20px' } : {}}
                        >
                            <div className="row-flex">
                                <StyledSearchBar
                                    allowClear={{ clearIcon: <ClearIcon /> }}
                                    prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                    size="large"
                                    style={{ width: '240px', height: '32px', border: ' 1px solid #595959' }}
                                    placeholder="Search in Subscriptions..."
                                    type="search"
                                    value={currentSearch}
                                    onChange={(ev) => {
                                        setCurrentSearch(ev.target.value);
                                        setCurrentPage(0);
                                    }}
                                />
                            </div>
                        </Form.Item>
                    </Form>
                </div>

                <div>
                    <SubscriptionSearchList
                        search={currentSearch}
                        currentPage={currentPage}
                        setCurrentSearch={setCurrentSearch}
                        setCurrentPage={setCurrentPage}
                        hcdpIdentityUrn={hcdpIdentityUrn}
                        isChecked={isChecked}
                        isAnnualRenewChecked={isAnnualRenewChecked}
                        setMinRole={setMinRole}
                        approvalView={approvalTab}
                        accessGroupProfilePage={accessGroupProfilePage}
                    />
                    {/* <AssetSearchList search={currentSearch} currentPage={currentPage} setCurrentPage={setCurrentPage} /> */}
                </div>
            </div>
        </>
    );
};

function determineStatusFilter(statusFilter: FilterValue, isAnnualRenewChecked: boolean | undefined) {
    let computedStatusFilter = statusFilter;
    if (isAnnualRenewChecked) {
        if (statusFilter && statusFilter.length) {
            computedStatusFilter = statusFilter.filter((status) => status === 'ACTIVE' || status === 'EXPIRED');
            // If other than ACTIVE and EXPIRED status is selected,
            // and annual renew filter is checked, then show no results
            if (computedStatusFilter.length === 0) {
                computedStatusFilter = ['OOPS_NO_RESULTS'];
            }
        } else {
            // If annual renew filter is checked, then allow
            // filter on ACTIVE and EXPIRED subscriptions
            computedStatusFilter = ['ACTIVE', 'EXPIRED'];
        }
    }
    return computedStatusFilter;
}
