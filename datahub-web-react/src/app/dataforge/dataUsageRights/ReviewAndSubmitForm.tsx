import { Button, Checkbox, Col, Divider, Form, Modal, Row, message } from 'antd';
import moment from 'moment';
import React, { useState, useContext, useEffect, ReactNode } from 'react';
import { useHistory, useParams } from 'react-router';
import styled from 'styled-components';

import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import {
    useCreateDfSubscriptionBundleMutation,
    useUpdateDfDataUsageRightsMutation,
} from '../../../graphql/dfDataUsageRights.generated';
import { useUpdateDfSubscriptionBundleMutation } from '../../../graphql/dfSubscription.generated';

import EditIcon from '../../../images/Edit-icon-blue.svg';
import { EntityType, HcdpIdentity } from '../../../types.generated';
import { useRefetch } from '../../entity/shared/EntityContext';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { UserPreview } from '../components/UserPreview';
import '../dataAssetRegistration/DataAssetRegistrationPage.less';
import { getPlatformDatasets, secureRolesList, toTitleCase, toTitleCaseArray, toYesNo } from '../shared';
import DataUsageRightsContext, {
    DataUsageRights,
    addDURInput,
    addSubInputs,
    formInputRules,
    useEditedDataUsageRights,
    useRelatedSubscriptionDataUsageRights,
    validateDataUsageRights,
} from './DataUsageRightsContext';
import { DownloadLink } from './DownloadLink';
import { ExistingSubsValidation } from './ExistingSubsValidation';
import { EditButton } from '../../entity/shared/SidebarStyledComponents';
import { NewStyledButton } from '../../shared/styleUtils';
import { MyDataCart } from '../pages/MyDataCart';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EditorReviewPage } from '../../shared/EditorReviewPage';
import { useGetUserCart } from '../useGetUserCart';
import SelectedDataProducts from './SelectedDataProducts';
import { update } from 'lodash';
import {
    DataAccessPoliciesTab,
    useProductMap
} from '@app/entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';

type ReviewAndSubmitFormProps = {
    urn: string;
    readOnly?: boolean;
    approvalTab?: boolean;
    sectionToDisplay?: any;
    existingDataUsageRights?: DataUsageRights;
    setActiveTabKey?: any;
    setSubscriptionOverviewEditable?: any;
    setProjectDetailsEditable?: any;
    setBusinessOverViewEditable?: any;
    setDataUsageEditable?: any;
    setIntendedDataUsageEditable?: any;
    setDataLinksEditable?: any;
    setAttachmentsEditable?: any;
};

type CustomFormItemProps = {
    title: string;
};

// Convert the string to JSON
const parseToJSON = (input) => {
    const trimmedInput = input?.replace(/^{|}$/g, ''); // Remove the curly braces
    const keyValuePairs = trimmedInput?.split(', ').map((pair) => {
        const [key, value] = pair?.split('=');
        return { [key.trim()]: value?.trim() || null }; // Handle empty values
    });

    return Object.assign({}, ...keyValuePairs); // Combine key-value pairs into an object
};

