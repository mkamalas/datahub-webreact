import {  Form, Input, Modal, Space } from 'antd';
import React, { useEffect, useState } from 'react';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { GetSearchResultsDocument, useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType } from '../../../types.generated';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { AppGroupsSelect } from '../components/AppGroup';
import CustomAccordianTitle from '../components/CustomAccordianTitle';
import { formInputRules, useFieldEditor } from './DataUsageRightsContext';
import './DataUsageRightsPage.less';
import { ResourceGroup } from './ResourceGroup';
import { ValidationBox } from './ValidationsBox';
import { NewStyledButton } from '../../shared/styleUtils';
import { getDagInputRules } from '../shared';

type NewAccessGroupModalProps = {
    visible?: boolean;
    onCancel?: () => any;
    onNext?: (
        askId: string,
        resourceGroupId: string,
        applicationName: string,
        dagName: string,
        selectedResourceGroupAlias: string,
    ) => any;
    setVisible?: (visible: boolean) => void;
    currentAskId?: any;
    resourceGroupId?: any;
};

export const checkDuplicateDag = async (client, dataAccessGroupName, urn): Promise<boolean> => {
    const andFilter: { field: string; values: any[]; negated?: boolean; }[] = [{
        field: 'dataAccessGroupName',
        values: [dataAccessGroupName],
    }];
    if (urn !== "new") {
        andFilter.push({
            field: 'urn',
            values: [urn],
            negated: true
        });
    }
    const { data } = await client.query({
        query: GetSearchResultsDocument,
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: '',
                orFilters: [{
                    and: andFilter
                }],
                start: 0,
                count: 1,
            },
        },
    });
    return data && data.search && data.search.total > 0;
};

const isJsonString = (str) => {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
};

const fetchResourceGroupName = (rG) => {
    const ifResourceGoupObjPresent = isJsonString(rG);
    const resGpName = ifResourceGoupObjPresent ? JSON.parse(rG).name : '';
    return resGpName;
};

