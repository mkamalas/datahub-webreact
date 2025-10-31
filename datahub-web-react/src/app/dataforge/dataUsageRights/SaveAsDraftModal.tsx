import { Modal, message } from 'antd';
import React, { useContext } from 'react';
import { useHistory } from 'react-router';
import { useApolloClient } from '@apollo/client';
import {
    useCreateDfSubscriptionBundleMutation,
    useCreateDurAndSubscriptionMutation,
    useUpdateDfDataUsageRightsMutation,
} from '../../../graphql/dfDataUsageRights.generated';
import { useUpdateDfSubscriptionBundleMutation } from '../../../graphql/dfSubscription.generated';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import DataUsageRightsContext, {
    addDURInput,
    addSubInput,
    addSubInputs,
    checkDuplicateSubscription,
    useEditedDataUsageRights,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import './DataUsageRightsPage.less';
import { ConfirmationModal, NewStyledButton } from '../../shared/styleUtils';
import { useGetUserCart } from '../useGetUserCart';

type Props = {
    urn: string;
    visible: boolean;
    onClose: () => void;
};

export const SaveAsDraftModal = ({ urn, visible, onClose }: Props) => {
    const history = useHistory();
    const [createDfSubscriptionBundle] = useCreateDfSubscriptionBundleMutation();
    const [updateDUR] = useUpdateDfDataUsageRightsMutation();
    const [updateSub] = useUpdateDfSubscriptionBundleMutation();
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const user = useGetAuthenticatedUser();
    const client = useApolloClient();
    const { clearChanges, refetch } = useContext(DataUsageRightsContext);
    const {
        dataCart,
        updateDataCart,
    } = useGetUserCart();

    const onSave = async () => {
        onClose();
        try {
            if (!user?.corpUser.urn) {
                message.error('You must be logged in!');
                return;
            }
            const bDuplicateName = await checkDuplicateSubscription(
                client,
                modifiedDataUsageRights?.dataUsageRightsName,
                urn
            ).then((result) => result);
            const errors = validateDataUsageRights(modifiedDataUsageRights, 1, bDuplicateName);
            if (errors.length > 0) {
                const errorHtml = errors.join(`<br />`);
                message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                return;
            }

            const subUrn = urn;
            let result = '';
            let attachmentError = '';
            if (subUrn === 'new') {
                const { data: subData } = await createDfSubscriptionBundle({
                    variables: {
                        name: modifiedDataUsageRights.dataUsageRightsName,
                        dfDataUsageRightsUpdateInput: addDURInput(modifiedDataUsageRights, user, true),
                        dfSubscriptionUpdateInputs: addSubInputs(modifiedDataUsageRights, user, true),
                    },
                });
                result = subData?.createDfSubscriptionBundle?.dfSubscriptionBundle?.urn || '';
                attachmentError = subData?.createDfSubscriptionBundle?.attachmentError || '';
            } else {
                await updateDUR({
                    variables: {
                        urn: modifiedDataUsageRights.dataUsageRighsUrn,
                        input: addDURInput(modifiedDataUsageRights, user, true),
                    },
                });
                const { data: subData } = await updateSub({
                    variables: {
                        urn: subUrn,
                        dfSubscriptionUpdateInputs: addSubInputs(modifiedDataUsageRights, user, true),
                    },
                });
                result = subData?.updateDfSubscriptionBundle?.dfSubscriptionBundle?.urn || '';
                attachmentError = subData?.updateDfSubscriptionBundle?.attachmentError || '';
            }
            if (attachmentError.length > 0 && result.length > 0 && result.startsWith('urn:li:dataSubscriptionBundle:')) {
                message.error({
                    content:
                        'Catalog is experiencing errors while creating this subscription. Please reach out to Catalog Support for assistance',
                    duration: 5,
                });
            } else {
                message.success({ content: 'Subscription saved as draft!', duration: 3 });
            }
            // remove the product from the cart
            if (dataCart?.length > 0) {
                const updatedCartData = dataCart?.filter(
                    (item) => !modifiedDataUsageRights?.dataProducts?.some((product) => product?.key === item?.key),
                );
                updateDataCart('', updatedCartData);
                localStorage.setItem('cart', JSON.stringify(updatedCartData));
            }
            if (subUrn === 'new' && result.length > 0) {
                message.success({ content: 'Updated!', duration: 2 });
                history.push('/data-forge/datasets/mySubscriptions', { refresh: true });
            } else {
                message.success({ content: 'Updated!', duration: 2 });
                refetch()
                    .then(() => clearChanges())
                    .then(() => history.push('/'));
            }
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };

    return (
        <ConfirmationModal
            title="Save as Draft"
            open={visible}
            keyboard
            onCancel={onClose}
            okText="Save"
            cancelText="Cancel"
            className="SaveAsDraft"
            onOk={onSave}
            footer={[
                <NewStyledButton isPrimary={false} baseColor="#0066f5" key="cancelDraftDataAsset" onClick={onClose}>
                    Cancel
                </NewStyledButton>,
                <NewStyledButton isPrimary baseColor="#0066f5" key="saveDraftDataAsset" onClick={onSave}>
                    Save Draft
                </NewStyledButton>     
            ]}
        >
            <h5>Draft can be found in your subscription activity and will be removed after 30 days.</h5>
        </ConfirmationModal>
    );
};
