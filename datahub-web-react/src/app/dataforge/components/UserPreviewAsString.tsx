import React from 'react';
import { useGetUserQuery } from '../../../graphql/user.generated';

type UserPropsWithString = {
    user: string;
};

export const UserPreviewAsString = ({ user }: UserPropsWithString) => {
    const { data } = useGetUserQuery({ variables: { urn: user, groupsCount: 1 } });

    const name = data?.corpUser?.info?.displayName || data?.corpUser?.info?.fullName || user || '';

    return (
        <>
            {name}
        </>
    )
};
