import { fetchDataAccessGroupId, isJsonString } from '@src/app/dataforge/shared';
import { AttachmentInput, DataProduct, DataProductModality, DfSubscription, DfSubscriptionBundle, DfSubscriptionBundleUpgradeExtendInput, DfSubscriptionMvpRefreshInterval, DfSubscriptionUpdateInput, SubscriptionStatus, SubscriptionUpgradeStatus } from '@src/types.generated';
import moment from 'moment';
import { createContext, useContext } from 'react';

export interface BundledSubscription {
    name: string;
    dataAccessGroup: any;
    attachments: AttachmentInput[];
    associatedSubscriptions: DfSubscription[];
    additionFormAttachments: AttachmentInput[];
    additionFormProducts: any;
    needToAddNewProduct: string;
    extendAccessTimeline: boolean;
    extensionProducts: any[];
    extensionStartDate: moment.Moment | null;
    extensionEndDate: moment.Moment | null;
    extensionExplanation: string;
    currentProgress: string;
    additionalTimeRisks: string;
    chosenUpgradeProductVersion: any[];
    needToUpgradeProduct: string;
    isFormAttested: boolean;
}

export type ResetRootField = <K extends keyof BundledSubscription>(field: K) => void;

export type UpdateRootField = <K extends keyof BundledSubscription>(field: K, newVal: BundledSubscription[K]) => void;

export type UpdateChanges = (newChanges: Partial<BundledSubscription>) => void;

export const BundledSubscriptionContext = createContext<{
    urn: string;
    rawData?: DfSubscriptionBundle | null;
    original?: BundledSubscription;
    changes: Partial<BundledSubscription>;
    loading: boolean;
    refetch: () => Promise<any>;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
    updateBundle: UpdateChanges,
    clearChanges: () => void;
    changeTab: (newTab: string) => void;
}>({
    urn: '',
    rawData: null,
    original: undefined,
    changes: {},
    loading: true,
    clearChanges: () => {},
    refetch: () => Promise.resolve({}),
    resetRootField: (_field) => {},
    updateRootField: (_field, _val) => {},
    updateBundle: (_newChanges) => {},
    changeTab: (_newTab) => {},
});

export const addBundledSubscriptionInput = (modifiedBundledSubscription: BundledSubscription, rootTaskGroup: string, scenario: string): DfSubscriptionBundleUpgradeExtendInput => {
    let extensionSubscriptionUrns = modifiedBundledSubscription?.extensionProducts?.map((item) => JSON.parse(item).subscriptionUrn) || [];
    let upgradeSubscriptionUrns = modifiedBundledSubscription?.chosenUpgradeProductVersion?.map((item) => JSON.parse(item).subscriptionUrn) || [];
    // create a map of upgrade subscription urns to their end dates for ONLY PURE upgrade cases - we need to retain the end date for each upgrade
    let upgradeSubscriptionMap = modifiedBundledSubscription?.chosenUpgradeProductVersion?.reduce((acc, item) => {
        const parsedItem = JSON.parse(item);
        acc[parsedItem.subscriptionUrn] = moment(parsedItem.endDate);
        return acc;
    }, {} as Record<string, moment.Moment>) || {};
    // find overlap in extension and upgrade
    const bothUpgradeAndExtensionUrns = extensionSubscriptionUrns.filter((urn) => upgradeSubscriptionUrns.includes(urn));
    upgradeSubscriptionMap = Object.fromEntries(
        Object.entries(upgradeSubscriptionMap).filter(([key]) => !bothUpgradeAndExtensionUrns.includes(key))
    );
    // remove the overlap from extension list as well - we will handle those in upgrade input
    extensionSubscriptionUrns = extensionSubscriptionUrns.filter((urn) => !bothUpgradeAndExtensionUrns.includes(urn));
    let input: DfSubscriptionBundleUpgradeExtendInput = {
        attachments: [],
        dfSubscriptionExtensionInput: undefined,
        dfSubscriptionUpgradeInput: undefined,
    };

    // for cases in which the user has selected both upgrade and extension on same product, we need to create an input for both
    const additionalUpgradeInputsOfExtension = (bothUpgradeAndExtensionUrns).map((urn) => ({
        urn: urn,
        rootTaskGroupUrn: rootTaskGroup || '',
        upgradeDescription: modifiedBundledSubscription?.needToUpgradeProduct || '',
        endDate: modifiedBundledSubscription?.extensionEndDate?.valueOf() || moment(null).valueOf(),
        extensionDescription: modifiedBundledSubscription?.extensionExplanation  || '',
        accomplishments: modifiedBundledSubscription?.currentProgress || '',
        risksAssociated: modifiedBundledSubscription?.additionalTimeRisks || '',
    })) || {}
    
    input = {
        attachments: modifiedBundledSubscription?.attachments?.map((item) => ({
            id: item?.id,
            name: item?.name,
            type: item?.type,
            data: item?.data || '',
            size: item?.size,
        })),
        dfSubscriptionUpgradeInput: Object.entries(upgradeSubscriptionMap).map(([key, value]) => ({
            urn: key,
            rootTaskGroupUrn: rootTaskGroup || '',
            upgradeDescription: modifiedBundledSubscription?.needToUpgradeProduct || '',
            endDate: (value as moment.Moment).valueOf() || modifiedBundledSubscription?.extensionEndDate?.valueOf() || moment(null).valueOf(),
        })).concat(additionalUpgradeInputsOfExtension) || [],
        dfSubscriptionExtensionInput: extensionSubscriptionUrns.map((urn) => ({
            urn: urn,
            accomplishments: modifiedBundledSubscription?.currentProgress || '',
            risksAssociated: modifiedBundledSubscription?.additionalTimeRisks || '',
            rootTaskGroupUrn: rootTaskGroup || '',
            description: modifiedBundledSubscription?.extensionExplanation || '',
            endDate: modifiedBundledSubscription?.extensionEndDate?.valueOf() || moment(null).valueOf(),
            startDate: modifiedBundledSubscription?.extensionStartDate?.valueOf() || moment(null).valueOf(),
        })) || [],
    };
    return input;
}

