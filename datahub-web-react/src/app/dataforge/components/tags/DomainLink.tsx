import React from 'react';
import { Popover, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Domain, EntityType } from '../../../../types.generated';
import { ThinDivider } from '../../shared';
import { IconStyleType } from '../../../entity/Entity';
import { HoverEntityTooltip } from '../../../recommendations/renderer/component/HoverEntityTooltip';
import { useEntityRegistry } from '../../../useEntityRegistry';

const DomainLinkContainer = styled(Link)`
    display: inline-block;
    margin-bottom: 8px;
`;

export type Props = {
    domain: Domain;
    name?: string;
    closable?: boolean;
    onClose?: (e: any) => void;
    tagStyle?: any | undefined;
    writer?: string;
};

export const DomainLink = ({ domain, name, closable, onClose, tagStyle, writer }: Props): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const urn = domain?.urn;
    const displayName = name || entityRegistry.getDisplayName(EntityType.Domain, domain);
    return writer ? (
        <Popover
            overlayStyle={{ maxWidth: '271px' }}
            placement="left"
            title={<Typography.Text strong>Domain</Typography.Text>}
            content={
                <div>
                    <Typography.Paragraph type="secondary">The field was added by {writer}</Typography.Paragraph>
                    <ThinDivider />
                    <Typography.Paragraph type="secondary">{domain.properties?.description}</Typography.Paragraph>
                </div>
            }
        >
            <DomainLinkContainer to={entityRegistry.getEntityUrl(EntityType.Domain, urn)}>
                <Tag style={tagStyle} closable={closable} onClose={onClose}>
                    <span style={{ paddingRight: '4px' }}>
                        {entityRegistry.getIcon(EntityType.Domain, 10, IconStyleType.ACCENT, undefined, domain)}
                    </span>
                    {displayName}
                </Tag>
            </DomainLinkContainer>
        </Popover>
    ) : (
        <HoverEntityTooltip entity={domain}>
            <DomainLinkContainer to={entityRegistry.getEntityUrl(EntityType.Domain, urn)}>
                <Tag style={tagStyle} closable={closable} onClose={onClose}>
                    <span style={{ paddingRight: '4px' }}>
                        {entityRegistry.getIcon(EntityType.Domain, 10, IconStyleType.ACCENT, undefined, domain)}
                    </span>
                    {displayName}
                </Tag>
            </DomainLinkContainer>
        </HoverEntityTooltip>
    );
};
