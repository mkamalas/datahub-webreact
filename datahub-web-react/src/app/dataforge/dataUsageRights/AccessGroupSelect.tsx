import { Radio, Spin } from "antd";
import { useGetSearchResultsQuery } from "../../../graphql/search.generated";
import { EntityType, HcdpIdentity } from "../../../types.generated";
import { useEffect } from "react";
import openInNew from '../../../images/open_in_new.svg';
import Link from "antd/lib/typography/Link";
import { isJsonString } from "../shared";
import { ValidationBox } from "./ValidationsBox";
import { Identity } from "../../context/CustomUserContextState";
import { AccessRole, AccessStatus } from "./AccessGroupManager";

interface accessGroupOpt {
    label: string;
    value: string;
    style?: any;
}
interface AccessGroupSelectProps {
    currentResourceGroup: string;
    currentAccessGroup: string;
    originalAccessGroup: string;
    updateAccessGroup: (
        currentAccessGroup: string,
    ) => any;
    createNewAccessGroup: () => any;
    currentAskId: string;
    currentUser: string;
    isResourceGroupAdminOrContributor: boolean;
    readOnly?: boolean;
    reload: boolean;
    visible: boolean;
    aideCompliant: boolean;
    showNonUserValidation: boolean;
    userDataAccessGroups?: Identity[];
}


const fetchResourceGroupName = (rG) => {
    const ifResourceGoupObjPresent = isJsonString(rG);
    const resGpName = ifResourceGoupObjPresent ? JSON.parse(rG).name : '';
    return resGpName;
};

export const AccessGroupSelect = ({
    currentResourceGroup,
    currentAccessGroup,
    originalAccessGroup,
    updateAccessGroup,
    createNewAccessGroup,
    currentAskId,
    currentUser,
    isResourceGroupAdminOrContributor,
    readOnly,
    reload = false,
    visible,
    aideCompliant,
    showNonUserValidation,
    userDataAccessGroups
}: AccessGroupSelectProps): JSX.Element => {

    useEffect(() => {
        if (!originalAccessGroup) {
            return;
        }
        updateAccessGroup(originalAccessGroup);
    }, [originalAccessGroup]);

    const {
        loading: loadingDAGList,
        data: DAGList,
        error: errorDAGList,
        refetch,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: "",
                orFilters: [{
                    and: [{
                        field: 'resourceGroupId',
                        values: [fetchResourceGroupName(currentResourceGroup) || ''],
                    }]
                }],
                start: 0,
                count: 100,
            },
        },
    });

    if (reload) {
        refetch();
    }

    const allDAGInfo: HcdpIdentity[] = [];
    if (!loadingDAGList && DAGList?.search && !errorDAGList) {
        DAGList.search?.searchResults?.map((id) => {
            if (id?.entity) {
                allDAGInfo.push(id.entity as HcdpIdentity);
            }
            return allDAGInfo;
        });
    }

    let accessGroupNames: accessGroupOpt[] = allDAGInfo.map((dag) => ({
        label: dag.info?.dataAccessGroupName || '',
        value: JSON.stringify({
            name: dag.info?.dataAccessGroupName || '',
            dataAccessGroupId: dag.dataAccessGroupId || '',
        }) || '',
        style: { fontWeight: "bold" },
    }));

    if (isResourceGroupAdminOrContributor && aideCompliant) {
        accessGroupNames.push({ label: 'Create New Access Group', value: 'new' });
    }

    // if the user is not an admin or contributor, filter out the access groups where the user is not an admin
    if (!isResourceGroupAdminOrContributor) {
        const adminOnlyDags = userDataAccessGroups?.filter((dag) => dag?.isAdmin);
        const userDataAccessGroupIDs = adminOnlyDags?.map((accessGroup) => accessGroup?.dataAccessGroupId || "");

        accessGroupNames = accessGroupNames?.filter(accessGroupName =>
            userDataAccessGroupIDs?.includes(JSON.parse(accessGroupName?.value).dataAccessGroupId)
        );
    }

    return (
        <>
            {showNonUserValidation && (
                <div style={{ marginBottom: '30px', display: 'flex' }}>
                    <ValidationBox id="dag-has-nonUserId" isInfo />
                </div>
            )}
            <Spin spinning={!visible} style={{ width: '50%' }}>
                {visible && (
                    <Radio.Group
                        disabled={readOnly}
                        style={{ width: '100%', display: 'flex', flexDirection: 'column', paddingTop: '10px' }}
                        value={currentAccessGroup}
                        onChange={(e) => {
                            updateAccessGroup(e.target.value);
                            if (e.target.value === 'new') {
                                createNewAccessGroup();
                            }
                        }}
                    >
                        {
                            accessGroupNames?.map((option) => (
                                <Radio value={option?.value} style={{ paddingBottom: '30px' }} >
                                    <span style={option?.style}>{option?.label}</span>
                                    {
                                        option.value !== 'new' &&
                                        <Link
                                            style={{ marginLeft: '15px' }}
                                            href={`/hcdpIdentity/urn:li:hcdpIdentity:${isJsonString(option?.value) ? JSON.parse(option?.value).dataAccessGroupId : ''}`}
                                            target="_blank"
                                        >
                                            Show Details <img src={openInNew} alt="open new" className="open-in-new-logo" />
                                        </Link>
                                    }
                                </Radio>
                            ))
                        }
                    </Radio.Group>
                )}
            </Spin>
        </>
    );
}
