import { Divider, Image, Select } from 'antd';
import React, { ReactElement, useEffect, useState, useContext } from 'react';
import styled from 'styled-components';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import lockClosed from '../../../images/lockclosed.svg';
import lockOpen from '../../../images/lockopen.svg';
import { EntityType, Role, SecureAppProfile } from '../../../types.generated';
import { DatasetSelectModal } from './DatasetSelectModal';
import { SelectedRolesTable } from './SelectedRolesTable';
import { CustomFormElementTitle } from './CustomFormElementTitle';
import DataProductContext from '../productRegistration/ProductContext';

type SecureAppProfileSelectorProps = {
    originalModality: any;
    dataPlatformInstanceUrn: string;
    dataPlatformInstanceId: string;
    dataPlatformUrn: string;
    dataPlatformDisplayName: string;
    secureBackedDataProducts: boolean;
    isProductVersionEnabled: boolean,
    isPublished: boolean,
    onSelectRoles?: (role: string[], platformInstanceUrn: string, platformUrn: string) => void;
};

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

export const SecureFormFields = ({ title, field }: { title: ReactElement, field: ReactElement }): JSX.Element => {
    return (
        <>
            <div style={{ padding: '5px 0px' }}>
                {title}
            </div>
            <div style={{ padding: '5px 0px' }}>
                {field}
            </div>
        </>
    )
}

