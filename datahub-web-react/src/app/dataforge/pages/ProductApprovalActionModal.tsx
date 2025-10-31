import { InfoCircleFilled } from '@ant-design/icons';
import { Checkbox, Form, Input, Radio, Space, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import styled from 'styled-components';
import { useGetGroupQuery } from "../../../graphql/group.generated";
import { OwnerSelect } from '../components/Owners';
import { ValidationBox } from '../dataUsageRights/ValidationsBox';
import './ProductApprovalActionModal.less';
import { ApproverDecision } from '../../../types.generated';
import { useAddApproversMutation } from '../../../graphql/mutations.generated';
import { ApproveModal, NewStyledButton } from '../../shared/styleUtils';

export const InformationContainer = styled.div`
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 16px;
    width: 652px !important;
    height: 60px;
    background: #d2eaf9;
    border-width: 1px;
    border-radius: 2px;
    border-color: #6fbefb;
    padding: 30px 14px !important;
    margin-bottom: 16px;
`;

export const InformationText = styled.div`
    font-family: 'Arial';
    font-style: normal;
    font-weight: 400;
    font-size: 15px;
    line-height: 24px;
    color: #49494a;
    padding-top: 10px;
`;
const ApprovalErrorText = styled.div`
    color: #D63D43;
    font-family: Arial;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
`;

const InfoCircleFilledStyled = styled(InfoCircleFilled)`
    display: inline-flex;
    color: #6fbefb !important;
    width: 18px;
    height: 18px;
    stroke: #5cb4f7 !important;
    stroke-width: 5 !important;
    margin-bottom: 4px;
    margin-right: 8px;
`;
type taskGroupAndRoles = {
    task: string,
    roleDetail: string
    parentTaskGroup:string
    relatedEntityUrn: string
}
type ProductApprovalActionModalProps = {
    actionType: string;
    modalOkText: string;
    modalCancelText: string;
    modalTitle?: string | undefined;
    modalVisible?: boolean;
    hidden?: boolean;
    multipleRoles?: boolean;
    rolesList: {};
    revokeRemoveRecords?: string[],
    onModalCancel?: () => any;
    decision?: string;
    resourceTaskGroup?: any;
    onChangeRequest?: any
    continueSearch?: any;
};

export const ProductApprovalActionModal = ({
    actionType,
    modalOkText,
    modalCancelText,
    modalTitle,
    modalVisible,
    hidden,
    multipleRoles,
    rolesList,
    revokeRemoveRecords,
    onModalCancel,
    decision,
    resourceTaskGroup,
    onChangeRequest,
    continueSearch
}: ProductApprovalActionModalProps) => {
    const [isModalVisible, setIsModalVisible] = useState(modalVisible);
    const [reasonLabel, setReasonLabel] = useState(false);
    const [ownerLabel, setOwnerLabel] = useState(false);
    const [removeOwnerLabel, setRemoveOwnerLabel] = useState(false); // Checkbox Form
    const [revokeOwnerLabel, setRevokeOwnerLabel] = useState(false); // Checkbox Form
    const [multipleRolesLabel, setMultipleRolesLabel] = useState(false);
    const [isDelegateFlow, setIsDelegateFlow] = useState(false);
    const [isAddFlow, setIsAddFlow] = useState(false);
    const [selectedRole, setSelectedRole] =  useState<Array<taskGroupAndRoles>>([]);
    const [form] = Form.useForm();
    const { urn } = useParams<{ urn: string }>();
    const [addApproversMutation] = useAddApproversMutation();
    const [errorInfo, setErrorInfo] = useState('');
    const [disableActionButton, setDisableActionButton] = useState(false); 
    const isProductUrn = urn.includes('dataProduct') || false;
    let modalTextLine1 = '';
    let modalTextLine2 = '';
    const [approverGroup, setApproverGroup] = useState<any>([]);

    const prefetchApproverGroups = async (defaultRole) => {
        const resp = await Promise.all(
            defaultRole?.map((item) => fetchApproverGroup(item.relatedEntityUrn, item.roleDetail)),
        );
        setApproverGroup(resp);
    };

    useEffect(() => {
        const uniqueRelatedEntityUrns: Array<string> = [];
        const uniqueRoles =
            (rolesList['Tier 1 Governance'] || rolesList['Package Owners'])?.filter((TGandRoles) => {
                if (!uniqueRelatedEntityUrns.includes(TGandRoles?.relatedEntityUrn)) {
                    uniqueRelatedEntityUrns.push(TGandRoles?.relatedEntityUrn);
                    return true;
                }
                return false;
            }) || [];
        if (Object.keys(rolesList).length === 1) {
            setSelectedRole(uniqueRoles);
        }
        if (isDelegateFlow && Object.keys(rolesList).length > 1 && multipleRoles) {
            setSelectedRole(uniqueRoles);
        }
        if (uniqueRoles.length > 0) {
            prefetchApproverGroups(uniqueRoles);
        }
    }, [rolesList])

    const addApprovers = (assignedByTaskGroupUrn, flowType, approverRole, approverList, reason) => {
        addApproversMutation({
            variables: {
                input: {
                    assignedByTaskGroupUrn,
                    flowType,
                    approverRole,
                    approverList,
                    reason,
                },
            },
        })
            .then((response) => {
                const { data, errors } = response;
                const resultMessage = data?.addApprovers;
                if (!errors) {
                    if (resultMessage === 'SUCCESS') {
                        setIsModalVisible(false);
                        setErrorInfo('');
                        message
                            .success({
                                content: `Successfully Updated!`,
                                duration: 3,
                            })
                            .then(() => {
                                window.location.reload();
                            });
                    } else {
                        setDisableActionButton(false);
                        setErrorInfo(resultMessage || '');
                    }
                }
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to add/delegate approvers: \n ${e.message || ''}`, duration: 3 });
            })
            .finally(() => {
                setDisableActionButton(false);
            });
    };

    const handleRoleChange = (e) => {
        form.setFieldsValue({
            "associatedTaskGroup": undefined,
        });
        const uniqueRelatedEntityUrns: Array<string> = [];
        const uniqueRoles = (e.target.value).filter(TGandRoles => {
            if(!uniqueRelatedEntityUrns.includes(TGandRoles?.relatedEntityUrn)) {
                uniqueRelatedEntityUrns.push(TGandRoles?.relatedEntityUrn);
                return true;
            }
            return false;
        });
        setSelectedRole(uniqueRoles);
        prefetchApproverGroups(uniqueRoles);
    }

    const { refetch } = useGetGroupQuery({ variables: { urn: '', membersCount: 1 }, skip: true });
    const fetchApproverGroup = async (relatedEntityUrn, roleDetail) => {
        // check for roleDetail (package, tier) -> self
        if (roleDetail=='Package Owners' || roleDetail=='Tier 1 Governance') {
            return 'Self'
        }
        if(relatedEntityUrn?.includes('corpGroup')) {
            const data = await refetch(
                {
                    urn: relatedEntityUrn,
                    membersCount: 1,
                })
                return data?.data.corpGroup?.info?.displayName || '';
        }
        if (
            roleDetail.includes('Package Additional') ||
            roleDetail.includes('Tier 1 Additional') ||
            roleDetail.includes('Tier 1 Delegated')
        ) {
            return 'Self'
        }
        // should never happen
        return roleDetail
    }
    const defaultModalTitles: { [key: string]: string } = {
        reject: isProductUrn ? 'Deny approval of data product' : 'Deny approval of subscription',
        revoke_subscription_review: 'Revoke subscription',
        escalate: 'Escalation',
        pending_change_request: 'Pending change request',
        pending_information_request: 'Pending information request',
        approve: 'Granting approval',
        revoke: 'Revoke your approval',
        delegate: 'Delegate approval',
        revokeDelegate: 'Revoke approval delegation',
        additionalApprovers: 'Add Approver',
        removeAdditionalApprovers: 'Remove additional approvers',
    };
    // set default modal titles if not overridden by caller.
    const title = !modalTitle ? defaultModalTitles[actionType] : modalTitle;
    const getModalBody = () => {
        switch (actionType.toLowerCase()) {
            case 'reject':
                modalTextLine1 = isProductUrn
                    ? `Are you sure you want to deny approval of this Data Product?`
                    : `Are you sure you want to deny this subscription request?`;
                modalTextLine2 = isProductUrn
                    ? `Please request a change before you deny approval of this data product. The product owner will receive your change requests and may update the submission for your approval.`
                    : `You can request information if you have questions. The subscription ADMIN will receive your request and may provide missing information`;
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'revoke_subscription_review':
                modalTextLine1 = 'Are you sure you want to revoke this subscription?';
                modalTextLine2 = 'Please inform respective parties about implications before taking action.';
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'escalate':
                modalTextLine1 = isProductUrn
                    ? `This Data Product will be sent to Tier 2 Governance for approval. You will no longer have access to approve it.`
                    : `This Subscription request will be sent to Tier 2 Governance for approval. You will no longer have access to approve it.`;
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'pending_change_request':
                modalTextLine1 = `You are approving this data product which has a change request pending. Proceeding with the approval acknowledges that your requested changes have been completed & the change request will be systematically marked as resolved.`;
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'pending_information_request':
                modalTextLine1 = `You are approving this subscription which has an information request pending. Proceeding with the approval acknowledges that your requested information has been completed & the information request will be systematically marked as resolved`;
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'approve':
                modalTextLine1 = isProductUrn
                    ? 'Are you sure you want to approve this Data Product?'
                    : 'Are you sure you want to approve this subscription?';
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'delegate':
                modalTextLine1 = 'Select a user or group to include in this approval workflow. A decision from your approval group will no longer be required.';
                if (!ownerLabel) {
                    setOwnerLabel(true);
                }
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                if (!isDelegateFlow){
                    setIsDelegateFlow(true);
                }
                if (multipleRoles && !multipleRolesLabel) {
                    setMultipleRolesLabel(true);
                }
                break;
            case 'revoke':
                modalTextLine1 = 'Are you sure you want to revoke your approval?';
                break;
            case 'revokedelegate':
                modalTextLine1 ="Select users (or groups) that will be removed from the approval process. Their decision won't be required anymore."
                if (!revokeOwnerLabel) {
                    setRevokeOwnerLabel(true)
                }
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            case 'additionalapprovers':
                modalTextLine1 = 'Select a user or group to include in this approval workflow. A decision from your approval group will still be required.';
                if (!ownerLabel) {
                    setOwnerLabel(true);
                }
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                if (!isAddFlow){
                    setIsAddFlow(true);
                }
                if (multipleRoles && !multipleRolesLabel) {
                    setMultipleRolesLabel(true);
                }
                break;
            case 'removeadditionalapprovers':
                modalTextLine1 = "Select users (or groups) that will be removed from the approval process. Their decision won't be required anymore."
                if (!removeOwnerLabel) {
                    setRemoveOwnerLabel(true)
                }
                if (!reasonLabel) {
                    setReasonLabel(true);
                }
                break;
            default:
                break;
        }

        return (
            <div>
                <p className="modal-text">{modalTextLine1}</p>
                {modalTextLine2 && <p className="modal-text">{modalTextLine2}</p>}
            </div>
        );
    };

    useEffect(() => {
        setIsModalVisible(isModalVisible);
    }, [isModalVisible]);
  

    const updateProductApproval = async (values) => {
        if (errorInfo?.length > 0) {
           return;
        }
        try {
            setDisableActionButton(true);
            if (decision === ApproverDecision.Delegated || decision === ApproverDecision.AddAdhocApprovers) {
                const { users, reason, flowType, associatedTaskGroup } = values;
                const roleDetail = associatedTaskGroup
                    ? JSON.parse(associatedTaskGroup)?.roleDetail
                    : selectedRole[0]?.roleDetail;
                const assignedByTaskGroupUrn = associatedTaskGroup
                    ? JSON.parse(associatedTaskGroup)?.assignedByTaskGroupUrn
                    : selectedRole[0]?.parentTaskGroup;
                const approverList = users.map((curUser) => curUser && JSON.parse(curUser)?.urn);
                const approverRole = roleDetail.toLowerCase().includes('package') ? 'Package' : 'Tier 1';
                addApprovers(assignedByTaskGroupUrn, flowType, approverRole, approverList, reason);
            } else if (
                decision === ApproverDecision.RevokeDelegated ||
                decision === ApproverDecision.RemoveAdhocApprovers
            ) {
                const { revokeRemoveUsers, reason } = values;
                continueSearch(resourceTaskGroup, revokeRemoveUsers, reason);
            } else {
                onChangeRequest(decision, values.reason);
            }
        } catch (e: any) {
            message.error({ content: `Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    const handleModalSubmit = async (values) => {
        updateProductApproval(values);
    };

    const handleModalCancel = () => {
        setIsModalVisible(false);
        setErrorInfo('');
        form.resetFields();
        onModalCancel?.();
    };

    if (hidden) {
        if (isModalVisible === true) {
            setIsModalVisible(false);
        }
        return <></>;
    }

    const formInputRules = {
        productApprovalRejectReason: [
            {
                required: true,
                message: 'Denial reason is required',
            },
        ],
        productApprovalEscalateReason: [
            {
                required: true,
                message: 'Escalation reason is required',
            },
        ],
        productApprovalDelegationReason: [
            {
                required: true,
                message: 'Delegation reason is required',
            },
        ],
        productApprovalAdhocRequired: [
            {
                required: true,
                message: 'User or a group is required',
            },
        ],
        productApprovalAdhocMembersReason: [
            {
                required: true,
                message: 'Reason for adding is required',
            },
        ],
        revokeRemoveUsers: [
            {
                required: true,
                message: 'At least one user (or group) should be selected.',
            },
        ],
        revokeReason: [
            {
                required: true,
                message: 'Reason for revoke is required.',
            },
        ],
        removeReason: [
            {
                required: true,
                message: 'Reason for remove is required.',
            },
        ],
    };
    const actionLabel = (type) => {
        switch (type?.toLowerCase()) {
            case 'reject':
                return "Please provide the reason for denial.";
            case 'revoke_subscription_review':
                return "Please provide the reason for revoking:";
            case 'escalate':
                return "Please provide escalation reason.";
            case 'delegate':
                return "Delegation reason.";
            case 'additionalapprovers' :
                return "Reason for adding";
            case 'revokedelegate':
                return "Provide reason for revoking the approval delegation";
            case 'removeadditionalapprovers':
                return "Please provide reason for removal";
            case 'approve':
            case 'pending_change_request':
            case 'pending_information_request':
                return "Please provide the reason for approval.";
            default:
                return undefined;
        }
    };

    const requiredRule = (type) => {
        switch (type?.toLowerCase()) {
            case 'reject':
                return formInputRules.productApprovalRejectReason;
            case 'escalate':
                return formInputRules.productApprovalEscalateReason;
            case 'delegate':
                return formInputRules.productApprovalDelegationReason;
            case 'additionalapprovers' :
                return formInputRules.productApprovalAdhocMembersReason;
            case 'revokedelegate':
                return formInputRules.revokeReason;
            case 'revoke_subscription_review':
                return formInputRules.revokeReason;
            case 'removeadditionalapprovers':
                return formInputRules.removeReason;
            default:
                return undefined;
        }
    };

    const [selectedRecord, setSelectedRecord] = useState<any>([]);
    const addOrRemove = (record) => {
        const newRecord = [...selectedRecord];
        const index = newRecord.indexOf(record);
        if (index === -1) {
            newRecord.push(record);
        } else {
            newRecord.splice(index, 1);
        }
        setSelectedRecord(newRecord);
        form.setFieldsValue({
            "revokeRemoveUsers": newRecord
        });
    }

    return (
        <>
            <ApproveModal
                title={title}
                onCancel={() => handleModalCancel()}
                footer={[
                  <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066F5"
                    onClick={handleModalCancel}
                    id="approval-action-modal-cancel"
                  >
                    {modalCancelText}
                  </NewStyledButton>,
                  <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    disabled={disableActionButton}
                    onClick={form.submit}
                    id={`approval-action-modal-${modalOkText?.toLowerCase()}-confirm`}
                  >
                    {modalOkText}
                  </NewStyledButton>,
                ]}
                open={isModalVisible}
                width="700px"

            >   
                {(removeOwnerLabel || revokeOwnerLabel) && (
                    <InformationContainer>
                        <InformationText>
                            <InfoCircleFilledStyled />
                            Select the user or group that will be removed from this approval workflow. Their decision
                            will no longer be required:
                        </InformationText>
                    </InformationContainer>
                )}
                <p>{getModalBody()}</p>
                <Form form={form} onFinish={handleModalSubmit} layout="vertical">
                    {ownerLabel && (
                        <Form.Item
                            name="users"
                            label="Find user or a group"
                            required
                            className="delegate-label"
                            rules={formInputRules.productApprovalAdhocRequired}
                        >
                            <OwnerSelect ownersMode="multiple" className="find-corp" onChange={() => setErrorInfo('')}/>
                        </Form.Item>
                    )}
                    {(errorInfo || '')?.length > 0 && (
                        <ApprovalErrorText>
                            {errorInfo?.startsWith('{') && errorInfo?.endsWith('}') ? (
                                <>
                                    {JSON.parse(errorInfo || '')?.errorMessage}
                                    {JSON.parse(errorInfo || '')?.usersToRemove?.map((user, index) => (
                                        <li key={index}>
                                            {index + 1}. {user}
                                        </li>
                                    ))}
                                </>
                            ) : (
                                <>{errorInfo}</>
                            )}
                        </ApprovalErrorText>
                    )}
                    {(removeOwnerLabel || revokeOwnerLabel) && (
                        <>
                            <Form.Item name="revokeRemoveUsers" required rules={formInputRules.revokeRemoveUsers}>
                                {revokeRemoveRecords?.map((record, id) => {
                                    return (
                                        <p><Checkbox onClick={() => addOrRemove(record)} >{`${JSON.parse(record)?.relatedUrnDisplayName  } (Added by ${  JSON.parse(record)?.subject  })`}</Checkbox></p>
                                    )
                                })}
                            </Form.Item>
                            <br />
                        </>
                    )}
                    {reasonLabel && (
                        <Form.Item
                            name="reason"
                            label={actionLabel(actionType)}
                            required
                            rules={requiredRule(actionType)}
                        >
                            <Input.TextArea className="reason-input" />
                        </Form.Item>
                    )}
                    {/* flow determination */}
                    {(isDelegateFlow || isAddFlow) && (
                        <>
                            <Form.Item
                                key="flowType"
                                name="flowType"
                                initialValue={isDelegateFlow ? 'Delegate' : 'Add'}
                                hidden
                            >
                                <Input type="hidden" />
                            </Form.Item>
                        </>
                    )}
                    {/* handling of associatedGroups when loggedin user has multiple roles (limited to add flow) */}
                    {isAddFlow && multipleRolesLabel && (
                        <>
                            <ValidationBox id="multiple-roles" />
                            <Form.Item
                                name="associatedGroups"
                                label="Select approver group"
                                required
                                rules={[
                                    {
                                        required: true,
                                        message: 'Approval group selection is required',
                                    },
                                ]}
                            >
                                <Radio.Group>
                                    <Space direction="vertical">
                                        {Object.keys(rolesList).sort().map((role) => {
                                            return (
                                                <Radio value={rolesList[role]} onChange={handleRoleChange}>
                                                    {role}
                                                </Radio>
                                            );
                                        })}
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        </>
                    )}
                    {/* handling of associatedGroups when loggedin user has multiple roles (limited to delegate flow) */}
                    {isDelegateFlow && multipleRolesLabel && (
                        <>
                            <Form.Item
                                key="associatedGroups"
                                name="associatedGroups"
                                initialValue={rolesList['Tier 1 Governance']}
                                hidden
                            >
                                <Input type="hidden" onChange={handleRoleChange} />
                            </Form.Item>
                        </>
                    )}
                    {/* handling of associatedGroups when having single role */}
                    {(isDelegateFlow || isAddFlow) && !multipleRolesLabel && Object.keys(rolesList).length === 1 && (
                        <Form.Item
                            key="associatedGroups"
                            name="associatedGroups"
                            initialValue={rolesList[Object.keys(rolesList)[0]]}
                            hidden
                        >
                            <Input type="hidden" onChange={handleRoleChange} />
                        </Form.Item>
                    )}

                    {/* handling of assignedbyTaskGroupUrn when we are having multiple tasks within a role */}
                    {(isDelegateFlow || isAddFlow) && (selectedRole.length > 1) && (
                        <Form.Item
                            label="Determine relatedUrn"
                            name="associatedTaskGroup"
                            required
                            rules={[
                                {
                                    required: true,
                                    message: 'Associated taskGroup is required',
                                },
                            ]}
                        >
                            <Radio.Group>
                                <Space direction="vertical">
                                    {selectedRole?.map((role: taskGroupAndRoles, idx: number) => {
                                        return (
                                            <Radio
                                                value={JSON.stringify({
                                                    roleDetail: role?.roleDetail,
                                                    assignedByTaskGroupUrn: role?.parentTaskGroup,
                                                })}
                                            >
                                                {approverGroup[idx]}
                                            </Radio>
                                        );
                                    })}
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                    )}

                    {/* handling of assignedbyTaskGroupUrn when having single role */}
                    {(isDelegateFlow || isAddFlow) && (selectedRole.length == 1) && (
                        <Form.Item
                            name="associatedTaskGroup"
                            initialValue={JSON.stringify({
                                roleDetail: selectedRole[0]?.roleDetail,
                                assignedByTaskGroupUrn: selectedRole[0]?.parentTaskGroup,
                            })}
                            hidden
                        >
                            <Input type="hidden" />
                        </Form.Item>
                    )}

                    {/* Action buttons  */}
                </Form>
            </ApproveModal>
        </>
    );
};

ProductApprovalActionModal.defaultProps = { hidden: false };
