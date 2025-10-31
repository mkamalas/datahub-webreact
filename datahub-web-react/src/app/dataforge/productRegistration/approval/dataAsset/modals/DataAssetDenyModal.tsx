import { Input, Modal, message } from 'antd';
import React, { useState } from 'react';
import styled, { css } from 'styled-components/macro';
import { useApplyDecisionMutation } from '../../../../../../graphql/mutations.generated';
import { ApproverDecision, DataAsset } from '../../../../../../types.generated';
import { useEntityData, useRefetch } from '../../../../../entity/shared/EntityContext';
import { NewStyledButton } from '../../../../../shared/styleUtils';

const DenyModal = styled(Modal)`
    ${css`
        .ant-modal-footer {
            display: flex !important;
            justify-content: end;
        }
    `}
`;

const Label = styled.div`
    color: rgba(0, 0, 0, 0.85);
    font-size: 12px;
    font-style: normal;
    font-weight: 700;
    line-height: 22px; /* 157.143% */
`;

const APPROVAL_REASON_MAX_LENGTH = 400;

const DataAssetDenyModal = ({ isDenyModalVisible, setIsDenyModalVisible }) => {
    const { entityData } = useEntityData();
    const refetch = useRefetch();

    const entityName = (entityData as DataAsset)?.properties?.name || '';

    const [denialReason, setDenialReason] = useState<string>('');

    const [applyDecisionMutation] = useApplyDecisionMutation();

    const applyDecision = async () => {
        await applyDecisionMutation({
            variables: {
                input: {
                    entityUrn: entityData?.urn || '',
                    decision: ApproverDecision.Denied,
                    comment: denialReason || '',
                },
            },
        })
            .then(() => {
                setIsDenyModalVisible(false);
                setDenialReason('');
                message.success({ content: `Data Asset ${entityName} has been Denied.`, duration: 3 }).then(() => {
                    refetch();
                });
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to update asset approval: \n ${e.message || ''}`, duration: 3 });
            });
    };

    const handleOk = () => {
        if (!denialReason || denialReason?.length === 0) {
            message.error({ content: 'Denial Reason is required.', duration: 3 });
        } else {
            applyDecision();
        }
    };

    const handleCancel = () => {
        setIsDenyModalVisible(false);
    };
    return (
        <DenyModal
            title="Deny approval of data asset"
            open={isDenyModalVisible}
            onOk={handleOk}
            onCancel={handleCancel}
            okText="Deny"
            cancelText="Cancel"
            footer={[
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066f5"
                    key="cancel"
                    onClick={handleCancel}
                    id='data-asset-denial-cancel'
                >
                    Cancel
                </NewStyledButton>,
                <NewStyledButton
                    isPrimary
                    baseColor="#cf1322"
                    key="deny"
                    onClick={handleOk}
                    id='data-asset-denial-confirm'
                >
                    Deny
                </NewStyledButton>,
            ]}
        >
            <p>Are you sure you want to deny approval of this Data Asset?</p>
            <p>
                Please request a change before you deny this data asset. The asset owners will receive your requests and
                may update the asset for your approval.
            </p>
            <Label>Please provide the reason for denial:</Label>
            <Input.TextArea
                maxLength={APPROVAL_REASON_MAX_LENGTH}
                showCount
                placeholder="Type here..."
                onChange={(e) => {
                    setDenialReason(e?.target?.value || '');
                }}
            />
        </DenyModal>
    );
};

export default DataAssetDenyModal;
