import { Typography, Button } from 'antd';
import React, { useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';
import { ExpandedOwner } from '../../../../components/styled/ExpandedOwner/ExpandedOwner';
import { EMPTY_MESSAGES } from '../../../../constants';
import { useEntityData, useMutationUrn, useRefetch } from '../../../../EntityContext';
import { SidebarHeader } from '../SidebarHeader';
import { useGetAuthenticatedUser } from '../../../../../../useGetAuthenticatedUser';
import { EditOwnersModal } from './EditOwnersModal';
import { ENTITY_PROFILE_OWNERS_ID } from '../../../../../../onboarding/config/EntityProfileOnboardingConfig';

interface Props {
    properties?: any;
    readOnly?: boolean;
}

const EmptyContentMessage = styled(Typography.Paragraph)`
    color: #595960 !important;
    font-family: "Graphik UHG";
    font-size: 12px;
    font-style: normal;
    font-weight: 400 !important;
    line-height: 20px;
`;

export const SidebarOwnerSection = ({ properties, readOnly }: Props) => {
    const { entityType, entityData } = useEntityData();
    const mutationUrn = useMutationUrn();

    const refetch = useRefetch();
    const [showAddModal, setShowAddModal] = useState(false);
    const ownersEmpty = !entityData?.ownership?.owners?.length;
    const user = useGetAuthenticatedUser();
    const canEditOwner = entityData?.privileges?.canEditOwner || false;

    const isAdmin = user?.platformPrivileges.manageIngestion;
    const canEdit =
        canEditOwner ||
        isAdmin ||
        entityData?.privileges?.canManageChildren ||
        entityData?.privileges?.canManageEntity ||
        false;

    return (
        <div id={ENTITY_PROFILE_OWNERS_ID}>
            <SidebarHeader title="Owners" />
            <div>
                {entityData?.ownership?.owners?.map((owner) => (
                    <ExpandedOwner
                        key={owner.owner.urn}
                        entityUrn={owner.associatedUrn || mutationUrn}
                        owner={owner}
                        refetch={refetch}
                        readOnly={readOnly || !canEdit || owner?.metadataWriterAudit?.locked || false}
                    />
                ))}
                {ownersEmpty && (
                    <EmptyContentMessage type="secondary">
                        {EMPTY_MESSAGES.owners.title}. {EMPTY_MESSAGES.owners.description}
                    </EmptyContentMessage>
                )}
                {!readOnly && canEdit && (
                    <Button type={ownersEmpty ? 'default' : 'text'} onClick={() => setShowAddModal(true)}>
                        <PlusOutlined /> Add Owners
                    </Button>
                )}
            </div>
            {showAddModal && (
                <EditOwnersModal
                    urns={[mutationUrn]}
                    defaultOwnerType={properties?.defaultOwnerType}
                    hideOwnerType={properties?.hideOwnerType || false}
                    entityType={entityType}
                    refetch={refetch}
                    onCloseModal={() => {
                        setShowAddModal(false);
                    }}
                />
            )}
        </div>
    );
};
