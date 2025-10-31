import { Row, Col, Divider, Button } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { useHistory } from 'react-router';
import {
    EntityType,
} from '../../../../types.generated';
import DataUsageRightsContext, { useEditedDataUsageRights } from '../../dataUsageRights/DataUsageRightsContext';
import { toTitleCase, toTitleCaseArray, toYesNo, getPlatformDatasets, secureRolesList, isJsonString } from '../../shared';
import EditIcon from '../../../../images/edit.svg';
import { UserPreview } from '../../components/UserPreview';
import { DownloadLink } from '../../dataUsageRights/DownloadLink';
import '../../dataUsageRights/DataUsageRightsPage.less';
import EntityRegistry from '../../../entity/EntityRegistry';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { IntendedDataUsageSummaryComponent } from '../../dataUsageRights/IntendedDataUsageSummaryComponent';
import {
    DataAccessPoliciesTab,
    useProductMap
} from '@app/entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';
import { useGetAuthenticatedUser } from '@app/useGetAuthenticatedUser';

export const Text = styled.div`
    color: #1b2f41;
    line-height: 24px;
    font-family: 'Arial';
    font-style: normal;
    font-weight: 400;
    font-size: 14px;
`;

export const ProductDetailsSection = () => {
    const user = useGetAuthenticatedUser();
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const { raw: durData } = useContext(DataUsageRightsContext);
    const entityRegistry = useEntityRegistry();
    
    const { productMap, allDcapDatasetDetails } = useProductMap(
        modifiedDataUsageRights?.dataProducts && modifiedDataUsageRights?.dataProducts.length > 0
            ? modifiedDataUsageRights?.dataProducts
            : modifiedDataUsageRights?.dataProduct
                ? [modifiedDataUsageRights?.dataProduct]
                : []
    );
    
    return (
        <>
            <Row>
                <Col span={4} className="product-label">
                    Data product{' '}
                </Col>
                <Col span={20}>
                    <Link
                        to={entityRegistry.getEntityUrl(EntityType.DataProduct, (modifiedDataUsageRights?.dataProductUrn || ''))}
                        target="_blank"
                        className="content-link">
                        {modifiedDataUsageRights?.dataProductName
                            ?.concat(' ')
                            ?.concat(modifiedDataUsageRights?.dataProductVersion || '')}
                    </Link>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Platform
                </Col>
                <Col span={20}>
                    <Text>
                        {modifiedDataUsageRights?.platform}
                        {getPlatformDatasets(modifiedDataUsageRights?.platform, modifiedDataUsageRights?.datasets)}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Platform instance
                </Col>
                <Col span={20}>
                    <Text>{modifiedDataUsageRights?.instance}</Text>
                </Col>
            </Row>
            {allDcapDatasetDetails.length > 0 && (<Row>
                <Col span={4} className="product-label">
                    Data Access Policies
                </Col>
                <Col span={20}>
                    <DataAccessPoliciesTab
                        productMapEntry={productMap}
                        datasetObjects={allDcapDatasetDetails}
                    />
                </Col>
            </Row>)}
            <Divider className="divider-block" />
        </>
    );
};

