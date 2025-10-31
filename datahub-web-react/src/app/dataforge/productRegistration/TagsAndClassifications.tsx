import { useApolloClient } from '@apollo/client';
import { Checkbox, Col, Divider, Form, Radio, Row, Space, message } from 'antd';
import { useContext, useState } from 'react';
import styled from 'styled-components/macro';
import {
    AndFilterInput,
    BusinessIntelligenceReportType,
    EntityType,
    FilterOperator,
    GlobalTags,
    GlossaryTermAssociation,
    GlossaryTerms,
    TagAssociation,
} from '../../../types.generated';
import { useRefetch } from '../../entity/shared/EntityContext';
import { AddLinkContainer } from '../../entity/shared/tabs/DataProfile/DataProfile';
import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUser, useGetAuthenticatedUserUrn } from '../../useGetAuthenticatedUser';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import TagTermGroup from '../components/tags/TagTermGroup';
import { DataProfileReportList } from './DataProfileReportList';
import { DataProfileReports } from './DataProfileReports';
import DataProductContext, {
    checkTagPrivilege,
    formInputRules,
    useEditedDataProduct,
    useFieldEditor,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import toolTips from './ProductTooltips.json';
import { NODES_TO_HIDE_DATA_PRODUCT, OVERRIDE_NODES_TO_SHOW, OVERRIDE_TERMS_TO_SHOW, TERMS_TO_HIDE_DATA_PRODUCT } from '../shared';

type TagsAndClassificationsProps = {
    urn: string;
    allowEdit: boolean;
    isPublished: boolean;
    isProductVersionEnabled: boolean;
    datasetUrn: string;
    onNextClick: () => any;
    handleSubmit?: (terms: GlossaryTerms, tags:GlobalTags) => any;
    origin: string;
    handleCancel: () => any | undefined;
};

const LinkListContainer = styled.div`
    margin: 0 32px 0 0px;
    padding: 30px 0 30px 0;
    max-width: calc(100% - 10px);
`;

export const TagsAndClassifications = ({
    urn,
    isPublished,
    isProductVersionEnabled,
    allowEdit,
    onNextClick,
    origin,
    handleCancel,
    handleSubmit
}: TagsAndClassificationsProps): JSX.Element => {
    const [form] = Form.useForm();
    const refetch = useRefetch();
    const tooltips = JSON.parse(JSON.stringify(toolTips));
    const client = useApolloClient();
    const authenticatedUserUrn = useGetAuthenticatedUserUrn();
    const user = useGetAuthenticatedUser();
    const enableDataProfile = user?.platformPrivileges?.enableDataProfile || false;

    const editors = {
        deIdentificationQ: useFieldEditor('deIdentificationQ'),
        aggregationQ: useFieldEditor('aggregationQ'),
        researchQ: useFieldEditor('researchQ'),
        hasOffshore: useFieldEditor('hasOffshore'),
        hasExternalAccess: useFieldEditor('hasExternalAccess'),
        isDeidentificationRestrictionAttested: useFieldEditor('isDeidentificationRestrictionAttested'),
        isAggregationRestrictionAttested: useFieldEditor('isAggregationRestrictionAttested'),
        isResearchRestrictionAttested: useFieldEditor('isResearchRestrictionAttested'),
        isOffshoreRestrictionAttested: useFieldEditor('isOffshoreRestrictionAttested'),
        isExternalAccessAttested: useFieldEditor('isExternalAccessAttested'),
        hasPIIData: useFieldEditor('hasPIIData'),
        hasPHIData: useFieldEditor('hasPHIData'),
        hasPCIData: useFieldEditor('hasPCIData'),
        confidentialProprietaryQ: useFieldEditor('confidentialProprietaryQ'),
        tags: useFieldEditor('tags'),
        terms: useFieldEditor('terms'),
        profileLinks: useFieldEditor('profileLinks'),
        profileReports: useFieldEditor('profileReports'),
    };
    const { changeTab } = useContext(DataProductContext);


    // sets up addditional filters on what glossary terms can be searched and added. we do not want any of the terms under
    // the core Data platform glossary - Eg. AIDE or UHC or any of the LOBs to be assigned again as glossary terms.
    const getAdditionalGlossaryTermFilters = () => {
        return [
            {
                and: [
                    {
                        field: 'parentNode',
                        condition: FilterOperator.Equal,
                        negated: true,
                        values: [
                            'urn:li:glossaryNode:ApplicationId',
                            'urn:li:glossaryNode:Classifications',
                            'urn:li:glossaryNode:LineOfBusiness',
                            'urn:li:glossaryNode:Population',
                            'urn:li:glossaryNode:Package',
                            'urn:li:glossaryNode:LineOfBusiness.Corporate',
                            'urn:li:glossaryNode:LineOfBusiness.Optum',
                            'urn:li:glossaryNode:LineOfBusiness.UHC',
                            'urn:li:glossaryNode:Package.Clinical',
                            'urn:li:glossaryNode:Package.Cloud',
                            'urn:li:glossaryNode:Package.Consumer',
                            'urn:li:glossaryNode:Package.Financial',
                            'urn:li:glossaryNode:Package.Identity',
                            'urn:li:glossaryNode:Package.Payer',
                            'urn:li:glossaryNode:Package.Pharmacy',
                            'urn:li:glossaryNode:Package.Provider',
                            'urn:li:glossaryNode:Package.Undefined',
                        ],
                    },
                ],
            },
        ] as AndFilterInput[];
    };

    const formItemLayout = {
        wrapperCol: { span: 8 },
    };
    const profileLinksFormItemLayout = {
        wrapperCol: { span: editors.profileReports.current?.[0]?.reportType === BusinessIntelligenceReportType.Mosaic ? 25 : 14 },
    };
    const modifiedProduct = useEditedDataProduct();

    const onSubmit = async () => {
        const errors = validateDataProduct(modifiedProduct, 1);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        onNextClick?.(); // enable tab
        if (origin === 'registration') {
            changeTab('CertificationScore');
        }
    };
    const removeTag = async (removedTag: string) => {
        const tagPrivilege = await checkTagPrivilege(client, authenticatedUserUrn, removedTag);

        if (!tagPrivilege) {
            message.error('Only users granted permission to this tag can assign or remove it.', 10);
            return;
        }
        // get the tags list without the one that was removed and update the form.
        const update: GlobalTags = {
            tags: editors.tags.current?.tags?.filter((existingTag) => existingTag.tag.urn !== removedTag),
        };
        editors.tags.updateField(update);
    };

    const updateTags = async (selectedTag) => {
        const tagPrivileges = [] as boolean[];
        await Promise.all(
            selectedTag.map(async (tag) => {
                // tag.urn will be available for existing tags
                // for new tags, 'tag' is the urn
                const tagPrivilege = await checkTagPrivilege(client, authenticatedUserUrn, tag?.urn || tag);
                tagPrivileges.push(tagPrivilege);
            }),
        );

        if (tagPrivileges.some((priv) => !priv)) {
            message.error('Only users granted permission to this tag can assign or remove it.', 10);
            return;
        }

        const tagAssoc: TagAssociation[] =
            selectedTag &&
            selectedTag?.map((tag) => {
                return {
                    associatedUrn: urn,
                    tag: {
                        urn: tag?.urn || tag,
                        type: EntityType.Tag,
                        name: tag?.displayName || tag?.replace('urn:li:tag:', ''),
                    },
                };
            });

        const productTag: GlobalTags = { tags: tagAssoc };
        const curTags = editors.tags.current;
        if (curTags?.tags?.length === undefined) {
            // if there are no tags, this is the first tag to add and update the form.
            editors.tags.updateField(productTag);
        } else {
            const existing = curTags?.tags;
            if (productTag?.tags && productTag?.tags.length > 0) {
                // there are some existing tags. don't duplicate if the one being added already exists, if not add it and update the UI.
                tagAssoc?.forEach((newTagAssoc) => {
                    if (!curTags.tags?.some((existingTag) => existingTag.tag.urn === newTagAssoc?.tag?.urn)) {
                        existing?.push(newTagAssoc);
                        editors.tags.updateField({ tags: existing });
                    }
                });
            }
        }
        handleSubmit && handleSubmit(editors.terms.current || {}, editors.tags.current || {});
    };

    // reset the attestation when the answer to the question is changed
    const resetAttestation = (field: any, value: string) => {
        const fieldName = field?.length > 0 ? field[0] : '';
        switch (fieldName) {
            case 'deIdentificationQ':
                if (value === 'true') {
                    editors.isDeidentificationRestrictionAttested.updateField(false);
                }
                break;
            case 'aggregationQ':
                if (value === 'true') {
                    editors.isAggregationRestrictionAttested.updateField(false);
                }
                break;
            case 'researchQ':
                if (value === 'true') {
                    editors.isResearchRestrictionAttested.updateField(false);
                }
                break;
            case 'hasOffshore':
                if (value === 'true') {
                    editors.isOffshoreRestrictionAttested.updateField(false);
                }
                break;
            // for external access question, the attestation is required when the answer is Yes
            // so reset the attestation when the answer is No
            case 'hasExternalAccess':
                if (value === 'false') {
                    editors.isExternalAccessAttested.updateField(false);
                }
                break;
            default:
                break;
        }
    };

    // enable attestation rule for form validation
    const restrictionAttestRule = (question, isAttested, negate?) => {
        // for external access question, the attestation is required when the question is Yes
        // for other questions, the attestation is required when the question is No
        const conditionCheck = !negate ? 'false' : 'true';
        if (question === conditionCheck && isAttested === false) {
            return formInputRules.restrictionAttestation;
        }
        return undefined;
    };

    const updateTerms = (selectedTerms) => {
        const glossaryTermAssoc: GlossaryTermAssociation[] =
            selectedTerms &&
            selectedTerms?.map((term) => {
                return {
                    associatedUrn: urn,
                    term: {
                        urn: term?.urn || '',
                        type: EntityType.GlossaryTerm,
                        name: term?.displayName || '',
                        hierarchicalName: term?.displayName || '',
                    },
                };
            });
        const productTerms: GlossaryTerms = { terms: glossaryTermAssoc };
        const curTerms = editors.terms.current;
        if (curTerms?.terms?.length === undefined) {
            // if there are no terms, this is the first term to add and update the form.
            editors.terms.updateField(productTerms);
        } else {
            const existing = curTerms?.terms;
            if (productTerms?.terms && productTerms?.terms.length > 0) {
                // there are some existing terms. don't duplicate if the one being added already exists, if not add it and update the UI.
                glossaryTermAssoc?.forEach((newGlossaryTermAssoc) => {
                    if (
                        !curTerms.terms?.some(
                            (existingTerm) => existingTerm.term.urn === newGlossaryTermAssoc?.term?.urn,
                        )
                    ) {
                        existing?.push(newGlossaryTermAssoc);
                        editors.terms.updateField({ terms: existing });
                    }
                });
            }
        }
        handleSubmit && handleSubmit(editors.terms.current || {}, editors.tags.current || {});
    };

    const removeTerm = (removedTerm: string) => {
        // get the terms list without the one that was removed and update the form.
        const update: GlossaryTerms = {
            terms: editors.terms.current?.terms?.filter((existingTerm) => existingTerm.term.urn !== removedTerm),
        };
        editors.terms.updateField(update);
    };

    const handleProfileReportsUpdate = (updatedValues) => {
        editors.profileReports.updateField(updatedValues);
    };
    const checkIfOriginIsApprovalFieldEdit = origin.includes('-approvals');

    const [isProductSummaryLinkAdded, setIsProductSummaryLinkAdded] = useState(false);

    const growContainerHeight = () => {
        setIsProductSummaryLinkAdded(true);
    };

    const shortenContainerHeight = () => {
        setIsProductSummaryLinkAdded(false);
    }

    return (
        <>
            <div className="AdditionalFields">
                <Form
                    form={form}
                    layout="vertical"
                    {...formItemLayout}
                    fields={[
                        { name: 'hasPIIData', value: editors.hasPIIData.current },
                        { name: 'hasPHIData', value: editors.hasPHIData.current },
                        { name: 'hasPCIData', value: editors.hasPCIData.current },
                        { name: 'confidentialProprietaryQ', value: editors.confidentialProprietaryQ.current },
                        { name: 'tags', value: editors.tags.current },
                        { name: 'terms', value: editors.terms.current },
                        { name: 'deIdentificationQ', value: editors.deIdentificationQ.current },
                        { name: 'aggregationQ', value: editors.aggregationQ.current },
                        { name: 'researchQ', value: editors.researchQ.current },
                        { name: 'hasOffshore', value: editors.hasOffshore.current },
                        { name: 'hasExternalAccess', value: editors.hasExternalAccess.current },
                        { name: 'profileLinks', value: editors.profileLinks.current },
                        { name: 'profileReports', value: editors.profileReports.current },
                        {
                            name: 'isDeidentificationRestrictionAttested',
                            value: editors.isDeidentificationRestrictionAttested.current,
                        },
                        {
                            name: 'isAggregationRestrictionAttested',
                            value: editors.isAggregationRestrictionAttested.current,
                        },
                        { name: 'isResearchRestrictionAttested', value: editors.isResearchRestrictionAttested.current },
                        { name: 'isOffshoreRestrictionAttested', value: editors.isOffshoreRestrictionAttested.current },
                        { name: 'isExternalAccessAttested', value: editors.isExternalAccessAttested.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            resetAttestation(name, value);
                            editors[name as string].updateField(value);
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div>
                        {origin === 'registration' && <h1 className="heading">Data Restrictions</h1>}
                        {origin === 'registration' && <Divider className="form-divider" />}
                        {(origin === 'registration' || origin === 'deidentificationRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="deIdentificationQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Are there deidentification restrictions with the data in this Data Product?"
                                            tooltip={
                                                <div>
                                                    <text>
                                                        Consider if any customers within the datasets included in this
                                                        Data Product prohibit de-identification of their data.
                                                    </text>
                                                    <br />
                                                    {tooltips.product_form.data_use_categories.deidentification_tt}{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .deidentification_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview
                                                    </a>{' '}
                                                    or{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .dataset_trackingSystem_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Tracking System
                                                    </a>
                                                    {' (DGTS). '}
                                                    DGTS overview & access instructions can be found in{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .deidentification_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview
                                                    </a>
                                                    {'. '}
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.deIdentificationQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>
                                <Form.Item
                                    name="isDeidentificationRestrictionAttested"
                                    hidden={editors.deIdentificationQ.current === 'true'}
                                    valuePropName="checked"
                                    rules={restrictionAttestRule(
                                        editors.deIdentificationQ.current,
                                        editors.isDeidentificationRestrictionAttested.current,
                                    )}
                                >
                                    <Checkbox
                                        className="restriction-attest-checkbox"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    >
                                        <p
                                            className="restriction-attest"
                                            style={checkIfOriginIsApprovalFieldEdit ? { width: '750px' } : {}}
                                        >
                                            By selecting “NO”, you are attesting there are no customer contracts
                                            prohibiting the de-identification of any of the data in this product.
                                        </p>
                                    </Checkbox>
                                </Form.Item>
                            </>
                        )}
                        {(origin === 'registration' || origin === 'aggregationRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="aggregationQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Are there aggregation restrictions with the data in this Data Product?"
                                            tooltip={
                                                <div>
                                                    {tooltips.product_form.data_use_categories.aggregation_tt}{' '}
                                                    <a
                                                        key="DataUseControlsDGTSAgg"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories.aggregation_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview{' '}
                                                    </a>
                                                    or{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .dataset_trackingSystem_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Tracking System
                                                    </a>
                                                    {' (DGTS). '}
                                                    DGTS overview & access instructions can be found in{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .deidentification_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview
                                                    </a>
                                                    {'. '}
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.aggregationQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>
                                <Form.Item
                                    name="isAggregationRestrictionAttested"
                                    hidden={editors.aggregationQ.current === 'true'}
                                    valuePropName="checked"
                                    rules={restrictionAttestRule(
                                        editors.aggregationQ.current,
                                        editors.isAggregationRestrictionAttested.current,
                                    )}
                                >
                                    <Checkbox
                                        className="restriction-attest-checkbox"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    >
                                        <p
                                            className="restriction-attest"
                                            style={checkIfOriginIsApprovalFieldEdit ? { width: '750px' } : {}}
                                        >
                                            By selecting “NO”, you are attesting there are no customer contracts
                                            prohibiting aggregation of the data in this product.
                                        </p>
                                    </Checkbox>
                                </Form.Item>
                            </>
                        )}
                        {(origin === 'registration' || origin === 'researchRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="researchQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Are there research restrictions with the data in this Data Product?"
                                            tooltip={
                                                <div>
                                                    {tooltips.product_form.data_use_categories.research_tt}{' '}
                                                    <a
                                                        key="DataUseControlsDGTSResearch"
                                                        target="_blank"
                                                        className="data-use-hyperlink"
                                                        href={tooltips.product_form.data_use_categories.research_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview{' '}
                                                    </a>
                                                    or{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .dataset_trackingSystem_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Tracking System
                                                    </a>
                                                    {' (DGTS). '}
                                                    DGTS overview & access instructions can be found in{' '}
                                                    <a
                                                        key="DataUseControlsDGTS"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={
                                                            tooltips.product_form.data_use_categories
                                                                .deidentification_link
                                                        }
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Governance Overview
                                                    </a>
                                                    {'. '}
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.researchQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>
                                <Form.Item
                                    name="isResearchRestrictionAttested"
                                    hidden={editors.researchQ.current === 'true'}
                                    valuePropName="checked"
                                    rules={restrictionAttestRule(
                                        editors.researchQ.current,
                                        editors.isResearchRestrictionAttested.current,
                                    )}
                                >
                                    <Checkbox
                                        className="restriction-attest-checkbox"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    >
                                        <p
                                            className="restriction-attest"
                                            style={checkIfOriginIsApprovalFieldEdit ? { width: '750px' } : {}}
                                        >
                                            By selecting “NO”, you are attesting there are no customer contracts
                                            prohibiting research on any of the data in this product.
                                        </p>
                                    </Checkbox>
                                </Form.Item>
                            </>
                        )}
                        {(origin === 'registration' || origin === 'offshoreRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="hasOffshore"
                                    label={
                                        <CustomFormElementTitle
                                            title="Does this data product have offshore restrictions?"
                                            tooltip={
                                                <div>
                                                    {tooltips.product_form.data_use_categories.offshore_tt}{' '}
                                                    <a
                                                        key="OptumGlobalGovernance"
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.data_use_categories.offshore_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Optum Global Governance{' '}
                                                    </a>
                                                    for more information
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.hasOffshore}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>
                                <Form.Item
                                    name="isOffshoreRestrictionAttested"
                                    hidden={editors.hasOffshore.current === 'true'}
                                    valuePropName="checked"
                                    rules={restrictionAttestRule(
                                        editors.hasOffshore.current,
                                        editors.isOffshoreRestrictionAttested.current,
                                    )}
                                >
                                    <Checkbox
                                        className="restriction-attest-checkbox"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    >
                                        <p
                                            className="restriction-attest"
                                            style={checkIfOriginIsApprovalFieldEdit ? { width: '750px' } : {}}
                                        >
                                            By selecting “NO”, you are attesting there are no customer contracts
                                            prohibiting offshore use, disclosure, storage, receipt, processing,
                                            transferring, handling or access to any of the data in this product.
                                        </p>
                                    </Checkbox>
                                </Form.Item>
                            </>
                        )}
                        {(origin === 'registration' || origin === 'externalAccessRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="hasExternalAccess"
                                    label={
                                        <CustomFormElementTitle
                                            title="Is external access to this Data Product appropriate and permitted by underlying contracts governing this data?"
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.hasExternalAccess}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>
                                <Form.Item
                                    name="isExternalAccessAttested"
                                    hidden={editors.hasExternalAccess.current === 'false'}
                                    valuePropName="checked"
                                    rules={restrictionAttestRule(
                                        editors.hasExternalAccess.current,
                                        editors.isExternalAccessAttested.current,
                                        true,
                                    )}
                                >
                                    <Checkbox
                                        className="restriction-attest-checkbox"
                                        disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    >
                                        <p
                                            className="restriction-attest"
                                            style={checkIfOriginIsApprovalFieldEdit ? { width: '750px' } : {}}
                                        >
                                            By selecting 'Yes', you are attesting there are no customer contracts
                                            prohibiting external access to any of the data in this product.
                                        </p>
                                    </Checkbox>
                                </Form.Item>
                            </>
                        )}
                    </div>
                    {/* Protected Information */}
                    <div>
                        {origin === 'registration' && (
                            <>
                                <h1 className="heading">Protected Information</h1>
                                <Divider className="form-divider" />
                            </>
                        )}
                        {(origin === 'registration' || origin === 'piiData-approvals') && (
                            <Form.Item
                                name="hasPIIData"
                                label={
                                    <CustomFormElementTitle
                                        title="Does this data product contain PII information?"
                                        tooltip={
                                            <div>
                                                {tooltips.product_form.tags_and_classification.hasPIIData_tt}{' '}
                                                <a
                                                    key="DataUseControlsDGTS"
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .hasPIIData_13a_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    13A.1.01(B)
                                                </a>
                                                {'. '}
                                                Determinations of whether or not a given item of data constitutes PII
                                                under the Protected Information classification should be made by the{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .hasPIIData_privacyOffice_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Privacy Office
                                                </a>{' '}
                                                for the applicable business segment.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.hasPIIData}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'phiData-approvals') && (
                            <Form.Item
                                name="hasPHIData"
                                label={
                                    <CustomFormElementTitle
                                        title=" Does this data product contain PHI information?"
                                        tooltip={
                                            <div>
                                                {tooltips.product_form.tags_and_classification.hasPHIData_tt}{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={tooltips.product_form.tags_and_classification.hasPHIData_link}
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    13A.1.01(B)
                                                </a>
                                                {'. '}
                                                Determinations of whether or not a given item of data constitutes PHI or
                                                ePHI should be made by the{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .hasPIIData_privacyOffice_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Privacy Office
                                                </a>{' '}
                                                for the applicable business segment.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.hasPHIData}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'pciData-approvals') && (
                            <Form.Item
                                name="hasPCIData"
                                label={
                                    <CustomFormElementTitle
                                        title="Does this data product contain PCI (Payment Card Industry Data)?"
                                        tooltip={
                                            <div>
                                                {tooltips.product_form.tags_and_classification.hasPCIData_tt}{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={tooltips.product_form.tags_and_classification.hasPCIData_link}
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    13D PCI Security
                                                </a>
                                                {'. '}
                                                Determinations of whether or not a given item of data constitutes
                                                cardholder data under the PCI-DSS should be made by the{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .hasPIIData_privacyOffice_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Privacy Office
                                                </a>{' '}
                                                for the applicable business segment.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.hasPCIData}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                    </div>
                    {/* Confidential Information */}
                    <div>
                        {origin === 'registration' && <h1 className="heading">Confidential Information</h1>}
                        {origin === 'registration' && <Divider className="form-divider" />}
                        {(origin === 'registration' || origin === 'confidentialProprietaryQ-approvals') && (
                            <Form.Item
                                name="confidentialProprietaryQ"
                                label={
                                    <CustomFormElementTitle
                                        title="Does this data product contain confidential/proprietary business
                                    information?"
                                        tooltip={
                                            <div>
                                                <text>
                                                    Confidential Information is data (in any format) that includes any
                                                    of the following:{' '}
                                                </text>
                                                <br />
                                                <b>Company Non-Public Information</b>
                                                {
                                                    tooltips.product_form.tags_and_classification
                                                        .confidentialProprietaryQ_tt
                                                }{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .confidentialProprietaryQ_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    13A.1.01(B)
                                                </a>
                                                {'. '}
                                                <br />
                                                <b>Intellectual Property (IP)</b>
                                                {
                                                    tooltips.product_form.tags_and_classification
                                                        .confidentialProprietaryQ_ss1_tt
                                                }
                                                <br />
                                                <b>Trade Secrets.</b> See the{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .confidentialProprietaryQ_ss1_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Master Intellectual Property Policy – Concerning Patents, Trade
                                                    Secrets, Copyrights, Trademarks, Domain Names, and Social Media
                                                    (ID-5014)
                                                </a>
                                                {'. '}
                                                <br />
                                                <b>Third Party Confidential Information</b>
                                                {
                                                    tooltips.product_form.tags_and_classification
                                                        .confidentialProprietaryQ_ss2_tt
                                                }{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .confidentialProprietaryQ_ss2_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    13A.1.01(B)
                                                </a>
                                                {'. '}
                                                <br />
                                                Determinations of whether or not a given item of information constitutes
                                                Confidential Information should be made by the{' '}
                                                <a
                                                    className="accordianLink"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={
                                                        tooltips.product_form.tags_and_classification
                                                            .hasPIIData_privacyOffice_link
                                                    }
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Privacy Office
                                                </a>{' '}
                                                or business counsel for the applicable business segment.
                                                <br />
                                                <b>Public Data: </b>{' '}
                                                <text>
                                                    Public data is data that is available to the general public and not
                                                    considered protected, confidential, proprietary, or sensitive. Any
                                                    public data mixed with corporate data is no longer considered public
                                                    data. Please refer to EIS Policy 13,
                                                    <a
                                                        className="accordianLink"
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        href={
                                                            tooltips.product_form.tags_and_classification
                                                                .confidentialProprietaryQ_ss2_link
                                                        }
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        13A.1.01(A)
                                                    </a>{' '}
                                                    and{' '}
                                                    <a
                                                        className="accordianLink"
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        href={
                                                            tooltips.product_form.tags_and_classification
                                                                .confidentialProprietaryQ_ss2_link
                                                        }
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        13A.1.01(B)
                                                    </a>{' '}
                                                    for more detailed information.
                                                </text>
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.confidentialProprietaryQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                    </div>
                    {enableDataProfile && (origin === 'registration' || origin === 'addedLinks-approvals') && (
                        <div>
                            {origin === 'registration' && <h1 className="heading">Data Profile</h1>}
                            {origin === 'registration' && (
                                <Divider
                                    className={
                                        editors.profileReports.current?.[0]?.reportType ===
                                        BusinessIntelligenceReportType.Mosaic
                                            ? 'form-divider-large'
                                            : 'form-divider'
                                    }
                                />
                            )}
                            {(origin === 'registration' || origin === 'addedLinks-approvals') && (
                                <Form.Item
                                    name="links"
                                    label={<CustomFormElementTitle title="Add a data profile report" optional />}
                                    {...profileLinksFormItemLayout}
                                >
                                    {(editors.profileReports.current || []).length === 0 && (
                                        <AddLinkContainer style={isProductSummaryLinkAdded ? { height: 'auto' } : {}}>
                                            <DataProfileReports
                                                origin={origin}
                                                handleClick={growContainerHeight}
                                                handleCancel={shortenContainerHeight}
                                                onProfileReportsAddition={handleProfileReportsUpdate}
                                                buttonProps={{ type: 'text' }}
                                                readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                entityType={EntityType.DataProduct}
                                                reports={editors.profileReports.current || []}
                                            />
                                        </AddLinkContainer>
                                    )}
                                    <LinkListContainer>
                                        <DataProfileReportList
                                            entityType={EntityType.DataProduct}
                                            origin={origin}
                                            onProfileReportsUpdate={handleProfileReportsUpdate}
                                            reports={editors.profileReports.current || []}
                                        />
                                    </LinkListContainer>
                                </Form.Item>
                            )}
                        </div>
                    )}
                    <>
                        {origin === 'registration' && <h1 className="heading">Glossary Terms & Tags</h1>}
                        {origin === 'registration' && <Divider className="form-divider" />}
                        {origin === 'registration' && (
                            <Form.Item
                                name="term"
                                label={
                                    <CustomFormElementTitle
                                        title="Attach glossary terms"
                                        tooltip={
                                            <div>
                                                Attach existing glossary terms to your data product to aid in
                                                discoverability within the catalog.
                                            </div>
                                        }
                                        optional
                                    />
                                }
                            >
                                <TagTermGroup
                                    entityUrn={!urn ? 'new' : urn}
                                    editableGlossaryTerms={modifiedProduct?.terms}
                                    canAddTerm={allowEdit}
                                    canRemove={allowEdit}
                                    entityType={EntityType.DataProduct}
                                    refetch={refetch}
                                    addParentCallback={updateTerms}
                                    removeParentCallback={removeTerm}
                                    parentNodeNamesToHide={NODES_TO_HIDE_DATA_PRODUCT}
                                    additionalTermUrnsToHide={TERMS_TO_HIDE_DATA_PRODUCT}
                                    additionalFilters={getAdditionalGlossaryTermFilters()}
                                    readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                    origin={origin}
                                    overrideChildNodesToShow={OVERRIDE_NODES_TO_SHOW}
                                    overrideChildTermsToShow={OVERRIDE_TERMS_TO_SHOW}
                                />
                            </Form.Item>
                        )}
                        {origin === 'terms-approvals' && (
                            <TagTermGroup
                                entityUrn={!urn ? 'new' : urn}
                                editableGlossaryTerms={modifiedProduct?.terms}
                                canAddTerm={allowEdit}
                                canRemove={allowEdit}
                                entityType={EntityType.DataProduct}
                                refetch={refetch}
                                addParentCallback={updateTerms}
                                removeParentCallback={removeTerm}
                                parentNodeNamesToHide={NODES_TO_HIDE_DATA_PRODUCT}
                                additionalTermUrnsToHide={TERMS_TO_HIDE_DATA_PRODUCT}
                                overrideChildNodesToShow={OVERRIDE_NODES_TO_SHOW}
                                overrideChildTermsToShow={OVERRIDE_TERMS_TO_SHOW}
                                additionalFilters={getAdditionalGlossaryTermFilters()}
                                readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                origin={origin}
                                handleCancel={handleCancel}
                                handleSubmit={onSubmit}
                            />
                        )}
                    </>
                    <div style={origin === 'registration' ? { marginTop: '30px' } : { marginTop: '0px' }}>
                        {origin === 'registration' && <Divider className="form-divider" />}
                        {origin === 'registration' && (
                            <Form.Item
                                name="name"
                                label={
                                    <CustomFormElementTitle
                                        title="Attach tags"
                                        tooltip={
                                            <div>
                                                Create or attach an existing tag to your data product to aide in
                                                discoverability within the Catalog
                                            </div>
                                        }
                                        optional
                                    />
                                }
                            >
                                <TagTermGroup
                                    origin={origin}
                                    entityUrn={!urn ? 'new' : urn}
                                    editableTags={modifiedProduct?.tags}
                                    canAddTag={allowEdit}
                                    canRemove={allowEdit}
                                    entityType={EntityType.DataProduct}
                                    refetch={refetch}
                                    addParentCallback={updateTags}
                                    removeParentCallback={removeTag}
                                    readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                />
                            </Form.Item>
                        )}
                        {origin === 'tags-approvals' && (
                            <TagTermGroup
                                entityUrn={!urn ? 'new' : urn}
                                editableTags={modifiedProduct?.tags}
                                canAddTag={allowEdit}
                                canRemove={allowEdit}
                                entityType={EntityType.DataProduct}
                                refetch={refetch}
                                addParentCallback={updateTags}
                                removeParentCallback={removeTag}
                                readOnly={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                handleSubmit={onSubmit}
                                handleCancel={handleCancel}
                                origin={origin}
                            />
                        )}
                    </div>
                    {allowEdit && (
                        <div>
                            <Row
                                style={{
                                    justifyContent: 'space-between',
                                    marginRight: '0px',
                                    width: '1080px',
                                    marginTop: '70px',
                                    marginBottom: '100px',
                                }}
                            >
                                <Col span={8}>
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary={false}
                                            baseColor="#0066f5"
                                            onClick={() => changeTab('PackageOwner')}
                                            id="register-product-tags-classify-back"
                                        >
                                            Back
                                        </NewStyledButton>
                                    )}
                                </Col>
                                <Col offset={8} span={8} className="proceed-button-class">
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary
                                            baseColor="#0066f5"
                                            htmlType="submit"
                                            id="register-product-tags-classify-continue"
                                        >
                                            Continue
                                        </NewStyledButton>
                                    )}
                                </Col>
                            </Row>
                        </div>
                    )}
                </Form>
            </div>
        </>
    );
};