import React, { useState } from 'react';
import { Modal, message, Upload } from 'antd';
import './GlossaryUploadModal.less';
import { UploadOutlined } from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import { useUploadGlossariesInBatchMutation } from '../../../graphql/mutations.generated';
import { NewStyledButton } from '../../shared/styleUtils';

type GlossaryUploadModalProps = {
    urn: string;
    modalTitle: string;
    type: string;
    parentTermGroup: string;
    modalOkText: string;
    modalCancelText: string;
    modalVisible?: boolean;
    hidden?: boolean;
    onModalSubmit?: () => any;
    onModalCancel?: () => any;
};

export const GlossaryUploadModal = ({
    urn,
    modalTitle,
    type,
    parentTermGroup,
    modalOkText,
    modalCancelText,
    modalVisible,
    hidden,
    onModalSubmit,
    onModalCancel,
}: GlossaryUploadModalProps) => {
    const [isModalVisible, setIsModalVisible] = useState(modalVisible);
    const [uploading, setUploading] = useState(false);
    const [fileList, setFileList] = useState<UploadFile[]>([]);
    const [fileData, setFileData] = useState('');
    const [fileEncoded, setFileEnconded] = useState(false);
    const [uploadGlossariesInBatchMutation] = useUploadGlossariesInBatchMutation();

    const toBase64 = (file) =>
        new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsText(file);
            reader.onload = (event) => {
                setFileData(btoa(encodeURIComponent(event?.target?.result as string)) || '');
                setFileEnconded(true);
                resolve(reader.result);
            };
            reader.onerror = (error) => reject(error);
        });

    const handleModalSubmit = () => {
        onModalSubmit?.();
    };

    const upload = async (_originFileObj) => {
        if (!fileEncoded) {
            message.error('File upload in progress. Please try again in few seconds.');
            return;
        }
        message.loading({ content: 'Submitting...' });

        try {
            const validateResult = await uploadGlossariesInBatchMutation({
                variables: {
                    input: {
                        glossaryUrn: urn,
                        validateFlag: false,
                        file: fileData,
                    },
                },
            });

            const validationFlag = validateResult.data?.uploadGlossariesInBatch;

            if (validationFlag?.includes('Validations Successful')) {
                const requestResult = await uploadGlossariesInBatchMutation({
                    variables: {
                        input: {
                            glossaryUrn: urn,
                            validateFlag: true,
                            file: fileData,
                        },
                    },
                });

                const uploadResult = requestResult.data?.uploadGlossariesInBatch;

                if (uploadResult?.includes('File Headers are missing')) {
                    message.error(uploadResult, 5);
                }

                if (uploadResult?.includes('glossary node urn')) {
                    message.error(uploadResult, 5);
                }

                if (uploadResult?.includes('Ingestion failed')) {
                    message.error(uploadResult, 5);
                }

                if (uploadResult?.includes('Upload is in progress')) {
                    message.success(uploadResult, 5);
                }
            } else {
                message.error(validationFlag, 5);
            }
            setUploading(false);
            handleModalSubmit();
        } catch (e: any) {
            setUploading(false);
            message.error('Bulk import failed. Please retry.', 5);
        } finally {
            setUploading(false);
        }
    };

    const handleModalCancel = () => {
        setIsModalVisible(false);
        Modal.confirm({
            title: 'Are you sure you want to leave? You will lose unsaved changes!',
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            onCancel() {
                setIsModalVisible(true);
            },
            onOk() {
                onModalCancel?.();
            },
        });
    };

    if (hidden) {
        if (isModalVisible === true) {
            setIsModalVisible(false);
        }
        return <></>;
    }

    const isFileValid = (): boolean => {
        // TOOD: implement file validation.
        return true;
    };

    const handleUpload = async (_values) => {
        if (fileList?.length === 0) {
            message.error('Please select a file to upload.', 5);
            return;
        }
        const file = fileList[0];
        if (!isFileValid()) {
            message.error({ content: `Invalid file. Please correct the file format and re-upload!`, duration: 5 });
        } else {
            setUploading(true);
            upload(file.originFileObj);
        }
        setIsModalVisible(false);
    };

    const props: UploadProps = {
        maxCount: 1,
        multiple: false,
        onRemove: (file) => {
            const index = fileList.indexOf(file);
            const newFileList = fileList.slice();
            newFileList.splice(index, 1);
            setFileList(newFileList);
        },
        beforeUpload: (file) => {
            if (file?.type !== 'text/csv') {
                message.error('Please select a csv file to import.', 5);
                return true;
            }
            return false;
        },
        onChange: ({ fileList: newFileList }) => {
            setFileList(newFileList);
            setFileEnconded(false);
            if (newFileList.length > 0 && newFileList[0].originFileObj) {
                toBase64(newFileList[0].originFileObj);
            }
        },
        fileList,
    };

    return (
        <>
            {isModalVisible && (
                <Modal
                    title={modalTitle}
                    className="glossary-upload-modal"
                    onCancel={() => handleModalCancel()}
                    visible={isModalVisible}
                    onOk={handleUpload}
                    footer={[
                        <NewStyledButton isPrimary={false} baseColor="#0066F5" onClick={handleModalCancel}>
                            {modalCancelText}
                        </NewStyledButton>,
                        <NewStyledButton isPrimary baseColor="#0066F5" onClick={handleUpload}>
                            {modalOkText}
                        </NewStyledButton>
                    ]}
                >
                    <p className="modal-text">Please select a csv file to upload</p>
                    <Upload {...props}>
                        <NewStyledButton icon={<UploadOutlined />} disabled={uploading} isPrimary={false}>
                            Select File
                        </NewStyledButton>
                    </Upload>
                    <p className="modal-text">
                        Are you sure you want to bulk import glossary {type} from the selected file into{' '}
                        <b>{parentTermGroup}</b> term group?
                    </p>
                </Modal>
            )}
        </>
    );
};

GlossaryUploadModal.defaultProps = { hidden: false };
