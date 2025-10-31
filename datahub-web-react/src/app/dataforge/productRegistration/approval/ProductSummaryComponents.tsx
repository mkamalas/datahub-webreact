import React, { useContext, useState } from 'react';
import styled from 'styled-components';
import { Button, Col, Divider, Row, Typography } from 'antd';
import MDEditor from '@uiw/react-md-editor';
import TagTermGroup from '../../../shared/tags/TagTermGroup';
import DataProductContext, { useEditedDataProduct } from '../ProductContext';

import { EntityType, ProductAccess } from '../../../../types.generated';
import EditIcon from '../../../../images/edit.svg';
import VisibilityOff from '../../../../images/VisibilityOff.svg';
import VisibilityOn from '../../../../images/VisibilityOn.svg';
import './ProductSummaryTab.less';
import { GetSubpackageNameFromTermForFilter, getDefinedInstances, getModalFilter, getModalityInstance, getProdModalitiesWithDatasets, toTitleCaseChangeCase, GetDomainSubDomains } from '../../shared';
import { Datasets } from '../../../entity/shared/tabs/DataProduct/Datasets/Datasets';
import { SidebarOwnerSection } from '../../../entity/shared/containers/profile/sidebar/Ownership/sidebar/SidebarOwnerSection';

const Text = styled.div`
    color: #1b2f41;
    line-height: 24px;
    font-family: 'Arial';
    font-style: normal;
    font-weight: 400;
    font-size: 14px;
    white-space: pre;
`;
interface ProductSummarySections {
    setShowProductEditableTab?: any | undefined;
    setShowPackageOwnerEditableTab?: any | undefined;
    setShowTagClassificationEditableTab?: any | undefined;
    allowEdit: boolean;
    setDisableProductEditLink: any | undefined;
    setDisablePackageEditLink: any | undefined;
    setDisableTagClassificationEditLink: any | undefined;
    disableEdit: boolean;
    hideEditButton: boolean;
    instanceMap?: any | undefined;
    setInstanceMap?: any | undefined;
}
export const AboutProductSection = ({
    setShowProductEditableTab,
    allowEdit,
    setDisablePackageEditLink,
    setDisableTagClassificationEditLink,
    disableEdit,
    hideEditButton,
    
}: ProductSummarySections) => {
    const [showMore, setShowMore] = useState(false);
    const modifiedProduct = useEditedDataProduct();
    const { raw: rawProduct } = useContext(DataProductContext);
    const isPrivateProduct = modifiedProduct?.productAccess == 'true' || false;
    const [selectedModalityParent, setSelectedModalityParent] = useState<any>(null);

    const parentMethod = (val) => {
        setSelectedModalityParent(val);
    };

    const prodModalitiesWithDatasets = getProdModalitiesWithDatasets(rawProduct);
    const {modalities, modalityFilter} = getModalFilter(prodModalitiesWithDatasets);

    const allDatasets: string[] = [];
        modifiedProduct?.datasets?.forEach((dataset) => {
            allDatasets.push(JSON.parse(dataset).urn)
    }); 

    const uniqueModalities = getModalityInstance(modalities);
    const selectedModalityObj = JSON.parse(selectedModalityParent) || JSON.parse(JSON.stringify(modalityFilter));
    const definedInstances = getDefinedInstances(selectedModalityObj, uniqueModalities)
    return (
        <>
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            hidden={hideEditButton}
                            disabled={disableEdit}
                            onClick={() => {
                                setDisablePackageEditLink(true);
                                setDisableTagClassificationEditLink(true);
                                setShowProductEditableTab(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="glossaries" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            <Row>
                <Col span={4} className="product-label">
                    Product Visibility
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text style={{ display: 'flex', alignItems: 'center' }}>
                                <img
                                    src={isPrivateProduct ? VisibilityOff : VisibilityOn}
                                    alt={isPrivateProduct ? 'visibilty off' : 'visibility on'}
                                    style={{ marginRight: '8px' }}
                                />
                                {toTitleCaseChangeCase(
                                    modifiedProduct?.productAccess == 'true'
                                        ? ProductAccess.Private
                                        : ProductAccess.Public,
                                )}
                            </Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Product Name:
                </Col>
                <Col span={20}>
                    <Text>{modifiedProduct?.name}</Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Product Version:
                </Col>
                <Col span={20}>
                    <Text>{modifiedProduct?.productVersion}</Text>
                </Col>
            </Row>
            {modifiedProduct?.versionSummary && (
                <Row>
                    <Col span={4} className="product-label">
                        Version Summary:
                    </Col>
                    <Col span={20}>
                        <Text>{modifiedProduct?.versionSummary}</Text>
                    </Col>
                </Row>
            )}
            <Row>
                <Col span={4} className="product-label">
                    Brief Description:
                </Col>
                <Col span={20}>
                    <div className="product-brief-description">{modifiedProduct?.briefDescription}</div>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Product Documentation:
                </Col>
                <Col span={20}>
                    <div className="product-description">
                        <MDEditor.Markdown
                            source={
                                showMore
                                    ? modifiedProduct?.description
                                    : `${modifiedProduct?.description?.substring(0, 250)}`
                            }
                        />
                    </div>
                    <div>
                        <Button
                            className="show-more-less"
                            type="link"
                            hidden={modifiedProduct?.description?.length < 250}
                            onClick={() => setShowMore(!showMore)}
                        >
                            {showMore ? 'Read less' : 'Read more'}
                        </Button>
                    </div>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Deidentification restrictions
                </Col>
                <Col span={20}>
                    <Text>{modifiedProduct?.deIdentificationQ === 'true' ? 'Yes' : 'No'}</Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Aggregation restrictions
                </Col>
                <Col span={20}>
                    {modifiedProduct?.name && <Text>{modifiedProduct?.aggregationQ === 'true' ? 'Yes' : 'No'}</Text>}
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Research restrictions
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text>{modifiedProduct?.researchQ === 'true' ? 'Yes' : 'No'}</Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Offshore restrictions
                </Col>
                <Col>
                    <Text>
                        {modifiedProduct?.name && <Text>{modifiedProduct?.hasOffshore === 'true' ? 'Yes' : 'No'}</Text>}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    External restrictions
                </Col>
                <Col>
                    <Text>
                        {modifiedProduct?.name && (
                            <Text>{modifiedProduct?.hasExternalAccess === 'true' ? 'Yes' : 'No'}</Text>
                        )}
                    </Text>
                </Col>
            </Row>
        </>
    );
};

export const DatasetsSection = ({
}: ProductSummarySections) => {
    const modifiedProduct = useEditedDataProduct();
    const { raw: rawProduct } = useContext(DataProductContext);
    const [selectedModalityParent, setSelectedModalityParent] = useState<any>(null);

    const parentMethod = (val) => {
        setSelectedModalityParent(val);
    };

    const prodModalitiesWithDatasets = getProdModalitiesWithDatasets(rawProduct);
    const {modalities, modalityFilter} = getModalFilter(prodModalitiesWithDatasets);

    const allDatasets: string[] = [];
        modifiedProduct?.datasets?.forEach((dataset) => {
            allDatasets.push(JSON.parse(dataset).urn)
    }); 

    const uniqueModalities = getModalityInstance(modalities);
    const selectedModalityObj = JSON.parse(selectedModalityParent) || JSON.parse(JSON.stringify(modalityFilter));
    const definedInstances = getDefinedInstances(selectedModalityObj, uniqueModalities)
    return (
        <>
            <Row>
                <Col span={20} className="product-label">
                    <h1 className="heading" style={{ marginTop: '30px', fontSize: '20px', fontWeight: 600 }}>
                        Datasets
                    </h1>
                </Col>
                <Col style={{ minWidth: '100%' }} className="product-summary-tab-approval">
                    <Datasets
                        productUrn={rawProduct?.urn as string}
                        selectedModality={JSON.stringify(modalityFilter)}
                        uniqueModalities={uniqueModalities}
                        allDatasets={allDatasets}
                        definedInstances={definedInstances}
                        setSelectedModalityParent={parentMethod}
                        tabPaginationSelectorStyle="product-dataset-selector-options"
                    />
                </Col>
            </Row>
        </>
    )
}
export const PackageOwnerSection = ({
    setShowPackageOwnerEditableTab,
    allowEdit,
    setDisableProductEditLink,
    setDisableTagClassificationEditLink,
    disableEdit,
    hideEditButton,
}: ProductSummarySections) => {
    const modifiedProduct = useEditedDataProduct();
    const checkASKIdValue = (value) => {
        if (value === null || value === undefined) {
            return value;
        }
        return JSON.parse(value).description;
    };
    return (
        <>
            <Divider className="divider-block" />
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            hidden={hideEditButton}
                            disabled={disableEdit}
                            onClick={() => {
                                setDisableProductEditLink(true);
                                setDisableTagClassificationEditLink(true);
                                setShowPackageOwnerEditableTab(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="glossaries" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            <Row>
                <Col span={4} className="product-label">
                    Domains & Subdomains{' '}
                </Col>
                <Col span={12}>
                    <Text>
                    {GetDomainSubDomains(modifiedProduct?.domainSubDomains)}</Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Package{' '}
                </Col>
                <Col span={12}>
                    <Text>{(modifiedProduct?.hcpPackage && modifiedProduct?.hcpPackage?.length > 0) ? modifiedProduct?.hcpPackage : "Not Assigned"}</Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Subpackage
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.subpackage
                            ? GetSubpackageNameFromTermForFilter(JSON.parse(modifiedProduct?.subpackage).name)
                            : "Not Assigned"}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Owners
                </Col>
                <Col span={12} className="owner-name">
                    <SidebarOwnerSection
                        readOnly
                        properties={{hideHeader: true}}
                    />
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Line of business
                </Col>
                <Col span={12}>
                    <Typography.Text>
                        {modifiedProduct?.lob
                            ?.map((lob) => {
                                return JSON.parse(lob).name;
                            })
                            ?.join(', ')}
                    </Typography.Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Application ID
                </Col>
                <Col span={12}>
                    <Text>{checkASKIdValue(modifiedProduct?.appID)}</Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Population
                </Col>
                <Col span={12}>
                    <Typography.Text>
                        {modifiedProduct?.population
                            ?.map((pop) => {
                                return JSON.parse(pop).name;
                            })
                            ?.join(', ')}
                    </Typography.Text>
                </Col>
            </Row>
        </>
    );
};
export const TagClassificationSection = ({
    setShowTagClassificationEditableTab,
    allowEdit,
    setDisableProductEditLink,
    setDisablePackageEditLink,
    disableEdit,
    hideEditButton,
}: ProductSummarySections) => {
    const { urn, refetch } = useContext(DataProductContext);
    const modifiedProduct = useEditedDataProduct();
    return (
        <>
            <Divider className="divider-block" />
            {allowEdit && (
                <Row>
                    <Col span={24}>
                        <Button
                            type="link"
                            className="float-elem-toright"
                            disabled={disableEdit}
                            hidden={hideEditButton}
                            onClick={() => {
                                setDisableProductEditLink(true);
                                setDisablePackageEditLink(true);
                                setShowTagClassificationEditableTab(true);
                            }}
                        >
                            <Row>
                                <Col>
                                    <div className="img-edit">
                                        <img src={EditIcon} alt="glossaries" />
                                    </div>
                                </Col>
                                Edit
                            </Row>
                        </Button>
                    </Col>
                </Row>
            )}
            <Row>
                <Col span={4} className="product-label">
                    PII Information
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text>{modifiedProduct?.hasPIIData === 'true' ? 'Yes' : 'No'}</Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    PHI Information
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text>{modifiedProduct?.hasPHIData === 'true' ? 'Yes' : 'No'}</Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Payment Card Industry Data
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text>{modifiedProduct?.hasPCIData === 'true' ? 'Yes' : 'No'}</Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>

            <Row>
                <Col span={4} className="product-label">
                    Confidential or proprietary business information
                </Col>
                <Col span={12}>
                    <Text>
                        {modifiedProduct?.name && (
                            <Typography.Text>
                                {modifiedProduct?.confidentialProprietaryQ === 'true' ? 'Yes' : 'No'}
                            </Typography.Text>
                        )}
                    </Text>
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Tags
                </Col>
                <Col span={12}>
                    {modifiedProduct?.tags?.tags && (
                        <TagTermGroup
                            uneditableTags={modifiedProduct?.tags}
                            canAddTag={false}
                            canRemove={false}
                            entityUrn={urn}
                            entityType={EntityType.DataProduct}
                            refetch={refetch}
                        />
                    )}
                </Col>
            </Row>
            <Row>
                <Col span={4} className="product-label">
                    Glossary terms
                </Col>
                <Col span={12}>
                    {modifiedProduct?.terms?.terms && (
                        <TagTermGroup
                            uneditableGlossaryTerms={modifiedProduct?.terms}
                            canAddTerm={false}
                            canAddTag={false}
                            canRemove={false}
                            entityUrn={urn}
                            entityType={EntityType.DataProduct}
                            refetch={refetch}
                        />
                    )}
                </Col>
            </Row>
        </>
    );
};