export const NewAccessGroupModal = ({
    visible = false,
    setVisible,
    onCancel,
    onNext,
    currentAskId,
    resourceGroupId
}: NewAccessGroupModalProps): JSX.Element => {

    const user = useGetAuthenticatedUser();

    const [isDagNameBoxDisabled, setIsDagNameBoxDisabled] = useState(true);
    const [selectedAskId, setSelectedAskId] = useState(currentAskId && JSON.parse(currentAskId)?.urn || '');
    const [applicationName, setApplicationName] = useState(currentAskId && JSON.parse(currentAskId)?.description || '');
    const [currentResourceGroup, setCurrentResourceGroup] = useState(resourceGroupId || "{}");
    const [selectedDagName, setSelectedDagName] = useState('');
    const [disableNext, setDisableNext] = useState(true);
    const [dagExistsWithName, setDagExistsWithName] = useState(false);
    const [enableMultipleDAGs, setEnableMultipleDAGs] = useState(false);

    useEffect(() => {
        if (resourceGroupId) {
            setCurrentResourceGroup(resourceGroupId);
        }
    }, [resourceGroupId]);

    const {
        loading: loadingList,
        data: globalValue,
        error: errorist,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorist) {
            setEnableMultipleDAGs(globalValue?.globalSettingsInfo?.enableMultipleDAGs || false)
        }
    }, [globalValue, loadingList, errorist]);

    const applicationIdChange = (value) => {
        setSelectedAskId(JSON.parse(value).name)
        setApplicationName(JSON.parse(value).description || '')
        if (currentResourceGroup) {
            setCurrentResourceGroup('');
            setSelectedDagName('');
            setIsDagNameBoxDisabled(true);
            setDagExistsWithName(false);
        }
    }

    const {
        data: dagWithNameSearchData,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'dataAccessGroupName',
                        values: [selectedDagName],
                    }]
                }],
                start: 0,
                count: 1,
            },
        },
        skip: !selectedDagName,
    });

    useEffect(() => {
        if (!dagWithNameSearchData) {
            return
        }

        if (dagWithNameSearchData && dagWithNameSearchData?.search && dagWithNameSearchData?.search?.total > 0) {
            setDagExistsWithName(true)
            setDisableNext(true);
        } else {
            setDagExistsWithName(false)
            if (isDagNameBoxDisabled) {
                setDisableNext(false);
            }
        }
    }, [dagWithNameSearchData])

    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState(currentResourceGroup && JSON.parse(currentResourceGroup).resourceGroupAlias || '');   
    const resourceGroupIdChange = (value) => {
        setCurrentResourceGroup(value);
        setSelectedResourceGroupAlias(JSON.parse(value).resourceGroupAlias || '');

        if (enableMultipleDAGs) {
            setIsDagNameBoxDisabled(false);
        } else {
            setIsDagNameBoxDisabled(true);
            setSelectedDagName(JSON.parse(value).name);
        }
    }

    const [isResourceGroupAdminOrContributor, setIsResourceGroupAdminOrContributor] = useState(false);

    const [showResourceGroupDropdown, setShowResourceGroupDropdown] = useState(false);

    const getParentCall = (data) => {
        setShowResourceGroupDropdown(data);
    };


    return (
        <Modal
            open={visible}
            keyboard
            closable
            onCancel={() => {
                setVisible?.(false);
                onCancel?.();
            }}
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            footer={null}
        >
            <p className="access-group-heading">
                New Access Group <br />
            </p>
            <br />
            <Form layout="vertical">
                <Form.Item
                    name="askID"
                    label={<CustomAccordianTitle title="Application ID" isPublished={false} isEditable />}
                    required
                    rules={formInputRules.askID}
                >
                    <AppGroupsSelect
                        currentUser={user?.corpUser.urn || ''}
                        originalValue={currentAskId || useFieldEditor('askID').original}
                        onChange={applicationIdChange}
                        disabled={false}
                        placeholderValue={'Please Select'}
                        onLoadingComplete={getParentCall}
                    />
                </Form.Item>
                <Form.Item
                    name="resourceGroup"
                    label={<CustomAccordianTitle title="Resource Group" isPublished={false} isEditable />}
                    required
                    rules={formInputRules.resourceGroup}
                >
                    <ResourceGroup
                        curAskId={selectedAskId}
                        currentResourceGroup={currentResourceGroup}
                        readOnly={false}
                        onChange={resourceGroupIdChange}
                        setIsResourceGroupAdminOrContributor={setIsResourceGroupAdminOrContributor}
                        placeholderValue={selectedAskId ? 'Please select' : 'Previous selection required'}
                        visible={showResourceGroupDropdown}
                    />
                </Form.Item>
                <Form.Item
                    name="dataAccessGroupName"
                    label={<CustomAccordianTitle title="Access Group Name" isPublished={false} isEditable />}
                    required
                    rules={getDagInputRules.dagName}
                >
                    <Input
                        disabled={isDagNameBoxDisabled}
                        onChange={(e) => setSelectedDagName(e.target.value)}
                        className="input-box"
                        size="large"
                        placeholder={isDagNameBoxDisabled && selectedDagName ? selectedDagName : ''}
                    />
                </Form.Item>
                {dagExistsWithName && <ValidationBox id="dag-exists-with-name" isInfo />}
                <Form.Item style={{ width: '100%', marginTop: '10px' }}>
                    <Space size="middle" style={{ width: '100%', margin: '-10px 0 -10px 310px' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={() => {
                                setVisible?.(false);
                                onCancel?.();
                            }}
                            id='access-group-setup-modal-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            htmlType="submit"
                            onClick={() =>
                                onNext?.(
                                    selectedAskId,
                                    fetchResourceGroupName(currentResourceGroup),
                                    applicationName,
                                    selectedDagName,
                                    selectedResourceGroupAlias,
                                )
                            }
                            disabled={
                                selectedAskId === '' ||
                                currentResourceGroup === '' ||
                                selectedDagName === '' ||
                                disableNext
                            }
                            id='access-group-setup-modal-next'
                        >
                            Next
                        </NewStyledButton>
                    </Space>
                </Form.Item>
            </Form>
        </Modal>
    );
};