export const addAdditionInputs = (modifiedDataUsageRights: BundledSubscription): DfSubscriptionUpdateInput[] => {
    
    const dfSubscriptionInputs: DfSubscriptionUpdateInput[] = [];
    const startDate = moment().valueOf();

    // Find the maximum endDate from associatedSubscriptions
    let endDate = modifiedDataUsageRights?.associatedSubscriptions?.reduce((maxDate, subscription) => {
        const subscriptionEndDate = moment(subscription?.dfSubscriptionMVP?.endDate).valueOf();
        return subscriptionEndDate > maxDate ? subscriptionEndDate : maxDate;
    }, 0);
    
    if (endDate && endDate < startDate) {
        // Add 30 days to the end date
        endDate = moment(startDate).add(30, 'days').valueOf();
    }

    modifiedDataUsageRights?.additionFormProducts?.forEach((dataProduct) => {
        dataProduct?.modalities.forEach((modality: DataProductModality) => {
            
            const dfSubscriptionInput: DfSubscriptionUpdateInput = {

                editableProperties: {
                    description: modifiedDataUsageRights?.name,
                },
                name: modifiedDataUsageRights?.name,
                hcdpIdentityUrn:
                    modifiedDataUsageRights?.dataAccessGroup &&
                    isJsonString(modifiedDataUsageRights?.dataAccessGroup) &&
                    JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.name !== ''
                        ? `urn:li:hcdpIdentity:${fetchDataAccessGroupId(modifiedDataUsageRights?.dataAccessGroup)}`
                        : '',
                mvpUpdate: {
                    dataProductModality: {
                        dataProduct: dataProduct?.productUrn || '',
                        platformInstance: {
                            platform: modality?.platform?.urn || '',
                            instance: modality?.platformInstance?.urn || '',
                        },
                    },
                    startDate: startDate,
                    endDate: endDate,
                    readyForApproval: true,
                    groupPrefix: modifiedDataUsageRights?.name,
                    refresh: {
                        interval: DfSubscriptionMvpRefreshInterval.Never,
                        day: 0,
                        time: 0,
                    },
                },
                attachments: modifiedDataUsageRights?.attachments?.map((item) => ({
                    id: item?.id,
                    name: item?.name,
                    type: item?.type,
                    data: item?.data || '',
                    size: item?.size,
                })),
            };
            modifiedDataUsageRights?.associatedSubscriptions?.filter((subscription) => {
                return subscription?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn === dataProduct?.productUrn &&
                    subscription?.dfSubscriptionMVP?.dataProductModality?.platform?.urn === modality?.platform?.urn &&
                    subscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.urn === modality?.platformInstance?.urn &&
                    subscription?.dfSubscriptionMVP?.status === SubscriptionStatus.PendingApproval;
            }).forEach((subscription) => {
                dfSubscriptionInput.mvpUpdate.urn = subscription?.urn;
            });
            dfSubscriptionInputs.push(dfSubscriptionInput);
        });
    });
    return dfSubscriptionInputs;
};

