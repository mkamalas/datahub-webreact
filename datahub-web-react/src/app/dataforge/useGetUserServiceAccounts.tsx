import { useEffect, useState } from 'react';
import { useGetSearchResultsQuery } from '../../graphql/search.generated';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';
import { CorpUser, EntityType } from '../../types.generated';
import { serviceAccountTypes } from './shared';

/**
 * Fetch the list of service accounts owned by the logged in user
 */

export function useGetUserServiceAccounts(skip?: boolean) {
    const me = useGetAuthenticatedUser();
    const user = me?.corpUser?.urn;
    // Get the employeeID from the user's custom properties
    const getEmployeeID = () => {
        const customProp = me?.corpUser?.properties?.customProperties?.filter(
            (prop) => prop.key === 'employeeID',
        );
        return customProp && customProp?.length > 0 ? customProp[0].value : '';
    }
    const [serviceAccounts, setServiceAccounts] = useState<any>(null);
    const {
        loading: loadingServiceAccounts,
        data: serviceAccountsData,
        error: errorServiceAccounts,
    } = useGetSearchResultsQuery({
        // Fetch the accounts owned by the user
        // Service account's employeeID is the same as the user's employeeID
        variables: {
            input: {
                type: EntityType.CorpUser,
                query: "*",
                orFilters: [{
                    and: [{
                        field: 'customProperties',
                        values:[`employeeID=${  getEmployeeID()}` || ''],
                    }]
                }],
                count: 1000,
            },
        },
        skip: skip || !user,
        fetchPolicy: 'cache-first',
    });

    // Check if the account is a service account
    const isServiceAccount = (account: any): boolean => {
        const props = (account.entity as CorpUser)?.properties?.customProperties || [];
        const accountTypeProp = props.find(prop => prop.key === 'uht-IdentityManagement-AccountType');
        // Service account type is either G or N
        return accountTypeProp && serviceAccountTypes.includes(accountTypeProp?.value || '') || false;
    }

    useEffect(() => {
        if (loadingServiceAccounts || errorServiceAccounts) {
            return;
        }
        const accts = serviceAccountsData?.search?.searchResults
            ?.filter(result => isServiceAccount(result))
            .map(result => ({
                urn: result.entity?.urn,
            }))
            .filter(account => account);
        setServiceAccounts(accts);
    }, [loadingServiceAccounts, serviceAccountsData, errorServiceAccounts, user]);

    return {
        serviceAccountsData: serviceAccounts,
        loadingServiceAccounts,
        errorServiceAccounts,
    };
}
