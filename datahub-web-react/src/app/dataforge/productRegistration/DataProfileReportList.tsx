import { DeleteOutlined, EditOutlined, LinkOutlined } from '@ant-design/icons';
import { Form, Input, List, Modal, Radio, Space, Typography, message } from 'antd';
import { memo, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import { BusinessIntelligenceReportType, EntityType } from '../../../types.generated';
import { useUserContext } from '../../context/useUserContext';
import { formatDateString } from '../../entity/shared/containers/profile/utils';
import { NewStyledButton } from '../../shared/styleUtils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import {
    ActionButtons,
    LinkListItem,
    ListDescription,
    ListLink,
    ListOffsetIcon,
} from '../components/DataForgeReportList';
import DataAssetContext from '../dataAssetRegistration/DataAssetContext';
import { IFrameWrapper } from '../shared';
import { DataProfileAttestations, ProfileLinkFooter } from './DataProfileReports';
import DataProductContext from './ProductContext';

type LinkListProps = {
    reports?: any[];
    refetch?: () => Promise<any>;
    onProfileReportsUpdate?: (value: any) => void;
    origin?: string;
    entityType: EntityType;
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

const MemoisedIFrameWrapper = memo(({ src }: { src: string }) => {
    return <IFrameWrapper src={src} isMosaic width='100%' />;
});

export const DataProfileReportList = ({
    reports = [],
    refetch,
    onProfileReportsUpdate,
    origin,
    entityType,
}: LinkListProps) => {
    const [editModalVisble, setEditModalVisible] = useState(false);
    const [linkDetails, setLinkDetails] = useState<any>(undefined);
    const [attestationError, setAttestationError] = useState('');
    const [isAttested, setIsAttested] = useState(false);
    const [form] = Form.useForm();
    const user = useUserContext();
    const entityRegistry = useEntityRegistry();

    const { original, changes } = useContext(DataProductContext);
    const { original: originalAsset, changes: assetChanges } = useContext(DataAssetContext);

    const [selectedReportOption, setSelectedReportOption] = useState<null | BusinessIntelligenceReportType>(null);
    const existingReportType: BusinessIntelligenceReportType | null =
        assetChanges?.profileReports?.[0]?.reportType ||
        originalAsset?.profileReports?.[0]?.reportType ||
        changes?.profileReports?.[0]?.reportType ||
        original?.profileReports?.[0]?.reportType ||
        null;

    const hasReports = reports?.length > 0 || false;

    const handleEditLink = () => {
        const metadata = reports?.[0];
        setSelectedReportOption(metadata.reportType);
        form.setFieldsValue({
            [`${metadata.reportType}_Url`]: metadata.url,
            url: metadata.url,
            label: metadata.label,
        });
        setLinkDetails({
            url: metadata.url,
            label: metadata.label,
            reportType: selectedReportOption,
        });
        setEditModalVisible(true);
    };

    const handleClose = () => {
        setAttestationError('');
        setIsAttested(false);
        form.resetFields();
        setEditModalVisible(false);
        setSelectedReportOption(reports?.[0]?.reportType);
    };

    const handleDeleteLink = () => {
        onProfileReportsUpdate?.([]);
    };

    const onModalConfirmDelete = () => {
        Modal.confirm({
            title: `Delete Report`,
            content: `Are you sure you want to remove this Report?`,
            onOk() {
                handleDeleteLink();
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

    const onConfirmDelete = () => {
        Modal.confirm({
            title: `Delete Report '${reports?.[0].label}'`,
            content: `Are you sure you want to remove this Report?`,
            onOk() {
                handleDeleteLink();
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    useEffect(() => {
        if (reports?.[0]?.reportType) {
            form.setFieldsValue({ reportOption: reports[0].reportType });
        }
    }, [reports]);

    const handleEdit = async (values: any) => {
        if (!linkDetails) return;
        if (!selectedReportOption) return;
        if (!isAttested) {
            setAttestationError('All attestations are required to edit a report');
            return;
        }
        try {
            onProfileReportsUpdate?.([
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
            refetch?.();
            handleClose();
            setLinkDetails(undefined);
        } catch (e: unknown) {
            message.destroy();
            if (e instanceof Error) {
                message.error({ content: `Error updating report: \n ${e.message || ''}`, duration: 2 });
            }
        }
    };

    const idSuffix = origin === 'addedLinks-approvals' ? '-approvals' : '';

    return (
        <>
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
                            entityType={EntityType.DataProduct}
                            attestationError={attestationError}
                            setIsAttested={setIsAttested}
                        />
                    )}
                </Form>
            </Modal>
            {hasReports && (
                <EditLinkContainer>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066F5"
                        onClick={() => handleEditLink()}
                        id={`${entityType}-edit-data-profile-report-modal${idSuffix}`}
                    >
                        Edit the report
                    </NewStyledButton>
                </EditLinkContainer>
            )}
            {reports?.length > 0 && reports[0].reportType === BusinessIntelligenceReportType.ExternalLink && (
                <List
                    style={origin == 'addedLinks-approvals' ? { width: '650px' } : {}}
                    size="large"
                    dataSource={reports}
                    renderItem={(link, index) => (
                        <LinkListItem
                            extra={
                                <>
                                    <ActionButtons
                                        onClick={() => handleEditLink()}
                                        type="text"
                                        shape="circle"
                                        id={`${entityType}-edit-data-profile-report-modal${idSuffix}`}
                                    >
                                        <EditOutlined />
                                    </ActionButtons>
                                    <ActionButtons
                                        onClick={() => onConfirmDelete()}
                                        type="text"
                                        shape="circle"
                                        id={`${entityType}-remove-data-profile-report-modal${idSuffix}`}
                                    >
                                        <DeleteOutlined />
                                    </ActionButtons>
                                </>
                            }
                        >
                            <List.Item.Meta
                                title={
                                    <Typography.Title level={5} style={{ paddingLeft: '5px' }}>
                                        <ListLink href={link.url} target="_blank" rel="noreferrer">
                                            <ListOffsetIcon>
                                                <LinkOutlined />
                                            </ListOffsetIcon>
                                            {link?.label}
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
                <div
                    style={{
                        height: '100%',
                        marginBottom: '20px',
                        ...(origin == 'addedLinks-approvals' ? { width: '650px' } : { width: '100%' }),
                    }}
                >
                    <MemoisedIFrameWrapper src={reports[0].url} />
                </div>
            )}
        </>
    );
};
