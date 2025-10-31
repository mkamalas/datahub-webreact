import React from 'react';
import { useHistory } from 'react-router';
import './ProductRegistrationPage.less';
import { ConfirmationModal, NewStyledButton } from '../../shared/styleUtils';

type Props = {
    visible: boolean;
    onClose: () => void;
};

export const ExitProductModal = ({ visible, onClose }: Props) => {
    const history = useHistory();
    const confirmExit = () => {
        history.push('/');
    };
    return (
        <ConfirmationModal
            visible={visible}
            keyboard
            closable
            onCancel={onClose}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={[
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066f5"
                    key="cancel"
                    onClick={onClose}
                    id='register-product-cancel-exit'
                >
                    No, Stay Here
                </NewStyledButton>,
                <NewStyledButton
                    isPrimary
                    baseColor="#0066f5"
                    key="exit"
                    onClick={confirmExit}
                    id='register-product-confirm-exit'
                >
                    Yes, Exit Form
                </NewStyledButton>,
            ]}
        >
            <h1 className="modal-title">Exit Confirmation</h1>
            <p className="modal-content">
                Are you sure you want to exit this form? It will be cleared and you&apos;ll go back to Data Catalog
                home.
            </p>
        </ConfirmationModal>
    );
};
