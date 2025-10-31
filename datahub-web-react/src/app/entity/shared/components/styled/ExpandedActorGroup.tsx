import { Popover, Typography, Tooltip, Progress } from 'antd';
import { FormOutlined } from '@ant-design/icons';
import React from 'react';
import styled from 'styled-components';

import { ExpandedActor } from '@app/entity/shared/components/styled/ExpandedActor';

import { CorpGroup, CorpUser, EntityType } from '@types';
import { Link } from 'react-router-dom';
import useEntityRegistry from '@src/app/useEntityRegistry';
import { useGetLastMonthUsageAggregationsQuery } from '@src/graphql/dataset.generated';

const PopoverActors = styled.div`
    max-width: 600px;
    margin: 5px 5px 0 5px;
`;

const ActorsContainer = styled.div`
    display: flex;
    justify-content: right;
    flex-wrap: wrap;
    align-items: center;
`;

const RemainderText = styled(Typography.Text)`
    display: flex;
    justify-content: right;
    margin-right: 8px;
`;

type ActorWithProps = {
    actor: CorpUser | CorpGroup;
    extraProps: any;
};

type Props = {
    actors?: Array<CorpUser | CorpGroup>;
    actorsWithProps?: Array<ActorWithProps>;
    max: number;
    onClose?: (actor: CorpUser | CorpGroup) => void;
    containerStyle?: any;
    isTopUsers?: boolean;
    isOwners?: boolean;
    urn?: string;
};

const DEFAULT_MAX = 10;

export const ExpandedActorGroup = ({ actors, actorsWithProps, max = DEFAULT_MAX, onClose, containerStyle, isTopUsers, isOwners, urn }: Props) => {
    const { data: usageStatsData } = useGetLastMonthUsageAggregationsQuery({
        variables: { urn: urn as string },
        skip: !urn,
    });

    let finalActors;
    let remainder;
    const totalUsers = usageStatsData?.dataset?.usageStats?.aggregations?.uniqueUserCount ?? 0;
    const entityRegistry = useEntityRegistry();
    const users = usageStatsData?.dataset?.usageStats?.aggregations?.users || [];
    const count = users.map((user) => user?.count || 0);
    const userQueryCount = count.map((userCount) => userCount || 0);

    if (actorsWithProps !== undefined) {
        finalActors = actorsWithProps?.length > max ? actorsWithProps?.slice(0, max) : actorsWithProps;
        remainder = actorsWithProps.length > max ? actorsWithProps.length - max : undefined;
    } else if (actors !== undefined) {
        finalActors = actors.length > max ? actors?.slice(0, max) : actors;
        remainder = actors.length > max ? actors.length - max : undefined;
    }

    return (
        <>
            {actors && actors.length > 0 && (
                <ActorsContainer style={containerStyle}>
                    {finalActors.map((actor) => (
                        <ExpandedActor key={actor.urn} actor={actor} onClose={() => onClose?.(actor)} />
                    ))}
                </ActorsContainer>
            )}

            {actorsWithProps && actorsWithProps.length > 0 && (
                <ActorsContainer style={containerStyle}>
                    {finalActors.map((actorWithProps) => (
                        <ExpandedActor
                            key={actorWithProps.actor.urn}
                            actor={actorWithProps.actor}
                            onClose={() => onClose?.(actorWithProps.actor)}
                            extraProps={actorWithProps.extraProps}
                        />
                    ))}
                </ActorsContainer>
            )}
            {/* Optum Customization - F1406929 */}
            {remainder && isOwners && (
                <Popover
                    placement="left"
                    content={
                        <PopoverActors>
                            {actors &&
                                actors.map((actor) => (
                                    <ExpandedActor key={actor.urn} actor={actor} onClose={() => onClose?.(actor)} />
                                ))
                            }

                            {actorsWithProps &&
                                actorsWithProps.map((actorWithProps) => (
                                    <ExpandedActor
                                        key={actorWithProps.actor.urn}
                                        actor={actorWithProps.actor}
                                        onClose={() => onClose?.(actorWithProps.actor)}
                                    />
                                ))
                            }
                        </PopoverActors>
                    }
                >
                    <RemainderText type="secondary" style={containerStyle}>+ {remainder} more</RemainderText>
                </Popover>
            )}
            {isTopUsers && (
                <Popover
                    placement='left'
                    title={
                        <span
                            style={{
                                margin: '5px',
                                display:'block',
                                textAlign: 'center',
                            }}>
                            Query count per user
                        </span>
                    }
                    content={
                        <PopoverActors>
                            {actors &&
                                actors.map((actor, index) => (
                                    <Tooltip title={`Actor: ${actor.urn}`} key={actor.urn}>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <ExpandedActor key={actor.urn} actor={actor} onClose={() => onClose?.(actor)} />
                                            <Progress
                                                style={{ width: 200, marginLeft: '20px' }}
                                                percent={(userQueryCount
                                                    .slice()
                                                    .sort((a, b) => b - a)[index] / Math.max(...userQueryCount)) * 100}
                                                success={{ percent: 0 }}
                                                size="small"
                                                format={() => `${userQueryCount.slice().sort((a, b) => b - a)[index]}`}
                                            />
                                        </div>
                                    </Tooltip>
                                ))}

                            {actorsWithProps &&
                                actorsWithProps.map((actorWithProps, index) => (
                                    <Tooltip title={`Actor: ${actorWithProps.actor.urn}`} key={actorWithProps.actor.urn}>
                                        <div>
                                            <ExpandedActor
                                                key={actorWithProps.actor.urn}
                                                actor={actorWithProps.actor}
                                                onClose={() => onClose?.(actorWithProps.actor)}
                                            />
                                            <Progress
                                                style={{ width: 200, marginLeft: '20px' }}
                                                percent={(userQueryCount
                                                    .slice()
                                                    .sort((a, b) => b - a)[index] / Math.max(...userQueryCount)) * 100}
                                                success={{ percent: 0 }}
                                                size="small"
                                                format={() => `${userQueryCount.slice().sort((a, b) => b - a)[index]}`}
                                            />
                                        </div>
                                    </Tooltip>
                                ))}
                            {totalUsers > 10 && (
                                <Link
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'flex-end',
                                        gap: '4px',
                                        color: 'blue'
                                    }}
                                    to={`${entityRegistry.getEntityUrl(EntityType.Dataset, urn || "")}/Stats`}
                                >
                                    Show more
                                    <FormOutlined style={{ marginLeft: '5px' }} />
                                </Link>
                            )}
                        </PopoverActors>
                    }
                >
                    <RemainderText type="secondary" style={containerStyle}>
                        {remainder ? `+ ${remainder} more` : `Query stats`}
                    </RemainderText>
                </Popover>
            )}
        </>
    );
};
