import { Form, Input, Modal, Radio, Space, message } from 'antd';
import { useState } from 'react';
import styled from 'styled-components/macro';
import {
    useAddBusinessIntelligenceReportMutation,
    useRemoveBusinessIntelligenceReportMutation,
} from '../../../graphql/mutations.generated';
import { BusinessIntelligenceReportType, BusinessIntelligenceReportsMetadata } from '../../../types.generated';
import { getModalDomContainer } from '../../../utils/focus';
import analytics, { EntityActionType, EventType } from '../../analytics';
import { useUserContext } from '../../context/useUserContext';
import { useEntityData, useMutationUrn } from '../../entity/shared/EntityContext';
import { NewStyledButton } from '../../shared/styleUtils';
import { DataProfileAttestations, ProfileLinkFooter } from '../productRegistration/DataProfileReports';
import { CustomFormElementTitle } from './CustomFormElementTitle';

type AddLinkProps = {
    buttonProps?: Record<string, unknown>;
    refetch?: () => Promise<any>;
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

export const DataForgeAddReportModal = ({ buttonProps, refetch }: AddLinkProps) => {
    const [isModalVisible, setIsModalVisible] = useState(false);
    const mutationUrn = useMutationUrn();
    const user = useUserContext();
    const { entityType, entityData } = useEntityData();
    const [addBusinessIntelligenceReportMutation] = useAddBusinessIntelligenceReportMutation();
    const [isAttested, setIsAttested] = useState(false);
    const [attestationError, setAttestationError] = useState('');
    const [form] = Form.useForm();
    const [removeBusinessIntelligenceReportMutation] = useRemoveBusinessIntelligenceReportMutation();

    const reports: [BusinessIntelligenceReportsMetadata] =
        (entityData as any)?.businessIntelligenceReports?.reports || [];
    const hasReports = reports?.length > 0 || false;

    const [selectedReportOption, setSelectedReportOption] = useState<null | BusinessIntelligenceReportType>(null);

    const showModal = () => {
        setIsModalVisible(true);
    };

    const handleClose = () => {
        setAttestationError('');
        setIsAttested(false);
        form.resetFields();
        setIsModalVisible(false);
        setSelectedReportOption(null);
    };

    const handleAdd = async (formData: any) => {
        if (!isAttested) {
            setAttestationError('All attestations are required to add a report');
            return;
        }
        if (user?.urn) {
            try {
                if (hasReports) {
                    await removeBusinessIntelligenceReportMutation({
                        variables: {
                            urn: mutationUrn,
                            url: reports?.[0]?.url,
                        },
                    });
                }
                await addBusinessIntelligenceReportMutation({
                    variables: {
                        urn: mutationUrn,
                        input: {
                            reportType: selectedReportOption as BusinessIntelligenceReportType,
                            url: formData[`${selectedReportOption}_Url`],
                            label:
                                selectedReportOption === BusinessIntelligenceReportType.Mosaic ? null : formData.label,
                        },
                    },
                });
                message.success({ content: 'Report Added', duration: 2 });
                analytics.event({
                    type: EventType.EntityActionEvent,
                    entityType,
                    entityUrn: mutationUrn,
                    actionType: EntityActionType.UpdateLinks,
                });
            } catch (e: unknown) {
                message.destroy();
                if (e instanceof Error) {
                    message.error({ content: `Failed to add report: \n ${e.message || ''}`, duration: 3 });
                }
            }
            refetch?.();
            handleClose();
        } else {
            message.error({ content: `Error adding report: no user`, duration: 2 });
        }
    };

    const canEdit = entityData?.privileges?.canEditLinks || false;

    return (
        <>
            {canEdit && (
                <>
                    <NewStyledButton
                        baseColor="#0066F5"
                        isPrimary
                        onClick={showModal}
                        {...buttonProps}
                        style={{ color: '#0066F5' }}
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
                        <Form
                            form={form}
                            name="addLinkForm"
                            onFinish={handleAdd}
                            layout="vertical"
                            initialValues={{ reportOption: selectedReportOption }}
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
            )}
        </>
    );
};
