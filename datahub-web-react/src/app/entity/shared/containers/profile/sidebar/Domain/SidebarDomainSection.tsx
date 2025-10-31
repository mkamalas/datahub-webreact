import { EditOutlined } from '@ant-design/icons';
import { Button, Modal, Typography, message } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components/macro';

import { useEntityData, useMutationUrn, useRefetch } from '@app/entity/shared/EntityContext';
import { EMPTY_MESSAGES } from '@app/entity/shared/constants';
import { SetDomainModal } from '@app/entity/shared/containers/profile/sidebar/Domain/SetDomainModal';
import { SidebarHeader } from '@app/entity/shared/containers/profile/sidebar/SidebarHeader';
import { ENTITY_PROFILE_DOMAINS_ID } from '@app/onboarding/config/EntityProfileOnboardingConfig';
import { DomainLink } from '@app/shared/tags/DomainLink';
import { useGetAuthenticatedUser } from '../../../../../../useGetAuthenticatedUser';

import { useUnsetDomainMutation } from '@graphql/mutations.generated';

const ContentWrapper = styled.div<{ displayInline: boolean }>`
    ${(props) =>
        props.displayInline &&
        `
    display: flex;
    align-items: center;
    `}
`;

const EmptyContentMessage = styled(Typography.Paragraph)`
    color: #595960 !important;
    font-family: "Graphik UHG";
    font-size: 12px;
    font-style: normal;
    font-weight: 400 !important;
    line-height: 20px;
`;

interface PropertiesProps {
    updateOnly?: boolean;
}

interface Props {
    readOnly?: boolean;
    properties?: PropertiesProps;
}

export const SidebarDomainSection = ({ readOnly, properties }: Props) => {
    const updateOnly = properties?.updateOnly;
    const { entityType, entityData } = useEntityData();
    const refetch = useRefetch();
    const urn = useMutationUrn();
    const [unsetDomainMutation] = useUnsetDomainMutation();
    const [showModal, setShowModal] = useState(false);
    const domain = entityData?.domain?.domain;
    const writer = entityData?.domain?.metadataWriterAudit?.writer as any;
    const me = useGetAuthenticatedUser();
    const canEdit = entityData?.privileges?.canEditDomains || me?.platformPrivileges.manageIngestion || false;

    const removeDomain = (urnToRemoveFrom) => {
        unsetDomainMutation({ variables: { entityUrn: urnToRemoveFrom } })
            .then(() => {
                message.success({ content: 'Removed Package.', duration: 2 });
                refetch?.();
            })
            .catch((e: unknown) => {
                message.destroy();
                if (e instanceof Error) {
                    message.error({ content: `Failed to remove package: \n ${e.message || ''}`, duration: 3 });
                }
            });
    };

    const onRemoveDomain = (urnToRemoveFrom) => {
        Modal.confirm({
            title: `Confirm Package Removal`,
            content: `Are you sure you want to remove this package?`,
            onOk() {
                removeDomain(urnToRemoveFrom);
            },
            onCancel() {},
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };

    return (
        <div>
            <div id={ENTITY_PROFILE_DOMAINS_ID} className="sidebar-domain-section">
                <SidebarHeader title="Domain" />
                <ContentWrapper displayInline={!!domain}>
                    {domain && (
                        <DomainLink
                            domain={domain}
                            closable={canEdit && !readOnly && !updateOnly}
                            readOnly={readOnly}
                            onClose={(e) => {
                                e.preventDefault();
                                onRemoveDomain(entityData?.domain?.associatedUrn);
                            }}
                            writer={entityType === 'DATASET' && writer}
                            fontSize={12}
                        />
                    )}
                    {(!domain || !!updateOnly) && canEdit && (
                        <>
                            {!domain && (
                                <EmptyContentMessage type="secondary">
                                    {EMPTY_MESSAGES.domain.title}. {EMPTY_MESSAGES.domain.description}{' '}
                                    <a href="https://data.hcp.uhg.com/domains" target="_blank" rel="noreferrer">
                                        here
                                    </a>
                                    .
                                </EmptyContentMessage>
                            )}
                            {!readOnly && (
                                <Button type="default" onClick={() => setShowModal(true)}>
                                    <EditOutlined /> Set Domain
                                </Button>
                            )}
                        </>
                    )}
                </ContentWrapper>
                {showModal && (
                    <SetDomainModal
                        urns={[urn]}
                        refetch={refetch}
                        onCloseModal={() => {
                            setShowModal(false);
                        }}
                    />
                )}
            </div>
        </div>
    );
};