export const SubmitModifiedSubscription = async (
    modifiedDataUsageRights,
    subUrn,
    user,
    updateDUR,
    updateSub,
    refetch,
    clearChanges,
    history,
    origin,
    setSaving?,
) => {
    setSaving?.(true);
    await updateDUR({
        variables: {
            urn: modifiedDataUsageRights.dataUsageRighsUrn,
            input: addDURInput(modifiedDataUsageRights, user, false),
        },
    });
    let subData, updateSubError;
    try {
        const result = await updateSub({
            variables: {
                urn: subUrn,
                dfSubscriptionUpdateInputs: addSubInputs(modifiedDataUsageRights, user, false),
            },
        });
        subData = result.data;
        updateSubError = result.error;
    } catch (err) {
        updateSubError = err;
    }
    if (updateSubError) {
        message.error({ content: 'Update failed!!', duration: 5 });
    }
    setSaving?.(false);

    const updatedSubscriptionBundle = subData?.updateDfSubscriptionBundle?.dfSubscriptionBundle;
    const dfSubscriptionBundleUrn = updatedSubscriptionBundle?.urn || '';
    const attachmentError = subData?.updateDfSubscriptionBundle?.attachmentError || '';

    // @ts-ignore: Cannot find name 'tumami'.
    const { tumami } = window;
    if (tumami) {
        updatedSubscriptionBundle?.info?.associatedSubscriptions?.forEach((sub) => {
            let subscriptionEvent = 'Subscription Submission Event';
            subscriptionEvent = subscriptionEvent
                .concat(' || ', modifiedDataUsageRights?.dataUsageRightsName)
                .concat(' || ', sub?.urn || '')
                .concat(' || ', sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn || '')
                .concat(' || ', sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name || '');
            // @ts-ignore: Cannot find name 'tumami'.
            tumami.trackEvent(subscriptionEvent);
        });
    }

    if (attachmentError?.length > 0 || !dfSubscriptionBundleUrn?.startsWith('urn:li:dfSubscriptionBundle:')) {
        message.error({
            content:
                'Catalog is experiencing errors while creating this subscription. Please reach out to Catalog Support for assistance',
            duration: 5,
        });
    } else {
        message.success({ content: 'Subscription request saved!', duration: 5 });
        if (origin === 'subscription-summary') {
            refetch().then(() => clearChanges());
            return;
        }
        refetch()
            .then(() => clearChanges())
            .then(() => history.push('/data-forge/datasets/mySubscriptions', { success: true }));
    }
};

export const displayDataAccessTimeline = (modifiedDataUsageRights) => {
    const {
      originalStartDate,
      originalEndDate,
      projectStartDate,
      projectEndDate
    } = modifiedDataUsageRights || {};

    // in case of a new subscription, the original dates will be undefined still. In that case, use the project dates
    const startDate = moment(originalStartDate || projectStartDate).format('MM/DD/YYYY');
    const endDate = moment(originalEndDate || projectEndDate).format('MM/DD/YYYY');
    return `${startDate} - ${endDate}`;
  };

