import React from 'react';
import styled from 'styled-components';
import { Tag, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import { EntityType, Owner } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { CustomAvatar } from '../../shared/avatar';
import { getNameFromType } from '../../entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';

type OwnerProps = {
    owner: Owner;
};

export const OwnerPreview = ({ owner }: OwnerProps) => {
    const entityRegistry = useEntityRegistry();
    const OwnerTag = styled(Tag)`
        padding: 2px;
        padding-right: 6px;
        margin-bottom: 8px;
        display: inline-flex;
        align-items: center;
    `;

    let name = '';
    if (owner.owner.__typename === 'CorpGroup') {
        name = entityRegistry.getDisplayName(EntityType.CorpGroup, owner.owner);
    }
    if (owner.owner.__typename === 'CorpUser') {
        name = entityRegistry.getDisplayName(EntityType.CorpUser, owner.owner);
    }

    const pictureLink =
        (owner.owner.__typename === 'CorpUser' && owner.owner.editableProperties?.pictureLink) || undefined;

    return (
        <OwnerTag>
            <Link to={`/${entityRegistry.getPathName(owner.owner.type)}/${owner.owner.urn}`}>
                <CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} />
                <Tooltip placement="top" title={owner && owner.type && getNameFromType(owner.type)}>
                    {name}
                </Tooltip>
            </Link>
        </OwnerTag>
    );
};
