import { ExclamationCircleOutlined } from '@ant-design/icons';
import { Input, Modal, message } from 'antd';
import React, { useEffect } from 'react';
import styled from 'styled-components';



import { NewStyledButton } from '@app/shared/styleUtils';



import { useCancelSubscriptionRequestMutation } from '@graphql/mutations.generated';
import { SubscriptionStatus, TaskGroupDecision, TaskGroupType } from '@types';





type BundleUpgradeExtendCancelModalProps = {
    bundleData: any;
    modalVisible: boolean;
    setModalVisible: (visible: boolean) => void;
    refetch: () => Promise<any>;
    type: string;
};

export const BundleUpgradeExtendCancelModal = ({
    bundleData,
    modalVisible,
    setModalVisible,
    type,
    refetch,
}: BundleUpgradeExtendCancelModalProps) => {
    
    const ListWithBullets = styled.ul`
        list-style-type: disc;
        padding-left: 22px;
        li::before {
            font-weight: bold;
            margin-right: 6px;
            color: inherit;
        }
    `;

    const StyledText = styled.div`
        color: var(--character-primary-85, rgba(0, 0, 0, 0.85));
        font-family: 'Enterprise Sans VF';
        font-size: 14px;
        font-style: normal;
        font-weight: 400;
        line-height: 22px; /* 157.143% */
        padding-bottom: 8px;
    `;

    const bundleName = bundleData?.info?.name || '';
    useEffect(() => {
            const uniqueTableData: any = [];
            const dataProductNameSet = new Set();
            bundleData?.info?.associatedSubscriptions?.forEach((result, index) => {
                const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
                const platform =
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                    '';
                const instance =
                    result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platform.properties?.displayName ||
                    result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                    '';
                const rowData = {
                    key: index,
                    productUrn: product?.urn,
                    subscriptionUrn: result?.urn,
                    isExtension:
                        result?.dfSubscriptionExtensions?.extensions?.some(
                            (ext) => ext?.status === 'PENDING_APPROVAL',
                        ) || false,
                    isUpgrade:
                        result?.dfSubscriptionUpgrades?.upgrades?.some((upg) => upg?.status === 'PENDING_APPROVAL') ||
                        false,
                    isExtendFromUpgrade: result?.dfSubscriptionUpgrades?.upgrades?.some(
                        (upg) =>
                            ((upg?.accomplishments?.trim()?.length ?? 0) > 0 &&
                                (upg?.extensionDescription?.trim()?.length ?? 0) > 0 &&
                                (upg?.risksAssociated?.trim()?.length ?? 0) > 0) ||
                            false,
                    ),
                    dataProductName: `${product?.name} ${product?.properties?.productVersion}`,
                    platformInstance: `${platform} - ${instance}`,
                    isPendingOrActive:
                        result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active ||
                        result?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval ||
                        result?.dfSubscriptionMVP?.status === SubscriptionStatus.Editing,
                };
                const unqiueKey = rowData?.dataProductName + rowData?.platformInstance;
                if (!dataProductNameSet.has(unqiueKey)) {
                    dataProductNameSet.add(unqiueKey);
                    uniqueTableData.push(rowData);
                }
            });
            setUniqueProducts(uniqueTableData);
        }, [bundleData]);

    const [cancelUpgradeDfSubscriptionBundle] = useCancelSubscriptionRequestMutation();
    const [cancelationReason, setCancelationReason] = React.useState('');
    const [uniqueProducts, setUniqueProducts] = React.useState<any>(null);

    const upgradeTaskGroup = bundleData?.taskGroups?.relationships
                ?.filter((taskGroupBundle) => (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeRequest ||
                                             taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) && 
                                             taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
                ?.slice(-1)[0]?.entity?.urn;
    const upgradeExtensionTaskGroup = bundleData?.taskGroups?.relationships
        ?.filter((taskGroupBundle) => (taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionUpgradeExtensionRequest) &&
            taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
        ?.slice(-1)[0]?.entity?.urn;
    const extensionTaskGroup = bundleData?.taskGroups?.relationships
            ?.filter((taskGroupBundle) => taskGroupBundle?.entity?.info?.taskGroupType === TaskGroupType.SubscriptionExtensionRequest &&
                                            taskGroupBundle?.entity?.info?.decision === TaskGroupDecision.Pending)
            ?.slice(-1)[0]?.entity?.urn;
    

    const cancelUpgradeSubscriptionBundle = async () => {
        cancelUpgradeDfSubscriptionBundle({
            variables: {
                input: {
                    reason: cancelationReason || '',
                    rootTaskGroupUrn: upgradeTaskGroup,
                    subscriptionUrn: '',
                    taskGroupType: 'SUBSCRIPTION_UPGRADE_REQUEST',
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Subscription(s) canceled!');
                    refetch();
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

    const cancelUpgradeSelectedSubscriptions = async () => {
        if (cancelationReason) {
            setModalVisible(false);
            await cancelUpgradeSubscriptionBundle();
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please add upgrade cancellation reason',
                duration: 3,
            });
        }
    };

    const [cancelExtensionDfSubscriptionBundle] = useCancelSubscriptionRequestMutation();

    const cancelExtensionSubscriptionBundle = async () => {
        cancelExtensionDfSubscriptionBundle({
            variables: {
                input: {
                    reason: cancelationReason || '',
                    rootTaskGroupUrn: extensionTaskGroup,
                    subscriptionUrn: '',
                    taskGroupType: 'SUBSCRIPTION_EXTENSION_REQUEST',
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success('Subscription(s) canceled!');
                    refetch();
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

    const cancelExtensionSelectedSubscriptions = async () => {
        if (cancelationReason) {
            setModalVisible(false);
            await cancelExtensionSubscriptionBundle();
            setCancelationReason('');
        } else {
            message.error({
                content: 'Please add extension cancellation reason',
                duration: 3,
            });
        }
    };
    
    return (
        <>
            { type == "cancel-upgrade" && <Modal
                title={
                    <span style={{ display: 'flex', alignItems: 'center', paddingTop: 20 }}>
                        <ExclamationCircleOutlined style={{ color: '#faad14', marginRight: 8, fontSize: 22 }} />
                        Cancel upgrade
                    </span>
                }
                className="ongoing-bundled-subscription-cancel-modal"
                open={modalVisible}
                keyboard
                closable
                onCancel={() => {
                    setModalVisible(false);
                    setCancelationReason('');
                }}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary={false}
                            id="cancel-upgrade-dont-cancel"
                            baseColor="#0066F5"
                            key="proceed"
                            onClick={() => {
                                setModalVisible(false);
                                setCancelationReason('');
                            }}
                        >
                            Don't cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            id="cancel-upgrade-proceed"
                            baseColor="#cf1322"
                            key="proceed"
                            onClick={() => {
                                cancelUpgradeSelectedSubscriptions();
                            }}
                        >
                            Cancel Upgrade
                        </NewStyledButton>
                    </div>
                }
            >
                <div style={{ paddingLeft: 30 }}>
                    <StyledText>
                        Do you want to proceed with canceling the upgrade request for the selected data product(s) in
                        the
                        <b> {bundleName}</b> subscription?
                    </StyledText>
                    <StyledText>
                        <StyledText>
                            <ListWithBullets>
                                {uniqueProducts
                                    ?.filter((product) => product.isUpgrade)
                                    .map((product) => (
                                        <li key={product?.subscriptionUrn}>
                                            {product?.dataProductName} - {product?.platformInstance}
                                        </li>
                                    ))}
                            </ListWithBullets>
                        </StyledText>
                        {upgradeExtensionTaskGroup && (
                            <>
                                NOTE: If your upgrade qualified for automatic approval, this cancellation does not
                                affect that approval.
                                <br />
                                <br />
                                This will also cancel the extension request for the selected data product(s).
                                <br />
                                <br />
                                <ListWithBullets>
                                    {uniqueProducts
                                        ?.filter((product) => product.isExtendFromUpgrade || product.isExtension)
                                        .map((product) => (
                                            <li key={product?.subscriptionUrn}>
                                                {product?.dataProductName} - {product?.platformInstance}
                                            </li>
                                        ))}
                                </ListWithBullets>
                            </>
                        )}
                    </StyledText>
                    <p>Upgrade cancellation reason:</p>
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
                        Your access group will continue to have access to the older version of these data product(s).
                    </StyledText>
                </div>
            </Modal> }
            { type == "cancel-extension" && <Modal
                title="Cancel extension"
                open={modalVisible}
                keyboard
                closable
                onCancel={() => {
                    setModalVisible(false);
                    setCancelationReason('');
                }}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary={false}
                            id="cancel-extension-dont-cancel"
                            baseColor="#0066F5"
                            key="proceed"
                            onClick={() => {
                                setModalVisible(false);
                                setCancelationReason('');
                            }}
                        >
                            Don't Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            id="cancel-extension-proceed"
                            baseColor="#cf1322"
                            key="proceed"
                            onClick={() => {
                                cancelExtensionSelectedSubscriptions();
                            }}
                        >
                            Cancel Extension
                        </NewStyledButton>
                    </div>
                }
                className="ongoing-bundled-subscription-cancel-modal"
            >
                <div>
                    <StyledText>
                        Do you want to proceed with canceling the extension request for the selected data product(s) in the <b>{bundleName}</b> subscription?
                    </StyledText>
                    <br />
                    <p>Data Product(s) for cancellation</p>
                    <StyledText>
                        <ul>
                            {uniqueProducts
                                ?.filter((product) => product.isExtension)
                                .map((product) => (
                                    <li key={product?.subscriptionUrn}>
                                        {product?.dataProductName} - {product?.platformInstance}
                                    </li>
                                ))}
                        </ul>
                    </StyledText>
                    <br />
                    <p>Extension cancellation reason:</p>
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
                        Your access group will lose access to these data products when the subscription expires.
                    </StyledText>
                </div>
            </Modal>}
        </>
    );
};