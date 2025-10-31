import React, { useState, useEffect } from 'react';
import { Button, Card, message, Row, Spin, Switch } from 'antd';
import { useHistory } from 'react-router-dom';
import { LeftOutlined } from '@ant-design/icons';
import { Message } from '../../shared/Message';
import { EntityType, Domain } from '../../../types.generated';
import './HcpDomainList.less';
import { useUserContext } from '../../context/useUserContext';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetDomainSearchResultsQuery, useAggregateDataProductByDomainQuery, useAggregateDataAssetByDomainQuery } from '../../../graphql/hcpDataCatalog.generated';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { HcpDomainColumn, HcpDomainDefinition, HcpSubdomainView, HcpDomainHeader } from './HcpDomainComponents';
import { getKeyForDomain, getKeyValue, groupByN } from '../shared';

function updateStateInUserContext(userContext, showDomainDefinition) {
    userContext.updateState({
        ...userContext.state,
        customState: {
            ...userContext.state.customState,
            showDomainDefinition
        }
    });
}

const LAST_COLUMN = 99;
const TOTAL_WIDTH = 1280;

const orderDomains = (domainResults, domainSettings, entityRegistry, showDomainDefinition) => {
    if (!domainResults) {
        return [];
    }
    if (!showDomainDefinition) {
        const newDomainResults = new Map<number, any[]>();
        domainSettings?.forEach((domainSetting) => {
            const matchDomain = domainResults
                .filter((r) => (((r?.entity as Domain)?.parentDomains?.count || -1) <= 0))
                .filter((r) => {
                    return entityRegistry.getDisplayName(EntityType.Domain, r?.entity) === getKeyValue(domainSetting, 'domain');
                });
            if (matchDomain && matchDomain.length > 0) {
                const domainColumn = getKeyValue(domainSetting, 'column') || LAST_COLUMN;
                if (!newDomainResults.has(domainColumn)) {
                    newDomainResults.set(domainColumn, []);
                }
                newDomainResults.get(domainColumn)?.push(matchDomain?.at(0));
            }
        });

        const missingDomains = domainResults
            .filter((r) => (((r?.entity as Domain)?.parentDomains?.count || -1) <= 0))
            .filter(
                (r) =>
                    !domainSettings
                        ?.map((domainSetting) => getKeyValue(domainSetting, 'domain'))
                        ?.includes(entityRegistry.getDisplayName(EntityType.Domain, r?.entity)))
            ;
        if (missingDomains?.length > 0) {
            if (!newDomainResults.has(LAST_COLUMN)) {
                newDomainResults.set(LAST_COLUMN, []);
            }
            newDomainResults.get(LAST_COLUMN)?.push(...missingDomains);
        }
        return Array.from(newDomainResults).sort(([a], [b]) => a - b).map(([_, value]) => value);
    }

    const sortedDomains = domainResults
        .filter((r) => (((r?.entity as Domain)?.parentDomains?.count || -1) <= 0))
        .sort((a, b) => {
            const aOrder = getKeyForDomain(domainSettings, entityRegistry.getDisplayName(EntityType.Domain, a?.entity), "order") || 0;
            const bOrder = getKeyForDomain(domainSettings, entityRegistry.getDisplayName(EntityType.Domain, b?.entity), "order") || 0;
            return aOrder < bOrder ? -1 : 1;
        });
    return groupByN(sortedDomains, 3);
}

