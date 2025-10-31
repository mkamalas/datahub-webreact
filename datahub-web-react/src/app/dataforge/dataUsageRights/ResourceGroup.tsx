import { DownOutlined } from '@ant-design/icons';
import { useState, useMemo, useEffect } from 'react';
import { Select, Spin } from 'antd';
import { useGetResourceGroupsQuery } from '../../../graphql/dataPlatform.generated';
import { ValidationBox } from './ValidationsBox';
import { Identity } from '../../context/CustomUserContextState';

interface OnChangeHandler {
    (e): void;
}
interface ResourceGroupProps {
    curAskId: string;
    onChange?: OnChangeHandler;
    value?: any;
    currentResourceGroup: string;
    readOnly?: boolean;
    setIsResourceGroupAdminOrContributor: any;
    placeholderValue?: string;
    visible: boolean;
    originalValue?: any;
    userDataAccessGroups?: Identity[];
}

type ResourceGroupType = {
    id: string;
    role: string;
    resourceGroupAlias: string;
    name: number;
    application: string;
};

export const ResourceGroup = ({
    curAskId,
    onChange,
    value,
    currentResourceGroup,
    readOnly,
    setIsResourceGroupAdminOrContributor,
    placeholderValue,
    visible,
    originalValue,
    userDataAccessGroups
}: ResourceGroupProps) => {

    // get resource groups where user is an admin in linked DAGs
    const rgsWithUserAsAdminInLinkedDags = userDataAccessGroups?.filter((dag) => dag?.isAdmin && dag?.askId === curAskId)?.map((dag) => dag?.resourceGroupId);

    const [resGroups, setResGroups] = useState([]);
    const [resGroupsByAskId, setResGroupsByAskId] = useState([]);

    useEffect(() => {
        if (originalValue !== undefined && originalValue !== null && originalValue.length > 0) {
            onChange?.(originalValue);
        }
    }, [originalValue]);

    useEffect(() => {
        if (visible && currentResourceGroup && currentResourceGroup.includes('name')) {
            onChange?.(currentResourceGroup);
        }
    }, [visible, currentResourceGroup]);

    const handleResourceChange = (rG) => {
        onChange?.(rG);
    };

    // gets resource groups by askId
    const {
        loading: resLoading,
        data: resList,
        error: resError,
    } = useGetResourceGroupsQuery({
        variables: {
            getByAskId: true,
            askId: curAskId?.toString(),
        },
        skip: !curAskId,
    });

    // gets resource groups by userId
    const {
        loading,
        data: resourceGroupList,
        error,
    } = useGetResourceGroupsQuery({
        variables: {
            askId: curAskId?.toString(),
            // Uncomment the below line for local testing
            // userUrn: 'urn:li:corpuser:mkamalas'.toString(),
        },
        skip: !curAskId,
    });

    useMemo(() => {
        let newResourceGroupsByAskId: ResourceGroupType[] | any = [];
        if (!resLoading && !resError && resList) {
            newResourceGroupsByAskId = resList?.getResourceGroups;
        }
        setResGroupsByAskId(newResourceGroupsByAskId);
    }, [resList, resLoading, resError, currentResourceGroup]);

    useMemo(() => {
        let newResourceGroups: ResourceGroupType[] | any = [];
        if (!loading && !error && resourceGroupList) {
            newResourceGroups = resourceGroupList?.getResourceGroups;
        }
        setResGroups(newResourceGroups);
        if (currentResourceGroup?.length > 0) {
            // check if the user has any admin or contributor roles for the current resource group
            const filteredRoles = newResourceGroups?.filter(
                (group: ResourceGroupType) =>
                    group?.name === JSON.parse(currentResourceGroup)?.name &&
                    (group?.role?.includes('admin') || group?.role?.includes('contributor')),
            );
            setIsResourceGroupAdminOrContributor?.(filteredRoles && filteredRoles?.length > 0);
        }
    }, [resourceGroupList, loading, error, currentResourceGroup]);

    function getResourceGroupsData(resGrps: any, resGrpsByAskId: any, currentResGrp: any): any {
        let rgMap = new Map()
        const allRgs = [...resGrps, ...resGrpsByAskId]

        // deduplication of resource groups from both the queries
        allRgs?.forEach((urg: ResourceGroupType) => { if (!rgMap.get(urg?.name)) { rgMap.set(urg?.name, urg) } })
        const resourceGroups = [...rgMap.values()]

        if (resourceGroups.length > 0) {
            // filter resource groups based on user roles (admin or contributor) and resource groups linked to the current askId
            return resourceGroups
                .filter((rG: ResourceGroupType) => rG.role?.includes('admin') || rG.role?.includes('contributor') || rgsWithUserAsAdminInLinkedDags?.includes(rG?.name.toString()))
                .map((rG: ResourceGroupType) => ({
                    value: JSON.stringify({ name: rG.name, resourceGroupAlias: rG.resourceGroupAlias }) || '',
                    label: rG?.resourceGroupAlias || rG?.name || '',
                }));
        }
        return [
            {
                value: currentResGrp,
                label: currentResGrp ? JSON.parse(currentResGrp).resourceGroupAlias || JSON.parse(currentResGrp).name : '',
            },
        ];
    }
    const resourceGroupOptions = getResourceGroupsData(resGroups, resGroupsByAskId, currentResourceGroup);
    const optionsEmpty =
        resourceGroupOptions.length === 1 &&
        resourceGroupOptions?.some((item) => item.value === '' || item.value === undefined);


    return (
        <Spin spinning={!visible} style={{ width: '50%' }} >
            {visible && (
                <Select
                    style={{ borderRadius: '4px', border: '1px solid #1B2F41' }}
                    size="large"
                    className="resource-grp"
                    filterOption={false}
                    onChange={handleResourceChange}
                    suffixIcon={<DownOutlined />}
                    disabled={readOnly || loading || resLoading || [...resGroups, ...resGroupsByAskId]?.length === 0}
                    value={currentResourceGroup === '{}' ? '' : currentResourceGroup}
                    options={resourceGroupOptions}
                    placeholder={placeholderValue || ''}
                />
            )}
            {curAskId &&
                !error &&
                !loading &&
                !resError &&
                !resLoading &&
                !readOnly &&
                resGroupsByAskId?.length > 0 &&
                optionsEmpty && <ValidationBox id="no-req-roles" isInfo />}
        </Spin>
    );
};
