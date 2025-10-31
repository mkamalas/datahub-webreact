import React, { useState } from 'react';
import { Button, Card, Col, Row, List, Typography } from 'antd';
import { RightOutlined, BulbOutlined } from '@ant-design/icons';
import { EntityType, Domain } from '../../../types.generated';
import './HcpDomainList.less';
import DomainIcon from '../../domain/DomainIcon';
import SubdomainIcon from '../../domain/SubdomainIcon';
import { navigateToSearchUrl } from '../../search/utils/navigateToSearchUrl';
import { ENTITY_SUB_TYPE_FILTER_NAME } from '../../search/utils/constants';
import { getKeyForDomain, groupByN } from '../shared';

const { Paragraph } = Typography;

const getChildDomain = (domains, domainUrn, domainName, domainSettings, entityRegistry, productAggregates, assetAggregates) => {
    let orderedSubDomains = [] as any[];

    const subDomains = domains
        .map((r) => (r?.entity) as Domain)
        .filter((r) => r?.parentDomains?.domains?.map((parentDomain) => parentDomain.urn)?.includes(domainUrn))
        .map((subDomain) => {
            const productCount = productAggregates?.facets
                ?.find((facet) => facet.field === 'domains')
                ?.aggregations?.find((aggregation) => aggregation.value === subDomain.urn)?.count || 0;

            const dataAssetCount = assetAggregates?.facets
                ?.find((facet) => facet.field === 'domains')
                ?.aggregations?.find((aggregation) => aggregation.value === subDomain.urn)?.count || 0;

            return {
                ...subDomain,
                productCount,
                dataAssetCount,
            };
        });

    const subdomainOrder = getKeyForDomain(domainSettings, domainName, "subdomainOrder");
    const subdomainOrderParsed = subdomainOrder && JSON.parse(subdomainOrder);

    subdomainOrderParsed?.forEach((subDomain) => {
        const matchSubDomain = subDomains
            .filter((r) => {
                return entityRegistry.getDisplayName(EntityType.Domain, r) === subDomain;
            });
        if (matchSubDomain && matchSubDomain.length > 0) {
            orderedSubDomains.push(matchSubDomain?.at(0));
        }
    });
    orderedSubDomains = orderedSubDomains.concat(
        subDomains
            .filter(
                (subDomain) =>
                    !subdomainOrderParsed
                        ?.includes(entityRegistry.getDisplayName(EntityType.Domain, subDomain)))
    );
    return orderedSubDomains;
};

const onSubdomainClick = (subdomain: string, history: any, type?: any) => {
    navigateToSearchUrl({
        filters: [
            {
                field: 'domains',
                values: [subdomain],
            },
            {
                field: ENTITY_SUB_TYPE_FILTER_NAME,
                values: type ? [type] : [EntityType.DataAsset, EntityType.DataProduct],
            },
        ],
        history,
    });
};
const onDomainClick = (domain: string, history: any) => {
    navigateToSearchUrl({
        filters: [
            {
                field: 'domains',
                values: [domain],
            },
            {
                field: ENTITY_SUB_TYPE_FILTER_NAME,
                values: [EntityType.DataAsset, EntityType.DataProduct],
            },
        ],
        history,
    });
};

const getDomainDetails = (domainSettings, entityRegistry, domainData) => {
    let domainName = ""
    if (domainData?.entity) {
        domainName = entityRegistry.getDisplayName(EntityType.Domain, domainData?.entity);
    } else {
        return {};
    }

    const domainColor = getKeyForDomain(domainSettings, domainName, 'color');
    return { domainName, domainColor };
}

type HcpDomainHeaderProps = {
    domainSettings: any;
    entityRegistry: any;
    domainData: any;
    history: any;
    titleClass: string;
};

export const HcpDomainHeader = ({
    domainSettings,
    entityRegistry,
    domainData,
    history,
    titleClass,
}: HcpDomainHeaderProps): JSX.Element => {
    const { domainName, domainColor } = getDomainDetails(domainSettings, entityRegistry, domainData);
    return (
        <div className={titleClass}>
            <Button type="link" onClick={() => onDomainClick(domainData?.entity?.urn, history)}>
                <DomainIcon
                    style={{
                        color: domainColor,
                        fontSize: 22,
                    }}
                />
                {domainName}
            </Button>
        </div>
    );
}

type HcpSubDomainListProps = {
    domainSettings: any;
    entityRegistry: any;
    domainSearch: any;
    domainData: any;
    history: any;
};

