import { AuditOutlined } from '@ant-design/icons';
import { AccessGroupManager, AccessGroupManagerMode } from '@src/app/dataforge/dataUsageRights/AccessGroupManager';
import { MyDataSubscriptionTab } from '@src/app/dataforge/pages/MyDataSubscriptionTab';
import { ANTD_GRAY } from '@src/app/entity/shared/constants';
import { EntityTabs } from '@src/app/entity/shared/containers/profile/header/EntityTabs';
import { EntitySidebar } from '@src/app/entity/shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '@src/app/entity/shared/containers/profile/sidebar/ProfileSidebarResizer';
import {
    getDataForEntityType,
    useDataProductApprovalsRoutedTab,
} from '@src/app/entity/shared/containers/profile/utils';
import EntityContext from '@src/app/entity/shared/EntityContext';
import { EntitySidebarSection, EntityTab } from '@src/app/entity/shared/types';
import { ErrorSection } from '@src/app/shared/error/ErrorSection';
import useEntityRegistry from '@src/app/useEntityRegistry';
import { GetDfSubscriptionBundleQuery, useGetDfSubscriptionBundleQuery, useGetTaskGroupInfoQuery } from '@src/graphql/dfSubscriptionBundle.generated';
import { GetApprovalPropertiesQuery, useGetApprovalPropertiesQuery } from '@src/graphql/getApprovalProperties.generated';
import { CorpUser, EntityRelationship, EntityType, TaskGroup, TaskGroupType } from '@src/types.generated';
import { findTaskGroup } from '../../../shared';
import { Typography } from 'antd';
import queryString from 'query-string';
import { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import ChangeRequestsTab from '../ChangeRequestsTab';
import ApprovalHistory from '../tab/ApprovalHistory';
import {
    DFSubscriptionBundleApprovalsSidebarApprovalStatus,
    DFSubscriptionBundleApprovalsSidebarApproverGroup,
    DFSubscriptionBundleApprovalsSidebarPendingDays,
    DFSubscriptionBundleApprovalsSidebarStatus,
    DFSubscriptionBundleApprovalsSidebarSubmitted,
} from './sidebar/BundledSubscriptionSidebarComponents';
import BundledSubscriptionApprovalProgress from './tabs/BundledSubscriptionApprovalProgress';
import BundledSubscriptionProductSummary from './tabs/BundledSubscriptionProductSummary';
import BundledSubscriptionSubscriptionSummary from '../BundledSubscriptionSubscriptionSummary';
import moment from 'moment';
import { useGetAllGroupMembersQuery } from '@graphql/group.generated';
import { useGetAuthenticatedUser } from '@app/useGetAuthenticatedUser';
import AlertBlueIcon from '../../../../../images/AlertBlueIcon.svg';

const MAX_SIDEBAR_WIDTH = 800;
const MIN_SIDEBAR_WIDTH = 200;

const ContentContainer = styled.div`
    display: flex;
    height: auto;
    min-height: 85vh;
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

export enum DFSubscriptionBundleApprovalTabType {
    Approval_Progress = 'Approval Progress',
    Subscriptions_Summary = 'Subscriptions Summary',
    Products_Summary = 'Products Summary',
    Requests = 'Requests',
    History = 'History',
    Other_Subscriptions = 'Other Subscriptions',
    Access_Group = 'Access Group',
}

const DFSubscriptionBundleApproval = ({ urn, taskGroupUrn }: { urn: string; taskGroupUrn: string }) => {
    const entityType = EntityType.DfSubscriptionBundle;
    const entityRegistry = useEntityRegistry();
    const history = useHistory();
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);
    const [bundleData, setBundleData] = useState<GetDfSubscriptionBundleQuery | undefined>(undefined);

    const { loading, error, data, refetch: bundleRefetch } = useGetDfSubscriptionBundleQuery({
        variables: { urn },
        skip: !urn,
    });

    useEffect(() => {
        if (data) {
            setBundleData(data);
            const bundleCheck = checkRefresh(data?.dfSubscriptionBundle?.approvalProperties?.SubmissionDate || 0);
            const tgCheck = checkRefreshTaskGroup(data?.dfSubscriptionBundle?.taskGroups?.relationships as EntityRelationship[] || []);
            const rootLastModifiedCheck = checkRefreshRootTaskGroup(data);
            if (bundleCheck) {
                setRefetchInProgress(true);
            }
            if (rootLastModifiedCheck || tgCheck) {
                setApplyDecisionInProgress(true);
            }
            if (bundleCheck || tgCheck || rootLastModifiedCheck) {
                setTimeout(() => refetchBundle(data?.dfSubscriptionBundle), 20000);
            }
        }
    }, [data]);

    const firstSubscription = data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.[0];
    const taskGroupData = findTaskGroup(data?.dfSubscriptionBundle?.taskGroups, taskGroupUrn);

    const { loading: approvalLoading, data: approvalData } = useGetApprovalPropertiesQuery({
        variables: {
            urn: data?.dfSubscriptionBundle?.urn || '',
            taskGroupUrn: taskGroupUrn,
        },
        skip: !data?.dfSubscriptionBundle?.urn,
    });

    const [hideSubmitButton, setHideSubmitButton] = useState<boolean>(false);
    const [pendingRequests, setPendingRequests] = useState<number>(0);
    const [newReqFormData, setNewReqFormData] = useState<{ subject: string; details: string }>({
        subject: '',
        details: '',
    });
    const [applyDecisionInProgress, setApplyDecisionInProgress] = useState(false);
    const [refetchInProgress, setRefetchInProgress] = useState(false);
    const dataforgeCore = import.meta.env.REACT_APP_DATAFORGE_GROUP_URN;
    const user = useGetAuthenticatedUser();
    const { data: membersData } = useGetAllGroupMembersQuery({
        variables: { urn: dataforgeCore, start:0, count:100, },
    });
    const relationships = membersData && membersData.corpGroup?.relationships;
    const groupMembers = relationships?.relationships?.map((rel) => rel.entity as CorpUser) || [];
    const userInDataForgeGroup = groupMembers?.some((member) => member?.urn === user?.corpUser?.urn);

    const checkRefreshRootTaskGroup = function (data: GetDfSubscriptionBundleQuery | undefined) {
        const fiveMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 5, 'minutes').toDate().getTime();
        const relationships = data?.dfSubscriptionBundle?.taskGroups?.relationships || [];
        let lastModifiedTaskGroup = 0;
        if (relationships.length > 0) {
            const rootTaskGroup = relationships[0].entity as TaskGroup;
            lastModifiedTaskGroup = rootTaskGroup?.info?.decisionTimestamp || 0;
        }
        if (lastModifiedTaskGroup === 0) return true;
        return lastModifiedTaskGroup > fiveMinsAgo;
    };

    const checkRefresh = function (submissionDate) {
        const tenMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 10, 'minutes').toDate().getTime();
        return submissionDate > tenMinsAgo;
    };

    const checkRefreshTaskGroup = function (relationships: EntityRelationship[] | undefined) {
        const tenMinsAgo = moment().subtract(userInDataForgeGroup ? 0.3 : 10, 'minutes').toDate().getTime();
        let lastModifiedTaskGroup = 0;
        if (relationships && relationships?.length > 0) {
            const rootTaskGroup = relationships[0].entity as TaskGroup;
            const tgActivities = rootTaskGroup?.activity?.activities || [];
            if (tgActivities.length > 0) {
                lastModifiedTaskGroup = tgActivities[tgActivities.length - 1]?.AuditStamp?.time || 0;
            }
        }
        return lastModifiedTaskGroup > tenMinsAgo;
    };

    const refetchBundle = function (approvalData) {
        const bundleCheck = checkRefresh(approvalData?.getApprovalProperties?.SubmissionDate || 0);
        const tgCheck = checkRefreshTaskGroup(bundleData?.dfSubscriptionBundle?.taskGroups?.relationships as EntityRelationship[] || []);
        const rootLastModifiedCheck = checkRefreshRootTaskGroup(bundleData);
        if (bundleCheck || tgCheck || rootLastModifiedCheck) {
            bundleRefetch?.();
            setTimeout(() => refetchBundle(approvalData), 20000);
        }
        if (!bundleCheck) {
            setRefetchInProgress(false);
        }
        if (!rootLastModifiedCheck && !tgCheck) {
            setApplyDecisionInProgress(true);
        }
    };

    useEffect(() => {
        if (approvalLoading || !approvalData) {
            return;
        }

        if (approvalData) {
            setPendingRequests(approvalData?.getApprovalProperties?.pendingRequests || 0);
        }
    }, [approvalLoading, approvalData]);

    const tabs: EntityTab[] = [
        {
            name: DFSubscriptionBundleApprovalTabType.Approval_Progress,
            tabRoute: 'approvalProgress',
            component: BundledSubscriptionApprovalProgress,
            properties: {
                applyDecisionInProgress,
            }
        },
        {
            name: DFSubscriptionBundleApprovalTabType.Subscriptions_Summary,
            tabRoute: 'subscriptionsSummary',
            component: BundledSubscriptionSubscriptionSummary,
            properties: {
                profilePage: false,
                taskGroupUrn,
            }
        },
        {
            name: DFSubscriptionBundleApprovalTabType.Products_Summary,
            tabRoute: 'productsSummary',
            component: BundledSubscriptionProductSummary,
        },
        {
            name: DFSubscriptionBundleApprovalTabType.Requests,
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
            name: DFSubscriptionBundleApprovalTabType.History,
            tabRoute: 'history',
            component: ApprovalHistory,
        },
        {
            name: DFSubscriptionBundleApprovalTabType.Other_Subscriptions,
            tabRoute: 'otherSubscriptions',
            component: MyDataSubscriptionTab,
            properties: {
                approvalTab: true,
            },
        },
        {
            name: DFSubscriptionBundleApprovalTabType.Access_Group,
            tabRoute: 'accessGroup',
            component: AccessGroupManager,
            properties: {
                hideAdd: true,
                dataAccessGroupId: firstSubscription?.hcdpIdentity?.dataAccessGroupId,
                dataAccessGroupName: firstSubscription?.hcdpIdentity?.info?.dataAccessGroupName,
                resourceGroupId: firstSubscription?.hcdpIdentity?.info?.resourceGroupId,
                aideId:
                    firstSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.properties?.name ||
                    firstSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights?.info?.askID?.name,
                resourceGroupAlias: firstSubscription?.hcdpIdentity?.info?.resourceGroupAlias,
                hcdpIdentityData: firstSubscription?.hcdpIdentity,
                mode: AccessGroupManagerMode.ReadOnly,
                loading,
                approvalPage: true,
            },
        },
    ];

    const tabsWithDefaults = tabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));

    const routedTab = useDataProductApprovalsRoutedTab(tabsWithDefaults);

    function GetStatus(): string {
        return approvalData?.getApprovalProperties?.ApprovalStatus || '';
    }

    function getConsolidatedApproverRoles(): string {
        return data?.dfSubscriptionBundle?.info?.associatedSubscriptions?.flatMap(
            (subscription) => {
                return subscription?.approvalProperties?.ApproverRole?.split(', ') || [];
            }
        )
        ?.join(', ') || '';
    }
    function GetModifiedApproverRole(): string {
        const consolidatedApproverRoles = getConsolidatedApproverRoles();
        return Array.from(
            new Set(
                consolidatedApproverRoles?.split(', ').map((role) => {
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
        const consolidatedApproverRoles = getConsolidatedApproverRoles();
        return consolidatedApproverRoles === 'Data Admin'
            ? ''
            : GetModifiedApproverRole();
    }

    function GetDataAdminCase(): boolean {
        const consolidatedApproverRoles = getConsolidatedApproverRoles();
        return (
            (consolidatedApproverRoles?.includes('Data Admin') &&
                !consolidatedApproverRoles?.includes(',')) ||
            false
        );
    }

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DFSubscriptionBundleApprovalsSidebarStatus,
        },
        {
            component: DFSubscriptionBundleApprovalsSidebarSubmitted,
        },
        {
            component: DFSubscriptionBundleApprovalsSidebarPendingDays,
            properties: {
                approvalData
            },
        },
        {
            component: DFSubscriptionBundleApprovalsSidebarApproverGroup,
            properties: {
                approverRoleDisplay: GetApproverRole(),
            },
            display: { visible: (_, _1) => GetDataAdminCase() },
        },
        {
            component: DFSubscriptionBundleApprovalsSidebarApprovalStatus,
            properties: {
                approvalStatusDisplay: GetStatus(),
            },
            display: { visible: (_, _1) => GetDataAdminCase() },
        },
    ];

    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    function getDfBundledSubscriptionPath(
        urn: string,
        taskGroupUrn: string,
        tabName?: string,
        tabParams?: Record<string, any>,
    ) {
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
            history[method](getDfBundledSubscriptionPath(urn, taskGroupUrn || '', tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    const dfSubscriptionBundleEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const getEntityApprovalType = (taskGroupType: TaskGroupType): string => {
        switch (taskGroupType) {
            case TaskGroupType.SubscriptionRequest:
                return 'Subscription Submission Approval';
            case TaskGroupType.SubscriptionExtensionRequest:
                return 'Subscription Extension Approval';
            case TaskGroupType.SubscriptionUpgradeRequest:
                return 'Subscription Upgrade Approval';
            case TaskGroupType.SubscriptionUpgradeExtensionRequest:
                return 'Subscription Upgrade and Extension Approval';
            case TaskGroupType.SubscriptionBundleModification:
                return 'Subscription Addition Approval';
            default:
                return 'Subscription Approval';
        }
    };
    const getEntityTitle = (): string => {
        return data?.dfSubscriptionBundle?.info?.name || '';
    };
    const getUniqueId = (): string => {
        return data?.dfSubscriptionBundle?.info?.uniqueId || '';
    };

    return (
        <>
            {applyDecisionInProgress && (
                <div className="decision-in-progress">
                    <div className="left-alert-content">
                        <span>
                            An update is being processed on this approval and will take a few minutes to
                            reflect on the screens.
                        </span>
                    </div>
                </div>
            )}
            <EntityContext.Provider
                value={{
                    urn,
                    entityType,
                    entityData: dfSubscriptionBundleEntityData,
                    loading,
                    baseEntity: data,
                    updateEntity: () => Promise.resolve({}),
                    bundleRefetch,
                    dataNotCombinedWithSiblings: data,
                    routeToTab,
                    lineage: undefined,
                }}
            >
                {(error && <ErrorSection />) || (
                    <ContentContainer>
                        <HeaderAndTabs>
                            <HeaderAndTabsFlex>
                                <Header>
                                    <Container>
                                        <ProductHeader>
                                            <RowCard>
                                                <AuditOutlined />
                                                <>
                                                    {getEntityApprovalType(taskGroupData?.info?.taskGroupType as TaskGroupType,
                                                    )}
                                                </>
                                            </RowCard>
                                            <EntityTitle level={3}>{getEntityTitle()}</EntityTitle>
                                            <UniqueId>{getUniqueId()}</UniqueId>
                                        </ProductHeader>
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
                                setSidebarWidth(Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), MAX_SIDEBAR_WIDTH))
                            }
                            initialSize={sidebarWidth}
                        />
                        <Sidebar $width={sidebarWidth}>
                            <EntitySidebar sidebarSections={sideBarSectionsWithDefaults} />
                        </Sidebar>
                    </ContentContainer>
                )}
            </EntityContext.Provider>
        </>
    );
};

export default DFSubscriptionBundleApproval;
