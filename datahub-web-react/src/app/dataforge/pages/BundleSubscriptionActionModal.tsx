import React, { useState, useEffect } from 'react';
import { Modal, Input, message, Checkbox } from 'antd';
import './TerminationModal.less';
import { useUpdateDfSubscriptionBundleMutation } from '../../../graphql/dfSubscription.generated';
import {
    DfSubscriptionUpdateInput,
} from '../../../types.generated';
import { SubscriptionStatus } from '../shared';
import { StyledText } from '@app/govern/structuredProperties/styledComponents';
import { NewStyledButton } from '@app/shared/styleUtils';

type BundleSubscriptionActionModalProps = {
    subscriptionData: any;
    modalTitle: string;
    type: string;
    modalOkText: string;
    modalCancelText: string;
    modalVisible?: boolean;
    onModalSubmit?: () => any;
};

export const BundleSubscriptionActionModal = ({
    subscriptionData,
    modalTitle,
    type,
    modalOkText,
    modalCancelText,
    modalVisible,
    onModalSubmit,
}: BundleSubscriptionActionModalProps) => {
    const [isModalVisible, setIsModalVisible] = useState(modalVisible);
    const [uniqueProducts, setUniqueProducts] = useState<any>(null);
    const [selectedCancelSubscription, setSelectedCancelSubscription] = useState([]);
    const [cancelationReason, setCancelationReason] = useState('');
    const dataProductNameSet = new Set();
    const uniqueTableData: any = [];
    const [updateDfSubscriptionBundle] = useUpdateDfSubscriptionBundleMutation();

    useEffect(() => {
        setIsModalVisible(isModalVisible);
    }, [isModalVisible]);

    useEffect(() => {
        subscriptionData?.forEach((sub, index) => {
            const rowData = {
                key: index,
                productUrn: sub?.product?.urn,
                subscriptionUrn: sub?.urn,
                dataProductName: `${sub?.productName} ${sub?.productVersion}`,
                platformInstance: sub?.platformInstance,
                isPendingOrActive:
                    sub?.rawSubscription?.dfSubscriptionMVP?.status === SubscriptionStatus.Active ||
                    sub?.rawSubscription?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval ||
                    sub?.rawSubscription?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing,
            };
            const unqiueKey = sub?.productName + sub?.platformInstance;
            if (!dataProductNameSet.has(unqiueKey)) {
                dataProductNameSet.add(unqiueKey);
                uniqueTableData.push(rowData);
            }
        });
        setUniqueProducts(uniqueTableData);
    }, [subscriptionData]);

    const handleMultipleCheckboxChange = (checkedValues) => {
        setSelectedCancelSubscription(checkedValues);
    };

    const updateSubscriptionBundle = async () => {
            if (!selectedCancelSubscription || selectedCancelSubscription.length === 0) {
                message.warning('Please select at least one subscription to cancel.');
                return;
            }
    
            const dfSubscriptionUpdateInputs = selectedCancelSubscription.map((cancelSubUrn) => {
                const subscription = subscriptionData?.find(
                    (subscription) => subscription?.urn === cancelSubUrn,
                );
    
                return {
                    name: subscription?.name || '',
                    relatedSubscriptionUrn: cancelSubUrn,
                    mvpUpdate: {
                        urn: cancelSubUrn,
                        readyForApproval: true,
                        cancelSubscription: true,
                        terminationReason: cancelationReason || '',
                    },
                } as DfSubscriptionUpdateInput;
            });
    
            updateDfSubscriptionBundle({
                variables: {
                    urn: subscriptionData[0]?.bundleUrn as string,
                    dfSubscriptionUpdateInputs,
                },
            })
                .then(({ errors }) => {
                    if (!errors) {
                        message.success('Subscription(s) canceled!').then(() => {
                            onModalSubmit?.();
                        });
                    }
                })
                .catch((e) => {
                    message.destroy();
                    message.error({
                        content: `Failed to cancel subscription: \n ${e.message || ''}`,
                        duration: 3,
                    });
                });
    };

    const cancelSelectedSubscriptions = async () => {
        if (selectedCancelSubscription?.length > 0 && cancelationReason) {
            setIsModalVisible(false);
            await updateSubscriptionBundle();
            setSelectedCancelSubscription([]);
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please select at least one Data Product and add cancellation reason',
                duration: 3,
            });
        }
    };

    return (
        <>
            <Modal
                title={modalTitle || "Access Cancellation"}
                open={isModalVisible}
                keyboard
                closable
                onCancel={() => {
                    setUniqueProducts(null);
                    setCancelationReason('');
                    setIsModalVisible(false);
                    setSelectedCancelSubscription([]);
                }}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary={false}
                            id="access-cancellation-dont-cancel"
                            baseColor="#0066F5"
                            key="proceed"
                            onClick={() => {
                                setIsModalVisible(false);
                                setSelectedCancelSubscription([]);
                            }}
                        >
                            {modalCancelText || 'Don\'t Cancel'}
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            id="access-cancellation-proceed"
                            baseColor="#cf1322"
                            key="proceed"
                            onClick={() => {
                                cancelSelectedSubscriptions();
                            }}
                        >
                            {modalOkText || 'Cancel Access'}
                        </NewStyledButton>
                    </div>
                }
                className="ongoing-bundled-subscription-cancel-modal"
            >
                <div>
                    <StyledText>
                        You can cancel current access to a Data Product if it's no longer necessary.
                        Upon cancellation, users in the Access Group assigned a viewer role will no
                        longer have access to the data.
                    </StyledText>
                    <br />
                    <p>Select Data Product(s) for cancellation</p>
                    <StyledText>
                        <Checkbox.Group
                            onChange={handleMultipleCheckboxChange}
                            value={selectedCancelSubscription}
                        >
                            {uniqueProducts
                                ?.filter((prod) => prod?.isPendingOrActive)
                                ?.map((product) => (
                                    <>
                                        <Checkbox value={product?.subscriptionUrn}>
                                            {product?.dataProductName} - {product?.platformInstance}
                                        </Checkbox>
                                        <br />
                                    </>
                                ))}
                        </Checkbox.Group>
                    </StyledText>
                    <br />
                    <p>Cancellation reason:</p>
                    <Input.TextArea
                        value={cancelationReason}
                        className="reason-input"
                        placeholder="Enter the reason here"
                        onChange={(e) => {
                            setCancelationReason(e.target.value);
                        }}
                    />
                    <br />
                    <br />
                    <StyledText>
                        Cancelling this access could impact the subscriber's production systems. Please
                        ensure that appropriate change control mitigation actions are implemented.
                    </StyledText>
                </div>
            </Modal>
        </>
    );
};

BundleSubscriptionActionModal.defaultProps = { hidden: false };
