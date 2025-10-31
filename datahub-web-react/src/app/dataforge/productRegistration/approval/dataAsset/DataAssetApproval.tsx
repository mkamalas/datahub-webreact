import queryString from 'query-string';
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { useGetDataAssetQuery } from '../../../../../graphql/dataAsset.generated';
import { DataAsset, EntityType } from '../../../../../types.generated';
import EntityContext from '../../../../entity/shared/EntityContext';
import { ANTD_GRAY } from '../../../../entity/shared/constants';
import { EntityTabs } from '../../../../entity/shared/containers/profile/header/EntityTabs';
import { EntitySidebar } from '../../../../entity/shared/containers/profile/sidebar/EntitySidebar';
import { ProfileSidebarResizer } from '../../../../entity/shared/containers/profile/sidebar/ProfileSidebarResizer';
import {
    getDataForEntityType,
    useDataAssetApprovalsRoutedTab,
} from '../../../../entity/shared/containers/profile/utils';
import { EntitySidebarSection, EntityTab } from '../../../../entity/shared/types';
import { ErrorSection } from '../../../../shared/error/ErrorSection';
import useEntityRegistry from '../../../../useEntityRegistry';
import ApprovalsHeader from '../ApprovalsHeader';
import ApprovalHistory from '../tab/ApprovalHistory';
import ApprovalProgress from '../tab/ApprovalProgress';
import ChangeRequests from '../tab/ChangeRequests';
import DataAssetApprovalSummary from '../tab/DataAssetApprovalSummary';
import {
    DataAssetApprovalsSidebarApprovalStatus,
    DataAssetApprovalsSidebarApproverGroup,
    DataAssetApprovalsSidebarPendingDays,
    DataAssetApprovalsSidebarStatus,
    DataAssetApprovalsSidebarSubmitted,
} from './sidebar/DataAssetApprovalsSidebarComponents';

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

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DataAssetApprovalTabType {
    Approval_Progress = 'Approval Progress',
    Asset_Summary = 'Asset Summary',
    Requests = 'Requests',
    History = 'History',
}

const DataAssetApproval = ({ urn }: { urn: string }) => {
    const entityType = EntityType.DataAsset;
    const entityRegistry = useEntityRegistry();
    const history = useHistory();

    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);

    const [isCDOApprover, setIsCDOApprover] = useState(false);
    const [pendingRequests, setPendingRequests] = useState<number>(0);
    const [newReqFormData, setNewReqFormData] = useState<{ subject: string; details: string }>({
        subject: '',
        details: '',
    });
    const [hideSubmitButton, setHideSubmitButton] = useState<boolean>(false);

    const tabs: EntityTab[] = [
        {
            name: DataAssetApprovalTabType.Approval_Progress,
            tabRoute: 'approvalProgress',
            component: ApprovalProgress,
        },
        {
            name: DataAssetApprovalTabType.Asset_Summary,
            tabRoute: 'assetSummary',
            component: DataAssetApprovalSummary,
        },
        {
            name: DataAssetApprovalTabType.Requests,
            tabRoute: 'requests',
            component: ChangeRequests,
            properties: {
                notificationCount: pendingRequests || 0,
                newReqFormData,
                setNewReqFormData,
                hideSubmitButton,
                setHideSubmitButton,
            },
        },
        {
            name: DataAssetApprovalTabType.History,
            tabRoute: 'history',
            component: ApprovalHistory,
        },
    ];
    const tabsWithDefaults = tabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));

    const routedTab = useDataAssetApprovalsRoutedTab(tabsWithDefaults);

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DataAssetApprovalsSidebarStatus,
        },
        {
            component: DataAssetApprovalsSidebarSubmitted,
        },
        {
            component: DataAssetApprovalsSidebarPendingDays,
        },
        {
            component: DataAssetApprovalsSidebarApproverGroup,
            display: { visible: (_, _1) => isCDOApprover },
        },
        {
            component: DataAssetApprovalsSidebarApprovalStatus,
            display: { visible: (_, _1) => isCDOApprover },
        },
    ];

    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    function getDataAssetPath(urn: string, tabName?: string, tabParams?: Record<string, any>) {
        const tabParamsString = tabParams ? `?${queryString.stringify(tabParams)}` : '';
        if (!tabName) {
            return `/data-forge/approvals/${urn}${tabParamsString}`;
        }
        return `/data-forge/approvals/${urn}/${tabName}${tabParamsString}`;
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
            history[method](getDataAssetPath(urn, tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    const { loading, error, data, refetch } = useGetDataAssetQuery({ variables: { urn } });

    useEffect(() => {
        if (data) {
            if (data?.dataAsset?.approvalProperties?.ApproverRole?.includes('CDO Approvers')) {
                setIsCDOApprover(true);
            }
            setPendingRequests(data?.dataAsset?.approvalProperties?.pendingRequests || 0);
        }
    }, [data]);

    const assetEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataAsset,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    return (
        <>
            <EntityContext.Provider
                value={{
                    urn,
                    entityType,
                    entityData: assetEntityData,
                    loading,
                    baseEntity: data,
                    updateEntity: () => Promise.resolve({}),
                    refetch,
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
                                    <ApprovalsHeader entity={data?.dataAsset as DataAsset} />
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

export default DataAssetApproval;
