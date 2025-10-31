import { Tabs } from 'antd';
import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { MyDataAssetsTab } from './MyDataAssetsTab';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { useGetSearchResultCountsQuery } from '../../../graphql/search.generated';
import { EntityType } from '../../../types.generated';
import { AccessGroupManager, AccessGroupManagerMode } from '../dataUsageRights/AccessGroupManager';
import { CSVUploadManageIngestionPage } from './CSVUploadManageIngestionPage';
import { DataProductsTab } from './DataProductsTab';
import './DatasetsPage.less';
import { DatasetsTab } from './DatasetsTab';
import { MyDataAccessGroupsTab } from './MyDataAccessGroupsTab';
import { MyDataSubscriptionTab } from './MyDataSubscriptionTab';
import { StyledBadge } from '@src/app/shared/styleUtils';
import AlertIcon from '../../../images/Count.svg';

export const DatasetsPage = (): JSX.Element => {
    const me = useGetAuthenticatedUser();
    const { tab } = useParams<{ tab: string }>();
    const { dagUrn } = useParams<{ dagUrn: string }>();

    const [selectedRgUrn, setSelectedRgUrn] = useState(dagUrn);
    const [activeTabKey, setActiveTabKey] = useState(tab || 'dataAssets');
    const [productCount, setProductCount] = useState(0);
    const [subCount, setSubCount] = useState(0);
    const { state } = useLocation();
    const manageUsers = state ? state?.manageUsers : '';
    const resourceGroupAlias = state ? state?.resourceGroupAlias : '';
    const dataAccessGroupName = state ? state?.dataAccessGroupName : '';
    const aideId = state ? state?.aideId : '';
    const validIdentityRolesToManage = state ? state?.validIdentityRolesToManage : '';
    const validPrmRolesToManage = state ? state?.validPrmRolesToManage : '';
    const isUploadPermissionEnabled =
        (me && me?.platformPrivileges?.enableBusinessMetadataEnrichmentFromUI) || false;


    const [displayUserManagementUI, setDisplayUserManagementUI] = useState(false);
    const [selectedResourceGroupId, setSelectedResourceGroupId] = useState('');
    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState('');
    const [selectedDataAccessGroupName, setSelectedDataAccessGroupName] = useState('');
    const [selectedDataAccessGroupId, setSelectedDataAccessGroupId] = useState('');
    const [accessGroupManagerMode, setAccessGroupManagerMode] = useState<AccessGroupManagerMode>();
    const [selectedAccessGroupData, setSelectedAccessGroupData] = useState<any>([]);
    const [selectedApplicationId, setSelectedApplicationId] = useState('');

    const onAccessGroupSubmitOrCancel = () => {
        setDisplayUserManagementUI(false);
    };

    const handleAccessGroupSelect = (
        applicationId: any,
        resourceGroupId: any,
        resourceGroupAlias: any,
        dataAccessGroupName: any,
        dataAccessGroupId: any,
        accessGroupData: any,
        accessGroupManagerMode?: AccessGroupManagerMode,
    ) => {
        setDisplayUserManagementUI(true);

        setAccessGroupManagerMode(accessGroupManagerMode);
        setSelectedResourceGroupId(resourceGroupId);
        setSelectedResourceGroupAlias(resourceGroupAlias);
        setSelectedDataAccessGroupId(dataAccessGroupId);
        setSelectedApplicationId(applicationId);
        setSelectedDataAccessGroupName(dataAccessGroupName);
        setSelectedAccessGroupData(accessGroupData);
    }

    const location = useLocation();

    // Update activeKey when the route changes
    useEffect(() => {
        const path = location.pathname?.replace('/data-forge/datasets/', '');
        const tabName = path?.split('/')[0]; // Extracts the first part of the path
        setActiveTabKey(tabName ?? 'dataAssets');
    }, [location.pathname]);

    const onTabChange = (activeKey, option?) => {
        setSelectedRgUrn(option);
        setActiveTabKey(activeKey);
    };

    const { data: myProductTasks } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'owners',
                        values: [me?.corpUser?.urn || ''],
                    }, {
                        field: 'taskStatus',
                        values: ['PENDING'],
                    }, {
                        field: 'type',
                        values: ['CHANGE_REQUEST'],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
    });

    const { data: mySubTasks } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'owners',
                        values: [me?.corpUser?.urn || ''],
                    }, {
                        field: 'taskStatus',
                        values: ['PENDING'],
                    }, {
                        field: 'type',
                        values: ['INFORMATION_REQUEST'],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
    });

    useEffect(() => {
        const productActions = myProductTasks?.search?.total || 0;

        setProductCount(productActions);
    }, [myProductTasks]);

    useEffect(() => {
        const subscriptionActions = mySubTasks?.search?.total || 0;

        setSubCount(subscriptionActions);
    }, [mySubTasks]);

    const accessGroupName = {
        dataAccessGroupName: selectedDataAccessGroupName || '',
        dataAccessGroupId: selectedDataAccessGroupId || '',
        onCancel: onAccessGroupSubmitOrCancel,
        onSubmit: onAccessGroupSubmitOrCancel,
        mode: accessGroupManagerMode,
        resourceGroupId: selectedResourceGroupId || '',
        aideId: selectedApplicationId || '',
        resourceGroupAlias: selectedResourceGroupAlias || '',
        hcdpIdentityData: selectedAccessGroupData || [],
    };

    return displayUserManagementUI ? (
        <AccessGroupManager properties={accessGroupName} />
    ) : (
        <div className="my-data-wrapper-dataset-page">
            <h1>My Data</h1>
            <Tabs className="my-data-tabs" type="card" activeKey={activeTabKey} onChange={onTabChange}>
                <Tabs.TabPane tab="Data Assets" key="dataAssets">
                    <MyDataAssetsTab />
                </Tabs.TabPane>
                <Tabs.TabPane
                    tab={
                        <>
                            <span style={{ margin: '5px' }}>Data Products</span>
                            <StyledBadge
                                count={productCount > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined}
                                style = {{ height: '20px', paddingLeft: '0px', paddingRight: '0px'}}
                            />
                        </>
                    }
                    key="myProduct"
                >
                    <DataProductsTab />
                </Tabs.TabPane>

                <Tabs.TabPane tab="Datasets" key="myDataset">
                    <DatasetsTab />
                </Tabs.TabPane>

                <Tabs.TabPane
                    tab={
                        <>
                            <span style={{ margin: '5px' }}>Subscriptions</span>
                            <StyledBadge
                                count={subCount > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined}
                                style = {{ height: '20px', paddingLeft: '0px', paddingRight: '0px'}}
                            />
                        </>
                    }
                    key="mySubscriptions"
                >
                    <MyDataSubscriptionTab dagUrn={selectedRgUrn} />
                </Tabs.TabPane>

                <Tabs.TabPane tab="Access Groups" key="myAccessGroups">
                    <MyDataAccessGroupsTab
                        onSubscriptionLinkClick={(hcdpIdentityUrn) => onTabChange('mySubscriptions', hcdpIdentityUrn)}
                        onDataAccessGroupSelect={handleAccessGroupSelect}
                        dagUrn={dagUrn}
                        manageUsers={manageUsers}
                        resourceGroupAlias={resourceGroupAlias}
                        dataAccessGroupName={dataAccessGroupName}
                        aideId={aideId}
                        hasIdentityRolesToManage={validIdentityRolesToManage}
                        hasPrmRolesToManage={validPrmRolesToManage}
                    />
                </Tabs.TabPane>

                {isUploadPermissionEnabled && (
                    <Tabs.TabPane tab="Uploaded Files" key="myuploadedfiles">
                        <CSVUploadManageIngestionPage />
                    </Tabs.TabPane>
                )}
            </Tabs>
        </div>
    );
};
