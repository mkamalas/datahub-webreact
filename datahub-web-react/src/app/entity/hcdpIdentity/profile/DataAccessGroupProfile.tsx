import { TeamOutlined } from '@ant-design/icons';
import { Spin } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components/macro';
import { useEntityExistsQuery, useGetGlobalSettingsInfoQuery } from '../../../../graphql/app.generated';
import { useGetHcdpIdentityQuery } from '../../../../graphql/hcdpIdentity.generated';
import { useAggregateAcrossEntitiesQuery } from '../../../../graphql/search.generated';
import { EntityType } from '../../../../types.generated';
import { AccessGroupManagerMode, AccessRole } from '../../../dataforge/dataUsageRights/AccessGroupManager';
import { ValidationBox } from '../../../dataforge/dataUsageRights/ValidationsBox';
import { MyDataSubscriptionTab } from '../../../dataforge/pages/MyDataSubscriptionTab';
import { HandleFailedEntityLoad, isCurrentUserDAGAdmin, isMemberActive } from '../../../dataforge/shared';
import { useGetAideAccount } from '../../../dataforge/useGetAideAccount';
import { useGetIdentityUrns } from '../../../dataforge/useGetUserIdentity';
import ShareButton from '../../../shared/share/ShareButton';
import useEntityRegistry from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import EntityContext from '../../shared/EntityContext';
import { ANTD_GRAY } from '../../shared/constants';
import { EntityTitle } from '../../shared/containers/profile/header/EntityName';
import { EntityTabs } from '../../shared/containers/profile/header/EntityTabs';
import { EntityProfileNavBar } from '../../shared/containers/profile/nav/EntityProfileNavBar';
import { EntitySidebar } from '../../shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '../../shared/containers/profile/sidebar/ProfileSidebarResizer';
import { getDataForEntityType, getHcdpIdentityPath, useDataAssetRoutedTab } from '../../shared/containers/profile/utils';
import { EntitySidebarSection, EntityTab } from '../../shared/types';
import { AdminRoleInstructions, ViewerRoleInstructions, accessGroupAppID, accessGroupResourceGroup, activeMembersCount, subscriptionCount } from './AccessGroupSideBar';
import { DataAccessGroupMembersTab } from '../../shared/tabs/HcdpIdentity/Members/DataAccessGroupMembersTab';
import { DataAccessGroupResourcesTab } from '../../shared/tabs/HcdpIdentity/LinkedResources/DataAccessGroupResourcesTab';

export enum DfDataAccessGroupTabType {
    Members = 'Members',
    Subscriptions = 'Subscriptions',
    LinkedResources = 'Linked Resources',
}

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const MAX_SIDEBAR_WIDTH = 800;
const MIN_SIDEBAR_WIDTH = 200;

