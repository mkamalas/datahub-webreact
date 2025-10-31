import { useApolloClient } from '@apollo/client';
import { Checkbox, Divider, Form, Image, Radio, Space, message } from 'antd';
import { useContext } from 'react';
import styled from 'styled-components';
import { BusinessIntelligenceReportType, EntityType, GlobalTags, GlossaryTermAssociation, GlossaryTerms, TagAssociation } from '../../../types.generated';
import { useUserContext } from '../../context/useUserContext';
import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUserUrn } from '../../useGetAuthenticatedUser';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { resetAttestation, restrictionAttestRule } from '../components/DataRestrictionAttestation';
import TagTermGroup from '../components/tags/TagTermGroup';
import { DataProfileReportList } from '../productRegistration/DataProfileReportList';
import { DataProfileReports } from '../productRegistration/DataProfileReports';
import DataAssetContext, { checkTagPrivilege, formInputRules, useEditedDataAsset, useFieldEditor, validateDataAsset } from './DataAssetContext';
import './DataAssetRegistrationPage.less';
import tooltips from './DataAssetTooltips.json'
import { NODES_TO_HIDE_DATA_ASSET } from '../shared';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

type DataAssetClassificationProps = {
    allowEdit?: boolean;
    origin?: string;
    onNextClick?: () => any;
    handleCancel?: () => any | undefined;
};

