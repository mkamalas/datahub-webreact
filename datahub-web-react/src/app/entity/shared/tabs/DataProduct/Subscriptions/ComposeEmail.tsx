import React, { useState } from 'react';
import { Modal, Form, Input, Button, message , Space } from 'antd';
import { flatMap } from 'lodash';
import { Editor } from '../../Documentation/components/editor/Editor';
import Icon from '../../../../../../images/CheckCircle.svg';
import { useCreateMassEmailRequestMutation } from '../../../../../../graphql/mutations.generated';
import { NewStyledButton } from '../../../../../shared/styleUtils';

type TerminationModalProps = {
    modalTitle: string;
    modalSubtitle: string | undefined;
    modalOkText: string;
    modalCancelText: string;
    extraProps?: any | undefined;
    modalVisible?: boolean;
    onModalCancel?: () => any;
};

export const ComposeEmailModal = ({
    modalTitle,
    modalSubtitle,
    modalOkText,
    modalCancelText,
    extraProps,
    modalVisible,
    onModalCancel,
}: TerminationModalProps) => {
    const [isModalVisible, setIsModalVisible] = useState(modalVisible);
    const [form] = Form.useForm();
    const [infoModalVisible, setInfoModalVisible] = useState(false);
    const [createMassEmailRequestMutation] = useCreateMassEmailRequestMutation();

    const handleModalSubmit = async (values) => {
        try {
            await createMassEmailRequestMutation({
                variables: {
                        input: {
                        associatedUrn: extraProps?.associatedUrn || null,
                        requestSubject: values?.emailSubject || '',
                        subscriptionUrns: extraProps?.subscriptionUrns,
                        requestBody: values?.emailBody || '',
                        requestorRole: extraProps?.requestorRole,},
                }
            });
            message.destroy();
            message.success({ content: 'Created mass email request!', duration: 2 });
            setInfoModalVisible(true);
        }  catch (e: any) {
            setInfoModalVisible(false);
            message.destroy();
            message.error({ content: `Unable to create mass email request! \n ${e.message || ''}`, duration: 3 });
        }
    };

    const handleModalCancel = () => {
        form.resetFields();
        setIsModalVisible(false);
        setInfoModalVisible(false);
        onModalCancel?.();
    };

    const formInputRules = {
        emailSubject: [
            {
                required: true,
                message: 'Email subject is required',
            },
        ],
        emailBody: [
            {
                required: true,
                message: 'Email body is required',
            },
        ]
    };

    return (
        <>
            <Modal
                title={modalTitle}
                okText={modalOkText}
                cancelText={modalCancelText}
                onCancel={() => handleModalCancel()}
                visible={isModalVisible}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                className='compose-email-modal'
                destroyOnClose
            >
                <Form form={form} onFinish={handleModalSubmit} layout="vertical" requiredMark>
                    <p>{modalSubtitle}</p>
                    <Form.Item name="emailSubject" label="Email Subject" required rules={formInputRules.emailSubject}>
                        <Input size="large" className="email-subject" autoFocus />
                    </Form.Item>
                    <Form.Item name="emailBody" label="Message" required rules={formInputRules.emailBody}>
                        <Editor className='email-body' doNotFocus />
                    </Form.Item>
                    <p>The email will include product owners as contacts.</p>
                    <div style={{display: 'flex', float: 'right'}}>
                        <NewStyledButton
                            isPrimary={false}
                            style={{margin: '15px'}}
                            htmlType="submit"
                            onClick={handleModalCancel}
                            id='mass-email-modal-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5" style={{margin: '15px'}}
                            htmlType="submit"
                            id='mass-email-modal-submit'
                        >
                            Send email
                        </NewStyledButton>
                    </div>
                </Form>
            </Modal>
            <Modal
                visible={infoModalVisible}
                keyboard
                closable
                onCancel={() => handleModalCancel()}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
            >
                <p className="confirmation-title">
                    <img src={Icon} alt="Success" className='confirmation-icon'/>&nbsp;Email request submitted!
                </p>
                <p className="modal-content">
                    {extraProps?.confirmationMessage || 'Email request is submitted for processing.'}
                </p>
                <div className="button-class">
                    <Button className="modal-sec-btn" onClick={() => handleModalCancel()} size="large">
                        OK
                    </Button>
                </div>
            </Modal>
        </>
    );
};