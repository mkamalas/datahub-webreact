import React, { useState } from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import { Layout, message } from 'antd';

import { SearchablePage } from '../search/SearchablePage';
import { NoPageFound } from '../shared/NoPageFound';
import { DataForgeHomePage } from './DataForgeHomePage';
import { useAppConfig } from '../useAppConfig';
import DataForgeContext from './DataForgeContext';
import { DataForgePageHeader } from './DataForgePageHeader';
import { SearchPage } from '../search/SearchPage';
import { DatasetsPage } from './pages/DatasetsPage';
import { ProductRegistrationPage } from './productRegistration/ProductRegistrationPage';
import { DataUsageRightsPage } from './dataUsageRights/DataUsageRightsPage';
import { UnauthorizedPage } from '../authorization/UnauthorizedPage';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';
import { DataProductsApprovalsPage } from './pages/DataProductsApprovalsPage';
import { ProductApprovalAndSummary } from './productRegistration/approval/ProductApprovalAndSummary';
import { AccessGroupSetup } from './dataUsageRights/AccessGroupSetup';
import { DataAssetRegistrationPage } from './dataAssetRegistration/DataAssetRegistrationPage';
import { DataAccessGroupsPage } from './pages/DataAccessGroupsPage';
import { NewPredictionFormPage } from "../mlenrichments/NewPredictionForm";
import { PredictionDetails } from "../mlenrichments/PredictionDetailsPage";
import { DataAccessGroupRegistrationPage } from './dataUsageRights/DataAccessGroupRegistrationPage';
import { MLEnrichmentsPage } from '../mlenrichments/MLEnrichmentsPage';
import { MyDataCart } from './pages/MyDataCart';
import SubscriptionBundleActionForm from './dataUsageRights/SubscriptionBundleActionForm';

/**
 * Container for all views behind an authentication wall.
 */
const AuthorizationCheck = ({ children, user }: { children: React.ReactNode; user: any }): JSX.Element => {
    const viewSubscriptions = (user && user?.platformPrivileges?.viewSubscriptions) || false;

    if (!user) {
        return <>Loading</>;
    }
    if (user && !viewSubscriptions) {
        return <UnauthorizedPage />;
    }
    return <>{children}</>;
};

