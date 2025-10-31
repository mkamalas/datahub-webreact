import { useGetDfSubscriptionBundleQuery, useUpdateDfSubscriptionBundleUpgradeExtendMutation } from '@src/graphql/dfSubscriptionBundle.generated';
import { addAdditionInputs, addBundledSubscriptionInput, BundledSubscription, BundledSubscriptionContext, useEditedBundledSubscription, validateBundledSubscription } from '@src/providers/BundledSubscriptionContext';
import { DfSubscriptionBundle, EntityType, SubscriptionExtensionStatus, SubscriptionStatus, SubscriptionUpgradeStatus, TaskGroupType } from '@src/types.generated';
import { Divider, message, Modal, Tabs } from 'antd';
import { useMemo, useState } from 'react';
import { useHistory, useParams } from 'react-router';
import styled from 'styled-components/macro';
import { NewStyledButton } from '../../shared/styleUtils';
import ActionForm from './ActionForm';
import ActionReview from './ActionReview';
import moment from 'moment';
import { useUpdateDfSubscriptionBundleMutation } from '@src/graphql/dfSubscription.generated';
import { useGetUserCart } from '../useGetUserCart';
import { prepareProductsResultForCartData } from '../shared';
import { useGetSearchResultsForMultipleQuery } from '@src/graphql/search.generated';

const SidebarHeader = styled.div`
    display: flex;
    align-items: center;
    padding-left: 24px;
    height: 47px;
    border-bottom: px solid ${(props) => props.theme.styles['border-color-base']};
    white-space: nowrap;
`;

const FlowTitleContainer = styled.div`
    color: var(--character-primary-85, rgba(0, 0, 0, 0.85));
    /* H3/medium */
    font-family: 'Enterprise Sans VF';
    font-size: 24px;
    font-style: normal;
    font-weight: 500;
    line-height: 32px;
`;

