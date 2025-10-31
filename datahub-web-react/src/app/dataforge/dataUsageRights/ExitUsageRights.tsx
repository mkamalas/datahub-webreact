import React from 'react';
import { useHistory } from 'react-router';
import {  Modal } from 'antd';
import { NewStyledButton } from '../../shared/styleUtils';

type Props = {
    visible: boolean;
    onClose: () => void;
};

export const ExitUsageRights = ({ visible, onClose }: Props) => {
    const history = useHistory();
    const confirmExit = () => {
        history.push('/');
    };
    return (
        <Modal
            visible={visible}
            keyboard
            closable
            onCancel={onClose}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            width="500px"
            footer={null}
        >
            <h1 className="modal-title">Exit Confirmation</h1>
            <p className="modal-content">
                Are you sure you want to exit this form? It will be cleared and you&apos;ll go back to Data Platform
                home.
            </p>
            <div className="button-class" style={{gap: 10}}>
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066f5"
                    key="cancel"
                    onClick={onClose}
                    id='subscribe-product-exit-cancel'
                >
                    No, Stay Here
                </NewStyledButton>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066f5"
                    key="exit"
                    onClick={confirmExit}
                    id='subscribe-product-exit-confirm'
                >
                    Yes, Exit Form
                </NewStyledButton>
            </div>
        </Modal>
    );
};
