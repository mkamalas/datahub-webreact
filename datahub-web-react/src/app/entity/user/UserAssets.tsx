import React from 'react';
import styled from 'styled-components';

import { EmbeddedListSearchSection } from '@app/entity/shared/components/styled/search/EmbeddedListSearchSection';
import { UnionType } from '@app/search/utils/constants';
import useGetUserGroupUrns from '@src/app/entityV2/user/useGetUserGroupUrns';
import { ShowBanner } from '../../dataforge/ShowBanner';
import { useGetMetadataFailedTestsDetails } from '../../dataforge/useGetMetadataFailedTestsDetails';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';

const UserAssetsWrapper = styled.div`
    height: calc(100vh - 114px);
    overflow: auto;
`;

type Props = {
    urn: string;
};

export const UserAssets = ({ urn }: Props) => {
    const { groupUrns, data, loading } = useGetUserGroupUrns(urn);

    const me = useGetAuthenticatedUser();
    const user = me?.corpUser?.urn;
    const showMetadataFailedTests = me?.platformPrivileges?.enableFailedMetadataTests ?? false;
    const metadataFailedTestsDetails = useGetMetadataFailedTestsDetails(me?.corpUser?.urn as string);
    let datasetsCount: number | undefined;
    let tagsList: { urn: string }[] | undefined;

    if (!data || loading) return null;

    if (showMetadataFailedTests && me && me?.corpUser) {
        datasetsCount = metadataFailedTestsDetails.datasetsCount;
        tagsList = metadataFailedTestsDetails.tagsList;
    }

    return (
        <UserAssetsWrapper>
            {showMetadataFailedTests && datasetsCount && user === urn ? <ShowBanner text="Failed metadata tests identified." link="Show datasets." tagsList={tagsList} user={user} panelWidth="93.5%" /> : <></>}
            <EmbeddedListSearchSection
                // skipCache
                fixedFilters={{
                    unionType: UnionType.AND,
                    filters: [{ field: 'owners', values: [urn, ...groupUrns] }],
                }}
                emptySearchQuery="*"
                placeholderText="Filter entities..."
            />
        </UserAssetsWrapper>
    );
};
