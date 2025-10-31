import { Checkbox, DatePicker, Divider, Form, Input, Modal, Row, message } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { useLocation } from 'react-router';
import errorOutline from '../../../images/errorOutline.svg';
import openInNew from '../../../images/open_in_new.svg';
import { EntityType } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import DataUsageRightsContext, {
    DataUsageRights,
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor,
} from './DataUsageRightsContext';
import { FileSelect } from './FileSelect';
// import { useUpdateDfSubscriptionUpgradeMutation, useGetDfSubscriptionQuery} from '../../../graphql/dfSubscription.generated';
import { useGetDfSubscriptionQuery} from '../../../graphql/dfSubscription.generated';
import { getPlatformDatasets } from '../shared';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { NewStyledButton } from '../../shared/styleUtils';

type UpgradeFormProps = {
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

export const UpgradeForm = ({
    urn,
    readOnly,
    displayImportantInfo,
    displayAttachments,
    hidden,
    rootTaskGroupUrn,
    subDataMVP
}: UpgradeFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const [firstAttestation, setFirstAttested] = useState('');
    const [secAttestation, setSecAttestation] = useState('');
    const history = useHistory();
    const { state } = useLocation();
    const { original, changes } = useContext(DataUsageRightsContext);
    const editors = {
        dataUsageRightsName: useFieldEditor('dataUsageRightsName'),
        upgradeEndDate: useFieldEditor('upgradeEndDate'),
        upgradeExplanation: useFieldEditor('upgradeExplanation'),
        upgradeExtensionExplanation: useFieldEditor('upgradeExtensionExplanation'),
        upgradeCurrentProgress: useFieldEditor('upgradeCurrentProgress'),
        upgradeAdditionalTimeRisks: useFieldEditor('upgradeAdditionalTimeRisks'),
        upgradeAttachments: useFieldEditor('upgradeAttachments'),
    };
   
    const modifiedDataUsageRights = useEditedDataUsageRights();
    const userUrn = useGetAuthenticatedUser()?.corpUser?.urn;
    // const [updateSubUpgrade] = useUpdateDfSubscriptionUpgradeMutation();

    const onSubmit = async (values) => {
        const initialQuesAnswered: boolean = !showMoreQuestions && !values.upgradeExplanation;
        const additionalQuesAnswered: boolean =
            showMoreQuestions &&
            (!values.upgradeExtensionExplanation ||
                !values.upgradeAdditionalTimeRisks ||
                !values.upgradeCurrentProgress ||
                !values.upgradeExplanation);
        if (initialQuesAnswered || additionalQuesAnswered || !firstAttestation || !secAttestation || !values.upgradeEndDate) {
            message.error('Please fill out all required fields!');
            return;
        }
        Modal.confirm({
            title: `Are you sure you want to submit this subscription upgrade request?`,
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            onOk() {
                submitSubscriptionUpgrade({
                    ...values,
                });
                message.loading({ content: 'Updating...' });
            },
            onCancel() {
                message.error({ content: 'Subscription upgrade not created!', duration: 3 });
            },
        });
    };

    const submitUpgrade = async (values: DataUsageRights) => {
        try {
            // TO DO:
            // await updateSubUpgrade({
            //     variables: {
            //         urn,
            //         input: {
            //             endDate: values?.upgradeEndDate?.valueOf() || 0,
            //             rootTaskGroupUrn,
            //             risksAssociated: showMoreQuestions ? values?.upgradeAdditionalTimeRisks || '' : '',
            //             upgradeDescription: values?.upgradeExplanation || '',
            //             extensionDescription: showMoreQuestions ? values?.upgradeExtensionExplanation || '' : '',
            //             accomplishments: showMoreQuestions ? values?.upgradeCurrentProgress || '' : '',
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

    const { loading, error, data, refetch } = useGetDfSubscriptionQuery({
        variables: {
            urn,
        },
        skip: subDataMVP?.endDate && subDataMVP?.startDate,
    });

    const endDateToUse = subDataMVP && subDataMVP.endDate || data?.dfSubscription?.dfSubscriptionMVP?.endDate;
                            
    const startDateToUse = subDataMVP && subDataMVP?.startDate || data?.dfSubscription?.dfSubscriptionMVP?.startDate;

    const submitSubscriptionUpgrade = async (values) => {
        try {
            if (!userUrn) {
                message.error('You must be logged in!');
                return;
            }
            // @ts-ignore: Cannot find name 'tumami'.
            const {tumami} = window;
            if (tumami) {
                let subscriptionEvent = 'Subscription Upgrade Event';
                subscriptionEvent = subscriptionEvent.concat(' || ', modifiedDataUsageRights?.dataUsageRightsName)
                    .concat(' || ', urn)
                    .concat(' || ', modifiedDataUsageRights?.dataProductUrn || '')
                    .concat(' || ', modifiedDataUsageRights?.dataProductName || '');
                // @ts-ignore: Cannot find name 'tumami'.
                tumami.trackEvent(subscriptionEvent);
            }
            submitUpgrade(values);
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };
    const entityRegistry = useEntityRegistry();

    useEffect(() => {
        // Initializing the upgrade endDate
        if (rootTaskGroupUrn === 'new' && !loading) {
            editors.upgradeEndDate.updateField(dateToMoment(endDateToUse));
            window.scrollTo(0, 0);
        }    
    }, [loading, rootTaskGroupUrn, endDateToUse]);

    const minimalDate = (inputDate) => {
        const date = new Date(inputDate);
        date.setDate(date.getDate());
        return moment(date).format('YYYY-MM-DD');
    };

    const dateToMoment = (originalEndDate) => {
        return moment(new Date(originalEndDate));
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

    const handleAttestation = (value) => {
        setFirstAttested(value?.target?.checked);
    };
    const handleSecAttestation = (value) => {
        setSecAttestation(value?.target?.checked);
    };

    const ImportantInformation = (): JSX.Element => {
        const ImportantInfo = (props: ImportantInfoProps): JSX.Element => {
            return (
                <div className="imp-info-item">
                    <img src={errorOutline} alt="error" className="info-logo" />
                    <div className="info-content">{props.content}</div>
                </div>
            );
        };
        return (
            <div className="imp-info">
                <p className="box-heading">Subscription</p>

                <Link
                    to={entityRegistry.getEntityUrl(EntityType.DfSubscription, urn?.toString() || '')}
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
                    to={entityRegistry.getEntityUrl(EntityType.DataProduct, original?.upgradeToDataProduct?.urn || '')}
                    target="_blank"
                    style={{ color: '#31629B' }}
                >
                    <div className="dataproduct-name">
                    {`${original?.upgradeToDataProduct?.name} ${(original?.upgradeToDataProduct as any)?.productVersion}`} <img src={openInNew} alt="open new" className="open-in-new-logo" />
                    </div>
                </Link>

                <p className="box-heading">Platform/Instance</p>
                <div className="platform-details"  style={{borderBottom: '2px solid #eaeff5', paddingBottom: '23px'}}>
                    {modifiedDataUsageRights?.platform}/{modifiedDataUsageRights?.instance}{getPlatformDatasets(modifiedDataUsageRights?.platform, modifiedDataUsageRights?.datasets)}   
                </div>
            </div>
        );
    };

    const [showMoreQuestions, setShowMoreQuestions] = useState(false);

    useEffect(() => {
        if (!loading) {
            const isEndDateSame = editors.upgradeEndDate?.current?.isSame(endDateToUse) ?? false;
            setShowMoreQuestions(!isEndDateSame);
        }
    }, [editors.upgradeEndDate.current, loading]);

    return (
        <>
            {!loading && !error &&                              
                (
                <div className="main-information-tab">
                    <Form
                        form={form}
                        layout="vertical"
                        hidden={hidden}
                        fields={[
                            { name: 'dataUsageRightsName', value: editors.dataUsageRightsName.current },
                            { name: 'upgradeEndDate', value: editors.upgradeEndDate.current },
                            { name: 'upgradeExplanation', value: editors.upgradeExplanation.current },
                            { name: 'upgradeExtensionExplanation', value: editors.upgradeExtensionExplanation.current },
                            { name: 'upgradeCurrentProgress', value: editors.upgradeCurrentProgress.current },
                            { name: 'upgradeAdditionalTimeRisks', value: editors.upgradeAdditionalTimeRisks.current },
                            { name: 'upgradeAttachments', value: editors.upgradeAttachments.current },
                        ]}
                        onFieldsChange={(fields) => {
                            fields
                            .filter((field) => field.name[0] !== 'attestation')
                            .forEach(({ name, value }) => {
                                if (editors[name as string]?.current !== value) {
                                    editors[name as string].updateField(value);
                                }
                            });
                    }}
                 >
                    {displayImportantInfo && (
                            <ImportantInformation />
                    )}
                        <div style={{paddingTop: 25}}>
                            <Form.Item
                                name="upgradeExplanation"
                                required
                                label= {<CustomFormElementTitle title="Explain need for access to new product version" isRequired/>}
                                rules={formInputRules.upgradeExplanation}
                            >
                                <Input.TextArea
                                    className="explain-intended-subscription"
                                    size="large"
                                    style={{ width: '100%', height: 55 }}
                                    disabled={readOnly}
                                />
                            </Form.Item>
                            <div>
                                <CustomFormElementTitle title="Data access timeline" isRequired />
                                <div className="access-timeline">
                                    <Form.Item name="upgradeStartDate">
                                        <DatePicker
                                            placeholder="Start date"
                                            format="YYYY-MM-DD"
                                            disabled
                                            defaultValue={dateToMoment(startDateToUse)}
                                        />
                                    </Form.Item>
                                    <Form.Item name="upgradeEndDate" required rules={formInputRules.upgradeEndDate}>
                                        <DatePicker
                                            placeholder="End date"
                                            format="YYYY-MM-DD"
                                            disabled={readOnly}
                                            defaultValue={dateToMoment(endDateToUse)}
                                            disabledDate={(d) =>
                                                !d ||
                                                d.isBefore(
                                                    minimalDate(dateToMoment(endDateToUse)),
                                                )
                                            }
                                        />
                                    </Form.Item>
                                </div>
                            </div>
                            {showMoreQuestions && (
                                <>
                                    <Form.Item
                                        name="upgradeExtensionExplanation"
                                        required
                                        label= {<CustomFormElementTitle title="Provide an explanation for the subscription extension" isRequired/>}
                                        rules={formInputRules.upgradeExtensionExplanation}
                                    >
                                        <Input.TextArea
                                            className="explain-intended"
                                            size="large"
                                            style={{ width: '100%', height: 55 }}
                                            disabled={readOnly}
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name="upgradeCurrentProgress"
                                        required
                                        label= {<CustomFormElementTitle title="Detail accomplishments achieved during the current use of the data" isRequired/>}
                                        rules={formInputRules.upgradeCurrentProgress}
                                    >
                                        <Input.TextArea
                                            className="explain-intended"
                                            size="large"
                                            style={{ width: '100%', height: 55 }}
                                            disabled={readOnly}
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name="upgradeAdditionalTimeRisks"
                                        required
                                        label= {<CustomFormElementTitle title="Outline risks in the additional time requested" isRequired/>}
                                        rules={formInputRules.upgradeAdditionalTimeRisks}
                                    >
                                        <Input.TextArea
                                            className="explain-intended"
                                            size="large"
                                            style={{ width: '100%', height: 55 }}
                                            disabled={readOnly}
                                        />
                                    </Form.Item>
                                </>
                            )}
                        </div>
                        <Divider className="form-divider-medium" style={{border: '1px solid #eaeff5'}}/>
                        {displayAttachments && (
                            <Form.Item name="upgradeAttachments" 
                                label="Upload attachments (optional)">
                                <FileSelect
                                    disabled={readOnly}
                                    originalValue={editors.upgradeAttachments.original}
                                    showInfo
                                />
                            </Form.Item>
                        )}
                        <Divider className="form-divider-medium" style={{border: '1px solid #eaeff5'}}/>
                        <Row className="attestation-box">
                            {!readOnly && (
                                <><Form.Item name="attestation" rules={attestRule('attestation')} label={<CustomFormElementTitle title="Data Use Attestation" isRequired/>}>
                                <Checkbox onChange={(value) => handleAttestation(value)}>
                                    <p className="DURAttest"  style={{fontFamily: 'Graphik UHG', fontSize: 14, width: 700}}>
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
                            </Form.Item><Form.Item
                                name="attestation"
                                rules={attestRule('sec-attestation')}
                            >
                                    <Checkbox onChange={(value) => handleSecAttestation(value)}>
                                        <p className="DURAttest" style={{ fontFamily: 'Graphik UHG', fontSize: 14 }}>
                                            I am authorized to incur chargebacks to my application resource group and GL related to this data product subscription.
                                        </p>
                                    </Checkbox>
                                </Form.Item></>
                            )}
                        </Row>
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
                )
            } 
        </>)
};

