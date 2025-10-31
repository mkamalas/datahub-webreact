import styled from 'styled-components';
import { Tag, Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import { CustomAvatar } from '../../shared/avatar';
import { useGetUserQuery } from '../../../graphql/user.generated';
import { CorpUser } from '../../../types.generated';

type UserProps = {
    user: CorpUser;
};
const UserTag = styled(Tag)`
    padding: 2px;
    padding-right: 6px;
    margin-bottom: 8px;
    display: inline-flex;
    align-items: center;
`;
export const UserPreview = ({ user }: UserProps) => {
    const { data } = useGetUserQuery({ variables: { urn: user?.urn, groupsCount: 1 }, skip: !user?.urn });
    const name = data?.corpUser?.info?.displayName || data?.corpUser?.info?.fullName || user?.username || '';
    const pictureLink = data?.corpUser?.editableProperties?.pictureLink || undefined;
    return (
        <UserTag>
            <Link to={`/user/${data?.corpUser?.urn}`}>
                <CustomAvatar name={name} photoUrl={pictureLink} useDefaultAvatar={false} />
                <Tooltip placement="top" title={name}>
                    {name}
                </Tooltip>
            </Link>
        </UserTag>
    );
};