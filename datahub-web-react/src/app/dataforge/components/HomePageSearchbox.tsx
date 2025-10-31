import { CloseSquareOutlined, InfoCircleOutlined } from '@ant-design/icons';
import {Button, Col, Drawer, Row, Tag, Tooltip, Typography} from 'antd';
import React, { CSSProperties, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router';
import { useTheme } from 'styled-components';
import AISparkleIcon from "../../../images/AISparkleIcon.svg";
import ReactDOM from "react-dom";
import {
    useGetAutoCompleteMultipleResultsLazyQuery,
    useGetSearchResultCountsWithAggQuery,
} from '../../../graphql/search.generated';
import {NewStyledCheckbox } from "../../shared/styleUtils";
import {useGetAuthenticatedUser} from "../../useGetAuthenticatedUser";
import { EntityType } from '../../../types.generated';
import { EventType } from '../../analytics';
import analytics from '../../analytics/analytics';
import { SearchBar } from '../../search/SearchBar';
import { navigateToSearchUrl } from '../../search/utils/navigateToSearchUrl';
import { useEntityRegistry } from '../../useEntityRegistry';
import ChatHCPDrawer from "./ChatHCPDrawer";
import { useGetChatHcpSettings } from '@src/app/settings/features/useGetChatHcpSettings';

export const ExactMatchSearch = ({selected, onChange, invertColor}: {selected?: boolean, onChange?: any, invertColor?: boolean}): JSX.Element => {
    const exactMatchTooltip = 'The search functionality will look for the specific text entered across all available metadata (entity names, descriptions, schema fields, glossary terms, tags, etc) within the Data Catalog. By utilizing the \'exact match\' search option, the specific text entered will be matched exactly across the same metadata. The browse page filters or \'Advanced Search\' options can be utilized to further narrow your search criteria';
    return (
        <>
            <NewStyledCheckbox onChange={onChange} checked={selected || false} >
                <span style={{ filter: invertColor ? 'invert(1)' : 'none' }}>Exact match</span>
            </NewStyledCheckbox>
            <Tooltip title={exactMatchTooltip}>
                <InfoCircleOutlined style={{ color: '#0066F5', height: '14px', width: '14px', paddingTop: '2px'}} />
            </Tooltip>
        </>
    )
}

export const HomePageSearchbox = (): JSX.Element => {
    const history = useHistory();
    const entityRegistry = useEntityRegistry();
    const themeConfig = useTheme();
    const [getAutoCompleteResultsForMultiple, { data: suggestionsData }] = useGetAutoCompleteMultipleResultsLazyQuery();
    const [skipCountDA, setSkipCountDA] = useState(false);
    const [dataAssetCount, setDataAssetCount] = useState(0);
    const [productCount, setProductCount] = useState(0);
    const [subscriptionCount, setSubscriptionCount] = useState(0);
    const [isExactMatchSearch, setIsExactMatchSearch] = useState(false);
    const me = useGetAuthenticatedUser();
    const showChatHCPButton = !!(me && me.platformPrivileges?.enableChatHCP);
    const { data } = useGetChatHcpSettings();
    const { data: dataAssetData, loading: loadingDataAssetCount } = useGetSearchResultCountsWithAggQuery({
        variables: {
            input: {
                type: EntityType.DataAsset,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'dataAssetStatus',
                        values: ['PUBLISHED'],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
        skip: skipCountDA, // Skip the call when the count has been fetched once
    });
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const openChatHCPFrame = () => {
        setIsDrawerOpen(true);
    };

    const closeChatHCPFrame = () => {
        setIsDrawerOpen(false);
    };
    const { data: productData, loading: loadingProduct } = useGetSearchResultCountsWithAggQuery({
        variables: {
            input: {
                type: EntityType.DataProduct,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'productStatus',
                        values: ['PUBLISHED'],
                    }, {
                        field: 'productAccess',
                        values: ['PUBLIC'],
                    }, {
                        field: 'latestVersion',
                        values: ['true'],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
    });

    const { loading: loadingSubscription, data: subscriptionData } = useGetSearchResultCountsWithAggQuery({
        variables: {
            input: {
                type: EntityType.DfSubscription,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'subscriptionStatus',
                        values: ['ACTIVE'],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
    });

    useEffect(() => {
        if (subscriptionData && !loadingSubscription) {
            setSubscriptionCount(
                subscriptionData?.search?.facets
                    ?.find((facet) => facet.field === '_entityType')
                    ?.aggregations
                    ?.find((aggregation) => aggregation.value === EntityType.DfSubscription)
                    ?.count
                || 0
            );
        }
    }, [subscriptionData]);

    useEffect(() => {
        if (dataAssetData && !loadingDataAssetCount) {
            const daCount = dataAssetData?.search?.facets
                ?.find((facet) => facet.field === '_entityType')
                ?.aggregations
                ?.find((aggregation) => aggregation.value === EntityType.DataAsset)
                ?.count || 0;
            setDataAssetCount(daCount);
            setSkipCountDA(true);
        }
    }, [dataAssetData]);

    const catalogAppName = useMemo(() => {
        return data?.chatHCPSettings?.catalogAppName || 'CatalogAI';
    }, [data?.chatHCPSettings?.catalogAppName]);

    useEffect(() => {
        if (productData && !loadingProduct) {
            setProductCount(
                productData?.search?.facets
                    ?.find((facet) => facet.field === '_entityType')
                    ?.aggregations
                    ?.find((aggregation) => aggregation.value === EntityType.DataProduct)
                    ?.count
                || 0
            );
        }
    }, [productData]);

    const onSearch = (query: string, type?: EntityType) => {
        if (!query || query.trim().length === 0) {
            return;
        }
        analytics.event({
            type: EventType.SearchEvent,
            query,
            pageNumber: 1,
            originPath: window.location.pathname,
        });
        navigateToSearchUrl({
            type,
            query,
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

    const ItemCountStyle = {
        color: 'rgba(0, 0, 0, 0.85)',
        fontFamily: "Enterprise Sans VF",
        fontSize: '26px',
        fontStyle: 'normal',
        fontWeight: 500,
        margin: '0',
    };
    const CountHeaderStyle: CSSProperties = {
        width: '100%',
        color: 'rgba(0, 0, 0, 0.85)',
        fontStyle: 'normal',
        fontFamily: "Enterprise Sans VF",
        fontWeight: 400,
        fontSize: '14px',
        marginTop: '-5px',
        marginBottom: '10px',
        whiteSpace: "nowrap",
        display: "inline-block",
    };
    const drawerHeaderStyle = {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#141414',
        color: '#FFFFFF',
    };
    const drawerTitleStyle = {
        color: '#FFFFFF',
        fontFamily: "Enterprise Sans VF",
        fontSize: '16px',
        fontStyle: 'normal',
        fontWeight: 700,
        lineHeight: '24px',
        margin: '0',
    };

    const footerTextStyle = {
        fontSize: '14px',
        fontWeight: 500,
        fontFamily: 'Arial',
    }


    function inTermsOfThousands(number) {
        const stringVal = number.toString();
        let newVal = stringVal;
        if (stringVal.length > 3) {
            newVal = `${stringVal.substring(0, stringVal.length - 3)}K `;
        }
        return newVal;
    }
    return (
        <>
            <Row style={{textAlign: 'center', margin: '0'}}>
                <div className="count-bar">
                    <Row style={{ justifyContent: 'space-evenly', margin: '0', marginTop: '52px' }}>
                        <Col span={5}>
                            <div style={ItemCountStyle}>{inTermsOfThousands(dataAssetCount)}</div>
                            <div style={CountHeaderStyle}>Data Assets</div>
                        </Col>
                        <Col span={5}>
                            <div style={ItemCountStyle}>{inTermsOfThousands(productCount)}</div>
                            <div style={CountHeaderStyle}>Data Products</div>
                        </Col>
                        {subscriptionCount > 0 && (
                            <Col span={5}>
                                <div style={ItemCountStyle}>{inTermsOfThousands(subscriptionCount)}</div>
                                <div style={CountHeaderStyle}>Subscriptions</div>
                            </Col>
                        )}
                    </Row>
                </div>
            </Row>
            <Row justify="center" style={{ textAlign: 'center' }} className="searchBarOuter">
                <Col span={12} style={{ margin: '0px'}}>
                    <div style={{ display:'flex', alignItems:'center' }} >
                        <SearchBar
                            placeholderText={themeConfig.content.search.searchbarMessage}
                            suggestions={suggestionsData?.autoCompleteForMultiple?.suggestions || []}
                            onSearch={onSearch}
                            onQueryChange={onAutoComplete}
                            entityRegistry={entityRegistry}
                            autoCompleteStyle={{ maxWidth: 'inherit', height: 'inherit', border: '0'}}
                            style={{ padding: '0 0', height: '48px', marginBottom: '10px', marginTop: '16px' }}
                            inputStyle={{ height: '48px', border: '1px solid #4B4D4F', borderRadius: '360px' }}
                            viewsEnabled
                            isExactMatchSearchSelected={isExactMatchSearch}
                            onExactMatchChange={(value) => setIsExactMatchSearch(value)}
                            addExactMatchSearch
                        />
                        {showChatHCPButton &&
                            <>
                                &nbsp;
                                <Button
                                    className="chat-hcp-button"
                                    onClick={openChatHCPFrame}
                                    style={{ width: '138px', height: '48px', marginBottom: '10px', marginTop: '16px' }}
                                    id='home-page-chat-hcp-button'
                                >
                                    <img src={AISparkleIcon} alt="AISparkle" />
                                    <Typography style={{ fontFamily: 'Enterprise Sans VF', fontWeight: 700, color: '#323334' }}>{catalogAppName}{" "}</Typography>
                                </Button>
                                <ChatHCPDrawer open={isDrawerOpen} onClose={closeChatHCPFrame} />

                            </>
                        }
                    </div>
                </Col>
            </Row>
        </>
    );
};
