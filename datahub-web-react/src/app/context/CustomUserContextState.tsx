import React from 'react';
import { MemberInfo } from '../../types.generated';

export type Identity = {
    urn: string;
    dataAccessGroupId: string;
    urnQuery: string;
    rgRole: string;
    identityRole: string[];
    members: MemberInfo[];
    name?: string;
    resourceGroupAlias?: string;
    resourceGroupId: string;
    isAdmin: boolean;
    isViewer: boolean;
    askId?: string;
    linkedResources?: any[];
};

/**
 * Custom User Context State - This is a custom user context state and can be overriden by specific installations of DataHub.
 */
export type CustomUserContextState = {
    showDomainDefinition?: boolean;
    identity?: Identity[];
    datasetsCount?: number | undefined;
    tagsList?: { urn: string }[] | undefined;
    serviceAccounts?: { urn: string }[];
};

export const DEFAULT_CUSTOM_STATE: CustomUserContextState = {
    identity: undefined,
}