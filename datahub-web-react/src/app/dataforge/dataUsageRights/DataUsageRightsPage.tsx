import { Button, Divider, Image, Result, Space, Spin, Tabs } from 'antd';
import moment from 'moment';
import React, { useMemo, useState } from 'react';
import { Prompt, useParams } from 'react-router';
import { useLocation, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import { useGetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import { DfSubscriptionBundle, EntityType, SubscriptionExtensionStatus, SubscriptionStatus, SubscriptionUpgradeStatus, TaskGroupType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { isMemberActive, prepareProductsResultForCartData } from '../shared';
import DataUsageRightsContext, {
    DataUsageRights,
    RelatedSubscriptionDUR,
    formInputRules
} from './DataUsageRightsContext';
import './DataUsageRightsPage.less';
import { ExitUsageRights } from './ExitUsageRights';
import { ExtensionForm } from './ExtensionForm';
import { IntendedDataUsageForm } from './IntendedDataUsageForm';
import { ProjectInfoForm } from './ProjectInfoForm';
import { RequestOverviewForm, calculateEndDate, lifeCycleMap } from './RequestOverviewForm';
import { ReviewAndSubmitForm } from './ReviewAndSubmitForm';
import { SaveAsDraftModal } from './SaveAsDraftModal';
import { UpgradeForm } from "./UpgradeForm";
import { InstructionsModal } from '../productRegistration/InstructionsModal';
import questionMark from '../../../images/wrapper.svg';
import { NewStyledButton } from '../../shared/styleUtils';
import { IntendedUseForm } from './IntendedUse';
import { AccessGroupForm } from './AccessGroupForm';
import { useGetDfSubscriptionBundleQuery } from '@src/graphql/dfSubscriptionBundle.generated';
import { useGetSearchResultsForMultipleQuery } from '@src/graphql/search.generated';

function checkValidJson(value){
    try {
        JSON.parse(value);
        return true;
    } catch (e) {
        return false;
    }
}

function validateDescription(description, status) {
    if (!checkValidJson(description) && status === 'EDITING') {
        return JSON.stringify({
            sections: {
                Background: description,
            },
        });
    }
    return description || '{"sections":{}}';
}

const processSubscriptionsForAttachments = (subscriptions) => {
    let attachments: any[] = [];
    
    const initialSubs = subscriptions?.filter((sub) => sub?.approvals?.taskGroups?.some(
        (taskGroup) => taskGroup?.info?.rootTaskGroup?.info?.taskGroupType === TaskGroupType.SubscriptionRequest
    ));

    initialSubs?.sort((a, b) => {
        const statusOrder = {
            'ACTIVE': 1,
            'PENDING_APPROVAL': 2,
            'EDITING': 3,
            'CANCELLED': 4,
            'REVOKED': 5,
            'EXPIRED': 6,
            'APPROVAL_DENIED': 7,
        };
        return (statusOrder[a?.dfSubscriptionMVP?.status] || 99) - (statusOrder[b?.dfSubscriptionMVP?.status] || 99);
    });

    const firstWithAttachments = initialSubs?.find((sub) => (sub?.attachments?.length ?? 0) > 0);
    attachments = firstWithAttachments?.attachments ? [...firstWithAttachments.attachments] : [];
    
    return attachments; 
};


const processSubscriptionsToCartData = (subscriptions, allDataProducts) => {
    const cartDataMap = new Map();
    const initialCartDataMap = new Map();

    subscriptions?.forEach((subscription) => {
        const initialSub = subscription?.approvals?.taskGroups?.some(
            (taskGroup) => taskGroup?.info?.rootTaskGroup?.info?.taskGroupType === TaskGroupType.SubscriptionRequest || !taskGroup?.info?.rootTaskGroup
        );
        const dataProductModality = subscription?.dfSubscriptionMVP?.dataProductModality;
        const product = dataProductModality?.dataProduct;
        const uniqueId = product?.properties?.uniqueId;
        const modalitiesDisplayName = dataProductModality?.platformInstance
            ? `${dataProductModality?.platformInstance?.platform?.properties?.displayName} - ${dataProductModality?.platformInstance.instanceId}`
            : '';

        if (initialSub) {
            if (initialCartDataMap.has(uniqueId)) {
                const existingCartData = initialCartDataMap.get(uniqueId);
                existingCartData?.modalities?.push(dataProductModality || []);
                existingCartData?.modalitiesDisplayName?.push(modalitiesDisplayName);
            } else {
                initialCartDataMap.set(uniqueId, {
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
        if(subscription?.dfSubscriptionMVP?.status == SubscriptionStatus.Editing || subscription?.dfSubscriptionMVP?.status == SubscriptionStatus.PendingApproval){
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

    const cartData = Array.from(cartDataMap.values()).map((cartItem) => ({
        ...cartItem,
        dataProduct: {
            dataProducts: prepareProductsResultForCartData(allDataProducts),
        },
    }));

    const initialCartData = Array.from(initialCartDataMap.values()).map((cartItem) => ({
        ...cartItem,
        dataProduct: {
            dataProducts: prepareProductsResultForCartData(allDataProducts),
        },
    }));

    return { cartData, initialCartData };
};

const getChildSubscriptionDetails = (associatedSubscriptions) => {
    return associatedSubscriptions?.map((sub) => {
        const dataProductModality = sub?.dfSubscriptionMVP?.dataProductModality;
        const product = dataProductModality?.dataProduct;
        const submissionTaskGroup = sub?.approvals?.taskGroups?.find((tg) => tg.info.taskGroupType === TaskGroupType.SubscriptionRequest);
        return {
            urn: sub?.urn,
            dataProductName: product?.name || '',
            dataProductUrn: product?.urn || '',
            platformUrn: dataProductModality?.platform?.urn,
            instanceUrn: dataProductModality?.platformInstance?.urn,
            subscriptionStatus: sub?.dfSubscriptionMVP?.status,
            submissionTaskGroup: submissionTaskGroup?.urn,
            submissionTime: submissionTaskGroup?.info?.created?.time,
        };
    }) || [];
}
export const queryResultToDataUsageRights = (DUR, subscription, attachments, entityRegistry): DataUsageRights => {
    const users =
        subscription?.hcdpIdentity?.members
            ?.filter((member) => isMemberActive(member, true))
            ?.map((member) => member?.user?.urn) || [];
    const isLatestExtensionPending =
        subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.status ===
        SubscriptionExtensionStatus.PendingApproval;
    const isLatestUpgradePending =
        subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.status ===
        SubscriptionUpgradeStatus.PendingApproval;
    const { state } = useLocation();

    const associatedSubscriptions = subscription?.bundle?.relationships?.at(0)?.entity?.info?.associatedSubscriptions || [];
    const allDataProducts = associatedSubscriptions?.flatMap((sub) => {
        return sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct;
    });
    const { cartData, initialCartData } = processSubscriptionsToCartData(associatedSubscriptions, allDataProducts);

    const cartDataForOneProduct = [
        {
            key: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.uniqueId,
            dataProduct: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct,
            productName: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name || '',
            productUrn: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn,
            modalities: [subscription?.dfSubscriptionMVP?.dataProductModality],
            modalitiesDisplayName: [subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance
                ? `${subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.platform?.properties?.displayName} - ${subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance.instanceId}`
                : ''],
            briefDescription: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.briefDescription || ''
        }]

    return {
        dataUsageRightsName: DUR?.info?.dataUsageRightsName || '',
        dataUsageRighsUrn: DUR?.urn || '',
        askID:
        DUR?.info?.askID?.urn
            ? JSON.stringify({
                urn: DUR?.info?.askID?.urn?.replace('urn:li:glossaryTerm:ApplicationId.', '') || '',
                name: DUR?.info?.askID?.properties?.name || DUR?.info?.askID?.name || DUR?.info?.askID?.urn || '',
                description:
                    DUR?.info?.askID?.properties?.description ||
                    DUR?.info?.askID?.properties?.name ||
                    DUR?.info?.askID?.name ||
                    DUR?.info?.askID?.urn ||
                    '',
            }) || ''
            : '',
        resourceGroup:
            subscription?.hcdpIdentity ?
                JSON.stringify({
                    name: subscription?.hcdpIdentity?.info?.resourceGroupId,
                    resourceGroupAlias: subscription?.hcdpIdentity?.info?.resourceGroupAlias,
                }) : '',
        dataAccessGroup:
            subscription?.hcdpIdentity ?
                JSON.stringify({
                    name: subscription?.hcdpIdentity?.info?.dataAccessGroupName,
                    dataAccessGroupId: subscription?.hcdpIdentity?.dataAccessGroupId,
                }): '',
        roles: subscription?.dfSubscriptionMVP?.dataProductModality?.roles?.map((role) => JSON.stringify(role)) || [],
        accessGroupCount: users?.filter((e, i) => users?.findIndex((a) => a === e) === i)?.length || 0,
        delegate: DUR?.info?.delegate || '',
        relatedDUR: DUR?.info?.relatedDUR || [],
        dataActivity: DUR?.info?.dataActivity || '',
        description: validateDescription(DUR?.info?.originalDescription, DUR?.info?.status),
        isDescriptionJson:
            DUR?.info?.originalDescription && DUR?.info.status !== 'EDITING'
                ? checkValidJson(DUR?.info?.originalDescription)
                : true,
        projectLifecycle: DUR?.project?.lifeCycle || '',
        isDURForBusinessSegment: DUR?.businessInfo?.isDURForBusinessSegment?.toString() || 'false',
        businessSegment: DUR?.businessInfo?.businessSegment || [],
        businessSponsor:
            DUR?.businessInfo?.businessSponsor?.length > 0 ? JSON.stringify(DUR?.businessInfo?.businessSponsor[0]) : '',
        businessReason: DUR?.businessInfo?.businessReason || [],
        projectStartDate: moment(subscription?.dfSubscriptionMVP?.startDate),
        projectEndDate: moment(subscription?.dfSubscriptionMVP?.endDate),
        dataAccessDates: [
            moment(subscription?.dfSubscriptionMVP?.startDate),
            moment(subscription?.dfSubscriptionMVP?.endDate),
        ],
        originalStartDate: moment(
            subscription?.dfSubscriptionMVP?.originalStartDate || subscription?.dfSubscriptionMVP?.startDate,
        ),
        originalEndDate: moment(
            subscription?.dfSubscriptionMVP?.originalEndDate || subscription?.dfSubscriptionMVP?.endDate,
        ),
        endDateInfo: DUR?.project?.endDateInfo || '',
        dataAccessedBy: DUR?.info?.dataAccessedBy || [],
        hasSecureShareProfile: DUR?.info?.hasSecureShareProfile?.toString() || null,
        hasExternalParty: DUR?.info?.hasExternalParty?.toString() || null,
        dataAccessedByText: DUR?.info?.dataAccessedByText || '',
        dataLinkedOrAggregated: DUR?.info?.dataLinkedOrAggregated?.toString() || '',
        dataLinkedOrAggregatedInfo: DUR?.info?.dataLinkedOrAggregatedInfo.toString() || '',
        dataConsumptionEnvironment: DUR?.info?.dataConsumptionEnvironment.toString() || '',
        targetApplicationCompliance: DUR?.info?.targetApplicationCompliance.toString() || '',
        dataModified: DUR?.info?.dataModified.toString() || '',
        dataModifiedInfo: DUR?.info?.dataModifiedInfo.toString() || '',
        offshoreResourcesUsed: DUR?.info?.offshoreResourcesUsed.toString() || '',
        globalLegalReviewNumber: DUR?.info?.globalLegalReviewNumber || '',
        hasGLR: DUR?.info?.globalLegalReviewNumber?.toString() || '',
        owners: DUR?.ownership?.owners,
        dataProducts: cartData?.length > 0 ? cartData : cartDataForOneProduct,
        initialDataProducts: initialCartData?.length > 0 ? initialCartData : cartDataForOneProduct,
        childSubscriptionDetails: getChildSubscriptionDetails(associatedSubscriptions),
        dataProduct: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct,
        dataProductName: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name,
        dataProductUrn: subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn,
        dataProductVersion:
            subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion,
        datasets: subscription?.dfSubscriptionMVP?.dataProductModality?.datasets?.length || 0,
        platformUrn: subscription?.dfSubscriptionMVP?.dataProductModality?.platform?.urn,
        platform: entityRegistry.getDisplayName(
            EntityType.DataPlatform,
            subscription?.dfSubscriptionMVP?.dataProductModality?.platform,
        ),
        instanceUrn: subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn,
        instance: subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId,
        status: DUR?.status,
        subscriptionStatus: subscription?.dfSubscriptionMVP?.status,
        terminationDate: subscription?.dfSubscriptionMVP?.terminationDate,
        terminationReason: subscription?.dfSubscriptionMVP?.terminationReason,
        terminatedBy: subscription?.dfSubscriptionMVP?.terminatedBy || null,
        tags: {},
        attachments,
        extensionStartDate: isLatestExtensionPending ? moment(subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.startDate) : undefined,
        extensionEndDate: isLatestExtensionPending ? moment(subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.endDate) : undefined,
        extensionExplanation: isLatestExtensionPending ? subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.description : '',
        additionalTimeRisks: isLatestExtensionPending ? subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.risksAssociated : '',
        currentProgress: isLatestExtensionPending ? subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.accomplishments : '',
        extensionAttachments: isLatestExtensionPending ? subscription?.dfSubscriptionExtensions?.extensions?.slice(-1)[0]?.attachments : undefined,
        upgradeEndDate: isLatestUpgradePending ? moment(subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.endDate) : undefined,
        upgradeExplanation: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.upgradeDescription : '',
        upgradeAdditionalTimeRisks: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.risksAssociated : '',
        upgradeCurrentProgress: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.accomplishments : '',
        upgradeExtensionExplanation: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.extensionDescription : '',
        upgradeAttachments: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.attachments : undefined,
        upgradeToDataProduct: isLatestUpgradePending ? subscription?.dfSubscriptionUpgrades?.upgrades?.slice(-1)[0]?.dataProduct : state?.dataProduct || undefined,
        relatedSubscriptionUrn: subscription?.info?.relatedSubscription || state?.relatedSubscriptionUrn || undefined,

    };
};

export const queryBundleResultToDataUsageRights = (
    bundle: DfSubscriptionBundle | any,
    allDataProducts: any,
): DataUsageRights => {
    const associatedSubscriptions = bundle?.info?.associatedSubscriptions || [];
    const DUR = associatedSubscriptions?.[0]?.dfSubscriptionGovernsDUR
    ?.dataUsageRights
    const users =
        associatedSubscriptions?.[0]?.hcdpIdentity?.members
            ?.filter((member) => isMemberActive(member, true))
            ?.map((member) => member?.user?.urn) || [];
    const projectStartDate = moment(associatedSubscriptions?.[0]?.dfSubscriptionMVP?.startDate);
    const projectEndDate = moment(associatedSubscriptions?.[0]?.dfSubscriptionMVP?.endDate);

    const { cartData, initialCartData } = processSubscriptionsToCartData(associatedSubscriptions, allDataProducts);

    return {
        dataUsageRightsName: bundle?.info?.name || '',
        dataUsageRighsUrn: bundle?.commonProperties?.dataUsageRights?.urn || DUR?.urn || '',
        askID: DUR?.info?.askID?.urn
            ? JSON.stringify({
                  urn: DUR?.info?.askID?.urn?.replace('urn:li:glossaryTerm:ApplicationId.', '') || '',
                  name: DUR?.info?.askID?.properties?.name || DUR?.info?.askID?.name || DUR?.info?.askID?.urn || '',
                  description:
                      DUR?.info?.askID?.properties?.description ||
                      DUR?.info?.askID?.properties?.name ||
                      DUR?.info?.askID?.name ||
                      DUR?.info?.askID?.urn ||
                      '',
              }) || ''
            : '',
        resourceGroup: associatedSubscriptions?.[0]?.hcdpIdentity
            ? JSON.stringify({
                  name: associatedSubscriptions?.[0]?.hcdpIdentity?.info?.resourceGroupId,
                  resourceGroupAlias: associatedSubscriptions?.[0]?.hcdpIdentity?.info?.resourceGroupAlias,
              })
            : '',
        dataAccessGroup: associatedSubscriptions?.[0]?.hcdpIdentity
            ? JSON.stringify({
                  name: associatedSubscriptions?.[0]?.hcdpIdentity?.info?.dataAccessGroupName,
                  dataAccessGroupId: associatedSubscriptions?.[0]?.hcdpIdentity?.dataAccessGroupId,
              })
            : '',
        roles:
            associatedSubscriptions?.flatMap(
                (subscription) =>
                    subscription?.dfSubscriptionMVP?.dataProductModality?.roles?.map((role) => JSON.stringify(role)) ||
                    [],
            ) || [], //TODO verify step
        accessGroupCount: users?.filter((e, i) => users?.findIndex((a) => a === e) === i)?.length || 0,
        delegate: DUR?.info?.delegate || '',
        relatedDUR: DUR?.info?.relatedDUR || [],
        dataActivity: DUR?.info?.dataActivity || '',
        description: validateDescription(DUR?.info?.originalDescription, DUR?.info?.status),
        isDescriptionJson:
            DUR?.info?.originalDescription && DUR?.info.status !== 'EDITING'
                ? checkValidJson(DUR?.info?.originalDescription)
                : true,
        projectLifecycle: DUR?.project?.lifeCycle || '',
        isDURForBusinessSegment: DUR?.businessInfo?.isDURForBusinessSegment?.toString() || 'false',
        businessSegment: DUR?.businessInfo?.businessSegment || [],
        businessSponsor:
            DUR?.businessInfo?.businessSponsor?.length > 0 ? JSON.stringify(DUR?.businessInfo?.businessSponsor[0]) : '',
        businessReason: DUR?.businessInfo?.businessReason || [],
        projectStartDate, //TODO verify
        projectEndDate,
        dataAccessDates: [projectStartDate, projectEndDate],
        originalStartDate:
            moment(associatedSubscriptions?.[0]?.dfSubscriptionMVP?.originalStartDate || associatedSubscriptions?.[0]?.dfSubscriptionMVP?.startDate),
        originalEndDate: moment(associatedSubscriptions?.[0]?.dfSubscriptionMVP?.originalEndDate || associatedSubscriptions?.[0]?.dfSubscriptionMVP?.endDate),
        endDateInfo: DUR?.project?.endDateInfo || '',
        dataAccessedBy: DUR?.info?.dataAccessedBy || [],
        hasSecureShareProfile: DUR?.info?.hasSecureShareProfile?.toString() || null,
        hasExternalParty: DUR?.info?.hasExternalParty?.toString() || null,
        dataAccessedByText: DUR?.info?.dataAccessedByText || '',
        dataLinkedOrAggregated: DUR?.info?.dataLinkedOrAggregated?.toString() || '',
        dataLinkedOrAggregatedInfo: DUR?.info?.dataLinkedOrAggregatedInfo.toString() || '',
        dataConsumptionEnvironment: DUR?.info?.dataConsumptionEnvironment.toString() || '',
        targetApplicationCompliance: DUR?.info?.targetApplicationCompliance.toString() || '',
        dataModified: DUR?.info?.dataModified.toString() || '',
        dataModifiedInfo: DUR?.info?.dataModifiedInfo.toString() || '',
        offshoreResourcesUsed: DUR?.info?.offshoreResourcesUsed.toString() || '',
        globalLegalReviewNumber: DUR?.info?.globalLegalReviewNumber || '',
        hasGLR: DUR?.info?.globalLegalReviewNumber?.toString() || '',
        owners: DUR?.ownership?.owners,
        dataProducts: cartData,
        initialDataProducts: initialCartData,
        childSubscriptionDetails: getChildSubscriptionDetails(associatedSubscriptions),
        dataProduct: undefined,
        dataProductName: undefined,
        dataProductUrn: undefined,
        dataProductVersion: undefined,
        datasets: undefined,
        platformUrn: undefined,
        platform: undefined,
        instanceUrn: undefined,
        instance: undefined,
        status: DUR?.status,
        subscriptionStatus: undefined, //TODO verify
        terminationDate: undefined,
        terminationReason: undefined,
        terminatedBy: undefined,
        tags: {},
        attachments: processSubscriptionsForAttachments(associatedSubscriptions),
        extensionStartDate: undefined,
        extensionEndDate: undefined,
        extensionExplanation: '',
        additionalTimeRisks: '',
        currentProgress: '',
        extensionAttachments: undefined,
        upgradeEndDate: undefined,
        upgradeExplanation: '',
        upgradeAdditionalTimeRisks: '',
        upgradeCurrentProgress: '',
        upgradeExtensionExplanation: '',
        upgradeAttachments: undefined,
        upgradeToDataProduct: undefined,
        relatedSubscriptionUrn: undefined,
        subscriptionBundleUrn: bundle?.urn,
    };
};

interface InstructionListProps {
    subExtension: any;
    subUpgrade: any;
    setShowInstructions: (value: boolean) => void;
    showInstructions: boolean;
    pageHeader: any;
}

const Instructions = ({
    subExtension,
    subUpgrade,
    setShowInstructions,
    showInstructions,
    pageHeader,
}: InstructionListProps): JSX.Element => {
    const LogoImage = styled(Image)`
        display: inline-block;
        height: 10px;
    `;
    LogoImage.defaultProps = {
        preview: false,
    };
    return (
        <div>
            {subExtension || subUpgrade ? null : <Divider className="DividerLarge" />}
            <Space>
                <LogoImage src={questionMark} className="instructions-logo" />
                <button type="button" onClick={() => setShowInstructions(true)}>
                    <span className="instructions-link">Instructions</span>
                </button>
            </Space>
            <InstructionsModal
                modalTitle="Instructions"
                modalOkText="OK"
                modalVisible={showInstructions}
                setModalVisible={setShowInstructions}
                entityType={
                    pageHeader === 'Subscription Subscription Form'
                        ? 'Subscription'
                        : pageHeader === 'Modify Subscription'
                            ? 'Subscription'
                            : pageHeader === 'Subscription Upgrade Form'
                                ? 'SubscriptionUpgrade'
                                : 'SubscriptionExtension'
                }
            />
        </div>
    );
};

export const DataUsageRightsPage = () => {
    const { url } = useRouteMatch();
    const { urn } = useParams<{ urn: string }>();
    const { rootTaskGroupUrn } = useParams<{ rootTaskGroupUrn: string }>();
    const { action } = useParams<{ action: string }>();

    const { state } = useLocation();
    const createRelated = action === 'createRelated';
    
    const isBundledSubscription = urn.startsWith('urn:li:dfSubscriptionBundle:');
    const { loading, error, data, refetch } = useGetDfSubscriptionQuery({
        variables: { urn: createRelated ? state?.relatedSubscriptionUrn : urn },
        skip: isBundledSubscription || (urn === 'new' && !createRelated),
    });
    const {
        data: bundleResponse,
        loading: bundleLoading,
        error: bundleError,
    } = useGetDfSubscriptionBundleQuery({
        variables: { urn: urn },
        skip: urn === 'new' || !isBundledSubscription,
    });
    
    const { tab } = useParams<{ tab: string }>();
    const [activeTabKey, setActiveTabKey] = useState(tab || 'projectDescription');
    const [readOnly, setIsReadOnly] = useState(false);
    const [pageHeader, setPageHeader] = useState('');
    const [disableTab, setDisableTab] = useState([false, true, true, true]);
    const [saving, setSaving] = useState(false);
    const subExtension = action === 'extend' && !!rootTaskGroupUrn;
    const subUpgrade = action === 'upgrade' && !!rootTaskGroupUrn;
    const [showInstructions, setShowInstructions] = useState(urn === 'new');

    const user = useGetAuthenticatedUser();
    const entityRegistry = useEntityRegistry();
    
    const allProductUrns: string[] =
        bundleResponse?.dfSubscriptionBundle?.info?.associatedSubscriptions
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

    const dataUsageRightsOriginal = useMemo<DataUsageRights | undefined>(() => {
        if (urn === 'new' && action === undefined) {
            // Scenario when user is renewing an ongoing subscription
            // by creating a new subscription which is prefilled with
            // the data from the ongoing subscription
            const dfSubscriptionFromState = state?.currentSubscription;
            if (!!dfSubscriptionFromState) {
                setPageHeader(`Subscription Submission Form`);
                setIsReadOnly(false);
                const subscriptionDUR = queryResultToDataUsageRights(
                    dfSubscriptionFromState?.dfSubscriptionGovernsDUR?.dataUsageRights,
                    dfSubscriptionFromState,
                    dfSubscriptionFromState?.attachments || [],
                    entityRegistry,
                );
                // Remove name, as multiple subscription with same name is not allowed
                subscriptionDUR.dataUsageRightsName = '';
                subscriptionDUR.dataUsageRighsUrn = '';
                // Set start and end date based on Ongoing lifecycle
                const startOngoing = moment(moment().format('YYYY-MM-DD'));
                const endOngoing = moment(calculateEndDate(startOngoing, lifeCycleMap.Ongoing));
                subscriptionDUR.projectStartDate = startOngoing;
                subscriptionDUR.projectEndDate = endOngoing;
                subscriptionDUR.originalStartDate = startOngoing;
                subscriptionDUR.originalEndDate = endOngoing;
                subscriptionDUR.dataAccessDates = [startOngoing, endOngoing];
                return subscriptionDUR;
            }
            setPageHeader(`Subscription Submission Form`);
            setIsReadOnly(false);
            return {
                dataUsageRightsName: '',
                dataUsageRighsUrn: '',
                askID: '',
                resourceGroup: '',
                dataAccessGroup: '',
                accessGroupCount: 0,
                roles: [],
                delegate: '',
                dataProducts: state?.dataProducts ? state?.dataProducts : [],
                initialDataProducts: state?.dataProducts ? state?.dataProducts : [],
                dataProduct: state ? state?.dataProduct : undefined,
                dataProductName: state ? state?.dataProduct?.productName || state?.dataProduct?.name : '',
                dataProductUrn: state ? state?.dataProduct?.urn : '',
                dataProductVersion: state ? state?.dataProduct?.productVersion : '',
                datasets: state?.datasets,
                platform: state?.platformInstance?.platform,
                instance: state?.platformInstance?.instance,
                platformUrn: state?.platformInstance?.platformUrn,
                instanceUrn: state?.platformInstance?.instanceUrn,
                relatedDUR: [],
                dataActivity: '',
                description: '{"sections":{}}',
                isDescriptionJson: true,
                projectLifecycle: '',
                endDateInfo: '',
                isDURForBusinessSegment: 'false',
                businessSegment: [],
                businessReason: [],
                businessSponsor: '',
                dataAccessedBy: [],
                hasSecureShareProfile: null,
                hasExternalParty: null,
                dataAccessedByText: '',
                dataLinkedOrAggregated: '',
                dataLinkedOrAggregatedInfo: '',
                dataConsumptionEnvironment: '',
                targetApplicationCompliance: '',
                dataModified: '',
                dataModifiedInfo: '',
                offshoreResourcesUsed: '',
                hasGLR: '',
                globalLegalReviewNumber: '',
                owners: [],
                tags: {},
                attachments: [],
            };
        }

        if (urn !== 'new' && isBundledSubscription && !bundleLoading && bundleResponse) {
            setPageHeader(`Subscription Submission Form`);
            return queryBundleResultToDataUsageRights(
                bundleResponse?.dfSubscriptionBundle,
                allDataProducts,
            );
        }
        
        if (urn === 'new' && action === 'createRelated') {
            setPageHeader(`Subscription Form`);
            setIsReadOnly(false);
            const subscriptionDUR = queryResultToDataUsageRights(
                data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights,
                data?.dfSubscription,
                data?.dfSubscription?.attachments,
                entityRegistry,
            );
            subscriptionDUR.dataUsageRightsName = '';
            // Initializing the latestVersion Product data in context
            subscriptionDUR.dataProductUrn = state?.dataProduct?.urn || '';
            subscriptionDUR.dataProductName = state?.dataProduct?.name || '';
            subscriptionDUR.dataProductVersion = state?.dataProduct?.productVersion || '';
            subscriptionDUR.dataAccessDates = undefined;
            subscriptionDUR.projectStartDate = undefined;
            subscriptionDUR.projectEndDate = undefined;
            subscriptionDUR.originalStartDate = undefined;
            subscriptionDUR.originalEndDate = undefined;
            subscriptionDUR.upgradeToDataProduct = state?.dataProduct || undefined;
            subscriptionDUR.datasets = state?.datasets;
            return subscriptionDUR;
        }
        if (loading || !data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights) {
            return undefined;
        }
        const role = data?.dfSubscription?.approvalProperties?.ApproverRole;
        const bOwner = role?.includes('Data Admin') || false;

        if (
            data?.dfSubscription?.dfSubscriptionMVP?.status === 'EDITING' &&
            data?.dfSubscription?.dfSubscriptionMVP?.createdBy === user?.corpUser?.urn &&
            action === undefined
        ) {
            setPageHeader('Modify subscription');
            setIsReadOnly(false);
        } else if (
            data?.dfSubscription?.dfSubscriptionMVP?.status === 'PENDING_APPROVAL' &&
            bOwner &&
            action === undefined
        ) {
            setPageHeader('Modify subscription');
            setIsReadOnly(false);
        } else if (data?.dfSubscription?.dfSubscriptionMVP?.status === 'ACTIVE' && bOwner && subUpgrade) {
            setPageHeader('Subscription upgrade form');
            setIsReadOnly(false);
            setShowInstructions(true);
        } else if (subExtension && bOwner) {
            setPageHeader('Subscription extension form');
            setIsReadOnly(false);
            setShowInstructions(true);
        } else {
            setPageHeader('View subscription');
            setIsReadOnly(true);
        }
        // get some of the info from DUR and some from subscription aspects
        return queryResultToDataUsageRights(
            data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights,
            data?.dfSubscription,
            data?.dfSubscription?.attachments,
            entityRegistry,
        );
    }, [loading, urn, data, bundleResponse, bundleLoading, allDataProducts]);
    
    const dataUsageRightsRelatedSubscription = useMemo<RelatedSubscriptionDUR | undefined>(() => {
        const relatedSubscriptionDUR: RelatedSubscriptionDUR = queryResultToDataUsageRights(
            data?.dfSubscription?.dfSubscriptionGovernsDUR?.dataUsageRights,
            data?.dfSubscription,
            data?.dfSubscription?.attachments,
            entityRegistry,
        );
        relatedSubscriptionDUR.urn = state?.relatedSubscriptionUrn || '';
        return relatedSubscriptionDUR;
    }, [loading, urn, data]);

    const [changes, setChanges] = useState<Partial<DataUsageRights>>({});

    const SidebarHeader = styled.div`
        display: flex;
        align-items: center;
        padding-left: 24px;
        height: 47px;
        border-bottom: px solid ${(props) => props.theme.styles['border-color-base']};
        white-space: nowrap;
    `;

    const hasChanges = Object.keys(changes).length > 0;
    const enableTab = (value) => {
        if (value) {
            setDisableTab((curTabs) => {
                const newTabs = [...curTabs];
                newTabs[value] = false;
                newTabs[value - 1] = false;
                return newTabs;
            });
        }
    };

    const onTabChange = (activeKey) => {
        setActiveTabKey(activeKey);
    };

    const isMissingPlatform = () => {
        // TO DO: Fix this based on how data is sent from the Products page and cart page
        return false;
        // return (!state?.dataProduct || !state?.platformInstance || !state?.datasets) && urn === 'new';
    };

    const fieldValues: Array<unknown> = Object.keys(changes)?.map((key) => {
        return { field: key, value: changes[key] };
    });

    const subscriptionModality = useMemo<any | undefined>(() => {
        let productModalities
        if (urn !== 'new' && data) {
            productModalities = data?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.modalities?.modalities;
        }

        if (urn === 'new' && state?.dataProduct) {
            // pull out product modalities based on whether the data is coming from the cart or the product page
            productModalities = state?.dataProduct?.modalities?.modalities || state?.dataProduct?.modalities || [];
        }

        const subscriptionModality = productModalities?.find(
            (modality) => modality?.platformInstance?.urn == dataUsageRightsOriginal?.instanceUrn
        )
        return subscriptionModality;
    }, [data]);

    const dpModalityRoles = subscriptionModality?.roles || [];
    const isModalitySecureEnabled = subscriptionModality?.platformInstance?.properties?.secureBackedDataProducts || false;

    /* 
    const tabPageFields - maps required fields with their respective tab/page number 
    */

    const tabPageFields = [
        { 0: ['dataUsageRightsName', 'askID', 'resourceGroup', 'accessGroupCount'] },
        { 1: ['projectLifecycle', 'businessSegment', 'businessSponsor', 'businessReason'] },
        dataUsageRightsOriginal?.isDescriptionJson
            ?  { 2: ['description'] } && {
                  3: [
                      'dataActivity',
                      'dataAccessedBy',
                      'dataLinkedOrAggregated',
                      'dataModified',
                      'offshoreResourcesUsed',
                  ],
              }
            : {
                  2: [
                      'dataActivity',
                      'dataAccessedBy',
                      'description',
                      'dataLinkedOrAggregated',
                      'dataModified',
                      'offshoreResourcesUsed',
                  ],
              },
    ];

    function hasEmptyReqFields(currentTabNumb) {
        let i = 0;
        while (i < currentTabNumb) {
            const tagPageField = Object.values(tabPageFields[i])[0];
            Object.keys(fieldValues).forEach((key) => {
                if (
                    (tagPageField.includes(fieldValues[key].field) && fieldValues[key].value === '') ||
                    (null && fieldValues[key].value in formInputRules)
                ) {
                    return true;
                }
                return false;
            });
            i++;
        }
        return false;
    }

    const [showSaveDraftModal, setShowSaveDraftModal] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [hideDraftExit, setHideDraftExit] = useState(false);
    const [showDAG, setShowDAG] = useState(false);

    return (
        <div className="data-usage-rights">
            <Prompt
                message={(location) => {
                    if (!hasChanges) {
                        return true;
                    }
                    if (!showExitModal) {
                        return true;
                    }
                    if (location.state && (location.state as any)?.success) {
                        return true;
                    }
                    if (location.pathname.startsWith(url)) {
                        return true;
                    }
                    if (urn === 'new' || readOnly) {
                        return true;
                    }
                    return 'You have unsaved changes, are you sure you want to leave?';
                }}
            />
            {isMissingPlatform() && subExtension && (
                <Result
                    status="error"
                    title="Subscription page can be accessed only from Products page."
                    extra={error?.message}
                />
            )}
            {error && <Result status="warning" title="There was an error retrieving the DUR." extra={error?.message} />}
            {!error && !loading && !isMissingPlatform() && (
                <Spin spinning={loading || saving}>
                    <DataUsageRightsContext.Provider
                        value={{
                            urn,
                            original: dataUsageRightsOriginal,
                            relatedSubscription: dataUsageRightsRelatedSubscription,
                            changes,
                            refetch,
                            loading,
                            saving,
                            setSaving: (newSaving) => {
                                setSaving(newSaving);
                            },
                            changeTab: (newTab) => {
                                setActiveTabKey(newTab);
                            },
                            hideDraftExit: (newVal) => {
                                setHideDraftExit(newVal);
                            },
                            clearChanges: () => {
                                setChanges({});
                            },
                            updateRootField: (k, v) => {
                                if (
                                    (['projectEndDate', 'projectStartDate'].includes(k) &&
                                        dataUsageRightsOriginal?.[k]?.valueOf() !== v?.valueOf()) ||
                                    (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                        dataUsageRightsOriginal?.[k] !== v)
                                ) {
                                    setChanges({
                                        ...changes,
                                        [k]: v,
                                    });
                                } else {
                                    const { ...newChanges } = changes;
                                    delete newChanges[k];
                                    setChanges(newChanges);
                                }
                            },
                            updateDUR: (newChanges) => {
                                let applyChanges = {};
                                const cleanChanges = { ...changes };

                                Object.keys(newChanges).forEach((k) => {
                                    if (
                                        (['projectEndDate', 'projectStartDate'].includes(k) &&
                                            dataUsageRightsOriginal?.[k]?.valueOf() !== newChanges[k]?.valueOf()) ||
                                        (!['projectEndDate', 'projectStartDate'].includes(k) &&
                                            dataUsageRightsOriginal?.[k] !== newChanges[k])
                                    ) {
                                        applyChanges = {
                                            ...applyChanges,
                                            [k]: newChanges[k],
                                        };
                                    } else {
                                        delete cleanChanges[k];
                                    }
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
                        }}
                    >
                        <div>
                            <SidebarHeader
                                className={subExtension || subUpgrade ? 'extension-header-title' : 'left-header-title'}
                            >
                                {pageHeader}
                                <div style={{ marginLeft: 'auto', width: '50%' }}>
                                    <SaveAsDraftModal
                                        visible={showSaveDraftModal && !hideDraftExit}
                                        onClose={() => {
                                            setShowSaveDraftModal(false);
                                        }}
                                        urn={urn}
                                    />
                                    <ExitUsageRights
                                        visible={showExitModal && !hideDraftExit}
                                        onClose={() => {
                                            setShowExitModal(false);
                                        }}
                                    />
                                    <Button
                                        className="save-draft-btn"
                                        onClick={() => setShowSaveDraftModal(true)}
                                        disabled={
                                            urn !== 'new' &&
                                            !dataUsageRightsOriginal?.childSubscriptionDetails?.some(
                                                (sub) => sub.subscriptionStatus === 'EDITING',
                                            )
                                        }
                                        hidden={hideDraftExit || subExtension || subUpgrade}
                                        id="subscribe-product-save-draft"
                                    >
                                        Save Draft
                                    </Button>
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor="#0066F5"
                                        className={subExtension || subUpgrade ? 'extend-exit-btn' : 'exit-btn'}
                                        onClick={() => setShowExitModal(true)}
                                        hidden={hideDraftExit}
                                        id="subscribe-product-exit-form"
                                    >
                                        Exit Form
                                    </NewStyledButton>
                                </div>
                            </SidebarHeader>
                        </div>
                        <Tabs
                            tabPosition="left"
                            type="line"
                            className={subExtension || subUpgrade ? 'subscription-no-tabs' : 'subscription-reg-tabs'}
                            activeKey={activeTabKey}
                            onChange={onTabChange}
                            tabBarExtraContent={
                                <Instructions
                                    subExtension={subExtension}
                                    subUpgrade={subUpgrade}
                                    setShowInstructions={setShowInstructions}
                                    showInstructions={showInstructions}
                                    pageHeader={pageHeader}
                                />
                            }
                        >
                            {!subExtension && !subUpgrade && (
                                <>
                                    <Tabs.TabPane
                                        tab={
                                            <>
                                                <div className="img-circle-white">1</div>
                                                <span className="dark-blue">Main Information</span>
                                                <div className="vl" />
                                            </>
                                        }
                                        style={showDAG ? { padding: '0px' } : { padding: '24px' }}
                                        key="projectDescription"
                                    >
                                        <ProjectInfoForm
                                            urn={urn}
                                            readOnly={readOnly}
                                            onNextClick={() => enableTab(2)}
                                            displayImportantInfo
                                            handleCancel={() => {}}
                                            showDAG={showDAG}
                                            setShowDAG={setShowDAG}
                                        />
                                    </Tabs.TabPane>
                                    <Tabs.TabPane
                                        tab={
                                            <>
                                                <div className="img-circle-white">2</div>
                                                <span className="dark-blue">Data Access Group</span>
                                                <div className="vl"></div>
                                            </>
                                        }
                                        key="accessGroup"
                                        disabled={disableTab[1] || hasEmptyReqFields(1)}
                                    >
                                        <AccessGroupForm
                                            setActiveTabKey={setActiveTabKey}
                                            urn={urn}
                                            readOnly={readOnly}
                                            onNextClick={() => enableTab(3)}
                                            displayProjectOverview
                                            displayBusinessOverview
                                            handleCancel={() => {}}
                                        />
                                    </Tabs.TabPane>
                                    <Tabs.TabPane
                                        tab={
                                            <>
                                                <div className="img-circle-white">3</div>
                                                <span className="dark-blue">Timeline & Business Initiative</span>
                                                <div className="vl"></div>
                                            </>
                                        }
                                        key="requestOverview"
                                        disabled={disableTab[2] || hasEmptyReqFields(1)}
                                    >
                                        <RequestOverviewForm
                                            setActiveTabKey={setActiveTabKey}
                                            urn={urn}
                                            readOnly={readOnly}
                                            onNextClick={() => enableTab(4)}
                                            displayProjectOverview
                                            displayBusinessOverview
                                            handleCancel={() => {}}
                                        />
                                    </Tabs.TabPane>
                                    {dataUsageRightsOriginal?.isDescriptionJson ? (
                                        <Tabs.TabPane
                                            tab={
                                                <>
                                                    <div className="img-circle-white">4</div>
                                                    <span className="dark-blue">Intended Use</span>
                                                    <div className="vl" />
                                                </>
                                            }
                                            key="intendedUse"
                                            disabled={disableTab[3] || hasEmptyReqFields(2)}
                                        >
                                            <IntendedUseForm
                                                urn={urn}
                                                onNextClick={() => enableTab(5)}
                                                readOnly={readOnly}
                                                handleCancel={() => {}}
                                                displayIntendedUse
                                            />
                                        </Tabs.TabPane>
                                    ) : (
                                        <Tabs.TabPane
                                            tab={
                                                <>
                                                    <div className="img-circle-white">5</div>
                                                    <span className="dark-blue">Data Usage</span>
                                                    <div className="vl" />
                                                </>
                                            }
                                            key="intendedDataUsage"
                                            disabled={disableTab[3] || hasEmptyReqFields(2)}
                                        >
                                            <IntendedDataUsageForm
                                                roles={dpModalityRoles}
                                                readOnly={readOnly}
                                                onNextClick={() => enableTab(6)}
                                                displayDataUsage
                                                displayDataLinkDetails
                                                displayAttachments
                                                isModalitySecureEnabled={isModalitySecureEnabled}
                                                handleCancel={() => {}}
                                            />
                                        </Tabs.TabPane>
                                    )}

                                    {dataUsageRightsOriginal?.isDescriptionJson && (
                                        <Tabs.TabPane
                                            tab={
                                                <>
                                                    <div className="img-circle-white">5</div>
                                                    <span className="dark-blue">Data Usage</span>
                                                    <div className="vl" />
                                                </>
                                            }
                                            key="intendedDataUsage"
                                            disabled={disableTab[3] || hasEmptyReqFields(2)}
                                        >
                                            <IntendedDataUsageForm
                                                roles={dpModalityRoles}
                                                readOnly={readOnly}
                                                onNextClick={() => enableTab(6)}
                                                displayDataUsage
                                                displayDataLinkDetails
                                                displayAttachments
                                                isModalitySecureEnabled={isModalitySecureEnabled}
                                                handleCancel={() => {}}
                                            />
                                        </Tabs.TabPane>
                                    )}

                                    <Tabs.TabPane
                                        tab={
                                            <>
                                                {dataUsageRightsOriginal?.isDescriptionJson ? (
                                                    <div className="img-circle-white">6</div>
                                                ) : (
                                                    <div className="img-circle-white">5</div>
                                                )}
                                                <span className="dark-blue">
                                                    {readOnly ? 'Review' : 'Review & Submit'}
                                                    <div className="hl" />
                                                </span>
                                                <div className="vl"></div>
                                            </>
                                        }
                                        key="reviewAndSubmit"
                                        disabled={disableTab[3] || hasEmptyReqFields(2)}
                                    >
                                        <ReviewAndSubmitForm
                                            urn={urn}
                                            readOnly={readOnly}
                                            setActiveTabKey={onTabChange}
                                        />
                                    </Tabs.TabPane>
                                </>
                            )}
                            {subExtension && !subUpgrade && (
                                <>
                                    <Tabs.TabPane key="projectDescription">
                                        <ExtensionForm
                                            urn={urn}
                                            rootTaskGroupUrn={rootTaskGroupUrn}
                                            readOnly={readOnly}
                                            displayImportantInfo
                                            displayAttachments
                                            subDataMVP={data?.dfSubscription?.dfSubscriptionMVP || []}
                                        />
                                    </Tabs.TabPane>
                                </>
                            )}
                            {subUpgrade && !subExtension && (
                                <>
                                    <Tabs.TabPane key="projectDescription">
                                        <UpgradeForm
                                            urn={urn}
                                            rootTaskGroupUrn={rootTaskGroupUrn}
                                            readOnly={readOnly}
                                            displayImportantInfo
                                            displayAttachments
                                            subDataMVP={data?.dfSubscription?.dfSubscriptionMVP || []}
                                        />
                                    </Tabs.TabPane>
                                </>
                            )}
                        </Tabs>
                    </DataUsageRightsContext.Provider>
                </Spin>
            )}
        </div>
    );
};
