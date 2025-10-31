import React from 'react';
import { useGetGroupQuery } from '../../../graphql/group.generated';

type GroupPropsWithString = {
    group: string;
};

export const GroupPreviewAsString = ({ group }: GroupPropsWithString) => {
    const { data } = useGetGroupQuery({ variables: { urn: group, membersCount: 1 } });

    const name = data?.corpGroup?.info?.displayName || group || '';

    return (
        <>
            {name}
        </>
    )
};
