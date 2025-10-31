import * as faker from 'faker';
import { v4 as uuid } from 'uuid';
import {
    Dataset,
    DataProduct,
    DfSubscription,
    DfSubscriptionMvpRefreshInterval,
    EntityType,
} from '../../../types.generated';

export type DfSubscriptionEntityArg = {
    platform?: string;
    name?: string;
    id?: string;
    description?: string;
    removed?: boolean;
    dataProduct?: DataProduct;
    datasets?: Dataset[];
};

export const dfSubscriptionEntity = ({
    id = uuid(),
    name = faker.company.bs(),
    description = `${faker.commerce.productDescription()}`,
    // platform = ['kafka', 'bigquery', 's3', 'snowflake'][Math.floor(Math.random() * 4)],
    removed = false,
    dataProduct = { urn: '', type: EntityType.DataProduct, name: '' },
    datasets = [],
    platform = '',
}: DfSubscriptionEntityArg): DfSubscription => {
    // Starts anywhere from 5 months ago to a month from now
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + (Math.random() * 180 - 5 * 30));

    // Ends anywhere from a week to a year after start
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + (Math.random() * 365 + 7));

    return {
        urn: `urn:li:dfSubscription:(${name},${id?.toLowerCase()})`,
        type: EntityType.DfSubscription,
        name,
        subscriptionId: id,
        info: {
            description,
            __typename: 'DFSubscriptionInfo',
        },
        status: {
            removed,
            __typename: 'Status',
        },
        globalTags: undefined,
        dfSubscriptionMVP: {
            dataProductModality: {
                __typename: 'DataProductModalityInput',
                dataProduct,
                datasets,
                platform: {
                    urn: platform,
                    type: EntityType.DataPlatform,
                    name: platform,
                },
            },
            errors: [],
            readyForApproval: Math.random() > 0.5,
            hasNotifiedApprovers: false,
            startDate: startDate.valueOf(),
            endDate: endDate.valueOf(),
            creationTimestamp: startDate.valueOf() - 24 * 60 * 60000,
            submissionTimestamp: startDate.valueOf() - 24 * 60 * 60000,
            editTimestamp: startDate.valueOf() - 24 * 60 * 60000,
            timestamp: startDate.valueOf() - 24 * 60 * 60000,
            refresh: {
                interval: [
                    DfSubscriptionMvpRefreshInterval.Never,
                    DfSubscriptionMvpRefreshInterval.Daily,
                    DfSubscriptionMvpRefreshInterval.Weekly,
                    DfSubscriptionMvpRefreshInterval.Monthly,
                ][Math.floor(Math.random() * 4)],
                day: Math.floor(Math.random() * 7),
                time: Math.floor(Math.random() * 24 * 60) * 60 * 1000, // ms?
                __typename: 'DFSubscriptionMVPRefreshConfig',
            },
            __typename: 'DFSubscriptionMVP',
        },
        relationships: null,
        editableProperties: null,
        __typename: 'DFSubscription',
    };
};
