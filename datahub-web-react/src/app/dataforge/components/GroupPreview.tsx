import React from 'react';
import { Tag, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { useGetGroupQuery } from '../../../graphql/group.generated';
import { CorpGroup } from '../../../types.generated';
import { CustomAvatar } from '../../shared/avatar';

type GroupProps = {
    group: CorpGroup;
};
const UserTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;
export const GroupPreview = ({ group }: GroupProps) => {
    const { data } = useGetGroupQuery({ variables: { urn: group?.urn, membersCount: 1 } });

    const name = data?.corpGroup?.info?.displayName || group?.name || '';

    const pictureLink = undefined;

    return (
        <UserTag>
            <Link to={`/group/${data?.corpGroup?.urn}`}>
                <CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} />
                <Tooltip placement="top" title={name}>
                    {name}
                </Tooltip>
            </Link>
        </UserTag>
    );
};
