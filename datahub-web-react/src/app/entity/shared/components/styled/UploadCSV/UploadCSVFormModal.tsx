import React, { useRef, useState, useEffect } from 'react';
import { UploadOutlined, QuestionCircleOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { UploadProps, FormInstance, Typography, Tooltip , Button, Modal, Space, Radio, Upload, Form, message } from 'antd';
import { UploadFile } from 'antd/lib/upload/interface';
import styled from 'styled-components';
import Papa from 'papaparse';
import { useEnrichmentUploadMutation , useLineageEnrichmentUploadMutation , useJoinEnrichmentUploadMutation } from '../../../../../../graphql/mutations.generated';
import { DownloadStyledSpan } from '../../../../../dataforge/shared';
import './UploadButton.less';
import { CSVUploadWarningModal } from './CSVUploadWarningModal';

const { Link } = Typography;

export const UploadCsvButton = styled(Button)`
    font-weight: 600;
    font-family: 'Graphik UHG';
    font-size: 14px;
    color: #0066f5;
    padding-left: 12px;
    padding-right: 12px;
    border: 1px solid #0066f5;
    line-height: 22px;
    gap: 8px;
    border-radius: 360px;
    box-shadow: 0px 2px 0px 0px #0000000a;
`;

const ConfirmationText = styled.p`
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
`;

const StyledUploadButton = styled(Button)`
    background-color: #0066f5;
    color: white;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const StyledCancelButton = styled(Button)`
    background-color: white;
    color: #0066f5;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const StyledLink = styled.footer`
    color: #0066f5;
    font-family: 'Graphik UHG';
    font-size: 12px;
    text-align: left;
    gap: 10px;
    align-items: center;
    display: flex;
    position: fixed;
    line-height: 20px;
    font-weight: 600;
    justify-content: center;
    padding-top: 5px;
`;

const StyledRadioGroup = styled.p`
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
    justify-content: space-between;
`;

const SelectCsvlink = styled.p`
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    letter-spacing: 0em;
    justify-content: space-between;
    margin-top: 20px;
    gap: 10px;
    padding-bottom: 5px;
`;

type Props = {
    visible: boolean;
    containerUrn: string;
    containerName: string;
    handleCancel: () => void;
    handleBeforeFileUpload: (file, enrichmentType) => Promise<boolean>;
    enrichmentTypes: any;
    readFileContent: (file) => object;
    isStructuredPropertyEnabled: boolean;
};

interface FormData {
    option: any;
    fileList: UploadFile[];
}

const initialFormState: FormData = {
    option: undefined,
    fileList: [],
};
const initialWarningState = {
    total: 0,
    overwrite: true,
    delete: true,
    message: '',
    summaryMessage: '',
};

const { Item } = Form;
export const UploadCSVFormModal = ({
    visible,
    containerUrn,
    containerName,
    handleCancel,
    handleBeforeFileUpload,
    enrichmentTypes,
    readFileContent,
    isStructuredPropertyEnabled,
}: Props) => {
    const [attachmentInput, setAttachmentInput] = useState({ id: '', name: '', data: '' });
    const [enrichmentUpload] = useEnrichmentUploadMutation();
    const [lineageEnrichmentUpload] = useLineageEnrichmentUploadMutation();
    const [joinEnrichmentUpload] = useJoinEnrichmentUploadMutation();
    const [uploadFormData, setUploadFormData] = useState(initialFormState);
    const [confirmationTextVisible, setConfirmationTextVisible] = useState(false);
    const [showWarningModal,  setShowWarningModal] = useState(false);
    const formRef = useRef<FormInstance<any>>(null);
    const [warningState, setWarningState] = useState(initialWarningState);
    const [warningAcknowledged, setWarningAcknowledged] = useState(false);

    const toBase64 = (file: Blob) =>
        new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                resolve(reader.result as string);
            };
            reader.onerror = (error) => reject(error);
        });

    const getFileData = (newFileList) => {
        const fileData = toBase64(newFileList.originFileObj);
        Promise.resolve(fileData).then((results) => {
            const newAttachmentInput = {
                id: newFileList.uid,
                name: newFileList.name,
                type: newFileList.type,
                size: newFileList.size,
                link: newFileList.link,
                data: results as string,
            };
            setAttachmentInput(newAttachmentInput);
        });
    };

    function utf8ToBase64(str: string) {
        const uint8Array = new TextEncoder().encode(str);
        let binary = '';
        const chunkSize = 0x8000; // 32k chars per chunk
        for (let i = 0; i < uint8Array.length; i += chunkSize) {
            binary += String.fromCharCode.apply(
                null,
                uint8Array.subarray(i, i + chunkSize) as any
            );
        }
        return btoa(binary);
    }

    const populateContainerUrn = (file) => {
        const parsedObject = readFileContent(file);
        // Add container urn to the parsed object
        Object.values(parsedObject).forEach((row) => {
            if (!row.dataset_container_urn) {
                row.dataset_container_urn = containerUrn;
            }
        });
        const csvString = Papa.unparse(parsedObject);
        const base64Data = `data:text/csv;base64,${  utf8ToBase64(csvString)}`;
        return base64Data;
    };

    const populateContainerUrnLineage = (file) => {
        const parsedObject = readFileContent(file);
        // Add container urn to the parsed object
        Object.values(parsedObject).forEach((row) => {
            if (
                !row.upstream_container_urn &&
                row.upstream_container_name &&
                row.upstream_container_name.toLowerCase() == containerName.toLowerCase()
            ) {
                row.upstream_container_urn = containerUrn;
            }
            if (
                !row.downstream_container_urn &&
                row.downstream_container_name &&
                row.downstream_container_name.toLowerCase() == containerName.toLowerCase()
            ) {
                row.downstream_container_urn = containerUrn;
            }
        });
        const csvString = Papa.unparse(parsedObject);
        const base64Data = `data:text/csv;base64,${  utf8ToBase64(csvString)}`;
        return base64Data;
    };

    const populateContainerUrnJoins = (file) => {
        const parsedObject = readFileContent(file);
        // Add container urn to the parsed object
        Object.values(parsedObject).forEach((row) => {
            if (
                !row.source_container_urn &&
                row.source_container_name &&
                row.source_container_name.toLowerCase() == containerName.toLowerCase()
            ) {
                row.source_container_urn = containerUrn;
            }
            if (
                !row.destination_container_urn &&
                row.destination_container_name &&
                row.destination_container_name.toLowerCase() == containerName.toLowerCase()
            ) {
                row.destination_container_urn = containerUrn;
            }
        });
        const csvString = Papa.unparse(parsedObject);
        const base64Data = `data:text/csv;base64,${  utf8ToBase64(csvString)}`;
        return base64Data;
    };

    const upload = (_originFileObj: any) => {
        message.loading({ content: 'Submitting...' });

        const args = {
            datasetEnrichment: {
                sourceType: 'business-metadata-enricher',
                csvData: populateContainerUrn(attachmentInput.data),
                callFunction: enrichmentUpload,
            },
            datasetFieldEnrichment: {
                sourceType: 'business-metadata-enricher',
                csvData: populateContainerUrn(attachmentInput.data),
                callFunction: enrichmentUpload,
            },
            lineageEnrichment: {
                sourceType: 'lineage-enricher',
                csvData: populateContainerUrnLineage(attachmentInput.data),
                callFunction: lineageEnrichmentUpload,
                containerContext : containerUrn
            },
            joinEnrichment: {
                sourceType: 'join-enricher',
                csvData: populateContainerUrnJoins(attachmentInput.data),
                callFunction: joinEnrichmentUpload,
                containerContext : containerUrn
            },
        };

        try {
            const validateResult = args[uploadFormData.option].callFunction({
                variables: {
                    input: {
                        executorID: 'ingestion_executor',
                        sourceType: args[uploadFormData.option].sourceType,
                        csvFileName: attachmentInput.name,
                        csvData: args[uploadFormData.option].csvData,
                        containerContext: args[uploadFormData.option].containerContext
                    },
                },
            });
            message.destroy();
            message.success({ content: `Submitted`, duration: 2 });
            handleClose();
        } catch (e: any) {
            message.error('Bulk upload failed. Please retry.', 5);
        }
    };

    async function handleUpload() {
        if (warningAcknowledged) {
            await upload(uploadFormData.fileList[0].originFileObj);
            return;
        }
        try {
            if (await handleBeforeFileUpload(attachmentInput, uploadFormData.option)) {
                const fileContent = readFileContent(attachmentInput?.data);
                const actualHeaders = Object.keys(fileContent[0]);
                const warningCount = {
                    total: 0,
                    overwrite: true,
                    delete: true,
                    message: '',
                    summaryMessage: '',
                };
                const isFieldEnrichment = uploadFormData.option === 'datasetFieldEnrichment';
                if (!checkEnrichmentModeOverride(fileContent, warningCount, actualHeaders, isFieldEnrichment)) {
                    setWarningState(warningCount);
                    setShowWarningModal(true);
                    return;
                }
                await upload(uploadFormData.fileList[0].originFileObj);
            }
        } catch (error) {
            message.error('Error during file upload preparation.');
        }
    };

    const checkEnrichmentModeOverride = (data, warningCount, actualHeaders, isFieldEnrichment = false) => {
        const structuredProperties = actualHeaders.filter(header => header.startsWith('sp_'));
        const globalTagsProperties = actualHeaders.filter(header => 
            header.startsWith(isFieldEnrichment ? 'dataset_field_tags' : 'dataset_global_tags')
        );
        const ownershipTagsProperties = isFieldEnrichment ? [] : actualHeaders.filter(header => 
            header.startsWith('dataset_technical_owner_msids') ||
            header.startsWith('dataset_business_steward_msids') || 
            header.startsWith('dataset_technical_steward_msids')
        );
        const glossaryTermsProperties = actualHeaders.filter(header => 
            header.startsWith(isFieldEnrichment ? 'dataset_field_glossary_term_urns' : 'dataset_glossary_term_urns') || 
            header.startsWith(isFieldEnrichment ? 'dataset_field_glossary_term_names' : 'dataset_glossary_term_names')
        );
    
        if (structuredProperties.length === 0 && globalTagsProperties.length === 0 && ownershipTagsProperties.length === 0 && glossaryTermsProperties.length === 0) {
            return true;
        }
        
        const overrideElements = data.filter(element => 
            element.enrichment_mode.toLowerCase() === 'override'
        );
        const overrideElementsIndices = data
            .map((element, index) => ({ element, index })) // Map to include indices
            .filter(({ element }) => element.enrichment_mode.toLowerCase() === 'override');

        const overrideRowNumbers = overrideElementsIndices.map(({ index }) => index + 2); 
    
        if (overrideElements.length === 0) {
            return true;
        }
    
        const allStructuredPropertyValues = overrideElements
            .map(element => structuredProperties.map(prop => element[prop]))
            .flat();
    
        const allGlobalTagsValues = overrideElements
            .map(element => globalTagsProperties.map(prop => element[prop]))
            .flat();
    
        const allOwnershipTagsValues = overrideElements
            .map(element => ownershipTagsProperties.map(prop => element[prop]))
            .flat();
    
        const allGlossaryTermsValues = overrideElements
            .map(element => glossaryTermsProperties.map(prop => element[prop]))
            .flat();
    
        const allPropertiesEmpty = (values) => values.every(value => !value || value.trim() === '');
        const somePropertiesEmpty = (values) => values.some(value => !value || value.trim() === '');
        const anyPropertiesFilled = (values) => values.some(value => value && value.trim() !== '');
        let message = '';
    
        const generateWarningMessage = (structuredEmpty, structuredlength, globalTagsFilled, ownershipTagsFilled, glossaryTermsFilled) => {
            let message = 'You are about to ';
            if (structuredlength) {
                if (structuredEmpty) {
                    message += 'delete structured property association';
                    if (globalTagsFilled || ownershipTagsFilled || glossaryTermsFilled) {
                        message += ' and overwrite';
                    }
                } else {
                    message += 'overwrite structured properties';
                }
            } else {
                message += 'overwrite ';
            }
            const properties: string[] = [];
            if (globalTagsFilled) properties.push('global tags');
            if (ownershipTagsFilled) properties.push('ownership');
            if (glossaryTermsFilled) properties.push('glossary terms');
    
            if (properties.length > 0) {
                if (structuredlength && !structuredEmpty) {
                    message += ',';
                } else {
                    message += ' ';
                }
                message += ' ' + properties.join(', ').replace(/, ([^,]*)$/, ' and $1');
            }
            message += '. This process cannot be reversed. Are you sure ?'
            return message;
        };
    
        const structuredEmpty = allPropertiesEmpty(allStructuredPropertyValues);
        const structuredSomeEmpty = somePropertiesEmpty(allStructuredPropertyValues);
        const globalTagsFilled = anyPropertiesFilled(allGlobalTagsValues);
        const ownershipTagsFilled = anyPropertiesFilled(allOwnershipTagsValues);
        const glossaryTermsFilled = anyPropertiesFilled(allGlossaryTermsValues);
    
        if (structuredProperties.length > 0 && structuredEmpty) {
            message = generateWarningMessage(true, true, globalTagsFilled, ownershipTagsFilled, glossaryTermsFilled);
            const summaryMessage = overrideElements.length <= 25
                ? `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning: We are showing ${overrideElements.length} warning row${overrideElements.length > 1 ? 's' : ''}:  ${overrideRowNumbers.join(', ')}`
                : `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning. We are showing the first 25 warning rows: ${overrideRowNumbers.slice(0, 25).join(', ')}`;
            updateWarningCount(warningCount, { message: message, summaryMessage });
            return false;
        }
        
        if (structuredProperties.length > 0 && structuredSomeEmpty) {
            message = generateWarningMessage(false, true, globalTagsFilled, ownershipTagsFilled, glossaryTermsFilled);
            const summaryMessage = overrideElements.length <= 25
                ? `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning: We are showing ${overrideElements.length} warning row${overrideElements.length > 1 ? 's' : ''}:  ${overrideRowNumbers.join(', ')}`
                : `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning. We are showing the first 25 warning rows: ${overrideRowNumbers.slice(0, 25).join(', ')}`;
            updateWarningCount(warningCount, { message: message, summaryMessage });
            return false;
        }
        
        if (globalTagsFilled || ownershipTagsFilled || glossaryTermsFilled) {
            message = generateWarningMessage(false, false, globalTagsFilled, ownershipTagsFilled, glossaryTermsFilled);
            const summaryMessage = overrideElements.length <= 25
                ? `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning: We are showing ${overrideElements.length} warning row${overrideElements.length > 1 ? 's' : ''}:  ${overrideRowNumbers.join(', ')}`
                : `${overrideElements.length} row${overrideElements.length > 1 ? 's' : ''} has this warning. We are showing the first 25 warning rows: ${overrideRowNumbers.slice(0, 25).join(', ')}`;
            updateWarningCount(warningCount, { message: message, summaryMessage });
            return false;
        }
    
        return true;
    };  

    const updateWarningCount = (warningCount: any, messages?: { message: string; summaryMessage?: string }) => {
        if (messages) {
            warningCount.message = messages.message; 
            if (messages.summaryMessage) {
                warningCount.summaryMessage = messages.summaryMessage; 
            }
        }
    };

    const props: UploadProps = {
        onRemove: (file) => {
            const index = uploadFormData.fileList.indexOf(file);
            const newFileList = uploadFormData.fileList.slice();
            newFileList.splice(index, 1);
            setUploadFormData({ ...uploadFormData, fileList: newFileList });
            setConfirmationTextVisible(false);

        },
        onChange: ({ fileList: newFileList }) => {
            if (newFileList.length > 0 && newFileList[0].originFileObj) {
                const newFile = newFileList[0];
                if (newFile.uid !== uploadFormData.fileList[0]?.uid) {
                    setWarningAcknowledged(false);
                    setShowWarningModal(false); 
                }
    
                if (newFile.originFileObj) {
                    toBase64(newFile.originFileObj); 
                    getFileData(newFile);
                }
            }
            setUploadFormData({ ...uploadFormData, fileList: newFileList });
        },
        fileList: uploadFormData.fileList,
    };
    
    const handleCancelUpload = () => {
        if (formRef.current) {
            formRef.current.resetFields(['file']);
        }
        setUploadFormData({ ...uploadFormData, fileList: [] });
        setShowWarningModal(false);
    };

    useEffect(() => {
        if (visible) {
            setWarningAcknowledged(false);
            setUploadFormData({ option: '', fileList: [] });
            setConfirmationTextVisible(false);
        }
    }, [visible]);

    // Function to Update the form data
    const handleFormDataChange = (changedValues) => {
        const formData = { ...uploadFormData, ...changedValues };
        setUploadFormData(formData);
        if (formData.option !== undefined && formData.fileList.length > 0) {
            setConfirmationTextVisible(true);
        }
    };


    const handleClose = () => {
        formRef.current?.resetFields();
        setUploadFormData(initialFormState);
        setAttachmentInput({ id: '', name: '', data: '' });
        setConfirmationTextVisible(false);
        handleCancel();
    };

    return (
        <div className="Upload-CSV-form-modal">
            <Modal
                centered
                title="Upload settings"
                visible={visible}
                onCancel={handleClose}
                footer={[
                    <StyledLink>
                        <QuestionCircleOutlined />
                        <Link
                            href="https://docs.hcp.uhg.com/data-catalog/introduction-to-web-interface-upload-and-download-"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#0066f5', fontFamily: 'Graphik UHG', fontSize: '12px' }}
                        >
                            Learn more
                        </Link>
                    </StyledLink>,

                    <StyledCancelButton key="cancel" onClick={handleClose}>
                        <DownloadStyledSpan weight={500}>Cancel</DownloadStyledSpan>
                    </StyledCancelButton>,
                    <StyledUploadButton key="upload" type="primary" htmlType="submit" form="uploadForm">
                        <DownloadStyledSpan weight={500}>Upload</DownloadStyledSpan>
                    </StyledUploadButton>,
                ]}
                width={600}
            >
                <DownloadStyledSpan weight={700} lineHeight="32px">
                    Business Enrichment
                </DownloadStyledSpan>
                <Form ref={formRef} id="uploadForm" onFinish={handleUpload} onValuesChange={handleFormDataChange}>
                    <Item
                        name="option"
                        rules={[{ required: true, message: 'Please select the type of upload to be able to proceed' }]}
                    >
                        <StyledRadioGroup>
                            <Radio.Group>
                                <Space direction="vertical">
                                    {Object.keys(enrichmentTypes).map(
                                        (key) =>
                                            enrichmentTypes[key].enabled && (
                                                <Radio key={key} value={key}>
                                                    <DownloadStyledSpan
                                                        weight={400}
                                                        style={{ display: 'flex', alignContent: 'center' }}
                                                    >
                                                        {enrichmentTypes[key].name} (.csv){' '}
                                                        <Tooltip
                                                            title={enrichmentTypes[key]?.tooltip}
                                                            placement="right"
                                                        >
                                                            <InfoCircleOutlined
                                                                style={{
                                                                    paddingLeft: '5px',
                                                                    margin: 'auto',
                                                                    color: '#0066F5',
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    </DownloadStyledSpan>
                                                </Radio>
                                            ),
                                    )}
                                </Space>
                            </Radio.Group>
                        </StyledRadioGroup>
                    </Item>
                    <SelectCsvlink>
                        <div style={{ marginTop: '20px' }}>
                            <Space>
                                <DownloadStyledSpan weight={700} lineHeight="32px">
                                    Select CSV File
                                </DownloadStyledSpan>
                            </Space>
                        </div>
                        <Item
                            name="file"
                            rules={[
                                { required: true, message: 'Please select the file to be able to proceed' },
                                () => ({
                                    validator(_, value) {
                                        if (value && value.fileList.length === 0) {
                                            return Promise.reject(
                                                new Error('Please select the file to be able to proceed'),
                                            );
                                        }
                                        return Promise.resolve();
                                    },
                                }),
                            ]}
                        >
                            <Upload {...props} maxCount={1} style={{ paddingBottom: '12px' }} className="upload-file">
                                <UploadCsvButton type="text" icon={<UploadOutlined />} disabled={props.disabled}>
                                    Select File
                                </UploadCsvButton>
                            </Upload>
                        </Item>
                    </SelectCsvlink>

                    {confirmationTextVisible && (
                        <ConfirmationText>
                            Are you sure you want to upload this file as{' '}
                            <b>{enrichmentTypes[uploadFormData.option]?.name}</b>?
                        </ConfirmationText>
                    )}
                </Form>
            </Modal>

            <CSVUploadWarningModal
                visible={showWarningModal}
                handleClose={() => {
                    setShowWarningModal(false);
                    setWarningAcknowledged(true);
                }}
                handleCancel={handleCancelUpload}
                warningList={warningState}
                warningMessage={warningState.message} 
                summaryMessage={warningState.summaryMessage}
            />
            
        </div>
    );
};