export const ReviewAndSubmitForm = ({
    urn,
    readOnly,
    approvalTab,
    existingDataUsageRights,
    setActiveTabKey,
    sectionToDisplay,
    setSubscriptionOverviewEditable,
    setProjectDetailsEditable,
    setBusinessOverViewEditable,
    setDataUsageEditable,
    setIntendedDataUsageEditable,
    setDataLinksEditable,
    setAttachmentsEditable,
}: ReviewAndSubmitFormProps): JSX.Element => {
    const user = useGetAuthenticatedUser();
    const { original, changes, clearChanges, changeTab, setSaving } = useContext(DataUsageRightsContext);
    const [createDfSubscriptionBundle] = useCreateDfSubscriptionBundleMutation();
    const [updateDUR] = useUpdateDfDataUsageRightsMutation();
    const [updateSub] = useUpdateDfSubscriptionBundleMutation();
    const [form] = Form.useForm();
    const refetch = useRefetch();
    const {
        dataCart,
        updateDataCart,
    } = useGetUserCart();
    const isBundledSubscriptionEnabled = (user && user?.platformPrivileges?.enableBundledSubcription) || false;

    const [firstAttestation, setFirstAttestation] = useState('');
    const [secAttestation, setSecAttestation] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const history = useHistory();
    let modifiedDataUsageRights = useEditedDataUsageRights();
    if (existingDataUsageRights) {
        modifiedDataUsageRights = existingDataUsageRights;
    }

    const dagName = modifiedDataUsageRights?.dataAccessGroup && JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.name
    const {
        loading: loadingDAGList,
        data: DAGList,
        error: errorDAGList,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: "",
                orFilters: [{
                    and: [{
                        field: 'dataAccessGroupName',
                        values: [dagName],
                    }]
                }],
                count: 1,
            },
        },
        skip: !dagName,
    });
    if (!loadingDAGList && DAGList?.search && !errorDAGList) {
        DAGList.search?.searchResults?.map((id) => {
            let entity = id?.entity as HcdpIdentity
            if (entity?.info?.dataAccessGroupName === dagName) {
                modifiedDataUsageRights.dataAccessGroup = JSON.stringify({
                    name: dagName,
                    dataAccessGroupId: entity?.dataAccessGroupId,
                });
            }
        });
    }
    const errorsProjectDescription = validateDataUsageRights(modifiedDataUsageRights, 1);
    const errorsRequestOverview = validateDataUsageRights(modifiedDataUsageRights, 2);
    const errorIntendUse = validateDataUsageRights(modifiedDataUsageRights, 3);
    const errorsIntendedDataUse = validateDataUsageRights(modifiedDataUsageRights, 4);
    const errors = [...errorsProjectDescription, ...errorsRequestOverview, ...errorIntendUse, ...errorsIntendedDataUse];

    const [enableMultipleDAGs, setEnableMultipleDAGs] = useState<any>();

    const { loading: loadingList, data: globalValue, error: errorist } = useGetGlobalSettingsInfoQuery();
    useEffect(() => {
        if (!loadingList && !errorist) {
            setEnableMultipleDAGs(globalValue?.globalSettingsInfo?.enableMultipleDAGs);
        }
    }, [globalValue, loadingList, errorist]);

    const checkASKIdValue = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).description;
    };

    const getASKIdValue = (value) => {
        if (value === null || value === undefined || value.length === 0) {
            return value;
        }
        return JSON.parse(value).name;
    };

    const SaveSubscriptionDUR = async () => {
        try {
            const subUrn = urn;
            if (subUrn === 'new') {
                setSaving?.(true);
                let subData, createSubError;
                try {
                    const result = await createDfSubscriptionBundle({
                        variables: {
                            name: modifiedDataUsageRights.dataUsageRightsName,
                            dfDataUsageRightsUpdateInput: addDURInput(modifiedDataUsageRights, user, false),
                            dfSubscriptionUpdateInputs: addSubInputs(modifiedDataUsageRights, user, false),
                        },
                    });
                    subData = result.data;
                    createSubError = result.error;
                } catch (err) {
                    createSubError = err;
                }
                setSaving?.(false);
                if (createSubError) {
                    message.error({ content: 'Creation failed!!', duration: 5 });
                }
                // Access the respective fields
                const createdSubscriptionBundle = subData?.createDfSubscriptionBundle?.dfSubscriptionBundle;
                const dfSubscriptionBundleUrn = createdSubscriptionBundle?.urn || '';
                const attachmentError = subData?.createDfSubscriptionBundle?.attachmentError || '';

                // @ts-ignore: Cannot find name 'tumami'.
                const { tumami } = window;
                if (tumami) {
                    createdSubscriptionBundle?.info?.associatedSubscriptions?.forEach((sub) => {
                        let subscriptionEvent = 'Subscription Submission Event';
                        subscriptionEvent = subscriptionEvent
                            .concat(' || ', modifiedDataUsageRights?.dataUsageRightsName)
                            .concat(' || ', sub?.urn || '')
                            .concat(' || ', sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.urn || '')
                            .concat(' || ', sub?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name || '');
                        // @ts-ignore: Cannot find name 'tumami'.
                        tumami.trackEvent(subscriptionEvent);
                    });
                }

                if (
                    !dfSubscriptionBundleUrn?.startsWith('urn:li:dfSubscriptionBundle:') ||
                    attachmentError?.length > 0
                ) {
                    const resultUrn = dfSubscriptionBundleUrn || '';
                    message.error({
                        content:
                            'Catalog is experiencing errors while creating this subscription. Please reach out to Catalog Support for assistance',
                        duration: 5,
                    });
                    history.push(`/data-forge/dataUsageRights/${urlEncodeUrn(resultUrn)}`);
                } else {
                    message
                        .success({
                            content: 'Subscription request saved!',
                            duration: 5,
                        })
                        .then(() => {
                            // remove the product from the cart
                            if (dataCart) {
                                const updatedCartData = dataCart?.filter(
                                    (item) =>
                                        !modifiedDataUsageRights?.dataProducts?.some(
                                            (product) => product?.key === item?.key,
                                        ),
                                );
                                updateDataCart('', updatedCartData);
                                localStorage.setItem('cart', JSON.stringify(updatedCartData));
                            }
                        });
                    history.push('/data-forge/datasets/mySubscriptions', { refresh: true });
                }
            } else {
                //TODO: tumami tracking steps to be added post integration.
                SubmitModifiedSubscription(
                    modifiedDataUsageRights,
                    subUrn,
                    user,
                    updateDUR,
                    updateSub,
                    refetch,
                    clearChanges,
                    history,
                    '',
                    setSaving,
                );
            }
        } catch (e: any) {
            setSaving?.(false);
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };

    const submitProduct = async (_values) => {
        try {
            if (!user?.corpUser.urn) {
                message.error('You must be logged in!');
                return;
            }
            setIsSubmitting(true);
            await SaveSubscriptionDUR();
            setIsSubmitting(false);
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
        }
    };

    const EditButton = (obj) => {
        return (
            <Col>
                <div className="img-edit">
                    <Button
                        type="link"
                        onClick={() => {
                            if (approvalTab) {
                                getTabCallBack(obj?.section);
                            } else {
                                setActiveTabKey(obj?.tabName);
                            }
                        }}
                    >
                        <img src={EditIcon} alt="edit" />
                    </Button>
                </div>
            </Col>
        );
    };

    const onSubmit = async (values) => {
        if (firstAttestation && secAttestation && (modifiedDataUsageRights?.dataAccessGroup).length > 0 && errors.length == 0) {
            Modal.confirm({
                title: `Are you sure you want to submit this subscription request?`,
                okText: 'Yes',
                cancelText: 'No',
                closable: true,
                onOk() {
                    submitProduct({
                        ...values,
                        askID: `urn:li:glossaryTerm:ApplicationId.`.concat(JSON.parse(values.askID).urn),
                    });
                    message.loading({ content: 'Updating...', duration: 6 });
                },
                onCancel() {
                    message.error({ content: 'Subscription not created!', duration: 3 });
                },
            });
        } else {
            Modal.confirm({
                title: `This subscription cannot be submitted until all required fields and/or the initial Access Group set-up is complete.`,
                content: (
                    <p style={{ fontSize: '13px' }}>
                        Start your navigation at the Main Information page to identify areas requiring completion.
                    </p>
                ),
                okText: 'Ok',
                closable: true,
                // intendedUse
                onOk() {
                    if (errors.length > 0) {
                        message.loading({ content: 'Redirecting...', duration: 1 });
                        if (errorsProjectDescription.length > 0) {
                            changeTab('projectDescription');
                        }
                        else if (modifiedDataUsageRights?.accessGroupCount == 0) {
                            changeTab('accessGroup');
                        }  
                        else if (errorsRequestOverview.length > 0) {
                            changeTab('requestOverview');
                        } else if (errorIntendUse.length > 0) {
                            changeTab('intendedUse');
                        } else {
                            changeTab('intendedDataUsage')
                        }
                    }
                },
                onCancel() {
                    message.error({ content: 'Subscription not submitted!', duration: 3 });
                },
            });
        }
    };

    const handleFirstAttestation = (value) => {
        setFirstAttestation(value?.target?.checked);
    };
    const handleSecAttestation = (value) => {
        setSecAttestation(value?.target?.checked);
    };
    const attestRule = (attestCase) => {
        if (attestCase === 'first-attestation') {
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
    const isJsonString = (str) => {
        try {
            JSON.parse(str);
        } catch (e) {
            return false;
        }
        return true;
    };

    const getBusinessServing = (businessServing): JSX.Element => {
        return (
            <ol className="bulleted-list">
                {businessServing?.map((business) => (
                    <li>
                        {business
                            ?.toString()
                            .replaceAll(',', ', ')
                            .replace(/([A-Z]+|[^A-Z]?)([A-Z][a-z])/g, '$1 $2')}
                    </li>
                ))}
            </ol>
        );
    };

    const getBusinessReason = (businessReason): JSX.Element => {
        businessReason = businessReason.map(reason => reason === 'Marketing' ? 'Marketing (Sell new products per HIPAA)' : reason);
        return (
            <ol className="bulleted-list">
                {businessReason?.map((reason) => (
                    <li>{reason?.toString().replaceAll(',', '\n') || '-'}</li>
                ))}
            </ol>
        );
    };
    const getTabCallBack = (section) => {
        if (section === 'subscriptionOverview') {
            setSubscriptionOverviewEditable(true);
        } else if (section === 'projectDetails') {
            setProjectDetailsEditable(true);
        } else if (section === 'businessOverview') {
            setBusinessOverViewEditable(true);
        } else if (section === 'intendedUse') {
            setIntendedDataUsageEditable(true);
        } else if (section === 'dataUsage') {
            setDataUsageEditable(true);
        } else if (section === 'dataLinks') {
            setDataLinksEditable(true);
        } else if (section === 'attachments') {
            setAttachmentsEditable(true);
        } else {
            
        }
    };
    const entityRegistry = useEntityRegistry();
    const relatedSubscriptionDataUsageRights = useRelatedSubscriptionDataUsageRights();
    const { action } = useParams<{ action: string }>();
    const createRelated = action === 'createRelated';

    const { productMap, allDcapDatasetDetails } = useProductMap(
        modifiedDataUsageRights?.dataProducts && modifiedDataUsageRights?.dataProducts.length > 0
            ? modifiedDataUsageRights?.dataProducts
            : modifiedDataUsageRights?.dataProduct
                ? [modifiedDataUsageRights?.dataProduct]
                : []
    );

    return (
        <div className="review-submit-tab">
            <Form form={form} layout="vertical">
                {(!approvalTab || (approvalTab && sectionToDisplay === 'subscription-overview')) && (
                    <>
                        <p className="form-sub-header-main">
                            {approvalTab ? 'Main Information' : 'Review: Main Information'}
                        </p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Form Question</Col>
                                <Col span={14}>Entered Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Subscription Name
                                </Col>
                                <Col className="review-values" span={14}>
                                    {modifiedDataUsageRights?.dataUsageRightsName}
                                </Col>
                                {!readOnly && (
                                    <EditButton tabName="projectDescription" section="subscriptionOverview" />
                                )}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Application Id
                                </Col>
                                <Col className="review-values" span={14}>
                                    {checkASKIdValue(modifiedDataUsageRights?.askID)} (
                                    {getASKIdValue(modifiedDataUsageRights?.askID)})
                                </Col>
                                {!readOnly && (
                                    <EditButton tabName="accessGroup" section="subscriptionOverview" />
                                )}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Resource Group
                                </Col>
                                <Col className="review-values" span={14}>
                                    {isJsonString(modifiedDataUsageRights?.resourceGroup)
                                        ? JSON.parse(modifiedDataUsageRights?.resourceGroup)?.resourceGroupAlias ||
                                        JSON.parse(modifiedDataUsageRights?.resourceGroup)?.name
                                        : ''}
                                </Col>
                                {!readOnly && (
                                    <EditButton tabName="accessGroup" section="subscriptionOverview" />
                                )}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Data access group
                                </Col>
                                <Col className="review-values" span={14}>
                                    {isJsonString(modifiedDataUsageRights?.dataAccessGroup)
                                        ? JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.name ||
                                        JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.dataAccessGroupId
                                        : ''}
                                </Col>
                                {!readOnly && (
                                    <EditButton tabName="accessGroup" section="subscriptionOverview" />
                                )}
                            </Row>
                        </div>
                        <br />
                    </>
                )}
                {(!approvalTab || (approvalTab && sectionToDisplay === 'subscription-data-products')) && (
                    <>
                        <p className="form-sub-header">
                            {approvalTab ? 'Data Products and Platform Instances' : 'Review: Data Products and Platform Instances'}
                        </p>
                        <Divider className="form-divider-large" />
                        <SelectedDataProducts
                            approvalTab={approvalTab || false}
                            allowEdit={!readOnly}
                            onReviewPageEdit={() => {
                                    setActiveTabKey("projectDescription");
                            }}
                            isBundledSubscriptionEnabled={isBundledSubscriptionEnabled}
                            isReviewPage
                        />
                    </>
                )}

                {(allDcapDatasetDetails.length > 0) && (!approvalTab || (approvalTab && sectionToDisplay === 'data-access-policies')) && (
                    <>
                        <p className="form-sub-header">
                            {approvalTab ? 'Data Access Policies' : 'Review: Data Access Policies'}
                        </p>
                        <Divider className="form-divider-large" />
                        <div style={{ width: '98%' }}>
                            <DataAccessPoliciesTab 
                                datasetObjects={allDcapDatasetDetails}
                                productMapEntry={productMap}
                            />
                        </div>      
                    </>
                )}
                
                {(!approvalTab || (approvalTab && sectionToDisplay === 'project-details')) && (
                    <>
                        <p className="form-sub-header">{approvalTab ? 'Timeline & Business Initiative' : 'Review: Timeline & Business Initiative'}</p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Form Question</Col>
                                <Col>Entered Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Development lifecycle
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toTitleCase(modifiedDataUsageRights?.projectLifecycle.split('-')[0].toLowerCase())}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="projectDetails" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Data access timeline
                                </Col>
                                <Col className="review-values" span={14}>
                                    {displayDataAccessTimeline(modifiedDataUsageRights)}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="projectDetails" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Explain timeline
                                </Col>
                                <Col className="review-values" span={14}>
                                    {modifiedDataUsageRights?.endDateInfo}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="projectDetails" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Related DUR
                                </Col>
                                <Col className="review-values" span={14}>
                                    {' '}
                                    {modifiedDataUsageRights?.relatedDUR}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="projectDetails" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Business serving
                                </Col>
                                <Col className="review-values" span={14}>
                                    {getBusinessServing(modifiedDataUsageRights?.businessSegment)}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="businessOverview" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Business sponsor
                                </Col>
                                {/* To do make tags with names */}
                                <Col className="review-values" span={14}>
                                    {modifiedDataUsageRights?.businessSponsor && (
                                        <UserPreview user={JSON.parse(modifiedDataUsageRights?.businessSponsor)} />
                                    )}
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="businessOverview" />}
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Business reason
                                </Col>
                                <Col className="review-values" span={14}>
                                    <p style={{ whiteSpace: 'pre-line' }}>
                                        {getBusinessReason(modifiedDataUsageRights?.businessReason)}
                                    </p>
                                </Col>
                                {!readOnly && <EditButton tabName="requestOverview" section="businessOverview" />}
                            </Row>
                        </div>
                    </>
                )}
                {modifiedDataUsageRights?.isDescriptionJson && (!approvalTab || (approvalTab && sectionToDisplay === 'intended-use')) && (
                    <>
                        <p className="form-sub-header">{approvalTab ? 'Intended Use' : 'Review: Intended Use'}</p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Section</Col>
                                <Col>Entered Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <EditorReviewPage
                                    consolidatedValue={modifiedDataUsageRights.description as string}
                                    itemProps={[
                                        { title: 'Background' },
                                        { title: 'Business Purpose' },
                                        { title: 'Business Value' },
                                        { title: 'Data Segmentation/Filtering' },
                                    ]}
                                    onClick={() => {
                                        if (approvalTab) {
                                            getTabCallBack("intendedUse");
                                        } else {
                                            setActiveTabKey("intendedUse");
                                        }
                                    }}
                                    readOnly={readOnly || false}
                                />
                            </Row>
                        </div>
                    </>
                )}

                {(!approvalTab || (approvalTab && sectionToDisplay === 'data-usage')) && (
                    <>
                        <p className="form-sub-header">{approvalTab ? 'Data Usage 1' : 'Review: Data Usage 1'}</p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Form Question</Col>
                                <Col>Entered Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Data activity
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toTitleCase(
                                        modifiedDataUsageRights?.dataActivity?.replace('_', ' ').toLowerCase(),
                                    )}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                            </Row>
                            {!modifiedDataUsageRights?.isDescriptionJson && <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Intended use of data
                                </Col>
                                <Col className="review-values" span={14}>
                                    {modifiedDataUsageRights?.description}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                            </Row>}
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    How will the data be consumed
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toTitleCase(
                                        modifiedDataUsageRights?.dataConsumptionEnvironment?.replace('_', ' '),
                                    )}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                            </Row>
                            {modifiedDataUsageRights?.targetApplicationCompliance && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Target application compliant
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {modifiedDataUsageRights?.targetApplicationCompliance}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                                </Row>
                            )}
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Data be linked or aggregated with other data{' '}
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toYesNo(
                                        modifiedDataUsageRights?.dataLinkedOrAggregated === 'true' || false,
                                    ).toUpperCase()}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                            </Row>
                            {modifiedDataUsageRights?.dataLinkedOrAggregated === 'true' && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Explanation of activities planned
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {modifiedDataUsageRights?.dataLinkedOrAggregatedInfo}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                                </Row>
                            )}
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Will the data be modified
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toYesNo(modifiedDataUsageRights?.dataModified === 'true' || false).toUpperCase()}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                            </Row>
                            {modifiedDataUsageRights?.dataModified === 'true' && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Explanation of data modified
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {modifiedDataUsageRights?.dataModifiedInfo}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataUsage" />}
                                </Row>
                            )}
                        </div>
                        <br />
                    </>
                )}
                {(!approvalTab || (approvalTab && sectionToDisplay === 'data-links')) && (
                    <>
                        <p className="form-sub-header">{approvalTab ? 'Data Usage 2' : 'Review: Data Usage 2'}</p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Form Question</Col>
                                <Col>Entered Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Who will access
                                </Col>
                                {/* To do make tags with names */}
                                <Col className="review-values" span={14}>
                                    {toTitleCaseArray(modifiedDataUsageRights?.dataAccessedBy)
                                        .toString()
                                        .replaceAll(',', ', ')}
                                    <br />
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                            </Row>
                            {modifiedDataUsageRights?.roles != undefined &&
                                modifiedDataUsageRights?.roles != null &&
                                modifiedDataUsageRights?.roles?.length > 0 && (
                                    <Row className="input-review-row">
                                        <Col className="review-keys" span={7}>
                                            Secure Roles
                                        </Col>
                                        <Col className="review-values" span={14}>
                                            <ul style={{ listStyleType: 'circle', marginLeft: '20px' }}>
                                                {secureRolesList(
                                                    modifiedDataUsageRights?.roles?.map((role) =>
                                                        isJsonString(role) ? JSON.parse(role) : role,
                                                    ) || [],
                                                )}
                                            </ul>
                                        </Col>

                                        {/* {!readOnly && <EditButton tabName="intendedDataUsage" section="selectSecureRole" />} */}
                                    </Row>
                                )}
                            {modifiedDataUsageRights?.dataAccessedBy.includes('EXTERNAL') && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Does your Application Resource Group have a valid SecureShare profile?
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {toYesNo(
                                            modifiedDataUsageRights?.hasSecureShareProfile === 'true' || false,
                                        ).toUpperCase()}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                                </Row>
                            )}
                            {modifiedDataUsageRights?.dataAccessedBy.includes('EXTERNAL') && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Does your Application Resource Group have a valid SecureShare profile?
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {toYesNo(
                                            modifiedDataUsageRights?.hasExternalParty === 'true' || false,
                                        ).toUpperCase()}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                                </Row>
                            )}
                            {modifiedDataUsageRights?.dataAccessedBy.includes('OTHER') && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Explain other
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {modifiedDataUsageRights?.dataAccessedByText}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                                </Row>
                            )}
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Offshore resources have access to data?
                                </Col>
                                <Col className="review-values" span={14}>
                                    {toYesNo(
                                        modifiedDataUsageRights?.offshoreResourcesUsed === 'true' || false,
                                    ).toUpperCase()}
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                            </Row>
                            {modifiedDataUsageRights?.offshoreResourcesUsed === 'true' && (
                                <Row className="input-review-row">
                                    <Col className="review-keys" span={7}>
                                        Global legal review number
                                    </Col>
                                    <Col className="review-values" span={14}>
                                        {modifiedDataUsageRights?.globalLegalReviewNumber.startsWith('https://') ||
                                            modifiedDataUsageRights?.globalLegalReviewNumber.startsWith('http://') ? (
                                            <a
                                                href={modifiedDataUsageRights?.globalLegalReviewNumber}
                                                target="_blank"
                                                style={{ color: '#31629B' }}
                                                rel="noopener noreferrer"
                                            >
                                                {modifiedDataUsageRights?.globalLegalReviewNumber}
                                            </a>
                                        ) : (
                                            modifiedDataUsageRights?.globalLegalReviewNumber
                                        )}
                                    </Col>
                                    {!readOnly && <EditButton tabName="intendedDataUsage" section="dataLinks" />}
                                </Row>
                            )}
                            <Row className="input-review-row">
                                <Col className="review-keys" span={7}>
                                    Attachments{' '}
                                </Col>
                                <Col className="review-values" span={14}>
                                    <p
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'flex-start',
                                            alignItems: 'start',
                                            gap: '15px',
                                        }}
                                    >
                                        {modifiedDataUsageRights?.attachments?.map((attachment, _index) => (
                                            <DownloadLink key={attachment?.id} record={attachment} />
                                        ))}
                                    </p>
                                </Col>
                                {!readOnly && <EditButton tabName="intendedDataUsage" section="attachments" />}
                            </Row>
                        </div>
                        <br />
                    </>
                )}
                {!approvalTab && !readOnly && (
                    <>
                        <p className="form-sub-header">Data use attestation</p>
                        <Divider className="form-divider-small" />
                        <div className="summary-table">
                            <Row
                                className="attestation-box"
                                style={{
                                    paddingLeft: '20px',
                                    paddingRight: '20px',
                                    paddingTop: '20px',
                                    paddingBottom: '10px',
                                }}
                            >
                                {!readOnly && (
                                    <Form.Item name="first-attestation" rules={attestRule('first-attestation')}>
                                        <Checkbox onChange={(value) => handleFirstAttestation(value)}>
                                            <p
                                                className="input-review-row"
                                                style={{ borderBottom: 'none', paddingBottom: '0px' }}
                                            >
                                                I attest the viewers in my Access Group will only use the Data Product
                                                for the purposes described in this request and any adjustments to such
                                                use will require an additional review through the HCP access approval
                                                process. Viewers of my Access Group will purge or destroy any copy(ies)
                                                of the Data Product, including derivations thereof, at the subscription
                                                end date. I further attest that I will not enable access or secondary
                                                use of the Data Product outside the viewers within my access group. I
                                                understand that any unapproved use of this subscription will be subject
                                                to company discipline consistent with applicable policies.
                                            </p>
                                        </Checkbox>
                                    </Form.Item>
                                )}
                                {!readOnly && (
                                    <Form.Item
                                        name="sec-attestation"
                                        rules={attestRule('sec-attestation')}
                                        style={{ marginTop: '0px' }}
                                    >
                                        <Checkbox onChange={(value) => handleSecAttestation(value)}>
                                            <p
                                                className="input-review-row"
                                                style={{ borderBottom: 'none', paddingBottom: '-10px' }}
                                            >
                                                I (Resource Group Admin/Contributor OR Data Access Group Admin) am authorized to incur chargebacks to my application resource group
                                                and GL related to this data product subscription.
                                            </p>
                                        </Checkbox>
                                    </Form.Item>
                                )}
                            </Row>
                        </div>
                    </>
                )}
                <ExistingSubsValidation
                    urn={urn}
                    readOnly={readOnly}
                    identityName={
                        modifiedDataUsageRights?.resourceGroup &&
                        JSON.parse(modifiedDataUsageRights?.resourceGroup)?.name?.toString()
                    }
                    dataProductUrn={modifiedDataUsageRights?.dataProductUrn}
                    reviewPage
                />
                {!approvalTab && !readOnly && (
                    <div style={{ paddingTop: '30px', width: '65%' }}>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            style={{ float: 'right' }}
                            disabled={
                                (Object.keys(changes).length === 0 &&
                                    original?.subscriptionStatus !== 'EDITING' &&
                                    urn !== 'new') ||
                                (urn === 'new' && isSubmitting)
                            }
                            onClick={() => {
                                onSubmit({
                                    ...original,
                                    ...changes,
                                });
                            }}
                            id="subscribe-product-review-submit"
                        >
                            {Object.keys(changes).length > 0 && urn !== 'new' ? <>Submit changes</> : <>Submit</>}
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => changeTab('intendedDataUsage')}
                            id="subscribe-product-review-back"
                        >
                            Back
                        </NewStyledButton>
                    </div>
                )}
            </Form>
        </div>
    );
};
