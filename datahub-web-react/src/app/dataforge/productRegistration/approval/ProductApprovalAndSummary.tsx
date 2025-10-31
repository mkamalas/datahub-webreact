import { AuditOutlined } from '@ant-design/icons';
import { useApolloClient } from '@apollo/client';
import { Alert, Dropdown, Menu, Spin, Typography, message } from 'antd';
import Button from 'antd/lib/button';
import moment from 'moment';
import queryString from 'query-string';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useParams } from 'react-router';
import styled from 'styled-components/macro';
import {
    GetDataProductQuery,
    useGetAllChildUsersAndGroupsQuery,
    useGetDataProductQuery,
} from '../../../../graphql/dataproduct.generated';
import { useGetDataProductHistoryQuery } from '../../../../graphql/getDataProductHistory.generated';
import { GetDfSubscriptionQuery, useGetDfSubscriptionQuery } from '../../../../graphql/dfSubscription.generated';
import { GetApprovalProgressDocument } from '../../../../graphql/getApprovalProgress.generated';
import { useGetApprovalPropertiesQuery } from '../../../../graphql/getApprovalProperties.generated';
import { useGetMultipleApproverGroupsQuery } from '../../../../graphql/getMultipleApproverGroups.generated';
import {
    useApplyDecisionMutation,
    useChangeRequestUpdateMutation,
    useRevokeApproversMutation,
} from '../../../../graphql/mutations.generated';
import { GetSearchResultsDocument, useGetSearchResultsQuery } from '../../../../graphql/search.generated';
import MoreActions from '../../../../images/MoreActions.svg';
import SettingsIcon from '../../../../images/color-gear-icon.png';
import requestChange from '../../../../images/requestAChange.svg';
import AlertBlueIcon from '../../../../images/AlertBlueIcon.svg';
import {
    ApproverDecision,
    CorpUser,
    EntityType,
    FilterOperator,
    Task,
    TaskGroup,
    TaskGroupType,
    TaskStatus,
} from '../../../../types.generated';
import EntityContext from '../../../entity/shared/EntityContext';
import { ANTD_GRAY } from '../../../entity/shared/constants';
import { EntityTabs } from '../../../entity/shared/containers/profile/header/EntityTabs';
import { EntitySidebar } from '../../../entity/shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '../../../entity/shared/containers/profile/sidebar/ProfileSidebarResizer';
import {
    getDataForEntityType,
    useDataProductApprovalsRoutedTab,
} from '../../../entity/shared/containers/profile/utils';
import { EntitySidebarSection, EntityTab } from '../../../entity/shared/types';
import { ErrorSection } from '../../../shared/error/ErrorSection';
import { ApproveModal, NewStyledButton } from '../../../shared/styleUtils';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import { SelectedChildren } from '../../components/SelectedChildren';
import { AccessGroupManager, AccessGroupManagerMode } from '../../dataUsageRights/AccessGroupManager';
import DataUsageRightsContext, { DataUsageRights } from '../../dataUsageRights/DataUsageRightsContext';
import { queryResultToDataUsageRights } from '../../dataUsageRights/DataUsageRightsPage';
import { MyDataSubscriptionTab } from '../../pages/MyDataSubscriptionTab';
import { ProductApprovalActionModal } from '../../pages/ProductApprovalActionModal';
import { ProductStatus, findTaskGroup, getApprovalStatus, isJsonString } from '../../shared';
import DataProductContext, { DataProduct, queryResultToDataProduct, mergeDataAssetsInContext } from '../ProductContext';
import ApprovalProgressTab from './ApprovalProgress';
import ChangeRequestsTab from './ChangeRequestsTab';
import './ProductApprovalAndSummary.less';
import { ProductSummaryTab } from './ProductSummaryTab';
import { SubscriptionSummaryTab } from './SubscriptionSummaryTab';
import DataAssetApproval from './dataAsset/DataAssetApproval';
import {
    DataProductApprovalsSibebarApprovalType,
    DataProductApprovalsSidebarApprovalStatus,
    DataProductApprovalsSidebarApproverGroup,
    DataProductApprovalsSidebarHistory,
    DataProductApprovalsSidebarPendingDays,
    DataProductApprovalsSidebarStatus,
    DataProductApprovalsSidebarSubmitted,
    SubscriptionApprovalsSidebarApplicationId,
    SubscriptionApprovalsSidebarDataAccessGroup,
    SubscriptionApprovalsSidebarResourceGroup,
} from './dataProduct/sidebar/DataProductApprovalsSidebarComponents';
import ApprovalHistory from './tab/ApprovalHistory';
import { useGetAllGroupMembersQuery } from '@src/graphql/group.generated';
import DFSubscriptionBundleApproval from './dfSubscriptionBundle/DFSubscriptionBundleApproval';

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
    overflow: auto;
    width: ${(props) => props.$width}px;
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

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000d9 !important;
    font-weight: 500 !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }
    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;

const Container = styled.div`
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
`;

const RowCard = styled.div`
    display: flex;
    align-items: center;
    font-size: 13px;
    gap: 8px;
`;

const ProductHeader = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
`;

const DecisionButtonsContainer = styled.div`
    display: flex;
    gap: 8px;