export const HcpSubDomainList = ({
    domainSettings,
    entityRegistry,
    domainSearch,
    domainData,
    history,
}: HcpSubDomainListProps): JSX.Element => {
    const { domainName, domainColor } = getDomainDetails(domainSettings, entityRegistry, domainData);

    return (
        <>
            <HcpDomainHeader domainData={domainData} domainSettings={domainSettings} entityRegistry={entityRegistry} history={history} titleClass="DomainTitle" />
            <List
                itemLayout="horizontal"
                dataSource={getChildDomain(domainSearch?.search?.searchResults, domainData?.entity?.urn, domainName, domainSettings, entityRegistry)}
                style={{ borderColor: domainColor }}
                renderItem={(item) => (
                    <List.Item>
                        <List.Item.Meta
                            description={
                                <Button type="link" onClick={() => onSubdomainClick(item?.urn, history)}>
                                    {entityRegistry.getDisplayName(EntityType.Domain, item)}
                                </Button>
                            }
                        />
                    </List.Item>
                )}
            />
        </>
    );
}

type HcpDomainColumnProps = {
    domainSettings: any;
    entityRegistry: any;
    domainSearch: any;
    domainData: any[];
    history: any;
    colWidth: number;
};

export const HcpDomainColumn = ({
    domainSettings,
    entityRegistry,
    domainSearch,
    domainData,
    history,
    colWidth,
}: HcpDomainColumnProps): JSX.Element => {
    return (
        <Col className='DomainCardGrid' style={{ width: `${colWidth}px` }}>
            {domainData?.map((domainColumnData) =>
                <HcpSubDomainList
                    domainSettings={domainSettings}
                    entityRegistry={entityRegistry}
                    domainSearch={domainSearch}
                    domainData={domainColumnData}
                    history={history}
                />
            )}
        </Col>
    );
}


type HcpSubdomainHeaderProps = {
    domainColor: string;
    entityRegistry: any;
    subdomainData: any;
    history: any;
};

export const HcpSubdomainHeader = ({
    domainColor,
    entityRegistry,
    subdomainData,
    history,
}: HcpSubdomainHeaderProps): JSX.Element => {
    return (
        <div className="SubdomainTitle">
            <Button type="link" onClick={() => onDomainClick(subdomainData?.urn, history)}>
                <SubdomainIcon
                    style={{
                        color: domainColor,
                        fontSize: 22,
                    }}
                />
                {entityRegistry.getDisplayName(EntityType.Domain, subdomainData)}
            </Button>
        </div>
    );
}


type DescriptionColumnsProps = {
    cardClassName: string;
    getCardTitle: (subdomainData: any) => string;
    cardData: any[];
    getSuffix: (subdomainData: any) => string;
    maxRows: number;
};

export const DescriptionColumns = ({
    cardClassName,
    getCardTitle,
    cardData,
    getSuffix,
    maxRows,
}: DescriptionColumnsProps): JSX.Element => {
    const [descExpanded, setDescExpanded] = useState(false);
    const [paraKey, setParaKey] = useState(0);
    const [elipsisUsed, setElipsisUsed] = useState([] as boolean[]);

    const expandDesc = () => setDescExpanded(true);
    const handleEllipsis = (cardIndex) => {
        const newElipsisUsed = elipsisUsed.slice();
        newElipsisUsed[cardIndex] = true;
        setElipsisUsed(newElipsisUsed);
    };
    const collapseDesc = () => {
        setDescExpanded(false);
        setParaKey((paraKey + 1) % 2);
    };
    const showMore = <span className='DescShow'>Show more</span>;
    return (
        <Row gutter={24} style={{ paddingBottom: '16px' }}>
            {cardData?.map((cardColumn, cardIndex) =>
                <Col span={8}>
                    <Card
                        headStyle={{ border: '0px', paddingLeft: '15px', width: '392px' }}
                        bordered
                        className={cardClassName}
                        title={getCardTitle(cardColumn.data)}
                    >
                        <div key={cardColumn.key + paraKey}>
                            <Paragraph ellipsis={descExpanded ? undefined : { rows: `${maxRows}`, expandable: true, symbol: showMore, onEllipsis: () => handleEllipsis(cardIndex), onExpand: expandDesc }}>
                                {cardColumn.description}
                                {descExpanded && elipsisUsed[cardIndex] && (
                                   <div className='DescShow'>
                                    <Button type='link' onClick={collapseDesc}>
                                        Show less
                                    </Button>
                                  </div>
                                )}
                            </Paragraph>
                        </div>
                        {getSuffix(cardColumn.data)}
                    </Card>
                </Col>
            )}
        </Row>
    );
}

type HcpSubdomainDefinitionProps = {
    domainColor: string;
    entityRegistry: any;
    subdomainGroupData: any[];
    history: any;
};

