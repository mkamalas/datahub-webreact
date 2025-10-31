import { useEffect, useState } from 'react';
import {
    EntityType
} from '../../../types.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { SecureInformationReviewTable } from './SecureInformationReviewTable';

type ViewRoleSelectionProps = {
    isReviewTable?: boolean;
    originalModalities?: any;
    currentModalities?: any;
};

export const ViewRoleSelection = ({
    isReviewTable = false,
    originalModalities,
    currentModalities,
}: ViewRoleSelectionProps): JSX.Element => {
    const [searchResults, setSearchResults] = useState<any>([]);

    const [platformInstanceRolesMap, setPlatformInstanceRolesMap] = useState<{}>({});

    const tableData = [] as any;

    useEffect(() => {
        if (!currentModalities || Object.keys(currentModalities).length === 0 || currentModalities == 'on') {
            return
        }

        const piRolesMap = {};
        Object.keys(currentModalities).map((key) => {
            const roleUrnsArray = currentModalities[key] as string[];
            piRolesMap[key] = roleUrnsArray?.map((roleString) => JSON.parse(roleString).urn) || []
        })

        setPlatformInstanceRolesMap(piRolesMap)
    }, [currentModalities])


    useEffect(() => {
        if (!originalModalities || originalModalities.length === 0) {
            return
        }

        const piRolesMap = {};
        originalModalities?.map((modality) => {
            if (modality.roles.length > 0) {
                piRolesMap[modality?.platformInstance?.urn] = modality?.roles?.map((role) => role?.urn)
            }
        })

        setPlatformInstanceRolesMap(piRolesMap)
    }, [originalModalities])

    let roleUrns: string[] = [];

    roleUrns = tableData.map((data) => {
        return data.roleUrn
    })

    const { data: searchResultsData, loading: loadingSearch, error: errorSearch } = useGetSearchResultsQuery({
        skip: !roleUrns || roleUrns.length === 0,
        variables: {
            input: {
                type: EntityType.Role,
                query: '*',
                start: 0,
                count: roleUrns?.length,
                orFilters: [
                    {
                        and: [
                            {
                                field: "urn",
                                values: [...roleUrns],
                            },
                        ],
                    },
                ],
            },
        },
    });

    useEffect(() => {
        let searchResultsLocal = [] as any;

        if (!loadingSearch && !errorSearch) {
            searchResultsLocal = searchResultsData?.search?.searchResults
        }
        setSearchResults(searchResultsLocal)
    }, [searchResultsData, loadingSearch, errorSearch])

    return (
        <div style={{ padding: '10px 0px' }}>
            {
                Object.keys(platformInstanceRolesMap).map((pi) => {
                    return (
                        <SecureInformationReviewTable
                            isReviewTable={isReviewTable}
                            platformInstanceRoles={platformInstanceRolesMap[pi]}
                            platformInstance={pi}
                            // searchResult={searchResult}
                            tableData={tableData}
                        />
                    )
                })
            }
        </div>
    )
}