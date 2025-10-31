import React, { useContext } from 'react';
import moment from 'moment';
import { DfSubscriptionMvpRefreshInterval, DfSubscription } from '../../../types.generated';
import { GetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import { subscriptionState, SubscriptionStatus } from '../shared';

export interface SimpleSub {
    name: string;
    askID: string;
    dates?: [moment.Moment | null, moment.Moment | null];
    refresh?: {
        interval: DfSubscriptionMvpRefreshInterval;
        // day?: number;
        // time?: number;
    };
    platform?: string;
    description?: string;
    dataProducts?: { dataProduct?: string; datasets?: string[] }[];
    groupPrefix?: string;
    readyForApproval: boolean;
    dataProductKeys?: any;
    dataProductTarget?: any;
    dataProductData?: any;
    dataProductFullData?: any;
    dataProductPackageFilter?: string;
    dataProductSearchText?: string;
    dataProductCurrentPage?: number;
}

export type UpdateChanges = (newChanges: Partial<SimpleSub>) => void;

export type ResetRootField = <K extends keyof SimpleSub>(field: K) => void;

export type UpdateRootField = <K extends keyof SimpleSub>(field: K, newVal: SimpleSub[K]) => void;

export type SubscriptionContextType = {
    urn: string;
    raw?: GetDfSubscriptionQuery['dfSubscription'];
    original?: SimpleSub;
    changes: Partial<SimpleSub>;
    loading: boolean;
    error?: any;
    refetch: (variable?: any) => Promise<any>;
    clearChanges: () => void;
    setPartialChanges: UpdateChanges;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
    changeTab: (newTab: string) => void;
    getChangeCount: () => number;
    // baseEntity: any;
    // updateEntity: UpdateEntityType<any>;
    // routeToTab: (params: { tabName: string; tabParams?: Record<string, any>; method?: 'push' | 'replace' }) => void;
    // refetch: () => Promise<any>;
};

const SubscriptionContext = React.createContext<SubscriptionContextType>({
    urn: '',
    original: undefined,
    changes: {},
    loading: true,
    setPartialChanges: () => {},
    clearChanges: () => {},
    refetch: () => Promise.resolve({}),
    resetRootField: (_field) => {},
    updateRootField: (_field, _val) => {},
    changeTab: (_newTab) => {},
    getChangeCount: () => {
        return 0;
    },
});

export default SubscriptionContext;

export const useSubscriptionURN = (): string => {
    const { urn } = useContext(SubscriptionContext);
    return urn as string;
};

export const useSubscriptionState = (): SubscriptionStatus => {
    const { raw } = useContext(SubscriptionContext);
    return subscriptionState(raw);
};

export const useSubscriptionTabs = (): Pick<SubscriptionContextType, 'changeTab'> => {
    const { changeTab } = useContext(SubscriptionContext);
    return { changeTab };
};

export const useOriginalSubscription = (): SimpleSub | undefined => {
    const { original } = useContext(SubscriptionContext);
    return original as SimpleSub | undefined;
};

// export const useSubscriptionChanges = (): [Partial<SimpleSub>, UpdateChanges] => {
//     const { changes, setPartialChanges } = useContext(SubscriptionContext);
//     return [changes as Partial<SimpleSub>, setPartialChanges];
// };

export const useEditedSubscription = (): SimpleSub => {
    const { original, changes } = useContext(SubscriptionContext);
    return { ...original, ...changes } as SimpleSub;
};

export const useFieldEditor = <K extends keyof SimpleSub>(
    field: K,
): {
    original: SimpleSub[K];
    current: SimpleSub[K];
    updateField: (newVal: SimpleSub[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(SubscriptionContext);

    const originalVal = original?.[field] as SimpleSub[K];
    const current = (field in changes ? changes[field] : originalVal) as SimpleSub[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};

const groupPrefixRe = /^[a-zA-Z0-9._-]+$/;

export const validateDfSubscription = (subscription: SimpleSub, data, urn: string, skipDataProducts?: boolean) => {
    const errors: string[] = [];
    if (!subscription.name) {
        errors.push('Name is required.');
    }
    if (!subscription.askID) {
        errors.push('ASK ID is required.');
    }

    if (!subscription.description) {
        errors.push('Request Justification is required.');
    }

    if (!subscription.groupPrefix) {
        errors.push('Group prefix is required.');
    } else if (subscription?.groupPrefix && !groupPrefixRe.test(subscription.groupPrefix)) {
        errors.push('Group prefix should only have a-z, A-Z, 0-9, . (dot), _ (underscore), and - (dash).');
    } else if (data && data.search && data.search.total > 0) {
        data.search.searchResults.forEach((result) => {
            const existingSubscription = result.entity as DfSubscription;
            if (
                existingSubscription.urn !== urn &&
                existingSubscription?.dfSubscriptionMVP?.groupPrefix === subscription.groupPrefix
            ) {
                errors.push('Group Prefix must be unique. It already is used for another subscription.');
            }
        });
    }
    if (skipDataProducts) {
        return errors;
    }

    if (subscription.dataProducts && subscription.dataProducts.length > 0) {
        subscription.dataProducts.forEach((dp) => {
            if (!dp?.dataProduct) {
                errors.push('Dataset is required.');
            }
        });
    } else {
        errors.push('Dataset is required.');
    }

    const dataProducts = subscription?.dataProducts?.map((item) => item.dataProduct);
    const duplicates = dataProducts?.filter((item, index) => dataProducts?.indexOf(item) !== index);

    if (duplicates && duplicates.length > 0) {
        errors.push('Dataset is selected twice.');
    }

    return errors;
};

export const formInputRules = {
    name: [
        {
            required: true,
            message: 'Name is required',
        },
    ],
    askId: [
        {
            required: true,
            message: 'ASK ID is required',
        },
    ],
    description: [
        {
            required: true,
            message: 'Request Justification is required',
        },
    ],
    groupPrefix: [
        {
            required: true,
            message: 'Group prefix required',
        },
        {
            pattern: groupPrefixRe,
            message: 'Group prefix should only have a-z, A-Z, 0-9, . (dot), _ (underscore), and - (dash)',
        },
    ],
    cancelReason: [
        {
            required: true,
            message: 'Cancellation reason is required',
        },
    ],
    revokationReason: [
        {
            required: true,
            message: 'Revocation reason is required',
        },
    ],
};

export const getDatasetNameFromUrn = (datasetUrn: string) => {
    let result = '';
    const [, name] = datasetUrn.split(',');
    if (name !== undefined) {
        result = name;
    }
    return result;
};

export const getDataProductNameFromUrn = (dataProductUrn: string) => {
    let result = '';
    const [name] = dataProductUrn.split(',');
    if (name !== undefined) {
        result = name.replaceAll('urn:li:dataProduct:(', '');
    }
    return result;
};
