import { DeleteOutlined, EditOutlined, LinkOutlined } from '@ant-design/icons';
import { Button, Form, Input, List, Modal, Radio, Space, Typography, message } from 'antd';
import { memo, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import {
    useAddBusinessIntelligenceReportMutation,
    useRemoveBusinessIntelligenceReportMutation,
} from '../../../graphql/mutations.generated';
import {
    BusinessIntelligenceReportType,
    BusinessIntelligenceReportsMetadata,
    EntityType,
} from '../../../types.generated';
import analytics, { EntityActionType, EventType } from '../../analytics';
import { useEntityData, useMutationUrn } from '../../entity/shared/EntityContext';
import { ANTD_GRAY } from '../../entity/shared/constants';
import { formatDateString } from '../../entity/shared/containers/profile/utils';
import { NewStyledButton } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { DataProfileAttestations, ProfileLinkFooter } from '../productRegistration/DataProfileReports';
import { IFrameWrapper } from '../shared';
import { CustomFormElementTitle } from './CustomFormElementTitle';

export const LinkListItem = styled(List.Item)`
    border-radius: 5px;
    > .ant-btn {
        opacity: 0;
    }
    &:hover {
        background-color: ${ANTD_GRAY[2]};
        > .ant-btn {
            opacity: 1;
        }
    }
`;

const EditLinkContainer = styled.div`
    display: flex;
    height: 20px;
    margin-bottom: 30px;
    color: #0066f5 !important;
    font-family: 'Graphik UHG' !important;
    font-style: normal !important;
    font-weight: 900 !important;
    line-height: 22px;
`;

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

export const ListOffsetIcon = styled.span`
    margin-left: -18px;
    margin-right: 6px;
`;

export const ListDescription = styled.span`
    color: rgba(0, 0, 0, 0.45);
    /* Body/regular */
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
    padding-lect: 5px;
`;

export const ListLink = styled.a`
    color: var(--primary-80, #0066f5);
    text-align: center;
    /* Body/bold */
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 700 !important;
    line-height: 22px;
`;

export const ActionButtons = styled(Button)`
    color: var(--primary-80, #0066f5);
`;

type LinkListProps = {
    refetch?: () => Promise<any>;
};

const MemoisedIFrameWrapper = memo(({ src }: { src: string }) => {
    return <IFrameWrapper src={src} isMosaic width='100%' />;
});

export const DataForgeReportList = ({ refetch }: LinkListProps) => {
    const [editModalVisble, setEditModalVisible] = useState(false);
    const [linkDetails, setLinkDetails] = useState<BusinessIntelligenceReportsMetadata | undefined>(undefined);
    const { urn: entityUrn, entityData, entityType } = useEntityData();
    const entityRegistry = useEntityRegistry();
    const [removeBusinessIntelligenceReportMutation] = useRemoveBusinessIntelligenceReportMutation();
    const reports: [BusinessIntelligenceReportsMetadata] =
        (entityData as any)?.businessIntelligenceReports?.reports || [];
    const [form] = Form.useForm();
    const [addBusinessIntelligenceReportMutation] = useAddBusinessIntelligenceReportMutation();
    const [attestationError, setAttestationError] = useState('');
    const [isAttested, setIsAttested] = useState(false);
    const mutationUrn = useMutationUrn();

    const canEdit = entityData?.privileges?.canEditLinks || false;
    const hasReports = reports?.length > 0 || false;

    const [selectedReportOption, setSelectedReportOption] = useState<null | BusinessIntelligenceReportType>(null);
    const existingReportType: null | BusinessIntelligenceReportType = reports?.[0]?.reportType || null;

    useEffect(() => {
        if (reports?.[0]?.reportType) {
            form.setFieldsValue({ reportOption: reports[0].reportType });
        }
    }, [reports]);

    const handleDeleteLink = async (metadata: BusinessIntelligenceReportsMetadata) => {
        try {
            await removeBusinessIntelligenceReportMutation({
                variables: {
                    urn: entityUrn,
                    url: metadata.url,
                },
            });
            message.success({ content: 'Report Removed', duration: 2 });
        } catch (e: unknown) {
            message.destroy();
            if (e instanceof Error) {
                message.error({ content: `Error removing report: \n ${e.message || ''}`, duration: 2 });
            }
        }
        refetch?.();
    };

    const handleEditLink = (metadata: BusinessIntelligenceReportsMetadata) => {
        setSelectedReportOption(metadata.reportType);
        form.setFieldsValue({
            [`${metadata.reportType}_Url`]: metadata.url,
            url: metadata.url,
            label: metadata.label,
        });
        setLinkDetails(metadata);
        setEditModalVisible(true);
    };

    const handleClose = () => {
        setAttestationError('');
        setIsAttested(false);
        form.resetFields();
        setEditModalVisible(false);
        setSelectedReportOption(reports?.[0]?.reportType);
    };

    const onModalConfirmDelete = () => {
        Modal.confirm({
            title: `Delete Report`,
            content: `Are you sure you want to remove this Report?`,
            onOk() {
                handleDeleteLink(reports[0]);
                setSelectedReportOption(reports?.[0]?.reportType);
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    const handleRemove = () => {
        setAttestationError('');
        setIsAttested(false);
        form.resetFields();
        setEditModalVisible(false);
        onModalConfirmDelete();
    };

    const handleEdit = async (formData: any) => {
        if (!selectedReportOption) return;
        if (!linkDetails) return;
        if (!isAttested) {
            setAttestationError('All attestations are required to edit a report');
            return;
        }
        try {
            await removeBusinessIntelligenceReportMutation({
                variables: {
                    urn: entityUrn,
                    url: linkDetails.url,
                },
            });
            await addBusinessIntelligenceReportMutation({
                variables: {
                    urn: entityUrn,
                    input: {
                        reportType: selectedReportOption as BusinessIntelligenceReportType,
                        url: formData[`${selectedReportOption}_Url`],
                        label: selectedReportOption === BusinessIntelligenceReportType.Mosaic ? null : formData.label,
                    },
                },
            });
            message.success({ content: 'Report Updated', duration: 2 });
            analytics.event({
                type: EventType.EntityActionEvent,
                entityType,
                entityUrn: mutationUrn,
                actionType: EntityActionType.UpdateLinks,
            });
            refetch?.();
            handleClose();
        } catch (e: unknown) {
            message.destroy();
            if (e instanceof Error) {
                message.error({ content: `Error updating report: \n ${e.message || ''}`, duration: 2 });
            }
        }
    };

    const onConfirmDelete = (link) => {
        Modal.confirm({
            title: `Delete Report '${link?.label}'`,
            content: `Are you sure you want to delete this Report?`,
            onOk() {
                handleDeleteLink(link);
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    return entityData ? (
        <div style={{ minHeight: '100%' }}>
            <Modal
                title="Data Profile Report"
                open={editModalVisble}
                destroyOnClose
                onCancel={handleClose}
                width={700}
                footer={
                    <ProfileLinkFooter
                        handleClose={handleClose}
                        cancelButtonName="Cancel"
                        submitButtonName="Add Report"
                        formName="editLinkForm"
                        showRemove={existingReportType === selectedReportOption && existingReportType !== null}
                        removeButtonName="Remove Report"
                        handleRemove={handleRemove}
                    />
                }
            >
                <Form
                    form={form}
                    name="editLinkForm"
                    onFinish={handleEdit}
                    layout="vertical"
                    initialValues={{ reportOption: reports?.[0]?.reportType }}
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
            {canEdit && hasReports && (
                <EditLinkContainer>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        onClick={() => handleEditLink(reports[0])}
                        id={`${entityType}-edit-data-profile-report-modal`}
                    >
                        Edit the report
                    </NewStyledButton>
                </EditLinkContainer>
            )}
            {reports.length > 0 && reports[0].reportType === BusinessIntelligenceReportType.ExternalLink && (
                <List
                    size="large"
                    dataSource={reports}
                    renderItem={(link) => (
                        <LinkListItem
                            extra={
                                canEdit ? (
                                    <>
                                        <ActionButtons onClick={() => handleEditLink(link)} type="text" shape="circle">
                                            <EditOutlined />
                                        </ActionButtons>
                                        <ActionButtons onClick={() => onConfirmDelete(link)} type="text" shape="circle">
                                            <DeleteOutlined />
                                        </ActionButtons>
                                    </>
                                ) : (
                                    <></>
                                )
                            }
                        >
                            <List.Item.Meta
                                title={
                                    <Typography.Title level={5} style={{ paddingLeft: '5px' }}>
                                        <ListLink href={link.url} target="_blank" rel="noreferrer">
                                            <ListOffsetIcon>
                                                <LinkOutlined />
                                            </ListOffsetIcon>
                                            {link.label}
                                        </ListLink>
                                    </Typography.Title>
                                }
                                description={
                                    <ListDescription>
                                        Added {formatDateString(link.created.time)} by{' '}
                                        <Link
                                            to={`${entityRegistry.getEntityUrl(EntityType.CorpUser, link.author.urn)}`}
                                        >
                                            {link.author.username}
                                        </Link>
                                    </ListDescription>
                                }
                            />
                        </LinkListItem>
                    )}
                />
            )}
            {reports.length > 0 && reports[0].reportType === BusinessIntelligenceReportType.Mosaic && (
                <div style={{ height: '100%', marginBottom: '20px', width: '100%' }}>
                    <MemoisedIFrameWrapper src={reports[0].url} />
                </div>
            )}
        </div>
    ) : null;
};
