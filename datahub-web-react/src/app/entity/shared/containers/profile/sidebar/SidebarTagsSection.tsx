import { Divider } from 'antd';
import React from 'react';
import styled from 'styled-components';

import { useEntityData, useMutationUrn, useRefetch } from '@app/entity/shared/EntityContext';
import { SidebarHeader } from '@app/entity/shared/containers/profile/sidebar/SidebarHeader';
import { getNestedValue } from '@app/entity/shared/containers/profile/utils';
import {
    ENTITY_PROFILE_GLOSSARY_TERMS_ID,
    ENTITY_PROFILE_TAGS_ID,
} from '@app/onboarding/config/EntityProfileOnboardingConfig';
import { useGetAuthenticatedUser } from '../../../../../useGetAuthenticatedUser';
import { DataAsset, EntityType } from '../../../../../../types.generated';

import TagTermGroup from '@app/shared/tags/TagTermGroup';
import { NODES_TO_HIDE_DATA_ASSET, NODES_TO_HIDE_DATA_PRODUCT, OVERRIDE_TERMS_TO_SHOW, OVERRIDE_NODES_TO_SHOW, TERMS_TO_HIDE_DATA_PRODUCT } from '@app/dataforge/shared';

const StyledDivider = styled(Divider)`
    margin: 16px 0;
`;

interface Props {
    properties?: any;
    readOnly?: boolean;
}

export const SidebarTagsSection = ({ properties, readOnly }: Props) => {
    const mutationUrn = useMutationUrn();

    const { entityType, entityData } = useEntityData();

    const refetch = useRefetch();
    const user = useGetAuthenticatedUser();

    const isAdmin = user?.platformPrivileges.manageIngestion;
    const hasTagPrivilege = user?.platformPrivileges?.createTags;

    const isDataProduct = entityType === EntityType.DataProduct || false;
    const isDataAsset = entityType === EntityType.DataAsset || false;
    const parentNodeNamesToHide = isDataProduct ? NODES_TO_HIDE_DATA_PRODUCT : NODES_TO_HIDE_DATA_ASSET;


    // Check if the user is an owner of Data Asset
    let isOwner = false;
    if (isDataAsset) {
        isOwner =
            (entityData as DataAsset)?.ownership?.owners?.some(
                (owner) => (owner?.owner?.urn as string) === (user?.corpUser.urn as string),
            ) || false;
    }

    const canEditTags = entityData?.privileges?.canEditTags || isDataAsset || false;
    const canEditTerms = entityData?.privileges?.canEditTerms || isOwner || false;
    const canAddTag = properties?.hasTags && (canEditTags || hasTagPrivilege);
    const canAddTerm = properties?.hasTerms && (canEditTerms || isAdmin);

    const termsParent: any = properties?.customTermPath
        ? getNestedValue(entityData, properties?.customTermPath)
        : entityData?.glossaryTerms;
    let terms: any = termsParent?.terms;

    if (isDataAsset) {
        // Filter Application ID, Population and Data Classifications & Restrictions terms
        // in case of a Data Asset
        terms = entityData?.glossaryTerms?.terms?.filter((term) => {
            return (
                !term.term.urn.includes('urn:li:glossaryTerm:ApplicationId') &&
                !term.term.urn.includes('urn:li:glossaryTerm:Population') &&
                !term.term.urn.includes('urn:li:glossaryTerm:Classifications')
            );
        });
    }

    if (isDataProduct) {
        // Filter Package terms in case of a Data Product
        terms = entityData?.glossaryTerms?.terms?.filter((term) => {
            return (
                !term.term.urn.includes('urn:li:glossaryTerm:Package') &&
                !term.term.urn.includes('urn:li:glossaryTerm:Population') &&
                // Exclude Classifications except for Classifications.Licensed
                (!term.term.urn.includes('urn:li:glossaryTerm:Classifications') ||
                    term.term.urn === 'urn:li:glossaryTerm:Classifications.Licensed')
            );
        });
    }

    return (
        <div>
            {properties?.hasTags && (
                <span id={ENTITY_PROFILE_TAGS_ID}>
                    <SidebarHeader title="Tags" />
                    <TagTermGroup
                        editableTags={
                            properties?.customTagPath
                                ? getNestedValue(entityData, properties?.customTagPath)
                                : entityData?.globalTags
                        }
                        canAddTag={canAddTag}
                        canRemove={canEditTags}
                        showEmptyMessage
                        entityUrn={mutationUrn}
                        entityType={entityType}
                        refetch={refetch}
                        readOnly={readOnly}
                        fontSize={12}
                    />
                </span>
            )}
            {properties?.hasTerms && (
                <>
                    <StyledDivider />
                    <span id={ENTITY_PROFILE_GLOSSARY_TERMS_ID}>
                        <SidebarHeader title="Glossary Terms" />
                        <TagTermGroup
                            editableGlossaryTerms={{ terms }}
                            canAddTerm={canAddTerm}
                            canRemove={canEditTerms}
                            showEmptyMessage
                            entityUrn={mutationUrn}
                            entityType={entityType}
                            refetch={refetch}
                            readOnly={readOnly || (isDataAsset && !isOwner)}
                            parentNodeNamesToHide={(isDataProduct || isDataAsset) ? parentNodeNamesToHide : []}
                            additionalTermUrnsToHide={isDataProduct ? TERMS_TO_HIDE_DATA_PRODUCT : []}
                            overrideChildNodesToShow={isDataProduct ? OVERRIDE_NODES_TO_SHOW : undefined}
                            overrideChildTermsToShow={isDataProduct ? OVERRIDE_TERMS_TO_SHOW : undefined}
                            fontSize={12}
                        />
                    </span>
                </>
            )}
        </div>
    );
};
