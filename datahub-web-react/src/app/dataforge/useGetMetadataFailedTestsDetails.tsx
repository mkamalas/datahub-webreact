import { useEffect } from 'react';

import { useUserContext } from '../context/useUserContext';
import { useGetSearchResultsQuery } from '../../graphql/search.generated';
import { EntityType } from '../../types.generated';

/**
 * Fetch a list of Tag list with failed_ keyword and dataset count with those failed tags for logged in user
 */

function updateState(userContext, datasetsCount, tagsList) {
    userContext.updateState({
        ...userContext.state,
        customState: {
            datasetsCount,
            tagsList,
        },
    });
}


export function useGetMetadataFailedTestsDetails(userUrn: string) {
    const userContext = useUserContext();
    const datasetsCount = userContext?.state?.customState?.datasetsCount || undefined;
    const tagsList = userContext?.state?.customState?.tagsList || undefined;

    // Execute search
    const { data: tagData, loading: tagLoading, error: tagError } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Tag,
                query: 'urn:li:tag:failed_', // failed_metadata_tests, failed_tests or etc.
                start: 0,
                count: 10000
            }
        },
        skip: !userUrn || !!tagsList,
    });

    useEffect(() => {
        if (tagData && tagData?.search?.searchResults && tagData?.search?.searchResults?.length > 0 && !tagError && !tagLoading) {
            const tagsList = tagData?.search?.searchResults?.map((result) => result.entity.urn);
            if (tagsList) {
                updateState(userContext, datasetsCount, tagsList);
            }
        }
    }, [tagLoading, tagData, tagError]);

    // Execute search
    const { data: entityData, loading: entityLoading, error: entityError } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.Dataset,
                query: '*',
                orFilters: [{
                    and: [{
                        field: 'owners',
                        values: [userUrn as string],
                    },
                    {
                        field: 'tags',
                        values: tagsList as [],
                    }]
                }],
                start: 0,
                count: 1
            }
        },
        skip: !userUrn || !tagsList || tagsList?.length <= 0 || !!datasetsCount,
    });

    useEffect(() => {
        if (entityData && entityData?.search?.searchResults && entityData?.search?.searchResults?.length > 0 && !entityError && !entityLoading) {
            const datasetsCount = entityData?.search?.total;
            if (datasetsCount) {
                updateState(userContext, datasetsCount, tagsList);
            }
        }
    }, [entityLoading, entityData, entityError]);

    return {
        datasetsCount,
        tagsList,
    }
}
