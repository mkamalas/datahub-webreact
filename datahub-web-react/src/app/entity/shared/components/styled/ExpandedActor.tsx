import { Popover, Tag, Tooltip } from 'antd';
import { TooltipPlacement } from 'antd/lib/tooltip';
import React, { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

import { CustomAvatar } from '@app/shared/avatar';
import { useEntityRegistry } from '@app/useEntityRegistry';

import { CorpGroup, CorpUser, EntityType } from '@types';

type Props = {
    actor: CorpUser | CorpGroup;
    extraProps?: string;
    tooltipPlacement?: TooltipPlacement;
    popOver?: React.ReactNode;
    closable?: boolean | undefined;
    onClose?: () => void;
};

const ActorTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;

const ActorLink = styled(Link)`
    display: block;
    white-space: nowrap;
    max-width: 170px;
    overflow: hidden;
    text-overflow: ellipsis;
`;

export const ExpandedActor = ({ actor, extraProps, tooltipPlacement, popOver, closable, onClose }: Props) => {
    const entityRegistry = useEntityRegistry();
    const actorLinkRef = useRef<HTMLAnchorElement>(null);
    const [isEllipsisActive, setIsEllipsisActive] = useState(false);

    // Check if the username without the extraprops is truncated
    useEffect(() => {
        if (actorLinkRef.current) {
            const hasEllipsis = actorLinkRef.current.scrollWidth > actorLinkRef.current.offsetWidth;
            setIsEllipsisActive(hasEllipsis);
        }
    }, []);

    let name = '';
    if (actor.__typename === 'CorpGroup') {
        name = entityRegistry.getDisplayName(EntityType.CorpGroup, actor);
    }
    if (actor.__typename === 'CorpUser') {
        name = entityRegistry.getDisplayName(EntityType.CorpUser, actor);
    }

    const pictureLink = (actor.__typename === 'CorpUser' && actor.editableProperties?.pictureLink) || undefined;

    return (
        <ActorTag onClose={onClose} closable={closable}>
            {/* Optum Customization - F1406929 */}
            {actor.urn === 'urn:li:corpuser:system' ? (
                <Tooltip
                    title={
                        <div style={{ maxWidth: 400, textAlign: 'left' }}>
                            <p>System users represent task executions on the object by producers or consumers.</p>
                            <p>
                                For more details, please refer to this link:
                                <a
                                    href="https://docs.snowflake.com/en/user-guide/tasks-intro#understanding-the-system-service"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: '#60B5FF' }}
                                >
                                    Snowflake tasks
                                </a>
                            </p>
                        </div>
                    }
                    overlayStyle={{ maxWidth: 420 }}
                    placement={tooltipPlacement}
                    color='black'
                >
                    <span>
                        <CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} hideTooltip={true} />
                        {(!popOver && <>{!extraProps ? name : name.concat(` - ${extraProps}`)} </>) || (
                            <Popover overlayStyle={{ maxWidth: 200 }} placement="left" content={popOver}>
                                {name}
                            </Popover>
                        )}
                    </span>
                </Tooltip>
            ) : (
                <ActorLink to={`${entityRegistry.getEntityUrl(actor.type, actor.urn)}`} ref={actorLinkRef}>
                    <CustomAvatar
                        name={name}
                        photoUrl={pictureLink}
                        useDefaultAvatar={false}
                        hideTooltip={!isEllipsisActive && (!extraProps || name.length <= 20)}
                    />
                    {(!popOver && (
                        <>
                            {!extraProps
                                ? name
                                : (name.length > 20 ? `${name.substring(0, 20)}...` : name).concat(` - ${extraProps}`)}
                        </>
                    )) || (
                        <Popover overlayStyle={{ maxWidth: 200 }} placement="left" content={popOver}>
                            {name}
                        </Popover>
                    )}
                </ActorLink>
            )}
        </ActorTag>
    );
};
