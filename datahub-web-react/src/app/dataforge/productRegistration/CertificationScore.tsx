import { Col, Input, Divider, Form, Radio, Row, Space, message } from 'antd';
import { useContext } from 'react';
import {
    GlobalTags,
    GlossaryTerms,
} from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import MeshCertificationScore from '../components/MeshCertificationScore';
import DataProductContext, {
    formInputRules,
    useEditedDataProduct,
    useFieldEditor,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import toolTips from './ProductTooltips.json';
import { CertificationDropdown } from '../components/CertificationDropdown';
import { MasterDataRestrictionDropdown } from '../components/MasterDataRestrictionDropdown';
import { isMeshCertificationInScope } from "@app/dataforge/shared";

type CertificationScoreProps = {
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

export const CertificationScore = ({
    urn,
    isPublished,
    isProductVersionEnabled,
    allowEdit,
    onNextClick,
    origin,
    handleCancel,
    handleSubmit
}: CertificationScoreProps): JSX.Element => {
    const [form] = Form.useForm();
    const tooltips = JSON.parse(JSON.stringify(toolTips));

    const { raw } = useContext(DataProductContext);

    const editors = {
        MovementServicesQ: useFieldEditor('MovementServicesQ'),
        MovementServicesTools: useFieldEditor('MovementServicesTools'),
        dataIngestionQ: useFieldEditor('dataIngestionQ'),
        dataIngestionTools: useFieldEditor('dataIngestionTools'),
        dataTransformationQ: useFieldEditor('dataTransformationQ'),
        dataTransformationTools: useFieldEditor('dataTransformationTools'),
        dataOrchestrationQ: useFieldEditor('dataOrchestrationQ'),
        dataOrchestrationTools: useFieldEditor('dataOrchestrationTools'),
        dataQualityQ: useFieldEditor('dataQualityQ'),
        dataQualityTools: useFieldEditor('dataQualityTools'),
        dataProtectionQ: useFieldEditor('dataProtectionQ'),
        dataProtectionTools: useFieldEditor('dataProtectionTools'),
        monitoringQ: useFieldEditor('monitoringQ'),
        monitoringTools: useFieldEditor('monitoringTools'),
        businessOwnerQ: useFieldEditor('businessOwnerQ'),
        subscriptionID: useFieldEditor('subscriptionID'),
        medallionArchitectureQ: useFieldEditor('medallionArchitectureQ'),
        icebergFormatQ: useFieldEditor('icebergFormatQ'),
        cloudStorageQ: useFieldEditor('cloudStorageQ'),
        securityScoreQ: useFieldEditor('securityScoreQ'),
        subscriptionRequiredQ: useFieldEditor('subscriptionRequiredQ'),
        masterDataRestrictionQ: useFieldEditor('masterDataRestrictionQ'),
        masterDataRestrictionTools: useFieldEditor('masterDataRestrictionTools'),
        platformSecurityQ: useFieldEditor('platformSecurityQ'),
        referenceDataCodesQ: useFieldEditor('referenceDataCodesQ'),
        masterDataIdentifiersQ: useFieldEditor('masterDataIdentifiersQ'),

    };

    const CERTIFICATION_GLOSSARY_TERMS = {
        MovementServices: [
            'urn:li:glossaryTerm:EnterpriseDataMovementServices'
        ],
        dataIngestion: [
            'urn:li:glossaryTerm:EnterpriseToolsIngestion',
            'urn:li:glossaryTerm:PADUAcceptableToolsIngestion'
        ],
        dataTransformation: [
            'urn:li:glossaryTerm:EnterpriseToolsTransformation',
            'urn:li:glossaryTerm:PADUAcceptableToolsTransformation'
        ],
        dataOrchestration: [
            'urn:li:glossaryTerm:EnterpriseToolsOrchestration',
            'urn:li:glossaryTerm:PADUAcceptableToolsOrchestration'
        ],
        dataQuality: [
            'urn:li:glossaryTerm:EnterpriseToolsQuality',
            'urn:li:glossaryTerm:PADUAcceptableToolsQuality'
        ],
        dataProtection: [
            'urn:li:glossaryTerm:EnterpriseToolsDataProtection',
            'urn:li:glossaryTerm:PADUAcceptableToolsDataProtection'
        ],
        monitoring: [
            'urn:li:glossaryTerm:EnterpriseToolsDataTelemetry',
            'urn:li:glossaryTerm:PADUAcceptableToolsDataTelemetry'
        ]
    };
    
    const { changeTab } = useContext(DataProductContext);

    const formItemLayout = {
        wrapperCol: { span: 8 },
    };

    const modifiedProduct = useEditedDataProduct();
    const meshCertificationInScope = isMeshCertificationInScope(modifiedProduct?.datasets);

    const onSubmit = async () => {
        const errors = meshCertificationInScope ? validateDataProduct(modifiedProduct, 5) : null;
        if (errors && errors?.length > 0) {
            const errorHtml = errors?.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        onNextClick?.(); // enable tab
        if (origin === 'registration') {
            changeTab('ReviewProduct');
        }
    };

    const resetToolsSelection = (field: any, value: string) => {
        const fieldName = field?.length > 0 ? field[0] : '';
        switch (fieldName) {
            case 'MovementServicesQ':
                if (value !== 'true') {
                    editors.MovementServicesTools.updateField([]);
                }
                break;
            case 'dataIngestionQ':
                if (value !== 'true') {
                    editors.dataIngestionTools.updateField([]);
                }
                break;
            case 'dataTransformationQ':
                if (value !== 'true') {
                    editors.dataTransformationTools.updateField([]);
                }
                break;
            case 'dataOrchestrationQ':
                if (value !== 'true') {
                    editors.dataOrchestrationTools.updateField([]);
                }
                break;
            case 'dataQualityQ':
                if (value !== 'true') {
                    editors.dataQualityTools.updateField([]);
                }
                break;
            case 'dataProtectionQ':
                if (value !== 'true') {
                    editors.dataProtectionTools.updateField([]);
                }
                break;
            case 'monitoringQ':
                if (value !== 'true') {
                    editors.monitoringTools.updateField([]);
                }
                break;
            case 'businessOwnerQ':
                if (value !== 'true') {
                    editors.subscriptionID.updateField('');
                }
                break;
            case 'masterDataRestrictionQ':
                if (value !== 'true') {
                    editors.masterDataRestrictionTools.updateField([]);
                }
                break;
            default:
                break;
        }
    };

    const checkIfOriginIsApprovalFieldEdit = origin.includes('-approvals');

    return (
        <>
            <div className="AdditionalFields" style={{minHeight: '600px'}}>
            {origin === 'registration' && <MeshCertificationScore dataProduct={raw}/>}
            { meshCertificationInScope ?
                <Form
                    form={form}
                    layout="vertical"
                    {...formItemLayout}
                    fields={[
                        { name: 'dataIngestionQ', value: editors.dataIngestionQ.current },
                        { name: 'dataTransformationQ', value: editors.dataTransformationQ.current },
                        { name: 'dataOrchestrationQ', value: editors.dataOrchestrationQ.current },
                        { name: 'dataQualityQ', value: editors.dataQualityQ.current },
                        { name: 'dataProtectionQ', value: editors.dataProtectionQ.current },
                        { name: 'monitoringQ', value: editors.monitoringQ.current },
                        { name: 'MovementServicesQ', value: editors.MovementServicesQ.current },
                        { name: 'MovementServicesTools', value: editors.MovementServicesTools.current },
                        { name: 'dataIngestionTools', value: editors.dataIngestionTools.current },
                        { name: 'dataTransformationTools', value: editors.dataTransformationTools.current },
                        { name: 'dataOrchestrationTools', value: editors.dataOrchestrationTools.current },
                        { name: 'dataQualityTools', value: editors.dataQualityTools.current },
                        { name: 'dataProtectionTools', value: editors.dataProtectionTools.current },
                        { name: 'monitoringTools', value: editors.monitoringTools.current },
                        { name: 'businessOwnerQ', value: editors.businessOwnerQ.current },
                        { name: 'subscriptionID', value: editors.subscriptionID.current },
                        { name: 'medallionArchitectureQ', value: editors.medallionArchitectureQ.current },
                        { name: 'icebergFormatQ', value: editors.icebergFormatQ.current },
                        { name: 'cloudStorageQ', value: editors.cloudStorageQ.current },
                        { name: 'securityScoreQ', value: editors.securityScoreQ.current },
                        { name: 'subscriptionRequiredQ', value: editors.subscriptionRequiredQ.current },
                        { name: 'masterDataRestrictionQ', value: editors.masterDataRestrictionQ.current },
                        { name: 'masterDataRestrictionTools', value: editors.masterDataRestrictionTools.current },
                        { name: 'platformSecurityQ', value: editors.platformSecurityQ.current },
                        { name: 'referenceDataCodesQ', value: editors.referenceDataCodesQ.current },
                        { name: 'masterDataIdentifiersQ', value: editors.masterDataIdentifiersQ.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            if (name && name[0] && editors[name[0] as string]) {
                                resetToolsSelection(name, value);
                                editors[name[0] as string].updateField(value);
                            }
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div>
                        {origin === 'registration' && <h1 className="heading">Data Mesh Enablement</h1>}
                        {origin === 'registration' && <Divider className="form-divider" />}
                        {(origin === 'registration' || origin === 'MovementServicesRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="MovementServicesQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Does this data product leverage Enterprise Data Movement Services for data ingestion?"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for approved ingestion tools and integration patterns.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.MovementServicesQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.MovementServicesQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="MovementServicesTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.MovementServicesTools.current}
                                                onChange={(value) => editors.MovementServicesTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.MovementServices}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'dataIngestionRestrictions-approvals') && (
                            <>
                                <div style={{ width: '800px', marginBottom: '20px', marginLeft: '10px' }}>
                                    For each of the following capabilities, does this data product utilize Enterprise Data Management Tools or PADU-preferred or approved solutions that align with consistent enterprise standards?
                                </div>

                                <Form.Item
                                    name="dataIngestionQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Data Ingestion & Integration"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved data ingestion and integration tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.dataIngestionQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.dataIngestionQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="dataIngestionTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.dataIngestionTools.current}
                                                onChange={(value) => editors.dataIngestionTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.dataIngestion}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'dataTransformationRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="dataTransformationQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Data Transformation"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved data transformation tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.dataTransformationQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.dataTransformationQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="dataTransformationTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.dataTransformationTools.current}
                                                onChange={(value) => editors.dataTransformationTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.dataTransformation}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'dataOrchestrationRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="dataOrchestrationQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Data Orchestration"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved data orchestration tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.dataOrchestrationQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.dataOrchestrationQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="dataOrchestrationTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.dataOrchestrationTools.current}
                                                onChange={(value) => editors.dataOrchestrationTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.dataOrchestration}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'dataQualityRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="dataQualityQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Data Quality & Profiling"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved data quality and profiling tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.dataQualityQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.dataQualityQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="dataQualityTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.dataQualityTools.current}
                                                onChange={(value) => editors.dataQualityTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.dataQuality}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'dataProtectionRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="dataProtectionQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Data Protection"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved data protection tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.dataProtectionQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.dataProtectionQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="dataProtectionTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.dataProtectionTools.current}
                                                onChange={(value) => editors.dataProtectionTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data protection tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.dataProtection}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'monitoringRestrictions-approvals') && (
                            <>
                                <Form.Item
                                    name="monitoringQ"
                                    label={
                                        <CustomFormElementTitle
                                            title="Monitoring & Observability"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.data_mesh_enablement_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Data Mesh Enablement
                                                    </a>
                                                    {' '}documentation for guidance on approved monitoring and observability tools aligned with enterprise standards.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.monitoringQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.monitoringQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="monitoringTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <CertificationDropdown
                                                value={editors.monitoringTools.current}
                                                onChange={(value) => editors.monitoringTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select data ingestion tools..."
                                                glossaryTermUrns={CERTIFICATION_GLOSSARY_TERMS.monitoring}
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div>
                        {origin === 'registration' && (
                            <>
                                <h1 className="heading">Enterprise Data Standards & Mesh Certification</h1>
                                <Divider className="form-divider" />
                            </>
                        )}
                        {(origin === 'registration' || origin === 'medallionArchitecture-approvals') && (
                            <Form.Item
                                name="medallionArchitectureQ"
                                label={
                                    <CustomFormElementTitle
                                        title="Is this data product developed using medallion architecture and aligned with zero-copy intent"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.enteprise_data_standards_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Enterprise Data Standards & Mesh Certification
                                                </a>
                                                {' '}documentation for medallion architecture and zero copy intent principles.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.medallionArchitectureQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'icebergFormat-approvals') && (
                            <Form.Item
                                name="icebergFormatQ"
                                label={
                                    <CustomFormElementTitle
                                        title="Are the datasets in this data product structured using the Iceberg open table format?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.enteprise_data_standards_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Enterprise Data Standards & Mesh Certification
                                                </a>
                                                {' '}documentation for details on implementing the Iceberg open table format.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.icebergFormatQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'cloudStorage-approvals') && (
                            <Form.Item
                                name="cloudStorageQ"
                                label={
                                    <CustomFormElementTitle
                                        title="Are the datasets in this data product stored in cloud-based external storage?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.enteprise_data_standards_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Enterprise Data Standards & Mesh Certification
                                                </a>
                                                {' '}documentation for guidance on using external cloud storage.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.cloudStorageQ}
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
                    
                    <div>
                        {origin === 'registration' && (
                            <>
                                <h1 className="heading">Centralized Data Mastering</h1>
                                <Divider className="form-divider" />
                            </>
                        )}
                        {(origin === 'registration' || origin === 'referenceDataCodes-approvals') && (
                            <Form.Item
                                name="referenceDataCodesQ"
                                className="custom-line-height"
                                label={
                                    <CustomFormElementTitle
                                        title="Is this product exempt from including any Reference Data codes/values from enterprise acknowledged Codesets?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.centralized_data_mastering_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Centralized Data Mastering
                                                </a>
                                                {' '}documentation for Reference Data code/value exemptions.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.referenceDataCodesQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'masterDataIdentifiers-approvals') && (
                            <Form.Item
                                name="masterDataIdentifiersQ"
                                className="custom-line-height"
                                label={
                                    <CustomFormElementTitle
                                        title="Is this product exempt from including any Master Data Identifiers from enterprise acknowledged mastering systems?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.centralized_data_mastering_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Centralized Data Mastering
                                                </a>
                                                {' '}documentation for Master Data Identifier exemptions.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.masterDataIdentifiersQ}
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

                    <div>
                        {origin === 'registration' && (
                            <>
                                <h1 className="heading">Governance, Compliance & Security</h1>
                                <Divider className="form-divider" />
                            </>
                        )}
                        {(origin === 'registration' || origin === 'businessOwner-approvals') && (
                            <>
                                <Form.Item
                                    name="businessOwnerQ"
                                    className="custom-line-height"
                                    label={
                                        <CustomFormElementTitle
                                            title="Are you the business owner of the data in this product or do you have an authorized Data Usage Request (DUR) or subscription in place?"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.compliance_and_security_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Governance, Compliance & Security
                                                    </a>
                                                    {' '}documentation regarding governed use of the data.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    required
                                    rules={formInputRules.businessOwnerQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.businessOwnerQ.current === 'true' && (
                                    <div style={{ display: 'flex', padding: '8px 0 24px 48px', flexDirection: 'column', alignItems: 'flex-start', alignSelf: 'stretch' }}>
                                        <Form.Item
                                            name="subscriptionID"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please provide DUR/Subscription ID"
                                                    isRequired
                                                />
                                            }
                                            rules={formInputRules.subscriptionID}
                                        >
                                            <Input
                                                size="large"
                                                className="prod-name-input"
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Enter DUR/Subscription ID"
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'securityScore-approvals') && (
                            <Form.Item
                                name="securityScoreQ"
                                label={
                                    <CustomFormElementTitle
                                        title="Does the application (AIDE) associated with this data product have a Security MBO Score of 90 or higher?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.compliance_and_security_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Governance, Compliance & Security
                                                </a>
                                                {' '}documentation for compliance thresholds.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.securityScoreQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'subscriptionRequired-approvals') && (
                            <Form.Item
                                name="subscriptionRequiredQ"
                                className="custom-line-height"
                                label={
                                    <CustomFormElementTitle
                                        title="Will you require consumers to create a data access group and submit a subscription request to gain access the data in this product?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.compliance_and_security_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Governance, Compliance & Security
                                                </a>
                                                {' '}documentation for access control procedures.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.subscriptionRequiredQ}
                            >
                                <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        )}
                        {(origin === 'registration' || origin === 'masterDataRestriction-approvals') && (
                            <>
                                <Form.Item
                                    name="masterDataRestrictionQ"
                                    className="custom-line-height"
                                    label={
                                        <CustomFormElementTitle
                                            title="Does this Data Product enforce a security policy that honors the restrictions defined in applicable Global Governance Restriction Source(s)?"
                                            tooltip={
                                                <div>
                                                    Refer to the{' '}
                                                    <a
                                                        className="data-use-hyperlink"
                                                        target="_blank"
                                                        href={tooltips.product_form.certification_score.compliance_and_security_link}
                                                        rel="noreferrer"
                                                        style={{ color: '#1890ff' }}
                                                    >
                                                        Governance, Compliance & Security
                                                    </a>
                                                    {' '}documentation for enterprise data use restrictions.
                                                </div>
                                            }
                                            isRequired
                                        />
                                    }
                                    rules={formInputRules.masterDataRestrictionQ}
                                >
                                    <Radio.Group disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}>
                                        <Space direction="vertical">
                                            <Radio value="true">YES</Radio>
                                            <Radio value="false">NO</Radio>
                                        </Space>
                                    </Radio.Group>
                                </Form.Item>

                                {editors.masterDataRestrictionQ.current === 'true' && (
                                    <div style={{ padding: '8px 0 24px 48px' }}>
                                        <Form.Item
                                            name="masterDataRestrictionTools"
                                            label={
                                                <CustomFormElementTitle
                                                    title="Please select"
                                                    isRequired
                                                />
                                            }
                                            required
                                        >
                                            <MasterDataRestrictionDropdown
                                                value={editors.masterDataRestrictionTools.current}
                                                onChange={(value) => editors.masterDataRestrictionTools.updateField(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                placeholder="Select master data restriction tools..."
                                                glossaryNodeUrn="urn:li:glossaryNode:ContractRestrictionSources"
                                            />
                                        </Form.Item>
                                    </div>
                                )}
                            </>
                        )}
                        {(origin === 'registration' || origin === 'platformSecurity-approvals') && (
                            <Form.Item
                                name="platformSecurityQ"
                                className="custom-line-height"
                                label={
                                    <CustomFormElementTitle
                                        title="Is fine-grained access to the data product controlled through platform-level security controls OR is there no need for row or column-level security on this product?"
                                        tooltip={
                                            <div>
                                                Refer to the{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href={tooltips.product_form.certification_score.compliance_and_security_link}
                                                    rel="noreferrer"
                                                    style={{ color: '#1890ff' }}
                                                >
                                                    Governance, Compliance & Security
                                                </a>
                                                {' '}documentation for guidance on implementing fine-grained access controls using platform security controls.
                                            </div>
                                        }
                                        isRequired
                                    />
                                }
                                required
                                rules={formInputRules.platformSecurityQ}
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
                                            onClick={() => changeTab('TagClassification')}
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
            : 
                <Col offset={12} span={12} className="proceed-button-class">
                    {origin && origin === 'registration' && (
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066f5"
                            htmlType="submit"
                            onClick={onSubmit}
                            id="register-product-tags-classify-continue"
                        >
                            Continue
                        </NewStyledButton>
                    )}
                </Col>
            }
            </div>
        </>
    );
};