export const SubscriptionDetailsSection = ({ allowEdit, profilePage, urn }: { allowEdit: boolean, profilePage: boolean, urn: string }) => {
    const {
        isDisableEdit,
        setIsDisableEdit,
        subscriptionOverviewEditable,
        setSubscriptionOverviewEditable,
    } = useContext(DataUsageRightsContext);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const entityRegistry = useEntityRegistry();
    const checkASKIdValue = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).description;
    };

    const getASKIdValue = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).name;
    };
    const getResourceGroupId = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).resourceGroupAlias;
    };
    const getDagName = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).name;
    };
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={subscriptionOverviewEditable || profilePage}
                            onClick={() => {
                                if (setSubscriptionOverviewEditable !== undefined) {
                                    setSubscriptionOverviewEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!subscriptionOverviewEditable && (
                <>
                    <Row>
                        <Col span={4} className="product-label">
                            Subscription name
                        </Col>
                        <Col span={20}>
                            {!profilePage ? (
                                <Link
                                    to={entityRegistry.getEntityUrl(EntityType.DfSubscription, urn || '')}
                                    target="_blank"
                                    className="content-link"
                                >
                                    {modifiedDataUsageRights?.dataUsageRightsName}
                                </Link>
                            ) : (
                                <Text>{modifiedDataUsageRights?.dataUsageRightsName}</Text>
                            )}
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Application ID
                        </Col>
                        <Col span={20}>
                            <Text>
                                {checkASKIdValue(modifiedDataUsageRights?.askID)} (
                                {getASKIdValue(modifiedDataUsageRights?.askID)})
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Resource group
                        </Col>
                        <Col span={20}>
                            <Text>{getResourceGroupId(modifiedDataUsageRights?.resourceGroup)}</Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Access group
                        </Col>
                        <Col span={20}>
                            <Text>{getDagName(modifiedDataUsageRights?.dataAccessGroup)}</Text>
                        </Col>
                    </Row>
                </>
            )}
            <Divider className="divider-block" />
        </>
    );
};

