import React, { useEffect, useState } from 'react';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, DfSubscription } from '../../../types.generated';
import { SubscriptionStatus } from '../shared';
import { ValidationBox } from './ValidationsBox';

type ExistingSubsValidationProps = {
    urn: string;
    readOnly?: boolean;
    identityName?: string;
    dataProductUrn?: string;
    onAlreadyExisting?: any;
    reviewPage?: boolean;
};
export const ExistingSubsValidation = ({
    identityName,
    dataProductUrn,
    urn,
    readOnly,
    onAlreadyExisting,
    reviewPage,
}: ExistingSubsValidationProps): JSX.Element => {
    const [alreadyExisting, setAlreadyExisting] = useState(false);

    const {
        data: subsCount,
        loading,
        error,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DfSubscription,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'identity',
                        values: [`urn:li:hcdpIdentity:${identityName}`],
                    }, {
                        field: 'inputDataProduct',
                        values: [dataProductUrn || ''],
                    }, {
                        field: 'subscriptionStatus',
                        values: ['ACTIVE', 'PENDING_APPROVAL'],
                    }]
                }],
                start: 0,
                count: 1,
            },
        },
        skip: !identityName && urn != 'new',
        fetchPolicy: 'cache-first',
    });

    useEffect(() => {
        if (
            subsCount &&
            !error &&
            !loading &&
            !readOnly &&
            subsCount?.search?.total !== 0
        ) {
            setAlreadyExisting(true);
            onAlreadyExisting?.(true);
        } else {
            setAlreadyExisting(false);
            onAlreadyExisting?.(false);
        }
    }, [subsCount, error, loading, alreadyExisting]);
    return (
        <>
            {urn === 'new' && !reviewPage && alreadyExisting && <ValidationBox id="active-subscription" />}
            {urn === 'new' && reviewPage && alreadyExisting && <ValidationBox id="active-subscription-review" />}
        </>
    );
};