const Sidebar = styled.div<{ $width: number }>`
    max-height: 100%;
    width: 20px;
    overflow: hidden;
    min-width: ${(props) => props.$width}px;
    padding-left: 20px;
    padding-right: 20px;
    padding-bottom: 20px;
`;
const defaultSidebarSection = {
    visible: (_, _1) => true,
};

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
`;

export default function DataAccessGroupProfile({ urn, hideBrowseBar = true }: { urn: string; hideBrowseBar?: boolean }) {
    const entityRegistry = useEntityRegistry();
    const entityType = EntityType.HcdpIdentity;
    const isBrowsable = entityRegistry.getBrowseEntityTypes().includes(entityType);
    const showBrowseBar = isBrowsable && !hideBrowseBar;
    const history = useHistory();
    const [saving, setSaving] = useState(false);
    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);
    const user = useGetAuthenticatedUser();
    const { loading, error, data, refetch: identityRefetch } = useGetHcdpIdentityQuery({
        variables: { urn },
    });

    const [enableLinkedResources, setEnableLinkedResources] = useState(false);

    const {
        loading: loadingList,
        data: globalValue,
        error: errorList,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorList) {
            setEnableLinkedResources(globalValue?.globalSettingsInfo?.enableLinkedResources || false)
        }
    }, [globalValue, loadingList, errorList]);

    const { loading: entityExistsloading, data: entityExists } = useEntityExistsQuery({ variables: { urn } });

    const dataAccessGroupName = data?.hcdpIdentity?.info?.dataAccessGroupName;
    const aideId = data?.hcdpIdentity?.info?.aideID;
    const mode = isCurrentUserDAGAdmin(user?.corpUser?.urn, data?.hcdpIdentity) ? AccessGroupManagerMode.UserMaintenance : AccessGroupManagerMode.ReadOnly;

    const [aideCompliant, setAideCompliance] = useState(true);

    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(
        aideId || '',
        !aideId,
    );

    const {
        identity: identityUrns,
        loading: loadingIdentityUrns,
        error: errorIdentityUrns,
    } = useGetIdentityUrns();

    const identitiesForSubsciptionAggregation = identityUrns?.map((id) => id?.urn);

    const {
        loading: subscriptionsDataLoading,
        data: subscriptionsData,
        error: subscriptionsDataError,
    } = useAggregateAcrossEntitiesQuery({
        variables: {
            input: {
                types: [EntityType.DfSubscription],
                query: "",
                orFilters: [{
                    and: [{
                        field: 'identity',
                        values: identitiesForSubsciptionAggregation,
                    },
                    {
                        field: 'subscriptionStatus',
                        values: ['ACTIVE'],
                    },
                    {
                        field: 'provisioningStatus',
                        values: ['SUCCESS'],
                    }
                    ],
                }],
                facets: ['identity'],
            },
        },
    });

    const subCount = subscriptionsData?.aggregateAcrossEntities?.facets
        ?.find((facet) => facet.field === 'identity')
        ?.aggregations?.find((aggregation) => aggregation.value === 'urn:li:hcdpIdentity:' + data?.hcdpIdentity?.dataAccessGroupId)
        ?.count

    const activeMemberCount = data?.hcdpIdentity?.members
        ?.filter((member) => isMemberActive(member))?.length || 0;

    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const identityEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.HcdpIdentity,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    const tabs: EntityTab[] = [
        {
            name: DfDataAccessGroupTabType.Members,
            tabRoute: 'members',
            component: DataAccessGroupMembersTab,
            properties: {
                urn,
                dataAccessGroupName,
                aideId,
                dataAccessGroupId: data?.hcdpIdentity?.dataAccessGroupId,
                resourceGroupId: data?.hcdpIdentity?.info?.resourceGroupId,
                resourceGroupAlias: data?.hcdpIdentity?.info?.resourceGroupAlias,
                hcdpIdentityData: data?.hcdpIdentity,
                loading,
                mode,
                hideActionsColumn: true,
            },
        },
        {
            name: DfDataAccessGroupTabType.Subscriptions,
            tabRoute: 'subscriptions',
            component: MyDataSubscriptionTab,
            properties: {
                accessGroupProfilePage: true,
                dataAccessGroupId: data?.hcdpIdentity?.dataAccessGroupId,
                hcdpIdentityUrn: data?.hcdpIdentity?.urn,
                approvalTab: false,
                loading: loading,
            },
        },
        ...(
            enableLinkedResources ? [
                {
                    name: DfDataAccessGroupTabType.LinkedResources,
                    tabRoute: 'resources',
                    component: DataAccessGroupResourcesTab,
                    properties: {
                        mode,
                        urn,
                        dataAccessGroupName,
                        aideId,
                        dataAccessGroupId: data?.hcdpIdentity?.dataAccessGroupId,
                        userData: data?.hcdpIdentity?.members,
                        allowedRole: mode === AccessGroupManagerMode.UserMaintenance ? AccessRole.All : AccessRole.None,
                    }
                }
            ] : []
        ),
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
            history[method](getHcdpIdentityPath(urn, entityRegistry, tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    const sidebarSections: EntitySidebarSection[] = [

        {
            component: accessGroupAppID,
            properties: { aideID: data?.hcdpIdentity?.info?.aideID },
        },
        {
            component: accessGroupResourceGroup,
            properties: { resourceGroup: data?.hcdpIdentity?.info?.resourceGroupAlias },
        },
        {
            component: activeMembersCount,
            properties: { activeMembersCount: activeMemberCount },
        },
        {
            component: subscriptionCount,
            properties: { subCount: subCount || 0 },
        },
        {
            component: AdminRoleInstructions,
        },
        {
            component: ViewerRoleInstructions,
        },


    ];
    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    return (
        <>
            {!loading && !entityExistsloading && (error || !entityExists) && (
                <HandleFailedEntityLoad error={error} exists={false} entityType="Identity" />
            )}
            {!error && !loading && !entityExistsloading && entityExists && (
                <EntityContext.Provider
                    value={{
                        urn,
                        entityType: EntityType.HcdpIdentity,
                        entityData: identityEntityData,
                        baseEntity: data,
                        loading,
                        dataNotCombinedWithSiblings: data,
                        updateEntity: () => Promise.resolve({}),
                        routeToTab,
                        refetch: identityRefetch,
                        lineage: undefined,
                    }}
                >
                    <Spin spinning={loading}>
                        {showBrowseBar && <EntityProfileNavBar urn={urn} entityType={entityType} />}
                        <ContentContainer>
                            <HeaderAndTabs>
                                <HeaderAndTabsFlex>
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'start',
                                            paddingBottom: '20px',
                                            paddingTop: '20px',
                                            borderBottom: '1px solid #CCCCCC',
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        <div style={{ padding: '15px' }}>
                                            <TeamOutlined style={{ fontSize: '18px', padding: '1px' }} />
                                            <span style={{ fontWeight: 'bold', fontSize: '12px', paddingLeft: '4px' }}>Data Access Group</span>
                                            <EntityTitle style={{ margin: '4px 0' }} level={3}>
                                                {dataAccessGroupName}
                                            </EntityTitle>
                                            <div className='dag-error-section'>
                                                {!aideCompliant && <ValidationBox id="aide-non-compliant" />}
                                            </div>
                                        </div>
                                        <div style={{ paddingRight: "20px", paddingTop: "10px" }}>
                                            <ShareButton entityType={EntityType.HcdpIdentity} urn={urn} name={dataAccessGroupName} />
                                        </div>
                                    </div>

                                    <Header>
                                        <EntityTabs tabs={tabsWithDefaults} selectedTab={useHCPRoutedTab} />
                                    </Header>
                                    <TabContent>
                                        {useHCPRoutedTab && <useHCPRoutedTab.component properties={useHCPRoutedTab.properties} />}
                                    </TabContent>
                                </HeaderAndTabsFlex>
                            </HeaderAndTabs>
                            <ProfileSidebarResizer
                                setSidePanelWidth={(width) =>
                                    setSidebarWidth(Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), MAX_SIDEBAR_WIDTH))
                                }
                                initialSize={sidebarWidth}
                            />
                            <Spin spinning={subscriptionsDataLoading}>
                                <Sidebar $width={sidebarWidth}>
                                    <EntitySidebar sidebarSections={sideBarSectionsWithDefaults} />
                                </Sidebar>
                            </Spin>

                        </ContentContainer>
                    </Spin>
                </EntityContext.Provider>
            )}
        </>
    );
}
