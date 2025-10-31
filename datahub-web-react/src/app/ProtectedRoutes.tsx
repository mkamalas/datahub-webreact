import React, { useEffect, useState } from 'react';
import { Layout, Space } from 'antd';
import { Support, Feedback } from '@uhg-hcp-ui/zui';
import { DataForgePage } from './dataforge/DataForgePage';
import { useGetAuthenticatedUser } from './useGetAuthenticatedUser';
import EmbeddedPage from './embed/EmbeddedPage';
import { useEntityRegistry } from './useEntityRegistry';
import AppProviders from './AppProviders';
import EmbedLookup from './embed/lookup';
import { DownloadCsvComponent } from './DownloadCsvComponent';
import { urlEncodeUrn } from './entity/shared/utils';
import { Route, Switch, useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';

import DataHubTitle from '@app/DataHubTitle';
import EmbedRoutes from '@app/EmbedRoutes';
import { SearchRoutes } from '@app/SearchRoutes';
import { HomePage } from '@app/home/HomePage';
import { HomePage as HomePageV2 } from '@app/homeV2/HomePage';
import { IntroduceYourself } from '@app/homeV2/introduce/IntroduceYourself';
import { useSetUserPersona } from '@app/homeV2/persona/useUserPersona';
import { useSetUserTitle } from '@app/identity/user/useUserTitle';
import { OnboardingContextProvider } from '@app/onboarding/OnboardingContextProvider';
import { useIsThemeV2, useSetThemeIsV2 } from '@app/useIsThemeV2';
import { useSetAppTheme } from '@app/useSetAppTheme';
import { useSetNavBarRedesignEnabled } from '@app/useShowNavBarRedesign';
import { NEW_ROUTE_MAP, PageRoutes } from '@conf/Global';
import { getRedirectUrl } from '@conf/utils';

const StyledLayout = styled(Layout)`
    background-color: transparent;
`;

/**
 * Container for all views behind an authentication wall.
 */
export const ProtectedRoutes = (): JSX.Element => {
    useSetAppTheme();
    useSetThemeIsV2();
    useSetUserPersona();
    useSetUserTitle();
    useSetNavBarRedesignEnabled();

    const isThemeV2 = useIsThemeV2();
    const FinalHomePage = isThemeV2 ? HomePageV2 : HomePage;

    const me = useGetAuthenticatedUser();
    const location = useLocation();
    const history = useHistory();

    const showSupportComponent = (me && me.platformPrivileges.canAccessSupport) || false;
    const showFeedbackComponent = (me && me.platformPrivileges.canAccessFeedback) || false;
    const [employeeID, setEmployeeID] = useState<any>(null);
    const [employeeEmail, setEmployeeEmail] = useState<any>(null);
    const [employeeName, setEmployeeName] = useState<any>(null);
    // Set feedback service ID and QIDs to placeholder values.
    // These will be fetched and replaced by the GQL logic by reading from environment variables.
    const getFeedbackQIds = () => ({
        serviceID: 'FEEDBACK_SERVICE_ID',
        feedbackQID: 'FEEDBACK_QID',
        productQID: 'FEEDBACK_PRODUCT_QID',
        followUpQID: 'FEEDBACK_FOLLOWUP_QID',
        sentimentQID: 'FEEDBACK_SENTIMENT_QID',
        pageUrlQID: 'FEEDBACK_PAGEURL_QID',
        nameQID: 'FEEDBACK_NAME_QID',
        emailQID: 'FEEDBACK_EMAIL_QID',
        employeeIDQID: 'FEEDBACK_EMPLOYEEID_QID',
    });
    const record: { subUrn?: string } | null = null;

    useEffect(() => {
        if (location.pathname.indexOf('/Validation') !== -1) {
            history.replace(getRedirectUrl(NEW_ROUTE_MAP));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location]);

    useEffect(() => {
        const employeeProp =
            me?.corpUser?.properties?.customProperties?.filter((prop) => prop.key === 'employeeID') || [];
        setEmployeeName(me?.corpUser?.properties?.displayName || '');
        setEmployeeEmail(me?.corpUser?.properties?.email || '');
        setEmployeeID(employeeProp?.length > 0 ? employeeProp[0].value : '');
    }, [me]);
    const hideSupportAndFeedback = [
        '/data-forge/dataAssetRegistration/new',
        '/data-forge/productRegistration/new',
        '/data-forge/dataUsageRights/new/',
        '/data-forge/dataAccessGroups/new',
        '/data-forge/dataAssetRegistration/urn:li:dataAsset',
        '/data-forge/productRegistration/urn:li:dataProduct'
    ];
    const isHiddenPath = (path: string) => {
        const encodedSubUrn = urlEncodeUrn((record as unknown as { subUrn?: string })?.subUrn || '');
        return hideSupportAndFeedback.some(hiddenPath => path.startsWith(hiddenPath)) ||
        path.startsWith(`/data-forge/dataUsageRights/${encodedSubUrn}`);
    };
    const showSupportAndFeedback = !isHiddenPath(location.pathname);
    return (
        <AppProviders>
            <DownloadCsvComponent />
            <Layout style={{ height: '100%', width: '100%' }}>
                <StyledLayout className={isThemeV2 ? 'themeV2' : undefined}>
                    <Switch>
                        <Route exact path="/" render={() => <DataForgePage />} />
                        <Route path={PageRoutes.DATA_FORGE} render={() => <DataForgePage />} />
                        <Route path={PageRoutes.EMBED} render={() => <EmbedRoutes />} />
                        <Route path="/*" render={() => <SearchRoutes />} />
                    </Switch>
                </StyledLayout>
            </Layout>

            {showSupportAndFeedback && employeeID && employeeID?.length > 0 && (
                <div className="Support">
                    <Space size="middle">
                        {showFeedbackComponent && (
                            <Feedback
                                colorMode="light"
                                user={{
                                    name: employeeName,
                                    email: employeeEmail,
                                    employeeId: employeeID,
                                }}
                                qids={getFeedbackQIds()}
                            />
                        )}
                        {showSupportComponent && (
                            <Support
                                endpoint="/api/servicenow/postIncident"
                                placement="top"
                                employeeId={employeeID}
                                env="prod"
                                alertEndpoint="/api/servicenow/postIncident"
                                colorMode="light"
                            />
                        )}
                    </Space>
                </div>
            )}
        </AppProviders>
    );
};
