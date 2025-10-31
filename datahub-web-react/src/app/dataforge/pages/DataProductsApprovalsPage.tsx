import React, { useMemo, useState, useEffect } from 'react';
import './DataProductApprovalsPage.less';
import { useLocation, useParams } from 'react-router';
import { Tabs, message } from 'antd';
import { ApprovedDataProductsTab } from './ApprovedDataProductsTab';
import { EntityType } from '../../../types.generated';
import { ApprovedSubscriptionTab } from './ApprovedSubscriptionTab';
import { useGetSearchResultCountsQuery } from '../../../graphql/search.generated';
import { useUserContext } from '../../context/useUserContext';
import { ApprovedDataAssetsTab } from './ApprovedDataAssetsTab';
import { StyledBadge } from '@src/app/shared/styleUtils';
import AlertIcon from '../../../images/Count.svg';

export const DataProductsApprovalsPage = (): JSX.Element => {
    const [activeTabKey, setActiveTabKey] = useState('myApprovedProduct');
    const [productActions, setProductActions] = useState(0);
    const [subActions, setSubActions] = useState(0);
    const [dataAssetActions, setDataAssetActions] = useState(0);
    const userContext = useUserContext();
    const { user } = userContext;

    const onTabChange = (activeKey) => {
        setActiveTabKey(activeKey);
    };
    const { tab } = useParams<{ tab: string }>();

    useEffect(() => {
        if (tab) {
            setActiveTabKey(tab);
        }
    }, [tab]);

    const {
        data: actionsProduct,
        loading: loadingActionsProduct,
        error: errorActionsProduct,
    } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                start: 0,
                count: 0,
                query: "/q parentUrn: *dataProduct*",
                orFilters: [{
                    and: [{
                            field: 'taskStatus',
                            values: ['PENDING'],
                        }, {
                            field: 'owners',
                            values: [user?.urn || ''],
                        }, {
                            field: 'type',
                            values: ['APPROVAL'],
                        }
                    ]
                }]
            }
        },
    });

    const {
        data: actionsSub,
        loading: loadingActionsSub,
        error: errorActionsSub,
    } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: "/q parentUrn: *dfSubscription*",
                start: 0,
                count: 0,
                orFilters: [{
                    and: [{
                            field: 'taskStatus',
                            values: ['PENDING'],
                        }, {
                            field: 'owners',
                            values: [user?.urn || ''],
                        }, {
                            field: 'type',
                            values: ['APPROVAL'],
                        }
                    ]
                }]
            }
        },
    })

    const {
        data: actionsDataAsset,
        loading: loadingActionsDataAsset,
        error: errorActionsDataAsset,
    } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                start: 0,
                count: 0,
                query: "/q parentUrn: *dataAsset*",
                orFilters: [{
                    and: [{
                            field: 'taskStatus',
                            values: ['PENDING'],
                        }, {
                            field: 'owners',
                            values: [user?.urn || ''],
                        }, {
                            field: 'type',
                            values: ['APPROVAL'],
                        }
                    ]
                }]
            }
        },
    });

    useMemo(() => {
        if (!loadingActionsSub && errorActionsSub) {
            message.error(`Error fetching Subscription Actions: ${errorActionsSub.message}`, 5);
        }
    }, [loadingActionsSub, errorActionsSub]);

    useMemo(() => {
        if (!loadingActionsProduct && errorActionsProduct) {
            message.error(`Error fetching Subscription Actions: ${errorActionsProduct.message}`, 5);
        }
    }, [loadingActionsProduct, errorActionsProduct]);

    useMemo(() => {
        if (!loadingActionsProduct && errorActionsDataAsset) {
            message.error(`Error fetching Data Asset Actions: ${errorActionsDataAsset.message}`, 5);
        }
    }, [loadingActionsDataAsset, errorActionsDataAsset]);

    useEffect(() => {
        const productActionsVal = actionsProduct?.search?.total || 0;
        setProductActions(productActionsVal);
    }, [actionsProduct, actionsSub]);

    useEffect(() => {
        const subscriptionActions = actionsSub?.search?.total || 0;
        setSubActions(subscriptionActions);
    }, [actionsProduct, actionsSub]);

    useEffect(() => {
        const dataAssetActions = actionsDataAsset?.search?.total || 0;
        setDataAssetActions(dataAssetActions);
    }, [actionsDataAsset]);

    const location = useLocation();

    // Update activeKey when the route changes
    useEffect(() => {
        const path = location.pathname?.replace(/^\/data-forge\/approvalSummary\/?/, '');
        setActiveTabKey(path || 'myApprovedProduct');
    }, [location.pathname]);

    return (
        <div className="my-data-wrapper">
            <h1>Actions</h1>
            <Tabs className="my-data-tabs" type="card" activeKey={activeTabKey} onChange={onTabChange}>
                    <Tabs.TabPane
                        tab={
                            <>
                                <span style={{ margin: '5px' }}>Data Product Approvals</span>
                                <StyledBadge
                                    count={productActions > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined}
                                    style = {{ height: '20px', paddingLeft: '0px', paddingRight: '0px'}}
                                />
                            </>
                        }
                        key="myApprovedProduct"
                    >
                        <ApprovedDataProductsTab />
                    </Tabs.TabPane>
                    <Tabs.TabPane
                        tab={
                            <>
                                <span style={{ margin: '5px' }}>Subscription Approvals</span>
                                <StyledBadge
                                    count={subActions > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined}
                                    style = {{ height: '20px', paddingLeft: '0px', paddingRight: '0px'}}
                                />
                            </>
                        }
                        key="myApprovedSubscriptions"
                    >
                        <ApprovedSubscriptionTab />
                    </Tabs.TabPane>
                    <Tabs.TabPane
                        tab={
                            <>
                                <span style={{ margin: '5px' }}>Data Asset Approvals</span>
                                <StyledBadge
                                    count={dataAssetActions > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined}
                                    style = {{ height: '20px', paddingLeft: '0px', paddingRight: '0px'}}
                                />
                            </>
                        }
                        key="myApprovedDataAssets"
                    >
                        <ApprovedDataAssetsTab />
                    </Tabs.TabPane>
                </Tabs>
        </div>
    );
};
