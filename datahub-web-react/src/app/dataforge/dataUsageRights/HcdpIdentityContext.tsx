import React, { useContext } from 'react';
import { EntityType, GlossaryTerm, Owner, OwnershipType } from '../../../types.generated';
import { GetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import { countryListAlpha2 } from '../shared';
import { isServiceAccount } from './AccessGroupManager';

type HcdpIdentityMembers = {
    user?: Owner | undefined;
    status?: string | undefined;
    statusDate?: string | undefined;
    role?: string[] | null | any;
};

export interface HcdpIdentity {
    urn: string;
    resourceGroupId: string;
    aideId?: string | null;
    members?: HcdpIdentityMembers[] | null | any;
}

export type UpdateChanges = (newChanges: Partial<HcdpIdentity>) => void;
export type ResetRootField = <K extends keyof HcdpIdentity>(field: K) => void;
export type UpdateRootField = <K extends keyof HcdpIdentity>(field: K, newVal: HcdpIdentity[K]) => void;

export type HcdpIdentityContextType = {
    urn: string;
    raw?: GetHcdpIdentityQuery['hcdpIdentity'];
    original?: HcdpIdentity;
    changes: Partial<HcdpIdentity>;
    loading: boolean;
    error?: any;
    refetch: () => Promise<any>;
    clearChanges: () => void;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
};

const HcdpIdentityContext = React.createContext<HcdpIdentityContextType>({
    urn: '',
    original: undefined,
    changes: {},
    loading: true,
    clearChanges: () => {},
    refetch: () => Promise.resolve({}),
    resetRootField: (_field) => {},
    updateRootField: (_field, _val) => {},
});

export default HcdpIdentityContext;

export const useEditedHcdpIdentity = (): HcdpIdentity => {
    const { original, changes } = useContext(HcdpIdentityContext);
    return { ...original, ...changes } as HcdpIdentity;
};

export const useFieldEditor = <K extends keyof HcdpIdentity>(
    field: K,
): {
    original: HcdpIdentity[K];
    current: HcdpIdentity[K];
    updateField: (newVal: HcdpIdentity[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(HcdpIdentityContext);

    const originalVal = original?.[field] as HcdpIdentity[K];
    const current = (field in changes ? changes[field] : originalVal) as HcdpIdentity[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};

const getUser = (member) => {
    return {
        associatedUrn: member?.urn,
        type: OwnershipType.Dataowner,
        __typename: 'Owner',
        owner: {
            owner: {
                __typename: 'CorpUser',
                type: EntityType.CorpUser,
                urn: member?.urn,
                username: member?.username,
                properties: {
                    displayName: member?.properties?.displayName,
                    firstName: member?.properties?.firstName,
                    lastName: member?.properties?.lastName,
                    fullName: member?.properties?.fullName,
                    active: true,
                },
            },
        },
    };
};

export const getCountryName = (countryCode) => {
    return countryCode?.length === 0 ? '' : countryListAlpha2[countryCode];
};

export const queryResultToHcdpIdentity = (
    urn: string,
    resourceGroupId?: string,
    aideId?: string,
    resourceGroupAlias?: string,
    defaultMember?: any,
    hcdpIdentity?: GetHcdpIdentityQuery['hcdpIdentity'],
) => {
    return {
        urn: hcdpIdentity?.urn || urn || '',
        resourceGroupId: hcdpIdentity?.dataAccessGroupId || resourceGroupId || '',
        aideId: hcdpIdentity?.info?.aideID || aideId || '',
        resourceGroupAlias:  hcdpIdentity?.info?.resourceGroupAlias || resourceGroupAlias || '',
        aideIdTerm: hcdpIdentity?.info?.aideIdTerm || undefined,
        members: hcdpIdentity?.members
            ? hcdpIdentity?.members?.map((member) => { 
                  return {
                      user: getUser(member?.user),
                      status: member?.status,
                      statusMessage: member?.statusMessage,
                      statusDate: member?.lastModified?.time,
                      role: member?.role,
                      country: getCountryName(member?.user?.properties?.countryCode),
                      department: member?.user?.properties?.departmentName || '',
                      isServiceAccount: isServiceAccount(member?.user),
                  };
              })
            : [defaultMember],
    };
};
