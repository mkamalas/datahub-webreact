import React, { useEffect, useState } from 'react';
import { Typography } from 'antd';
import styled from 'styled-components/macro';
import { RoutedTabs } from '../../shared/RoutedTabs';
import { ManageAccessGroupUsers } from './accessGroupUser/ManageAccessGroupUsers';
import { ManageDataProduct } from './dataproduct/ManageDataProduct';
import { ManageSubscriptions } from './subscription/ManageSubscriptions';
import { ManageLinkedResources } from './linkedResources/LinkedResources';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { useHistory } from 'react-router-dom';

const PageContainer = styled.div`
    padding-top: 20px;
    width: 100%;
    overflow-x: hidden;
    margin-bottom: 70px;
`;

const PageHeaderContainer = styled.div`
    && {
        padding-left: 24px;
    }
`;

const PageTitle = styled(Typography.Title)`
    && {
        margin-bottom: 12px;
    }
    color: #000;
    font-family: "Graphik UHG" !important;
    font-style: normal;
    font-weight: 600;
    font-size: 24px;
    line-height: 32px;
`;

const Content = styled.div`
    &&& .ant-tabs-nav {
        margin: 0;
    }
    color: #262626;
    height: calc(100vh - 60px);

    &&& .ant-tabs > .ant-tabs-nav .ant-tabs-nav-wrap {
        padding-left: 28px;
    }
`;

type ManageReportProps = {
    onDataAccessGroupSelect?: (
        selectedAskId: string,
        selectedResourceGroupId: string,
        selectedResourceGroupAlias: string,
        selectedAccessGroup: string,
        selectedAccessGroupUrn: string,
        selectedIdentityData: any,
        isDagAdmin: boolean,
    ) => any;
};

enum TabType {
    DataProducts = 'Data Products',
    Subscriptions = 'Subscriptions',
    AccessGroupUsers = 'Access Group Users',
    LinkedResources = 'Linked Resources',
}
const ENABLED_TAB_TYPES = [TabType.DataProducts, TabType.Subscriptions, TabType.AccessGroupUsers, TabType.LinkedResources];

/**
 * Component used for displaying the 'Manage Report' experience.
 */
export const ManageReport = ({ onDataAccessGroupSelect }: ManageReportProps) => {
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


    const getTabs = () => {
        return [
            {
                name: TabType.DataProducts,
                path: 'data_products',
                content: <ManageDataProduct />,
                display: {
                    enabled: () => true,
                },
            },
            {
                name: TabType.Subscriptions,
                path: 'subscriptions',
                content: <ManageSubscriptions />,
                display: {
                    enabled: () => true,
                },
            },
            {
                name: TabType.AccessGroupUsers,
                path: 'access_group_users',
                content: (
                    <ManageAccessGroupUsers
                        onDataAccessGroupSelect={(
                            applicationID,
                            resourceGroupId,
                            resourceGroup,
                            dataAccessGroup,
                            dataAccessGroupId,
                            identityData,
                            isDagAdmin,
                        ) => {
                            onDataAccessGroupSelect?.(
                                applicationID,
                                resourceGroupId,
                                resourceGroup,
                                dataAccessGroup,
                                dataAccessGroupId,
                                identityData,
                                isDagAdmin,
                            );
                        }}
                    />
                ),
                display: {
                    enabled: () => true,
                },
            },
            ...(
                enableLinkedResources ? [{
                    name: TabType.LinkedResources,
                    path: 'linked_resources',
                    content: <ManageLinkedResources />,
                    display: {
                        enabled: () => true,
                    },
                }] : []
            ),
        ].filter((tab) => ENABLED_TAB_TYPES.includes(tab.name));
    };

    const defaultTabPath = getTabs() && getTabs()?.length > 0 ? getTabs()[0].path : '';
    const onTabChange = () => null;

    return (
        <PageContainer>
            <PageHeaderContainer>
                <PageTitle level={3}>Report</PageTitle>
                <Typography.Paragraph type="secondary" style={{ color: "#595959", fontFamily: "Graphik UHG" }}>
                    Generate and download reports for Data Products, Subscriptions, Access Group Users and Linked Resources
                </Typography.Paragraph>
            </PageHeaderContainer>
            <Content>
                <RoutedTabs defaultPath={defaultTabPath} tabs={getTabs()} onTabChange={onTabChange} />
            </Content>
        </PageContainer>
    );
};
