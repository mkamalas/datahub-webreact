import React from 'react';
import { Typography, Popover } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { LockOutlined } from '@ant-design/icons';
import { useEntityData } from '@app/entity/shared/EntityContext';

import { HoverEntityTooltip } from '@app/recommendations/renderer/component/HoverEntityTooltip';
import TermContent from '@app/shared/tags/term/TermContent';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { EntityType, GlossaryTermAssociation } from '@types';
import { ThinDivider } from '@app/dataforge/shared';
import { getDataAssetGlossaryLockInfo, getDataProductGlossaryLockInfo, getLockInfo, getUnlockInfo } from '../../../entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';

const TermLink = styled(Link)`
    display: inline-block;
    margin-bottom: 8px;
`;

const TermWrapper = styled.span`
    display: inline-block;
    margin-bottom: 8px;
`;

interface Props {
    term: GlossaryTermAssociation;
    entityUrn?: string;
    entitySubresource?: string;
    canRemove?: boolean;
    readOnly?: boolean;
    highlightText?: string;
    fontSize?: number;
    onOpenModal?: () => void;
    refetch?: () => Promise<any>;
}

const lockInfo = (entityType: EntityType) => {
    switch (entityType) {
        case EntityType.DataProduct:
            return getDataProductGlossaryLockInfo();
        case EntityType.DataAsset:
            return getDataAssetGlossaryLockInfo();
        default:
            return getLockInfo();
    }
}

export default function StyledTerm(props: Props) {
    const { term, readOnly } = props;
    const entityRegistry = useEntityRegistry();
    const { entityType } = useEntityData();
    const isDataPlatformGlossary = term?.term?.parentNodes?.nodes?.some((node) => node?.properties?.name === 'Data Platform Glossary');

    return entityType === EntityType.Dataset || (EntityType.DataProduct && isDataPlatformGlossary) ? (
        <Popover
            overlayStyle={{ maxWidth: '271px' }}
            placement="left"
            title={
                <Typography.Text strong>
                    {entityRegistry.getDisplayName(EntityType.GlossaryTerm, term?.term)}
                </Typography.Text>
            }
            content={
                <div style={{ fontFamily: "Enterprise Sans VF" }}>
                    {term.metadataWriterAudit?.locked ? (
                        <Typography.Paragraph type="secondary">
                            <LockOutlined style={{ float: 'left', paddingRight: '8px' }} />
                            {lockInfo(entityType)}
                        </Typography.Paragraph>
                    ) : (
                        <Typography.Paragraph type="secondary">
                            {getUnlockInfo()} {term.metadataWriterAudit?.writer}.
                        </Typography.Paragraph>
                    )}
                    <ThinDivider />
                    <Typography.Paragraph type="secondary">{term.term?.properties?.description}</Typography.Paragraph>
                </div>
            }
        >
            <TermLink to={entityRegistry.getEntityUrl(EntityType.GlossaryTerm, term.term.urn)} key={term.term.urn}>
                <TermContent {...props} />
            </TermLink>
        </Popover>
    ) : (
        <HoverEntityTooltip entity={term.term}>
            <TermLink to={entityRegistry.getEntityUrl(EntityType.GlossaryTerm, term.term.urn)} key={term.term.urn}>
                <TermContent {...props} />
            </TermLink>
        </HoverEntityTooltip>
    );
}