const SubscriptionBundleActionForm = () => {
    // Extracting info from params
    const { urn } = useParams<{ urn: string }>();
    const { action } = useParams<{ action: string }>();
    const { rootTaskGroupUrn } = useParams<{ rootTaskGroupUrn: string }>();

    const history = useHistory();
       const {
           dataCart,
           updateDataCart,
       } = useGetUserCart();

    let scenario: string;
    switch (action) {
        case 'extend': // extend expired subscription (bundledType)
            scenario = 'Extension';
            break;
        case 'upgrade': // upgrading subscription (bundledType)
            scenario = 'Upgrade';
            break;
        case 'add': // Adding data products to subscription (bundledType)
            scenario = 'Addition';
            break;
        default:
            scenario = '';
            break;
    }

    let formTitle: string = `Subscription ${scenario} Form`;
    let firstTabTitle: string = `${scenario} Details`;

    const { tab } = useParams<{ tab: string }>();
    const [activeTab, setActiveTab] = useState(tab || 'form-items');
    const onTabChange = (tabId) => {
        setActiveTab(tabId);
    };

    const formatExtensionProducts = (product) => {
        return JSON.stringify({
            productUrn: product?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn || '',
            productVersion: product?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion|| '',
            name: product?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name || '',
            platform: product?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
            product?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
            '',
            instance: product?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
            product?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
            '',
            startDate: moment(product?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY') ,
            endDate: moment(product?.dfSubscriptionMVP?.endDate).format('MM/DD/YYYY'),
            subscriptionUrn: product?.urn || '',
        })
    }

    const formatUpgradeProducts = (upgrade, product) => {
        return JSON.stringify({
            productUrn: upgrade?.dataProduct?.urn || '',
            productVersion: upgrade?.dataProduct?.properties?.productVersion|| '',
            name: upgrade?.dataProduct?.name || '',
            platform: product?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
            product?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
            '',
            instance: product?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
            product?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
            '',
            startDate: product?.dfSubscriptionMVP?.startDate ,
            endDate: product?.dfSubscriptionMVP?.endDate,
            subscriptionUrn: product?.urn || '',
            status: upgrade?.status || '',
        })
    }

    const handleExitAction = () => {
        // ToDo: Try Catch logic as per the scenario
        console.log('submitting form for scenario:', scenario);
    };

    const [updateBundled] = useUpdateDfSubscriptionBundleUpgradeExtendMutation();
    const [updateSub] = useUpdateDfSubscriptionBundleMutation();
    const handleSubmit = async (modifiedChanges) => {
        try {
            if (scenario === 'Addition') {
                const { data: subData } = await updateSub({
                    variables: {
                        urn,
                        dfSubscriptionUpdateInputs: addAdditionInputs(modifiedChanges),
                    },
                });
                const updatedSubscriptionBundle = subData?.updateDfSubscriptionBundle?.dfSubscriptionBundle;
                const dfSubscriptionBundleUrn = updatedSubscriptionBundle?.urn || '';
                const attachmentError = subData?.updateDfSubscriptionBundle?.attachmentError || '';
                if (
                    attachmentError?.length > 0 ||
                    !dfSubscriptionBundleUrn?.startsWith('urn:li:dfSubscriptionBundle:')
                ) {
                    message.error({
                        content:
                            'Catalog is experiencing errors while creating this subscription. Please reach out to Catalog Support for assistance',
                        duration: 5,
                    });
                } else {
                    message.success({ content: 'Subscription request saved!', duration: 5 }).then(() => {
                        // remove the product from the cart
                        if (dataCart) {
                            const updatedCartData = dataCart?.filter(
                                (item) => !changes?.additionFormProducts?.some((product) => product?.key === item?.key),
                            );
                            updateDataCart('', updatedCartData);
                            localStorage.setItem('cart', JSON.stringify(updatedCartData));
                        }
                    });
                    history.push('/data-forge/datasets/mySubscriptions', { success: true });
                }
            } else {
                const { data } = await updateBundled({
                    variables: {
                        urn,
                        input: addBundledSubscriptionInput(modifiedChanges, rootTaskGroupUrn, scenario),
                    },
                });
                if (data) {
                    message.success('Subscription bundle updated successfully.');
                    history.push('/data-forge/datasets/mySubscriptions');
                } else {
                    message.error('Failed to update subscription bundle.');
                }
            }
        } catch (error) {
            console.error('Error updating subscription bundle:', error);
            message.error('An error occurred while updating the subscription bundle.');
        }
    };
    
    const validateSubmit = (modifiedChanges) => {
        const isExtension = modifiedChanges?.extendAccessTimeline?.toString() === 'true';
        const extensionErrors = isExtension ? validateBundledSubscription(modifiedChanges, 1) : [];
        switch (scenario) {
            case 'Extension':
                return validateBundledSubscription(modifiedChanges,1)?.length === 0;
            case 'Upgrade': {
                const upgradeErrors = validateBundledSubscription(modifiedChanges, 2);

                if (!isExtension && upgradeErrors?.length > 0) return false;
                if ((isExtension && extensionErrors?.length > 0) || upgradeErrors?.length > 0) return false;

                return true;
            }
            case 'Addition': {
                const additionErrors = validateBundledSubscription(modifiedChanges, 3);

                if (!isExtension && additionErrors.length > 0) return false;
                if ((isExtension && extensionErrors.length > 0) || additionErrors.length > 0) return false;

                return true;
            }
            default:
                return true;
        }
    };
    
    const onSubmit = async (values) => {
        if (changes?.isFormAttested && validateSubmit(values) ) {
            Modal.confirm({
                title: `Are you sure you want to submit this request?`,
                okText: 'Yes',
                cancelText: 'No',
                closable: true,
                onOk() {
                    handleSubmit(values);
                    message.loading({ content: 'Updating...', duration: 6 });
                },
                onCancel() {
                    message.error({ content: 'Subscription not updated!', duration: 3 });
                },
            });
        } else {
            Modal.confirm({
                title: `This request cannot be submitted until all required fields are complete.`,        
                okText: 'Ok',
                closable: true,
                onCancel() {
                    message.error({ content: 'Subscription not updated!', duration: 3 });
                },
            });
        }
    };
    const { loading, error, data, refetch } = useGetDfSubscriptionBundleQuery({
        variables: { urn },
        skip: !urn,
    });

    const [changes, setChanges] = useState<Partial<BundledSubscription>>({});
    const allProductUrns: string[] =
        data?.dfSubscriptionBundle?.info?.associatedSubscriptions
            ?.map((sub) => sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn)
            ?.filter((urn): urn is string => !!urn) || [];
    const { data: allDataProducts } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: [EntityType.DataProduct],
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: allProductUrns,
                            },
                        ],
                    },
                ],
            },
        },
        skip: !allProductUrns || allProductUrns?.length === 0,
    });

    function extractAttachmentsUpgradeExtension(items) {
        let attachments: any[] = [];

        items?.sort((a, b) => {
            const statusOrder = {
                'PENDING_APPROVAL': 1,
                'APPROVED': 2,
                'AUTO_APPROVED': 3,
                'APPROVAL_DENIED': 4,
                'CANCELLED': 5,
            };
            return (statusOrder[a?.status] || 99) - (statusOrder[b?.status] || 99);
        });

        const firstWithAttachments = items?.find((item) => (item?.attachments?.length ?? 0) > 0);
        attachments = firstWithAttachments?.attachments ? [...firstWithAttachments.attachments] : [];

        return attachments;
    }

    function extractAttachmentsAddition(subscriptions, rootTaskGroupUrn) {
        let attachments: any[] = [];

        const initialSubs = subscriptions?.filter((sub) => sub?.approvals?.taskGroups?.some(
                (taskGroup) => taskGroup?.info?.rootTaskGroup?.info?.taskGroupType === TaskGroupType.SubscriptionBundleModification && taskGroup?.info?.rootTaskGroup?.urn === rootTaskGroupUrn
            ));
        
            initialSubs?.sort((a, b) => {
                const statusOrder = {
                    'PENDING_APPROVAL': 1,
                    'ACTIVE': 2,
                    'CANCELLED': 3,
                    'APPROVAL_DENIED': 4,
                    'REVOKED': 5,
                    'EXPIRED': 6,
                };
                return (statusOrder[a?.dfSubscriptionMVP?.status] || 99) - (statusOrder[b?.dfSubscriptionMVP?.status] || 99);
            });
        
            const firstWithAttachments = initialSubs?.find((sub) => (sub?.attachments?.length ?? 0) > 0);
            attachments = firstWithAttachments?.attachments ? [...firstWithAttachments.attachments] : [];
            
            return attachments; 

    }
    const originalBundledSubscription = useMemo<BundledSubscription | undefined>(() => {
        if (loading || !data?.dfSubscriptionBundle) {
            return undefined;
        }
        // if associated subs exist, find where there is a pending extension or upgrade 
        if (data?.dfSubscriptionBundle) {
            const associatedSubs = data?.dfSubscriptionBundle?.info?.associatedSubscriptions || [];
            let extensionToUse: any = {};
            let upgradeToUse: any = {};
            let extensionProducts: any = [];
            let upgradeProducts: any = [];
            const cartDataMap = new Map();
            let formAttachments: any = [];

            associatedSubs?.map((sub) => {
                // find the first subscription that has a pending extension or upgrade
                const extension = sub.dfSubscriptionExtensions?.extensions?.find((ext) => ext?.taskGroup?.info?.parentTaskGroup?.urn === rootTaskGroupUrn && (ext?.status === SubscriptionExtensionStatus.PendingApproval));
                const upgrade = sub.dfSubscriptionUpgrades?.upgrades?.find((upg) => upg?.taskGroup?.info?.parentTaskGroup?.urn === rootTaskGroupUrn && (upg?.status === SubscriptionUpgradeStatus.PendingApproval || upg?.status === SubscriptionUpgradeStatus.AutoApproved));

                if (extension){

                    if( formAttachments.length === 0 ) {
                        const exts = associatedSubs?.map((sub) =>
                            sub?.dfSubscriptionExtensions?.extensions?.find(
                                (ext) =>
                                    ext?.taskGroup?.info?.parentTaskGroup?.urn === rootTaskGroupUrn
                            ),
                        )
                        .filter(Boolean);
                        formAttachments = [...extractAttachmentsUpgradeExtension(exts)];
                    }

                    extensionProducts.push(sub);
                    extensionToUse = extension;
                }
                // replace upgradeToUse if further upgrade with extension fields exists
                if (upgrade != undefined) {

                    if( formAttachments.length === 0 ) {
                        const upgs = associatedSubs?.map((sub) =>
                            sub?.dfSubscriptionUpgrades?.upgrades?.find(
                                (upg) =>
                                    upg?.taskGroup?.info?.parentTaskGroup?.urn === rootTaskGroupUrn
                            ),
                        )
                        .filter(Boolean);
                        formAttachments = [...extractAttachmentsUpgradeExtension(upgs)];
                    }

                    upgradeProducts.push(sub);
                    upgradeToUse = upgradeToUse?.extensionDescription || upgrade?.status === SubscriptionUpgradeStatus.AutoApproved ? upgradeToUse : upgrade;
                }
                if(!extension && !upgrade && formAttachments.length === 0) {
                    formAttachments = [...extractAttachmentsAddition(associatedSubs, rootTaskGroupUrn)];
                }
                if (sub?.dfSubscriptionMVP?.status == SubscriptionStatus.PendingApproval) {
                    const dataProductModality = sub?.dfSubscriptionMVP?.dataProductModality;
                    const product = dataProductModality?.dataProduct;
                    const uniqueId = product?.properties?.uniqueId;
                    const modalitiesDisplayName = dataProductModality?.platformInstance
                        ? `${dataProductModality?.platformInstance?.platform?.properties?.displayName} - ${dataProductModality?.platformInstance.instanceId}`
                        : '';
                    if (cartDataMap.has(uniqueId)) {
                        const existingCartData = cartDataMap.get(uniqueId);
                        existingCartData?.modalities?.push(dataProductModality || []);
                        existingCartData?.modalitiesDisplayName?.push(modalitiesDisplayName);
                    } else {
                        cartDataMap.set(uniqueId, {
                            key: uniqueId,
                            dataProduct: product,
                            productName: product?.name || '',
                            productUrn: product?.urn || '',
                            modalities: [dataProductModality],
                            modalitiesDisplayName: [modalitiesDisplayName],
                            briefDescription: product?.properties?.briefDescription || '',
                        });
                    }
                }
            });
            const cartData = Array.from(cartDataMap.values());
            
            const updatedCartData = cartData.map((cartItem) => ({
                ...cartItem,
                dataProduct: {
                    dataProducts: prepareProductsResultForCartData(allDataProducts),
                },
            }));
            if ((extensionToUse || upgradeToUse) && (extensionProducts.length > 0 || upgradeProducts.length > 0)) {
                // Indirectly pass all items of extensionProducts to formatExtensionProducts via mapping iterations
                const finalExtensionProducts = extensionProducts.map(formatExtensionProducts);
                // Similarly, directly pass items to formatUpgradeProducts
                const finalUpgradeProducts = upgradeProducts.flatMap((product) =>
                    product?.dfSubscriptionUpgrades?.upgrades
                        ?.filter((upgrade) => upgrade?.status !==  SubscriptionUpgradeStatus.Cancelled && upgrade?.taskGroup?.info?.rootTaskGroup?.urn === rootTaskGroupUrn)
                        ?.map((upgrade) => {
                            const upgradeProduct = formatUpgradeProducts(upgrade, product);
                            // if the upgrade is also an extension, push the new version to the finalExtensionProducts list
                            if (upgrade.extensionDescription) {
                                finalExtensionProducts.push(upgradeProduct);
                            }
                            return upgradeProduct;
                        }) 
                    || []
                );
                return {
                    name:  data?.dfSubscriptionBundle?.info?.name || '',
                    dataAccessGroup: associatedSubs?.[0]?.hcdpIdentity
                    ? JSON.stringify({
                          name: associatedSubs?.[0]?.hcdpIdentity?.info?.dataAccessGroupName,
                          dataAccessGroupId: associatedSubs?.[0]?.hcdpIdentity?.dataAccessGroupId,
                      })
                    : '',
                    additionFormProducts: updatedCartData || [],
                    attachments: formAttachments || [], // TODO: Attachments to be added
                    associatedSubscriptions: associatedSubs || [],
                    additionFormAttachments: [],  // TODO: Attachments to be added for addition form
                    extendAccessTimeline: upgradeToUse?.description || finalExtensionProducts.length > 0 ? "true" : "false",
                    needToAddNewProduct: '', // TODO: Need to why for addition form
                    extensionProducts: finalExtensionProducts,
                    extensionStartDate: moment(upgradeToUse?.startDate || extensionToUse?.startDate),
                    extensionEndDate: upgradeToUse?.endDate && extensionToUse?.endDate ? moment(extensionToUse.endDate) : moment(upgradeToUse.endDate || extensionToUse?.endDate),
                    extensionExplanation: upgradeToUse?.extensionDescription || extensionToUse?.description,
                    currentProgress: upgradeToUse?.accomplishments || extensionToUse?.accomplishments,
                    additionalTimeRisks: upgradeToUse?.risksAssociated || extensionToUse?.risksAssociated,
                    chosenUpgradeProductVersion: finalUpgradeProducts,
                    needToUpgradeProduct: upgradeToUse?.upgradeDescription || '',
                };
            } else {
                return {
                    name:  data?.dfSubscriptionBundle?.info?.name || '',
                    dataAccessGroup: associatedSubs?.[0]?.hcdpIdentity
                    ? JSON.stringify({
                          name: associatedSubs?.[0]?.hcdpIdentity?.info?.dataAccessGroupName,
                          dataAccessGroupId: associatedSubs?.[0]?.hcdpIdentity?.dataAccessGroupId,
                      })
                    : '',
                    additionFormProducts: updatedCartData || [],
                    attachments: formAttachments || [], // TODO: Attachments to be added
                    associatedSubscriptions: associatedSubs || [],
                    additionFormAttachments: [],
                    extendAccessTimeline: false,
                    needToAddNewProduct: '',
                    extensionProducts: [],
                    extensionStartDate: null,
                    extensionEndDate: null,
                    extensionExplanation: '',
                    currentProgress: '',
                    additionalTimeRisks: '',
                    chosenUpgradeProductVersion: [],
                    needToUpgradeProduct: '',
                };
            }
        }
        return {
            name: '',
            dataAccessGroup: '',
            additionFormProducts: [],
            attachments: [],
            associatedSubscriptions: [],
            additionFormAttachments: [],
            extendAccessTimeline: false,
            needToAddNewProduct: '',
            extensionProducts: [],
            extensionStartDate: null,
            extensionEndDate: null,
            extensionExplanation: '',
            currentProgress: '',
            additionalTimeRisks: '',
            chosenUpgradeProductVersion: [],
            needToUpgradeProduct: '',
        };
    }, [loading, urn, data, allDataProducts]);

    return (
        <BundledSubscriptionContext.Provider
            value={{
                urn,
                loading,
                rawData: data?.dfSubscriptionBundle as DfSubscriptionBundle,
                original: originalBundledSubscription,
                changes,
                refetch,
                clearChanges: () => {
                    setChanges({});
                },
                updateRootField: (k, v) => {
                    const merged = { ...originalBundledSubscription, ...changes };
                    if (merged?.[k] !== v) {
                        setChanges({
                            ...changes,
                            [k]: v,
                        });
                    }
                },
                updateBundle: (newChanges) => {
                    let applyChanges = {};
                    const cleanChanges = { ...changes };

                    Object.keys(newChanges).forEach((k) => {
                        applyChanges = {
                            ...applyChanges,
                            [k]: newChanges[k],
                        };
                    });
                    setChanges({
                        ...cleanChanges,
                        ...applyChanges,
                    });
                },
                resetRootField: (k) => {
                    const { ...newChanges } = changes;
                    delete newChanges[k];
                    setChanges(newChanges);
                },
                changeTab: (newTab) => {
                    setActiveTab(newTab);
                },
            }}
        >
            <div className="form-container multi-tab-form" style={{ margin: '20px' }}>
                <SidebarHeader>
                    {/* Container for Form Title */}
                    <FlowTitleContainer>{formTitle}</FlowTitleContainer>

                    {/* Container for action Buttons */}
                    <div style={{ display: 'flex', justifyItems: 'flex-end', marginLeft: 'auto', gap: '10px' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            id="subscribe-product-exit-form"
                            onClick={() => {
                                history.push('/');
                            }}
                        >
                            Exit Form
                        </NewStyledButton>
                        {activeTab === 'form-review' && (
                            <NewStyledButton isPrimary baseColor="#0066F5" onClick={() => {
                                onSubmit({...originalBundledSubscription, ...changes});
                            }}>
                                Submit
                            </NewStyledButton>
                        )}
                    </div>
                </SidebarHeader>
                <Divider style={{ margin: '8px', paddingBottom: '5px' }} />

                {/* Map value as per rootTaskGroup existance  */}
                <Tabs tabPosition="left" type="line" activeKey={activeTab} onChange={onTabChange}>
                    <Tabs.TabPane
                        tab={
                            <>
                                <div className="img-circle-white">1</div>
                                <span className="dark-blue"> {firstTabTitle}</span>
                                <div className="vl" />
                            </>
                        }
                        key="form-items"
                    >
                        {/* Form Input tab */}
                        <ActionForm
                            urn={urn}
                            rootTaskGroupUrn={rootTaskGroupUrn}
                            scenario={scenario}
                            onNextClick={() => setActiveTab('form-review')}
                            readOnly={false} // for now
                        />
                    </Tabs.TabPane>
                    <Tabs.TabPane
                        tab={
                            <>
                                <div className="img-circle-white">2</div>
                                <span className="dark-blue">Review & Submit</span>
                                <div className="vl" />
                            </>
                        }
                        disabled={!validateSubmit({...originalBundledSubscription, ...changes})}
                        key="form-review"
                    >
                        {/* Form Review tab */}
                        <ActionReview
                            urn={urn}
                            rootTaskGroupUrn=""
                            scenario={scenario}
                            handleExitAction={handleExitAction}
                            prevTab={() => setActiveTab('form-items')}
                            handleFormSubmission={() => onSubmit({...originalBundledSubscription, ...changes})}
                        />
                    </Tabs.TabPane>
                </Tabs>
            </div>
        </BundledSubscriptionContext.Provider>
    );
};

export default SubscriptionBundleActionForm;
