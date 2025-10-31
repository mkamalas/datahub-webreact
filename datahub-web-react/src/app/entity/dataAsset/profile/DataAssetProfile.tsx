import { useCallback, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { useGetDataAssetQuery } from '../../../../graphql/dataAsset.generated';
import { DataAsset, EntityType, OwnershipType } from '../../../../types.generated';
import { useUserContext } from '../../../context/useUserContext';
import { HandleFailedEntityLoad } from '../../../dataforge/shared';
import { ErrorSection } from '../../../shared/error/ErrorSection';
import SidebarGlossaryNodes from '../../../shared/sidebar/SidebarGlossaryNodes';
import { useEntityRegistry } from '../../../useEntityRegistry';
import EntityContext from '../../shared/EntityContext';
import { ANTD_GRAY } from '../../shared/constants';
import { EntityTabs } from '../../shared/containers/profile/header/EntityTabs';
import { EntityProfileNavBar } from '../../shared/containers/profile/nav/EntityProfileNavBar';
import { EntitySidebar } from '../../shared/containers/profile/sidebar/EntitySidebar';
import { SidebarOwnerSection } from '../../shared/containers/profile/sidebar/Ownership/sidebar/SidebarOwnerSection';
import { ProfileSidebarResizer } from '../../shared/containers/profile/sidebar/ProfileSidebarResizer';
import SidebarDomainsSubdomains from '../../shared/containers/profile/sidebar/SidebarDomainsSubdomains';
import { SidebarTagsSection } from '../../shared/containers/profile/sidebar/SidebarTagsSection';
import { getDataAssetPath, getDataForEntityType, useDataAssetRoutedTab } from '../../shared/containers/profile/utils';
import DataProfile from '../../shared/tabs/DataProfile/DataProfile';
import { DocumentationTab } from '../../shared/tabs/Documentation/DocumentationTab';
import { EntitySidebarSection, EntityTab } from '../../shared/types';
import { DataAssetHeader } from './DataAssetHeader';
import DataAssetSidebarStatus from './sidebar/DataAssetSidebarStatus';
import DataAssetDataProductsTab from './tab/DataAssetDataProductsTab';
import DataAssetHistoryTab from './tab/DataAssetHistoryTab';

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
    overflow: auto;
`;

const defaultTabDisplayConfig = {
    visible: (_, _1) => true,
    enabled: (_, _1) => true,
};

const defaultSidebarSection = {
    visible: (_, _1) => true,
};

export enum DataAssetTabType {
    Documentation = 'Documentation',
    Data_Products = 'Data Products',
    Data_Profile = 'Data Profile',
    History = 'History',
}

const DataAssetProfile = ({
    urn,
    entityType,
    hideBrowseBar = true,
}: {
    urn: string;
    entityType: EntityType;
    hideBrowseBar?: boolean;
}) => {
    const { loading, error, data, refetch } = useGetDataAssetQuery({
        variables: { urn },
    });

    const entityRegistry = useEntityRegistry();
    const history = useHistory();
    const isBrowsable = entityRegistry.getBrowseEntityTypes().includes(entityType);
    const showBrowseBar = isBrowsable && !hideBrowseBar;

    const userContext = useUserContext();
    const enableDataProfile = userContext?.platformPrivileges?.enableDataProfile || false;

    const [sidebarWidth, setSidebarWidth] = useState(window.innerWidth * 0.25);

    const tabs: EntityTab[] = [
        {
            name: DataAssetTabType.Documentation,
            tabRoute: "documentation",
            component: DocumentationTab,
        },
        {
            name: DataAssetTabType.Data_Products,
            tabRoute: "dataProducts",
            component: DataAssetDataProductsTab,
        },
        enableDataProfile && {
            name: DataAssetTabType.Data_Profile,
            tabRoute: "dataProfile",
            component: DataProfile,
        },
        {
            name: DataAssetTabType.History,
            tabRoute: "history",
            component: DataAssetHistoryTab,
        },
    ].filter(Boolean) as EntityTab[];
    const tabsWithDefaults = tabs.map((tab) => ({ ...tab, display: { ...defaultTabDisplayConfig, ...tab.display } }));

    const routedTab = useDataAssetRoutedTab(tabsWithDefaults);

    const sidebarSections: EntitySidebarSection[] = [
        {
            component: DataAssetSidebarStatus,
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:ApplicationId',
                glossaryNodeName: 'Application ID',
            },
        },
        {
            component: SidebarDomainsSubdomains,
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:Population',
                glossaryNodeName: 'Population',
            },
        },
        {
            component: SidebarGlossaryNodes,
            properties: {
                glossaryTermBaseUrn: 'urn:li:glossaryTerm:Classifications',
                glossaryNodeName: 'Data Classifications & Restrictions',
            },
        },
        {
            component: SidebarOwnerSection,
            properties: {
                defaultOwnerType: OwnershipType.TechnicalOwner,
            },
            readOnly: true,
        },
        {
            component: SidebarTagsSection,
            properties: {
                hasTags: true,
                hasTerms: true,
            },
            readOnly: false,
        },
    ];

    const sideBarSectionsWithDefaults = sidebarSections.map((sidebarSection) => ({
        ...sidebarSection,
        display: { ...defaultSidebarSection, ...sidebarSection.display },
    }));

    const assetEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataAsset,
                getOverrideProperties: () => ({}),
            })) ||
        null;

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
            history[method](getDataAssetPath(urn, entityRegistry, tabName, tabParams));
        },
        [history, entityType, urn, entityRegistry],
    );

    return (
        <>
          {!loading && (error || data?.dataAsset?.exists === false) && (
            <HandleFailedEntityLoad error={error} exists={false} entityType="Data Asset" />
          )}
          {!loading && !error && data?.dataAsset?.exists === true && (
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
              <>
                {showBrowseBar && <EntityProfileNavBar urn={urn} entityType={entityType} />}
                {(error && <ErrorSection />) || (
                  <ContentContainer>
                    <HeaderAndTabs>
                      <HeaderAndTabsFlex>
                        <Header>
                          <DataAssetHeader dataAsset={data?.dataAsset as DataAsset} isNameEditable />
                          <EntityTabs tabs={tabsWithDefaults} selectedTab={routedTab} />
                        </Header>
                        <TabContent>
                          {routedTab && <routedTab.component properties={{ hideLinksButton: true }} />}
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
              </>
            </EntityContext.Provider>
          )}
        </>
      );
};

export default DataAssetProfile;
