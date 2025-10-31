import { DatePicker, Form, Input, Row, Select, message } from 'antd';
import moment from 'moment';
import React, { useContext, useState } from 'react';
import { useParams } from 'react-router';
import { DownOutlined } from '@ant-design/icons';
import { BusinessSponsorSelect } from '../components/BusinessSponsor';
import { LineOfBusiness } from '../components/LineOfBusiness';
import DataUsageRightsContext, {
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import { NewStyledButton } from '../../shared/styleUtils';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';

type RequestOverviewFormProps = {
    setActiveTabKey?: any;
    urn: string;
    readOnly?: boolean;
    onNextClick: () => any;
    displayProjectOverview: boolean;
    displayBusinessOverview: boolean;
    handleCancel: () => any;
    isTier1Override?: boolean;
};

export const BusinessReasonTooltip = (): JSX.Element => {
    return (
        <>
            Business Reason can be found
            <a href='https://uhgazure.sharepoint.com/:x:/r/teams/Kafka2/Shared%20Documents/Data%20Catalog%20Support/Data%20Product%20%26%20Subscription%20Related%20documents/Business%20Reason%20Definitions.xlsx?d=wb8550262fc8b417f98a3dde35693bd9a&csf=1&web=1&e=saq0fz'
                style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: 'rgba(0, 102, 245, 1)',
                    display: 'inline-flex',
                }}
                target="_blank"
                rel="noreferrer"
            >
                &nbsp;here.
            </a>
        </>
    );
};

export const lifeCycleMap = {
    Ongoing: 'Ongoing-specialcase',
    POC: 'POC-30',
    Project: 'Project-30',
};

export const calculateEndDate = (startDate, lifecycle) => {
    const duration = lifecycle?.length > 0 ? lifecycle.split('-')[1] : 0;
    let calcEndDateMoment; // default
    if (duration === 'specialcase') {
        const curMonth = moment().month();
        const curDate = moment().day();
        const curYear = moment().year();
        if (curMonth < 10 || (curMonth === 10 && curDate === 1)) {
            calcEndDateMoment = moment([curYear]).endOf('year').format('YYYY-MM-DD');
        } else {
            calcEndDateMoment = moment([curYear + 1])
                .endOf('year')
                .format('YYYY-MM-DD');
        }
    } else {
        calcEndDateMoment = moment(startDate, 'YYYY-MM-DD').add(duration, 'days').format('YYYY-MM-DD');
    }
    return calcEndDateMoment;
};