export const SecureAppProfileSelector = ({
    originalModality,
    dataPlatformInstanceUrn,
    dataPlatformInstanceId,
    dataPlatformUrn,
    dataPlatformDisplayName,
    isProductVersionEnabled,
    isPublished,
    onSelectRoles,
}: SecureAppProfileSelectorProps): JSX.Element => {

    const [isDisabled, setIsDisabled] = useState(false);
    const { original } = useContext(DataProductContext);
    useEffect(() => {
        if (originalModality && !(original?.productStatus === 'DRAFT' || original?.productStatus === 'PENDING_APPROVAL')) {
            setIsDisabled(true);
        }
    }, [originalModality]);

    const [searchQuery, setSearchQuery] = useState<string>('');

    const [selectedApplicationId, setSelectedApplicationId] = useState('');
    const [selectedApplicationName, setSelectedApplicationName] = useState<string>('');
    const [selectedApplicationEnvId, setSelectedApplicationEnvId] = useState<string>('');

    const [secureAppProfileUrn, setSecureAppProfileUrn] = useState<string>('');
    const [browseRoles, setBrowseRoles] = useState(false);


    const onSelectApplication = (value, appName) => {
        setSelectedApplicationName(appName?.label || '');
        setSelectedApplicationId(value);
        setSelectedApplicationEnvId("")
    }

    const {
        data: secureRoleSearchData,
    } = useGetSearchResultsQuery({
        skip: !originalModality,
        variables: {
            input: {
                type: EntityType.Role,
                query: "*",
                start: 0,
                orFilters: [{
                    and: [
                        {
                            field: 'urn',
                            values: [originalModality?.roles?.[0]?.urn],
                        }
                    ]
                }],
            },
        },
    });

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
        const sapData = secureAppProfileData?.search?.searchResults?.[0]?.entity as SecureAppProfile
        setSelectedApplicationId(sapData?.secureAppProfileProperties?.applicationId || '')
        setSelectedApplicationName(sapData?.secureAppProfileProperties?.applicationName || '')
        setSelectedApplicationEnvId(sapData?.secureAppProfileProperties?.environmentId || '')
    }, [secureAppProfileData]);


    useEffect(() => {
        const secureRole = secureRoleSearchData?.search?.searchResults?.[0]?.entity as Role
        setSecureAppProfileUrn(secureRole?.secureAppRoleProperties?.secureAppProfile || '')
    }, [secureRoleSearchData]);

    const {
        loading: secureApplicationLoading,
        error: secureApplicationError,
        data: secureApplicationData,
    } = useGetSearchResultsQuery({
        skip: !dataPlatformInstanceUrn,
        variables: {
            input: {
                type: EntityType.SecureAppProfile,
                query: `${searchQuery !== '' ? `${searchQuery}` : '*'}`,
                start: 0,
                count: 50,
                orFilters: [{
                    and: [
                        {
                            field: 'platformInstance',
                            values: [dataPlatformInstanceUrn || ''],
                        }
                    ]
                }],
            },
        },
    });

    type secureAppOptions = {
        secureApplicationName: string;
        secureApplicationId: string;
        platformInstanceUrns: string[];
    }

    const [uniqueApplications, setUniqueApplications] = useState<secureAppOptions[]>([]);
    useEffect(() => {
        if (secureApplicationLoading || secureApplicationError) {
            return;
        }

        const secureAppProfile: secureAppOptions[] = []
        secureApplicationData?.search?.searchResults.map((result) => result.entity as SecureAppProfile).map((rec) => {
            const platformInstanceUrns = rec?.platformInstances?.map((platformInstance) => platformInstance?.instance) || []
            secureAppProfile.push({
                secureApplicationName: rec?.secureAppProfileProperties?.applicationName || "",
                secureApplicationId: rec?.secureAppProfileProperties?.applicationId || "",
                platformInstanceUrns
            } as secureAppOptions)
        }) || []

        // set unique applications
        setUniqueApplications([...new Map(secureAppProfile.map(item => [item.secureApplicationId, item])).values()])
    }, [secureApplicationLoading, secureApplicationData, secureApplicationError]);

    return (
        <>
            <h1 className="heading">Secure Information: {dataPlatformDisplayName} - {dataPlatformInstanceId}</h1>

            {!isProductVersionEnabled && !isPublished && (
                <LogoImage
                    src={lockOpen}
                    style={{
                        height: '23px',
                        width: '23px',
                        paddingBottom: '5px',
                        paddingLeft: '7px',
                    }}
                />
            )}
            {!isProductVersionEnabled && isPublished && (
                <LogoImage
                    src={lockClosed}
                    style={{
                        height: '23px',
                        width: '23px',
                        paddingBottom: '5px',
                        paddingLeft: '7px',
                    }}
                />
            )}
            <Divider className="form-divider-large" style={{ marginTop: '10px' }} />
            <SecureFormFields
                title={
                    <CustomFormElementTitle
                        title="Secure Application"
                        tooltip='Select the Secure Application.'
                        isRequired
                    />
                }
                field={
                    <Select
                        style={{ width: '371px', border: '1px solid transparent', borderRadius: '4px' }}
                        className="askIdStyle"
                        showSearch
                        options={
                            uniqueApplications.map((uniqueApplication) => (
                                {
                                    value: uniqueApplication.secureApplicationId,
                                    label: uniqueApplication.secureApplicationName,
                                }
                            ))
                        }
                        allowClear
                        onSelect={onSelectApplication}
                        onSearch={(value) => {
                            setSearchQuery(!value || value === '' ? '*' : value.length < 3 ? `${value  }*` : value);
                        }}
                        filterOption={false}
                        value={selectedApplicationId}
                        disabled={isDisabled}
                    />
                }
            />
            <SecureFormFields
                title={
                    <CustomFormElementTitle
                        title="Secure Environment"
                        tooltip='Select the Environment of the Application.'
                        isRequired
                    />
                }
                field={
                    <SecureAppEnvSelector
                        isDisabled={isDisabled}
                        isPublished={isPublished}
                        currentApplicationId={selectedApplicationId}
                        secureApplicationData={secureApplicationData}
                        selectedApplicationEnvId={selectedApplicationEnvId}
                        onSecureAppEnvSelect={setSelectedApplicationEnvId}
                    />
                }
            />
            <SecureFormFields
                title={
                    <CustomFormElementTitle
                        title="Secure Roles"
                        tooltip="Secure Roles for the Data Product."
                        isRequired
                    />
                }
                field={
                    <RolesBrowser
                        open={browseRoles}
                        setBrowseRoles={setBrowseRoles}
                        selectedApplicationEnvId={selectedApplicationEnvId}
                        selectedApplicationId={selectedApplicationId}
                        onSelectedRoles={(value) => onSelectRoles?.(value, dataPlatformInstanceUrn, dataPlatformUrn)}
                        title={`${selectedApplicationName  } Role Browser`}
                        disabled={!selectedApplicationId || selectedApplicationId === '' || !selectedApplicationEnvId || selectedApplicationEnvId === '' || isDisabled}
                        originalRoles={originalModality?.roles}
                    />
                }
            />
        </>
    )
}

