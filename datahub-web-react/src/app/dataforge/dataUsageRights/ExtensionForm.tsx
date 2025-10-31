import React, { useContext, useEffect, useState } from 'react';
import { Form, Input, Row, message, DatePicker, Checkbox, Modal, Divider } from 'antd';
import { Link, useHistory } from 'react-router-dom';
import moment from 'moment';
import DataUsageRightsContext, {
    useFieldEditor,
    formInputRules,
    useEditedDataUsageRights,
} from './DataUsageRightsContext';
import openInNew from '../../../images/open_in_new.svg';
import { EntityType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { FileSelect } from './FileSelect';
// import { useGetDfSubscriptionQuery, useUpdateDfSubscriptionExtensionMutation } from '../../../graphql/dfSubscription.generated';
import { useGetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import { getPlatformDatasets } from '../shared';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { NewStyledButton } from '../../shared/styleUtils';

type ExtensionFormProps = {
    urn: string;
    readOnly?: boolean;
    displayAttachments: boolean;
    displayImportantInfo: boolean;
    hidden?: boolean;
    rootTaskGroupUrn: string;
    subDataMVP?: any;
};

interface ImportantInfoProps {
    content: any;
}

export const ExtensionForm = ({
    urn,
    readOnly,
    displayImportantInfo,
    displayAttachments,
    hidden,
    rootTaskGroupUrn,
    subDataMVP
}: ExtensionFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const history = useHistory();
    const { original, changes } = useContext(DataUsageRightsContext);
    const editors = {
        dataUsageRightsName: useFieldEditor('dataUsageRightsName'),
        extensionStartDate: useFieldEditor('extensionStartDate'),
        extensionEndDate: useFieldEditor('extensionEndDate'),
        extensionExplanation: useFieldEditor('extensionExplanation'),
        currentProgress: useFieldEditor('currentProgress'),
        additionalTimeRisks: useFieldEditor('additionalTimeRisks'),
        extensionAttachments: useFieldEditor('extensionAttachments'),
    };

    const modifiedDataUsageRights = useEditedDataUsageRights();
    const user = useGetAuthenticatedUser();
    const userUrn = useGetAuthenticatedUser()?.corpUser?.urn;
    // const [updateSubExtension] = useUpdateDfSubscriptionExtensionMutation();

    const onSubmit = async (values) => {
        if (firstAttestation && secAttestation) {
            Modal.confirm({
                title: `Are you sure you want to submit this subscription extension request?`,
                okText: 'Yes',
                cancelText: 'No',
                closable: true,
                onOk() {
                    submitSubscriptionExtension({
                        ...values,
                    });
                    message.loading({ content: 'Updating...' });
                },
                onCancel() {
                    message.error({ content: 'Subscription not created!', duration: 3 });
                },
            });
        }
    };

    const submitExtension = async (values) => {
        try {
            // TO DO:
            // await updateSubExtension({
            //     variables: {
            //         urn,
            //         input: {
            //             startDate: startDateToUse.valueOf(),
            //             endDate: values.extensionEndDate.valueOf(),
            //             rootTaskGroupUrn,
            //             risksAssociated: values.additionalTimeRisks,
            //             description: values.extensionExplanation,
            //             accomplishments: values.currentProgress,
            //             attachments: values.extensionAttachments?.map((item) => ({
            //                 id: item?.id,
            //                 name: item?.name,
            //                 type: item?.type,
            //                 data: item?.data || '',
            //                 size: item?.size,
            //             })),
            //         },
            //     },
            // });
            message.destroy();
            message.success({ content: 'Updated!', duration: 2 });
            history.push('/data-forge/datasets/mySubscriptions', { refresh: true, success: true });
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };
    const [firstAttestation, setFirstAttested] = useState('');
    const [secAttestation, setSecAttestation] = useState('');
    const { loading, error, data, refetch } = useGetDfSubscriptionQuery({
        variables: {
            urn,
        },
        skip: subDataMVP?.endDate,    
    });

    const submitSubscriptionExtension = async (values) => {
        try {
            if (!userUrn) {
                message.error('You must be logged in!');
                return;
            }
            // @ts-ignore: Cannot find name 'tumami'.
            const {tumami} = window;
            if (tumami) {
                let subscriptionEvent = 'Subscription Extension Event';
                subscriptionEvent = subscriptionEvent.concat(' || ', modifiedDataUsageRights?.dataUsageRightsName)
                    .concat(' || ', urn)
                    .concat(' || ', modifiedDataUsageRights?.dataProductUrn || '')
                    .concat(' || ', modifiedDataUsageRights?.dataProductName || '');
                // @ts-ignore: Cannot find name 'tumami'.
                tumami.trackEvent(subscriptionEvent);
            }
            submitExtension(values);
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };
    const entityRegistry = useEntityRegistry();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const getMininumExtensionDate = (inputDate) => {
        const date = new Date(inputDate);
        date.setDate(date.getDate());
        return moment(date).format('YYYY-MM-DD');
    };

    const getExtensionStartDate = (originalEndDate) => {
        const extensionStartDate = new Date(originalEndDate);
        extensionStartDate.setDate(extensionStartDate.getDate() + 1);
        return moment(extensionStartDate);
    };

    const handleAttestation = (value) => {
        setFirstAttested(value?.target?.checked);
    };
    const handleSecAttestation = (value) => {
        setSecAttestation(value?.target?.checked);
    };

    const attestRule = (attestCase) => {
        if (attestCase === 'attestation') {
            if (firstAttestation) {
                return undefined;
            }
        }
        if (attestCase === 'sec-attestation') {
            if (secAttestation) {
                return undefined;
            }
        }
        return formInputRules.attestation;
    };

    const ImportantInformation = (): JSX.Element => {
        return (
            <div className="imp-info">
                <p className="box-heading">Subscription</p>

                <Link
                    to={entityRegistry.getEntityUrl(
                        EntityType.DfSubscription,
                        urn?.toString() || '',
                    )}
                    target="_blank"
                    style={{ color: '#31629B' }}
                >
                    <div className="dataproduct-name">
                        {modifiedDataUsageRights?.dataUsageRightsName}{' '}
                        <img src={openInNew} alt="open new" className="open-in-new-logo" />
                    </div>
                </Link>
                <p className="box-heading">Data Product</p>
                <Link
                    to={entityRegistry.getEntityUrl(
                        EntityType.DataProduct,
                        modifiedDataUsageRights?.dataProductUrn?.toString() || '',
                    )}
                    target="_blank"
                    style={{ color: '#31629B' }}
                >
                    <div className="dataproduct-name">
                        {modifiedDataUsageRights?.dataProductName}{' '}
                        <img src={openInNew} alt="open new" className="open-in-new-logo" />
                    </div>
                </Link>

                <p className="box-heading">Platform/Instance</p>
                <div className="platform-details"  style={{borderBottom: '2px solid #eaeff5', paddingBottom: '23px'}}>
                    {modifiedDataUsageRights?.platform}/{modifiedDataUsageRights?.instance}{getPlatformDatasets(modifiedDataUsageRights?.platform, modifiedDataUsageRights?.datasets)}   
                </div>
            </div>
        );
    };

    const [startDateToUse, setStartDateToUse] = useState(
        getExtensionStartDate(subDataMVP.endDate));

    useEffect(() => {
        if (subDataMVP?.endDate) {
            setStartDateToUse(getExtensionStartDate(subDataMVP.endDate));
        } else if (data?.dfSubscription?.dfSubscriptionMVP?.endDate) {
            setStartDateToUse(getExtensionStartDate(data?.dfSubscription?.dfSubscriptionMVP?.endDate));
        }
        
    }, [subDataMVP.endDate, data]);

    // check if the subscription end date has passed
    const hasPassed = () => modifiedDataUsageRights.projectEndDate?.isBefore(moment());

    const dateToMoment = (originalEndDate) => {
        return moment(new Date(originalEndDate));
    };

    useEffect(() => {
        // Initializing the extension start date editor
        if (rootTaskGroupUrn === 'new' && !loading) {
            editors.extensionStartDate.updateField(dateToMoment(startDateToUse));
            window.scrollTo(0, 0);
        }
    }, [loading, rootTaskGroupUrn, startDateToUse, data]);

    return (
        <>
            {!loading && !error &&(
                <div className="main-information-tab">
                <Form
                    form={form}
                    layout="vertical"
                    hidden={hidden}
                    fields={[
                        { name: 'dataUsageRightsName', value: editors.dataUsageRightsName.current },
                        { name: 'extensionStartDate', value: editors.extensionStartDate.current },
                        { name: 'extensionEndDate', value: editors.extensionEndDate.current },
                        { name: 'extensionExplanation', value: editors.extensionExplanation.current },
                        { name: 'currentProgress', value: editors.currentProgress.current },
                        { name: 'additionalTimeRisks', value: editors.additionalTimeRisks.current },
                        { name: 'extensionAttachments', value: editors.extensionAttachments.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields
                            .filter((field) => field.name[0] !== 'attestation')
                            .forEach(({ name, value }) => {
                                if (editors[name as string].current !== value) {
                                    editors[name as string].updateField(value);
                                }
                            });
                    }}
                >
                    {displayImportantInfo && (
                            <ImportantInformation />
                    )}
                        <div>
                            <div style={{paddingTop: 25}}>
                                <CustomFormElementTitle title="Data access timeline" isRequired />
                                <div className="access-timeline">
                                    <Form.Item name="extensionStartDate" required rules={formInputRules.extensionStartDate}>
                                        <DatePicker
                                            placeholder="Start date"
                                            format="YYYY-MM-DD"
                                            disabled={readOnly || !hasPassed()}
                                            defaultValue={startDateToUse}
                                            disabledDate={(d) =>
                                                !d ||
                                                (!hasPassed() && d.isBefore(startDateToUse)) ||
                                                d.isAfter(moment(startDateToUse).add(30, 'days'))
                                            }
                                        />
                                    </Form.Item>
                                    <Form.Item name="extensionEndDate" required rules={formInputRules.extensionEndDate}>
                                        <DatePicker
                                            placeholder="End date"
                                            format="YYYY-MM-DD"
                                            disabled={readOnly}
                                            defaultPickerValue={getExtensionStartDate(
                                                startDateToUse,
                                            )}
                                            disabledDate={(d) =>
                                                !d ||
                                                d.isSameOrBefore(
                                                    getMininumExtensionDate(
                                                        startDateToUse,
                                                    ),
                                                ) ||
                                                d.isSameOrBefore(editors.extensionStartDate.current) ||
                                                d.isAfter(moment(editors.extensionStartDate.current).add(12, 'months'))
                                            }
                                        />
                                    </Form.Item>
                                </div>
                            </div>
                                <Form.Item
                                    name="extensionExplanation"
                                    required
                                    label= {<CustomFormElementTitle title="Provide an explanation for the subscription extension" isRequired/>}
                                    rules={formInputRules.extensionExplanation}
                                >
                                    <Input.TextArea
                                        className="explain-intended"
                                        size="large"
                                        style={{ width: '100%' }}
                                        disabled={readOnly}
                                    />
                                </Form.Item>                       
                            <Form.Item
                                name="currentProgress"
                                required
                                label= {<CustomFormElementTitle title="Detail accomplishments achieved during the current use of the data" isRequired/>}
                                rules={formInputRules.currentProgress}
                            >
                                <Input.TextArea
                                    className="explain-intended"
                                    size="large"
                                    style={{ width: '100%' }}
                                    disabled={readOnly}
                                />
                            </Form.Item>
                            <Form.Item
                                name="additionalTimeRisks"
                                required
                                label= {<CustomFormElementTitle title="Outline risks in the additional time requested" isRequired/>}
                                rules={formInputRules.additionalTimeRisks}
                            >
                                <Input.TextArea
                                    className="explain-intended"
                                    size="large"
                                    style={{ width: '100%' }}
                                    disabled={readOnly}
                                />
                            </Form.Item>
                            {displayAttachments && (
                                <Form.Item name="extensionAttachments" label="Upload attachments">
                                    <FileSelect
                                        disabled={readOnly}
                                        originalValue={editors.extensionAttachments.original}
                                        showInfo
                                    />
                                </Form.Item>
                            )}
                            <Divider className="form-divider-medium" style={{border: '1px solid #eaeff5'}}/>
                            <CustomFormElementTitle title="Data Owner Attestation" isRequired/>
                            <Row className="attestation-box">
                                {!readOnly && (
                                    <>
                                    <Form.Item name="attestation" rules={attestRule('attestation')}>
                                        <Checkbox onChange={(value) => handleAttestation(value)}>
                                            <p className="DURAttest" style={{fontFamily: 'Graphik UHG', fontSize: 14}}>
                                            I attest that I will only use the Data Product for the purposes described in
                                            this request and any adjustments to such use as approved through the HCP
                                            access approval process. I will purge or destroy any copy(ies) of the Data
                                            Product, including derivations thereof, at the prescribed end date for my
                                            access, if applicable. I further attest that I will not enable additional
                                            access or secondary use of the Data Product through my approved
                                            subscription. I understand that any unapproved use of this subscription will
                                            be subject to company discipline consistent with applicable policies.
                                            </p>
                                        </Checkbox>
                                    </Form.Item>
                                    <Form.Item name="attestation" rules={attestRule('sec-attestation')}>
                                        <Checkbox onChange={(value) => handleSecAttestation(value)}>
                                            <p className="DURAttest" style={{fontFamily: 'Graphik UHG', fontSize: 14}}>
                                            I am authorized to incur chargebacks to my application resource group and GL related to this data product subscription.
                                            </p>
                                        </Checkbox>
                                    </Form.Item>
                                    </>                            
                                )}
                            </Row>
                        </div>
                        {displayImportantInfo && !readOnly && (
                            <Row className="operation-first-screen">
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    type="primary"
                                    htmlType="submit"
                                    className="next"
                                    onClick={() => {
                                        onSubmit({
                                            ...original,
                                            ...changes,
                                        });
                                    }}
                                >
                                    Submit
                                </NewStyledButton>
                            </Row>
                        )}
                </Form>
            </div>
            )}
        </>
    );
};