export const HcpDomainList = (): JSX.Element => {
    const history = useHistory();
    const { data, loading, error } = useGetDomainSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Domain,
                query: `*`,
                start: 0,
                count: 10000,
            },
        },
        fetchPolicy: 'cache-first'
    });
    const { data: productData, loading: productLoading, error: productError } = useAggregateDataProductByDomainQuery();
    const { data: assetData, loading: assetLoading, error: assetError } = useAggregateDataAssetByDomainQuery();
    const userContext = useUserContext();
    const initialShowDomainDefinition = userContext?.state?.customState?.showDomainDefinition || false;
    const entityRegistry = useEntityRegistry();
    const [domainSettings, setDomainSettings] = useState<any>();
    const [showDomainDefinition, setShowDomainDefinition] = useState(initialShowDomainDefinition);
    const [domainInFocus, setDomainInFocus] = useState(undefined);

    const {
        loading: loadingGlobal,
        data: globalValue,
        error: errorGlobal,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingGlobal && !errorGlobal) {
            setDomainSettings(globalValue?.globalSettingsInfo?.domainSettings)
        }
    }, [globalValue, loadingGlobal, errorGlobal]);
    const sortedDomains = orderDomains(data?.search?.searchResults, domainSettings, entityRegistry, showDomainDefinition);

    const handleViewChange = (value) => {
        setShowDomainDefinition(value);
        updateStateInUserContext(userContext, value);
    }

    return (
        <>
            {!data && loading && <Message type="loading" content="Loading domains..." />}
            {!globalValue && loadingGlobal && <Message type="loading" content="Loading Global config..." />}
            {error && message.error({ content: `Failed to load Domains: \n ${error.message || ''}`, duration: 3 })}
            {errorGlobal && message.error({ content: `Failed to load Global config: \n ${errorGlobal.message || ''}`, duration: 3 })}
	        {productError && message.error({ content: `Failed to load Product Aggregates: \n ${productError.message || ''}`, duration: 3 })}
            {assetError && message.error({ content: `Failed to load Asset Aggregates: \n ${assetError.message || ''}`, duration: 3 })}
            {loading && !data && (
                <>
                     <Spin tip="Loading">
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '40vh' }}></div>
                     </Spin>
                </>
            )}
            {data?.search?.searchResults && globalValue?.globalSettingsInfo &&
                <Row justify="center" >
                    <Row gutter={16} justify="center" style={{ width: '100%', height: '100%' }}>
                        <div className='DomainSection'>
                            <div className='DomainSectionTitle'>
                                Data Assets & Products by Domain
                            </div>
                            <div className='DomainSwitch'>
                                <Switch checked={showDomainDefinition} onChange={handleViewChange} />
                                Definitions view
                            </div>
                        </div>

                    </Row>
                    {!showDomainDefinition && (
                        <Row gutter={16} justify="center" style={{ width: '100%', height: '100%', paddingBottom: '30px' }}>
                            <Card
                                title="Choose from the listed domains and their respective sub-domains to access relevant data assets or data products tailored to your needs." 
                                headStyle={{ border: '0px', paddingLeft: '15px' }}
                                bordered={false}
                                className="DomainCard"
                            >
                                <div className="DomainCardBody">
                                    {sortedDomains?.map((domainData) => (
                                        <HcpDomainColumn
                                            domainSettings={domainSettings}
                                            entityRegistry={entityRegistry}
                                            domainSearch={data}
                                            domainData={domainData}
                                            history={history}
                                            colWidth={TOTAL_WIDTH / sortedDomains.length}
                                        />
                                    ))}
                                </div>
                                <div className="DomainInfo">
                                    <b>Domain</b> is a logical grouping of data that represents a high-level category within an organization.
                                    It allows for accountability and responsibility in managing the data assets related to specific business areas.
                                    Sub-domains, are further divisions within a domain that provide more specific categorizations of data, enabling users to navigate relevant data assets for data discovery.
                                    <a href="/domains"> Domain Definitions {">"}</a>
                                </div>
                            </Card>
                        </Row>
                    )} 
                    {showDomainDefinition && !domainInFocus && (
                        <Row style={{ width: '1280px' }}>
                            {sortedDomains?.map((domainGroupData) =>
                                <HcpDomainDefinition
                                    domainSettings={domainSettings}
                                    entityRegistry={entityRegistry}
                                    domainGroupData={domainGroupData}
                                    history={history}
                                    setDomainInFocus={setDomainInFocus} />
                            )}
                        </Row>
                    )}
                    {showDomainDefinition && domainInFocus && (
                        <Row gutter={16} justify="center" style={{ width: '100%', height: '100%', paddingBottom: '30px' }}>
                            <Card
                                title={
                                    <>
                                        <Button type="link" onClick={() => setDomainInFocus(undefined)} className='BackToDomain'>
                                            <LeftOutlined /> Back to Domains
                                        </Button>
                                        <HcpDomainHeader domainData={domainInFocus} domainSettings={domainSettings} entityRegistry={entityRegistry} history={history} titleClass="SubdomainHeader" />
                                    </>
                                }
                                bordered={false}
                                className='SubdomainCard'
                            >
                                <div className="DomainDesc">{domainInFocus?.entity?.properties?.description}</div>
                                <HcpSubdomainView
                                    domainInFocus={domainInFocus}
                                    domainSearch={data}
                                    domainSettings={domainSettings}
                                    entityRegistry={entityRegistry}
                                    history={history}
                                    productAggregates={productData?.aggregateAcrossEntities}
                                    assetAggregates={assetData?.aggregateAcrossEntities}
                                />
                            </Card>
                        </Row>
                    )}
                </Row>
            }
        </>
    );
};
