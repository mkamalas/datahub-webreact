import { useEffect, useState } from 'react';

import { useUserContext } from '../context/useUserContext';
import { Identity } from '../context/CustomUserContextState';
import { useGetSearchResultsForMultipleQuery } from '../../graphql/search.generated';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';
import { useGetResourceGroupsQuery } from '../../graphql/dataPlatform.generated';
import { EntityType, HcdpIdentity, SortOrder } from '../../types.generated';
import { isMemberActive } from './shared';
import { useGetUserServiceAccounts } from './useGetUserServiceAccounts';

/**
 * Fetch a list of identities of logged in user
 */

function updateState(userContext, newIdentity, serviceAccounts) {
    userContext.updateState({
        ...userContext.state,
        customState: {
            ...userContext.state.customState,
            identity: newIdentity,
            serviceAccounts
        },
    });
}
export function useGetIdentityUrns(skip?: boolean) {
    const userContext = useUserContext();
    const me = useGetAuthenticatedUser();
    const user = me?.corpUser?.urn;
    const identity = userContext?.state?.customState?.identity;
    const identityUrns = userContext?.state?.customState?.identity?.map((id) => id.urn);
    const [userResourceGroups, setUserResourceGroups] = useState<any>();
    const [dataAccessGroupList, setDataAccessGroupList] = useState<any>();
    const { serviceAccountsData, loadingServiceAccounts, errorServiceAccounts } = useGetUserServiceAccounts(skip);

    const {
        loading: rGListLoading,
        data: RGList,
        error: rGListError,
    } = useGetResourceGroupsQuery({
        variables: {
            // Uncomment the below line for local testing
            // userUrn: 'urn:li:corpuser:mkamalas',
            userUrn: user,
        },
        skip: skip || !user || loadingServiceAccounts || !!identityUrns,
        fetchPolicy: 'cache-first',
    });

    useEffect(() => {
        if (!rGListLoading && !rGListError) {
            setUserResourceGroups(RGList?.getResourceGroups?.map((rg) => rg?.name) || []);
        }
    }, [rGListLoading, RGList, rGListError]);

    const {
        data: dagsList,
        loading: dagsListLoading,
        error: dagsListError,
    } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                sortInput: {
                    sortCriterion: {
                        field: 'dataAccessGroupName',
                        sortOrder: SortOrder.Descending,
                    },
                },
                types: [EntityType.HcdpIdentity],
                query: '',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'user',
                                values: [user || '', ...(serviceAccountsData?.map((sa) => sa.urn) || [])],
                            },
                        ],
                    },
                    {
                        and: [{ field: 'resourceGroupId', values: userResourceGroups }],
                    },
                ],
                start: 0,
                count: 1000,
            },
        },
        skip: skip || !user || !userResourceGroups || loadingServiceAccounts || !RGList || !!identityUrns,
        fetchPolicy: 'cache-first',

    });

    const failedCall = dagsListError || errorServiceAccounts

    useEffect(() => {
        setDataAccessGroupList(dagsList);
    }, [dagsList, userResourceGroups])


    useEffect(() => {
        if (dagsListLoading || dagsListError || loadingServiceAccounts || errorServiceAccounts || !RGList || rGListLoading) {
            return;
        }

        const dagSearchList = dataAccessGroupList?.searchAcrossEntities?.searchResults;
        const dagIdentity: Identity[] =
            dagSearchList
                ?.map((id) => id?.entity as HcdpIdentity)
                ?.map((id) => {
                    const isAdmin = id?.members?.some(
                        (member) =>
                            member?.role === 'ADMIN' && isMemberActive(member) && member?.user?.urn === user,
                    );
                    const isViewer = id?.members?.some(
                        (member) =>
                            member?.role === 'VIEWER' &&
                            member?.status === 'APPROVED' &&
                            member?.user?.urn === user || (serviceAccountsData?.some((sa) => sa.urn === member?.user?.urn)),
                    );
                    const identityRole = id?.members
                        ?.filter((member) => member?.status === 'APPROVED' && member?.user?.urn === user || (serviceAccountsData?.some((sa) => sa.urn === member?.user?.urn)))
                        .map((member) => member?.role);
                    const askId = id?.info?.aideID;
                    return {
                        urn: id.urn,
                        dataAccessGroupId: id?.dataAccessGroupId,
                        urnQuery: `"${id.urn}"`,
                        members: id?.members,
                        name: id?.info?.dataAccessGroupName,
                        resourceGroupAlias: id?.info?.resourceGroupAlias,
                        resourceGroupId: id?.info?.resourceGroupId,
                        partnerStatuses: id?.partnerStatuses,
                        userProvisioningStatuses: id?.userProvisioningStatuses,
                        rgRole: '',
                        identityRole,
                        isAdmin,
                        isViewer,
                        askId,
                        linkedResources: id?.linkedResources,
                    } as Identity;
                }) || [];

        const newIdentity = dagIdentity
            .map((x) => {
                const y = RGList?.getResourceGroups?.find((item) => x.resourceGroupId === item?.name);
                if (y) {
                    return { ...x, rgRole: y.role };
                }
                return x;
            })
            .sort((a, b) => a?.resourceGroupAlias?.localeCompare(b?.resourceGroupId || '') || 0);

        updateState(userContext, newIdentity, serviceAccountsData);

    }, [dataAccessGroupList, serviceAccountsData]);

    return {
        identity: failedCall ? [] : identity,
        loading: failedCall ? false : (dagsListLoading || !identityUrns || loadingServiceAccounts || rGListLoading),
        error: failedCall,
        me
    };
}
