import { useApolloClient } from '@apollo/client';
import { message } from 'antd';
import React, { useContext } from 'react';
import { useHistory } from 'react-router';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import './DataAssetRegistrationPage.less';
import DataAssetContext, { checkDuplicateDataAsset, useEditedDataAsset, useOriginalDataAsset, validateDataAsset } from './DataAssetContext';
import { SubmitDataAsset } from './DataAssetReviewAndSubmit';
import { useCreateDataAssetMutation, useUpdateDataAssetMutation } from '../../../graphql/dataAsset.generated';
import { ConfirmationModal, NewStyledButton } from '../../shared/styleUtils';

type Props = {
    dataAssetUrn: string;
    visible: boolean;
    onClose: () => void;
};
export const saveDraftDataAsset = async (
    urn,
    history,
    dataAssetMutation,
    modifiedDataAsset,
    originalDataAsset,
    user,
    client,
    clearChanges,
    refetch,
    setSaving,
) => {
    if (!user?.corpUser.urn) {
        message.error('You must be logged in!');
        return;
    }
    let bDuplicateName = false;
    if (modifiedDataAsset?.name?.toLowerCase().trim() !== originalDataAsset?.name?.toLowerCase().trim()) {
        bDuplicateName = await checkDuplicateDataAsset(client, modifiedDataAsset?.name.trim()).then((result) => result);
    }
    const errors = validateDataAsset(modifiedDataAsset, 99, bDuplicateName);
    if (errors.length > 0) {
        const errorHtml = errors.join(`<br />`);
        message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
        return;
    }
    message.loading({ content: 'Updating...' });
    SubmitDataAsset(modifiedDataAsset, user, true, '', history, dataAssetMutation, urn, clearChanges, originalDataAsset, refetch, 'registration', setSaving);
};

export const DataAssetDraft = ({ dataAssetUrn, visible, onClose }: Props) => {
    const history = useHistory();
    const { clearChanges, refetch, setSaving } = useContext(DataAssetContext);
    const modifiedDataAsset = useEditedDataAsset();
    const originalDataAsset = useOriginalDataAsset();
    const user = useGetAuthenticatedUser();
    const client = useApolloClient();
    const [createDataAsset] = useCreateDataAssetMutation();
    const [updateDataAsset] = useUpdateDataAssetMutation();
    const onSave = () => {
        onClose();
        if (dataAssetUrn === 'new') {
            saveDraftDataAsset(
                dataAssetUrn,
                history,
                createDataAsset,
                modifiedDataAsset,
                originalDataAsset,
                user,
                client,
                clearChanges,
                refetch,
                setSaving,
            );
        } else {
            saveDraftDataAsset(
                dataAssetUrn,
                history,
                updateDataAsset,
                modifiedDataAsset,
                originalDataAsset,
                user,
                client,
                clearChanges,
                refetch,
                setSaving,
            );
        
        }
    }

    return (
        <ConfirmationModal
            open={visible}
            closable
            keyboard
            onOk={onSave}
            onCancel={onClose}
            okText="Save"
            cancelText="Cancel"
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={[
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066f5" 
                    key="cancelDraftDataAsset"
                    onClick={onClose}
                    id='register-data-asset-cancel-draft'
                >
                    Cancel
                </NewStyledButton>,
                <NewStyledButton
                    isPrimary
                    baseColor="#0066f5"
                    key="saveDraftDataAsset"
                    onClick={onSave}
                    id='register-data-asset-save-draft-confirm'
                >
                    Save Draft
                </NewStyledButton>,
            ]}
        >
            <h1 className="modal-title">Save as draft</h1>
            <p className="modal-content">
                You can find your draft to finish later on the registered data asset page. It will be removed after 30 days.
            </p>
        </ConfirmationModal>
    );
};
