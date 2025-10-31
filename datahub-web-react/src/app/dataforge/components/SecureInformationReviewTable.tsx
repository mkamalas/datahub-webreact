import React, { ReactNode, useEffect, useState, useMemo } from 'react';
import { Divider} from 'antd';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import {
    DataPlatformInstance,
    EntityType, Role,
    SecureAppProfile
} from '../../../types.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { useGetDataPlatformInstanceQuery } from '../../../graphql/dataPlatformInstance.generated';

export type SecureInformationTableDataRec = {
    PlatformInstance: string;
    Platform: string;
    SecureApplicationName?: string;
    SecureApplicationEnvironmentName?: string;
    SecureRoles: string[];
}

type SecureInformationReviewTableProps = {
    isReviewTable?: boolean;
    platformInstance: string;
    platformInstanceRoles: string[];
    searchResult?: any;
    tableData: any;
};

export const SecureInformationReviewTable = ({
    isReviewTable = false,
    platformInstance,
    platformInstanceRoles,
    searchResult,
    tableData,
}: SecureInformationReviewTableProps): JSX.Element => {

    const [platformName, setPlatform] = useState<string>('');
    const [platformInstanceName, setPlatformInstanceName] = useState<string>('')

    const [secureAppProfileUrn, setSecureAppProfileUrn] = useState<string>('');
    const [secureAppProfileName, setSecureAppProfileName] = useState<string>('');
    const [secureAppProfileEnvironment, setSecureAppProfileEnvironment] = useState<string>('');

    const [secureAppRoles, setSecureAppRoles] = useState<ReactNode[]>([]);

    const [secureSource, setSecureSource] = useState<any>([]);
    const secure_columns = [
        {
            title: 'Input',
            dataIndex: 'input',
            key: 'input',
        },
        {
            title: 'Value',
            dataIndex: 'value',
            key: 'value',
        }
    ]

    const {
        data: platformInstanceData,
    } = useGetDataPlatformInstanceQuery({
        skip: !platformInstance || platformInstance === '',
        variables: {
            urn: platformInstance,
        },
        fetchPolicy: 'cache-first',
    })

    useMemo(() => {
        const platformInstanceDataLocal = platformInstanceData?.dataPlatformInstance as DataPlatformInstance;

        setPlatform(platformInstanceDataLocal?.platform?.properties?.displayName || "")
        setPlatformInstanceName(platformInstanceDataLocal?.instanceId)
    }, [platformInstanceData])

    const { data: roleSearchData, loading: roleSearchLoading, error: roleSearchError } = useGetSearchResultsQuery({
        skip: !platformInstanceRoles || platformInstanceRoles.length === 0,
        variables: {
            input: {
                type: EntityType.Role,
                query: '*',
                start: 0,
                count: platformInstanceRoles.length,
                orFilters: [
                    {
                        and: [
                            {
                                field: "urn",
                                values: [...platformInstanceRoles],
                            },
                        ],
                    },
                ],
            },
        },
    });

    useEffect(() => {
        let roleSearchResult = [] as Role[];

        if (roleSearchLoading && roleSearchError) {
            return;
        }

        const rolesList = [] as ReactNode[]

        roleSearchResult = roleSearchData?.search?.searchResults.map((result) => result.entity as Role) || []
        setSecureAppProfileUrn(roleSearchResult?.[0]?.secureAppRoleProperties?.secureAppProfile || "")

        roleSearchResult?.map((result) => {
            rolesList.push(
                <li style={{
                    verticalAlign: "center",
                    margin: "0",
                    listStyleType: "disc",
                }}>
                    {result?.properties?.name} - {result?.properties?.description}
                </li>
            )
        })

        setSecureAppRoles(rolesList)

    }, [roleSearchData, roleSearchLoading, roleSearchError])

    const {
        data: secureAppProfileData,
    } = useGetSearchResultsQuery({
        skip: !secureAppProfileUrn || secureAppProfileUrn === '',
        variables: {
            input: {
                type: EntityType.SecureAppProfile,
                query: "*",
                start: 0,
                count: 10,
                orFilters: [{
                    and: [
                        {
                            field: 'urn',
                            values: [secureAppProfileUrn],
                        }
                    ]
                }],
            },
        },
    });

    useEffect(() => {
        const secureApp = secureAppProfileData?.search?.searchResults?.map((result) => result.entity as SecureAppProfile)[0]
        setSecureAppProfileName(secureApp?.secureAppProfileProperties?.applicationName || "")
        setSecureAppProfileEnvironment(secureApp?.secureAppProfileProperties?.environmentName || "")
    }, [secureAppProfileData])

    useEffect(() => {

        setSecureSource([
            {
                input: 'Secure Application',
                value: secureAppProfileName
            },
            {
                input: 'Secure Environment',
                value: secureAppProfileEnvironment
            },
            {
                input: 'Secure Roles',
                value: <ul style={{ listStyleType: "circle", marginLeft: "20px" }}>{secureAppRoles} </ul>
            }
        ])
    }, [secureAppProfileName, secureAppProfileEnvironment, secureAppRoles])

    return (
        <>
            <h1 className="heading" style={{ marginTop: '30px'}}>
                {isReviewTable && <>Review:</>} Secure Information {platformName} - {platformInstanceName}
            </h1>
            <Divider className="form-divider-large" />
            <StyledTable
                size="large"
                className="roles-table"
                style={{ width: '100%', paddingRight: '30px' }}
                columns={secure_columns}
                dataSource={secureSource}
                pagination={false}
            />
        </>
    );

}