export const ProjectDetailsNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean, profilePage: boolean }) => {
    const {
        isDisableEdit,
        setIsDisableEdit,
        projectDetailsEditable,
        setProjectDetailsEditable,
    } = useContext(DataUsageRightsContext);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={projectDetailsEditable || profilePage}
                            onClick={() => {
                                if (setProjectDetailsEditable !== undefined) {
                                    setProjectDetailsEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!projectDetailsEditable && (
                <>
                    <Row>
                        <Col span={4} className="product-label">
                            Development lifecycle
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toTitleCase(modifiedDataUsageRights?.projectLifecycle?.split('-')[0].toLowerCase())}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Data access timeline
                        </Col>
                        <Col span={20}>
                            <Text>
                                {`${moment(modifiedDataUsageRights?.originalStartDate || modifiedDataUsageRights?.projectStartDate)
                                    .format('MM/DD/YYYY')
                                    .toString()} `}
                                -{` ${moment(modifiedDataUsageRights?.originalEndDate || modifiedDataUsageRights?.projectEndDate)
                                    .format('MM/DD/YYYY')
                                    .toString()}`}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Timeline Explanation
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.endDateInfo}</Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Related DUR
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.relatedDUR}</Text>
                        </Col>
                    </Row>
                </>
            )}
            <Divider className="divider-block" />
        </>
    );
};
export const BusinessOverViewNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean, profilePage: boolean }) => {
    const {
        isDisableEdit,
        setIsDisableEdit,
        businessOverViewEditable,
        setBusinessOverViewEditable,
    } = useContext(DataUsageRightsContext);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={businessOverViewEditable || profilePage}
                            onClick={() => {
                                if (setBusinessOverViewEditable) {
                                    setBusinessOverViewEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!businessOverViewEditable && (
                <>
                    <Row>
                        <Col span={4} className="product-label">
                            Business serving
                        </Col>
                        <Col span={20}>
                            <Text>
                                {modifiedDataUsageRights?.businessSegment
                                    ?.toString()
                                    .replaceAll('_', ' ')
                                    .replaceAll(',', ', ') || '-'}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Business sponsor
                        </Col>
                        <Col span={20}>
                            {modifiedDataUsageRights?.businessSponsor && (
                                <UserPreview user={JSON.parse(modifiedDataUsageRights?.businessSponsor)} />
                            )}
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Business reason
                        </Col>
                        <Col span={20}>
                            <Text>
                                <p style={{ whiteSpace: 'pre-line' }}>
                                    {modifiedDataUsageRights?.businessReason?.map((business) => business === 'Marketing' ? 'Marketing (Sell new products per HIPAA)' : business).join('\n') || '-'}
                                </p>
                            </Text>
                        </Col>
                    </Row>
                </>
            )}
            <Divider className="divider-block" />
        </>
    );
};
export const DataUsageNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean, profilePage: boolean }) => {
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const {
        isDisableEdit,
        setIsDisableEdit,
        dataUsageEditable,
        setDataUsageEditable,
    } = useContext(DataUsageRightsContext);
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={dataUsageEditable || profilePage}
                            onClick={() => {
                                if (setDataUsageEditable !== undefined) {
                                    setDataUsageEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!dataUsageEditable && (
                <>
                    <Row>
                        <Col span={4} className="product-label">
                            Data activity
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toTitleCase(
                                    modifiedDataUsageRights?.dataActivity
                                        ?.toString()
                                        .replaceAll('_', ' ')
                                        .toLowerCase(),
                                )}
                            </Text>
                        </Col>
                    </Row>
                    {
                        modifiedDataUsageRights?.roles != undefined
                        && modifiedDataUsageRights?.roles != null
                        && modifiedDataUsageRights?.roles?.length > 0
                        && <Row>
                            <Col span={4} className="product-label">
                                Secure Roles
                            </Col>
                            <Col span={20}>
                                <ul style={{ listStyleType: "circle", marginLeft: "15px" }}>
                                    {
                                        secureRolesList(modifiedDataUsageRights?.roles?.map(
                                            (role) => isJsonString(role) ? JSON.parse(role) : role
                                        ) || [])
                                    }
                                </ul>
                            </Col>
                        </Row>
                    }
                    <Row>
                        <Col span={4} className="product-label">
                            Who will access
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toTitleCaseArray(modifiedDataUsageRights?.dataAccessedBy)
                                    ?.toString()
                                    .replaceAll(',', ', ')}
                            </Text>
                        </Col>
                    </Row>
                    {modifiedDataUsageRights?.dataAccessedBy?.includes('OTHER') && (
                        <Row>
                            <Col span={4} className="product-label">
                                Access Explanation
                            </Col>
                            <Col span={20}>
                                <Text>{modifiedDataUsageRights?.dataAccessedByText}</Text>
                            </Col>
                        </Row>
                    )}
                    {modifiedDataUsageRights?.dataAccessedBy?.includes('EXTERNAL') && (
                        <Row>
                            <Col span={4} className="product-label">
                                Valid SecureShare Profile
                            </Col>
                            <Col span={20}>
                                <Text>
                                    {toYesNo(modifiedDataUsageRights?.hasSecureShareProfile === 'true' || false).toUpperCase()}
                                </Text>
                            </Col>
                        </Row>
                    )}
                    {modifiedDataUsageRights?.dataAccessedBy?.includes('EXTERNAL') && (
                        <Row>
                            <Col span={4} className="product-label">
                                Contracting & Vendor Risk Assessment
                            </Col>
                            <Col span={20}>
                                <Text>
                                    {toYesNo(modifiedDataUsageRights?.hasExternalParty === 'true' || false).toUpperCase()}
                                </Text>
                            </Col>
                        </Row>
                    )}
                    { !modifiedDataUsageRights?.isDescriptionJson && 
                   ( <Row>
                        <Col span={4} className="product-label">
                            Intended use of data
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.description}</Text>
                        </Col>
                    </Row>)
                    }
                    <Row>
                        <Col span={4} className="product-label">
                            How the data will be consumed
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toTitleCase(
                                    modifiedDataUsageRights?.dataConsumptionEnvironment
                                        ?.toString()
                                        .replaceAll('_', ' ')
                                        .toLowerCase(),
                                )}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Target application compliant
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.targetApplicationCompliance}</Text>
                        </Col>
                    </Row>
                </>
            )}
            <Divider className="divider-block" />
        </>
    );
};


