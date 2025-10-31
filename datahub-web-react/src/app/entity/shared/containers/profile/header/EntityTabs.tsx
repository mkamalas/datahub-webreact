import { Badge, Tabs } from 'antd';
import React, { useEffect } from 'react';
import styled from 'styled-components/macro';

import { useBaseEntity, useEntityData, useRouteToTab } from '@app/entity/shared/EntityContext';
import { EntityTab } from '@app/entity/shared/types';
import { EntityType } from '../../../../../../types.generated';

type Props = {
    tabs: EntityTab[];
    selectedTab?: EntityTab;
};

const UnborderedTabs = styled(Tabs)`
    &&& .ant-tabs-nav {
        margin-bottom: 0;
        &:before {
            border-bottom: none;
        }
    }
    &&& .ant-tabs-nav-wrap{
        border: 0px;
    }
`;

const Tab = styled(Tabs.TabPane)`
    font-size: 14px;
    line-height: 22px;
`;

export const EntityTabs = <T,>({ tabs, selectedTab }: Props) => {
    const { entityData, loading, entityType } = useEntityData();
    const routeToTab = useRouteToTab();
    const baseEntity = useBaseEntity<T>();

    const enabledTabs = tabs.filter((tab) => tab.display?.enabled(entityData, baseEntity));

    useEffect(() => {
        if (
            entityType === EntityType.DataAsset ||
            entityType === EntityType.DataProduct ||
            entityType === EntityType.DfSubscription ||
            entityType === EntityType.HcdpIdentity ||
            entityType === EntityType.DfSubscriptionBundle
        ) {
            if (!loading && !selectedTab && enabledTabs[0]) {
                routeToTab({ tabName: enabledTabs[0].tabRoute as string, method: 'replace' });
            }
        } else if (!loading && !selectedTab && enabledTabs[0]) {
                routeToTab({ tabName: enabledTabs[0].name, method: 'replace' });
            }
    }, [loading, enabledTabs, selectedTab, routeToTab, entityType]);

    return (
        <UnborderedTabs
            className='testtab'
            data-testid="entity-tab-headers-test-id"
            animated={false}
            activeKey={selectedTab?.name || ''}
            size="large"
            onTabClick={(tab: string) => {
                if (
                    entityType === EntityType.DataAsset ||
                    entityType === EntityType.DataProduct ||
                    entityType === EntityType.DfSubscription ||
                    entityType === EntityType.HcdpIdentity ||
                    entityType === EntityType.DfSubscriptionBundle
                ) {
                    const tabRoute = tabs.filter((t) => t?.name === tab)[0]?.tabRoute as string;
                    routeToTab({ tabName: tabRoute, method: 'replace' });
                } else {
                    routeToTab({ tabName: tab });
                }
            }}
        >
            {tabs.map((tab) => {
                const tabName = (tab.getDynamicName && tab.getDynamicName(entityData, baseEntity)) || tab.name;
                if (!tab.display?.enabled(entityData, baseEntity)) {
                    return <Tab tab={tabName} key={tab.name} disabled />;
                }
                return (
                    <Tab
                        tab={TabName({ tabName: tab.name, notificationCount: tab.properties?.notificationCount || 0 })}
                        key={tab.name}
                    />
                );
            })}
        </UnborderedTabs>
    );
};

const TabHeader = styled.div`
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 4px;
`;

const TabName = ({ tabName, notificationCount = 0 }: { tabName: string; notificationCount: number }) => {
    if (notificationCount > 0) {
        return (
            <TabHeader>
                {tabName}
                <Badge
                    count={notificationCount}
                    style={{
                        backgroundColor: '#0066F5',
                        fontSize: '15px',
                    }}
                />
            </TabHeader>
        );
    }
    return <>{tabName}</>;
};
