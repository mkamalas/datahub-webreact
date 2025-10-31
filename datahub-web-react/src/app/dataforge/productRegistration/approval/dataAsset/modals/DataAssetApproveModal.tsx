import { Input, Modal, message } from 'antd';
import React, { useEffect, useState } from 'react';
import styled, { css } from 'styled-components/macro';
import {
    useApplyDecisionMutation,
    useChangeRequestUpdateMutation,
} from '../../../../../../graphql/mutations.generated';
import { useGetSearchResultsQuery } from '../../../../../../graphql/search.generated';
import {
    ApproverDecision,
    DataAsset,
    DataProduct,
    EntityType,
    TaskStatus,
    TaskType,
} from '../../../../../../types.generated';
import { useEntityData, useRefetch } from '../../../../../entity/shared/EntityContext';
import { ApproveModal, NewStyledButton } from '../../../../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';

const Label = styled.div`
    color: rgba(0, 0, 0, 0.85);
    font-size: 12px;
    font-style: normal;
    font-weight: 700;
    line-height: 22px; /* 157.143% */
`;

const APPROVAL_REASON_MAX_LENGTH = 400;

const DataAssetApproveModal = ({ isApprovalModalVisible, setIsApprovalModalVisible }) => {
    const { entityType, entityData } = useEntityData();
    const refetch = useRefetch();

    const user = useGetAuthenticatedUser();

    const [hasPendingChangeRequests, setHasPendingChangeRequests] = useState(false);

    const { data } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'parentUrn',
                                values: [entityData?.urn || ''],
                            },
                            {
                                field: 'type',
                                values: [TaskType.AssetRequest, TaskType.ChangeRequest],
                            },
                            {
                                field: 'requestors',
                                values: [user?.corpUser?.urn || ''],
                            },
                            {
                                field: 'taskStatus',
                                values: [TaskStatus.Pending],
                            },
                        ],
                    },
                ],
                start: 0,
                count: 100,
            },
        },
        skip: !entityData?.urn || !user?.corpUser?.urn,
    });

    useEffect(() => {
        setHasPendingChangeRequests(((data?.search?.searchResults?.length as number) || 0) > 0);
    }, [data]);

    const isDataAsset = entityType === EntityType.DataAsset;

    const entityName = isDataAsset
        ? (entityData as DataAsset)?.properties?.name
        : (entityData as DataProduct)?.name || '';

    const [approvalReason, setApprovalReason] = useState<string>('');

    const [applyDecisionMutation] = useApplyDecisionMutation();
    const [changeRequestUpdate] = useChangeRequestUpdateMutation();

    const closeAllRequests = async () => {
        if (hasPendingChangeRequests) {
            data?.search?.searchResults?.forEach(async (task) => {
                await changeRequestUpdate({
                    variables: {
                        urn: task?.entity?.urn || '',
                        associatedUrn: entityData?.urn || '',
                        requestStatus: TaskStatus.Completed,
                        commentText: 'Automatically Closing due to Asset Approval request',
                        actorRole: isDataAsset
                            ? (entityData as DataAsset)?.approvalProperties?.ApproverRole
                            : (entityData as DataProduct)?.approvalProperties?.ApproverRole || '',
                    },
                }).catch((e) => {
                    message.destroy();
                    message.error({ content: `Failed to update Asset approval: \n ${e.message || ''}`, duration: 2 });
                });
            });
        }
    };

    const applyDecision = async () => {
        await applyDecisionMutation({
            variables: {
                input: {
                    entityUrn: entityData?.urn || '',
                    decision: ApproverDecision.Approved,
                    comment: approvalReason || '',
                },
            },
        })
            .then(() => {
                setIsApprovalModalVisible(false);
                setApprovalReason('');
                Modal.success({
                    title: 'Success!',
                    content: `You have approved ${entityName} data asset for publication in the Data Catalog.`,
                    okText: 'Done',
                    onOk: () => refetch(),
                    onCancel: () => refetch(),
                });
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to update asset approval: \n ${e.message || ''}`, duration: 3 });
            });
    };

    const handleOk = async () => {
        await closeAllRequests().then(() => applyDecision());
    };

    const handleCancel = () => {
        setIsApprovalModalVisible(false);
    };
    return (
        <>
            <ApproveModal
                title={hasPendingChangeRequests ? 'Pending change request' : 'Granting approval'}
                open={isApprovalModalVisible}
                onOk={handleOk}
                onCancel={handleCancel}
                okText={hasPendingChangeRequests ? 'Mark “Resolved” and approve Asset' : 'Approve'}
                cancelText="Cancel"
                footer={[
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066f5"
                        key="cancel"
                        onClick={handleCancel}
                        id='data-asset-approval-change-request-cancel'
                    >
                        Cancel
                    </NewStyledButton>,
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066f5"
                        key="approve"
                        onClick={handleOk}
                        id='data-asset-approval-change-request-approve'
                    >
                        {hasPendingChangeRequests ? 'Mark “Resolved” and approve Asset' : 'Approve'}
                    </NewStyledButton>,
                ]}
            >
                {hasPendingChangeRequests ? (
                    <p>
                        You are approving this data asset which has a requesting pending. Proceeding with the approval
                        acknowledges that your requested changes have been completed & the request will be
                        systematically marked as resolved.
                    </p>
                ) : (
                    <p>Are you sure you want to approve this Data Asset?</p>
                )}

                <Label>Please provide the reason for approval:</Label>
                <Input.TextArea
                    maxLength={APPROVAL_REASON_MAX_LENGTH}
                    showCount
                    placeholder="Type here..."
                    onChange={(e) => {
                        setApprovalReason(e?.target?.value || '');
                    }}
                />
            </ApproveModal>
        </>
    );
};

export default DataAssetApproveModal;