export const DataAssetClassification = ({
    allowEdit,
    onNextClick,
    origin,
    handleCancel,
}: DataAssetClassificationProps): JSX.Element => {
    const [form] = Form.useForm();
    const client = useApolloClient();
    const { urn, refetch, changeTab } = useContext(DataAssetContext);
    const authenticatedUserUrn = useGetAuthenticatedUserUrn();
    const modifiedDataAsset = useEditedDataAsset();
    const userContext = useUserContext();
    const enableDataProfile = userContext?.platformPrivileges?.enableDataProfile || false;
    const editors = {
        name: useFieldEditor('name'),
        appID: useFieldEditor('appID'),
        briefDescription: useFieldEditor('briefDescription'),
        description: useFieldEditor('description'),
        domainSubDomains: useFieldEditor('domainSubDomains'),
        padu: useFieldEditor('padu'),
        dataProducts: useFieldEditor('dataProducts'),
        platformInstance: useFieldEditor('platformInstance'),
        tags: useFieldEditor('tags'),
        deIdentificationQ: useFieldEditor('deIdentificationQ'),
        aggregationQ: useFieldEditor('aggregationQ'),
        researchQ: useFieldEditor('researchQ'),
        hasOffshore: useFieldEditor('hasOffshore'),
        hasExternalAccess: useFieldEditor('hasExternalAccess'),
        businessSteward: useFieldEditor('businessSteward'),
        technicalOwner: useFieldEditor('technicalOwner'),
        technicalSteward: useFieldEditor('technicalSteward'),
        population: useFieldEditor('population'),
        isDeidentificationRestrictionAttested: useFieldEditor('isDeidentificationRestrictionAttested'),
        isAggregationRestrictionAttested: useFieldEditor('isAggregationRestrictionAttested'),
        isResearchRestrictionAttested: useFieldEditor('isResearchRestrictionAttested'),
        isOffshoreRestrictionAttested: useFieldEditor('isOffshoreRestrictionAttested'),
        isExternalAccessAttested: useFieldEditor('isExternalAccessAttested'),
        hasPIIData: useFieldEditor('hasPIIData'),
        hasPHIData: useFieldEditor('hasPHIData'),
        hasPCIData: useFieldEditor('hasPCIData'),
        confidentialProprietaryQ: useFieldEditor('confidentialProprietaryQ'),
        licensedQ: useFieldEditor('licensedQ'),
        terms: useFieldEditor('terms'),
        profileLinks: useFieldEditor('profileLinks'),
        profileReports: useFieldEditor('profileReports'),
    };
    const onSubmit = async () => {
        const errors = validateDataAsset(modifiedDataAsset, 2, false);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }

        onNextClick?.(); // enable tab
        if (origin === 'classifications') {
            changeTab('reviewAndSubmit');
        }
    };

    const removeTag = async (removedTag: string) => {
        const tagPrivilege = await checkTagPrivilege(client, authenticatedUserUrn, removedTag);

        if (!tagPrivilege) {
            message.error(
                'Only users granted permission to this tag can assign or remove it.',
                10,
            );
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
        await Promise.all(selectedTag.map(async (tag) => {
            // tag.urn will be available for existing tags
            // for new tags, 'tag' is the urn
            const tagPrivilege = await checkTagPrivilege(client, authenticatedUserUrn, tag?.urn || tag);
            tagPrivileges.push(tagPrivilege);
        }));

        if (tagPrivileges.some((priv) => !priv)) {
            message.error(
                'Only users granted permission to this tag can assign or remove it.',
                10,
            );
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

        const dataAssetTag: GlobalTags = { tags: tagAssoc };
        const curTags = editors.tags.current;
        if (curTags?.tags?.length === undefined) {
            // if there are no tags, this is the first tag to add and update the form.
            editors.tags.updateField(dataAssetTag);
        } else {
            const existing = curTags?.tags;
            if (dataAssetTag?.tags && dataAssetTag?.tags.length > 0) {
                // there are some existing tags. don't duplicate if the one being added already exists, if not add it and update the UI.
                tagAssoc?.forEach((newTagAssoc) => {
                    if (!curTags.tags?.some((existingTag) => existingTag.tag.urn === newTagAssoc?.tag?.urn)) {
                        existing?.push(newTagAssoc);
                        editors.tags.updateField({ tags: existing });
                    }
                });
            }
        }
    };

    const handleProfileReportsUpdate = (updatedValues) => {
        editors.profileReports.updateField(updatedValues);
    };

    const profileLinksFormItemLayout = {
        wrapperCol: { span: editors.profileReports.current?.[0]?.reportType === BusinessIntelligenceReportType.Mosaic ? 23 : 14 },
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
        const dataAssetTerms: GlossaryTerms = { terms: glossaryTermAssoc };
        const curTerms = editors.terms.current;
        if (curTerms?.terms?.length === undefined) {
            // if there are no terms, this is the first term to add and update the form.
            editors.terms.updateField(dataAssetTerms);
        } else {
            const existing = curTerms?.terms;
            if (dataAssetTerms?.terms && dataAssetTerms?.terms.length > 0) {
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
    };

    const removeTerm = (removedTerm: string) => {
        // get the terms list without the one that was removed and update the form.
        const update: GlossaryTerms = {
            terms: editors.terms.current?.terms?.filter((existingTerm) => existingTerm.term.urn !== removedTerm),
        };
        editors.terms.updateField(update);
    };

    return (
        <>
            <div className="AssetAdditionalFields">
                <Form
                    form={form}
                    layout="vertical"
                    fields={[
                        { name: 'tags', value: editors.tags.current },
                        { name: 'deIdentificationQ', value: editors.deIdentificationQ.current },
                        { name: 'aggregationQ', value: editors.aggregationQ.current },
                        { name: 'researchQ', value: editors.researchQ.current },
                        { name: 'hasOffshore', value: editors.hasOffshore.current },
                        { name: 'hasExternalAccess', value: editors.hasExternalAccess.current },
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
                        { name: 'hasPIIData', value: editors.hasPIIData.current },
                        { name: 'hasPHIData', value: editors.hasPHIData.current },
                        { name: 'hasPCIData', value: editors.hasPCIData.current },
                        { name: 'confidentialProprietaryQ', value: editors.confidentialProprietaryQ.current },
                        { name: 'licensedQ', value: editors.licensedQ.current },
                        { name: 'term', value: editors.terms.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            resetAttestation(name, value, editors);
                            editors[name as string].updateField(value);
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div>
                    <p className="form-header">Data Use Categories</p>
                    <Divider className="form-divider" />
                    <Form.Item
                        name="deIdentificationQ"
                        label={
                            <CustomFormElementTitle
                                title="Are there deidentification restrictions with the data in this data asset?"
                                tooltip='De-identification under HIPAA means to take PHI and convert it (by removing certain "identifiers")
                                        so that the health information (1) no longer identifies any particular individual; and (2) cannot reasonably
                                        be used to identify any particular individual. PHI can only be "de-identified" under HIPAA in one of two ways:
                                        the expert method (which involves an expert opinion certifying the data as de-identified), or the safe harbor method 
                                        (which involves removal of 18 separate "identifiers" from the information). If PHI is de-identified as specifically
                                        defined under HIPAA, then the health information is no longer considered PHI subject to HIPAA rules. 
                                        Refer to About Data Use Controls and DGTS for more information.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option.'
                                isRequired
                            />
                        }
                        rules={formInputRules.deIdentificationQ}
                    >
                        <Radio.Group disabled={!allowEdit}>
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
                        <Checkbox className="restriction-attest-checkbox" disabled={!allowEdit}>
                            <p className="restriction-attest">
                                By selecting “NO”, you are attesting there are no customer contracts prohibiting the
                                de-identification of any of the data in this asset.
                            </p>
                        </Checkbox>
                    </Form.Item>
                    <Form.Item
                        name="aggregationQ"
                        label={
                            <CustomFormElementTitle
                                title="Are there aggregation restrictions with the data in this data asset?"
                                tooltip='"Data aggregation" under HIPAA means combining protected health information ("PHI") from two
                                        or more HIPAA covered entities for data analysis regarding their health care operations (such as for quality
                                        improvement or evaluation of performance). Refer to About Data Use Controls and DGTS for more information.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option."'
                                isRequired
                            />
                        }
                        rules={formInputRules.aggregationQ}
                    >
                        <Radio.Group disabled={!allowEdit}>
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
                        <Checkbox className="restriction-attest-checkbox" disabled={!allowEdit}>
                            <p className="restriction-attest">
                                By selecting “NO”, you are attesting there are no customer contracts prohibiting aggregation
                                of the data in this asset.
                            </p>
                        </Checkbox>
                    </Form.Item>
                    <Form.Item
                        name="researchQ"
                        label={
                            <CustomFormElementTitle
                                title="Are there research restrictions with the data in this data asset?"
                                tooltip='Under HIPAA, research is broadly defined and means "a systematic investigation", including
                                        research development, testing, and evaluation, designed to develop or contribute to generalizable knowledge.
                                        Research could be a study for internal purposes or could be for external purposes resulting in, for instance, a
                                        published article in an academic journal. The results of the research can be used inside or outside of the covered 
                                        entity that is conducting the research or on whose behalf the research is being conducted. 
                                        Refer to About Data Use Controls and DGTS for more information.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option.'
                                isRequired
                            />
                        }
                        rules={formInputRules.researchQ}
                    >
                        <Radio.Group disabled={!allowEdit}>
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
                        <Checkbox className="restriction-attest-checkbox" disabled={!allowEdit}>
                            <p className="restriction-attest">
                                By selecting “NO”, you are attesting there are no customer contracts prohibiting research on
                                any of the data in this asset.
                            </p>
                        </Checkbox>
                    </Form.Item>
                    <Form.Item
                        name="hasOffshore"
                        label={
                            <CustomFormElementTitle
                                title="Does this data asset have offshore restrictions?"
                                tooltip='"Offshoring broadly refers to the use, disclosure, storage, receipt, processing, transferring,
                                        handling or accessing of PHI to or by a person or business located outside the fifty United States and United States
                                        territories (American Samoa, Guam, Northern Marianas, Puerto Rico, and Virgin Islands). Examples of countries that
                                        would be "offshore" include Mexico, India, the Philippines and Canada.
                                        Refer to Optum Global Governance for more information.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option.'
                                isRequired
                            />
                        }
                        rules={formInputRules.hasOffshore}
                    >
                        <Radio.Group disabled={!allowEdit}>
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
                        <Checkbox className="restriction-attest-checkbox" disabled={!allowEdit}>
                            <p className="restriction-attest">
                                By selecting “NO”, you are attesting there are no customer contracts prohibiting offshore
                                use, disclosure, storage, receipt, processing, transferring, handling or access to any of
                                the data in this asset.
                            </p>
                        </Checkbox>
                    </Form.Item>
                    <Form.Item
                        name="hasExternalAccess"
                        label={
                            <CustomFormElementTitle
                                title="Is external access to this Data asset appropriate and permitted by underlying contracts governing this data?"
                                className="external-access-tooltip-multi"
                                isRequired
                            />
                        }
                        rules={formInputRules.hasExternalAccess}
                    >
                        <Radio.Group disabled={!allowEdit}>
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
                        <Checkbox className="restriction-attest-checkbox" disabled={!allowEdit}>
                            <p className="restriction-attest">
                                By selecting 'Yes', you are attesting there are no customer contracts prohibiting external
                                access to any of the data in this asset.
                            </p>
                        </Checkbox>
                    </Form.Item>
                    <p className="form-header">Protected Information</p>
                    <Divider className="form-divider" />
                    <Form.Item
                        name="hasPIIData"
                        label={
                            <CustomFormElementTitle
                                title="Does this data asset contain Personally Identifiable Information (PII)?"
                                tooltip='"Personally Identifiable Information (PII), not regulated by HIPAA, GLBA, PCI, GDPR, LGPD, or DPA but
                                        for which the disclosure and/or use is regulated by other applicable federal, state, or international laws.
                                        Examples of PII can be found in 13A.1.01(B). Determinations of whether or not a given item of data constitutes
                                        PII under the Protected Information classification should be made by the Privacy Office for the applicable business segment.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option.'
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.hasPIIData}
                    >
                        <Radio.Group disabled={!allowEdit}>
                            <Space direction="vertical">
                                <Radio value="true">YES</Radio>
                                <Radio value="false">NO</Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>

                    <Form.Item
                        name="hasPHIData"
                        label={
                            <CustomFormElementTitle
                                title="Does this data asset contain Protected Health Information (PHI)?"
                                tooltip='"Protected Health Information (PHI) or Electronic Protected Health Information (ePHI), as defined in the
                                        Health Insurance Portability and Accountability Act (HIPAA) and its implementing regulations. PHI or ePHI is individually
                                        identifiable information that relates to the past, present, or future physical or mental health or condition of an
                                        individual; the provision of health care to an individual; or the past, present, or future payment for the provision 
                                        of health care to an individual that is created, received, transmitted, or stored by a health plan, provider, or their supplier.
                                        PHI and ePHI includes any health information in the foregoing context used to identify an individual. Examples of data constituting
                                        PHI and ePHI can be found in 13A.1.01(B). Determinations of whether or not a given item of data constitutes PHI or ePHI should be made
                                        by the Privacy Office for the applicable business segment.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option."?'
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.hasPHIData}
                    >
                        <Radio.Group disabled={!allowEdit}>
                            <Space direction="vertical">
                                <Radio value="true">YES</Radio>
                                <Radio value="false">NO</Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>

                    <Form.Item
                        name="hasPCIData"
                        label={
                            <CustomFormElementTitle
                                title="Does this data asset contain PCI (Payment Card Industry Data)?"
                                tooltip="Cardholder Data, as defined in the Payment Card Industry (PCI) Data Security Standard (PCI-DSS).Cardholder data and
                                        specific requirements relating to the storage and protection of cardholder data are set forth in 13D PCI Security. 
                                        Determinations of whether or not a given item of data constitutes cardholder data under the PCI-DSS should be made by the
                                        Privacy Office for the applicable business segment.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option."
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.hasPCIData}
                    >
                        <Radio.Group disabled={!allowEdit}>
                            <Space direction="vertical">
                                <Radio value="true">YES</Radio>
                                <Radio value="false">NO</Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>

                    <p className="form-header">Confidential Information</p>
                    <Divider className="form-divider" />
                    <Form.Item
                        name="confidentialProprietaryQ"
                        label={
                            <CustomFormElementTitle
                                title="Does this data product contain confidential/proprietary business
                                        information?"
                                tooltip="Company Non-Public Information is any information to which the Company owes a duty of confidentiality. Confidential Information
                                        may be in written, verbal or electronic form. This is information that if disclosed could subject the Company to loss of competitive advantage,
                                        loss of goodwill, a breach of contract claim, or other damaging effect. Examples of Company Non-Public Information can be found in 13A.1.01(B).
                                        Intellectual Property (IP)is a work or invention that is the result of creativity, of which the Company has rights and for which can apply for a
                                        patent, copyright, or trademark. IP also includes Trade Secrets, which are secret devices, techniques, or formulas used by the Company to provide
                                        goods and services. Trade Secrets. See the Master Intellectual Property Policy – Concerning Patents, Trade Secrets, Copyrights, Trademarks, Domain Names,
                                        and Social Media (ID-5014). Third Party Confidential Informationis information of a third party that is subject to a non-disclosure agreement or other
                                        confidentiality obligations, including those in supplier, customer, and provider agreements. The terms of virtually all supplier, customer, and provider
                                        agreements are third party confidential information.Other examples of Third Party Confidential Information can be found in 13A.1.01(B).
                                        Determinations of whether or not a given item of information constitutes Confidential Information should be made by the Privacy Office or business counsel
                                        for the applicable business segment.
                                        Note: If the given Data Asset has varied restrictions per data product, select the most restrictive option."
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.confidentialProprietaryQ}
                    >
                        <Radio.Group disabled={!allowEdit}>
                            <Space direction="vertical">
                                <Radio value="true">YES</Radio>
                                <Radio value="false">NO</Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>

                    <Form.Item
                        name="licensedQ"
                        label={
                            <CustomFormElementTitle
                                title="Does this data asset contain licensed data?"
                                tooltip={
                                    <div>
                                        Third-party data that UHG has the right to use for certain purposes enumerated 
                                        in a legal agreement with the owner or licensor of the data. License agreements 
                                        may have additional restrictions and/or requirements that follow the data and 
                                        may govern your use. For questions about whether data is licensed, 
                                        please contact your business segment legal counsel
                                        {' ('}
                                        <a
                                            className="accordianLink"
                                            target="_blank"
                                            rel="noreferrer"
                                            href={tooltips.uhc_lcra_link}
                                            style={{ color: '#1890ff' }}
                                        >
                                            UHC LCRA
                                        </a>
                                        {', '}
                                        <a
                                            className="accordianLink"
                                            target="_blank"
                                            rel="noreferrer"
                                            href={tooltips.optum_lcra_link}
                                            style={{ color: '#1890ff' }}
                                        >
                                            Optum LCRA
                                        </a>
                                        {') '}
                                    </div>
                                }
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.licensedQ}
                    >
                        <Radio.Group disabled={!allowEdit}>
                            <Space direction="vertical">
                                <Radio value="true">YES</Radio>
                                <Radio value="false">NO</Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>
                    {enableDataProfile && (
                            <div style={{height: '100%'}}>
                                <p className="form-header">Data Profile</p>
                                <Divider
                                    className={
                                        editors.profileReports.current?.[0]?.reportType ===
                                        BusinessIntelligenceReportType.Mosaic
                                            ? 'form-divider-large'
                                            : 'form-divider'
                                    }
                                />
                                <Form.Item
                                    name="links"
                                    label={<CustomFormElementTitle title="Add a data profile report" optional />}
                                    {...profileLinksFormItemLayout}
                                >
                                    <div className="data-profile-selection">
                                        {(editors.profileReports.current || []).length === 0 && (
                                            <DataProfileReports
                                                onProfileReportsAddition={handleProfileReportsUpdate}
                                                buttonProps={{ type: 'text' }}
                                                readOnly={!allowEdit}
                                                entityType={EntityType.DataAsset}
                                                reports={editors.profileReports.current || []}
                                            />
                                        )}
                                        <div style={{ paddingBottom: '15px' }} />
                                        <DataProfileReportList
                                            entityType={EntityType.DataAsset}
                                            onProfileReportsUpdate={handleProfileReportsUpdate}
                                            reports={editors.profileReports.current || []}
                                        />
                                    </div>
                                </Form.Item>
                            </div>
                    )}
                    <Divider className="form-divider" />
                    <Form.Item
                        name="term"
                        label={
                            <CustomFormElementTitle
                                title="Attach glossary terms"
                                tooltip="Attach existing glossary terms to your Data Asset to aide in discoverability within the Catalog."
                                optional
                            />
                        }
                    >
                        <TagTermGroup
                            entityUrn={!urn ? 'new' : urn}
                            editableGlossaryTerms={modifiedDataAsset?.terms}
                            canAddTerm={allowEdit}
                            canRemove={allowEdit}
                            entityType={EntityType.DataProduct}
                            refetch={urn === 'new' ? undefined : refetch}
                            addParentCallback={updateTerms}
                            removeParentCallback={removeTerm}
                            parentNodeNamesToHide={NODES_TO_HIDE_DATA_ASSET}
                            origin='registration'
                        />
                    </Form.Item>
                    <Divider className="form-divider" />
                    <Form.Item
                        name="tags"
                        label={
                            <CustomFormElementTitle
                                title="Attach tags"
                                tooltip="Create or attach an existing tag to your data asset to aide in discoverability within the Catalog"
                                optional
                            />
                        }
                    >
                        <TagTermGroup
                            entityUrn={!urn ? 'new' : urn}
                            editableTags={modifiedDataAsset?.tags}
                            canAddTag={allowEdit}
                            canRemove={allowEdit}
                            entityType={EntityType.DataProduct}
                            refetch={urn === 'new' ? undefined : refetch}
                            addParentCallback={updateTags}
                            removeParentCallback={removeTag}
                            origin='registration'
                        />
                    </Form.Item>
                    </div>
                    <div className="button-section-bottom">
                        {origin && origin === 'classifications' && (
                            <div className="button-section-bottom">
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    onClick={() => changeTab('documentation')}
                                    className='back-button'
                                    id='register-data-asset-classification-back'
                                >
                                    Back
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    type="primary"
                                    htmlType="submit"
                                    style={ {float: 'right'} }
                                    onClick={onSubmit}
                                    id='register-data-asset-classification-continue'
                                >
                                    Continue
                                </NewStyledButton>
                            </div>
                        )}
                        {origin && origin === 'asset-summary' && (
                            <div className="button-section-bottom">
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    type="primary"
                                    htmlType="submit"
                                    id='register-data-asset-classification-submit'
                                >
                                    Submit Changes
                                </NewStyledButton>
                            </div>
                        )}
                    </div>
                </Form>
            </div>
        </>
    );
};
