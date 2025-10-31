import React from 'react';
import { Modal, Typography } from 'antd';
import styled from 'styled-components';
import './StyledMlModal.less';
import { useHistory } from 'react-router';
import { CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import { NewStyledButton } from '../../shared/styleUtils';

type ModalProps = {
    actionType: string;
    modalOkText?: string;
    modalCancelText?: string;
    modalTitle?: string | undefined;
    modalVisible?: boolean;
    setModalVisible?: any;
    modalMessage?: string;
    onActionCallback?: (rec: any) => any;
}
const ModalBody = styled(Typography.Text)`
    font-family: 'Arial';
    font-style: normal;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    color: #1B2F41;
`;
export const StyledMlModal = ({
    actionType,
    modalOkText,
    modalCancelText,
    modalTitle,
    modalVisible,
    setModalVisible,
    modalMessage,
    onActionCallback
}: ModalProps) => {
    const history = useHistory();
    const onOk = () => {
        setModalVisible(false);
        if (onActionCallback) {
            onActionCallback({});
        }
        if (actionType === 'DatasetBusinessName' || actionType === 'FieldBusinessName' || actionType === 'SaveDraft') {
            history.push('/data-forge/mlenrichments/predictions');
        } else if (actionType === 'DatasetBusinessNameReviewed' || actionType === 'FieldBusinessNameReviewed')  {
            window.location.reload();
        }
    };
    const onCancel = () => {
        setModalVisible(false);
        if (actionType === 'DatasetBusinessNameReviewed' || actionType === 'FieldBusinessNameReviewed') {
            history.push('/data-forge/mlenrichments/predictions');
        }
    };
    return (
        <>
            <Modal
                title={
                    <div className="modal-title">
                        {(actionType === 'DatasetBusinessNameReviewed' || actionType === 'FieldBusinessNameReviewed' || actionType === 'DatasetBusinessName' || actionType === 'FieldBusinessName' || actionType === 'SaveDraft')? <CheckCircleOutlined className='svg-check'/> : <WarningOutlined className='svg-warning'/>}
                        {modalTitle}
                    </div>
                }
                className='styled-ml-modal'
                open={modalVisible}
                keyboard
                closable
                onCancel={() => setModalVisible(false)}
                okType='primary'
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={
                            <div className='button-div'>
                                {modalCancelText && (
                                    <div>
                                        <NewStyledButton
                                            isPrimary={false}
                                            baseColor='#0066F5'
                                            onClick={onCancel}
                                            size="large"
                                            id='ml-modal-cancel'
                                        >
                                            {modalCancelText}
                                        </NewStyledButton>
                                    </div>
                                )}
                                <div>
                                    <NewStyledButton
                                        isPrimary
                                        baseColor='#0066F5'
                                        onClick={onOk}
                                        size="large"
                                        id='ml-modal-ok'
                                    >
                                        {modalOkText}
                                    </NewStyledButton>
                                </div>
                            </div>
                        }
            >
                <ModalBody>
                    <p dangerouslySetInnerHTML={{ __html: modalMessage || '' }} />
                </ModalBody>
            </Modal>
        </>
    );
};