export const HcpSubdomainDefinition = ({
    domainColor,
    entityRegistry,
    subdomainGroupData,
    history,
}: HcpSubdomainDefinitionProps): JSX.Element => {

    const getCardTitle = (subdomainData) => {
        return <HcpSubdomainHeader subdomainData={subdomainData} domainColor={domainColor} entityRegistry={entityRegistry} history={history} />;
    };

    const getSuffix = (subdomainData) => {
        const productCount = subdomainData?.productCount || 0;
        const dataAssetCount = subdomainData?.dataAssetCount || 0;

        return (
            <>
                {dataAssetCount > 0 && (
                    <Button
                        type="link"
                        className="BrowseLink"
                        onClick={() => onSubdomainClick(subdomainData?.urn, history, EntityType.DataAsset)}
                    >
                        Browse Data Assets ({dataAssetCount}) <RightOutlined />
                    </Button>
                )}
                {productCount > 0 && (
                    <Button
                        type="link"
                        className="BrowseLink"
                        onClick={() => onSubdomainClick(subdomainData?.urn, history, EntityType.DataProduct)}
                    >
                        Browse Data Products ({productCount}) <RightOutlined />
                    </Button>
                )}
                {dataAssetCount === 0 && productCount === 0 && (
                    <div className="NoEntity">
                        No Assets or Products registered
                        <div className="NoEntitySuggestionDiv">
                            <a
                                style={{ color: '#0066F5', fontWeight: 800 }}
                                target="_blank"
                                href="https://forms.office.com/r/WYr1fqDwVX"
                                rel="noreferrer"
                            >
                                Suggest one here
                                <BulbOutlined />
                            </a>
                        </div>
                    </div>
                )}
                {dataAssetCount > 0 && productCount === 0 && (
                    <div className="NoEntity">
                        No Products registered
                        <a
                            style={{ color: '#0066F5', fontWeight: 800 }}
                            target="_blank"
                            href="https://forms.office.com/r/WYr1fqDwVX"
                            rel="noreferrer"
                            className="NoEntitySuggestion"
                        >
                            Suggest one here
                            <BulbOutlined />
                        </a>
                    </div>
                )}
                {dataAssetCount === 0 && productCount > 0 && (
                    <div className="NoEntity">
                        No Assets registered
                        <a
                            style={{ color: '#0066F5', fontWeight: 800 }}
                            target="_blank"
                            href="https://forms.office.com/r/WYr1fqDwVX"
                            rel="noreferrer"
                            className="NoEntitySuggestion"
                        >
                            Suggest one here
                            <BulbOutlined />
                        </a>
                    </div>
                )}
            </>
        );
    };

    const cardData = subdomainGroupData?.map((subdomainData) => {
        return {
            key: subdomainData?.urn,
            description: subdomainData?.properties?.description,
            data: subdomainData,
        };
    });

    return (
        <DescriptionColumns
            cardClassName="SubdomainDefn"
            getCardTitle={getCardTitle}
            cardData={cardData}
            getSuffix={getSuffix}
            maxRows={4}
        />
    );
};

type HcpSubdomainViewProps = {
    domainSettings: any;
    entityRegistry: any;
    domainInFocus: any;
    domainSearch: any;
    history: any;
    productAggregates: any;
    assetAggregates: any;
};

export const HcpSubdomainView = ({
    domainSettings,
    entityRegistry,
    domainInFocus,
    domainSearch,
    history,
    productAggregates,
    assetAggregates,
}: HcpSubdomainViewProps): JSX.Element => {
    const { domainName, domainColor } = getDomainDetails(domainSettings, entityRegistry, domainInFocus);
    const subdomains = getChildDomain(
        domainSearch?.search?.searchResults,
        domainInFocus?.entity?.urn,
        domainName,
        domainSettings,
        entityRegistry,
        productAggregates,
        assetAggregates
    );
    const groupedsubDomains = groupByN(subdomains, 3);
    return (
        <>
            {groupedsubDomains?.map((subdomainGroupData) =>
                <HcpSubdomainDefinition
                    domainColor={domainColor}
                    entityRegistry={entityRegistry}
                    subdomainGroupData={subdomainGroupData}
                    history={history} />
            )}
        </>
    );
};

type HcpDomainDefinitionProps = {
    domainSettings: any;
    entityRegistry: any;
    domainGroupData: any[];
    history: any;
    setDomainInFocus: any;
};

export const HcpDomainDefinition = ({
    domainSettings,
    entityRegistry,
    domainGroupData,
    history,
    setDomainInFocus,
}: HcpDomainDefinitionProps): JSX.Element => {
    const cardData = domainGroupData?.map((domainData) => {
        return {
            key: domainData?.entity?.urn,
            description: domainData?.entity?.properties?.description,
            data: domainData,
        };
    });

    const getCardTitle = (domainData) => {
        return (
            <HcpDomainHeader domainData={domainData} domainSettings={domainSettings} entityRegistry={entityRegistry} history={history} titleClass="DomainTitle" />
        );
    };

    const getSuffix = (domainData) => {
        return (
            <Button type="link" className='SubdomainLink' onClick={() => setDomainInFocus(domainData)}>
                Show Sub-domains <RightOutlined />
            </Button>
        );
    }
    return (
        <DescriptionColumns
            cardClassName='DomainDefinitionCard'
            getCardTitle={getCardTitle}
            cardData={cardData}
            getSuffix={getSuffix}
            maxRows={9}
        />
    );
}
