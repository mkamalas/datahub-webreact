import React from 'react';
import { Popover, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

import DomainIcon from '@app/domain/DomainIcon';
// import { ANTD_GRAY } from '@app/entity/shared/constants';
import { ThinDivider } from '@app/dataforge/shared';
import { HoverEntityTooltip } from '@app/recommendations/renderer/component/HoverEntityTooltip';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { Domain, EntityType } from '@types';
import SubDomainIcon from '../../domain/SubdomainIcon';

const DomainLinkContainer = styled(Link)`
    display: inline-block;
    margin-bottom: 8px;
`;

const DomainWrapper = styled.span`
    display: inline-block;
    margin-bottom: 8px;
`;

const StyledTag = styled(Tag)<{ fontSize?: number }>`
    ${(props) => props.fontSize && `font-size: ${props.fontSize}px;`}
`;

interface DomainContentProps {
    domain: Domain;
    name?: string;
    closable?: boolean;
    onClose?: (e: any) => void;
    tagStyle?: any | undefined;
    fontSize?: number;
}

function DomainContent({ domain, name, closable, onClose, tagStyle, fontSize }: DomainContentProps) {
    const entityRegistry = useEntityRegistry();

    const displayName = name || entityRegistry.getDisplayName(EntityType.Domain, domain);

    return (
        <StyledTag style={tagStyle} closable={closable} onClose={onClose} fontSize={fontSize}>
            <span style={{ paddingRight: '4px' }}>
            {(domain?.parentDomains?.count || 0) > 0 ?
                <SubDomainIcon
                    style={{
                        fontSize,
                        color: 'white',
                    }}
                /> :
                <DomainIcon
                    style={{
                        fontSize,
                        color: 'white',
                    }}
                />
            }
            </span>
            {displayName}
        </StyledTag>
    );
}

export type Props = {
    domain: Domain;
    name?: string;
    closable?: boolean;
    onClose?: (e: any) => void;
    tagStyle?: any | undefined;
    writer?: string;
    readOnly?: boolean;
    fontSize?: number;
};

export const DomainLink = ({ domain, name, closable, onClose, tagStyle, readOnly, writer, fontSize }: Props): JSX.Element => {

    const entityRegistry = useEntityRegistry();
    const urn = domain?.urn;

    if (readOnly) {
        return (
            <HoverEntityTooltip entity={domain}>
                <DomainWrapper>
                    <DomainContent
                        domain={domain}
                        name={name}
                        closable={closable}
                        onClose={onClose}
                        tagStyle={tagStyle}
                        fontSize={fontSize}
                    />
                </DomainWrapper>
            </HoverEntityTooltip>
        );
    }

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
                <DomainContent domain={domain} name={name} closable={closable} onClose={onClose} tagStyle={tagStyle} />
            </DomainLinkContainer>
        </Popover>
    ) : (
        <HoverEntityTooltip entity={domain}>
            <DomainLinkContainer to={entityRegistry.getEntityUrl(EntityType.Domain, urn)}>
                <DomainContent
                    domain={domain}
                    name={name}
                    closable={closable}
                    onClose={onClose}
                    tagStyle={tagStyle}
                    fontSize={fontSize}
                />
            </DomainLinkContainer>
        </HoverEntityTooltip>
    );
};
