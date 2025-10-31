import { useEffect, useState } from 'react';
import { useGetSearchResultsQuery } from '../../graphql/search.generated';
import { EntityType, GlossaryTerm } from '../../types.generated';

/**
 * Fetch a list of identities of logged in user
 */

function updateState(userContext, newIdentity) {
    userContext.updateState({
        ...userContext.state,
        identity: newIdentity,
    });
}
export function useGetAideAccount(aideID: string, skip?: boolean) {
    const [isAideCompliant, setAideCompliance] = useState(true);
    const { data: glossaryData, loading: loadingAide, error: aideError } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: '*',
                orFilters: [{
                    and: [{
                        field: 'urn',
                        values: ['urn:li:glossaryTerm:ApplicationId.'.concat(aideID)],
                    }]
                }],
                start: 0,
                count: 1
            }
        },
        skip: !aideID || skip,
    });
    
    useEffect(() => {
        if (glossaryData && glossaryData?.search?.searchResults && glossaryData?.search?.searchResults?.length > 0 && !aideError && !loadingAide) {
            const aideCompliance = (glossaryData?.search?.searchResults[0]?.entity as GlossaryTerm)?.properties?.customProperties?.filter(
                (prop) => prop.key === 'aideCompliant',
            );
            if (aideCompliance && aideCompliance?.length > 0) {
                setAideCompliance(aideCompliance[0].value === 'true');
            }
        } else {
            setAideCompliance(true);
        }
    }, [loadingAide, glossaryData, aideError]);

    return {
        glossaryData,
        isAideCompliant,
        loadingAide,
        aideError,
    };
}
