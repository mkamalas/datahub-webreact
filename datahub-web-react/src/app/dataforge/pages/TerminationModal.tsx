import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, message } from 'antd';
import { formInputRules } from '../subscriptions/SubscriptionContext';
import './TerminationModal.less';
import { useUpdateDfSubscriptionBundleMutation, useGetDfSubscriptionQuery, GetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import {
    DfSubscriptionMvpRefreshInterval,
    DfSubscription,
    DfSubscriptionUpdateInput,
    DfSubscriptionBundle
} from '../../../types.generated';
import { SubscriptionStatus, findLatestTaskGroup } from '../shared';
import moment from 'moment';
import { useCancelSubscriptionRequestMutation } from '../../../graphql/mutations.generated';

type TerminationModalProps = {
    modalTitle: string;
    type: string;
    modalOkText: string;
    modalCancelText: string;
    modalVisible?: boolean;
    hidden?: boolean;
    subscription: DfSubscription;
    onModalSubmit?: () => any;
    onModalCancel?: () => any;
};

export const TerminationModal = ({
    modalTitle,
    type,
    modalOkText,
    modalCancelText,
    modalVisible,
    hidden,
    subscription,
    onModalSubmit,
    onModalCancel,
}: TerminationModalProps) => {
    const [isModalVisible, setIsModalVisible] = useState(modalVisible);
    const [reasonLabel, setReasonLabel] = useState('');
    const [action, setAction] = useState('');
    const [subscriptionStatus, setSubscriptionStatus] = useState('');
    const [form] = Form.useForm();
    const [updatedSubscription, setUpdatedSubscription] = useState({} as DfSubscription);

    const platform =
        subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.platform?.properties?.displayName ||
        subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
        '';

    const instance =
        subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId || '';

    const platformInstance = platform && instance
        ? `${platform} - ${instance}`
        : platform || instance || '';


    const { loading, error, data } = useGetDfSubscriptionQuery({
        variables: { urn: subscription?.urn || '' },
        skip:
            subscription?.urn === undefined ||
            (subscription?.dfSubscriptionMVP?.dataProductModality?.datasets || []).length > 0,
    });
    const [bundleUrn, setBundleUrn] = useState<string | undefined>(undefined);
    useEffect(() => {
        if (!loading && !error) {
            const sub = data?.dfSubscription as DfSubscription;
            setUpdatedSubscription(sub);
            const relationships = data?.dfSubscription?.bundle?.relationships;
            if (relationships?.length) {
                const matchingRelationship = relationships.find(
                    (rel) =>
                        rel.direction === "INCOMING" &&
                        rel.entity?.__typename=== "DFSubscriptionBundle"
                );
                const urn = (matchingRelationship?.entity as DfSubscriptionBundle)?.urn;
                setBundleUrn(urn);
            }
        }
    }, [loading, error, data]);

    let modalBodyBottom = '';
    const getModalBody = () => {
        let actionTaken: string;
        let actionTakenGerund: string;
        let subscriptionName: string;
        if (loading || error) {
            return <></>;
        }
        const sub = updatedSubscription || subscription;
        if (subscriptionStatus?.toString().length === 0 && sub?.dfSubscriptionMVP?.status) {
            setSubscriptionStatus(sub?.dfSubscriptionMVP?.status.toString());
        }
        subscriptionName = sub?.name;
        const dataProductName = sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct.name;
        let reasonLabelClass = '';
        if (type.toLowerCase() === 'cancel') {
            actionTaken = 'cancelled';
            actionTakenGerund = 'Cancelling';
            reasonLabelClass = 'reason-label-terminate';
            if (!reasonLabel) {
                setReasonLabel('Cancellation reason:');
            }
            if (!action) {
                setAction('cancel');
            }
        } else if (type.toLowerCase() === 'cancel-upgrade'){
            actionTaken = 'cancelled';
            actionTakenGerund = 'Cancelling';
            if (!reasonLabel) {
                setReasonLabel('Upgrade cancelled reason:');
            }
            if (!action) {
                setAction('cancel');
            }
        } else if (type.toLowerCase() === 'cancel-extension'){
            actionTaken = 'cancelled';
            actionTakenGerund = 'Cancelling';
            if (!reasonLabel) {
                setReasonLabel('Extension cancelled reason:');
            }
            if (!action) {
                setAction('cancel');
            }
        }
        else {
            actionTaken = 'revoked';
            reasonLabelClass = 'reason-label-terminate';
            actionTakenGerund = 'Revoking';
            if (!reasonLabel) {
                setReasonLabel('Revocation reason.');
            }
            if (!action) {
                setAction('revoke');
            }
        }
        let modalTextLine1 = '';
        let modalTextLine2 = '';
        switch (subscriptionStatus) {
            case SubscriptionStatus.PendingApproval:
                modalTextLine2 = `This subscription ${subscriptionName} for platform instance ${platformInstance} to ${dataProductName} will be ${actionTaken} & all subscribers will no longer have access effective immediately.`;
                modalBodyBottom = `${actionTakenGerund} this subscription could impact subscriber's production system. Please ensure that appropriate change control mitigation actions are implemented.`;
                break;
            case SubscriptionStatus.Active:
                if (type.toLowerCase() === 'cancel-upgrade'){
                    modalTextLine2 = `Are you sure you want to cancel this upgrade for this ${subscriptionName}?`;
                    modalBodyBottom = `You will not get access to ${dataProductName} version v1.1.`
                } else if (type.toLowerCase() === 'cancel-extension'){
                    modalTextLine2 = `Are you sure you want to cancel the extension for this ${subscriptionName}?`;
                    modalBodyBottom = `This subscription will expire on ${moment(sub?.dfSubscriptionMVP?.endDate).format('MM/DD/YY').toString()}.`;
                } else {
                    modalTextLine2 = `This subscription ${subscriptionName} for platform instance ${platformInstance} to ${dataProductName} will be ${actionTaken} & all subscribers will no longer have access effective immediately.`;
                    modalBodyBottom = `${actionTakenGerund} this subscription could impact subscriber's production system. Please ensure that appropriate change control mitigation actions are implemented.`;
                }
                break;
            case SubscriptionStatus.Expired:
                modalTextLine2 = `Are you sure you want to cancel this extension for this ${subscriptionName}?`;
                modalBodyBottom = `This subscription will expire on ${moment(sub?.dfSubscriptionMVP?.endDate).format('MM/DD/YY').toString()}.`;
                break;
            case SubscriptionStatus.Editing:
                modalTextLine1 = 'Your subscription to this data product will not be submitted.';
                subscriptionName = '';
                break;
            default:
                modalTextLine1 = '';
                modalTextLine2 = '';
                break;
        }

        return (
            <p>
                <p className="modal-text">
                    {modalTextLine1}
                    {modalTextLine2}
                </p>
                <p className={reasonLabelClass}>{reasonLabel}</p>
            </p>
        );
    };

    useEffect(() => {
        setIsModalVisible(isModalVisible);
    }, [isModalVisible]);

    const [updateSub] = useUpdateDfSubscriptionBundleMutation();
    const [cancelSubscriptionRequest] = useCancelSubscriptionRequestMutation();

    const updateSubscription = async (values, reason) => {
        message.loading({ content: 'Submitting...' });
        let actionType = '';
        if (type.toLowerCase() == 'cancel'){
            actionType = 'Cancellation'; 
        } else if (type.toLowerCase() =='cancel-extension') {
            actionType = 'Extension Cancellation'; 
        } else if (type.toLowerCase() == 'cancel-upgrade') {
            actionType = 'Upgrade Cancellation'; 
        } else {
            actionType = 'Revocation';
        }
        try {
            if (type.toLowerCase() === 'cancel-upgrade' || type.toLowerCase() === 'cancel-extension') {
                await cancelSubscriptionRequest({
                    variables: {
                        input: {
                            reason: reason !== undefined ? reason : '',
                            rootTaskGroupUrn: findLatestTaskGroup((values as GetDfSubscriptionQuery['dfSubscription'])?.approvals?.taskGroups)?.urn,
                            subscriptionUrn: values.urn,
                            taskGroupType: findLatestTaskGroup((values as GetDfSubscriptionQuery['dfSubscription'])?.approvals?.taskGroups)?.info?.taskGroupType,
                        }
                    }
                }).then(() => {
                    message.destroy();
                    message.success({ content: `Subscription ${actionType} is complete!`, duration: 2 }).then(() => {
                        onModalSubmit?.();
                    });
                });
            } else {
                const dfSubscriptionUpdateInputs: DfSubscriptionUpdateInput[] = [
                    {
                        name: subscription?.name || '',
                        mvpUpdate: {
                            urn: subscription?.urn,
                            startDate: subscription?.subscriptionData?.dfSubscriptionMVP?.startDate || 0,
                            endDate: subscription?.subscriptionData?.dfSubscriptionMVP?.endDate || 0,
                            refresh: {
                                interval:
                                    subscription?.subscriptionData?.dfSubscriptionMVP?.refresh?.interval ||
                                    DfSubscriptionMvpRefreshInterval.Never,
                                day: 0,
                                time: 0,
                            },
                            readyForApproval: subscription?.subscriptionData?.dfSubscriptionMVP?.readyForApproval || false,
                            dataProductModality: {
                                dataProduct: subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn,
                                platformInstance: {
                                    platform: subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.platform?.urn || '',
                                    instance: subscription?.subscriptionData?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn || '',
                                },
                            },
                            groupPrefix: subscription?.subscriptionData?.dfSubscriptionMVP?.groupPrefix,
                            revokeSubscription: type.toLowerCase() === 'revoke',
                            terminationReason: reason !== undefined ? reason : '',
                        },
                        hcdpIdentityUrn: subscription.hcdpIdentity?.urn || '',
                    }
                ];
                if (bundleUrn) {
                    await updateSub({
                        variables: {
                            urn: bundleUrn,
                            dfSubscriptionUpdateInputs
                        },
                    }).then(() => {
                        message.destroy();
                        message.success({ content: `Subscription ${actionType} is complete!`, duration: 2 }).then(() => {
                            onModalSubmit?.();
                        });
                    })
                }
            };
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Subscription ${actionType} failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    const handleModalSubmit = async (values) => {
        updateSubscription(updatedSubscription || subscription, values?.reason);
        setIsModalVisible(false);
    };

    const handleModalCancel = () => {
        setIsModalVisible(false);
        form.resetFields();
        onModalCancel?.();
    };

    if (hidden) {
        if (isModalVisible === true) {
            setIsModalVisible(false);
        }
        return <></>;
    }

    const requiredRule = () => {
        if (subscriptionStatus !== SubscriptionStatus.Editing) {
            return type.toLowerCase() === 'cancel' || 'cancel-upgrade' || 'cancel-extension' ? formInputRules.cancelReason : formInputRules.revokationReason;
        }
        return undefined;
    };
    return (
        <>
            {!loading && !error && (
                <Modal
                    title={modalTitle}
                    okText={modalOkText}
                    cancelText={modalCancelText}
                    className="termination-modal"
                    onCancel={() => handleModalCancel()}
                    visible={isModalVisible}
                    onOk={form.submit}
                >
                    <p>{getModalBody()}</p>
                    <Form form={form} onFinish={handleModalSubmit}>
                        <Form.Item
                            name="reason"
                            required={subscriptionStatus !== SubscriptionStatus.Editing}
                            rules={requiredRule()}
                        >
                            <Input.TextArea className="reason-input" placeholder="Enter the reason here" />
                        </Form.Item>
                    </Form>
                    <p className="modal-text">{modalBodyBottom}</p>
                </Modal>
            )}
        </>
    );
};

TerminationModal.defaultProps = { hidden: false };