export const IntendedUsageNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean; profilePage: boolean }) => {
    const modifiedDataUsageRights = useEditedDataUsageRights();

    return modifiedDataUsageRights?.isDescriptionJson ? (
        <Row>
            <Col span={4} className="product-label" style={{width: "800px"}}>
                Intended use of Data
            </Col>
            <Col span={14}>
                <IntendedDataUsageSummaryComponent
                    consolidatedValue={modifiedDataUsageRights.description as string}
                    itemProps={[
                        { title: 'Background' },
                        { title: 'Business Purpose' },
                        { title: 'Business Value' },
                        { title: 'Data Segmentation/Filtering' },
                    ]}
                />
            </Col>
        </Row>
    ) : (
        <></>
    );
};

export const DataLinksNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean, profilePage: boolean }) => {
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const {
        isDisableEdit,
        setIsDisableEdit,
        dataLinksEditable,
        setDataLinksEditable,
    } = useContext(DataUsageRightsContext);
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={dataLinksEditable || profilePage}
                            onClick={() => {
                                if (setDataLinksEditable !== undefined) {
                                    setDataLinksEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!dataLinksEditable && (
                <>
                    <Row>
                        <Col span={4} className="product-label">
                            Data be linked or aggregated
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toYesNo(
                                    modifiedDataUsageRights?.dataLinkedOrAggregated === 'true' || false,
                                ).toUpperCase()}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Explanation of activities planned
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.dataLinkedOrAggregatedInfo}</Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Data be modified
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toYesNo(modifiedDataUsageRights?.dataModified === 'true' || false).toUpperCase()}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Explanation of data modified
                        </Col>
                        <Col span={20}>
                            <Text>{modifiedDataUsageRights?.dataModifiedInfo}</Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Offshore resources have access to data
                        </Col>
                        <Col span={20}>
                            <Text>
                                {toYesNo(
                                    modifiedDataUsageRights?.offshoreResourcesUsed === 'true' || false,
                                ).toUpperCase()}
                            </Text>
                        </Col>
                    </Row>
                    <Row>
                        <Col span={4} className="product-label">
                            Global legal review record
                        </Col>
                        <Col span={20}>
                            {modifiedDataUsageRights?.globalLegalReviewNumber?.startsWith('https://') ||
                                modifiedDataUsageRights?.globalLegalReviewNumber?.startsWith('http://') ? (
                                <Text>
                                    <a
                                        href={modifiedDataUsageRights?.globalLegalReviewNumber}
                                        target="_blank"
                                        style={{ color: '#31629B' }}
                                        rel="noopener noreferrer"
                                    >
                                        {modifiedDataUsageRights?.globalLegalReviewNumber || '-'}
                                    </a>
                                </Text>
                            ) : (
                                <Text>{modifiedDataUsageRights?.globalLegalReviewNumber}</Text>
                            )}
                        </Col>
                    </Row>
                </>
            )}
            <Divider className="divider-block" />
        </>
    );
};
export const AttachmentsNonEditable = ({ allowEdit, profilePage }: { allowEdit: boolean, profilePage: boolean }) => {
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const {
        isDisableEdit,
        setIsDisableEdit,
        attachmentsEditable,
        setAttachmentsEditable,
    } = useContext(DataUsageRightsContext);
    const setEditButtonProps = (flag) => {
        if (setIsDisableEdit !== undefined) {
            setIsDisableEdit(flag);
        }
    };
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={isDisableEdit}
                            hidden={attachmentsEditable || profilePage}
                            onClick={() => {
                                if (setAttachmentsEditable) {
                                    setAttachmentsEditable(true);
                                }
                                setEditButtonProps(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="edits" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            {!attachmentsEditable && (
                <Row>
                    <Col span={4} className="product-label">
                        Attachments
                    </Col>
                    <Col span={12}>
                        <Col span={12}>
                            <p
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'flex-start',
                                    alignItems: 'start',
                                    gap: '20px',
                                }}
                            >
                                {modifiedDataUsageRights?.attachments?.map((attachment, _index) => (
                                    <DownloadLink key={attachment?.id} record={attachment} />
                                ))}
                            </p>
                        </Col>
                    </Col>
                </Row>
            )}
        </>
    );
};
