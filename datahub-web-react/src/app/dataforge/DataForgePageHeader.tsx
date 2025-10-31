import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {Col, Layout, Row, Space, Image, message, Typography, Button} from 'antd';
import { MenuOutlined , ShoppingCartOutlined } from '@ant-design/icons';
import styled, { useTheme } from 'styled-components';
import { useHistory, useLocation } from 'react-router';
import * as QueryString from 'query-string';
import { useAppConfig } from '../useAppConfig';
import {
    useGetAutoCompleteMultipleResultsLazyQuery,
    useGetSearchResultCountsQuery,
} from '../../graphql/search.generated';
import '../../DataForge.less';
import { SearchBar } from '../search/SearchBar';
import { CorpUser, EntityType, FacetFilterInput } from '../../types.generated';
import analytics from '../analytics/analytics';
import { EventType } from '../analytics';
import { navigateToSearchUrl } from '../search/utils/navigateToSearchUrl';
import { useEntityRegistry } from '../useEntityRegistry';
import useFilters from '../search/utils/useFilters';
import { PageRoutes } from '../../conf/Global';
import logo from '../../images/SecondNavLogoDP.svg';
import AISparkleIcon from '../../images/AISparkleIcon.svg';
import AlertIcon from '../../images/Count.svg';

import { useUserContext } from '../context/useUserContext';
import { HCPEntityHead } from './components/HCPEntityHead';
import {useGetAuthenticatedUser} from "../useGetAuthenticatedUser";
import ChatHCPDrawer from "./components/ChatHCPDrawer";
import { LeftNavMenu } from './components/LeftNavMenu';
import { HeaderUserAvatar } from './components/HeaderUserAvatar';
import { useGetGlobalSettingsInfoQuery } from '../../graphql/app.generated';
import { useGetUserCart } from './useGetUserCart';
import { StyledBadge } from '../shared/styleUtils';
import { useGetChatHcpSettings } from '@src/app/settings/features/useGetChatHcpSettings';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 40px;
    width: auto;
    padding-right: 10px;