type SecureAppEnvSelectorProps = {
    currentApplicationId: string;
    secureApplicationData: any;
    selectedApplicationEnvId: string | undefined;
    isPublished: boolean,
    isDisabled: boolean,
    onSecureAppEnvSelect: (envId: string) => void;
};
export const SecureAppEnvSelector = ({
    currentApplicationId,
    secureApplicationData,
    selectedApplicationEnvId,
    isPublished,
    isDisabled,
    onSecureAppEnvSelect
}: SecureAppEnvSelectorProps): JSX.Element => {

    type secureAppEnvOptions = {
        secureApplicationEnvName: string;
        secureApplicationEnvId: string;
    }

    const [uniqueApplicationsEnvs, setUniqueApplicationsEnvs] = useState<secureAppEnvOptions[]>([]);
    useEffect(() => {
        if (!currentApplicationId || currentApplicationId === '' || !secureApplicationData) {
            return;
        }

        const secureAppProfileEnvs: secureAppEnvOptions[] = []
        secureApplicationData?.search?.searchResults.map((result) => result.entity as SecureAppProfile).map((rec) => {
            if (rec?.secureAppProfileProperties?.applicationId === currentApplicationId) {
                secureAppProfileEnvs.push({
                    secureApplicationEnvName: rec?.secureAppProfileProperties?.environmentName || "",
                    secureApplicationEnvId: rec?.secureAppProfileProperties?.environmentId || "",
                } as secureAppEnvOptions)
            }
        }) || []

        // set unique applications env
        setUniqueApplicationsEnvs(
            [...new Map(secureAppProfileEnvs.map(item => [item.secureApplicationEnvId, item])).values()]
        )
    }, [currentApplicationId, secureApplicationData]);

    return (
        <Select
            style={{ width: '371px', border: '1px solid transparent', borderRadius: '4px' }}
            className="askIdStyle"
            showSearch
            options={uniqueApplicationsEnvs.map((uniqueApplication) => ({
                value: uniqueApplication.secureApplicationEnvId,
                label: uniqueApplication.secureApplicationEnvName,
            }))}
            onSelect={onSecureAppEnvSelect}
            filterOption={(input, option) => !!option?.label?.toString()?.toLowerCase()?.includes?.(input.toLowerCase())}
            disabled={!currentApplicationId || currentApplicationId === '' || !uniqueApplicationsEnvs || isPublished || isDisabled}
            placeholder="Select Secure Environment"
            value={selectedApplicationEnvId}
        />
    )
}

export const RolesBrowser = ({ open, setBrowseRoles, onSelectedRoles, title, selectedApplicationEnvId, selectedApplicationId, disabled, originalRoles }): JSX.Element => {
    const secureAppProfileUrn = `urn:li:secureAppProfile:(${  selectedApplicationId  },${  selectedApplicationEnvId  })`;

    const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
    const [originalRolesUrns, setOriginalRolesUrns] = useState<string[]>([]);

    useEffect(() => {
        const roleUrns: string[] = []
        originalRoles?.map((role) => role as Role).forEach((role) => {
            roleUrns.push(role?.urn || '');
        });

        setOriginalRolesUrns(roleUrns);
    }, [originalRoles]);

    useEffect(() => {
        onSelectedRoles?.(selectedRoles);
    }, [selectedRoles]);

    const {
        data: secureRolesData,
    } = useGetSearchResultsQuery({
        skip: !originalRoles || originalRoles.length === 0,
        variables: {
            input: {
                type: EntityType.Role,
                query: "*",
                start: 0,
                count: originalRoles?.length,
                orFilters: [{
                    and: [
                        {
                            field: 'urn',
                            values: [...originalRolesUrns],
                        }
                    ]
                }],
            },
        },
    });

    useEffect(() => {
        const newRoles: string[] = []
        secureRolesData?.search?.searchResults?.map((result) => result.entity as Role).forEach((role) => {
            newRoles.push(JSON.stringify({
                urn: role.urn,
                displayName: role?.properties?.name || '',
                description: role?.properties?.description || '',
            }));
        });

        setSelectedRoles(newRoles);
    }, [secureRolesData]);

    return (
        <>
            <DatasetSelectModal
                disabled={disabled}
                isPublished={false}
                selectedDataSets={selectedRoles}
                setModalVisible={setBrowseRoles}
                isProductVersionEnabled={false}
                modalVisible={open}
                onSelectionUpdate={(selectedRoles: string[]) => {
                    setSelectedRoles(selectedRoles as any)
                }}
                isRoleType
                extraCustomFilters={[
                    {
                        field: 'secureAppProfile',
                        values: [secureAppProfileUrn],
                    },
                ]}
                customModalTitle={title}
            />
            <SelectedRolesTable
                isDisabled={disabled}
                selectedRoles={selectedRoles}
                setSelectedRoles={setSelectedRoles}
            />
        </>
    )
}
