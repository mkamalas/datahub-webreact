import React, { useState } from 'react';
import { Form, Modal, Upload, message, Spin } from 'antd';
import { PictureOutlined, UploadOutlined } from '@ant-design/icons';
import { useCommands } from '@remirror/react';
import { CommandButton } from './CommandButton';
import { NewStyledButton } from '../../../../../../../shared/styleUtils';
import { toBase64 } from '../../../../../../../dataforge/dataUsageRights/FileSelect';
import { useUploadEntityDocumentImageMutation } from '../../../../../../../../graphql/uploadEntityDocumentImage.generated';

type UploadImageButtonProps = {
    entityType: string;
}

export const UploadImageButton = ({ entityType }: UploadImageButtonProps) => {
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [form] = Form.useForm();
    const [fileList, setFileList] = useState<any[]>([]);
    const { insertImage } = useCommands();
    const [uploadImage] = useUploadEntityDocumentImageMutation();
    const [uploading, setUploading] = useState(false);
    const fileSelected = fileList && fileList.length > 0;

    const handleButtonClick = () => {
        setIsModalVisible(true);
    };

    const handleChange = ({ fileList: newFileList }) => {
        setFileList(newFileList);
    };

    const handleBeforeUpload = (file) => {
        if (!file) {
            return false;
        }
        const isPNG = file.type === 'image/png';
        const isAllowedSize = file.size / 1024 / 1024 < 2; // 2 megs

        if (!isPNG) {
            message.error('You can only upload PNG files!');
            return Upload.LIST_IGNORE;
        }

        if (!isAllowedSize) {
            message.error('Image must be smaller than 2 MB!');
            return Upload.LIST_IGNORE;
        }

        setFileList([file]);
        return false;
    };

    const handleCancel = () => {
        setFileList([]);
        setIsModalVisible(false);
    };

    const handleUpload = async () => {
        setUploading(true);
        if (fileList && fileList.length > 0) {
            try {
                // get the base64 data of the image
                const fileData = await toBase64(fileList[0].originFileObj);
                const image = await Promise.resolve(fileData);

                if (!image) {
                    message.error('Error uploading image. Please retry.', 5);
                    return;
                }

                // upload the image to cloud storage
                const result = await uploadImage({
                    variables: {
                        input: {
                            image: image as string,
                            entityType,
                            fileName: fileList[0].name,
                        },
                    },
                });

                // obtain the image path from the api response
                const imagePath = result?.data?.uploadEntityDocumentImage || '';
                const embedImageSrc = '/api/entityDocumentImage?imagePath='.concat(imagePath);
                const uploadedImage = {
                    src: embedImageSrc,
                    alt: 'Image',
                };
                // insert the image into the editor
                insertImage(uploadedImage);
                // reset the form and close the modal
                setFileList([]);
                setUploading(false);
                setIsModalVisible(false);
            } catch (error) {
                console.error('Error uploading image', error);
                setUploading(false);
                message.error('Error uploading image', 5);
            }
        }
    };

    return (
        <>
            <CommandButton
                active={false}
                icon={<PictureOutlined />}
                onClick={handleButtonClick}
                title='Upload Image'
            />
            <Modal
                title="Upload Image"
                visible={isModalVisible}
                onOk={handleUpload}
                onCancel={handleCancel}
                footer={[
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={handleCancel}
                            key='upload-image-button-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={handleUpload}
                            disabled={uploading || !fileSelected}
                            key='upload-image-button-confirm'
                        >
                            Upload
                        </NewStyledButton>
                    </div>
                ]}
            >
                <Spin spinning={uploading} tip="Uploading image...">
                <Form form={form} layout="vertical" colon={false} requiredMark={false}>
                    <p className="modal-text">Please select an image file to upload. Supported format is PNG.</p>
                    <Upload
                        accept="image/png"
                        fileList={fileList}
                        onChange={handleChange}
                        beforeUpload={handleBeforeUpload}
                        maxCount={1}
                    >
                        <NewStyledButton
                            icon={<UploadOutlined />}
                            isPrimary={false}
                            key='upload-image-button-select-image'
                        >
                            Select Image
                        </NewStyledButton>
                    </Upload>
                </Form>
                </Spin>
            </Modal>
        </>
    );
};
