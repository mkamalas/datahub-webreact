import React from 'react';
import {
    AppstoreAddOutlined,
    EditOutlined,
    QuestionCircleOutlined,
    RightOutlined,
    SearchOutlined,
} from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import { Button, Card, Col, Row } from 'antd';
import { useHistory } from 'react-router';
import '../../../DataForge.less';
import DAIcon from '../../../images/dataAsset.svg?react';
import DPIcon from '../../../images/dataProduct.svg?react';
import openInNew from '../../../images/open_in_new.svg';
import { EntityType } from '../../../types.generated';
import { ENTITY_SUB_TYPE_FILTER_NAME } from '../../search/utils/constants';
import { navigateToSearchUrl } from '../../search/utils/navigateToSearchUrl';
import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import './FeaturesCard.less';
import { useGetMetadataFailedTestsDetails } from '../useGetMetadataFailedTestsDetails';

const DataAssetIcon = () => {
    return <Icon component={DAIcon} style={{ color: 'white' }} />;
}

const DataProductIcon = () =>  {
    return <Icon component={DPIcon} style={{ color: 'white' }} />;
}

export const FeaturesCard = (): JSX.Element => {
    const history = useHistory();
    const btnLinkProduct = '/data-forge/productRegistration/new';
    const btnLinkMyData = '/data-forge/datasets/myProduct';
    const btnLinkApprovals = '/data-forge/approvalSummary';
    const btnLinkDataAsset = '/data-forge/dataAssetRegistration/new';
    const btnLinkSubs = '/data-forge/datasets/mySubscriptions';
    const btnLinkGlossary = '/glossary';
    const me = useGetAuthenticatedUser();
    const showMetadataFailedTests = me?.platformPrivileges?.enableFailedMetadataTests ?? false;

    const metadataFailedTestsDetails = useGetMetadataFailedTestsDetails(me?.corpUser?.urn as string);
    let datasetsCount: number | undefined;
    let tagsList: { urn: string }[] | undefined;

    if (showMetadataFailedTests && me && me?.corpUser) {
        datasetsCount = metadataFailedTestsDetails.datasetsCount;
        tagsList = metadataFailedTestsDetails.tagsList;
    }

    const CardTitle = ({ icon, text }): JSX.Element => {
        return (
            <div className="cardHeader">
                {icon}
                <span className="cardHeaderText">{text}</span>
            </div>
        );
    };

    // Combining all failed tags to a single string with comma separated
    let filterTagString = tagsList?.join(',') || '';
    // Appending filter query with all tags
    if (filterTagString) {
        filterTagString = `filter_tags___false___EQUAL___0=${filterTagString}`;
    }

    const linkMap = {
        'New Data Asset': btnLinkDataAsset,
        'New Data Product': btnLinkProduct,
        'Go to My Data': btnLinkMyData,
        'Go to Subscriptions': btnLinkSubs,
        'Go to Approvals': btnLinkApprovals,
        'Go to Failed Metadata Tests': `/user/${  me?.corpUser?.urn  }/owner%20of?filter__entityType___false___EQUAL___1=DATASET&${  filterTagString  }&page=1&unionType=0`,
        'Browse Glossary': btnLinkGlossary,
        'Go to Support': 'https://docs.hcp.uhg.com/data-catalog/contact-us',
        'Go to Data Catalog Docs': 'https://docs.hcp.uhg.com/data-catalog/overview',
        'Unable to Find Data': 'https://forms.office.com/pages/responsepage.aspx?id=yvoF2yrInUu5xQ9ktnVUIUhUyi59vqhIob37bxHt3ZJUQUhEWUNURUlJOFBWRzdITTcwR09MNDFOTy4u',
    };

    const handleClick = (link) => {
        if (link === 'Browse Data Assets') {
            navigateToSearchUrl({
                filters: [
                    {
                        field: ENTITY_SUB_TYPE_FILTER_NAME,
                        values: [EntityType.DataAsset],
                    },
                ],
                history,
            });
        } else if (link === 'Browse Data Products') {
            navigateToSearchUrl({
                filters: [
                    {
                        field: ENTITY_SUB_TYPE_FILTER_NAME,
                        values: [EntityType.DataProduct],
                    },
                ],
                history,
            });
        } else if (link === 'Go to Support' || link === 'Go to Data Catalog Docs') {
            window.open(linkMap[link]);
        } else if (link === 'Unable to Find Data') {
            window.open(linkMap[link]);
        } else {
            history.push(linkMap[link]);
        }
    };

    const enum FeatureLinkType {
        TEXT = 'TEXT',
        BUTTON = 'BUTTON',
    }

    const featuredCards = [
        {
            title: 'Browse',
            subTitle: 'Browse different catalog entity types',
            links: [
                {
                    text: 'Browse Data Assets',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
                {
                    text: 'Browse Data Products',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
                {
                    text: 'Browse Glossary',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
            ],
            icon: <SearchOutlined />,
        },
        {
            title: 'Register',
            subTitle: 'Register new Data Assets or Data Products',
            links: [
                {
                    text: 'New Data Asset',
                    type: FeatureLinkType.BUTTON,
                    icon: <DataAssetIcon />,
                    id: 'new-data-asset',
                },
                {
                    text: 'New Data Product',
                    type: FeatureLinkType.BUTTON,
                    icon: <DataProductIcon />,
                    id: 'new-data-product',
                },
            ],
            icon: <AppstoreAddOutlined />,
        },
        {
            title: 'Manage',
            subTitle: 'Manage your Data, Subscriptions and process Approvals',
            links: [
                {
                    text: 'Go to My Data',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
                {
                    text: 'Go to Subscriptions',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
                {
                    text: 'Go to Approvals',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                },
                {
                    text: 'Go to Failed Metadata Tests',
                    type: FeatureLinkType.TEXT,
                    icon: <RightOutlined style={{ fontSize: '13px', height: '13px' }} />,
                    textColor: "#CF1322", // To show Metadata Failed Tests link in red color
                },
            ],
            icon: <EditOutlined />,
        },
        {
            title: 'Help',
            subTitle: 'Reach out to us or read the catalog documentation.',
            links: [
                {
                    text: 'Go to Support',
                    type: FeatureLinkType.TEXT,
                    icon: <img src={openInNew} alt="open new" className="open-in-new-logo" />,
                },
                {
                    text: 'Go to Data Catalog Docs',
                    type: FeatureLinkType.TEXT,
                    icon: <img src={openInNew} alt="open new" className="open-in-new-logo" />,
                },
                {
                    text: 'Unable to Find Data',
                    type: FeatureLinkType.TEXT,
                    icon: <img src={openInNew} alt="open new" className="open-in-new-logo" />,
                },
            ],
            icon: <QuestionCircleOutlined />,
        },
    ];

    const FeaturedCardsComponent = (): JSX.Element => {
        return (
            <>
                {featuredCards.map((card) => {
                    return (
                        <Col>
                            <Card className="featuresCard" bordered={false}>
                                <Card.Meta title={<CardTitle icon={card.icon} text={card.title} />} />
                                <div className="cardSubTitle">{card.subTitle}</div>
                                <div
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'flex-start',
                                        alignItems: 'flex-start',
                                    }}
                                >
                                    {card.links.map((link) => {
                                        if (link.type === FeatureLinkType.TEXT) {
                                            if (link.text === 'Go to Failed Metadata Tests' && (!showMetadataFailedTests || !datasetsCount)) {
                                                return null;
                                            }
                                            return (
                                                <Button type="link" onClick={() => handleClick(link.text)}>
                                                    <span className="featureLink" style={{ color: link.textColor }}>
                                                            <>{link.text}</>
                                                            <>{link.icon}</>
                                                        </span>
                                                </Button>
                                            );
                                        } if (link.type === FeatureLinkType.BUTTON) {
                                            return (
                                                <div
                                                    style={{ paddingBottom: '5px', marginLeft: '-4px' }}
                                                    onClick={() => handleClick(link.text)}
                                                >
                                                    <NewStyledButton
                                                        isPrimary
                                                        baseColor="#0066F5"
                                                        onClick={() => handleClick(link.text)}
                                                        style={{
                                                            fontFamily: 'Enterprise Sans VF',
                                                            fontSize: '14px',
                                                            fontWeight: 'bolder',
                                                        }}
                                                        icon={link.icon}
                                                        id={link.id}
                                                    >
                                                        {link.text}
                                                    </NewStyledButton>
                                                </div>
                                            );
                                        }
                                    })}
                                </div>
                            </Card>
                        </Col>
                    );
                })}
            </>
        );
    };

    return (
        <>
            <Row justify="center">
                <Row justify="center" gutter={16} style={{ minWidth: '1280px', width: '100%', height: '100%' }}>
                    <span className="homePageTitle">Featured</span>
                </Row>
                <Row
                    gutter={42}
                    style={{
                        width: '1320px',
                        height: '100%',
                        padding: '0px',
                        display: 'flex',
                        justifyContent: 'space-evenly',
                        alignItems: 'center',
                    }}
                >
                    <FeaturedCardsComponent />
                </Row>
            </Row>
        </>
    );
};