export const formInputRules = {
    extensionProducts: [
        {
            required: true,
            message: 'Product(s) for extension are required.',
        },
    ],
    extensionExplanation: [
        {
            required: true,
            message: 'An explanation for the subscription extension is required.',
        }
    ],
    currentProgress: [
        {
            required: true,
            message: 'Accomplishments during current use is required',
        },
    ],
    additionalTimeRisks: [
        {
            required: true,
            message: 'Risks during additional time is required',
        },
    ],
    extensionEndDate: [
        {
            required: true,
            message: 'Extension end date is required',
        },
    ],
    needToAddNewProduct: [
        {
            required: true,
            message: 'Please explain why you need to add the new product(s).',
        },
    ],
    additionFormProducts: [
        {
            required: true,
            message: 'Product(s) for addition are required.',
        },
    ],
    chosenUpgradeProductVersion: [
        {
            required: true,
            message: 'Product(s) for upgrade are required.',
        },
    ],
    needToUpgradeProduct: [
        {
            required: true,
            message: 'Please explain why you need to access the new version of the Data Product(s).',
        },
    ],
};

export const validateBundledSubscription = (
    bundledSubsciption: BundledSubscription | Partial<BundledSubscription>,
    workFlowStep: number
) => {
    const errors: string[] = [];

    switch (workFlowStep) {
        case 1:
            if (!bundledSubsciption?.extensionProducts || bundledSubsciption?.extensionProducts?.length === 0) {
                errors.push('Product(s) for extension are required.');
            }
            if (bundledSubsciption?.extensionStartDate === null) {
                errors.push('Start date for extension is required.');
            }
            if (bundledSubsciption?.extensionEndDate === null) {
                errors.push('End date for extension is required.');
            }
            if (bundledSubsciption?.extensionExplanation === '') {
                errors.push('An explanation for the subscription extension is required.');
            }
            if (bundledSubsciption?.currentProgress === '') {
                errors.push('Accomplishments during current use is required.');
            }
            if (bundledSubsciption?.additionalTimeRisks === '') {
                errors.push('Additional time risks are required.');
            }
            break;
        case 2:
            if (!bundledSubsciption?.chosenUpgradeProductVersion || bundledSubsciption?.chosenUpgradeProductVersion?.length === 0) {
                errors.push('Product(s) for upgrade are required.');
            }
            if (!bundledSubsciption?.needToUpgradeProduct) {
                errors.push('Explaiation of need to access the new version of the Data Product(s) is required.');
            }
            break;
        case 3:
            if (!bundledSubsciption?.additionFormProducts || bundledSubsciption?.additionFormProducts.length === 0) {
                errors.push('Product(s) for addition are required.');
            }
            break;
        default:
            break;   
    }
    return errors;
};

export function useBundledSubscriptionContext() {
    return useContext(BundledSubscriptionContext);
}

export const useEditedBundledSubscription = (): BundledSubscription => {
    const { original, changes } = useContext(BundledSubscriptionContext);
    return { ...original, ...changes } as BundledSubscription;
};

export const useFieldEditor = <K extends keyof BundledSubscription>(
    field: K,
): {
    original: BundledSubscription[K];
    current: BundledSubscription[K];
    updateField: (newVal: BundledSubscription[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(BundledSubscriptionContext);

    const originalVal = original?.[field] as BundledSubscription[K];
    const current = (field in changes ? changes[field] : originalVal) as BundledSubscription[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};
