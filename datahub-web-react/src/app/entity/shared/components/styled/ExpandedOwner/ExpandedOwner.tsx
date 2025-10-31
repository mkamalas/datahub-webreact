import { Modal, Tag, message } from 'antd';
import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';

import analytics, { EntityActionType, EventType } from '@app/analytics';
import { useEntityData } from '@app/entity/shared/EntityContext';
import OwnerContent from '@app/entity/shared/components/styled/ExpandedOwner/OwnerContent';
import { getNameFromType } from '@app/entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';
import { useEmbeddedProfileLinkProps } from '@app/shared/useEmbeddedProfileLinkProps';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { useRemoveOwnerMutation } from '@graphql/mutations.generated';
import { EntityType, Owner } from '@types';

const OwnerTag = styled(Tag)`
    margin: 0;
    padding: 2px;
    padding-right: 6px;
    display: inline-flex;
    align-items: center;
`;

type Props = {
    entityUrn?: string;
    resourceEntityType?: EntityType;
    owner: Owner;
    hidePopOver?: boolean | undefined;
    refetch?: () => Promise<any>;
    readOnly?: boolean;
    removeParentCallback?: (name: string) => any;
};

export const ExpandedOwner = ({ entityUrn, resourceEntityType, owner, hidePopOver, refetch, readOnly, removeParentCallback }: Props) => {
    const entityRegistry = useEntityRegistry();
    const { entityType } = useEntityData();
    const linkProps = useEmbeddedProfileLinkProps();
    const [removeOwnerMutation] = useRemoveOwnerMutation();
    let currentEntity = entityType;
    if (resourceEntityType) {
        currentEntity = resourceEntityType;
    }
    let name = '';
    if (owner.owner.__typename === 'CorpGroup') {
        name = entityRegistry.getDisplayName(EntityType.CorpGroup, owner.owner);
    }
    if (owner.owner.__typename === 'CorpUser') {
        name = entityRegistry.getDisplayName(EntityType.CorpUser, owner.owner);
    }
    const pictureLink =
        (owner.owner.__typename === 'CorpUser' && owner.owner.editableProperties?.pictureLink) || undefined;
    const onDelete = async () => {
        if (!entityUrn) {
            return;
        }
        try {
            await removeOwnerMutation({
                variables: {
                    input: {
                        ownerUrn: owner.owner.urn,
                        resourceUrn: entityUrn,
                        ownershipTypeUrn: owner?.ownershipType?.urn,
                    },
                },
            });
            message.success({ content: 'Owner Removed', duration: 2 });
            analytics.event({
                type: EventType.EntityActionEvent,
                actionType: EntityActionType.UpdateOwnership,
                entityType,
                entityUrn,
            });
        } catch (e: unknown) {
            message.destroy();
            if (e instanceof Error) {
                message.error({ content: `Failed to remove owner: \n ${e.message || ''}`, duration: 3 });
            }
        }
        refetch?.();
    };
    const onClose = (e) => {
        e.preventDefault();
        Modal.confirm({
            title: `Do you want to remove ${name}?`,
            content: `Are you sure you want to remove ${name} as an owner? 
            If you proceed with this request, ${name} will lose future editing capabilities for this ${currentEntity
                .replaceAll('_', ' ')
                .toLowerCase()}.`,
            onOk() {
                if (removeParentCallback && resourceEntityType) {
                    removeParentCallback?.(owner.owner.urn);
                    return;
                }
                onDelete();
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    return (
        <OwnerTag onClose={onClose} closable={!!entityUrn && !readOnly}>
            {readOnly && <OwnerContent name={name} owner={owner} hidePopOver={hidePopOver} pictureLink={pictureLink} />}
            {!readOnly && (
                <Link to={`${entityRegistry.getEntityUrl(owner.owner.type, owner.owner.urn)}/owner of`} {...linkProps}>
                    <OwnerContent
                        name={name}
                        owner={owner}
                        hidePopOver={hidePopOver}
                        pictureLink={pictureLink}
                    />
                </Link>
            )}
        </OwnerTag>
    );
};