export const RequestOverviewForm = ({
    setActiveTabKey,
    urn,
    readOnly,
    onNextClick,
    displayProjectOverview,
    displayBusinessOverview,
    handleCancel,
    isTier1Override,
}: RequestOverviewFormProps): JSX.Element => {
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
        dataAccessDates: useFieldEditor('dataAccessDates'),
        endDateInfo: useFieldEditor('endDateInfo'),
        isDURForBusinessSegment: useFieldEditor('isDURForBusinessSegment'),
        businessSegment: useFieldEditor('businessSegment'),
        businessReason: useFieldEditor('businessReason'),
        businessSponsor: useFieldEditor('businessSponsor'),
        dataLinkedOrAggregated: useFieldEditor('dataLinkedOrAggregated'),
        dataLinkedOrAggregatedInfo: useFieldEditor('dataLinkedOrAggregatedInfo'),
        dataConsumptionEnvironment: useFieldEditor('dataConsumptionEnvironment'),
        targetApplicationCompliance: useFieldEditor('targetApplicationCompliance'),
        dataModified: useFieldEditor('dataModified'),
        dataModifiedInfo: useFieldEditor('dataModifiedInfo'),
        offshoreResourcesUsed: useFieldEditor('offshoreResourcesUsed'),
        globalLegalReviewNumber: useFieldEditor('globalLegalReviewNumber'),
        owners: useFieldEditor('owners'),
        tags: useFieldEditor('tags'),
        datasets: useFieldEditor('datasets'),
        hasSecureShareProfile: useFieldEditor('hasSecureShareProfile'),
        hasExternalParty: useFieldEditor('hasExternalParty'),
    };
    const { updateDUR, changeTab } = useContext(DataUsageRightsContext);

    const modifiedDataUsageRights = useEditedDataUsageRights();
    const { changes, original } = useContext(DataUsageRightsContext);

    const { action } = useParams<{ action: string }>();
    const createRelated = action === 'createRelated';
    const BRIEF_DESCRIPTION_MAX_LENGTH = 400;

    const onSubmit = async () => {
        const errors = validateDataUsageRights(modifiedDataUsageRights, 2);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        if (displayBusinessOverview && displayProjectOverview) {
            setActiveTabKey('requestOverview');
            !modifiedDataUsageRights?.isDescriptionJson ? changeTab('intendedDataUsage') : changeTab('intendedUse');
        }
        onNextClick?.(); // enable tab
    };

    const getMininumSubscriptionDate = () => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        return moment(yesterday).format('YYYY-MM-DD');
    };

    const checkProjectDateChanged = () => {
        if (urn === 'new' && !createRelated) {
            const expectedEndDate = moment(
                calculateEndDate(
                    modifiedDataUsageRights?.dataAccessDates?.[0],
                    lifeCycleMap?.[modifiedDataUsageRights?.projectLifecycle],
                ),
            );

            if (
                modifiedDataUsageRights?.dataAccessDates?.[0] &&
                moment(moment(modifiedDataUsageRights?.dataAccessDates?.[0]).format('YYYY-MM-DD'))?.valueOf() !==
                moment(moment().format('YYYY-MM-DD')).valueOf()
            ) {
                return true;
            }
            if (
                modifiedDataUsageRights?.dataAccessDates?.[1] &&
                modifiedDataUsageRights?.dataAccessDates?.[1]?.valueOf() !== expectedEndDate?.valueOf()
            ) {
                return true;
            }
        } else {
            if (modifiedDataUsageRights?.endDateInfo || original?.endDateInfo) {
                return true;
            }
            if (Object.hasOwn(changes, 'projectStartDate')) {
                if (
                    modifiedDataUsageRights?.dataAccessDates?.[0] &&
                    moment(moment(modifiedDataUsageRights?.dataAccessDates?.[0]).format('YYYY-MM-DD'))?.valueOf() !==
                    moment(moment().format('YYYY-MM-DD')).valueOf()
                ) {
                    return true;
                }
            }
            const expectedEndDate = moment(
                calculateEndDate(
                    modifiedDataUsageRights?.dataAccessDates?.[0],
                    lifeCycleMap?.[modifiedDataUsageRights?.projectLifecycle],
                ),
            );

            if (
                modifiedDataUsageRights?.dataAccessDates?.[1] &&
                modifiedDataUsageRights?.dataAccessDates?.[1]?.valueOf() !== expectedEndDate?.valueOf()
            ) {
                return true;
            }
        }
        return false;
    };

    const { RangePicker } = DatePicker;
    const [defaultDateRange] = useState<{
        startDate: any;
        endDate: any;
    }>({
        startDate: moment().utcOffset(0, true).startOf('M'),
        endDate: moment().utcOffset(0, true).endOf('M'),
    });

    const [dateRange, setDateRange] = useState<[number, number]>([
        moment().utcOffset(0, true).startOf('M').valueOf(),
        moment().utcOffset(0, true).endOf('M').valueOf(),
    ]);

    return (
        <div className="data-overview-tab">
            <Form
                form={form}
                layout="vertical"
                fields={[
                    { name: 'projectLifecycle', value: editors.projectLifecycle.current || undefined },
                    { name: 'projectStartDate', value: editors.projectStartDate.current },
                    { name: 'projectEndDate', value: editors.projectEndDate.current },
                    { name: 'dataAccessDates', value: editors.dataAccessDates.current },
                    { name: 'endDateInfo', value: editors.endDateInfo.current || '' },
                    { name: 'relatedDUR', value: editors.relatedDUR.current },
                    { name: 'businessSegment', value: editors.businessSegment.current },
                    { name: 'businessSponsor', value: editors.businessSponsor.current },
                    { name: 'businessReason', value: editors.businessReason.current },
                ]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value, touched }) => {
                        const startDateChanged = moment(modifiedDataUsageRights?.projectStartDate).format('YYYY-MM-DD') !== moment(value[0]).format('YYYY-MM-DD');
                        const endDateChanged = moment(modifiedDataUsageRights?.projectEndDate).format('YYYY-MM-DD') !== moment(value[1]).format('YYYY-MM-DD');

                        if (touched && value && name[0] === 'dataAccessDates' && value[0] != original?.dataAccessDates?.[0] && ((startDateChanged && !endDateChanged) || (startDateChanged && endDateChanged)) || (name[0] === 'projectLifecycle')) {
                            let lifecycle: any;
                            let startDate: any;

                            if (name[0] === 'dataAccessDates' && value[0] !== original?.dataAccessDates?.[0]) {
                                lifecycle = lifeCycleMap?.[modifiedDataUsageRights?.projectLifecycle];
                                startDate = moment(value[0].locale('en').format('YYYY-MM-DD'));
                            }
                            if (name[0] === 'projectLifecycle') {
                                lifecycle = value;
                                startDate = moment(modifiedDataUsageRights?.projectStartDate);
                            }
                            if (startDate) {
                                const calcEndDateMoment = calculateEndDate(startDate, lifecycle);
                                updateDUR({
                                    dataAccessDates: [moment(startDate.locale('en').format('YYYY-MM-DD')), moment(calcEndDateMoment)],
                                    projectLifecycle: lifecycle.split('-')[0],
                                    projectStartDate: moment(startDate.locale('en').format('YYYY-MM-DD')),
                                    projectEndDate: moment(calcEndDateMoment),
                                });
                            }
                        } else if (touched && value && (name[0] === 'dataAccessDates' && value[1] !== original?.dataAccessDates?.[1])) {
                            let endDate: any;
                            endDate = value[1];
                            updateDUR({
                                dataAccessDates: [moment(value[0]), moment(value[1])],
                                projectEndDate: moment(value[1])
                            })
                            endDate = undefined;

                        } else {
                            editors[name as string].updateField(value);
                        }
                    });
                }}
                onFinish={onSubmit}
            >
                {displayProjectOverview && (
                    <>
                        <Form.Item
                            style={{ paddingTop: '20px' }}
                            name="projectLifecycle"
                            required
                            label={
                                <CustomFormElementTitle
                                    isWide
                                    title="Development Lifecycle"
                                    tooltip={
                                        <>
                                            Limit the time to absolutely what&apos;s needed
                                            <br />
                                            <br />
                                            <div className="list-type-data">
                                                <ul>
                                                    <li>
                                                        <strong>Project: </strong> A clearly defined effort with a
                                                        project plan and estimated timeline. Access can be approved for
                                                        a defined amount of time and must include detailed planning to
                                                        justify direct access for longer.
                                                    </li>
                                                    <li>
                                                        <strong>Proof of Concept: </strong> Use of data for a POC/POV to
                                                        understand what data exists and to determine feasibility of
                                                        additional efforts can be approved for up to 30 days. If
                                                        additional access is required beyond 30 days, an explanation
                                                        must be provided.
                                                    </li>
                                                    <li>
                                                        <strong>Ongoing Use: </strong> Data is being consumed/utilized
                                                        on an ongoing or recurring basis to support business needs. This
                                                        is typically the correct selection for an application that is
                                                        regularly ingesting data. The preferred method of consumption is
                                                        via a service account or non-user id (i.e. data access has been
                                                        automated).
                                                    </li>
                                                </ul>
                                            </div>
                                        </>
                                    }
                                    isRequired
                                />
                            }
                        >
                            <Select
                                className="devLifeCycle"
                                suffixIcon={<DownOutlined />}
                                size="large"
                                value={undefined}
                                disabled={readOnly}
                            >
                                <Select.Option value="Ongoing-specialcase" key="Ongoing">
                                    Ongoing
                                </Select.Option>
                                <Select.Option value="POC-30" key="POC">
                                    POC
                                </Select.Option>
                                <Select.Option value="Project-30" key="Project">
                                    Project
                                </Select.Option>
                            </Select>
                        </Form.Item>
                        <div>
                            <CustomFormElementTitle title="Data access timeline" isRequired
                                tooltip={<>Select the start and end dates for which access to the data is necessary.
                                    The timeline cannot be more than 12 months. Any subscriptions requiring continuous data access will be subject to an annual review.</>}
                            />
                            <Form.Item name="dataAccessDates" required rules={formInputRules.dataAccessDates}>
                                <RangePicker
                                    style={{ border: '1px solid black', width: '372px', height: '35px', borderRadius: '4px' }}
                                    disabled={readOnly}
                                    format="YYYY-MM-DD"
                                    defaultPickerValue={[defaultDateRange.startDate, defaultDateRange.endDate]}
                                    disabledDate={(d) => !d ||
                                        d.isSameOrBefore(getMininumSubscriptionDate()) ||
                                        d.isSame(editors.projectStartDate.current) ||
                                        (
                                            // for tier 1 override on an ongoing active subscription, allow end date to be extended up to 12 months from the current end date
                                            isTier1Override &&
                                            modifiedDataUsageRights?.projectLifecycle === 'Ongoing' &&
                                            modifiedDataUsageRights?.childSubscriptionDetails?.some((sub) => sub?.subscriptionStatus === 'ACTIVE')
                                              ? d.isAfter(moment(editors.projectEndDate.current).add(12, 'months'))
                                              : d.isAfter(moment(editors.projectStartDate.current).add(12, 'months'))
                                        )
                                    }
                                    onChange={(dates, dateString) => {
                                        if (dates) {
                                            setDateRange([
                                                moment(dates[0]).utcOffset(0, true).startOf('day').valueOf(),
                                                moment(dates[1]).utcOffset(0, true).endOf('day').valueOf(),
                                            ]);
                                        }
                                    }}
                                />
                            </Form.Item>
                        </div>


                        <Form.Item
                            name="endDateInfo"
                            label={<CustomFormElementTitle title="Please explain selected timeline" isRequired />}
                            required
                            hidden={!checkProjectDateChanged()}
                            rules={checkProjectDateChanged() ? formInputRules.endDateInfo : undefined}
                        >
                            <Input.TextArea
                                className="timeline-textarea"
                                disabled={readOnly}
                                maxLength={BRIEF_DESCRIPTION_MAX_LENGTH}
                                showCount
                                hidden={!checkProjectDateChanged()}
                            />
                        </Form.Item>

                        <Form.Item
                            name="relatedDUR"
                            label={
                                <CustomFormElementTitle
                                    title="Related Data Use and Rights (DUR)"
                                    optional
                                    tooltip={<>A DUR request is the a process used to review data access requests for certain platforms. 
                                               Provide the ID for any DUR requests your project or program has submitted that relates to 
                                               the data access requested this subscription. DUR can be accessed from this <a href='https://uhg-egrc.archerirm.us/default.aspx?IDP=cloud&requestUrl=..%2fFoundation%2fWorkspaceDashboard.aspx%3fworkspaceId%3d106%26dashboardId%3d316'
                                               style={{
                                                fontSize: '14px',
                                                lineHeight: '16.1px',
                                                fontWeight: 400,
                                                color: 'rgba(64, 169, 255, 1)',
                                                display: 'inline-flex',
                                            }}>
                                            link.
                                        </a>
                                    </>
                                    }
                                />
                            }
                        >
                            <Input
                                className="dur-textarea"
                                style={{ height: '20px', fontSize: '14px' }}
                                size="large"
                                placeholder="Separate multiple by a coma"
                                disabled={readOnly}
                            />
                        </Form.Item>
                    </>
                )}
                {displayBusinessOverview && (
                    <>
                        <Form.Item
                            name="businessSegment"
                            label={
                                <CustomFormElementTitle
                                    title="Business serving"
                                    tooltip={
                                        <>
                                            The Line of business (beneficiary)for which you are doing the work on behalf
                                            of.{' '}
                                        </>
                                    }
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.businessSegment}
                        >
                            <LineOfBusiness disabled={readOnly} />
                        </Form.Item>

                        <Form.Item
                            name="businessSponsor"
                            label={
                                <CustomFormElementTitle
                                    title="Business Sponsor"
                                    tooltip={<>Name of the individual sponsoring the initiative </>}
                                    isRequired
                                />
                            }
                            required
                            rules={formInputRules.businessSponsor}
                        >
                            <BusinessSponsorSelect
                                disabled={readOnly}
                                originalValue={editors.businessSponsor.original}
                            />
                        </Form.Item>

                        <Form.Item
                            name="businessReason"
                            required
                            label={
                                <CustomFormElementTitle
                                    title="Business Reason"
                                    isRequired
                                    tooltip={<BusinessReasonTooltip />}
                                />
                            }
                            rules={formInputRules.businessReason}
                        >
                            <Select
                                className="busi-reason"
                                mode="multiple"
                                suffixIcon={<DownOutlined />}
                                disabled={readOnly}
                            >
                                <Select.Option
                                    value="Data Licensing (For internal or external entities)"
                                    key="dataLicensing"
                                >
                                    Data Licensing (For internal or external entities)
                                </Select.Option>
                                <Select.Option value="Data Research (Covered by HIPAA or internal)" key="dataResearch">
                                    Data Research (Covered by HIPAA or internal)
                                </Select.Option>
                                <Select.Option value="Employee Admin Data" key="employeeAdmin">
                                    Employee Admin Data
                                </Select.Option>
                                <Select.Option value="Health Care - Treatment" key="hcTreatment">
                                    Health Care - Treatment
                                </Select.Option>
                                <Select.Option value="Health Care - Payment" key="hcPayment">
                                    Health Care - Payment
                                </Select.Option>
                                <Select.Option value="Health Care - Operations" key="hcOperations">
                                    Health Care - Operations
                                </Select.Option>
                                <Select.Option value="Legal/Regulatory/Request" key="legalRegulatoryRequest">
                                    Legal/Regulatory/Request
                                </Select.Option>
                                <Select.Option value="Marketing" key="marketing">
                                    Marketing (Sell new products per HIPAA)
                                </Select.Option>
                                <Select.Option
                                    value="System/Software (IT Operations & Maintenance)"
                                    key="systemSoftware"
                                >
                                    System/Software (IT Operations & Maintenance)
                                </Select.Option>
                            </Select>
                        </Form.Item>
                    </>
                )}

                {displayBusinessOverview && displayProjectOverview && ( 
                        <Row className='overview-sec-screen'>
                            <NewStyledButton 
                                isPrimary={false} 
                                baseColor="#0066F5" 
                                className="back-button" 
                                onClick={() => changeTab('accessGroup')}
                                id='subscribe-product-request-overview-back'
                                >
                                Back
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                style={{float: 'right'}}
                                id='subscribe-product-request-overview-continue'
                            >
                                Continue
                            </NewStyledButton>
                        </Row>
                )}
                {(!displayBusinessOverview || !displayProjectOverview) && (
                    <Row className="overview-sec-screen">
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                className="RegisterCancel"
                                onClick={handleCancel}
                                id='subscribe-product-request-overview-cancel'
                            >
                                Cancel
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary 
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                id='subscribe-product-request-overview-submit'
                            >
                                Submit
                            </NewStyledButton>
                    </Row>
                )}
            </Form>
        </div>
    );
};
