import {
    BankOutlined,
    ControlOutlined,
    FilterOutlined,
    PushpinOutlined,
    SafetyCertificateOutlined,
    TeamOutlined,
    BarChartOutlined,
    ToolOutlined,
    AuditOutlined,
    UsergroupAddOutlined,
} from '@ant-design/icons';
import { Divider, Menu, Typography } from 'antd';
import React, { useState } from 'react';
import { Redirect, Route, Switch, useHistory, useLocation, useRouteMatch } from 'react-router';
import styled from 'styled-components';

import { useUserContext } from '@app/context/useUserContext';
import { ManageOwnership } from '@app/entity/ownership/ManageOwnership';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import { ManageViews } from '@app/entity/view/ManageViews';
import { ManageIdentities } from '@app/identity/ManageIdentities';
import { ManagePermissions } from '@app/permissions/ManagePermissions';
import { AccessTokens } from '@app/settings/AccessTokens';
import { Preferences } from '@app/settings/Preferences';
import { Features } from '@app/settings/features/Features';
import ManagePosts from '@app/settings/posts/ManagePosts';
import { ManageReport } from '@app/entity/report/ManageReport';
import { useAppConfig } from '@app/useAppConfig';
import { AccessGroupManager, AccessGroupManagerMode } from '../dataforge/dataUsageRights/AccessGroupManager';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';

const MenuItem = styled(Menu.Item)`
    display: flex;
    align-items: center;
`;

const PageContainer = styled.div`
    display: flex;
    overflow: auto;
    flex: 1;
`;

const SettingsBarContainer = styled.div`
    padding-top: 20px;
    border-right: 1px solid ${ANTD_GRAY[5]};
    display: flex;
    flex-direction: column;
`;

const SettingsBarHeader = styled.div`
    && {
        padding-left: 24px;
    }
`;

const PageTitle = styled(Typography.Title)`
    && {
        margin-bottom: 8px;
    }
    color: #000;
    font-family: "Graphik UHG" !important;
    font-style: normal;
    font-weight: 600;
    font-size: 24px;
    line-height: 32px;
`;

const ThinDivider = styled(Divider)`
    padding: 0px;
    margin: 0px;
    background-color: #E5E5E6;
`;

const ItemTitle = styled.span`
    margin-left: 8px;
    font-family: "Enterprise Sans VF";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
`;

const ItemGroup = styled(Menu.ItemGroup)`
    .ant-menu-item-group-title {
        color: rgba(0, 0, 0, 0.85);
        font-family: "Graphik UHG";
        font-size: 14px;
        font-style: normal;
        font-weight: 600;
        line-height: 22px;
    }
`;

const menuStyle = { width: 256, 'margin-top': 8, overflow: 'hidden auto' };

const NewTag = styled.span`
    padding: 4px 8px;
    margin-left: 8px;

    border-radius: 24px;
    background: #f1fbfe;

    color: #09739a;
    font-size: 12px;
`;

