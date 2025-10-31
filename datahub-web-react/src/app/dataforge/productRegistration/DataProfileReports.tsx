import { Checkbox, Col, Form, Image, Input, Modal, Radio, Row, Space } from 'antd';
import { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import questionMark from '../../../images/wrapper.svg';
import { BusinessIntelligenceReportType, EntityType } from '../../../types.generated';
import { getModalDomContainer } from '../../../utils/focus';
import { useUserContext } from '../../context/useUserContext';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';

type AddReportProps = {
    buttonProps?: Record<string, unknown>;
    onProfileReportsAddition?: (value: any) => void;
    readOnly?: boolean;
    origin?: string;
    handleClick?: () => void;
    handleCancel?: () => void;
    entityType: EntityType;
    reports?: any[];
};

type AttestationsProps = {
    entityType: EntityType;
    setIsAttested?: (value: boolean) => void;
    attestationError: string;
    showFootNote?: boolean;
};

type FooterProps = {
    submitButtonName: string;
    cancelButtonName: string;
    formName: string;
    handleClose: () => void;
    showRemove?: boolean;
    removeButtonName?: string;
    handleRemove?: () => void;
};

const StyledInput = styled(Input)`
    border-radius: 4px;
    border: 1px solid var(--Neutral-8, #595959);
    background: var(--Neutral-1, #fff);
`;

const Text = styled.p`
    color: var(--character-title-85, rgba(0, 0, 0, 0.85));
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
    margin-bottom: 0px !important;
    padding-top: 0px !important;
`;

export const DataProfileAttestations = ({
    entityType,
    setIsAttested,
    attestationError,
    showFootNote = true,
}: AttestationsProps) => {
    const [attestedCount, setAttestedCount] = useState(0);
    const AttestationLabel = styled.p`
        color: var(--character-title-85, rgba(0, 0, 0, 0.85));
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 600;
        line-height: 22px;
    `;

    const AttestationText = styled.p`
        color: var(--character-title-85, rgba(0, 0, 0, 0.85));
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 400;
        line-height: 22px;
        margin-bottom: 0px !important;
        padding-top: 0px !important;
    `;

    const AttestationErrorText = styled.p`
        color: var(--Character-danger, #cf1322);
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 400;
        line-height: 22px;
    `;

    const Requried = styled.span`
        color: #ff4d4f;
        font-family: SimSong;
        font-size: 14px;
        font-style: normal;
        font-weight: 400;
        line-height: 22.001px;
        padding-right: 5px;
    `;

    const StyledOl = styled.ol`
        color: #000;
        list-style-type: decimal;
        font-style: italic !important;
        margin-left: 20px;
        font-size: 12px;
        font-weight: 400;
        a {
            color: var(--Primary-80, #0066f5);
        }
        li {
            margin-bottom: 4px !important;
        }
    `;

    const FootNote = () => {
        return showFootNote ? (
            <StyledOl>
                <li>
                    {' '}
                    Any non-public information that could be used to obtain an advantage over a Competitor, customer, or
                    supplier (Source:{' '}
                    <a
                        href="https://uhg-egrc.archerirm.us/default.aspx?IDP=cloud&requestUrl=..%2fGenericContent%2fRecord.aspx%3fid%3d26781118%26moduleId%3d65"
                        target="_blank"
                        rel="noreferrer"
                    >
                        UnitedHealth Group Antitrust Firewall and Data Policy
                    </a>
                    ){' '}
                </li>
                <li>
                    {' '}
                    Non-public information that either belongs to UnitedHealth Group or belongs to another entity to
                    which UnitedHealth Group owes a duty of confidentiality. (Source:{' '}
                    <a
                        href="https://uhg-egrc.archerirm.us/default.aspx?IDP=cloud&requestUrl=..%2fGenericContent%2fRecord.aspx%3fid%3d18391401%26moduleId%3d65"
                        target="_blank"
                        rel="noreferrer"
                    >
                        Enterprise Privacy Policy Terms and Definitions
                    </a>
                    ){' '}
                </li>
            </StyledOl>
        ) : null;
    };

    const attestationsMap = {
        DATA_PRODUCT: [
            'As an owner of a Data Product in the Enterprise Data Catalog (“Data Catalog”), I am aware the Data Profile attached to my Data Product will be visible to all Enterprise users accessing Data Catalog without requiring a subscription. I will ensure the Data Profile report complies with enterprise polices and only contains high-level information about the data within my Data Asset or data Product.',
            'I will ensure the Data Profile report does not include competitively sensitive information<sup>1</sup> or customer confidential information<sup>2</sup>  , e.g., data source, line of business information, active lives, customer identifying information, granular geographic information.',
            'Data Product owners are responsible for maintaining control over content within the Data Profile report to prevent sharing of unauthorized information.',
        ],
        DATA_ASSET: [
            'As an owner of a Data Asset in the Enterprise Data Catalog (“Data Catalog”), I am aware the Data Profile attached to my Data Asset will be visible to all Enterprise users accessing Data Catalog without requiring a subscription. I will ensure the Data Profile report complies with enterprise polices and only contains high-level information about the data within my Data Asset or data Product.',
            'I will ensure the Data Profile report does not include competitively sensitive information<sup>1</sup> or customer confidential information<sup>2</sup>  , e.g., data source, line of business information, active lives, customer identifying information, granular geographic information.',
            'Data Asset owners are responsible for maintaining control over content within the Data Profile report to prevent sharing of unauthorized information.',
        ],
    };

    const attestations = attestationsMap[entityType] || [];
    const totalAttestations = attestations.length;
    useEffect(() => {
        setIsAttested?.(attestedCount === totalAttestations);
    }, [attestedCount, totalAttestations, setIsAttested]);

    const handleCheckboxChange = (checked) => {
        setAttestedCount((prevCount) => (checked ? prevCount + 1 : prevCount - 1));
    };

    return (
        <>
            <AttestationLabel>
                <Requried>*</Requried>Attestation
            </AttestationLabel>
            {attestations.map((attestation, index) => (
                <Form.Item name={`attestation-${index}`}>
                    <Checkbox
                        onChange={(value) => {
                            handleCheckboxChange(value?.target?.checked);
                        }}
                    >
                        <AttestationText dangerouslySetInnerHTML={{ __html: attestation }} />
                    </Checkbox>
                </Form.Item>
            ))}
            {attestationError && <AttestationErrorText>{attestationError}</AttestationErrorText>}
            <FootNote />
        </>
    );
};

export const ProfileLinkFooter = ({
    submitButtonName,
    cancelButtonName,
    removeButtonName,
    showRemove,
    formName,
    handleClose,
    handleRemove,
}: FooterProps) => {
    const StyledImage = styled(Image)`
        margin-right: 8px;
        height: 20px;
        width: 20px;
        display: inline-block;
    `;

    const AttestationInstructions = styled.a`
        color: var(--primary-80, #0066f5);
        text-align: center;
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 700;
        line-height: 22px;
    `;
    const buttonId = submitButtonName?.toLowerCase()?.concat('add-data-profile-report-button');
    return (
        <Row>
            <Col span={4}>
                <AttestationInstructions
                    href="https://docs.hcp.uhg.com/data-catalog/data-profile-report"
                    target="_blank"
                >
                    <StyledImage src={questionMark} />
                    Instructions
                </AttestationInstructions>
            </Col>
            <Col span={20}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton isPrimary={false} baseColor="#0066F5" type="text" onClick={handleClose}>
                        {cancelButtonName}
                    </NewStyledButton>
                    {showRemove && (
                        <NewStyledButton
                            isPrimary
                            baseColor="#CF1322"
                            type="text"
                            onClick={handleRemove}
                            id="remove-data-profile-report-modal"
                        >
                            {removeButtonName}
                        </NewStyledButton>
                    )}
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        data-testid={buttonId}
                        id={buttonId}
                        form={formName}
                        key="submit"
                        htmlType="submit"
                    >
                        {submitButtonName}
                    </NewStyledButton>
                </div>
            </Col>
        </Row>
    );
};

export const DataProfileReports = ({
    buttonProps,
    onProfileReportsAddition,
    readOnly,
    entityType,
    origin,
    handleClick,
    handleCancel,
    reports = [],
}: AddReportProps) => {
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [isAddLinkClicked, setIsAddLinkClicked] = useState(false);
    const [attestationError, setAttestationError] = useState('');
    const [isAttested, setIsAttested] = useState(false);
    const user = useUserContext();

    const [form] = Form.useForm();

    const showModal = () => {
        setIsModalVisible(true);
        handleClick?.();
        setIsAddLinkClicked(true);
    };

    const handleClose = () => {
        setIsAddLinkClicked(false);
        handleCancel?.();
        setAttestationError('');
        form.resetFields();
        setIsModalVisible(false);
        setSelectedReportOption(null);
    };

    const [selectedReportOption, setSelectedReportOption] = useState<null | BusinessIntelligenceReportType>(null);

    const onFinish = async () => {
        try {
            const values = await form.validateFields();
            if (!origin?.includes('approvals') && !isAttested) {
                setAttestationError('All attestations are required to add a report');
                return;
            }
            onProfileReportsAddition?.([
                {
                    url: values[`${selectedReportOption}_Url`],
                    label: selectedReportOption === BusinessIntelligenceReportType.Mosaic ? null : values.label,
                    reportType: selectedReportOption,
                    author: {
                        urn: user?.urn,
                        username: user?.user?.username,
                    },
                    created: {
                        actor: user?.urn,
                        time: Date.now(),
                    },
                },
            ]);
            handleClose();
        } catch (_) {}
    };

    if (origin === 'addedLinks-approvals') {
        return (
            <>
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066F5"
                    hidden={isAddLinkClicked}
                    data-testid="add-link-button"
                    onClick={showModal}
                    {...buttonProps}
                    disabled={readOnly}
                    id={`${entityType}-add-data-profile-report-modal-approvals`}
                >
                    Add a report
                </NewStyledButton>
                {isAddLinkClicked && (
                    <Form
                        form={form}
                        name="addLinkForm"
                        onFinish={onFinish}
                        layout="vertical"
                        style={{ width: '650px' }}
                    >
                        <Form.Item
                            data-testid="add-link-modal-url"
                            name="reportOption"
                            label={<CustomFormElementTitle title="Select report option" isRequired />}
                            rules={[
                                {
                                    required: true,
                                    message: 'Select report option',
                                },
                            ]}
                        >
                            <Radio.Group onChange={(e) => setSelectedReportOption(e.target.value)}>
                                <Space direction="vertical">
                                    <Radio value={BusinessIntelligenceReportType.Mosaic}>
                                        <Text>Embed Mosaic report</Text>
                                    </Radio>
                                    <Radio value={BusinessIntelligenceReportType.ExternalLink}>
                                        <Text>Add report URL</Text>
                                    </Radio>
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                        {selectedReportOption === BusinessIntelligenceReportType.Mosaic && (
                            <Form.Item
                                data-testid="add-link-modal-url"
                                name={`${BusinessIntelligenceReportType.Mosaic}_Url`}
                                label={
                                    <CustomFormElementTitle
                                        title="Enter Mosaic report URL"
                                        isRequired
                                        tooltip={
                                            <>
                                                To locate a link to an existing Mosaic report or to create a new one, please visit{' '}
                                                <a
                                                    target="_blank"
                                                    href="https://mosaic.hcp.uhg.com/"
                                                    rel="noopener noreferrer"
                                                    style={{ color: '#40A9FF' }}
                                                >
                                                    https://mosaic.hcp.uhg.com/
                                                </a>
                                            </>
                                        }
                                    />
                                }
                                rules={[
                                    {
                                        required: true,
                                        message: 'A URL is required.',
                                    },
                                    {
                                        type: 'url',
                                        message: 'This field must be a valid url.',
                                    },
                                    {
                                        validator: (_, value) =>
                                            value && value.startsWith('https://mosaic.hcp.uhg.com/mosaic/')
                                                ? Promise.resolve()
                                                : Promise.reject(
                                                      new Error(
                                                          'The URL must start with "https://mosaic.hcp.uhg.com/mosaic/"',
                                                      ),
                                                  ),
                                    },
                                ]}
                            >
                                <StyledInput placeholder="Enter or paste here" />
                            </Form.Item>
                        )}
                        {selectedReportOption === BusinessIntelligenceReportType.ExternalLink && (
                            <Form.Item
                                data-testid="add-link-modal-url"
                                name={`${BusinessIntelligenceReportType.ExternalLink}_Url`}
                                label={<CustomFormElementTitle title="Enter report URL" isRequired />}
                                rules={[
                                    {
                                        required: true,
                                        message: 'A URL is required.',
                                    },
                                    {
                                        type: 'url',
                                        message: 'This field must be a valid url.',
                                    },
                                ]}
                            >
                                <StyledInput placeholder="Enter or paste here" />
                            </Form.Item>
                        )}
                        {selectedReportOption === BusinessIntelligenceReportType.ExternalLink && (
                            <Form.Item
                                data-testid="add-link-modal-label"
                                name="label"
                                label={<CustomFormElementTitle title="Label" isRequired />}
                                rules={[
                                    {
                                        required: true,
                                        message: 'A label is required.',
                                    },
                                ]}
                            >
                                <StyledInput placeholder="A short label for this report" />
                            </Form.Item>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                type="text"
                                onClick={handleClose}
                                style={{ marginRight: '10px' }}
                            >
                                Cancel
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                data-testid="add-link-modal-add-button"
                                form="addLinkForm"
                                key="submit"
                                onClick={onFinish}
                            >
                                Add
                            </NewStyledButton>
                        </div>
                    </Form>
                )}
            </>
        );
    }

    return (
        <>
            <NewStyledButton
                isPrimary={false}
                baseColor="#0066F5"
                onClick={showModal}
                {...buttonProps}
                style={{ color: '#0066F5' }}
                disabled={readOnly}
                id={`${entityType}-add-data-profile-report-modal`}
            >
                Add a report
            </NewStyledButton>
            <Modal
                title="Data Profile Report"
                open={isModalVisible}
                destroyOnClose
                onCancel={handleClose}
                width={700}
                footer={
                    <ProfileLinkFooter
                        handleClose={handleClose}
                        cancelButtonName="Cancel"
                        submitButtonName="Add Report"
                        formName="addLinkForm"
                    />
                }
                getContainer={getModalDomContainer}
            >
                <Form form={form} name="addLinkForm" onFinish={onFinish} layout="vertical">
                    <Form.Item
                        data-testid="add-link-modal-url"
                        name="reportOption"
                        label={<CustomFormElementTitle title="Select report option" isRequired />}
                        rules={[
                            {
                                required: true,
                                message: 'Select report option',
                            },
                        ]}
                    >
                        <Radio.Group onChange={(e) => setSelectedReportOption(e.target.value)}>
                            <Space direction="vertical">
                                <Radio value={BusinessIntelligenceReportType.Mosaic}>
                                    <Text>Embed Mosaic report</Text>
                                </Radio>
                                <Radio value={BusinessIntelligenceReportType.ExternalLink}>
                                    <Text>Add report URL</Text>
                                </Radio>
                            </Space>
                        </Radio.Group>
                    </Form.Item>
                    {selectedReportOption === BusinessIntelligenceReportType.Mosaic && (
                        <Form.Item
                            data-testid="add-link-modal-url"
                            name={`${BusinessIntelligenceReportType.Mosaic}_Url`}
                            label={
                                <CustomFormElementTitle
                                    title="Enter Mosaic report URL"
                                    isRequired
                                    tooltip={
                                        <>
                                            To locate a link to an existing Mosaic report or to create a new one, please visit{' '}
                                            <a
                                                target="_blank"
                                                href="https://mosaic.hcp.uhg.com/"
                                                rel="noopener noreferrer"
                                                style={{ color: '#40A9FF' }}
                                            >
                                                https://mosaic.hcp.uhg.com/
                                            </a>
                                        </>
                                    }
                                />
                            }
                            rules={[
                                {
                                    required: true,
                                    message: 'A URL is required.',
                                },
                                {
                                    type: 'url',
                                    message: 'This field must be a valid url.',
                                },
                                {
                                    validator: (_, value) =>
                                        value && value.startsWith('https://mosaic.hcp.uhg.com/mosaic/')
                                            ? Promise.resolve()
                                            : Promise.reject(
                                                  new Error(
                                                      'The URL must start with "https://mosaic.hcp.uhg.com/mosaic/"',
                                                  ),
                                              ),
                                },
                            ]}
                        >
                            <StyledInput placeholder="Enter or paste here" />
                        </Form.Item>
                    )}
                    {selectedReportOption === BusinessIntelligenceReportType.ExternalLink && (
                        <Form.Item
                            data-testid="add-link-modal-url"
                            name={`${BusinessIntelligenceReportType.ExternalLink}_Url`}
                            label={<CustomFormElementTitle title="Enter report URL" isRequired />}
                            rules={[
                                {
                                    required: true,
                                    message: 'A URL is required.',
                                },
                                {
                                    type: 'url',
                                    message: 'This field must be a valid url.',
                                },
                            ]}
                        >
                            <StyledInput placeholder="Enter or paste here" />
                        </Form.Item>
                    )}
                    {selectedReportOption === BusinessIntelligenceReportType.ExternalLink && (
                        <Form.Item
                            data-testid="add-link-modal-label"
                            name="label"
                            label={<CustomFormElementTitle title="Label" isRequired />}
                            rules={[
                                {
                                    required: true,
                                    message: 'A label is required.',
                                },
                            ]}
                        >
                            <StyledInput placeholder="A short label for this report" />
                        </Form.Item>
                    )}
                    {!!selectedReportOption && (
                        <DataProfileAttestations
                            entityType={entityType}
                            attestationError={attestationError}
                            setIsAttested={setIsAttested}
                        />
                    )}
                </Form>
            </Modal>
        </>
    );
};