`;

interface Props {
    useSearch: boolean;
    viewsEnabled?: boolean;
}

const isSearchResultPage = (path: string) => {
    return path.startsWith(PageRoutes.SEARCH);
};

export const DataForgePageHeader = ({ useSearch, viewsEnabled }: Props): JSX.Element => {
    const [isSidebarVisible, setIsSidebarVisible] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const me = useGetAuthenticatedUser();
    const showChatHCPButton = !!(me && me.platformPrivileges?.enableChatHCP);
    const {
        dataCart,
    } = useGetUserCart();
    const userContext = useUserContext();
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { user, platformPrivileges } = userContext;
    const [actionCount, setActionsCount] = useState(0);
    const [myDataCount, setMyDataCount] = useState(0);
    const [hideHeaderUserAvatar, setHideHeaderUserAvatar]  = useState(false);
    const [hideGlobalNavigationMenu, setHideGlobalNavigationMenu]  = useState(false);
    const { data } = useGetChatHcpSettings();

    const location = useLocation();
    const params = QueryString.parse(location.search, { arrayFormat: 'comma' });
    const paramFilters: Array<FacetFilterInput> = useFilters(params);
    const filters = isSearchResultPage(location.pathname) ? paramFilters : [];
    const currentQuery: string = isSearchResultPage(location.pathname)
        ? decodeURIComponent(params.query ? (params.query as string) : '')
        : '';
    let isExactMatch = false;
    if (isSearchResultPage(location.pathname)) {
        isExactMatch = params?.isExactMatchSearch === 'true';
    }
    const [isExactMatchSearch, setIsExactMatchSearch] = useState(isExactMatch);
    const [cartCount, setCartCount] = useState(0);

    const onExactMatchChange = (value: boolean) => {
        setIsExactMatchSearch(value);
    };
    const openChatHCPFrame = () => {
        setIsDrawerOpen(true);
    };

    const closeChatHCPFrame = () => {
        setIsDrawerOpen(false);
    };
    const {
        data: actions,
        loading: loadingActions,
        error: errorActions,
    } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '*',
                orFilters: [{
                        and: [{
                            field: 'taskStatus',
                            values: ['PENDING'],

                        },
                        {
                            field: 'owners',
                            values: [user?.urn || ''],

                        },
                        {
                            field: 'type',
                            values: ['APPROVAL'],
                        }
                    ],
                }],
                start: 0,
                count: 0,
            }
        },
    });

    const {
        loading: loadingMyTasks,
        data: myTasks,
        error: errorMyTasks,
    } = useGetSearchResultCountsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: "",
                orFilters: [{
                    and: [{
                        field: 'owners',
                        values:[user?.urn || ''],
                    }, {
                        field: 'taskStatus',
                        values: ['PENDING'],
                    }, {
                        field: 'type',
                        values: ['CHANGE_REQUEST', 'INFORMATION_REQUEST'],

                    }]
                }],
                start: 0,
                count: 0,
            },
        },
    });
    const { config } = useAppConfig();
    const {
        loading: globalSettingsLoading,
        data: globalSettingsData,
        error: globalSettingsError,
    } = useGetGlobalSettingsInfoQuery();

    const entityRegistry = useEntityRegistry();
    const themeConfig = useTheme();
    const history = useHistory();

    const [getAutoCompleteResultsForMultiple, { data: suggestionsData }] = useGetAutoCompleteMultipleResultsLazyQuery();

    const isAnalyticsEnabled = config?.analyticsConfig.enabled || false;

    const showDataProductsApprovals = (platformPrivileges && platformPrivileges.dataProductApprovalEnabled) || false;
    const showSettings = (platformPrivileges && platformPrivileges.generatePersonalAccessTokens) || false;
    const showAnalytics = (isAnalyticsEnabled && platformPrivileges && platformPrivileges.viewAnalytics) || false;
    const showMLEnrichments = (platformPrivileges && platformPrivileges.viewMLEnrichments) || false;

    useEffect(() => {
        if (!globalSettingsLoading && !globalSettingsError) {
            setHideHeaderUserAvatar(globalSettingsData?.globalSettingsInfo?.hideHeaderUserAvatar || false);
            setHideGlobalNavigationMenu(globalSettingsData?.globalSettingsInfo?.hideGlobalNavigationMenu || false);
        }
    }, [globalSettingsData, globalSettingsLoading, globalSettingsError]);

    const showCart = (platformPrivileges && (platformPrivileges.enableBundledSubcription || platformPrivileges.enableCartForSubscription)) || false;

    const onSearch = (query: string, type?: EntityType, quickFilters?: FacetFilterInput[], isExactMatchSearch?: boolean) => {
        analytics.event({
            type: EventType.SearchEvent,
            query,
            pageNumber: 1,
            originPath: window.location.pathname,
        });

        const appliedFilters = quickFilters && quickFilters?.length > 0 ? quickFilters : filters;

        navigateToSearchUrl({
            type,
            query,
            filters: appliedFilters,
            history,
            isExactMatchSearch,
        });
    };

    const onAutoComplete = (query: string) => {
        if (query && query.trim() !== '') {
            getAutoCompleteResultsForMultiple({
                variables: {
                    input: {
                        query,
                        limit: 30,
                    },
                },
            });
        }
    };

    // this section sets up the tumami configuration with the logged in user information
    useEffect(() => {
        const inlineScript = document.createElement('script');
        if (user && user?.info?.fullName) {
          const customProp = user?.properties?.customProperties?.filter((prop) => prop.key === 'employeeID') || [];
          const tumamiUserInfo = {
            email: user?.info?.email || '',
            fullName: user?.info?.displayName || '',
            msid: user?.info?.fullName || '',
            departmentId: user?.info?.departmentId || '',
            department: user?.info?.departmentName || '',
            country: user?.info?.countryCode || '',
            title: user?.info?.title || '',
            employeeID: customProp.length > 0 ? customProp[0].value : '',
          };

          const trackedUser = JSON.stringify(JSON.stringify(tumamiUserInfo));
          inlineScript.innerHTML = `if (window.tumami) { tumami.configure({user: ${trackedUser}}) }`;
          document.body.append(inlineScript);
        }
      }, [userContext, user]);

    useEffect(() => {
        try {
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore: Cannot find name 'rakanto'.
            const rakanto = window.Rakanto;
            if (rakanto) {
                rakanto.event('startViewLoad');
            }
        } catch (e) {
            console.error('Error in rakanto event: ', e);
        }
    }, [location]);

    useMemo(() => {
        if (!loadingActions && errorActions) {
            message.error(`Error fetching  Actions: ${errorActions.message}`, 5);
        }
    }, [loadingActions, errorActions]);

    useMemo(() => {
        if (!loadingMyTasks && errorMyTasks) {
            message.error(`Error fetching tasks: ${errorMyTasks.message}`, 5);
        }
    }, [loadingMyTasks, errorMyTasks]);

    useEffect(() => {
        const actionsCount =
            actions?.search?.total || 0;

        setActionsCount(actionsCount);
    }, [actions]);

    useEffect(() => {
        const tasksCount = myTasks?.search?.total|| 0;
        setMyDataCount(tasksCount);
    }, [myTasks]);

    const toggleSidebar = () => {
        setIsSidebarVisible((prevState) => !prevState);
    };

    // Close the left nav menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsSidebarVisible(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const catalogAppName = useMemo(() => {
        return data?.chatHCPSettings?.catalogAppName || 'CatalogAI';
    }, [data?.chatHCPSettings?.catalogAppName]);

    // sets the height of the top nav header
    const getHeaderHeight = () => {
        if (location.pathname === '/') {
            return '64px'; // for home page
        }
        return '80px'; // for all other pages
    };

    const LinksContainer = styled.div<{ maxWidth: string }>`
        flex: auto;
        padding-right: 0px;
        align-items: center;
        padding-bottom: 10px;
        margin-top: -5px;
        @media (max-width: ${(props) => props.maxWidth}) {
            display: none !important; /* Hide top menu links on smaller screens (higher zoom %)*/
        }
    `;

    // sets the max width of the header based on the current page
    // this allows us to hide the top nav menus on smaller screens/higher zoom levels
    // and prevent the header from overflowing into the content area
    const maxWidth = location.pathname === '/data-forge' || location.pathname === '/' ? '1000px' : '1520px';

    useEffect (() => {
        setCartCount(dataCart?.length || 0);
    }, [dataCart]);

    const ShoppingCart = () => {
        const CartContainer = styled.div`
            display: flex;
            align-items: center;
            gap: 0px;
        `;

        const StyledShoppingCart = styled(ShoppingCartOutlined)`
            font-size: 1.2em;
            color: white;
            margin-left: 0px;
            padding-left: 0px;
            padding-right: 3px;
        `;

        const CartText = styled.span`
            color: white;
            font-size: 1em;
        `;
        return (
            <Link to="/data-forge/cart" id='data-cart'>
                <CartContainer>
                    <StyledBadge count={cartCount} />
                    <StyledShoppingCart />
                    <CartText>Cart</CartText>
                </CartContainer>
            </Link>
        );
    };

    useEffect (() => {
        setCartCount(dataCart?.length || 0);
    }, [dataCart]);

    return (
        <>
            <HCPEntityHead />
            <div>
                <Layout.Content className="ForgeHeader">
                    <Row justify="start" align="middle" style={ {height: getHeaderHeight()}}>
                        <Col>
                            {!hideGlobalNavigationMenu && (
                                <>
                                <Button
                                    type="text"
                                    icon={<MenuOutlined style={{ width: '24px', height: '24px' }} />}
                                    style={{
                                        fontSize: "16px",
                                        width: '24px',
                                        height: '24px',
                                        marginRight: "10px",
                                        color: "#FFF"
                                    }}
                                    id='left-nav-hamburger-menu'
                                    onClick={toggleSidebar}
                                />
                                <LeftNavMenu
                                    visible={isSidebarVisible}
                                    onClose={toggleSidebar}
                                    extraProps={{
                                        showMLEnrichments,
                                        showAnalytics,
                                        showSettings,
                                        showDataProductsApprovals,
                                    }}
                                />
                                </>
                            )}
                            <Link to="/" className="title-label">
                                <LogoImage src={logo} preview={false} style={{ width: '36px', height: '36px' }} />
                                Enterprise Data Catalog
                            </Link>
                        </Col>
                        {useSearch && (
                            <Col span={8} >
                                <div style={{ margin: '0px', display: 'flex', alignItems: 'left', width: '560px', gap: '2px'}}>
                                <SearchBar
                                    initialQuery={currentQuery as string}
                                    placeholderText={themeConfig.content.search.searchbarMessage}
                                    suggestions={suggestionsData?.autoCompleteForMultiple?.suggestions || []}
                                    onSearch={onSearch}
                                    onQueryChange={onAutoComplete}
                                    entityRegistry={entityRegistry}
                                    viewsEnabled
                                    style={{ padding: '0 4px' }}
                                    inputStyle={{ height: '40px', border: '1px solid #4B4D4F', borderRadius: '70px' }}
                                    isExactMatchSearchSelected={isExactMatchSearch}
                                    onExactMatchChange={(value) => onExactMatchChange(value)}
                                    addExactMatchSearch
                                    invertColor
                                />
                                {showChatHCPButton &&(
                                    <>
                                        <Button
                                            className="chat-hcp-button"
                                            onClick={openChatHCPFrame}
                                            style={{ width: '138px', height: '40px' }}
                                            id='global-search-chat-hcp-button'
                                        >
                                            <img src={AISparkleIcon} alt="AISparkle" />
                                            <Typography style={{ fontFamily: 'Enterprise Sans VF', fontWeight: 700, color: '#323334' }}>{catalogAppName}</Typography>
                                        </Button>
                                        <ChatHCPDrawer open={isDrawerOpen} onClose={closeChatHCPFrame} />
                                    </>
                                )}
                                </div>
                            </Col>
                        )}
                        <LinksContainer maxWidth={maxWidth}>
                            <Space direction="horizontal" align="center" style={{ float: 'right', gap: '4px', paddingTop: '15px' }} size="large">
                                <Link to="/data-forge/search" >Browse</Link>
                                <Link to="/data-forge/datasets/dataAssets" >
                                    <StyledBadge count={myDataCount > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined} overflowCount={9} style = {{ height: '16px' }} />
                                    My Data
                                </Link>
                                {showDataProductsApprovals && (
                                    <Link to="/data-forge/approvalSummary" >
                                        <StyledBadge count={actionCount > 0 ? <img src={AlertIcon} alt="AlertIcon" />: undefined} overflowCount={9} style = {{ height: '16px' }}/>
                                        Actions
                                    </Link>
                                )}
                                {showMLEnrichments && <Link to="/data-forge/mlenrichments/predictions" >ML Enrichments</Link>}
                                {showAnalytics && <Link to="/analytics" >Analytics</Link>}
                                {/* For Admins show link as Admin and Settings for non-admins */}
                                {showSettings && <Link to="/settings" >Admin</Link>}
                                {!showSettings && <Link to="/settings" >My Views</Link>}
                                {showCart && <ShoppingCart />}
                                {!hideHeaderUserAvatar && (
                                    <HeaderUserAvatar user={me?.corpUser as CorpUser ?? undefined} />
                                )}
                            </Space>
                        </LinksContainer>
                    </Row>
                </Layout.Content>
            </div>
        </>
    );
};
