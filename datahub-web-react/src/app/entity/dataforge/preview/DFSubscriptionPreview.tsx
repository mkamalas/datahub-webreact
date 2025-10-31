import React from 'react';
import {
    DfSubscription,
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

export const DFSubscriptionPreview = ({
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
    subscriptionData?: DfSubscription | null;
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
            url={entityRegistry.getEntityUrl(EntityType.DfSubscription, urn)}
            name={name || ''}
            urn={urn}
            subscriptionData={subscriptionData}
            adminUsers={adminUsers || null}
            typeIcon={entityRegistry.getIcon(EntityType.DfSubscription, 14, IconStyleType.ACCENT)}
            type="Subscription"
            uniqueId={uniqueId || ''}
            tags={globalTags || undefined}
            glossaryTerms={glossaryTerms || undefined}
        />
    );
};
