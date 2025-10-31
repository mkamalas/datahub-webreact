import { DownOutlined } from '@ant-design/icons';
import { Form, Input, Radio, Row, Select, Space, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import SocialShare from '../../../images/SocialShare.svg';
import checklistIcon from '../../../images/checklist.png';
import dropDownIcon from '../../../images/dropdown.svg';
import { Role } from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { DatasetSelectModal } from '../components/DatasetSelectModal';
import { SelectedRolesTable } from '../components/SelectedRolesTable';
import DataUsageRightsContext, {
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import { FileSelect } from './FileSelect';

type IntendedDataUsageFormProps = {
    roles?: any[];
    readOnly: boolean;
    onNextClick: () => any;
    displayDataUsage: boolean;
    displayDataLinkDetails: boolean;
    displayAttachments: boolean;
    isModalitySecureEnabled?: boolean;
    handleCancel: () => any;
};


export const IntendedDataUsageForm = ({
    roles,
    readOnly,
    onNextClick,
    displayDataUsage,
    displayDataLinkDetails,
    displayAttachments,
    isModalitySecureEnabled,
    handleCancel,
}: IntendedDataUsageFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const editors = {
        dataUsageRightsName: useFieldEditor('dataUsageRightsName'),
        delegate: useFieldEditor('delegate'),
        askID: useFieldEditor('askID'),
        resourceGroup: useFieldEditor('resourceGroup'),
        relatedDUR: useFieldEditor('relatedDUR'),
        dataActivity: useFieldEditor('dataActivity'),
        description: useFieldEditor('description'),
        projectLifecycle: useFieldEditor('projectLifecycle'),
        projectStartDate: useFieldEditor('projectStartDate'),
        projectEndDate: useFieldEditor('projectEndDate'),
        endDateInfo: useFieldEditor('endDateInfo'),
        isDURForBusinessSegment: useFieldEditor('isDURForBusinessSegment'),
        businessSegment: useFieldEditor('businessSegment'),
        businessReason: useFieldEditor('businessReason'),
        businessSponsor: useFieldEditor('businessSponsor'),
        dataAccessedBy: useFieldEditor('dataAccessedBy'),
        hasSecureShareProfile: useFieldEditor('hasSecureShareProfile'),
        hasExternalParty: useFieldEditor('hasExternalParty'),
        dataAccessedByText: useFieldEditor('dataAccessedByText'),
        dataLinkedOrAggregated: useFieldEditor('dataLinkedOrAggregated'),
        dataLinkedOrAggregatedInfo: useFieldEditor('dataLinkedOrAggregatedInfo'),
        dataConsumptionEnvironment: useFieldEditor('dataConsumptionEnvironment'),
        targetApplicationCompliance: useFieldEditor('targetApplicationCompliance'),
        dataModified: useFieldEditor('dataModified'),
        dataModifiedInfo: useFieldEditor('dataModifiedInfo'),
        offshoreResourcesUsed: useFieldEditor('offshoreResourcesUsed'),
        hasGLR: useFieldEditor('hasGLR'),
        globalLegalReviewNumber: useFieldEditor('globalLegalReviewNumber'),
        owners: useFieldEditor('owners'),
        tags: useFieldEditor('tags'),
        attachments: useFieldEditor('attachments'),
        roles: useFieldEditor('roles'),
    };

    const { changeTab, updateDUR } = useContext(DataUsageRightsContext);
    const [showOther, setShowOther] = useState(false);
    const [hasOffshoreState, updateHasOffshoreState] = useState(false);
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const BRIEF_DESCRIPTION_MAX_LENGTH = 400;
    const [browseRoles, setBrowseRoles] = useState(false);

    const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

    const onSubmit = async () => {
        if (isModalitySecureEnabled && !editors?.roles?.current?.length) {
            message.error({ content: 'Roles are required for Subscriptions of Secure Backed Data Products. Please select at least one Role.' });
            return;
        }

        const errors = validateDataUsageRights(modifiedDataUsageRights, 3);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        if (hasOffshoreState && modifiedDataUsageRights.globalLegalReviewNumber === '') {
            message.error({
                content: `Global Legal Review Number (GLR) is a mandatory field in case offshore resources are being used. \n 
                Functionality to capture new GLR information is in progress.`,
                duration: 8,
            });
            return;
        }
        onNextClick?.(); // enable tab
        changeTab('reviewAndSubmit');
    };

    useEffect(() => {
        if (editors.roles.original && editors.roles.original.length > 0) {
            setSelectedRoles(editors.roles.original);
        }
    }, [editors.roles.original]);

    return (
        <div className="data-usage-tab">
            <Form
                form={form}
                layout="vertical"
                fields={[
                    { name: 'dataActivity', value: editors.dataActivity.current || undefined },
                    { name: 'dataAccessedBy', value: editors.dataAccessedBy.current },
                    { name: 'hasSecureShareProfile', value: editors.hasSecureShareProfile.current },
                    { name: 'hasExternalParty', value: editors.hasExternalParty.current },
                    { name: 'dataAccessedByText', value: editors.dataAccessedByText.current },
                    { name: 'description', value: editors.description.current }, // Intended usage
                    { name: 'dataConsumptionEnvironment', value: editors.dataConsumptionEnvironment.current },
                    { name: 'targetApplicationCompliance', value: editors.targetApplicationCompliance.current },
                    { name: 'dataModified', value: editors.dataModified.current },
                    { name: 'dataModifiedInfo', value: editors.dataModifiedInfo.current },
                    { name: 'dataLinkedOrAggregated', value: editors.dataLinkedOrAggregated.current },
                    { name: 'dataLinkedOrAggregatedInfo', value: editors.dataLinkedOrAggregatedInfo.current },
                    { name: 'dataModified', value: editors.dataModified.current },
                    { name: 'offshoreResourcesUsed', value: editors.offshoreResourcesUsed.current },
                    { name: 'hasGLR', value: editors.hasGLR.current || 'true' },
                    { name: 'globalLegalReviewNumber', value: editors.globalLegalReviewNumber.current },
                    { name: 'attachments', value: editors.attachments.current },
                    { name: 'roles', value: editors.roles.current || [] },
                ]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        if (name[0] === 'offshoreResourcesUsed') {
                            updateHasOffshoreState(value === 'true');
                            if (value === 'false') {
                                updateDUR({
                                    globalLegalReviewNumber: '',
                                    // hasGLR: value,
                                    offshoreResourcesUsed: value,
                                });
                            } else {
                                updateDUR({
                                    offshoreResourcesUsed: value,
                                });
                            }
                        } else if (name[0] === 'dataAccessedBy') {
                            if (value.includes('OTHER')) {
                                setShowOther(true);
                            }
                            updateDUR({
                                dataAccessedBy: value,
                            });
                        } else if (name[0] === 'dataAccessedByText') {
                            const array = editors.dataAccessedBy.current;
                            if (value === '') {
                                const filteredArray = array.filter((item) => {
                                    return item !== 'OTHER';
                                });
                                updateDUR({
                                    dataAccessedBy: filteredArray,
                                    dataAccessedByText: value,
                                });
                                setShowOther(false);
                            } else {
                                updateDUR({
                                    dataAccessedBy: array,
                                    dataAccessedByText: value,
                                });
                            }
                        } else if (name[0] === 'dataConsumptionEnvironment') {
                            if (value === 'QUERY_IN_PLACE') {
                                updateDUR({
                                    targetApplicationCompliance: '',
                                    dataConsumptionEnvironment: value,
                                });
                            } else {
                                updateDUR({
                                    dataConsumptionEnvironment: value,
                                });
                            }
                        } else if (name[0] === 'dataLinkedOrAggregated') {
                            if (value === 'false') {
                                updateDUR({
                                    dataLinkedOrAggregatedInfo: '',
                                    dataLinkedOrAggregated: value,
                                });
                            } else {
                                updateDUR({
                                    dataLinkedOrAggregated: value,
                                });
                            }
                        } else if (name[0] === 'dataModified') {
                            if (value === 'false') {
                                updateDUR({
                                    dataModifiedInfo: '',
                                    dataModified: value,
                                });
                            } else {
                                updateDUR({
                                    dataModified: value,
                                });
                            }
                        } else {
                            editors[name as string].updateField(value);
                        }
                    });
                }}
                onFinish={onSubmit}
            >
                {displayDataUsage && (
                    <>
                        <Form.Item
                            style={{ paddingTop: '20px' }}
                            name="dataActivity"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Data activity"
                                    isWide
                                    tooltip={
                                        <div className="list-type-data">
                                            <ul>
                                                <li>
                                                    <strong>Data Analytics:</strong> Examination of data with the
                                                    purpose of drawing conclusions about that information for a
                                                    sponsored need
                                                </li>
                                                <li>
                                                    <strong> Data Exploration:</strong> Manual (End User) method to
                                                    discover information to understand validity and data remains in
                                                    place
                                                </li>

                                                <li>
                                                    <strong> Data Externalization: </strong>Sending data to an approve
                                                    external entity for which appropriate business agreements have been
                                                    established
                                                </li>

                                                <li>
                                                    <strong> Data Movement: </strong>
                                                    Retrieval of data into an approved destination and only retained for
                                                    a limited time for a specific purpose
                                                </li>
                                                <li>
                                                    <strong> Data Reporting:</strong>
                                                    Process to collect and organize data into summaries to support
                                                    business and not to draw insight or conclusions
                                                </li>
                                                <li>
                                                    <strong> IT Operations & Maintenance: </strong>
                                                    Data validation, troubleshooting and operational support not to
                                                    include new development
                                                </li>
                                            </ul>
                                        </div>
                                    }
                                    isRequired
                                />
                            }
                            rules={formInputRules.dataActivity}
                        >
                            <Select
                                className="data-activity"
                                size="large"
                                suffixIcon={<DownOutlined />}
                                disabled={readOnly}
                            >
                                <Select.Option value="DATA_ANALYTICS" key="DATA_ANALYTICS">
                                    Data Analytics
                                </Select.Option>
                                <Select.Option value="DATA_EXPLORATION" key="DATA_EXPLORATION">
                                    Data Exploration
                                </Select.Option>
                                <Select.Option value="DATA_EXTERNALIZATION" key="DATA_EXTERNALIZATION">
                                    Data Externalization
                                </Select.Option>
                                <Select.Option value="DATA_MOVEMENT" key="DATA_MOVEMENT">
                                    Data Movement
                                </Select.Option>
                                <Select.Option value="DATA_REPORTING" key="DATA_REPORTING">
                                    Data Reporting
                                </Select.Option>
                                <Select.Option value="OPERATIONS_AND_MAINTENANCE" key="OPERATIONS_AND_MAINTENANCE">
                                    Operations & Maintenance
                                </Select.Option>
                            </Select>
                        </Form.Item>

                        {!modifiedDataUsageRights?.isDescriptionJson && (
                            <Form.Item
                                name="description"
                                required
                                label={
                                    <CustomFormElementTitle
                                        title="Describe intended use of the data"
                                        tooltip={
                                            <>Define the business benefit and objectives for the intended data usage </>
                                        }
                                        isRequired
                                    />
                                }
                                rules={formInputRules.description}
                            >
                                <Input.TextArea
                                    className="explain-intended-subscription"
                                    size="large"
                                    maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                    showCount
                                    disabled={readOnly}
                                />
                        </Form.Item>
)}
                        <Form.Item
                            name="dataConsumptionEnvironment"
                            required
                            label={<CustomFormElementTitle title="How will the data be consumed?" isRequired />}
                        >
                            <Select
                                className="data-consuming"
                                size="large"
                                disabled={readOnly}
                                suffixIcon={<DownOutlined />}
                            >
                                <Select.Option value="QUERY_IN_PLACE" key="QUERY_IN_PLACE">
                                    Query in place
                                </Select.Option>
                                <Select.Option value="TARGET_APPLICATION" key="TARGET_APPLICATION">
                                    Target Application
                                </Select.Option>
                            </Select>
                        </Form.Item>
                        <Form.Item
                            name="targetApplicationCompliance"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Is this target application compliant? "
                                    tooltip={
                                        <>
                                            <div>
                                                Security compliance can be verified in the Checklist within
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href="https://aide.optum.com/applications/browse?page=1"
                                                    rel="noreferrer"
                                                    style={{ color: '#40A9FF' }}
                                                >
                                                    {' '}
                                                    AIDE{' '}
                                                </a>
                                                Application Details.
                                            </div>
                                            <img src={checklistIcon} alt="checklist-icon" />
                                        </>
                                    }
                                    isRequired
                                />
                            }
                            hidden={
                                form.getFieldValue('dataConsumptionEnvironment') === 'QUERY_IN_PLACE' ||
                                form.getFieldValue('dataConsumptionEnvironment') === '' ||
                                form.getFieldValue('dataConsumptionEnvironment') === undefined
                            }
                        >
                            <Radio.Group disabled={readOnly}>
                                <Space direction="vertical">
                                    <Radio value="TRUE">YES</Radio>
                                    <Radio value="UNSURE">UNSURE</Radio>
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                        <Form.Item
                            name="dataLinkedOrAggregated"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Will the data be linked/aggregated with other data?"
                                    isRequired
                                />
                            }
                            rules={formInputRules.dataLinkedOrAggregated}
                        >
                            <Radio.Group disabled={readOnly}>
                                <Space direction="vertical">
                                    <Radio value="true">YES</Radio>
                                    <Radio value="false">NO</Radio>
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                        <Form.Item
                            name="dataLinkedOrAggregatedInfo"
                            required
                            label={<CustomFormElementTitle title="Please explain" isRequired />}
                            hidden={
                                form.getFieldValue('dataLinkedOrAggregated') === 'false' ||
                                form.getFieldValue('dataLinkedOrAggregated') === '' ||
                                form.getFieldValue('dataLinkedOrAggregated') === undefined
                            }
                        >
                            <Input.TextArea
                                className="explain-intended-subscription"
                                size="large"
                                maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                showCount
                                required={String(form.getFieldValue('dataLinkedOrAggregated')) === 'true'}
                                disabled={readOnly}
                            />
                        </Form.Item>
                        <Form.Item
                            name="dataModified"
                            required
                            label={
                                <CustomFormElementTitle title="Will the data be modified in any way?" isRequired />
                            }
                            rules={formInputRules.dataModified}
                        >
                            <Radio.Group disabled={readOnly}>
                                <Space direction="vertical">
                                    <Radio value="true">YES</Radio>
                                    <Radio value="false">NO</Radio>
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                        {
                            isModalitySecureEnabled && (
                                <Form.Item
                                    name="selectSecureRole"
                                    required
                                    label={
                                        <CustomFormElementTitle
                                            title="Select Secure Roles"
                                            tooltip="Secure Roles for the Subscription."
                                            isRequired />
                                    }
                                >
                                    <DatasetSelectModal
                                        disabled={readOnly}
                                        isPublished={readOnly}
                                        selectedDataSets={selectedRoles}
                                        setModalVisible={setBrowseRoles}
                                        isProductVersionEnabled={false}
                                        modalVisible={browseRoles}
                                        onSelectionUpdate={(selectedRoles: string[]) => {
                                            setSelectedRoles(selectedRoles as any);
                                            editors.roles.updateField(selectedRoles);
                                        }}
                                        isRoleType
                                        extraCustomFilters={[
                                            {
                                                field: 'urn',
                                                values: [...roles?.map((role) => (role as Role)?.urn || '') || []],
                                            },
                                        ]}
                                        customModalTitle="Secure Role Browser"
                                    />
                                    <SelectedRolesTable
                                        isDisabled={readOnly}
                                        selectedRoles={selectedRoles}
                                        setSelectedRoles={(selectedRoles: string[]) => {
                                            setSelectedRoles(selectedRoles as any);
                                            editors.roles.updateField(selectedRoles);
                                        }}
                                    />
                                </Form.Item>
                            )
                        }
                        <Form.Item
                            name="dataModifiedInfo"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Provide explanation of activities planned (required)"
                                    isRequired
                                />
                            }
                            hidden={
                                form.getFieldValue('dataModified') === 'false' ||
                                form.getFieldValue('dataModified') === '' ||
                                form.getFieldValue('dataModified') === undefined
                            }
                        >
                            <Input.TextArea
                                className="explain-intended-subscription"
                                size="large"
                                maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                showCount
                                required={String(form.getFieldValue('dataModified')) === 'true'}
                                disabled={readOnly}
                            />
                        </Form.Item>
                    </>
                )}
                {displayDataLinkDetails && (
                    <>
                        <Form.Item
                            name="dataAccessedBy"
                            required
                            label={<CustomFormElementTitle title="Who will have access to this data?" isRequired />}
                            rules={formInputRules.dataAccesssedBy}
                        >
                            <Select
                                className="data-accesed"
                                size="large"
                                mode="multiple"
                                disabled={readOnly}
                                onDeselect={(value) => {
                                    if (value === 'OTHER') {
                                        setShowOther(false);
                                        updateDUR({
                                            dataAccessedBy: editors.dataAccessedBy.current.filter((e) => e !== 'OTHER'),
                                            dataAccessedByText: '',
                                        });
                                    }
                                    if (value === 'EXTERNAL') {
                                        updateDUR({
                                            dataAccessedBy: editors.dataAccessedBy.current.filter(
                                                (e) => e !== 'EXTERNAL',
                                            ),
                                            hasExternalParty: null,
                                            hasSecureShareProfile: null,
                                        });
                                    }
                                }}
                                suffixIcon={<img src={dropDownIcon} alt="dropdown" className="dropdown-icon" />}
                            >
                                <Select.Option value="AFFILIATES" key="AFFILIATES">
                                    Affiliates
                                </Select.Option>
                                <Select.Option value="EXTERNAL" key="EXTERNAL">
                                    External
                                </Select.Option>
                                <Select.Option value="INTERNAL" key="INTERNAL">
                                    Internal
                                </Select.Option>
                                <Select.Option value="OTHER" key="OTHER">
                                    Other
                                </Select.Option>
                            </Select>
                        </Form.Item>
                        <div>
                            <Form.Item
                                name="hasSecureShareProfile"
                                hidden={!editors.dataAccessedBy.current.includes('EXTERNAL')}
                                required
                                label={
                                    <CustomFormElementTitle
                                        title="Do you or someone within your Application Resource Group have a valid SecureShare profile?"
                                        tooltip={
                                            <>
                                                An approved Global Legal Review with All workforce members who send
                                                Confidential and Protected Information outside the company are required
                                                to have an approved{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    style={{ color: '#40A9FF' }}
                                                    target="_blank"
                                                    href="https://secureshareportal.optum.com/"
                                                    rel="noreferrer"
                                                >
                                                    Secure Share Profile
                                                </a>
                                                . Instructions to submit a SecureShare Profile can be found{' '}
                                                <a
                                                    style={{ color: '#40A9FF' }}
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href="https://uhgazure.sharepoint.com/sites/Support-Services/SitePages/How-to-Submit-a-Secure-Share-Profile.aspx?xsdata=MDV8MDF8fDFlMWZkYmIxNDNiYTRjYWU0NTYyMDhkYjI0OGZhZTIyfGRiMDVmYWNhYzgyYTRiOWRiOWM1MGY2NGI2NzU1NDIxfDB8MHw2MzgxNDM5NzE3MjM0NjE5ODZ8VW5rbm93bnxWR1ZoYlhOVFpXTjFjbWwwZVZObGNuWnBZMlY4ZXlKV0lqb2lNQzR3TGpBd01EQWlMQ0pRSWpvaVYybHVNeklpTENKQlRpSTZJazkwYUdWeUlpd2lWMVFpT2pFeGZRPT18MXxNVFkzT0Rnd01ETTNNVGszTmpzeE5qYzRPREF3TXpjeE9UYzJPekU1T2pkallUVTROelppTFRGa09UQXROREEwTVMxaE1ESXlMV0UyWVdaalltSmpaREE0TVY5bE1USTFObUl6WVMwd1lUa3pMVFE1TnpVdFlUZzJNQzA0Wm1Fd1pqa3lNRE14WVRGQWRXNXhMbWRpYkM1emNHRmpaWE09fDQ5OTVmMzc5MTc1ZjRkMDBlMzFhMDhkYjI0OGZhZTFmfGI0OWUzNjY3Nzk5MjRjNmFhNWMwYTI2MmI1OTM4MWUw&sdata=QmRmOUJxc04wM0hYeFp2ZFU4Z1JnNVA3RnI5cDVpblpIVEJSVWt0NERDaz0%3D&ovuser=db05faca-c82a-4b9d-b9c5-0f64b6755421%2Cbobbie-jean.nowak%40optum.com&OR=Teams-HL&CT=1678801186466&clickparams=eyJBcHBOYW1lIjoiVGVhbXMtRGVza3RvcCIsIkFwcFZlcnNpb24iOiIyNy8yMzAyMDUwMTQyMSIsIkhhc0ZlZGVyYXRlZFVzZXIiOmZhbHNlfQ%3D%3D"
                                                    rel="noreferrer"
                                                >
                                                    here
                                                </a>
                                                .
                                            </>
                                        }
                                        isRequired
                                    />
                                }
                                rules={
                                    editors.dataAccessedBy.current.includes('EXTERNAL')
                                        ? formInputRules.hasSecureShareProfile
                                        : undefined
                                }
                            >
                                <Radio.Group disabled={readOnly}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>

                            <Form.Item
                                name="hasExternalParty"
                                hidden={!editors.dataAccessedBy.current.includes('EXTERNAL')}
                                required
                                label={
                                    <CustomFormElementTitle
                                        title="Has the external party been vetted through Vendor Contracting and Vendor Risk Assessment?"
                                        tooltip={
                                            <>
                                                If Vendor Contracting or a Vendor Risk Assessment has not been
                                                completed, refer to:{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href="https://uhgazure.sharepoint.com/sites/Support-Services/SitePages/Getting-Started.aspx"
                                                    rel="noreferrer"
                                                    style={{ color: '#40A9FF' }}
                                                >
                                                    Get started with ES&P
                                                </a>{' '}
                                                &{' '}
                                                <a
                                                    className="data-use-hyperlink"
                                                    target="_blank"
                                                    href="https://uhgazure.sharepoint.com/sites/Optum/SitePages/Optum-Vendor-Risk-Management.aspx"
                                                    rel="noreferrer"
                                                    style={{ color: '#40A9FF' }}
                                                >
                                                    Optum Vendor Risk Management
                                                </a>
                                                . If Vendor Contracting or a Vendor Risk Assessment have been completed,
                                                you will be asked to provide documentation during the subscription
                                                approval.
                                            </>
                                        }
                                        isRequired
                                    />
                                }
                                rules={
                                    editors.dataAccessedBy.current.includes('EXTERNAL')
                                        ? formInputRules.hasExternalParty
                                        : undefined
                                }
                            >
                                <Radio.Group disabled={readOnly}>
                                    <Space direction="vertical">
                                        <Radio value="true">YES</Radio>
                                        <Radio value="false">NO</Radio>
                                    </Space>
                                </Radio.Group>
                            </Form.Item>

                            <Form.Item
                                style={{ color: 'black' }}
                                name="dataAccessedByText"
                                label={
                                    <CustomFormElementTitle
                                        title='Please explain "Other"'
                                        isRequired
                                    />
                                }
                                hidden={!editors.dataAccessedBy.current.includes('OTHER')}
                                required
                            >
                                <Input.TextArea
                                    className="explain-intended-subscription"
                                    disabled={readOnly}
                                    required={showOther}
                                    showCount
                                    maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                />
                            </Form.Item>
                        </div>
                        <Form.Item
                            name="offshoreResourcesUsed"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Will any offshore resources have access to the data?"
                                    tooltip={
                                        <>
                                            An approved Global Legal Review with{' '}
                                            <a
                                                className="data-use-hyperlink"
                                                target="_blank"
                                                href="https://uhg-egrc.archerirm.us/default.aspx?IDP=cloud&requestUrl=..%2fFoundation%2fWorkspaceDashboard.aspx%3fworkspaceId%3d109%26dashboardId%3d351"
                                                rel="noreferrer"
                                                style={{ color: '#40A9FF' }}
                                            >
                                                Optum Global Governance
                                            </a>{' '}
                                            will be required to submit this subscription.
                                        </>
                                    }
                                    isRequired
                                />
                            }
                            rules={formInputRules.offshoreResourcesUsed}
                        >
                            <Radio.Group disabled={readOnly}>
                                <Space direction="vertical">
                                    <Radio value="true">YES</Radio>
                                    <Radio value="false">NO</Radio>
                                </Space>
                            </Radio.Group>
                        </Form.Item>
                        <Form.Item
                            className="global-legal"
                            name="globalLegalReviewNumber"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Enter link to Global Governance Review (GR) Record"
                                    isRequired
                                />
                            }
                            hidden={
                                form.getFieldValue('offshoreResourcesUsed') === 'false' ||
                                form.getFieldValue('offshoreResourcesUsed') === '' ||
                                form.getFieldValue('offshoreResourcesUsed') === undefined
                            }
                        >
                            <Input
                                className="input-box"
                                type="text"
                                style={{ width: '727px' }}
                                required={String(form.getFieldValue('offshoreResourcesUsed')) === 'true'}
                                disabled={readOnly}
                            />
                        </Form.Item>
                        {form.getFieldValue('offshoreResourcesUsed') === 'true' && (
                            <p style={{ width: '620px', color: '#556573' }}>
                                {' '} To find the GR link, use the 'Copy Link' option found in the{' '}
                                <img
                                    src={SocialShare}
                                    alt="prediction"
                                    style={{ paddingRight: '5px', display: 'inline-flex', width: '25px' }}
                                />
                                at the top of your GR form within{' '}
                                <a
                                    className="data-use-hyperlink"
                                    target="_blank"
                                    href="https://uhg-egrc.archerirm.us/default.aspx?IDP=cloud&requestUrl=..%2fFoundation%2fWorkspaceDashboard.aspx%3fworkspaceId%3d109%26dashboardId%3d351"
                                    rel="noreferrer"
                                    style={{ color: '#40A9FF' }}
                                >
                                   {' '} Optum Global Governance
                                </a>.
                            </p>
                        )}
                    </>
                )}
                {displayAttachments && (
                    <Form.Item name="attachments" label="Upload attachments">
                        <FileSelect disabled={readOnly} originalValue={editors.attachments.original} showInfo />
                    </Form.Item>
                )}
                {displayDataLinkDetails && displayDataUsage && displayAttachments && (
                    <Row className="operation-third-screen">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            className="back-button"
                            onClick={() =>
                                modifiedDataUsageRights?.isDescriptionJson
                                    ? changeTab('intendedUse')
                                    : changeTab('requestOverview')
                            }
                            id='subscribe-product-intended-data-usage-back'
                        >
                            Back
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            style={{ float: 'right' }}
                            id='subscribe-product-intended-data-usage-continue'
                        >
                            Continue
                        </NewStyledButton>
                    </Row>
                )}
                {(!displayDataLinkDetails || !displayDataUsage || !displayAttachments) && (
                    <Row className="overview-sec-screen">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            className="RegisterCancel"
                            onClick={handleCancel}
                            id='subscribe-product-intended-data-usage-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            className="Next"
                            style={{marginLeft: '37%'}}
                            id='subscribe-product-intended-data-usage-submit'
                        >
                            Submit
                        </NewStyledButton>
                    </Row>
                )}
            </Form>
        </div>
    );
};