export const DataForgePage = (): JSX.Element => {
    const match = useRouteMatch();
    const [cart, setCart] = useState<string[]>([]);
    const appConfig = useAppConfig();
    const viewsEnabled = appConfig.config?.viewsConfig?.enabled;


    const me = useGetAuthenticatedUser();
    const showDataProductsApprovals = (me && me.platformPrivileges.dataProductApprovalEnabled) || false;

    const cartData: any[] = [
        {
            key: 'urn:li:dataProduct:c54dac4c-7cfb-4219-8788-8e94b53d6102',
            productName: 'Engineering Insights 1.0',
            productUrn: 'urn:li:dataProduct:c54dac4c-7cfb-4219-8788-8e94b53d6102',
            modalities: [
                {
                    datasets: ['urn:li:dataset:1'],
                    platform: {
                        name: 'Snowflake',
                        description: 'Snowflake',
                        platformType: 'DATA_PLATFORM',
                        platformLogo: '',
                    },
                    platformInstance: {
                        instanceId: 'Snowflake - uhg_dwaas',
                        description: 'Snowflake data warehouse as a service',
                        platformType: 'DATA_PLATFORM_INSTANCE',
                        platformLogo: '',
                    },
                }
            ],
            briefDescription: 'This product provides GitHub Enterprise and GitHub Cloud usage data across UHG. It presents the GitHub usage data in different formats that can be used to make data-driven decisions by businesses.',
        },
        {
            key: 'urn:li:dataProduct:8aeb729b-bd3f-4176-b443-47fdfb0bbb98',
            productName: 'Liveperson ETL Kafka Optum Insight - AARP Conversations Stage v1.0',
            productUrn: 'urn:li:dataProduct:8aeb729b-bd3f-4176-b443-47fdfb0bbb98',
            platformInstance: 'Kafka - kafka-clusters-gcp',
            modalities: [
                {
                    datasets: ['urn:li:dataset:1'],
                    platform: {
                        name: 'Kafka',
                        description: 'Kafka',
                        platformType: 'DATA_PLATFORM',
                        platformLogo: '',
                    },
                    platformInstance: {
                        instanceId: 'Kafka - kafka-clusters-gcp',
                        description: 'Kafka - kafka-clusters-gcp',
                        platformType: 'DATA_PLATFORM_INSTANCE',
                        platformLogo: '',
                    },
                },
                {
                    datasets: ['urn:li:dataset:2'],
                    platform: {
                        name: 'Snowflake',
                        description: 'Snowflake',
                        platformType: 'DATA_PLATFORM',
                        platformLogo: '',
                    },
                    platformInstance: {
                        instanceId: 'Snowflake - uhg_dwaas',
                        description: 'Snowflake data warehouse as a service',
                        platformType: 'DATA_PLATFORM_INSTANCE',
                        platformLogo: 'https://www.snowflake.com/wp-content/uploads/2019/06/Snowflake-logo.png',
                    },
                }
            ],
            briefDescription: 'Project: LP ETL Kafka LOB: Optum Insight - AARP Sub-project: Conversations Environment: Stage.',
        },
        {
            key: 'urn:li:dataProduct:65f2bf4d-5b95-446d-b06e-c19edb5b4b93',
            productName: 'UHCCORE-BASESECUREVIEW1-PROD v1.0',
            productUrn: 'urn:li:dataProduct:65f2bf4d-5b95-446d-b06e-c19edb5b4b93',
            modalities: [
                {
                    datasets: ['urn:li:dataset:2'],
                    platform: {
                        name: 'Snowflake',
                        description: 'Snowflake',
                        platformType: 'DATA_PLATFORM',
                        platformLogo: '',
                    },
                    platformInstance: {
                        instanceId: 'Snowflake - uhg_dwaas',
                        description: 'Snowflake data warehouse as a service',
                        platformType: 'DATA_PLATFORM_INSTANCE',
                        platformLogo: 'https://www.snowflake.com/wp-content/uploads/2019/06/Snowflake-logo.png',
                    },
                }
            ],
            briefDescription: 'Product for Prod Environment. This product will be used for UHC Business Analytical requirements in PROD Environment.. This product contains all consumable tables data from Unified Data Warehouse (UDW) BASESECUREVIEW1 except the Behavioral business line data.',
        }
    ];

    return (
        <DataForgeContext.Provider
            value={{
                cart,
                addToCart: (datasetUrn) => {
                    if (cart.includes(datasetUrn)) {
                        message.error('dataset already in cart!', 3);
                        return;
                    }

                    setCart([...cart, datasetUrn]);
                },
                removeFromCart: (datasetUrn) => {
                    if (datasetUrn === undefined) {
                        setCart([]);
                        return;
                    }

                    const i = cart.indexOf(datasetUrn);
                    if (i === -1) return;

                    setCart([...cart.slice(0, i), ...cart.slice(i + 1)]);
                },
            }}
        >
            <Layout>
                <Switch>
                    {/* use this to view or edit a subscription */}
                    {/* <Route path={`${match.path}/subscriptions/:urn`}> */}
                    {/*    <SubscriptionPage /> */}
                    {/* </Route> */}

                    <Route path={`${match.path}/productRegistration/:urn/:previousUrn?`}>
                        <SearchablePage>
                            <ProductRegistrationPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/dataUsageRights/:urn/:rootTaskGroupUrn?/:tab?`}>
                        <AuthorizationCheck user={me}>
                            <SearchablePage>
                                <DataUsageRightsPage />
                            </SearchablePage>
                        </AuthorizationCheck>
                    </Route>

                    {/* New Route for Bundled Subscription Action */}
                    <Route path={`${match.path}/dfSubscriptionBundle/:action(extend|upgrade|add)/:urn/:rootTaskGroupUrn?/:tab?`}>
                        <AuthorizationCheck user={me}>
                            <SearchablePage>
                                <SubscriptionBundleActionForm />
                            </SearchablePage>
                        </AuthorizationCheck>
                    </Route>

                    {showDataProductsApprovals && (
                        <Route path={`${match.path}/approvalSummary`}>
                            <SearchablePage>
                                <DataProductsApprovalsPage />
                            </SearchablePage>
                        </Route>
                    )}

                    <Route path={`${match.path}/approvals/:urn/:taskGroupUrn?/:tab?`}>
                        <SearchablePage>
                            <ProductApprovalAndSummary />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/dataAssetRegistration/:urn`}>
                        <SearchablePage>
                            <DataAssetRegistrationPage />
                        </SearchablePage>
                    </Route>

                    {/* static route for new dag form */}
                    <Route path={`${match.path}/dataAccessGroups/new`}>
                        <SearchablePage>
                            <DataAccessGroupRegistrationPage />
                        </SearchablePage>
                    </Route>


                    <Route path={`${match.path}/datasets/:tab/:dagUrn?`}>
                        <SearchablePage>
                            <DatasetsPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/datasets`}>
                        <SearchablePage>
                            <DatasetsPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/datasets/myAccessGroups/:dagUrn?`}>
                        <SearchablePage>
                            <DataAccessGroupsPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/accessGroupSetup`}>
                        <SearchablePage>
                            <AccessGroupSetup />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/search`}>
                        <SearchablePage viewsEnabled={viewsEnabled}>
                            <SearchPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/mlenrichments/newPrediction`}>
                        <SearchablePage>
                            <NewPredictionFormPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/mlenrichments/predictionDetails/:urn`}>
                        <SearchablePage>
                            <PredictionDetails />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/mlenrichments/:tab`}>
                        <SearchablePage>
                            <MLEnrichmentsPage />
                        </SearchablePage>
                    </Route>

                    <Route path={`${match.path}/cart`}>
                        <SearchablePage>
                            <MyDataCart
                                showCartTitle
                                showEmptyCart
                                showAddItemsToCart={false}
                                showCheckout
                                showSelection={true}
                                showSearch
                                showDeleteCartItem
                                showEditCart={false}
                                emptyCartText='Empty cart'
                            />
                        </SearchablePage>
                    </Route>

                    <Route path={match.path}>
                        <DataForgePageHeader useSearch={false} />
                        <DataForgeHomePage />
                    </Route>

                    <Route path={match.path} component={NoPageFound} />

                </Switch>
            </Layout>
        </DataForgeContext.Provider>
    );
};