`;

const UniqueId = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 8px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DataProductApprovalTabType {
    Approval_Progress = 'Approval Progress',
    Product_Summary = 'Product Summary',
    Requests = 'Change Requests',
    History = 'History',
}

export enum DFSubscriptionApprovalTabType {
    Approval_Progress = 'Approval Progress',
    Subscription_Summary = 'Subscription Summary',
    Product_Summary = 'Product Summary',
    Requests = 'Information Requests',
    History = 'History',
    Related_Subscriptions = 'Related Subscriptions',
    Access_Group = 'Access Group',
}

type Props = {
    visible: boolean;
    decision: ApproverDecision;
    approvalType: string;
};

type taskGroupAndRoles = {
    task: string;
    roleDetail: string;
    parentTaskGroup: string;
    relatedEntityUrn: string;
};

const UpdateInProgress = ({ title }): JSX.Element => {
    return (
        <div className="informational-text-wrapper">
            <h1>{title}</h1>
            <div className="approvals-creation-in-progress">
                <div className="left-alert-content">
                    <img src={AlertBlueIcon} alt="Approval Processing" />
                    <span>
                        The product approval screens will take a few minutes to fully load. Your review will be prompted
                        by an email if you are an approver.
                    </span>
                </div>
            </div>
        </div>
    );
};

const QueryInProgress = ({ title }): JSX.Element => {
    return (
        <div className="informational-text-wrapper">
            <h1>{title}</h1>
            <div className="approvals-creation-in-progress">
                <div className="left-alert-content">
                    <img src={AlertBlueIcon} alt="Approval Processing" />
                    <span>
                        The product approval screens will take a few minutes to fully load.
                    </span>
                </div>
            </div>
        </div>
    );
};

export const ProductApprovalAndSummary = () => {
    const { urn } = useParams<{ urn: string }>();
    const { taskGroupUrn } = useParams<{ taskGroupUrn: string }>();
    const isProductUrn = urn.includes('dataProduct') || false;
    const isDataAssetUrn = urn.includes('dataAsset') || false;
    const isBundledSubscriptionUrn = urn.includes('dfSubscriptionBundle') || false;
    if (isDataAssetUrn) {
        return <DataAssetApproval urn={urn} />;
    }
    if (isBundledSubscriptionUrn) {
        return <DFSubscriptionBundleApproval urn={urn} taskGroupUrn={taskGroupUrn} />;
    }
    const user = useGetAuthenticatedUser();
    const userUrn = user?.corpUser?.urn;
    const {
        loading,
        error,
        data,
        refetch: productRefetch,
    } = useGetDataProductQuery({ skip: !isProductUrn, variables: { urn } });
    const productEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataProduct,
                getOverrideProperties: () => ({}),
            })) ||
        null;
    const {
        loading: subLoading,
        error: subError,
        data: subData,
        refetch: subRefetch,
    } = useGetDfSubscriptionQuery({ skip: isProductUrn, variables: { urn } });

    const subscriptionEntityData =
        (subData &&
            getDataForEntityType({
                data: subData[Object.keys(subData)[0]],
                entityType: EntityType.DfSubscription,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const { loading: approvalLoading, data: approvalData } = useGetApprovalPropertiesQuery({
        variables: {
            urn,
            taskGroupUrn: isProductUrn
                ? taskGroupUrn
                : findTaskGroup(subData?.dfSubscription?.taskGroups, taskGroupUrn)?.urn,
        },
    });

    const [productId, setProductId] = useState('');
    const { data: historyData } = useGetDataProductHistoryQuery({
        variables: {
            uniqueId: productId,
            input: {
                types: [EntityType.DataProduct],
                query: '',
                count: 1000,
            },
        },
        skip: !productId || productId === '',
    });

    const [latestDataProduct, setLatestDataProduct] = useState<any>(undefined);
    const [mapRecords, setMapRecords] = useState(new Map());
    const [showNewChangeRequest, setShowNewChangeRequest] = useState(false);
    const [refetchInProgress, setRefetchInProgress] = useState(false);
    const [applyDecisionInProgress, setApplyDecisionInProgress] = useState(false);
    const [successVisible, setSuccessVisible] = useState(false);
    const [latestTaskGroup, setLatestTaskGroup] = useState(taskGroupUrn);
    const [saving, setSaving] = useState(false);
    const [okDecision, setOnOkDecision] = useState({} as ApproverDecision);
    const entityRegistry = useEntityRegistry();
    const [rawSubscription, setRawSubscription] = useState(undefined as GetDfSubscriptionQuery['dfSubscription']);
    const [rawDataProduct, setRawDataProduct] = useState(undefined as GetDataProductQuery['dataProduct']);
    const [approvalProperties, setApprovalProperties] = useState({} as any);
    const [applyDecisionMutation] = useApplyDecisionMutation();
    const [changesDS, setChangesDS] = useState<Partial<DataUsageRights>>({});
    const [changesDP, setChangesDP] = useState<Partial<DataProduct>>({});
    const [changeRequestData, setChangeRequestData] = useState({} as any);
    const [revokeApprovers] = useRevokeApproversMutation();
    const [revokeModalVisible, setRevokeModalVisible] = useState(false);
    const [revokeRemoveList, setRevokeRemoveList] = useState([] as any);
    const [revokeRemoveReason, setRevokeRemoveReason] = useState('');
    const [removeRecords, setRemoveRecords] = useState([] as string[]);
    const [revokeRecords, setRevokeRecords] = useState([] as string[]);
    const [approvalDetailsRoleMap, setApprovalDetailsRoleMap] = useState(new Map() as Map<string, any>);
    const [pendingRequests, setPendingRequests] = useState<number>(0);
    const [hideSubmitButton, setHideSubmitButton] = useState<boolean>(false);

    const isAssetAssociationApprovalPage = isProductUrn && approvalProperties?.approvalType === 'ASSET_ASSOCIATION';
    let title = '';
    if (isAssetAssociationApprovalPage) {
        title = 'Product Asset Association Approval';
    } else {
        title = isProductUrn ? 'Data Product Approval' : 'Subscription Approval';
    }
    const client = useApolloClient();
    let dataProduct: any;
    let dfSubscription: any;

    const [changeRequestUpdate] = useChangeRequestUpdateMutation();
    const history = useHistory();
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);
    const [newReqFormData, setNewReqFormData] = useState<{ subject: string; details: string }>({
        subject: '',
        details: '',
    });


    useEffect(() => {
        if (!isProductUrn) {
            const relationships = subData?.dfSubscription?.bundle?.relationships;
            const currentTaskGroup = findTaskGroup(subData?.dfSubscription?.taskGroups, taskGroupUrn);
            const parentTaskGroupUrn = currentTaskGroup?.info?.parentTaskGroup?.urn;
            if (!subLoading && subData && relationships?.length && !!parentTaskGroupUrn) {
                const bundleUrn = (relationships[0].entity as DfSubscriptionBundle)?.urn;
                if (bundleUrn) {
                    message
                        .info({
                            content: 'Redirecting to the subscription bundle page..',
                            duration: 2,
                        })
                        .then(() => history.push(`/data-forge/approvals/${bundleUrn}/${parentTaskGroupUrn}`));
                }
            }
        }
    }, [isProductUrn, subData, subLoading, history]);

    const productTabs: EntityTab[] = [
        {
            name: DataProductApprovalTabType.Approval_Progress,
            tabRoute: 'approvalProgress',
            component: ApprovalProgressTab,
            properties: {
                approverRoleDisplay: GetApproverRole(),
                approvalDetailsRoleMap,
                setApprovalDetailsRoleMap,
            },
        },
        {
            name: DataProductApprovalTabType.Product_Summary,
            tabRoute: 'myProductSummary',
            component: ProductSummaryTab,
        },
        {
            name: DataProductApprovalTabType.Requests,
            tabRoute: 'changeRequests',
            component: ChangeRequestsTab,
            properties: {
                actorRole: GetApproverRole(),
                notificationCount: GetApproverRole() && pendingRequests ? pendingRequests : 0,
                newReqFormData,
                setNewReqFormData,
                hideSubmitButton,
                setHideSubmitButton,
            },
        },
        {
            name: DataProductApprovalTabType.History,
            tabRoute: 'history',
            component: ApprovalHistory,
        },
    ];
    const subscriptionTabs: EntityTab[] = [
        {
            name: DFSubscriptionApprovalTabType.Approval_Progress,
            tabRoute: 'approvalProgress',
            component: ApprovalProgressTab,
            properties: {
                approverRoleDisplay: GetApproverRole(),
                approvalDetailsRoleMap,
                setApprovalDetailsRoleMap,
            },
        },
        {
            name: DFSubscriptionApprovalTabType.Subscription_Summary,
            tabRoute: 'mySubscriptionSummary',
            component: SubscriptionSummaryTab,
        },
        {
            name: DFSubscriptionApprovalTabType.Product_Summary,
            tabRoute: 'myProductSummary',
            component: ProductSummaryTab,
        },
        {
            name: DFSubscriptionApprovalTabType.Requests,
            tabRoute: 'changeRequests',
            component: ChangeRequestsTab,
            properties: {
                actorRole: GetApproverRole(),
                notificationCount: GetApproverRole() && pendingRequests ? pendingRequests : 0,
                newReqFormData,
                setNewReqFormData,
                hideSubmitButton,
                setHideSubmitButton,
            },
        },
        {
            name: DFSubscriptionApprovalTabType.History,
            tabRoute: 'history',
            component: ApprovalHistory,
        },
        {
            name: DFSubscriptionApprovalTabType.Related_Subscriptions,
            tabRoute: 'relatedSubscriptions',
            component: MyDataSubscriptionTab,
            properties: {
                approvalTab: true,
            },
        },
        {
            name: DFSubscriptionApprovalTabType.Access_Group,
            tabRoute: 'myAccessGroup',
            component: AccessGroupManager,
            properties: {
                hideAdd: true,
                dataAccessGroupId: rawSubscription?.hcdpIdentity?.dataAccessGroupId,
                dataAccessGroupName: rawSubscription?.hcdpIdentity?.info?.dataAccessGroupName,
                resourceGroupId: rawSubscription?.hcdpIdentity?.info?.resourceGroupId,
                aideId:
                    rawSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties?.name ||
                    rawSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.name,
                resourceGroupAlias: rawSubscription?.hcdpIdentity?.info?.resourceGroupAlias,
                hcdpIdentityData: subData?.dfSubscription?.hcdpIdentity,
                mode: AccessGroupManagerMode.ReadOnly,
                loading,
                approvalPage: true,
            },
        },
    ];
    const tabsWithDefaults = isProductUrn
        ? productTabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }))
        : subscriptionTabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));
    const entityType = isProductUrn ? EntityType.DataProduct : EntityType.DfSubscription;

    const routedTab = useDataProductApprovalsRoutedTab(tabsWithDefaults);

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DataProductApprovalsSibebarApprovalType,
            properties: {
                approvalType: approvalProperties?.approvalType,
            },
        },
        {
            component: DataProductApprovalsSidebarStatus,
        },
        {
            component: DataProductApprovalsSidebarSubmitted,
        },
        {
            component: DataProductApprovalsSidebarPendingDays,
        },
        {
            component: DataProductApprovalsSidebarApproverGroup,
            properties: {
                approverRoleDisplay: GetApproverRole(),
            },
            display: { visible: (_, _1) => (isProductUrn ? GetApproverRole() !== '' : GetDataAdminCase()) },
        },
        {
            component: DataProductApprovalsSidebarApprovalStatus,
            properties: {
                approvalStatusDisplay: GetStatus(),
            },
            display: { visible: (_, _1) => (isProductUrn ? GetApproverRole() !== '' : GetDataAdminCase()) },
        },
        {
            component: DataProductApprovalsSidebarHistory,
            properties: {
                urn,
            },
            display: {
                visible: (_, _1) =>
                    isProductUrn &&
                    (data?.dataProduct?.properties?.productVersion !== 'v1.0' ||
                        data?.dataProduct?.properties?.latestVersion === false),
            },
        },
        {
            component: SubscriptionApprovalsSidebarApplicationId,
            display: { visible: (_, _1) => !isProductUrn },
        },
        {
            component: SubscriptionApprovalsSidebarResourceGroup,
            display: { visible: (_, _1) => !isProductUrn },
        },
        {
            component: SubscriptionApprovalsSidebarDataAccessGroup,
            display: { visible: (_, _1) => !isProductUrn },
        },
    ];

    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    function getDataProductPath(urn: string, taskGroupUrn: string, tabName?: string, tabParams?: Record<string, any>) {
        const tabParamsString = tabParams ? `?${queryString.stringify(tabParams)}` : '';
        if (!tabName) {
            return `/data-forge/approvals/${urn}/${taskGroupUrn}/${tabParamsString}`;
        }
        return `/data-forge/approvals/${urn}/${taskGroupUrn}/${tabName}${tabParamsString}`;
    }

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
            history[method](getDataProductPath(urn, taskGroupUrn || '', tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    const dataforgeCore = import.meta.env.REACT_APP_DATAFORGE_GROUP_URN;
    const { data: membersData, refetch } = useGetAllGroupMembersQuery({
        variables: { urn: dataforgeCore, start:0, count:100, },
    });
    const relationships = membersData && membersData.corpGroup?.relationships;
    const groupMembers = relationships?.relationships?.map((rel) => rel.entity as CorpUser) || [];
    const userInDataForgeGroup = groupMembers?.some((member) => member?.urn === user?.corpUser?.urn);


    const checkRefresh = function (dataProduct) {
        const tenMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 10, 'minutes').toDate().getTime();
        const lastModified = dataProduct?.approvalProperties?.SubmissionDate || 0;
        return lastModified > tenMinsAgo;
    };

    const checkRefreshTaskGroup = function (dataProduct) {
        const tenMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 10, 'minutes').toDate().getTime();
        const relationships = dataProduct?.taskGroups?.relationships || [];
        let lastModifiedTaskGroup = 0;
        if (relationships.length > 0) {
            const rootTaskGroup = relationships[0].entity as TaskGroup;
            const tgActivities = rootTaskGroup?.activity?.activities || [];
            if (tgActivities.length > 0) {
                lastModifiedTaskGroup = tgActivities[tgActivities.length - 1]?.AuditStamp?.time || 0;
            }
        }
        return lastModifiedTaskGroup > tenMinsAgo;
    };

    const continueSearch = async (resourceTaskGroup: string, revokeRemoveUsers: string[], reason) => {
        let processedList = [] as any;
        const revokeRemoveUsersList: string[] = [];
        if (resourceTaskGroup.length > 0) {
            for (const item of revokeRemoveUsers) {
                const data = await approvalProgressCall(resourceTaskGroup, JSON.parse(item)?.taskGroupUrn);
                processedList = await processApprovalProgressRecord(data, processedList);
                revokeRemoveUsersList.push(JSON.parse(item)?.relatedUrn);
            }
            // Filter out processedList to contain those urns which are not
            // selected by user and would be affected by removing/revoking
            processedList = processedList.filter((urn) => !revokeRemoveUsersList.includes(urn));
            setAllChildrenResult(processedList);
            setRevokeRemoveList(revokeRemoveUsers);
            setRevokeRemoveReason(reason);
            setSuccessVisible(false);
            setRevokeModalVisible(true);
        }
    };
    const processApprovalProgressRecord = async (data, childList) => {
        data?.getApprovalProgress?.forEach((app) => {
            if (app?.approverGroup?.entity?.urn && !childList.includes(app?.approverGroup?.entity?.urn)) {
                childList.push(app?.approverGroup?.entity?.urn);
            }

            recurssion(app?.children, childList);
        });
        return childList;
    };

    const approvalProgressCall = async (resourceTaskGroup, record) => {
        const { data } = await client.query({
            query: GetApprovalProgressDocument,
            variables: {
                rootTaskGroupUrn: resourceTaskGroup || '',
                parentTaskGroupUrn: record || '',
            },
        });
        return data;
    };

    function recurssion(child, allChildList) {
        if (child.length === 0) {
            // base condition
            return undefined;
        }

        child?.forEach((recApp) => {
            if (!allChildList.includes(recApp?.approverGroup?.entity?.urn)) {
                allChildList.push(recApp?.approverGroup?.entity?.urn);
            }

            return recurssion(recApp?.children, allChildList); // function calling itself with new input value.
        });
    }

    const checkRefreshRootTaskGroup = function (dataProduct) {
        const fiveMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 5, 'minutes').toDate().getTime();
        const relationships = dataProduct?.taskGroups?.relationships || [];
        let lastModifiedTaskGroup = 0;
        if (relationships.length > 0) {
            const rootTaskGroup = relationships[0].entity as TaskGroup;
            lastModifiedTaskGroup = rootTaskGroup?.info?.lastModified?.time || 0;
        }
        return lastModifiedTaskGroup > fiveMinsAgo;
    };

    const disableDelegation = (approvalProperties) => {
        const rolesToCheck = approvalProperties?.ApproverRole?.split(',')
            .map((role) => role.trim())
            .filter((role) => role !== 'Product Owner');
        const disableDelegation = rolesToCheck?.every((roleFromInput) => {
            const subjectArray = Array.from(approvalDetailsRoleMap.keys());
            const matchingRole = subjectArray.find((key) => key?.includes(roleFromInput)) || '';
            return (
                approvalDetailsRoleMap.get(matchingRole)?.[0]?.approvedCount > 0 &&
                approvalDetailsRoleMap.get(matchingRole)?.[0]?.conditionType === 'AND'
            );
        });
        return disableDelegation;
    };

    const refetchProduct = function (dataProduct) {
        const productCheck = checkRefresh(dataProduct);
        const tgCheck = checkRefreshTaskGroup(dataProduct);
        const rootLastModifiedCheck = checkRefreshRootTaskGroup(dataProduct);
        if (productCheck || tgCheck || rootLastModifiedCheck) {
            productRefetch?.();
            setTimeout(() => refetchProduct(dataProduct), 20000);
        }
        if (!productCheck) {
            setRefetchInProgress(false);
        }
        if (!rootLastModifiedCheck && !tgCheck) {
            setApplyDecisionInProgress(false);
        }
    };
    useEffect(() => {
        if (approvalLoading || !approvalData) {
            return;
        }

        if (approvalData) {
            setApprovalProperties(approvalData?.getApprovalProperties);
            setPendingRequests(approvalData?.getApprovalProperties?.pendingRequests || 0);
        }
    }, [approvalLoading, approvalData]);
    if (!isProductUrn) {
        dfSubscription = useMemo<DataUsageRights | undefined>(() => {
            if (subLoading || !subData?.dfSubscription) {
                return undefined;
            }

            setRawSubscription(subData?.dfSubscription);
            setPendingRequests(subData?.dfSubscription?.approvalProperties?.pendingRequests || 0);

            const latestTaskGroupOfResource = findTaskGroup(subData?.dfSubscription?.taskGroups, taskGroupUrn)?.urn;
            // If taskGroupUrn is empty pick the latest taskGroup
            if (latestTaskGroupOfResource && latestTaskGroupOfResource.length > 0 && !taskGroupUrn) {
                setLatestTaskGroup(latestTaskGroupOfResource);
            }

            return queryResultToDataUsageRights(
                subData?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights,
                subData.dfSubscription,
                subData.dfSubscription?.attachments,
                entityRegistry,
            );
        }, [subLoading, subData]);

        dataProduct = useMemo<DataProduct | undefined>(() => {
            if (subLoading || !subData?.dfSubscription) {
                return undefined;
            }

            if (subData?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct) {
                setRawDataProduct(
                    subData?.dfSubscription?.dfSubscriptionMVP?.dataProductModality
                        ?.dataProduct as GetDataProductQuery['dataProduct'],
                );
                return queryResultToDataProduct(
                    subData?.dfSubscription?.dfSubscriptionMVP?.dataProductModality
                        ?.dataProduct as GetDataProductQuery['dataProduct'],
                    entityRegistry,
                );
            }

            return undefined;
        }, [subLoading, subData]);

        if (subError || (!subLoading && !subError && !subData)) {
            return <Alert type="error" message={subError?.message || ' Subscription Entity failed to load'} />;
        }
    } else {
        dataProduct = useMemo<DataProduct | undefined>(() => {
            if (loading || !data?.dataProduct) {
                return undefined;
            }
            setRawDataProduct(data?.dataProduct);
            const productCheck = checkRefresh(data?.dataProduct);
            const tgCheck = checkRefreshTaskGroup(data?.dataProduct);
            const rootLastModifiedCheck = checkRefreshRootTaskGroup(data?.dataProduct);
            const latestTaskGroupOfProduct = findTaskGroup(data?.dataProduct?.taskGroups, taskGroupUrn, data?.dataProduct?.proposedDataAssets)?.urn;
            // If taskGroupUrn is empty pick the latest taskGroup
            if (latestTaskGroupOfProduct && latestTaskGroupOfProduct.length > 0 && !taskGroupUrn) {
                setLatestTaskGroup(latestTaskGroupOfProduct);
            }

            if (productCheck) {
                setRefetchInProgress(true);
            }
            if (!productCheck && (rootLastModifiedCheck || tgCheck)) {
                setApplyDecisionInProgress(true);
            }
            if (productCheck || tgCheck || rootLastModifiedCheck) {
                setTimeout(() => refetchProduct(data?.dataProduct), 20000);
            }
            return queryResultToDataProduct(data.dataProduct, entityRegistry);
        }, [loading, data]);

        if (error || (!loading && !error && !data)) {
            return <Alert type="error" message={error?.message || 'Entity failed to load'} />;
        }
    }

    const currentTaskGroup = findTaskGroup(rawSubscription?.taskGroups, taskGroupUrn);
    const isExtensionTaskGroup = currentTaskGroup?.info?.taskGroupType === TaskGroupType.SubscriptionExtensionRequest;

    // filtering approver groups (here taskDetail) for the logged in user
    const ownerFilter = (taskDetailValue: string, latestRootTG: string, loggedInUser: string) => {
        return {
            and: [
                {
                    field: 'rootTaskGroupUrn',
                    values: [latestRootTG],
                },
                {
                    field: 'taskStatus',
                    values: ['PENDING'],
                },
                {
                    field: 'owners',
                    values: [loggedInUser],
                },
                {
                    field: 'taskDetails',
                    values: [taskDetailValue.toString()],
                    condition: FilterOperator.Contain,
                },
            ],
        };
    };

    const { refetch: refetchGroups } = useGetMultipleApproverGroupsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '*',
                start: 0,
                count: 1000,
            },
        },
        skip: true,
    });
    const [taskGroupAndRolesMapper, setTaskGroupAndRolesMapper] = useState({});
    useEffect(() => {
        let latestRootTG;
        setProductId(data?.dataProduct?.properties?.uniqueId as string);
        if (!isProductUrn) {
            latestRootTG = findTaskGroup(subData?.dfSubscription?.taskGroups, taskGroupUrn)?.urn;
        } else {
            latestRootTG = findTaskGroup(data?.dataProduct?.taskGroups, taskGroupUrn, data?.dataProduct?.proposedDataAssets)?.urn;
        }

        if (userUrn && latestRootTG) {
            refetchGroups({
                input: {
                    type: EntityType.Task,
                    query: '*',
                    orFilters: [
                        ownerFilter('Package', latestRootTG, userUrn || ''),
                        ownerFilter('Tier 1', latestRootTG, userUrn || ''),
                    ],
                    start: 0,
                    count: 1000,
                },
            }).then((response) => {
                const allRoles = response?.data?.search?.searchResults;
                // Array containing all tasks
                const localArray: taskGroupAndRoles[] = [];
                allRoles?.forEach((it) => {
                    const curRole = {
                        task: it?.entity?.urn,
                        roleDetail: (it?.entity as Task)?.info?.details,
                        parentTaskGroup: (it?.entity as Task)?.info?.parentTaskGroup?.urn,
                        relatedEntityUrn: (it?.entity as Task)?.info?.parentTaskGroup?.info?.relatedEntity?.urn,
                    };
                    localArray.push(curRole as taskGroupAndRoles);
                });

                // Grouping array items by tier, and package
                const groupedByRoleDetails = localArray.reduce((result, currentItem: taskGroupAndRoles) => {
                    const { roleDetail } = currentItem;
                    let groupKey: string;

                    if (roleDetail.includes('Package')) {
                        groupKey = 'Package Owners';
                    } else if (roleDetail.includes('Tier')) {
                        groupKey = 'Tier 1 Governance';
                    } else {
                        groupKey = 'Other Groups';
                    }

                    if (!result[groupKey]) {
                        result[groupKey] = [];
                    }
                    result[groupKey].push(currentItem);
                    return result;
                }, {});
                setTaskGroupAndRolesMapper(groupedByRoleDetails);
            });
        }
    }, [userUrn, data?.dataProduct?.taskGroups, subData?.dfSubscription?.taskGroups]);

    const checkChangeRequest = async () => {
        const { data } = await client.query({
            query: GetSearchResultsDocument,
            variables: {
                input: {
                    type: EntityType.Task,
                    query: '',
                    orFilters: [
                        {
                            and: [
                                {
                                    field: 'parentUrn',
                                    values: [urn || ''],
                                },
                                {
                                    field: 'type',
                                    values: [isProductUrn ? 'CHANGE_REQUEST' : 'INFORMATION_REQUEST'],
                                },
                                {
                                    field: 'requestors',
                                    values: [userUrn],
                                },
                                {
                                    field: 'taskStatus',
                                    values: ['PENDING'],
                                },
                                {
                                    field: 'rootTaskGroupUrn',
                                    values: [latestTaskGroup || ''],
                                },
                            ],
                        },
                    ],
                    start: 0,
                    count: 100,
                },
            },
        });
        return data;
    };
    const changeRequest = async () => {
        for (
            let i = 0;
            i <
            (isProductUrn
                ? changeRequestData?.search?.searchResults.length
                : changeRequestData?.search?.searchResults.length);
            i++
        ) {
            const reqUrn = changeRequestData?.search?.searchResults[i]?.entity?.urn || '';

            await changeRequestUpdate({
                variables: {
                    urn: reqUrn,
                    associatedUrn: urn || '',
                    requestStatus: TaskStatus.Completed,
                    commentText: `Automatically Closing due to ${
                        isProductUrn ? 'Product' : 'Subscription'
                    } Approval request`,
                    actorRole: approvalProperties?.ApproverRole || '',
                },
            }).catch((e) => {
                message.destroy();
                message.error({ content: `Failed to update product approval: \n ${e.message || ''}`, duration: 3 });
            });
        }
    };

    // For approving and denying products
    const applyDecision = async (decision, comment?) => {
        await applyDecisionMutation({
            variables: {
                input: {
                    entityUrn: urn,
                    decision: decision === ApproverDecision.Pending ? ApproverDecision.Approved : decision,
                    comment: comment || '',
                    rootTaskGroupUrn: currentTaskGroup?.urn || taskGroupUrn,
                },
            },
        })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to update product approval: \n ${e.message || ''}`, duration: 3 });
            })
            .then((response) => {
                setSaving(false);
                message
                    .success({
                        content: `Successfully Updated!`,
                        duration: 3,
                    })
                    .then(() => {
                        if (
                            response?.data?.applyDecision &&
                            response?.data?.applyDecision?.startsWith('urn:li:dataProduct')
                        ) {
                            history.push(`/data-forge/approvals/${response?.data?.applyDecision}`);
                        } else {
                            history.go(0);
                        }
                    });
            });
    };

    function onButtonClick(visibility, decision, data) {
        setSuccessVisible(visibility);
        setOnOkDecision(decision);
        setChangeRequestData(data);
    }

    const revokeApproversCall = async (
        entityUrn: string,
        rootTaskGroupUrn: string,
        isDelegate: boolean,
        approverList: string[],
        comment: string,
    ) => {
        revokeApprovers({
            variables: {
                input: {
                    entityUrn,
                    rootTaskGroupUrn,
                    isDelegate,
                    approverList,
                    comment,
                },
            },
        })
            .then(() => {
                message
                    .success({
                        content: isDelegate ? `Successfully Revoked!` : `Successfully Removed!`,
                        duration: 3,
                    })
                    .then(() => history.go(0));
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to remove/revoke approvers: \n ${e.message || ''}`, duration: 3 });
            });
    };

    const onChangeRequest = async (decision: any, reason: any) => {
        setSuccessVisible(false);
        setSaving(true);
        if (decision === ApproverDecision.Pending) {
            await changeRequest().then(() => applyDecision(decision, reason));
        } else {
            await applyDecision(decision, reason);
        }
    };

    const [allChildrenResult, setAllChildrenResult] = useState([] as string[]);

    const { data: allChildAndUsersResultForRemove, loading: userAndGroupLoadingForRemove } =
        useGetAllChildUsersAndGroupsQuery({
            variables: {
                input: {
                    delegate: false,
                    userUrn: userUrn || '',
                    rootTaskGroupUrn: latestTaskGroup || '',
                },
            },
            skip: !userUrn || !latestTaskGroup,
        });

    const { data: allChildAndUsersResultForRevoke, loading: userAndGroupLoadingForRevoke } =
        useGetAllChildUsersAndGroupsQuery({
            variables: {
                input: {
                    delegate: true,
                    userUrn: userUrn || '',
                    rootTaskGroupUrn: latestTaskGroup || '',
                },
            },
            skip: !userUrn || !latestTaskGroup,
        });

    useEffect(() => {
        const newRemoveRecords = [] as string[];
        allChildAndUsersResultForRemove?.getAllChildUsersAndGroups?.childDetails?.forEach((record) => {
            if (record != null) {
                const currentRec = JSON.stringify({
                    subject: record?.subject,
                    relatedUrn: record?.relatedUrn,
                    relatedUrnDisplayName: record?.relatedUrnDisplayName,
                    taskGroupUrn: record?.taskGroupUrn,
                });

                if (!newRemoveRecords.includes(currentRec)) {
                    newRemoveRecords.push(currentRec);
                }
            }
        });
        setRemoveRecords(newRemoveRecords);

        const newRevokeRecords = [] as string[];
        allChildAndUsersResultForRevoke?.getAllChildUsersAndGroups?.childDetails?.forEach((record) => {
            if (record != null) {
                const currentRec = JSON.stringify({
                    subject: record?.subject,
                    relatedUrn: record?.relatedUrn,
                    relatedUrnDisplayName: record?.relatedUrnDisplayName,
                    taskGroupUrn: record?.taskGroupUrn,
                });
                if (!newRevokeRecords.includes(currentRec)) {
                    newRevokeRecords.push(currentRec);
                }
            }
        });
        setRevokeRecords(newRevokeRecords);
    }, [allChildAndUsersResultForRemove, allChildAndUsersResultForRevoke]);

    const selectedRevokeRemoveList = revokeRemoveList?.map((revokeRemoveUser, idx) => {
        return (
            <>
                <li>
                    {idx + 1}.{' '}
                    {`${JSON.parse(revokeRemoveUser)?.relatedUrnDisplayName} (Added by ${
                        JSON.parse(revokeRemoveUser)?.subject
                    })`}
                </li>
            </>
        );
    });

    function HandleRevokeRemove(decision) {
        let rootTG;
        if (!isProductUrn) {
            rootTG = findTaskGroup(subData?.dfSubscription?.taskGroups, taskGroupUrn)?.urn;
        } else {
            rootTG = findTaskGroup(data?.dataProduct?.taskGroups, taskGroupUrn, data?.dataProduct?.proposedDataAssets)?.urn;
        }
        const approverRoleList = revokeRemoveList.map((revokeRemoveUser) => {
            return `${JSON.parse(revokeRemoveUser)?.subject} - ${JSON.parse(revokeRemoveUser)?.relatedUrn}`;
        });
        if (decision === ApproverDecision.RevokeDelegated)
            revokeApproversCall(urn, rootTG, true, approverRoleList, revokeRemoveReason);
        else revokeApproversCall(urn, rootTG, false, approverRoleList, revokeRemoveReason);
        setRevokeModalVisible(false);
        setSuccessVisible(false);
    }
    function backButtonClick() {
        setRevokeModalVisible(false);
        setSuccessVisible(true);
    }
    function CreateSuccessModel({ visible, decision, approvalType }: Props) {
        let action = '';
        let modelOkText = '';
        if (decision === ApproverDecision.Denied) {
            if (approvalType === TaskGroupType.SubscriptionReview) {
                action = 'revoke_subscription_review';
                modelOkText = 'Revoke';
            } else {
                action = 'reject';
                modelOkText = 'Deny';
            }
        } else if (decision === ApproverDecision.Revoked) {
            action = 'revoke';
            modelOkText = 'Revoke';
        } else if (decision === ApproverDecision.Approved) {
            action = 'approve';
            modelOkText = 'Approve';
        } else if (isProductUrn && decision === ApproverDecision.Pending) {
            action = 'pending_change_request';
            modelOkText = 'Mark “Resolved” and approve Product';
        } else if (!isProductUrn && decision === ApproverDecision.Pending) {
            action = 'pending_information_request';
            modelOkText = 'Mark “Resolved” and approve Subscription';
        } else if (decision === ApproverDecision.Delegated) {
            action = 'delegate';
            modelOkText = 'Delegate';
        } else if (decision === ApproverDecision.RevokeDelegated) {
            action = 'revokeDelegate';
            modelOkText = 'Continue';
        } else if (decision === ApproverDecision.AddAdhocApprovers) {
            action = 'additionalApprovers';
            modelOkText = 'Add';
        } else if (decision === ApproverDecision.RemoveAdhocApprovers) {
            action = 'removeAdditionalApprovers';
            modelOkText = 'Continue';
        }

        return (
            <>
                <ProductApprovalActionModal
                    actionType={action}
                    modalVisible={visible}
                    onModalCancel={() => {
                        setSuccessVisible(false);
                    }}
                    modalCancelText="Cancel"
                    modalOkText={modelOkText}
                    revokeRemoveRecords={action === 'revokeDelegate' ? revokeRecords : removeRecords}
                    decision={decision}
                    resourceTaskGroup={latestTaskGroup}
                    continueSearch={continueSearch}
                    onChangeRequest={onChangeRequest}
                    multipleRoles={Object.keys(taskGroupAndRolesMapper).length > 1}
                    rolesList={taskGroupAndRolesMapper}
                />
                <ApproveModal
                    title={
                        decision === ApproverDecision.RevokeDelegated
                            ? 'Revoke delegations'
                            : 'Remove additional approvers'
                    }
                    onCancel={() => setRevokeModalVisible(false)}
                    footer={[
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                onClick={backButtonClick}
                                id="approval-action-revoke-remove-modal-back"
                            >
                            Back
                            </NewStyledButton>,
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                onClick={() => HandleRevokeRemove(decision)}
                                id="approval-action-revoke-remove-modal-confirm"
                            >
                            {decision === ApproverDecision.RevokeDelegated ? 'Revoke' : 'Remove'}
                            </NewStyledButton>,
                    ]}
                    open={revokeModalVisible}
                    width="700px"
                >
                    <>
                        <div className="modal-text">
                            {decision === ApproverDecision.RevokeDelegated
                                ? 'The user or group listed below will be removed from the approval workflow. Their decision will no longer be required.'
                                : 'The user or group below will be removed from the approval workflow.'}
                            <br />
                            <ol>{selectedRevokeRemoveList}</ol>
                        </div>
                        {allChildrenResult && allChildrenResult.length > 0 && (
                            <div className="modal-text">
                                Additionally, the user or group listed below also will removed. The user or group
                                selected for removal added and/or delegated to this user/group within the approval
                                workflow.
                                <br />
                                <ul>
                                    <SelectedChildren allresults={allChildrenResult} />
                                </ul>
                            </div>
                        )}
                        <br />
                    </>
                </ApproveModal>
            </>
        );
    }

    function GetStatus(): string {
        if (isProductUrn) {
            if (approvalProperties?.ApprovalStatus === 'REQUIRED' && dataProduct?.productStatus === 'DENIED') {
                return '-';
            }
            return approvalProperties?.ApprovalStatus;
        }
        if (getApprovalStatus(approvalProperties?.ApprovalStatus, dfSubscription?.subscriptionStatus)) {
            return '-';
        }
        return approvalProperties?.ApprovalStatus;
    }

    function GetModifiedApproverRole(): string {
        return Array.from(
            new Set(
                approvalProperties?.ApproverRole?.split(', ').map((role) => {
                    if (role.startsWith('Tier 1 Additional')) {
                        return 'Tier 1 Additional';
                    }
                    if (role.startsWith('Tier 1 Delegated')) {
                        return 'Tier 1 Delegated';
                    }
                    if (role.startsWith('Package Additional')) {
                        return 'Package Additional';
                    }
                    return role;
                }),
            ),
        ).join(', ');
    }
    function GetApproverRole(): string {
        return !approvalProperties?.ApproverRole ||
            approvalProperties?.ApproverRole === 'Data Admin' ||
            approvalProperties?.ApproverRole === 'Product Owner'
            ? ''
            : GetModifiedApproverRole();
    }

    function GetEntityStatus(): string {
        if (isProductUrn) {
            return dataProduct?.productStatus;
        }
        return dfSubscription?.subscriptionStatus;
    }
    function GetExtensionStatus(): string {
        if (isExtensionTaskGroup) {
            return currentTaskGroup?.info?.decision;
        }
        return '';
    }
    function GetDataAdminCase(): boolean {
        return (
            !isProductUrn &&
            approvalProperties?.ApproverRole?.includes('Data Admin') &&
            !approvalProperties?.ApproverRole?.includes(',')
        );
    }

    function HideButton(buttonId): boolean | undefined {
        const groupDecision = GetStatus();
        const revokeCancelCase =
            (!isProductUrn && dfSubscription?.subscriptionStatus === 'REVOKED') ||
            (!isProductUrn && dfSubscription?.subscriptionStatus === 'CANCELLED');
        let immutableSubscriptionCase = false;
        let immutableProductCase = false;
        let assetAssociationHideCase = approvalProperties?.approvalType === TaskGroupType.AssetAssociation
                && (approvalProperties?.ApprovalStatus === 'APPROVED' || approvalProperties?.ApprovalStatus === 'DENIED');
        if (isProductUrn) {
            const taskGroup = findTaskGroup(rawDataProduct?.taskGroups, taskGroupUrn, rawDataProduct?.proposedDataAssets);
            immutableProductCase =
                approvalProperties?.approvalType !== TaskGroupType.AssetAssociation &&
                ((isProductUrn && dataProduct?.productStatus === 'DENIED') ||
                (isProductUrn && dataProduct?.productStatus === 'PUBLISHED') ||
                (isProductUrn && groupDecision === 'DENIED'));
        } else {
            const taskGroup = findTaskGroup(rawSubscription?.taskGroups, taskGroupUrn);
            immutableSubscriptionCase =
                taskGroup?.info?.decision === 'DENIED' || taskGroup?.info?.decision === 'APPROVED';
        }

        const nonApproverCase = !approvalProperties?.ApproverRole;
        const productOwnerCase =
            isProductUrn &&
            approvalProperties?.ApproverRole?.includes('Product Owner') &&
            !approvalProperties?.ApproverRole?.includes(',');
        const dataAdminCase = GetDataAdminCase();

        const commonHideCase =
            immutableProductCase ||
            immutableSubscriptionCase ||
            nonApproverCase ||
            productOwnerCase ||
            dataAdminCase ||
            revokeCancelCase ||
            assetAssociationHideCase;

        const hasTierRole = approvalProperties?.ApproverRole?.includes('Tier');
        const isPackageOwner = approvalProperties?.ApproverRole?.includes('Package');

        switch (buttonId) {
            case 'request-button': {
                return (
                    commonHideCase ||
                    approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'DENIED'
                );
            }
            case 'approve-button': {
                return (
                    commonHideCase ||
                    approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'PARENT_APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'DELEGATED'
                );
            }
            case 'revoke-button': {
                return (
                    commonHideCase ||
                    approvalProperties?.ApprovalStatus !== 'APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'PARENT_APPROVED'
                );
            }
            case 'deny-button': {
                return (
                    commonHideCase ||
                    approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'PARENT_APPROVED' ||
                    approvalProperties?.ApprovalStatus === 'DELEGATED'
                );
            }
            case 'delegate-button': {
                const siblingApprovalReceived = disableDelegation(approvalProperties);
                return (
                    commonHideCase ||
                    !hasTierRole ||
                    Object.keys(taskGroupAndRolesMapper).length === 0 ||
                    siblingApprovalReceived
                );
            }
            case 'adhoc-approvers-button': {
                return (
                    commonHideCase ||
                    !(hasTierRole || (isProductUrn ? isPackageOwner : false)) ||
                    Object.keys(taskGroupAndRolesMapper).length === 0
                );
            }
            case 'revoke-delegate-button': {
                return commonHideCase || !(revokeRecords?.length !== 0 && !userAndGroupLoadingForRevoke);
            }
            case 'remove-button': {
                return commonHideCase || !(removeRecords?.length !== 0 && !userAndGroupLoadingForRemove);
            }
            case 'orange-banner': {
                return productOwnerCase || nonApproverCase || dataAdminCase;
            }
            case 'dropdown': {
                return (
                    HideButton('request-button') &&
                    HideButton('delegate-button') &&
                    HideButton('adhoc-approvers-button') &&
                    HideButton('revoke-delegate-button') &&
                    HideButton('remove-button')
                );
            }
            default:
                break;
        }
    }

    const tabBarExtraContent = () => {
        if (
            data?.dataProduct?.properties?.productVersion !== 'v1.0' ||
            data?.dataProduct?.properties?.latestVersion === false
        ) {
            return (
                <div style={{ fontSize: '14px' }}>
                    Additional data product approvals can be found in the
                    <a className="ant-btn-link" target="_blank" href={`/dataProduct/${urn}#history`} rel="noreferrer">
                        product history tab.
                    </a>
                </div>
            );
        }
        return '';
    };

    const shouldAllowAdditionalApprover = () => {
        // Product Edit MVP - hide ability to add additional approvers if the user is a package owner and the approval type is DATA_PRODUCT_EDIT
        return !(
            approvalProperties?.ApproverRole?.includes('Package Owners') &&
            approvalProperties?.approvalType === 'DATA_PRODUCT_EDIT'
        );
    };

    const actionsMenu = (
        <Menu mode="vertical" className="action-dropdown">
            <Menu.Item
                className={isProductUrn ? 'request-button' : 'request-info-button'}
                id="approval-actions-menu-change-request"
                hidden={HideButton('request-button')}
                disabled={applyDecisionInProgress}
                onClick={() => {
                    // route to changeRequest tab in entityTabs
                    routeToTab({ tabName: 'changeRequests', method: 'replace' });
                    setShowNewChangeRequest(true);
                }}
            >
                <img
                    src={requestChange}
                    alt="caretUp"
                    style={{ display: 'inline-block', height: '18px', width: '18px', marginRight: '8px' }}
                />
                {isProductUrn ? 'Request change' : 'Request information'}
            </Menu.Item>
            <Menu.Item
                className="delegate-approval"
                id="approval-actions-menu-delegate"
                style={{ display: 'flex', alignItems: 'center' }}
                hidden={HideButton('delegate-button')}
                disabled={applyDecisionInProgress}
                onClick={() => onButtonClick(true, ApproverDecision.Delegated, null)}
            >
                Delegate Approval
            </Menu.Item>
            <Menu.Item
                className="revoke-delegate"
                id="approval-actions-menu-revoke-delegate"
                style={{ display: 'flex', alignItems: 'center' }}
                disabled={applyDecisionInProgress}
                hidden={HideButton('revoke-delegate-button')}
                onClick={() => onButtonClick(true, ApproverDecision.RevokeDelegated, null)}
            >
                Revoke Approval Delegation
            </Menu.Item>
            {shouldAllowAdditionalApprover() && (
                <Menu.Item
                    className="adhoc-approvers"
                    id="approval-actions-menu-add-adhoc-approver"
                    disabled={applyDecisionInProgress}
                    style={{ display: 'flex', alignItems: 'center' }}
                    hidden={HideButton('adhoc-approvers-button')}
                    onClick={() => onButtonClick(true, ApproverDecision.AddAdhocApprovers, null)}
                >
                    Add additional approver
                </Menu.Item>
            )}
            <Menu.Item
                className="revoke-adhoc"
                id="approval-actions-menu-remove-adhoc-approvers"
                disabled={applyDecisionInProgress}
                style={{ display: 'flex', alignItems: 'center' }}
                hidden={HideButton('remove-button')}
                onClick={() => onButtonClick(true, ApproverDecision.RemoveAdhocApprovers, null)}
            >
                Remove additional approvers
            </Menu.Item>
        </Menu>
    );

    const accessGroupProp = {
        dataAccessGroupId:
            (dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup)?.dataAccessGroupId) || '',
        dataAccessGroupName:
            (dfSubscription?.dataAccessGroup && JSON.parse(dfSubscription?.dataAccessGroup)?.name) || '',
        resourceGroupId: (dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup)?.name) || '',
        aideId: (dfSubscription?.askID && JSON.parse(dfSubscription?.askID)?.name) || '',
        resourceGroupAlias:
            (dfSubscription?.resourceGroup && JSON.parse(dfSubscription?.resourceGroup)?.resourceGroupAlias) || '',
        hcdpIdentityData: subData?.dfSubscription?.hcdpIdentity,
        mode: AccessGroupManagerMode.ReadOnly,
        loading,
        approvalPage: true,
    };

    const getAssetAssociationName = () => {
        const matchedRecord = historyData?.getDataProductHistory?.find((history) => {
            if (
                history?.productActivity?.eventType === 'ASSET_ASSOCIATION_SUBMITTED' &&
                isJsonString(history?.productActivity?.notes)
            ) {
                const notes = JSON.parse(history?.productActivity?.notes as string);
                return notes?.rootTaskGroupUrn === latestTaskGroup;
            }
            return false;
        });
        return matchedRecord ? JSON.parse(matchedRecord?.productActivity?.notes as string)?.dataAssetName : '';
    };

    const getEntityTitle = () => {
        return isProductUrn ? dataProduct?.name.concat(' ', dataProduct?.productVersion) : rawSubscription?.name;
    };
    const getUniqueId = () => {
        return isProductUrn ? rawDataProduct?.properties?.uniqueId : rawSubscription?.info?.uniqueId;
    };

    const { data: latestDPUrnData, loading: latestDPUrnDataLoading } = useGetSearchResultsQuery({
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
                                values: [data?.dataProduct?.properties?.uniqueId || ''],
                            },
                            {
                                field: 'latestVersion',
                                values: ['true'],
                            },
                            {
                                field: 'productStatus',
                                values: [ProductStatus.Published],
                            },
                        ],
                    },
                ],
            },
        },
        skip: !data?.dataProduct?.properties?.uniqueId,
    });
    const latestDPUrn = latestDPUrnData?.search?.searchResults?.[0]?.entity?.urn || '';


    const {
        loading: latestDPLoading,
        error: latesDPError,
        data: latestDPData,
        refetch: latestDPRefetch,
    } = useGetDataProductQuery({
        variables: { urn: latestDPUrn || '' },
        skip: latestDPUrn === undefined || latestDPUrn === '',
    });

    useEffect(() => {
        if (latestDPUrnDataLoading || latestDPLoading || latestDPData === undefined) {
            return;
        }
        setLatestDataProduct(latestDPData?.dataProduct || undefined);
    }, [latestDPData, latestDPLoading]);

    const latestVersionDataProduct = useMemo<DataProduct | undefined>(() => {
        if (!latestDataProduct) {
            return undefined;
        }

        return queryResultToDataProduct(latestDataProduct, entityRegistry, mapRecords);
    }, [latestDataProduct, dataProduct]);

    return (
        <div>
            {refetchInProgress ? (
                <>
                    <UpdateInProgress title={dataProduct?.name.concat(' ', dataProduct?.productVersion)} />
                </>
            ) : latestDPLoading ? (
                <>
                    <QueryInProgress title={dataProduct?.name.concat(' ', dataProduct?.productVersion)} />
                </>
            ) : (
                <EntityContext.Provider
                    value={{
                        urn,
                        entityType,
                        entityData: isProductUrn ? productEntityData : subscriptionEntityData,
                        loading,
                        baseEntity: data,
                        updateEntity: () => Promise.resolve({}),
                        refetch: isProductUrn ? productRefetch : subRefetch,
                        dataNotCombinedWithSiblings: data,
                        routeToTab,
                        lineage: undefined,
                    }}
                >
                    <DataProductContext.Provider
                        value={{
                            urn,
                            raw: rawDataProduct,
                            approvalProperties,
                            original: mergeDataAssetsInContext(dataProduct, latestVersionDataProduct),
                            latestVersion: latestVersionDataProduct || dataProduct,
                            changes: changesDP,
                            refetch: productRefetch,
                            loading,
                            changeTab: (_newTab) => {},
                            clearChanges: () => {
                                setChangesDP({});
                            },
                            updateRootField: (k, v) => {
                                setChangesDP({
                                    ...changesDP,
                                    [k]: v,
                                });
                            },
                            updateDataset: (newChanges) => {
                                setChangesDP({
                                    ...changesDP,
                                    ...newChanges,
                                });
                            },
                            resetRootField: (k) => {
                                const { ...newChanges } = changesDP;
                                delete newChanges[k];
                                setChangesDP(newChanges);
                            },
                        }}
                    >
                        <DataUsageRightsContext.Provider
                            value={{
                                urn,
                                raw: subData?.dfSubscription,
                                approvalProperties,
                                original: dfSubscription,
                                changes: changesDS,
                                refetch: subRefetch,
                                loading,
                                changeTab: () => {},
                                clearChanges: () => {
                                    setChangesDS({});
                                },
                                updateRootField: (k, v) => {
                                    if (
                                        (['projectEndDate', 'projectStartDate'].includes(k) &&
                                            dfSubscription?.[k]?.valueOf() !== v?.valueOf()) ||
                                        (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                            dfSubscription?.[k] !== v)
                                    ) {
                                        setChangesDS({
                                            ...changesDS,
                                            [k]: v,
                                        });
                                    } else {
                                        const { ...newChanges } = changesDS;
                                        delete newChanges[k];
                                        setChangesDS(newChanges);
                                    }
                                },
                                updateDUR: (newChanges) => {
                                    let applyChanges = {};
                                    const cleanChanges = { ...changesDS };

                                    Object.keys(newChanges).forEach((k) => {
                                        if (
                                            (['projectEndDate', 'projectStartDate'].includes(k) &&
                                                dfSubscription?.[k]?.valueOf() !== newChanges[k]?.valueOf()) ||
                                            (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                                dfSubscription?.[k] !== newChanges[k])
                                        ) {
                                            applyChanges = {
                                                ...applyChanges,
                                                [k]: newChanges[k],
                                            };
                                        } else {
                                            delete cleanChanges[k];
                                        }
                                    });
                                    setChangesDS({
                                        ...cleanChanges,
                                        ...applyChanges,
                                    });
                                },
                                resetRootField: (k) => {
                                    const { ...newChanges } = changesDS;
                                    delete newChanges[k];
                                    setChangesDS(newChanges);
                                },
                            }}
                        >
                            {applyDecisionInProgress && (
                                <div className="decision-in-progress">
                                    <div className="left-alert-content">
                                        <img src={AlertBlueIcon} alt="Approval Processing" />
                                        <span>
                                            An update is being processed on this approval and will take a few minutes to
                                            reflect on the screens.
                                        </span>
                                    </div>
                                </div>
                            )}
                            <div className="product-approval-summary-card">
                                <Spin spinning={saving}>
                                    <CreateSuccessModel
                                        visible={successVisible}
                                        decision={okDecision}
                                        approvalType={approvalProperties?.approvalType}
                                    />
                                </Spin>
                            </div>
                            {(error && <ErrorSection />) || (
                                <ContentContainer>
                                    <HeaderAndTabs>
                                        <HeaderAndTabsFlex>
                                            <Header>
                                                <Container>
                                                    <ProductHeader>
                                                        <RowCard>
                                                            <AuditOutlined />
                                                            <>{title}</>
                                                        </RowCard>
                                                        <EntityTitle level={3}>{getEntityTitle()}</EntityTitle>
                                                        <UniqueId>{getUniqueId()}</UniqueId>
                                                        {isAssetAssociationApprovalPage &&
                                                        approvalProperties?.ApprovalStatus !== null &&
                                                        approvalProperties?.ApprovalStatus !== 'DENIED' ? (
                                                            <div>
                                                                One of Data Asset owners must decide if the {'  '}
                                                                {getEntityTitle()} data product should be associated to
                                                                the {getAssetAssociationName()} data asset.
                                                            </div>
                                                        ) : (
                                                            isAssetAssociationApprovalPage && (
                                                                <div>
                                                                    The {getAssetAssociationName()} data asset is no
                                                                    longer associated with {'  '}
                                                                    {getEntityTitle()} data product, and a decision by
                                                                    the Data Asset owner is no longer needed.
                                                                </div>
                                                            )
                                                        )}
                                                    </ProductHeader>
                                                    <DecisionButtonsContainer
                                                        style={
                                                            (HideButton('orange-banner') && { display: 'none' }) || {}
                                                        }
                                                    >
                                                        <NewStyledButton
                                                            isPrimary={false}
                                                            baseColor="#cf1322"
                                                            id="approval-action-deny"
                                                            style={{ marginRight: '8px' }}
                                                            hidden={HideButton('deny-button')}
                                                            disabled={applyDecisionInProgress}
                                                            onClick={() =>
                                                                onButtonClick(true, ApproverDecision.Denied, null)
                                                            }
                                                        >
                                                            {approvalProperties?.approvalType ===
                                                            TaskGroupType.SubscriptionReview
                                                                ? 'Revoke Subscription'
                                                                : 'Deny'}
                                                        </NewStyledButton>
                                                        <NewStyledButton
                                                            baseColor="#0066f5"
                                                            isPrimary
                                                            className="approve-button"
                                                            id="approval-action-approve"
                                                            hidden={HideButton('approve-button')}
                                                            disabled={applyDecisionInProgress}
                                                            onClick={async () => {
                                                                const data = await checkChangeRequest();
                                                                if (data?.search?.searchResults.length > 0) {
                                                                    onButtonClick(true, ApproverDecision.Pending, data);
                                                                } else {
                                                                    onButtonClick(
                                                                        true,
                                                                        ApproverDecision.Approved,
                                                                        data,
                                                                    );
                                                                }
                                                            }}
                                                        >
                                                            Approve
                                                        </NewStyledButton>
                                                        <NewStyledButton
                                                            baseColor="#cf1322"
                                                            isPrimary={false}
                                                            className="request-button"
                                                            id="approval-action-revoke"
                                                            hidden={HideButton('revoke-button')}
                                                            onClick={() =>
                                                                onButtonClick(true, ApproverDecision.Revoked, null)
                                                            }
                                                        >
                                                            Revoke approval
                                                        </NewStyledButton>
                                                    </DecisionButtonsContainer>
                                                    {approvalProperties?.ApprovalStatus &&
                                                        approvalProperties?.ApprovalStatus !== 'DENIED' && (
                                                            <Dropdown overlay={actionsMenu}>
                                                                <Button type="link" hidden={HideButton('dropdown')}>
                                                                    <img
                                                                        src={MoreActions}
                                                                        alt="more"
                                                                        style={{ marginLeft: '12px' }}
                                                                    />
                                                                </Button>
                                                            </Dropdown>
                                                        )}
                                                </Container>
                                                <EntityTabs tabs={tabsWithDefaults} selectedTab={routedTab} />
                                            </Header>
                                            <TabContent>
                                                {routedTab && <routedTab.component properties={routedTab.properties} />}
                                            </TabContent>
                                        </HeaderAndTabsFlex>
                                    </HeaderAndTabs>
                                    <ProfileSidebarResizer
                                        setSidePanelWidth={(width) =>
                                            setSidebarWidth(
                                                Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), MAX_SIDEBAR_WIDTH),
                                            )
                                        }
                                        initialSize={sidebarWidth}
                                    />
                                    <Sidebar $width={sidebarWidth}>
                                        <EntitySidebar sidebarSections={sideBarSectionsWithDefaults} />
                                    </Sidebar>
                                </ContentContainer>
                            )}
                        </DataUsageRightsContext.Provider>
                    </DataProductContext.Provider>
                </EntityContext.Provider>
            )}
        </div>
    );
};