export const SettingsPage = () => {
    const [displayUserManagementUI, setDisplayUserManagementUI] = useState(false);
    const [selectedAskId, setSelectedAskId] = useState('');
    const [selectedResourceGroupId, setSelectedResourceGroupId] = useState('');
    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState('');
    const [selectedDataAccessGroupName, setSelectedDataAccessGroupName] = useState('');
    const [selectedDataAccessGroupId, setSelectedDataAccessGroupId] = useState('');
    const [selectedAccessGroupData, setSelectedAccessGroupData] = useState([]);
    const [isDagAdmin, setisDagAdmin] = useState(false);

    const onDAGSelect = (
        selectedAskId: string,
        selectedResourceGroupId: string,
        selectedResourceGroupAlias: string,
        selectedAccessGroup: string,
        selectedAccessGroupUrn: string,
        selectedIdentityData: any,
        isDagAdmin: boolean,
    ) => {
        setDisplayUserManagementUI(true);
        setSelectedAskId(selectedAskId);
        setSelectedResourceGroupId(selectedResourceGroupId);
        setSelectedResourceGroupAlias(selectedResourceGroupAlias);
        setSelectedDataAccessGroupName(selectedAccessGroup);
        setSelectedDataAccessGroupId(selectedAccessGroupUrn);
        setSelectedAccessGroupData(selectedIdentityData);
        setisDagAdmin(isDagAdmin);
    };

    /**
     * URL Paths for each settings page.
     */
    const me = useUserContext();
    const isAdmin =
        me.platformPrivileges !== undefined
            ? me?.platformPrivileges?.manageIngestion || false
            : false;

    const PATHS = [
        { path: 'tokens', content: <AccessTokens /> },
        { path: 'identities', content: <ManageIdentities version="v1" /> },
        { path: 'permissions', content: <ManagePermissions /> },
        ...(isAdmin ? [{ path: 'preferences', content: <Preferences /> }] : []),
        { path: 'views', content: <ManageViews /> },
        { path: 'ownership', content: <ManageOwnership /> },
        { path: 'report', content: <ManageReport onDataAccessGroupSelect={onDAGSelect} /> },
        { path: 'posts', content: <ManagePosts /> },
        { path: 'features', content: <Features /> },
    ];

    const onAccessGroupSubmit = () => {
        setDisplayUserManagementUI(false);
    };

    const onManageAccessGroupCancel = () => {
        setDisplayUserManagementUI(false);
    };

    /**
     * The default selected path, changed to views
     */
    // Optum Customization - since we are hiding preferences for non-admins, the default path must always be My Views
    const DEFAULT_PATH = isAdmin ? PATHS[4] :  PATHS[3];

    const { path, url } = useRouteMatch();
    const { pathname } = useLocation();

    const history = useHistory();
    const subRoutes = PATHS.map((p) => p.path.replace('/', ''));
    const currPathName = pathname.replace(path, '');
    const trimmedPathName = currPathName.endsWith('/') ? pathname.slice(0, pathname.length - 1) : currPathName;
    const splitPathName = trimmedPathName.split('/');
    const providedPath = splitPathName[1];
    const activePath = subRoutes.includes(providedPath) ? providedPath : DEFAULT_PATH.path.replace('/', '');

    const authMe = useGetAuthenticatedUser();
    const showReport = (authMe && authMe.platformPrivileges.viewLCRAReport) || false;
    const { config } = useAppConfig();

    const isPoliciesEnabled = config?.policiesConfig?.enabled;
    const isIdentityManagementEnabled = config?.identityManagementConfig?.enabled;
    const isViewsEnabled = config?.viewsConfig?.enabled;
    const { readOnlyModeEnabled } = config.featureFlags;

    const showPolicies = (isPoliciesEnabled && me && me?.platformPrivileges?.managePolicies) || false;
    const showUsersGroups = (isIdentityManagementEnabled && me && me?.platformPrivileges?.manageIdentities) || false;
    const showViews = isViewsEnabled || false;
    const showOwnershipTypes = me && me?.platformPrivileges?.manageOwnershipTypes;
    const showHomePagePosts = me && me?.platformPrivileges?.manageGlobalAnnouncements && !readOnlyModeEnabled;
    const showFeatures = me?.platformPrivileges?.manageIngestion; // TODO: Add feature flag for this

    const accessGroupProp = {
        dataAccessGroupName: selectedDataAccessGroupName || '',
        dataAccessGroupId: selectedDataAccessGroupId || '',
        onCancel: onManageAccessGroupCancel,
        onSubmit: onAccessGroupSubmit,
        mode: isDagAdmin ? AccessGroupManagerMode.UserMaintenance : AccessGroupManagerMode.ReadOnly, // if isDagAdmin is set to true then the manage user page will open in edit mode for admin view else in read only mode
        resourceGroupId: selectedResourceGroupId || '',
        aideId: selectedAskId || '',
        resourceGroupAlias: selectedResourceGroupAlias || '',
        hcdpIdentityData: selectedAccessGroupData || [],
    };

    return displayUserManagementUI ? (
        <>
            <div>
                <AccessGroupManager properties={accessGroupProp} />
            </div>
        </>
    ) : (
        <PageContainer>
            <SettingsBarContainer>
                <SettingsBarHeader>
                    <PageTitle level={3}>Admin</PageTitle>
                    <Typography.Paragraph type="secondary" style={{ color: '#595959', fontFamily: 'Graphik UHG' }}>
                        Manage Data Platform
                    </Typography.Paragraph>
                </SettingsBarHeader>
                <ThinDivider />
                <Menu
                    selectable={false}
                    mode="inline"
                    style={menuStyle}
                    selectedKeys={[activePath]}
                    onClick={(newPath) => {
                        history.replace(`${url}/${newPath.key}`);
                    }}
                >
                    {/*
                    <ItemGroup title="Developer">
                        <Menu.Item key="tokens">
                            <SafetyCertificateOutlined />
                            <ItemTitle>Access Tokens</ItemTitle>
                        </Menu.Item>
                    </Menu.ItemGroup>
                    */}
                    {(showPolicies || showUsersGroups) && (
                        <Menu.ItemGroup title="Access">
                            {showUsersGroups && (
                                <Menu.Item key="identities">
                                    <UsergroupAddOutlined />
                                    <ItemTitle>Users & Groups</ItemTitle>
                                </Menu.Item>
                            )}
                            {showPolicies && (
                                <Menu.Item key="permissions">
                                    <AuditOutlined />
                                    <ItemTitle>Permissions</ItemTitle>
                                </Menu.Item>
                            )}
                        </Menu.ItemGroup>
                    )}
                    {(showViews || showOwnershipTypes || showHomePagePosts || showFeatures) && (
                        <Menu.ItemGroup title="Manage">
                            {showFeatures && (
                                <MenuItem key="features">
                                    <ControlOutlined />
                                    <ItemTitle>Features</ItemTitle>
                                    <NewTag>New!</NewTag>
                                </MenuItem>
                            )}
                            {showViews && (
                                <Menu.Item key="views">
                                    <FilterOutlined /> <ItemTitle>My Views</ItemTitle>
                                </Menu.Item>
                            )}
                            {showOwnershipTypes && (
                                <Menu.Item key="ownership">
                                    <TeamOutlined /> <ItemTitle>Ownership Types</ItemTitle>
                                </Menu.Item>
                            )}
                            {showHomePagePosts && (
                                <Menu.Item key="posts">
                                    <PushpinOutlined /> <ItemTitle>Home Page Posts</ItemTitle>
                                </Menu.Item>
                            )}
                        </Menu.ItemGroup>
                    )}

                    {showReport && (
                        <Menu.ItemGroup title="Reports">
                            <Menu.Item key="report">
                                <BarChartOutlined /> <ItemTitle>Report</ItemTitle>
                            </Menu.Item>
                        </Menu.ItemGroup>
                    )}
                    {/* <Menu.ItemGroup title="Preferences">
                        <Menu.Item key="preferences">
                            <ToolOutlined/>
                            <ItemTitle>Appearance</ItemTitle>
                        </Menu.Item>
                    </Menu.ItemGroup>*/}
                </Menu>
            </SettingsBarContainer>
            <Switch>
                <Route exact path={path}>
                    <Redirect to={`${pathname}${pathname.endsWith('/') ? '' : '/'}${DEFAULT_PATH.path}`} />
                </Route>
                {PATHS.map((p) => (
                    <Route path={`${path}/${p.path.replace('/', '')}`} render={() => p.content} key={p.path} />
                ))}
            </Switch>
        </PageContainer>
    );
};
