import React from 'react';
import {
    DfSubscriptionBundle,
    EntityType,
    GlobalTags,
    GlossaryTerm,
    Maybe,
    MemberInfo,
    Owner
} from '../../../../types.generated';
import DefaultPreviewCard from '../../../preview/DefaultPreviewCard';
import { useEntityRegistry } from '../../../useEntityRegistry';
import {IconStyleType} from "../../Entity";

export const DFSubscriptionBundlePreview = ({
    urn,
    name,
    uniqueId,
    members,
    subscriptionData,
    globalTags,
    glossaryTerm,
}: {
    urn: string;
    name: string;
    uniqueId?: string | null;
    owners?: Array<Owner> | null;
    members?: Maybe<Array<Maybe<MemberInfo>>> | null;
    subscriptionData?: DfSubscriptionBundle | null;
    globalTags?: GlobalTags | null;
    glossaryTerm?: GlossaryTerm | null;
}): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const glossaryTerms = {
        terms: glossaryTerm ? [{ term: glossaryTerm}] : []
    };
    const adminUsers = members?.filter(
        (member) => member?.role === 'ADMIN'
    );
    return (
        <DefaultPreviewCard
            url={entityRegistry.getEntityUrl(EntityType.DfSubscriptionBundle, urn)}
            name={name || ''}
            urn={urn}
            subscriptionData={subscriptionData}
            adminUsers={adminUsers || null}
            typeIcon={entityRegistry.getIcon(EntityType.DfSubscriptionBundle, 14, IconStyleType.ACCENT)}
            type="Subscription"
            uniqueId={uniqueId || ''}
            tags={globalTags || undefined}
            glossaryTerms={glossaryTerms || undefined}
        />
    );
};
